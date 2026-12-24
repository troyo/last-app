// Asks for a star rating with Apple's own pop-up (tap the stars, done, never leaves the app).
//
// Apple's rule (guideline 5.6.3, and it got 1.0.6 rejected): never ask on first launch or during
// setup. People must have used the app enough to know whether they like it. So:
//
// - It comes as early as that allows (Troy): the first guide someone finishes once setup is an
//   hour behind them, so in practice the second time they use the app. Downloaded guides,
//   built-in cards and disaster guides all count, if open long enough to have been read.
// - It shows on a quiet page a moment after a guide is closed. Never after first aid or anything
//   someone may be living through right now, never while the power is out, and never on top of
//   one of our own pop-ups. When the moment is wrong nothing is used up: the next one gets a try.
// - Apple shows it at most 3 times a year per person, stays silent for people who already rated,
//   and never tells us which happened. So we ask again after two weeks and 3 more reads, up
//   to 3 times a year. (It never shows in TestFlight.)
//
// "Rate Last App" in Settings goes to the App Store's review page instead, because Apple doesn't
// want its pop-up tied to a button.
import * as StoreReview from 'expo-store-review';
import { AppState, Linking } from 'react-native';
import { agreedAt } from './agreement';
import { currentScreen, trackUse } from './analytics';
import { File, Paths } from './fs';
import { lastPackPopupAt } from './pack-popup';
import { outageNow } from './power-out';
import type { QuickHelp } from './quick-help';
import { APP_LINK } from './share';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Reads before the first ask, and before each later one. */
export const FIRST_READS = 1;
export const MORE_READS = 3;
/** How long after setup before we may ask, so it's never part of someone's first look around. */
export const AFTER_SETUP_MS = 60 * 60 * 1000;
/** Days between asks, and how many in a year (Apple's own limit). */
export const GAP_DAYS = 14;
export const MAX_A_YEAR = 3;
// Old versions asked during setup, before anyone could have an opinion. Those get a shorter wait.
const SETUP_GAP_DAYS = 7;
// Open for less than this and it was a peek, not a read.
const READ_MS = 10 * 1000;
// Never right on top of one of our own pop-ups.
const AFTER_POPUP_MS = 60 * 1000;
// Long enough for the page to settle and for someone to move on to the next thing.
const PAUSE_MS = 1500;

// Someone reading these may be in the middle of it. Their read counts, but we don't ask then.
const QUIET_TOPICS = new Set(['first-aid']);
const QUIET_CARDS = new Set(
  (
    'insulin birth death sick tooth find-way germs remedies baby-care baby-feed pet-hurt gas-smell ' +
    'tree-line car-stuck camp-animals camp-feet camp-lightning camp-ticks'
  ).split(' '),
);
// The pages people browse from. Anywhere else (Emergency, a map, the plans page) we stay out.
const CALM_PAGES =
  /^\/($|(search|my-plan|prep|plan|cards|topic|skills|checklist|calc|tools)(\/|$))/;

const ASKED = new File(Paths.document, 'rating-asked.json');
const FILE = new File(Paths.document, 'rating-progress.json');

export type State = {
  /** When the first read was counted. */
  firstAt: number;
  /** Reads since the last ask. (Called guides since 1.0.6, kept so nobody starts over.) */
  guides: number;
  /** When we asked Apple to show the pop-up. */
  asks: number[];
  /** When an old version asked during setup. */
  setupAskAt?: number;
};
let cache: State | null = null;

/** Turns what this or an older version saved into the current shape. */
export function readState(progress: string | null, asked: string | null, now: number): State {
  const parse = (s: string | null) => {
    try {
      return (s && JSON.parse(s)) || null;
    } catch {
      return null;
    }
  };
  const p = parse(progress);
  const known = typeof p?.firstAt === 'number' && typeof p?.guides === 'number';
  if (known && Array.isArray(p.asks)) return p as State;
  const st: State = known
    ? { firstAt: p.firstAt, guides: p.guides, asks: [] }
    : { firstAt: now, guides: 0, asks: [] };
  if (asked !== null) {
    const at = Date.parse(parse(asked)?.at) || now;
    // 1.0.6 to 1.0.9 counted reads before asking; the versions that asked in setup never did.
    if (known) {
      st.asks = [at];
      st.guides = 0;
    } else st.setupAskAt = at;
  }
  return st;
}

