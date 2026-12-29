// Reading street lines out of OpenFreeMap's map tiles (OpenMapTiles layout).
// No phone-only code here, so it can be tested on a computer.
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import { RawMark, RawName, RawWay, wayCode } from './walk-graph';

type LonLat = [number, number];
export const Z = 14;

export const tileX = (lng: number) => Math.floor(((lng + 180) / 360) * 2 ** Z);
export const tileY = (lat: number) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** Z);
};
export const toLonLat = (
  tx: number,
  ty: number,
  px: number,
  py: number,
  extent: number,
): LonLat => {
  const n = 2 ** Z;
  const lon = ((tx + px / extent) / n) * 360 - 180;
  const yy = Math.PI * (1 - (2 * (ty + py / extent)) / n);
  return [lon, (Math.atan(Math.sinh(yy)) * 180) / Math.PI];
};

// Places worth naming in directions: easy to spot, and likely still standing.
// OpenMapTiles "poi" class -> what to call it if the name doesn't say.
const LANDMARK: Record<string, string> = {
  school: 'school',
  college: 'college',
  place_of_worship: '',
  fuel: 'gas station',
  grocery: 'store',
  hospital: '',
  police: '',
  fire_station: '',
  library: '',
  town_hall: '',
  post: 'post office',
  bank: 'bank',
  pharmacy: 'pharmacy',
  park: '',
  stadium: '',
  museum: '',
  railway: 'station',
  cemetery: '',
  fast_food: '',
  shop: '',
};

/** "Shell gas station", "Lincoln Elementary School", "Publix". */
function landmarkName(name: string, cls: string) {
  const kind = LANDMARK[cls];
  const lower = name.toLowerCase();
  const says = [
    kind.split(' ')[0],
    'elementary',
    'academy',
    'high',
    'middle',
    'university',
    'gas',
    'market',
  ];
  if (!kind || says.some((w) => w && lower.includes(w))) return name;
  return `${name} ${kind}`;
}

export function readTile(
  buf: ArrayBuffer,
  tx: number,
  ty: number,
  ways: RawWay[],
  names: RawName[],
  marks: RawMark[] = [],
) {
  const tile = new VectorTile(new PbfReader(new Uint8Array(buf)));
  const roads = tile.layers.transportation;
  if (roads) {
    for (let i = 0; i < roads.length; i++) {
      const f = roads.feature(i);
      if (f.type !== 2) continue; // lines only
      const p = f.properties;
      // A road closed to cars can still have a path open to people, which is how many bridges work.
      const open = p.foot === 'yes' || p.foot === 'designated';
      const way = wayCode(
        String(p.class ?? ''),
        p.subclass as string,
        open ? undefined : (p.access as string),
      );
      // Nobody can walk where walking is banned, or through a highway tunnel under a river.
      if (!way || p.foot === 'no' || (way === 'x' && p.brunnel === 'tunnel')) continue;
      const bridge = p.brunnel === 'bridge' || p.brunnel === 'tunnel';
      for (const line of f.loadGeometry())
        if (line.length > 1)
          ways.push({
            coords: line.map((pt) => toLonLat(tx, ty, pt.x, pt.y, roads.extent)),
            way,
            bridge,
          });
    }
  }
  const named = tile.layers.transportation_name;
  if (named) {
    for (let i = 0; i < named.length; i++) {
      const f = named.feature(i);
      if (f.type !== 2) continue;
      const p = f.properties;
      const name = String(p['name:en'] || p.name || p.ref || '');
      if (!name) continue;
      for (const line of f.loadGeometry())
        if (line.length > 1)
          names.push({
            coords: line.map((pt) => toLonLat(tx, ty, pt.x, pt.y, named.extent)),
            name,
          });
    }
  }
  const pois = tile.layers.poi;
  if (pois) {
    for (let i = 0; i < pois.length; i++) {
      const f = pois.feature(i);
      if (f.type !== 1) continue; // points only
      const p = f.properties;
      const cls = String(p.class ?? '');
      const name = String(p['name:en'] || p.name || '');
      if (!name || !(cls in LANDMARK) || name.length > 40) continue;
      const pt = f.loadGeometry()[0]?.[0];
      if (!pt || pt.x < 0 || pt.y < 0 || pt.x > pois.extent || pt.y > pois.extent) continue;
      marks.push({ at: toLonLat(tx, ty, pt.x, pt.y, pois.extent), name: landmarkName(name, cls) });
    }
  }
}
