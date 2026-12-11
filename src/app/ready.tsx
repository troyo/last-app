import { router } from 'expo-router';
import { useEffect } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Glass, ON, Scene, SceneButton, sceneType } from '../components/Scene';
import { AppIcon, FadeIn, IconName, Text } from '../components/ui';
import { guideCount } from '../lib/card-tiers';
import { itemsForPack } from '../lib/catalog';
import { finishSetup } from '../lib/first-pack';
import { useLibrary } from '../lib/LibraryContext';
import { GOALS, getProfile } from '../lib/place';
import { onboardingPaywall, openPaywall } from '../lib/paywall';
import { useTier } from '../lib/purchases';
import { askForRatingOnce } from '../lib/rate';

// The last page of setup, on the same film as the rest.
//   1. "You're all set": the free guides are already on the phone. Apple's star rating
//      overlay pops up over this page (the only kind of rating prompt Apple allows).
//   2. The paywall, opened over Home (see lib/paywall.ts).
export default function Ready() {
  const { state, start, version } = useLibrary();
  const tier = useTier();
  const page = 'set' as const;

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
  // One number everywhere: library guides plus the built-in cards for this tier.
  const guides = state.pack && itemsForPack('small').length > 0 ? guideCount('small') : 0;
  void version; // re-count once the guides have landed

  // Setup ends on Home. People who don't have Unlimited see the paywall once on the way
  // (install day is when most people decide), unless this phone is in the "skip" test group.
  const afterRating = () => {
    finishSetup(!!state.pack);
    router.replace('/');
    if (tier !== 'large' && onboardingPaywall()) setTimeout(() => openPaywall('onboarding'), 350);
  };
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
        <View style={s.top} />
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
          ) : null}
        </ScrollView>
        <View style={s.footer}>
          <SceneButton label="Continue" onPress={afterRating} />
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
