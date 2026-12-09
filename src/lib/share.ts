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
//   25,000 uses, no end date. A new code needs a new custom code there, then change it here.

import { AppState, Linking, Platform, Share } from 'react-native';
import { markSent, nextCode } from './friend-codes';
import { checkStore } from './purchases';

/** The app's App Store page. Opens the App Store app on iPhones. */
export const APP_STORE_ID = '6836123951';
export const APP_LINK = `https://apps.apple.com/app/id${APP_STORE_ID}`;

export const FRIEND_OFFER = {
  /** Flip to true only once the custom code exists in App Store Connect and works. */
  ready: true,
  /** Custom code on the "Friend 20 off Large" offer (pack_large), 25,000 uses, no end date. */
  code: 'PREPFRIEND',
  /** What the friend saves. Apple's price list has no $23.99, so it's $24.99 instead of $30. */
  deal: '$5 off',
  /** The pack the code is attached to. Apple ties each code to one product. */
  packName: 'Large',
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

/** The text that goes with a friend code. Short, friendly, everything they need. */
export function friendMessage(code: string = FRIEND_OFFER.code): string {
  const o = FRIEND_OFFER;
  return (
    `I use Last App, a survival guide that works with no internet or phone service. ` +
    `Here’s ${o.deal} the ${o.packName} pack (the whole library) with my code ${code}:\n${redeemLink(code)}\n\n` +
    `Get the app: ${APP_LINK}`
  );
}

/**
 * Send a friend code. Uses one of this phone's own codes (each works for one friend) and
 * remembers it went out. With none left or none yet, it sends the shared code instead.
 */
export async function sendFriendCode(code?: string): Promise<void> {
  const mine = code ?? nextCode()?.code;
  if (!mine) {
    await shareSheet(friendMessage());
    return;
  }
  const done = await shareSheet(friendMessage(mine));
  if (done) markSent(mine);
}

/** "Share Last App" without a code. */
export function appMessage(): string {
  return `I use Last App, a survival guide that works with no internet or phone service. It’s worth having on your phone: ${APP_LINK}`;
}

/** Open the phone's share sheet. `url` is a picture file to send with the words (phones only). */
export async function shareSheet(message: string, url?: string): Promise<boolean> {
  try {
    const r =
      url && Platform.OS === 'ios'
        ? await Share.share({ url, message })
        : url
          ? await Share.share({ message, url })
          : await Share.share({ message });
    // True if it was actually sent somewhere (iPhone tells us; Android can't, so assume yes).
    return r.action !== Share.dismissedAction;
  } catch {
    // The browser has no share option, or something went wrong: nothing to do.
    return false;
  }
}
