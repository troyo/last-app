// Where you live and who you look after. Survival advice is not one size fits
// all: Florida needs hurricane plans, Minnesota needs to survive winter.
//
// Everything here works with no internet. "Find me" uses the phone's GPS,
// which needs no signal, and matches it against a small table of places that
// ships inside the app. People outside the US (or anyone unsure) answer three
// plain questions instead.

import { STATE_SHAPES } from '../data/state-shapes';
import { File, Paths } from './fs';

export type Climate = 'cold' | 'mixed' | 'humid' | 'dry' | 'mild';
export type HazardId =
  | 'hurricane'
  | 'tornado'
  | 'earthquake'
  | 'wildfire'
  | 'flood'
  | 'winter'
  | 'heat';
export type HomeType = 'apartment' | 'house' | 'rural';
/** How long they are getting ready for. Matches the ids of the three checklists. */
export type Goal = '3-days' | '2-weeks' | '3-months' | '1-year';

export type Profile = {
  /** What we call the place on screen, e.g. "Florida". */
  place: string;
  /** US state code, when we know it. */
  state?: string;
  climate: Climate;
  hazards: HazardId[];
  home: HomeType;
  people: number;
  pets: number;
  /** How long they are prepping for. Older profiles don't have it. */
  goal?: Goal;
};

export const CLIMATES: Record<Climate, { title: string; blurb: string; icon: string }> = {
  cold: {
    title: 'Long, cold winters',
    blurb: 'Snow and ice for months. Staying warm is the first job.',
    icon: 'snowflake',
  },
  mixed: {
    title: 'Four seasons',
    blurb: 'Cold winters and hot summers. You need a plan for both.',
    icon: 'leaf-maple',
  },
  humid: {
    title: 'Hot and humid',
    blurb: 'Long sticky summers and mild winters. Heat and storms matter most.',
    icon: 'weather-partly-rainy',
  },
  dry: {
    title: 'Hot and dry',
    blurb: 'Little rain. Water is the first job, then shade.',
    icon: 'white-balance-sunny',
  },
  mild: {
    title: 'Mild and wet',
    blurb: 'Rarely very hot or very cold. Rain, damp and dry-season fires.',
    icon: 'weather-rainy',
  },
};

export const HOMES: Record<HomeType, { title: string; blurb: string; icon: string }> = {
  apartment: {
    title: 'Apartment or condo',
    blurb: 'Little storage, no yard, shared building',
    icon: 'office-building',
  },
  house: {
    title: 'House in a town or suburb',
    blurb: 'Some storage and a yard',
    icon: 'home',
  },
  rural: {
    title: 'Out in the country',
    blurb: 'Land, and neighbors far apart',
    icon: 'barn',
  },
};

export const GOALS: Record<Goal, { title: string; blurb: string; icon: string }> = {
  '3-days': {
    title: 'A few days',
    blurb: 'Storms, blackouts, a boil-water notice',
    icon: 'calendar-today',
  },
  '2-weeks': {
    title: 'A few weeks',
    blurb: 'A big disaster where help is slow to come',
    icon: 'calendar-week',
  },
  '3-months': {
    title: 'A few months',
    blurb: 'A long emergency with empty shelves',
    icon: 'calendar-month',
  },
  '1-year': {
    title: 'A year or more',
    blurb: 'Life without stores, running water or the grid',
    icon: 'calendar-star',
  },
};

// ---------- US states ----------
// code, name, rough center (lat, lon), climate, hazards.
// Hazard letters: H hurricane, T tornado, E earthquake, W wildfire, F flood,
// S winter storm, X extreme heat. Based on FEMA National Risk Index patterns.
const LETTER: Record<string, HazardId> = {
  H: 'hurricane',
  T: 'tornado',
  E: 'earthquake',
  W: 'wildfire',
  F: 'flood',
  S: 'winter',
  X: 'heat',
};

