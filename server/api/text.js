// One-tap group invites (Troy, 2026-12-20: "one-click tap to invite your friends without ever
// having to actually send the text yourself. We invite through another number with Twilio or
// whatever else on their behalf").
//
// GET  /api/text  -> { on }   whether texting is set up
// POST /api/text  { id, from, to: [{ n, p, l }] }
//   id    this install's random id (the same one codes.js and invite.js use)
//   from  the sender's first name
//   to    up to 12 people: n = their first name, p = their phone number, l = their invite link
//   -> { results: [{ ok: true } | { ok: false, why }] }   one per person, same order
//   -> 503 { error: 'off' } while no texting provider is set up: the app then opens the
//      phone's own Messages, exactly as before.
//
// `why` is one of: 'number' (not a US/Canada mobile number we can text), 'already' (this plan
// already texted them once), 'stopped' (they replied STOP), 'limit', 'failed'. For every one of
// them the app falls back to the phone's own Messages for that person.
//
// THIS SERVER CAN SEND TEXTS THAT COST MONEY TO PEOPLE WHO NEVER ASKED FOR THEM, so it is
// locked down hard. Read these before loosening anything:
//
//   * The words are fixed here. The app sends two first names and a link, never the message.
//     Names are cut to letters only (no digits, dots or slashes), so nobody can smuggle a web
//     address or a sales pitch into them. The link must be a trylastapp.com plan link.
//   * The link's key must open a plan that is really parked on this server (plan.js). No real
//     plan, no texts.
//   * One plan can text one number ONCE, ever, and 15 numbers in all. A reminder or a resend
//     goes from the person's own phone.
//   * One number gets at most 3 invite texts a month from all of Last App.
//   * Caps per install (15 a day), per network address (40 a day) and for everyone together
//     (TEXT_DAILY_MAX a day, 300 unless set), so a bug or an attack can't run up a bill.
//   * Every text says who it is from and ends with "Reply STOP to opt out". The provider blocks
//     numbers that replied STOP; we remember them too and stop trying.
//   * US and Canada numbers only.
//
// Privacy: phone numbers pass through here on their way to the texting provider and are not
// stored. Only a salted hash is kept, for the limits above. Nothing is logged. The invite link
// (which holds the plan's key) also passes through and is not stored; the provider keeps its
// own record of sent messages, so turn on message redaction there.
//
// Env (Vercel):
//   TEXT_PROVIDER      'twilio' or 'telnyx'. Unset = texting is off.
//   TEXT_FROM          the number texts come from, like +13055550100 (or, for Twilio, a
//                      Messaging Service id that starts with MG)
//   TWILIO_SID, TWILIO_TOKEN      for Twilio
//   TELNYX_KEY                    for Telnyx
//   TEXT_SALT          a long random string, so the stored hashes can't be turned back into
//                      phone numbers. Required.
//   TEXT_DAILY_MAX     optional, the most texts a day for everyone together

import { createHash, randomInt } from 'node:crypto';
import { get, list, put } from '@vercel/blob';

const MAX_PEOPLE = 12;
const PER_PLAN = 15;
const PER_NUMBER_A_MONTH = 3;
const PER_INSTALL_A_DAY = 15;
const PER_ADDRESS_A_DAY = 40;
const ID_OK = /^[a-zA-Z0-9-]{16,64}$/;
const LINK_OK = /^https:\/\/trylastapp\.com\/p#([A-Za-z0-9_-]{16})([A-Za-z0-9]{2})?$/;

const sha = (text) => createHash('sha256').update(text).digest('hex');

/**
 * A first name, letters only: no digits, dots or slashes, so it can't carry a link.
 * "Aunt Carmen" keeps both words, so the text doesn't open with "Aunt, ...".
 */
const TITLES =
  /^(aunt|auntie|uncle|grandma|grandpa|granny|nana|papa|cousin|coach|dr|mr|mrs|ms|miss)$/i;
export function cleanName(raw) {
  const words = String(raw ?? '')
    .normalize('NFC')
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}'’-]/gu, ''))
    .filter(Boolean);
  const name =
    TITLES.test(words[0] ?? '') && words[1] ? `${words[0]} ${words[1]}` : (words[0] ?? '');
  return name.slice(0, 24);
}

/** A US or Canada number as +1XXXXXXXXXX, or '' for anything else. */
export function cleanPhone(raw) {
  const text = String(raw ?? '');
  if (/[^\d\s().+-]/.test(text)) return '';
  let d = text.replace(/\D/g, '');
  if (d.length === 11 && d[0] === '1') d = d.slice(1);
  // Area codes and exchanges never start with 0 or 1.
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? `+1${d}` : '';
}

/** The words of an invite. Fixed here so the server can't be used to send anything else. */
export function inviteWords(to, from, link) {
  const hi = to ? `${to}, ` : '';
  const end = `${link} Reply STOP to opt out`;
  // A text over 160 letters is billed as two, so long names get the short version.
  const full = `${hi}${from} chose you for their emergency plan. If phones go down, find each other here: ${end}`;
  return full.length <= 160
    ? full
    : `${hi}${from} chose you for their emergency plan on Last App: ${end}`;
}

/** Where a plan is parked, from its key: the same one-way sum the app uses (plan-share.ts). */
function spotOf(key) {
  const bytes = Buffer.concat([
    Buffer.from('last-app plan v1 spot:'),
    Buffer.from(key, 'base64url'),
  ]);
  return createHash('sha256').update(bytes).digest('base64url').slice(0, 22);
}

async function exists(path) {
  return !!(await get(path, { access: 'private', useCache: false }));
}

