import {
  Camera,
  CameraRef,
  GeoJSONSource,
  Layer,
  Map,
  UserLocation,
} from '@maplibre/maplibre-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  StyleSheet,
  Switch,
  TextInput,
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
  planDownload,
} from '../../lib/map-areas';
import { checkMapLimit } from '../../lib/map-limit';
import { downloadArea, getAreas } from '../../lib/offline-maps';
import { walkMegabytes } from '../../lib/walk-routes';
import { findState, getProfile } from '../../lib/place';
import { useTheme } from '../../lib/theme';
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
  const params = useLocalSearchParams<{ lon?: string; lat?: string; then?: string }>();
  const camera = useRef<CameraRef>(null);
  const start = useMemo(() => startCenter(params.lon, params.lat), [params.lon, params.lat]);
  const [center, setCenter] = useState<LonLat>(start.center);
  const [sizeId, setSizeId] = useState<AreaSizeId>('town');
  const [areaName, setAreaName] = useState<string>(AREA_NAMES[0]);
  // "Other" can carry a name of your own: "Mom's", "Cabin".
  const [tag, setTag] = useState('');
  // The panel lifts above the keyboard while that name is typed.
  const [keys, setKeys] = useState(0);
  useEffect(() => {
    const up = Keyboard.addListener('keyboardWillShow', (e) => setKeys(e.endCoordinates.height));
    const down = Keyboard.addListener('keyboardWillHide', () => setKeys(0));
    return () => {
      up.remove();
      down.remove();
    };
  }, []);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);
  const [starting, setStarting] = useState(false);
  // Walking directions are saved with the map, since they need internet to get.
  const [walk, setWalk] = useState(true);
  const [located, setLocated] = useState(false);

  const size = AREA_SIZES.find((s) => s.id === sizeId)!;
  const bounds = useMemo(() => boundsAround(center[0], center[1], size.miles), [center, size]);
  const plan = useMemo(() => planDownload(bounds), [bounds]);
  const place = useMemo(() => labelArea(bounds), [bounds]);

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

  const fit = (b: Bounds, duration = 600) =>
    camera.current?.fitBounds(b, {
      duration,
      padding: { top: insets.top + 90, right: 24, bottom: 24, left: 24 },
    });

  const goToMe = async (quiet = false) => {
    const fix = await locate();
    if (!fix) {
      if (!quiet)
        Alert.alert(
          'Couldn’t find you',
          'Move the map by hand instead. To use your location, allow it for Last App in Settings.',
        );
      return;
    }
    setLocated(true);
    const here: LonLat = [fix.lon, fix.lat];
    setCenter(here);
    fit(boundsAround(here[0], here[1], size.miles), 900);
  };

  useEffect(() => {
    // Start on you if you've already allowed location (and no spot was asked for).
    if (!params.lon && canLocateQuietly()) goToMe(true);
    else setTimeout(() => fit(bounds, 0), 300);
    const timer = setTimeout(() => setReady(true), 15000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const begin = async () => {
    if (starting) return;
    // The last check: the free pack keeps one map (see map-limit.ts).
    if (!checkMapLimit()) return;
    setStarting(true);
    // "Home · Town", and "Home · Town 2" if there is one already.
    const base = `${(areaName === 'Other' && tag.trim()) || areaName} · ${size.label}`;
    const same = getAreas().filter((a) => a.name === base || a.name.startsWith(`${base} `)).length;
    try {
      await downloadArea(bounds, same ? `${base} ${same + 1}` : base, { walk });
      // Came from a map that was missing its streets: go back to that map, not past it.
      if (params.then === 'view' && params.lon && params.lat)
        router.replace({ pathname: '/map-view', params: { lon: params.lon, lat: params.lat } });
      else router.back();
    } catch {
      setStarting(false);
      Alert.alert(
        'Couldn’t start the download',
        'Please check your internet connection and try again.',
      );
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.solid }}>
      <View style={{ flex: 1 }}>
        <Map
          style={{ flex: 1 }}
          mapStyle={MAP_STYLE}
          logo={false}
          attribution={false}
          compass
          onRegionDidChange={(e: { nativeEvent: { center: number[] } }) => {
            const c = e.nativeEvent.center;
            if (c) setCenter([c[0], c[1]]);
          }}
          onDidFinishRenderingMapFully={() => setReady(true)}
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
          <GeoJSONSource id="box" data={outlineOf(bounds)}>
            <Layer id="box-fill" type="fill" paint={{ 'fill-color': BOX, 'fill-opacity': 0.12 }} />
            <Layer
              id="box-line"
              type="line"
              paint={{ 'line-color': BOX, 'line-width': 3, 'line-dasharray': [2, 1.5] }}
            />
          </GeoJSONSource>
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

      {/* Top: back, and what this screen is for */}
      <View style={[s.top, { top: insets.top + 8 }]}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={[s.round, { backgroundColor: t.sheet }]}
        >
          <AppIcon name="arrow-left" size={24} color={t.text} />
        </Pressable>
        <View style={[s.title, { backgroundColor: t.sheet }]}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>Download an area</Text>
          <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={2}>
            Move the map so the blue box covers it.
            {have.features.length ? ' Green = already downloaded.' : ''}
          </Text>
        </View>
        <Pressable
          onPress={() => goToMe()}
          accessibilityRole="button"
          accessibilityLabel="Go to where I am"
          style={[s.round, { backgroundColor: t.sheet }]}
        >
          <AppIcon name="crosshairs-gps" size={24} color={t.accent} />
        </Pressable>
      </View>

      {/* Bottom: name, size, and the download button */}
      <View
        style={[
          s.panel,
          { backgroundColor: t.sheet, paddingBottom: keys ? keys + 12 : insets.bottom + 12 },
        ]}
      >
        <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>What is it?</Text>
        <View style={s.oneRow}>
          {AREA_NAMES.map((n) => {
            const on = n === areaName;
            return (
              <Pressable
                key={n}
                onPress={() => setAreaName(n)}
                style={[s.chip, { backgroundColor: on ? t.accent : t.soft }]}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
              >
                <Text
                  numberOfLines={1}
                  style={{ color: on ? t.accentText : t.text, fontSize: 15, fontWeight: '700' }}
                >
                  {n}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {areaName === 'Other' && (
          <TextInput
            value={tag}
            onChangeText={setTag}
            placeholder="Name it if you like: Mom’s, Cabin"
            placeholderTextColor={t.muted}
            maxLength={18}
            returnKeyType="done"
            accessibilityLabel="Name for this map"
            style={[s.tag, { color: t.text, borderColor: t.border, backgroundColor: t.solid }]}
          />
        )}
        <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>How big?</Text>
        <View style={s.wrapRow}>
          {AREA_SIZES.map((opt) => {
            const on = opt.id === sizeId;
            return (
              <Pressable
                key={opt.id}
                onPress={() => {
                  setSizeId(opt.id);
                  fit(boundsAround(center[0], center[1], opt.miles));
                }}
                style={[s.size, { backgroundColor: on ? t.accent : t.soft }]}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
              >
                <Text
                  style={{ color: on ? t.accentText : t.text, fontSize: 15, fontWeight: '800' }}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {opt.label}
                </Text>
                <Text style={{ color: on ? t.accentText : t.text, fontSize: 15 }}>
                  {opt.miles} mi around
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }} numberOfLines={2}>
          <Text style={{ color: t.text, fontSize: 15, fontWeight: '800' }}>
            {place.covers.length ? 'Covers: ' : 'Around: '}
          </Text>
          {[place.title, ...place.covers].join(', ')}
        </Text>
        <Pressable
          onPress={() => setWalk(!walk)}
          accessibilityRole="switch"
          accessibilityState={{ checked: walk }}
          style={[s.walkRow, { backgroundColor: t.soft }]}
        >
          <AppIcon name="walk" size={26} color={t.accent} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>
              Add walking directions
            </Text>
            <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={2}>
              Step-by-step routes with no internet. Get them now while you’re online.
            </Text>
          </View>
          <Switch
            value={walk}
            onValueChange={setWalk}
            trackColor={{ true: t.accent, false: undefined }}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </Pressable>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
          About {plan.megabytes + (walk ? walkMegabytes(bounds) : 0)} MB · {plan.detail}. Wi-Fi is
          best.
        </Text>
        <Pressable
          onPress={begin}
          disabled={starting || offline}
          accessibilityRole="button"
          style={({ pressed }) => [
            s.cta,
            { backgroundColor: t.accent },
            (pressed || starting || offline) && { opacity: starting || offline ? 0.5 : 0.85 },
          ]}
        >
          {starting ? (
            <ActivityIndicator color={t.accentText} />
          ) : (
            <AppIcon name="download" size={24} color={t.accentText} />
          )}
          <Text
            style={{ color: t.accentText, fontSize: 18, fontWeight: '800', flexShrink: 1 }}
            numberOfLines={1}
          >
            {starting ? 'Starting…' : `Download ${place.title}`}
          </Text>
        </Pressable>
        <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>
          Map data © OpenStreetMap contributors · OpenFreeMap · Town names © GeoNames
        </Text>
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
  walkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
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
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  title: { flex: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9, ...shadow },
  panel: {
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 10,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    marginTop: -22,
    ...shadow,
  },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  // All five names on one line: each chip takes its share of the row.
  oneRow: { flexDirection: 'row', gap: 6 },
  chip: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 18,
  },
  tag: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
  },
  size: { width: '48.5%', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 16 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 56,
    borderRadius: 28,
  },
});
