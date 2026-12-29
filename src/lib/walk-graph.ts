// Walking directions with no internet: the maths.
//
// When a map area is downloaded we also keep its streets and footpaths as a simple
// network of points joined by lines (a "graph"). Finding a walking route is then a
// search through that network on the phone itself. This file has no phone-only code
// so it can be tested on a computer.

type LonLat = [number, number];

// What kind of way a line is. One letter each, to keep saved files small.
// From OpenStreetMap via the map tiles' "transportation" layer.
export const WAY = {
  f: { label: 'a footpath', cost: 1.0 }, // footway, path, pedestrian, cycleway
  s: { label: 'steps', cost: 1.3 },
  m: { label: 'a side street', cost: 1.0 }, // minor / residential
  v: { label: 'a lane', cost: 1.05 }, // service roads, driveways, parking aisles
  k: { label: 'a dirt track', cost: 1.1 },
  t: { label: 'a road', cost: 1.05 }, // tertiary
  d: { label: 'a main road', cost: 1.15 }, // secondary
  p: { label: 'a main road', cost: 1.25 }, // primary
  x: { label: 'a highway', cost: 2.0 }, // trunk: walkable, but avoid
} as const;
export type WayCode = keyof typeof WAY;

/** Turn the tiles' class/subclass into one of our way codes, or null if you can't walk it. */
export function wayCode(cls: string, subclass?: string, access?: string): WayCode | null {
  if (access === 'no') return null;
  switch (cls) {
    case 'path':
      return subclass === 'steps' ? 's' : subclass === 'bridleway' ? 'k' : 'f';
    case 'minor':
      return 'm';
    case 'service':
      return 'v';
    case 'track':
      return 'k';
    case 'tertiary':
      return 't';
    case 'secondary':
      return 'd';
    case 'primary':
      return 'p';
    case 'trunk':
      return 'x';
    default:
      return null; // motorways, railways, ferries, raceways, construction
  }
}

/** One line from the map tiles, in longitude/latitude. */
export type RawWay = { coords: LonLat[]; way: WayCode; bridge?: boolean };
/** A named street line from the tiles' "transportation_name" layer. */
export type RawName = { coords: LonLat[]; name: string };

/** Something easy to spot from the street: a school, gas station, church, park... */
export type RawMark = { at: LonLat; name: string };

/** The saved network. Points are stored as whole numbers (millionths of a degree). */
export type WalkGraph = {
  v: 1;
  bounds: [number, number, number, number]; // what the network covers
  lon: number[];
  lat: number[];
  a: number[]; // edge start point
  b: number[]; // edge end point
  w: string; // way code of each edge, one letter each
  n: number[]; // street name of each edge (index into names, -1 = none)
  names: string[];
  // Landmarks to mention in the steps (older saves have none).
  marks?: { lon: number[]; lat: number[]; name: string[] };
};

// ---------- Saving ----------

// How it's written to the phone: each number as the step from the one before it, since
// neighbors in the list are neighbors on the ground. A third of the size, same streets.
export type SavedGraph = Omit<WalkGraph, 'v'> & { v: 2 };

const steps = (list: number[]) => list.map((n, i) => (i ? n - list[i - 1] : n));
function unsteps(list: number[]) {
  for (let i = 1; i < list.length; i++) list[i] += list[i - 1];
  return list;
}

export function pack(g: WalkGraph): SavedGraph {
  return {
    ...g,
    v: 2,
    lon: steps(g.lon),
    lat: steps(g.lat),
    a: steps(g.a),
    b: g.b.map((b, i) => b - g.a[i]),
    n: steps(g.n),
  };
}

/** Reads both kinds: maps saved before 1.0.9 have the plain numbers. */
export function unpack(g: WalkGraph | SavedGraph): WalkGraph {
  if (g.v === 1) return g;
  const a = unsteps(g.a);
  return {
    ...g,
    v: 1,
    lon: unsteps(g.lon),
    lat: unsteps(g.lat),
    a,
    b: g.b.map((b, i) => b + a[i]),
    n: unsteps(g.n),
  };
}

// ---------- Building ----------

// Flat x/y in meters around a center point. Plenty accurate for a town.
function projector(lon0: number, lat0: number) {
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180);
  const ky = 110574;
  return {
    to: ([lon, lat]: LonLat): [number, number] => [(lon - lon0) * kx, (lat - lat0) * ky],
    from: (x: number, y: number): LonLat => [lon0 + x / kx, lat0 + y / ky],
  };
}

