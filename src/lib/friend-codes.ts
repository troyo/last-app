// Your own friend codes (Troy, 2026-12-09: "everyone should have their own personal codes").
//
// Each phone gets 3 codes that nobody else has. Each one gives one friend the Large pack for
// less. They are Apple "one-time use" offer codes: the server in server/ hands them out so no
// two phones ever get the same one. The phone asks once (needs internet for a moment), then
// keeps its codes on the phone, so they show with no signal.
//
// Until the phone has reached the server, the share page says it's getting the codes and
// "Send to a friend" sends the app without a code. The app never shows a shared code.

import { useSyncExternalStore } from 'react';
import { CODES_URL } from './config';
import { File, Paths } from './fs';

export type FriendCode = { code: string; expires: string; sentAt?: number };
type Saved = { id: string; codes: FriendCode[]; askedAt: number };

const FILE = new File(Paths.document, 'friend-codes.json');
const RETRY_MS = 6 * 3600 * 1000;
const listeners = new Set<() => void>();
let state: Saved | null = null;

function newId(): string {
  // A random name for this install. Not tied to the person or the device in any way.
  let out = '';
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function load(): Saved {
  if (state) return state;
  try {
    if (FILE.exists) state = JSON.parse(FILE.textSync()) as Saved;
  } catch {}
  if (!state || typeof state.id !== 'string' || !Array.isArray(state.codes))
    state = { id: newId(), codes: [], askedAt: 0 };
  return state;
}

function save(next: Saved) {
  state = next;
  try {
    FILE.writeSync(JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

/** The random name of this install (made up on first use, never tied to a person). */
export function installId(): string {
  const st = load();
  // Keep it, so it's the same next time the app opens.
  if (!FILE.exists) save(st);
  return st.id;
}

const today = () => new Date().toISOString().slice(0, 10);
const live = (c: FriendCode) => c.expires >= today();

/** This phone's codes that still work, unsent ones first. */
export function myCodes(): FriendCode[] {
  return load()
    .codes.filter(live)
    .sort((a, b) => (a.sentAt ?? 0) - (b.sentAt ?? 0));
}

/** The next code to hand out: one not sent yet, or null if there is none. */
export function nextCode(): FriendCode | null {
  return myCodes().find((c) => !c.sentAt) ?? null;
}

/** Remember that this code went to someone, so the next friend gets a different one. */
export function markSent(code: string) {
  const st = load();
  save({ ...st, codes: st.codes.map((c) => (c.code === code ? { ...c, sentAt: Date.now() } : c)) });
}

let asking: Promise<void> | null = null;

/**
 * Ask the server for this phone's codes, if it has none that work. Quietly does nothing
 * offline, and doesn't ask more than every few hours. `force` is for a tap on "Try again".
 */
export function fetchMyCodes(force = false): Promise<void> {
  const st = load();
  if (st.codes.some(live)) return Promise.resolve();
  if (!force && Date.now() - st.askedAt < RETRY_MS) return Promise.resolve();
  if (asking) return asking;
  asking = (async () => {
    try {
      const res = await fetch(CODES_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: st.id }),
      });
      const json = res.ok ? await res.json() : null;
      const codes: FriendCode[] = Array.isArray(json?.codes)
        ? json.codes
            .filter((c: any) => typeof c?.code === 'string' && typeof c?.expires === 'string')
            .map((c: any) => ({ code: c.code, expires: c.expires }))
        : [];
      // Keep what was already marked as sent if the server hands back the same codes.
      const old = new Map(load().codes.map((c) => [c.code, c]));
      save({
        ...load(),
        askedAt: Date.now(),
        codes: codes.length ? codes.map((c) => old.get(c.code) ?? c) : load().codes,
      });
    } catch {
      save({ ...load(), askedAt: Date.now() });
    } finally {
      asking = null;
    }
  })();
  return asking;
}

/** React hook: this phone's codes, re-drawn when they arrive or one is sent. */
export function useMyCodes(): FriendCode[] {
  // myCodes() reads module state; the React Compiler would cache its first answer.
  'use no memo';
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
    () => state,
  );
  return myCodes();
}