// Creates `path` only if it doesn't exist yet. True = it's ours.
async function claim(path) {
  try {
    await put(path, '1', { access: 'private', allowOverwrite: false, addRandomSuffix: false });
    return true;
  } catch (e) {
    if (/exist/i.test(String(e?.message))) return false;
    throw e;
  }
}

/** Takes one of `max` slots under `prefix`. False when they are (as good as) all taken. */
async function slot(prefix, max) {
  if (max <= 50) {
    for (let n = 0; n < max; n++) if (await claim(`${prefix}/${n}`)) return true;
    return false;
  }
  for (let tries = 0; tries < 8; tries++)
    if (await claim(`${prefix}/${randomInt(max)}`)) return true;
  return false;
}

async function countUnder(prefix) {
  let n = 0;
  let cursor;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    n += page.blobs.length;
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return n;
}

/** Sends one text. 'sent', 'stopped' (they opted out) or 'failed'. Never throws. */
async function send(to, body) {
  const from = process.env.TEXT_FROM;
  try {
    if (process.env.TEXT_PROVIDER === 'twilio') {
      const sid = process.env.TWILIO_SID;
      const form = new URLSearchParams({ To: to, Body: body });
      form.set(from.startsWith('MG') ? 'MessagingServiceSid' : 'From', from);
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${process.env.TWILIO_TOKEN}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form,
      });
      if (res.ok) return 'sent';
      const j = await res.json().catch(() => ({}));
      // 21610: this number replied STOP to us.
      return j?.code === 21610 ? 'stopped' : 'failed';
    }
    if (process.env.TEXT_PROVIDER === 'telnyx') {
      const res = await fetch('https://api.telnyx.com/v2/messages', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.TELNYX_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from, to, text: body }),
      });
      if (res.ok) return 'sent';
      const j = await res.json().catch(() => ({}));
      // 40300: blocked because the number opted out with STOP.
      return (j?.errors ?? []).some((e) => String(e?.code) === '40300') ? 'stopped' : 'failed';
    }
  } catch {
    // fall through
  }
  return 'failed';
}

const ready = () =>
  !!process.env.TEXT_FROM &&
  !!process.env.TEXT_SALT &&
  ((process.env.TEXT_PROVIDER === 'twilio' &&
    !!process.env.TWILIO_SID &&
    !!process.env.TWILIO_TOKEN) ||
    (process.env.TEXT_PROVIDER === 'telnyx' && !!process.env.TELNYX_KEY));

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  // The app asks first, so it only offers one-tap invites when they will really go out.
  if (req.method === 'GET') return res.status(200).json({ on: ready() });
  if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST' });
  if (!ready()) return res.status(503).json({ error: 'off' });
  try {
    let b = req.body;
    if (typeof b === 'string') b = JSON.parse(b || '{}');
    const id = String(b?.id ?? '');
    const from = cleanName(b?.from);
    const people = Array.isArray(b?.to) ? b.to.slice(0, MAX_PEOPLE) : [];
    if (!ID_OK.test(id) || !from || !people.length)
      return res.status(400).json({ error: 'bad request' });

    // Every link must be for the same plan, and that plan must really be parked here.
    const keys = new Set(people.map((p) => LINK_OK.exec(String(p?.l ?? ''))?.[1] ?? ''));
    const key = [...keys][0];
    if (keys.size !== 1 || !key) return res.status(400).json({ error: 'bad request' });
    const spot = spotOf(key);
    if (!(await exists(`plan/d/${spot}`))) return res.status(403).json({ error: 'no plan' });

    const day = new Date().toISOString().slice(0, 10);
    const month = day.slice(0, 7);
    const ip = String(req.headers['x-forwarded-for'] ?? '')
      .split(',')[0]
      .trim();
    const address = sha(`last-app:${ip}`).slice(0, 24);
    const daily = Math.max(1, Number(process.env.TEXT_DAILY_MAX) || 300);
    let planCount = await countUnder(`text/plan/${spot}/`);

    const results = [];
    for (const p of people) {
      const phone = cleanPhone(p?.p);
      if (!phone) {
        results.push({ ok: false, why: 'number' });
        continue;
      }
      const who = sha(`${process.env.TEXT_SALT}:${phone}`).slice(0, 32);
      if (await exists(`text/stop/${who}`)) {
        results.push({ ok: false, why: 'stopped' });
        continue;
      }
      if (planCount >= PER_PLAN) {
        results.push({ ok: false, why: 'limit' });
        continue;
      }
      // The cheap, wide limits first, so a refused text doesn't use up the person's one invite.
      const room =
        (await slot(`text/id/${id}/${day}`, PER_INSTALL_A_DAY)) &&
        (await slot(`text/ip/${address}/${day}`, PER_ADDRESS_A_DAY)) &&
        (await slot(`text/day/${day}`, daily)) &&
        (await slot(`text/to/${who}/${month}`, PER_NUMBER_A_MONTH));
      if (!room) {
        results.push({ ok: false, why: 'limit' });
        continue;
      }
      // One plan texts one number once, ever.
      if (!(await claim(`text/plan/${spot}/${who}`))) {
        results.push({ ok: false, why: 'already' });
        continue;
      }
      planCount++;
      const sent = await send(phone, inviteWords(cleanName(p?.n), from, String(p.l)));
      if (sent === 'stopped') await claim(`text/stop/${who}`);
      results.push(sent === 'sent' ? { ok: true } : { ok: false, why: sent });
    }
    return res.status(200).json({ results });
  } catch (e) {
    // Never log the request: it holds phone numbers and invite links.
    console.error('text.js failed:', e?.name ?? 'error');
    return res.status(500).json({ error: 'server' });
  }
}
