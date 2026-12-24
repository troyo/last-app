// What can go in the ground now, worked out on the phone from the average frost dates nearby.
//
// Where there is a real winter: weeks before or after the last frost of spring and the first
// frost of fall (Purdue Extension HO-186, University of Illinois Extension).
// Where it hardly freezes, frost says little and summer heat matters more, so those places use
// months instead: the University of Florida's planting guide (VH021) for the south, and the
// University of California's for San Diego County along the Pacific.
import { FROST } from '../data/frost';

type Spot = [lat: number, lon: number, last: number, first: number];
let spots: Spot[] | null = null;
const all = (): Spot[] =>
  (spots ??= FROST.split(';').map((row) => {
    const [a, b, c, d] = row.split(',').map(Number);
    return [a / 10, -b / 10, c, d];
  }));

/** South, central and north Florida (and places like them), and coastal California. */
type Zone = 's' | 'c' | 'n' | 'w';
export type Frost =
  /** Average last and first frost, as days of the year. `hot` has summers too hot for some. */
  | { kind: 'dates'; last: number; first: number; hot: boolean }
  /** So little frost that the months are what counts. */
  | { kind: 'warm'; zone: Zone }
  /** It can freeze in any month. */
  | { kind: 'cold' };

/** Up to these (about Feb 25 and March 11), a last frost means the winter is barely one. */
const MILD = 56;
const MILD_GULF = 70;

