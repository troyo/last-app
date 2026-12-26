// Walking directions with no internet: saving and loading each map's streets.
//
// When a map area is downloaded, we also fetch the same map tiles' street and footpath
// lines (OpenStreetMap data from OpenFreeMap), join them into a network (walk-graph.ts)
// and save it next to the map. Finding a route later needs no internet at all.
import { useEffect, useSyncExternalStore } from 'react';
import { Directory, File, Paths } from './fs';
import { Bounds, boundsAround, MAP_STYLE, tilesAt } from './map-areas';
import {
  buildGraph,
  findRoute,
  pack,
  prepare,
  RawMark,
  RawName,
  RawWay,
  ReadyGraph,
  SavedGraph,
  unpack,
  WalkGraph,
  WalkRoute,
} from './walk-graph';
import { readTile, tileX, tileY, Z } from './walk-tiles';

type LonLat = [number, number];

// Walking routes cover up to about 15 miles each way from the middle of a map. Bigger
// maps get routes for their middle part: nobody walks across a whole region.
const REACH_MILES = 15;
const MAX_TILES = 1600;
// What one tile of a busy city comes to once saved. Quiet places take far less.
const TILE_MB = 0.045;

const DIR = new Directory(Paths.document, 'walk');
const safe = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '_');
const fileFor = (id: string) => new File(DIR, `${safe(id)}.json`);
// A tiny file saying what the network covers, so checking a map doesn't read megabytes.
const metaFor = (id: string) => new File(DIR, `${safe(id)}.meta.json`);

export type WalkState =
  | { state: 'none' }
  | { state: 'building'; percent: number }
  | { state: 'ready'; bounds: Bounds }
  | { state: 'failed' };

const states = new Map<string, WalkState>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (id: string, st: WalkState) => {
  states.set(id, st);
  emit();
};

/** What part of a map gets walking routes. */
export function routeBounds(area: Bounds): Bounds {
  const mid: LonLat = [(area[0] + area[2]) / 2, (area[1] + area[3]) / 2];
  let miles = REACH_MILES;
  let box = boundsAround(mid[0], mid[1], miles);
  while (tilesAt(box, Z) > MAX_TILES && miles > 3) {
    miles -= 1;
    box = boundsAround(mid[0], mid[1], miles);
  }
  return [
    Math.max(area[0], box[0]),
    Math.max(area[1], box[1]),
    Math.min(area[2], box[2]),
    Math.min(area[3], box[3]),
  ];
}

function stateOf(id: string): WalkState {
  const known = states.get(id);
  if (known) return known;
  let st: WalkState = { state: 'none' };
  try {
    const meta = metaFor(id);
    if (meta.exists && fileFor(id).exists)
      st = { state: 'ready', bounds: JSON.parse(meta.textSync()).bounds as Bounds };
  } catch {
    // unreadable: treat as missing
  }
  states.set(id, st);
  return st;
}

/** What a map's saved streets cover, or null when it has none. */
export function walkBounds(id: string): Bounds | null {
  const st = stateOf(id);
  return st.state === 'ready' ? st.bounds : null;
}

/** Whether a map has walking routes yet. Updates as they're fetched. */
export function useWalkState(id: string | undefined): WalkState {
  // stateOf() reads module state; the React Compiler would cache its first answer.
  'use no memo';
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => (id ? states.get(id) : undefined),
    () => undefined,
  );
  return id ? stateOf(id) : { state: 'none' };
}

// ---------- Fetching and building ----------

let tileUrl: string | null = null;
async function getTileUrl() {
  if (tileUrl) return tileUrl;
  // The map style names its tile source; the source says where tiles live today.
  const style = await (await fetch(MAP_STYLE)).json();
  const src = Object.values(style.sources ?? {}).find((s: any) => s.type === 'vector' && s.url) as
    | { url: string }
    | undefined;
  if (!src) throw new Error('no tile source');
  const tj = await (await fetch(src.url)).json();
  tileUrl = String(tj.tiles[0]);
  return tileUrl;
}

async function fetchTile(url: string, tries = 3): Promise<ArrayBuffer | null> {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'LastApp/1.0 (offline preparedness guide)' },
      });
      if (res.status === 204 || res.status === 404) return null; // empty sea or desert
      if (res.ok) return await res.arrayBuffer();
    } catch {
      // try again
    }
    await new Promise((r) => setTimeout(r, 800 * (i + 1)));
  }
  throw new Error('tile failed');
}

const running = new Set<string>();

