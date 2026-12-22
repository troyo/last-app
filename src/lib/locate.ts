// Asks the phone where it is. GPS works with no cell signal or Wi-Fi, it just
// needs a view of the sky and can take a minute.
import { LocationManager } from '@maplibre/maplibre-react-native';
import { Platform } from 'react-native';
import { File, Paths } from './fs';

// Set once the person has let us find them, so screens can locate them
// quietly later without springing the permission prompt on them unasked.
const GRANTED = new File(Paths.document, 'location-ok.json');

/** True if location has worked before, so asking again won't pop a prompt. */
export function canLocateQuietly(): boolean {
  try {
    return GRANTED.exists;
  } catch {
    return false;
  }
}

function rememberGranted() {
  try {
    if (!GRANTED.exists) GRANTED.writeSync('{"ok":true}');
  } catch {
    // only a convenience
  }
}

export type Fix = { lat: number; lon: number };

type Position = {
  coords: { latitude: number; longitude: number; accuracy?: number };
  timestamp?: number;
};

const toFix = (p: Position | null | undefined): Fix | null =>
  p && Number.isFinite(Number(p.coords?.latitude)) && Number.isFinite(Number(p.coords?.longitude))
    ? { lat: Number(p.coords.latitude), lon: Number(p.coords.longitude) }
    : null;

/** Meters the fix could be off by. Unknown counts as fine. */
const fuzz = (p: Position) => {
  const a = Number(p.coords?.accuracy);
  return Number.isFinite(a) && a > 0 ? a : 0;
};

/** True if the fix is known to be older than this, a few minutes unless told otherwise. */
const stale = (p: Position, limit = 5 * 60 * 1000) => {
  let ts = Number(p.timestamp);
  if (!Number.isFinite(ts) || ts <= 0) return false;
  if (ts < 1e12) ts *= 1000; // some phones report seconds
  return Date.now() - ts > limit;
};

/** For walking, where a fix from a few minutes ago can be blocks away. */
export const JUST_NOW = 30 * 1000;

// Good enough to tell which state you're in (about 2 miles).
const GOOD_ENOUGH = 3000;

// How long the phone's own "Allow location?" question may stay up before we stop waiting.
const ANSWER_MS = 120000;

/**
 * Asks for permission and waits for the answer. On a fresh iPhone, MapLibre's first call says
 * "no" straight away, while the question is still on screen (iOS reports "not decided yet" when
 * the location service starts, and it takes that as the answer). The second call waits for the
 * real one, and comes back at once if the answer really is no.
 */
async function allowed(): Promise<boolean> {
  const ok =
    (await LocationManager.requestPermissions()) ||
    (Platform.OS === 'ios' && (await LocationManager.requestPermissions()));
  refused = !ok;
  return ok;
}

let refused = false;
/** True if the last try failed because location is turned off for the app, not for lack of sky. */
export const locationRefused = () => refused;

/**
 * Listens for live updates. MapLibre shuts location off when its last listener leaves, a moment
 * later than it says it has, and a new listener added in that gap never hears anything. So the
 * old one goes quiet at once but only leaves after a few seconds, when any new one is in place.
 */
function listen(onUpdate: (p: Position) => void): () => void {
  let live = true;
  const hear = (p: Position) => {
    if (live) onUpdate(p);
  };
  LocationManager.addListener(hear as never);
  return () => {
    if (!live) return;
    live = false;
    setTimeout(() => {
      try {
        LocationManager.removeListener(hear as never);
      } catch {
        // already stopped
      }
    }, 3000);
  };
}

/**
 * Returns null if the person says no, or no fix arrives in time.
 *
 * MapLibre's getCurrentPosition() only returns the last location the phone
 * already had, which can be empty, rough (cell towers) or from hours ago and
 * somewhere else. We only trust it if it's recent and sharp. Otherwise we
 * listen for live updates and take the first sharp one. If time runs out we
 * use the sharpest live one we got rather than nothing. The clock starts once they've answered
 * the permission question, which has a longer limit of its own, so a screen can't get stuck.
 * `newest` is how old a saved fix may be to be used right away.
 */
