// Short invite links (Troy, 2026-12-19: "i hate how long the URL is", "i want security and
// offline ability to be top of mind").
//
// The whole plan used to ride inside the invite link, about 330 letters of it. Now:
//   1. This phone LOCKS the plan with a key it makes up (AES-256-GCM, a standard, well-tested
//      lock, from the audited @noble/ciphers library; nothing homemade).
//   2. The locked copy is parked on our server under a short code (server/api/plan.js).
//   3. The link is  trylastapp.com/p/<code>#<key>.  Phones and browsers never send the part
//      after "#" to a server, so our server never sees the key and cannot read the plan.
//
// Offline comes first: the plan itself always lives on each phone. The server is only used at
// the moment of inviting and joining. With no internet, `inviteLink` hands back the old long
// link (the plan inside the link), so inviting never breaks.
//
// The same parked copy is also how homes travel: a friend who joins saves their home into it,
// and everyone else's phone picks it up the next time it is online. No more texting it back.

import { gcm } from '@noble/ciphers/aes.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { getRandomBytes } from 'expo-crypto';

import { PLAN_PAGE, PLAN_SHORT_PAGE, PLAN_STORE_URL } from './config';
import {
  bytesToLink,
  decodePlan,
  encodePlan,
  FamilyPlan,
  getFamily,
  joinPlan,
  linkToBytes,
  planLink,
  saveFamily,
} from './family';

export const CODE_OK = /^[A-HJKMNP-Z2-9]{6}$/;
/** 12 random bytes (96 bits), as 16 link-safe letters. */
export const KEY_OK = /^[A-Za-z0-9_-]{16}$/;
/** How long a phone waits for the server before falling back to the long link. */
const WAIT_MS = 6000;
const VERSION = 1;

const utf8 = (text: string) => new TextEncoder().encode(text);
const join = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};

/**
 * A new key for a plan: 96 random bits from the phone's own secure random source. That is
 * 79 billion billion billion keys: far past what anyone could try, and it keeps the link short.
 */
export function newKey(): string {
  // A link that ends in "-" or "_" can lose that last letter in a text message, so such keys
  // are thrown back (about 1 in 32) and another is drawn.
  for (;;) {
    const key = bytesToLink(getRandomBytes(12));
    if (/[A-Za-z0-9]$/.test(key)) return key;
  }
}

// Two different things are worked out from the one key in the link, each with its own label so
// neither can be turned into the other: the lock itself, and the pass that lets a phone
// replace or wipe the parked copy. The server only ever sees the pass.
const lockKey = (key: string) => sha256(join(utf8('last-app plan v1 lock:'), linkToBytes(key)));
const writePass = (key: string) =>
  bytesToLink(sha256(join(utf8('last-app plan v1 write:'), linkToBytes(key))));

/** Lock a plan. The code is bound in, so a copy moved under another code will not open. */
export function lock(planData: string, key: string, code: string): string {
  const nonce = getRandomBytes(12);
  const sealed = gcm(lockKey(key), nonce, utf8(code)).encrypt(utf8(planData));
  return bytesToLink(join(Uint8Array.of(VERSION), nonce, sealed));
}

/** Open a locked plan. Null if the key is wrong or a single byte was changed; never throws. */
export function unlock(locked: string, key: string, code: string): string | null {
  try {
    const b = linkToBytes(locked);
    if (b[0] !== VERSION || b.length < 1 + 12 + 16) return null;
    const plain = gcm(lockKey(key), b.slice(1, 13), utf8(code)).decrypt(b.slice(13));
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}

async function call(method: 'GET' | 'PUT' | 'DELETE', body?: object, query = '') {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT_MS);
  try {
    return await fetch(PLAN_STORE_URL + query, {
      method,
      signal: stop.signal,
      ...(body
        ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
        : {}),
    });
  } finally {
    clearTimeout(timer);
  }
}

// The code is bound into the lock, but a brand-new plan has no code until the server gives one.
// So a new plan is parked under a code this phone picks; the server refuses if it is taken.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newCode(): string {
  let out = '';
  // Bytes over 247 are skipped so every letter is equally likely.
  while (out.length < 6)
    for (const b of getRandomBytes(12)) if (b < 248 && out.length < 6) out += ALPHABET[b % 31];
  return out;
}

/**
 * Park this phone's plan, locked, on the server. Makes the key and code the first time.
 * True if the server has it. False (no internet, server down) changes nothing on the phone
 * beyond remembering the key, and the caller carries on without it.
 */
