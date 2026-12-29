import { Ionicons } from '@expo/vector-icons';
import {
  Camera,
  CameraRef,
  GeoJSONSource,
  Layer,
  Map,
  UserLocation,
} from '@maplibre/maplibre-react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { labelArea, reachOf, searchTowns } from '../../lib/area-names';
import type { Art } from '../../lib/art';
import { canLocateQuietly, locate } from '../../lib/locate';
import {
  boundsAround,
  boundsInFrame,
  Frame,
  MAP_STYLE,
  outlineOf,
  planDownload,
  viewForFrame,
} from '../../lib/map-areas';
import { checkMapLimit, pickedMapSaved } from '../../lib/map-limit';
import { downloadArea, getAreas } from '../../lib/offline-maps';
import { walkMegabytes, walkReach } from '../../lib/walk-routes';
import { placesInBox } from '../../lib/places-db';
import { findState, getProfile } from '../../lib/place';
import { useTheme } from '../../lib/theme';
import { useBook } from '../Book';
import { AppIcon, Button, ColorIcon, Text } from '../ui';
import { TypeBox } from '../TypeBox';

type LonLat = [number, number];
const USA: LonLat = [-96, 38.5];
const DONE = '#1F7A55'; // areas you already have: green

function startCenter(lon?: string, lat?: string): { center: LonLat; zoom: number } {
  if (lon && lat) return { center: [Number(lon), Number(lat)], zoom: 10 };
  const st = findState(getProfile()?.state);
  return st ? { center: [st.lon, st.lat], zoom: 9 } : { center: USA, zoom: 3 };
}

/** The most a saved map can cover, in miles each way from its middle. */
const MOST = 125;
/** What the frame covers when it first lands on a place: a town and what's around it. */
const FIRST = 15;

