// Where people land on the circle's map. The map holds still, so this works out one middle and
// zoom that fit everyone, and the pins are drawn on top by the app itself. They look and tap the
// same with no signal, when the map underneath may have no streets.
type LonLat = [number, number];

const WORLD = 512; // how wide the whole world is at zoom 0, in pixels
const mercator = (lat: number) =>
  (1 - Math.log(Math.tan((lat * Math.PI) / 360 + Math.PI / 4)) / Math.PI) / 2;
const unmercator = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

export type View = { center: LonLat; zoom: number };
export type Room = { width: number; height: number; top: number; side: number; bottom: number };

/** The closest view that shows all of these with room around them. */
export function fitView(spots: LonLat[], room: Room, closest = 15): View {
  const xs = spots.map((s) => (s[0] + 180) / 360);
  const ys = spots.map((s) => mercator(s[1]));
  const [w, e] = [Math.min(...xs), Math.max(...xs)];
  const [n, s] = [Math.min(...ys), Math.max(...ys)];
  const wide = Math.max(1, room.width - room.side * 2);
  const tall = Math.max(1, room.height - room.top - room.bottom);
  const zoom = Math.min(
    closest,
    Math.log2(wide / Math.max(e - w, 1e-9) / WORLD),
    Math.log2(tall / Math.max(s - n, 1e-9) / WORLD),
  );
  // The free room isn't in the middle of the map: a button sits over its top.
  const y = (n + s) / 2 - (room.top - room.bottom) / 2 / (WORLD * 2 ** zoom);
  return { center: [((w + e) / 2) * 360 - 180, unmercator(y)], zoom };
}

/** Where a spot is on a map of this size, in pixels from its top left. */
export function placeOn([lon, lat]: LonLat, view: View, width: number, height: number) {
  const world = WORLD * 2 ** view.zoom;
  return {
    x: width / 2 + ((lon - view.center[0]) / 360) * world,
    y: height / 2 + (mercator(lat) - mercator(view.center[1])) * world,
  };
}

/**
 * Where to put the label for each person who is off the map: on its edge, on the side they live.
 * Labels never cover each other, the back button or a pin.
 */
export function edgeSpots(
  away: { id: string; at: LonLat }[],
  view: View,
  size: { width: number; height: number },
  label: { width: number; height: number; top: number },
  pins: { x: number; y: number }[],
) {
  const { width, height } = size;
  const left = 12;
  const right = width - label.width - 12;
  const low = height - label.height - 14;
  const spots = away.map(({ id, at }) => {
    const p = placeOn(at, view, width, height);
    const dx = p.x - width / 2;
    const dy = p.y - height / 2;
    // Out from the middle, until it meets the edge.
    const k = Math.min(
      width / 2 / Math.max(Math.abs(dx), 1e-6),
      height / 2 / Math.max(Math.abs(dy), 1e-6),
    );
    return {
      id,
      side: dx < 0 ? 'left' : 'right',
      y: Math.min(low, Math.max(label.top, height / 2 + dy * k - label.height / 2)),
    };
  });
  const out: { id: string; x: number; y: number }[] = [];
  const taken = pins.map((p) => ({ x: p.x - 32, y: p.y - 32, right: p.x + 32, bottom: p.y + 32 }));
  // Straight to where they live if that's free, otherwise the closest free place up or down.
  for (const { id, side, y } of spots) {
    const x = side === 'left' ? left : right;
    const free = (top: number) =>
      top >= label.top &&
      top <= low &&
      !taken.some(
        (t) => x < t.right && x + label.width > t.x && top < t.bottom && top + label.height > t.y,
      );
    for (let off = 0; off < height; off += 4) {
      const at = [y + off, y - off].find(free);
      if (at === undefined) continue;
      out.push({ id, x, y: at });
      taken.push({ x, y: at - 6, right: x + label.width, bottom: at + label.height + 6 });
      break;
    }
    // More people than edge: the list under the map still has everyone.
  }
  return out;
}
