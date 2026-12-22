// Your trusted circle: friends and family who can find each other's home with no signal.
//
// Everything here lives on this phone, so the map, the list and the arrow all work offline.
// What travels between phones (locked, see circle-share.ts) is one small card per person: a
// first name, a home, the last check-in, and a meeting spot if there is one. Nobody is followed
// around: a phone only ever shares the home its owner saved and the place they said they'd be.
import { useMemo, useSyncExternalStore } from 'react';
import { File, Paths } from './fs';
import { MyPlace, useMyPlaces } from './my-places';
import { formatMiles, milesBetween, Place, placeName, placesInBox, boxAround } from './places-db';

/** `label` is the street or the name of the place, and is empty when nobody typed one. */
/** `area` is the town with its state and ZIP, to tell apart two streets with the same name. */
export type Spot = { lat: number; lon: number; label: string; town?: string; area?: string };
/** The last thing someone said about themselves. */
export type CheckIn = { kind: 'home' | 'out' | 'help'; at: number; spot?: Spot };
/** A place to meet. `id` tells two offers apart, so a "yes" is to one place and not the next. */
export type Meet = { id: string; at: number; spot: Spot };
/** What one phone tells another. */
export type Card = {
  name: string;
  home: Spot | null;
  check: CheckIn | null;
  /** A meeting spot they are offering to the person reading this. */
  meet?: Meet | null;
  /** The offer from the person reading this that they said yes to. */
  yes?: string;
};

/** The keys two phones share. Made on the phones, and never sent anywhere. */
export type Link = {
  /** The key in the invite link this phone made. Gone once they have joined. */
  invite?: string;
  /** This phone's half of the handshake for that invite. */
  secret?: string;
  /** Unlocks what this phone writes for them, and what they write for this phone. */
  out?: string;
  in?: string;
};

export type Person = {
  id: string;
  /** What you call them. */
  name: string;
  phone?: string;
  /** new: saved, not invited yet. sent: has an invite. in: you can find each other. */
  state: 'new' | 'sent' | 'in';
  link: Link;
  card?: Card;
  /** When this phone last heard from theirs, and what it last told them. */
  heard?: number;
  told?: { card: string; at: number };
};

export type Circle = {
  name: string;
  home: Spot | null;
  check: CheckIn | null;
  people: Person[];
  /** The meeting spot you offered, and who to. */
  meet: (Meet & { to: string[] }) | null;
  /** The offer from someone else that you said yes to. */
  yes: { from: string; id: string } | null;
  /** Offers you'd rather not, so they don't come back. */
  no: string[];
  /** Boxes on the server still to be cleared: people removed while there was no internet. */
  clear: { key: string; gone?: boolean }[];
  /** They've seen what a trusted circle is. */
  seen: boolean;
};

const EMPTY: Circle = {
  name: '',
  home: null,
  check: null,
  people: [],
  meet: null,
  yes: null,
  no: [],
  clear: [],
  seen: false,
};

/** Enough for family and close friends, and few enough to keep every phone up to date. */
export const MOST_PEOPLE = 20;

const FILE = new File(Paths.document, 'circle.json');
let cache: Circle | null = null;
const subs = new Set<() => void>();
const watch = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};

export function getCircle(): Circle {
  if (cache) return cache;
  try {
    const read = FILE.exists ? (JSON.parse(FILE.textSync()) as Partial<Circle>) : {};
    cache = { ...EMPTY, ...read, people: Array.isArray(read.people) ? read.people : [] };
  } catch {
    cache = EMPTY;
  }
  return cache;
}

/** False if the phone couldn't write it down, which the page must say: people rely on this. */
export function saveCircle(change: Partial<Circle>): boolean {
  let ok = true;
  const next = { ...getCircle(), ...change };
  try {
    FILE.writeSync(JSON.stringify(next));
  } catch {
    ok = false;
  }
  cache = next;
  subs.forEach((f) => f());
  return ok;
}

export const useCircle = () => useSyncExternalStore(watch, getCircle, getCircle);

export const findPerson = (id: string) => getCircle().people.find((p) => p.id === id);

export const changePerson = (id: string, change: Partial<Person>) =>
  saveCircle({ people: getCircle().people.map((p) => (p.id === id ? { ...p, ...change } : p)) });

let last = 0;
/** An id for something made on this phone. Never the same twice, even in the same instant. */
export const freshId = () => {
  last = Math.max(Date.now(), last + 1);
  return last.toString(36);
};

const digits = (phone = '') => phone.replace(/\D/g, '').slice(-10);

/** Adds the people picked from contacts, skipping anyone already here. Returns the new ones. */
export function addPeople(picked: { name: string; phone?: string }[]): Person[] {
  const { people } = getCircle();
  const have = new Set(people.map((p) => digits(p.phone)).filter(Boolean));
  const added: Person[] = picked
    .filter((p) => !digits(p.phone) || !have.has(digits(p.phone)))
    .slice(0, Math.max(0, MOST_PEOPLE - people.length))
    .map((p) => ({
      id: freshId(),
      name: p.name.trim(),
      phone: p.phone,
      state: 'new',
      link: {},
    }));
  saveCircle({ people: [...people, ...added] });
  return added;
}

