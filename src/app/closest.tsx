// "Closest help": one big arrow to the nearest hospital, and the other places close by. The
// places ship inside the app and the arrow is the phone's own compass, so it needs no map, no
// signal and no internet.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Heading, PhotoTile, Row, Rows, Tiles, guidePicture } from '../components/blocks';
import { Spread } from '../components/Book';
import { Arrow, bearingTo, WayArrow } from '../components/HelpArrow';
import { MyPlaces, THERE } from '../components/MyPlaces';
import { Button, Card, Text } from '../components/ui';
import type { Art } from '../lib/art';
import { useHeading } from '../lib/compass';
import { JUST_NOW, canLocateQuietly, followMe, locate } from '../lib/locate';
import {
  directionTo,
  formatMiles,
  kindOf,
  milesBetween,
  Nearby,
  nearestHelp,
  placeById,
  PlaceKind,
} from '../lib/places-db';
import { useMapPlaces } from '../lib/circle';
import { artOf } from '../lib/my-places';
import { useAreas } from '../lib/offline-maps';
import { getProfile, findState } from '../lib/place';
import { useTheme } from '../lib/theme';
import { walkTime } from '../lib/walk-graph';
import { useWalkState, walkRoute } from '../lib/walk-routes';

const LOOK: { kind: PlaceKind; art: Art }[] = [
  { kind: 'hospital', art: 'hospital' },
  { kind: 'fire', art: 'truck' },
  { kind: 'shelter', art: 'shelter' },
  { kind: 'police', art: 'police' },
];
const ART: Partial<Record<PlaceKind, Art>> = {
  clinic: 'firstaid',
  pharmacy: 'firstaid',
  water: 'jug',
};
type LonLat = [number, number];
/** Somewhere the arrow can point: a place on the built-in list, or one they saved (no kind). */
type Spot = Omit<Nearby, 'id' | 'kind'> & { art: Art; kind?: PlaceKind; bearing: number };

const farWords = (p: Spot) =>
  p.miles < 0.1
    ? `${Math.max(60, Math.round((p.miles * 5280) / 10) * 10)} feet ${p.direction}`
    : `${formatMiles(p.miles)} ${p.direction}`;

const ahead = (a: number) => a < 25 || a > 335;

function turnWords(a: number): string {
  if (ahead(a)) return 'Straight ahead';
  if (a < 65) return 'A little to your right';
  if (a <= 135) return 'Turn right';
  if (a < 225) return 'Turn around';
  if (a <= 295) return 'Turn left';
  return 'A little to your left';
}

// A straight line is shorter than the streets, and people walk about 3 miles an hour.
function walkWords(miles: number): string {
  if (miles > 5) return '';
  const walk = (miles * 1.4 * 60) / 3;
  const min = walk > 10 ? Math.ceil(walk / 5) * 5 : Math.max(1, Math.round(walk));
  if (min < 60) return `about a ${min} minute walk`;
  const hours = Math.round(min / 30) / 2;
  return `about ${hours} ${hours === 1 ? 'hour' : 'hours'} on foot`;
}

const inside = (b: number[], p: { lon: number; lat: number }) =>
  p.lon >= b[0] && p.lon <= b[2] && p.lat >= b[1] && p.lat <= b[3];

