// Buy Lifetime, gift Lifetime (Troy, 2026-12-25): until January 10, everyone who buys Lifetime
// gets a second one to give to a friend. People who already own Lifetime get one gift too.
//
// - It ships switched OFF. "features": { "gift": 1 } in config/paywall.json turns it on, and the
//   date below ends it by itself, with or without internet.
// - The gift is an Apple one-time offer code (free Lifetime). The server (server/api/gift.js)
//   checks the purchase with RevenueCat and gives one link per buyer. A Lifetime that was itself
//   a gift doesn't earn another one: only the server can tell, so the app asks before it says
//   "you have a gift to send".
// - Three versions of the page are tested evenly ("gift" in lib/paywall.ts): deal, ticket, list.
// - It comes up by itself at most twice, on a later day than setup, over Home or after a guide.
//   While it runs it takes the place of the other upgrade pop-ups, so nobody gets both.

import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { trackPopup } from './analytics';
import { GIFT_URL } from './config';
import { installId } from './friend-codes';
import { File, Paths } from './fs';
import { logPopup } from './meta-ads';
import { askedThisVisit, daysInApp, giftSwitch, noteAsked, variant } from './paywall';
import { outageNow } from './power-out';
import { getPlan, setSaleTags } from './purchases';
import { shareSheet } from './share';
import { appUserId } from './store-iap';

/** The offer ends when January 10 does, on the phone's own clock. */
const ENDS = new Date(2027, 0, 11).getTime();
export const GIFT_LAST_DAY = 'January 10';

const DAY_MS = 24 * 3600 * 1000;
const MAX_SHOWS = 2;
const DAYS_BETWEEN = 4;

type Gift = {
  /** The page to send to the friend ('' until the server has given one). */
  url: string;
  /** When they last sent it. */
  sentAt: number;
  /** When they bought during the offer, so the gift stays findable if the first ask failed. */
  boughtAt: number;
  /** When the server was last asked by itself. */
  askedAt: number;
  shown: number;
  lastShownAt: number;
};
const NONE: Gift = {
  url: '',
  sentAt: 0,
  boughtAt: 0,
  askedAt: 0,
  shown: 0,
  lastShownAt: 0,
};
const FILE = new File(Paths.document, 'gift.json');
const listeners = new Set<() => void>();
let state: Gift | null = null;

function load(): Gift {
  if (state) return state;
  try {
    if (FILE.exists) state = { ...NONE, ...(JSON.parse(FILE.textSync()) as Partial<Gift>) };
  } catch {}
  state ??= NONE;
  return state;
}
function save(change: Partial<Gift>) {
  state = { ...load(), ...change };
  try {
    FILE.writeSync(JSON.stringify(state));
  } catch {}
  listeners.forEach((l) => l());
}

/** Is the offer running right now? Gifts are Apple codes, so iPhone (and the web preview) only. */
export const giftOn = (now = Date.now()): boolean =>
  giftSwitch() && now < ENDS && Platform.OS !== 'android';

/** Can this person be offered it? Not someone who already has everything. */
export const giftForSale = (): boolean => giftOn() && getPlan().tier !== 'large';

/** A gift that is theirs and hasn't been sent yet. */
export const giftWaiting = (): boolean => {
  const g = load();
  return getPlan().kind === 'lifetime' && !g.sentAt && (!!g.url || !!g.boughtAt);
};
/** They have (or had) a gift: Settings keeps a way back to it. */
export const hasGift = (): boolean => !!load().url || !!load().boughtAt;

/** May it come up by itself now? The host also checks which page is open. */
export function giftDue(now = Date.now()): boolean {
  if (!giftForSale() || askedThisVisit(now)) return false;
  // Never on the first day, and never while the power is out.
  if (daysInApp() === 0 || outageNow()) return false;
  const g = load();
  return g.shown < MAX_SHOWS && now - g.lastShownAt > DAYS_BETWEEN * DAY_MS;
}
export const giftShownAt = (): number => load().lastShownAt;

// ---------------------------------------------------------------------------
// "Someone just left a guide" (lib/pack-popup.ts): the host opens the page.

const askers = new Set<() => void>();
export const onGiftAsk = (fn: () => void) => {
  askers.add(fn);
  return () => {
    askers.delete(fn);
  };
};
export const askGift = () => askers.forEach((fn) => fn());

// ---------------------------------------------------------------------------
// Measuring. Same places as the paywall, with the version of the page on every event.

export type GiftFrom = 'popup' | 'home' | 'settings';
const tags = (from: GiftFrom) => ({
  source: 'gift',
  from,
  gift: variant('gift'),
  tier: getPlan().tier,
  days_in_app: daysInApp(),
});
function log(event: string, from: GiftFrom, more: Record<string, string | number> = {}) {
  const t = { ...tags(from), ...more };
  logPopup(event, t);
  trackPopup(event, t);
}
export function noteGiftShown(from: GiftFrom, now = Date.now()) {
  if (from === 'popup') save({ shown: load().shown + 1, lastShownAt: now });
  noteAsked(now);
  setSaleTags(tags(from));
  log('gift_view', from);
}
export const noteGiftBuy = (from: GiftFrom, result: string) => log('gift_buy', from, { result });
export const noteGiftClosed = (from: GiftFrom) => log('gift_close', from);
export const noteGiftBought = (now = Date.now()) => save({ boughtAt: now });

// ---------------------------------------------------------------------------
// The gift itself.

/** ready: there is a link. wait: the store's records aren't there yet. no: nothing to give. */
export type GiftAnswer = 'ready' | 'wait' | 'offline' | 'no';

let asking: Promise<GiftAnswer> | null = null;
/** Ask the server for this buyer's gift link. Asking again always gives the same link. */
export function fetchGift(): Promise<GiftAnswer> {
  if (load().url) return Promise.resolve('ready');
  asking ??= ask().finally(() => {
    asking = null;
  });
  return asking;
}
async function ask(): Promise<GiftAnswer> {
  try {
    const res = await fetch(GIFT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: installId(), rcId: await appUserId() }),
    });
    const json = await res.json().catch(() => null);
    save({ askedAt: Date.now() });
    if (res.ok && typeof json?.url === 'string' && json.url.startsWith('https://')) {
      save({ url: json.url });
      return 'ready';
    }
    if (json?.error === 'not yet') return 'wait';
    if (json?.error !== 'no gift' && json?.error !== 'over') return 'offline';
    // Nothing to give: stop saying there is.
    save({ boughtAt: 0 });
    return 'no';
  } catch {
    return 'offline';
  }
}

/** For people who already own Lifetime: quietly ask, once a day, if they have one to give. */
export function checkGift(now = Date.now()) {
  const g = load();
  if (getPlan().kind !== 'lifetime' || g.url) return;
  if (!giftOn(now) && !g.boughtAt) return;
  if (now - g.askedAt > DAY_MS) fetchGift();
}

/** Open the share sheet with the gift. True once it has gone out. */
export async function sendGift(): Promise<boolean> {
  const { url } = load();
  if (!url) return false;
  const sent = await shareSheet(
    `I got you Last App for life. Guides and maps that work with no signal. Open it here: ${url}`,
    undefined,
    'gift',
  );
  if (sent) save({ sentAt: Date.now() });
  return sent;
}

/** React hook: redraws when the gift changes. */
export const useGift = (): Gift =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    load,
    load,
  );
