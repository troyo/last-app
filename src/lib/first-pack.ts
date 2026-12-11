// Remembers that setup has been finished on this phone, so its last pages (ready.tsx)
// are shown once and never again.
import { File, Paths } from './fs';
import { logSetupDone } from './meta-ads';
import { trackSetupDone } from './analytics';

const FILE = new File(Paths.document, 'first-pack.json');

// Checked once, then remembered: Home asks this every time it draws.
let done = false;
export function setupDone(): boolean {
  if (done) return true;
  try {
    done = FILE.exists;
  } catch {
    done = true; // if we can't tell, don't get in the way
  }
  return done;
}

/** Setup is over: remember it and log it once. Safe to call more than once. */
export function finishSetup(saved: boolean) {
  if (setupDone()) return;
  try {
    FILE.writeSync(JSON.stringify({ at: new Date().toISOString() }));
  } catch {
    // worst case the last pages show once more next time
  }
  done = true;
  logSetupDone(saved);
  trackSetupDone(saved);
}
