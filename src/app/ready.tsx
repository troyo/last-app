import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Glass, ON, Scene, SceneButton, SceneDots, sceneType } from '../components/Scene';
import { AppIcon, FadeIn, IconName, Text } from '../components/ui';
import { itemsForPack } from '../lib/catalog';
import { finishSetup } from '../lib/first-pack';
import { useLibrary } from '../lib/LibraryContext';
import { GOALS, getProfile } from '../lib/place';
import { useTier } from '../lib/purchases';
import { askForRatingOnce } from '../lib/rate';
import { whatPackAdds } from '../lib/upgrade';

// The last two pages of setup, on the same film as the rest.
//   1. "You're all set": the free guides are already on the phone. Apple's star rating
//      overlay pops up over this page (the only kind of rating prompt Apple allows).
//   2. A look at the Large pack. No prices here: those live on the packs page.
export default function Ready() {
  const { state, start, version } = useLibrary();
  const tier = useTier();
  const [page, setPage] = useState<'set' | 'more'>('set');

  // The star rating is Apple's own overlay (pick 1 to 5 stars, never leaves the app). It
  // pops up over this page a moment after it settles. Apple decides whether it really
  // shows: never in TestFlight builds, and at most three times a year per person.
  useEffect(() => {
    askForRatingOnce(1400);
  }, []);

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
  const large = itemsForPack('large');
  // How much bigger the full library is, and how deep its medical shelf goes.
  const times = guides > 0 ? Math.floor(large.length / guides) : 0;
  const medical = large.filter((i) => i.topic === 'first-aid').length;
  void version; // re-count once the guides have landed

  const leave = (toPacks: boolean) => {
    finishSetup(!!state.pack);
    router.replace('/');
    if (toPacks) setTimeout(() => router.push('/packs'), 350);
  };
  const afterRating = () => (tier === 'large' ? leave(false) : setPage('more'));
  const Point = (p: { icon: IconName; text: string }) => (
    <View style={s.point}>
      <View style={s.pointIcon}>
        <AppIcon name={p.icon} size={20} color={ON.glow} />
      </View>
      <Text style={{ color: ON.text, fontSize: 17, lineHeight: 24, flex: 1 }}>{p.text}</Text>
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
              {/* The app's own campfire, lit: you're ready. */}
              <Image source={require('../../assets/icon.png')} style={s.art} />
              <Text style={[sceneType.title, s.center]}>You’re all set</Text>
              {/* Three short lines, not a paragraph: easy to take in at a glance. */}
              <Glass style={{ gap: 12, alignSelf: 'stretch', marginTop: 6 }}>
                <Point
                  icon="book-open-page-variant"
                  text={
                    guides > 0
                      ? `${guides} guides saved on this phone`
                      : 'Your guides are being saved'
                  }
                />
                <Point icon="signal-off" text="Works with no signal" />
                {!!profile && (
                  <Point
                    icon="account-group"
                    text={`Fitted to ${profile.people === 1 ? 'you' : `${profile.people} people`} in ${profile.place}${profile.goal ? `, for ${GOALS[profile.goal].title.toLowerCase()}` : ''}`}
                  />
                )}
              </Glass>
            </FadeIn>
          ) : (
            <FadeIn key="more" style={s.page}>
              {/* The same stack of books the "more guides" rows use across the app. */}
              <Image
                source={require('../../assets/illustrations/library-badge.png')}
                style={s.art}
              />
              <Text style={[sceneType.title, s.center]}>Want the whole library?</Text>
              <Text style={[sceneType.lead, s.center]}>
                {times >= 5
                  ? `You have the essentials. The Large pack is the full library, ${times} times bigger.`
                  : 'You have the essentials. The Large pack is the full library.'}
              </Text>
              <Glass style={{ gap: 12, alignSelf: 'stretch' }}>
                <Point
                  icon="book-open-page-variant"
                  text={`${extra.toLocaleString()} more guides on your phone`}
                />
                <Point
                  icon="medical-bag"
                  text={
                    medical >= 100
                      ? `${(Math.floor(medical / 100) * 100).toLocaleString()}+ medical guides`
                      : 'A full shelf of medical guides'
                  }
                />
                <Point icon="shield-star" text="Army survival and medic manuals" />
                <Point icon="sprout" text="Grow and preserve your own food" />
                <Point icon="hammer-wrench" text="Build shelter and dig wells" />
                <Point icon="map-marker-multiple" text="Unlimited offline maps" />
              </Glass>
            </FadeIn>
          )}
        </ScrollView>
        <View style={s.footer}>
          {page === 'set' ? (
            <>
              <SceneButton label="Continue" onPress={afterRating} />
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
  art: { width: 104, height: 104, borderRadius: 26, marginBottom: 6 },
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
