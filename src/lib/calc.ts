// The sums behind the calculators on the Prep page. Amounts match the checklists.
import type { Art } from './art';
import { File, Paths } from './fs';
import { getProfile, waterPerDay } from './place';

export type CalcId = 'water' | 'food' | 'bleach' | 'phone' | 'fuel' | 'mre' | 'generator';

type Calc = { id: CalcId; title: string; short: string; art: Art };

export const CALCS: Calc[] = [
  { id: 'water', title: 'Water to store', short: 'Water', art: 'jug' },
  { id: 'food', title: 'Food to store', short: 'Food', art: 'cans' },
  { id: 'bleach', title: 'Clean water with bleach', short: 'Clean water', art: 'nowater' },
  { id: 'phone', title: 'Keep phones charged', short: 'Phone power', art: 'powerbank' },
  { id: 'fuel', title: 'Cooking fuel', short: 'Cooking fuel', art: 'cook' },
];

/** Bigger things to buy, each with its own section on the Prep page. */
export const BUYS: (Calc & { sub: string })[] = [
  {
    id: 'mre',
    title: 'MREs',
    short: 'MREs',
    art: 'mre',
    sub: 'Full meals, no cooking',
  },
  {
    id: 'generator',
    title: 'Generator',
    short: 'Generator',
    art: 'generator',
    sub: 'What size, and safe use',
  },
];

/** The lengths of time to plan for. */
export const LENGTHS = [
  { days: 3, title: '3 days' },
  { days: 7, title: '1 week' },
  { days: 14, title: '2 weeks' },
  { days: 30, title: '1 month' },
  { days: 90, title: '3 months' },
];

/** Gallons a person needs each day here: more where it's hot. */
export const perPerson = () => waterPerDay(getProfile());
/**
 * Gallons a day: about an ounce for each pound a dog weighs, so half a gallon at 60 pounds. A
 * cat or a 20-pound dog needs 20 ounces at most (Hill's Pet).
 */
const BIG_DOG = 0.5;
const LITTLE_PET = 0.15;

export const waterFor = (people: number, big: number, little: number, days: number) =>
  Math.ceil((people * perPerson() + big * BIG_DOG + little * LITTLE_PET) * days);

/** 24 bottles of 16.9 ounces is 3.17 gallons. */
export const casesFor = (gallons: number) => Math.ceil(gallons / 3.17);

// Pounds (quarts for oil) that feed one adult for 90 days: the 3-month list in checklists.ts.
const FOR_90: { name: string; each: number; unit: string; one: string }[] = [
  { name: 'Rice, oats, pasta, flour', each: 100, unit: 'lb', one: 'lb' },
  { name: 'Dried beans and lentils', each: 15, unit: 'lb', one: 'lb' },
  { name: 'Sugar or honey', each: 15, unit: 'lb', one: 'lb' },
  { name: 'Powdered milk', each: 4, unit: 'lb', one: 'lb' },
  { name: 'Cooking oil', each: 2.5, unit: 'quarts', one: 'quart' },
  { name: 'Salt', each: 2, unit: 'lb', one: 'lb' },
];

/** What to buy. Children under 7 eat about half as much. */
export function foodFor(adults: number, kids: number, days: number) {
  const share = ((adults + kids / 2) * days) / 90;
  return FOR_90.map((f) => {
    const raw = f.each * share;
    const n = raw >= 10 ? Math.ceil(raw) : Math.ceil(raw * 2) / 2;
    return { name: f.name, amount: `${n.toLocaleString()} ${n <= 1 ? f.one : f.unit}` };
  });
}
/** About 2,000 calories a day for an adult, half for a small child. */
export const caloriesFor = (adults: number, kids: number, days: number) =>
  Math.round((adults + kids / 2) * days * 2000);

/** Drops of plain, unscented bleach (EPA: 8 a gallon at 6%, 6 at 8.25%, double if cloudy or very cold). */
export const dropsFor = (gallons: number, strong: boolean, cloudy: boolean) =>
  gallons * (strong ? 6 : 8) * (cloudy ? 2 : 1);