// Choosing an area to save. This is the only place the app shows a live, online map. The frame
// stays put and the map moves under it: whatever is inside the frame is what gets saved. The
// download carries on after this screen closes, and shows its progress on the Maps page.
export function DownloadMap() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  // Open like a book: the map on the left page, the choices on the right.
  const side = useBook();
  const { width: screenW } = useWindowDimensions();
  const sideW = side ? Math.round(screenW / 2) : 0;
  const params = useLocalSearchParams<{ lon?: string; lat?: string; then?: string }>();
  const camera = useRef<CameraRef>(null);
  const start = useMemo(() => startCenter(params.lon, params.lat), [params.lon, params.lat]);
  const [view, setView] = useState(start);
  const [room, setRoom] = useState<{ width: number; height: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);
  const [starting, setStarting] = useState(false);
  const [located, setLocated] = useState(false);
  const [finding, setFinding] = useState(false);
  const [searching, setSearching] = useState(false);
  // The hint goes once they've moved the map: they know how it works.
  const [moved, setMoved] = useState(false);

  // The frame: as big as fits between the buttons on top and the panel below.
  const top = insets.top + 118;
  const under = side ? 40 : 26 + 18; // the panel overlaps the map by 26
  const frame = useMemo<Frame | null>(() => {
    if (!room) return null;
    const box = Math.max(120, Math.min(room.width - 36, room.height - top - under));
    const middle = top + (room.height - top - under) / 2;
    return { side: box, x: 0, y: middle - room.height / 2 };
  }, [room, top, under]);

  const bounds = useMemo(
    () =>
      frame ? boundsInFrame(view.center, view.zoom, frame) : boundsAround(...view.center, FIRST),
    [view, frame],
  );
  // Zoomed out to a whole state or country there is nothing useful to save yet.
  const chosen = reachOf(bounds) <= MOST;
  const area = useMemo(() => {
    if (!chosen) return null;
    const plan = planDownload(bounds);
    return {
      place: labelArea(bounds),
      across: Math.max(1, reachOf(bounds) * 2),
      megabytes: plan.megabytes + walkMegabytes(bounds),
      streets:
        plan.maxZoom >= 14 ? 'Every street' : plan.maxZoom >= 13 ? 'Most streets' : 'Main roads',
      hospitals: placesInBox(bounds).filter((p) => p.kind === 'hospital').length,
      reach: walkReach(bounds),
    };
  }, [bounds, chosen]);

  // The areas you already have, shaded green, so you don't download the same place twice.
  const have = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: getAreas()
        .filter((a) => a.state === 'done')
        .map((a) => ({ ...outlineOf(a.bounds), properties: { name: a.name } })),
    }),
    [],
  );

  // The place the frame should sit on, until they move the map by hand. Its room on the screen
  // changes as the panel fills in or a Duo folds, so it is lined up again each time.
  const target = useRef<{ at: LonLat; miles: number } | null>(
    start.center === USA ? null : { at: start.center, miles: FIRST },
  );
  const line = (duration: number) => {
    if (!frame || !target.current) return;
    const next = viewForFrame(target.current.at, target.current.miles, frame);
    setView(next);
    camera.current?.easeTo({ ...next, duration });
  };
  const lineUp = useRef(line);
  lineUp.current = line;
  useEffect(() => {
    // The map underneath takes its new size a moment after the screen does.
    const timers = [50, 500].map((ms) => setTimeout(() => lineUp.current(ms > 50 ? 200 : 0), ms));
    return () => timers.forEach(clearTimeout);
  }, [frame]);
  const goTo = (at: LonLat) => {
    target.current = { at, miles: FIRST };
    lineUp.current(700);
  };

  const goToMe = async (quiet = false) => {
    setFinding(true);
    const fix = await locate();
    setFinding(false);
    if (!fix) {
      if (!quiet)
        Alert.alert(
          'Couldn’t find you',
          'Move the map by hand instead. To use your location, allow it for Last App in Settings.',
        );
      return;
    }
    setLocated(true);
    // They moved the map while the phone was still looking: leave it where they put it.
    if (quiet && !target.current && start.center !== USA) return;
    goTo([fix.lon, fix.lat]);
  };

  useEffect(() => {
    // Start on you if you've already allowed location (and no spot was asked for).
    if (!params.lon && canLocateQuietly()) goToMe(true);
    // Never leave a cover up for long: the map draws in as its pieces arrive.
    const timer = setTimeout(() => setReady(true), 5000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const leave = () => {
    // Came from a map that was missing its streets: go back to that map, not past it.
    if (params.then === 'view' && params.lon && params.lat)
      router.replace({ pathname: '/map-view', params: { lon: params.lon, lat: params.lat } });
    else router.back();
  };
  const leaveNow = useRef(leave);
  leaveNow.current = leave;
  // Back from the paywall, which already started saving this map: nothing left to do here.
  useFocusEffect(
    useCallback(() => {
      if (!pickedMapSaved()) return;
      const timer = setTimeout(() => leaveNow.current(), 350);
      return () => clearTimeout(timer);
    }, []),
  );

  const begin = async () => {
    if (starting || !area) return;
    // The list names a map by its town. This is what it falls back on outside the US.
    const base = 'Saved map';
    const same = getAreas().filter((a) => a.name === base || a.name.startsWith(`${base} `)).length;
    const name = same ? `${base} ${same + 1}` : base;
    // Free keeps one map. Anyone can pick a place; the limit comes up here, on Save.
    if (!checkMapLimit({ bounds, title: area.place.title, name, walk: true })) return;
    setStarting(true);
    try {
      // Walking directions come with every map: they need internet to get, so later is too late.
      await downloadArea(bounds, name, { walk: true });
      leave();
    } catch {
      setStarting(false);
      Alert.alert(
        'Couldn’t start the download',
        'Please check your internet connection and try again.',
      );
    }
  };

  const round = ({ pressed }: { pressed: boolean }) => [
    s.round,
    { backgroundColor: t.sheet },
    pressed && { opacity: 0.8 },
  ];
  const dim = { position: 'absolute' as const, backgroundColor: 'rgba(11,26,21,0.34)' };
  const edge = frame &&
    room && {
      left: (room.width - frame.side) / 2,
      top: room.height / 2 + frame.y - frame.side / 2,
    };

  return (
    <View style={{ flex: 1, backgroundColor: t.solid, flexDirection: side ? 'row' : 'column' }}>
      <View
        style={{ flex: 1 }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setRoom((r) => (r && r.width === width && r.height === height ? r : { width, height }));
        }}
      >
        <Map
          style={{ flex: 1 }}
          mapStyle={MAP_STYLE}
          logo={false}
          attribution={false}
          compass={false}
          // The frame only matches what gets saved while the map is flat and north is up.
          touchRotate={false}
          touchPitch={false}
          onRegionDidChange={(e: {
            nativeEvent: { center: number[]; zoom?: number; userInteraction?: boolean };
          }) => {
            const { center: c, zoom, userInteraction } = e.nativeEvent;
            if (c) setView((v) => ({ center: [c[0], c[1]], zoom: zoom ?? v.zoom }));
            // Moved by hand: leave the map where they put it.
            if (userInteraction) {
              target.current = null;
              setMoved(true);
            }
          }}
          // Show the map as soon as it can start drawing, not once every street has loaded
          // (that waited up to 15 seconds).
          onDidFinishLoadingStyle={() => setReady(true)}
          onDidFailLoadingMap={() => {
            setReady(true);
            setOffline(true);
          }}
        >
          <Camera ref={camera} initialViewState={start} maxZoom={14} />
          <GeoJSONSource id="have" data={have}>
            <Layer
              id="have-fill"
              type="fill"
              paint={{ 'fill-color': DONE, 'fill-opacity': 0.14 }}
            />
            <Layer id="have-line" type="line" paint={{ 'line-color': DONE, 'line-width': 2 }} />
          </GeoJSONSource>
          {located && <UserLocation />}
        </Map>

        {/* The frame, with everything that won't be saved dimmed around it. */}
        {frame && edge && chosen && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <View style={[dim, { left: 0, right: 0, top: 0, height: edge.top }]} />
            <View style={[dim, { left: 0, right: 0, top: edge.top + frame.side, bottom: 0 }]} />
            <View style={[dim, { left: 0, width: edge.left, top: edge.top, height: frame.side }]} />
            <View
              style={[dim, { right: 0, width: edge.left, top: edge.top, height: frame.side }]}
            />
            <View style={[s.frame, { ...edge, width: frame.side, height: frame.side }]}>
              <View
                style={[s.corner, { left: -4, top: -4, borderLeftWidth: 7, borderTopWidth: 7 }]}
              />
              <View
                style={[s.corner, { right: -4, top: -4, borderRightWidth: 7, borderTopWidth: 7 }]}
              />
              <View
                style={[
                  s.corner,
                  { left: -4, bottom: -4, borderLeftWidth: 7, borderBottomWidth: 7 },
                ]}
              />
              <View
                style={[
                  s.corner,
                  { right: -4, bottom: -4, borderRightWidth: 7, borderBottomWidth: 7 },
                ]}
              />
            </View>
          </View>
        )}
        {room && (
          <Text
            pointerEvents="none"
            style={[
              s.credit,
              // In the corner of the frame, or just above the panel when there is no frame.
              edge && frame && chosen
                ? { right: edge.left + 8, bottom: room.height - edge.top - frame.side + 6 }
                : { right: 10, bottom: side ? 10 : 34 },
            ]}
          >
            © OpenStreetMap
          </Text>
        )}
        {!ready && (
          <View pointerEvents="none" style={[s.cover, { backgroundColor: t.solid }]}>
            <ActivityIndicator size="large" color={t.accent} />
            <Text style={{ color: t.text, fontSize: 16, marginTop: 10 }}>Loading the map…</Text>
          </View>
        )}
        {offline && (
          <View style={[s.cover, { backgroundColor: t.solid, padding: 28, gap: 10 }]}>
            <AppIcon name="wifi-off" size={44} color={t.text} />
            <Text style={{ color: t.text, fontSize: 20, fontWeight: '800', textAlign: 'center' }}>
              You need internet to save a map
            </Text>
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 22, textAlign: 'center' }}>
              Connect to Wi-Fi or turn on mobile data, then try again. Maps you already have still
              work.
            </Text>
            <Button
              label="Try again"
              onPress={() => {
                setOffline(false);
                setReady(false);
              }}
              style={{ alignSelf: 'stretch', marginTop: 6 }}
            />
          </View>
        )}
      </View>

      {/* Top: back, look for a town, and find me */}
      <View
        pointerEvents="box-none"
        style={[
          s.top,
          {
            top: insets.top + 8,
            left: 16 + insets.left,
            right: side ? sideW + 16 : 16 + insets.right,
          },
        ]}
      >
        <View style={[s.bar, { alignSelf: 'stretch' }]}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={round}
          >
            <AppIcon name="chevron-left" size={30} color={t.text} />
          </Pressable>
          <Pressable
            onPress={() => setSearching(true)}
            accessibilityRole="button"
            style={({ pressed }) => [
              s.search,
              { backgroundColor: t.sheet },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Ionicons name="search" size={21} color={t.accent} />
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }} numberOfLines={1}>
              Find a town
            </Text>
          </Pressable>
          <Pressable
            onPress={() => goToMe()}
            disabled={finding}
            accessibilityRole="button"
            accessibilityLabel={finding ? 'Looking for you' : 'Go to where I am'}
            style={round}
          >
            {finding ? (
              <ActivityIndicator color={t.accent} />
            ) : (
              <AppIcon name="crosshairs-gps" size={25} color={t.accent} />
            )}
          </Pressable>
        </View>
        {chosen && !moved && ready && !offline && (
          <View pointerEvents="none" style={s.hint}>
            <Text
              style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700', textAlign: 'center' }}
            >
              Move and pinch the map to fit your area
            </Text>
          </View>
        )}
      </View>

      {/* Bottom, or the right page: what you'd get, and save */}
      <View
        style={[
          s.panel,
          { backgroundColor: t.sheet, paddingBottom: insets.bottom + 12 },
          side && {
            width: sideW,
            marginTop: 0,
            borderTopLeftRadius: 0,
            borderTopRightRadius: 0,
            paddingTop: Math.max(insets.top, 22),
            paddingRight: 18 + insets.right,
            justifyContent: 'center',
          },
        ]}
      >
        {area ? (
          <>
            <View accessible accessibilityLiveRegion="polite" style={{ gap: 2 }}>
              <Text
                accessibilityRole="header"
                style={{ color: t.text, fontSize: 24, fontWeight: '800', lineHeight: 30 }}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {area.place.title === 'Downloaded area' ? 'This area' : area.place.title}
              </Text>
              <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
                {`${area.across} miles across, about ${area.megabytes} MB`}
              </Text>
            </View>
            <View style={s.gets}>
              <Get art="map" label={area.streets} />
              {area.hospitals > 0 && (
                <Get
                  art="hospital"
                  label={area.hospitals === 1 ? '1 hospital' : `${area.hospitals} hospitals`}
                />
              )}
              <Get
                art="walkroute"
                label={
                  // On a big map they only reach part of the way out.
                  area.reach && area.reach * 2 < area.across - 2
                    ? `Walking routes, ${area.reach} miles out`
                    : 'Walking directions'
                }
              />
            </View>
            <Button
              label={starting ? 'Starting…' : 'Save this map'}
              disabled={starting || offline}
              onPress={begin}
            />
          </>
        ) : (
          <>
            <View style={{ gap: 2 }}>
              <Text
                accessibilityRole="header"
                style={{ color: t.text, fontSize: 24, fontWeight: '800', lineHeight: 30 }}
              >
                Where should this map be?
              </Text>
              <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
                Let your phone find you, look for a town, or zoom in on the map.
              </Text>
            </View>
            <Button
              label={finding ? 'Finding you…' : 'Find me'}
              disabled={finding}
              onPress={() => goToMe()}
            />
          </>
        )}
      </View>
      {searching && (
        <TownSearch
          onClose={() => setSearching(false)}
          onPick={(at) => {
            setSearching(false);
            goTo(at);
          }}
        />
      )}
    </View>
  );
}

