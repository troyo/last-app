// What the people at home would do: where they meet, where they go, who they call, what they
// grab and how to shut things off. It never leaves this phone unless they send it themselves.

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
      !!p.meetNear && `Near home: ${p.meetNear}`,
      !!p.meetFar && `If we can’t get home: ${p.meetFar}`,
    ]),
    part('WHERE WE GO IF WE HAVE TO LEAVE', [
      !!p.goTo && p.goTo,
      !!p.goBackup && `Backup: ${p.goBackup}`,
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
