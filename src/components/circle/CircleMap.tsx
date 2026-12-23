// Everyone in the circle on one map. People close by are pins. Anyone too far to fit is a label on
// the edge, on the side they live, so the streets around you stay big enough to read.
import { Pressable, StyleSheet, View } from 'react-native';
import {
  Circle,
  DRIVE_MILES,
  firstName,
  lonLat,
  meetingSpot,
  milesTo,
  Person,
  Spot,
  WALK_MILES,
  whereIs,
} from '../../lib/circle';
import { edgeSpots, fitView, placeOn } from '../../lib/circle-map';
import { formatMiles } from '../../lib/places-db';
import { AppIcon, Text } from '../ui';
import { Face, MapFade } from './parts';
import { Streets } from './Streets';

const LABEL = { width: 118, height: 46 };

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
  const away = props.only ? [] : people.filter((p) => !near.includes(p));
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
  const at = new Map<string, { x: number; y: number }>();
  for (const p of [...pins].sort((a, b) => Number(b.id === 'you') - Number(a.id === 'you'))) {
    const spotAt = placeOn(lonLat(p.at), view, width, height);
    if (p.meet) {
      at.set(p.id, spotAt);
      continue;
    }
    // The spot itself, then just right, left and under it, then further out.
    const tries = [0, 1, 2, 3].flatMap((far) =>
      far
        ? [
            [far, 0],
            [-far, 0],
            [0, far],
            [0, -far],
          ].map(([dx, dy]) => ({ x: spotAt.x + dx * 46, y: spotAt.y + dy * 46 }))
        : [spotAt],
    );
    const free =
      tries.find(
        (t) =>
          t.x > 30 &&
          t.x < width - 30 &&
          t.y < height - 50 &&
          !stood.some((o) => Math.hypot(o.x - t.x, o.y - t.y) < 42),
      ) ?? spotAt;
    stood.push(free);
    at.set(p.id, free);
  }
  const edges = edgeSpots(
    away.map((p) => ({ id: p.id, at: lonLat(p.at) })),
    view,
    { width, height: height - 24 },
    { ...LABEL, top: props.top + 58 },
    [...at.values()],
  );
  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <Streets dusk view={view} />
      <MapFade />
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
        const size = person ? 48 : 56;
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
          </Pressable>
        );
      })}
      {edges.map((e) => {
        const p = away.find((x) => x.id === e.id)!;
        return (
          <Pressable
            key={e.id}
            disabled={!props.onPerson}
            onPress={() => props.onPerson?.(p.person!)}
            accessibilityRole="button"
            accessibilityLabel={`${firstName(p.person!.name)}, ${formatMiles(far(p))} away`}
            style={[s.edge, { left: e.x, top: e.y }]}
          >
            <Face person={p.person} size={36} />
            <Text maxFontSizeMultiplier={1} numberOfLines={1} style={s.edgeText}>
              {formatMiles(far(p))}
            </Text>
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
  edge: {
    position: 'absolute',
    width: LABEL.width,
    height: LABEL.height,
    borderRadius: LABEL.height / 2,
    paddingLeft: 5,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    ...SHADOW,
  },
  edgeText: { flex: 1, color: '#0B1A15', fontSize: 16, fontWeight: '800' },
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
