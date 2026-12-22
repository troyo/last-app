// Small shared building blocks so every screen looks and feels the same.
import { memo, ReactNode, useEffect, useId, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text as RNText,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Art, ART, ART_DARK } from '../lib/art';
import { SYMBOL_NAME, SYMBOL_PATH } from '../lib/symbol-paths';
import { BOOK_EDGE, SPINE, useBook, useBookPages } from './Book';
import { TabName, TabSwipe } from './TabSwipe';
import { useTextScale } from '../lib/text-scale';
import { GRADIENTS, Hue, hueOf, useDark, useNight, useTheme } from '../lib/theme';

// Type. The phone's own typeface (San Francisco on iPhone, Roboto on Android) is the one
// people read all day, so it is the easiest to read here too.
//
// Two rules keep every screen legible without each screen having to think about it:
//   1. Nothing is smaller than 15pt, and everyday text is at least 16pt.
//   2. Only headlines are extra bold. Smaller text steps down a weight so pages don't shout.
const MIN_SIZE: Record<number, number> = { 12: 14, 12.5: 14, 13: 15, 14: 15, 15: 16 };
const CALMER: Record<string, string> = { '900': '700', '800': '700', '700': '600', bold: '600' };

/** Drop-in replacement for React Native's Text that applies the app's type rules. */
export function Text({ style, ...rest }: TextProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  const asked = flat.fontSize ?? 16;
  // "Bigger text" in Settings grows everything. Headlines grow a little less than body
  // text: they are already big, and they are the first thing to spill out of a card.
  const scale = useTextScale();
  const base = MIN_SIZE[asked] ?? asked;
  const size = Math.round(base * (base >= 24 ? 1 + (scale - 1) * 0.5 : scale) * 10) / 10;
  const weight = String(flat.fontWeight ?? '400');
  const headline = base >= 20;
  return (
    <RNText
      // If the phone is set to extra-large text, grow a little but never so
      // much that words spill out of their cards.
      maxFontSizeMultiplier={1.25}
      {...rest}
      style={[
        flat,
        {
          fontSize: size,
          fontWeight: (headline ? weight : (CALMER[weight] ?? weight)) as TextStyle['fontWeight'],
          // Keep the line height roomy when the size was bumped up.
          lineHeight: flat.lineHeight
            ? Math.max(Math.round(flat.lineHeight * (size / base)), Math.round(size * 1.3))
            : undefined,
          letterSpacing: flat.letterSpacing ?? (headline ? -0.3 : 0),
        },
      ]}
    />
  );
}

export function Button(props: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'quiet' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** An icon before the words, e.g. 'download', so the button says what it does at a glance. */
  icon?: IconName;
}) {
  const t = useTheme();
  const kind = props.kind ?? 'primary';
  const color =
    kind === 'primary'
      ? t.accentText
      : kind === 'secondary'
        ? t.text
        : kind === 'danger'
          ? t.bad
          : t.muted;
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.btn,
        props.icon && s.btnRow,
        kind === 'primary' && { backgroundColor: t.accent },
        kind === 'secondary' && { backgroundColor: t.soft },
        (pressed || props.disabled) && { opacity: props.disabled ? 0.4 : 0.8 },
        props.style,
      ]}
    >
      {props.icon && <AppIcon name={props.icon} size={22} color={color} />}
      <Text
        style={[
          s.btnText,
          { color },
          (kind === 'quiet' || kind === 'danger') && { fontWeight: '700', fontSize: 16 },
        ]}
      >
        {props.label}
      </Text>
    </Pressable>
  );
}

export function Card(props: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  /** What a screen reader says, when the words inside aren't enough. */
  label?: string;
}) {
  const t = useTheme();
  const isDark = useDark();
  // Frosted glass: see-through white with a bright rim and a soft lift.
  const style = [
    s.card,
    { backgroundColor: t.card, borderColor: t.cardEdge },
    isDark && { shadowOpacity: 0 },
    props.style,
  ];
  if (!props.onPress) return <View style={style}>{props.children}</View>;
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      style={({ pressed }) => [
        ...style,
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
      ]}
    >
      {props.children}
    </Pressable>
  );
}

