// Places you save yourself: home, the car, a campsite. The arrow takes you back to them with no
// signal and no map. Kept on this phone only, never sent anywhere.
import { useSyncExternalStore } from 'react';
import type { Art } from './art';
import { File, Paths } from './fs';

type LonLat = [number, number];
export type MyKind = 'home' | 'car' | 'camp' | 'family' | 'work' | 'other';
export type MyPlace = { id: string; kind: MyKind; name: string; lon: number; lat: number };

export const MY_KINDS: { kind: MyKind; name: string; art: Art }[] = [
  { kind: 'home', name: 'Home', art: 'house' },
  { kind: 'car', name: 'Car', art: 'car' },
  { kind: 'camp', name: 'Camp', art: 'tent' },
  { kind: 'family', name: 'Family', art: 'family' },
  { kind: 'work', name: 'Work', art: 'office' },
  { kind: 'other', name: 'Other', art: 'starpin' },
];
export const artOf = (p: { kind: MyKind }): Art =>
  MY_KINDS.find((k) => k.kind === p.kind)?.art ?? 'starpin';

const FILE = new File(Paths.document, 'my-places.json');
let cache: MyPlace[] | null = null;
const subs = new Set<() => void>();
const watch = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};

const good = (p: MyPlace) =>
  !!p && typeof p.id === 'string' && Number.isFinite(p.lon) && Number.isFinite(p.lat) && !!p.name;

export function getMyPlaces(): MyPlace[] {
  if (cache) return cache;
  try {
    const read = FILE.exists ? (JSON.parse(FILE.textSync()) as MyPlace[]) : [];
    cache = Array.isArray(read) ? read.filter(good) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function keep(list: MyPlace[]): boolean {
  let ok = true;
  try {
    FILE.writeSync(JSON.stringify(list));
  } catch {
    ok = false;
  }
  cache = list;
  subs.forEach((f) => f());
  return ok;
}

export const useMyPlaces = () => useSyncExternalStore(watch, getMyPlaces, getMyPlaces);

/** The one a new save would move: there is one Home and one Car, and one of each name. */
export const sameAs = (kind: MyKind, name: string) =>
  getMyPlaces().find(
    (p) =>
      p.kind === kind && (kind !== 'other' || p.name.toLowerCase() === name.trim().toLowerCase()),
  );

/** False if the phone couldn't write it down, which it must say: people will rely on this. */
export function savePlace(p: { id?: string; kind: MyKind; name: string; at: LonLat }): boolean {
  const old = p.id ?? sameAs(p.kind, p.name)?.id;
  const next: MyPlace = {
    id: old ?? `${Date.now()}`,
    kind: p.kind,
    name: p.name.trim(),
    lon: p.at[0],
    lat: p.at[1],
  };
  const list = getMyPlaces();
  return keep(old ? list.map((x) => (x.id === old ? next : x)) : [...list, next]);
}

export const removePlace = (id: string) => keep(getMyPlaces().filter((p) => p.id !== id));

// The spot picked under the pin on a map, on its way back to the page that asked for it.
let spot: LonLat | null = null;
export function setPickedSpot(at: LonLat | null) {
  spot = at;
  subs.forEach((f) => f());
}
export const usePickedSpot = () =>
  useSyncExternalStore(
    watch,
    () => spot,
    () => spot,
  );