/** They come off this phone right away. Their phone drops your home the next time it's online. */
export function removePerson(id: string) {
  const c = getCircle();
  const p = c.people.find((x) => x.id === id);
  if (!p) return;
  const clear = [...c.clear];
  if (p.link.invite) clear.push({ key: p.link.invite });
  if (p.link.out) clear.push({ key: p.link.out, gone: true });
  if (p.link.in) clear.push({ key: p.link.in });
  const to = c.meet?.to.filter((x) => x !== id) ?? [];
  saveCircle({
    people: c.people.filter((x) => x.id !== id),
    clear,
    meet: c.meet && to.length ? { ...c.meet, to } : null,
    yes: c.yes?.from === id ? null : c.yes,
  });
}

/** What this phone tells one person. */
export function cardFor(p: Person, c = getCircle()): Card {
  const { meet } = c;
  return {
    name: c.name,
    home: c.home,
    check: c.check,
    ...(meet?.to.includes(p.id) && { meet: { id: meet.id, at: meet.at, spot: meet.spot } }),
    ...(c.yes?.from === p.id && { yes: c.yes.id }),
  };
}

// ---------- how far everyone is ----------

/** Up to here people walk, up to there they drive, and past it a trip needs real planning. */
export const WALK_MILES = 3;
export const DRIVE_MILES = 100;

/** Where someone is: where they said they'd be if that is recent, otherwise their home. */
export const RECENT = 24 * 3600 * 1000;
export const recent = (check?: CheckIn | null) =>
  check && Date.now() - check.at < RECENT ? check : null;
export function whereIs(card?: Card | null): Spot | null {
  const check = recent(card?.check);
  return (check && check.kind !== 'home' && check.spot) || card?.home || null;
}

export const lonLat = (s: Spot): [number, number] => [s.lon, s.lat];
export const milesTo = (from: Spot | null, to: Spot | null) =>
  from && to ? milesBetween(lonLat(from), lonLat(to)) : null;

/** A straight line is shorter than the streets, and people walk about 3 miles an hour. */
export const walkMinutes = (miles: number) => {
  const min = (miles * 1.3 * 60) / 3;
  return min > 20 ? Math.round(min / 5) * 5 : Math.max(1, Math.round(min));
};
export const walkWords = (miles: number) => {
  const min = walkMinutes(miles);
  if (min < 60) return `${min} min walk`;
  const h = Math.floor(min / 60);
  return min % 60 ? `${h} hr ${min % 60} min walk` : `${h} hr walk`;
};
/** "8 min walk", or "Atlanta, 605 mi". */
export function farWords(from: Spot | null, to: Spot): string {
  const miles = milesTo(from, to);
  if (miles === null) return to.town || to.label;
  if (miles < 0.03) return 'Same place as you';
  if (miles <= WALK_MILES) return walkWords(miles);
  return [to.town, formatMiles(miles)].filter(Boolean).join(', ');
}

/** Closest first. People whose home isn't known yet go last. */
export function byDistance(people: Person[], from: Spot | null): Person[] {
  const far = new Map(people.map((p) => [p.id, milesTo(from, whereIs(p.card)) ?? 1e9]));
  return [...people].sort((a, b) => far.get(a.id)! - far.get(b.id)!);
}

/** The first name, or "Aunt Carmen" and "Grandma Rosa" in full. */
const TITLES =
  /^(aunt|auntie|uncle|grandma|grandpa|granny|cousin|coach|dr\.?|mr\.?|mrs\.?|ms\.?)$/i;
export function firstName(name: string): string {
  const [a = '', b] = name
    .trim()
    .replace(/\s*\(.*\)$/, '')
    .split(/\s+/);
  return TITLES.test(a) && b ? `${a} ${b}` : a;
}

/** "Marcus", "Marcus and Sofia", "Marcus, Sofia and 2 more". */
export function namesOf(people: Person[], most = 3): string {
  const names = people.map((p) => firstName(p.name));
  if (names.length <= 1) return names[0] ?? '';
  if (names.length <= most)
    return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `${names.slice(0, most - 1).join(', ')} and\u00a0${names.length - most + 1}\u00a0more`;
}

const COLORS = ['#C94F12', '#2F62C8', '#A03E8C', '#9A6A00', '#1F7F8C', '#7A4FC0', '#B23A4C'];
/** Each person keeps one color, on the map and in the list. White letters read well on all. */
export const colorOf = (p: Person) =>
  COLORS[
    Math.max(
      0,
      getCircle().people.findIndex((x) => x.id === p.id),
    ) % COLORS.length
  ];

/** "12:04 PM", or "Dec 20" once it isn't today. */
export function timeWords(at: number): string {
  const d = new Date(at);
  return d.toDateString() === new Date().toDateString()
    ? // Never split over two lines.
      d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s/, '\u00a0')
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ---------- the meeting spot ----------