// Icon names are the app's own words for pictures (mostly MaterialCommunityIcons names).
// Most draw as a filled Material Symbol (see tools/icons); the rest fall back to the old set.
export type IconName = keyof typeof MaterialCommunityIcons.glyphMap | (string & {});

/** One icon, drawn the same way everywhere. */
// Icons and color fills are drawn hundreds of times and only depend on what they are handed,
// so each is remembered: when a screen redraws, the ones that didn't change are left alone.
export const AppIcon = memo(function AppIcon(props: {
  name: IconName;
  size?: number;
  color: string;
}) {
  const size = props.size ?? 24;
  const ms = SYMBOL_NAME[props.name];
  const d = ms ? SYMBOL_PATH[ms] : undefined;
  if (d) {
    return (
      <Svg width={size} height={size} viewBox="0 -960 960 960">
        <Path d={d} fill={props.color} />
      </Svg>
    );
  }
  return (
    <MaterialCommunityIcons
      name={props.name as keyof typeof MaterialCommunityIcons.glyphMap}
      size={size}
      color={props.color}
    />
  );
});

/** The deep red of the few buttons that are about staying alive. White words read well on it. */
export const ALARM: [string, string] = ['#D8392E', '#B8231A'];

/**
 * An icon on a soft rounded square. One calm green everywhere, and red only for the red hue,
 * so color means something: red is urgent, everything else is not. `color`/`tint` still say
 * which hue a card has, so call sites didn't have to change.
 */
export const IconTile = memo(function IconTile(props: {
  name: IconName;
  color?: string;
  tint?: string;
  hue?: Hue;
  size?: number;
}) {
  const t = useTheme();
  const size = props.size ?? 48;
  const hue = props.hue ?? hueOf(props.color ?? '') ?? hueOf(props.tint ?? '') ?? 'green';
  const red = hue === 'red';
  return (
    <View
      style={[
        s.tile,
        {
          width: size,
          height: size,
          borderRadius: size * 0.3,
          backgroundColor: red ? t.dangerTint : t.soft,
        },
      ]}
    >
      <AppIcon name={props.name} size={size * 0.6} color={red ? t.bad : t.accent} />
    </View>
  );
});

/** A small color picture: on a soft round light by day, straight on the tile in dark mode. */
export const ColorIcon = memo(function ColorIcon(props: {
  name: Art;
  size?: number;
  /** Just the picture, with no circle behind it. */
  bare?: boolean;
}) {
  const isDark = useDark();
  const night = useNight();
  const size = props.size ?? 54;
  const bare = props.bare || isDark || night;
  return (
    <View
      style={[
        s.tile,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bare ? 'transparent' : '#EAF6F0',
        },
      ]}
    >
      <Image
        source={(isDark || night ? ART_DARK : ART)[props.name]}
        accessibilityIgnoresInvertColors
        // With no circle behind it, it can use the whole space.
        style={{
          width: size * (bare ? 0.98 : 0.84),
          height: size * (bare ? 0.98 : 0.84),
          opacity: night ? 0.75 : 1,
        }}
        resizeMode="contain"
      />
    </View>
  );
});

/**
 * A glass tile with its icon centered on top and the label centered underneath.
 * Used for every grid of choices (emergencies, situations, topics) so they all line up.
 * `alarm` fills it red, for the few things that can't wait.
 */
