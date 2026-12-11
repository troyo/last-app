// Invite a friend (Troy, 2026-12-11): you get 1 free month of Unlimited for every friend who
// joins with your invite code, and the 10th friend makes it a full year (12 months). The friend gets a longer free trial.
//
// POST /api/invite  { "id": "<random install id>", "action": "me" }
//   -> { code, friends, waiting, months, giftUntil, max, friendOffer, joined, counted }
// POST /api/invite  { "id": "...", "action": "join", "code": "ABC234", "installedAt": "<ISO date>" }
//   -> { ok: true, friendCode } or { error: "bad code" | "own code" | "already" | "too late" | ... }
// POST /api/invite  { "id": "...", "action": "confirm", "rcId": "<RevenueCat app user id>" }
//   -> { ok: true } or { error: "not joined" | "not started" | "already" | ... }
//
// A friend only counts once they have started their free trial or bought Unlimited (Troy,
// 2026-12-11), so reinstalling the app over and over earns nothing. "join" only puts the
// friend on the waiting list; "confirm" is what counts them. With REVENUECAT_SECRET set (a
// RevenueCat secret API key), confirm asks RevenueCat whether that customer really has
// Unlimited, and each store customer can count for one person only. Without the key the
// phone's word is taken, which is weaker: set the key.
//
// Storage (private Vercel Blob store, same one as api/codes.js):
//   invite/user/<id>            this install's invite code. Written once, never changed.
//   invite/code/<CODE>          the install id that owns the code.
//   invite/joined/<friendId>    the code this install joined with. Written once: an install can
//                               only ever count for one person.
//   invite/pending/<CODE>/<friendId>   one per friend who used the code (the waiting list).
//   invite/friends/<CODE>/<friendId>   one per friend who then started Unlimited. The reward is
//                               worked out from these every time, so two friends at once can't
//                               lose a month.
//   invite/buyer/<hash>         the install that a store customer counted for. Written once.
//   invite/ip/<hash>/<day>/<n>  at most IP_PER_DAY joins per address per day.
//
// Nothing personal is stored: ids are random numbers the app made up, and IPs are hashed.
//
// The friend's longer trial is an Apple offer code for the yearly plan (new subscribers, free
// for 1 month), set in the FRIEND_TRIAL_CODE env variable. Until it is set, friends simply get
// the normal trial and the app doesn't promise more.

import { createHash, randomInt } from 'node:crypto';
import { get, list, put } from '@vercel/blob';

const MAX_MONTHS = 12;
// This many friends earns all 12 months.
const FULL_YEAR_FRIENDS = 10;
const MONTH_MS = 30 * 24 * 3600 * 1000;
// A friend has to be new: they join within this long of first opening the app.
const NEW_INSTALL_DAYS = 30;
const IP_PER_DAY = 20;
const ID_OK = /^[a-zA-Z0-9-]{16,64}$/;
const RC_ID_OK = /^[\w$.:-]{1,120}$/;
// No 0/O, 1/I/L: easy to read out loud and type.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_OK = /^[A-HJKMNP-Z2-9]{6}$/;

