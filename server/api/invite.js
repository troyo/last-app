// Invite a friend (Troy, 2026-12-11): you get 1 free month of Unlimited for every friend who
// joins with your invite code, and the 10th friend makes it a full year (12 months). The friend gets a longer free trial.
//
// POST /api/invite  { "id": "<random install id>", "action": "me" }
//   -> { code, friends, months, giftUntil, max, friendOffer, joined }
// POST /api/invite  { "id": "...", "action": "join", "code": "ABC234", "installedAt": "<ISO date>" }
//   -> { ok: true, friendCode } or { error: "bad code" | "own code" | "already" | "too late" | ... }
//
// Storage (private Vercel Blob store, same one as api/codes.js):
//   invite/user/<id>            this install's invite code. Written once, never changed.
//   invite/code/<CODE>          the install id that owns the code.
//   invite/joined/<friendId>    the code this install joined with. Written once: an install can
//                               only ever count for one person.
//   invite/friends/<CODE>/<friendId>   one per friend who joined. The reward is worked out from
//                               these every time, so two friends joining at once can't lose a month.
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
 * The reward: each friend adds 30 days, starting when they joined or when the months already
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

async function me(id) {
  const code = await codeFor(id);
  const [times, joined] = await Promise.all([joinTimes(code), readText(`invite/joined/${id}`)]);
  return {
    code,
    ...rewardFrom(times),
    max: MAX_MONTHS,
    friendOffer: !!process.env.FRIEND_TRIAL_CODE,
    joined: !!joined,
  };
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
  await claim(`invite/friends/${code}/${id}`, new Date().toISOString());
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
    return res.json(await me(id));
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server' });
  }
}
