import { router, useFocusEffect, useScrollToTop } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { canLocateQuietly, locate } from '../lib/locate';
import {
  Area,
  refreshAreas,
  removeArea,
  resumeArea,
  setStoppedHandler,
  useAreas,
} from '../lib/offline-maps';
import { findState, getProfile } from '../lib/place';
import { formatMiles, kindOf, nearest, Nearby, PlaceKind, shortDirection } from '../lib/places-db';
import { useHues, useTheme } from '../lib/theme';
import { KindBadge, PlaceFilterList } from './maps/PlaceFilters';
import { AppIcon, Card, IconTile, PageTitle, TAB_PAGE, Text } from './ui';

type LonLat = [number, number];

// The three things people look for first when things go wrong.
const QUICK: PlaceKind[] = ['hospital', 'shelter', 'water'];

const middleOf = (a: Area): LonLat => [
  (a.bounds[0] + a.bounds[2]) / 2,
  (a.bounds[1] + a.bounds[3]) / 2,
];

// The Maps tab. No live map here on purpose: maps are something you download while you
// have internet, then open with none. This page says plainly what is downloaded, what is
// still downloading, and what isn't, and keeps the "nearest hospital" answers (which ship
// inside the app) one tap away.
export function MapsScreen() {
  const t = useTheme();
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useScrollToTop(scroller);
  const { areas, loaded } = useAreas();
  const [me, setMe] = useState<LonLat | null>(null);

  // A download that was going may have finished (or stopped) while you were away.
  useFocusEffect(
    useCallback(() => {
      refreshAreas();
    }, []),
  );
  useEffect(() => {
    setStoppedHandler((name) =>
      Alert.alert(
        'The download stopped',
        `“${name}” didn’t finish, usually because the connection dropped. What came down so far is kept. Tap “Finish download” when you have internet again.`,
      ),
    );
    // Only find you if you've already allowed it, so the prompt never appears unasked.
    if (canLocateQuietly()) locate().then((fix) => fix && setMe([fix.lon, fix.lat]));
  }, []);

  const done = areas.filter((a) => a.state === 'done');
  const busy = areas.filter((a) => a.state === 'downloading');
  // Downloading first, then stopped ones (they need a tap), then the finished maps.
  const order: Record<Area['state'], number> = { downloading: 0, paused: 1, done: 2 };
  const list = [...areas].sort((a, b) => order[a.state] - order[b.state]);

  // Distances are from you when we know where you are, otherwise from your first map or state.
  const st = findState(getProfile()?.state);
  const from: LonLat | null = me ?? (done[0] ? middleOf(done[0]) : st ? [st.lon, st.lat] : null);
  const fromWords = me
    ? 'from you'
    : done[0]
      ? `from the middle of “${done[0].name}”`
      : st
        ? `from the middle of ${st.name}`
        : '';
  const quick = useMemo(
    () =>
      from
        ? QUICK.map((kind) => ({ kind, place: nearest(from, kind, 1)[0] as Nearby | undefined }))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [from && Math.round(from[0] * 100), from && Math.round(from[1] * 100)],
  );

  const openArea = (a: Area) => router.push({ pathname: '/map-view', params: { area: a.id } });
  const finish = (a: Area) =>
    resumeArea(a.id).catch(() =>
      Alert.alert('Couldn’t carry on', 'Please check your internet connection and try again.'),
    );
  const remove = (a: Area) =>
    Alert.alert(`Delete “${a.name}”?`, 'You’ll need internet to download it again.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeArea(a.id) },
    ]);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView ref={scroller} contentContainerStyle={s.wrap}>
        <PageTitle>Maps</PageTitle>
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
          Download maps of the places that matter while you have internet. After that they work with
          no signal at all.
        </Text>

        {/* ----- The answer to "do I have maps?" at a glance ----- */}
        <Card style={s.status}>
          <IconTile
            name={done.length ? 'offline-pin' : busy.length ? 'downloading' : 'cloud-off'}
            hue={done.length ? 'green' : busy.length ? 'blue' : 'coral'}
            size={52}
          />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: t.text, fontSize: 19, fontWeight: '800', lineHeight: 24 }}>
              {done.length
                ? `${done.length} ${done.length === 1 ? 'map' : 'maps'} ready offline`
                : busy.length
                  ? 'Your first map is downloading'
                  : loaded
                    ? 'No maps downloaded yet'
                    : 'Checking your maps…'}
            </Text>
            <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>
              {done.length
                ? 'These open with no internet. Tap one below to open it.'
                : busy.length
                  ? 'Keep the app open until it finishes.'
                  : 'Download one now, while you still have internet.'}
            </Text>
          </View>
        </Card>

        <Pressable
          onPress={() => router.push('/map-download')}
          accessibilityRole="button"
          style={({ pressed }) => [
            s.cta,
            { backgroundColor: t.accent },
            pressed && { opacity: 0.85 },
          ]}
        >
          <AppIcon name="download" size={24} color={t.accentText} />
          <Text style={{ color: t.accentText, fontSize: 18, fontWeight: '800' }}>
            {areas.length ? 'Download another area' : 'Download an area'}
          </Text>
        </Pressable>

        {/* ----- Your maps ----- */}
        {list.length > 0 && <Text style={[s.h2, { color: t.text }]}>Your maps</Text>}
        {list.map((a) => (
          <AreaRow
            key={a.id}
            area={a}
            onOpen={() => openArea(a)}
            onFinish={() => finish(a)}
            onRemove={() => remove(a)}
          />
        ))}

        {/* ----- Nearest places: built in, no download needed ----- */}
        {quick.length > 0 && (
          <>
            <Text style={[s.h2, { color: t.text }]}>Nearest places</Text>
            <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, marginTop: -6 }}>
              Measured {fromWords}. Built into the app for the whole US, so this works with no map
              and no signal.
            </Text>
            <View style={s.quickRow}>
              {quick.map(({ kind, place }) => {
                const k = kindOf(kind)!;
                return (
                  <Card
                    key={kind}
                    style={s.quick}
                    onPress={
                      place
                        ? () =>
                            router.push({
                              pathname: '/map-view',
                              params: {
                                lon: place.lon,
                                lat: place.lat,
                                kind,
                                fromLon: from![0],
                                fromLat: from![1],
                                fromWords,
                              },
                            })
                        : undefined
                    }
                  >
                    <KindBadge kind={k} size={40} />
                    <Text
                      style={{ color: t.text, fontSize: 15, fontWeight: '800' }}
                      numberOfLines={1}
                    >
                      {k.short}
                    </Text>
                    <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={1}>
                      {place
                        ? `${formatMiles(place.miles)} ${shortDirection(place.direction)}`
                        : 'None near'}
                    </Text>
                  </Card>
                );
              })}
            </View>
          </>
        )}

        {/* ----- What the maps show ----- */}
        <Text style={[s.h2, { color: t.text }]}>Show on your maps</Text>
        <Card style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
          <PlaceFilterList />
        </Card>

        <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>
          Map data © OpenStreetMap contributors · OpenFreeMap
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

