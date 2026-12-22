import {
  Camera,
  CameraRef,
  GeoJSONSource,
  GeoJSONSourceRef,
  Images,
  Layer,
  Map,
  NetworkManager,
  UserLocation,
} from '@maplibre/maplibre-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { trackUse } from '../../lib/analytics';
import { canLocateQuietly, locate } from '../../lib/locate';
import { BLANK_STYLE, Bounds, MAP_STYLE, outlineOf, outsideOf } from '../../lib/map-areas';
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
  placesInBox,
} from '../../lib/places-db';
import { useTheme } from '../../lib/theme';
import { useBook } from '../Book';
import { AppIcon, Button, Text } from '../ui';
import { closestFirst, labelArea, middleOf } from '../../lib/area-names';
import { MapSwitcher } from './MapSwitcher';
import { PlaceFilterSheet } from './PlaceFilters';
import { PlaceLayers } from './PlaceLayers';
import { WalkPanel } from './WalkPanel';
import { WalkRoute } from '../../lib/walk-graph';
import { useWalkState, useWarmWalk, walkRoute } from '../../lib/walk-routes';
import { addWalking } from './WalkLine';

type LonLat = [number, number];
const inside = (b: Bounds, [lon, lat]: LonLat) =>
  lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3];
const STRIPES = require('../../../assets/map/stripes.png'); // eslint-disable-line @typescript-eslint/no-require-imports