async function readText(path) {
  const r = await get(path, { access: 'private', useCache: false });
  if (!r) return null;
  return (await new Response(r.stream).text()).trim();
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

const newCode = () =>
  Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

/** This install's invite code, made the first time it's asked for. */
async function codeFor(id) {
  const have = await readText(`invite/user/${id}`);
  if (have) return have;
  for (let i = 0; i < 8; i++) {
    const code = newCode();
    if (!(await claim(`invite/code/${code}`, id))) continue;
    if (await claim(`invite/user/${id}`, code)) return code;
    // Two requests from the same phone at once: the other one won, use its code.
    return (await readText(`invite/user/${id}`)) ?? code;
  }
  throw new Error('no free invite code');
}

/** When each friend joined, oldest first. */
async function joinTimes(code) {
  const times = [];
  let cursor;
  do {
    const page = await list({ prefix: `invite/friends/${code}/`, cursor, limit: 1000 });
    for (const b of page.blobs) times.push(new Date(b.uploadedAt).getTime());
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return times.sort((a, b) => a - b);
}

/**
 * The reward: each friend adds 30 days, starting when they started Unlimited or when the months already
 * earned run out, whichever is later. The 10th friend tops it up to a full year (Troy's
 * headline: "10 friends is a whole year"). Friends after the 10th don't add more.
 */
export function rewardFrom(times) {
  let until = 0;
  const counted = times.slice(0, FULL_YEAR_FRIENDS);
  counted.forEach((t, i) => {
    const add = i === FULL_YEAR_FRIENDS - 1 ? MAX_MONTHS - (FULL_YEAR_FRIENDS - 1) : 1;
    until = Math.max(until, t) + add * MONTH_MS;
  });
  const months = counted.length === FULL_YEAR_FRIENDS ? MAX_MONTHS : counted.length;
  return { friends: times.length, months, giftUntil: until };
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

async function me(id) {
  const code = await codeFor(id);
  const [times, used, joined] = await Promise.all([
    joinTimes(code),
    countUnder(`invite/pending/${code}/`),
    readText(`invite/joined/${id}`),
  ]);
  const counted = joined ? !!(await readText(`invite/friends/${joined}/${id}`)) : false;
  return {
    code,
    ...rewardFrom(times),
    // Friends who used the code but haven't started Unlimited yet.
    waiting: Math.max(0, used - times.length),
    max: MAX_MONTHS,
    friendOffer: !!process.env.FRIEND_TRIAL_CODE,
    joined: !!joined,
    counted,
  };
}

const UNLIMITED_SUB = 'unlimited_yearly';
const UNLIMITED_ONCE = ['unlimited_lifetime', 'unlimited_lifetime_upgrade'];

/**
 * Ask RevenueCat whether this customer has Unlimited now (a running free trial counts).
 * Returns the customer's lasting id, or null when they don't have it.
 */
async function unlimitedCustomer(rcId, secret) {
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(rcId)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!res.ok) throw new Error(`revenuecat ${res.status}`);
  const sub = (await res.json())?.subscriber;
  const yearly = sub?.subscriptions?.[UNLIMITED_SUB];
  const running =
    yearly && !yearly.refunded_at && Date.parse(yearly.expires_date ?? '') > Date.now();
  const once = UNLIMITED_ONCE.some((p) => (sub?.non_subscriptions?.[p] ?? []).length > 0);
  if (!running && !once) return null;
  return String(sub.original_app_user_id || rcId);
}

async function confirm(id, rcId) {
  const code = await readText(`invite/joined/${id}`);
  if (!code) return [400, { error: 'not joined' }];
  if (await readText(`invite/friends/${code}/${id}`)) return [200, { ok: true }];

  const secret = process.env.REVENUECAT_SECRET;
  if (secret) {
    if (typeof rcId !== 'string' || !RC_ID_OK.test(rcId)) return [400, { error: 'bad id' }];
    const customer = await unlimitedCustomer(rcId, secret);
    if (!customer) return [409, { error: 'not started' }];
    // One store customer counts for one person, however many times they reinstall.
    const hash = createHash('sha256').update(`last-app:${customer}`).digest('hex').slice(0, 32);
    if (!(await claim(`invite/buyer/${hash}`, id))) {
      if ((await readText(`invite/buyer/${hash}`)) !== id) return [409, { error: 'already' }];
    }
  }
  await claim(`invite/friends/${code}/${id}`, new Date().toISOString());
  return [200, { ok: true }];
}

async function join(id, raw, installedAt, req) {
  const code = String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (!CODE_OK.test(code)) return [400, { error: 'bad code' }];
  const owner = await readText(`invite/code/${code}`);
  if (!owner) return [404, { error: 'bad code' }];
  if (owner === id) return [400, { error: 'own code' }];

  const friendCode = process.env.FRIEND_TRIAL_CODE || null;
  // Asked twice (a retry, or they tapped the link again): the same answer, nothing counted twice.
  const before = await readText(`invite/joined/${id}`);
  if (before)
    return before === code ? [200, { ok: true, friendCode }] : [409, { error: 'already' }];

  const since = Date.parse(installedAt ?? '');
  if (!Number.isFinite(since) || Date.now() - since > NEW_INSTALL_DAYS * 24 * 3600 * 1000)
    return [400, { error: 'too late' }];

  const ip = String(req.headers['x-forwarded-for'] ?? '')
    .split(',')[0]
    .trim();
  const ipHash = createHash('sha256').update(`last-app:${ip}`).digest('hex').slice(0, 24);
  const day = new Date().toISOString().slice(0, 10);
  let slot = false;
  for (let n = 0; n < IP_PER_DAY && !slot; n++)
    slot = await claim(`invite/ip/${ipHash}/${day}/${n}`, id);
  if (!slot) return [429, { error: 'try again tomorrow' }];

  if (!(await claim(`invite/joined/${id}`, code))) return [409, { error: 'already' }];
  await claim(`invite/pending/${code}/${id}`, new Date().toISOString());
  return [200, { ok: true, friendCode }];
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const id = typeof req.body?.id === 'string' ? req.body.id : '';
  if (!ID_OK.test(id)) return res.status(400).json({ error: 'bad id' });
  try {
    if (req.body.action === 'join') {
      const [status, body] = await join(id, req.body.code, req.body.installedAt, req);
      return res.status(status).json(body);
    }
    if (req.body.action === 'confirm') {
      const [status, body] = await confirm(id, req.body.rcId);
      return res.status(status).json(body);
    }
    return res.json(await me(id));
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server' });
  }
}