const MERGE = 1.2; // points closer than this (meters) are the same point
const LONGEST = 40; // long straight lines get a point this often, so a walk can start mid-block
const SNAP = 4; // a dead end this close to another line joins it
const NAME_REACH = 6; // a street name applies to lines within this many meters
const SIDEWALK = 18; // and to a footpath running beside it, which is its sidewalk

class Grid {
  cells = new Map<string, number[]>();
  constructor(public size: number) {}
  key(x: number, y: number) {
    return `${Math.floor(x / this.size)},${Math.floor(y / this.size)}`;
  }
  add(x: number, y: number, id: number) {
    const k = this.key(x, y);
    const c = this.cells.get(k);
    if (c) c.push(id);
    else this.cells.set(k, [id]);
  }
  /** File one id under every cell a box touches (for long lines). */
  addBox(x0: number, y0: number, x1: number, y1: number, id: number) {
    const s = this.size;
    for (let i = Math.floor(Math.min(x0, x1) / s); i <= Math.floor(Math.max(x0, x1) / s); i++)
      for (let j = Math.floor(Math.min(y0, y1) / s); j <= Math.floor(Math.max(y0, y1) / s); j++) {
        const k = `${i},${j}`;
        const c = this.cells.get(k);
        if (c) c.push(id);
        else this.cells.set(k, [id]);
      }
  }
  /** Ids in the cells touching a box. */
  near(x0: number, y0: number, x1: number, y1: number, out: number[] = []) {
    const s = this.size;
    for (let i = Math.floor(Math.min(x0, x1) / s); i <= Math.floor(Math.max(x0, x1) / s); i++)
      for (let j = Math.floor(Math.min(y0, y1) / s); j <= Math.floor(Math.max(y0, y1) / s); j++) {
        const c = this.cells.get(`${i},${j}`);
        if (c) for (const id of c) out.push(id);
      }
    return out;
  }
}

/** Nearest point on segment a-b to p: [x, y, t (0..1), distance]. */
function onSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): [number, number, number, number] {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const x = ax + t * dx;
  const y = ay + t * dy;
  return [x, y, t, Math.hypot(px - x, py - y)];
}

const bearingDiff = (a: number, b: number) => {
  let d = Math.abs(a - b) % Math.PI; // direction doesn't matter, so 0..180 folded
  return Math.min(d, Math.PI - d);
};

/**
 * Join lines cut up by map tiles into one network: points that sit on top of each other
 * become one point, and dead ends that stop right at another line are joined to it.
 */
