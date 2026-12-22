// The sums behind the calculators on the Prep page. Amounts match the checklists.
import type { Art } from './art';
import { getProfile, waterPerDay } from './place';

export type CalcId = 'water' | 'food' | 'bleach' | 'phone' | 'fuel' | 'mre' | 'generator';

type Calc = { id: CalcId; title: string; short: string; art: Art };

export const CALCS: Calc[] = [
  { id: 'water', title: 'Water to store', short: 'Water', art: 'jug' },
  { id: 'food', title: 'Food to store', short: 'Food', art: 'cans' },
  { id: 'bleach', title: 'Make water safe', short: 'Safe water', art: 'nowater' },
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
/** A medium dog drinks about half a gallon a day. */
export const PET_WATER = 0.5;

export const waterFor = (people: number, pets: number, days: number) =>
  Math.ceil((people * perPerson() + pets * PET_WATER) * days);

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

/** Drops of plain, unscented bleach (EPA: 8 a gallon at 6%, 6 at 8.25%, double if cloudy). */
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

// Watts to run, and to start, for common things (Honda and EWEB wattage guides). Things with a
// motor pull far more for the second they start: the utility's sheet gives that surge on top of
// the running watts, so `start` here is the two added up. The website uses the same numbers.
export const LOADS: { id: string; title: string; run: number; start: number }[] = [
  { id: 'fridge', title: 'Fridge', run: 700, start: 2900 },
  { id: 'freezer', title: 'Separate freezer', run: 700, start: 2900 },
  { id: 'small', title: 'Lights, phones and Wi-Fi', run: 200, start: 200 },
  { id: 'tv', title: 'TV', run: 200, start: 200 },
  { id: 'microwave', title: 'Microwave', run: 1500, start: 1500 },
  { id: 'coffee', title: 'Coffee maker', run: 1000, start: 1000 },
  { id: 'sump', title: 'Sump pump', run: 1050, start: 3250 },
  { id: 'furnace', title: 'Furnace fan', run: 700, start: 2100 },
  { id: 'ac', title: 'Window AC', run: 1500, start: 2200 },
  { id: 'heater', title: 'Space heater', run: 1500, start: 1500 },
];
/** Everything running at once, plus the one biggest starting surge. */
export function generatorFor(ids: string[]) {
  const on = LOADS.filter((l) => ids.includes(l.id));
  const run = on.reduce((n, l) => n + l.run, 0);
  const surge = Math.max(0, ...on.map((l) => l.start - l.run));
  const up = (n: number) => Math.ceil(n / 100) * 100;
  return { run: up(run), start: up(run + surge) };
}

/** Questions these two pages answer better than any guide does. */
export function buyFor(question: string, oneWord = false) {
  const q = question.toLowerCase();
  if (/\bmres?\b|\bmeals?,? ready.to.eat\b/.test(q))
    return {
      ...BUYS[0],
      text: 'An MRE is a full meal in a sealed pouch, about 1,250 calories. It needs no cooking and no water, though you still have to drink. Plan on 2 a day for each adult, or 3 for hard work or cold. A case has 12. Kept at 80°F or cooler they last about 3 years, and heat cuts that short.',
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
