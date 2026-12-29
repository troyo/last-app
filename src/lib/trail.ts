// "Retrace my steps": the path of a walk, and the way back along it. The iPhone part
// (modules/trail) writes the points itself, so it keeps going with the screen locked. Without it
// (Android, a browser) the walk is only recorded while the app is open.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Trail } from '../../modules/trail';
import { File, Paths } from './fs';
import { followMe } from './locate';
import { milesBetween } from './places-db';

export type LonLat = [number, number];
type Walk = {
  since: number;
  recording: boolean;
  /** On the way back: how far along the path they still are, as a place in the list of points. */
  back?: number;
};

const POINTS = new File(Paths.document, 'walk.csv');
const FILE = new File(Paths.document, 'walk.json');
let walk: Walk | null | undefined;
const subs = new Set<() => void>();

function load(): Walk | null {
  if (walk === undefined) {
    try {
      const v = FILE.exists ? (JSON.parse(FILE.textSync()) as Partial<Walk>) : {};
      walk = typeof v.since === 'number' ? { recording: false, ...v, since: v.since } : null;
    } catch {
      walk = null;
    }
  }
  return walk ?? null;
}
function save(next: Walk | null): boolean {
  walk = next;
  let ok = true;
  try {
    FILE.writeSync(JSON.stringify(next ?? {}));
  } catch {
    ok = false;
  }
  subs.forEach((f) => f());
  return ok;
}
const watch = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export const useWalk = () => useSyncExternalStore(watch, load, load);

// ---------- Recording ----------

let stopHere: (() => void) | undefined;
const heard = new Set<() => void>();

/** Puts one point in the file, for phones without the iPhone part. */
function write(lat: number, lon: number) {
  try {
    const was = POINTS.exists ? POINTS.textSync() : '';
    POINTS.writeSync(`${was}${lat.toFixed(6)},${lon.toFixed(6)},10,${Date.now()}\n`);
  } catch {
    // a full phone: the points so far still work
  }
  heard.forEach((f) => f());
}

function listen(): boolean {
  if (Trail) return Trail.isRunning() || Trail.start(POINTS.uri);
  stopHere ??= followMe(({ lat, lon }) => write(lat, lon));
  return true;
}
function quiet() {
  Trail?.stop();
  stopHere?.();
  stopHere = undefined;
}

/** Starts a new walk. Ask for location first. False if the phone won't. */
export function startWalk(): boolean {
  quiet();
  try {
    POINTS.writeSync('');
  } catch {
    return false;
  }
  if (!listen()) return false;
  return save({ since: Date.now(), recording: true });
}
export function turnBack(points: number) {
  const w = load();
  quiet();
  if (w) save({ ...w, recording: false, back: points - 1 });
}
/** Changed their mind on the way back: record on from here, without the part they've undone. */
export function keepWalking(path: LonLat[], at: number) {
  const w = load();
  if (!w) return;
  try {
    const kept = path.slice(0, at + 1);
    POINTS.writeSync(
      kept.map(([lon, lat]) => `${lat.toFixed(6)},${lon.toFixed(6)},10,${w.since}\n`).join(''),
    );
  } catch {
    return; // the way back they have is worth more
  }
  if (listen()) save({ since: w.since, recording: true });
}
export function setBack(back: number) {
  const w = load();
  if (w && w.back !== back) save({ ...w, back });
}
export function endWalk() {
  quiet();
  save(null);
  try {
    POINTS.writeSync('');
  } catch {
    // the next walk starts over anyway
  }
}
/** The app was closed in the middle of a walk: pick it up again when it opens. */
export function resumeWalk() {
  if (load()?.recording) listen();
}

/** The points so far, kept up to date while it records. */
export function usePath(on: boolean): LonLat[] {
  const [path, setPath] = useState<LonLat[]>([]);
  useEffect(() => {
    if (!on) return setPath([]);
    const read = () => {
      try {
        setPath(POINTS.exists ? readPath(POINTS.textSync()) : []);
      } catch {
        // half a line was being written: the next one has it
      }
    };
    read();
    heard.add(read);
    const sub = Trail?.addListener('onPoint', read);
    return () => {
      heard.delete(read);
      sub?.remove();
    };
  }, [on]);
  return path;
}

// ---------- The way back ----------

const METERS = 1609.34;
export const metersBetween = (a: LonLat, b: LonLat) => milesBetween(a, b) * METERS;

/** The file as a path, without points too close together to mean anything. */
export function readPath(csv: string): LonLat[] {
  const out: LonLat[] = [];
  for (const line of csv.split('\n')) {
    const [lat, lon, , at] = line.split(',').map(Number);
    if (!at || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const p: LonLat = [lon, lat];
    if (!out.length || metersBetween(out[out.length - 1], p) >= 6) out.push(p);
  }
  return out;
}

/** Meters walked from the start to each point. */
export function alongPath(path: LonLat[]): number[] {
  let sum = 0;
  return path.map((p, i) => (sum += i ? metersBetween(path[i - 1], p) : 0));
}

/** This close to the path, in meters, they're on it. GPS is off by 5 to 10 under trees. */
const ON = 22;
/** How far ahead on the path the arrow points: near enough to follow every bend. */
const LEAD = 28;
/** How far they can have walked since the last look. */
const REACH = 90;

export type Back = {
  /** Their place on the path now. Never goes back up it. */
  at: number;
  /** Where the arrow points. */
  to: LonLat;
  /** Meters off the path, when they've left it. */
  off: number;
  /** Meters left to the start. */
  left: number;
  done: boolean;
};

/**
 * Where to go next. It leads along the path itself and never cuts across to a part that only
 * looks close: between two bends of a mountain path there may be a cliff.
 */
export function wayBack(path: LonLat[], along: number[], me: LonLat, last: number): Back {
  const from = Math.max(0, Math.min(last, path.length - 1));
  let at = from;
  let best = Infinity;
  for (let i = from; i >= 0 && along[from] - along[i] <= REACH; i--) {
    const d = metersBetween(me, path[i]);
    if (d < best) {
      best = d;
      at = i;
    }
  }
  if (best > ON) {
    // Off the path. The closest part of what's left of it, and back onto it there.
    for (let i = from; i >= 0; i--) {
      const d = metersBetween(me, path[i]);
      if (d < best) {
        best = d;
        at = i;
      }
    }
    if (best > ON)
      return { at: from, to: path[at], off: best, left: along[at] + best, done: false };
  }
  let next = at;
  while (next > 0 && along[at] - along[next] < LEAD) next--;
  const left = along[at];
  return {
    at,
    to: path[next],
    off: 0,
    left,
    done: left < ON && metersBetween(me, path[0]) < ON,
  };
}

/** "300 feet", "1.2 miles". */
export function lengthWords(meters: number): string {
  const feet = meters * 3.281;
  if (feet < 1000) return `${Math.max(10, Math.round(feet / 10) * 10)} feet`;
  const miles = meters / METERS;
  const n = miles < 10 ? Math.round(miles * 10) / 10 : Math.round(miles);
  return `${n} ${n === 1 ? 'mile' : 'miles'}`;
}