export async function pushPlan(): Promise<boolean> {
  let f = getFamily();
  if (!f.self || !f.id) return false;
  if (!f.share?.key || !KEY_OK.test(f.share.key))
    f = saveFamily({ share: { code: '', key: newKey() } });
  const key = f.share!.key;
  try {
    for (let tries = 0; tries < 3; tries++) {
      const code = f.share!.code || newCode();
      const res = await call('PUT', { code, w: writePass(key), d: lock(encodePlan(f), key, code) });
      if (res.ok) {
        if (code !== getFamily().share?.code) saveFamily({ share: { code, key } });
        return true;
      }
      // 403 with no code of our own yet: that code is someone else's. Pick another.
      if (res.status === 403 && !f.share!.code) continue;
      return false;
    }
  } catch {
    // no internet: the long link still works
  }
  return false;
}

export type Fetched = { ok: true; data: string } | { ok: false; why: 'gone' | 'offline' | 'bad' };

/** Fetch and open the plan behind a short link. `data` is the same thing a long link carries. */
export async function fetchPlan(code: string, key: string): Promise<Fetched> {
  if (!CODE_OK.test(code) || !KEY_OK.test(key)) return { ok: false, why: 'bad' };
  try {
    const res = await call('GET', undefined, `?code=${code}`);
    if (res.status === 404) return { ok: false, why: 'gone' };
    if (!res.ok) return { ok: false, why: 'offline' };
    const j = (await res.json()) as { d?: string };
    const data = typeof j.d === 'string' ? unlock(j.d, key, code) : null;
    return data && decodePlan(data) ? { ok: true, data } : { ok: false, why: 'bad' };
  } catch {
    return { ok: false, why: 'offline' };
  }
}

/**
 * Bring this phone and the parked copy level: take in what others saved (a friend's new home),
 * then park what this phone has if it is newer. A copy that ran out or was deleted is not
 * put back here: only sending an invite parks a plan again. Quiet: with no internet nothing happens and nothing is lost.
 * Returns the plan if anything new came in.
 */
export async function syncPlan(): Promise<FamilyPlan | null> {
  const f = getFamily();
  if (!f.self || !f.share?.code) return null;
  const got = await fetchPlan(f.share.code, f.share.key);
  if (!got.ok) return null;
  const inc = decodePlan(got.data);
  // Only ever the same plan: a copy that says it is another plan is left alone.
  if (!inc || inc.id !== f.id) return null;
  const before = same(encodePlan(f));
  const after = joinPlan(inc);
  const now = same(encodePlan(after));
  // Park ours only when this phone knows something the parked copy doesn't.
  if (now !== same(got.data)) await pushPlan();
  return now !== before ? after : null;
}

/** A plan boiled down to what matters, so two phones' copies can be compared. */
function same(data: string): string {
  const p = decodePlan(data);
  if (!p) return '';
  const people = [...p.people].sort((a, b) => (a.id < b.id ? -1 : 1));
  return JSON.stringify({ ...p, from: '', gone: [...p.gone].sort(), people });
}

/**
 * Two letters that stand for one person in a plan, so their link can say who it is for without
 * spelling out their whole id. Worked out from the id, so it never shifts when people are added
 * or removed. Two people can land on the same letters (rarely): then the app just asks.
 */
const TAG = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
export function whoTag(id: string): string {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  return TAG[h % 62] + TAG[Math.floor(h / 62) % 62];
}

/** Who a tag stands for among these people: their id, or '' if nobody or more than one fits. */
export function whoFromTag(tag: string, people: { id: string }[]): string {
  const fits = tag ? people.filter((p) => whoTag(p.id) === tag) : [];
  return fits.length === 1 ? fits[0].id : '';
}

/**
 * The link to text to someone. Short when the server can be reached, the old long link when it
 * can't. `forId` says who it is for (as two letters, see whoTag), so their phone doesn't ask
 * which person they are; it rides after the "#" too, so not even that reaches a server.
 */
export async function linkMaker(inviteCode = ''): Promise<(forId?: string) => string> {
  if (await pushPlan()) {
    const { code, key } = getFamily().share!;
    return (forId = '') => `${PLAN_SHORT_PAGE}${code}#${key}${forId ? whoTag(forId) : ''}`;
  }
  return (forId = '') => planLink(getFamily(), PLAN_PAGE, inviteCode, forId);
}

/** "Delete group": wipe the parked copy right away. Best effort; it runs out in 30 days anyway. */
export async function wipeShared(share = getFamily().share): Promise<void> {
  if (!share?.code) return;
  try {
    await call('DELETE', { code: share.code, w: writePass(share.key) });
  } catch {
    // no internet: the copy is wiped by the server when its 30 days are up
  }
}
