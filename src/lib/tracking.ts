// Meta (Facebook) ad tracking, so Meta ads can see which ads led to installs
// and pack purchases.
//
// Rules this file follows:
//   - Nothing happens until the person has finished setup and is on Home.
//   - On iPhone, Apple's "Allow tracking?" prompt is asked once. If they say
//     no, Meta still gets anonymous install and purchase counts (Apple allows
//     that), but never the phone's ad ID.
//   - With no internet, Meta's SDK keeps the events on the phone and sends
//     them later. Every call here is wrapped so a failure can never stop the
//     app, a purchase, or a guide from opening.
//
// The rest of the app only calls startTracking() and trackPurchase().

import { Platform } from 'react-native';
import { AppEventsLogger, Settings } from 'react-native-fbsdk-next';
import {
  getTrackingPermissionsAsync,
  requestTrackingPermissionsAsync,
} from 'expo-tracking-transparency';
import { META_APP_ID, META_CLIENT_TOKEN } from './config';

const ENABLED = META_APP_ID !== '' && META_CLIENT_TOKEN !== '';
let started: Promise<void> | null = null;

/** Ask about tracking (iPhone, once) and switch on Meta's SDK. Safe to call many times. */
export function startTracking(): Promise<void> {
  if (!ENABLED) return Promise.resolve();
  if (started) return started;
  started = (async () => {
    try {
      let allowed = Platform.OS !== 'ios';
      if (Platform.OS === 'ios') {
        const now = await getTrackingPermissionsAsync();
        const answer = now.canAskAgain ? await requestTrackingPermissionsAsync() : now;
        allowed = answer.granted;
        await Settings.setAdvertiserTrackingEnabled(allowed);
      }
      Settings.setAdvertiserIDCollectionEnabled(allowed);
      Settings.setAppID(META_APP_ID);
      Settings.setClientToken(META_CLIENT_TOKEN);
      Settings.initializeSDK();
    } catch {
      // Tracking is extra. If anything goes wrong the app carries on without it.
    }
  })();
  return started;
}

/** Tell Meta a pack was bought. amount is the store's real price, like 14.99. */
export function trackPurchase(productId: string, amount: number | null, currency: string | null) {
  if (!ENABLED) return;
  startTracking()
    .then(() => {
      AppEventsLogger.logPurchase(amount ?? 0, currency || 'USD', {
        [AppEventsLogger.AppEventParams.ContentID]: productId,
        [AppEventsLogger.AppEventParams.ContentType]: 'pack',
      });
    })
    .catch(() => {});
}
