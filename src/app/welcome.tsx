import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBook } from '../components/Book';
import { useCalm } from '../components/Film';
import { Scene, SceneButton, SceneDots, SceneSpread } from '../components/Scene';
import { Text } from '../components/ui';
import { hasAgreed } from '../lib/agreement';
import { trackUse } from '../lib/analytics';
import { markWelcomeSeen } from '../lib/welcome';

// The words for each page of the film (never prices). `wait` is how long the headline holds
// back so the scene lands first; `bodyWait` holds the next lines back a little longer.
type Page = {
  title: string;
  body: string[];
  cta: string;
  size?: number;
  wait: number;
  bodyWait: number;
  /** What the picture shows, for people who can't see it. */
  picture: string;
};
const PAGES: Page[] = [
  {
    title: 'When the\nlights go out',
    body: ['No power. No signal. No internet.', 'Last App still works.'],
    cta: 'Get started',
    wait: 550,
    bodyWait: 2900,
    picture: 'A town by a lake loses power and the stars come out.',
  },
  {
    title: 'Your guide\nstays on',
    body: ['It lives on your phone, so it opens with no signal and no Wi-Fi.'],
    cta: 'Next',
    wait: 1800,
    bodyWait: 400,
    picture: 'A family and their dog sit by a campfire, reading the guide on a phone.',
  },
  {
    title: 'Help for whatever\ncomes next',
    body: ['Calm, clear steps you can follow.'],
    cta: 'Next',
    size: 33,
    wait: 700,
    bodyWait: 400,
    picture: 'The stars draw first aid, clean water, shelter, fire and offline maps.',
  },
  {
    title: 'Ready for\nanything',
    body: ['A few quick questions, then it’s set up for you and where you live.'],
    cta: 'Let’s get you set up',
    wait: 2100,
    bodyWait: 400,
    picture: 'The sun comes up over the lake.',
  },
];
const LAST = PAGES.length - 1;

// The first-launch explainer: four pages over one continuous film (see Film.tsx).
export default function Welcome() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const book = useBook();
  const [page, setPage] = useState(0);
  const [back, setBack] = useState(false); // came here by going back, so the scene is settled

  const finish = () => {
    markWelcomeSeen();
    // Next stop: the safety terms. Home sends people there until they agree.
    router.replace(hasAgreed() ? '/' : '/agree');
  };
  const move = (by: 1 | -1) => {
    setBack(by < 0);
    setPage((p) => Math.min(LAST, Math.max(0, p + by)));
  };

  // Swipe left for the next page, right for the one before.
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) < 40) return;
        move(g.dx < 0 ? 1 : -1);
      },
    }),
  ).current;

  // Someone listening instead of looking hears the new page as soon as it opens.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const p = PAGES[page];
    AccessibilityInfo.announceForAccessibility(
      `${p.title.replace('\n', ' ')}. ${p.body.join(' ')} ${p.picture}`,
    );
  }, [page]);

  return (
    // Turned sideways there is no dark ground left for the words, so the whole film goes darker.
    <Scene page={page} dim={!book && width > height ? 0.6 : 0}>
      <SceneSpread bare>
        <View style={{ flex: 1 }} {...swipe.panHandlers}>
          {page < LAST && (
            <Pressable
              onPress={() => {
                trackUse('welcome_skip', { page: page + 1 });
                finish();
              }}
              hitSlop={12}
              accessibilityRole="button"
              style={[
                s.skip,
                {
                  top: Math.max(insets.top, 14) + 4,
                },
                // A closed folding phone keeps its clock on the right. Moved in from there, Skip
                // would sit on the water drop in the picture, so it goes on the left.
                !book && insets.right > 0
                  ? { left: insets.left + 18 }
                  : {
                      right: 18,
                    },
              ]}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '700' }}>Skip</Text>
            </Pressable>
          )}
          <View
            style={[
              s.words,
              {
                // The film keeps its bottom third dark for the words. If they need more room
                // (bigger text), they grow upward instead of being cut off.
                paddingBottom: Math.max(insets.bottom, 18),
                paddingLeft: 24 + (book ? 0 : insets.left),
                paddingRight: 24 + (book ? 0 : insets.right),
              },
              book
                ? { justifyContent: 'center', flex: 1 }
                : { justifyContent: 'flex-end', flex: 1 },
            ]}
          >
            <Words key={page} page={PAGES[page]} height={height} back={back} />
            <SceneDots count={PAGES.length} at={page} />
            <SceneButton
              label={PAGES[page].cta}
              onPress={() => (page === LAST ? finish() : move(1))}
              style={s.cta}
            />
          </View>
        </View>
      </SceneSpread>
    </Scene>
  );
}

/** A page's headline, then its lines one after another, each rising gently into place. */
function Words(props: { page: Page; height: number; back: boolean }) {
  const { page: p, height, back } = props;
  // Sized with the picture, so the words keep to the dark part on every phone.
  const k = Math.min(1.08, Math.max(0.8, height / 844));
  const start = back ? 350 : p.wait;
  const next = back ? 300 : p.bodyWait;
  return (
    <View style={s.block}>
      <Rise wait={start}>
        <Text
          accessibilityRole="header"
          accessibilityLabel={p.title.replace('\n', ' ')}
          style={[s.title, { fontSize: Math.round((p.size ?? 38) * k) }]}
        >
          {p.title}
        </Text>
      </Rise>
      <View>
        {p.body.map((line, i) => (
          <Rise key={line} wait={start + next + i * (back ? 150 : 900)}>
            <Text style={[s.body, { fontSize: Math.max(16, Math.round(17.5 * k)) }]}>{line}</Text>
          </Rise>
        ))}
      </View>
    </View>
  );
}

function Rise(props: { children: React.ReactNode; wait: number }) {
  const calm = useCalm();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.timing(v, {
      toValue: 1,
      duration: 650,
      delay: calm ? 0 : props.wait,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    a.start();
    return () => a.stop();
  }, [v, calm, props.wait]);
  return (
    <Animated.View
      style={{
        opacity: v,
        transform: [
          {
            translateY: calm ? 0 : v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }),
          },
        ],
      }}
    >
      {props.children}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  words: { paddingHorizontal: 24 },
  block: { gap: 6, marginBottom: 18 },
  title: { color: '#FFFFFF', fontWeight: '800', textAlign: 'center' },
  body: {
    color: '#FFFFFF',
    fontWeight: '600',
    textAlign: 'center',
    alignSelf: 'center',
    maxWidth: 340,
  },
  cta: { marginTop: 18 },
  skip: {
    position: 'absolute',
    zIndex: 1,
    backgroundColor: 'rgba(8, 20, 32, 0.5)',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
  },
});
