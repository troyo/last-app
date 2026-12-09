import {
  Camera,
  CameraRef,
  GeoJSONSource,
  GeoJSONSourceRef,
  Layer,
  Map,
  NetworkManager,
  UserLocation,
} from '@maplibre/maplibre-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { canLocateQuietly, locate } from '../../lib/locate';
import { BLANK_STYLE, Bounds, MAP_STYLE, outlineOf } from '../../lib/map-areas';
import { useShownKinds } from '../../lib/map-prefs';
import { Area, getAreas, useAreas } from '../../lib/offline-maps';
import {
  boxAround,
  directionTo,
  formatMiles,
  kindOf,
  KINDS,
  milesBetween,
  nearest,
  Place,
  PlaceKind,
  placeById,
  placesNear,
} from '../../lib/places-db';
import { useTheme } from '../../lib/theme';
import { AppIcon, Button, Text } from '../ui';
import { labelArea } from '../../lib/area-names';
import { areaLine, MapSwitcher } from './MapSwitcher';
import { PlaceFilterSheet } from './PlaceFilters';
import { PlaceLayers } from './PlaceLayers';
import { WalkPanel } from './WalkPanel';
import { WalkRoute } from '../../lib/walk-graph';
import { useWalkState, useWarmWalk, walkRoute } from '../../lib/walk-routes';
import { addWalking } from './WalkLine';

type LonLat = [number, number];
const inside = (b: Bounds, [lon, lat]: LonLat) =>
  lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3];

