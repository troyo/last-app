import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { ReactNode, useEffect, useState } from 'react';
import { AppState, StyleSheet } from 'react-native';
import { refreshPaywallConfig } from '../lib/paywall';
import { checkStore, usePlan } from '../lib/purchases';
import { StatusBar } from 'expo-status-bar';
import { LaunchAnimation } from '../components/LaunchAnimation';
import { BatteryPrompt, NightBar, NightWash } from '../components/NightMode';
import { ComeBackHost } from '../components/ComeBack';
import { Floats } from '../components/Floats';
import { PowerOutProvider } from '../components/PowerOut';
import { PackPopupHost } from '../components/PackPopup';
import { SharePopupHost } from '../components/SharePrompt';
import { LibraryProvider, useLibrary } from '../lib/LibraryContext';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop, TitleBar } from '../components/ui';
import { MostText } from '../lib/text-scale';
import { useTheme } from '../lib/theme';
import { hasSeenWelcome } from '../lib/welcome';
import { hasAgreed } from '../lib/agreement';
import { askTrackingPermission, startMetaAds } from '../lib/meta-ads';
import { syncCircle } from '../lib/circle-share';
import { resumeWalk } from '../lib/trail';
import { trackScreen, trackWho } from '../lib/analytics';
import { BookHead, useBook } from '../components/Book';
import { isFolding, useTurnOnlyWhenOpen } from '../lib/turn';
// These files set things up the moment they load: the saved guide list and the store
// (LibraryContext), sale listeners for paywall results and friend invites, and the map
// downloader's settings. With inline requires (metro.config.js) a file only loads when
// something first uses it, so load these at launch, as before, so nothing is missed.
import '../lib/LibraryContext';
import '../lib/paywall';
import '../lib/invite';
import '../lib/offline-maps';

// Hold the splash screen until the first screen is ready to draw.
SplashScreen.preventAutoHideAsync().catch(() => {});
// Meta ads measurement. Android logs the install now; iPhone waits for the tracking question.
startMetaAds();

// Full-screen pages with no back arrow and title at the top.
const NO_TITLE_BAR = new Set([
  'paywall',
  'unlocked',
  '(tabs)',
  'welcome',
  'agree',
  'place',
  'ready',
  'show/[id]',
  'map-download',
  'map-view',
  'power-out',
  'plan',
  'circle/index',
  'circle/start',
  'circle/join',
  'circle/[id]',
  'circle/remove',
  'circle/meet',
  'circle/paper',
  'circle/more',
  'circle/way',
  '+not-found',
]);

// Pages that fill the screen edge to edge and keep clear of the camera and clock themselves:
// the tabs (the phone draws its tab rail over them), the full-screen maps and the paywall.
const WIDE = new Set([
  '(tabs)',
  'map-view',
  'map-download',
  'paywall',
  'unlocked',
  'power-out',
  'plan',
  // Setup draws its scene edge to edge and keeps its words clear on its own (SceneSafe).
  'welcome',
  'agree',
  'place',
  'ready',
  // A map or the night sky, edge to edge.
  'circle/index',
  'circle/start',
  'circle/join',
  'circle/[id]',
  'circle/remove',
  'circle/meet',
  'circle/paper',
  'circle/more',
  'circle/way',
  '+not-found',
]);

