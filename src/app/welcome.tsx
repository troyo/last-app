import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Glass, ON, Scene, SceneSpread, SceneButton, SceneDots } from '../components/Scene';
import { AppIcon, FadeIn, IconName, Text } from '../components/ui';
import { hasAgreed } from '../lib/agreement';
import { markWelcomeSeen } from '../lib/welcome';

// Every page is the film with words on top, like the first one. No boxed pictures: the
// scene itself is the picture. `tags` are small glass labels that sit above the headline;
// `gets` is a short list of what the app gives you (never prices).
type Line = { icon: IconName; label: string };
const SLIDES: { title: string; body: string; tags: Line[]; gets?: Line[] }[] = [
  {
    title: 'Ready for anything',
    body: 'The guide you’ll want when the power, the phones and the shops are all down. Calm, clear steps for a bad night or a bad year.',
    tags: [],
  },
  {
    title: 'Works with zero signal',
    body: 'Your first guides are already on this phone. Everything opens instantly, even in airplane mode, with no internet and no account.',
    tags: [
      { icon: 'signal-off', label: 'No signal' },
      { icon: 'wifi-off', label: 'No Wi-Fi' },
      { icon: 'account-off', label: 'No account' },
    ],
  },
  {
    title: 'Everything in\none place',
    body: '',
    tags: [],
    gets: [
      { icon: 'medical-bag', label: 'First aid steps for when no help is coming' },
      { icon: 'forum', label: 'Ask any question and get an answer, offline' },
      { icon: 'clipboard-check', label: 'Checklists sized for your home and family' },
      { icon: 'map', label: 'Offline maps with hospitals, shelters and water' },
      { icon: 'weather-hurricane', label: 'Plans for the disasters where you live' },
      { icon: 'bookshelf', label: 'A library of survival guides and field manuals' },
    ],
  },
];

// The first-launch explainer: three swipeable pages over the opening film (night turning
// to morning over a cabin). The film ships inside the app, so it plays with no internet,
// and it keeps playing behind every step of setup (see Scene.tsx).
export default function Welcome() {
  const full = useWindowDimensions().width;
  // The room the slides really have: the whole screen on a phone, one page on an open fold.
  const [width, setWide] = useState(full);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [page, setPage] = useState(0);
  const [tall, setTall] = useState(0); // height of the swiping area, so pages can center
  const last = page === SLIDES.length - 1;

  const finish = () => {
    markWelcomeSeen();
    // Next stop: the safety terms. Home sends people there until they agree.
    router.replace(hasAgreed() ? '/' : '/agree');
  };
  const goal = useRef(0); // the page we're heading to, so two quick taps move two pages
  const next = () => {
    if (goal.current >= SLIDES.length - 1) return finish();
    goal.current += 1;
    scroller.current?.scrollTo({ x: width * goal.current, animated: true });
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  const onSettled = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    (goal.current = Math.round(e.nativeEvent.contentOffset.x / width));

  return (
    <Scene>
      <SceneSpread>
        <SafeAreaView style={{ flex: 1 }}>
          <View style={s.skipRow}>
            {!last && (
              <Pressable
                onPress={finish}
                hitSlop={12}
                accessibilityRole="button"
                style={s.skipPill}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '700' }}>Skip</Text>
              </Pressable>
            )}
          </View>
          <ScrollView
            ref={scroller}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
            onMomentumScrollEnd={onSettled}
            onLayout={(e) => {
              setTall(e.nativeEvent.layout.height);
              setWide(e.nativeEvent.layout.width);
            }}
            style={{ flex: 1 }}
          >
            {SLIDES.map((slide, i) => (
              <ScrollView
                key={slide.title}
                // On a short screen (the Duo closed) a full slide can be taller than the room
                // there is, so each slide can scroll instead of being cut off.
                style={{ width, height: tall || undefined }}
                contentContainerStyle={[s.slide, { minHeight: tall }]}
                showsVerticalScrollIndicator={false}
              >
                <FadeIn delay={i === 0 ? 600 : 0}>
                  {slide.tags.length > 0 && (
                    <View style={s.tags}>
                      {slide.tags.map((tag) => (
                        <View key={tag.label} style={s.tag}>
                          <AppIcon name={tag.icon} size={18} color="#FFFFFF" />
                          <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>
                            {tag.label}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                  <Text style={s.title}>{slide.title}</Text>
                  {!!slide.body && <Text style={s.body}>{slide.body}</Text>}
                  {slide.gets && (
                    <Glass style={s.gets}>
                      {slide.gets.map((g) => (
                        <View key={g.label} style={s.get}>
                          <AppIcon name={g.icon} size={22} color={ON.glow} />
                          <Text style={{ color: '#FFFFFF', fontSize: 16, lineHeight: 22, flex: 1 }}>
                            {g.label}
                          </Text>
                        </View>
                      ))}
                    </Glass>
                  )}
                </FadeIn>
              </ScrollView>
            ))}
          </ScrollView>
          <View style={{ paddingVertical: 16 }}>
            <SceneDots count={SLIDES.length} at={page} />
          </View>
          <View style={s.footer}>
            <SceneButton
              label={page === 0 ? 'Get started' : last ? 'Let’s get you set up' : 'Next'}
              onPress={next}
            />
          </View>
        </SafeAreaView>
      </SceneSpread>
    </Scene>
  );
}

const s = StyleSheet.create({
  skipRow: {
    height: 48,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  slide: {
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
    gap: 8,
  },
  gets: { gap: 12, marginTop: 16, alignSelf: 'stretch' },
  get: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(8, 28, 22, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '800',
    lineHeight: 44,
    textAlign: 'center',
    marginTop: 12,
  },
  body: { color: '#FFFFFF', fontSize: 18, lineHeight: 26, textAlign: 'center', marginTop: 10 },
  footer: { paddingHorizontal: 24, paddingBottom: 12 },
  skipPill: {
    backgroundColor: 'rgba(8, 28, 22, 0.45)',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
  },
});
