// The maths behind "save this area for offline".
//
// Map data comes from OpenFreeMap (free, built on OpenStreetMap). Their terms
// allow apps to save areas for offline use as long as each download stays
// under 3,000 map tiles / 50 MB, so every size below is planned to fit.

export type Bounds = [west: number, south: number, east: number, north: number];

export const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
export const TILE_LIMIT = 2800; // stay safely under OpenFreeMap's 3,000 per download
export const MAX_DETAIL = 14; // street-level; the map can't go finer than this
const MIN_ZOOM = 4;
const AVG_TILE_BYTES = 48 * 1024; // measured on a busy city (Miami); quiet places take less

export const AREA_SIZES = [
  // `short` is for the one-row size picker on the save screen.
  {
    id: 'neighborhood',
    label: 'Neighborhood',
    short: 'Nearby',
    miles: 5,
    hint: 'Walking distance',
  },
  { id: 'town', label: 'Town', short: 'Town', miles: 15, hint: 'Your town and around it' },
  {
    id: 'region',
    label: 'Region',
    short: 'Region',
    miles: 40,
    hint: 'A day’s drive on back roads',
  },
  {
    id: 'wide',
    label: 'Wide area',
    short: 'Wide',
    miles: 120,
    hint: 'State-sized, main roads and towns',
  },
] as const;
export type AreaSizeId = (typeof AREA_SIZES)[number]['id'];

/** A square box reaching `miles` in each direction from the center. */
export function boundsAround(lng: number, lat: number, miles: number): Bounds {
  const km = miles * 1.609344;
  const dLat = km / 110.574;
  const dLng = km / (111.32 * Math.max(Math.cos((lat * Math.PI) / 180), 0.05));
  return [
    Math.max(lng - dLng, -180),
    Math.max(lat - dLat, -85),
    Math.min(lng + dLng, 180),
    Math.min(lat + dLat, 85),
  ];
}

// The map draws the whole world this many pixels wide at zoom 0, twice that at zoom 1, and on.
const WORLD = 512;
const AROUND = 24901; // miles around the equator
const mercator = (lat: number) =>
  (1 - Math.log(Math.tan((lat * Math.PI) / 360 + Math.PI / 4)) / Math.PI) / 2;
const unmercator = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

/** A square frame drawn over the map, in pixels: its side, and how far its middle sits from the
 * middle of the map (down and right are plus). */
export type Frame = { side: number; x: number; y: number };

/** What's inside the frame, with the map's middle and zoom. */
export function boundsInFrame([lng, lat]: [number, number], zoom: number, f: Frame): Bounds {
  const world = WORLD * 2 ** zoom;
  const x = (lng + 180) / 360 + f.x / world;
  const y = mercator(lat) + f.y / world;
  const half = f.side / 2 / world;
  return [
    Math.max((x - half) * 360 - 180, -180),
    Math.max(unmercator(Math.min(y + half, 0.99)), -85),
    Math.min((x + half) * 360 - 180, 180),
    Math.min(unmercator(Math.max(y - half, 0.01)), 85),
  ];
}

/** The other way: where the map has to sit so the frame reaches `miles` each way from a place. */
export function viewForFrame([lng, lat]: [number, number], miles: number, f: Frame) {
  const zoom = Math.log2((AROUND * Math.cos((lat * Math.PI) / 180) * f.side) / (WORLD * 2 * miles));
  const world = WORLD * 2 ** zoom;
  const center: [number, number] = [
    lng - (f.x / world) * 360,
    unmercator(mercator(lat) - f.y / world),
  ];
  return { center, zoom };
}

const tileX = (lng: number, z: number) => Math.floor(((lng + 180) / 360) * 2 ** z);
const tileY = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
};

/** How many map tiles cover these bounds at one zoom level. */
export function tilesAt(b: Bounds, z: number): number {
  const max = 2 ** z - 1;
  const clamp = (n: number) => Math.min(Math.max(n, 0), max);
  const x = clamp(tileX(b[2], z)) - clamp(tileX(b[0], z)) + 1;
  const y = clamp(tileY(b[1], z)) - clamp(tileY(b[3], z)) + 1;
  return x * y;
}

/**
 * Plan a download: the finest detail that still fits the tile limit, with
 * how many tiles and roughly how many megabytes that is.
 */
export function planDownload(b: Bounds) {
  let maxZoom = MIN_ZOOM;
  let tiles = 0;
  for (let z = MIN_ZOOM; z <= MAX_DETAIL; z++) {
    const next = tiles + tilesAt(b, z);
    if (next > TILE_LIMIT) break;
    tiles = next;
    maxZoom = z;
  }
  return {
    minZoom: MIN_ZOOM,
    maxZoom,
    tiles,
    megabytes: Math.max(1, Math.round((tiles * AVG_TILE_BYTES) / (1024 * 1024))),
    streetLevel: maxZoom >= 13,
    // Said in plain words on the save panel, so nobody expects more than they get.
    detail:
      maxZoom >= MAX_DETAIL
        ? 'street-level detail'
        : maxZoom >= 13
          ? 'most streets (a little less detail)'
          : 'main roads and towns (less detail)',
    // Emergency places (hospitals, shelters...) are only in the zoom-14 tiles.
    places: maxZoom >= MAX_DETAIL,
  };
}

// What the map shows when the real one can't load: no signal and nothing saved yet.
// A plain background that needs no internet, so the emergency pins still have
// somewhere to be drawn.
export const BLANK_STYLE = {
  version: 8 as const,
  sources: {},
  layers: [
    { id: 'background', type: 'background' as const, paint: { 'background-color': '#E4EBE7' } },
  ],
};

// Short names for a saved map, so two saves never look the same in the list.
export const AREA_NAMES = ['Home', 'Family', 'Work', 'Way out', 'Other'] as const;

/** A GeoJSON outline of the box, to draw on the map. */
export function outlineOf(b: Bounds) {
  return {
    type: 'Feature' as const,
    properties: {},
    geometry: {
      type: 'Polygon' as const,
      coordinates: [
        [
          [b[0], b[1]],
          [b[2], b[1]],
          [b[2], b[3]],
          [b[0], b[3]],
          [b[0], b[1]],
        ],
      ],
    },
  };
}

/**
 * Everything on the map except this box (or everything, with no box): the part that
 * isn't saved, drawn striped so nobody mistakes it for a map that's broken or loading.
 */
export function outsideOf(b?: Bounds) {
  const world = [
    [-180, -85],
    [180, -85],
    [180, 85],
    [-180, 85],
    [-180, -85],
  ];
  // The hole runs the other way round from the outer ring.
  const hole = b
    ? [
        [
          [b[0], b[1]],
          [b[0], b[3]],
          [b[2], b[3]],
          [b[2], b[1]],
          [b[0], b[1]],
        ],
      ]
    : [];
  return {
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'Polygon' as const, coordinates: [world, ...hole] },
  };
}
