import {
  Camera,
  CameraRef,
  GeoJSONSource,
  Layer,
  Map,
  MapRef,
  NetworkManager,
  UserLocation,
} from '@maplibre/maplibre-react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { canLocateQuietly, followMe, JUST_NOW, locate, locationRefused } from '../../lib/locate';
import { BLANK_STYLE, Bounds, MAP_STYLE, outlineOf, outsideOf } from '../../lib/map-areas';
import { Area, getAreas, useAreas } from '../../lib/offline-maps';
import {
  boxAround,
  formatMiles,
  helpAround,
  kindOf,
  directionTo,
  milesBetween,
  Nearby,
  nearest,
  Place,
  placeById,
  PlaceKind,
  placeName,
} from '../../lib/places-db';
import { useMapPlaces } from '../../lib/circle';
import { artOf, MyPlace, setPickedSpot } from '../../lib/my-places';
import { useTheme } from '../../lib/theme';
import { WalkRoute, walkTime } from '../../lib/walk-graph';
import { useWalkState, useWarmWalk, walkRoute } from '../../lib/walk-routes';
import { Choice, Row, Tiles } from '../blocks';
import { useBook } from '../Book';
import { AppIcon, Button, Text, Tile } from '../ui';
import { THERE } from '../MyPlaces';
import { MapSwitcher } from './MapSwitcher';
import { MapPictures, MyPins, PlaceLayers } from './PlaceLayers';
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

