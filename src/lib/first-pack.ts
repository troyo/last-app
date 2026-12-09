// Remembers that we already offered the free guides during setup,
// so the offer is made once and never nags.
import { File, Paths } from './fs';
import { logSetupDone } from './meta-ads';
import { askForRatingOnce } from './rate';

const FILE = new File(Paths.document, 'first-pack.json');

// Checked once, then remembered: Home asks this every time it draws.
let offered = false;
export function packOffered(): boolean {
  if (offered) return true;
  try {
    offered = FILE.exists;
  } catch {
    offered = true; // if we can't tell, don't get in the way
  }
  return offered;
}

export function recordPackOffered() {
  try {
    FILE.writeSync(JSON.stringify({ at: new Date().toISOString() }));
    offered = true;
  } catch {
    // worst case we offer once more next time
  }
}

/** Setup is over: log it once and ask for the one star rating. Safe to call more than once. */
export function finishSetup(saved: boolean) {
  if (packOffered()) return;
  recordPackOffered();
  logSetupDone(saved);
  // Setup is finished: this is the one moment we ask for a star rating.
  askForRatingOnce();
}