/** Round a box out to whole steps, so small moves of the map give the same box. */
const snapBox = (b: number[], step: number) => [
  Math.floor(b[0] / step) * step - step,
  Math.floor(b[1] / step) * step - step,
  Math.ceil(b[2] / step) * step + step,
  Math.ceil(b[3] / step) * step + step,
];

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

  // Which pins to hand the map. A saved map can't be moved outside its area, so that's
  // all it ever needs: worked out once. Elsewhere, what's on screen plus a margin, rounded
  // so that panning a little doesn't rebuild anything. (It used to send every place in the
  // state, 10,000+ around a big city, each time the map stopped moving.)
  const wide = view[2] - view[0] > 12 || view[3] - view[1] > 8;
  const boxKey = area
    ? area.bounds.join(',')
    : snapBox(wide ? boxAround(center, 200) : view, wide ? 2 : 0.5).join(',');
  const inView = useMemo(
    () => placesInBox(boxKey.split(',').map(Number)).filter((p) => shown.includes(p.kind)),
    [boxKey, shown],
  );
  const places = useMemo(
    () => (picked && !inView.some((p) => p.id === picked.id) ? [...inView, picked] : inView),
    [inView, picked],
  );

  // Near the edge of a saved map, part of the screen shows ground that isn't saved.
  const pastEdge =
    !!area &&
    (view[0] < area.bounds[0] - (view[2] - view[0]) * 0.08 ||
      view[2] > area.bounds[2] + (view[2] - view[0]) * 0.08 ||
      view[1] < area.bounds[1] - (view[3] - view[1]) * 0.08 ||
      view[3] > area.bounds[3] + (view[3] - view[1]) * 0.08);
  const [panelHeight, setPanelHeight] = useState(0);
  // Open like a book, a walking route gets the right page to itself and the map keeps the left.
  const book = useBook();
  const { width: screenW } = useWindowDimensions();
  // The closest saved map, offered when you're looking at somewhere that isn't saved.
  const closestSaved = plain ? closestFirst(saved, center)[0] : undefined;
  const here = plain ? labelArea(boxAround(center, 4) as Bounds) : undefined;
  const saveHere = () =>
    router.replace({
      pathname: '/map-download',
      params: { lon: center[0], lat: center[1], then: 'view' },
    });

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
    if (p && plan) {
      const spot: Spot = { at: [p.lon, p.lat], name: p.name || kindOf(p.kind)?.one || 'the place' };
      if (plan.step === 'from') setStart({ ...spot, name: `from ${spot.name}` });
      else setEnd(spot);
      return;
    }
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
  // Planning a route: first where you start, then where you're going. Each is picked by
  // moving the map under a pin (or tapping a place), since GPS may not work.
  type Spot = { at: LonLat; name: string };
  const [plan, setPlan] = useState<{ step: 'from' | 'to'; from?: Spot; to?: Spot } | null>(null);
  const [finding, setFinding] = useState(false);
  // A different place picked: the old route no longer applies.
  useEffect(() => setRoute(null), [picked?.id]);

  const onSide = book && !!route && !plan;
  const fitTo = (line: LonLat[]) => {
    const xs = line.map((c) => c[0]);
    const ys = line.map((c) => c[1]);
    camera.current?.fitBounds(
      [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
      // Beside the steps page the map is narrow: more room at the sides keeps the place's
      // name on screen.
      {
        padding: { top: 140, right: onSide ? 70 : 40, bottom: 60, left: onSide ? 70 : 40 },
        duration: 900,
      },
    );
  };
  // Show the whole route once it is found. Open like a book the map first shrinks to the left
  // page, so the fit waits for that: fitted to the full screen, both ends fell off the page.
  useEffect(() => {
    if (!route) return;
    const id = setTimeout(() => fitTo(route.route.line), onSide ? 350 : 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, onSide]);

  const findWay = async (from: Spot, to: Spot) => {
    if (!area) return;
    setFinding(true);
    await new Promise((r) => setTimeout(r, 20)); // let "Finding a route" show
    const res = walkRoute(area.id, from.at, to.at);
    setFinding(false);
    trackUse('walk_route', { result: res.ok ? 'ok' : res.why });
    if (!res.ok) {
      Alert.alert(
        'No walking route',
        res.why === 'outside'
          ? 'Walking directions cover the middle part of this map, and this trip goes outside it.'
          : res.why === 'no-path'
            ? 'We couldn’t find mapped streets or paths joining these two spots. Try moving a pin onto a street.'
            : 'This map’s walking directions aren’t saved yet.',
      );
      return;
    }
    setPlan(null);
    setRoute({ route: res.route, to: to.name, words: from.name });
  };

  /** Start planning, maybe with the destination already known. */
  const startPlan = (dest?: Place) => {
    if (!area) return;
    if (walk.state !== 'ready') {
      if (walk.state === 'building')
        Alert.alert('Almost ready', 'Walking directions for this map are still saving.');
      else
        Alert.alert(
          'Add walking directions?',
          'This saves the streets and footpaths of this map so you can get walking directions with no internet. It needs internet once, and takes a minute or two.',
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Add them', onPress: () => addWalking(area) },
          ],
        );
      return;
    }
    setRoute(null);
    setPlan({
      step: 'from',
      to: dest
        ? { at: [dest.lon, dest.lat], name: dest.name || kindOf(dest.kind)?.one || 'the place' }
        : undefined,
    });
  };

  const setStart = (spot: Spot) => {
    if (!plan) return;
    if (plan.to) findWay(spot, plan.to);
    else {
      setPlan({ step: 'to', from: spot });
    }
  };
  const setEnd = (spot: Spot) => plan?.from && findWay(plan.from, spot);

  const startFromGps = async () => {
    setFinding(true);
    const fix = me ? { lon: me[0], lat: me[1] } : await locate(8000);
    setFinding(false);
    if (!fix || !area || !inside(area.bounds, [fix.lon, fix.lat])) {
      Alert.alert(
        fix ? 'You’re outside this map' : 'Couldn’t find you',
        'No problem: move the map so the pin sits on where you are, then tap “Start here”.',
      );
      return;
    }
    setMe([fix.lon, fix.lat]);
    setStart({ at: [fix.lon, fix.lat], name: 'from you' });
  };

  const k = picked ? kindOf(picked.kind) : undefined;
  const from: LonLat = me ?? pickedFrom;
  const fromWords = me ? 'from you' : (params.fromWords ?? 'from the middle of the map');
  const shownLabels = KINDS.filter((x) => shown.includes(x.id)).map((x) => x.label);

  const side = onSide;
  const sideW = side ? Math.round(screenW / 2) : 0;
  return (
    <View style={{ flex: 1, backgroundColor: t.solid, flexDirection: side ? 'row' : 'column' }}>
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
          <Images images={{ stripes: STRIPES }} />
          {/* Striped wherever nothing is saved: all of the plain map, or past a map's edge. */}
          <GeoJSONSource id="not-saved" data={outsideOf(area?.bounds)}>
            <Layer
              id="not-saved-fill"
              type="fill"
              paint={{ 'fill-pattern': 'stripes', 'fill-opacity': plain ? 1 : 0.94 }}
            />
          </GeoJSONSource>
          {area && (
            <GeoJSONSource id="area-edge" data={outlineOf(area.bounds)}>
              <Layer
                id="area-edge-line"
                type="line"
                paint={{ 'line-color': '#1F7A55', 'line-width': 4 }}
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
          {(plan?.from || route) && (
            <GeoJSONSource
              id="walk-start"
              data={{
                type: 'Feature',
                properties: {},
                geometry: {
                  type: 'Point',
                  coordinates: plan?.from ? plan.from.at : route!.route.line[0],
                },
              }}
            >
              <Layer
                id="walk-start-dot"
                type="circle"
                paint={{
                  'circle-radius': 9,
                  'circle-color': '#1F7A55',
                  'circle-stroke-color': '#FFFFFF',
                  'circle-stroke-width': 3,
                }}
              />
            </GeoJSONSource>
          )}
          {me && <UserLocation />}
        </Map>
        {plan && (
          // The pin you move the map under. Its tip sits exactly on the middle of the map.
          <View pointerEvents="none" style={s.centerPin}>
            <AppIcon
              name="map-marker"
              size={48}
              color={plan.step === 'from' ? '#1F7A55' : '#D32F2F'}
            />
          </View>
        )}
      </View>

      {/* Top: back, what this map is, filters and find me */}
      <View
        style={[
          s.top,
          {
            top: insets.top + 8,
            left: 12 + insets.left,
            right: side ? sideW + 12 : 12 + insets.right,
          },
        ]}
      >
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
              {label ? label.title : (here?.title ?? 'Emergency places')}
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
              {area ? 'Saved · works with no signal' : 'Not saved · places only'}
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
          {area && (
            <Pressable
              onPress={() => startPlan()}
              accessibilityRole="button"
              accessibilityLabel="Walking directions"
              style={[s.round, { backgroundColor: t.accent }]}
            >
              <AppIcon name="directions" size={26} color={t.accentText} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Somewhere with nothing saved: say so in the middle of the screen, not in small print. */}
      {plain && !picked && (
        <View
          pointerEvents="none"
          style={[s.noMap, { top: insets.top + 150, backgroundColor: t.sheet }]}
        >
          <AppIcon name="cloud-off" size={36} color={t.warn} />
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800', textAlign: 'center' }}>
            No street map saved here
          </Text>
          <Text style={{ color: t.text, fontSize: 15, textAlign: 'center' }}>
            Only the emergency places show
          </Text>
        </View>
      )}

      {/* At the edge of a saved map: the striped part isn't saved, and won't show offline. */}
      {pastEdge && !plan && !route && !picked && panelHeight > 0 && (
        <View
          pointerEvents="none"
          style={[s.edge, { bottom: panelHeight + 10, backgroundColor: t.sheet }]}
        >
          <View style={[s.edgeIcon, { backgroundColor: '#FCEFC9' }]}>
            <AppIcon name="alert-circle" size={24} color="#8A5300" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }} numberOfLines={1}>
              Edge of your {label?.title} map
            </Text>
            <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>
              The striped part isn’t saved, so it won’t show offline.
            </Text>
          </View>
        </View>
      )}

      {/* Bottom: the picked place, or what's shown and how to change it */}
      <View
        onLayout={(e) => setPanelHeight(e.nativeEvent.layout.height)}
        style={[
          s.panel,
          { backgroundColor: t.sheet, paddingBottom: insets.bottom + 12 },
          side && {
            width: sideW,
            marginTop: 0,
            borderTopLeftRadius: 0,
            borderTopRightRadius: 0,
            paddingTop: Math.max(insets.top, 18) + 8,
            paddingLeft: 24,
            paddingRight: 16 + insets.right,
          },
        ]}
      >
        {plan ? (
          <>
            <View style={s.cardHead}>
              <View
                style={[s.pin, { backgroundColor: plan.step === 'from' ? '#1F7A55' : '#D32F2F' }]}
              >
                <AppIcon
                  name={plan.step === 'from' ? 'walk' : 'flag-checkered'}
                  size={22}
                  color="#FFFFFF"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontSize: 19, fontWeight: '800' }}>
                  {plan.step === 'from' ? 'Where are you starting?' : 'Where are you going?'}
                </Text>
                {plan.to && (
                  <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={1}>
                    To {plan.to.name}
                  </Text>
                )}
              </View>
              <Pressable
                onPress={() => setPlan(null)}
                hitSlop={10}
                accessibilityLabel="Cancel directions"
                style={[s.close, { backgroundColor: t.soft }]}
              >
                <AppIcon name="close" size={20} color={t.text} />
              </Pressable>
            </View>
            <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
              {plan.step === 'from'
                ? 'Move the map so the green pin sits on your starting spot, or use GPS.'
                : 'Move the map so the red pin sits on where you’re going, or tap a place.'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {plan.step === 'from' ? (
                <Button
                  label="Use my GPS"
                  kind="secondary"
                  disabled={finding}
                  onPress={startFromGps}
                  style={{ flex: 1 }}
                />
              ) : (
                <Button
                  label="Back"
                  kind="secondary"
                  onPress={() => setPlan({ step: 'from' })}
                  style={{ flex: 1 }}
                />
              )}
              <Button
                label={finding ? 'Finding…' : plan.step === 'from' ? 'Start here' : 'Go here'}
                disabled={finding}
                onPress={() =>
                  plan.step === 'from'
                    ? setStart({ at: center, name: 'from the spot you picked' })
                    : setEnd({ at: center, name: 'the spot you picked' })
                }
                style={{ flex: 1 }}
              />
            </View>
          </>
        ) : route ? (
          <WalkPanel
            route={route.route}
            to={route.to}
            fromWords={route.words}
            onClose={() => setRoute(null)}
            page={side}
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
              ) : (
                <Button
                  label={
                    walk.state === 'building' ? `Saving directions ${walk.percent}%` : 'Walk there'
                  }
                  disabled={walk.state === 'building'}
                  onPress={() => startPlan(picked)}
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
              <>
                <View style={s.cardHead}>
                  <View style={[s.notSavedIcon, { backgroundColor: '#FBE3DC' }]}>
                    <AppIcon name="cloud-off" size={28} color="#B3311F" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontSize: 21, fontWeight: '800' }}>
                      This area isn’t saved
                    </Text>
                    <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
                      You’ll see hospitals and shelters, but no streets. Save it while you have
                      internet, so it works with no signal.
                    </Text>
                  </View>
                </View>
                <Button label="Pick this area to save" icon="map-search" onPress={saveHere} />
                {closestSaved && (
                  <Pressable
                    onPress={() =>
                      router.replace({ pathname: '/map-view', params: { area: closestSaved.id } })
                    }
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      s.showing,
                      { backgroundColor: t.soft },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <AppIcon name="offline-pin" size={22} color={t.accent} />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{ color: t.text, fontSize: 16, fontWeight: '800' }}
                        numberOfLines={1}
                      >
                        Open your {labelArea(closestSaved.bounds, closestSaved.name).title} map
                      </Text>
                      <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={1}>
                        {formatMiles(milesBetween(center, middleOf(closestSaved.bounds)))}{' '}
                        {directionTo(center, middleOf(closestSaved.bounds))} · saved
                      </Text>
                    </View>
                    <AppIcon name="chevron-right" size={24} color={t.accent} />
                  </Pressable>
                )}
              </>
            )}
            {!plain && (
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
            )}
            {pastEdge && (
              <Pressable
                onPress={saveHere}
                accessibilityRole="button"
                style={({ pressed }) => [
                  s.showing,
                  { backgroundColor: t.soft },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <AppIcon name="map-search" size={22} color={t.accent} />
                <Text style={{ color: t.text, fontSize: 16, fontWeight: '800', flex: 1 }}>
                  Add the area past the edge
                </Text>
                <AppIcon name="chevron-right" size={24} color={t.accent} />
              </Pressable>
            )}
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
  centerPin: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -46,
    marginLeft: -24,
  },
  noMap: {
    position: 'absolute',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 20,
    ...shadow,
  },
  edge: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    zIndex: 0,
    ...shadow,
  },
  edgeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notSavedIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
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
