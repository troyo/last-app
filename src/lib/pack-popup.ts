// The occasional "there's more in the library" pop-up. It points people to the packs page
// now and then, and works hard at never being annoying:
//
// - It waits until the 3rd separate time someone browses guides (a "visit" is a run of guide
//   reading with no 30-minute gap), then shows at most once a week.
// - It only appears right after someone leaves a guide, never while they're reading.
// - Never after a first aid or medical guide (someone may be dealing with an injury).
// - After 3 closes (X, "Not now", tap outside) it stops for good.
// - People who own Large never see it.
//
// There are three looks (nudge, sheet, levels). No prices on any of them (Troy): prices live on
// the packs page. They all anchor on the Large pack, the biggest and most impressive.
//
// It is also a running experiment (Troy: "keep data, learn what does best and when to prompt,
// serve more of what works, but keep testing"):
//
// - Each phone is dealt, once, a "first visit" to start on (2nd, 3rd or 5th), so we learn
//   when to ask. Each showing picks a look at random.
// - Every showing, tap, close and purchase-after-a-tap is logged to Meta (the same place ad
//   results are), tagged with the look and the timing. See logPopup in meta-ads.ts.
// - The odds live in config/pack-popup.json in the GitHub repo. The app reads that file when
//   it has internet, so the winners can be served more without an app update. Every option
//   always keeps a small share (MIN_SHARE), so the testing never stops.

import { guideCount } from './card-tiers';
import { getCatalog, Item, itemsForPack } from './catalog';
import { POPUP_CONFIG_URL } from './config';
import { File, Paths } from './fs';
import { logPopup as metaPopup } from './meta-ads';
import { trackPopup } from './analytics';
import { askGift, giftDue, giftForSale, giftShownAt } from './gift';
import { askedThisVisit } from './paywall';
import { Tier } from './purchases';
import { whatPackAdds } from './upgrade';

// Pop-up events go to both Meta (ads) and Google Analytics (use).
function logPopup(event: string, tags: Record<string, string | number>) {
  metaPopup(event, tags);
  trackPopup(event, tags);
}

export type PopupLook = 'nudge' | 'sheet' | 'levels';
const LOOKS: PopupLook[] = ['nudge', 'sheet', 'levels'];

const VISIT_GAP_MS = 30 * 60 * 1000;
const DAY_MS = 24 * 3600 * 1000;
const MAX_CLOSES = 3;
// A purchase within this long of tapping a pop-up is counted as that pop-up's sale.
const CREDIT_MS = DAY_MS;
// However well one option does, the others keep at least this share, so we keep learning.
const MIN_SHARE = 0.15;

// The odds. Bigger number = served more. Overridden by config/pack-popup.json when the phone
// has been online (see refreshPopupConfig).
type Config = {
  /** How often each look is picked. */
  looks: Record<string, number>;
  /** Which browsing visit the first pop-up comes on, and how often each is dealt. */
  firstVisit: Record<string, number>;
  /** Days between pop-ups. */
  cooldownDays: number;
};
const DEFAULT_CONFIG: Config = {
  looks: { nudge: 1, sheet: 1, levels: 1 },
  firstVisit: { '2': 1, '3': 1, '5': 1 },
  cooldownDays: 7,
};
// Topics where someone may be dealing with something serious. No sales pitch after those.
const QUIET_TOPICS = new Set(['first-aid']);

type State = {
  visits: number;
  lastGuideAt: number;
  lastShownAt: number;
  shown: number;
  closes: number;
  /** The visit this phone's first pop-up comes on (dealt once, 0 = not dealt yet). */
  firstVisit: number;
  /** The pop-up on screen now or last, for logging what happened to it. */
  lastLook?: PopupLook;
  /** When "See the packs" was last tapped, to credit a purchase to that pop-up. */
  tappedAt: number;
  /** The odds last read from GitHub. */
  config?: Partial<Config>;
};
const START: State = {
  visits: 0,
  lastGuideAt: 0,
  lastShownAt: 0,
  shown: 0,
  closes: 0,
  firstVisit: 0,
  tappedAt: 0,
};

const FILE = new File(Paths.document, 'pack-popup.json');
let state: State | null = null;

function load(): State {
  if (state) return state;
  try {
    state = FILE.exists ? { ...START, ...JSON.parse(FILE.textSync()) } : { ...START };
  } catch {
    state = { ...START };
  }
  return state!;
}

function save() {
  try {
    FILE.writeSync(JSON.stringify(state));
  } catch {
    // Can't save: the counts still hold until the app closes.
  }
}

const config = (): Config => ({ ...DEFAULT_CONFIG, ...load().config });

/**
 * Picks one option by its odds. Each option keeps at least MIN_SHARE of the picks, so a
 * loser still gets tried now and then. `roll` is a number from 0 to 1.
 */
export function pick<T extends string>(
  options: T[],
  odds: Record<string, number>,
  roll: number,
): T {
  const raw = options.map((o) => Math.max(0, Number(odds[o]) || 0));
  const total = raw.reduce((a, b) => a + b, 0);
  const floor = Math.min(MIN_SHARE, 1 / options.length);
  const spare = 1 - floor * options.length;
  const share = raw.map((r) => floor + spare * (total > 0 ? r / total : 1 / options.length));
  let at = 0;
  for (let i = 0; i < options.length; i++) {
    at += share[i];
    if (roll < at) return options[i];
  }
  return options[options.length - 1];
}

/** What gets attached to every logged event, so results can be split by look and timing. */
function tags(tier: Tier, look: PopupLook) {
  const st = load();
  return { look, first_visit: st.firstVisit, show_number: st.shown, visits: st.visits, tier };
}

