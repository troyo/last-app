import {
  Camera,
  CameraRef,
  GeoJSONSource,
  Layer,
  Map,
  NetworkManager,
  UserLocation,
} from '@maplibre/maplibre-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { trackUse } from '../../lib/analytics';
import { closestFirst, labelArea, middleOf } from '../../lib/area-names';
import type { Art } from '../../lib/art';
import { canLocateQuietly, followMe, locate, locationRefused } from '../../lib/locate';
import { BLANK_STYLE, Bounds, MAP_STYLE, outlineOf, outsideOf } from '../../lib/map-areas';
import { Area, getAreas, useAreas } from '../../lib/offline-maps';
import {
  boxAround,
  formatMiles,
  helpAround,
  kindOf,
  milesBetween,
  Nearby,
  nearest,
  Place,
  placeById,
  PlaceKind,
  placeName,
} from '../../lib/places-db';
import { useTheme } from '../../lib/theme';
import { WalkRoute } from '../../lib/walk-graph';
import { useWalkState, useWarmWalk, walkRoute } from '../../lib/walk-routes';
import { Choice, Row, Tiles } from '../blocks';
import { useBook } from '../Book';
import { AppIcon, Button, Text, Tile } from '../ui';
import { MapSwitcher } from './MapSwitcher';
import { MapPictures, PlaceLayers } from './PlaceLayers';
import { addWalking, WalkLine } from './WalkLine';
import { WalkPanel } from './WalkPanel';

type LonLat = [number, number];
type Spot = { at: LonLat; name: string };
const inside = (b: Bounds, [lon, lat]: LonLat) =>
  lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3];

const ART: Record<PlaceKind, Art> = {
  hospital: 'hospital',
  clinic: 'firstaid',
  pharmacy: 'pills',
  fire: 'truck',
  police: 'police',
  shelter: 'shelter',
  water: 'jug',
};
/** What the map opens on: a doctor, someone who can help, and something to drink. */
const FIRST: PlaceKind[] = ['hospital', 'fire', 'water'];
const TILES: PlaceKind[] = ['hospital', 'clinic', 'pharmacy', 'fire', 'police', 'shelter'];

/** A box that holds these spots, never so tight that the streets around them are cut off. */
function boxOf(spots: LonLat[]): Bounds {
  const xs = spots.map((c) => c[0]);
  const ys = spots.map((c) => c[1]);
  const w = Math.min(...xs);
  const e = Math.max(...xs);
  const so = Math.min(...ys);
  const n = Math.max(...ys);
  const least = boxAround([(w + e) / 2, (so + n) / 2], 0.35);
  return [
    Math.min(w, least[0]),
    Math.min(so, least[1]),
    Math.max(e, least[2]),
    Math.max(n, least[3]),
  ];
}

// A straight line is shorter than the streets, and people walk about 3 miles an hour.
function away(p: Nearby): string {
  const far = `${formatMiles(p.miles)} ${p.direction}`;
  const min = Math.max(1, Math.round((p.miles * 1.3 * 60) / 3));
  return p.miles > 3 ? far : `${far}, about ${min} minutes on foot`;
}

