// The fair place to meet: the one where the longest walk anyone has is as short as it can be.
// Not the point halfway between the homes, which can be in a river. Every home's walk is worked
// out over the real streets, footpaths and bridges (walk-graph.ts).
//
// The streets come from a saved map when one holds everybody. If none does, just the streets
// around these homes are fetched once and kept on the phone, so it works with no signal later.
import { useEffect, useState } from 'react';
import { Circle, lonLat, milesTo, Person, Spot, walkMinutes } from './circle';
import { Bounds, tilesAt } from './map-areas';
import { getAreas, refreshAreas } from './offline-maps';
import { boxAround, Place, placeName, placesInBox } from './places-db';
import { ReadyGraph, walksFrom, WalkTo } from './walk-graph';
import { getWalkRoutes, graphFor, walkBounds } from './walk-routes';
import { Z } from './walk-tiles';

/** Past this nobody walks over to meet, so with only people that far there's nothing to pick. */
const MEET_MILES = 25;
/** With people this close, the middle is theirs. Anyone farther away still gets the spot. */
const NEAR_MILES = 6;
/** Streets are fetched for at most this many map squares, about 15 miles across. */
const MOST_TILES = 200;
const STREETS = 'circle';

export const YOU_ID = 'you';
type Home = { id: string; at: Spot; near: boolean };

/** Everyone who joined and has a home on the map. */
export const withHomes = (c: Circle): Person[] =>
  c.people.filter((p) => p.state === 'in' && p.card?.home);

/** Is anyone close enough that a place to meet makes sense? */
export const canMeet = (c: Circle) =>
  withHomes(c).some((p) => (milesTo(c.home, p.card!.home) ?? Infinity) <= MEET_MILES);

/** Every home a walk could start from, yours first. The middle is worked out from the `near` ones. */
function homesOf(c: Circle): Home[] {
  if (!c.home) return [];
  const all = withHomes(c)
    .map((p) => ({ id: p.id, at: p.card!.home!, miles: milesTo(c.home, p.card!.home)! }))
    .filter((h) => h.miles <= MEET_MILES);
  const some = all.some((h) => h.miles <= NEAR_MILES);
  return [
    { id: YOU_ID, at: c.home, near: true },
    ...all.map(({ id, at, miles }) => ({ id, at, near: !some || miles <= NEAR_MILES })),
  ];
}

export type Middle = {
  /** Places worth meeting at, the fairest first. */
  ideas: Spot[];
  /** Minutes on foot from someone's home, null when there's no way, or Infinity if too far to say. */
  walk: (id: string, home: Spot, to: Spot) => number | null;
  /** The line that walk follows, over real streets and bridges, when they're known. */
  line: (id: string, to: Spot) => [number, number][] | undefined;
  /** False when there were no streets to go by, so every walk is a guess from the distance. */
  real: boolean;
};

const minutes = (meters: number) => {
  const min = (meters / 1609.344) * 20;
  return min > 20 ? Math.round(min / 5) * 5 : Math.max(1, Math.round(min));
};
const guess = (home: Spot, to: Spot) => walkMinutes(milesTo(home, to)!);

/** A box around all of these, with room on every side to walk around something. */
function boxOf(homes: Home[], extra: number): Bounds {
  const boxes = homes.map((h) => boxAround(lonLat(h.at), extra));
  return [
    Math.min(...boxes.map((b) => b[0])),
    Math.min(...boxes.map((b) => b[1])),
    Math.max(...boxes.map((b) => b[2])),
    Math.max(...boxes.map((b) => b[3])),
  ];
}
const holds = (b: Bounds | null, inner: Bounds) =>
  !!b && b[0] <= inner[0] && b[1] <= inner[1] && b[2] >= inner[2] && b[3] >= inner[3];

const breathe = () => new Promise<void>((r) => setTimeout(r, 0));

// One fetch at a time: a second one waits, since the first may already bring what it needs.
let fetching: Promise<unknown> = Promise.resolve();
function fetchStreets(need: Bounds, box: Bounds): Promise<boolean> {
  const job = fetching.then(
    async () => holds(walkBounds(STREETS), need) || (await getWalkRoutes(STREETS, box)),
  );
  fetching = job.catch(() => {});
  return job;
}

async function streetsFor(homes: Home[]): Promise<ReadyGraph | null> {
  const need = boxOf(homes, 0.5);
  if (!getAreas().length) await refreshAreas();
  const saved = [STREETS, ...getAreas().map((a) => a.id)].find((id) => holds(walkBounds(id), need));
  if (saved) return graphFor(saved);
  // The bridge can be well to one side of everyone, so look wider the farther apart they are.
  const apart = Math.max(...homes.map((h) => milesTo(homes[0].at, h.at)!));
  const box = boxOf(homes, Math.max(1.2, apart * 0.4));
  if (tilesAt(box, Z) > MOST_TILES) return null;
  const late = new Promise<false>((r) => setTimeout(() => r(false), 40000));
  return (await Promise.race([fetchStreets(need, box), late])) ? graphFor(STREETS) : null;
}

// The landmarks saved with the streets have names only, so go by how they end.
const LANDMARK =
  /(school|library|church|cathedral|synagogue|museum|stadium|town hall|city hall|park)$/i;
