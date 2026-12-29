// "Where's your home?": find it with GPS or type it, then check the pin. The same three pages when
// you start a circle, when you join one, and when you move.
import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useWindowDimensions } from 'react-native';
import { Spot } from '../../lib/circle';
import { fitView } from '../../lib/circle-map';
import { locationRefused, pinDown, Sharp } from '../../lib/locate';
import { getMyPlaces } from '../../lib/my-places';
import { getProfile, STATES } from '../../lib/place';
import { addressAt, Found, searchPlaces } from '../../lib/place-search';
import { RoundButton } from '../blocks';
import { useBook } from '../Book';
import { ON, SceneButton, sceneType } from '../Scene';
import { AppIcon, Text } from '../ui';
import { Face, Guess, MapWindow, NightPage, NightSky } from './parts';
import { Streets } from './Streets';
import { TypeBox } from '../TypeBox';

/** Good enough to put a pin on the right house, or the one next door, in meters. */
const SHARP = 40;
const PATIENCE = 12000;

export function HomeSteps(props: {
  title: string;
  lead: string;
  skip: string;
  /** What's saved now, when they're moving it. */
  old?: Spot | null;
  onBack: () => void;
  /** Null when they'd rather not say. */
  onDone: (home: Spot | null) => void;
}) {
  const [step, setStep] = useState<'ask' | 'type' | 'check'>('ask');
  const [spot, setSpot] = useState<Spot | null>(null);
  const [looking, setLooking] = useState(false);
  const [note, setNote] = useState('');
  const [came, setCame] = useState<'ask' | 'type'>('ask');
  const stop = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stop.current?.(), []);
  const mine = getMyPlaces().find((p) => p.kind === 'home');
  // When there's something to tell them, a small phone needs the picture's room for the words.
  const { width, height } = useWindowDimensions();
  const crowded = !!note && height > width && height < 860;

  const show = (at: Spot, from: 'ask' | 'type') => {
    setSpot(at);
    setCame(from);
    setStep('check');
  };
  const here = () => {
    setLooking(true);
    setNote('');
    let best: Sharp | null = null;
    const end = (words = '') => {
      clearTimeout(timer);
      stop.current?.();
      stop.current = undefined;
      setLooking(false);
      setNote(words);
    };
    const done = async (fix: Sharp) => {
      end();
      const at: Spot = { lat: fix.lat, lon: fix.lon, label: '' };
      show(at, 'ask');
      const words = await addressAt(fix.lat, fix.lon);
      // Only if the pin hasn't been moved while Apple was asked.
      if (words) setSpot((now) => (now === at ? { ...at, ...words } : now));
    };
    const timer = setTimeout(() => {
      // A rough spot is fine to start from: the next page lets them move the pin.
      if (best) done(best);
      else end('Your phone can’t find you in here. Type your address instead.');
    }, PATIENCE);
    stop.current = pinDown(
      (fix) => {
        if (!stop.current) return;
        best = fix;
        if (fix.off <= SHARP) done(fix);
      },
      () => end('Location is off for Last App. Turn it on in Settings, or type your address.'),
    );
  };

  if (step === 'type')
    return <TypeIt onBack={() => setStep('ask')} onPick={(at) => show(at, 'type')} />;
  if (step === 'check' && spot)
    return (
      <CheckPin
        key={`${spot.lat},${spot.lon}`}
        spot={spot}
        onBack={() => setStep(came)}
        onDone={props.onDone}
      />
    );
  return (
    <NightPage
      title={props.title}
      lead={props.lead}
      onBack={props.onBack}
      art={
        !crowded && (
          <MapWindow>
            <Guess letters="You?" />
          </MapWindow>
        )
      }
      footer={
        <>
          {!!note && (
            <Text style={{ color: '#FFFFFF', fontSize: 17, lineHeight: 24, textAlign: 'center' }}>
              {note}
            </Text>
          )}
          {!!note && locationRefused() && (
            <SceneButton
              label="Open Settings"
              kind="quiet"
              onPress={() => Linking.openSettings()}
            />
          )}
          <SceneButton
            label={looking ? 'Finding you…' : 'I’m home right now'}
            onPress={here}
            disabled={looking}
          />
          <SceneButton
            label="Type my address"
            kind="quiet"
            style={s.outline}
            onPress={() => {
              stop.current?.();
              setLooking(false);
              setStep('type');
            }}
          />
          {mine && !props.old && (
            <SceneButton
              label="Use the home I saved"
              kind="quiet"
              style={s.outline}
              onPress={() => show({ lat: mine.lat, lon: mine.lon, label: '' }, 'ask')}
            />
          )}
          <SceneButton label={props.skip} kind="quiet" onPress={() => props.onDone(null)} />
        </>
      }
    />
  );
}

/** Finds an address or a place as it's typed. Also used for "Where will you be?". */
export function useFound(q: string) {
  const [found, setFound] = useState<Found[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setFound(null);
    if (q.trim().length < 3) return setBusy(false);
    let live = true;
    setBusy(true);
    const near = STATES.find((x) => x.code === getProfile()?.state);
    const timer = setTimeout(async () => {
      const list = await searchPlaces(q, near && { lat: near.lat, lon: near.lon });
      if (!live) return;
      setFound(list);
      setBusy(false);
    }, 350);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q]);
  return { found, busy };
}
export const spotFrom = (f: Found): Spot => ({
  lat: f.lat,
  lon: f.lon,
  label: f.title,
  ...(f.town && { town: f.town }),
  ...(f.area && { area: f.area }),
});

