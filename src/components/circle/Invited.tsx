// The page right after inviting people. Your home is the one lit window in a dark neighborhood,
// with a line going out to each person you invited. It says one thing at a time: who still needs
// an invite, then where home is, then that you're done. The circle's own page comes after it.
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { router, useIsFocused } from 'expo-router';
import { ReactNode, useEffect, useState } from 'react';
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
import { Face } from './parts';
import { Faces, inOrder } from './Faces';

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

export function Invited(props: {
  circle: Circle;
  /** Who was just picked, by id. */
  ids: string[];
  onDone: () => void;
  onMore: () => void;
}) {
  const { circle: c, onDone } = props;
  const people = inOrder(c.people.filter((p) => props.ids.includes(p.id)));
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const book = useBook();
  const wide = book || width > height;
  const [busy, setBusy] = useState(false);
  const [again, setAgain] = useState(false);

  const sent = people.filter((p) => p.state === 'sent');
  const fresh = people.filter((p) => p.state === 'new');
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

  // A handful of people stand at the foot of the picture. More than that get rows of their own
  // under the words, so nobody is off the side of the screen.
  const across = (wide ? width / 2 - insets.left : width) - 24;
  const crowd = across / (people.length + 1) < 72;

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
            title:
              sent.length === 1
                ? 'Your invite is sent'
                : crowd
                  ? `${sent.length} invites sent`
                  : 'Your invites are sent',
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
      <SceneButton label="Not now" kind="quiet" onPress={onDone} />
    </>
  ) : !c.home ? (
    <>
      <SceneButton label="Add my home" onPress={addHome} />
      <SceneButton label="Not now" kind="quiet" onPress={onDone} />
    </>
  ) : (
    <>
      <SceneButton label="Done" onPress={onDone} />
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
    width * TALL * (1 - ROOF.y) + insets.top + (height < 700 ? 72 : 80),
  );

  const words = (
    <View
      style={[
        s.words,
        height < 700 && s.tight,
        crowd && !wide && { marginTop: -0.2 * width * TALL },
      ]}
    >
      <Text accessibilityRole="header" style={[sceneType.title, s.middle]}>
        {says.title}
      </Text>
      <Text style={[sceneType.lead, s.middle, s.lead]}>{says.lead}</Text>
    </View>
  );
  const foot = (
    <View style={[s.foot, { paddingBottom: Math.max(insets.bottom, 12) }]}>{buttons}</View>
  );
  const faces = {
    people,
    picking: again,
    onPerson: (p: Person) => invite([p]),
    onAdd: again ? undefined : props.onMore,
  };
  const rows = crowd && (
    <View style={s.rows}>
      <Faces
        {...faces}
        size={52}
        tile={Math.floor(Math.min(420, wide ? width / 2 - insets.right - 28 : width - 28) / 5)}
      />
    </View>
  );
  const picture = (w: number, h: number) => {
    const count = people.length + (again ? 0 : 1);
    const left = wide ? insets.left : 0;
    const tile = Math.min(96, (w - left - 24) / count);
    return (
      <Neighborhood
        lit={!!c.home}
        width={w}
        height={h}
        lines={crowd || !c.home ? [] : people.flatMap((p, i) => (p.state === 'new' ? [] : [i]))}
        first={left + (w - left) / 2 - ((count - 1) / 2) * tile}
        tile={tile}
        onHome={addHome}
      >
        {!crowd && (
          <View style={{ paddingLeft: left }}>
            <Faces {...faces} size={FACE} tile={tile} />
          </View>
        )}
      </Neighborhood>
    );
  };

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
              {rows}
            </ScrollView>
            {foot}
          </View>
        </View>
      ) : (
        <>
          <ScrollView bounces={false} contentInsetAdjustmentBehavior="never" style={{ flex: 1 }}>
            {picture(
              width,
              Math.round(crowd ? width * TALL * (1 - ROOF.y) + insets.top + 90 : tall),
            )}
            {words}
            {rows}
          </ScrollView>
          {foot}
        </>
      )}
    </View>
  );
}

/** Your street at night, with the people you invited along its foot. */
function Neighborhood(props: {
  lit: boolean;
  width: number;
  height: number;
  /** Which people get a line from your home, and where the first of them stands. */
  lines: number[];
  first: number;
  tile: number;
  onHome: () => void;
  children?: ReactNode;
}) {
  const { width: w, height: h } = props;
  const calm = useCalm();
  const iw = Math.max(w, h / TALL);
  const ih = iw * TALL;
  // Taller than its space: the sky end is cut, never the faded foot.
  const x = Math.max(w - iw, Math.min(0, w / 2 - ROOF.x * iw));
  const y = h - ih;
  const roof = { x: x + ROOF.x * iw, y: y + ROOF.y * ih };
  const row = h - FACE - 34;
  const from = Math.min(y + YARD * ih, row - 30);
  const mid = (row - from) * 0.6;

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

  return (
    <View style={{ width: w, height: h, overflow: 'hidden' }}>
      <Image
        accessible={false}
        source={
          props.lit
            ? require('../../../assets/circle/night-home.jpg')
            : require('../../../assets/circle/night-dark.jpg')
        }
        style={{ position: 'absolute', left: x, top: y, width: iw, height: ih }}
      />
      {props.lines.length > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { opacity: show(0.25, 0.7) }]}
        >
          <Svg width={w} height={h}>
            {props.lines.map((i) => {
              const to = props.first + i * props.tile;
              return (
                <Path
                  key={i}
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
        accessibilityLabel={props.lit ? 'Change my home' : 'Add my home'}
        style={[s.pin, { left: roof.x - 40, top: roof.y - 72 }]}
      >
        {props.lit ? (
          <Face letters="You" size={58} style={s.face} />
        ) : (
          <View style={s.empty}>
            <Ionicons name="add" size={32} color={ON.text} />
          </View>
        )}
        <View style={s.stem} />
      </Pressable>
      <Animated.View style={[s.row, { top: row, opacity: show(0, 0.35) }]}>
        {props.children}
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  middle: { textAlign: 'center' },
  tight: { paddingTop: 4, paddingBottom: 6, gap: 6 },
  words: {
    paddingHorizontal: 26,
    paddingTop: 22,
    paddingBottom: 16,
    gap: 10,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  rows: {
    width: '100%',
    maxWidth: 448,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 18,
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
  row: { position: 'absolute', left: 0, right: 0 },
  face: { borderWidth: 3, borderColor: '#FFFFFF' },
  empty: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: '#FFFFFF',
    backgroundColor: NIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pin: { position: 'absolute', width: 80, alignItems: 'center' },
  stem: { width: 4, height: 14, backgroundColor: '#FFFFFF' },
});
