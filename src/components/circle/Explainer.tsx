// What a trusted circle is, in two short moving pictures (Troy approved the film of this on
// 2026-12-22). Drawn by the app, so there's no video to store and it plays with no signal.
//   1. Your people drop onto the map.   2. The signal dies, and you can still walk to them.
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useBook } from '../Book';
import { useCalm } from '../Film';
import { SceneButton, SceneDots, sceneType } from '../Scene';
import { Text } from '../ui';
import { Face, NightSky, YOU } from './parts';

const PAGES = [
  {
    title: 'This is your\ntrusted circle',
    lead: 'Friends and family show\neach other where they live.',
    says: 'This is your trusted circle. Friends and family show each other where they live.',
  },
  {
    title: 'No signal? You can\nstill find them',
    lead: 'Everyone’s home is saved\non your phone.',
    says: 'No signal? You can still find them. Everyone’s home is saved on your phone.',
  },
];
// Drawn on a map 390 wide and 510 tall, then sized to the phone.
const W = 390;
const H = 510;
const PEOPLE = [
  { letters: 'You', name: '', color: YOU, x: 136, y: 224, at: 0.5 },
  { letters: 'M', name: 'Marcus', color: '#C94F12', x: 248, y: 377, at: 1.4 },
  { letters: 'S', name: 'Sofia', color: '#2F62C8', x: 298, y: 192, at: 2.1 },
];
const LENGTH = [3.8, 4.6]; // seconds each page moves for

/** From 0 to 1 between two moments of a clock that counts seconds. */
const step = (clock: Animated.Value, from: number, to: number, out = [0, 1]) =>
  clock.interpolate({ inputRange: [from, to], outputRange: out, extrapolate: 'clamp' });
/** The same, overshooting a little like something landing. */
const pop = (clock: Animated.Value, at: number) =>
  clock.interpolate({
    inputRange: [at, at + 0.28, at + 0.42, at + 0.55],
    outputRange: [0, 1.12, 0.97, 1],
    extrapolate: 'clamp',
  });