/** Full charges from a power bank: about 60% of what's printed on it reaches a 4,500 mAh phone. */
export const chargesFrom = (mah: number) => (mah * 0.6) / 4500;
/** Days one charge lasts: airplane mode, only opened now and then. */
export const DAYS_A_CHARGE = 3;

/** 1-pound propane bottles, each good for about 2 hours on one burner. */
export const bottlesFor = (minutesADay: number, days: number) =>
  Math.ceil((minutesADay * days) / 120);

// MREs. The website's MRE page uses these same numbers, so change both together.
// About 1,250 calories, 12 to a case, 22 lb a case, 3 years at 80°F (Defense Logistics Agency).
export const MRE = { calories: 1250, inCase: 12, casePounds: 22 };
/** Two a day covers someone resting at home, three hard work or cold. A small child eats half. */
export const mresFor = (adults: number, kids: number, days: number, hard: boolean) =>
  Math.ceil((adults + kids / 2) * days * (hard ? 3 : 2));

/** How long an MRE keeps, by where it's stored (USDA for the first and last, US Navy between). */
export const MRE_KEEPS: { art: Art; title: string; sub: string; keeps: string }[] = [
  { art: 'basement', title: 'Cool basement', sub: 'About 60°F', keeps: '7 years or more' },
  { art: 'closet', title: 'Warm closet', sub: 'About 80°F', keeps: '3 years' },
  { art: 'garage', title: 'Hot garage', sub: 'About 100°F', keeps: '6 months' },
  { art: 'hotcar', title: 'Car in summer', sub: 'About 120°F', keeps: '1 month' },
];

// Watts to run, and to start, for common things. Things with a motor pull far more for the
// second they start: `start` is the running watts and that surge added up. From the EWEB and
// Honda wattage guides, the Sam's Club chart (central AC, washer, dryers, dishwasher, box fan),
// Home Depot (hot plate), hvac.com (small window AC) and ResMed (CPAP, rounded up from 34).
// The website uses the same numbers, so change both together.
export type Load = {
  id: string;
  title: string;
  art: Art;
  run: number;
  start: number;
  /** Part of the house's own wiring: it can't be plugged into a generator. */
  wired?: boolean;
};
export const LOADS: { title: string; items: Load[] }[] = [
  {
    title: 'The basics',
    items: [
      { id: 'fridge', title: 'Fridge', art: 'fridge', run: 700, start: 2900 },
      { id: 'freezer', title: 'Separate freezer', art: 'freezer', run: 700, start: 2900 },
      { id: 'small', title: 'Lights, phones and Wi‑Fi', art: 'bulb', run: 200, start: 200 },
      { id: 'cpap', title: 'CPAP machine', art: 'cpap', run: 50, start: 50 },
      { id: 'garage', title: 'Garage door opener', art: 'garage', run: 720, start: 1420 },
    ],
  },
  {
    title: 'Cooling and heating',
    items: [
      { id: 'fan', title: 'Box fan', art: 'boxfan', run: 200, start: 200 },
      { id: 'ac-small', title: 'Window AC, small room', art: 'windowac', run: 600, start: 1800 },
      { id: 'ac', title: 'Window AC, big room', art: 'windowac', run: 1500, start: 2200 },
      {
        id: 'ac-central',
        title: 'Central AC, small home',
        art: 'centralac',
        run: 3800,
        start: 8750,
        wired: true,
      },
      {
        id: 'ac-central-big',
        title: 'Central AC, bigger home',
        art: 'centralac',
        run: 6000,
        start: 12700,
        wired: true,
      },
      { id: 'heater', title: 'Space heater', art: 'heater', run: 1500, start: 1500 },
      { id: 'furnace', title: 'Furnace fan', art: 'furnace', run: 700, start: 2100, wired: true },
    ],
  },
  {
    title: 'Water',
    items: [
      { id: 'sump', title: 'Sump pump', art: 'sump', run: 1050, start: 3250 },
      { id: 'well', title: 'Well pump', art: 'wellpump', run: 1000, start: 3000, wired: true },
      {
        id: 'water-heater',
        title: 'Electric water heater',
        art: 'waterheater',
        run: 4500,
        start: 4500,
        wired: true,
      },
    ],
  },
  {
    title: 'Kitchen',
    items: [
      { id: 'coffee', title: 'Coffee maker', art: 'coffee', run: 1000, start: 1000 },
      { id: 'microwave', title: 'Microwave', art: 'microwave', run: 1500, start: 1500 },
      { id: 'hotplate', title: 'Hot plate', art: 'hotplate', run: 1250, start: 1250 },
      { id: 'toaster', title: 'Toaster', art: 'toaster', run: 850, start: 850 },
      { id: 'dishwasher', title: 'Dishwasher', art: 'dishwasher', run: 1500, start: 3000 },
    ],
  },
  {
    title: 'TV, work and laundry',
    items: [
      { id: 'tv', title: 'TV', art: 'tv', run: 200, start: 200 },
      { id: 'laptop', title: 'Laptop', art: 'laptop', run: 60, start: 60 },
      { id: 'desktop', title: 'Desktop computer', art: 'desktop', run: 800, start: 800 },
      { id: 'washer', title: 'Washing machine', art: 'washer', run: 1150, start: 4600 },
      { id: 'dryer-gas', title: 'Gas dryer', art: 'dryer', run: 700, start: 2500 },
      {
        id: 'dryer',
        title: 'Electric dryer',
        art: 'dryer',
        run: 5400,
        start: 6750,
        wired: true,
      },
    ],
  },
];