function TypeIt(props: { onBack: () => void; onPick: (at: Spot) => void }) {
  const [q, setQ] = useState('');
  const { found, busy } = useFound(q);
  return (
    <NightPage list title="What’s your address?" onBack={props.onBack} footer={null}>
      <View style={s.box}>
        <Ionicons name="search" size={22} color={ON.ink} />
        <TypeBox
          value={q}
          onChangeText={setQ}
          autoFocus
          autoCorrect={false}
          placeholder="Street and town"
          placeholderTextColor="#4A5B54"
          textContentType="fullStreetAddress"
          autoComplete="street-address"
          clearButtonMode="while-editing"
          accessibilityLabel="Your address"
          style={s.input}
        />
        {busy && <ActivityIndicator color={ON.ink} />}
      </View>
      {found?.map((f) => (
        <Pressable
          key={`${f.lat},${f.lon},${f.title}`}
          onPress={() => props.onPick(spotFrom(f))}
          accessibilityRole="button"
          style={({ pressed }) => [s.found, pressed && { opacity: 0.6 }]}
        >
          <AppIcon name="map-marker" size={26} color={ON.glow} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: ON.text, fontSize: 18, fontWeight: '800' }}>{f.title}</Text>
            {!!f.sub && <Text style={{ color: ON.soft, fontSize: 16 }}>{f.sub}</Text>}
          </View>
          <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
        </Pressable>
      ))}
      {found?.length === 0 && (
        <Text style={sceneType.lead}>
          Nothing found. Check the spelling. Finding an address needs internet.
        </Text>
      )}
    </NightPage>
  );
}

/** The pin on the map: "Is this your home?". Moving it slides the map under the pin. */
function CheckPin(props: { spot: Spot; onBack: () => void; onDone: (home: Spot) => void }) {
  const { spot } = props;
  const insets = useSafeAreaInsets();
  const book = useBook();
  const { width, height } = useWindowDimensions();
  const [moving, setMoving] = useState(false);
  const [middle, setMiddle] = useState<[number, number]>([spot.lon, spot.lat]);
  const [size, setSize] = useState({ width: book ? width / 2 : width, height: height * 0.6 });
  const view = fitView([[spot.lon, spot.lat]], { ...size, top: 0, side: 40, bottom: 0 }, 16);
  const moved = middle[0] !== spot.lon || middle[1] !== spot.lat;
  const save = async () => {
    if (!moved) return props.onDone(spot);
    const [lon, lat] = middle;
    const words = await addressAt(lat, lon);
    props.onDone({ lat, lon, label: '', ...words });
  };
  const words: ReactNode = (
    <View
      style={[
        s.words,
        { paddingBottom: Math.max(insets.bottom, 14) + 4 },
        book && { flex: 1, justifyContent: 'center' },
      ]}
    >
      <Text accessibilityRole="header" style={[sceneType.title, s.center]}>
        {moving ? 'Slide the map to\nyour front door' : 'Is this your home?'}
      </Text>
      {!moving && !!spot.label && (
        <Text style={[s.center, { color: ON.text, fontSize: 20, fontWeight: '700' }]}>
          {[spot.label, spot.area || spot.town].filter(Boolean).join('\n')}
        </Text>
      )}
      {!moving && (
        <Text style={[sceneType.lead, s.center, { fontSize: 18 }]}>
          {'Only people in your\ntrusted circle can see it.'}
        </Text>
      )}
      <View style={{ gap: 4, marginTop: 12 }}>
        <SceneButton label={moving ? 'Put the pin here' : 'Yes, that’s my home'} onPress={save} />
        <SceneButton
          label={moving ? 'Never mind' : 'Move the pin'}
          kind="quiet"
          onPress={() => {
            setMiddle([spot.lon, spot.lat]);
            setMoving(!moving);
          }}
        />
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, flexDirection: book ? 'row' : 'column' }}>
      <StatusBar style="dark" />
      <NightSky />
      <View style={{ flex: 1 }} onLayout={(e) => setSize(e.nativeEvent.layout)}>
        <Streets
          key={moving ? 'move' : 'still'}
          view={view}
          onMove={moving ? setMiddle : undefined}
        />
        <View
          pointerEvents="none"
          style={[s.pinWrap, { left: size.width / 2 - 34, top: size.height / 2 - 80 }]}
        >
          <Face letters="You" size={68} style={s.pin} />
          <View style={s.tip} />
        </View>
        <View style={{ position: 'absolute', top: insets.top + 8, left: 16 + insets.left }}>
          <RoundButton solid icon="chevron-back" label="Back" onPress={props.onBack} />
        </View>
      </View>
      {words}
    </View>
  );
}

const s = StyleSheet.create({
  outline: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 58,
    borderRadius: 18,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
  },
  input: { flex: 1, minWidth: 0, height: 58, fontSize: 19, color: '#0B1A15' },
  found: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, paddingVertical: 6 },
  words: { paddingHorizontal: 22, paddingTop: 22, gap: 8, flexBasis: 'auto' },
  center: { textAlign: 'center' },
  pinWrap: { position: 'absolute', width: 68, alignItems: 'center' },
  pin: { borderWidth: 4, borderColor: '#FFFFFF' },
  // Its foot sits exactly on the spot.
  tip: {
    width: 5,
    height: 12,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: '#1C8361',
  },
});
