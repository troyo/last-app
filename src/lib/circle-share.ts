// How two phones in a trusted circle keep each other up to date (Troy, 2026-12-19: "i want
// security and offline ability to be top of mind").
//
// Our server is only a set of numbered lockers (server/api/plan.js). It never has a key, so it
// can't read a name, a home or a check-in. Everything is locked on the phone first, with
// AES-256-GCM from the audited @noble libraries; nothing here is homemade.
//
//   1. Inviting. This phone makes a new key for each person and puts a locked note in a locker:
//      its owner's first name, their home, and one half of a handshake. The link that is texted is
//      trylastapp.com/p#<key>. Phones and browsers never send the part after "#" to a server.
//   2. Joining. The friend's phone opens the note, makes its own half of the handshake, and from
//      then on the two phones share a secret that was never in the link (X25519). It swaps the
//      note for one that says "taken", with no home in it, so an old text gives nothing away.
//   3. From then on each pair of phones has two lockers: one each way. A phone writes only its own
//      and reads only the other's, so two phones can't overwrite each other.
//
// Offline comes first: everything a phone has heard is saved on it. With no internet nothing here
// happens, nothing is lost, and it all catches up the next time there is a signal.
import { gcm } from '@noble/ciphers/aes.js';
import { x25519 } from '@noble/curves/ed25519.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { getRandomBytes } from 'expo-crypto';
import { useSyncExternalStore } from 'react';
import {
  Card,
  cardFor,
  changePerson,
  CheckIn,
  Circle,
  findPerson,
  freshId,
  getCircle,
  Meet,
  Person,
  saveCircle,
  Spot,
} from './circle';
import { CIRCLE_PAGE, CIRCLE_STORE_URL } from './config';

/** The key in an invite link: 12 random bytes (96 bits), as 16 link-safe letters. */
export const KEY_OK = /^[A-Za-z0-9_-]{16}$/;
const WAIT_MS = 8000;
const VERSION = 1;
/** Lockers are emptied 90 days after they were last filled, so a phone fills its own again. */
const REFRESH_MS = 30 * 24 * 3600 * 1000;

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

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** Bytes as letters that are safe in a link (base64url). */
export function toText(b: Uint8Array): string {
  let out = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    out += ABC[n >> 18] + ABC[(n >> 12) & 63];
    if (i + 1 < b.length) out += ABC[(n >> 6) & 63];
    if (i + 2 < b.length) out += ABC[n & 63];
  }
  return out;
}
export function toBytes(text: string): Uint8Array {
  const out = new Uint8Array(Math.floor((text.length * 3) / 4));
  let bits = 0;
  let have = 0;
  let at = 0;
  for (const ch of text) {
    const v = ABC.indexOf(ch);
    if (v < 0) throw new Error('not link text');
    bits = ((bits << 6) | v) & 0xffffff;
    have += 6;
    if (have >= 8) {
      have -= 8;
      out[at++] = (bits >> have) & 255;
    }
  }
  return out;
}

/**
 * A new key for one invite. A link that ends in "-" or "_" can lose that letter in a text
 * message, so those are thrown back and another is drawn.
 */
export function newKey(): string {
  for (;;) {
    const key = toText(getRandomBytes(12));
    if (/[A-Za-z0-9]$/.test(key)) return key;
  }
}

// Three things are worked out from one key, each with its own label so none can be turned into
// another: the lock, the number of the locker, and the pass that lets a phone change what's in it.
// The server sees the number and the pass, never the key or the lock.
const sum = (what: string, key: string) =>
  sha256(join(utf8(`last-app plan v1 ${what}:`), toBytes(key)));
export const spotOf = (key: string) => toText(sum('spot', key)).slice(0, 22);
const passOf = (key: string) => toText(sum('write', key));

/** Locks a note. Its locker number is bound in, so a copy moved to another one won't open. */
export function lock(note: object, key: string): string {
  const nonce = getRandomBytes(12);
  // Padded to a round size, so its length doesn't hint at what's inside.
  const plain = JSON.stringify(note);
  const text = plain + ' '.repeat((256 - (utf8(plain).length % 256)) % 256);
  const sealed = gcm(sum('lock', key), nonce, utf8(spotOf(key))).encrypt(utf8(text));
  return toText(join(Uint8Array.of(VERSION), nonce, sealed));
}
/** Opens one. Null if the key is wrong or a single byte was changed; never throws. */
export function unlock(locked: string, key: string): unknown {
  try {
    const b = toBytes(locked);
    if (b[0] !== VERSION || b.length < 1 + 12 + 16) return null;
    const plain = gcm(sum('lock', key), b.slice(1, 13), utf8(spotOf(key))).decrypt(b.slice(13));
    return JSON.parse(new TextDecoder().decode(plain));
  } catch {
    return null;
  }
}

