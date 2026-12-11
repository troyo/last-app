// POST /api/codes  { "id": "<random install id>" }
// -> { "codes": [{ "code": "ABC123", "expires": "2027-06-01" }, ...] }
//
// Gives each Last App install its own friend codes: Apple "one-time use" offer codes for the
// Large pack, made in App Store Connect and uploaded here with tools/upload-pool.mjs. Each code
// works for one friend, so no two installs may ever get the same one.
//
// Storage is a private Vercel Blob store (BLOB_READ_WRITE_TOKEN):
//   pool/current.json         { expires, codes: [...] }   the batch to hand out
//   claims/<code>             who got it. Written with allowOverwrite:false, so two requests
//                             can never claim the same code: the second write fails.
//   users/<id>.json           the codes this install already has, so asking again is free
//   ip/<hash>/<day>/<n>       at most IP_PER_DAY new installs per address per day, so nobody
//                             can empty the pool with a script.
//
// Nothing personal is stored: the id is a random number the app made up, and IPs are hashed.

import { createHash } from 'node:crypto';
import { get, put } from '@vercel/blob';
import { RC_OK, writeJson } from '../lib/blob.js';

const PER_USER = 3;
const IP_PER_DAY = 30; // 5 was too low: one home or office wifi shares an address
const ID_OK = /^[a-zA-Z0-9-]{16,64}$/;

let pool = null; // cached per warm instance
let poolAt = 0;

async function readJson(path) {
  const r = await get(path, { access: 'private', useCache: false });
  if (!r) return null;
  return JSON.parse(await new Response(r.stream).text());
}

async function loadPool() {
  if (pool && Date.now() - poolAt < 10 * 60_000) return pool;
  pool = await readJson('pool/current.json');
  poolAt = Date.now();
  return pool;
}

// Creates `path` only if it doesn't exist yet. True = it's ours.
async function claim(path, body) {
  try {
    await put(path, body, { access: 'private', allowOverwrite: false, addRandomSuffix: false });
    return true;
  } catch (e) {
    if (/exist/i.test(String(e?.message))) return false;
    throw e;
  }
}

const today = () => new Date().toISOString().slice(0, 10);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const id = typeof req.body?.id === 'string' ? req.body.id : '';
  if (!ID_OK.test(id)) return res.status(400).json({ error: 'bad id' });
  // The install's RevenueCat id, so its free year for inviting friends can be granted to it
  // (lib/referrals.js). Optional: older app versions don't send it.
  const rc = typeof req.body?.rc === 'string' && RC_OK.test(req.body.rc) ? req.body.rc : undefined;

  try {
    const p = await loadPool();
    if (!p?.codes?.length) return res.status(503).json({ error: 'no codes yet' });

    // Already has codes from this batch: hand back the same ones.
    const mine = await readJson(`users/${id}.json`);
    if (mine?.codes?.length && mine.expires === p.expires) {
      if (rc && mine.rc !== rc) await writeJson(`users/${id}.json`, { ...mine, rc });
      return res.json({ expires: mine.expires, codes: mine.codes });
    }

    // A new install (or a new batch): one of this address's daily slots.
    const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
    const ipHash = createHash('sha256').update(`last-app:${ip}`).digest('hex').slice(0, 24);
    let slot = false;
    for (let n = 0; n < IP_PER_DAY && !slot; n++)
      slot = await claim(`ip/${ipHash}/${today()}/${n}`, id);
    if (!slot) return res.status(429).json({ error: 'try again tomorrow' });

    // Pick unclaimed codes at random. Collisions are rare until the pool is nearly used up.
    const got = [];
    const tried = new Set();
    while (got.length < PER_USER && tried.size < Math.min(p.codes.length, 60)) {
      const code = p.codes[Math.floor(Math.random() * p.codes.length)];
      if (tried.has(code)) continue;
      tried.add(code);
      if (await claim(`claims/${code}`, id)) got.push(code);
    }
    if (!got.length) return res.status(503).json({ error: 'out of codes' });

    const out = { expires: p.expires, codes: got.map((code) => ({ code, expires: p.expires })) };
    const keepRc = rc ?? mine?.rc;
    await writeJson(`users/${id}.json`, { ...out, ...(keepRc ? { rc: keepRc } : {}) });
    return res.json(out);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server' });
  }
}