export function Explainer(props: { onDone: () => void; onSkip: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Side by side on an open folding phone, and on a phone turned sideways.
  const beside = useBook() || width > height;
  const calm = useCalm();
  const [page, setPage] = useState(0);
  const a = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const clock = page ? b : a;
    // Less movement asked for: the finished picture, standing still.
    if (calm) return clock.setValue(LENGTH[page]);
    if (page) a.setValue(LENGTH[0]);
    clock.setValue(0);
    const run = Animated.timing(clock, {
      toValue: LENGTH[page],
      duration: LENGTH[page] * 1000,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    run.start();
    return () => run.stop();
  }, [page, calm, a, b]);
  useEffect(() => {
    if (page) AccessibilityInfo.announceForAccessibility(PAGES[page].says);
  }, [page]);

  // Upright, room for the words comes first and the map takes the rest.
  const wide = beside ? insets.left + (width - insets.left) / 2 : width;
  const tall = beside ? height : Math.min((wide * H) / W, height - insets.bottom - 330);
  // A short phone sees a smaller map, so nobody is cut off by the words.
  const short = tall < (400 * wide) / W;
  const k = short ? Math.max(wide / 590, tall / 400) : Math.max(wide / W, tall / H);
  const fade = short ? 60 : 110;
  const bar = (x: number, y: number, w: number, h: number, scale: object) => (
    <Animated.View
      style={[s.route, { left: x, top: y, width: w, height: h, transform: [scale as never] }]}
    />
  );

  const map = (
    <View
      style={{ width: wide, height: tall, overflow: 'hidden' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View
        style={{
          width: W,
          height: H,
          left: Math.min(0, (wide - W * k) / 2),
          top: short ? -40 * k : Math.min(0, (tall - H * k) * 0.35),
          transform: [{ scale: k }],
          transformOrigin: '0 0',
        }}
      >
        <Image source={require('../../../assets/circle/map.jpg')} style={s.streets} />
        <Animated.View style={[s.dark, { opacity: step(b, 0.8, 1.7, [0, 0.8]) }]} />
        {/* The way to Marcus draws itself: down the street, then along the next. */}
        {bar(136, 224, 9, 158, { scaleY: step(b, 2.1, 3) })}
        {bar(136, 373, 112, 9, { scaleX: step(b, 3, 3.7) })}
        {PEOPLE.map((p) => (
          <View key={p.name} style={{ position: 'absolute', left: p.x, top: p.y }}>
            <Animated.View
              style={[
                s.ring,
                {
                  borderColor: p.color,
                  opacity: step(a, p.at + 0.4, p.at + 1.2, [0.9, 0]),
                  transform: [{ scale: step(a, p.at + 0.4, p.at + 1.2, [0, 1.2]) }],
                },
              ]}
            />
            <Animated.View
              style={{
                opacity: step(a, p.at, p.at + 0.12),
                transform: [
                  { translateY: step(a, p.at, p.at + 0.4, [-60, 0]) },
                  { scale: pop(a, p.at) },
                ],
              }}
            >
              <Face letters={p.letters} color={p.color} size={54} style={s.pin} />
            </Animated.View>
            {!!p.name && (
              <Animated.View
                style={[
                  s.name,
                  p.letters === 'S' ? { right: 60, justifyContent: 'flex-end' } : { left: 33 },
                  { opacity: step(a, p.at + 0.4, p.at + 0.7) },
                ]}
              >
                <View style={s.bubble}>
                  <Text maxFontSizeMultiplier={1} numberOfLines={1} style={s.nameText}>
                    {p.name}
                  </Text>
                </View>
              </Animated.View>
            )}
          </View>
        ))}
        <Animated.View style={[s.walk, { transform: [{ scale: pop(b, 3.7) }] }]}>
          <Text maxFontSizeMultiplier={1} style={s.walkText}>
            8 min walk
          </Text>
        </Animated.View>
      </View>
      {/* The map melts into the night under the words. */}
      {!beside && (
        <Svg width={wide} height={fade} style={{ position: 'absolute', bottom: 0 }}>
          <Defs>
            <LinearGradient id="circle-melt" x1="0" y1="0" x2="0" y2="1">
              <Stop offset={0} stopColor="#081F2D" stopOpacity={0} />
              <Stop offset={0.9} stopColor="#081F2D" stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width={wide} height={fade} fill="url(#circle-melt)" />
        </Svg>
      )}
      {/* Someone far away counts too. */}
      <Animated.View
        style={[
          s.far,
          { top: Math.max(insets.top, 14) + 6, marginLeft: insets.left },
          {
            opacity: step(a, 2.8, 3.2),
            transform: [{ translateX: step(a, 2.8, 3.4, [-50, 0]) }],
          },
        ]}
      >
        <Face letters="A" color="#9A6A00" size={42} />
        <View>
          <Text maxFontSizeMultiplier={1} style={s.nameText}>
            Aunt Carmen
          </Text>
          <Text
            maxFontSizeMultiplier={1}
            style={{ color: '#0B1A15', fontSize: 15, lineHeight: 19 }}
          >
            Atlanta, 605 mi
          </Text>
        </View>
      </Animated.View>
      <Animated.View
        style={[
          s.corner,
          // On a small map it would cover Marcus at the bottom, so it goes up in the corner.
          short
            ? { top: Math.max(insets.top, 14) + 6, right: insets.right + 14 }
            : { bottom: beside && height < 560 ? 14 : 34, left: insets.left, right: 0 },
          {
            opacity: step(b, 0.2, 0.5),
            transform: [{ translateY: step(b, 0.2, 0.6, [14, 0]) }],
          },
        ]}
      >
        <View style={s.signal}>
          <View style={s.bars}>
            {[8, 12, 16, 20].map((h, i) => (
              <Animated.View
                key={h}
                style={[
                  s.bar,
                  {
                    height: h,
                    opacity: step(b, 0.7 + (3 - i) * 0.17, 0.82 + (3 - i) * 0.17, [1, 0.22]),
                  },
                ]}
              />
            ))}
          </View>
          <Text maxFontSizeMultiplier={1} style={s.nameText}>
            No signal
          </Text>
        </View>
      </Animated.View>
    </View>
  );

  const words = (
    <View
      style={[
        s.words,
        {
          paddingBottom: Math.max(insets.bottom, 14) + 4,
          // Clear of the clock and camera down the side of a folding phone.
          paddingLeft: 22 + (beside ? 0 : insets.left),
          paddingRight: 22 + insets.right,
        },
        beside && { justifyContent: 'center' },
      ]}
    >
      <View style={{ gap: 12, alignItems: 'center' }}>
        <Text
          accessibilityRole="header"
          style={[
            sceneType.title,
            { textAlign: 'center' },
            beside && height < 560 && { fontSize: 27, lineHeight: 33 },
          ]}
        >
          {PAGES[page].title}
        </Text>
        <Text style={[sceneType.lead, { textAlign: 'center', fontSize: 19, lineHeight: 26 }]}>
          {PAGES[page].lead}
        </Text>
      </View>
      <View style={{ gap: 4, marginTop: beside ? (height < 560 ? 18 : 40) : 0 }}>
        <SceneDots count={2} at={page} />
        <SceneButton
          label={page ? 'Build my trusted circle' : 'Next'}
          onPress={() => (page ? props.onDone() : setPage(1))}
          style={{ marginTop: 12 }}
        />
        <SceneButton
          label={page ? 'Not now' : 'Skip'}
          kind="quiet"
          onPress={page ? props.onSkip : props.onDone}
        />
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, flexDirection: beside ? 'row' : 'column' }}>
      <StatusBar style="dark" />
      <NightSky />
      {map}
      {words}
    </View>
  );
}

const SHADOW = {
  shadowColor: '#000000',
  shadowOpacity: 0.3,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 3 },
  elevation: 5,
} as const;

const s = StyleSheet.create({
  streets: { position: 'absolute', width: 598, height: 528 },
  // As big as the streets: a short, wide map shows more of them than the drawing is wide.
  dark: { position: 'absolute', width: 598, height: 528, backgroundColor: '#0B2346' },
  route: {
    position: 'absolute',
    backgroundColor: '#2BC48F',
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    transformOrigin: '0 0',
  },
  ring: {
    position: 'absolute',
    left: -42,
    top: -42,
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
  },
  pin: { marginLeft: -27, marginTop: -27, borderWidth: 3, borderColor: '#FFFFFF', ...SHADOW },
  // The pin takes no room itself, so the name is given its own or it is squeezed to a sliver.
  name: { position: 'absolute', top: -16, width: 140, flexDirection: 'row' },
  bubble: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 11,
    paddingVertical: 5,
    ...SHADOW,
  },
  nameText: { color: '#0B1A15', fontSize: 16, fontWeight: '800', lineHeight: 21 },
  walk: {
    position: 'absolute',
    left: 156,
    top: 276,
    backgroundColor: '#0B6B4F',
    borderColor: '#FFFFFF',
    borderWidth: 3,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  walkText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  far: {
    position: 'absolute',
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 27,
    paddingVertical: 5,
    paddingLeft: 5,
    paddingRight: 16,
    ...SHADOW,
  },
  corner: { position: 'absolute', alignItems: 'center' },
  signal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  bar: { width: 5, borderRadius: 2, backgroundColor: '#0B1A15' },
  words: { flex: 1, justifyContent: 'space-between', paddingTop: 6 },
});