/** How far walking directions reach from the middle, in miles, or null if they cover the whole map. */
export function walkReach(area: Bounds): number | null {
  const b = routeBounds(area);
  if (b[1] <= area[1] && b[3] >= area[3] && b[0] <= area[0] && b[2] >= area[2]) return null;
  return Math.round(((b[3] - b[1]) / 2) * 69);
}

/** What a saved map's walking directions really take on the phone, in MB. */
export function walkSize(id: string) {
  try {
    const f = fileFor(id);
    return f.exists ? (f.size ?? 0) / 1e6 : 0;
  } catch {
    return 0;
  }
}

/** Rough size of a map's walking directions on the phone, in MB (for the save panel). */
export function walkMegabytes(area: Bounds) {
  return Math.max(1, Math.round(tilesAt(routeBounds(area), Z) * TILE_MB));
}

/** Fetch and save walking routes for a map. Needs internet; safe to call twice. */
export async function getWalkRoutes(id: string, area: Bounds): Promise<boolean> {
  if (running.has(id)) return true;
  running.add(id);
  set(id, { state: 'building', percent: 0 });
  try {
    const b = routeBounds(area);
    const url = await getTileUrl();
    const jobs: [number, number][] = [];
    for (let x = tileX(b[0]); x <= tileX(b[2]); x++)
      for (let y = tileY(b[3]); y <= tileY(b[1]); y++) jobs.push([x, y]);
    const ways: RawWay[] = [];
    const names: RawName[] = [];
    const marks: RawMark[] = [];
    let done = 0;
    let next = 0;
    const worker = async () => {
      while (next < jobs.length) {
        const [x, y] = jobs[next++];
        const buf = await fetchTile(
          url.replace('{z}', String(Z)).replace('{x}', String(x)).replace('{y}', String(y)),
        );
        if (buf) readTile(buf, x, y, ways, names, marks);
        done++;
        // Leave the last few percent for joining everything up.
        if (done % 10 === 0)
          set(id, { state: 'building', percent: Math.floor((done / jobs.length) * 90) });
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    set(id, { state: 'building', percent: 92 });
    await new Promise((r) => setTimeout(r, 30)); // let the screen show it
    const graph = await buildGraph(
      ways,
      names,
      b,
      marks,
      () => new Promise((r) => setTimeout(r, 0)),
    );
    if (!DIR.exists) DIR.create({ intermediates: true });
    fileFor(id).writeSync(JSON.stringify(pack(graph)));
    metaFor(id).writeSync(JSON.stringify({ bounds: b, builtAt: new Date().toISOString() }));
    loaded = { id, graph: prepare(graph) };
    set(id, { state: 'ready', bounds: b });
    return true;
  } catch {
    set(id, { state: 'failed' });
    return false;
  } finally {
    running.delete(id);
  }
}

/** Forget a map's walking routes (when the map is deleted). */
export function removeWalkRoutes(id: string) {
  try {
    for (const f of [fileFor(id), metaFor(id)]) if (f.exists) f.delete();
  } catch {
    // nothing to remove
  }
  if (loaded?.id === id) loaded = null;
  states.delete(id);
  emit();
}

// ---------- Routing ----------

// One map's network kept in memory: they're a few MB, so only the one in use.
let loaded: { id: string; graph: ReadyGraph } | null = null;

export function graphFor(id: string): ReadyGraph | null {
  if (loaded?.id === id) return loaded.graph;
  try {
    const f = fileFor(id);
    if (!f.exists) return null;
    const g = unpack(JSON.parse(f.textSync()) as WalkGraph | SavedGraph);
    loaded = { id, graph: prepare(g) };
    return loaded.graph;
  } catch {
    return null;
  }
}

export type RouteResult =
  | { ok: true; route: WalkRoute }
  | { ok: false; why: 'no-data' | 'outside' | 'no-path' };

/** A walking route between two spots inside a downloaded map. */
export function walkRoute(id: string, from: LonLat, to: LonLat): RouteResult {
  const g = graphFor(id);
  if (!g) return { ok: false, why: 'no-data' };
  const inB = ([lon, lat]: LonLat) =>
    lon >= g.bounds[0] && lon <= g.bounds[2] && lat >= g.bounds[1] && lat <= g.bounds[3];
  if (!inB(from) || !inB(to)) return { ok: false, why: 'outside' };
  const route = findRoute(g, from, to);
  return route ? { ok: true, route } : { ok: false, why: 'no-path' };
}

/** Load a map's network ahead of time, so the first route comes back quickly. */
export function useWarmWalk(id: string | undefined, ready: boolean) {
  useEffect(() => {
    if (!id || !ready) return;
    const t = setTimeout(() => graphFor(id), 400);
    return () => clearTimeout(t);
  }, [id, ready]);
}
