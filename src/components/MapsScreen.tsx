import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useScrollToTop } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import type { Art } from '../lib/art';
import { FREE_MAPS } from '../lib/map-limit';
import { ArrowRow } from './HelpArrow';
import { MyPlaces } from './MyPlaces';
import { useTier } from '../lib/purchases';
import { SafeAreaView } from 'react-native-safe-area-context';
import { closestFirst, labelArea, middleOf } from '../lib/area-names';
import { canLocateQuietly, JUST_NOW, locate, locationRefused } from '../lib/locate';
import {
  Area,
  refreshAreas,
  removeArea,
  resumeArea,
  setStoppedHandler,
  useAreas,
} from '../lib/offline-maps';
import { findState, getProfile } from '../lib/place';
import { formatMiles, kindOf, nearestHelp, PlaceKind } from '../lib/places-db';
import { useHues, useTheme } from '../lib/theme';
import { useWalkState, walkSize } from '../lib/walk-routes';
import { AreaPreview } from './maps/AreaPreview';
import { areaLine, howFar } from './maps/MapSwitcher';
import { guidePicture, Heading, Picture, Row, Rows, Sheet, TabHead } from './blocks';
import { Button, Card, ColorIcon, TAB_PAGE, Text } from './ui';
import { WalkLine } from './maps/WalkLine';
import { Book, useBook } from './Book';

type LonLat = [number, number];

