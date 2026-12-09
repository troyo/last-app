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
// Three looks take turns: the small nudge first (lightest), then the sheet, then the levels
// card. No prices on any of them (Troy): prices live on the packs page. They all anchor on the
// Large pack, the biggest and most impressive.

import { getCatalog, Item, itemsForPack } from './catalog';
import { File, Paths } from './fs';
import { Tier } from './purchases';
import { whatPackAdds } from './upgrade';

export type PopupLook = 'nudge' | 'sheet' | 'levels';
const ORDER: PopupLook[] = ['nudge', 'sheet', 'levels'];

const VISITS_BEFORE_FIRST = 3;
const VISIT_GAP_MS = 30 * 60 * 1000;
const COOLDOWN_MS = 7 * 24 * 3600 * 1000;
const MAX_CLOSES = 3;
// Topics where someone may be dealing with something serious. No sales pitch after those.
const QUIET_TOPICS = new Set(['first-aid']);

type State = {
  visits: number;
  lastGuideAt: number;
  lastShownAt: number;
  shown: number;
  closes: number;
};
const START: State = { visits: 0, lastGuideAt: 0, lastShownAt: 0, shown: 0, closes: 0 };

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
  const st = load();
  if (st.closes >= MAX_CLOSES) return false;
  if (st.visits < VISITS_BEFORE_FIRST) return false;
  if (now - st.lastShownAt < COOLDOWN_MS) return false;
  return true;
}

/** Call when someone leaves a guide. Shows a pop-up if the rules allow it. */
export function noteGuideClosed(tier: Tier, item: Pick<Item, 'topic'>, now = Date.now()) {
  openGuides = Math.max(0, openGuides - 1);
  if (openGuides > 0) return;
  if (!canShow(tier, item, now) || listeners.size === 0) return;
  const st = load();
  const look = ORDER[st.shown % ORDER.length];
  st.shown += 1;
  st.lastShownAt = now;
  save();
  listeners.forEach((fn) => fn(look));
}

/** X, "Not now", swipe down or a tap outside. Three of these and it never comes back. */
export function noteClosed() {
  load().closes += 1;
  save();
}

/** For testing on a phone: forget everything. */
export function resetPopupForTesting() {
  state = { ...START };
  save();
}

export type LargeStory = {
  /** Guides Large adds for this person. */
  extra: number;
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
    small: itemsForPack('small', cat).length,
    medium: itemsForPack('medium', cat).length,
    large: itemsForPack('large', cat).length,
  };
  const extra = whatPackAdds('large', tier === 'free' ? 'small' : 'medium').extra;
  if (extra === 0) return null;
  const have = tier === 'free' ? counts.small : counts.medium;
  return { extra, counts, times: have > 0 ? Math.round(counts.large / have) : 0 };
}
