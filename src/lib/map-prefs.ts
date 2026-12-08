// Which kinds of places the maps show (hospitals, clinics, shelters...). Kept on the
// phone so a choice made on the Maps page also holds on every map you open.
import { useSyncExternalStore } from 'react';
import { File, Paths } from './fs';
import { KINDS, PlaceKind } from './places-db';

const FILE = new File(Paths.document, 'map-filters.json');
const DEFAULT: PlaceKind[] = KINDS.filter((k) => k.on).map((k) => k.id);
const listeners = new Set<() => void>();
let shown: PlaceKind[] | null = null;

function load(): PlaceKind[] {
  if (shown === null) {
    shown = DEFAULT;
    try {
      if (FILE.exists) {
        const ids = JSON.parse(FILE.textSync()) as string[];
        shown = KINDS.map((k) => k.id).filter((id) => ids.includes(id));
      }
    } catch {
      // start from the defaults
    }
  }
  return shown;
}

function set(next: PlaceKind[]) {
  // Keep the usual order, whatever order things were switched in.
  shown = KINDS.map((k) => k.id).filter((id) => next.includes(id));
  try {
    FILE.writeSync(JSON.stringify(shown));
  } catch {
    // only a convenience
  }
  listeners.forEach((l) => l());
}

export const toggleKind = (id: PlaceKind) =>
  set(load().includes(id) ? load().filter((k) => k !== id) : [...load(), id]);
export const showAllKinds = () => set(KINDS.map((k) => k.id));
export const hideAllKinds = () => set([]);

/** The kinds switched on right now; the screen redraws when they change. */
export function useShownKinds(): PlaceKind[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    load,
    load,
  );
}
