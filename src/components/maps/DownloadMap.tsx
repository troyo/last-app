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
  Switch,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { labelArea } from '../../lib/area-names';
import { canLocateQuietly, locate } from '../../lib/locate';
import {
  AREA_NAMES,
  AREA_SIZES,
  AreaSizeId,
  Bounds,
  boundsAround,
  MAP_STYLE,
  outlineOf,
  outsideOf,
  planDownload,
} from '../../lib/map-areas';
import { checkMapLimit, pickedMapSaved } from '../../lib/map-limit';
import { downloadArea, getAreas } from '../../lib/offline-maps';
import { walkMegabytes, walkReach } from '../../lib/walk-routes';
import { placesInBox } from '../../lib/places-db';
import { findState, getProfile } from '../../lib/place';
import { useTheme } from '../../lib/theme';
import { Row } from '../blocks';
import { useBook } from '../Book';
import { AppIcon, Button, Text } from '../ui';

type LonLat = [number, number];
const USA: LonLat = [-96, 38.5];
const BOX = '#2B6CB0'; // the area you're choosing: blue, so it never looks like a finished map
const DONE = '#1F7A55'; // areas you already have: green

function startCenter(lon?: string, lat?: string): { center: LonLat; zoom: number } {
  if (lon && lat) return { center: [Number(lon), Number(lat)], zoom: 10 };
  const st = findState(getProfile()?.state);
  return st ? { center: [st.lon, st.lat], zoom: 9 } : { center: USA, zoom: 3 };
}

