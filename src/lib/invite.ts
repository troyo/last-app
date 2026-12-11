// Invite a friend (Troy, 2026-12-11): you get 1 free month of Unlimited for every friend who
// joins with your invite code, and 10 friends make a whole year. The friend gets a longer free
// trial. Kept low-key on purpose: it lives on the Share page and in Settings, nowhere else.
//
// The server (server/api/invite.js) hands this phone its invite code, counts the friends who
// joined with it, and says until when the free months run. The phone keeps that answer, so the
// free months keep working with no signal: the end date is known up front.

import { useSyncExternalStore } from 'react';
import { agreedAt } from './agreement';
import { INVITE_PAGE, INVITE_URL } from './config';
import { installId } from './friend-codes';
import { File, Paths } from './fs';
import { getPlan, onSale, setGiftUntil } from './purchases';
import { appUserId } from './store-iap';
import { shareSheet } from './share';

export type Invite = {
  /** This phone's invite code ('' until the server has been reached once). */
  code: string;
  /** Friends who joined with it and started Unlimited (these are the ones that count). */
  friends: number;
  /** Friends who used the code but haven't started their free trial yet. */
  waiting: number;
  /** Free months earned (stops counting at `max`). */
  months: number;
  /** When the free months run out (0 = none). */
  giftUntil: number;
  max: number;
  /** The friend gets a longer free trial (an Apple code is set up for it). */
  friendOffer: boolean;
  /** This phone already joined with someone's invite. */
  joined: boolean;
  /** ...and the server has counted this phone for that friend (it started Unlimited). */
  counted: boolean;
  askedAt: number;
};

const FILE = new File(Paths.document, 'invite.json');
const NONE: Invite = {
  code: '',
  friends: 0,
  waiting: 0,
  months: 0,
  giftUntil: 0,
  max: 12,
  friendOffer: false,
  joined: false,
  counted: false,
  askedAt: 0,
};
const RETRY_MS = 6 * 3600 * 1000;
const listeners = new Set<() => void>();
let state: Invite | null = null;

function load(): Invite {
  if (state) return state;
  try {
    if (FILE.exists) state = { ...NONE, ...(JSON.parse(FILE.textSync()) as Partial<Invite>) };
  } catch {}
  state ??= NONE;
  return state;
}
function save(next: Invite) {
  state = next;
  try {
    FILE.writeSync(JSON.stringify(next));
  } catch {}
  setGiftUntil(next.giftUntil);
  listeners.forEach((l) => l());
}

/** What this phone last knew (for code that isn't a screen). */
export const getInvite = (): Invite => load();

async function post(body: Record<string, unknown>): Promise<{ status: number; json: any }> {
  const res = await fetch(INVITE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: installId(), ...body }),
  });
  let json: any = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status, json };
}

let asking: Promise<void> | null = null;
/**
 * Ask the server for this phone's invite code and how many friends have joined. Quietly does
 * nothing offline, and at most every few hours unless `force` (opening the Share page).
 */
export function fetchInvite(force = false): Promise<void> {
  const st = load();
  if (!force && Date.now() - st.askedAt < RETRY_MS) return Promise.resolve();
  if (asking) return asking;
  asking = (async () => {
    try {
      const { status, json } = await post({ action: 'me' });
      if (status === 200 && typeof json?.code === 'string') {
        save({
          code: json.code,
          friends: Number(json.friends) || 0,
          waiting: Number(json.waiting) || 0,
          months: Number(json.months) || 0,
          giftUntil: Number(json.giftUntil) || 0,
          max: Number(json.max) || NONE.max,
          friendOffer: !!json.friendOffer,
          joined: !!json.joined,
          counted: !!json.counted,
          askedAt: Date.now(),
        });
      } else save({ ...load(), askedAt: Date.now() });
    } catch {
      save({ ...load(), askedAt: Date.now() });
    } finally {
      asking = null;
    }
  })();
  return asking;
}

export type JoinResult =
  | { ok: true; friendCode: string | null }
  | { ok: false; why: 'bad' | 'own' | 'already' | 'late' | 'offline' };

/** Use a friend's invite code. Their free month is counted on the server. */
export async function joinWithCode(raw: string): Promise<JoinResult> {
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) return { ok: false, why: 'bad' };
  try {
    const { status, json } = await post({ action: 'join', code, installedAt: agreedAt() });
    if (status === 200 && json?.ok) {
      save({ ...load(), joined: true });
      return { ok: true, friendCode: typeof json.friendCode === 'string' ? json.friendCode : null };
    }
    const err = String(json?.error ?? '');
    if (err === 'own code') return { ok: false, why: 'own' };
    if (err === 'already') return { ok: false, why: 'already' };
    if (err === 'too late') return { ok: false, why: 'late' };
    if (err === 'bad code') return { ok: false, why: 'bad' };
    return { ok: false, why: 'offline' };
  } catch {
    return { ok: false, why: 'offline' };
  }
}

let confirming = false;
/**
 * A friend only counts once they start Unlimited (free trial or paid), so people can't earn
 * months by reinstalling. When this phone joined with an invite and now has Unlimited, tell
 * the server once; it checks with the store's records. Quietly does nothing otherwise.
 */
export async function confirmJoin(): Promise<void> {
  const st = load();
  if (!st.joined || st.counted || confirming) return;
  const kind = getPlan().kind;
  if (kind !== 'yearly' && kind !== 'lifetime') return;
  confirming = true;
  try {
    const { status, json } = await post({ action: 'confirm', rcId: await appUserId() });
    // "already" = this store customer counted for someone before: nothing more to ask.
    if ((status === 200 && json?.ok) || json?.error === 'already')
      save({ ...load(), counted: true });
  } catch {
  } finally {
    confirming = false;
  }
}
// Right after a trial starts or a purchase goes through (the store's records need a moment).
onSale(() => {
  setTimeout(confirmJoin, 5000);
});

/** The words that go with an invite. One link: its page has "get the app" and "use my invite". */
export function inviteMessage(inv: Invite): string {
  const link = `${INVITE_PAGE}${inv.code}`;
  return inv.friendOffer
    ? `Last App: survival guides that work with no internet. Use my invite for 30 days free: ${link}`
    : `Last App: survival guides that work with no internet. Here's my invite: ${link}`;
}

export const sendInvite = (inv: Invite) => shareSheet(inviteMessage(inv), undefined, 'invite');

/** React hook: this phone's invite, re-drawn when the server answers. */
export function useInvite(): Invite {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    load,
    load,
  );
}