// Opening a map with no internet. Either a downloaded area (its streets, and nothing
// outside it), or, for a place outside every downloaded area, the emergency pins on a
// plain background with a clear "streets aren't downloaded here" note. This screen never
// loads a live map.
export function AreaMap() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    area?: string;
    lon?: string;
    lat?: string;
    kind?: string;
    fromLon?: string;
    fromLat?: string;
    fromWords?: string;
  }>();
  const camera = useRef<CameraRef>(null);
  const others = useRef<GeoJSONSourceRef>(null);
  const hospitalsRef = useRef<GeoJSONSourceRef>(null);
  const { areas } = useAreas(); // keeps the list fresh
  const saved = areas.filter((a) => a.state === 'done');
  const [switchOpen, setSwitchOpen] = useState(false);

  const point: LonLat | null =
    params.lon && params.lat ? [Number(params.lon), Number(params.lat)] : null;
  // Which downloaded area to show: the one asked for, or the one this place is in.
  const area: Area | undefined = useMemo(() => {
    const done = getAreas().filter((a) => a.state === 'done');
    if (params.area) return done.find((a) => a.id === params.area);
    return point ? done.find((a) => inside(a.bounds, point)) : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.area, params.lon, params.lat]);
  const plain = !area;
  const label = area ? labelArea(area.bounds, area.name) : undefined;

  const startCenter: LonLat =
    point ??
    (area
      ? [(area.bounds[0] + area.bounds[2]) / 2, (area.bounds[1] + area.bounds[3]) / 2]
      : [-96, 38.5]);
  const [center, setCenter] = useState<LonLat>(startCenter);
  const [view, setView] = useState<number[]>(boxAround(startCenter, 30));
  const [me, setMe] = useState<LonLat | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const shown = useShownKinds();

  // The place whose card is open; opening from "Nearest" starts with that place picked.
  const [picked, setPicked] = useState<Place | null>(() => {
    if (!point || !params.kind) return null;
    return nearest(point, params.kind as PlaceKind, 1, 2)[0] ?? null;
  });
  // Where distances are measured from until GPS finds you: what the Maps page used.
  const [pickedFrom, setPickedFrom] = useState<LonLat>(
    params.fromLon && params.fromLat
      ? [Number(params.fromLon), Number(params.fromLat)]
      : startCenter,
  );

  // A downloaded map must never quietly fetch more over the internet (Android can switch
  // the map's network off; on iPhone the map simply can't be moved outside the area).
  useEffect(() => {
    if (Platform.OS !== 'android' || plain) return;
    NetworkManager.setConnected(false);
    return () => NetworkManager.setConnected(true);
  }, [plain]);

  useEffect(() => {
    if (canLocateQuietly()) locate().then((fix) => fix && setMe([fix.lon, fix.lat]));
  }, []);

  const goToMe = async () => {
    const fix = await locate();
    if (!fix) {
      Alert.alert(
        'Couldn’t find you',
        'Step outside for a clear view of the sky, and check that Last App may use your location in Settings.',
      );
      return;
    }
    const here: LonLat = [fix.lon, fix.lat];
    setMe(here);
    if (area && !inside(area.bounds, here)) {
      Alert.alert(
        'You’re outside this map',
        `Where you are isn’t inside your “${label?.title}” map. Tap the map’s name at the top to switch to another one.`,
      );
      return;
    }
    camera.current?.flyTo({ center: here, zoom: 13, duration: 900 });
  };

  // Places for what's on screen, but never the whole country at once.
  const wide = view[2] - view[0] > 12 || view[3] - view[1] > 8;
  const box = wide ? boxAround(center, 250) : view;
  const places = useMemo(() => {
    const all = placesNear(box).filter((p) => shown.includes(p.kind));
    return picked && !all.some((p) => p.id === picked.id) ? [...all, picked] : all;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box.join(','), shown, picked]);

  const onPlacePress = async (
    e: { nativeEvent: { features: GeoJSON.Feature[] } },
    source: RefObject<GeoJSONSourceRef | null>,
  ) => {
    const f = e.nativeEvent.features?.[0];
    if (!f) return;
    const props = (f.properties ?? {}) as Record<string, unknown>;
    if (props.cluster) {
      const coords = (f.geometry as GeoJSON.Point).coordinates as LonLat;
      const zoom = await source.current
        ?.getClusterExpansionZoom(Number(props.cluster_id))
        .catch(() => undefined);
      camera.current?.flyTo({
        center: coords,
        zoom: (zoom ?? 12) + 0.5,
        duration: 700,
      });
      return;
    }
    const p = placeById(Number(props.id));
    if (p) {
      if (!picked && !params.fromLon) setPickedFrom(center);
      setPicked(p);
    }
  };

  const focus = (p: Place, zoom = 15) => {
    setPicked(p);
    camera.current?.flyTo({ center: [p.lon, p.lat], zoom, duration: 900 });
  };

  // Walking directions inside a downloaded map, worked out on the phone.
  const walk = useWalkState(area?.id);
  useWarmWalk(area?.id, walk.state === 'ready');
  const [route, setRoute] = useState<{ route: WalkRoute; to: string; words: string } | null>(null);
  const [finding, setFinding] = useState(false);
  // A different place picked: the old route no longer applies.
  useEffect(() => setRoute(null), [picked?.id]);

  const walkThere = async (p: Place) => {
    if (!area) return;
    setFinding(true);
    // Start from you if we can find you inside this map; otherwise from where distances
    // are measured now.
    let start: LonLat = from;
    let words = fromWords;
    const fix = me ? { lon: me[0], lat: me[1] } : await locate(8000);
    if (fix && inside(area.bounds, [fix.lon, fix.lat])) {
      start = [fix.lon, fix.lat];
      setMe(start);
      words = 'from you';
    }
    await new Promise((r) => setTimeout(r, 20)); // let "Finding a route" show
    const res = walkRoute(area.id, start, [p.lon, p.lat]);
    setFinding(false);
    if (!res.ok) {
      Alert.alert(
        'No walking route',
        res.why === 'outside'
          ? 'Walking routes cover the middle part of this map, and this trip goes outside it.'
          : res.why === 'no-path'
            ? 'We couldn’t find mapped streets or paths joining these two places.'
            : 'This map’s walking routes aren’t saved yet.',
      );
      return;
    }
    const name = p.name || kindOf(p.kind)?.one || 'the place';
    setRoute({ route: res.route, to: name, words });
    const xs = res.route.line.map((c) => c[0]);
    const ys = res.route.line.map((c) => c[1]);
    camera.current?.fitBounds(
      [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
      {
        padding: { top: 140, right: 40, bottom: 60, left: 40 },
        duration: 900,
      },
    );
  };

  const k = picked ? kindOf(picked.kind) : undefined;
  const from: LonLat = me ?? pickedFrom;
  const fromWords = me ? 'from you' : (params.fromWords ?? 'from the middle of the map');
  const shownLabels = KINDS.filter((x) => shown.includes(x.id)).map((x) => x.label);

  return (
    <View style={{ flex: 1, backgroundColor: t.solid }}>
      <View style={{ flex: 1 }}>
        <Map
          style={{ flex: 1 }}
          mapStyle={plain ? BLANK_STYLE : MAP_STYLE}
          logo={false}
          attribution={false}
          compass
          onRegionDidChange={(e: { nativeEvent: { center: number[]; bounds: number[] } }) => {
            const { center: c, bounds: b } = e.nativeEvent;
            if (c) setCenter([c[0], c[1]]);
            if (b) setView([b[0], b[1], b[2], b[3]]);
          }}
        >
          <Camera
            ref={camera}
            initialViewState={
              point
                ? { center: point, zoom: 14 }
                : area
                  ? {
                      bounds: area.bounds,
                      padding: { top: 120, right: 20, bottom: 40, left: 20 },
                    }
                  : { center: startCenter, zoom: 4 }
            }
            // Stay inside the downloaded area, and no closer than its detail allows.
            maxBounds={area?.bounds}
            maxZoom={area ? Math.min(area.maxZoom + 2.5, 17) : 16}
          />
          {area && (
            <GeoJSONSource id="area-edge" data={outlineOf(area.bounds)}>
              <Layer
                id="area-edge-line"
                type="line"
                paint={{ 'line-color': '#1F7A55', 'line-width': 3 }}
              />
            </GeoJSONSource>
          )}
          {route && (
            <GeoJSONSource
              id="walk-route"
              data={{
                type: 'Feature',
                properties: {},
                geometry: { type: 'LineString', coordinates: route.route.line },
              }}
            >
              <Layer
                id="walk-route-edge"
                type="line"
                layout={{ 'line-cap': 'round', 'line-join': 'round' }}
                paint={{ 'line-color': '#FFFFFF', 'line-width': 10 }}
              />
              <Layer
                id="walk-route-line"
                type="line"
                layout={{ 'line-cap': 'round', 'line-join': 'round' }}
                paint={{ 'line-color': '#1A73E8', 'line-width': 6 }}
              />
            </GeoJSONSource>
          )}
          <PlaceLayers
            places={places}
            picked={picked}
            labels={!plain}
            othersRef={others}
            hospitalsRef={hospitalsRef}
            onPress={onPlacePress}
          />
          {me && <UserLocation />}
        </Map>
      </View>

      {/* Top: back, what this map is, filters and find me */}
      <View style={[s.top, { top: insets.top + 8 }]}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back to Maps"
          style={[s.round, { backgroundColor: t.sheet }]}
        >
          <AppIcon name="arrow-left" size={24} color={t.text} />
        </Pressable>
        <Pressable
          onPress={saved.length ? () => setSwitchOpen(true) : undefined}
          accessibilityRole={saved.length ? 'button' : undefined}
          accessibilityHint={saved.length ? 'Switch to another downloaded map' : undefined}
          style={({ pressed }) => [
            s.title,
            { backgroundColor: t.sheet },
            pressed && { opacity: 0.85 },
          ]}
        >
          <View style={s.badge}>
            <Text
              style={{
                color: t.text,
                fontSize: 17,
                fontWeight: '800',
                flexShrink: 1,
              }}
              numberOfLines={1}
            >
              {label ? label.title : 'Emergency places'}
            </Text>
            {saved.length > (area ? 1 : 0) && (
              <AppIcon name="chevron-down" size={22} color={t.accent} />
            )}
          </View>
          <View style={s.badge}>
            <AppIcon
              name={area ? 'offline-pin' : 'cloud-off'}
              size={17}
              color={area ? t.good : t.warn}
            />
            <Text
              style={{
                color: area ? t.good : t.warn,
                fontSize: 15,
                fontWeight: '700',
                flexShrink: 1,
              }}
              numberOfLines={1}
            >
              {area ? areaLine(area) : 'Streets not downloaded here'}
            </Text>
          </View>
        </Pressable>
        <View style={{ gap: 8 }}>
          <Pressable
            onPress={() => setFiltersOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Choose what the map shows"
            style={[s.round, { backgroundColor: t.sheet }]}
          >
            <AppIcon name="tune" size={24} color={t.accent} />
          </Pressable>
          <Pressable
            onPress={goToMe}
            accessibilityRole="button"
            accessibilityLabel="Show where I am"
            style={[s.round, { backgroundColor: t.sheet }]}
          >
            <AppIcon name="crosshairs-gps" size={24} color={t.accent} />
          </Pressable>
        </View>
      </View>

      {/* Bottom: the picked place, or what's shown and how to change it */}
      <View style={[s.panel, { backgroundColor: t.sheet, paddingBottom: insets.bottom + 12 }]}>
        {route ? (
          <WalkPanel
            route={route.route}
            to={route.to}
            fromWords={route.words}
            onClose={() => setRoute(null)}
          />
        ) : picked && k ? (
          <>
            <View style={s.cardHead}>
              <View style={[s.pin, { backgroundColor: k.color }]}>
                <AppIcon name={k.icon} size={22} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontSize: 19, fontWeight: '800' }} numberOfLines={2}>
                  {picked.name || k.one}
                </Text>
                <Text style={{ color: t.text, fontSize: 15 }}>{k.one}</Text>
              </View>
              <Pressable
                onPress={() => setPicked(null)}
                hitSlop={10}
                accessibilityLabel="Close"
                style={[s.close, { backgroundColor: t.soft }]}
              >
                <AppIcon name="close" size={20} color={t.text} />
              </Pressable>
            </View>
            <View style={[s.direction, { backgroundColor: t.soft }]}>
              <AppIcon name="map-marker-path" size={22} color={t.accent} />
              <Text
                style={{
                  color: t.text,
                  fontSize: 17,
                  fontWeight: '700',
                  flex: 1,
                }}
              >
                {formatMiles(milesBetween(from, [picked.lon, picked.lat]))}{' '}
                {directionTo(from, [picked.lon, picked.lat])}{' '}
                <Text style={{ color: t.text, fontSize: 15, fontWeight: '400' }}>
                  {fromWords}, as the crow flies
                </Text>
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {!area ? (
                <Button
                  label="Zoom in"
                  kind="secondary"
                  onPress={() => focus(picked, 16)}
                  style={{ flex: 1 }}
                />
              ) : walk.state === 'ready' ? (
                <Button
                  label={finding ? 'Finding a route…' : 'Walk there'}
                  disabled={finding}
                  onPress={() => walkThere(picked)}
                  style={{ flex: 1 }}
                />
              ) : walk.state === 'building' ? (
                <Button
                  label={`Saving directions ${walk.percent}%`}
                  disabled
                  onPress={() => {}}
                  style={{ flex: 1 }}
                />
              ) : (
                <Button
                  label="Add walking directions"
                  onPress={() =>
                    Alert.alert(
                      'Add walking directions?',
                      'This saves the streets and footpaths of this map so you can get walking directions with no internet. It needs internet once, and takes a minute or two.',
                      [
                        { text: 'Not now', style: 'cancel' },
                        { text: 'Get them', onPress: () => addWalking(area) },
                      ],
                    )
                  }
                  style={{ flex: 1 }}
                />
              )}
              <Button
                label="Next closest"
                kind={area ? 'secondary' : 'primary'}
                onPress={() => {
                  const list = nearest(from, picked.kind, 6);
                  const at = list.findIndex((p) => p.id === picked.id);
                  const next = list[at + 1] ?? list[0];
                  if (next) focus(next, 14);
                }}
                style={{ flex: 1 }}
              />
            </View>
            <Text style={{ color: t.muted, fontSize: 13, lineHeight: 18 }}>
              From OpenStreetMap, so it may be out of date. Roads can be blocked: check the route
              before you go.
            </Text>
          </>
        ) : (
          <>
            {plain && (
              <View style={{ gap: 8 }}>
                <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
                  The pins are real places, but you haven’t downloaded the streets around here.
                </Text>
                <Button
                  label="Download this area"
                  onPress={() =>
                    router.replace({
                      pathname: '/map-download',
                      params: { lon: center[0], lat: center[1] },
                    })
                  }
                />
              </View>
            )}
            <Pressable
              onPress={() => setFiltersOpen(true)}
              accessibilityRole="button"
              style={({ pressed }) => [
                s.showing,
                { backgroundColor: t.soft },
                pressed && { opacity: 0.8 },
              ]}
            >
              <AppIcon name="tune" size={22} color={t.accent} />
              <Text style={{ color: t.text, fontSize: 15, flex: 1 }} numberOfLines={2}>
                <Text style={{ color: t.text, fontSize: 15, fontWeight: '800' }}>Showing: </Text>
                {shownLabels.length ? shownLabels.join(', ') : 'nothing'}
              </Text>
              <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>Change</Text>
            </Pressable>
          </>
        )}
      </View>

      <PlaceFilterSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} />
      <MapSwitcher
        open={switchOpen}
        onClose={() => setSwitchOpen(false)}
        areas={saved}
        current={area?.id}
        me={me}
        onPick={(a) => {
          setSwitchOpen(false);
          if (a.id !== area?.id) router.replace({ pathname: '/map-view', params: { area: a.id } });
        }}
      />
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
  title: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    ...shadow,
  },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  panel: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 12,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    marginTop: -22,
    ...shadow,
  },
  showing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pin: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  direction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
  },
});