export function Tile(props: {
  /** Drawn when there is no color picture for it. */
  icon?: IconName;
  /** The small color picture, for everything but the red tiles. */
  art?: Art;
  hue?: Hue;
  title: string;
  sub?: string;
  onPress: () => void;
  small?: boolean;
  alarm?: boolean;
  /** Says "Unlimited" under the name. */
  locked?: boolean;
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  // The tile has a fixed height so a grid lines up. With bigger text (Settings) that height
  // becomes a floor instead: the tile grows to hold its words, and the others in its row
  // stretch to match, so nothing spills out or gets cut.
  const scale = useTextScale();
  const line = props.small && !props.alarm ? 19 : 22;
  const extra = props.sub || props.locked ? 20 : 0;
  const base = (props.small ? (props.art ? 120 : 110) : 122) + extra;
  const taller = Math.ceil((scale - 1) * (line * 2 + extra));
  const color = props.alarm ? '#FFFFFF' : t.text;
  const night = useNight();
  return (
    <Card
      onPress={props.onPress}
      label={props.label}
      style={[
        props.small ? s.tileSmall : s.tileBig,
        { height: base },
        taller > 0 && { height: undefined, minHeight: base + taller, flexGrow: 1 },
        props.alarm && s.tileAlarm,
        // Red on the button itself, so it is red even if nothing drawn on top of it shows up.
        props.alarm && { backgroundColor: night ? NIGHT_FILL[1] : ALARM[1] },
        props.style,
      ]}
    >
      {props.alarm && <Gradient colors={ALARM} radius={props.small ? 21 : 23} />}
      <View>
        {props.art ? (
          <ColorIcon name={props.art} />
        ) : (
          <AppIcon
            name={props.icon ?? 'help'}
            size={props.alarm ? 40 : 34}
            color={props.alarm ? '#FFFFFF' : t.accent}
          />
        )}
      </View>
      <Text
        style={{
          color,
          fontSize: props.alarm ? 18 : props.small ? 15 : 17,
          fontWeight: props.alarm ? '800' : '700',
          lineHeight: line,
          textAlign: 'center',
        }}
        // One long word shrinks to fit its line: over two lines iOS would break it instead.
        numberOfLines={props.title.includes(' ') ? 2 : 1}
        // With bigger text on a small iPhone, shrink a touch before cutting a word off.
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {props.title}
      </Text>
      {(!!props.sub || props.locked) && (
        <Text
          style={{
            color: props.locked ? t.accent : t.muted,
            fontSize: 15,
            fontWeight: props.locked ? '700' : '400',
            textAlign: 'center',
          }}
          numberOfLines={1}
        >
          {props.locked ? 'Unlimited' : props.sub}
        </Text>
      )}
    </Card>
  );
}

/**
 * Fills its parent exactly. Drawings are given their real size in points: on iPhone a
 * drawing sized in percent only fills the size it had on its very first frame.
 */
function Fill(props: {
  children: (w: number, h: number) => ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, props.style]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (!size || size.w !== width || size.h !== height) setSize({ w: width, h: height });
      }}
    >
      {size && size.w > 0 && size.h > 0 && props.children(size.w, size.h)}
    </View>
  );
}

/** A two-tone fill for a colored widget: put it first inside a View with overflow hidden. */
// What colored fills become in night mode: nearly black, so the words on them stay clear.
const NIGHT_FILL: [string, string] = ['#2A2A2A', '#1C1C1C'];

export const Gradient = memo(function Gradient(props: {
  hue?: Hue;
  colors?: [string, string];
  radius?: number;
}) {
  // Night mode: a bright fill would wash out the white words on it, and cost battery.
  const night = useNight();
  const [top, bottom] = night ? NIGHT_FILL : (props.colors ?? GRADIENTS[props.hue ?? 'green']);
  const id = `w${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    // The plain color underneath is what keeps white words readable: a phone can fail to draw
    // the two-tone drawing on top (seen in build 28, red buttons came out white).
    <Fill style={{ backgroundColor: bottom, borderRadius: props.radius ?? 0 }}>
      {(w, h) => (
        <Svg width={w} height={h}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0.6" y2="1">
              <Stop offset="0" stopColor={top} />
              <Stop offset="1" stopColor={bottom} />
            </LinearGradient>
          </Defs>
          <Rect width={w} height={h} rx={props.radius ?? 0} fill={`url(#${id})`} />
        </Svg>
      )}
    </Fill>
  );
});

