// Emergency places that ship inside the app: hospitals, clinics, police, fire
// stations, shelters, pharmacies and drinking water across the US, from
// OpenStreetMap. Because the list lives in the app itself, the map can show
// them at every zoom level and answer "where's the nearest hospital?" with no
// signal and no saved area at all. Built by tools/build-places.py.
import { loadPlaceData, PLACE_STATES } from '../data/places';

export type PlaceKind =
  | 'hospital'
  | 'clinic'
  | 'police'
  | 'fire'
  | 'shelter'
  | 'pharmacy'
  | 'water';

export type Kind = {
  id: PlaceKind;
  code: string; // one letter in the data files
  label: string; // several of them
  one: string; // a single place, for unnamed ones
  color: string;
};

// Order is the order they're listed in.
export const KINDS: Kind[] = [
  {
    id: 'hospital',
    code: 'H',
    label: 'Hospitals',
    one: 'Hospital',
    color: '#D32F2F',
  },
  {
    id: 'clinic',
    code: 'U',
    label: 'Clinics',
    one: 'Clinic',
    color: '#C2185B',
  },
  {
    id: 'shelter',
    code: 'S',
    label: 'Shelters',
    one: 'Shelter',
    color: '#6A3FB5',
  },
  {
    id: 'water',
    code: 'W',
    label: 'Drinking water',
    one: 'Drinking water',
    color: '#0277BD',
  },
  {
    id: 'fire',
    code: 'F',
    label: 'Fire stations',
    one: 'Fire station',
    color: '#E65100',
  },
  {
    id: 'police',
    code: 'P',
    label: 'Police',
    one: 'Police',
    color: '#1E4FB8',
  },
  {
    id: 'pharmacy',
    code: 'R',
    label: 'Pharmacies',
    one: 'Pharmacy',
    color: '#00796B',
  },
];

export const kindOf = (id: string) => KINDS.find((k) => k.id === id);
const BY_CODE: Record<string, Kind> = Object.fromEntries(KINDS.map((k) => [k.code, k]));

export type Place = {
  id: number;
  kind: PlaceKind;
  lon: number;
  lat: number;
  name: string;
};

type LonLat = [number, number];

// ---------- Loading ----------

// The map data files bus stops, office parking lots and college "evacuation points" under shelter.
// Someone in trouble would walk to one and find a sign, so a shelter has to sound like one.
const SHELTER =
  /shelter|mission|homeless|salvation army|emergency hub|disaster hub|refuge|red cross|\bhousing\b|haven|warming|warm center|\binn\b|village|\bhouse\b|rescue|hope|gospel|union/i;
const NOT_SHELTER =
  /evacuation point|assembly|muster|fraternity|sorority|animal|humane|\bpets?\b|\bcats?\b|\bdogs?\b|picnic|\bbus\b|\bpark\b|pavilion|ronald mcdonald|\b(street|st|avenue|ave|road|rd|boulevard|blvd|drive|way)\b.*(&|@|\/| at | and )/i;

const cache: Record<string, Place[]> = {};
const byId = new Map<number, Place>();
let nextId = 1;

/** One state's places, parsed once and kept. */
export function placesIn(code: string): Place[] {
  if (cache[code]) return cache[code];
  const raw = loadPlaceData(code);
  const out: Place[] = [];
  if (raw) {
    for (const line of raw.split('\n')) {
      if (!line) continue;
      const [c, lon, lat, name] = line.split('\t');
      const kind = BY_CODE[c];
      if (!kind) continue;
      if (kind.id === 'shelter' && (!SHELTER.test(name ?? '') || NOT_SHELTER.test(name))) continue;
      const place: Place = {
        id: nextId++,
        kind: kind.id,
        lon: Number(lon) / 1e4,
        lat: Number(lat) / 1e4,
        name: name ?? '',
      };
      out.push(place);
      byId.set(place.id, place);
    }
  }
  cache[code] = out;
  return out;
}

const overlaps = (a: number[], b: number[]) =>
  a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];

/** States whose places could fall inside this box (west, south, east, north). */
export function statesIn(box: number[]): string[] {
  return PLACE_STATES.filter((st) => overlaps(st.bbox, box)).map((st) => st.code);
}

/** A box of roughly `miles` around a point. */
export function boxAround([lon, lat]: LonLat, miles: number): number[] {
  const dLat = miles / 69;
  const dLon = miles / (69 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  return [lon - dLon, lat - dLat, lon + dLon, lat + dLat];
}

/** Every place in the states touching this box. */
export function placesNear(box: number[]): Place[] {
  return statesIn(box).flatMap(placesIn);
}

/**
 * Only the places inside this box. This is what a map should draw: handing it every place
 * in a state (10,000 or more around a big city) is what made maps slow.
 */
export function placesInBox(box: number[]): Place[] {
  const out: Place[] = [];
  for (const p of placesNear(box))
    if (p.lon >= box[0] && p.lon <= box[2] && p.lat >= box[1] && p.lat <= box[3]) out.push(p);
  return out;
}

// ---------- Distance and direction ----------

export function milesBetween(a: LonLat, b: LonLat) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b[1] - a[1]);
  const dLon = rad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

const POINTS = [
  'north',
  'northeast',
  'east',
  'southeast',
  'south',
  'southwest',
  'west',
  'northwest',
];