/** One downloaded area, with a status nobody can misread. */
function AreaRow(props: {
  area: Area;
  onOpen: () => void;
  onFinish: () => void;
  onRemove: () => void;
}) {
  const t = useTheme();
  const hues = useHues();
  const a = props.area;
  const look = {
    done: { icon: 'offline-pin', hue: 'green', color: t.good, words: 'Ready to use offline' },
    downloading: {
      icon: 'downloading',
      hue: 'blue',
      color: hues.blue.color,
      words: `Downloading… ${a.percent}%`,
    },
    paused: {
      icon: 'alert-circle',
      hue: 'sun',
      color: t.warn,
      words: `Stopped at ${a.percent}%, not ready`,
    },
  }[a.state];
  return (
    <Card onPress={a.state === 'done' ? props.onOpen : undefined} style={{ padding: 14, gap: 10 }}>
      <View style={s.rowTop}>
        <IconTile name="map" hue={look.hue as 'green'} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
            {a.name}
          </Text>
          <View style={s.pillRow}>
            <AppIcon name={look.icon} size={18} color={look.color} />
            <Text style={{ color: look.color, fontSize: 15, fontWeight: '700', flexShrink: 1 }}>
              {look.words}
            </Text>
          </View>
        </View>
        {a.state === 'done' ? <AppIcon name="chevron-right" size={26} color={t.muted} /> : null}
      </View>

      {a.state !== 'done' && (
        <View style={[s.barBg, { backgroundColor: t.soft }]}>
          <View
            style={[s.bar, { width: `${Math.max(a.percent, 3)}%`, backgroundColor: look.color }]}
          />
        </View>
      )}

      <View style={s.rowBottom}>
        <Text style={{ color: t.text, fontSize: 15, flex: 1 }}>
          {a.megabytes ? `About ${a.megabytes} MB` : ''}
          {a.state === 'downloading' ? ' · keep the app open' : ''}
        </Text>
        {a.state === 'paused' && (
          <Pressable
            onPress={props.onFinish}
            accessibilityRole="button"
            style={({ pressed }) => [
              s.small,
              { backgroundColor: t.accent },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Text style={{ color: t.accentText, fontSize: 15, fontWeight: '800' }}>
              Finish download
            </Text>
          </Pressable>
        )}
        <Pressable
          onPress={props.onRemove}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${a.name}`}
          style={({ pressed }) => [
            s.small,
            { backgroundColor: t.soft },
            pressed && { opacity: 0.7 },
          ]}
        >
          <AppIcon name="trash-can" size={18} color={t.text} />
        </Pressable>
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  // Room at the bottom so the last card clears the floating tab bar.
  // iPhone didn't make room for the tab bar on this page, so add it here (extra room is harmless).
  wrap: {
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 12,
    paddingBottom: TAB_PAGE.bottom + (Platform.OS === 'ios' ? 96 : 0),
  },
  h2: { fontSize: 22, fontWeight: '800', marginTop: 14, letterSpacing: -0.4 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 58,
    borderRadius: 29,
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pillRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  rowBottom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  small: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 19,
  },
  barBg: { height: 8, borderRadius: 4, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4 },
  quickRow: { flexDirection: 'row', gap: 10 },
  quick: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 14, paddingHorizontal: 6 },
});