/**
 * Extra room a tab page needs at its top and bottom. On iPhone the system already moves
 * scrolling pages clear of the clock and the floating tab bar, so only a little is added.
 */
export const TAB_PAGE = Platform.OS === 'ios' ? { top: 6, bottom: 24 } : { top: 14, bottom: 120 };

/** A page heading in the big, tight style used at the top of tab pages. */
export function PageTitle(props: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={[
        { color: t.text, fontSize: 36, fontWeight: '800', lineHeight: 42, letterSpacing: -1 },
        props.style,
      ]}
    >
      {props.children}
    </Text>
  );
}

/**
 * The soft wash of color behind every page: mint, sunlight and sky, fading into a calm
 * light page (or a deep, softly lit one in dark mode). Drawn once per screen.
 */
// Wraps a tab page so it has its own backdrop. On iPhone the system's tab container is
// opaque, so the backdrop the root layout draws can't show through to tab pages.
//
// A closed folding phone puts its clock and the tabs in a column down the right side: the
// page stays out from under it, and the backdrop still runs to the edge behind them. (An
// open book makes its own room.)
//
// `tab` is the page's own name: swipe left or right anywhere on it for the tab beside it.
// The map leaves it out, because a swipe there moves the map.
export function TabPage(props: {
  children: ReactNode;
  tab?: TabName;
  /** The page runs edge to edge and keeps its own words clear of the sides. */
  wide?: boolean;
}) {
  const { children, tab, wide } = props;
  const { left, right } = useSafeAreaInsets();
  const book = useBook();
  const page = (
    <View style={[{ flex: 1 }, !book && !wide && { paddingLeft: left, paddingRight: right }]}>
      {children}
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      <Backdrop />
      {tab ? <TabSwipe tab={tab}>{page}</TabSwipe> : page}
    </View>
  );
}

export const Backdrop = memo(function Backdrop() {
  const isDark = useDark();
  const night = useNight();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glows = isDark
    ? [
        { x: '10%', y: '4%', r: '60%', c: '#1E6B50', o: 0.55 },
        { x: '95%', y: '10%', r: '55%', c: '#6B4F1A', o: 0.35 },
        { x: '80%', y: '55%', r: '60%', c: '#1F3A6B', o: 0.35 },
        { x: '10%', y: '95%', r: '60%', c: '#5A2A2A', o: 0.3 },
      ]
    : [
        { x: '10%', y: '4%', r: '62%', c: '#A8E8CB', o: 0.9 },
        { x: '95%', y: '8%', r: '55%', c: '#FFD79A', o: 0.85 },
        { x: '82%', y: '52%', r: '62%', c: '#C8D9FF', o: 0.75 },
        { x: '12%', y: '94%', r: '62%', c: '#FFC9BF', o: 0.7 },
        { x: '92%', y: '96%', r: '50%', c: '#BFE6FF', o: 0.7 },
      ];
  // Night mode: plain black. Every lit pixel costs battery and night vision.
  if (night) {
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }]} />
    );
  }
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? '#0B1210' : '#F4F7F6' }]}
    >
      <Fill>
        {(w, h) => (
          <Svg width={w} height={h}>
            <Defs>
              {glows.map((g, i) => (
                <RadialGradient
                  key={i}
                  id={`bd${uid}${i}`}
                  cx={g.x}
                  cy={g.y}
                  rx={g.r}
                  ry={g.r}
                  fx={g.x}
                  fy={g.y}
                >
                  <Stop offset="0" stopColor={g.c} stopOpacity={g.o} />
                  <Stop offset="1" stopColor={g.c} stopOpacity={0} />
                </RadialGradient>
              ))}
            </Defs>
            {glows.map((_, i) => (
              <Rect key={i} width={w} height={h} fill={`url(#bd${uid}${i})`} />
            ))}
          </Svg>
        )}
      </Fill>
    </View>
  );
});

