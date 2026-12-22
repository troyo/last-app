// The look of setup: the opening film plays full screen behind every step, with white words
// and dark glass cards on top. One shared set of pieces, so every setup screen feels like
// the first one.
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { ReactNode } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { IconName, AppIcon, Text } from './ui';
import { Book, useBook } from './Book';
import { Film, FILM_DARK, Sunrise } from './Film';

const GROUND = '#050F0F'; // the bottom edge of every clip

/** Colors for anything drawn on top of the film. */
export const ON = {
  text: '#FFFFFF',
  soft: 'rgba(255,255,255,0.86)',
  card: 'rgba(8, 28, 24, 0.58)',
  edge: 'rgba(255,255,255,0.20)',
  line: 'rgba(255,255,255,0.16)',
  chip: 'rgba(255,255,255,0.16)',
  ink: '#0E2A21', // words on a white button
  glow: '#7BE3B4',
};

/**
 * The film, full screen, with everything else drawn over it. With `page` it is the welcome
 * film at that page; without, it is the film's last scene, for the steps that follow.
 * `dim` darkens the whole picture for pages with a lot to read.
 * On a folding phone held open the film fills the left page and the right one stays dark.
 */
export function Scene(props: { children: ReactNode; page?: number; dim?: number }) {
  const book = useBook();
  const { height } = useWindowDimensions();
  // Words can't shrink as much as the picture does, so on a short screen (iPhone SE, a closed
  // folding phone) the film moves up a little to keep the family clear of the headline.
  const lift = book ? 0 : Math.round(Math.min(64, Math.max(0, (760 - height) * 0.68)));
  return (
    <View style={{ flex: 1, backgroundColor: book ? '#071A20' : FILM_DARK }}>
      <StatusBar style="light" />
      <View
        style={[StyleSheet.absoluteFill, s.film, book && { right: '50%' }]}
        pointerEvents="none"
        // Screen readers skip the film: the page itself says what it shows.
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={[StyleSheet.absoluteFill, { top: -lift, bottom: lift }]}>
          {props.page === undefined ? <Sunrise /> : <Film page={props.page} />}
        </View>
        {lift > 0 && <Floor height={lift} />}
        {!!props.dim && !book && (
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(7, 24, 30, ${props.dim})` }]}
          />
        )}
      </View>
      {props.children}
    </View>
  );
}

/** The film's own dark ground, carried on down to the bottom of the screen. */
function Floor(props: { height: number }) {
  const soft = 70; // how far it reaches up into the picture to hide the edge
  return (
    <View style={[s.floor, { height: props.height + soft }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="film-floor" x1="0" y1="0" x2="0" y2="1">
            <Stop offset={0} stopColor={GROUND} stopOpacity={0} />
            <Stop
              offset={(soft / (props.height + soft)) * 0.92}
              stopColor={GROUND}
              stopOpacity={1}
            />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#film-floor)" />
      </Svg>
    </View>
  );
}

/** The white pill button from the first page, and its quiet see-through partner. */
export function SceneButton(props: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'quiet';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const quiet = props.kind === 'quiet';
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.btn,
        !quiet && { backgroundColor: '#FFFFFF' },
        (pressed || props.disabled) && {
          opacity: props.disabled ? 0.45 : 0.85,
        },
        props.style,
      ]}
    >
      <Text
        style={{
          color: quiet ? ON.text : ON.ink,
          fontSize: 17,
          fontWeight: quiet ? '700' : '800',
        }}
      >
        {props.label}
      </Text>
    </Pressable>
  );
}

/** A dark glass panel that sits on the film. */
export function Glass(props: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.glass, props.style]}>{props.children}</View>;
}

/** One tappable choice on the film: icon, title, a line under it, and a tick when chosen. */
export function SceneOption(props: {
  icon: IconName;
  title: string;
  sub?: string;
  /** Leave out for a row that just goes somewhere; true/false for a choice that can be ticked. */
  on?: boolean;
  onPress: () => void;
}) {
  const p = props;
  return (
    <Pressable
      onPress={p.onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!p.on }}
      style={({ pressed }) => [
        s.glass,
        s.option,
        p.on && {
          borderColor: '#FFFFFF',
          backgroundColor: 'rgba(8, 28, 24, 0.74)',
        },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={[s.optionIcon, p.on && { backgroundColor: '#FFFFFF' }]}>
        <AppIcon name={p.icon} size={24} color={p.on ? ON.ink : '#FFFFFF'} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: ON.text, fontSize: 17, fontWeight: '800' }}>{p.title}</Text>
        {!!p.sub && <Text style={{ color: ON.soft, fontSize: 15, lineHeight: 21 }}>{p.sub}</Text>}
      </View>
      <Ionicons
        name={
          p.on === undefined ? 'chevron-forward' : p.on ? 'checkmark-circle' : 'ellipse-outline'
        }
        size={p.on === undefined ? 20 : 26}
        color={p.on === false ? 'rgba(255,255,255,0.6)' : '#FFFFFF'}
      />
    </Pressable>
  );
}

/** The row of dots that shows how far through setup you are. */
export function SceneDots(props: { count: number; at: number }) {
  return (
    <View style={s.dots}>
      {Array.from({ length: props.count }, (_, i) => (
        <View
          key={i}
          style={[
            s.dot,
            {
              backgroundColor: i <= props.at ? '#FFFFFF' : 'rgba(255,255,255,0.4)',
              width: i === props.at ? 22 : 8,
            },
          ]}
        />
      ))}
    </View>
  );
}

export const sceneType = StyleSheet.create({
  title: { color: ON.text, fontSize: 32, fontWeight: '800', lineHeight: 38 },
  lead: { color: ON.soft, fontSize: 17, lineHeight: 25 },
  q: { color: ON.text, fontSize: 19, fontWeight: '800', marginTop: 10 },
});

const s = StyleSheet.create({
  film: { overflow: 'hidden' },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  side: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    padding: 28,
  },
  btn: {
    borderRadius: 999,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
  },
  glass: {
    backgroundColor: ON.card,
    borderColor: ON.edge,
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1.5,
  },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { height: 8, borderRadius: 4 },
});

/**
 * Setup screens on a folding phone held open: the film gets the left page to itself, and the
 * questions and buttons sit on the right page. On a normal phone it changes nothing.
 * `bare` leaves the left page with no words, for when the film itself is the story.
 */
export function SceneSpread(props: { children: ReactNode; bare?: boolean }) {
  const book = useBook();
  if (!book) return <>{props.children}</>;
  return (
    <Book
      plain
      night
      left={
        props.bare ? null : (
          <View style={s.side}>
            <Text style={{ color: ON.text, fontSize: 30, fontWeight: '800' }}>Last App</Text>
            <Text style={[sceneType.lead, { textAlign: 'center' }]}>
              Calm, clear steps that work with no signal.
            </Text>
          </View>
        )
      }
      right={props.children}
    />
  );
}

/**
 * Keeps a setup page's words clear of the clock, the camera and the bottom edge. The scene
 * itself runs edge to edge. An open book already leaves room at the sides, so only the top
 * and bottom are added there.
 */
export function SceneSafe({ children }: { children: ReactNode }) {
  const book = useBook();
  return (
    <SafeAreaView
      style={{ flex: 1 }}
      edges={book ? ['top', 'bottom'] : ['top', 'right', 'bottom', 'left']}
    >
      {children}
    </SafeAreaView>
  );
}