export async function buildGraph(
  ways: RawWay[],
  names: RawName[],
  bounds: [number, number, number, number],
  marks: RawMark[] = [],
  // Called now and then, so a phone can keep its screen moving during a big build.
  breathe: () => Promise<void> = async () => {},
): Promise<WalkGraph> {
  let work = 0;
  const tick = () => (++work & 2047) === 0;
  const P = projector((bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2);
  const xs: number[] = [];
  const ys: number[] = [];
  const pointGrid = new Grid(MERGE * 2);
  const pointAt = (x: number, y: number) => {
    for (const id of pointGrid.near(x - MERGE, y - MERGE, x + MERGE, y + MERGE))
      if (Math.hypot(xs[id] - x, ys[id] - y) <= MERGE) return id;
    const id = xs.length;
    xs.push(x);
    ys.push(y);
    pointGrid.add(x, y, id);
    return id;
  };

  // Edges, kept in flat lists. Dead edges (split in two) get way = ''.
  const ea: number[] = [];
  const eb: number[] = [];
  const ew: string[] = [];
  const eBridge: boolean[] = [];
  const seen = new Set<string>();
  const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const edgeGrid = new Grid(30);
  const addEdge = (a: number, b: number, w: string, bridge = false) => {
    if (a === b) return -1;
    const k = pairKey(a, b);
    if (seen.has(k)) return -1;
    seen.add(k);
    ea.push(a);
    eb.push(b);
    ew.push(w);
    eBridge.push(bridge);
    const e = ea.length - 1;
    edgeGrid.addBox(xs[a], ys[a], xs[b], ys[b], e);
    return e;
  };
  const kill = (e: number) => {
    ew[e] = '';
    seen.delete(pairKey(ea[e], eb[e]));
  };
  for (const way of ways) {
    if (tick()) await breathe();
    let prev = -1;
    for (const c of way.coords) {
      const [x, y] = P.to(c);
      const id = pointAt(x, y);
      if (prev >= 0) addEdge(prev, id, way.way, way.bridge);
      prev = id;
    }
  }

  // Streets that cross with no shared point (map tiles drop points on straight lines):
  // join them where they cross. Bridges and tunnels are left alone.
  const cuts = new Map<number, { t: number; p: number }[]>();
  const cut = (e: number, t: number, p: number) => {
    const list = cuts.get(e);
    if (list) list.push({ t, p });
    else cuts.set(e, [{ t, p }]);
  };
  const edgeCount = ea.length;
  // A line that ends or bends on the middle of another one (a T junction, or two copies of a
  // street where map tiles overlap): join them there too. A point on the ground never joins the
  // bridge above it.
  const ground = new Uint8Array(xs.length);
  const raised = new Uint8Array(xs.length);
  for (let e = 0; e < edgeCount; e++) {
    const on = eBridge[e] ? raised : ground;
    on[ea[e]] = 1;
    on[eb[e]] = 1;
  }
  const pointCount = xs.length;
  for (let p = 0; p < pointCount; p++) {
    if (tick()) await breathe();
    const px = xs[p];
    const py = ys[p];
    for (const e of new Set(edgeGrid.near(px - MERGE, py - MERGE, px + MERGE, py + MERGE))) {
      const a = ea[e];
      const b = eb[e];
      if (a === p || b === p || !(eBridge[e] ? raised : ground)[p]) continue;
      const [, , t, d] = onSegment(px, py, xs[a], ys[a], xs[b], ys[b]);
      if (d <= MERGE && t > 0 && t < 1) cut(e, t, p);
    }
  }
  for (let e = 0; e < edgeCount; e++) {
    if (tick()) await breathe();
    if (eBridge[e]) continue;
    const a = ea[e];
    const b = eb[e];
    const ax = xs[a];
    const ay = ys[a];
    const dx = xs[b] - ax;
    const dy = ys[b] - ay;
    for (const f of new Set(edgeGrid.near(ax, ay, xs[b], ys[b]))) {
      if (f <= e || eBridge[f]) continue;
      const c = ea[f];
      const d = eb[f];
      if (c === a || c === b || d === a || d === b) continue;
      const ex = xs[d] - xs[c];
      const ey = ys[d] - ys[c];
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue; // parallel
      const t = ((xs[c] - ax) * ey - (ys[c] - ay) * ex) / den;
      const u = ((xs[c] - ax) * dy - (ys[c] - ay) * dx) / den;
      if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
      const p = pointAt(ax + t * dx, ay + t * dy);
      cut(e, t, p);
      cut(f, u, p);
    }
  }
  for (const [e, list] of cuts) {
    const w = ew[e];
    const bridge = eBridge[e];
    kill(e);
    list.sort((m, n) => m.t - n.t);
    let prev = ea[e];
    for (const { p } of list) {
      addEdge(prev, p, w, bridge);
      prev = p;
    }
    addEdge(prev, eb[e], w, bridge);
  }

  // Join dead ends to the line they almost touch (tile edges, simplified junctions).
  const degree = new Array(xs.length).fill(0);
  ea.forEach((a, i) => {
    if (!ew[i]) return;
    degree[a]++;
    degree[eb[i]]++;
  });
  const deadEnds = degree.flatMap((d, i) => (d === 1 ? [i] : []));
  for (const p of deadEnds) {
    if (tick()) await breathe();
    const px = xs[p];
    const py = ys[p];
    let best = -1;
    let bestHit: [number, number, number, number] | null = null;
    for (const e of new Set(edgeGrid.near(px - SNAP, py - SNAP, px + SNAP, py + SNAP))) {
      if (!ew[e] || ea[e] === p || eb[e] === p) continue;
      const hit = onSegment(px, py, xs[ea[e]], ys[ea[e]], xs[eb[e]], ys[eb[e]]);
      if (hit[3] <= SNAP && (!bestHit || hit[3] < bestHit[3])) {
        best = e;
        bestHit = hit;
      }
    }
    if (best < 0 || !bestHit) continue;
    const [x, y] = bestHit;
    const a = ea[best];
    const b = eb[best];
    const w = ew[best];
    // Close to an end of that line: join to the end. Otherwise split the line.
    let q: number;
    if (Math.hypot(xs[a] - x, ys[a] - y) <= MERGE) q = a;
    else if (Math.hypot(xs[b] - x, ys[b] - y) <= MERGE) q = b;
    else {
      q = xs.length;
      xs.push(x);
      ys.push(y);
      kill(best);
      addEdge(a, q, w, eBridge[best]);
      addEdge(q, b, w, eBridge[best]);
    }
    addEdge(p, q, w);
  }

  // Street names: each edge takes the name of a named line running along it.
  const nameList: string[] = [];
  const nameIndex = new Map<string, number>();
  const segs: { ax: number; ay: number; bx: number; by: number; n: number; ang: number }[] = [];
  const nameGrid = new Grid(40);
  for (const nm of names) {
    if (!nm.name) continue;
    let n = nameIndex.get(nm.name);
    if (n === undefined) {
      n = nameList.length;
      nameList.push(nm.name);
      nameIndex.set(nm.name, n);
    }
    for (let i = 1; i < nm.coords.length; i++) {
      const [ax, ay] = P.to(nm.coords[i - 1]);
      const [bx, by] = P.to(nm.coords[i]);
      const id = segs.length;
      segs.push({ ax, ay, bx, by, n, ang: Math.atan2(by - ay, bx - ax) });
      nameGrid.addBox(ax, ay, bx, by, id);
    }
  }

  // Write out the living edges, dropping points nothing uses.
  const keep = new Map<number, number>();
  const out: WalkGraph = {
    v: 1,
    bounds,
    lon: [],
    lat: [],
    a: [],
    b: [],
    w: '',
    n: [],
    names: nameList,
  };
  const idOf = (p: number) => {
    let id = keep.get(p);
    if (id === undefined) {
      id = out.lon.length;
      keep.set(p, id);
      const [lon, lat] = P.from(xs[p], ys[p]);
      out.lon.push(Math.round(lon * 1e6));
      out.lat.push(Math.round(lat * 1e6));
    }
    return id;
  };
  const wl: string[] = [];
  for (let e = 0; e < ea.length; e++) {
    if (tick()) await breathe();
    if (!ew[e]) continue;
    const a = ea[e];
    const b = eb[e];
    const mx = (xs[a] + xs[b]) / 2;
    const my = (ys[a] + ys[b]) / 2;
    const ang = Math.atan2(ys[b] - ys[a], xs[b] - xs[a]);
    let name = -1;
    const r = ew[e] === 'f' ? SIDEWALK : NAME_REACH;
    let bestD = r;
    for (const id of new Set(nameGrid.near(mx - r, my - r, mx + r, my + r))) {
      const s = segs[id];
      const d = onSegment(mx, my, s.ax, s.ay, s.bx, s.by)[3];
      if (d < bestD && bearingDiff(ang, s.ang) < 0.45) {
        bestD = d;
        name = s.n;
      }
    }
    // Long straight lines get points along the way.
    const parts = Math.max(1, Math.ceil(Math.hypot(xs[b] - xs[a], ys[b] - ys[a]) / LONGEST));
    let from = idOf(a);
    for (let k = 1; k <= parts; k++) {
      let to: number;
      if (k === parts) to = idOf(b);
      else {
        const [lon, lat] = P.from(
          xs[a] + ((xs[b] - xs[a]) * k) / parts,
          ys[a] + ((ys[b] - ys[a]) * k) / parts,
        );
        to = out.lon.length;
        out.lon.push(Math.round(lon * 1e6));
        out.lat.push(Math.round(lat * 1e6));
      }
      out.a.push(from);
      out.b.push(to);
      wl.push(ew[e]);
      out.n.push(name);
      from = to;
    }
  }
  out.w = wl.join('');
  // Landmarks: one per name within 60 m, so a chain store isn't listed twice in a row.
  const m = { lon: [] as number[], lat: [] as number[], name: [] as string[] };
  const markGrid = new Grid(60);
  const kept: { x: number; y: number; name: string }[] = [];
  for (const mk of marks) {
    const [x, y] = P.to(mk.at);
    if (
      kept.length &&
      markGrid.near(x - 60, y - 60, x + 60, y + 60).some((i) => kept[i].name === mk.name)
    )
      continue;
    markGrid.add(x, y, kept.length);
    kept.push({ x, y, name: mk.name });
    m.lon.push(Math.round(mk.at[0] * 1e6));
    m.lat.push(Math.round(mk.at[1] * 1e6));
    m.name.push(mk.name);
  }
  if (m.name.length) out.marks = m;
  return out;
}

// ---------- Routing ----------

export type Step = {
  text: string; // "Turn left onto Main Street"
  meters: number; // how far this step goes
  turn: 'start' | 'straight' | 'left' | 'right' | 'sharp-left' | 'sharp-right' | 'arrive';
  /** Something to look out for on the way: "You’ll pass Lincoln Elementary on your left". */
  pass?: string;
};
export type WalkRoute = {
  line: LonLat[];
  meters: number;
  steps: Step[];
  /** How far the start and end are from the nearest path (meters). */
  offStart: number;
  offEnd: number;
};

/** A graph ready to search: neighbors listed per point. */
export type ReadyGraph = WalkGraph & {
  x: Float64Array; // meters east of the middle
  y: Float64Array;
  first: Int32Array; // first neighbor slot of each point
  next: Int32Array; // neighbor slots: other point
  edge: Int32Array; // neighbor slots: which edge
  comp: Int32Array; // which connected piece each point is in
  grid: Grid;
  proj: ReturnType<typeof projector>;
  mx: Float64Array; // landmarks, in meters
  my: Float64Array;
  markGrid: Grid;
};

export function prepare(g: WalkGraph): ReadyGraph {
  const proj = projector((g.bounds[0] + g.bounds[2]) / 2, (g.bounds[1] + g.bounds[3]) / 2);
  const N = g.lon.length;
  const x = new Float64Array(N);
  const y = new Float64Array(N);
  const grid = new Grid(100);
  for (let i = 0; i < N; i++) {
    const [px, py] = proj.to([g.lon[i] / 1e6, g.lat[i] / 1e6]);
    x[i] = px;
    y[i] = py;
    grid.add(px, py, i);
  }
  const count = new Int32Array(N + 1);
  for (let e = 0; e < g.a.length; e++) {
    count[g.a[e] + 1]++;
    count[g.b[e] + 1]++;
  }
  for (let i = 0; i < N; i++) count[i + 1] += count[i];
  const first = count.slice();
  const fill = count.slice(0, N);
  const next = new Int32Array(g.a.length * 2);
  const edge = new Int32Array(g.a.length * 2);
  for (let e = 0; e < g.a.length; e++) {
    next[fill[g.a[e]]] = g.b[e];
    edge[fill[g.a[e]]++] = e;
    next[fill[g.b[e]]] = g.a[e];
    edge[fill[g.b[e]]++] = e;
  }
  // Connected pieces, so a start and end are never picked on two separate islands.
  const comp = new Int32Array(N).fill(-1);
  let c = 0;
  const stack: number[] = [];
  for (let i = 0; i < N; i++) {
    if (comp[i] >= 0) continue;
    comp[i] = c;
    stack.push(i);
    while (stack.length) {
      const p = stack.pop()!;
      for (let s = first[p]; s < first[p + 1]; s++)
        if (comp[next[s]] < 0) {
          comp[next[s]] = c;
          stack.push(next[s]);
        }
    }
    c++;
  }
  const M = g.marks?.name.length ?? 0;
  const mx = new Float64Array(M);
  const my = new Float64Array(M);
  const markGrid = new Grid(100);
  for (let i = 0; i < M; i++) {
    const [px, py] = proj.to([g.marks!.lon[i] / 1e6, g.marks!.lat[i] / 1e6]);
    mx[i] = px;
    my[i] = py;
    markGrid.add(px, py, i);
  }
  return { ...g, x, y, first, next, edge, comp, grid, proj, mx, my, markGrid };
}

/** Points near a spot, closest first. */
function closePoints(g: ReadyGraph, px: number, py: number, reach: number, limit: number) {
  let found: { id: number; d: number }[] = [];
  for (let r = 100; r <= reach && found.length < limit; r *= 2) {
    found = [];
    for (const id of g.grid.near(px - r, py - r, px + r, py + r)) {
      const d = Math.hypot(g.x[id] - px, g.y[id] - py);
      if (d <= r) found.push({ id, d });
    }
  }
  return found.sort((a, b) => a.d - b.d).slice(0, limit);
}

/** Does this saved network cover a spot? */
export function covers(g: WalkGraph, [lon, lat]: LonLat) {
  const b = g.bounds;
  return lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3];
}

