// Asks for a star rating with Apple's own pop-up (tap the stars, done, never leaves the app).
// Apple's rule (guideline 5.6.3): never ask on first launch or during setup. People must have
// used the app enough to know whether they like it. So we ask once, right after someone closes
// a guide, and only when they have read a few guides and have had the app for a couple of days.
// Apple still decides whether the pop-up really shows (at most three times a year per person,
// and never in TestFlight builds).
import * as StoreReview from 'expo-store-review';
import { trackUse } from './analytics';
import { File, Paths } from './fs';
import { lastPackPopupAt } from './pack-popup';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Guides someone must have read before we ask. */
export const MIN_GUIDES = 3;
/** Days the app must have been in use before we ask. */
export const MIN_DAYS = 2;
// Never right on top of one of our own pop-ups.
const AFTER_POPUP_MS = 60 * 1000;
// Someone reading first aid may be in the middle of an emergency. Leave them alone.
const QUIET_TOPICS = new Set(['first-aid']);

// Older versions asked during setup and left this file behind. Those people are not asked again.
const ASKED = new File(Paths.document, 'rating-asked.json');
const FILE = new File(Paths.document, 'rating-progress.json');

type State = { firstAt: number; guides: number };
let cache: State | null = null;

function load(now: number): State {
  if (cache) return cache;
  try {
    if (FILE.exists) cache = JSON.parse(FILE.textSync()) as State;
  } catch {
    // unreadable: start over below
  }
  if (!cache || typeof cache.firstAt !== 'number' || typeof cache.guides !== 'number') {
    cache = { firstAt: now, guides: 0 };
  }
  return cache;
}

function save() {
  try {
    FILE.writeSync(JSON.stringify(cache));
  } catch {
    // not worth interrupting anyone over
  }
}

function alreadyAsked(): boolean {
  try {
    return ASKED.exists;
  } catch {
    return true; // if we can't tell, don't nag
  }
}

/** Whether this person has used the app enough for us to ask. */
export function readyToAsk(st: State, topic: string, now: number, lastPopupAt: number): boolean {
  if (QUIET_TOPICS.has(topic)) return false;
  if (st.guides < MIN_GUIDES) return false;
  if (now - st.firstAt < MIN_DAYS * DAY_MS) return false;
  if (now - lastPopupAt < AFTER_POPUP_MS) return false;
  return true;
}

/** Call when someone closes a guide. Counts it, and asks for a rating once they've used the app enough. */
export function noteGuideReadForRating(topic: string, now = Date.now()) {
  if (alreadyAsked()) return;
  const st = load(now);
  st.guides += 1;
  save();
  if (!readyToAsk(st, topic, now, lastPackPopupAt())) return;
  try {
    ASKED.writeSync(JSON.stringify({ at: new Date(now).toISOString() }));
  } catch {
    return; // couldn't remember it, so don't risk asking again and again
  }
  // Wait for the guide to finish closing so the pop-up sits on top of a settled screen.
  setTimeout(async () => {
    try {
      if (await StoreReview.isAvailableAsync()) {
        trackUse('rating_prompt', { status: 'asked' });
        await StoreReview.requestReview();
      }
    } catch {
      // no store on this device, or Apple chose not to show it: nothing to do
    }
  }, 900);
}