const NOT_LANDMARK =
  /driving|beauty|pre-?school|nursery|dance|dog|car park|trailer|mobile|\brv\b|office|industrial|business|theme|water ?park|skate/i;

type Idea = { at: Spot; extra: number };
/**
 * Places that are easy to find. Never a hospital or a clinic, which fill up when things go wrong.
 * `extra` is how many minutes longer a walk to a better kind of place may be.
 */
function ideasIn(box: Bounds, g: ReadyGraph | null): Idea[] {
  const extra: Partial<Record<Place['kind'], number>> = { fire: 0, shelter: 0, police: 5 };
  const known = placesInBox(box)
    .filter((p) => p.name && p.kind in extra)
    .map((p) => ({
      at: { lat: p.lat, lon: p.lon, label: placeName(p) },
      extra: extra[p.kind]!,
    }));
  const marks = (g?.marks?.name ?? []).flatMap((label, i) => {
    const [lon, lat] = [g!.marks!.lon[i] / 1e6, g!.marks!.lat[i] / 1e6];
    const inside = lon > box[0] && lon < box[2] && lat > box[1] && lat < box[3];
    return inside && LANDMARK.test(label) && !NOT_LANDMARK.test(label)
      ? [{ at: { lat, lon, label }, extra: 5 }]
      : [];
  });
  return [...known, ...marks];
}

async function work(all: Home[]): Promise<Middle> {
  const homes = all.filter((h) => h.near);
  if (!homes.length)
    return { ideas: [], walk: (_, home, to) => guess(home, to), line: () => undefined, real: true };
  const g = await streetsFor(homes).catch(() => null);
  const onMap = ({ lon, lat }: Spot) =>
    !!g && lon >= g.bounds[0] && lon <= g.bounds[2] && lat >= g.bounds[1] && lat <= g.bounds[3];
  const walks = new Map<string, WalkTo>();
  if (g)
    for (const h of all.filter((x) => onMap(x.at))) {
      await breathe();
      walks.set(h.id, await walksFrom(g, lonLat(h.at), breathe));
    }
  const walk: Middle['walk'] = (id, home, to) => {
    if (!g) return guess(home, to);
    const from = walks.get(id);
    if (!from || !onMap(to)) return Infinity;
    const way = from(lonLat(to));
    return way && minutes(way.meters);
  };
  const line: Middle['line'] = (id, to) =>
    onMap(to) ? walks.get(id)?.(lonLat(to))?.line() : undefined;
  const longest = (at: Spot) => Math.max(...homes.map((h) => walk(h.id, h.at, at) ?? 1e4));
  const score = ({ at, extra }: Idea) => {
    const each = homes.map((h) => walk(h.id, h.at, at));
    const ok = each.filter((m) => m !== null);
    // Someone who can't get there at all is worse than any walk. Then the longest walk counts
    // most, and a shorter one for the rest breaks a near tie.
    return (
      (each.length - ok.length) * 1e4 +
      Math.max(0, ...ok) +
      ok.reduce((n, m) => n + m, 0) / each.length / 4 +
      extra
    );
  };
  let from = ideasIn(boxOf(homes, 1), g);
  if (from.length < 4) from = ideasIn(boxOf(homes, 3), g);
  const names = new Set<string>();
  const ideas = from
    .map((i) => ({ i, n: score(i) }))
    .sort((a, b) => a.n - b.n)
    .filter(({ i }) => !names.has(i.at.label) && names.add(i.at.label))
    .slice(0, 6)
    .map(({ i }) => i.at);
  // The best one stays first. The rest read from the shortest long walk to the longest.
  const rest = ideas.slice(1).sort((a, b) => longest(a) - longest(b));
  return { ideas: [...ideas.slice(0, 1), ...rest], walk, line, real: !!g };
}

let last: { key: string; job: Promise<Middle>; done?: Middle } | null = null;
const keyOf = (homes: Home[]) => homes.map((h) => `${h.id}:${h.at.lat},${h.at.lon}`).join('|');

/** Works out the middle, once for these homes. Called ahead of time by the circle's own page. */
export function findMiddle(c: Circle): Promise<Middle> {
  const homes = homesOf(c);
  const key = keyOf(homes);
  // A guess is worth another try: there may be internet now.
  if (last?.key === key && last.done?.real !== false) return last.job;
  const mine: NonNullable<typeof last> = { key, job: work(homes) };
  last = mine;
  mine.job.then((m) => (mine.done = m)).catch(() => last === mine && (last = null));
  return mine.job;
}

/** The middle for this circle, or null while it's being worked out. */
export function useMiddle(c: Circle): Middle | null {
  'use no memo';
  const key = keyOf(homesOf(c));
  const [got, setGot] = useState<{ key: string; middle: Middle } | null>(() =>
    last?.key === key && last.done?.real ? { key, middle: last.done } : null,
  );
  useEffect(() => {
    let on = true;
    findMiddle(c).then(
      (middle) => on && setGot({ key, middle }),
      () => {},
    );
    return () => void (on = false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return got?.key === key ? got.middle : null;
}
