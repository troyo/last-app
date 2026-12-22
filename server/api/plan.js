// The locked notes that phones in a trusted circle leave for each other (Troy, 2026-12-19: "i want
// security and offline ability to be top of mind").
//
// A phone LOCKS a note (AES-256-GCM, done on the phone) and parks the locked copy here for the
// other phone to pick up: an invite, or one person's home and last check-in. Where a copy is
// parked (`code` below) is worked out from its key by a one-way sum. The key itself is in the
// invite link after the "#", or is made by the two phones together. Browsers and phones never send
// the part after "#" to any server, so this server never sees a key and cannot read a note. A
// break-in here leaks only scrambled bytes. The app's side is src/lib/circle-share.ts.
//
// GET    /api/plan?code=<spot>            -> { d, at }   the locked note, or 404
// PUT    /api/plan  { w, d, code }       -> { code }    park a new locked note, or replace one
// DELETE /api/plan  { w, code }          -> { ok }      wipe it now
//
// `d` is the locked note (base64url). `w` is a write pass that the phone works out from the
// key, so only phones that hold the key can replace or wipe the copy. The server keeps a hash
// of the pass, never the pass.
//
// Storage (the same private Vercel Blob store as codes.js and invite.js):
//   plan/d/<CODE>               { h, d, at }  one locked note
//   plan/ip/<hash>/<day>/<kind>/<n>   slots that cap how much one network address can do a day
//
// Nothing personal is stored: no names, numbers or accounts, and addresses are hashed.
// A note is wiped 90 days after it was last saved (api/plan-sweep.js, plus a check on every
// read). Phones save theirs again every month they are used, and everything they have already
// picked up stays on them.

import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { del, get, put } from '@vercel/blob';

export const KEEP_MS = 90 * 24 * 3600 * 1000;
const MAX_DATA = 8000;
// Per network address, per day.
// A whole circle can sit behind one home Wi-Fi, and phone companies share addresses too.
const NEW_PER_DAY = 120;
const MISS_PER_DAY = 60;
const SAVE_PER_DAY = 600;
// The spot a note is parked at: 22 letters the phone works out from the key (one way, so the
// spot can't give the key back). Far too long to guess.
const CODE_OK = /^[A-Za-z0-9_-]{22}$/;
const PASS_OK = /^[A-Za-z0-9_-]{43}$/;
const DATA_OK = /^[A-Za-z0-9_-]{40,}$/;

const sha = (text) => createHash('sha256').update(text).digest('hex');
const pathOf = (code) => `plan/d/${code}`;

async function read(code) {
  const r = await get(pathOf(code), { access: 'private', useCache: false });
  if (!r) return null;
  try {
    const j = JSON.parse(await new Response(r.stream).text());
    return j && typeof j.h === 'string' && typeof j.d === 'string' ? j : null;
  } catch {
    return null;
  }
}

async function write(code, body, fresh) {
  try {
    await put(pathOf(code), JSON.stringify(body), {
      access: 'private',
      allowOverwrite: !fresh,
      addRandomSuffix: false,
      contentType: 'application/json',
    });
    return true;
  } catch (e) {
    if (fresh && /exist/i.test(String(e?.message))) return false;
    throw e;
  }
}

const samePass = (hash, pass) => {
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(sha(`last-app-plan:${pass}`), 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
};

/** True while this network address still has room today for one more `kind` of request. */
async function room(req, kind, max) {
  const ip = String(req.headers['x-forwarded-for'] ?? '')
    .split(',')[0]
    .trim();
  if (!ip) return true;
  const who = sha(`last-app:${ip}`).slice(0, 24);
  const day = new Date().toISOString().slice(0, 10);
  // Slots are tried at random so a busy day doesn't cost one write per slot already taken.
  for (let tries = 0; tries < 6; tries++) {
    try {
      await put(`plan/ip/${who}/${day}/${kind}/${randomInt(max)}`, '1', {
        access: 'private',
        allowOverwrite: false,
        addRandomSuffix: false,
      });
      return true;
    } catch (e) {
      if (!/exist/i.test(String(e?.message))) throw e;
    }
  }
  return false;
}

async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try {
    return JSON.parse(typeof req.body === 'string' ? req.body : '{}');
  } catch {
    return {};
  }
}

export default async function handler(req, res) {
  // A locked note is useless without the key, so any page may fetch it (the invite page on
  // trylastapp.com does, to greet the friend by name on their own phone).
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const code = String(req.query?.code ?? '');
      if (!CODE_OK.test(code)) return res.status(404).json({ error: 'gone' });
      const have = await read(code);
      if (have && Date.now() - (Number(have.at) || 0) > KEEP_MS) {
        await del(pathOf(code)).catch(() => {});
        return res.status(404).json({ error: 'gone' });
      }
      if (!have) {
        // Someone trying codes at random runs out of tries (and would only get scrambled bytes).
        if (!(await room(req, 'miss', MISS_PER_DAY)))
          return res.status(429).json({ error: 'slow down' });
        return res.status(404).json({ error: 'gone' });
      }
      return res.status(200).json({ d: have.d, at: have.at });
    }

    if (req.method !== 'PUT' && req.method !== 'DELETE')
      return res.status(405).json({ error: 'GET, PUT or DELETE' });
    const b = await body(req);
    const pass = String(b.w ?? '');
    const code = String(b.code ?? '');
    if (!PASS_OK.test(pass)) return res.status(400).json({ error: 'bad request' });
    if (code && !CODE_OK.test(code)) return res.status(400).json({ error: 'bad request' });

    if (req.method === 'DELETE') {
      const have = code ? await read(code) : null;
      if (!have) return res.status(200).json({ ok: true });
      if (!samePass(have.h, pass)) return res.status(403).json({ error: 'not yours' });
      await del(pathOf(code));
      return res.status(200).json({ ok: true });
    }

    const d = String(b.d ?? '');
    if (d.length > MAX_DATA || !DATA_OK.test(d))
      return res.status(400).json({ error: 'bad request' });
    const record = { h: sha(`last-app-plan:${pass}`), d, at: Date.now() };

    if (code) {
      const have = await read(code);
      if (have) {
        if (!samePass(have.h, pass)) return res.status(403).json({ error: 'not yours' });
        if (!(await room(req, 'save', SAVE_PER_DAY)))
          return res.status(429).json({ error: 'slow down' });
        await write(code, record, false);
        return res.status(200).json({ code });
      }
      // New here, or the copy ran out (90 days) and its phone is parking it again.
      if (!(await room(req, 'new', NEW_PER_DAY)))
        return res.status(429).json({ error: 'slow down' });
      if (await write(code, record, true)) return res.status(200).json({ code });
      return res.status(409).json({ error: 'try again' });
    }

    return res.status(400).json({ error: 'bad request' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server' });
  }
}
