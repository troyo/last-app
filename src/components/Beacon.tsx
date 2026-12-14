// The family plan's mark: a steady red light that breathes slowly and sends out soft rings,
// like a lighthouse you can count on. Calm on purpose; it should never read as an alarm.
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

export const BEACON_RED = '#FF3B30';
const HALO = '#FF6B5E';

const RING_MS = 3600;
const BREATH_MS = 1800;

/** A glowing light with slow rings moving out from it. Still, if the phone asks for less motion. */
export function Beacon({ size = 150 }: { size?: number }) {
  const ring = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const breath = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let loops: Animated.CompositeAnimation[] = [];
    let stopped = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((still) => {
        if (still || stopped) return;
        loops = ring.map((v, i) =>
          Animated.loop(
            Animated.sequence([
              Animated.delay((i * RING_MS) / 3),
              Animated.timing(v, {
                toValue: 1,
                duration: RING_MS,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
              }),
              Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
              Animated.delay(((2 - i) * RING_MS) / 3),
            ]),
          ),
        );
        loops.push(
          Animated.loop(
            Animated.sequence([
              Animated.timing(breath, {
                toValue: 1,
                duration: BREATH_MS,
                easing: Easing.inOut(Easing.sin),
                useNativeDriver: true,
              }),
              Animated.timing(breath, {
                toValue: 0,
                duration: BREATH_MS,
                easing: Easing.inOut(Easing.sin),
                useNativeDriver: true,
              }),
            ]),
          ),
        );
        loops.forEach((l) => l.start());
      });
    return () => {
      stopped = true;
      loops.forEach((l) => l.stop());
    };
  }, [ring, breath]);
  const dot = size * 0.2;
  const halo = size * 0.56;
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityLabel="A glowing beacon light"
    >
      {/* Faint fixed rings, so there is a picture even with motion off. */}
      {[0.62, 0.92].map((k) => (
        <View
          key={k}
          style={[s.ring, { width: size * k, height: size * k, borderRadius: size, opacity: 0.14 }]}
        />
      ))}
      {ring.map((v, i) => (
        <Animated.View
          key={i}
          style={[
            s.wave,
            {
              width: size,
              height: size,
              borderRadius: size,
              opacity: v.interpolate({ inputRange: [0, 0.12, 1], outputRange: [0, 0.42, 0] }),
              transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.22, 1] }) }],
            },
          ]}
        />
      ))}
      {/* The soft glow around the light, growing and easing back like slow breathing. */}
      {[1, 0.72, 0.48].map((k) => (
        <Animated.View
          key={k}
          style={{
            position: 'absolute',
            width: halo * k,
            height: halo * k,
            borderRadius: halo,
            backgroundColor: HALO,
            opacity: breath.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.2] }),
            transform: [
              { scale: breath.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1.12] }) },
            ],
          }}
        />
      ))}
      <View
        style={{
          width: dot,
          height: dot,
          borderRadius: dot,
          backgroundColor: BEACON_RED,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: BEACON_RED,
          shadowOpacity: 0.9,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 0 },
        }}
      >
        {/* A warm centre, so it looks lit from inside. */}
        <View
          style={{
            width: dot * 0.42,
            height: dot * 0.42,
            borderRadius: dot,
            backgroundColor: '#FFE3DC',
            opacity: 0.95,
          }}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 1.5, borderColor: HALO },
  wave: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: HALO,
    backgroundColor: 'rgba(255,107,94,0.10)',
  },
});