/** A min-heap of point ids keyed by cost. */
class Heap {
  ids: number[] = [];
  keys: number[] = [];
  push(id: number, key: number) {
    const { ids, keys } = this;
    let i = ids.length;
    ids.push(id);
    keys.push(key);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (keys[p] <= key) break;
      ids[i] = ids[p];
      keys[i] = keys[p];
      i = p;
    }
    ids[i] = id;
    keys[i] = key;
  }
  pop(): number {
    const { ids, keys } = this;
    const top = ids[0];
    const lastId = ids.pop()!;
    const lastKey = keys.pop()!;
    if (ids.length) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= ids.length) break;
        if (c + 1 < ids.length && keys[c + 1] < keys[c]) c++;
        if (keys[c] >= lastKey) break;
        ids[i] = ids[c];
        keys[i] = keys[c];
        i = c;
      }
      ids[i] = lastId;
      keys[i] = lastKey;
    }
    return top;
  }
  get size() {
    return this.ids.length;
  }
}

const TURN_COST = 25; // meters
const MAX_OFF = 1500; // meters: further than this from any path and we won't guess

/** Find a walking route. Returns null if there's no path data near either end. */
export function findRoute(g: ReadyGraph, from: LonLat, to: LonLat): WalkRoute | null {
  const [fx, fy] = g.proj.to(from);
  const [tx, ty] = g.proj.to(to);
  const starts = closePoints(g, fx, fy, MAX_OFF, 12);
  const ends = closePoints(g, tx, ty, MAX_OFF, 12);
  // Pick the closest start and end that are on the same connected piece.
  let pick: [number, number, number, number] | null = null;
  for (const s of starts)
    for (const e of ends)
      if (g.comp[s.id] === g.comp[e.id] && (!pick || s.d + e.d < pick[2] + pick[3]))
        pick = [s.id, e.id, s.d, e.d];
  if (!pick) return null;
  const [start, goal, offStart, offEnd] = pick;

  const N = g.x.length;
  const cost = new Float64Array(N).fill(Infinity);
  const prev = new Int32Array(N).fill(-1);
  const via = new Int32Array(N).fill(-1);
  const done = new Uint8Array(N);
  const heap = new Heap();
  const gx = g.x[goal];
  const gy = g.y[goal];
  cost[start] = 0;
  heap.push(start, 0);
  while (heap.size) {
    const p = heap.pop();
    if (done[p]) continue;
    done[p] = 1;
    if (p === goal) break;
    for (let s = g.first[p]; s < g.first[p + 1]; s++) {
      const q = g.next[s];
      if (done[q]) continue;
      const e = g.edge[s];
      const len = Math.hypot(g.x[q] - g.x[p], g.y[q] - g.y[p]);
      // A small cost for every change of street, so routes don't zig-zag through a grid.
      const turn = via[p] >= 0 && g.n[via[p]] !== g.n[e] ? TURN_COST : 0;
      const c = cost[p] + len * WAY[g.w[e] as WayCode].cost + turn;
      if (c < cost[q]) {
        cost[q] = c;
        prev[q] = p;
        via[q] = e;
        heap.push(q, c + Math.hypot(g.x[q] - gx, g.y[q] - gy));
      }
    }
  }
  if (!done[goal]) return null;

  const points: number[] = [];
  const edges: number[] = [];
  for (let p = goal; p !== start; p = prev[p]) {
    points.push(p);
    edges.push(via[p]);
  }
  points.push(start);
  points.reverse();
  edges.reverse();

  // Step onto the first street where it's closest, not at its next corner, which can be behind
  // you. The same at the end.
  const path = points.map((p): [number, number] => [g.x[p], g.y[p]]);
  const trim = (px: number, py: number, end: number, inner: number, off: number) => {
    if (path.length < 2) return { off, cut: 0 };
    const [x, y, t, d] = onSegment(px, py, ...path[end], ...path[inner]);
    if (t <= 0 || d >= off) return { off, cut: 0 };
    const cut = Math.hypot(x - path[end][0], y - path[end][1]);
    path[end] = [x, y];
    return { off: d, cut };
  };
  const s = trim(fx, fy, 0, 1, offStart);
  const e = trim(tx, ty, path.length - 1, path.length - 2, offEnd);

  const line: LonLat[] = [from, ...path.map(([x, y]) => g.proj.from(x, y)), to];
  let meters = s.off + e.off;
  for (let i = 1; i < path.length; i++)
    meters += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  const steps = makeSteps(g, points, edges);
  if (steps.length) {
    steps[0].meters = Math.max(1, steps[0].meters - s.cut);
    const last = steps[steps.length - 1];
    last.meters = Math.max(1, last.meters - e.cut);
  }
  return { line, meters, steps, offStart: s.off, offEnd: e.off };
}

