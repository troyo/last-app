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

// Plays every time the app opens. The phone shows the cream badge with unlit logs; then the
// fire catches, a few sparks rise, and the name fades in. A little over a second. Tap to skip.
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
          setTimeout(() => leave(300), 700);
          return;
        }
        Animated.timing(t, {
          toValue: 1,
          duration: 1150,
          easing: Easing.linear,
          useNativeDriver: true,
        }).start(() => setTimeout(() => leave(240), 120));
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawn]);

  if (gone) return null;

  const span = (from: number, to: number, a: number, b: number) =>
    t.interpolate({ inputRange: [from, to], outputRange: [a, b], extrapolate: 'clamp' });
  // The flame grows from its base with a little overshoot, like it just caught.
  const grow = t.interpolate({
    inputRange: [0.08, 0.38, 0.5, 0.6],
    outputRange: [0, 1.08, 0.96, 1],
    extrapolate: 'clamp',
  });
  const lift = FLAME_BASE - S / 2; // scale around the base, not the middle
  const spark = (i: number, x: number) => {
    const a = 0.32 + i * 0.1;
    return {
      left: x * k,
      top: 330 * k,
      opacity: t.interpolate({
        inputRange: [a, a + 0.08, a + 0.35],
        outputRange: [0, 1, 0],
        extrapolate: 'clamp',
      }),
      transform: [{ translateY: span(a, a + 0.35, 0, -150 * k) }],
    };
  };

  const pic = { position: 'absolute' as const, left: 0, top: 0, width: S, height: S };

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, s.wrap, { opacity: out }]}
      pointerEvents={leaving ? 'none' : 'auto'}
    >
      <Pressable style={s.fill} onPress={() => leave(120)} accessibilityLabel="Last App is opening">
        <View style={{ width: S, height: S }}>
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
                opacity: span(0.08, 0.16, 0, 1),
                transform: [{ translateY: lift }, { scale: grow }, { translateY: -lift }],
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
          {[470, 560, 430, 600].map((x, i) => (
            <Animated.View key={i} style={[s.spark, spark(i, x)]} />
          ))}
        </View>
        {/* The words hang below the middle so the badge stays exactly where the
            phone's own launch screen drew it. No jump when we take over. */}
        <View style={s.words} pointerEvents="none">
          <Animated.View
            style={{
              opacity: span(0.5, 0.75, 0, 1),
              transform: [{ translateY: span(0.5, 0.75, 14, 0) }],
            }}
          >
            <Text style={s.name}>Last App</Text>
          </Animated.View>
          <Animated.View style={{ opacity: span(0.68, 0.95, 0, 1) }}>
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
  spark: {
    position: 'absolute',
    width: 14 * k,
    height: 14 * k,
    borderRadius: 7 * k,
    backgroundColor: '#FFD36B',
  },
  name: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', textAlign: 'center' },
  line: { color: '#E4F1EA', fontSize: 17, fontWeight: '600', marginTop: 4, textAlign: 'center' },
});
