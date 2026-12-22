// What the people at home would do: where they meet, where they go, who they call, what they
// grab and how to shut things off. It never leaves this phone unless they send it themselves.

import type { Art } from './art';
import { isDone, itemKey, toggle } from './checklists';
import { File, Paths } from './fs';
import { getProfile } from './place';

export type Person = { name: string; phone: string };
export type Helped = 'baby' | 'older' | 'medicine' | 'walking';
export type OurPlan = {
  meetNear: string;
  meetFar: string;
  goTo: string;
  goBackup: string;
  people: Person[];
  help: Helped[];
  medicine: string;
  water: string;
  gas: string;
  power: string;
};

const BLANK: OurPlan = {
  meetNear: '',
  meetFar: '',
  goTo: '',
  goBackup: '',
  people: [],
  help: [],
  medicine: '',
  water: '',
  gas: '',
  power: '',
};

export const HELPED: { id: Helped; title: string; grab: string }[] = [
  { id: 'baby', title: 'A baby or toddler', grab: 'Diapers, formula and bottles' },
  { id: 'older', title: 'Someone older', grab: 'Glasses, hearing aids and spare batteries' },
  { id: 'medicine', title: 'Someone on daily medicine', grab: '' },
  { id: 'walking', title: 'Someone who needs help walking', grab: 'Walker or wheelchair' },
];

// Places most people pick, each with its picture. What gets saved is the words, plus whatever
// they add to make it exact: "The big tree, the oak across the street".
export type Spot = { words: string; short: string; art: Art; loose?: boolean };
/** `loose`: once they've typed which one, their own words say it all. */
const spot = (words: string, short: string, art: Art, loose = false): Spot => ({
  words,
  short,
  art,
  loose,
});
export const SPOTS: Record<'meetNear' | 'meetFar' | 'goTo' | 'goBackup', Spot[]> = {
  meetNear: [
    spot('The mailbox', 'Mailbox', 'mailbox'),
    spot('The big tree', 'Big tree', 'meet', true),
    spot('The neighbor’s home', 'Neighbor', 'neighbor', true),
    spot('The street corner', 'Corner', 'corner'),
    spot('The parking lot', 'Parking lot', 'parking'),
  ],
  meetFar: [
    spot('The library', 'Library', 'library'),
    spot('The school', 'School', 'school'),
    spot('The church', 'Church', 'church'),
    spot('The park', 'Park', 'meet'),
    spot('A friend’s home', 'Friend', 'neighbor', true),
  ],
  goTo: [
    spot('Family', 'Family', 'family', true),
    spot('A friend', 'Friend', 'neighbor', true),
    spot('A hotel', 'Hotel', 'hotel'),
    spot('A public shelter', 'Shelter', 'shelter'),
  ],
  goBackup: [
    spot('Family', 'Family', 'family', true),
    spot('A friend', 'Friend', 'neighbor', true),
    spot('A hotel', 'Hotel', 'hotel'),
    spot('A public shelter', 'Shelter', 'shelter'),
  ],
};
const ALL_SPOTS = Object.values(SPOTS).flat();
export const isSpot = (value: string, words: string) =>
  value === words || value.startsWith(`${words}, `);
/** An answer the way they'd say it: "The oak across the street", "The library, Main Street". */
export function sayPlace(value: string): string {
  const x = ALL_SPOTS.find((y) => isSpot(value, y.words));
  const which = x ? value.slice(x.words.length + 2).trim() : '';
  if (!x?.loose || !which) return value.replace(/, *$/, '').trim();
  return which[0].toUpperCase() + which.slice(1);
}
/** The picture for an answer, or `other` for a place in their own words. */
export const artFor = (value: string, other: Art): Art =>
  ALL_SPOTS.find((x) => isSpot(value, x.words))?.art ?? other;

const FILE = new File(Paths.document, 'our-plan.json');
let cache: OurPlan | null = null;
export function getOurPlan(): OurPlan {
  if (cache) return cache;
  try {
    cache = FILE.exists
      ? { ...BLANK, ...(JSON.parse(FILE.textSync()) as Partial<OurPlan>) }
      : BLANK;
  } catch {
    cache = BLANK;
  }
  return cache;
}

export function saveOurPlan(change: Partial<OurPlan>) {
  cache = { ...getOurPlan(), ...change };
  try {
    FILE.writeSync(JSON.stringify(cache));
  } catch {
    // keep going with what is in memory
  }
  // The 3-day list asks for a meeting place too. Don't make them say it twice.
  const key = itemKey('3-days', 'meet');
  if (cache.meetNear.trim() && !isDone(key)) toggle(key);
}

export const callable = (p: OurPlan) => p.people.filter((x) => x.name.trim() || x.phone.trim());
/** True once there is anything in it worth opening in an emergency. */
export const hasPlan = (p: OurPlan = getOurPlan()) =>
  !!(p.meetNear || p.meetFar || p.goTo || p.goBackup || p.water || p.gas || p.power) ||
  callable(p).length > 0;

/** What to grab on the way out, most important first. */
export function grabList(p: OurPlan): string[] {
  const pets = getProfile()?.pets ?? 0;
  return [
    p.help.includes('medicine') && p.medicine.trim()
      ? `Medicine: ${p.medicine.trim()}`
      : 'Medicine and glasses',
    ...HELPED.filter((h) => h.grab && p.help.includes(h.id)).map((h) => h.grab),
    'Phones, chargers and power bank',
    'Water and food for the trip',
    'ID, insurance papers and cash',
    'Keys, sturdy shoes and warm clothes',
    ...(pets ? ['Pets, leashes, carriers and pet food'] : []),
  ];
}

/** The plan as a message, for sending to the family. */
export function planText(p: OurPlan): string {
  const part = (title: string, lines: (string | false)[]) => {
    const kept = lines.filter(Boolean);
    return kept.length ? `${title}\n${kept.join('\n')}` : '';
  };
  return [
    'Our emergency plan. Save this on your phone.',
    part('WHERE WE MEET', [
      !!p.meetNear && `If there’s a fire at home: ${sayPlace(p.meetNear)}`,
      !!p.meetFar && `If we can’t get home: ${sayPlace(p.meetFar)}`,
    ]),
    part('WHERE WE GO IF WE HAVE TO LEAVE', [
      !!p.goTo && sayPlace(p.goTo),
      !!p.goBackup && `Backup: ${sayPlace(p.goBackup)}`,
    ]),
    part(
      'WHO WE CALL',
      callable(p).map((x) => [x.name.trim(), x.phone.trim()].filter(Boolean).join(': ')),
    ),
    part('SHUT OFF', [
      !!p.water && `Water: ${p.water}`,
      !!p.gas && `Gas: ${p.gas}`,
      !!p.power && `Power: ${p.power}`,
    ]),
  ]
    .filter(Boolean)
    .join('\n\n');
}
