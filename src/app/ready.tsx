import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Glass, ON, Scene, SceneButton, SceneDots, sceneType } from '../components/Scene';
import { AppIcon, FadeIn, Float, IconName, Text } from '../components/ui';
import { itemsForPack } from '../lib/catalog';
import { finishSetup } from '../lib/first-pack';
import { useLibrary } from '../lib/LibraryContext';
import { GOALS, getProfile } from '../lib/place';
import { useTier } from '../lib/purchases';
import { askForRatingNow } from '../lib/rate';
import { whatPackAdds } from '../lib/upgrade';

// The last two pages of setup, on the same film as the rest.
//   1. "You're all set": the free guides are already on the phone, and a rating ask.
//      The stars here are only a picture. Tapping the button opens Apple's own rating
//      pop-up, which is the only kind Apple allows (and it never appears in TestFlight).
//   2. A look at the Large pack. No prices here: those live on the packs page.
export default function Ready() {
  const { width } = useWindowDimensions();
  const { state, start, version } = useLibrary();
  const tier = useTier();
  const [page, setPage] = useState<'set' | 'more'>('set');
  const busy = useRef(false);

  // The free guides come inside the app. Where they couldn't be unpacked (the web preview),
  // fetch them quietly instead of asking.
  useEffect(() => {
    const t = setTimeout(() => {
      if (!state.pack) start('small');
    }, 2500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.pack]);

  const profile = getProfile();
  const guides = state.pack ? itemsForPack('small').length : 0;
  // Real numbers and real book names from the catalog, never a made-up sales line.
  const adds = whatPackAdds('large', 'small');
  const extra = adds.extra;
  const sections = adds.topics.slice(0, 3).map((x) => x.title);
  void version; // re-count once the guides have landed

  const leave = (toPacks: boolean) => {
    finishSetup(!!state.pack);
    router.replace('/');
    if (toPacks) setTimeout(() => router.push('/packs'), 350);
  };
  const afterRating = () => (tier === 'large' ? leave(false) : setPage('more'));
  const rate = async () => {
    if (busy.current) return;
    busy.current = true;
    // Never leave anyone stuck here if the pop-up doesn't come back.
    await Promise.race([askForRatingNow(), new Promise((r) => setTimeout(r, 8000))]);
    busy.current = false;
    afterRating();
  };

  const Point = (p: { icon: IconName; text: string }) => (
    <View style={s.point}>
      <View style={s.pointIcon}>
        <AppIcon name={p.icon} size={20} color={ON.glow} />
      </View>
      <Text style={{ color: ON.text, fontSize: 16, lineHeight: 23, flex: 1 }}>{p.text}</Text>
    </View>
  );

  return (
    <Scene dim={0.6}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.top}>
          <SceneDots count={2} at={page === 'set' ? 0 : 1} />
        </View>
        <ScrollView contentContainerStyle={s.wrap}>
          {page === 'set' ? (
            <FadeIn key="set" style={s.page}>
              <View style={s.tick}>
                <Ionicons name="checkmark" size={44} color={ON.ink} />
              </View>
              <Text style={[sceneType.title, s.center]}>You’re all set</Text>
              <Text style={[sceneType.lead, s.center]}>
                {guides > 0
                  ? `${guides} guides are on this phone and open with no signal.`
                  : 'Your guides open with no signal once they’re on this phone.'}
                {profile
                  ? ` Everything is fitted to ${profile.people === 1 ? 'you' : `your ${profile.people} people`} in ${profile.place}${profile.goal ? `, ready for ${GOALS[profile.goal].title.toLowerCase()}` : ''}.`
                  : ''}
              </Text>
              <Glass style={s.rate}>
                <View style={s.stars} accessibilityLabel="Five stars">
                  {[0, 1, 2, 3, 4].map((n) => (
                    <Ionicons key={n} name="star" size={34} color="#FFD36B" />
                  ))}
                </View>
                <Text style={[s.center, { color: ON.text, fontSize: 19, fontWeight: '800' }]}>
                  Help more families get ready
                </Text>
                <Text style={[s.center, { color: ON.soft, fontSize: 16, lineHeight: 23 }]}>
                  A quick star rating helps other people find Last App before they need it.
                </Text>
              </Glass>
            </FadeIn>
          ) : (
            <FadeIn key="more" style={s.page}>
              <Float>
                <Image
                  source={require('../../assets/illustrations/upgrade-large.png')}
                  style={{ width: width - 96, height: (width - 96) * 0.56, borderRadius: 26 }}
                  resizeMode="cover"
                />
              </Float>
              <Text style={[sceneType.title, s.center]}>Want the whole library?</Text>
              <Text style={[sceneType.lead, s.center]}>
                You have the essentials. The Large pack is everything we have, for a bad month or a
                bad year.
              </Text>
              <Glass style={{ gap: 12, alignSelf: 'stretch' }}>
                <Point
                  icon="book-open-page-variant"
                  text={`${extra.toLocaleString()} more guides, all offline`}
                />
                {adds.highlights.slice(0, 2).map((book) => (
                  <Point key={book} icon="shield-star" text={book} />
                ))}
                {sections.length > 0 && (
                  <Point icon="sprout" text={`Big sections on ${sections.join(', ')}`} />
                )}
              </Glass>
              <Text style={[s.center, { color: ON.soft, fontSize: 15, lineHeight: 21 }]}>
                Offline maps are already included with every pack.
              </Text>
            </FadeIn>
          )}
        </ScrollView>
        <View style={s.footer}>
          {page === 'set' ? (
            <>
              <SceneButton label="Rate Last App" onPress={rate} />
              <SceneButton label="Maybe later" kind="quiet" onPress={afterRating} />
            </>
          ) : (
            <>
              <SceneButton label="See the packs" onPress={() => leave(true)} />
              <SceneButton label="Maybe later" kind="quiet" onPress={() => leave(false)} />
            </>
          )}
        </View>
      </SafeAreaView>
    </Scene>
  );
}

const s = StyleSheet.create({
  top: { height: 48, justifyContent: 'center' },
  wrap: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 20,
  },
  page: { alignItems: 'center', gap: 14 },
  center: { textAlign: 'center' },
  tick: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  rate: { alignSelf: 'stretch', alignItems: 'center', gap: 8, marginTop: 8, paddingVertical: 20 },
  stars: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pointIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(123, 227, 180, 0.16)',
  },
  footer: { paddingHorizontal: 24, paddingTop: 14, paddingBottom: 12, gap: 4 },
});