const RAW: [string, string, number, number, Climate, string][] = [
  ['AL', 'Alabama', 32.8, -86.8, 'humid', 'THFX'],
  ['AK', 'Alaska', 64.2, -152.5, 'cold', 'SEWF'],
  ['AZ', 'Arizona', 34.2, -111.7, 'dry', 'XWF'],
  ['AR', 'Arkansas', 34.9, -92.4, 'humid', 'TFXE'],
  ['CA', 'California', 37.2, -119.4, 'mild', 'EWFX'],
  ['CO', 'Colorado', 39.0, -105.5, 'cold', 'SWTF'],
  ['CT', 'Connecticut', 41.6, -72.7, 'mixed', 'SHF'],
  ['DE', 'Delaware', 39.0, -75.5, 'mixed', 'HFS'],
  ['DC', 'Washington, D.C.', 38.9, -77.0, 'mixed', 'FSX'],
  ['FL', 'Florida', 28.6, -82.4, 'humid', 'HFXT'],
  ['GA', 'Georgia', 32.7, -83.4, 'humid', 'HTFX'],
  ['HI', 'Hawaii', 20.3, -156.4, 'humid', 'HEFW'],
  ['ID', 'Idaho', 44.4, -114.6, 'cold', 'WSE'],
  ['IL', 'Illinois', 40.0, -89.2, 'mixed', 'TSFX'],
  ['IN', 'Indiana', 39.9, -86.3, 'mixed', 'TSF'],
  ['IA', 'Iowa', 42.1, -93.5, 'mixed', 'TSF'],
  ['KS', 'Kansas', 38.5, -98.4, 'mixed', 'TSXF'],
  ['KY', 'Kentucky', 37.5, -85.3, 'mixed', 'TFS'],
  ['LA', 'Louisiana', 31.1, -92.0, 'humid', 'HFTX'],
  ['ME', 'Maine', 45.4, -69.2, 'cold', 'SF'],
  ['MD', 'Maryland', 39.0, -76.8, 'mixed', 'HFS'],
  ['MA', 'Massachusetts', 42.3, -71.8, 'mixed', 'SHF'],
  ['MI', 'Michigan', 44.3, -85.4, 'cold', 'STF'],
  ['MN', 'Minnesota', 46.3, -94.3, 'cold', 'STF'],
  ['MS', 'Mississippi', 32.7, -89.7, 'humid', 'HTFX'],
  ['MO', 'Missouri', 38.4, -92.5, 'mixed', 'TFSE'],
  ['MT', 'Montana', 47.0, -109.6, 'cold', 'SWE'],
  ['NE', 'Nebraska', 41.5, -99.8, 'mixed', 'TSF'],
  ['NV', 'Nevada', 39.3, -116.6, 'dry', 'XEW'],
  ['NH', 'New Hampshire', 43.7, -71.6, 'cold', 'SF'],
  ['NJ', 'New Jersey', 40.2, -74.7, 'mixed', 'HFS'],
  ['NM', 'New Mexico', 34.4, -106.1, 'dry', 'WXF'],
  ['NY', 'New York', 42.9, -75.5, 'mixed', 'SFH'],
  ['NC', 'North Carolina', 35.6, -79.4, 'humid', 'HFT'],
  ['ND', 'North Dakota', 47.5, -100.5, 'cold', 'SFT'],
  ['OH', 'Ohio', 40.3, -82.8, 'mixed', 'TSF'],
  ['OK', 'Oklahoma', 35.6, -97.5, 'mixed', 'TXWF'],
  ['OR', 'Oregon', 43.9, -120.6, 'mild', 'EWSF'],
  ['PA', 'Pennsylvania', 40.9, -77.8, 'mixed', 'SFT'],
  ['PR', 'Puerto Rico', 18.2, -66.4, 'humid', 'HEF'],
  ['RI', 'Rhode Island', 41.7, -71.6, 'mixed', 'HSF'],
  ['SC', 'South Carolina', 33.9, -80.9, 'humid', 'HFEX'],
  ['SD', 'South Dakota', 44.4, -100.2, 'cold', 'STF'],
  ['TN', 'Tennessee', 35.9, -86.4, 'humid', 'TFE'],
  ['TX', 'Texas', 31.5, -99.3, 'humid', 'HTFXW'],
  ['UT', 'Utah', 39.3, -111.7, 'dry', 'EWSX'],
  ['VT', 'Vermont', 44.1, -72.7, 'cold', 'SF'],
  ['VA', 'Virginia', 37.5, -78.9, 'mixed', 'HFS'],
  ['WA', 'Washington', 47.4, -120.5, 'mild', 'EWSF'],
  ['WV', 'West Virginia', 38.6, -80.6, 'mixed', 'FS'],
  ['WI', 'Wisconsin', 44.6, -89.9, 'cold', 'STF'],
  ['WY', 'Wyoming', 43.0, -107.5, 'cold', 'SW'],
];

