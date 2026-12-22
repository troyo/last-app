import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { HandsFree } from '../../components/HandsFree';
import { StepTimer } from '../../components/StepTimer';
import { Text } from '../../components/ui';
import { trackUse } from '../../lib/analytics';
import { rememberVoice, useGuideVoice, voiceWanted } from '../../lib/guide-voice';
import { findHazard } from '../../lib/hazards';
import { findQuickHelp } from '../../lib/quick-help';
import { SHOW_ME, stepWords } from '../../lib/show-me';
import { PICTURE_DARK, usePicture } from '../../lib/pictures';
import { useDark, useNight, useTheme } from '../../lib/theme';
import { Book, useBook } from '../../components/Book';

const tap = () => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
};

// Hands-free: one step per screen, a big moving picture, a few words, and a voice that reads
// them while it listens for "next", "back" or "repeat". Or tap anywhere on the picture or the words
// to go on, with an elbow or a knuckle if need be.
export default function ShowMe() {
  const t = useTheme();
  const book = useBook();
  const dark = useDark();
  const night = useNight();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  useKeepAwake(); // the screen must not go dark in the middle of CPR
  // `hands` when they came in through "Hands busy?": hands-free is what they asked for.
  const { id, hands: asked } = useLocalSearchParams<{ id: string; hands?: string }>();
  // Cards are keyed by their own id, disaster guides by "hazard-" plus theirs.
  const title = id?.startsWith('hazard-')
    ? findHazard(id.slice(7))?.title
    : findQuickHelp(id)?.title;
  const steps = SHOW_ME[id ?? ''];
  const [at, setAt] = useState(0);
  const [tick, setTick] = useState(0);
  const [voice, setVoice] = useState(voiceWanted);
  const step = steps?.[at];
  const voiceOn = useRef(voice);
  voiceOn.current = voice;

  // Swap the pictures, in time with the beat when there is one.
  useEffect(() => {
    setTick(0);
    if (!step || (step.pics.length < 2 && !step.beat)) return;
    const every = step.beat ? 60000 / step.beat / 2 : (step.holdMs ?? 900);
    const timer = setInterval(() => {
      setTick((n) => {
        // With a beat, every second tick is the push itself: feel it.
        if (step.beat && n % 2 === 0) tap();
        return n + 1;
      });
    }, every);
    return () => clearInterval(timer);
  }, [step]);

  // Read each step out loud, and do what they say back.
  const last = !!steps && at === steps.length - 1;
  const talk = useGuideVoice({
    words: step && stepWords(step),
    at,
    voice,
    start: asked === '1',
    onCommand: (said) => {
      if (said === 'back' && at > 0) setAt(at - 1);
      else if (said === 'restart' && at > 0) setAt(0);
      else if (said === 'done' && last) router.back();
      else if (said === 'next' && last)
        talk.say('That was the last step. Say done to close, or start over.');
      else if (said === 'next' || said === 'done') setAt(at + 1);
      else talk.again();
    },
  });
  const handsOn = useRef(false);
  handsOn.current ||= talk.hands;

  // On the way out: how far they got. Going back a step doesn't undo having reached it.
  const total = steps?.length ?? 0;
  const reached = useRef(0);
  reached.current = Math.max(reached.current, at + 1);
  useEffect(
    () => () => {
      if (!id || !total) return;
      trackUse('picture_steps', {
        guide_id: id,
        reached: reached.current,
        steps: total,
        finished: reached.current >= total ? 'yes' : 'no',
        voice: voiceOn.current ? 'yes' : 'no',
        hands_free: handsOn.current ? 'yes' : 'no',
      });
    },
    [id, total],
  );

  if (!title || !steps || !step) return null;
  const pic = step.pics[tick % step.pics.length];
  // 1, 2, 3 … up to the count, then round again.
  const moves = step.beat ? Math.floor((tick + 1) / 2) : Math.floor(tick / step.pics.length);
  const counted = step.count ? (moves % step.count) + 1 : 0;

  const top = (
    <View style={s.top}>
      <Pressable
        onPress={() => router.back()}
        hitSlop={12}
        accessibilityLabel="Close"
        style={[s.round, { backgroundColor: t.card, borderColor: t.cardEdge, borderWidth: 1 }]}
      >
        <Ionicons name="close" size={26} color={t.text} />
      </Pressable>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
          {title}
        </Text>
        <View style={s.dots}>
          {steps.map((_, i) => (
            <View
              key={i}
              style={[
                s.dot,
                { backgroundColor: i <= at ? t.accent : t.border, width: i === at ? 26 : 10 },
              ]}
            />
          ))}
        </View>
      </View>
      <Pressable
        onPress={() => {
          setVoice(!voice);
          rememberVoice(!voice);
        }}
        hitSlop={12}
        accessibilityLabel={voice ? 'Turn the voice off' : 'Turn the voice on'}
        style={[s.round, { backgroundColor: voice ? t.accent : t.card }]}
      >
        <Ionicons
          name={voice ? 'volume-high' : 'volume-mute'}
          size={24}
          color={voice ? t.accentText : t.text}
        />
      </Pressable>
    </View>
  );
  // The picture gives way before the words do. What's left once the bar on top, the buttons and
  // four lines of words have their room; the same on every step, so it never jumps.
  // A guide with a very long step in it (bleach amounts) gives up a little more picture.
  const isLong = (words: string) => words.length > 110;
  const long = isLong(step.say);
  const controls =
    (steps.some((one) => isLong(one.say)) ? 50 : 0) + 84 + 88 + 112 + (talk.offered ? 82 : 0);
  const room = height - insets.top - insets.bottom - controls - 22 - 132;
  // An iPhone SE: everything a size smaller, so the whole step is still in sight.
  const small = !book && height < 700;
  // A closed Duo turned on its side: wide and short, so the picture sits beside the words.
  const beside = !book && width > height;
  const whole = ((width - insets.left - insets.right - 36) * 520) / 720;
  const tall = Math.min(whole, Math.max(small ? 140 : 150, room));
  // A little too tall only loses a sliver of its edge. More than that and it gets narrower too.
  const trim = !book && !beside && tall > whole * 0.9;
  const wide = width - insets.left - insets.right - 36;
  const across = Math.min(
    wide * 0.45,
    (Math.max(120, height - insets.top - insets.bottom - 172 - (talk.offered ? 82 : 0)) * 720) /
      520,
  );
  const go = () => (last ? router.back() : setAt((n) => n + 1));
  const picture = (
    <Pressable
      onPress={go}
      accessibilityRole="button"
      accessibilityLabel={last ? 'Done' : 'Next step'}
      style={[
        s.picture,
        trim && { aspectRatio: undefined, height: tall },
        !book && !trim && !beside && { width: (tall * 720) / 520, alignSelf: 'center' },
        beside && { width: across, flexShrink: 0 },
        dark && { backgroundColor: night ? '#000000' : PICTURE_DARK },
      ]}
    >
      <Shot source={pic} dim={night} fill={trim} />
      {/* Get the coming pictures ready out of sight, so each swap is instant. */}
      {[...step.pics, ...(steps[at + 1]?.pics ?? [])].map((next, i) => (
        <Warm key={i} source={next} />
      ))}
      {counted > 0 && (
        <View style={[s.count, small && s.countSmall, { backgroundColor: t.accent }]}>
          <Text style={{ color: t.accentText, fontSize: small ? 24 : 34, fontWeight: '800' }}>
            {counted}
          </Text>
        </View>
      )}
    </Pressable>
  );
  const words = (
    <>
      <Pressable onPress={go} style={s.words}>
        <View style={[s.num, { backgroundColor: t.accent }]}>
          <Text style={{ color: t.accentText, fontSize: 20, fontWeight: '800' }}>{at + 1}</Text>
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          <Text
            style={[
              s.say,
              { color: t.text },
              book && { fontSize: 29, lineHeight: 37 },
              small && { fontSize: 22, lineHeight: 28 },
              // The few very long steps: a little smaller, so all of it is in sight at once.
              long && { fontSize: 20, lineHeight: 26 },
              book && long && { fontSize: 23, lineHeight: 30 },
              small && long && { fontSize: 19, lineHeight: 25 },
            ]}
          >
            {step.say}
          </Text>
          {step.more ? <Text style={[s.more, { color: t.text }]}>{step.more}</Text> : null}
        </View>
      </Pressable>
      {voice && talk.quiet && (
        <Text style={[s.more, { color: t.text }]}>
          Can’t hear it? Turn up the volume on the side of your phone.
        </Text>
      )}
    </>
  );
  // Outside the scrolling part, so a long step never hides them. Beside a timer, or
  // with the phone on its side, there's only room for the sign.
  const round = beside || !!step.minutes;
  const again = voice && (
    <Pressable
      onPress={talk.again}
      accessibilityRole="button"
      accessibilityLabel="Say it again"
      hitSlop={8}
      style={[round ? s.againRound : s.again, beside && s.againBeside, { backgroundColor: t.soft }]}
    >
      <Ionicons name="refresh" size={round ? 26 : 22} color={t.accent} />
      {!round && (
        <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800' }}>Say it again</Text>
      )}
    </Pressable>
  );
  const tools = step.minutes ? (
    <View style={s.tools}>
      <View style={{ flex: 1 }}>
        <StepTimer key={at} id={id} minutes={step.minutes} />
      </View>
      {again}
    </View>
  ) : (
    !beside && again
  );
  const hands = talk.offered && <HandsFree talk={talk} last={last} />;
  const nav = (
    <View style={s.nav}>
      <Pressable
        onPress={() => setAt((n) => Math.max(0, n - 1))}
        disabled={at === 0}
        accessibilityLabel="Step before"
        style={[
          s.back,
          small && { height: 68 },
          { backgroundColor: t.card, opacity: at === 0 ? 0.35 : 1 },
        ]}
      >
        <Ionicons name="arrow-back" size={28} color={t.text} />
      </Pressable>
      {beside && !step.minutes && again}
      <Pressable
        onPress={go}
        accessibilityRole="button"
        style={({ pressed }) => [
          s.next,
          small && { height: 68 },
          { backgroundColor: t.accent },
          pressed && { opacity: 0.85 },
        ]}
      >
        <Text style={{ color: t.accentText, fontSize: 24, fontWeight: '800' }}>
          {last ? 'Done' : 'Next'}
        </Text>
        <Ionicons name={last ? 'checkmark' : 'arrow-forward'} size={26} color={t.accentText} />
      </Pressable>
    </View>
  );

  // The sides are already kept clear (by app/_layout, or the book), so only top and bottom here.
  // Open like a book: the picture fills the left page, and the words, the timer and the
  // big Next button sit on the right page, under your thumb.
  if (book)
    return (
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: t.bg }}>
        <Stack.Screen options={{ headerShown: false }} />
        <Book
          plain
          left={<View style={s.bookLeft}>{picture}</View>}
          right={
            <View style={{ flex: 1 }}>
              {top}
              <ScrollView key={at} contentContainerStyle={s.bookWords}>
                {words}
              </ScrollView>
              {tools}
              {hands}
              {nav}
            </View>
          }
        />
      </SafeAreaView>
    );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: t.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      {top}
      <View
        style={[
          s.body,
          small && { paddingTop: 12, gap: 14 },
          beside && { flexDirection: 'row', alignItems: 'flex-start', gap: 18 },
        ]}
      >
        {picture}
        {/* The picture stays put; a long step on a small phone scrolls under it. */}
        <ScrollView
          key={at}
          style={[s.step, beside && { alignSelf: 'stretch', minHeight: 0 }]}
          contentContainerStyle={s.scroll}
        >
          {words}
        </ScrollView>
      </View>
      {tools}
      {hands}
      {nav}
    </SafeAreaView>
  );
}