/** Reads the latest odds from GitHub when there's internet. Quietly does nothing offline. */
export async function refreshPopupConfig() {
  try {
    const res = await fetch(POPUP_CONFIG_URL, { headers: { 'Cache-Control': 'no-cache' } });
    if (!res.ok) return;
    const json = await res.json();
    const next: Partial<Config> = {};
    if (json && typeof json.looks === 'object') next.looks = json.looks;
    if (json && typeof json.firstVisit === 'object') next.firstVisit = json.firstVisit;
    if (json && json.cooldownDays >= 1 && json.cooldownDays <= 90)
      next.cooldownDays = json.cooldownDays;
    load().config = next;
    save();
  } catch {
    // offline or a bad file: keep the odds we have
  }
}

// Guides open right now (one guide can link to another). Only show once all are closed.
let openGuides = 0;

/** Call when a guide opens. Counts a new visit after a 30-minute break. */
export function noteGuideOpened(now = Date.now()) {
  openGuides += 1;
  const st = load();
  if (now - st.lastGuideAt > VISIT_GAP_MS) st.visits += 1;
  st.lastGuideAt = now;
  save();
}

// The host (PackPopupHost) listens for "someone just left a guide".
type Listener = (look: PopupLook) => void;
const listeners = new Set<Listener>();
export function onPopup(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Whether the rules allow a pop-up right now. */
export function canShow(tier: Tier, item: Pick<Item, 'topic'>, now = Date.now()): boolean {
  if (tier === 'large') return false;
  if (QUIET_TOPICS.has(item.topic)) return false;
  // They already saw the paywall or the come-back sheet this visit: once is enough.
  if (askedThisVisit(now)) return false;
  const st = load();
  if (st.closes >= MAX_CLOSES) return false;
  if (!st.firstVisit) {
    // Deal this phone its starting visit, once.
    const cfg = config();
    const dealt = Number(pick(Object.keys(cfg.firstVisit), cfg.firstVisit, Math.random()));
    st.firstVisit = dealt >= 1 && dealt <= 50 ? dealt : 3;
    save();
  }
  if (st.visits < st.firstVisit) return false;
  if (now - st.lastShownAt < config().cooldownDays * DAY_MS) return false;
  return true;
}

/** Call when someone leaves a guide. Shows a pop-up if the rules allow it. */
export function noteGuideClosed(tier: Tier, item: Pick<Item, 'topic'>, now = Date.now()) {
  openGuides = Math.max(0, openGuides - 1);
  if (openGuides > 0) return;
  // The holiday offer takes this pop-up's place while it runs, so nobody gets both.
  if (giftForSale()) {
    if (!QUIET_TOPICS.has(item.topic) && giftDue(now)) askGift();
    return;
  }
  if (!canShow(tier, item, now) || listeners.size === 0) return;
  const st = load();
  const look = pick(LOOKS, config().looks, Math.random());
  st.shown += 1;
  st.lastShownAt = now;
  st.lastLook = look;
  save();
  logPopup('pack_popup_shown', tags(tier, look));
  listeners.forEach((fn) => fn(look));
}

/** X, "Not now" or a tap outside. Three of these and it never comes back. */
export function noteClosed(tier: Tier, look: PopupLook) {
  load().closes += 1;
  save();
  logPopup('pack_popup_closed', tags(tier, look));
}

/** The small nudge faded away by itself. Not counted as a close. */
export function noteFaded(tier: Tier, look: PopupLook) {
  logPopup('pack_popup_faded', tags(tier, look));
}

/** "See the packs" was tapped. */
export function noteTapped(tier: Tier, look: PopupLook, now = Date.now()) {
  load().tappedAt = now;
  save();
  logPopup('pack_popup_tapped', tags(tier, look));
}

/** A pack was just bought. If a pop-up was tapped in the last day, it gets the credit. */
export function noteBought(tier: Tier, now = Date.now()) {
  const st = load();
  if (!st.lastLook || !st.tappedAt || now - st.tappedAt > CREDIT_MS) return;
  logPopup('pack_popup_bought', tags(tier, st.lastLook));
  st.tappedAt = 0;
  save();
}

/** When a pop-up about buying last showed, so the share pop-up never lands right after it. */
export function lastPackPopupAt(): number {
  return Math.max(load().lastShownAt, giftShownAt());
}

/** For testing on a phone: forget everything. */
export function resetPopupForTesting() {
  state = { ...START };
  save();
}

export type LargeStory = {
  /** Guides Large adds for this person. */
  extra: number;
  /** The three topics it adds the most guides on, biggest first. */
  topics: { id: string; title: string; count: number }[];
  /** Guides in each pack, for the levels card. */
  counts: { small: number; medium: number; large: number };
  /** How many times bigger Large is than what they have now, e.g. 46. */
  times: number;
};

/** The numbers every pop-up uses, from the real catalog. Null if Large adds nothing. */
export function largeStory(tier: Tier): LargeStory | null {
  if (tier === 'large') return null;
  const cat = getCatalog();
  const counts = {
    small: guideCount('small'),
    medium: guideCount('medium'),
    large: guideCount('large'),
  };
  const adds = whatPackAdds('large', tier === 'free' ? 'small' : 'medium');
  const extra = adds.extra;
  if (extra === 0) return null;
  const have = tier === 'free' ? counts.small : counts.medium;
  return {
    extra,
    topics: adds.topics.slice(0, 3),
    counts,
    times: have > 0 ? Math.floor(counts.large / have) : 0,
  };
}
