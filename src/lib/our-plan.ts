// What to do if the grid goes down, in order. The app writes it, so it works for anyone, anywhere,
// with nothing filled in and no phones. Two answers make it fit the home: who needs extra help, and
// where things shut off. They never leave this phone unless someone sends a copy themselves.

import type { Art } from './art';
import { File, Paths } from './fs';
import { getProfile, waterPerDay } from './place';
import { outageTasks } from './power-out';
import { daysWords, homeLasts } from './supplies';

export type Helped = 'baby' | 'older' | 'medicine' | 'walking';
export type PlanPage = 'help' | 'off';
export type OurPlan = {
  help: Helped[];
  medicine: string;
  water: string;
  gas: string;
  power: string;
  /** Questions they have been through, since "nobody" is an answer too. */
  asked: PlanPage[];
};

const BLANK: OurPlan = { help: [], medicine: '', water: '', gas: '', power: '', asked: [] };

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
}

export const planAsked = (page: PlanPage) => {
  const p = getOurPlan();
  return (
    p.asked.includes(page) ||
    (page === 'help' ? p.help.length > 0 : !!(p.water || p.gas || p.power))
  );
};

export type Step = { title: string; sub: string; art: Art; path: string };

export const LEAVE_IF = [
  'You see fire or smell gas',
  'Water is rising toward your home',
  'The building is cracked or leaning',
  'Officials tell you to go',
];

const TASK_ART: Record<string, Art> = {
  water: 'jug',
  light: 'torch',
  fridge: 'cold',
  warm: 'blankets',
  cool: 'fan',
};

/** Staying home, the first hour. The same jobs, in the same words, as the Power's out page. */
export function firstHour(): Step[] {
  const jobs = outageTasks()
    .filter((x) => TASK_ART[x.id])
    .map((x) => ({ title: x.title, sub: x.why, art: TASK_ART[x.id], path: `/help/${x.card}` }));
  return [
    ...jobs,
    {
      title: 'Keep grills and generators outside',
      sub: 'Their fumes can kill you in your sleep.',
      art: 'coalarm',
      path: '/help/co-poison',
    },
  ];
}

/** The first night, and every day after. */
export function daysAfter(): Step[] {
  const profile = getProfile();
  const people = Math.max(1, profile?.people ?? 1);
  const gallons = Math.round(people * waterPerDay(profile) * 10) / 10;
  const lasts = homeLasts();
  const cold = outageTasks().some((x) => x.id === 'warm');
  return [
    {
      title: 'Sleep in one room',
      sub: cold ? 'It’s warmer and safer together.' : 'It’s safer and easier to keep cool.',
      art: 'blankets',
      path: cold ? '/help/warm' : '/help/cool',
    },
    {
      title: `Set aside ${gallons} ${gallons === 1 ? 'gallon' : 'gallons'} of water a day`,
      sub: lasts.counted
        ? `What you counted: ${daysWords(lasts.water).toLowerCase()}.`
        : `For ${people === 1 ? '1 person' : `${people} people`}, to drink, cook and wash.`,
      art: 'nowater',
      path: '/help/water',
    },
    {
      title: 'Eat the fridge first, cans last',
      sub: 'Count your food and share it out.',
      art: 'cans',
      path: '/help/ration',
    },
    {
      title: 'Listen for news on a radio',
      sub: 'A car radio works too.',
      art: 'radio',
      path: '/help/radio-listen',
    },
  ];
}

/** Guides for the people and pets at home. */
export function forYourPeople(p: OurPlan): Step[] {
  const has = (id: Helped) => p.help.includes(id);
  const list: (Step | false)[] = [
    has('baby') && {
      title: 'Keep the baby safe',
      sub: 'Warm, clean and fed with no power.',
      art: 'bottle',
      path: '/help/baby-care',
    },
    (has('older') || has('walking')) && {
      title: has('older') ? 'Check on the older person' : 'Help the person who can’t walk well',
      sub: 'Heat, cold and thirst hit them first.',
      art: has('older') ? 'glasses' : 'walker',
      path: '/help/elders',
    },
    !!getProfile()?.pets && {
      title: 'Bring pets inside',
      sub: 'They need water every day too.',
      art: 'pets',
      path: '/help/pets',
    },
  ];
  return list.filter((x): x is Step => !!x);
}

/** What to grab on the way out, most important first. */
export function grabList(p: OurPlan, shared = false): string[] {
  const pets = getProfile()?.pets ?? 0;
  return [
    !shared && p.help.includes('medicine') && p.medicine.trim()
      ? `Medicine: ${p.medicine.trim()}`
      : 'Medicine and glasses',
    ...HELPED.filter((h) => h.grab && p.help.includes(h.id)).map((h) => h.grab),
    'Water and food for the trip',
    'Flashlight, radio and batteries',
    'Sturdy shoes and warm clothes',
    'ID, insurance papers and cash',
    'Phone, charger and power bank',
    ...(pets ? ['Pets, leashes, carriers and pet food'] : []),
  ];
}

/** The plan as a message, to send while phones still work. */
export function planText(p: OurPlan): string {
  const part = (title: string, lines: (string | false)[]) => {
    const kept = lines.filter(Boolean);
    return kept.length ? `${title}\n${kept.map((x) => `- ${x}`).join('\n')}` : '';
  };
  return [
    'What to do if the grid goes down. Save this on your phone or print it.',
    part('LEAVE NOW IF', LEAVE_IF),
    part(
      'IF YOU STAY, THE FIRST HOUR',
      firstHour().map((x) => x.title),
    ),
    part(
      'EVERY DAY AFTER',
      daysAfter().map((x) => x.title),
    ),
    part('IF YOU HAVE TO LEAVE, GRAB', grabList(p, true)),
    part('WHERE THINGS SHUT OFF', [
      !!p.water && `Water: ${p.water}`,
      !!p.power && `Power: ${p.power}`,
      !!p.gas && `Gas: ${p.gas}`,
    ]),
  ]
    .filter(Boolean)
    .join('\n\n');
}
