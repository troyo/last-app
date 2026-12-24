// Google Analytics (through Firebase): shows Troy how people use the app, in the same Google
// Analytics account as the website (trylastapp.com). Meta (meta-ads.ts) is for judging ads;
// this is for understanding use: which screens and guides people open, where they share,
// and how many go from looking at packs to buying one.
//
// What Firebase logs on its own once the app has GoogleService-Info.plist: first open, app
// opens, time in the app, app updates, rough country and device model. This file adds the
// screens and the few events it can't know about.
//
// Kept private on purpose:
//   - no advertising ID (app.config.js turns Google's ad ID support off), so this is not
//     "tracking" in Apple's sense and doesn't depend on the tracking question
//   - no search words, questions asked or places typed: only which guide or screen
//   - nothing from the family plan, the checklists or the setup answers, and never where
//     someone is or which area a saved map covers
//   - nothing that names the person
// Events are queued on the phone and sent when there's a connection, so offline use is
// counted later, not lost.
//
// The web preview uses analytics.web.ts, where all of this does nothing. Every call here is
// wrapped so measurement can never break the app.

import {
  getAnalytics,
  logEvent,
  logScreenView,
  setUserProperties,
} from '@react-native-firebase/analytics';
import type { Use } from './analytics-events';

function send(fn: (a: ReturnType<typeof getAnalytics>) => unknown) {
  try {
    const r = fn(getAnalytics());
    // Most calls return a promise; a failed one must not surface as an unhandled rejection.
    if (r && typeof (r as Promise<unknown>).catch === 'function') {
      (r as Promise<unknown>).catch(() => {});
    }
  } catch {
    // no native module (Expo Go) or Firebase not set up: nothing to measure with
  }
}

// Google Analytics caps parameter values at 100 characters.
const cut = (s: string) => (s.length > 100 ? s.slice(0, 100) : s);

let lastScreen = '';
/** A new screen came into view. `path` is the address, like /maps or /help/cpr (which card). */
export function trackScreen(path: string) {
  if (!path || path === lastScreen) return;
  lastScreen = path;
  send((a) => logScreenView(a, { screen_name: cut(path), screen_class: cut(path) }));
}

/** The screen in view now, for things that must not pop up just anywhere. */
export const currentScreen = () => lastScreen;

/** A downloaded guide was opened. */
export function trackGuideOpen(guide: {
  id: string;
  title: string;
  topic: string;
  type: string;
  tier: string;
}) {
  send((a) =>
    logEvent(a, 'guide_open' as string, {
      guide_id: cut(guide.id),
      guide_title: cut(guide.title),
      topic: cut(guide.topic),
      guide_type: guide.type,
      pack: guide.tier,
    }),
  );
}

/** Setup is over: welcome tour, terms and the free-guides offer are done. */
export function trackSetupDone(savedFreeGuides: boolean) {
  send((a) =>
    logEvent(a, 'tutorial_complete', {
      saved_free_guides: savedFreeGuides ? 'yes' : 'no',
    } as never),
  );
}

function money(productId: string, price?: number | null, currency?: string | null) {
  const p: Record<string, unknown> = {
    items: [{ item_id: productId, item_name: productId, quantity: 1 }],
  };
  if (typeof price === 'number' && currency) {
    p.value = price;
    p.currency = currency;
    (p.items as Record<string, unknown>[])[0].price = price;
  }
  return p;
}

/** The App Store payment sheet is about to open. */
export function trackCheckoutStarted(
  productId: string,
  price?: number | null,
  currency?: string | null,
) {
  send((a) => logEvent(a, 'begin_checkout', money(productId, price, currency) as never));
}

/** A pack was bought (fresh buys only, not restores). Shows up as revenue in Analytics. */
export function trackPurchase(productId: string, price?: number | null, currency?: string | null) {
  send((a) => logEvent(a, 'purchase', money(productId, price, currency) as never));
}

/** Something was sent from the share sheet. `what`: app, friend_code, guide, card. */
export function trackShare(what: string) {
  send((a) =>
    logEvent(a, 'share', { method: 'share_sheet', content_type: what, item_id: what } as never),
  );
}

/** Pack pop-up and share pop-up events: same names and tags as on Meta (see pack-popup.ts). */
export function trackPopup(event: string, tags: Record<string, string | number>) {
  send((a) => logEvent(a, event as string, tags));
}

/** A question was asked in Ask. Only whether the phone's AI helped and whether anything was
 * found: never the question itself. */
export function trackAsk(r: { ai: boolean; found: boolean }) {
  send((a) => logEvent(a, 'ask_question' as string, { ai: r.ai ? 1 : 0, found: r.found ? 1 : 0 }));
}

/** "Did this help?" on an Ask answer: yes/no, whether the AI wrote a quick answer, and the id of
 * the guide or card shown first (like help-bleeding). Never the question. This is how we find
 * what Ask gets wrong and fix it in the next update. */
export function trackAskFeedback(r: { helpful: boolean; ai: boolean; top: string }) {
  send((a) =>
    logEvent(a, 'ask_feedback' as string, {
      helpful: r.helpful ? 1 : 0,
      ai: r.ai ? 1 : 0,
      top_answer: cut(r.top),
    }),
  );
}

/** A part of the app was used. Every event and what it may carry is listed in
 * analytics-events.ts, so nothing personal can be added by accident. */
export function trackUse<K extends keyof Use>(name: K, tags: Use[K]) {
  send((a) => logEvent(a, name as string, tags as Record<string, string | number>));
}

/** What kind of plan and library this phone has, so use can be compared between them. */
export function trackWho(plan: string, library: string) {
  send((a) => setUserProperties(a, { member_plan: cut(plan), library_size: cut(library) }));
}