export type USState = {
  code: string;
  name: string;
  lat: number;
  lon: number;
  climate: Climate;
  hazards: HazardId[];
};

export const STATES: USState[] = RAW.map(([code, name, lat, lon, climate, h]) => ({
  code,
  name,
  lat,
  lon,
  climate,
  hazards: [...h].map((c) => LETTER[c]),
}));

export const findState = (code?: string) => STATES.find((s) => s.code === code);

type Outline = { code: string; rings: number[][]; box: [number, number, number, number] };
let outlines: Outline[] | null = null;
function getOutlines(): Outline[] {
  if (!outlines) {
    outlines = Object.entries(STATE_SHAPES).map(([code, rings]) => {
      const box: [number, number, number, number] = [90, 180, -90, -180];
      for (const ring of rings)
        for (let i = 0; i < ring.length; i += 2) {
          box[0] = Math.min(box[0], ring[i]);
          box[1] = Math.min(box[1], ring[i + 1]);
          box[2] = Math.max(box[2], ring[i]);
          box[3] = Math.max(box[3], ring[i + 1]);
        }
      return { code, rings, box };
    });
  }
  return outlines;
}

/** Is the point inside this outline? (Classic ray casting on lat/lon.) */
function inRing(lat: number, lon: number, ring: number[]) {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const [ya, xa, yb, xb] = [ring[i], ring[i + 1], ring[j], ring[j + 1]];
    if (ya > lat !== yb > lat && lon < ((xb - xa) * (lat - ya)) / (yb - ya) + xa) inside = !inside;
  }
  return inside;
}

