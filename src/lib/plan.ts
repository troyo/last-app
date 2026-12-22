// What My plan is made of. The four checklists are steps: 3 days first, then 2 weeks, 3 months
// and a year. My plan works on one step at a time and sorts it by what it is for (water, food,
// light...), because "am I fine for water?" is how people think about it.

import type { Art } from './art';
import { Checklist, getChecklists, isDone, Item, itemKey, progressOf } from './checklists';
import { File, Paths } from './fs';

export type AreaId = 'water' | 'food' | 'power' | 'health' | 'warm' | 'people' | 'place';
export type PlanArea = {
  id: AreaId;
  title: string;
  short: string;
  art: Art;
  items: Item[];
  left: number;
};

// Full name, and one word for its tile.
const AREAS: [AreaId, string, string, Art][] = [
  ['water', 'Water', 'Water', 'jug'],
  ['food', 'Food', 'Food', 'cans'],
  ['power', 'Light and power', 'Light', 'lantern'],
  ['health', 'Health', 'Health', 'firstaid'],
  ['warm', 'Warmth and tools', 'Warmth', 'blankets'],
  ['people', 'Papers and people', 'Papers', 'papers'],
  ['place', 'Extra for where you live', 'Extra', 'where'],
];

// Lines that sit in a mixed section of their list.
const ITEM_AREA: Record<string, AreaId> = {
  water: 'water',
  bedding: 'warm',
  extinguisher: 'warm',
  axe: 'warm',
  woodstove: 'warm',
  seeds: 'food',
  sprouts: 'food',
  tools: 'warm',
  shortwave: 'power',
  twoway: 'power',
};
// Everything else goes by the first words of its section. Sections not named here are food.
const SECTION_AREA: [string, AreaId][] = [
  ['Water and food', 'food'],
  ['Water', 'water'],
  ['Light', 'power'],
  ['Cooking, heat', 'power'],
  ['Heat, cooking', 'power'],
  ['Health', 'health'],
  ['Warmth', 'warm'],
  ['Clothing', 'warm'],
  ['Papers', 'people'],
  ['Staying sane', 'people'],
  ['Keeping going', 'people'],
  ['News', 'people'],
];

/** The step they're on: the first list with something still missing. */
export function currentStep(): Checklist {
  const lists = getChecklists();
  return (
    lists.find((l) => {
      const p = progressOf(l);
      return p.done < p.total;
    }) ?? lists[lists.length - 1]
  );
}

/** One step sorted by what it's for, leaving out areas it has nothing in. */
export function areasOf(list: Checklist): PlanArea[] {
  const found = new Map<AreaId, Item[]>();
  for (const g of list.groups)
    for (const item of g.items) {
      const id: AreaId = g.forYou
        ? 'place'
        : (ITEM_AREA[item.id] ??
          SECTION_AREA.find(([start]) => g.title.startsWith(start))?.[1] ??
          'food');
      found.set(id, [...(found.get(id) ?? []), item]);
    }
  return AREAS.flatMap(([id, title, short, art]) => {
    const items = found.get(id);
    if (!items) return [];
    return [
      {
        id,
        title,
        short,
        art,
        items,
        left: items.filter((i) => !isDone(itemKey(list.id, i.id))).length,
      },
    ];
  });
}

// ---------- The home check: "do you already have this?" ----------
// Only what they said they don't have is kept here. What they have is a tick on the list.

const FILE = new File(Paths.document, 'home-check.json');
let asked: Set<string> | null = null;
const load = (): Set<string> => {
  if (!asked) {
    asked = new Set();
    try {
      if (FILE.exists) asked = new Set(JSON.parse(FILE.textSync()) as string[]);
    } catch {
      // start fresh
    }
  }
  return asked;
};
/** Remember that this one is missing, so the check doesn't ask again. */
export function markMissing(key: string, missing: boolean) {
  const set = load();
  if (missing) set.add(key);
  else set.delete(key);
  try {
    FILE.writeSync(JSON.stringify([...set]));
  } catch {
    // not worth interrupting anyone over
  }
}
/** Lines of a step they haven't answered yet, in the order of its areas. */
export const unasked = (list: Checklist): Item[] =>
  areasOf(list)
    .flatMap((a) => a.items)
    .filter((i) => {
      const key = itemKey(list.id, i.id);
      return !isDone(key) && !load().has(key);
    });
