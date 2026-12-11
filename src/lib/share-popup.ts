// The occasional "send Last App to a friend" pop-up (Troy, 2026-12-09: "a popup randomly for
// free users only to share"). When it may show is decided here; components/SharePrompt.tsx
// draws it. The rules keep it rare and polite:
//
// - Free users only (no pack bought).
// - Not before the 3rd time someone opens the app (an "open" = back in the app after 30+
//   minutes away), and then only by chance: about 1 open in 4.
// - At most once every 10 days, and never within 2 days of the pack pop-up.
// - Never over a first aid card, "Show me", or the setup screens (the host checks the page).
// - After 3 closes it stops for good. After someone shares, it waits 30 days.
//
// Showing, sharing and closing are logged to Meta like the pack pop-up (see logPopup).

import { File, Paths } from './fs';
import { logPopup as metaPopup } from './meta-ads';
import { trackPopup } from './analytics';
import { lastPackPopupAt } from './pack-popup';
import { Tier } from './purchases';

// Pop-up events go to both Meta (ads) and Google Analytics (use).
function logPopup(event: string, tags: Record<string, string | number>) {
  metaPopup(event, tags);
  trackPopup(event, tags);
}

const DAY_MS = 24 * 3600 * 1000;
const OPEN_GAP_MS = 30 * 60 * 1000;
const FIRST_OPEN = 3;
const CHANCE = 0.25;
const COOLDOWN_DAYS = 10;
const AFTER_SHARE_DAYS = 30;
const AFTER_PACK_POPUP_DAYS = 2;
const MAX_CLOSES = 3;

type State = {
  opens: number;
  lastActiveAt: number;
  lastShownAt: number;
  lastSharedAt: number;
  shown: number;
  closes: number;
};
const START: State = {
  opens: 0,
  lastActiveAt: 0,
  lastShownAt: 0,
  lastSharedAt: 0,
  shown: 0,
  closes: 0,
};

const FILE = new File(Paths.document, 'share-popup.json');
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
  } catch {}
}

/**
 * Call when the app opens or comes back to the front. Returns true if the pop-up should show
 * now (and counts it as shown).
 */
export function noteAppOpened(tier: Tier, now = Date.now(), roll = Math.random()): boolean {
  const st = load();
  if (now - st.lastActiveAt > OPEN_GAP_MS) st.opens += 1;
  st.lastActiveAt = now;
  save();
  if (tier !== 'free') return false;
  if (st.closes >= MAX_CLOSES) return false;
  if (st.opens < FIRST_OPEN) return false;
  if (now - st.lastShownAt < COOLDOWN_DAYS * DAY_MS) return false;
  if (now - st.lastSharedAt < AFTER_SHARE_DAYS * DAY_MS) return false;
  if (now - lastPackPopupAt() < AFTER_PACK_POPUP_DAYS * DAY_MS) return false;
  if (roll >= CHANCE) return false;
  st.shown += 1;
  st.lastShownAt = now;
  save();
  logPopup('share_popup_shown', { show_number: st.shown, opens: st.opens });
  return true;
}

/** Keeps "time in the app" fresh, so a quick switch away doesn't count as a new open. */
export function noteAppLeft(now = Date.now()) {
  load().lastActiveAt = now;
  save();
}

export function noteShareClosed() {
  load().closes += 1;
  save();
  logPopup('share_popup_closed', { show_number: load().shown });
}

export function noteShareTapped(now = Date.now()) {
  load().lastSharedAt = now;
  save();
  logPopup('share_popup_tapped', { show_number: load().shown });
}