function load(now: number): State {
  if (cache) return cache;
  const text = (f: File) => {
    try {
      return f.exists ? f.textSync() : null;
    } catch {
      return null;
    }
  };
  cache = readState(text(FILE), text(ASKED), now);
  return cache;
}

function save(): boolean {
  try {
    FILE.writeSync(JSON.stringify(cache));
    return true;
  } catch {
    return false; // not worth interrupting anyone over
  }
}

/** Whether this person has used the app enough, and long enough since the last ask. */
export function readyToAsk(st: State, now: number, setupAt: number): boolean {
  if (st.guides < (st.asks.length ? MORE_READS : FIRST_READS)) return false;
  if (now - setupAt < AFTER_SETUP_MS) return false;
  if (st.setupAskAt && now - st.setupAskAt < SETUP_GAP_DAYS * DAY_MS) return false;
  const year = st.asks.filter((at) => now - at < 365 * DAY_MS);
  if (year.length >= MAX_A_YEAR) return false;
  return year.every((at) => now - at >= GAP_DAYS * DAY_MS);
}

// The terms are accepted during setup. No date saved: count from the first read instead.
const setupTime = (st: State) => Date.parse(agreedAt()) || st.firstAt;

/** Whether a built-in card is about something people read calmly, ahead of time. */
export function calmCard(card: Pick<QuickHelp, 'id' | 'group'>): boolean {
  return !!card.group && card.group !== 'crisis' && !QUIET_CARDS.has(card.id);
}
export const calmTopic = (topic: string) => !QUIET_TOPICS.has(topic);

// Guides open right now (one can link to another). Only ask once all are closed.
let open = 0;

/**
 * Call when a guide or card opens; call what it returns when it closes. Counts the read, and if
 * this was a calm one, asks for a rating once they've used the app enough.
 */
export function readingForRating(calm: boolean): () => void {
  const openedAt = Date.now();
  open += 1;
  return () => {
    open = Math.max(0, open - 1);
    const now = Date.now();
    if (now - openedAt < READ_MS) return;
    const st = load(now);
    st.guides += 1;
    save();
    if (calm && readyToAsk(st, now, setupTime(st))) setTimeout(ask, PAUSE_MS);
  };
}

async function ask() {
  try {
    // They may have moved on in the meantime. If so, leave it for next time.
    const wrongMoment = () =>
      open > 0 ||
      AppState.currentState !== 'active' ||
      !CALM_PAGES.test(currentScreen()) ||
      !!outageNow() ||
      Date.now() - lastPackPopupAt() < AFTER_POPUP_MS;
    if (wrongMoment() || !(await StoreReview.isAvailableAsync()) || wrongMoment()) return;
    const now = Date.now();
    const st = load(now);
    if (!readyToAsk(st, now, setupTime(st))) return;
    noteAsked(st, now);
    // Couldn't remember it, so don't risk asking again and again.
    if (!save()) return;
    trackUse('rating_prompt', { status: 'asked' });
    await StoreReview.requestReview();
  } catch {
    // no store on this device, or Apple chose not to show it: nothing to do
  }
}

function noteAsked(st: State, now: number) {
  st.asks = [...st.asks, now].slice(-MAX_A_YEAR);
  st.guides = 0;
}

/** "Rate Last App": the App Store's own review page. Counts as an ask, so no pop-up follows it. */
export function openReviewPage() {
  const now = Date.now();
  noteAsked(load(now), now);
  save();
  trackUse('rating_prompt', { status: 'button' });
  Linking.openURL(`${APP_LINK}?action=write-review`).catch(() => {});
}
