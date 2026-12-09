import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Scene, SceneButton, SceneDots } from '../components/Scene';
import { FadeIn, Float, Text } from '../components/ui';
import { hasAgreed } from '../lib/agreement';
import { markWelcomeSeen } from '../lib/welcome';

const SLIDES = [
  {
    image: null, // the first page is the full-screen opening film instead of a picture
    title: 'Ready for anything',
    body: 'The guide you’ll want when the power, the phones and the shops are all down. Calm, clear steps for a bad night or a bad year.',
  },
  {
    image: require('../../assets/illustrations/offline.png'),
    title: 'Works with zero signal',
    body: 'Your first guides are already on this phone. Everything opens instantly, even in airplane mode, with no internet and no account.',
  },
  {
    image: require('../../assets/illustrations/packs.png'),
    title: 'Start free, add more later',
    body: 'The essentials are free forever. Want field manuals, handbooks and thousands more guides? Add a bigger pack any time.',
  },
];

// The first-launch explainer: three swipeable pages over the opening film (night turning
// to morning over a cabin). The film ships inside the app, so it plays with no internet,
// and it keeps playing behind every step of setup (see Scene.tsx).
export default function Welcome() {
  const { width } = useWindowDimensions();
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
    // The first page is all film; the pages with a picture dim it a little so they read well.
    <Scene dim={page === 0 ? 0 : 0.5}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.skipRow}>
          {!last && (
            <Pressable onPress={finish} hitSlop={12} accessibilityRole="button" style={s.skipPill}>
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
          onLayout={(e) => setTall(e.nativeEvent.layout.height)}
          style={{ flex: 1 }}
        >
          {SLIDES.map((slide, i) => (
            <View
              key={slide.title}
              style={[
                s.slide,
                { width, minHeight: tall },
                !slide.image && { justifyContent: 'flex-end', paddingBottom: 8 },
              ]}
            >
              {slide.image && (
                <Float>
                  <Image
                    source={slide.image}
                    style={[s.picture, { width: width - 72, height: (width - 72) * 0.8 }]}
                    resizeMode="cover"
                  />
                </Float>
              )}
              <FadeIn delay={i === 0 ? 600 : 0}>
                <Text style={s.title}>{slide.title}</Text>
                <Text style={s.body}>{slide.body}</Text>
              </FadeIn>
            </View>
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
  slide: { paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center', gap: 8 },
  picture: { borderRadius: 28 },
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
