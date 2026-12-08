// Adds to app.json what can't be written as plain JSON: the Meta (Facebook) Ads SDK, whose
// client token is read from an environment variable so it never has to live in the repo.
//
//   META_CLIENT_TOKEN   developers.facebook.com > the app > App settings > Advanced > Client token
//
// Set it where `eas build` and `eas update` run (EAS: `eas env:create`). It isn't a secret (it
// ships inside the app) so pasting it into META_CLIENT_TOKEN below is fine too. Without it the SDK
// stays off: nothing is logged, nothing crashes, and a production build fails on purpose so an
// untracked build can't reach the stores by accident.

const META_APP_ID = '1467205934981583';
const META_CLIENT_TOKEN = process.env.META_CLIENT_TOKEN ?? '';

if (!META_CLIENT_TOKEN && process.env.EAS_BUILD_PROFILE === 'production') {
  throw new Error(
    'META_CLIENT_TOKEN is not set, so this production build would ship without Meta ads tracking. ' +
      'Add it with `eas env:create` (see app.config.js) or build with another profile.',
  );
}

module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    [
      'react-native-fbsdk-next',
      {
        appID: META_APP_ID,
        clientToken: META_CLIENT_TOKEN || undefined,
        displayName: config.name,
        scheme: `fb${META_APP_ID}`,
        // Installs, launches and purchases are logged by the SDK itself (see src/lib/meta-ads.ts).
        autoLogAppEventsEnabled: true,
        // The advertising ID is what ties an install back to the ad. On iPhone it is only
        // available once the person allows tracking (expo-tracking-transparency asks).
        advertiserIDCollectionEnabled: true,
        // Android starts the SDK itself at launch. On iPhone the SDK only starts when the app
        // asks it to, right after the tracking question, so the first event already knows the answer.
        isAutoInitEnabled: true,
      },
    ],
  ],
  extra: {
    ...config.extra,
    // Read at runtime: with no client token the SDK is never started or asked to log anything.
    metaAds: { enabled: Boolean(META_CLIENT_TOKEN) },
  },
});
