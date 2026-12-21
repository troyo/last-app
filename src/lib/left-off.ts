// Where someone stopped in a step-by-step guide, so a phone call or a dropped phone doesn't
// send them back to step 1. Only the last guide is kept, and only for a day.
import { useSyncExternalStore } from 'react';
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
/** `step` counts from 0. Stopping on the first step isn't worth remembering. */
export function noteStep(id: string, step: number, total: number) {
  if (step > 0 && step < total) save({ id, step, at: Date.now() });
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
