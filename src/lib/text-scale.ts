// "Bigger text" for the whole app (Settings). Separate from the A- / A+ buttons inside a
// guide, which only change that guide's reading size.
import { useSyncExternalStore } from 'react';
import { File, Paths } from './fs';

export const TEXT_SCALES = [
  { name: 'Regular', by: 1 },
  { name: 'Large', by: 1.12 },
  { name: 'Extra large', by: 1.25 },
];

const FILE = new File(Paths.document, 'text-scale.json');
let at: number | null = null;
const subs = new Set<() => void>();

export function getTextScale(): number {
  if (at === null) {
    at = 0;
    try {
      if (FILE.exists) at = Number(JSON.parse(FILE.textSync()).at) || 0;
    } catch {
      // regular size
    }
    at = Math.min(Math.max(Math.round(at), 0), TEXT_SCALES.length - 1);
  }
  return at;
}

export function setTextScale(next: number) {
  at = Math.min(Math.max(Math.round(next), 0), TEXT_SCALES.length - 1);
  try {
    FILE.writeSync(JSON.stringify({ at }));
  } catch {
    // stays for this session at least
  }
  subs.forEach((f) => f());
}

const watch = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

/** How much to multiply every text size by. Redraws whoever asks when it changes. */
export function useTextScale(): number {
  return TEXT_SCALES[useSyncExternalStore(watch, getTextScale, getTextScale)].by;
}