/** Something they added themselves, with the watts from its label. */
export type OwnLoad = { id: string; title: string; run: number; start: number };
/** What they'd run at the same time: how many of each, kept on this phone only. */
export type Running = { counts: Record<string, number>; own: OwnLoad[] };

const FILE = new File(Paths.document, 'generator.json');
const FIRST: Running = { counts: { fridge: 1, small: 1 }, own: [] };
export function getRunning(): Running {
  try {
    if (FILE.exists) return { ...FIRST, ...(JSON.parse(FILE.textSync()) as Partial<Running>) };
  } catch {
    // start over
  }
  return FIRST;
}
export function saveRunning(r: Running) {
  try {
    FILE.writeSync(JSON.stringify(r));
  } catch {
    // it still works until the page is closed
  }
}

/** Everything running at once, plus the one biggest starting surge. */
export function generatorFor({ counts, own }: Running) {
  const on = [...LOADS.flatMap((g) => g.items), ...own].filter((l) => counts[l.id] > 0);
  const run = on.reduce((n, l) => n + l.run * counts[l.id], 0);
  const surge = Math.max(0, ...on.map((l) => l.start - l.run));
  const up = (n: number) => Math.ceil(n / 100) * 100;
  return {
    things: on.reduce((n, l) => n + counts[l.id], 0),
    wired: on.some((l) => 'wired' in l && l.wired),
    run: up(run),
    start: up(run + surge),
  };
}

/** Questions these two pages answer better than any guide does. */
export function buyFor(question: string, oneWord = false) {
  const q = question.toLowerCase();
  if (/\bmres?\b|\bmeals?,? ready.to.eat\b/.test(q))
    return {
      ...BUYS[0],
      text: 'An MRE is a full meal in a sealed pouch, about 1,250 calories. It needs no cooking and no water, though you still have to drink. Plan on 2 a day for each adult, or 3 for hard work or cold. A case has 12. Kept at 80°F they last about 3 years, longer somewhere cooler, and heat cuts that short.',
    };
  if (
    (oneWord && /^\s*generators?\s*$/.test(q)) ||
    (/\bgenerators?\b/.test(q) &&
      /\b(size|sized|big|small|large|watts?|wattage|buy|buying|which|need)\b/.test(q))
  )
    return {
      ...BUYS[1],
      text: 'Add up the watts of everything you’d run at the same time, then add the one biggest starting surge. A fridge, lights and phones need about 3,100 starting watts. Pick what you’d run and we’ll add it up. Only ever run it outside, at least 20 feet from the house.',
    };
  return undefined;
}