/** One thing the map comes with. */
function Get(props: { art: Art; label: string }) {
  const t = useTheme();
  return (
    <View accessible style={{ flex: 1, alignItems: 'center', gap: 6 }}>
      <ColorIcon name={props.art} size={50} />
      <Text
        style={{
          color: t.text,
          fontSize: 15,
          fontWeight: '700',
          lineHeight: 20,
          textAlign: 'center',
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

/** Look up a town by name. The list ships with the app, so this part needs no internet. */
function TownSearch(props: { onClose: () => void; onPick: (at: LonLat) => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [typed, setTyped] = useState('');
  const found = useMemo(() => searchTowns(typed), [typed]);
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: t.solid, paddingTop: insets.top + 8 }]}
    >
      <View style={[s.bar, { paddingHorizontal: 16 }]}>
        <Pressable
          onPress={props.onClose}
          accessibilityRole="button"
          accessibilityLabel="Back to the map"
          style={({ pressed }) => [
            s.round,
            { backgroundColor: t.sheet },
            pressed && { opacity: 0.8 },
          ]}
        >
          <AppIcon name="chevron-left" size={30} color={t.text} />
        </Pressable>
        <View style={[s.search, { backgroundColor: t.sheet }]}>
          <Ionicons name="search" size={21} color={t.accent} />
          <TypeBox
            value={typed}
            onChangeText={setTyped}
            // They tapped "Find a town" to get here, so typing is what comes next.
            autoFocus
            autoCorrect={false}
            autoCapitalize="words"
            returnKeyType="search"
            onSubmitEditing={() => found[0] && props.onPick([found[0].lon, found[0].lat])}
            placeholder="Town or city"
            placeholderTextColor={t.muted}
            accessibilityLabel="Town or city"
            style={{ flex: 1, minWidth: 0, color: t.text, fontSize: 18, paddingVertical: 12 }}
          />
        </View>
      </View>
      <ScrollView
        bounces={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40 }}
      >
        {found.map((town) => (
          <Pressable
            key={`${town.name}${town.state}${town.lon}`}
            onPress={() => props.onPick([town.lon, town.lat])}
            accessibilityRole="button"
            style={({ pressed }) => [
              s.town,
              { borderBottomColor: t.border },
              pressed && { opacity: 0.6 },
            ]}
          >
            <Text style={{ color: t.text, fontSize: 18, fontWeight: '700', lineHeight: 24 }}>
              {`${town.name}, ${town.state}`}
            </Text>
          </Pressable>
        ))}
        {!found.length && (
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 25, paddingTop: 8 }}>
            {typed.trim().length < 2
              ? 'Type any town or city in the US. For anywhere else, go back and move the map there.'
              : 'No US town by that name. Check the spelling, or go back and move the map there.'}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const shadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.16,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 4,
};

const s = StyleSheet.create({
  cover: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  top: { position: 'absolute', gap: 10, alignItems: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  round: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  search: {
    flex: 1,
    minHeight: 50,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    ...shadow,
  },
  hint: {
    backgroundColor: 'rgba(11,26,21,0.82)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  frame: { position: 'absolute', borderWidth: 2, borderColor: '#FFFFFF', borderRadius: 6 },
  corner: { position: 'absolute', width: 30, height: 30, borderColor: '#FFFFFF', borderRadius: 7 },
  credit: {
    position: 'absolute',
    color: '#1B2B25',
    backgroundColor: 'rgba(255,255,255,0.78)',
    fontSize: 12,
    lineHeight: 16,
    paddingHorizontal: 5,
    borderRadius: 4,
    overflow: 'hidden',
  },
  panel: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -26,
    paddingHorizontal: 18,
    paddingTop: 18,
    gap: 16,
    ...shadow,
  },
  gets: { flexDirection: 'row', gap: 10 },
  town: {
    minHeight: 58,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
