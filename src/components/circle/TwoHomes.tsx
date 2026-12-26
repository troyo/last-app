// Your home and theirs on the same street at night, for every moment between two people: an
// invite that's waiting, one that's being opened, and the two of you finding each other. A home
// is dark until whoever lives there is in, so the picture says how far along you are.
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from 'expo-router';
import { ReactNode, useEffect, useState } from 'react';
import {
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
import { RoundButton } from '../blocks';
import { useBook } from '../Book';
import { useCalm } from '../Film';
import { ON, sceneType } from '../Scene';
import { Text } from '../ui';

/** The picture's own color at its head and foot, so the page carries on from it. */
const NIGHT = '#0B1A2C';
/** The picture's height for a width of 1, and what is where in it. */
const TALL = 0.875;
const THEIRS = { x: 0.262, y: 0.305 };
const YOURS = { x: 0.725, y: 0.52 };
const MIDDLE = (THEIRS.x + YOURS.x) / 2;
const PIN = 60;

const PICTURES = {
  both: require('../../../assets/circle/street-both.jpg'),
  yours: require('../../../assets/circle/street-yours.jpg'),
  theirs: require('../../../assets/circle/street-theirs.jpg'),
  none: require('../../../assets/circle/street-none.jpg'),
};

export function TwoHomes(props: {
  title: string;
  lead?: string;
  footer: ReactNode;
  onBack?: () => void;
  /** Whose windows are lit. */
  lit: keyof typeof PICTURES;
  /** What stands over each home. */
  them: ReactNode;
  you: ReactNode;
  /** A dotted line down the street, from your home to theirs. */
  line?: boolean;
}) {
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const wide = useBook() || width > height;

  const words = (
    <View style={s.words}>
      <Text accessibilityRole="header" style={[sceneType.title, s.middle]}>
        {props.title}
      </Text>
      {!!props.lead && <Text style={[sceneType.lead, s.middle, s.lead]}>{props.lead}</Text>}
    </View>
  );
  // Under the words, not under the clock of a folding phone.
  const sides = { paddingLeft: wide ? 0 : insets.left, paddingRight: insets.right };
  const foot = (
    <View style={sides}>
      <View style={[s.foot, { paddingBottom: Math.max(insets.bottom, 12) }]}>{props.footer}</View>
    </View>
  );
  const back = props.onBack && (
    <View style={{ position: 'absolute', top: insets.top + 8, left: 16 + insets.left }}>
      <RoundButton solid icon="chevron-back" label="Back" onPress={props.onBack} />
    </View>
  );
  const street = (w: number, h: number, left: number, right: number) => (
    <Street {...props} width={w} height={h} top={insets.top} left={left} right={right} />
  );

  return (
    <View style={{ flex: 1, backgroundColor: NIGHT }}>
      {focused && <StatusBar style="light" />}
      {wide ? (
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {street(Math.round(width / 2), height, insets.left, 0)}
          <View style={{ flex: 1 }}>
            <ScrollView
              bounces={false}
              contentContainerStyle={[s.center, sides, { paddingTop: insets.top }]}
            >
              {words}
            </ScrollView>
            {foot}
          </View>
        </View>
      ) : (
        <>
          <ScrollView bounces={false} contentInsetAdjustmentBehavior="never" style={{ flex: 1 }}>
            {street(
              width,
              Math.round(
                Math.min(height * (height < 700 && height > 600 ? 0.55 : 0.6), width * 1.4),
              ),
              insets.left,
              insets.right,
            )}
            <View style={sides}>{words}</View>
          </ScrollView>
          {foot}
        </>
      )}
      {back}
    </View>
  );
}

function Street(props: {
  width: number;
  height: number;
  top: number;
  /** Taken up at the sides by the clock and camera of a folding phone. */
  left: number;
  right: number;
  lit: keyof typeof PICTURES;
  them: ReactNode;
  you: ReactNode;
  line?: boolean;
}) {
  const { width: w, height: h, left, right } = props;
  const calm = useCalm();
  // Wide enough to set the two homes well apart, but never so big that the pin on theirs goes up
  // under the back button.
  const most = (h - PIN - 14 - props.top - 56) / (1 - THEIRS.y);
  const iw = Math.max(w, Math.min(w * 1.28, most / TALL));
  const ih = iw * TALL;
  const x = Math.max(w - iw, Math.min(0, (w + left - right) / 2 - MIDDLE * iw));
  // Open on two pages there is room under the picture too, so it sits in the middle of it.
  const y = h > ih * 1.5 ? (h - ih) / 2 : h - ih;
  const at = (p: { x: number; y: number }) => ({ x: x + p.x * iw, y: y + p.y * ih });
  const spot = (px: number, py: number) => `${x + px * iw} ${y + py * ih}`;

  const [clock] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (calm) return clock.setValue(1);
    const go = Animated.timing(clock, {
      toValue: 1,
      duration: 900,
      delay: 200,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });
    go.start();
    return () => go.stop();
  }, [calm, clock]);

  return (
    <View style={{ width: w, height: h, overflow: 'hidden' }}>
      <Image
        accessible={false}
        source={PICTURES[props.lit]}
        style={{ position: 'absolute', left: x, top: y, width: iw, height: ih }}
      />
      {props.line && (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: clock }]}>
          <Svg width={w} height={h}>
            <Path
              d={`M${spot(0.625, 0.7)}C${spot(0.5, 0.66)} ${spot(0.4, 0.6)} ${spot(0.355, 0.535)}S${spot(0.3, 0.47)} ${spot(0.262, 0.455)}`}
              stroke={ON.glow}
              strokeWidth={4.5}
              strokeLinecap="round"
              strokeDasharray="0.1 10"
              fill="none"
            />
          </Svg>
        </Animated.View>
      )}
      <Pin {...at(THEIRS)}>{props.them}</Pin>
      <Pin {...at(YOURS)}>{props.you}</Pin>
    </View>
  );
}

function Pin(props: { x: number; y: number; children: ReactNode }) {
  return (
    <View style={[s.pin, { left: props.x - 40, top: props.y - PIN - 14 }]}>
      {props.children}
      <View style={s.stem} />
    </View>
  );
}

/** Someone, or something, that isn't there yet. */
export function Blank(props: {
  letters?: string;
  icon?: 'add';
  /** Makes it a button, which says this out loud. */
  label?: string;
  onPress?: () => void;
  children?: ReactNode;
}) {
  const inside = props.icon ? (
    <Ionicons name={props.icon} size={32} color={ON.text} />
  ) : (
    (props.children ?? (
      <Text
        maxFontSizeMultiplier={1}
        style={{
          color: ON.text,
          fontSize: (props.letters ?? '').length > 1 ? 17 : 25,
          fontWeight: '800',
        }}
      >
        {props.letters}
      </Text>
    ))
  );
  if (!props.onPress) return <View style={s.blank}>{inside}</View>;
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      hitSlop={10}
      style={s.blank}
    >
      {inside}
    </Pressable>
  );
}

const s = StyleSheet.create({
  middle: { textAlign: 'center' },
  words: {
    paddingHorizontal: 26,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 10,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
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
  pin: { position: 'absolute', width: 80, alignItems: 'center' },
  stem: { width: 4, height: 14, backgroundColor: '#FFFFFF' },
  blank: {
    width: PIN,
    height: PIN,
    borderRadius: PIN / 2,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: '#FFFFFF',
    backgroundColor: NIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
