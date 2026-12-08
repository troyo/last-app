// Measuring our Meta (Facebook / Instagram) ads: tells Meta when the app is installed, when
// setup is finished and when a pack is bought, so a campaign can be judged by real installs
// and sales instead of clicks.
//
// Meta's SDK logs the install, each launch and the time spent on its own
// (autoLogAppEventsEnabled in app.config.js). This file adds the few events it can't know
// about, and decides *when* the SDK starts:
//
//   Android  the SDK starts itself when the app process starts, so the install is logged
//            before any screen is drawn.
//   iPhone   the SDK only starts when we say so. We wait until the person has answered the
//            tracking question (App Tracking Transparency), so the very first event already
//            carries their answer: Meta can only match an install to an ad when they said yes.
//
// Everything here is a no-op until the client token is set (see app.config.js) and in the
// web preview (meta-ads.web.ts), so no screen has to care.

import Constants from 'expo-constants';
import * as Tracking from 'expo-tracking-transparency';
import { Platform } from 'react-native';
import { AppEventsLogger, Settings } from 'react-native-fbsdk-next';

/** Off until app.config.js is given the Meta client token. */
export const META_ADS_ENABLED: boolean = Constants.expoConfig?.extra?.metaAds?.enabled === true;

// Meta's standard event and parameter names, so the dashboard understands them.
// https://developers.facebook.com/docs/app-events/reference
const EVENT = {
  setupDone: 'fb_mobile_tutorial_completion',
  checkoutStarted: 'fb_mobile_initiated_checkout',
} as const;
const PARAM = {
  contentId: 'fb_content_id',
  contentType: 'fb_content_type',
  currency: 'fb_currency',
  numItems: 'fb_num_items',
} as const;

let started = false;
// Events asked for before the SDK is running wait here and go out the moment it starts.
let waiting: (() => void)[] = [];

function startSdk() {
  if (started || !META_ADS_ENABLED) return;
  try {
    Settings.initializeSDK();
    started = true;
  } catch {
    return; // no native module (Expo Go): nothing can be logged either, so leave the queue
  }
  const queued = waiting;
  waiting = [];
  queued.forEach((send) => send());
}

const onIPhone = () => Platform.OS === 'ios' && Tracking.isAvailable();

/**
 * Call once at launch. Android starts logging right away. On iPhone the SDK waits for the
 * tracking answer; people who already answered (every launch after the first) start right away.
 */
export function startMetaAds() {
  if (!META_ADS_ENABLED || started) return;
  if (!onIPhone()) return startSdk();
  Tracking.getTrackingPermissionsAsync()
    .then((p) => {
      // Not asked yet: askTrackingPermission (on the terms page) starts the SDK once they answer.
      if (p.status !== Tracking.PermissionStatus.UNDETERMINED) return rememberAnswer(p.granted);
    })
    .catch(() => startSdk());
}

/**
 * The one-time iPhone question "Allow Last App to track your activity?". Ask it when the app
 * is open and calm and the person has just chosen to use it; iOS silently returns "not
 * determined" if the app isn't the active one. Whatever the answer (or if there was nothing to
 * ask), Meta's SDK starts afterwards. Does nothing on Android and when Meta ads are off.
 */
export async function askTrackingPermission(): Promise<void> {
  if (!META_ADS_ENABLED) return;
  if (!onIPhone()) return startSdk();
  try {
    let p = await Tracking.getTrackingPermissionsAsync();
    if (p.status === Tracking.PermissionStatus.UNDETERMINED && p.canAskAgain) {
      p = await Tracking.requestTrackingPermissionsAsync();
    }
    await rememberAnswer(p.granted);
  } catch {
    startSdk(); // can't ask (odd device state): log without the advertising ID rather than not at all
  }
}

// Hands the tracking answer to Meta's SDK, then starts it. On iOS 17+ the SDK reads the
// answer from the system itself and ignores this (it prints a one-line warning); older
// iPhones still need to be told.
async function rememberAnswer(granted: boolean) {
  try {
    await Settings.setAdvertiserTrackingEnabled(granted);
  } catch {
    // nothing to do: the SDK reads the answer from the system on current iPhones
  }
  startSdk();
}

function log(send: () => void) {
  if (!META_ADS_ENABLED) return;
  const safely = () => {
    try {
      send();
    } catch {
      // never let measurement break the app
    }
  };
  if (started) safely();
  else waiting.push(safely);
}

/** Setup is over: the person is through the welcome tour, the terms and the free-guides offer. */
export function logSetupDone(savedFreeGuides: boolean) {
  log(() =>
    AppEventsLogger.logEvent(EVENT.setupDone, { saved_free_guides: savedFreeGuides ? 'yes' : 'no' }),
  );
}

/** The App Store / Google Play payment sheet is about to open. */
export function logCheckoutStarted(productId: string, price?: number | null, currency?: string | null) {
  log(() => {
    const params: Record<string, string | number> = {
      [PARAM.contentId]: productId,
      [PARAM.contentType]: 'product',
      [PARAM.numItems]: 1,
    };
    if (currency) params[PARAM.currency] = currency;
    if (typeof price === 'number') AppEventsLogger.logEvent(EVENT.checkoutStarted, price, params);
    else AppEventsLogger.logEvent(EVENT.checkoutStarted, params);
  });
}

/**
 * A pack was bought. The amount and currency come from the store's own price list; when the
 * phone hasn't heard back from the store yet, the sale is still counted, just without a value.
 */
export function logPurchase(productId: string, price?: number | null, currency?: string | null) {
  log(() => {
    const params = { [PARAM.contentId]: productId, [PARAM.contentType]: 'product', [PARAM.numItems]: 1 };
    if (typeof price === 'number' && currency) AppEventsLogger.logPurchase(price, currency, params);
    else AppEventsLogger.logEvent(AppEventsLogger.AppEvents?.Purchased ?? 'fb_mobile_purchase', params);
  });
}