export default function Closest() {
  const t = useTheme();
  const { heading, missing, trueNorth } = useHeading();
  const [me, setMe] = useState<LonLat | null>(null);
  const [state, setState] = useState<'idle' | 'looking' | 'failed'>(() =>
    canLocateQuietly() ? 'looking' : 'idle',
  );
  const [picked, setPicked] = useState<PlaceKind | null>(null);
  // One place picked on a map, by its id. Otherwise the closest hospital.
  const { to, my } = useLocalSearchParams<{ to?: string; my?: string }>();
  const saved = useMapPlaces().find((p) => p.id === my);
  const { areas } = useAreas();

  const find = () => {
    setState('looking');
    locate(60000, JUST_NOW).then((fix) => {
      if (fix) setMe([fix.lon, fix.lat]);
      setState(fix ? 'idle' : 'failed');
    });
  };
  useEffect(() => {
    // Only on its own if they've said yes before, so the phone's question never pops up unasked.
    if (canLocateQuietly()) find();
  }, []);

  // The arrow and the miles keep up as they walk. Moves under about 10 yards are only GPS jitter.
  const found = !!me;
  useEffect(() => {
    if (!found) return;
    return followMe(({ lon, lat }) =>
      setMe((was) =>
        was && Math.abs(was[0] - lon) < 0.0001 && Math.abs(was[1] - lat) < 0.0001
          ? was
          : [lon, lat],
      ),
    );
  }, [found]);

  // Until the phone finds them, the middle of their state is too rough to point an arrow from.
  const spots = useMemo<Spot[]>(() => {
    if (!me) return [];
    return LOOK.flatMap(({ kind, art }) => {
      const p = nearestHelp(me, kind);
      return p ? [{ ...p, art, kind, bearing: bearingTo(me, [p.lon, p.lat]) }] : [];
    });
  }, [me]);
  const asked = useMemo<Spot | undefined>(() => {
    const p = to && me ? placeById(Number(to)) : undefined;
    if (!p || !me) return undefined;
    const at: LonLat = [p.lon, p.lat];
    const art = LOOK.find((l) => l.kind === p.kind)?.art ?? ART[p.kind] ?? 'where';
    return {
      ...p,
      art,
      miles: milesBetween(me, at),
      direction: directionTo(me, at),
      bearing: bearingTo(me, at),
    };
  }, [to, me]);
  const mine = useMemo<Spot | undefined>(() => {
    if (!saved || !me) return undefined;
    const at: LonLat = [saved.lon, saved.lat];
    return {
      name: saved.name,
      lon: saved.lon,
      lat: saved.lat,
      art: artOf(saved),
      miles: milesBetween(me, at),
      direction: directionTo(me, at),
      bearing: bearingTo(me, at),
    };
  }, [saved, me]);
  const main = (picked ? spots.find((p) => p.kind === picked) : (mine ?? asked)) ?? spots[0];
  const there = !!main && main.miles < THERE;
  const live = heading !== null && !missing;
  // With no compass the arrow still helps: up is north.
  const turn = (p: Spot) => (p.bearing - (live ? heading : 0) + 360) % 360;
  const nameOf = (p: Spot) => p.name || (p.kind ? kindOf(p.kind)!.one : '');
  const st = findState(getProfile()?.state);

  const openMap = (p: Spot) =>
    router.push({
      pathname: '/map-view',
      params: {
        lon: p.lon,
        lat: p.lat,
        ...(p.kind ? { kind: p.kind } : { my }),
        fromLon: me?.[0],
        fromLat: me?.[1],
        fromWords: 'from you',
      },
    });

  // The saved map this place is on. A saved place has nothing to show without one.
  const mapFor = main && areas.find((a) => a.state === 'done' && inside(a.bounds, main));
  const onMap = !!main && (!!main.kind || !!mapFor);

  // With a saved map that has walking directions, the real walk, so this page and the map agree.
  const walks =
    mapFor && me && inside(mapFor.bounds, { lon: me[0], lat: me[1] }) ? mapFor : undefined;
  const ready = useWalkState(walks?.id).state === 'ready';
  const trip =
    walks && ready && me && main && main.miles <= 3
      ? [walks.id, me[0].toFixed(3), me[1].toFixed(3), main.lon, main.lat].join()
      : '';
  // Worked out again only every block or so, but from the exact spot, like the map does.
  const exact = useRef(me);
  useEffect(() => {
    exact.current = me;
  }, [me]);
  const [onFoot, setOnFoot] = useState<{ trip: string; meters: number } | null>(null);
  useEffect(() => {
    if (!trip) return;
    const [id, ...n] = trip.split(',');
    const [lon, lat] = n.slice(2).map(Number);
    // After the page has settled: opening a big map's streets takes a moment.
    const timer = setTimeout(() => {
      if (!exact.current) return;
      const res = walkRoute(id, exact.current, [lon, lat]);
      if (res.ok) setOnFoot({ trip, meters: res.route.meters });
    }, 600);
    return () => clearTimeout(timer);
  }, [trip]);
  const footWords = (miles: number) =>
    trip && onFoot?.trip === trip ? `${walkTime(onFoot.meters)} on foot` : walkWords(miles);

  const way = !main
    ? ''
    : there
      ? 'You’re here'
      : live
        ? turnWords(turn(main))
        : `Go ${main.direction}`;

  return (
    <Spread contentContainerStyle={s.wrap} split={2}>
      <Stack.Screen options={{ title: saved ? 'Follow the arrow' : 'Closest help' }} />
      {main ? (
        <Card style={s.main}>
          <View
            accessible
            accessibilityLabel={`${way}. ${nameOf(main)}, ${farWords(main)}`}
            style={{ alignItems: 'center', gap: 4 }}
          >
            <Text style={[s.name, { color: t.text }]}>{nameOf(main)}</Text>
            <WayArrow
              art={main.art}
              turn={turn(main)}
              heading={live ? heading : 0}
              facing={there || (live && ahead(turn(main)))}
            />
            <Text style={{ color: t.text, fontSize: 28, fontWeight: '800', lineHeight: 34 }}>
              {way}
            </Text>
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 23, textAlign: 'center' }}>
              {there
                ? 'Look around. It should be within sight.'
                : main.miles < 0.1
                  ? farWords(main)
                  : [farWords(main), footWords(main.miles)].filter(Boolean).join(', ')}
            </Text>
          </View>
        </Card>
      ) : (
        <Card style={s.main}>
          {state === 'looking' ? (
            <>
              <ActivityIndicator size="large" color={t.accent} />
              <Text style={[s.name, { color: t.text }]}>Finding where you are</Text>
              <Text style={[s.say, { color: t.text }]}>
                It can take a minute with no signal. Stand under open sky.
              </Text>
            </>
          ) : me ? (
            <>
              <Ionicons name="map-outline" size={46} color={t.accent} />
              <Text style={[s.name, { color: t.text }]}>Nothing within 60 miles on our list</Text>
              <Text style={[s.say, { color: t.text }]}>
                It covers the US for now. Save a map of your area while you have internet.
              </Text>
            </>
          ) : (
            <>
              <Ionicons name="navigate" size={46} color={t.accent} />
              <Text style={[s.name, { color: t.text }]}>
                {state === 'failed'
                  ? 'Still can’t find you'
                  : `Point me to ${saved ? saved.name : 'the closest hospital'}`}
              </Text>
              <Text style={[s.say, { color: t.text }]}>
                {state === 'failed'
                  ? 'Step outside where you can see the sky, and check that Location is on.'
                  : 'Your phone finds you by satellite, so this works with no signal.'}
              </Text>
              <Button
                label={state === 'failed' ? 'Try again' : 'Find me'}
                onPress={find}
                style={{ alignSelf: 'stretch', marginTop: 8 }}
              />
            </>
          )}
        </Card>
      )}
      {!!main && (
        <Text style={[s.say, { color: t.text, fontWeight: '600' }]}>
          {live
            ? `Hold your phone flat. The arrow turns with you, even with no signal.${trueNorth ? '' : ' Keep away from cars and metal.'}`
            : 'This phone has no compass. The arrow is right when the top of your phone points north.'}
        </Text>
      )}
      {spots.length > 1 && (
        <View style={{ gap: 12 }}>
          <Heading>{main && !main.kind ? 'Closest help' : 'Also close'}</Heading>
          <Rows>
            {spots
              .filter((p) => !main || p.lon !== main.lon || p.lat !== main.lat)
              .map((p) => (
                <Row
                  key={p.kind}
                  art={p.art}
                  title={nameOf(p)}
                  sub={`${kindOf(p.kind!)!.one}, ${formatMiles(p.miles)} ${p.direction}`}
                  end={<Arrow turn={turn(p)} size={36} color={t.accent} />}
                  onPress={() => setPicked(p.kind ?? null)}
                />
              ))}
          </Rows>
        </View>
      )}
      {!!main && onMap && (
        <Button label="See it on the map" kind="secondary" onPress={() => openMap(main)} />
      )}
      {!!saved && main === mine && (
        <Button
          label={`Change ${saved.name}`}
          kind="secondary"
          onPress={() => router.push({ pathname: '/save-place', params: { id: saved.id } })}
        />
      )}
      <View style={{ gap: 12 }}>
        <MyPlaces
          me={me}
          not={main && main === mine ? my : undefined}
          turn={(bearing) => (bearing - (live ? heading : 0) + 360) % 360}
        />
      </View>
      {!main && !!st && state !== 'looking' && (
        <Button
          label="Save a full map"
          kind="secondary"
          onPress={() => router.push('/map-download')}
        />
      )}
      <View style={{ gap: 12 }}>
        <Heading>Lost?</Heading>
        <Tiles across={2}>
          <PhotoTile
            picture={guidePicture('find-way', 5)}
            title="Find your way"
            onPress={() => router.push('/help/find-way')}
          />
          <PhotoTile
            picture={guidePicture('signal', 4)}
            title="Signal for help"
            onPress={() => router.push('/help/signal')}
          />
        </Tiles>
      </View>
    </Spread>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingTop: 6, gap: 14, paddingBottom: 40 },
  main: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  name: { fontSize: 20, fontWeight: '700', lineHeight: 26, textAlign: 'center' },
  say: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
});
