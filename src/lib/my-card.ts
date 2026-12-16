// "My emergency card": the few facts a helper needs if you can't speak for yourself.
// Kept on this phone only. It is never sent anywhere unless the person shares it.
import { File, Paths } from './fs';

export type Contact = { name: string; phone: string; who: string };

export type MyCard = {
  name: string;
  /** Year of birth, as typed. */
  born: string;
  blood: string;
  allergies: string;
  conditions: string;
  medicines: string;
  /** Anything else a helper should know (glasses, hearing, language, a pet at home). */
  notes: string;
  contacts: Contact[];
};

export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Not sure'];

const BLANK: MyCard = {
  name: '',
  born: '',
  blood: '',
  allergies: '',
  conditions: '',
  medicines: '',
  notes: '',
  contacts: [],
};

const FILE = new File(Paths.document, 'my-card.json');
let cache: MyCard | null = null;

export function getMyCard(): MyCard {
  if (cache) return cache;
  try {
    cache = FILE.exists ? { ...BLANK, ...(JSON.parse(FILE.textSync()) as Partial<MyCard>) } : BLANK;
  } catch {
    cache = BLANK;
  }
  return cache;
}

export function saveMyCard(change: Partial<MyCard>): MyCard {
  cache = { ...getMyCard(), ...change };
  try {
    FILE.writeSync(JSON.stringify(cache));
  } catch {
    // keep going with what is in memory
  }
  return cache;
}

/** True once there is something worth showing a helper. */
export const hasMyCard = (c = getMyCard()) =>
  !!(c.name.trim() || c.contacts.length || c.allergies.trim() || c.medicines.trim());

/** The card as plain words, sent along with its picture. */
export function cardAsText(c: MyCard): string {
  const line = (label: string, v: string) => (v.trim() ? `${label}: ${v.trim()}\n` : '');
  return (
    `EMERGENCY CARD${c.name.trim() ? ` for ${c.name.trim()}` : ''}\n` +
    line('Born', c.born) +
    line('Blood type', c.blood) +
    line('Allergies', c.allergies) +
    line('Health conditions', c.conditions) +
    line('Medicines', c.medicines) +
    line('Good to know', c.notes) +
    c.contacts
      .filter((k) => k.name.trim() || k.phone.trim())
      .map(
        (k) =>
          `Contact: ${k.name.trim()}${k.who.trim() ? ` (${k.who.trim()})` : ''} ${k.phone.trim()}\n`,
      )
      .join('')
  ).trim();
}

// The short "why this card exists" explainer is shown the first time the card is opened.
const INTRO = new File(Paths.document, 'my-card-intro.json');

export function cardIntroSeen(): boolean {
  try {
    return INTRO.exists;
  } catch {
    return true;
  }
}

export function markCardIntroSeen() {
  try {
    if (!INTRO.exists) INTRO.writeSync('{"seen":true}');
  } catch {
    // it will just show once more
  }
}
