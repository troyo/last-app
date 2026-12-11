// "Invite 3 friends, get a year free" (Troy, 2026-12-11: keep it quiet, just on the share page
// in Settings and More, where the friend codes were before; no pop-ups pushing it).
//
// How it works:
//  1. Each phone has 3 friend codes of its own (lib/friend-codes.ts). Each is an Apple one-time
//     offer code that gives one friend 30 days of Unlimited free.
//  2. The friend's link opens a small page on our server that hands the code to the app
//     (lastapp://friend?code=...). The app tells the server "this install used that code"
//     (claimFriendCode), then opens Apple's screen to redeem it. Apple never tells anyone who
//     redeemed which one-time code, so this is the only way to know whose friend it was.
//  3. When that friend starts Unlimited (the trial counts), RevenueCat tells our server. Once 3
//     different friends have, the server gives the inviter a year of Unlimited as a RevenueCat
//     promotional entitlement (PROMO_ENTITLEMENT in purchases.ts). No App Store purchase.
//
// Nothing personal is sent: only the random install id, the store's random user id and the code.

import { useSyncExternalStore } from 'react';
import { FRIEND_URL, REFERRALS_URL } from './config';
import { installId } from './friend-codes';
import { File, Paths } from './fs';
import { storeUserId } from './purchases';

/** Friends who need to start Unlimited for the free year. Must match the server's GOAL. */
export const FRIEND_GOAL = 3;

export type Referrals = { friends: number; goal: number; rewarded: boolean };

const FILE = new File(Paths.document, 'referrals.json');
const listeners = new Set<() => void>();
let state: Referrals | null = null;

function load(): Referrals {
  if (state) return state;
  try {
    if (FILE.exists) {
      const v = JSON.parse(FILE.textSync());
      if (typeof v?.friends === 'number') state = v as Referrals;
    }
  } catch {}
  return (state ??= { friends: 0, goal: FRIEND_GOAL, rewarded: false });
}

function save(next: Referrals) {
  state = next;
  try {
    FILE.writeSync(JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

/**
 * Ask the server how many friends have joined. Quietly does nothing offline. The server also
 * grants the free year here if it was earned while it didn't know this phone's store id yet.
 */
export async function refreshReferrals(): Promise<void> {
  try {
    const res = await fetch(REFERRALS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: installId(), rc: (await storeUserId()) ?? undefined }),
    });
    if (!res.ok) return;
    const v = await res.json();
    if (typeof v?.friends !== 'number') return;
    save({
      friends: Math.max(0, Math.floor(v.friends)),
      goal: typeof v.goal === 'number' ? v.goal : FRIEND_GOAL,
      rewarded: !!v.rewarded,
    });
  } catch {}
}

/** React hook: the invite count, re-drawn when the server answers. */
export function useReferrals(): Referrals {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    load,
    load,
  );
}

/** Codes are 6 to 64 letters and numbers. Spaces and dashes people type in are dropped. */
export const cleanCode = (code: string) => code.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

/**
 * Tell the server this phone is using a friend's code, so the friend gets credit once this
 * person starts Unlimited. Returns false without internet; the code still works at Apple then,
 * the friend just doesn't get credit.
 */
export async function claimFriendCode(code: string): Promise<boolean> {
  try {
    const rc = await storeUserId();
    if (!rc) return false;
    const res = await fetch(FRIEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: installId(), rc, code: cleanCode(code) }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