/** The two keys two phones share once they've met, from one secret half and one public half. */
export function meetKeys(mySecret: string, theirHalf: string, inviter: boolean) {
  const secret = toBytes(mySecret);
  const mine = x25519.getPublicKey(secret);
  const theirs = toBytes(theirHalf);
  const shared = x25519.getSharedSecret(secret, theirs);
  const pair = inviter ? join(mine, theirs) : join(theirs, mine);
  const way = (from: string) =>
    toText(sha256(join(utf8(`last-app circle v1 from ${from}:`), shared, pair)));
  const a = way('inviter');
  const b = way('friend');
  return inviter ? { out: a, in: b } : { out: b, in: a };
}

// ---------- the lockers ----------

async function call(method: 'GET' | 'PUT' | 'DELETE', body?: object, query = '') {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT_MS);
  try {
    return await fetch(CIRCLE_STORE_URL + query, {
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

type Got = { ok: true; note: unknown } | { ok: false; why: 'gone' | 'offline' | 'bad' };
async function take(key: string): Promise<Got> {
  try {
    const res = await call('GET', undefined, `?code=${spotOf(key)}`);
    heardBack(true);
    if (res.status === 404) return { ok: false, why: 'gone' };
    if (!res.ok) return { ok: false, why: 'offline' };
    const { d } = (await res.json()) as { d?: string };
    const note = typeof d === 'string' ? unlock(d, key) : null;
    return note ? { ok: true, note } : { ok: false, why: 'bad' };
  } catch {
    heardBack(false);
    return { ok: false, why: 'offline' };
  }
}
async function put(key: string, note: object): Promise<boolean> {
  try {
    const res = await call('PUT', { code: spotOf(key), w: passOf(key), d: lock(note, key) });
    heardBack(true);
    return res.ok;
  } catch {
    heardBack(false);
    return false;
  }
}
async function wipe(key: string): Promise<boolean> {
  try {
    return (await call('DELETE', { code: spotOf(key), w: passOf(key) })).ok;
  } catch {
    return false;
  }
}

// ---------- what's in a note ----------
// A note comes from someone else's phone, so every part is checked before it is believed.

const isObject = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === 'object' && !Array.isArray(x);
const words = (x: unknown, most: number) =>
  typeof x === 'string'
    ? x
        // No line breaks or hidden letters that could dress a name up as something else.
        .replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, ' ')
        .trim()
        .slice(0, most)
    : '';
function asSpot(x: unknown): Spot | null {
  if (!isObject(x)) return null;
  const { lat, lon } = x as { lat: number; lon: number };
  if (typeof lat !== 'number' || typeof lon !== 'number') return null;
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) return null;
  const town = words(x.town, 60);
  const area = words(x.area, 100);
  return { lat, lon, label: words(x.label, 120), ...(town && { town }), ...(area && { area }) };
}
// A clock set to next year must not make someone "just checked in" for a year.
const asTime = (x: unknown) => (typeof x === 'number' && x > 0 ? Math.min(x, Date.now()) : 0);
function asCheck(x: unknown): CheckIn | null {
  if (!isObject(x)) return null;
  const { kind } = x;
  if (kind !== 'home' && kind !== 'out' && kind !== 'help') return null;
  const spot = asSpot(x.spot);
  return { kind, at: asTime(x.at), ...(spot && { spot }) };
}
function asMeet(x: unknown): Meet | null {
  if (!isObject(x)) return null;
  const spot = asSpot(x.spot);
  const id = words(x.id, 24);
  return spot && id ? { id, at: asTime(x.at), spot } : null;
}
export function asCard(x: unknown): Card | null {
  if (!isObject(x)) return null;
  const name = words(x.name, 40);
  if (!name) return null;
  const meet = asMeet(x.meet);
  const yes = words(x.yes, 24);
  return {
    name,
    home: asSpot(x.home),
    check: asCheck(x.check),
    ...(meet && { meet }),
    ...(yes && { yes }),
  };
}
const HALF_OK = /^[A-Za-z0-9_-]{43}$/;

// ---------- inviting ----------

export const linkFor = (key: string) => `${CIRCLE_PAGE}#${key}`;

/**
 * Gets an invite ready for each of these people. Returns the ones that have a link now, each with
 * it. Someone who has one already keeps it, so a second text opens the same invite.
 */
export async function makeInvites(ids: string[]): Promise<{ person: Person; link: string }[]> {
  const made = await Promise.all(
    ids.map(async (id) => {
      const p = findPerson(id);
      if (!p || p.state === 'in') return null;
      const invite = p.link.invite ?? newKey();
      const secret = p.link.secret ?? toText(getRandomBytes(32));
      // Written down first: a link that got out must always be one this phone can answer.
      if (!p.link.invite) changePerson(id, { link: { invite, secret } });
      else if (p.state === 'sent') return { person: p, link: linkFor(invite) };
      if (!(await put(invite, inviteNote(p, secret)))) return null;
      changePerson(id, { told: { card: noteKey(p), at: Date.now() } });
      return { person: p, link: linkFor(invite) };
    }),
  );
  return made.filter((m) => !!m);
}
const inviteNote = (p: Person, secret: string) => {
  const { name, home, check } = cardFor(p);
  return {
    t: 'invite',
    card: { name, home, check },
    half: toText(x25519.getPublicKey(toBytes(secret))),
  };
};
/** What an invite says, boiled down, so it's only written again when that changed. */
const noteKey = (p: Person) => {
  const { name, home, check } = cardFor(p);
  return JSON.stringify([name, home, check]);
};

// ---------- joining ----------

export type Invite = { key: string; card: Card; half: string };
export type Opened =
  | { ok: true; invite: Invite }
  | { ok: false; why: 'gone' | 'used' | 'offline' | 'bad' | 'mine' };

/** Looks inside an invite, without joining. */
export async function openInvite(key: string): Promise<Opened> {
  if (!KEY_OK.test(key)) return { ok: false, why: 'bad' };
  if (getCircle().people.some((p) => p.link.invite === key && p.link.secret))
    return { ok: false, why: 'mine' };
  const got = await take(key);
  if (!got.ok) return got;
  const n = got.note;
  if (isObject(n) && n.t === 'taken') return { ok: false, why: 'used' };
  const card = isObject(n) ? asCard(n.card) : null;
  if (!isObject(n) || n.t !== 'invite' || !card || !HALF_OK.test(String(n.half)))
    return { ok: false, why: 'bad' };
  return { ok: true, invite: { key, card, half: String(n.half) } };
}

/**
 * Says yes to an invite. Both homes are on both phones once this is done and they've opened the
 * app. Null if there was no internet: nothing has changed, and it can be tried again.
 */
export async function joinCircle(invite: Invite): Promise<Person | null> {
  const mySecret = getRandomBytes(32);
  const keys = meetKeys(toText(mySecret), invite.half, false);
  const c = getCircle();
  const mine: Card = { name: c.name, home: c.home, check: c.check };
  // Their locker is filled with what the invite said, so there is something in it from the start.
  const [a, b] = await Promise.all([
    put(keys.out, { t: 'card', card: mine }),
    put(keys.in, { t: 'card', card: invite.card }),
  ]);
  if (!a || !b) return null;
  const half = toText(x25519.getPublicKey(mySecret));
  // Last of all, so the inviter never finds a "taken" note with nothing behind it.
  if (!(await put(invite.key, { t: 'taken', name: c.name, half }))) return null;
  const now = Date.now();
  // Invited by someone they had already added: that person, not a second one.
  const same = c.people.find(
    (p) => p.state !== 'in' && p.name.toLowerCase() === invite.card.name.toLowerCase(),
  );
  if (same?.link.invite) saveCircle({ clear: [...getCircle().clear, { key: same.link.invite }] });
  const person: Person = {
    id: same?.id ?? freshId(),
    name: same?.name ?? invite.card.name,
    phone: same?.phone,
    state: 'in',
    link: keys,
    card: invite.card,
    heard: now,
    told: { card: JSON.stringify(mine), at: now },
  };
  const people = getCircle().people;
  saveCircle({
    people: same ? people.map((p) => (p.id === same.id ? person : p)) : [...people, person],
  });
  return person;
}

// ---------- staying up to date ----------

/** Someone we invited: have they joined yet? */
async function checkInvite(p: Person) {
  const { invite, secret } = p.link;
  if (!invite || !secret) return;
  const got = await take(invite);
  if (!got.ok && got.why !== 'gone') return;
  const n = got.ok ? got.note : null;
  const now = findPerson(p.id);
  if (!now || now.link.invite !== invite) return; // removed, or invited again, in the meantime
  if (isObject(n) && n.t === 'taken' && HALF_OK.test(String(n.half))) {
    const keys = meetKeys(secret, String(n.half), true);
    changePerson(p.id, { state: 'in', link: keys, told: undefined });
    await keepUp(findPerson(p.id)!);
    if (findPerson(p.id)?.heard) await wipe(invite);
    else saveCircle({ clear: [...getCircle().clear, { key: invite }] });
    return;
  }
  // Still waiting. Fill the locker again if home changed or it's getting old.
  const old = !p.told || Date.now() - p.told.at > REFRESH_MS || !got.ok;
  if (!old && p.told!.card === noteKey(now)) return;
  if (await put(invite, inviteNote(now, secret)))
    changePerson(p.id, { told: { card: noteKey(now), at: Date.now() } });
}

/** Someone in the circle: tell them what changed here, and hear what changed there. */
async function keepUp(p: Person) {
  const { out, in: from } = p.link;
  if (!out || !from) return;
  const card = cardFor(p);
  const text = JSON.stringify(card);
  const tell = p.told?.card !== text || Date.now() - (p.told?.at ?? 0) > REFRESH_MS;
  const [got, told] = await Promise.all([take(from), tell && put(out, { t: 'card', card })]);
  if (!findPerson(p.id)) return; // removed while we waited
  if (got.ok && isObject(got.note) && got.note.t === 'gone') {
    // They took us out of their circle, so their home comes off this phone too.
    const c = getCircle();
    saveCircle({
      people: c.people.filter((x) => x.id !== p.id),
      yes: c.yes?.from === p.id ? null : c.yes,
      meet: c.meet && { ...c.meet, to: c.meet.to.filter((x) => x !== p.id) },
      clear: [...c.clear, { key: out }, { key: from }],
    });
    return;
  }
  const theirs = got.ok && isObject(got.note) ? asCard(got.note.card) : null;
  changePerson(p.id, {
    ...(theirs && { card: theirs, heard: Date.now() }),
    ...(told && { told: { card: text, at: Date.now() } }),
  });
}

/** Lockers of people who were removed: emptied, or left with a note that says so. */
async function clearOut(job: Circle['clear'][number]) {
  const done = job.gone ? await put(job.key, { t: 'gone' }) : await wipe(job.key);
  if (done) saveCircle({ clear: getCircle().clear.filter((x) => x.key !== job.key) });
}

let running: Promise<void> | null = null;
let again = false;
let lastRun = 0;

/**
 * Brings this phone level with everyone in the circle. Quiet: with no internet nothing changes.
 * `now` is for right after something was done here; without it, it waits a minute between tries.
 */
export function syncCircle(now = true): Promise<void> {
  if (running) {
    // Something changed while the last one was on its way: go round once more.
    again ||= now;
    return running;
  }
  if (!now && Date.now() - lastRun < 60 * 1000) return Promise.resolve();
  const c = getCircle();
  if (!c.people.some((p) => p.link.invite || p.link.out) && !c.clear.length)
    return Promise.resolve();
  running = (async () => {
    do {
      again = false;
      lastRun = Date.now();
      const at = getCircle();
      await Promise.all([
        ...at.clear.map(clearOut),
        ...at.people.map((p) => (p.state === 'in' ? keepUp(p) : checkInvite(p))),
      ]);
    } while (again);
  })()
    .catch(() => {})
    .finally(() => (running = null));
  return running;
}

// ---------- is there a signal? ----------

let signal = true;
const subs = new Set<() => void>();
function heardBack(ok: boolean) {
  if (signal === ok) return;
  signal = ok;
  subs.forEach((f) => f());
}
/** False once the last try didn't get through, so a page can say its news may be old. */
export const useSignal = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
    () => signal,
    () => signal,
  );