// Opening a map with no internet. It answers one question, "where is the closest help?": it opens
// on you with the closest few places named, lists them underneath, and one button walks you there.
// Either a saved area (its streets, and nothing outside it), or, for a place outside every saved
// area, the places on a plain background with a clear note. This screen never loads a live map.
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
  const { areas } = useAreas(); // keeps the list fresh
  const saved = areas.filter((a) => a.state === 'done');
  const [switchOpen, setSwitchOpen] = useState(false);
  // Open like a book: the map on the left page, the list on the right.
  const side = useBook();
  const { width: screenW, height: screenH } = useWindowDimensions();

  const point: LonLat | null =
    params.lon && params.lat ? [Number(params.lon), Number(params.lat)] : null;
  // Which saved area to show: the one asked for, or the one this place is in.
  const area: Area | undefined = useMemo(() => {
    const done = getAreas().filter((a) => a.state === 'done');
    if (params.area) return done.find((a) => a.id === params.area);
    return point ? done.find((a) => inside(a.bounds, point)) : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.area, params.lon, params.lat]);
  const plain = !area;
  const label = area ? labelArea(area.bounds, area.name) : undefined;

  // Where distances start: you once GPS finds you, until then what the last page used, or the
  // middle of the map, and it says which.
  const given: LonLat | null =
    params.fromLon && params.fromLat ? [Number(params.fromLon), Number(params.fromLat)] : null;
  const [me, setMe] = useState<LonLat | null>(params.fromWords === 'from you' ? given : null);
  const meHere = me && (!area || inside(area.bounds, me)) ? me : null;
  const middle: LonLat = area ? middleOf(area.bounds) : (point ?? [-96, 38.5]);
  const from: LonLat =
    meHere ?? (given && (!area || inside(area.bounds, given)) ? given : (point ?? middle));
  // A few steps don't re-sort the list.
  const spotKey = `${from[0].toFixed(3)},${from[1].toFixed(3)}`;
  const box = area?.bounds;
  const boxKey = box?.join(',');

  const [kind, setKind] = useState<PlaceKind | null>(
    point && kindOf(params.kind ?? '') ? (params.kind as PlaceKind) : null,
  );
  const [more, setMore] = useState(false);
  const [pickedId, setPickedId] = useState<number | null>(() => {
    if (!point || !kind) return null;
    return nearest(point, kind, 1, 2)[0]?.id ?? null;
  });

  // The closest of each, for the first page.
  const closest = useMemo(
    () => FIRST.map((k) => ({ kind: k, place: helpAround(from, k, box, 1)[0] })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spotKey, boxKey],
  );
  // Everything of the kind picked, best first.
  const found = useMemo(
    () => (kind ? helpAround(from, kind, box) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kind, spotKey, boxKey],
  );
  const picked = found.find((p) => p.id === pickedId) ?? found[0];
  // Three to choose from. One tapped on the map that isn't among them takes the first line.
  const list =
    picked && !found.slice(0, 3).includes(picked)
      ? [picked, ...found.slice(0, 2)]
      : found.slice(0, 3);

  const [center, setCenter] = useState<LonLat>(point ?? from);
  const [view, setView] = useState<number[] | null>(null);
  const [moved, setMoved] = useState(false);
  const [looking, setLooking] = useState(false);

  // A saved map must never quietly fetch more over the internet (Android can switch the map's
  // network off; on iPhone the map simply can't be moved outside the area).
  useEffect(() => {
    if (Platform.OS !== 'android' || plain) return;
    NetworkManager.setConnected(false);
    return () => NetworkManager.setConnected(true);
  }, [plain]);

  // The room left for places: clear of the buttons on top.
  const padding = { top: insets.top + 96, right: 56, bottom: 64, left: 56 };
  const show = (spots: LonLat[], duration = 800) =>
    camera.current?.fitBounds(boxOf(spots), { padding, duration });
  const firstSpots = (at: LonLat, places: (Nearby | undefined)[]): LonLat[] => [
    at,
    // One far-off place shouldn't shrink everything else to dots.
    ...places.filter((p): p is Nearby => !!p && p.miles < 4).map((p): LonLat => [p.lon, p.lat]),
  ];

  // Find you quietly if you've said yes before, and keep up as you walk.
  const opened = useRef(false);
  useEffect(() => {
    if (!canLocateQuietly()) return;
    let stop: (() => void) | undefined;
    let gone = false;
    locate(60000).then((fix) => {
      if (gone || !fix) return;
      const here: LonLat = [fix.lon, fix.lat];
      setMe(here);
      stop = followMe(({ lon, lat }) => setMe([lon, lat]));
      // Move to them only if they haven't started looking around already.
      if (!opened.current && !point && (!area || inside(area.bounds, here)))
        show(
          firstSpots(
            here,
            FIRST.map((k) => helpAround(here, k, box, 1)[0]),
          ),
        );
    });
    return () => {
      gone = true;
      stop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** With no signal GPS can take a minute, so it keeps looking and the button shows it. */
  const findMe = async (): Promise<LonLat | null> => {
    setLooking(true);
    const fix = await locate(60000);
    setLooking(false);
    if (fix) {
      const here: LonLat = [fix.lon, fix.lat];
      setMe(here);
      return here;
    }
    if (locationRefused())
      Alert.alert('Location is off', 'Turn it on in Settings, so the map can show where you are.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]);
    else
      Alert.alert(
        'Couldn’t find you',
        'Go outside, where you can see the sky, and try again. It works with no signal, but it can take a minute.',
      );
    return null;
  };
  const goToMe = async () => {
    const here = await findMe();
    if (!here) return;
    setMoved(false);
    if (area && !inside(area.bounds, here)) {
      Alert.alert(
        'You’re outside this map',
        saved.length > 1
          ? `Tap “${label?.title}” at the top to switch to another map.`
          : `You aren’t inside your “${label?.title}” map right now.`,
      );
      return;
    }
    show([here]);
  };

  const openKind = (k: PlaceKind) => {
    opened.current = true;
    setMore(false);
    setMoved(false);
    setKind(k);
    const best = helpAround(from, k, box, 1)[0];
    setPickedId(best?.id ?? null);
    if (best) show([from, [best.lon, best.lat]]);
  };
  const pick = (p: Place) => {
    opened.current = true;
    setMoved(false);
    setMore(false);
    setKind(p.kind);
    setPickedId(p.id);
    show([from, [p.lon, p.lat]]);
  };
  const home = () => {
    setKind(null);
    setMore(false);
    setMoved(false);
    show(
      firstSpots(
        from,
        closest.map((c) => c.place),
      ),
    );
  };

  // Walking directions inside a saved map, worked out on the phone.
  const walk = useWalkState(area?.id);
  useWarmWalk(area?.id, walk.state === 'ready');
  const [route, setRoute] = useState<{ route: WalkRoute; to: string; words: string } | null>(null);
  // Picking a spot by moving the map under a pin: where to go, or, when GPS can't find you,
  // where you're starting.
  const [plan, setPlan] = useState<{ step: 'to' } | { step: 'from'; to: Spot } | null>(null);
  const [finding, setFinding] = useState(false);

  const findWay = async (start: Spot, to: Spot) => {
    if (!area) return;
    setFinding(true);
    await new Promise((r) => setTimeout(r, 20)); // let "Finding a way" show
    const res = walkRoute(area.id, start.at, to.at);
    setFinding(false);
    trackUse('walk_route', { result: res.ok ? 'ok' : res.why });
    if (!res.ok) {
      Alert.alert(
        'No walking route',
        res.why === 'outside'
          ? 'Walking directions cover the middle part of this map, and this trip goes outside it.'
          : res.why === 'no-path'
            ? 'We couldn’t find mapped streets or paths joining these two spots. Try moving the pin onto a street.'
            : 'This map’s walking directions aren’t saved yet.',
      );
      return;
    }
    setPlan(null);
    setRoute({ route: res.route, to: to.name, words: start.name });
    show(res.route.line);
  };

  /** True when this map's walking directions are on the phone. If not, says what to do. */
  const canWalk = () => {
    if (!area) return false;
    if (walk.state === 'ready') return true;
    if (walk.state === 'building')
      Alert.alert('Almost ready', 'Walking directions for this map are still saving.');
    else
      Alert.alert(
        'Save walking directions?',
        'They need internet once, and take a minute or two. After that they work with no signal.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Save them', onPress: () => addWalking(area) },
        ],
      );
    return false;
  };
  const walkTo = (to: Spot) => {
    if (!canWalk()) return;
    if (meHere) findWay({ at: meHere, name: 'from you' }, to);
    else {
      setPlan({ step: 'from', to });
      camera.current?.flyTo({ center: to.at, zoom: 14, duration: 800 });
    }
  };
  const startFromGps = async (to: Spot) => {
    const here = me ?? (await findMe());
    if (!here || !area) return;
    if (!inside(area.bounds, here)) {
      Alert.alert(
        'You’re outside this map',
        'Move the map so the pin sits on where you’ll start, then tap “Start here”.',
      );
      return;
    }
    findWay({ at: here, name: 'from you' }, to);
  };

  const onPlacePress = (e: { nativeEvent: { features: GeoJSON.Feature[] } }) => {
    if (plan || route) return;
    const p = placeById(Number(e.nativeEvent.features?.[0]?.properties?.id));
    if (p) pick(p);
  };

  // Near the edge of a saved map, part of the screen shows ground that isn't saved. Only worth
  // saying once someone has moved the map there themselves.
  const past = (() => {
    if (!area || !view || !moved) return false;
    const w = view[2] - view[0];
    const h = view[3] - view[1];
    const [bw, bs, be, bn] = area.bounds;
    return (
      Math.max((bw - view[0]) / w, (view[2] - be) / w, (bs - view[1]) / h, (view[3] - bn) / h) >
      0.15
    );
  })();
  const saveHere = () =>
    router.replace({
      pathname: '/map-download',
      params: { lon: center[0], lat: center[1], then: 'view' },
    });
  // The closest saved map, offered when you're looking at somewhere that isn't saved.
  const closestSaved = plain ? closestFirst(saved, center)[0] : undefined;
  const here = plain ? labelArea(boxAround(center, 4) as Bounds) : undefined;

  const shown: Place[] = kind ? found : [];
  const main: Place[] = more
    ? []
    : kind
      ? picked
        ? [picked]
        : []
      : closest.flatMap((c) => (c.place ? [c.place] : []));
  const start = boxOf(
    point
      ? [from, point]
      : firstSpots(
          from,
          closest.map((c) => c.place),
        ),
  );

  const title = (words: string, onClose?: () => void) => (
    <View style={s.head}>
      <Text
        accessibilityRole="header"
        style={{ color: t.text, fontSize: 22, fontWeight: '800', lineHeight: 28, flex: 1 }}
      >
        {words}
      </Text>
      {onClose && (
        <Pressable
          onPress={onClose}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={[s.close, { backgroundColor: t.soft }]}
        >
          <AppIcon name="close" size={20} color={t.text} />
        </Pressable>
      )}
    </View>
  );
  const note = (words: string) => (
    <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>{words}</Text>
  );
  const lines = (rows: ReactNode[]) =>
    rows.map((row, i) => (
      <View
        key={i}
        style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border }}
      >
        {row}
      </View>
    ));
  // Said only when the distances don't start from you.
  const fromNote = !meHere && (
    <Button
      label={looking ? 'Looking for you…' : 'Find where I am'}
      kind="secondary"
      disabled={looking}
      onPress={goToMe}
    />
  );

  let panel: ReactNode;
  if (plan) {
    const to = plan.step === 'from' ? plan.to : null;
    panel = (
      <>
        {title(to ? 'Where are you starting?' : 'Where do you want to go?', () => setPlan(null))}
        {note('Move the map until the pin sits on the spot.')}
        <Button
          label={finding ? 'Finding a way…' : to ? 'Start here' : 'Walk here'}
          disabled={finding}
          onPress={() =>
            to
              ? findWay({ at: center, name: 'from the spot you picked' }, to)
              : walkTo({ at: center, name: 'the spot you picked' })
          }
        />
        {to && (
          <Button
            label={looking ? 'Looking for you…' : 'Start from where I am'}
            kind="secondary"
            disabled={looking || finding}
            onPress={() => startFromGps(to)}
          />
        )}
      </>
    );
  } else if (route)
    panel = (
      <WalkPanel
        route={route.route}
        to={route.to}
        fromWords={route.words}
        onClose={() => {
          setRoute(null);
          if (picked) show([from, [picked.lon, picked.lat]]);
        }}
      />
    );
  else if (past)
    panel = (
      <>
        {title('Your saved map ends here')}
        {note('Past the green line, streets won’t show without internet.')}
        <Button label="Save the next area" onPress={saveHere} />
        <Button
          label={meHere ? 'Back to where I am' : 'Back to my map'}
          kind="secondary"
          onPress={home}
        />
      </>
    );
  else if (more)
    panel = (
      <>
        {title('What do you need?', home)}
        <Tiles>
          {TILES.map((k) => (
            <Tile key={k} small art={ART[k]} title={kindOf(k)!.one} onPress={() => openKind(k)} />
          ))}
        </Tiles>
        <View>
          {lines([
            <Row
              key="water"
              art="jug"
              title="Drinking water"
              sub="Public taps and fountains"
              onPress={() => openKind('water')}
            />,
            ...(area
              ? [
                  <Row
                    key="spot"
                    art="where"
                    title="Any spot on the map"
                    sub="Point to it, then walk there"
                    onPress={() => {
                      if (!canWalk()) return;
                      setMore(false);
                      setPlan({ step: 'to' });
                    }}
                  />,
                ]
              : []),
          ])}
        </View>
      </>
    );
  else if (kind)
    panel = (
      <>
        {title(kindOf(kind)!.label, home)}
        {list.length === 0 ? (
          note(area ? 'There are none on this map.' : 'There are none near here.')
        ) : (
          <View>
            {lines(
              list.map((p) => (
                <Choice
                  key={p.id}
                  art={ART[kind]}
                  title={placeName(p)}
                  sub={away(p)}
                  on={p === picked}
                  onPress={() => pick(p)}
                />
              )),
            )}
          </View>
        )}
        {!meHere &&
          list.length > 0 &&
          note(`Distances are ${params.fromWords ?? 'from the middle of the map'}.`)}
        {list.length > 0 && picked ? (
          area ? (
            <Button
              label={
                finding
                  ? 'Finding a way…'
                  : walk.state === 'building'
                    ? `Saving directions, ${walk.percent}%`
                    : 'Walk there'
              }
              disabled={finding || walk.state === 'building'}
              onPress={() => walkTo({ at: [picked.lon, picked.lat], name: placeName(picked) })}
            />
          ) : (
            <Button label="Save the streets here" onPress={saveHere} />
          )
        ) : (
          <Button label="Follow an arrow to the closest" onPress={() => router.push('/closest')} />
        )}
        {kind === 'shelter' &&
          note('These may not be open. In a disaster, listen to the radio for the ones that are.')}
      </>
    );
  else if (plain)
    panel = (
      <>
        {title('This area isn’t saved')}
        {note('You’ll see places to get help, but no streets. Save it while you have internet.')}
        <Button label="Save this map" onPress={saveHere} />
        {closestSaved && (
          <Button
            label={`Open my ${labelArea(closestSaved.bounds, closestSaved.name).title} map`}
            kind="secondary"
            onPress={() =>
              router.replace({ pathname: '/map-view', params: { area: closestSaved.id } })
            }
          />
        )}
      </>
    );
  else
    panel = (
      <>
        {title(meHere ? 'Closest to you' : 'Closest to the middle')}
        <View>
          {lines([
            ...closest.map(({ kind: k, place }) => (
              <Row
                key={k}
                art={ART[k]}
                title={k === 'water' ? 'Drinking water' : kindOf(k)!.one}
                sub={!place ? 'None on this map' : k === 'water' ? 'Public tap' : placeName(place)}
                label={
                  place &&
                  `Closest ${kindOf(k)!.one.toLowerCase()}: ${placeName(place)}, ${formatMiles(place.miles)} ${place.direction}`
                }
                end={
                  place ? (
                    <View style={s.end}>
                      <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800' }}>
                        {formatMiles(place.miles)}
                      </Text>
                      <AppIcon name="chevron-right" size={22} color={t.muted} />
                    </View>
                  ) : undefined
                }
                onPress={() => openKind(k)}
              />
            )),
            <Row
              key="more"
              art="where"
              title="Something else"
              sub="Police, pharmacy, any spot"
              onPress={() => {
                opened.current = true;
                setMore(true);
              }}
            />,
          ])}
        </View>
        {fromNote}
        {area && walk.state !== 'ready' && <WalkLine area={area} />}
      </>
    );

  const sideW = side ? Math.round(screenW / 2) : 0;
  return (
    <View style={{ flex: 1, backgroundColor: t.solid, flexDirection: side ? 'row' : 'column' }}>
      <View style={{ flex: 1 }}>
        <Map
          style={{ flex: 1 }}
          mapStyle={plain ? BLANK_STYLE : MAP_STYLE}
          logo={false}
          attribution={false}
          compass={false}
          onRegionDidChange={(e: {
            nativeEvent: { center: number[]; bounds: number[]; userInteraction?: boolean };
          }) => {
            const { center: c, bounds: b, userInteraction } = e.nativeEvent;
            if (c) setCenter([c[0], c[1]]);
            if (b) setView([b[0], b[1], b[2], b[3]]);
            if (userInteraction) {
              opened.current = true;
              setMoved(true);
            }
          }}
        >
          <Camera
            ref={camera}
            initialViewState={{ bounds: start, padding }}
            // Stay inside the saved area, and no closer than its detail allows.
            maxBounds={area?.bounds}
            maxZoom={area ? Math.min(area.maxZoom + 2.5, 17) : 16}
          />
          <MapPictures />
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
                paint={{ 'line-color': '#FFFFFF', 'line-width': 11 }}
              />
              <Layer
                id="walk-route-line"
                type="line"
                layout={{ 'line-cap': 'round', 'line-join': 'round' }}
                paint={{ 'line-color': '#1A73E8', 'line-width': 7 }}
              />
            </GeoJSONSource>
          )}
          <PlaceLayers
            places={route ? [] : shown}
            main={plan?.step === 'to' ? [] : main}
            labels={!plain}
            onPress={onPlacePress}
          />
          {route && (
            <GeoJSONSource
              id="walk-start"
              data={{
                type: 'Feature',
                properties: {},
                geometry: { type: 'Point', coordinates: route.route.line[0] },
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

      {/* Top: back, which map this is, and find me */}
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
        <Pressable
          onPress={saved.length > (area ? 1 : 0) ? () => setSwitchOpen(true) : undefined}
          accessibilityRole={saved.length > (area ? 1 : 0) ? 'button' : 'header'}
          accessibilityHint={
            saved.length > (area ? 1 : 0) ? 'Switch to another saved map' : undefined
          }
          style={({ pressed }) => [
            s.name,
            { backgroundColor: t.sheet },
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text
            style={{ color: t.text, fontSize: 18, fontWeight: '800', flexShrink: 1 }}
            numberOfLines={1}
          >
            {label?.title ?? here?.title ?? 'Places near here'}
          </Text>
          {saved.length > (area ? 1 : 0) && (
            <AppIcon name="chevron-down" size={22} color={t.accent} />
          )}
        </Pressable>
        <Pressable
          onPress={goToMe}
          disabled={looking}
          accessibilityRole="button"
          accessibilityLabel={looking ? 'Looking for you' : 'Show where I am'}
          style={({ pressed }) => [
            s.round,
            { backgroundColor: t.sheet },
            pressed && { opacity: 0.8 },
          ]}
        >
          {looking ? (
            <ActivityIndicator color={t.accent} />
          ) : (
            <AppIcon name="crosshairs-gps" size={25} color={t.accent} />
          )}
        </Pressable>
      </View>

      {/* Bottom, or the right page: one thing at a time */}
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
                paddingTop: Math.max(insets.top, 18),
                paddingRight: insets.right,
              }
            : { maxHeight: screenH * 0.58 },
        ]}
      >
        <ScrollView
          contentContainerStyle={[s.inside, { paddingBottom: insets.bottom + 14 }]}
          alwaysBounceVertical={false}
          showsVerticalScrollIndicator={false}
        >
          {panel}
        </ScrollView>
      </View>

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
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
    minHeight: 50,
    borderRadius: 25,
    paddingHorizontal: 20,
    ...shadow,
  },
  panel: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -26,
    ...shadow,
  },
  inside: { paddingHorizontal: 18, paddingTop: 18, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  end: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPin: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -46,
    marginLeft: -24,
  },
});