// Choosing an area to download. This is the only place the app shows a live, online map:
// you move it so the blue box covers what you want, pick a size, and tap Download. The
// download carries on after this screen closes, and shows its progress on the Maps page.
export function DownloadMap() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  // Open like a book: the map on the left page, the choices on the right.
  const side = useBook();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const sideW = side ? Math.round(screenW / 2) : 0;
  const params = useLocalSearchParams<{ lon?: string; lat?: string; then?: string }>();
  const camera = useRef<CameraRef>(null);
  const start = useMemo(() => startCenter(params.lon, params.lat), [params.lon, params.lat]);
  const [center, setCenter] = useState<LonLat>(start.center);
  const [sizeId, setSizeId] = useState<AreaSizeId>('town');
  const [areaName, setAreaName] = useState<string>(AREA_NAMES[0]);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);
  const [starting, setStarting] = useState(false);
  // Walking directions are saved with the map, since they need internet to get.
  const [walk, setWalk] = useState(true);
  const [located, setLocated] = useState(false);
  // With no state set, the map opens on the whole country, so nothing is offered to save until
  // the phone finds you or you zoom in on a place yourself.
  const [chosen, setChosen] = useState(start.center !== USA);
  const [finding, setFinding] = useState(false);

  const size = AREA_SIZES.find((s) => s.id === sizeId)!;
  const bounds = useMemo(() => boundsAround(center[0], center[1], size.miles), [center, size]);
  const plan = useMemo(() => planDownload(bounds), [bounds]);
  const reach = useMemo(() => walkReach(bounds), [bounds]);
  const place = useMemo(() => labelArea(bounds), [bounds]);
  const hospitals = useMemo(
    () => placesInBox(bounds).filter((p) => p.kind === 'hospital').length,
    [bounds],
  );
  const detail =
    plan.maxZoom >= 14 ? 'Every street' : plan.maxZoom >= 13 ? 'Most streets' : 'Main roads';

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

  const lastFit = useRef<Bounds | null>(null);
  const fit = (b: Bounds, duration = 600) => {
    lastFit.current = b;
    camera.current?.fitBounds(b, {
      duration,
      // The panel overlaps the map by 26, so leave that much extra under the box.
      padding: { top: insets.top + 74, right: 24, bottom: 46, left: 24 },
    });
  };

  // The panel below grows once a place is picked, and a Duo folds: both change the map's room.
  // The map underneath takes its new size a moment later, so fit it then.
  const refit = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stopRefit = () => refit.current.forEach(clearTimeout);
  useEffect(() => stopRefit, []);
  const onMapSize = () => {
    stopRefit();
    refit.current = [100, 600].map((ms) =>
      setTimeout(() => {
        if (lastFit.current) fit(lastFit.current, 300);
      }, ms),
    );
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
    setChosen(true);
    const here: LonLat = [fix.lon, fix.lat];
    setCenter(here);
    fit(boundsAround(here[0], here[1], size.miles), 900);
  };

  useEffect(() => {
    // Start on you if you've already allowed location (and no spot was asked for).
    // Frame the box first: finding the phone can take a while, or never happen.
    if (chosen) setTimeout(() => lastFit.current ?? fit(bounds, 0), 300);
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
    if (starting) return;
    // "Home · Town", and "Home · Town 2" if there is one already.
    const base = `${areaName} · ${size.label}`;
    const same = getAreas().filter((a) => a.name === base || a.name.startsWith(`${base} `)).length;
    const name = same ? `${base} ${same + 1}` : base;
    // Free keeps one map. Anyone can pick a place; the limit comes up here, on Save.
    if (!checkMapLimit({ bounds, title: place.title, name, walk })) return;
    setStarting(true);
    try {
      await downloadArea(bounds, name, { walk });
      leave();
    } catch {
      setStarting(false);
      Alert.alert(
        'Couldn’t start the download',
        'Please check your internet connection and try again.',
      );
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.solid, flexDirection: side ? 'row' : 'column' }}>
      <View style={{ flex: 1 }} onLayout={onMapSize}>
        <Map
          style={{ flex: 1 }}
          mapStyle={MAP_STYLE}
          logo={false}
          attribution={false}
          compass
          onRegionDidChange={(e: {
            nativeEvent: { center: number[]; zoom?: number; userInteraction?: boolean };
          }) => {
            const { center: c, zoom, userInteraction } = e.nativeEvent;
            if (c) setCenter([c[0], c[1]]);
            // Moved by hand: leave the map where they put it.
            if (userInteraction) lastFit.current = null;
            if (userInteraction && (zoom ?? 0) >= 7) setChosen(true);
          }}
          // Show the map as soon as it can start drawing, not once every street has loaded
          // (that waited up to 15 seconds).
          onDidFinishLoadingStyle={() => setReady(true)}
          onDidFailLoadingMap={() => {
            setReady(true);
            setOffline(true);
          }}
        >
          <Camera ref={camera} initialViewState={start} />
          <GeoJSONSource id="have" data={have}>
            <Layer
              id="have-fill"
              type="fill"
              paint={{ 'fill-color': DONE, 'fill-opacity': 0.14 }}
            />
            <Layer id="have-line" type="line" paint={{ 'line-color': DONE, 'line-width': 2 }} />
          </GeoJSONSource>
          {chosen && (
            <>
              {/* Dim everything outside the box, so what you'll get stands out. */}
              <GeoJSONSource id="box-outside" data={outsideOf(bounds)}>
                <Layer
                  id="box-dim"
                  type="fill"
                  paint={{ 'fill-color': '#0B1A15', 'fill-opacity': 0.28 }}
                />
              </GeoJSONSource>
              <GeoJSONSource id="box" data={outlineOf(bounds)}>
                <Layer
                  id="box-halo"
                  type="line"
                  paint={{ 'line-color': '#FFFFFF', 'line-width': 7 }}
                />
                <Layer id="box-line" type="line" paint={{ 'line-color': BOX, 'line-width': 4 }} />
              </GeoJSONSource>
            </>
          )}
          {located && <UserLocation />}
        </Map>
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
              You need internet to download a map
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

      {/* Top: back, what this screen is for, and find me */}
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
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={({ pressed }) => [
            s.round,
            { backgroundColor: t.sheet },
            pressed && { opacity: 0.8 },
          ]}
        >
          <AppIcon name="chevron-left" size={30} color={t.text} />
        </Pressable>
        <View accessibilityRole="header" style={[s.title, { backgroundColor: t.sheet }]}>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }} numberOfLines={1}>
            Save a map
          </Text>
        </View>
        <Pressable
          onPress={() => goToMe()}
          disabled={finding}
          accessibilityRole="button"
          accessibilityLabel={finding ? 'Looking for you' : 'Go to where I am'}
          style={({ pressed }) => [
            s.round,
            { backgroundColor: t.sheet },
            pressed && { opacity: 0.8 },
          ]}
        >
          {finding ? (
            <ActivityIndicator color={t.accent} />
          ) : (
            <AppIcon name="crosshairs-gps" size={25} color={t.accent} />
          )}
        </Pressable>
      </View>

      {/* Bottom, or the right page: which place, how big, and save */}
      <View
        style={[
          s.panel,
          { backgroundColor: t.sheet },
          side
            ? {
                width: sideW,
                marginTop: 0,
                borderTopLeftRadius: 0,
                borderTopRightRadius: 0,
                paddingTop: Math.max(insets.top, 18) - 18,
                paddingRight: insets.right,
              }
            : { maxHeight: screenH * 0.62 },
        ]}
      >
        <ScrollView
          contentContainerStyle={[s.inside, { paddingBottom: chosen ? 10 : insets.bottom + 14 }]}
          alwaysBounceVertical={false}
          showsVerticalScrollIndicator={false}
        >
          {chosen ? (
            <>
              <View style={{ gap: 2 }}>
                <Text
                  accessibilityRole="header"
                  style={{ color: t.text, fontSize: 24, fontWeight: '800', lineHeight: 30 }}
                  numberOfLines={2}
                >
                  {place.title}
                </Text>
                <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
                  Drag the map until the blue box covers your area.
                </Text>
              </View>

              <View style={s.sizes} accessibilityRole="radiogroup">
                {AREA_SIZES.map((opt) => {
                  const on = opt.id === sizeId;
                  const ink = on ? t.accentText : t.text;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => {
                        setSizeId(opt.id);
                        fit(boundsAround(center[0], center[1], opt.miles));
                      }}
                      style={[s.size, { backgroundColor: on ? t.accent : t.soft }]}
                      accessibilityRole="radio"
                      accessibilityLabel={`${opt.label}, ${opt.miles} miles around`}
                      accessibilityState={{ checked: on }}
                    >
                      <Text
                        style={{ color: ink, fontSize: 16, fontWeight: '800' }}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {opt.short}
                      </Text>
                      <Text style={{ color: ink, fontSize: 15 }} numberOfLines={1}>
                        {opt.miles} miles
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
                {detail}
                {hospitals
                  ? ` and ${hospitals === 1 ? '1 hospital' : `${hospitals} hospitals`}`
                  : ''}
                . About {plan.megabytes + (walk ? walkMegabytes(bounds) : 0)} MB.
              </Text>

              <View>
                <Row
                  art="walkroute"
                  title="Walking directions"
                  sub={reach ? `Within ${reach} miles of the middle` : 'Work with no signal'}
                  onPress={() => setWalk(!walk)}
                  end={
                    <Switch
                      value={walk}
                      onValueChange={setWalk}
                      trackColor={{ true: t.accent, false: undefined }}
                      accessibilityLabel="Save walking directions too"
                    />
                  }
                />
                <View
                  style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border }}
                >
                  {/* The short name it's saved under: Home, Family, Work... */}
                  <Row
                    art="map"
                    title={areaName}
                    sub="What to call this map"
                    label={`Call it ${areaName}. Change`}
                    onPress={() =>
                      Alert.alert(
                        'What is this place?',
                        'A short name so you can tell your maps apart.',
                        [
                          ...AREA_NAMES.map((n) => ({ text: n, onPress: () => setAreaName(n) })),
                          { text: 'Cancel', style: 'cancel' as const },
                        ],
                      )
                    }
                    end={
                      <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>
                        Change
                      </Text>
                    }
                  />
                </View>
              </View>
            </>
          ) : (
            <>
              <Text
                accessibilityRole="header"
                style={{ color: t.text, fontSize: 24, fontWeight: '800', lineHeight: 30 }}
              >
                Where should this map be?
              </Text>
              <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
                Let your phone find you, or zoom in on your town.
              </Text>
              <Button
                label={finding ? 'Finding you…' : 'Find me'}
                disabled={finding}
                onPress={() => goToMe()}
              />
            </>
          )}
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 20, textAlign: 'center' }}>
            © OpenStreetMap contributors, OpenFreeMap, GeoNames
          </Text>
        </ScrollView>
        {/* Always in sight, however long the choices get. */}
        {chosen && (
          <View style={[s.save, { paddingBottom: insets.bottom + 12 }]}>
            <Button
              label={starting ? 'Starting…' : 'Save this map'}
              disabled={starting || offline}
              onPress={begin}
            />
          </View>
        )}
      </View>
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
  top: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  round: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  title: {
    flexShrink: 1,
    minHeight: 50,
    borderRadius: 25,
    justifyContent: 'center',
    paddingHorizontal: 20,
    ...shadow,
  },
  panel: { borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -26, ...shadow },
  inside: { paddingHorizontal: 18, paddingTop: 18, gap: 12 },
  save: { paddingHorizontal: 18, paddingTop: 4 },
  sizes: { flexDirection: 'row', gap: 8 },
  size: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
});