/** Null outside the US, where the app has no frost dates. */
export function frostAt(lat: number, lon: number): Frost | null {
  const squash = Math.cos((lat * Math.PI) / 180);
  const near = all()
    .map((p) => ({ p, d: Math.hypot(p[0] - lat, (p[1] - lon) * squash) * 69 }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 5);
  if (!near.length || near[0].d > 90) return null;
  // The middle one of the closest few, so one odd hilltop doesn't decide.
  const close = near.filter((n) => n.d < near[0].d + 20).map((n) => n.p);
  const [, , last, first] = close.sort((a, b) => a[2] - b[2])[Math.floor((close.length - 1) / 2)];
  if (last === 999) return { kind: 'cold' };
  if (last <= MILD || (last <= MILD_GULF && lat < 31.5)) {
    const zone =
      lon < -116 && lat > 30 ? 'w' : last > 45 || lat > 29.5 ? 'n' : lat < 27.3 ? 's' : 'c';
    return { kind: 'warm', zone };
  }
  return { kind: 'dates', last, first, hot: lat < 37 };
}

type Span = [from: number, to: number];
type Crop = {
  id: string;
  name: string;
  /** What to do with it, in one line. */
  how: string;
  eat: string;
  /** Weeks after the last frost (minus = before) to start and stop planting. */
  spring?: [number, number];
  /** Weeks before the first fall frost to start and stop. */
  fall?: [number, number];
  /** Weeks before the first frost it has to be in by, when it can be planted all summer. */
  by?: number;
  /** Can't take the heat of a southern June and July. */
  cool?: boolean;
  /** Months to plant in where it hardly freezes, first to last. */
  months?: Record<Zone, Span[]>;
};

// Most food for the work first.
export const CROPS: Crop[] = [
  {
    id: 'potato',
    name: 'Potatoes',
    how: 'Chunks with 2 sprouts each, 4 inches deep',
    eat: '3 to 4 months',
    spring: [-3, 6],
    cool: true,
    months: {
      s: [[10, 1]],
      c: [[11, 2]],
      n: [[1, 3]],
      w: [
        [2, 3],
        [8, 9],
      ],
    },
  },
  {
    id: 'beans',
    name: 'Beans',
    how: 'Seeds 1 inch deep',
    eat: '2 months',
    spring: [2, 99],
    by: 10,
    cool: true,
    months: {
      s: [[9, 4]],
      c: [
        [2, 4],
        [8, 9],
      ],
      n: [
        [3, 4],
        [8, 9],
      ],
      w: [[4, 8]],
    },
  },
  {
    id: 'sweetpotato',
    name: 'Sweet potatoes',
    how: 'Sprouts from a sweet potato, up to the top leaves',
    eat: '3 to 4 months',
    spring: [4, 99],
    by: 17,
    months: { s: [[12, 9]], c: [[2, 6]], n: [[4, 6]], w: [[5, 6]] },
  },
  {
    id: 'wintersquash',
    name: 'Winter squash and pumpkins',
    how: 'Seeds 1½ inches deep, 4 feet apart',
    eat: '3 to 4 months',
    spring: [3, 99],
    by: 16,
    cool: true,
    months: {
      s: [[8, 3]],
      c: [
        [1, 4],
        [8, 9],
      ],
      n: [
        [3, 4],
        [8, 9],
      ],
      w: [[4, 6]],
    },
  },
  {
    id: 'corn',
    name: 'Corn',
    how: 'Seeds 1 inch deep, in a block of short rows',
    eat: '2 to 3 months',
    spring: [2, 99],
    by: 14,
    cool: true,
    months: {
      s: [[10, 3]],
      c: [[1, 4]],
      n: [
        [3, 4],
        [8, 8],
      ],
      w: [[4, 7]],
    },
  },
  {
    id: 'kale',
    name: 'Kale and collards',
    how: 'Seeds ½ inch deep',
    eat: '2 months',
    spring: [-4, 3],
    fall: [12, 6],
    months: { s: [[9, 1]], c: [[9, 2]], n: [[9, 2]], w: [[9, 4]] },
  },
  {
    id: 'carrots',
    name: 'Carrots',
    how: 'Seeds ¼ inch deep, in loose soil',
    eat: '3 months',
    spring: [-3, 99],
    by: 11,
    cool: true,
    months: { s: [[9, 3]], c: [[8, 3]], n: [[9, 3]], w: [[9, 3]] },
  },
  {
    id: 'turnips',
    name: 'Turnips',
    how: 'Seeds ½ inch deep. Eat the leaves too',
    eat: '2 months',
    spring: [-4, 3],
    fall: [9, 5],
    months: {
      s: [[9, 1]],
      c: [[9, 2]],
      n: [
        [1, 4],
        [9, 10],
      ],
      w: [[9, 4]],
    },
  },
  {
    id: 'peas',
    name: 'Peas',
    how: 'Seeds 1 inch deep, with sticks to climb',
    eat: '2 to 3 months',
    spring: [-5, 3],
    months: { s: [[11, 2]], c: [[11, 2]], n: [[1, 3]], w: [[1, 3]] },
  },
  {
    id: 'onions',
    name: 'Onions',
    how: 'Small bulbs, called sets, 1 inch deep',
    eat: '2 months for green onions, 4 for bulbs',
    spring: [-4, 3],
    months: { s: [[9, 3]], c: [[8, 3]], n: [[9, 3]], w: [[9, 4]] },
  },
  {
    id: 'garlic',
    name: 'Garlic',
    how: 'Single cloves 2 inches deep, tip up',
    eat: 'early next summer',
    fall: [2, -4],
    months: { s: [], c: [], n: [], w: [[10, 12]] },
  },
  {
    id: 'zucchini',
    name: 'Zucchini',
    how: 'Seeds 1 inch deep, 3 feet apart',
    eat: '6 to 7 weeks',
    spring: [3, 99],
    by: 9,
    cool: true,
    months: {
      s: [[8, 3]],
      c: [
        [1, 4],
        [8, 9],
      ],
      n: [
        [4, 4],
        [8, 9],
      ],
      w: [[4, 7]],
    },
  },
  {
    id: 'tomatoes',
    name: 'Tomatoes',
    how: 'Young plants, buried up to the first leaves',
    eat: '2 to 3 months',
    spring: [3, 9],
    by: 13,
    cool: true,
    months: {
      s: [[8, 2]],
      c: [
        [1, 2],
        [8, 9],
      ],
      n: [
        [4, 4],
        [8, 8],
      ],
      w: [[4, 6]],
    },
  },
  {
    id: 'radishes',
    name: 'Radishes',
    how: 'Seeds ¼ inch deep',
    eat: '4 weeks',
    spring: [-4, 4],
    fall: [8, 4],
    months: { s: [[10, 3]], c: [[9, 3]], n: [[9, 3]], w: [[9, 3]] },
  },
  {
    id: 'lettuce',
    name: 'Lettuce',
    how: 'Seeds barely covered',
    eat: '2 months',
    spring: [-3, 3],
    fall: [8, 5],
    months: { s: [[9, 2]], c: [[9, 2]], n: [[2, 3]], w: [[9, 3]] },
  },
];

const STARTS = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
const monthWindow = ([from, to]: Span): [number, number] => [
  STARTS[from - 1],
  (to === 12 ? 365 : STARTS[to] - 1) + (to < from ? 365 : 0),
];

/** The days of the year it can be planted. May run past 365, into next year. */
export function windowsFor(c: Crop, f: Frost): [number, number][] {
  if (f.kind === 'cold') return [];
  if (f.kind === 'warm') return (c.months?.[f.zone] ?? []).map(monthWindow);
  const out: [number, number][] = [];
  if (c.spring) {
    const from = f.last + c.spring[0] * 7;
    const to = Math.min(f.last + c.spring[1] * 7, c.by ? f.first - c.by * 7 : 999);
    // A break for the worst of a southern summer.
    if (f.hot && c.cool && to > 152) {
      if (from < 152) out.push([from, 151]);
      if (to > 213) out.push([213, to]);
    } else if (to - from >= 7) out.push([from, to]);
  }
  if (c.fall) {
    const from = f.first - c.fall[0] * 7;
    // A spring and a fall window that meet are one long one.
    const lastOne = out[out.length - 1];
    if (lastOne && from <= lastOne[1]) lastOne[1] = f.first - c.fall[1] * 7;
    else out.push([from, f.first - c.fall[1] * 7]);
  }
  return out;
}

export const dayOfYear = (d: Date) =>
  Math.round(
    (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) /
      86400000,
  ) + 1;

export type Planting = {
  crop: Crop;
  /** Days until it can go in; 0 or less means now. */
  wait: number;
  /** Days left to plant it, when it can go in now. */
  left: number;
};

/** Every crop that grows here: what can go in today first, then what comes next. */
export function plantingNow(f: Frost, today = new Date()): { now: Planting[]; next: Planting[] } {
  const day = dayOfYear(today);
  const now: Planting[] = [];
  const next: Planting[] = [];
  for (const crop of CROPS) {
    const spans = windowsFor(crop, f).flatMap(([a, b]) =>
      [-365, 0, 365].map((y) => [a + y, b + y] as const),
    );
    const open = spans.find(([a, b]) => a <= day && day <= b);
    if (open) now.push({ crop, wait: 0, left: open[1] - day });
    else {
      const from = Math.min(...spans.map(([a]) => a).filter((a) => a > day));
      if (Number.isFinite(from)) next.push({ crop, wait: from - day, left: 0 });
    }
  }
  return { now, next: next.sort((a, b) => a.wait - b.wait) };
}

/** "April 20" for a day of the year. */
export const dayWords = (day: number) =>
  new Date(2023, 0, ((((day - 1) % 365) + 365) % 365) + 1).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
  });