// ---------- From one place to everywhere ----------

/** The closest point that belongs to the real street network, not to a cut-off courtyard path. */
function doorTo(g: ReadyGraph, at: LonLat, reach: number) {
  const [x, y] = g.proj.to(at);
  const sizes = pieceSizes(g);
  const close = closePoints(g, x, y, reach, 24);
  return close.find((p) => sizes[g.comp[p.id]] >= g.x.length * 0.02);
}
const sizesOf = new WeakMap<ReadyGraph, Int32Array>();
function pieceSizes(g: ReadyGraph) {
  let sizes = sizesOf.get(g);
  if (!sizes) {
    sizes = new Int32Array(g.x.length);
    for (const c of g.comp) sizes[c]++;
    sizesOf.set(g, sizes);
  }
  return sizes;
}

/** How to walk to a spot: how far, and the line it follows. Null when there is no way. */
export type WalkTo = (to: LonLat) => { meters: number; line: () => LonLat[] } | null;

/**
 * How far it really is to walk from one place to anywhere on the network, over its streets, paths
 * and bridges. The answer is in meters with the line it follows, or null where there is no way.
 */
export async function walksFrom(
  g: ReadyGraph,
  from: LonLat,
  breathe: () => Promise<void> = async () => {},
): Promise<WalkTo> {
  const door = doorTo(g, from, 800);
  if (!door) return () => null;
  const N = g.x.length;
  const cost = new Float64Array(N).fill(Infinity);
  const meters = new Float32Array(N).fill(Infinity);
  const prev = new Int32Array(N).fill(-1);
  const done = new Uint8Array(N);
  const heap = new Heap();
  cost[door.id] = meters[door.id] = door.d;
  heap.push(door.id, door.d);
  let work = 0;
  while (heap.size) {
    const p = heap.pop();
    if (done[p]) continue;
    done[p] = 1;
    if ((++work & 8191) === 0) await breathe();
    for (let s = g.first[p]; s < g.first[p + 1]; s++) {
      const q = g.next[s];
      if (done[q]) continue;
      const len = Math.hypot(g.x[q] - g.x[p], g.y[q] - g.y[p]);
      const c = cost[p] + len * WAY[g.w[g.edge[s]] as WayCode].cost;
      if (c < cost[q]) {
        cost[q] = c;
        meters[q] = meters[p] + len;
        prev[q] = p;
        heap.push(q, c);
      }
    }
  }
  return (to) => {
    const end = doorTo(g, to, 400);
    if (!end || meters[end.id] === Infinity) return null;
    const line = () => {
      const out: LonLat[] = [to];
      for (let p = end.id; p >= 0; p = prev[p]) out.push([g.lon[p] / 1e6, g.lat[p] / 1e6]);
      return [...out, from].reverse();
    };
    return { meters: meters[end.id] + end.d, line };
  };
}