// The real walk when this map has its walking directions, so the list and the route agree. Without
// them: a straight line is shorter than the streets, and people walk about 3 miles an hour. That
// guess is rounded up: arriving early is better than running out of light.
function away(p: Nearby, meters?: number): string {
  const far = `${formatMiles(p.miles)} ${p.direction}`;
  if (meters !== undefined) return `${far}, ${walkTime(meters)} on foot`;
  const walk = (p.miles * 1.4 * 60) / 3;
  const min = walk > 10 ? Math.ceil(walk / 5) * 5 : Math.max(1, Math.round(walk));
  return p.miles > 3 ? far : `${far}, about ${min} min on foot`;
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
    /** Only here to put a pin on a spot, for the page that asked. */
    pick?: string;
    /** One of their own saved places. */
    my?: string;
  }>();
  const camera = useRef<CameraRef>(null);
  const map = useRef<MapRef>(null);
  const mapSize = useRef({ width: 0, height: 0 });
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

  const myPlaces = useMapPlaces();
  const [mineId, setMineId] = useState(params.my);
  const mine = myPlaces.find((p) => p.id === mineId);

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
  // True once they've started looking around, so the map no longer jumps to them.
  const opened = useRef(false);

  // A saved map must never quietly fetch more over the internet (Android can switch the map's
  // network off; on iPhone the map simply can't be moved outside the area).
  useEffect(() => {
    if (Platform.OS !== 'android' || plain) return;
    NetworkManager.setConnected(false);
    return () => NetworkManager.setConnected(true);
  }, [plain]);

  // The room left for places: clear of the buttons on top, with space for their names.
  // On a closed Duo that includes the clock and camera column; open, the panel covers it.
  const padding = {
    top: insets.top + 90,
    right: 70 + (side ? 0 : insets.right),
    bottom: 92,
    left: 70 + insets.left,
  };
  // What the map is showing, so it can fit it again when the panel grows or a Duo folds. Empty
  // once someone moves the map themselves.
  const showing = useRef<LonLat[]>([]);
  const show = (spots: LonLat[], duration = 800) => {
    showing.current = spots;
    camera.current?.fitBounds(boxOf(spots), { padding, duration });
  };
  const refit = useRef<ReturnType<typeof setTimeout>[]>([]);
  const onMapSize = (width: number, height: number) => {
    const was = mapSize.current;
    mapSize.current = { width, height };
    if (!was.width && !opened.current && !showing.current.length) showing.current = startSpots;
    if (!was.width || (Math.abs(was.width - width) < 2 && Math.abs(was.height - height) < 2))
      return;
    // The map underneath takes its new size a moment after this, so fit it then, and once more
    // in case it was slow.
    refit.current.forEach(clearTimeout);
    refit.current = [100, 600].map((ms) =>
      setTimeout(() => {
        if (showing.current.length) show(showing.current, 300);
      }, ms),
    );
  };
  // The map says where it is while it moves, but not always when a drag stops at its edge. So
  // wait for it to go quiet, then take the last word.
  const quiet = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stopTimers = () => {
    clearTimeout(quiet.current);
    refit.current.forEach(clearTimeout);
  };
  useEffect(() => stopTimers, []);
  const onMapMove = (e: {
    nativeEvent: { center: number[]; bounds: number[]; userInteraction?: boolean };
  }) => {
    const { center: c, bounds: b, userInteraction } = e.nativeEvent;
    if (userInteraction) {
      opened.current = true;
      showing.current = [];
    }
    clearTimeout(quiet.current);
    quiet.current = setTimeout(() => {
      if (c) setCenter([c[0], c[1]]);
      if (b) setView([b[0], b[1], b[2], b[3]]);
      if (userInteraction) setMoved(true);
    }, 180);
  };
  /** The spot under the pin's tip: the middle of the map on screen. */
  const underPin = async (): Promise<LonLat> => {
    const { width, height } = mapSize.current;
    try {
      const at = width ? await map.current?.unproject([width / 2, height / 2]) : undefined;
      if (at) return [at[0], at[1]];
    } catch {
      // use the map's own idea of its middle
    }
    return center;
  };
  const firstSpots = (at: LonLat, places: (Nearby | undefined)[]): LonLat[] => [
    at,
    // One far-off place shouldn't shrink everything else to dots.
    ...places.filter((p): p is Nearby => !!p && p.miles < 4).map((p): LonLat => [p.lon, p.lat]),
  ];

  // Keeps up as you walk, once the phone has found you.
  const lastFix = useRef(0);
  const following = useRef<(() => void) | undefined>(undefined);
  const follow = () => {
    following.current ??= followMe(({ lon, lat }) => {
      setMe([lon, lat]);
      lastFix.current = Date.now();
    });
  };
  // Find you quietly if you've said yes before.
  useEffect(() => {
    let gone = false;
    const leave = () => {
      gone = true;
      following.current?.();
      following.current = undefined;
    };
    if (!canLocateQuietly()) return leave;
    locate(60000, JUST_NOW).then((fix) => {
      if (gone || !fix) return;
      const here: LonLat = [fix.lon, fix.lat];
      setMe(here);
      follow();
      // Move to them only if they haven't started looking around already.
      if (!opened.current && !point && (!area || inside(area.bounds, here)))
        show(
          firstSpots(
            here,
            FIRST.map((k) => helpAround(here, k, box, 1)[0]),
          ),
        );
    });
    return leave;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** With no signal GPS can take a minute, so it keeps looking and the button shows it. */
  const findMe = async (): Promise<LonLat | null> => {
    setLooking(true);
    const fix = await locate(60000, JUST_NOW);
    setLooking(false);
    if (fix) {
      const here: LonLat = [fix.lon, fix.lat];
      setMe(here);
      follow();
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
    // Already found: go there at once. The dot keeps itself up to date.
    const here = me ?? (await findMe());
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

  const openMine = (p: MyPlace) => {
    opened.current = true;
    setKind(null);
    setMore(false);
    setMoved(false);
    setMineId(p.id);
    show([from, [p.lon, p.lat]]);
  };
  // Back from saving the spot under the pin: show it, so they can see it saved.
  const savingSpot = useRef(false);
  const knownPlaces = useRef(myPlaces);
  const [savedId, setSavedId] = useState<string | null>(null);
  useEffect(() => {
    const before = knownPlaces.current;
    knownPlaces.current = myPlaces;
    const added = myPlaces.find((p) => !before.includes(p));
    if (!savingSpot.current || !added) return;
    savingSpot.current = false;
    setPlan(null);
    setSavedId(added.id);
    openMine(added);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myPlaces]);
  // Back without saving: a place saved somewhere else later is not this one.
  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => (savingSpot.current = false), 1000);
      return () => clearTimeout(timer);
    }, []),
  );
  const openKind = (k: PlaceKind) => {
    opened.current = true;
    setMineId(undefined);
    setMore(false);
    setMoved(false);
    setKind(k);
    const best = helpAround(from, k, box, 1)[0];
    setPickedId(best?.id ?? null);
    if (best) show([from, [best.lon, best.lat]]);
  };
  const pick = (p: Place) => {
    opened.current = true;
    setMineId(undefined);
    setMoved(false);
    setMore(false);
    setKind(p.kind);
    setPickedId(p.id);
    show([from, [p.lon, p.lat]]);
  };
  const home = () => {
    setKind(null);
    setMineId(undefined);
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
  // How far the walk to each place on the list really is, in meters, worked out one at a time.
  const [onFoot, setOnFoot] = useState<Record<number, number>>({});
  const listKey = list.map((p) => p.id).join(',');
  const canTime = walk.state === 'ready' && !!meHere;
  useEffect(() => {
    setOnFoot({});
    if (!area || !canTime || !listKey) return;
    const todo = list.filter((p) => p.miles <= 3);
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      const p = todo.shift();
      if (!p) return;
      const res = walkRoute(area.id, from, [p.lon, p.lat]);
      if (res.ok) setOnFoot((was) => ({ ...was, [p.id]: res.route.meters }));
      timer = setTimeout(next, 30);
    };
    timer = setTimeout(next, 60);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area?.id, canTime, listKey, spotKey]);
  const [route, setRoute] = useState<{
    route: WalkRoute;
    to: Spot;
    words: string;
    place?: Place;
  } | null>(null);
  // Picking a spot by moving the map under a pin: where to go, or, when GPS can't find you,
  // where you're starting.
  const [plan, setPlan] = useState<
    { step: 'to' } | { step: 'save' } | { step: 'from'; to: Spot } | null
  >(params.pick ? { step: 'save' } : null);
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
    const place = main.find((p) => p.lon === to.at[0] && p.lat === to.at[1]);
    setMoved(false);
    setRoute({ route: res.route, to, words: start.name, place });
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
  const walkTo = async (to: Spot) => {
    if (!canWalk()) return;
    if (meHere) {
      // Start from where you are now, not where you were a few minutes ago.
      let at = meHere;
      if (Date.now() - lastFix.current > JUST_NOW) {
        setFinding(true);
        const fix = await locate(8000, JUST_NOW);
        if (fix && area && inside(area.bounds, [fix.lon, fix.lat])) {
          at = [fix.lon, fix.lat];
          setMe(at);
        }
      }
      findWay({ at, name: 'from you' }, to);
    } else {
      setPlan({ step: 'from', to });
      showing.current = [];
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

  const onMinePress = (id: string) => {
    if (plan || route) return;
    const p = myPlaces.find((x) => x.id === id);
    if (p) openMine(p);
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
  const main: Place[] =
    more || mine
      ? []
      : kind
        ? picked
          ? [picked]
          : []
        : closest.flatMap((c) => (c.place ? [c.place] : []));
  const startSpots = point
    ? [from, point]
    : firstSpots(
        from,
        closest.map((c) => c.place),
      );

  const { routeLine, routeEnds } = useMemo(() => {
    const line = route?.route.line ?? [];
    const dot = (at: LonLat, end: string): GeoJSON.Feature => ({
      type: 'Feature',
      properties: { end },
      geometry: { type: 'Point', coordinates: at },
    });
    const of = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({
      type: 'FeatureCollection',
      features,
    });
    return {
      routeLine: of(
        line.length > 1
          ? [
              {
                type: 'Feature',
                properties: {},
                geometry: { type: 'LineString', coordinates: line },
              },
            ]
          : [],
      ),
      // A place keeps its own pin at the end. A spot they pointed to gets a red one.
      routeEnds: of(
        route && line.length
          ? [dot(line[0], 'start'), ...(route.place ? [] : [dot(route.to.at, 'end')])]
          : [],
      ),
    };
  }, [route]);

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
  if (plan?.step === 'save')
    panel = (
      <>
        {title('Where is it?', () => router.back())}
        {note('Move the map until the pin sits on the spot.')}
        <Button
          label="Put the pin here"
          onPress={() =>
            underPin().then((at) => {
              setPickedSpot(at);
              router.back();
            })
          }
        />
      </>
    );
  else if (plan) {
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
              ? underPin().then((at) => findWay({ at, name: 'from the spot you picked' }, to))
              : underPin().then((at) => walkTo({ at, name: 'the spot you picked' }))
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
        {!to && (
          <Button
            label="Save this spot"
            kind="secondary"
            onPress={() =>
              underPin().then(([lon, lat]) => {
                savingSpot.current = true;
                router.push({ pathname: '/save-place', params: { lon, lat } });
              })
            }
          />
        )}
      </>
    );
  } else if (route)
    panel = (
      <WalkPanel
        route={route.route}
        to={route.to.name}
        fromWords={route.words}
        onClose={() => {
          setRoute(null);
          if (mine) show([from, [mine.lon, mine.lat]]);
          else if (picked) show([from, [picked.lon, picked.lat]]);
          else home();
        }}
      />
    );
  else if (past && !more)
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
            ...myPlaces
              .filter((p) => !area || inside(area.bounds, [p.lon, p.lat]))
              .map((p) => (
                <Row
                  key={p.id}
                  art={artOf(p)}
                  title={p.name}
                  sub="A place you saved"
                  onPress={() => openMine(p)}
                />
              )),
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
                    sub="Walk there, or save it"
                    onPress={() => {
                      setMore(false);
                      showing.current = [];
                      setPlan({ step: 'to' });
                    }}
                  />,
                ]
              : []),
          ])}
        </View>
      </>
    );
  else if (mine)
    panel = (
      <>
        {title(mine.name, home)}
        {note(
          `${savedId === mine.id ? 'Saved. ' : ''}${
            meHere && milesBetween(from, [mine.lon, mine.lat]) < THERE
              ? 'You’re here'
              : `${formatMiles(milesBetween(from, [mine.lon, mine.lat]))} ${directionTo(from, [mine.lon, mine.lat])}${meHere ? '' : ` ${params.fromWords ?? 'from the middle of the map'}`}`
          }`,
        )}
        {area && (
          <Button
            label={
              finding
                ? 'Finding a way…'
                : walk.state === 'building'
                  ? `Saving directions, ${walk.percent}%`
                  : 'Walk there'
            }
            disabled={finding || walk.state === 'building'}
            onPress={() => walkTo({ at: [mine.lon, mine.lat], name: mine.name })}
          />
        )}
        <Row
          art="compass"
          title={area ? 'Follow an arrow instead' : 'Follow the arrow'}
          sub="Turns with you, no streets needed"
          onPress={() => router.push({ pathname: '/closest', params: { my: mine.id } })}
        />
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
                  sub={away(p, onFoot[p.id])}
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
        {list.length > 0 && picked && (
          <Row
            art="compass"
            title="Follow an arrow instead"
            sub="Turns with you, no streets needed"
            onPress={() => router.push({ pathname: '/closest', params: { to: picked.id } })}
          />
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
        {title(meHere ? 'Closest to you' : 'Closest to the middle of this map')}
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
      <View
        style={{ flex: 1 }}
        onLayout={(e) => onMapSize(e.nativeEvent.layout.width, e.nativeEvent.layout.height)}
      >
        <Map
          ref={map}
          style={{ flex: 1 }}
          mapStyle={plain ? BLANK_STYLE : MAP_STYLE}
          logo={false}
          attribution={false}
          compass={false}
          onRegionIsChanging={onMapMove}
          onRegionDidChange={onMapMove}
        >
          <Camera
            ref={camera}
            initialViewState={{ bounds: boxOf(startSpots), padding }}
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
          {/* Always here, empty until there's a route, so the pins stay on top of the line. */}
          <GeoJSONSource id="walk-route" data={routeLine}>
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
          <GeoJSONSource id="walk-ends" data={routeEnds}>
            <Layer
              id="walk-ends-dot"
              type="circle"
              paint={{
                'circle-radius': 10,
                'circle-color': ['match', ['get', 'end'], 'start', '#1F7A55', '#D32F2F'],
                'circle-stroke-color': '#FFFFFF',
                'circle-stroke-width': 3,
              }}
            />
          </GeoJSONSource>
          <PlaceLayers
            places={route || plan ? [] : shown}
            main={
              route ? (route.place ? [route.place] : []) : plan && plan.step !== 'from' ? [] : main
            }
            labels={!plain}
            onPress={onPlacePress}
          />
          <MyPins places={plan ? [] : myPlaces} labels={!plain} onPress={onMinePress} />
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
          bounces={false}
          contentContainerStyle={[s.inside, { paddingBottom: insets.bottom + 14 }]}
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
          if (a.id !== area?.id)
            router.replace({
              pathname: '/map-view',
              params: { area: a.id, ...(params.pick && { pick: '1' }) },
            });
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
