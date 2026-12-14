// "How we find each other": the family plan for when phones don't work.
// Who is in it, where each person usually is, and two places to meet. On this phone only.
import { File, Paths } from './fs';

export type Member = {
  id: string;
  name: string;
  /** Where they usually are in the day: "Lincoln Elementary", "work, 120 Main St". */
  place: string;
  phone: string;
};

export type FamilyPlan = {
  members: Member[];
  /** Meeting place 1: a short walk from home, for a fire or a quick exit. */
  near: string;
  /** Meeting place 2: outside the neighborhood, for when home can't be reached. */
  far: string;
  /** Someone in another town everyone can report to: far lines often work when local ones don't. */
  awayName: string;
  awayPhone: string;
  /** Setup has offered the plan once (made or skipped). */
  asked: boolean;
  /** The Home reminder was closed. */
  hidden: boolean;
  /** When the plan was last sent to the people in it (ms). */
  sentAt?: number;
};

const BLANK: FamilyPlan = {
  members: [],
  near: '',
  far: '',
  awayName: '',
  awayPhone: '',
  asked: false,
  hidden: false,
};

const FILE = new File(Paths.document, 'family-plan.json');
let cache: FamilyPlan | null = null;

export function getFamily(): FamilyPlan {
  if (cache) return cache;
  try {
    cache = FILE.exists
      ? { ...BLANK, ...(JSON.parse(FILE.textSync()) as Partial<FamilyPlan>) }
      : BLANK;
  } catch {
    cache = BLANK;
  }
  return cache;
}

export function saveFamily(change: Partial<FamilyPlan>): FamilyPlan {
  cache = { ...getFamily(), ...change };
  try {
    FILE.writeSync(JSON.stringify(cache));
  } catch {
    // keep going with what is in memory
  }
  return cache;
}

/** A plan worth the name: at least one meeting place. */
export const hasPlan = (f = getFamily()) => !!(f.near.trim() || f.far.trim());

/** Setup offers the plan once. Never traps anyone: a read error counts as asked. */
export function familyAsked(): boolean {
  try {
    return getFamily().asked;
  } catch {
    return true;
  }
}

/** Home shows its reminder until there is a plan or the reminder is closed. */
export const showFamilyReminder = (f = getFamily()) => !hasPlan(f) && !f.hidden;

export const newMember = (): Member => ({
  id: `${Date.now().toString(36)}${Math.round(Math.random() * 1e4).toString(36)}`,
  name: '',
  place: '',
  phone: '',
});

/** The plan as a message to send to everyone in it, with the app link so they can keep it too. */
export function planAsText(f: FamilyPlan, appLink: string): string {
  const people = f.members
    .filter((m) => m.name.trim())
    .map((m) => `- ${m.name.trim()}${m.place.trim() ? `: usually at ${m.place.trim()}` : ''}`)
    .join('\n');
  return (
    `OUR PLAN if phones stop working\n\n` +
    (f.near.trim() ? `1. Meet here first: ${f.near.trim()}\n` : '') +
    (f.far.trim() ? `2. If we can't get there: ${f.far.trim()}\n` : '') +
    (f.awayName.trim()
      ? `3. Everyone calls or texts ${f.awayName.trim()}${f.awayPhone.trim() ? ` (${f.awayPhone.trim()})` : ''} to say they're OK\n`
      : '') +
    (people ? `\n${people}\n` : '') +
    `\nKeep this where you'll find it with no signal. I use Last App, it works offline: ${appLink}`
  );
}
