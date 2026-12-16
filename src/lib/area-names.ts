// Plain names for saved maps, worked out with no internet from a list of US towns that
// ships inside the app. "Town · 11/17/2026" tells you nothing; "Miami, FL" does.
import TOWNS from '../data/towns';
import { AREA_NAMES, AREA_SIZES, Bounds, boundsAround } from './map-areas';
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

/**
 * A name for a spot that has no address (pinned from GPS): "Near Miami, FL", from the towns
 * built into the app, so it works with no signal.
 */
export function nearName(lat: number, lon: number): string {
  const title = labelArea(boundsAround(lon, lat, 2)).title;
  return title ? `Near ${title}` : 'Pinned on the map';
}
