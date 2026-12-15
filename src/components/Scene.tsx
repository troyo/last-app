// The look of setup: the opening film (night turning to morning over the cabin) plays
// full screen behind every step, with white words and dark glass cards on top. One shared
// set of pieces, so every setup screen feels like the first one.
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { ReactNode, useEffect } from 'react';
import { Image, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { IconName, AppIcon, Text } from './ui';
import { Book, useBook } from './Book';

export const NIGHT = '#1B3A4E'; // shown for the split second before the film starts

// The film plays night to morning and then back again (16 s), so the loop has no hard cut.
const FILM_SECONDS = 16;
// Where the film was when a setup screen last looked, shared by every Scene.
let seen: { at: number; when: number } | null = null;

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
 * The film, full screen, with everything else drawn over it.
 * `dim` darkens the whole picture for pages with a lot to read (0 = just the film and
 * the soft fade at the bottom, as on the very first page).
 */
export function Scene(props: { children: ReactNode; dim?: number }) {
  const player = useVideoPlayer(require('../../assets/video/opening-loop.mp4'), (p) => {
    p.loop = true;
    p.muted = true;
    // Carry on from where the last setup screen left the film, so moving between
    // screens feels like one continuous scene instead of night starting over.
    if (seen) p.currentTime = (seen.at + (Date.now() - seen.when) / 1000) % FILM_SECONDS;
    p.play();
  });
  useEffect(() => {
    const tick = setInterval(() => {
      try {
        seen = { at: player.currentTime, when: Date.now() };
      } catch {
        // the player is gone: keep the last spot we saw
      }
    }, 250);
    return () => clearInterval(tick);
  }, [player]);
  return (
    <View style={{ flex: 1, backgroundColor: NIGHT }}>
      <StatusBar style="light" />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          nativeControls={false}
          allowsPictureInPicture={false}
          playsInline
        />
        {/* Darkens the lower half so the white words are easy to read. */}
        <Image
          source={require('../../assets/illustrations/fade-dark.png')}
          style={s.fade}
          resizeMode="stretch"
        />
        {!!props.dim && (
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(7, 24, 30, ${props.dim})` }]}
          />
        )}
      </View>
      {props.children}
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
        (pressed || props.disabled) && { opacity: props.disabled ? 0.45 : 0.85 },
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
        p.on && { borderColor: '#FFFFFF', backgroundColor: 'rgba(8, 28, 24, 0.74)' },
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
  side: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 28 },
  sideArt: { width: 112, height: 112, borderRadius: 28, marginBottom: 6 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: '70%' },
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
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1.5 },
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
 * Setup screens on a folding phone held open: the night sky and the campfire get the left
 * page to themselves, and the questions and buttons sit on the right page. On a normal
 * phone it changes nothing.
 */
export function SceneSpread(props: { children: ReactNode }) {
  const book = useBook();
  if (!book) return <>{props.children}</>;
  return (
    <Book
      plain
      night
      left={
        <View style={s.side}>
          <Image source={require('../../assets/icon.png')} style={s.sideArt} />
          <Text style={{ color: ON.text, fontSize: 30, fontWeight: '800' }}>Last App</Text>
          <Text style={[sceneType.lead, { textAlign: 'center' }]}>
            Calm, clear steps that work with no signal.
          </Text>
        </View>
      }
      right={props.children}
    />
  );
}
