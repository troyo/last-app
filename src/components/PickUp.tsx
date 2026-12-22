// "Pick up where you left off": the guide someone was in the middle of, one tap away on Home
// and on Emergency. A phone call or a dropped phone shouldn't cost them their place.
// The X or a swipe to either side clears it.
import { ReactNode, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  PanResponder,
  useWindowDimensions,
} from 'react-native';
import { SHOW_ME } from '../lib/show-me';
import { clearLeftOff, LeftOff } from '../lib/left-off';
import { findQuickHelp } from '../lib/quick-help';
import { guidePicture, PhotoRow } from './blocks';

export function PickUp(props: { left: LeftOff | null; onPress: (id: string) => void }) {
  const { left } = props;
  const card = left && findQuickHelp(left.id);
  if (!left || !card) return null;
  const total = SHOW_ME[left.id]?.length ?? card.steps.length;
  // Saved by an older version of the app: the last step means they finished it.
  if (left.step >= total - 1) return null;
  return (
    <SwipeAway key={left.at}>
      {(clear) => (
        <PhotoRow
          strong
          picture={guidePicture(left.id, left.step)}
          title={card.title}
          sub={`Continue at step ${left.step + 1}`}
          onPress={() => props.onPress(left.id)}
          onClear={clear}
        />
      )}
    </SwipeAway>
  );
}

let still = false;
AccessibilityInfo.isReduceMotionEnabled()
  .then((on) => (still = on))
  .catch(() => {});

/** Follows the finger sideways. Far or fast enough and it slides off, then the page closes up. */
function SwipeAway(props: { children: (clear: () => void) => ReactNode }) {
  const { width } = useWindowDimensions();
  const x = useRef(new Animated.Value(0)).current;
  const room = useRef(new Animated.Value(1)).current;
  const tall = useRef(0);
  const going = useRef(false);
  /** The card's height, held only while the page closes up over it. */
  const [closing, setClosing] = useState(0);

  const { pan, clear } = useMemo(() => {
    const leave = (side: 1 | -1) => {
      if (going.current) return;
      going.current = true;
      if (still) return clearLeftOff();
      setClosing(tall.current);
      Animated.sequence([
        Animated.timing(x, {
          toValue: side * width,
          duration: 200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.timing(room, {
          toValue: 0,
          duration: 180,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
      ]).start(() => clearLeftOff());
    };
    const settle = () => {
      if (!going.current)
        Animated.spring(x, { toValue: 0, bounciness: 0, useNativeDriver: false }).start();
    };
    return {
      clear: () => leave(-1),
      pan: PanResponder.create({
        // A little sooner than the swipe between tabs, so on this card the card moves instead.
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          if (!going.current) x.setValue(g.dx);
        },
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) > 90 || (Math.abs(g.dx) > 30 && Math.abs(g.vx) > 0.5))
            leave(g.dx < 0 ? -1 : 1);
          else settle();
        },
        onPanResponderTerminate: settle,
      }),
    };
  }, [room, width, x]);

  return (
    <Animated.View
      {...pan.panHandlers}
      onLayout={(e) => {
        if (!going.current) tall.current = e.nativeEvent.layout.height;
      }}
      style={[
        { transform: [{ translateX: x }] },
        closing > 0 && {
          height: room.interpolate({ inputRange: [0, 1], outputRange: [0, closing] }),
          // The space between cards goes with it, so nothing jumps at the end.
          marginBottom: room.interpolate({ inputRange: [0, 1], outputRange: [-13, 0] }),
        },
      ]}
    >
      {props.children(clear)}
    </Animated.View>
  );
}