// ---------- Turn-by-turn steps ----------

const COMPASS = [
  'east',
  'northeast',
  'north',
  'northwest',
  'west',
  'southwest',
  'south',
  'southeast',
];

type Leg = {
  name: string;
  meters: number;
  key: string;
  back?: boolean; // this stretch starts by turning around
  tail?: number; // where the little unnamed bits folded onto its end begin
  from: number; // where in the route's point list this stretch starts and ends
  to: number;
};

/** The landmark closest to a spot, within `reach` meters. */
function markNear(g: ReadyGraph, x: number, y: number, reach: number) {
  let best = -1;
  let bestD = reach;
  for (const i of g.markGrid.near(x - reach, y - reach, x + reach, y + reach)) {
    const d = Math.hypot(g.mx[i] - x, g.my[i] - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

/** One landmark to look out for along a long stretch, and which side it's on. */
function markAlong(g: ReadyGraph, points: number[], leg: Leg, used: Set<number>) {
  if (leg.meters < 200 || !g.mx.length) return undefined;
  let best = -1;
  let bestScore = Infinity;
  let bestSide = '';
  let walked = 0;
  for (let k = leg.from; k < leg.to; k++) {
    const p = points[k];
    const q = points[k + 1];
    const dx = g.x[q] - g.x[p];
    const dy = g.y[q] - g.y[p];
    walked += Math.hypot(dx, dy);
    // Not right at the start or end: the turn itself already names those.
    if (walked < 80 || walked > leg.meters - 80) continue;
    const i = markNear(g, g.x[q], g.y[q], 50);
    if (i < 0 || used.has(i)) continue;
    const d = Math.hypot(g.mx[i] - g.x[q], g.my[i] - g.y[q]);
    // Prefer close ones near the middle of the stretch.
    const score = d + Math.abs(walked - leg.meters / 2) / 10;
    if (score < bestScore) {
      bestScore = score;
      best = i;
      const cross = dx * (g.my[i] - g.y[p]) - dy * (g.mx[i] - g.x[p]);
      bestSide = cross > 0 ? 'left' : 'right';
    }
  }
  if (best < 0) return undefined;
  used.add(best);
  return `You’ll pass ${g.marks!.name[best]} on your ${bestSide}`;
}

// How far before and after a corner to look when working out which way you turn. Map lines have
// tiny kinks, so the last few feet alone can point anywhere.
const LOOK = 15;

/** Which way the route runs over the stretch just before (-1) or just after (1) a point. */
function headingAt(g: ReadyGraph, points: number[], at: number, dir: 1 | -1): number | null {
  const p = points[at];
  let i = at;
  while (points[i + dir] !== undefined) {
    i += dir;
    if (Math.hypot(g.x[points[i]] - g.x[p], g.y[points[i]] - g.y[p]) >= LOOK) break;
  }
  if (i === at) return null;
  const q = points[i];
  return Math.atan2((g.y[q] - g.y[p]) * dir, (g.x[q] - g.x[p]) * dir);
}

/** How far you turn between two spots on the route, in degrees. Left is positive. */
function turnBetween(g: ReadyGraph, points: number[], before: number, after: number): number {
  const a = headingAt(g, points, before, -1);
  const b = headingAt(g, points, after, 1);
  if (a === null || b === null) return 0;
  let d = ((b - a) * 180) / Math.PI;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/** Group the route into stretches along one street, and say how to turn between them. */
function makeSteps(g: ReadyGraph, points: number[], edges: number[]): Step[] {
  if (!edges.length) return [];
  const legs: Leg[] = [];
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    const p = points[i];
    const q = points[i + 1];
    const len = Math.hypot(g.x[q] - g.x[p], g.y[q] - g.y[p]);
    const n = g.n[e];
    const w = g.w[e] as WayCode;
    const name = n >= 0 ? g.names[n] : WAY[w].label;
    const key = n >= 0 ? `n${n}` : `w${WAY[w].label}`;
    const last = legs[legs.length - 1];
    // Coming back the same way is its own stretch, or "turn left" would be said the wrong way round.
    const o = points[i - 1];
    const back =
      i > 0 &&
      (g.x[p] - g.x[o]) * (g.x[q] - g.x[p]) + (g.y[p] - g.y[o]) * (g.y[q] - g.y[p]) < 0 &&
      Math.abs(turnBetween(g, points, i, i)) > 150;
    if (last && last.key === key && !back) {
      last.meters += len;
      last.to = i + 1;
    } else legs.push({ name, meters: len, key, back, from: i, to: i + 1 });
  }
  // Fold tiny unnamed bits (a few meters joining two lines) into the stretch before,
  // then join stretches that end up side by side on the same street.
  const folded: Leg[] = [];
  for (const leg of legs) {
    const prev = folded[folded.length - 1];
    const same = prev?.key === leg.key;
    if (prev && !leg.back && (same || (leg.meters < 15 && leg.key.startsWith('w')))) {
      prev.meters += leg.meters;
      prev.to = leg.to;
      prev.tail = same ? undefined : (prev.tail ?? leg.from);
    } else folded.push({ ...leg });
  }
  legs.splice(0, legs.length, ...folded);
  const steps: Step[] = [];
  const head =
    COMPASS[Math.round((((headingAt(g, points, 0, 1) ?? 0) * 180) / Math.PI + 360) / 45) % 8];
  const used = new Set<number>();
  steps.push({
    text: `Head ${head} on ${legs[0].name}`,
    meters: legs[0].meters,
    turn: 'start',
    pass: markAlong(g, points, legs[0], used),
  });
  for (let i = 1; i < legs.length; i++) {
    const d = turnBetween(g, points, legs[i - 1].tail ?? legs[i].from, legs[i].from);
    // Angles here count counter-clockwise, so positive is a left turn.
    const side = d > 0 ? 'left' : 'right';
    const a = Math.abs(d);
    const [verb, turn]: [string, Step['turn']] = legs[i].back
      ? ['Turn around on', 'sharp-left']
      : a < 25
        ? ['Continue onto', 'straight']
        : a < 60
          ? [`Bear ${side} onto`, side]
          : a < 135
            ? [`Turn ${side} onto`, side]
            : [`Make a sharp ${side} onto`, side === 'left' ? 'sharp-left' : 'sharp-right'];
    // Name something you can see at the corner, if there is one.
    const corner = points[legs[i].from];
    const m = markNear(g, g.x[corner], g.y[corner], 60);
    if (m >= 0) used.add(m);
    const at = m >= 0 ? ` at ${g.marks!.name[m]}` : '';
    steps.push({
      text: `${verb} ${legs[i].name}${at}`,
      meters: legs[i].meters,
      turn,
      pass: markAlong(g, points, legs[i], used),
    });
  }
  return steps;
}

// ---------- Words ----------

/** "500 ft" or "1.2 mi". */
export function formatWalk(meters: number) {
  const feet = meters * 3.28084;
  if (feet < 1000) return `${Math.max(50, Math.round(feet / 50) * 50)} ft`;
  const mi = meters / 1609.344;
  return `${mi < 10 ? mi.toFixed(1) : Math.round(mi)} mi`;
}

/** Walking time at an easy 3 mph: "about 25 min" or "about 2 hr 10 min". */
export function walkTime(meters: number) {
  const min = Math.max(1, Math.round((meters / 1609.344) * 20));
  if (min < 60) return `about ${min} min`;
  const near = Math.round(min / 5) * 5; // to the nearest 5, before splitting off the hours
  const h = Math.floor(near / 60);
  const m = near % 60;
  return `about ${h} hr${m ? ` ${m} min` : ''}`;
}
