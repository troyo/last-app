// The sums behind the calculators on the Prep page. Amounts match the checklists.
import type { Art } from './art';
import { getProfile, waterPerDay } from './place';

export type CalcId = 'water' | 'food' | 'bleach' | 'phone' | 'fuel';

export const CALCS: { id: CalcId; title: string; short: string; art: Art }[] = [
  { id: 'water', title: 'Water to store', short: 'Water', art: 'jug' },
  { id: 'food', title: 'Food to store', short: 'Food', art: 'cans' },
  { id: 'bleach', title: 'Make water safe', short: 'Safe water', art: 'nowater' },
  { id: 'phone', title: 'Keep phones charged', short: 'Phone power', art: 'powerbank' },
  { id: 'fuel', title: 'Cooking fuel', short: 'Cooking fuel', art: 'cook' },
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