/** Miles from the point to the nearest edge of this outline. */
function milesToRing(lat: number, lon: number, ring: number[]) {
  // Flatten the map around the point, in miles. Plenty accurate over the
  // few dozen miles we care about.
  const my = 69.05;
  const mx = 69.17 * Math.cos((lat * Math.PI) / 180);
  let best = Infinity;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const ax = (ring[j + 1] - lon) * mx;
    const ay = (ring[j] - lat) * my;
    const bx = (ring[i + 1] - lon) * mx;
    const by = (ring[i] - lat) * my;
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

export type Found = {
  /** Best guess first, then close neighbors. Empty when clearly outside the US. */
  states: USState[];
  /** True when the position is inside the first state, not just near it. */
  inside: boolean;
};

/**
 * Which state a GPS position is in, using real (simplified) state outlines
 * that ship in the app. Near a border, neighbors within a few miles are
 * offered too, so the person can tap the right one.
 *
 * (The first version measured to each state's middle, which got big states
 * badly wrong: New York City is closer to the middle of New Jersey, Connecticut
 * and Delaware than to the middle of New York.)
 */
export function statesNear(lat: number, lon: number): Found {
  const NEIGHBOR = 10; // miles: also offer a state this close to the border
  const OFFSHORE = 30; // miles: on a boat or a beach, still count the nearest state
  // A degree box around the point, so far-away states are skipped quickly.
  const pad = 0.6;
  const scored: { code: string; d: number }[] = [];
  for (const o of getOutlines()) {
    const [s, w, n, e] = o.box;
    if (lat < s - pad || lat > n + pad || lon < w - pad * 2 || lon > e + pad * 2) continue;
    if (o.rings.some((r) => inRing(lat, lon, r))) {
      scored.push({ code: o.code, d: 0 });
      continue;
    }
    const d = Math.min(...o.rings.map((r) => milesToRing(lat, lon, r)));
    if (d <= OFFSHORE) scored.push({ code: o.code, d });
  }
  scored.sort((a, b) => a.d - b.d);
  if (scored.length === 0) return { states: [], inside: false };
  const first = scored[0];
  const rest = scored.slice(1).filter((x) => x.d <= Math.max(NEIGHBOR, first.d + NEIGHBOR));
  const states = [first, ...rest]
    .slice(0, 3)
    .map((x) => findState(x.code))
    .filter((st): st is USState => !!st);
  return { states, inside: first.d === 0 };
}

// ---------- The three-question way ----------

export type Winter = 'snowy' | 'cold' | 'mild' | 'warm';
export type Summer = 'sticky' | 'dry' | 'warm' | 'cool';

export const WINTERS: Record<Winter, string> = {
  snowy: 'Snow and ice for months',
  cold: 'Cold, with some snow',
  mild: 'Cool and rainy, rarely freezes',
  warm: 'Warm all year',
};
export const SUMMERS: Record<Summer, string> = {
  sticky: 'Hot and sticky',
  dry: 'Hot and dry',
  warm: 'Warm and pleasant',
  cool: 'Cool',
};

export function climateFrom(winter: Winter, summer: Summer): Climate {
  if (winter === 'snowy') return 'cold';
  if (summer === 'dry' && winter !== 'cold') return 'dry';
  if (winter === 'cold') return 'mixed';
  if (summer === 'sticky') return 'humid';
  if (winter === 'warm') return summer === 'dry' ? 'dry' : 'humid';
  return 'mild';
}

/** Sensible starting ticks for the "what can happen here" question. */
export function likelyHazards(climate: Climate): HazardId[] {
  switch (climate) {
    case 'cold':
      return ['winter', 'flood'];
    case 'mixed':
      return ['winter', 'flood', 'heat'];
    case 'humid':
      return ['heat', 'flood'];
    case 'dry':
      return ['heat', 'wildfire'];
    case 'mild':
      return ['flood', 'wildfire'];
  }
}

// ---------- Saved on the phone ----------

const FILE = new File(Paths.document, 'place.json');
type Saved = { profile?: Profile; skipped?: boolean };
let cache: Saved | null = null;

function load(): Saved {
  if (cache === null) {
    cache = {};
    try {
      if (FILE.exists) cache = JSON.parse(FILE.textSync()) as Saved;
    } catch {
      // start fresh
    }
  }
  return cache;
}

function save(next: Saved) {
  cache = next;
  try {
    FILE.writeSync(JSON.stringify(next));
  } catch {
    // not worth interrupting anyone over
  }
}

export const getProfile = (): Profile | undefined => load().profile;
/** True once the person has either set up their place or chosen "later". */
export const placeAsked = (): boolean => !!load().profile || !!load().skipped;
export const saveProfile = (profile: Profile) => save({ profile });
export const skipPlace = () => save({ ...load(), skipped: true });

/** Gallons of drinking and washing water one person needs per day here. */
export const waterPerDay = (p?: Profile) =>
  p && (p.climate === 'dry' || p.climate === 'humid') ? 1.5 : 1;

const NEXT: Record<HazardId, string> = {
  hurricane: 'hurricane',
  tornado: 'tornado',
  earthquake: 'earthquake',
  wildfire: 'wildfire',
  flood: 'flood',
  winter: 'winter storm',
  heat: 'heat wave',
};

/**
 * Their next likely emergency, from what they picked at setup: "hurricane in Florida",
 * "wildfire" (no state), or "big emergency" when we don't know.
 */
export function nextEmergency(): string {
  const p = getProfile();
  const what = p?.hazards?.length ? NEXT[p.hazards[0]] : undefined;
  if (!what) return 'big emergency';
  const where = findState(p?.state)?.name;
  return where ? `${what} in ${where}` : what;
}
