// What someone sees once people are invited and nobody has joined yet. Your home is the one lit
// window in a dark neighborhood, with a line going out to each person you invited. It says one
// thing at a time: who still needs an invite, then where home is, then that you're done.
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Circle, firstName, Person } from '../../lib/circle';
import { invitePeople } from '../../lib/circle-text';
import { useBook } from '../Book';
import { useCalm } from '../Film';
import { ON, SceneButton, sceneType } from '../Scene';
import { Text } from '../ui';
import { Face, goHome } from './parts';

/** The picture's own color at its foot, so the page carries on from it. */
const NIGHT = '#0B1A2C';
/** The picture's height for a width of 1, and where your roof is in it. */
const TALL = 1.149;
const ROOF = { x: 0.542, y: 0.385 };
const YARD = 0.61;
const FACE = 60;

const names = (people: Person[]) => {
  const all = people.map((p) => firstName(p.name));
  if (all.length > 3) return 'your people';
  return all.length < 2 ? (all[0] ?? '') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`;
};

export function Invited({ circle: c }: { circle: Circle }) {
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const book = useBook();
  const wide = book || width > height;
  const [busy, setBusy] = useState(false);
  const [again, setAgain] = useState(false);

  const sent = c.people.filter((p) => p.state === 'sent');
  const fresh = c.people.filter((p) => p.state === 'new');
  const one = sent.length === 1 ? firstName(sent[0].name) : '';

  const invite = async (people: Person[]) => {
    if (busy) return;
    // Someone added by hand may have no number yet: their page asks for it.
    const missing = people.find((p) => !p.phone);
    if (missing && people.length === 1) return router.push(`/circle/${missing.id}`);
    setBusy(true);
    const { sent: went, why } = await invitePeople(people.map((p) => p.id));
    setBusy(false);
    if (went.length) setAgain(false);
    else if (why === 'offline')
      Alert.alert('No internet right now', 'They’re saved. Try again when you’re online.');
  };
  const addHome = () => router.push('/circle/start?at=home');

  const says = again
    ? { title: 'Who needs it again?', lead: 'Tap their picture and\nwe’ll write the text.' }
    : fresh.length
      ? {
          title:
            fresh.length === 1
              ? `${firstName(fresh[0].name)} still needs\nan invite`
              : `${fresh.length} people still\nneed an invite`,
          lead: 'Then you can find each other\nif phones go down.',
        }
      : !c.home
        ? { title: 'Now add your home', lead: `So ${names(sent)}\ncan find you.` }
        : {
            title: sent.length === 1 ? 'Your invite is sent' : 'Your invites are sent',
            lead: `When ${one ? `${one} joins, you’ll see\ntheir home` : 'they join, you’ll see\ntheir homes'} on your map.`,
          };

  const buttons = again ? (
    <SceneButton label="Never mind" kind="quiet" onPress={() => setAgain(false)} />
  ) : fresh.length ? (
    <>
      <SceneButton
        label={
          busy
            ? 'Getting it ready…'
            : `Invite ${fresh.length === 1 ? firstName(fresh[0].name) : 'them now'}`
        }
        onPress={() => invite(fresh)}
      />
      <SceneButton label="Not now" kind="quiet" onPress={goHome} />
    </>
  ) : !c.home ? (
    <>
      <SceneButton label="Add my home" onPress={addHome} />
      <SceneButton label="Not now" kind="quiet" onPress={goHome} />
    </>
  ) : (
    <>
      <SceneButton label="Done" onPress={goHome} />
      <SceneButton
        label={busy ? 'Getting it ready…' : 'Send an invite again'}
        kind="quiet"
        onPress={() => (sent.length === 1 ? invite(sent) : setAgain(true))}
      />
    </>
  );

  // Tall enough to keep your pin under the clock on a wide, short screen.
  const tall = Math.max(
    Math.min(width * 1.4, height * (height < 700 ? 0.56 : 0.6)),
    width * TALL * (1 - ROOF.y) + insets.top + 80,
  );

  const words = (
    <View style={s.words}>
      <Text accessibilityRole="header" style={[sceneType.title, s.middle]}>
        {says.title}
      </Text>
      <Text style={[sceneType.lead, s.middle, s.lead]}>{says.lead}</Text>
    </View>
  );
  const foot = (
    <View style={[s.foot, { paddingBottom: Math.max(insets.bottom, 12) }]}>{buttons}</View>
  );
  const home = (
    <Pressable
      onPress={goHome}
      accessibilityRole="button"
      hitSlop={10}
      style={({ pressed }) => [
        s.home,
        { top: insets.top + 8, left: insets.left + 16 },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Ionicons name="chevron-back" size={22} color={ON.text} />
      <Text maxFontSizeMultiplier={1.4} style={s.homeText}>
        Home
      </Text>
    </Pressable>
  );
  const picture = (w: number, h: number) => (
    <Neighborhood
      circle={c}
      width={w}
      height={h}
      left={wide ? insets.left : 0}
      onHome={addHome}
      onPerson={(p) => (again ? invite([p]) : router.push(`/circle/${p.id}`))}
      picking={again}
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: NIGHT }}>
      {focused && <StatusBar style="light" />}
      {wide ? (
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {picture(Math.round(width / 2), height)}
          <View style={{ flex: 1, paddingRight: insets.right }}>
            <ScrollView
              bounces={false}
              contentContainerStyle={[s.center, { paddingTop: insets.top }]}
            >
              {words}
            </ScrollView>
            {foot}
          </View>
        </View>
      ) : (
        <>
          <ScrollView bounces={false} contentInsetAdjustmentBehavior="never" style={{ flex: 1 }}>
            {picture(width, Math.round(tall))}
            {words}
          </ScrollView>
          {foot}
        </>
      )}
      {home}
    </View>
  );
}

/** Your street at night, with everyone you invited along its foot. */
function Neighborhood(props: {
  circle: Circle;
  width: number;
  height: number;
  left: number;
  picking: boolean;
  onHome: () => void;
  onPerson: (p: Person) => void;
}) {
  const { circle: c, width: w, height: h, left } = props;
  const calm = useCalm();
  // Whoever still needs an invite comes first, where they can't be missed.
  const people = [...c.people].sort(
    (a, b) => Number(b.state === 'new') - Number(a.state === 'new'),
  );
  const count = people.length + (props.picking ? 0 : 1);
  const room = w - left - 24;
  const each = Math.min(96, room / count);
  const fits = each >= 72;
  const tile = fits ? each : 80;

  const iw = Math.max(w, h / TALL);
  const ih = iw * TALL;
  // Taller than its space: the sky end is cut, never the faded foot.
  const x = Math.max(w - iw, Math.min(0, w / 2 - ROOF.x * iw));
  const y = h - ih;
  const roof = { x: x + ROOF.x * iw, y: y + ROOF.y * ih };
  const row = h - FACE - 34;
  const from = Math.min(y + YARD * ih, row - 30);

  const [clock] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (calm) return clock.setValue(1);
    const go = Animated.timing(clock, {
      toValue: 1,
      duration: 1500,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    go.start();
    return () => go.stop();
  }, [calm, clock]);
  const show = (a: number, b: number) =>
    clock.interpolate({ inputRange: [a, b], outputRange: [0, 1], extrapolate: 'clamp' });

  const faces = people.map((p) => {
    const waiting = p.state === 'new';
    const name = firstName(p.name);
    return (
      <Pressable
        key={p.id}
        onPress={() => props.onPerson(p)}
        accessibilityRole="button"
        accessibilityLabel={
          props.picking
            ? `Send ${name} the invite again`
            : `${name}, ${waiting ? 'not invited yet' : 'invited'}`
        }
        style={({ pressed }) => [s.tile, { width: tile }, pressed && { opacity: 0.6 }]}
      >
        {waiting ? (
          <View style={s.empty}>
            <Text maxFontSizeMultiplier={1} style={s.letter}>
              {name.charAt(0).toUpperCase()}
            </Text>
          </View>
        ) : (
          <Face person={p} size={FACE} style={s.face} />
        )}
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={s.name}>
          {name}
        </Text>
      </Pressable>
    );
  });
  const add = !props.picking && (
    <Pressable
      onPress={() => router.push('/circle/start?at=people')}
      accessibilityRole="button"
      accessibilityLabel="Add someone"
      style={({ pressed }) => [s.tile, { width: tile }, pressed && { opacity: 0.6 }]}
    >
      <View style={s.add}>
        <Ionicons name="add" size={32} color={ON.text} />
      </View>
      <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={s.name}>
        Add
      </Text>
    </Pressable>
  );
  const first = left + (w - left) / 2 - ((count - 1) / 2) * tile;

  return (
    <View style={{ width: w, height: h, overflow: 'hidden' }}>
      <Image
        accessible={false}
        source={
          c.home
            ? require('../../../assets/circle/night-home.jpg')
            : require('../../../assets/circle/night-dark.jpg')
        }
        style={{ position: 'absolute', left: x, top: y, width: iw, height: ih }}
      />
      {fits && !!c.home && (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { opacity: show(0.25, 0.7) }]}
        >
          <Svg width={w} height={h}>
            {people.map((p, i) => {
              if (p.state === 'new') return null;
              const to = first + i * tile;
              const mid = (row - from) * 0.6;
              return (
                <Path
                  key={p.id}
                  d={`M${roof.x} ${from}C${roof.x} ${from + mid} ${to} ${row - mid} ${to} ${row - 8}`}
                  stroke={ON.glow}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  strokeDasharray="0.1 10"
                  fill="none"
                />
              );
            })}
          </Svg>
        </Animated.View>
      )}
      <Pressable
        onPress={props.onHome}
        accessibilityRole="button"
        accessibilityLabel={c.home ? 'Change my home' : 'Add my home'}
        style={[s.pin, { left: roof.x - 40, top: roof.y - 72 }]}
      >
        {c.home ? (
          <Face letters="You" size={58} style={s.face} />
        ) : (
          <View style={[s.empty, { width: 58, height: 58, borderRadius: 29 }]}>
            <Ionicons name="add" size={32} color={ON.text} />
          </View>
        )}
        <View style={s.stem} />
      </Pressable>
      <Animated.View style={[s.row, { top: row, opacity: show(0, 0.35) }]}>
        {fits ? (
          <View style={[s.faces, { paddingLeft: left }]}>
            {faces}
            {add}
          </View>
        ) : (
          <ScrollView
            horizontal
            bounces={false}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingLeft: left + 12, paddingRight: 12 }}
          >
            {faces}
            {add}
          </ScrollView>
        )}
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  middle: { textAlign: 'center' },
  words: {
    paddingHorizontal: 26,
    paddingTop: 22,
    paddingBottom: 16,
    gap: 10,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  lead: { fontSize: 19, lineHeight: 27, color: ON.text },
  center: { flexGrow: 1, justifyContent: 'center' },
  foot: {
    paddingHorizontal: 22,
    paddingTop: 8,
    gap: 4,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  home: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: 46,
    borderRadius: 23,
    paddingLeft: 9,
    paddingRight: 17,
    backgroundColor: 'rgba(11,26,44,0.78)',
  },
  homeText: { color: ON.text, fontSize: 17, fontWeight: '800' },
  row: { position: 'absolute', left: 0, right: 0 },
  faces: { flexDirection: 'row', justifyContent: 'center' },
  tile: { alignItems: 'center', gap: 6 },
  face: { borderWidth: 3, borderColor: '#FFFFFF' },
  empty: {
    width: FACE,
    height: FACE,
    borderRadius: FACE / 2,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: '#FFFFFF',
    backgroundColor: NIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  add: {
    width: FACE,
    height: FACE,
    borderRadius: FACE / 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: { color: '#FFFFFF', fontSize: 25, fontWeight: '800' },
  name: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', lineHeight: 21 },
  pin: { position: 'absolute', width: 80, alignItems: 'center' },
  stem: { width: 4, height: 14, backgroundColor: '#FFFFFF' },
});
