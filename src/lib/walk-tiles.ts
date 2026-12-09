// Reading street lines out of OpenFreeMap's map tiles (OpenMapTiles layout).
// No phone-only code here, so it can be tested on a computer.
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import { RawName, RawWay, wayCode } from './walk-graph';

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

export function readTile(
  buf: ArrayBuffer,
  tx: number,
  ty: number,
  ways: RawWay[],
  names: RawName[],
) {
  const tile = new VectorTile(new PbfReader(new Uint8Array(buf)));
  const roads = tile.layers.transportation;
  if (roads) {
    for (let i = 0; i < roads.length; i++) {
      const f = roads.feature(i);
      if (f.type !== 2) continue; // lines only
      const p = f.properties;
      const way = wayCode(String(p.class ?? ''), p.subclass as string, p.access as string);
      if (!way) continue;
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
}
