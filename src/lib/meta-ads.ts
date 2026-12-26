// Measuring our Meta (Facebook / Instagram) ads: tells Meta when the app is installed, when
// setup is finished and when a pack is bought, so a campaign can be judged by real installs
// and sales instead of clicks.
//
// Meta's SDK logs the install, each launch and the time spent on its own once its automatic
// logging is on. This file adds the few events it can't know about, and decides *when* that
// logging starts:
//
//   Android  logging is on from the moment the app process starts (app.config.js), so the
//            install is logged before any screen is drawn. There is no tracking question.
//   iPhone   the SDK itself starts at launch (the package hooks the app delegate), but it ships
//            with automatic logging OFF (app.config.js). We switch it on only once the person
//            has answered the tracking question (App Tracking Transparency), so the install is
//            logged with their answer attached: Meta can only match an install to an ad when
//            they said yes. The install goes out as soon as the app is active again after the
//            question (closing the system alert does that), or at the latest the next time the
//            app is opened. After the first answer, logging stays on from launch.
//
// The web preview uses meta-ads.web.ts, where all of this does nothing. Every call here is
// wrapped so measurement can never break the app.

import * as Tracking from 'expo-tracking-transparency';
import { Platform } from 'react-native';
import { AppEventsLogger, Settings } from 'react-native-fbsdk-next';

// Meta's standard event and parameter names, so the dashboard understands them.
// https://developers.facebook.com/docs/app-events/reference
// Meta's standard event names (what Ads Manager can optimize for). The SDK's own constants are
// used when it has them; these strings are the same values, for when it doesn't.
const EVENT = {
  setupDone: 'fb_mobile_tutorial_completion',
  checkoutStarted: 'fb_mobile_initiated_checkout',
  contentView: 'fb_mobile_content_view',
  startTrial: 'StartTrial',
  subscribe: 'Subscribe',
} as const;
const std = (name: 'StartTrial' | 'Subscribe' | 'ViewedContent', fallback: string): string =>
  (AppEventsLogger.AppEvents as Record<string, string> | undefined)?.[name] ?? fallback;
const PARAM = {
  contentId: 'fb_content_id',
  contentType: 'fb_content_type',
  currency: 'fb_currency',
  numItems: 'fb_num_items',
} as const;

let loggingOn = false;

// Turns the SDK's own logging on (the setting is remembered by the SDK between launches) and
// makes sure the SDK is running. On iPhone it already is; `initializeSDK` is then a no-op.
function turnLoggingOn() {
  if (loggingOn) return;
  try {
    Settings.setAutoLogAppEventsEnabled(true);
    Settings.initializeSDK();
    loggingOn = true;
  } catch {
    // no native module (Expo Go): nothing to measure with
  }
}

const onIPhone = () => Platform.OS === 'ios' && Tracking.isAvailable();

// On iPhone, Meta's SDK (v18, "Log in-app events automatically", locked on for this app) logs
// App Store sales itself: Purchase for Lifetime, StartTrial or Subscribe for the yearly plan,
// and Subscribe again for later charges it sees when the app opens. The SDK also drops a
// manual Purchase/Subscribe/StartTrial that matches one of its own within 60 seconds (same
// event, amount, currency and product id in fb_content_id), so the sale events below are
// counted once even though both send them. Keep amount, currency and fb_content_id on them,
// or that matching fails. StartTrial is skipped on iPhone anyway (nothing to add to Meta's).
const storeLogsTrials = () => Platform.OS === 'ios';
// Without the store's own amount and currency, a manual sale can't be matched to Meta's, so on
// iPhone it is left to Meta's automatic logging alone.
const cantDedupe = (price?: number | null, currency?: string | null) =>
  Platform.OS === 'ios' && (typeof price !== 'number' || !currency);

/**
 * Call once at launch. On iPhone, people who already answered the tracking question (every
 * launch after the first) get logging turned on right away; a first launch waits for
 * askTrackingPermission. Android has nothing to wait for.
 */
export function startMetaAds() {
  if (loggingOn) return;
  if (!onIPhone()) return turnLoggingOn();
  Tracking.getTrackingPermissionsAsync()
    .then((p) => {
      // Not asked yet: askTrackingPermission (on the terms page) turns logging on once they answer.
      if (p.status !== Tracking.PermissionStatus.UNDETERMINED) return rememberAnswer(p.granted);
    })
    .catch(() => turnLoggingOn());
}

/**
 * The one-time iPhone question "Allow Last App to track your activity?". Ask it when the app
 * is open and calm and the person has just chosen to use it; iOS silently returns "not
 * determined" if the app isn't the active one. Whatever the answer (or if there was nothing to
 * ask), logging is turned on afterwards. On Android there is nothing to ask.
 */