export default function RootLayout() {
  useTurnOnlyWhenOpen();
  const t = useTheme();
  // On the very first launch the welcome film is the opening; two in a row is too much.
  const [opening, setOpening] = useState(hasSeenWelcome);
  // With the opening animation, the launch screen is only let go once the animation has drawn
  // its first frame (see onReady below). Hiding it earlier showed a black flash in between.
  // On the very first launch there is only an empty Home to see until the welcome page is up. The
  // launch screen stays until the phone itself says another page is on screen, and a cover in the
  // same night blue lies over Home, so even a slow phone never shows it.
  const [covered, setCovered] = useState(!opening);
  const reveal = () => {
    setCovered(false);
    SplashScreen.hideAsync().catch(() => {});
  };
  useEffect(() => {
    if (opening) return;
    const safety = setTimeout(reveal, 5000); // never stay stuck on the launch screen
    return () => clearTimeout(safety);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tests for the paywall are read from GitHub when there's internet, and the store is asked
  // again whenever the app comes back to the front (a trial may have ended meanwhile).
  useEffect(() => {
    refreshPaywallConfig();
    // Your trusted circle: hear what changed on everyone's phones while there is signal.
    syncCircle(false);
    // The app was closed in the middle of recording a walk: carry on.
    resumeWalk();
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') return;
      checkStore();
      syncCircle(false);
      resumeWalk();
    });
    return () => sub.remove();
  }, []);

  return (
    <LibraryProvider>
      <ScreenTracker />
      <StatusBar style="auto" />
      <PowerOutProvider>
        {/* The pages take all the room; night mode's "turn off" strip sits under them. */}
        <View style={{ flex: 1 }}>
          <Stack
            screenListeners={({ route }) => ({
              transitionEnd: () => {
                if (covered && route.name !== '(tabs)') reveal();
              },
            })}
            // Every page sits on the same soft wash of color, with its title bar drawn on top of
            // it (not on a separate strip), so the glass look runs edge to edge.
            screenLayout={({ children, options, route }) => (
              <ScreenFrame
                wide={WIDE.has(route.name)}
                head={
                  NO_TITLE_BAR.has(route.name) ? null : options.header ? (
                    // A page that draws its own title bar (with its icon) through `header`.
                    options.header({} as never)
                  ) : (
                    <TitleBar
                      title={typeof options.title === 'string' ? options.title : ''}
                      icon={options.headerRight?.({ canGoBack: true })}
                    />
                  )
                }
              >
                {/* Prices and plan names sit on one line, so they stop at "Extra large". */}
                <MostText.Provider value={route.name === 'paywall' ? 1.25 : Infinity}>
                  {children}
                </MostText.Provider>
              </ScreenFrame>
            )}
            screenOptions={{
              // The phone's own header is off everywhere: screenLayout above draws the title bar.
              headerShown: false,
              contentStyle: { backgroundColor: t.solid },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Home' }} />
            <Stack.Screen
              name="welcome"
              options={{ headerShown: false, gestureEnabled: false, animation: 'none' }}
            />
            <Stack.Screen name="agree" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="ask" options={{ title: 'Ask' }} />
            <Stack.Screen name="place" options={{ headerShown: false }} />
            <Stack.Screen name="ready" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="hazard/[id]" options={{ title: '' }} />
            <Stack.Screen name="prep" options={{ title: 'Get ready' }} />
            <Stack.Screen
              name="plan"
              options={{ headerShown: false, title: 'If it all goes down' }}
            />
            <Stack.Screen name="our-plan" options={{ title: 'Stay or leave?' }} />
            <Stack.Screen name="plan-make" options={{ title: 'My home' }} />
            <Stack.Screen name="count" options={{ title: 'Water and food' }} />
            <Stack.Screen name="group" options={{ title: 'Living as a group' }} />
            <Stack.Screen name="skills/[id]" options={{ title: 'Skill path' }} />
            <Stack.Screen name="home-edit" options={{ title: 'My home' }} />
            <Stack.Screen name="calc/[id]" options={{ title: '' }} />
            <Stack.Screen name="settings" options={{ title: 'Settings' }} />
            <Stack.Screen name="text-size" options={{ title: 'Text size' }} />
            <Stack.Screen name="cards/[id]" options={{ title: '' }} />
            <Stack.Screen name="power-out" options={{ headerShown: false, title: 'Power’s out' }} />
            <Stack.Screen name="closest" options={{ title: 'Closest help' }} />
            <Stack.Screen name="save-place" options={{ title: 'Save a place' }} />
            <Stack.Screen name="circle/index" options={{ title: 'My trusted circle' }} />
            <Stack.Screen name="circle/start" options={{ title: 'Trusted circle' }} />
            <Stack.Screen name="circle/join" options={{ title: 'Join a trusted circle' }} />
            <Stack.Screen name="circle/[id]" options={{ title: '' }} />
            <Stack.Screen name="circle/remove" options={{ title: 'Remove someone' }} />
            <Stack.Screen name="circle/meet" options={{ title: 'Our meeting spot' }} />
            <Stack.Screen name="circle/paper" options={{ title: 'Take it on paper' }} />
            <Stack.Screen name="circle/more" options={{ title: 'Options' }} />
            <Stack.Screen name="circle/way" options={{ title: 'Show me the way' }} />
            <Stack.Screen name="tools/index" options={{ title: 'Tools' }} />
            <Stack.Screen name="tools/[id]" options={{ title: 'Tools' }} />
            <Stack.Screen name="packs" options={{ title: 'My library' }} />
            {/* On a folding phone the paywall always takes the whole screen. The usual floating card
                keeps its size when the phone is opened, and the words on it broke in pieces. */}
            <Stack.Screen
              name="paywall"
              options={{
                headerShown: false,
                presentation: isFolding() ? 'fullScreenModal' : 'modal',
              }}
            />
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
          <Floats />
        </View>
      </PowerOutProvider>
      <NightBar />
      {/* Now and then, after someone leaves a guide: "there's more in the library". */}
      <PackPopupHost />
      <ComeBackHost />
      <SharePopupHost />
      {/* Night mode's red wash goes over everything; the low-battery offer over that. */}
      <NightWash />
      <BatteryPrompt />
      {covered && <FirstCover onElsewhere={reveal} />}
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

/**
 * Night blue over the empty Home of a first launch, until the welcome page is up. A first launch
 * from a link can open another tab instead, and stays there: then there is nothing to wait for.
 */
function FirstCover(props: { onElsewhere: () => void }) {
  const path = usePathname();
  const { onElsewhere } = props;
  useEffect(() => {
    if (path === '/' || path === '/welcome') return;
    const t = setTimeout(onElsewhere, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0A1830', zIndex: 100 }]} />;
}

/**
 * Google Analytics: which screens people use (the address, like /maps or /help/cpr).
 * A part of its own that draws nothing, so moving between screens only wakes this up and
 * doesn't make the whole app frame above every screen draw itself again.
 */
function ScreenTracker() {
  const path = usePathname();
  // People in someone's circle stay out of it: only that a person's page was open.
  useEffect(
    () => trackScreen(/^\/circle\/[a-z0-9]{8,}$/.test(path) ? '/circle/person' : path),
    [path],
  );
  // Which plan and which guide library, so we can see what paying people use most.
  const plan = usePlan();
  const { state } = useLibrary();
  const kind = plan.trial ? 'trial' : plan.kind;
  const library = !state.pack ? 'none' : state.complete ? state.pack : `${state.pack} (part)`;
  useEffect(() => trackWho(kind, library), [kind, library]);
  return null;
}

/**
 * A screen with its title bar on top. It measures the bar, so a page laid out as an open
 * book (folding phones) can slide up underneath and carry the title on its own paper.
 */
function ScreenFrame(props: { head: ReactNode; wide?: boolean; children: ReactNode }) {
  const [height, setHeight] = useState(0);
  // A closed folding phone keeps its camera, clock and battery in a column down the right
  // side. An ordinary page stays out from under it. (An open book makes its own room.)
  const insets = useSafeAreaInsets();
  const book = useBook();
  const side = props.wide || book ? null : { paddingLeft: insets.left, paddingRight: insets.right };
  return (
    <View style={{ flex: 1 }}>
      <Backdrop />
      {props.head != null && (
        <View
          style={{ zIndex: 1 }}
          pointerEvents="box-none"
          onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        >
          {props.head}
        </View>
      )}
      <BookHead.Provider value={props.head != null ? height : 0}>
        <View style={[{ flex: 1 }, side]}>{props.children}</View>
      </BookHead.Provider>
    </View>
  );
}