/** Which way to head, as a word: "northeast". */
export function directionTo(a: LonLat, b: LonLat) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(rad(b[0] - a[0])) * Math.cos(rad(b[1]));
  const x =
    Math.cos(rad(a[1])) * Math.sin(rad(b[1])) -
    Math.sin(rad(a[1])) * Math.cos(rad(b[1])) * Math.cos(rad(b[0] - a[0]));
  const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return POINTS[Math.round(deg / 45) % 8];
}

/** "northeast" → "NE", for tight spaces. */
export const shortDirection = (word: string) =>
  word.replace('north', 'N').replace('south', 'S').replace('east', 'E').replace('west', 'W');

export const formatMiles = (mi: number) =>
  mi < 0.1 ? '<0.1 mi' : mi < 10 ? `${mi.toFixed(1)}\u00A0mi` : `${String(Math.round(mi)).replace(/\B(?=(\d{3})+$)/g, ',')}\u00A0mi`;

export type Nearby = Place & { miles: number; direction: string };

/** The nearest places of one kind (or any kind), closest first. */
export function nearest(from: LonLat, kind?: PlaceKind, limit = 5, reachMiles = 60): Nearby[] {
  // Look in a growing box so a quiet rural area still finds something.
  for (const miles of [10, 30, reachMiles]) {
    const box = boxAround(from, miles);
    const found = placesNear(box)
      .filter(
        (p) =>
          (!kind || p.kind === kind) &&
          p.lon >= box[0] &&
          p.lon <= box[2] &&
          p.lat >= box[1] &&
          p.lat <= box[3],
      )
      .map((p) => ({
        ...p,
        miles: milesBetween(from, [p.lon, p.lat]),
        direction: directionTo(from, [p.lon, p.lat]),
      }))
      .sort((a, b) => a.miles - b.miles);
    if (found.length >= limit || miles === reachMiles) return found.slice(0, limit);
  }
  return [];
}

// "Hospital" in the list also covers places with no emergency room: mental health, rehab,
// surgery, cancer and long-term care (Kindred, Select Specialty and other chains). Pointing a
// hurt person at one costs them time, so pass them over.
const NO_ER = new RegExp(
  [
    'behavior|psychiatr|mental|rehab|recovery|surg(ery|ical) (cent|hosp)|long.?term|ltac|sub.?acute',
    'hospice|nursing|veterinar|animal|\\bpet\\b|dental|\\beye\\b|therapy|treatment|addiction',
    'eating disorder|state hospital|cancer|orthop|spine|shriners|imaging|wellness center',
    'medical office|urgent care|specialty|kindred|encompass|\\bvibra\\b|promise hosp',
    'vascular|gastro|senior|cornerstone hosp|lifecare hosp|\\bpam health',
  ].join('|'),
  'i',
);

// The list also has doctors' offices and unnamed buildings, so a name that sounds like a full
// hospital wins when it isn't much farther.
const FULL_HOSPITAL = /hospital|medical cent|emergency|trauma|health system/i;
const WORTH_THE_TRIP_MILES = 10;

/** Names of taps on the open map are often junk, and plenty of places have none. */
export const placeName = (p: Place) =>
  p.kind === 'water' ? 'Drinking water' : p.name || kindOf(p.kind)!.one;

/**
 * Places of one kind to choose from, best first, all inside `box` (a saved map) when there is one.
 * Hospitals that can't treat an emergency are left out.
 */
export function helpAround(from: LonLat, kind: PlaceKind, box?: number[], limit = 40): Nearby[] {
  const reach = box
    ? Math.min(
        200,
        Math.max(
          ...[
            [box[0], box[1]],
            [box[2], box[1]],
            [box[0], box[3]],
            [box[2], box[3]],
          ].map((c) => milesBetween(from, c as LonLat)),
        ),
      )
    : 60;
  const near = nearest(from, kind, box ? 400 : 120, reach).filter(
    (p) => !box || (p.lon > box[0] && p.lon < box[2] && p.lat > box[1] && p.lat < box[3]),
  );
  if (kind !== 'hospital') return near.slice(0, limit);
  const ok = near.filter((p) => !NO_ER.test(p.name));
  const full = ok.find((p) => FULL_HOSPITAL.test(p.name));
  if (!full || full.miles - ok[0].miles > WORTH_THE_TRIP_MILES) return ok.slice(0, limit);
  return [full, ...ok.filter((p) => p !== full)].slice(0, limit);
}

/** The one place to send someone: the closest, skipping hospitals that can't treat an emergency. */
export function nearestHelp(from: LonLat, kind: PlaceKind): Nearby | undefined {
  if (kind !== 'hospital') return nearest(from, kind, 1)[0];
  const near = nearest(from, kind, 40);
  const ok = near.filter((p) => !NO_ER.test(p.name));
  const full = ok.find((p) => FULL_HOSPITAL.test(p.name));
  if (full && full.miles - ok[0].miles <= WORTH_THE_TRIP_MILES) return full;
  return ok[0] ?? near[0];
}

// ---------- For the map ----------

/** Map features for these places; the map colors and letters them by `kind`. */
export function toFeatures(places: Place[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: places.map((p) => ({
      type: 'Feature',
      id: p.id,
      geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
      properties: { id: p.id, kind: p.kind, name: placeName(p) },
    })),
  };
}

/** Look a place back up from a tapped map feature. */
export function placeById(id: number): Place | undefined {
  return byId.get(id);
}
