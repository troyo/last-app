// The family plan's own pictures: a red beacon that pulses like a light on a tower, and three
// small drawings for its steps. Drawn here (not from the icon set) so the plan has its own look.
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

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

/** Small two-color drawings for the steps: white lines, one red accent each. */
export function PlanArt({ name, size = 44 }: { name: 'people' | 'meet' | 'send'; size?: number }) {
  const W = '#FFFFFF';
  const R = BEACON_RED;
  const line = {
    stroke: W,
    strokeWidth: 3,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;
  return (
    <View style={[s.art, { width: size, height: size, borderRadius: size * 0.3 }]}>
      <Svg width={size * 0.68} height={size * 0.68} viewBox="0 0 48 48">
        {name === 'people' && (
          <>
            <Circle cx={17} cy={15} r={7} fill="none" {...line} />
            <Path d="M4 41c0-8 6-13 13-13s13 5 13 13" fill="none" {...line} />
            <Circle cx={35} cy={18} r={5.5} fill={R} />
            <Path d="M30 41c0-6 3-10 8-10 4 0 7 3 8 8" fill="none" {...line} stroke={R} />
          </>
        )}
        {name === 'meet' && (
          <>
            <Path d="M24 44s14-13 14-24a14 14 0 1 0-28 0c0 11 14 24 14 24z" fill="none" {...line} />
            <Circle cx={24} cy={20} r={5.5} fill={R} />
          </>
        )}
        {name === 'send' && (
          <>
            <Rect x={5} y={9} width={38} height={26} rx={7} fill="none" {...line} />
            <Path d="M15 35l-3 8 11-8" fill="none" {...line} />
            <Circle cx={16} cy={22} r={2.6} fill={R} />
            <Circle cx={24} cy={22} r={2.6} fill={R} />
            <Circle cx={32} cy={22} r={2.6} fill={R} />
          </>
        )}
      </Svg>
    </View>
  );
}

const s = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 2, borderColor: BEACON_RED },
  art: { backgroundColor: '#1C1C1E', alignItems: 'center', justifyContent: 'center' },
});
