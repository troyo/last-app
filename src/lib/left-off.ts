// Where someone stopped in a step-by-step guide, so a phone call or a dropped phone doesn't
// send them back to step 1. Only the last guide is kept, and only for a day.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { File, Paths } from './fs';

export type LeftOff = { id: string; step: number; at: number };

const FILE = new File(Paths.document, 'left-off.json');
const DAY = 24 * 3600000;
let last: LeftOff | null | undefined;
const subs = new Set<() => void>();

function load(): LeftOff | null {
  if (last === undefined) {
    try {
      const saved = FILE.exists ? (JSON.parse(FILE.textSync()) as Partial<LeftOff>) : {};
      last = saved.id && saved.step && saved.at ? (saved as LeftOff) : null;
    } catch {
      last = null;
    }
  }
  if (last && Date.now() - last.at > DAY) last = null;
  return last ?? null;
}

function save(next: LeftOff | null) {
  last = next;
  try {
    FILE.writeSync(JSON.stringify(next ?? {}));
  } catch {
    // still remembered until the app closes
  }
  subs.forEach((f) => f());
}

export const leftOff = load;
/** The card someone cleared away, so it goes at once wherever it is showing. */
let cleared = 0;
export function clearLeftOff() {
  cleared = load()?.at ?? 0;
  save(null);
}
/**
 * `step` counts from 0. Stopping on the first step isn't worth remembering, and someone who
 * got to the last one is done.
 */
export function noteStep(id: string, step: number, total: number) {
  if (step > 0 && step < total - 1) save({ id, step, at: Date.now() });
  else if (load()?.id === id) save(null);
}
export const useLeftOff = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    load,
    load,
  );

/**
 * The same, for a page whose "pick up where you left off" card sits above other things.
 * Coming back from a guide has to land on the same spot, so the card only appears or goes
 * while the page is near its top. `live` skips that (open like a book, nothing is pushed down).
 */
export function useSettledLeftOff(live: boolean) {
  const now = useLeftOff();
  const [shown, setShown] = useState(now);
  const nearTop = useRef(true);
  const sameHeight = !!shown === !!now;
  useEffect(() => {
    if (nearTop.current || sameHeight) setShown(now);
  }, [now, sameHeight]);
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      nearTop.current = e.nativeEvent.contentOffset.y < 40;
      if (nearTop.current) setShown(now);
    },
    [now],
  );
  const left = live ? now : shown;
  return { left: left && left.at !== cleared ? left : null, onScroll };
}