/**
 * The top of a page: back arrow, title and (optionally) the page's icon, all on one line,
 * so the page's own content starts right underneath instead of below an empty bar.
 */
export function TitleBar(props: { title: string; icon?: ReactNode }) {
  const t = useTheme();
  const { top, left, right } = useSafeAreaInsets();
  // Open like a book, the title bar is printed on the pages: back button and title at the
  // top of the left page (never across the fold), the icon at the top of the right page.
  const book = useBook();
  const pages = useBookPages();
  const edge = book ? BOOK_EDGE : 0;
  return (
    // Sideways or opened out, the camera and the tab rail sit down one side: keep clear of them.
    <View
      style={[
        s.bar,
        {
          paddingTop: Math.max(top, 18) + (book ? 8 : 4),
          marginLeft: left + edge,
          marginRight: right + edge,
        },
      ]}
    >
      <View
        style={[
          { flexDirection: 'row', alignItems: 'center', gap: 12 },
          book ? { width: pages.left - 18 - SPINE } : { flex: 1 },
        ]}
      >
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          style={({ pressed }) => [
            s.back,
            { backgroundColor: t.card, borderColor: t.cardEdge },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Ionicons name="chevron-back" size={24} color={t.text} />
        </Pressable>
        <Text
          style={{ color: t.text, fontSize: 24, fontWeight: '800', lineHeight: 29, flex: 1 }}
          numberOfLines={2}
          accessibilityRole="header"
        >
          {props.title}
        </Text>
      </View>
      {book && <View style={{ flex: 1 }} />}
      {props.icon}
    </View>
  );
}

/** Splits a step into the thing to do (first sentence) and the detail after it. */
function leadOf(step: string): [string, string] {
  const m = step.match(/^(.{8,90}?[.?!])\s+(.+)$/);
  return m ? [m[1], m[2]] : [step, ''];
}

/**
 * Steps to follow in order. One card, a big plain number down the left with a line joining
 * each step to the next, the action in bold and the detail in regular type under it.
 */
export function Steps(props: {
  steps: string[];
  /** Anything that belongs under a step: a timer, a drawing. */
  extra?: (index: number) => ReactNode;
  /** Use inside another card: drops this one's own card. */
  bare?: boolean;
}) {
  const t = useTheme();
  const rows = props.steps.map((step, i) => {
    const [lead, rest] = leadOf(step);
    const last = i === props.steps.length - 1;
    return (
      <View key={i} style={s.stepRow} accessible accessibilityLabel={`Step ${i + 1}. ${step}`}>
        <View style={s.stepRail}>
          <Text style={[s.stepNum, { color: t.accent }]}>{i + 1}</Text>
          {!last && <View style={[s.stepLine, { backgroundColor: t.border }]} />}
        </View>
        <View style={[s.stepBody, !last && { paddingBottom: 20 }]}>
          <Text style={[s.stepLead, { color: t.text }]}>{lead}</Text>
          {!!rest && <Text style={[s.stepRest, { color: t.text }]}>{rest}</Text>}
          {props.extra?.(i)}
        </View>
      </View>
    );
  });
  if (props.bare) return <View>{rows}</View>;
  return <Card style={{ paddingVertical: 18 }}>{rows}</Card>;
}

/** The one look for a safety warning: solid red like the Emergency buttons, what to do in big
 * words, then why. Use it once on a page, for the thing that can badly hurt someone. */
export function Warning(props: { title: string; why: string; onPress?: () => void }) {
  const night = useNight();
  const box = [s.warning, night && { backgroundColor: '#141414', borderColor: '#8A8A8A' }];
  const inside = (
    <>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', gap: 9 }}>
          <Ionicons name="warning" size={23} color="#FFFFFF" style={{ marginTop: 1 }} />
          <Text style={s.warningTitle}>{props.title}</Text>
        </View>
        <Text style={s.warningWhy}>{props.why}</Text>
      </View>
    </>
  );
  const label = `Warning. ${props.title}. ${props.why}`;
  if (!props.onPress)
    return (
      <View style={box} accessible accessibilityLabel={label}>
        {inside}
      </View>
    );
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [...box, pressed && { opacity: 0.85 }]}
    >
      {inside}
      <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
    </Pressable>
  );
}