/** The step's picture, in the copy that fits the theme. */
function Shot({ source, dim, fill }: { source: number; dim: boolean; fill: boolean }) {
  return (
    <Image
      source={usePicture(source)}
      style={{ width: '100%', height: '100%', opacity: dim ? 0.6 : 1 }}
      resizeMode={fill ? 'cover' : 'contain'}
    />
  );
}

/** A coming picture, loaded out of sight. */
function Warm({ source }: { source: number }) {
  return <Image source={usePicture(source)} style={s.warm} fadeDuration={0} />;
}

const s = StyleSheet.create({
  bookLeft: { flex: 1, paddingLeft: 18, paddingVertical: 14, justifyContent: 'center' },
  bookWords: { flexGrow: 1, paddingHorizontal: 18, justifyContent: 'center', gap: 16 },
  warm: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: { flexDirection: 'row', gap: 5, marginTop: 8 },
  dot: { height: 8, borderRadius: 4 },
  // Pinned to the top so the picture stays put from one step to the next.
  body: { flex: 1, paddingHorizontal: 18, paddingTop: 28, gap: 22 },
  // Never squeezed out: the picture above gives way first, whatever the screen or text size.
  step: { flex: 1, minHeight: 116 },
  scroll: { gap: 22, paddingBottom: 12 },
  // Always the same panel, so a picture of another shape sits inside it without the card moving.
  picture: {
    width: '100%',
    aspectRatio: 720 / 520,
    flexShrink: 1,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#EAF3EC',
  },
  count: {
    position: 'absolute',
    right: 14,
    top: 14,
    minWidth: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  countSmall: { right: 8, top: 8, minWidth: 44, height: 44 },
  again: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    minHeight: 48,
    marginLeft: 18,
    marginTop: 8,
    paddingHorizontal: 18,
    borderRadius: 24,
  },
  againRound: {
    width: 56,
    height: 56,
    marginTop: 10,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  againBeside: { marginTop: 0, alignSelf: 'center' },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 18 },
  words: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  num: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  say: { fontSize: 25, lineHeight: 33, fontWeight: '800' },
  more: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  nav: { flexDirection: 'row', gap: 12, paddingHorizontal: 18, paddingBottom: 12, paddingTop: 8 },
  back: { width: 84, height: 92, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  next: {
    flex: 1,
    height: 92,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
});
