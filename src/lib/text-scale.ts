// "Bigger text" for the whole app (Settings). Separate from the A- / A+ buttons inside a
// guide, which only change that guide's reading size.
import { createContext, useContext, useSyncExternalStore } from 'react';
import { File, Paths } from './fs';

export const TEXT_SCALES = [
  { name: 'Regular', by: 1 },
  { name: 'Large', by: 1.12 },
  { name: 'Extra large', by: 1.25 },
  { name: 'Huge', by: 1.45 },
  { name: 'Largest', by: 1.7 },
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

/** Which size is picked: its place in TEXT_SCALES. Redraws whoever asks when it changes. */
export const useTextSize = (): number => useSyncExternalStore(watch, getTextScale, getTextScale);

/** The most a page lets text grow, for one whose words have to stay side by side. */
export const MostText = createContext(Infinity);

/** How much to multiply every text size by. Redraws whoever asks when it changes. */
export function useTextScale(): number {
  return Math.min(TEXT_SCALES[useTextSize()].by, useContext(MostText));
}
