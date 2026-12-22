import { router, useFocusEffect, useScrollToTop } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { FREE_MAPS } from '../lib/map-limit';
import { useTier } from '../lib/purchases';
import { SafeAreaView } from 'react-native-safe-area-context';
import { closestFirst, labelArea, middleOf } from '../lib/area-names';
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
import { AreaPreview } from './maps/AreaPreview';
import { areaLine, howFar } from './maps/MapSwitcher';
import { KindBadge, PlaceFilterList } from './maps/PlaceFilters';
import { Row, Rows, TabHead } from './blocks';
import { AppIcon, Card, IconTile, TAB_PAGE, Text } from './ui';
import { WalkLine } from './maps/WalkLine';
import { Book, useBook } from './Book';

type LonLat = [number, number];

// The three things people look for first when things go wrong.
const QUICK: PlaceKind[] = ['hospital', 'shelter', 'water'];

const titleOf = (a: Area) => labelArea(a.bounds, a.name).title;

// The Maps tab. No live map here on purpose: maps are something you download while you
// have internet, then open with none. This page says plainly what is downloaded, what is
// still downloading, and what isn't, and keeps the "nearest hospital" answers (which ship
// inside the app) one tap away.
export function MapsScreen() {
  const t = useTheme();
  const book = useBook();
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useScrollToTop(scroller);
  const { areas, loaded } = useAreas();
  const tier = useTier();
  const [me, setMe] = useState<LonLat | null>(null);

  // A download that was going may have finished (or stopped) while you were away.
  useFocusEffect(
    useCallback(() => {
      refreshAreas();
    }, []),
  );
  useEffect(() => {
    setStoppedHandler((area) =>
      Alert.alert(
        'The download stopped',
        `Your “${titleOf(area)}” map didn’t finish, usually because the connection dropped. What came down so far is kept. Tap “Finish download” when you have internet again.`,
      ),
    );
    // Only find you if you've already allowed it, so the prompt never appears unasked.
    if (canLocateQuietly()) locate().then((fix) => fix && setMe([fix.lon, fix.lat]));
  }, []);

  const [pickedId, setPickedId] = useState<string | null>(null);

  // Which saved map is closest: from you when we know where you are, else from your state.
  const st = findState(getProfile()?.state);
  const here: LonLat | null = me ?? (st ? [st.lon, st.lat] : null);
  const done = closestFirst(
    areas.filter((a) => a.state === 'done'),
    here,
  );
  const busy = areas.filter((a) => a.state === 'downloading');
  const shown = done.find((a) => a.id === pickedId) ?? done[0];
  // Maps that are saving show at the very top of the page, so the list has stopped ones
  // first (they need a tap), then the finished maps.
  const list = [...areas.filter((a) => a.state === 'paused'), ...done];

  // Distances are from you when we know where you are, otherwise from the map on show or state.
  const from: LonLat | null = me ?? (shown ? middleOf(shown.bounds) : st ? [st.lon, st.lat] : null);
  const fromWords = me
    ? 'from you'
    : shown
      ? `from the middle of your ${titleOf(shown)} map`
      : st
        ? `from the middle of ${st.name}`
        : '';
  const quick = useMemo(
    () =>
      from
        ? QUICK.map((kind) => ({
            kind,
            place: nearest(from, kind, 1)[0] as Nearby | undefined,
          }))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [from && Math.round(from[0] * 100), from && Math.round(from[1] * 100)],
  );

  // Outside the US the built-in list has nothing, so say so instead of a row of "None near".
  const anyNear = quick.some((q) => q.place);

  const openArea = (a: Area) => router.push({ pathname: '/map-view', params: { area: a.id } });
  const finish = (a: Area) =>
    resumeArea(a.id).catch(() =>
      Alert.alert('Couldn’t carry on', 'Please check your internet connection and try again.'),
    );
  const remove = (a: Area) =>
    Alert.alert(`Delete your ${titleOf(a)} map?`, 'You’ll need internet to download it again.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => removeArea(a.id),
      },
    ]);

  const front = (
    <>
      <TabHead path="/maps" title="Maps" />
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
        Download maps of the places that matter while you have internet. After that they work with
        no signal at all.
      </Text>

      {/* ----- Maps saving right now, first thing on the page ----- */}
      {busy.map((a) => (
        <Saving key={a.id} area={a} />
      ))}

      {/* ----- The closest saved map, on show; tap to open, chips to switch ----- */}
      {shown ? (
        <>
          <View style={s.heroHead}>
            <AppIcon name="offline-pin" size={22} color={t.good} />
            <Text
              style={{
                color: t.text,
                fontSize: 17,
                fontWeight: '800',
                flex: 1,
              }}
            >
              {done.length === 1 ? '1 map ready offline' : `${done.length} maps ready offline`}
            </Text>
          </View>
          {done.length > 1 && (
            <View style={s.chips}>
              {done.map((a) => {
                const on = a.id === shown.id;
                return (
                  <Pressable
                    key={a.id}
                    onPress={() => setPickedId(a.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    style={({ pressed }) => [
                      s.chip,
                      { backgroundColor: on ? t.accent : t.soft },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text
                      style={{
                        color: on ? t.accentText : t.text,
                        fontSize: 15,
                        fontWeight: '700',
                      }}
                      numberOfLines={1}
                    >
                      {titleOf(a)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          <ShownMap area={shown} me={me} onOpen={() => openArea(shown)} />
        </>
      ) : busy.length ? null : (
        <Card style={s.status}>
          <IconTile name="cloud-off" hue="coral" size={52} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text
              style={{
                color: t.text,
                fontSize: 19,
                fontWeight: '800',
                lineHeight: 24,
              }}
            >
              {loaded ? 'No maps saved yet' : 'Checking your maps…'}
            </Text>
            <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>
              Save one now, while you still have internet.
            </Text>
          </View>
        </Card>
      )}

      <Pressable
        onPress={() => router.push('/map-download')}
        accessibilityRole="button"
        style={({ pressed }) => [
          s.cta,
          { backgroundColor: t.accent },
          pressed && { opacity: 0.85 },
        ]}
      >
        {/* Opens the area picker, so a map-search icon: nothing downloads from this tap. */}
        <AppIcon name="map-search" size={24} color={t.accentText} />
        <Text style={{ color: t.accentText, fontSize: 18, fontWeight: '800' }}>
          {areas.length ? 'Add another area' : 'Add an area'}
        </Text>
      </Pressable>
      {/* Free includes one map. Say so plainly, before anyone hits the limit. */}
      {tier === 'free' && loaded && (
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, textAlign: 'center' }}>
          {areas.length >= FREE_MAPS
            ? 'Your free map is saved. Unlimited lets you save as many as you like.'
            : 'Free includes 1 saved map. Unlimited lets you save as many as you like.'}
        </Text>
      )}
    </>
  );
  const rest = (
    <>
      {/* ----- Your maps ----- */}
      {list.length > 0 && <Text style={[s.h2, { color: t.text }]}>Your maps</Text>}
      {list.map((a) => (
        <AreaRow
          key={a.id}
          area={a}
          me={me}
          onOpen={() => openArea(a)}
          onFinish={() => finish(a)}
          onRemove={() => remove(a)}
        />
      ))}

      {/* ----- Nearest places: built in, no download needed ----- */}
      {quick.length > 0 && (
        <>
          <Text style={[s.h2, { color: t.text }]}>Nearest places</Text>
          <Text
            style={{
              color: t.text,
              fontSize: 15,
              lineHeight: 21,
              marginTop: -6,
            }}
          >
            {anyNear
              ? `Measured ${fromWords}. Built into the app for the whole US, so this works with no map and no signal.`
              : 'None within 60 miles. This built-in list covers the US for now. Outside the US, download a map of your area while you have internet.'}
          </Text>
          {anyNear && (
            <Rows>
              <Row
                art="hospital"
                title="Point me to the closest help"
                sub="An arrow you can follow on foot"
                onPress={() => router.push('/closest')}
              />
            </Rows>
          )}
          {anyNear && (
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
          )}
        </>
      )}

      {/* ----- What the maps show ----- */}
      <Text style={[s.h2, { color: t.text }]}>Show on your maps</Text>
      <Card style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
        <PlaceFilterList />
      </Card>

      <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, textAlign: 'center' }}>
        Map data © OpenStreetMap contributors · OpenFreeMap · Town names © GeoNames
      </Text>
    </>
  );

  // Open like a book: the map you'd reach for first on the left page, the rest of your maps
  // and the places near you on the right.
  if (book)
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
        <Book
          left={
            <ScrollView
              ref={scroller}
              contentContainerStyle={s.wrap}
              showsVerticalScrollIndicator={false}
            >
              {front}
            </ScrollView>
          }
          right={
            <ScrollView
              contentContainerStyle={[s.wrap, { paddingTop: 62 }]}
              showsVerticalScrollIndicator={false}
            >
              {rest}
            </ScrollView>
          }
        />
      </SafeAreaView>
    );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView ref={scroller} contentContainerStyle={s.wrap}>
        {front}
        {rest}
      </ScrollView>
    </SafeAreaView>
  );
}

/** A map that is saving right now: big, with how far it's got. */
function Saving(props: { area: Area }) {
  const t = useTheme();
  const hues = useHues();
  const a = props.area;
  const blue = hues.blue.color;
  return (
    <Card style={{ padding: 16, gap: 10, borderColor: blue, borderWidth: 1 }}>
      <View style={s.rowTop}>
        <IconTile name="downloading" hue="blue" size={48} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
            Saving {titleOf(a)}
          </Text>
          <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={1}>
            {a.megabytes ? `About ${a.megabytes} MB` : areaLine(a)}
          </Text>
        </View>
        <Text style={{ color: blue, fontSize: 22, fontWeight: '800' }}>{a.percent}%</Text>
      </View>
      <View style={[s.barBg, { backgroundColor: t.soft, height: 10, borderRadius: 5 }]}>
        <View
          style={[
            s.bar,
            { width: `${Math.max(a.percent, 3)}%`, backgroundColor: blue, height: 10 },
          ]}
        />
      </View>
      <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
        Keep the app open. You can look around while it saves.
      </Text>
    </Card>
  );
}

/** The map on show at the top of the page: a picture of it and what it covers. */
function ShownMap(props: { area: Area; me: LonLat | null; onOpen: () => void }) {
  const t = useTheme();
  const a = props.area;
  const label = labelArea(a.bounds, a.name);
  const far = howFar(a, props.me);
  return (
    <Card onPress={props.onOpen} style={{ padding: 0, overflow: 'hidden' }}>
      <AreaPreview key={a.id} bounds={a.bounds} height={200} />
      <View style={s.shownFoot}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: t.text, fontSize: 21, fontWeight: '800' }} numberOfLines={1}>
            {label.title}
          </Text>
          <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={1}>
            {far ? `${far} · ` : ''}
            {areaLine(a)}
          </Text>
          {label.covers.length > 0 && (
            <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={2}>
              Also covers {label.covers.join(', ')}
            </Text>
          )}
        </View>
        <View style={[s.open, { backgroundColor: t.accent }]}>
          <Text style={{ color: t.accentText, fontSize: 16, fontWeight: '800' }}>Open</Text>
          <AppIcon name="chevron-right" size={20} color={t.accentText} />
        </View>
      </View>
    </Card>
  );
}

/** One downloaded area, with a status nobody can misread. */
function AreaRow(props: {
  area: Area;
  me: LonLat | null;
  onOpen: () => void;
  onFinish: () => void;
  onRemove: () => void;
}) {
  const t = useTheme();
  const hues = useHues();
  const a = props.area;
  const look = {
    done: {
      icon: 'offline-pin',
      hue: 'green',
      color: t.good,
      words: 'Ready to use offline',
    },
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
            {titleOf(a)}
          </Text>
          <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={1}>
            {areaLine(a)}
          </Text>
          <View style={s.pillRow}>
            <AppIcon name={look.icon} size={18} color={look.color} />
            <Text
              style={{
                color: look.color,
                fontSize: 15,
                fontWeight: '700',
                flexShrink: 1,
              }}
            >
              {look.words}
            </Text>
          </View>
        </View>
        {a.state === 'done' ? <AppIcon name="chevron-right" size={26} color={t.accent} /> : null}
      </View>

      {a.state === 'done' && <WalkLine area={a} />}

      {a.state !== 'done' && (
        <View style={[s.barBg, { backgroundColor: t.soft }]}>
          <View
            style={[
              s.bar,
              {
                width: `${Math.max(a.percent, 3)}%`,
                backgroundColor: look.color,
              },
            ]}
          />
        </View>
      )}

      <View style={s.rowBottom}>
        <Text style={{ color: t.text, fontSize: 15, flex: 1 }}>
          {[
            a.state === 'done' ? howFar(a, props.me) : null,
            a.megabytes ? `About ${a.megabytes} MB` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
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
            <AppIcon name="download" size={18} color={t.accentText} />
            <Text style={{ color: t.accentText, fontSize: 15, fontWeight: '800' }}>
              Finish download
            </Text>
          </Pressable>
        )}
        <Pressable
          onPress={props.onRemove}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${titleOf(a)} map`}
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
    gap: 6,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 19,
  },
  barBg: { height: 8, borderRadius: 4, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4 },
  heroHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 16,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
  },
  shownFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  open: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingLeft: 16,
    paddingRight: 10,
    height: 40,
    borderRadius: 20,
  },
  quickRow: { flexDirection: 'row', gap: 10 },
  quick: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 14,
    paddingHorizontal: 6,
  },
});
