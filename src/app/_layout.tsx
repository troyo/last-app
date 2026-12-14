import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { refreshPaywallConfig } from '../lib/paywall';
import { checkStore } from '../lib/purchases';
import { StatusBar } from 'expo-status-bar';
import { LaunchAnimation } from '../components/LaunchAnimation';
import { BatteryPrompt, NightBar, NightWash } from '../components/NightMode';
import { PackPopupHost } from '../components/PackPopup';
import { SharePopupHost } from '../components/SharePrompt';
import { LibraryProvider } from '../lib/LibraryContext';
import { View } from 'react-native';
import { Backdrop, TitleBar } from '../components/ui';
import { useTheme } from '../lib/theme';
import { hasSeenWelcome } from '../lib/welcome';
import { hasAgreed } from '../lib/agreement';
import { askTrackingPermission, startMetaAds } from '../lib/meta-ads';
import { trackScreen } from '../lib/analytics';

// Hold the splash screen until the first screen is ready to draw.
SplashScreen.preventAutoHideAsync().catch(() => {});
// Meta ads measurement. Android logs the install now; iPhone waits for the tracking question.
startMetaAds();

// Full-screen pages with no back arrow and title at the top.
const NO_TITLE_BAR = new Set([
  'paywall',
  '(tabs)',
  'welcome',
  'agree',
  'place',
  'ready',
  'show/[id]',
  'map-download',
  'map-view',
]);

export default function RootLayout() {
  const t = useTheme();
  // Google Analytics: which screens people use (the address, like /maps or /help/cpr).
  const path = usePathname();
  useEffect(() => trackScreen(path), [path]);
  // On the very first launch the welcome film is the opening; two in a row is too much.
  const [opening, setOpening] = useState(hasSeenWelcome);
  // With the opening animation, the launch screen is only let go once the animation has drawn
  // its first frame (see onReady below). Hiding it earlier showed a black flash in between.
  useEffect(() => {
    if (!opening) SplashScreen.hideAsync().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tests for the paywall are read from GitHub when there's internet, and the store is asked
  // again whenever the app comes back to the front (a trial may have ended meanwhile).
  useEffect(() => {
    refreshPaywallConfig();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') checkStore();
    });
    return () => sub.remove();
  }, []);

  return (
    <LibraryProvider>
      <StatusBar style="auto" />
      {/* The pages take all the room; night mode's "turn off" strip sits under them. */}
      <View style={{ flex: 1 }}>
        <Stack
          // Every page sits on the same soft wash of color, with its title bar drawn on top of
          // it (not on a separate strip), so the glass look runs edge to edge.
          screenLayout={({ children, options, route }) => (
            <View style={{ flex: 1 }}>
              <Backdrop />
              {!NO_TITLE_BAR.has(route.name) &&
                (options.header ? (
                  // A page that draws its own title bar (with its icon) through `header`.
                  options.header({} as never)
                ) : (
                  <TitleBar
                    title={typeof options.title === 'string' ? options.title : ''}
                    icon={options.headerRight?.({ canGoBack: true })}
                  />
                ))}
              <View style={{ flex: 1 }}>{children}</View>
            </View>
          )}
          screenOptions={{
            // The phone's own header is off everywhere: screenLayout above draws the title bar.
            headerShown: false,
            contentStyle: { backgroundColor: t.solid },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Home' }} />
          <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="agree" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="ask" options={{ title: 'Ask anything' }} />
          <Stack.Screen name="place" options={{ headerShown: false }} />
          <Stack.Screen name="ready" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="hazard/[id]" options={{ title: '' }} />
          <Stack.Screen name="prep" options={{ title: 'Get ready' }} />
          <Stack.Screen name="plan" options={{ title: 'Your one-year plan' }} />
          <Stack.Screen name="group" options={{ title: 'Your group' }} />
          <Stack.Screen name="skills/[id]" options={{ title: 'Skill path' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          <Stack.Screen name="tools/index" options={{ title: 'Tools' }} />
          <Stack.Screen name="tools/[id]" options={{ title: 'Tools' }} />
          <Stack.Screen name="me" options={{ title: 'My emergency card' }} />
          <Stack.Screen name="family" options={{ title: 'My group' }} />
          <Stack.Screen name="leave" options={{ title: '' }} />
          <Stack.Screen name="calm" options={{ title: 'Feeling stressed?' }} />
          <Stack.Screen name="packs" options={{ title: 'My library' }} />
          <Stack.Screen name="paywall" options={{ headerShown: false, presentation: 'modal' }} />
          <Stack.Screen name="about" options={{ title: 'How Last App works' }} />
          <Stack.Screen name="legal" options={{ title: 'Safety and terms' }} />
          <Stack.Screen name="sources" options={{ title: 'Sources' }} />
          <Stack.Screen name="give" options={{ title: 'Share Last App' }} />
          <Stack.Screen name="support" options={{ title: 'Support' }} />
          <Stack.Screen name="topic/[id]" options={{ title: '' }} />
          <Stack.Screen name="item/[id]" options={{ title: '' }} />
          <Stack.Screen name="checklist/[id]" options={{ title: '' }} />
          <Stack.Screen name="help/[id]" options={{ title: '' }} />
          <Stack.Screen name="situation/[id]" options={{ title: '' }} />
          <Stack.Screen name="show/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="map-download" options={{ headerShown: false }} />
          <Stack.Screen name="map-view" options={{ headerShown: false }} />
        </Stack>
      </View>
      <NightBar />
      {/* Now and then, after someone leaves a guide: "there's more in the library". */}
      <PackPopupHost />
      <SharePopupHost />
      {/* Night mode's red wash goes over everything; the low-battery offer over that. */}
      <NightWash />
      <BatteryPrompt />
      {opening && (
        <LaunchAnimation
          onReady={() => SplashScreen.hideAsync().catch(() => {})}
          onDone={() => {
            setOpening(false);
            // New people get the iPhone tracking question on the terms page. People who set the
            // app up before it existed get it once, here, as soon as the opening is over.
            if (hasAgreed()) askTrackingPermission();
          }}
        />
      )}
    </LibraryProvider>
  );
}
