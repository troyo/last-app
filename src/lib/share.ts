// Sharing Last App with other people.
//
// Two things live here:
//  - Share cards: any first aid card, checklist or guide can be sent as a picture
//    (see components/ShareCard.tsx) with a link to the app. A picture travels well:
//    it shows up big in a text thread, and AirDrop sends it with no phone service.
//  - The friend discount: one Apple "offer code" that everyone hands out. A friend
//    who redeems it gets the Large pack for less. Apple runs the whole thing, so
//    there's no server and nothing for us to track. Apple only allows discounts
//    through its own codes (Review Guideline 3.1.1), so this is the way to do it.
//
// Setting up the code (App Store Connect, once):
//   Apps > Last App > In-App Purchases > Large pack (pack_large) > Offer Codes >
//   Created 2026-12-09: paid offer $24.99 (US), custom code PREPFRIEND, any customer,
//   25,000 uses, no end date. That shared code still works at Apple but the app never shows or
//   sends it: each phone only hands out its own one-time codes (lib/friend-codes.ts).

import { AppState, Linking, Platform, Share } from 'react-native';
import { trackShare } from './analytics';
import { FRIEND_LINK } from './config';
import { fetchMyCodes, markSent, nextCode } from './friend-codes';
import { checkStore } from './purchases';

/** The app's App Store page. Opens the App Store app on iPhones. */
export const APP_STORE_ID = '6836123951';
export const APP_LINK = `https://apps.apple.com/app/id${APP_STORE_ID}`;

export const FRIEND_OFFER = {
  /**
   * Off until the referral setup is done (Troy, 2026-12-11: "invite 3 friends, get a year
   * free"; see lib/referrals.ts and server/README.md for the steps). Turn on only once:
   *  - App Store Connect has one-time offer codes for unlimited_yearly giving 1 month free,
   *    uploaded to the server's pool (the old $5-off Large pack codes must not be handed out),
   *  - RevenueCat has the "unlimited" entitlement and the webhook to our server.
   */
  ready: false,
  /** What one code gives a friend (the Apple offer it was made for). */
  deal: '30 days free',
  /** What the friend gets for free. */
  packName: 'Unlimited',
};

/** Apple's page for typing in (or, with a code, pre-filling) an offer code for this app. */
export function redeemLink(code?: string): string {
  const base = `https://apps.apple.com/redeem?ctx=offercodes&id=${APP_STORE_ID}`;
  return code ? `${base}&code=${encodeURIComponent(code)}` : base;
}

/** Open Apple's code screen. Works for any code made in App Store Connect, not only ours. */
export function openRedeem(code?: string) {
  Linking.openURL(redeemLink(code)).catch(() => {});
  // The pack normally arrives on its own once the code goes through. As a backup, check the
  // store when they come back to the app.
  const sub = AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    sub.remove();
    checkStore();
  });
}

/**
 * The text that goes with a friend code. The app link comes first on purpose: Apple's code page
 * can't be relied on to install the app for someone who doesn't have it yet (a friend of Troy's
 * got "To redeem the offer, install the app" with an Install button that did nothing,
 * 2026-12-09). So: get the app, then tap the code link.
 */
export function friendMessage(code: string): string {
  const o = FRIEND_OFFER;
  return (
    `Last App: survival guides that work with no internet.\n\n` +
    `1. Get the app: ${APP_LINK}\n` +
    `2. Then tap this for ${o.deal} of ${o.packName}: ${friendLink(code)}`
  );
}

/**
 * The link a friend taps. It opens our page, which hands the code to the app (so the inviter
 * gets credit, see lib/referrals.ts) and falls back to Apple's code page.
 */
export const friendLink = (code: string) => `${FRIEND_LINK}?code=${encodeURIComponent(code)}`;

/**
 * Send a friend code. Only ever one of this phone's own codes (each works for one friend), and
 * it remembers the code went out. If the phone has no code yet it asks the server once more;
 * with still none (offline, or all three already sent) it sends the app without a code.
 * The app never shows or sends a code shared by everyone (Troy, 2026-12-09).
 */
export async function sendFriendCode(code?: string): Promise<void> {
  let mine = code ?? nextCode()?.code;
  if (!mine) {
    await fetchMyCodes(true);
    mine = nextCode()?.code;
  }
  if (!mine) {
    await shareSheet(appMessage());
    return;
  }
  const done = await shareSheet(friendMessage(mine), undefined, 'friend_code');
  if (done) markSent(mine);
}

/** "Share Last App" without a code. */
export function appMessage(): string {
  return `Last App: survival guides that work with no internet. Get it here: ${APP_LINK}`;
}

/**
 * Open the phone's share sheet. `url` is a picture file to send with the words (phones only).
 * `what` names what was shared, for Google Analytics (app, friend_code, guide, card).
 */
export async function shareSheet(message: string, url?: string, what = 'app'): Promise<boolean> {
  try {
    const r =
      url && Platform.OS === 'ios'
        ? await Share.share({ url, message })
        : url
          ? await Share.share({ message, url })
          : await Share.share({ message });
    // True if it was actually sent somewhere (iPhone tells us; Android can't, so assume yes).
    const sent = r.action !== Share.dismissedAction;
    if (sent) trackShare(what);
    return sent;
  } catch {
    // The browser has no share option, or something went wrong: nothing to do.
    return false;
  }
}