// The three things people look for first when things go wrong.
const QUICK: PlaceKind[] = ['hospital', 'fire', 'water'];
const HELP_ART: Partial<Record<PlaceKind, Art>> = {
  hospital: 'hospital',
  fire: 'truck',
  water: 'jug',
};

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

  const [finding, setFinding] = useState<'no' | 'looking' | 'failed' | 'off'>('no');
  const find = useCallback(async () => {
    setFinding('looking');
    const fix = await locate(60000);
    if (fix) setMe([fix.lon, fix.lat]);
    setFinding(fix ? 'no' : locationRefused() ? 'off' : 'failed');
  }, []);

  const openSettings = () => {
    // Back from Settings, the row offers Find me again.
    setFinding('no');
    Linking.openSettings();
  };

  // A download that was going may have finished (or stopped) while you were away, and you may
  // have moved, or let the app find you on another page.
  useFocusEffect(
    useCallback(() => {
      refreshAreas();
      // Only find you if you've already allowed it, so the prompt never appears unasked.
      if (canLocateQuietly())
        locate(60000, JUST_NOW).then((fix) => fix && setMe([fix.lon, fix.lat]));
    }, []),
  );
  useEffect(() => {
    setStoppedHandler((area) =>
      Alert.alert(
        'The download stopped',
        `Your “${titleOf(area)}” map didn’t finish, usually because the connection dropped. What came down so far is kept. Tap “Finish” when you have internet again.`,
      ),
    );
  }, []);

  // The map whose details are open in the panel.
  const [about, setAbout] = useState<{ area: Area; open: boolean } | null>(null);

  // Which saved map is closest: from you when we know where you are, else from your state.
  const st = findState(getProfile()?.state);
  const here: LonLat | null = me ?? (st ? [st.lon, st.lat] : null);
  const done = closestFirst(
    areas.filter((a) => a.state === 'done'),
    here,
  );
  const busy = areas.filter((a) => a.state === 'downloading');
  const shown = done[0];
  // Everything else you've saved: stopped ones first, because they need a tap.
  const others = [...areas.filter((a) => a.state === 'paused'), ...done.slice(1)];

  // Naming the wrong hospital is worse than asking first, so nothing is named until the phone has
  // found you. If it can't, the middle of the map on show is the next best guess, and it says so.
  const from: LonLat | null =
    me ?? ((finding === 'failed' || finding === 'off') && shown ? middleOf(shown.bounds) : null);
  const fromWords = me ? 'from you' : shown ? `from the middle of your ${titleOf(shown)} map` : '';
  const quick = useMemo(
    () =>
      from
        ? QUICK.map((kind) => ({
            kind,
            place: nearestHelp(from, kind),
          }))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [from && Math.round(from[0] * 100), from && Math.round(from[1] * 100)],
  );

  // Outside the US the built-in list has nothing, so say so instead of a row of "None near".
  const anyNear = quick.some((q) => q.place);

  const add = () => router.push('/map-download');
  const openArea = (a: Area) =>
    router.push({
      pathname: '/map-view',
      params: { area: a.id, ...(me && { fromLon: me[0], fromLat: me[1], fromWords: 'from you' }) },
    });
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
        onPress: () => {
          setAbout(null);
          removeArea(a.id);
        },
      },
    ]);

  const more = (area: Area) => setAbout({ area, open: true });

  const front = (
    <>
      <TabHead path="/maps" title="Maps" />
      {/* ----- Maps saving right now, first thing on the page ----- */}
      {busy.map((a) => (
        <Saving key={a.id} area={a} />
      ))}

      {/* ----- The closest saved map: one tap opens it ----- */}
      {shown ? (
        <ShownMap area={shown} me={me} onOpen={() => openArea(shown)} onMore={() => more(shown)} />
      ) : busy.length || !loaded ? null : (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <Picture source={guidePicture('camp-pack', 0)} style={{ borderRadius: 0 }} />
          <View style={{ padding: 18, gap: 6 }}>
            <Text style={{ color: t.text, fontSize: 21, fontWeight: '800', lineHeight: 27 }}>
              Save a map of your area
            </Text>
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
              Do it now, while you have internet. Then it works with no signal at all.
            </Text>
            <Button label="Pick my area" onPress={add} style={{ marginTop: 8 }} />
            {tier === 'free' && (
              <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, textAlign: 'center' }}>
                Your first map is free.
              </Text>
            )}
          </View>
        </Card>
      )}
      {/* ----- Your other maps, and the way to add one, right under the first ----- */}
      {(others.length > 0 || !!shown) && (
        <Rows>
          <Row
            title="Save another map"
            sub={
              tier === 'free' && areas.length >= FREE_MAPS
                ? 'Free keeps one. Unlimited keeps them all'
                : 'Family, work, or where you’d go'
            }
            lead={
              <View style={[s.plus, { backgroundColor: t.accent }]}>
                <Ionicons name="add" size={30} color={t.accentText} />
              </View>
            }
            onPress={add}
          />
          {others.map((a) => (
            <MapRow
              key={a.id}
              area={a}
              me={me}
              onOpen={() => (a.state === 'done' ? openArea(a) : finish(a))}
              onMore={() => more(a)}
            />
          ))}
        </Rows>
      )}
    </>
  );
  // Neither needs a saved map, so they come before anything that does.
  const arrow = (
    <>
      <MyPlaces me={me} />
      <Heading>No map? No signal?</Heading>
      <Rows>
        <ArrowRow me={me} to={me ? quick[0]?.place : undefined} />
        <Row
          art="compass"
          title="Compass"
          sub="Find north anywhere"
          onPress={() => router.push('/tools/compass')}
        />
      </Rows>
    </>
  );
  const help = (
    <>
      {/* ----- Closest help: built in, no download needed ----- */}
      {!from && (
        <>
          <Heading>Closest help</Heading>
          <Rows>
            <Row
              art="hospital"
              title={
                finding === 'looking'
                  ? 'Finding where you are'
                  : finding === 'off'
                    ? 'Location is off'
                    : finding === 'failed'
                      ? 'Still can’t find you'
                      : 'Find help near you'
              }
              sub={
                finding === 'looking'
                  ? 'It can take a minute with no signal'
                  : finding === 'off'
                    ? 'Allow it for Last App'
                    : finding === 'failed'
                      ? 'Go where you can see the sky'
                      : 'Hospital, fire station, water'
              }
              end={
                finding === 'looking' ? (
                  <ActivityIndicator color={t.accent} />
                ) : (
                  <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>
                    {finding === 'off'
                      ? 'Settings'
                      : finding === 'failed'
                        ? 'Try again'
                        : 'Find me'}
                  </Text>
                )
              }
              onPress={finding === 'looking' ? undefined : finding === 'off' ? openSettings : find}
            />
          </Rows>
        </>
      )}
      {quick.length > 0 && (
        <>
          <Heading>Closest help</Heading>
          {/* By name: "0.8 miles" means little until you know which hospital it is. */}
          {anyNear && (
            <Rows>
              {quick.map(({ kind, place }) => {
                const k = kindOf(kind)!;
                // Names of taps and fountains on the open map are often junk, so just say water.
                const name = kind === 'water' ? '' : place?.name;
                const far = place && `${formatMiles(place.miles)} ${place.direction}`;
                return (
                  <Row
                    key={kind}
                    art={HELP_ART[kind]}
                    title={name || k.one}
                    sub={!place ? 'None near' : name ? `${k.one}, ${far}` : far}
                    label={
                      place &&
                      `Closest ${k.one.toLowerCase()}: ${name ? `${name}, ` : ''}${far}. Show on the map`
                    }
                    end={place ? undefined : <View />}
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
                  />
                );
              })}
            </Rows>
          )}
          {!me && (
            <Button
              label={finding === 'off' ? 'Turn on location in Settings' : 'Try to find me again'}
              kind="secondary"
              onPress={finding === 'off' ? openSettings : find}
            />
          )}
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
            {anyNear
              ? `Measured ${fromWords}. Works with no signal.`
              : 'None within 60 miles. This built-in list covers the US for now. Outside the US, save a map of your area while you have internet.'}
          </Text>
        </>
      )}
    </>
  );
  const rest = (
    <>
      <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, textAlign: 'center' }}>
        Map data © OpenStreetMap contributors · OpenFreeMap · Town names © GeoNames
      </Text>
    </>
  );
  const panels = (
    <>
      <Sheet open={!!about?.open} onClose={() => setAbout((x) => x && { ...x, open: false })}>
        {about && (
          <AboutMap
            area={areas.find((a) => a.id === about.area.id) ?? about.area}
            me={me}
            onOpen={() => {
              setAbout({ ...about, open: false });
              if (about.area.state === 'done') openArea(about.area);
              else finish(about.area);
            }}
            onRemove={() => remove(about.area)}
          />
        )}
      </Sheet>
    </>
  );

  // Open like a book: the map you'd reach for first on the left page, the places near you
  // and the rest of your maps on the right.
  if (book)
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
        <Book
          left={
            <ScrollView
              bounces={false}
              ref={scroller}
              contentContainerStyle={s.wrap}
              showsVerticalScrollIndicator={false}
            >
              {front}
            </ScrollView>
          }
          right={
            <ScrollView
              bounces={false}
              contentContainerStyle={[s.wrap, { paddingTop: 62 }]}
              showsVerticalScrollIndicator={false}
            >
              {arrow}
              {help}
              {rest}
            </ScrollView>
          }
        />
        {panels}
      </SafeAreaView>
    );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView bounces={false} ref={scroller} contentContainerStyle={s.wrap}>
        {front}
        {arrow}
        {help}
        {rest}
      </ScrollView>
      {panels}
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
        <ColorIcon name="map" size={48} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
            Saving {titleOf(a)}
          </Text>
          <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={1}>
            {areaLine(a)}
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

