// Things that make a home safer today and cost nothing. They come before anything to buy.

import type { Art } from './art';
import { File, Paths } from './fs';

export type Win = {
  id: string;
  title: string;
  time: string;
  art: Art;
  how: string;
  /** Where to do it, or read more. */
  go?: { label: string; path: '/maps' | '/help/store-water' | '/help/food-cold' };
};

const WINS: Win[] = [
  {
    id: 'bottles',
    title: 'Fill bottles with tap water',
    time: '10 minutes',
    art: 'jug',
    how: 'Wash empty soda or water bottles with soap, rinse them well, fill them to the top and close them tight. Don’t use milk jugs: they leak and grow germs. Keep the bottles somewhere cool and dark, and swap the water every 6 months.',
    go: { label: 'Show me how', path: '/help/store-water' },
  },
  {
    id: 'map',
    title: 'Save a map of your area',
    time: '2 minutes',
    art: 'map',
    how: 'A saved map works with no signal. It shows where you are and the closest hospitals and shelters, with an arrow to follow.',
    go: { label: 'Open Maps', path: '/maps' },
  },
  {
    id: 'smoke',
    title: 'Test your smoke alarms',
    time: '2 minutes',
    art: 'coalarm',
    how: 'Hold the test button until it beeps loudly. If it’s quiet, change the battery. If the alarm is more than 10 years old, replace it.',
  },
  {
    id: 'bed',
    title: 'Put shoes and a light by the bed',
    time: '2 minutes',
    art: 'torch',
    how: 'After a storm or earthquake there is often broken glass on the floor and no light. Keep sturdy shoes and a flashlight where you can reach them without getting up.',
  },
  {
    id: 'photos',
    title: 'Take photos of your papers',
    time: '5 minutes',
    art: 'papers',
    how: 'ID, insurance cards, prescriptions and the lease or deed. Make sure the photos are saved on the phone itself, so you can open them with no signal.',
  },
  {
    id: 'freeze',
    title: 'Freeze a few water bottles',
    time: '5 minutes',
    art: 'cold',
    how: 'Fill them three quarters full, because water swells as it freezes. In a blackout they keep the food cold longer, and you can drink them when they melt.',
    go: { label: 'Show me how', path: '/help/food-cold' },
  },
];

const FILE = new File(Paths.document, 'free-wins.json');
let done: string[] | null = null;
const load = (): string[] => {
  if (!done) {
    try {
      done = FILE.exists ? (JSON.parse(FILE.textSync()) as string[]) : [];
    } catch {
      done = [];
    }
  }
  return done;
};
export const winsLeft = () => WINS.filter((w) => !load().includes(w.id));
export function setWin(id: string, on: boolean) {
  done = on ? [...load(), id] : load().filter((x) => x !== id);
  try {
    FILE.writeSync(JSON.stringify(done));
  } catch {
    // not worth interrupting anyone over
  }
}