export async function askTrackingPermission(): Promise<void> {
  if (loggingOn) return; // already answered and running (every launch after the first)
  if (!onIPhone()) return turnLoggingOn();
  try {
    let p = await Tracking.getTrackingPermissionsAsync();
    if (p.status === Tracking.PermissionStatus.UNDETERMINED && p.canAskAgain) {
      p = await Tracking.requestTrackingPermissionsAsync();
    }
    // Still no answer (iOS gives none when the app isn't in front): keep logging off and
    // ask again next launch, rather than count the install without the answer.
    if (p.status === Tracking.PermissionStatus.UNDETERMINED && p.canAskAgain) return;
    await rememberAnswer(p.granted);
  } catch {
    turnLoggingOn(); // can't ask (odd device state): log without the advertising ID rather than not at all
  }
}

// Hands the tracking answer to Meta's SDK, then turns logging on. On iOS 17+ the SDK reads
// the answer from the system itself and ignores this (it prints a one-line warning); older
// iPhones still need to be told.
async function rememberAnswer(granted: boolean) {
  try {
    await Settings.setAdvertiserTrackingEnabled(granted);
  } catch {
    // nothing to do: the SDK reads the answer from the system on current iPhones
  }
  turnLoggingOn();
}

function log(send: () => void) {
  try {
    send();
  } catch {
    // never let measurement break the app
  }
}

/** Meta's anonymous id for this install (null when the SDK isn't running). */
export async function metaAnonymousId(): Promise<string | null> {
  try {
    return await AppEventsLogger.getAnonymousID();
  } catch {
    return null;
  }
}

/** Setup is over: the person is through the welcome tour, the terms and the free-guides offer. */
export function logSetupDone(savedFreeGuides: boolean) {
  log(() =>
    AppEventsLogger.logEvent(EVENT.setupDone, { saved_free_guides: savedFreeGuides ? 'yes' : 'no' }),
  );
}

/**
 * The App Store / Google Play payment sheet is about to open. When it opens on a free trial,
 * nothing is charged today, so no amount is sent (trial: 'yes' tells the two apart).
 */
export function logCheckoutStarted(
  productId: string,
  price?: number | null,
  currency?: string | null,
  trial = false,
) {
  log(() => {
    const params: Record<string, string | number> = {
      [PARAM.contentId]: productId,
      [PARAM.contentType]: 'product',
      [PARAM.numItems]: 1,
      trial: trial ? 'yes' : 'no',
    };
    if (trial) price = 0;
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
  if (cantDedupe(price, currency)) return;
  log(() => {
    const params = { [PARAM.contentId]: productId, [PARAM.contentType]: 'product', [PARAM.numItems]: 1 };
    if (typeof price === 'number' && currency) AppEventsLogger.logPurchase(price, currency, params);
    else AppEventsLogger.logEvent(AppEventsLogger.AppEvents?.Purchased ?? 'fb_mobile_purchase', params);
  });
}

/**
 * A free trial of the yearly plan started (Meta's standard StartTrial, the event to optimize
 * trial ads for). Nothing is charged today, so the value is 0; predicted_ltv carries the
 * yearly price the trial turns into, for Meta's value-based bidding.
 */
export function logStartTrial(productId: string, price?: number | null, currency?: string | null) {
  if (storeLogsTrials()) return;
  log(() => {
    const params: Record<string, string | number> = {
      [PARAM.contentId]: productId,
      [PARAM.contentType]: 'subscription',
    };
    if (currency) params[PARAM.currency] = currency;
    if (typeof price === 'number') params.predicted_ltv = price;
    AppEventsLogger.logEvent(std('StartTrial', EVENT.startTrial), 0, params);
  });
}

/**
 * A paid yearly subscription began: bought straight away, or a free trial that rolled into
 * its first paid year (`converted`). Meta's standard Subscribe, with the amount charged.
 */
export function logSubscribe(
  productId: string,
  price?: number | null,
  currency?: string | null,
  converted = false,
) {
  if (cantDedupe(price, currency)) return;
  log(() => {
    const params: Record<string, string | number> = {
      [PARAM.contentId]: productId,
      [PARAM.contentType]: 'subscription',
      from_trial: converted ? 'yes' : 'no',
    };
    if (currency) params[PARAM.currency] = currency;
    if (typeof price === 'number') AppEventsLogger.logEvent(std('Subscribe', EVENT.subscribe), price, params);
    else AppEventsLogger.logEvent(std('Subscribe', EVENT.subscribe), params);
  });
}

/** The paywall came into view (Meta's standard ViewContent, content type 'paywall'). */
export function logPaywallView(source: string) {
  log(() =>
    AppEventsLogger.logEvent(std('ViewedContent', EVENT.contentView), {
      [PARAM.contentType]: 'paywall',
      [PARAM.contentId]: source,
    }),
  );
}

/**
 * Something happened with the pack pop-up (shown, tapped, closed, faded, bought). Shows up in
 * Meta Events Manager under the event's name, split by look and timing. See pack-popup.ts.
 */
export function logPopup(event: string, tags: Record<string, string | number>) {
  log(() => AppEventsLogger.logEvent(event, tags));
}
