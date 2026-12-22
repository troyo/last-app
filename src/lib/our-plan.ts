// What the people at home would do: where they meet, where they go, who they call, what they
// grab and how to shut things off. It never leaves this phone unless they send it themselves.

import type { Art } from './art';
import { isDone, itemKey, toggle } from './checklists';
import { File, Paths } from './fs';
import { getProfile } from './place';

export type Person = { name: string; phone: string };
export type Helped = 'baby' | 'older' | 'medicine' | 'walking';
export type OurPlan = {
  meet: string;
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
  meet: '',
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

// The places families really pick. What gets saved is the words, plus whatever they add to make
// it exact: "A relative’s house, Aunt Maria, 214 Oak St".
export type Spot = {
  words: string;
  sub: string;
  art: Art;
  /** What to type to make it exact. Nothing for places that need no more words. */
  ask?: string;
  /** Opens the closest real ones on this phone. */
  closest?: boolean;
};
const AWAY: Spot[] = [
  {
    words: 'A relative’s house',
    sub: 'Best if out of the area',
    art: 'family',
    ask: 'Name and address',
  },
  {
    words: 'A friend’s house',
    sub: 'Ask them now',
    art: 'neighbor',
    ask: 'Name and address',
  },
  { words: 'A hotel', sub: 'Rooms fill up fast', art: 'hotel', ask: 'Town or name' },
  {
    words: 'A public shelter',
    sub: 'Often a school or church',
    art: 'shelter',
    closest: true,
  },
];
export const SPOTS: Record<'meet' | 'goTo' | 'goBackup', Spot[]> = {
  meet: [
    { words: 'Home', sub: 'Everyone knows the way', art: 'cabin' },
    {
      words: 'A relative’s house',
      sub: 'If it’s easier to reach',
      art: 'family',
      ask: 'Name and address',
    },
    {
      words: 'A friend’s house',
      sub: 'Someone you all know',
      art: 'neighbor',
      ask: 'Name and address',
    },
    {
      words: 'A public place',
      sub: 'Library, school or church',
      art: 'library',
      ask: 'Which one?',
    },
  ],
  goTo: AWAY,
  goBackup: AWAY,
};
const ALL_SPOTS = Object.values(SPOTS).flat();
export const isSpot = (value: string, words: string) =>
  value === words || value.startsWith(`${words}, `);
/** An answer the way they'd say it: "Aunt Maria, 214 Oak St" says more than "A relative’s house". */
export function sayPlace(value: string): string {
  const x = ALL_SPOTS.find((y) => isSpot(value, y.words));
  const which = x ? value.slice(x.words.length + 2).trim() : '';
  if (!which) return x?.words ?? value.trim();
  return x?.words === 'A hotel' ? `Hotel, ${which}` : which[0].toUpperCase() + which.slice(1);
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
  if (cache.meet.trim() && !isDone(key)) toggle(key);
}

export const callable = (p: OurPlan) => p.people.filter((x) => x.name.trim() || x.phone.trim());
/** True once there is anything in it worth opening in an emergency. */
export const hasPlan = (p: OurPlan = getOurPlan()) =>
  !!(p.meet || p.goTo || p.goBackup || p.water || p.gas || p.power) || callable(p).length > 0;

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
    part('IF PHONES ARE DOWN, MEET HERE', [!!p.meet && sayPlace(p.meet)]),
    part('IF HOME ISN’T SAFE, GO HERE', [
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
