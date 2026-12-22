// "Closest help": one big arrow to the nearest hospital, and the other places close by. The
// places ship inside the app and the arrow is the phone's own compass, so it needs no map, no
// signal and no internet.
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Heading, PhotoTile, Row, Rows, Tiles, guidePicture } from '../components/blocks';
import { Spread } from '../components/Book';
import { Arrow, bearingTo } from '../components/HelpArrow';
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
import { getProfile, findState } from '../lib/place';
import { useTheme } from '../lib/theme';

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
type Spot = Nearby & { art: Art; kind: PlaceKind; bearing: number };

function turnWords(a: number): string {
  if (a < 25 || a > 335) return 'Straight ahead';
  if (a < 65) return 'Ahead, to your right';
  if (a <= 135) return 'On your right';
  if (a < 225) return 'Behind you';
  if (a <= 295) return 'On your left';
  return 'Ahead, to your left';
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

const DIAL = 244;
const POINTS = ['N', '', 'E', '', 'S', '', 'W', ''];

/** N, E, S and W around the arrow, each on its real side, staying upright as the phone turns. */
function CompassRing({ heading }: { heading: number }) {
  const t = useTheme();
  return POINTS.map((name, i) => {
    const a = ((i * 45 - heading) * Math.PI) / 180;
    const far = DIAL / 2 - 20;
    return (
      <View
        key={i}
        style={[
          s.point,
          { left: DIAL / 2 - 20 + far * Math.sin(a), top: DIAL / 2 - 20 - far * Math.cos(a) },
        ]}
      >
        {name ? (
          <Text
            maxFontSizeMultiplier={1}
            style={{
              color: name === 'N' ? t.accent : t.text,
              fontSize: name === 'N' ? 24 : 19,
              fontWeight: name === 'N' ? '800' : '700',
            }}
          >
            {name}
          </Text>
        ) : (
          <View style={[s.dot, { backgroundColor: t.accent }]} />
        )}
      </View>
    );
  });
}

export default function Closest() {
  const t = useTheme();
  const { heading, missing, trueNorth } = useHeading();
  const [me, setMe] = useState<LonLat | null>(null);
  const [state, setState] = useState<'idle' | 'looking' | 'failed'>(() =>
    canLocateQuietly() ? 'looking' : 'idle',
  );
  const [picked, setPicked] = useState<PlaceKind | null>(null);
  // One place picked on a map, by its id. Otherwise the closest hospital.
  const { to } = useLocalSearchParams<{ to?: string }>();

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
  const main = (picked ? spots.find((p) => p.kind === picked) : asked) ?? spots[0];
  const live = heading !== null && !missing;
  // With no compass the arrow still helps: up is north.
  const turn = (p: Spot) => (p.bearing - (live ? heading : 0) + 360) % 360;
  const nameOf = (p: Spot) => p.name || kindOf(p.kind)!.one;
  const st = findState(getProfile()?.state);

  const openMap = (p: Spot) =>
    router.push({
      pathname: '/map-view',
      params: {
        lon: p.lon,
        lat: p.lat,
        kind: p.kind,
        fromLon: me?.[0],
        fromLat: me?.[1],
        fromWords: 'from you',
      },
    });

  return (
    <Spread contentContainerStyle={s.wrap} split={2}>
      {main ? (
        <Card style={s.main}>
          <View
            accessible
            accessibilityLabel={`${live ? turnWords(turn(main)) : `Go ${main.direction}`}. ${nameOf(main)}, ${formatMiles(main.miles)} ${main.direction}`}
            style={{ alignItems: 'center', gap: 4 }}
          >
            <View style={[s.dial, { backgroundColor: t.soft }]}>
              <CompassRing heading={live ? heading : 0} />
              <Arrow turn={turn(main)} size={176} color={t.accent} />
            </View>
            <Text style={{ color: t.text, fontSize: 28, fontWeight: '800', lineHeight: 34 }}>
              {live ? turnWords(turn(main)) : `Go ${main.direction}`}
            </Text>
            <Text style={[s.name, { color: t.text }]}>{nameOf(main)}</Text>
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 23, textAlign: 'center' }}>
              {[`${formatMiles(main.miles)} ${main.direction}`, walkWords(main.miles)]
                .filter(Boolean)
                .join(', ')}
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
                {state === 'failed' ? 'Still can’t find you' : 'Point me to the closest hospital'}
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
          <Heading>Also close</Heading>
          <Rows>
            {spots
              .filter((p) => p !== main)
              .map((p) => (
                <Row
                  key={p.kind}
                  art={p.art}
                  title={nameOf(p)}
                  sub={`${kindOf(p.kind)!.one}, ${formatMiles(p.miles)} ${p.direction}`}
                  end={<Arrow turn={turn(p)} size={36} color={t.accent} />}
                  onPress={() => setPicked(p.kind)}
                />
              ))}
          </Rows>
        </View>
      )}
      {!!main && (
        <Button label="See it on the map" kind="secondary" onPress={() => openMap(main)} />
      )}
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
  dial: {
    width: DIAL,
    height: DIAL,
    borderRadius: DIAL / 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  point: {
    position: 'absolute',
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 5, height: 5, borderRadius: 3, opacity: 0.45 },
  name: { fontSize: 20, fontWeight: '700', lineHeight: 26, textAlign: 'center' },
  say: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
});
