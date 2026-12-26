// Everyone on one map, always. Anyone too far to fit stands at its edge, on the side they live,
// with their distance, so the streets around you stay big enough to read.
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import {
  Circle,
  DRIVE_MILES,
  firstName,
  lonLat,
  meetingSpot,
  milesTo,
  Person,
  Spot,
} from '../../lib/circle';
import { fitView, placeOn } from '../../lib/circle-map';
import { formatMiles } from '../../lib/places-db';
import { useBook } from '../Book';
import { AppIcon, Text } from '../ui';
import { Face, MapFade } from './parts';
import { Streets } from './Streets';

/** One town and what's around it. The map only opens wider when nobody is this close. */
const TOWN_MILES = 30;

export type Pin = { id: string; at: Spot; person?: Person; meet?: boolean };

export function CircleMap(props: {
  circle: Circle;
  width: number;
  height: number;
  /** Room at the top for the clock and the back button. */
  top: number;
  /** Only these people, on a page about them. */
  only?: Person[];
  /** A place being offered as a meeting spot, or false to leave it off. */
  meet?: Spot | null | false;
  onPerson?: (p: Person) => void;
  /** On a page about one person or one place: bigger pins, joined by dotted lines. */
  lines?: boolean;
  /** The real way on foot from each home to the place, by person ("you" for yours). */
  ways?: Map<string, [number, number][]>;
}) {
  const { circle: c, width, height } = props;
  const insets = useSafeAreaInsets();
  // Open like a book, the map is the left page and the clock is over the other one.
  const right = useBook() ? 0 : insets.right;
  const people: Pin[] = (props.only ?? c.people).flatMap((person) => {
    const at = person.card?.home;
    return at ? [{ id: person.id, at, person }] : [];
  });
  // A page about one place is centered on it, even for someone who lives far away.
  const start = props.meet || c.home || people[0]?.at;
  if (!start) return <Streets dusk view={{ center: [-96, 38.5], zoom: 2.6 }} />;
  const far = (p: Pin) => milesTo(start, p.at) ?? 0;
  const spot = props.meet === false ? null : (props.meet ?? meetingSpot(c)?.meet.spot ?? null);
  const pins: Pin[] = [
    ...people,
    ...(c.home ? [{ id: 'you', at: c.home }] : []),
    ...(spot ? [{ id: 'meet', at: spot, meet: true }] : []),
  ];
  const others = pins.filter((p) => far(p) > 0);
  const reach = props.only
    ? Infinity
    : others.some((p) => far(p) <= TOWN_MILES)
      ? TOWN_MILES
      : DRIVE_MILES;
  const away = (p: Pin) => far(p) > reach;
  const near = pins.filter((p) => !away(p));
  const view = fitView(
    [
      ...near.map((p) => lonLat(p.at)),
      // Everyone's whole way there stays in sight, and a bridge can be off to one side.
      ...near.flatMap((p) => props.ways?.get(p.id) ?? []),
    ],
    {
      width,
      height,
      top: props.top + 88,
      side: spot ? 84 : 60,
      bottom: near.length < pins.length ? 112 : 64,
      right,
    },
    // One home alone is shown with its whole neighborhood, not a single corner of it.
    near.length === 1 ? 13.5 : undefined,
  );
  // The edge of the map in the direction of someone far away, clear of the buttons over it.
  const edge = { left: 36, right: width - right - 36, top: props.top + 92, bottom: height - 58 };
  const toEdge = (p: { x: number; y: number }) => {
    const mid = { x: (edge.left + edge.right) / 2, y: (edge.top + edge.bottom) / 2 };
    const [dx, dy] = [p.x - mid.x, p.y - mid.y];
    const k = Math.min(
      (edge.right - mid.x) / Math.max(Math.abs(dx), 1e-6),
      Math.max(0, edge.bottom - mid.y) / Math.max(Math.abs(dy), 1e-6),
    );
    return { x: mid.x + dx * k, y: mid.y + dy * k };
  };
  // Two people under one roof still get a pin each: the second stands beside the first.
  const stood: { x: number; y: number }[] = [];
  const flag = pins.find((p) => p.meet);
  const flagThere = flag && placeOn(lonLat(flag.at), view, width, height);
  const flagAt = flag && flagThere && (away(flag) ? toEdge(flagThere) : flagThere);
  const at = new Map<string, { x: number; y: number }>();
  for (const p of [...pins].sort((a, b) => Number(b.id === 'you') - Number(a.id === 'you'))) {
    const there = placeOn(lonLat(p.at), view, width, height);
    const spotAt = away(p) ? toEdge(there) : there;
    if (p.meet) {
      at.set(p.id, spotAt);
      continue;
    }
    // The spot itself, then the closest free place around it, so nobody lands far from home.
    const tries = [
      spotAt,
      ...[16, 32, 48, 64, 80, 96].flatMap((r) =>
        Array.from({ length: 12 }, (_, k) => ({
          x: spotAt.x + r * Math.cos((k * Math.PI) / 6),
          y: spotAt.y + r * Math.sin((k * Math.PI) / 6),
        })),
      ),
    ];
    const free =
      tries.find(
        (t) =>
          t.x > 30 &&
          t.x < width - right - 30 &&
          t.y < height - 36 &&
          t.y > props.top + 30 &&
          !(flagAt && Math.hypot(flagAt.x - t.x, flagAt.y - 30 - t.y) < 46) &&
          // Someone at the edge has their distance under them, so they need a little more room.
          !stood.some((o) => Math.hypot(o.x - t.x, o.y - t.y) < (away(p) ? 68 : 48)),
      ) ?? spotAt;
    stood.push(free);
    at.set(p.id, free);
  }
  // A walk drawn on the map, skipping corners too small to see.
  const along = (way: [number, number][]) => {
    let last = { x: -99, y: -99 };
    return way
      .map((at) => placeOn(at, view, width, height))
      .filter((q, i) => {
        const far = Math.hypot(q.x - last.x, q.y - last.y) >= 4 || i === way.length - 1;
        if (far) last = q;
        return far;
      })
      .map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`)
      .join('');
  };
  // Dotted lines show who the page is about: from you to them, or from every home to one place.
  const hub = props.lines ? (pins.find((p) => p.meet) ?? pins.find((p) => p.id === 'you')) : null;
  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <Streets dusk view={view} />
      <MapFade />
      {!!hub && (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
          {pins
            .filter((p) => p !== hub && !away(p))
            .map((p) => {
              const [a, b] = [at.get(hub.id)!, at.get(p.id)!];
              const way = props.ways?.get(p.id);
              return (
                <Path
                  key={p.id}
                  d={way ? along(way) : `M${b.x} ${b.y}L${a.x} ${a.y}`}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="0.1 11"
                />
              );
            })}
        </Svg>
      )}
      {pins.map((p) => {
        const { x, y } = at.get(p.id)!;
        const { person } = p;
        if (p.meet) {
          // Just the flag when there's no room for its words between the faces.
          const words = !stood.some((o) => Math.abs(o.x - x) < 98 && o.y > y - 76 && o.y < y + 14);
          return (
            <View
              key={p.id}
              pointerEvents="none"
              style={[s.meetWrap, { left: x - 70, top: y - 50 }]}
            >
              <View style={[s.meet, !words && { width: 38, paddingHorizontal: 0 }]}>
                <AppIcon name="flag" size={18} color="#FFFFFF" />
                {words && (
                  <Text maxFontSizeMultiplier={1} style={s.meetText}>
                    Meet here
                  </Text>
                )}
              </View>
              <View style={s.stem} />
            </View>
          );
        }
        const size = props.lines && props.only?.length === 1 ? 68 : person ? 48 : 56;
        return (
          <Pressable
            key={p.id}
            disabled={!person || !props.onPerson}
            onPress={() => person && props.onPerson?.(person)}
            accessibilityRole={person && props.onPerson ? 'button' : undefined}
            accessibilityLabel={person ? firstName(person.name) : 'Your home'}
            style={{ position: 'absolute', left: x - size / 2, top: y - size / 2 }}
          >
            <Face person={person} letters={person ? undefined : 'You'} size={size} style={s.pin} />
            {away(p) && (
              <View style={[s.away, { left: size / 2 - 45 }]}>
                <Text maxFontSizeMultiplier={1} style={s.awayText}>
                  {formatMiles(far(p))}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const SHADOW = {
  shadowColor: '#000000',
  shadowOpacity: 0.28,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 3 },
  elevation: 5,
} as const;

const s = StyleSheet.create({
  pin: { borderWidth: 3, borderColor: '#FFFFFF', ...SHADOW },
  meetWrap: { position: 'absolute', width: 140, alignItems: 'center' },
  meet: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 13,
    borderRadius: 19,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    backgroundColor: '#0B6B4F',
    ...SHADOW,
  },
  away: { position: 'absolute', bottom: -21, width: 90, alignItems: 'center' },
  awayText: { color: '#FFFFFF', fontSize: 15, lineHeight: 19, fontWeight: '800' },
  meetText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  stem: { width: 4, height: 12, backgroundColor: '#FFFFFF' },
});
