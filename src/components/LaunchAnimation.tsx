import * as Updates from 'expo-updates';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  ImageSourcePropType,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

// "First light". Plays every time the app opens: by day the sun comes up over the family from
// the opening film, and in the evening dusk falls and their campfire catches. It is made of
// still pictures that fade and move (tools/film/export-open.js draws them), so it is ready
// the moment the app is. Tap to skip.
// While it fades out, taps go straight through to the screen underneath.

// Same color and same name picture as the phone's own launch screen (app.json,
// expo-splash-screen), so nothing jumps when this takes over.
const BG = '#0A1830';
const NAME = 600;
// Versions up to 1.0.8 were built with the old green launch screen. An update sent to those
// phones starts from that green, so there's no flash between the two.
const OLD_GREEN = Updates.runtimeVersion === '1.0.8';

// How long the show runs before it fades away to the app.
const SHOW_MS = 1150;

// The scene is drawn on a grid 844 tall, with x counted from the middle.
const GRID = 844;
const ASPECT = 1152 / 1600;

const DAY = [
  require('../../assets/open/day.jpg'),
  require('../../assets/open/dawn.jpg'),
  require('../../assets/open/night.jpg'),
];
const EVENING = [
  require('../../assets/open/night.jpg'),
  require('../../assets/open/lit.jpg'),
  require('../../assets/open/dusk.jpg'),
];

/** Matches Home's greeting: it says "Good evening" from 6 PM. */
function isEvening(): boolean {
  const h = new Date().getHours();
  return h < 5 || h >= 18;
}

