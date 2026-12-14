// The family plan's mark: a small red beacon that pulses like a light on a tower.
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

export const BEACON_RED = '#FF3B30';

/** A blinking red light with rings moving out from it. Still, if the phone asks for less motion. */
export function Beacon({ size = 150 }: { size?: number }) {
  const ring = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const blink = useRef(new Animated.Value(1)).current;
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
              Animated.delay(i * 700),
              Animated.timing(v, {
                toValue: 1,
                duration: 2100,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
              }),
              Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
            ]),
          ),
        );
        loops.push(
          Animated.loop(
            Animated.sequence([
              Animated.timing(blink, { toValue: 0.35, duration: 700, useNativeDriver: true }),
              Animated.timing(blink, { toValue: 1, duration: 700, useNativeDriver: true }),
            ]),
          ),
        );
        loops.forEach((l) => l.start());
      });
    return () => {
      stopped = true;
      loops.forEach((l) => l.stop());
    };
  }, [ring, blink]);
  const dot = size * 0.2;
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityLabel="A red beacon light"
    >
      {/* Faint fixed rings, so there is a picture even with motion off. */}
      {[0.55, 0.85].map((k) => (
        <View
          key={k}
          style={[s.ring, { width: size * k, height: size * k, borderRadius: size, opacity: 0.22 }]}
        />
      ))}
      {ring.map((v, i) => (
        <Animated.View
          key={i}
          style={[
            s.ring,
            {
              width: size,
              height: size,
              borderRadius: size,
              opacity: v.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.8, 0] }),
              transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }],
            },
          ]}
        />
      ))}
      <Animated.View
        style={{
          width: dot,
          height: dot,
          borderRadius: dot,
          backgroundColor: BEACON_RED,
          opacity: blink,
          shadowColor: BEACON_RED,
          shadowOpacity: 0.9,
          shadowRadius: 18,
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 2, borderColor: BEACON_RED },
});