const BULLET = {
  do: { icon: 'checkmark-circle', bad: false },
  dont: { icon: 'close-circle', bad: true },
  warn: { icon: 'alert-circle', bad: true },
  note: { icon: 'information-circle', bad: false },
  // A tip, not something done or safe: a plain arrow.
  tip: { icon: 'arrow-forward-circle-outline', bad: false },
} as const;

/** A list where order doesn't matter. Each line gets a clear icon and its own row. */
export function Bullets(props: { items: string[]; kind?: keyof typeof BULLET }) {
  const t = useTheme();
  const look = BULLET[props.kind ?? 'do'];
  return (
    <View>
      {props.items.map((item, i) => (
        <View
          key={item}
          style={[
            s.bulletRow,
            i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
          ]}
        >
          <Ionicons
            name={look.icon}
            size={22}
            color={look.bad ? t.bad : t.accent}
            style={{ marginTop: 1 }}
          />
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 24, flex: 1 }}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** Fades and slides its children in. `delay` staggers a list nicely. */
export function FadeIn(props: {
  children: ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 450,
      delay: props.delay ?? 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [v, props.delay]);
  return (
    <Animated.View
      style={[
        props.style,
        {
          opacity: v,
          transform: [
            {
              translateY: v.interpolate({
                inputRange: [0, 1],
                outputRange: [14, 0],
              }),
            },
          ],
        },
      ]}
    >
      {props.children}
    </Animated.View>
  );
}

/** A slow, gentle bob. Used on illustrations so the app feels alive. */
export function Float(props: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, {
          toValue: 1,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View
      style={[
        props.style,
        {
          transform: [
            {
              translateY: v.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -8],
              }),
            },
          ],
        },
      ]}
    >
      {props.children}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  btn: {
    paddingVertical: 16,
    paddingHorizontal: 22,
    borderRadius: 999,
    alignItems: 'center',
  },
  btnRow: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  btnText: { fontSize: 17, fontWeight: '800', textAlign: 'center' },
  card: {
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    // A soft lift instead of an outline.
    shadowColor: '#0B1A15',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  tile: { alignItems: 'center', justifyContent: 'center' },
  // Centered, so one-line and two-line names both sit well.
  tileBig: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    padding: 0,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 24,
  },
  tileSmall: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 0,
    paddingVertical: 10,
    paddingHorizontal: 5,
    borderRadius: 22,
  },
  tileAlarm: {
    borderColor: 'rgba(255,255,255,0.35)',
    shadowColor: '#B8231A',
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepRow: { flexDirection: 'row', gap: 12 },
  stepRail: { width: 30, alignItems: 'center' },
  stepNum: { fontSize: 26, fontWeight: '800', lineHeight: 30, fontVariant: ['tabular-nums'] },
  stepLine: { width: 2, flex: 1, borderRadius: 1, marginTop: 6, marginBottom: 6 },
  stepBody: { flex: 1, gap: 4 },
  stepLead: { fontSize: 18, fontWeight: '700', lineHeight: 26, paddingTop: 2 },
  stepRest: { fontSize: 17, lineHeight: 25 },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: '#B3311F',
  },
  warningTitle: { flex: 1, color: '#FFFFFF', fontSize: 20, fontWeight: '800', lineHeight: 25 },
  warningWhy: { color: '#FFFFFF', fontSize: 17, lineHeight: 23 },
  bulletRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 10 },
});