export function LaunchAnimation({ onDone, onReady }: { onDone: () => void; onReady?: () => void }) {
  const t = useRef(new Animated.Value(0)).current; // 0 → 1 over the show
  const out = useRef(new Animated.Value(1)).current; // whole screen fading away
  const [evening] = useState(isEvening);
  const [gone, setGone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const finished = useRef(false);
  const { width, height } = useWindowDimensions();

  const leave = (ms: number) => {
    if (finished.current) return;
    finished.current = true;
    setLeaving(true);
    Animated.timing(out, { toValue: 0, duration: ms, useNativeDriver: true }).start(() => {
      setGone(true);
      onDone();
    });
  };

  // The phone's own launch screen stays up until our pictures are really drawn, so there is
  // never an empty frame between the two. The show starts at that moment, not before.
  const [drawn, setDrawn] = useState(false);
  const told = useRef(false);
  const waiting = useRef(4); // the three scenes and the name
  const ready = () => {
    if (told.current) return;
    told.current = true;
    setDrawn(true);
    requestAnimationFrame(() => onReady?.());
  };
  const loaded = () => {
    waiting.current -= 1;
    if (waiting.current <= 0) ready();
  };
  useEffect(() => {
    const safety = setTimeout(ready, 600); // never wait forever on a picture
    return () => clearTimeout(safety);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!drawn) return;
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((calm) => {
        if (!alive) return;
        if (calm) {
          // No movement for people who asked for less: show the finished scene, then fade.
          t.setValue(1);
          setTimeout(() => leave(250), 500);
          return;
        }
        Animated.timing(t, {
          toValue: 1,
          duration: SHOW_MS,
          easing: Easing.linear,
          useNativeDriver: true,
        }).start(() => leave(260));
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawn]);

  if (gone) return null;

  const span = (from: number, to: number, a: number, b: number, easing?: (n: number) => number) =>
    t.interpolate({
      inputRange: [from, to],
      outputRange: [a, b],
      extrapolate: 'clamp',
      easing,
    });

  // Fill the screen with the scene. When some has to be cut off the top and bottom (a folding
  // phone held open), keep the sky for the name and the family above the bottom edge.
  const w = Math.max(width, height * ASPECT);
  const h = w / ASPECT;
  const k = h / GRID;
  const scene = { left: (width - w) / 2, top: -(h - height) * 0.47, width: w, height: h };
  /** A spot on the grid, in points inside the scene. */
  const at = (x: number, y: number, wide: number, high: number) => ({
    position: 'absolute' as const,
    left: w / 2 + x * k,
    top: y * k,
    width: wide * k,
    height: high * k,
  });

  const [last, middle, first] = evening ? EVENING : DAY;
  const picture = (
    source: ImageSourcePropType,
    opacity?: Animated.AnimatedInterpolation<number>
  ) => (
    <Animated.Image
      source={source}
      onLoad={loaded}
      onError={loaded}
      fadeDuration={0}
      style={[StyleSheet.absoluteFill, { width: w, height: h }, opacity && { opacity }]}
    />
  );

  // The flame. By day it is already burning and settles as the sun takes over; in the evening
  // it leaps up from the logs, overshoots like it just caught, then flickers.
  const burn = t.interpolate(
    evening
      ? {
          inputRange: [0.2, 0.36, 0.45, 0.56, 0.68, 0.8, 0.9, 1],
          outputRange: [0, 1.14, 0.94, 1.05, 0.98, 1.04, 0.98, 1],
          extrapolate: 'clamp',
        }
      : {
          inputRange: [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.85, 1],
          outputRange: [1, 1.05, 0.95, 0.98, 0.85, 0.82, 0.74, 0.76],
          extrapolate: 'clamp',
        }
  );
  const sway = t.interpolate({
    inputRange: [0, 0.2, 0.35, 0.5, 0.65, 0.8, 1],
    outputRange: ['0deg', '-2deg', '2.5deg', '-2deg', '2deg', '-1.5deg', '1deg'],
  });
  const lift = 29 * k; // from the middle of the flame's picture down to where it sits

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, s.wrap, { opacity: out }]}
      pointerEvents={leaving ? 'none' : 'auto'}
    >
      <Pressable style={s.fill} onPress={() => leave(120)} accessibilityLabel="Last App is opening">
        <Animated.View style={[s.scene, scene, { opacity: span(0, 0.12, 0, 1) }]}>
          {picture(last)}
          {!evening && (
            <>
              <Animated.View
                style={[
                  at(-34.6, 251.2, 55, 55),
                  s.sun,
                  {
                    borderRadius: 27.5 * k,
                    transform: [{ translateY: span(0.3, 1, 72 * k, 0, Easing.out(Easing.cubic)) }],
                  },
                ]}
              />
              <Animated.Image
                source={require('../../assets/open/ridge.png')}
                fadeDuration={0}
                style={at(-60, 240, 120, 180)}
              />
            </>
          )}
          {picture(middle, evening ? span(0.55, 0.95, 1, 0) : span(0.42, 0.85, 1, 0))}
          {picture(first, evening ? span(0.2, 0.62, 1, 0) : span(0.1, 0.5, 1, 0))}
          <Animated.Image
            source={require('../../assets/open/flame.png')}
            fadeDuration={0}
            style={[
              at(-30, 500, 60, 80),
              {
                transform: [
                  { translateY: lift },
                  { rotate: sway },
                  { scale: burn },
                  { translateY: -lift },
                ],
              },
            ]}
          />
        </Animated.View>
        {OLD_GREEN && (
          <Animated.View style={[s.green, { opacity: span(0, 0.16, 1, 0) }]}>
            <Animated.Image
              source={require('../../assets/launch-base.png')}
              fadeDuration={0}
              style={{ width: 230, height: 230 }}
            />
          </Animated.View>
        )}
        <Animated.Image
          source={require('../../assets/open/name.png')}
          onLoad={loaded}
          onError={loaded}
          fadeDuration={0}
          style={[s.name, OLD_GREEN && { opacity: span(0.12, 0.3, 0, 1) }]}
        />
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: BG, zIndex: 100, overflow: 'hidden' },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scene: { position: 'absolute' },
  sun: { backgroundColor: '#FFF4CD' },
  green: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0F5C42',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { width: NAME, height: NAME, flexShrink: 0 },
});