/** Three dots: what the map covers, its walking directions, and deleting it. */
function More(props: { name: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={props.onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`More about your ${props.name} map`}
      style={({ pressed }) => [s.more, { backgroundColor: t.soft }, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name="ellipsis-horizontal" size={22} color={t.text} />
    </Pressable>
  );
}

/** The map on show at the top of the page: a picture of it, its name, and Open. */
function ShownMap(props: {
  area: Area;
  me: LonLat | null;
  onOpen: () => void;
  onMore: () => void;
}) {
  const t = useTheme();
  const a = props.area;
  const walk = useWalkState(a.id);
  const name = titleOf(a);
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <Pressable
        onPress={props.onOpen}
        accessibilityRole="button"
        accessibilityLabel={`Open your ${name} map`}
        style={({ pressed }) => pressed && { opacity: 0.85 }}
      >
        <AreaPreview key={a.id} bounds={a.bounds} height={180} />
      </Pressable>
      <View style={{ padding: 16, gap: 12 }}>
        <View style={s.rowTop}>
          <View style={{ flex: 1 }}>
            <Text
              style={{ color: t.text, fontSize: 21, fontWeight: '800', lineHeight: 27 }}
              numberOfLines={2}
            >
              {name}
            </Text>
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
              Works with no signal
            </Text>
          </View>
          <More name={name} onPress={props.onMore} />
        </View>
        <Button label="Open map" onPress={props.onOpen} />
        {/* These can't be fetched once the internet is gone, so ask now. */}
        {walk.state !== 'ready' && <WalkLine area={a} />}
      </View>
    </Card>
  );
}

/** One more saved map. */
function MapRow(props: { area: Area; me: LonLat | null; onOpen: () => void; onMore: () => void }) {
  const t = useTheme();
  const a = props.area;
  const walk = useWalkState(a.id);
  const { width } = useWindowDimensions();
  const stopped = a.state === 'paused';
  return (
    <Row
      art="map"
      title={titleOf(a)}
      sub={
        stopped
          ? `Stopped at ${a.percent}%`
          : walk.state === 'none' || walk.state === 'failed'
            ? 'No directions yet'
            : (howFar(a, props.me) ?? 'Saved on this phone')
      }
      label={stopped ? `Finish saving ${titleOf(a)}` : `Open your ${titleOf(a)} map`}
      onPress={props.onOpen}
      end={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {/* On the smallest screens the name needs the room more than the word "Open". */}
          {(stopped || width >= 350) && (
            <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>
              {stopped ? 'Finish' : 'Open'}
            </Text>
          )}
          <More name={titleOf(a)} onPress={props.onMore} />
        </View>
      }
    />
  );
}

/** Everything about one map, in the panel that slides up from its three dots. */
function AboutMap(props: {
  area: Area;
  me: LonLat | null;
  onOpen: () => void;
  onRemove: () => void;
}) {
  const t = useTheme();
  const a = props.area;
  const label = labelArea(a.bounds, a.name);
  const walk = useWalkState(a.id);
  const size = Math.round(a.megabytes + (walk.state === 'ready' ? walkSize(a.id) : 0));
  const lines = [
    [howFar(a, props.me), areaLine(a)].filter(Boolean).join(' · '),
    label.covers.length ? `Also covers ${label.covers.join(', ')}` : '',
    size ? `Takes up about ${size} MB` : '',
  ].filter(Boolean);
  return (
    <>
      <Text style={{ color: t.text, fontSize: 25, fontWeight: '800', lineHeight: 31 }}>
        {label.title}
      </Text>
      {lines.map((line) => (
        <Text key={line} style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
          {line}
        </Text>
      ))}
      {a.state === 'done' && <WalkLine area={a} />}
      <Button
        label={a.state === 'done' ? 'Open map' : 'Finish saving it'}
        style={{ marginTop: 6 }}
        onPress={props.onOpen}
      />
      <Button label="Delete this map" kind="quiet" onPress={props.onRemove} />
    </>
  );
}

const s = StyleSheet.create({
  plus: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  // Room at the bottom so the last card clears the floating tab bar.
  // iPhone didn't make room for the tab bar on this page, so add it here (extra room is harmless).
  wrap: {
    paddingHorizontal: 18,
    paddingTop: 14,
    gap: 12,
    paddingBottom: TAB_PAGE.bottom + (Platform.OS === 'ios' ? 96 : 0),
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  barBg: { height: 8, borderRadius: 4, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4 },
  more: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
