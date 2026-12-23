// Everyone close by on one map. Anyone too far to fit is left to the faces under it, so the
// streets around you stay big enough to read.
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import {
  Circle,
  DRIVE_MILES,
  firstName,
  lonLat,
  meetingSpot,
  milesTo,
  Person,
  recent,
  Spot,
  WALK_MILES,
  whereIs,
} from '../../lib/circle';
import { fitView, placeOn } from '../../lib/circle-map';
import { AppIcon, Text } from '../ui';
import { Face, MapFade } from './parts';
import { Streets } from './Streets';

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
}) {
  const { circle: c, width, height } = props;
  const people: Pin[] = (props.only ?? c.people).flatMap((person) => {
    const at = whereIs(person.card);
    return at ? [{ id: person.id, at, person }] : [];
  });
  const start = c.home ?? props.meet ?? people[0]?.at;
  if (!start) return <Streets dusk view={{ center: [-96, 38.5], zoom: 2.6 }} />;
  const far = (p: Pin) => milesTo(start, p.at) ?? 0;
  const reach = people.some((p) => far(p) <= WALK_MILES) ? WALK_MILES : DRIVE_MILES;
  const near = props.only ? people : people.filter((p) => far(p) <= reach);
  const spot = props.meet === false ? null : (props.meet ?? meetingSpot(c)?.meet.spot ?? null);
  const pins: Pin[] = [
    ...near,
    ...(c.home ? [{ id: 'you', at: c.home }] : []),
    ...(spot && (milesTo(start, spot) ?? 0) <= reach ? [{ id: 'meet', at: spot, meet: true }] : []),
  ];
  const view = fitView(
    pins.map((p) => lonLat(p.at)),
    {
      width,
      height,
      top: props.top + 88,
      side: spot ? 84 : 60,
      bottom: 64,
    },
    // One home alone is shown with its whole neighborhood, not a single corner of it.
    pins.length === 1 ? 13.5 : undefined,
  );
  // Two people under one roof still get a pin each: the second stands beside the first.
  const stood: { x: number; y: number }[] = [];
  const flag = pins.find((p) => p.meet);
  const flagAt = flag && placeOn(lonLat(flag.at), view, width, height);
  const at = new Map<string, { x: number; y: number }>();
  for (const p of [...pins].sort((a, b) => Number(b.id === 'you') - Number(a.id === 'you'))) {
    const spotAt = placeOn(lonLat(p.at), view, width, height);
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
          t.x < width - 30 &&
          t.y < height - 40 &&
          t.y > props.top + 30 &&
          !(flagAt && Math.hypot(flagAt.x - t.x, flagAt.y - 30 - t.y) < 46) &&
          !stood.some((o) => Math.hypot(o.x - t.x, o.y - t.y) < 48),
      ) ?? spotAt;
    stood.push(free);
    at.set(p.id, free);
  }
  // Dotted lines show who the page is about: from you to them, or from every home to one place.
  const hub = props.lines ? (pins.find((p) => p.meet) ?? pins.find((p) => p.id === 'you')) : null;
  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <Streets dusk view={view} />
      <MapFade />
      {!!hub && (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
          {pins
            .filter((p) => p !== hub)
            .map((p) => {
              const [a, b] = [at.get(hub.id)!, at.get(p.id)!];
              return (
                <Line
                  key={p.id}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#FFFFFF"
                  strokeWidth={4}
                  strokeLinecap="round"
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
        const help = recent(person?.card?.check)?.kind === 'help';
        return (
          <Pressable
            key={p.id}
            disabled={!person || !props.onPerson}
            onPress={() => person && props.onPerson?.(person)}
            accessibilityRole={person && props.onPerson ? 'button' : undefined}
            accessibilityLabel={person ? firstName(person.name) : 'Your home'}
            style={{ position: 'absolute', left: x - size / 2, top: y - size / 2 }}
          >
            {help && (
              <View
                style={[
                  s.halo,
                  { left: -14, top: -14, right: -14, bottom: -14, borderRadius: size },
                ]}
              />
            )}
            <Face
              person={person}
              letters={person ? undefined : 'You'}
              size={size}
              style={[s.pin, help && { borderColor: '#FF6B57' }]}
            />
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
  halo: { position: 'absolute', backgroundColor: 'rgba(255,90,69,0.32)' },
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
  meetText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  stem: { width: 4, height: 12, backgroundColor: '#FFFFFF' },
});
