// How long the water and food at home would last. People count what they really have ("6 jugs"),
// so 5 gallons counts for something even when the list asks for 12. Kept on this phone only.

import { getChecklists, isDone, itemKey, toggle } from './checklists';
import { File, Paths } from './fs';
import { getProfile, waterPerDay } from './place';
import { markMissing } from './plan';

export type Count = {
  /** 1-gallon jugs. */
  jugs: number;
  /** Cases of 24 small bottles. */
  cases: number;
  /** 5-gallon jugs. */
  big: number;
  /** Single 16.9-ounce bottles. */
  bottles: number;
  /** 1-liter bottles. */
  liters: number;
  /** 55-gallon drums. */
  drums: number;
  /** Days everyone at home could eat with no power and no shops. */
  food: number;
  /** When it was last counted (ms). 0 = never. */
  at: number;
};

/** Gallons in one of each. A case is 24 bottles of 16.9 ounces. */
export const HOLDS = { bottles: 0.132, liters: 0.264, jugs: 1, cases: 3.17, big: 5, drums: 55 };
const NONE: Count = {
  jugs: 0,
  cases: 0,
  big: 0,
  bottles: 0,
  liters: 0,
  drums: 0,
  food: 0,
  at: 0,
};
/** The marks people work toward, in days. */
const MARKS = [3, 7, 14, 30, 90, 365];
// How many days of water and food each list asks for.
const DAYS: Record<string, number> = { '3-days': 3, '2-weeks': 14, '3-months': 30 };

const FILE = new File(Paths.document, 'home-count.json');
let cache: Count | null = null;
export function getCount(): Count {
  if (cache) return cache;
  try {
    cache = FILE.exists
      ? { ...NONE, ...(JSON.parse(FILE.textSync()) as Partial<Count>) }
      : { ...NONE };
  } catch {
    cache = { ...NONE };
  }
  return cache;
}

export const gallonsOf = (c: Count) =>
  (Object.keys(HOLDS) as (keyof typeof HOLDS)[]).reduce((n, k) => n + c[k] * HOLDS[k], 0);
/** Gallons everyone at home uses in a day. */
export const perDay = () => Math.max(1, getProfile()?.people ?? 1) * waterPerDay(getProfile());
// The longest list with this line ticked. A tick there means they have that much.
const ticked = (id: 'water' | 'food') =>
  Math.max(
    0,
    ...getChecklists().map((l) =>
      DAYS[l.id] &&
      (id === 'water' || l.id === '3-days') &&
      l.groups.some((g) => g.items.some((i) => i.id === id)) &&
      isDone(itemKey(l.id, id))
        ? DAYS[l.id]
        : 0,
    ),
  );

export const waterDaysOf = (c: Count) => Math.floor(gallonsOf(c) / perDay() + 0.001);

export function saveCount(c: Omit<Count, 'at'>) {
  cache = { ...c, at: Date.now() };
  try {
    FILE.writeSync(JSON.stringify(cache));
  } catch {
    // keep going with what is in memory
  }
  // The lists say the same thing as the count. Longest first: a tick on a long list counts on
  // the shorter ones.
  const match = (listId: string, id: string, enough: boolean) => {
    const key = itemKey(listId, id);
    if (isDone(key) !== enough) toggle(key);
    markMissing(key, !enough);
  };
  for (const l of [...getChecklists()].reverse())
    if (DAYS[l.id] && l.groups.some((g) => g.items.some((i) => i.id === 'water')))
      match(l.id, 'water', waterDaysOf(cache) >= DAYS[l.id]);
  match('3-days', 'food', c.food >= 3);
}

/** Days of water and food at home, and what gets them to the next mark. */
export function homeLasts() {
  const c = getCount();
  const water = Math.max(waterDaysOf(c), ticked('water'));
  const food = Math.max(c.food, ticked('food'));
  const days = Math.min(water, food);
  const mark = MARKS.find((m) => m > days);
  const short: 'water' | 'food' = water <= food ? 'water' : 'food';
  return {
    counted: c.at > 0,
    water,
    food,
    days,
    short,
    mark,
    /** Gallons still missing to reach the mark. */
    gallons: mark
      ? Math.max(0, Math.ceil(mark * perDay() - Math.max(gallonsOf(c), water * perDay())))
      : 0,
  };
}

export const daysWords = (n: number) =>
  n >= 365 ? 'A year' : n === 0 ? 'Under a day' : n === 1 ? '1 day' : `${n} days`;
