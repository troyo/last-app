// Adds to app.json what can't be written as plain JSON: the Meta (Facebook) Ads SDK and its
// client token.
//
// The client token is REQUIRED. Without it the Android app crashes while starting (Meta's SDK
// refuses to initialize, and the React Native module then throws). It isn't a secret (it ships
// inside the app). It comes from developers.facebook.com > the app > App settings > Advanced >
// Client token.

const fs = require('fs');
const path = require('path');
const { withInfoPlist } = require('expo/config-plugins');

const META_APP_ID = '1467205934981583';
const META_CLIENT_TOKEN = '70664dcc4eb2311d09364b6533613565';

// iPhone only: the SDK starts at launch (the package hooks the app delegate) but must not log
// anything until the person has answered the tracking question. src/lib/meta-ads.ts switches
// logging on right after the answer, and the install is logged then. Android keeps the plugin's
// `autoLogAppEventsEnabled: true` below, since there is no question to wait for.
const withIPhoneLoggingOffUntilAsked = (config) =>
  withInfoPlist(config, (c) => {
    c.modResults.FacebookAutoLogAppEventsEnabled = false;
    return c;
  });

// Google Analytics (Firebase). GoogleService-Info.plist comes from Firebase (Project settings >
// Your apps > Last App iOS). It isn't a secret: it ships inside the app. Until it's in the repo
// the Firebase setup is skipped, so builds still work; analytics.ts then quietly does nothing.
const GOOGLE_PLIST = './GoogleService-Info.plist';
const hasFirebase = fs.existsSync(path.join(__dirname, GOOGLE_PLIST));
const firebasePlugins = hasFirebase
  ? [
      '@react-native-firebase/app',
      // No advertising ID: Analytics is for understanding use, not ads, so it doesn't need the
      // tracking question (Meta handles ads).
      ['@react-native-firebase/analytics', { ios: { withoutAdIdSupport: true } }],
    ]
  : [];

module.exports = ({ config }) => ({
  ...config,
  ios: hasFirebase
    ? {
        ...config.ios,
        googleServicesFile: GOOGLE_PLIST,
        // analytics.ts logs each screen by its address (/maps, /help/cpr). Firebase's own
        // screen tracking would add a second, meaningless screen_view (RNSScreen) for each.
        infoPlist: { ...config.ios?.infoPlist, FirebaseAutomaticScreenReportingEnabled: false },
      }
    : config.ios,
  plugins: [
    ...(config.plugins ?? []),
    // Firebase's iPhone SDK (v27+) only installs as dynamic frameworks. The Firebase packages
    // are linked whether or not the plist is there, so this is always on.
    // expo-ai (the on-phone AI behind Ask) needs Android 8+ and a newer Kotlin for Google's
    // ML Kit. iPhone needs nothing extra: it checks for Apple Intelligence while running.
    [
      'expo-build-properties',
      {
        ios: { useFrameworks: 'dynamic' },
        android: { minSdkVersion: 26, kotlinVersion: '2.2.21' },
      },
    ],
    ...firebasePlugins,
    // Listed before the Meta plugin on purpose: Expo applies these in reverse, so this one gets
    // the last word on the key the Meta plugin also writes.
    withIPhoneLoggingOffUntilAsked,
    [
      'react-native-fbsdk-next',
      {
        appID: META_APP_ID,
        clientToken: META_CLIENT_TOKEN,
        displayName: config.name,
        scheme: `fb${META_APP_ID}`,
        // Installs, launches and purchases are logged by the SDK itself (see src/lib/meta-ads.ts).
        autoLogAppEventsEnabled: true,
        // The advertising ID is what ties an install back to the ad. On iPhone it is only
        // available once the person allows tracking (expo-tracking-transparency asks).
        advertiserIDCollectionEnabled: true,
        // Android starts the SDK itself at launch. iPhone ignores this key (the app delegate
        // hook starts it there).
        isAutoInitEnabled: true,
      },
    ],
  ],
});
