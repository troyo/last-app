// Swipe left or right on a tab page to move to the tab beside it. The page follows the
// finger, and the next one glides in from the side it came from.
import { router, useFocusEffect } from 'expo-router';
import { ReactNode, useCallback, useMemo, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, PanResponder } from 'react-native';

/** The tabs in the order they sit in the bar, with the address of each. */
export const TABS = [
  { name: 'index', href: '/' },
  { name: 'search', href: '/search' },
  { name: 'emergency', href: '/emergency' },
  { name: 'maps', href: '/maps' },
  { name: 'my-plan', href: '/my-plan' },
] as const;
export type TabName = (typeof TABS)[number]['name'];

/** Which side the next page glides in from: 1 is the right, -1 the left, 0 no glide. */
let from: -1 | 0 | 1 = 0;
let still = false;
AccessibilityInfo.isReduceMotionEnabled()
  .then((on) => (still = on))
  .catch(() => {});

export function TabSwipe({ tab, children }: { tab: TabName; children: ReactNode }) {
  const x = useRef(new Animated.Value(0)).current;
  const at = TABS.findIndex((k) => k.name === tab);

  useFocusEffect(
    useCallback(() => {
      const side = from;
      from = 0;
      if (!side || still) {
        x.setValue(0);
        return () => x.setValue(0);
      }
      x.setValue(side * 90);
      const glide = Animated.timing(x, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });
      glide.start();
      return () => {
        glide.stop();
        x.setValue(0);
      };
    }, [x]),
  );

  const pan = useMemo(() => {
    const settle = () =>
      Animated.spring(x, { toValue: 0, bounciness: 0, useNativeDriver: true }).start();
    return PanResponder.create({
      // Only a clearly sideways drag. Scrolling up and down is never touched.
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 18 && Math.abs(g.dx) > Math.abs(g.dy) * 2.2,
      onPanResponderMove: (_, g) => {
        const next = TABS[at + (g.dx < 0 ? 1 : -1)];
        // At either end there is nowhere to go, so the page only gives a little.
        x.setValue(g.dx * (next ? 0.45 : 0.12));
      },
      onPanResponderRelease: (_, g) => {
        const step = g.dx < 0 ? 1 : -1;
        const next = TABS[at + step];
        if (next && (Math.abs(g.dx) > 70 || Math.abs(g.vx) > 0.5)) {
          from = step;
          router.navigate(next.href);
        } else settle();
      },
      onPanResponderTerminate: settle,
    });
  }, [at, x]);

  return (
    <Animated.View
      {...pan.panHandlers}
      style={{ flex: 1, transform: [{ translateX: x }] }}
    >
      {children}
    </Animated.View>
  );
}
