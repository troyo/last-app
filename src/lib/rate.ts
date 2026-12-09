// Asks for a star rating with Apple's own pop-up (tap the stars, done, never leaves the app).
// We ask once, over the "You're all set" page at the end of setup. Apple decides whether the pop-up really shows
// (at most three times a year per person, and never in TestFlight builds).
import * as StoreReview from 'expo-store-review';
import { File, Paths } from './fs';

const FILE = new File(Paths.document, 'rating-asked.json');

function alreadyAsked(): boolean {
  try {
    return FILE.exists;
  } catch {
    return true; // if we can't tell, don't nag
  }
}

/** Show the rating pop-up shortly after the page appears. Safe to call more than once. */
export function askForRatingOnce(delayMs = 900) {
  if (alreadyAsked()) return;
  try {
    FILE.writeSync(JSON.stringify({ at: new Date().toISOString() }));
  } catch {
    return; // couldn't remember it, so don't risk asking again and again
  }
  // Wait for the page to settle so the pop-up sits on top of a finished screen.
  setTimeout(async () => {
    try {
      if (await StoreReview.isAvailableAsync()) await StoreReview.requestReview();
    } catch {
      // no store on this device, or Apple chose not to show it: nothing to do
    }
  }, delayMs);
}