export type Spotted = {
  meet: Meet;
  /** Who offered it: someone in the circle, or you when there is nobody here. */
  from?: Person;
  /** Everyone who agreed, not counting you. */
  yes: Person[];
  /** Still to answer, when it's yours. */
  waiting: Person[];
  /** You're in: you offered it, or said yes. */
  mine: boolean;
};

/** The meeting spot that counts now: the newest one that wasn't turned down. */
export function meetingSpot(c: Circle): Spotted | null {
  const offers = c.people
    .filter((p) => p.state === 'in' && p.card?.meet && !c.no.includes(p.card.meet.id))
    .map((p) => ({ from: p, meet: p.card!.meet! }))
    .sort((a, b) => b.meet.at - a.meet.at);
  const [offer] = offers;
  if (offer && (!c.meet || offer.meet.at > c.meet.at)) {
    const mine = c.yes?.from === offer.from.id && c.yes.id === offer.meet.id;
    return { ...offer, yes: [offer.from], waiting: [], mine };
  }
  if (!c.meet) return null;
  const { meet } = c;
  const asked = c.people.filter((p) => meet.to.includes(p.id));
  const yes = asked.filter((p) => p.card?.yes === meet.id);
  return { meet, yes, waiting: asked.filter((p) => !yes.includes(p)), mine: true };
}

/** People close enough to walk to one place. */
export const walkable = (c: Circle) =>
  c.people.filter((p) => {
    const miles = p.state === 'in' ? milesTo(c.home, p.card?.home ?? null) : null;
    return miles !== null && miles <= WALK_MILES;
  });

/**
 * Places in the app that make a good meeting spot, best first: easy to find, close to the middle
 * of everyone's homes. Never a hospital or a clinic, which fill up when things go wrong.
 */
export function spotIdeas(homes: Spot[]): Spot[] {
  if (!homes.length) return [];
  const lat = homes.reduce((n, h) => n + h.lat, 0) / homes.length;
  const lon = homes.reduce((n, h) => n + h.lon, 0) / homes.length;
  const near = placesInBox(boxAround([lon, lat], WALK_MILES)).filter(
    (p) => p.name && (p.kind === 'fire' || p.kind === 'shelter' || p.kind === 'police'),
  );
  // The longest walk anyone would have. A real landmark beats one that is a few steps closer.
  const worst = (p: Place) =>
    Math.max(...homes.map((h) => milesBetween(lonLat(h), [p.lon, p.lat]))) +
    (p.kind === 'police' ? 0.5 : 0);
  const names = new Set<string>();
  return near
    .map((p) => ({ p, far: worst(p) }))
    .sort((a, b) => a.far - b.far)
    .filter(({ p }) => !names.has(p.name) && names.add(p.name))
    .slice(0, 6)
    .map(({ p }) => ({ lat: p.lat, lon: p.lon, label: placeName(p) }));
}

export function offerMeet(spot: Spot, to: string[]): boolean {
  return saveCircle({ meet: { id: freshId(), at: Date.now(), spot, to }, yes: null });
}
export function answerMeet(from: Person, meet: Meet, yes: boolean): boolean {
  const c = getCircle();
  return yes
    ? saveCircle({ yes: { from: from.id, id: meet.id }, meet: null })
    : saveCircle({ no: [...c.no, meet.id].slice(-30), yes: null });
}

// ---------- the rest of the app ----------

/** People in your circle as places, so the maps and the arrow can take you to them. */
const asPlace = (p: Person): MyPlace | null => {
  const at = whereIs(p.card);
  return p.state === 'in' && at
    ? { id: `circle-${p.id}`, kind: 'family', name: firstName(p.name), lon: at.lon, lat: at.lat }
    : null;
};
const meetPlace = (c: Circle): MyPlace[] => {
  const m = meetingSpot(c);
  return m?.mine
    ? [
        {
          id: 'circle-meet',
          kind: 'other',
          name: 'Meet here',
          lon: m.meet.spot.lon,
          lat: m.meet.spot.lat,
        },
      ]
    : [];
};
/** Your own saved places, then your people. */
export function useMapPlaces(): MyPlace[] {
  const mine = useMyPlaces();
  const c = useCircle();
  return useMemo(
    () => [...mine, ...c.people.map(asPlace).filter((p): p is MyPlace => !!p), ...meetPlace(c)],
    [mine, c],
  );
}

// ---------- what to say about each person ----------

/** "At home, 12:04 PM". Null when they haven't checked in lately. */
export function checkWords(check?: CheckIn | null): string | null {
  const now = recent(check);
  if (!now) return null;
  const at = timeWords(now.at);
  if (now.kind === 'home') return `OK at home, ${at}`;
  const where = now.spot?.label ? ` at ${now.spot.label}` : '';
  if (now.kind === 'help') return `Needs help${where}, ${at}`;
  return where ? `OK${where}, ${at}` : `OK, away from home, ${at}`;
}

/** Someone has checked in lately, so it's worth saying who has and who hasn't. */
export const checkingIn = (c: Circle) =>
  !!recent(c.check) || c.people.some((p) => p.state === 'in' && recent(p.card?.check));
