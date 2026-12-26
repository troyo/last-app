// Where people land on the circle's map. The map holds still, so this works out one middle and
// zoom that fit everyone, and the pins are drawn on top by the app itself. They look and tap the
// same with no signal, when the map underneath may have no streets.
type LonLat = [number, number];

const WORLD = 512; // how wide the whole world is at zoom 0, in pixels
const mercator = (lat: number) =>
  (1 - Math.log(Math.tan((lat * Math.PI) / 360 + Math.PI / 4)) / Math.PI) / 2;
const unmercator = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

export type View = { center: LonLat; zoom: number };
export type Room = {
  width: number;
  height: number;
  top: number;
  side: number;
  bottom: number;
  /** Taken up on the right by the clock and camera of a phone that has them on its side. */
  right?: number;
};

/** The closest view that shows all of these with room around them. */
export function fitView(spots: LonLat[], room: Room, closest = 15): View {
  const xs = spots.map((s) => (s[0] + 180) / 360);
  const ys = spots.map((s) => mercator(s[1]));
  const [w, e] = [Math.min(...xs), Math.max(...xs)];
  const [n, s] = [Math.min(...ys), Math.max(...ys)];
  const wide = Math.max(1, room.width - room.side * 2 - (room.right ?? 0));
  const tall = Math.max(1, room.height - room.top - room.bottom);
  const zoom = Math.min(
    closest,
    Math.log2(wide / Math.max(e - w, 1e-9) / WORLD),
    Math.log2(tall / Math.max(s - n, 1e-9) / WORLD),
  );
  // The free room isn't in the middle of the map: a button sits over its top.
  const y = (n + s) / 2 - (room.top - room.bottom) / 2 / (WORLD * 2 ** zoom);
  const x = (w + e) / 2 + (room.right ?? 0) / 2 / (WORLD * 2 ** zoom);
  return { center: [x * 360 - 180, unmercator(y)], zoom };
}

/** Where a spot is on a map of this size, in pixels from its top left. */
export function placeOn([lon, lat]: LonLat, view: View, width: number, height: number) {
  const world = WORLD * 2 ** view.zoom;
  return {
    x: width / 2 + ((lon - view.center[0]) / 360) * world,
    y: height / 2 + (mercator(lat) - mercator(view.center[1])) * world,
  };
}