export function locate(timeoutMs = 20000, newest?: number): Promise<Fix | null> {
  return new Promise((resolve) => {
    let finished = false;
    let stop: (() => void) | undefined;
    let best: { fix: Fix; fuzz: number } | null = null;
    let heard = false;
    const onUpdate = (p: Position) => {
      const fix = toFix(p);
      if (fix) heard = true;
      // An old fix could be from somewhere else entirely, so skip it.
      if (!fix || stale(p)) return;
      if (fuzz(p) <= GOOD_ENOUGH && !stale(p, newest)) return finish(fix);
      // Keep the sharpest so far in case nothing sharp arrives in time.
      if (!best || fuzz(p) < best.fuzz) best = { fix, fuzz: fuzz(p) };
    };
    const finish = (fix: Fix | null) => {
      if (finished) return;
      finished = true;
      if (fix) rememberGranted();
      clearTimeout(timer);
      later.forEach(clearTimeout);
      stop?.();
      resolve(fix);
    };
    const giveUp = () => finish(best?.fix ?? null);
    // A phone lying still can go quiet: the location service only speaks up again when it moves.
    // Turning it off and on makes it say where it is now.
    const nudge = () => {
      if (finished || heard) return;
      LocationManager.stop();
      setTimeout(() => LocationManager.start(), 500);
    };
    // Nothing newer has come, so it hasn't moved: a sharp fix from a few minutes ago still holds.
    const settle = () => {
      if (best && best.fuzz <= 150) finish(best.fix);
    };
    let timer = setTimeout(giveUp, ANSWER_MS);
    const later: ReturnType<typeof setTimeout>[] = [];

    (async () => {
      try {
        const ok = await allowed();
        if (finished) return;
        if (!ok) return finish(null);
        clearTimeout(timer);
        timer = setTimeout(giveUp, timeoutMs);
        // Use the phone's saved fix straight away if it's recent and sharp.
        const saved = (await LocationManager.getCurrentPosition()) as Position | undefined;
        const known = toFix(saved);
        if (finished) return;
        // Otherwise it's kept in case nothing better comes.
        if (saved && known) onUpdate(saved);
        if (finished) return;
        stop = listen(onUpdate);
        later.push(setTimeout(nudge, 3000), setTimeout(settle, 8000));
        // It can answer on the spot, before there was anything to stop.
        if (finished) {
          stop();
          later.forEach(clearTimeout);
        }
      } catch {
        finish(null);
      }
    })();
  });
}

/**
 * Keeps up with someone who is walking, for the arrow that points to help. Only call it once
 * they have said yes to location. Skips rough fixes, which would swing the arrow around.
 */
export function followMe(onMove: (fix: Fix) => void): () => void {
  const onUpdate = (p: Position) => {
    const fix = toFix(p);
    if (fix && !stale(p, JUST_NOW) && fuzz(p) <= 150) onMove(fix);
  };
  try {
    return listen(onUpdate);
  } catch {
    return () => {};
  }
}

/** Where you are, and how many meters that could be off by. */
export type Sharp = Fix & { off: number };

/**
 * For saving the spot you stand on. locate() is happy with a rough fix, but a car saved a mile
 * away is worse than none, so this keeps listening and hands over each one as it gets sharper.
 */
export function pinDown(onFix: (fix: Sharp) => void, onRefused: () => void): () => void {
  let gone = false;
  let stop: (() => void) | undefined;
  let nudge: ReturnType<typeof setTimeout> | undefined;
  let best: { off: number; when: number } | null = null;
  const onUpdate = (p: Position) => {
    const fix = toFix(p);
    if (gone || !fix || stale(p, JUST_NOW)) return;
    const off = fuzz(p);
    // A rougher one is only news when the last good one is getting old: they may have moved.
    if (best && off > best.off + 5 && Date.now() - best.when < 15000) return;
    best = { off, when: Date.now() };
    rememberGranted();
    onFix({ ...fix, off });
  };
  (async () => {
    try {
      const ok = await allowed();
      if (gone) return;
      if (!ok) return onRefused();
      const saved = (await LocationManager.getCurrentPosition()) as Position | undefined;
      if (gone) return;
      if (saved) onUpdate(saved);
      stop = listen(onUpdate);
      nudge = setTimeout(() => {
        if (gone || best) return;
        LocationManager.stop();
        setTimeout(() => LocationManager.start(), 500);
      }, 3000);
    } catch {
      if (!gone) onRefused();
    }
  })();
  return () => {
    gone = true;
    clearTimeout(nudge);
    stop?.();
  };
}
