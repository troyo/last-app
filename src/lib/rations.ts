// The sums behind "Make food last". Calories are rounded from the USDA's FoodData Central: what
// the label on an ordinary one says, give or take.
import { useSyncExternalStore } from 'react';
import { File, Paths } from './fs';

export type Food = {
  id: string;
  name: string;
  /** What one of them is, in the box where they type how many. */
  unit: [one: string, many: string];
  /** Said next to the box, when the size matters. */
  size?: string;
  calories: number;
};

export const FOODS: Food[] = [
  { id: 'rice', name: 'Rice, pasta, oats or flour', unit: ['pound', 'pounds'], calories: 1650 },
  { id: 'beans', name: 'Dry beans or lentils', unit: ['pound', 'pounds'], calories: 1550 },
  { id: 'pb', name: 'Peanut butter', unit: ['jar', 'jars'], size: '16 oz jars', calories: 2650 },
  { id: 'soup', name: 'Soup, chili or ravioli', unit: ['can', 'cans'], calories: 400 },
  { id: 'canbeans', name: 'Canned beans', unit: ['can', 'cans'], calories: 350 },
  { id: 'meat', name: 'Canned meat or fish', unit: ['can', 'cans'], calories: 200 },
  { id: 'veg', name: 'Canned vegetables or fruit', unit: ['can', 'cans'], calories: 150 },
  { id: 'cereal', name: 'Cereal or crackers', unit: ['box', 'boxes'], calories: 1600 },
  { id: 'bars', name: 'Granola or protein bars', unit: ['bar', 'bars'], calories: 200 },
  { id: 'oil', name: 'Cooking oil', unit: ['quart', 'quarts'], calories: 7700 },
  { id: 'sugar', name: 'Sugar or honey', unit: ['pound', 'pounds'], calories: 1600 },
  { id: 'mre', name: 'MREs', unit: ['meal', 'meals'], calories: 1250 },
];

export type Larder = { have: Record<string, number>; adults: number; kids: number; days: number };

/** What an adult needs; a child under 7 about half. The same numbers as the Ration card. */
export const FULL = 2000;
/** Under this, an adult soon gets too weak to work: half shares, on the Ration card. */
export const LOW = 1000;

export const caloriesIn = (have: Larder['have']) =>
  FOODS.reduce((sum, f) => sum + (have[f.id] ?? 0) * f.calories, 0);

/** How many days it lasts with everyone eating their fill. */
export const fullDays = (l: Larder) =>
  Math.floor(caloriesIn(l.have) / ((l.adults + l.kids / 2) * FULL));

/** Calories a day for each adult, to make it last that long. */
export const shareFor = (l: Larder) =>
  Math.min(FULL, Math.floor(caloriesIn(l.have) / ((l.adults + l.kids / 2) * l.days) / 50) * 50);

/** Part of the food used a day. Less than days^-1 when there is more than enough. */
const useEachDay = (l: Larder) =>
  Math.min(1 / l.days, ((l.adults + l.kids / 2) * FULL) / caloriesIn(l.have));

/** "1½ pounds a day", "1 can every 3 days". */
export function dailyWords(f: Food, l: Larder): string {
  const each = (l.have[f.id] ?? 0) * useEachDay(l);
  // Always rounded down, so it never runs out early.
  if (each >= 1) {
    const half = Math.floor(each * 2) / 2;
    const n = `${Math.floor(half)}${half % 1 ? '½' : ''}`;
    return `${n} ${f.unit[half > 1 ? 1 : 0]} a day`;
  }
  const every = Math.ceil(1 / each - 1e-9);
  return every === 1 ? `1 ${f.unit[0]} a day` : `1 ${f.unit[0]} every ${every} days`;
}

const FILE = new File(Paths.document, 'larder.json');
let now: Larder | null | undefined;
const subs = new Set<() => void>();

function load(): Larder | null {
  if (now === undefined) {
    try {
      const v = FILE.exists ? (JSON.parse(FILE.textSync()) as Larder) : null;
      now = v && v.have && v.adults > 0 && v.days > 0 ? v : null;
    } catch {
      now = null;
    }
  }
  return now ?? null;
}
export function saveLarder(next: Larder) {
  now = next;
  try {
    FILE.writeSync(JSON.stringify(next));
  } catch {
    // still works until the app closes
  }
  subs.forEach((f) => f());
}
const watch = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export const useLarder = () => useSyncExternalStore(watch, load, load);
