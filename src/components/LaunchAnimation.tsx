import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './ui';

// Same green as the phone's own launch screen (app.json, expo-splash-screen).
const BG = '#0F5C42';
// The campfire is drawn on a 1024 grid (same as the app icon) and scaled down.
const S = 230;
const k = S / 1024;
// Where the flame sits on the logs, so it grows up from there.
const FLAME_BASE = 697 * k;
// How long the show runs before it fades away to the app.
const SHOW_MS = 760;
// Sparks: where each starts (on the 1024 grid), how far it drifts sideways, and how big it is.
const SPARKS = [
  { x: 470, drift: -70, size: 14 },
  { x: 560, drift: 60, size: 14 },
  { x: 430, drift: -150, size: 10 },
  { x: 600, drift: 140, size: 10 },
  { x: 515, drift: 20, size: 18 },
  { x: 500, drift: -30, size: 8 },
];

// Plays every time the app opens. The phone shows the cream badge with unlit logs; then the
// fire catches with a little bounce and a flicker, sparks fly up and out, and the name pops
// in. Well under a second, so the app opens fast. Tap to skip.
// While it fades out, taps go straight through to the screen underneath.
export function LaunchAnimation({ onDone, onReady }: { onDone: () => void; onReady?: () => void }) {
  const t = useRef(new Animated.Value(0)).current; // 0 → 1 over the show
  const out = useRef(new Animated.Value(1)).current; // whole screen fading away
  const [gone, setGone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const finished = useRef(false);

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
  const ready = () => {
    if (told.current) return;
    told.current = true;
    setDrawn(true);
    requestAnimationFrame(() => onReady?.());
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
          // No movement for people who asked for less: show it lit, then fade.
          t.setValue(1);
          setTimeout(() => leave(250), 400);
          return;
        }
        Animated.timing(t, {
          toValue: 1,
          duration: SHOW_MS,
          easing: Easing.linear,
          useNativeDriver: true,
        }).start(() => setTimeout(() => leave(200), 60));
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawn]);

  if (gone) return null;

  const span = (from: number, to: number, a: number, b: number) =>
    t.interpolate({ inputRange: [from, to], outputRange: [a, b], extrapolate: 'clamp' });
  // The flame leaps up from its base, overshoots like it just caught, then keeps flickering.
  const grow = t.interpolate({
    inputRange: [0.02, 0.26, 0.38, 0.5, 0.64, 0.78, 0.9, 1],
    outputRange: [0, 1.16, 0.93, 1.05, 0.98, 1.03, 0.99, 1],
    extrapolate: 'clamp',
  });
  // A small sway, so the fire looks alive and not like a picture being stretched.
  const sway = t.interpolate({
    inputRange: [0.26, 0.42, 0.58, 0.74, 0.9, 1],
    outputRange: ['0deg', '-3deg', '2.5deg', '-2deg', '1deg', '0deg'],
    extrapolate: 'clamp',
  });
  // The whole badge gives a little bump the moment the fire catches.
  const bump = t.interpolate({
    inputRange: [0, 0.2, 0.34, 0.5],
    outputRange: [1, 1, 1.05, 1],
    extrapolate: 'clamp',
  });
  const lift = FLAME_BASE - S / 2; // scale around the base, not the middle
  const spark = (i: number) => {
    const sp = SPARKS[i];
    // They burst out as the fire catches, one a beat after the other.
    const a = 0.2 + i * 0.07;
    const b = Math.min(a + 0.42, 1);
    return {
      left: sp.x * k,
      top: 330 * k,
      width: sp.size * k,
      height: sp.size * k,
      borderRadius: (sp.size / 2) * k,
      opacity: t.interpolate({
        inputRange: [a, a + 0.06, b],
        outputRange: [0, 1, 0],
        extrapolate: 'clamp',
      }),
      transform: [
        { translateX: span(a, b, 0, sp.drift * k) },
        { translateY: span(a, b, 0, -(190 + (i % 3) * 40) * k) },
        { scale: span(a, b, 1, 0.5) },
      ],
    };
  };

  const pic = { position: 'absolute' as const, left: 0, top: 0, width: S, height: S };

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, s.wrap, { opacity: out }]}
      pointerEvents={leaving ? 'none' : 'auto'}
    >
      <Pressable style={s.fill} onPress={() => leave(120)} accessibilityLabel="Last App is opening">
        <Animated.View style={{ width: S, height: S, transform: [{ scale: bump }] }}>
          <Animated.Image
            source={require('../../assets/launch-disc.png')}
            fadeDuration={0}
            style={pic}
          />
          <Animated.Image
            source={require('../../assets/launch-flame.png')}
            fadeDuration={0}
            style={[
              pic,
              {
                opacity: span(0.02, 0.1, 0, 1),
                transform: [
                  { translateY: lift },
                  { rotate: sway },
                  { scale: grow },
                  { translateY: -lift },
                ],
              },
            ]}
          />
          <Animated.Image
            source={require('../../assets/launch-logs.png')}
            onLoad={ready}
            onError={ready}
            fadeDuration={0}
            style={pic}
          />
          {SPARKS.map((_, i) => (
            <Animated.View key={i} style={[s.spark, spark(i)]} />
          ))}
        </Animated.View>
        {/* The words hang below the middle so the badge stays exactly where the
            phone's own launch screen drew it. No jump when we take over. */}
        <View style={s.words} pointerEvents="none">
          <Animated.View
            style={{
              opacity: span(0.34, 0.52, 0, 1),
              transform: [
                { translateY: span(0.34, 0.56, 14, 0) },
                // The name pops in a touch too big and settles.
                {
                  scale: t.interpolate({
                    inputRange: [0.34, 0.52, 0.66],
                    outputRange: [0.9, 1.05, 1],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            }}
          >
            <Text style={s.name}>Last App</Text>
          </Animated.View>
          <Animated.View style={{ opacity: span(0.5, 0.74, 0, 1) }}>
            <Text style={s.line}>Ready when nothing else works</Text>
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: BG, zIndex: 100 },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  words: { position: 'absolute', left: 0, right: 0, top: '50%', marginTop: S / 2 + 4 },
  spark: { position: 'absolute', backgroundColor: '#FFD36B' },
  name: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', textAlign: 'center' },
  line: { color: '#E4F1EA', fontSize: 17, fontWeight: '600', marginTop: 4, textAlign: 'center' },
});
