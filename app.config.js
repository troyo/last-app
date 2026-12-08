// Adds to app.json what can't be written as plain JSON: the Meta (Facebook) Ads SDK and its
// client token.
//
// The client token is REQUIRED. Without it the Android app crashes while starting (Meta's SDK
// refuses to initialize, and the React Native module then throws), so a build or update is
// refused below rather than shipped broken. Get it from developers.facebook.com > the app >
// App settings > Advanced > Client token. It isn't a secret (it ships inside the app), so paste
// it into META_CLIENT_TOKEN here, or set the META_CLIENT_TOKEN environment variable wherever
// `expo start`, `eas build` and `eas update` run (EAS: `eas env:create`).

const META_APP_ID = '1467205934981583';
const META_CLIENT_TOKEN = process.env.META_CLIENT_TOKEN || '';

if (!META_CLIENT_TOKEN) {
  throw new Error(
    'META_CLIENT_TOKEN is not set. Meta’s SDK needs the app’s client token or the Android app ' +
      'crashes at launch. Paste it into app.config.js or set the environment variable (see the ' +
      'comment at the top of app.config.js).',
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
        clientToken: META_CLIENT_TOKEN,
        displayName: config.name,
        scheme: `fb${META_APP_ID}`,
        // Installs, launches and purchases are logged by the SDK itself (see src/lib/meta-ads.ts).
        autoLogAppEventsEnabled: true,
        // The advertising ID is what ties an install back to the ad. On iPhone it is only
        // available once the person allows tracking (expo-tracking-transparency asks).
        advertiserIDCollectionEnabled: true,
        // Android starts the SDK itself at launch. iPhone ignores this key: there the SDK only
        // starts when the app asks it to, right after the tracking question (meta-ads.ts).
        isAutoInitEnabled: true,
      },
    ],
  ],
});
