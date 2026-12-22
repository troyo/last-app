// Plain names for saved maps, worked out with no internet from a list of US towns that
// ships inside the app. "Town · 11/17/2026" tells you nothing; "Miami, FL" does.
import TOWNS from '../data/towns';
import { AREA_NAMES, AREA_SIZES, Bounds } from './map-areas';
import { milesBetween } from './places-db';

type LonLat = [number, number];
type Town = {
  state: string;
  lon: number;
  lat: number;
  people: number;
  name: string;
};

let towns: Town[] | null = null;
function allTowns(): Town[] {
  if (towns) return towns;
  towns = TOWNS.split('\n').map((line) => {
    const [state, lon, lat, people, name] = line.split('\t');
    return {
      state,
      lon: Number(lon) / 1e3,
      lat: Number(lat) / 1e3,
      people: Number(people),
      name,
    };
  });
  return towns;
}

export const middleOf = (b: Bounds): LonLat => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
const inside = (b: Bounds, t: Town) =>
  t.lon >= b[0] && t.lon <= b[2] && t.lat >= b[1] && t.lat <= b[3];
/** US towns and cities that match what someone typed, like "miami" or "Miami, FL". */
export function searchTowns(typed: string, most = 12) {
  const words = typed.toLowerCase().replace(/[.,]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.join('').length < 2) return [];
  const last = words[words.length - 1];
  const all = words.join(' ');
  // "miami fl": the last word may be the state, but a town can also end in two letters.
  const name = words.length > 1 && last.length === 2 ? words.slice(0, -1).join(' ') : null;
  const starts: Town[] = [];
  const within: Town[] = [];
  // Biggest first, so the one most people mean comes out on top.
  for (const t of allTowns()) {
    const n = t.name.toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ');
    if (n.startsWith(all) || (name && t.state.toLowerCase() === last && n.startsWith(name)))
      starts.push(t);
    else if (within.length < most && n.includes(` ${all}`)) within.push(t);
    if (starts.length >= most) break;
  }
  return [...starts, ...within].slice(0, most);
}

/** How far the box reaches from its middle, in miles (half its height). */
export const reachOf = (b: Bounds) => Math.round(((b[3] - b[1]) * 69.05) / 2);

export type AreaLabel = {
  /** "Miami, FL", or the saved name when we can't tell (outside the US). */
  title: string;
  /** The word picked when saving: Home, Family, Work… */
  tag?: string;
  /** Neighborhood, Town, Region or Wide area. */
  size: string;
  /** How far it reaches from the middle, in miles. */
  miles: number;
  /** Other towns inside the map, biggest first. */
  covers: string[];
};

const cache = new Map<string, AreaLabel>();

/** Name a map by the towns inside it. `saved` is the name stored with the download. */
export function labelArea(bounds: Bounds, saved = ''): AreaLabel {
  const key = `${bounds.join(',')}|${saved}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const reach = reachOf(bounds);
  const match = AREA_SIZES.reduce((best, s) =>
    Math.abs(s.miles - reach) < Math.abs(best.miles - reach) ? s : best,
  );
  const size = match.label;
  const miles = Math.abs(match.miles - reach) <= 2 ? match.miles : reach;
  const first = saved.split(' · ')[0];
  const tag = (AREA_NAMES as readonly string[]).includes(first) ? first : undefined;

  // The map is named for the biggest town near its middle (near = a quarter of its
  // reach, at least 3 miles; half for state-sized maps), else the closest town at all.
  const mid = middleOf(bounds);
  const wide = miles >= 100;
  const near = wide ? miles / 2 : Math.max(3, miles / 4);
  const list = allTowns(); // biggest first
  let main: Town | undefined;
  let closest: Town | undefined;
  let closestMiles = Infinity;
  for (const t of list) {
    // Most towns are far away in latitude alone: skip the exact sum for them. This runs
    // each time the map stops moving on the save screen, over 16,000 towns.
    const north = Math.abs(t.lat - mid[1]) * 69;
    if (north >= closestMiles && (main || north > near)) continue;
    const d = milesBetween(mid, [t.lon, t.lat]);
    if (!main && d <= near) main = t;
    if (d < closestMiles) {
      closest = t;
      closestMiles = d;
    }
  }
  main ??= closestMiles <= Math.max(miles, 25) ? closest : undefined;

  const covers: string[] = [];
  for (const t of list) {
    if (covers.length >= 3) break;
    if (t !== main && inside(bounds, t) && t.name !== main?.name && !covers.includes(t.name))
      covers.push(t.name);
  }

  const label: AreaLabel = {
    title: main
      ? `${inside(bounds, main) ? '' : 'Near '}${main.name}${wide ? ' area' : ''}, ${main.state}`
      : saved || 'Downloaded area',
    tag,
    size,
    miles,
    covers,
  };
  cache.set(key, label);
  return label;
}

/** Miles from a point to the nearest edge of a map (0 when the point is inside it). */
export function milesToArea(b: Bounds, p: LonLat): number {
  const lon = Math.min(Math.max(p[0], b[0]), b[2]);
  const lat = Math.min(Math.max(p[1], b[1]), b[3]);
  return milesBetween(p, [lon, lat]);
}

/**
 * Maps in the order you most likely want them: ones you're inside first (the one whose
 * middle is closest to you on top), then the rest by distance.
 */
export function closestFirst<T extends { bounds: Bounds }>(list: T[], from: LonLat | null): T[] {
  if (!from) return list;
  const score = (a: T) =>
    milesToArea(a.bounds, from) * 1000 + milesBetween(from, middleOf(a.bounds));
  return [...list].sort((a, b) => score(a) - score(b));
}
