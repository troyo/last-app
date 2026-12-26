// Paying for Unlimited.
//
//   Free        the Small pack and 1 offline map
//   Unlimited  every guide and unlimited maps, bought one of two ways:
//                 Yearly    a subscription (about $19.99 a year, first 7 days free)
//                 Lifetime  a one-time purchase (about $49.99)
//
// People who bought the old packs keep what they paid for, forever:
//   Large owners   have Unlimited for life, nothing more to pay
//   Medium owners  keep the Medium pack, and can move up to Lifetime for a lower
//                  price (about $34.99, so their $15 still counts)
// The old pack products are no longer sold, but their IDs stay here so "restore" works.
//
// The promise we make on the paywall, and how this file keeps it:
//   "What you save while you're a paying member stays on your phone and keeps working
//    offline, even if you cancel."
//   - A subscriber who has paid at least once keeps reading everything already on the
//     phone after the subscription ends (`keeps`). Only saving NEW guides needs Unlimited.
//   - A free trial that ends without paying goes back to the free guides (Troy's call).
//   - Nothing is ever locked because the phone is offline: an expiry date is only trusted
//     when the store confirmed it, and without a connection there's a long grace period.
//
// Product IDs below must match App Store Connect / Google Play exactly. The stores set the
// real price; the labels here only show until the phone hears back from the store.
//
// The store connection goes through RevenueCat (store-iap.ts). Products are bought by
// their store IDs directly, so no RevenueCat "offerings" or "entitlements" are needed
// for the app to work.
//
// Everything else in the app only talks to this file.

import { useSyncExternalStore } from 'react';
import { PackId } from './catalog';
import { File, Paths } from './fs';
import { logCheckoutStarted, logPurchase, logStartTrial, logSubscribe } from './meta-ads';
import { trackCheckoutStarted, trackPurchase } from './analytics';
import * as Store from './store-iap';

/** Test mode: nothing is charged and buttons just flip the switch. Only the web preview. */
export const TEST_MODE = !Store.STORE_AVAILABLE;

export const PRODUCTS = {
  yearly: 'unlimited_yearly',
  lifetime: 'unlimited_lifetime',
  /** Lifetime at a lower price, only for people who own the old Medium pack. */
  lifetimeUpgrade: 'unlimited_lifetime_upgrade',
  // The old packs. Not sold any more; kept so earlier buyers stay unlocked.
  medium: 'pack_medium',
  large: 'pack_large',
  upgrade: 'pack_large_upgrade',
} as const;
export type ProductKey = keyof typeof PRODUCTS;
/** The products on sale today. */
export type PlanKey = 'yearly' | 'lifetime' | 'lifetimeUpgrade';
const ON_SALE: PlanKey[] = ['yearly', 'lifetime', 'lifetimeUpgrade'];
const SUBSCRIPTIONS: ProductKey[] = ['yearly'];
const isSub = (id: string) => SUBSCRIPTIONS.some((k) => PRODUCTS[k] === id);

const FALLBACK_PRICE: Record<ProductKey, string> = {
  yearly: '$19.99',
  lifetime: '$49.99',
  lifetimeUpgrade: '$34.99',
  medium: '$15',
  large: '$30',
  upgrade: '$15',
};
const FALLBACK_AMOUNT: Partial<Record<ProductKey, number>> = {
  yearly: 19.99,
  lifetime: 49.99,
  lifetimeUpgrade: 34.99,
};
/** Days of free trial on the yearly plan, shown until the store answers. */
const FALLBACK_TRIAL_DAYS = 7;

// With no connection, a subscription keeps working this long past its last known end date.
// (Apple may well have renewed it; we just can't ask.) Once the store itself says it ended,
// there is no grace.
const OFFLINE_GRACE_MS = 30 * 24 * 3600 * 1000;

/** What this person can open, from what they bought. */
export type Tier = 'free' | 'medium' | 'large';

const SAVED = new File(Paths.document, 'purchases.json');
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** What we last knew about the yearly subscription. */
type Sub = {
  product: string;
  /** When the current period (or the free trial) ends. */
  expiresAt: number;
  /** Still in the free trial: nothing has been charged yet. */
  trial: boolean;
  /** The store itself told us it is over (cancelled and run out, or refunded). */
  ended: boolean;
};
type Saved = {
  owned: string[];
  sub: Sub | null;
  everPaid: boolean;
  giftUntil: number;
  giftDismissed: number;
};

const first = readSaved();
let owned = new Set<string>(first.owned);
let sub: Sub | null = first.sub;
// True once a subscription payment has gone through (not just a trial). From then on,
// everything already saved on the phone stays readable. See the promise at the top.
let everPaid = first.everPaid;
// Free months earned by inviting friends (lib/invite.ts): Unlimited until this moment. The end
// date is known up front, so it needs no connection and no grace period. Like a trial, it locks
// again when it runs out.
let giftUntil = first.giftUntil;
// The end date whose "your free months have ended" reminder the person closed with the X.
let giftDismissed = first.giftDismissed;
// What the store told us about each product: the price as shown ("$19.99"), the amount and
// currency behind it for the ads measurement, and the free trial if there is one.
type Price = {
  display: string;
  amount: number | null;
  currency: string | null;
  trialDays: number | null;
};
let prices: Partial<Record<ProductKey, Price>> = {};
// Whether this account can still get the free trial (Apple gives it once). Null = not known.
let trialEligible: boolean | null = null;

function readSaved(): Saved {
  const none: Saved = { owned: [], sub: null, everPaid: false, giftUntil: 0, giftDismissed: 0 };
  try {
    if (!SAVED.exists) return none;
    const v = JSON.parse(SAVED.textSync());
    const sub =
      v.sub && typeof v.sub.product === 'string' && typeof v.sub.expiresAt === 'number'
        ? {
            product: v.sub.product,
            expiresAt: v.sub.expiresAt,
            trial: !!v.sub.trial,
            ended: !!v.sub.ended,
          }
        : null;
    return {
      // Older versions saved every product here; a subscription is tracked in `sub` instead.
      owned: Array.isArray(v.owned)
        ? v.owned.filter((x: unknown): x is string => typeof x === 'string' && !isSub(x))
        : [],
      sub,
      everPaid: !!v.everPaid,
      giftUntil: typeof v.giftUntil === 'number' ? v.giftUntil : 0,
      giftDismissed: typeof v.giftDismissed === 'number' ? v.giftDismissed : 0,
    };
  } catch {
    return none;
  }
}
function save() {
  try {
    SAVED.writeSync(JSON.stringify({ owned: [...owned], sub, everPaid, giftUntil, giftDismissed }));
  } catch {
    // Disk full or similar: it still counts for this session, and restore brings it back.
  }
}
/** Recompute what's unlocked and tell the screens if anything changed. */
function refresh(force = false) {
  const next = computeTier();
  if (next !== tier || force) {
    tier = next;
    snapshot = null;
    emit();
  }
}
function addOwned(ids: string[]) {
  const before = owned.size;
  ids.filter((id) => !isSub(id)).forEach((id) => owned.add(id));
  if (owned.size !== before) {
    save();
    refresh(true);
  }
}
function setSub(next: Sub | null, paid = false) {
  const changed = JSON.stringify(next) !== JSON.stringify(sub) || (paid && !everPaid);
  if (!changed) return;
  sub = next;
  if (paid) everPaid = true;
  save();
  refresh(true);
}

const has = (k: ProductKey) => owned.has(PRODUCTS[k]);
/** Unlimited for life: Lifetime, or the old Large pack. */
const ownsForLife = () =>
  has('lifetime') || has('large') || (has('medium') && (has('lifetimeUpgrade') || has('upgrade')));
/** Is the yearly subscription (or its free trial) running right now? */
function subActive(now = Date.now()): boolean {
  if (!sub || sub.ended) return false;
  return now < sub.expiresAt + OFFLINE_GRACE_MS;
}

/** Are free months from inviting friends running right now? */
const giftActive = (now = Date.now()) => now < giftUntil;

/** The server's word on the free months earned by inviting friends (0 = none). */
export function setGiftUntil(until: number) {
  if (!Number.isFinite(until) || until === giftUntil) return;
  giftUntil = until;
  save();
  refresh(true);
}

/** The person closed the "your free months have ended" reminder: don't show it again. */
export function dismissGiftEnded() {
  if (giftDismissed === giftUntil) return;
  giftDismissed = giftUntil;
  save();
  refresh(true);
}

function computeTier(): Tier {
  if (ownsForLife() || subActive() || giftActive()) return 'large';
  if (has('medium')) return 'medium';
  return 'free';
}
let tier: Tier = computeTier();

/** What this person owns right now (for code that isn't a screen). */
export const getTier = (): Tier => tier;

/** Does this pack still need to be bought? */
export function needsUnlock(pack: PackId): boolean {
  if (pack === 'small') return false;
  if (pack === 'medium') return tier === 'free';
  return tier !== 'large';
}

/**
 * Can a guide from this pack be opened? Not the same as needsUnlock: a paying member who
 * cancels keeps reading what is already on the phone, they just can't save more.
 */
export function canOpen(pack: PackId): boolean {
  return !needsUnlock(pack) || (everPaid && tier !== 'large');
}

/** The Lifetime product for this person: Medium owners get the lower price. */
export const lifetimeKey = (): PlanKey => (has('medium') ? 'lifetimeUpgrade' : 'lifetime');

/** The store's local price, like "$19.99" or "19,99 €". */
export function priceOf(key: ProductKey): string {
  return prices[key]?.display ?? FALLBACK_PRICE[key];
}

/** The price as a number, when we know it (for "save 58%" style sums). */
export function amountOf(key: ProductKey): number | null {
  return prices[key]?.amount ?? FALLBACK_AMOUNT[key] ?? null;
}

/**
 * Days of free trial this person would get on the yearly plan, or 0. Zero when they have
 * used their trial already, so the paywall never promises a trial Apple won't give.
 */
export function trialDays(): number {
  if (trialEligible === false || sub) return 0;
  const p = prices.yearly;
  if (p) return p.trialDays ?? 0;
  return FALLBACK_TRIAL_DAYS;
}

export type Plan = {
  tier: Tier;
  /** How they have what they have. */
  /** 'gift' = free months from inviting friends, and nothing paid on top. */
  kind: 'free' | 'medium' | 'yearly' | 'lifetime' | 'gift';
  /** In the free trial right now, and when it ends. */
  trial: boolean;
  /** When the yearly plan renews or the trial ends (0 if not subscribed). */
  endsAt: number;
  /** Was a paying member: keeps reading what's on the phone, can't save new guides. */
  keeps: boolean;
  /**
   * Free months from inviting friends ran out at this moment and nothing was bought since
   * (0 otherwise). What they saved is locked again, like after an unpaid trial.
   */
  giftEndedAt: number;
  /** A free trial ended without paying: what it opened is locked again. */
  trialOver: boolean;
};
let snapshot: Plan | null = null;
/** The full picture of this person's plan (for code that isn't a screen). */
export function getPlan(): Plan {
  if (snapshot) return snapshot;
  const active = subActive();
  const life = ownsForLife();
  const gift = !life && !active && giftActive();
  snapshot = {
    tier,
    kind: life ? 'lifetime' : active ? 'yearly' : gift ? 'gift' : has('medium') ? 'medium' : 'free',
    trial: !life && active && !!sub?.trial,
    endsAt: !life && active && sub ? sub.expiresAt : gift ? giftUntil : 0,
    keeps: everPaid && tier !== 'large',
    giftEndedAt:
      tier !== 'large' && giftUntil > 0 && !giftActive() && giftDismissed !== giftUntil
        ? giftUntil
        : 0,
    trialOver: !life && !active && !everPaid && !!sub?.ended && tier !== 'large',
  };
  return snapshot;
}

// ---------------------------------------------------------------------------
// Talking to the store (through RevenueCat, see store-iap.ts)

type StoreProduct = Awaited<ReturnType<typeof Store.Purchases.getProducts>>[number];
type CustomerInfo = Awaited<ReturnType<typeof Store.Purchases.getCustomerInfo>>;

let ready: Promise<boolean> | null = null;
let products: Partial<Record<ProductKey, StoreProduct>> = {};
let inFlight: { key: PlanKey; result: Promise<BuyResult> } | null = null;
// A sale waiting for approval ("Ask to Buy"): counted for the ads measurement if the store
// says it went through while the app is still running. Approvals after a restart aren't counted.
let awaitingApproval: string | null = null;

// People who bought before RevenueCat was added: their purchases are already unlocked from
// purchases.json, and this one-time sync also copies them into RevenueCat's records so the
// dashboard and "restore" know about them. It doesn't ask them to sign in.
const SYNCED = new File(Paths.document, 'revenuecat-synced.json');

/** Every one-time product this account has bought, from RevenueCat's answer. */
function ownedFrom(info: CustomerInfo | null | undefined): string[] {
  if (!info) return [];
  return [
    ...(info.allPurchasedProductIdentifiers ?? []),
    ...(info.nonSubscriptionTransactions ?? []).map((t) => t.productIdentifier),
  ].filter((id) => !isSub(id));
}

/**
 * Take in a fresh answer from the store: one-time purchases, and where the yearly
 * subscription stands. This is the only place a subscription is ever marked as ended.
 */
function takeIn(info: CustomerInfo | null | undefined) {
  if (!info) return;
  addOwned(ownedFrom(info));
  const id = PRODUCTS.yearly;
  const detail = info.subscriptionsByProductIdentifier?.[id];
  const active = (info.activeSubscriptions ?? []).includes(id) || !!detail?.isActive;
  const expires = Date.parse(detail?.expiresDate ?? info.allExpirationDates?.[id] ?? '');
  if (active) {
    const trial = detail?.periodType === 'TRIAL';
    // The free trial on this phone just rolled into its first paid year: tell Meta once.
    // (Only seen when the app is opened after the charge.)
    if (!trial && sub?.trial && !sub.ended && !everPaid && !detail?.refundedAt) {
      const p = prices.yearly;
      const amount = p?.amount ?? FALLBACK_AMOUNT.yearly ?? null;
      logSubscribe(id, amount, p?.currency, true);
      logPurchase(id, amount, p?.currency);
    }
    setSub(
      {
        product: id,
        // No date from the store (rare): assume a year, the next answer corrects it.
        expiresAt: Number.isFinite(expires) ? expires : Date.now() + 365 * 24 * 3600 * 1000,
        trial,
        ended: false,
      },
      !trial,
    );
  } else if (sub && !sub.ended) {
    // The store says it's over. If the trial had already rolled into a paid year before it
    // ended (and wasn't refunded), this person paid, so they keep what's on the phone.
    const paid = !!detail && detail.periodType !== 'TRIAL' && !detail.refundedAt;
    setSub(
      { ...sub, ended: true, expiresAt: Number.isFinite(expires) ? expires : sub.expiresAt },
      paid,
    );
  } else if (!sub && detail && detail.periodType !== 'TRIAL' && !detail.refundedAt) {
    // A lapsed paying member on a new phone (restore): remember that they paid.
    setSub(
      { product: id, expiresAt: Number.isFinite(expires) ? expires : 0, trial: false, ended: true },
      true,
    );
  }
}

function keyOf(productId: string): ProductKey | undefined {
  return (Object.keys(PRODUCTS) as ProductKey[]).find((k) => PRODUCTS[k] === productId);
}

// Where in the app the sale started (which paywall, and which test versions it showed), so
// a sale can be credited to the prompt that led to it. Set by the paywall.
let saleTags: Record<string, string | number> = {};
export function setSaleTags(tags: Record<string, string | number>) {
  saleTags = tags;
}
type SaleListener = (key: PlanKey, tags: Record<string, string | number>) => void;
const saleListeners = new Set<SaleListener>();
/** Called once for every fresh sale or trial start (not restores). */
export function onSale(fn: SaleListener) {
  saleListeners.add(fn);
  return () => {
    saleListeners.delete(fn);
  };
}

function reportSale(productId: string) {
  const key = keyOf(productId) as PlanKey;
  const price = prices[key];
  // A free trial charges nothing today, so it's logged with no amount: counting $19.99 now
  // would overstate revenue for everyone who cancels in the first week.
  const freeToday = key === 'yearly' && !!sub?.trial;
  const amount = freeToday ? 0 : (price?.amount ?? FALLBACK_AMOUNT[key] ?? null);
  // Meta: a trial is a StartTrial (not a $0 Purchase); a paid year is a Subscribe plus a
  // Purchase for the money; Lifetime is a Purchase.
  if (freeToday) logStartTrial(productId, price?.amount ?? FALLBACK_AMOUNT[key] ?? null, price?.currency);
  else {
    if (key === 'yearly') logSubscribe(productId, amount, price?.currency);
    logPurchase(productId, amount, price?.currency);
  }
  trackPurchase(productId, amount, price?.currency);
  saleListeners.forEach((fn) => fn(key, saleTags));
}

/**
 * Connect to the store once, early (the app calls this at launch). Purchases that were
 * left unfinished last time (the app closed mid-purchase) and "Ask to Buy" approvals come
 * back through the listener, so it has to be in place early.
 */
export function initPurchases(): Promise<boolean> {
  if (TEST_MODE) return Promise.resolve(false);
  if (ready) {
    // Prices didn't load last time (offline at launch): try again now.
    if (!Object.keys(prices).length) loadPrices();
    return ready;
  }
  ready = (async () => {
    try {
      if (!Store.configureStore()) {
        ready = null; // no RevenueCat key in this build
        return false;
      }
    } catch {
      ready = null;
      return false;
    }
    Store.Purchases.addCustomerInfoUpdateListener((info: CustomerInfo) => {
      const ids = ownedFrom(info);
      const wasActive = subActive();
      takeIn(info);
      if (awaitingApproval) {
        const done = isSub(awaitingApproval)
          ? !wasActive && subActive()
          : ids.includes(awaitingApproval);
        if (done) {
          reportSale(awaitingApproval);
          awaitingApproval = null;
        }
      }
    });
    loadPrices();
    syncOwned().then(migrateOnce);
    return true;
  })();
  return ready;
}

async function migrateOnce() {
  try {
    if (SYNCED.exists || owned.size === 0) return;
    await Store.Purchases.syncPurchases();
    SYNCED.writeSync(JSON.stringify({ at: Date.now() }));
    syncOwned();
  } catch {
    // Offline: try again next launch.
  }
}

/** "P1W" style units from the store, as days. */
function daysOf(unit: string | undefined, n: number | undefined): number {
  const per = { DAY: 1, WEEK: 7, MONTH: 30, YEAR: 365 }[String(unit).toUpperCase()] ?? 0;
  return per * (n ?? 0);
}

async function loadPrices(): Promise<boolean> {
  try {
    const subs = ON_SALE.filter((k) => SUBSCRIPTIONS.includes(k)).map((k) => PRODUCTS[k]);
    const oneTime = ON_SALE.filter((k) => !SUBSCRIPTIONS.includes(k)).map((k) => PRODUCTS[k]);
    const [a, b] = await Promise.all([
      Store.Purchases.getProducts(subs, Store.PRODUCT_CATEGORY.SUBSCRIPTION as any),
      Store.Purchases.getProducts(oneTime, Store.PRODUCT_CATEGORY.NON_SUBSCRIPTION as any),
    ]);
    const nextPrices: typeof prices = {};
    const nextProducts: typeof products = {};
    for (const p of [...(a ?? []), ...(b ?? [])]) {
      const key = keyOf(p.identifier);
      if (!key) continue;
      nextProducts[key] = p;
      const intro = p.introPrice;
      nextPrices[key] = {
        display: p.priceString,
        amount: typeof p.price === 'number' ? p.price : null,
        currency: p.currencyCode || null,
        trialDays:
          intro && intro.price === 0
            ? daysOf(intro.periodUnit, intro.periodNumberOfUnits) || null
            : null,
      };
    }
    if (!Object.keys(nextProducts).length) return false;
    products = nextProducts;
    prices = nextPrices;
    snapshot = null;
    emit();
    checkTrial();
    return true;
  } catch {
    return false;
  }
}

/** Ask Apple whether this account can still have the free trial (it's given once). */
async function checkTrial() {
  try {
    const id = PRODUCTS.yearly;
    const r = await Store.Purchases.checkTrialOrIntroductoryPriceEligibility([id]);
    const status = r?.[id]?.status;
    const next =
      status === Store.INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE
        ? true
        : status === Store.INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_INELIGIBLE
          ? false
          : null;
    if (next !== trialEligible) {
      trialEligible = next;
      emit();
    }
  } catch {
    // Unknown: the paywall falls back to what the product itself says.
  }
}

/** Ask the store what this account already owns. Never takes anything away offline. */
async function syncOwned(): Promise<boolean> {
  try {
    takeIn(await Store.Purchases.getCustomerInfo());
    return true;
  } catch {
    // No connection: an expired date may still tip the tier over once the grace runs out.
    refresh();
    return false;
  }
}

export type BuyResult = 'bought' | 'pending' | 'cancelled' | 'failed' | 'offline';

/** Show the App Store / Google Play payment sheet for one plan. */
export async function buy(key: PlanKey): Promise<BuyResult> {
  if (TEST_MODE) {
    // In the web preview, `cancelBuy = true` in the console acts out closing the payment sheet.
    if ((globalThis as { cancelBuy?: boolean }).cancelBuy) return 'cancelled';
    if (key === 'yearly') {
      const days = trialDays();
      setSub(
        {
          product: PRODUCTS.yearly,
          expiresAt: Date.now() + (days || 365) * 24 * 3600 * 1000,
          trial: days > 0,
          ended: false,
        },
        days === 0,
      );
    } else addOwned([PRODUCTS[key]]);
    saleListeners.forEach((fn) => fn(key, saleTags));
    return 'bought';
  }
  // A second tap while the sheet is still opening continues the same checkout.
  if (inFlight) return inFlight.key === key ? inFlight.result : 'cancelled';
  const result = checkout(key);
  inFlight = { key, result };
  try {
    return await result;
  } finally {
    inFlight = null;
  }
}

async function checkout(key: PlanKey): Promise<BuyResult> {
  if (!(await initPurchases())) return Store.API_KEY ? 'offline' : 'failed';
  const sku = PRODUCTS[key];
  if (!products[key] && !(await loadPrices())) return 'offline';
  const product = products[key];
  if (!product) return 'failed';
  logCheckoutStarted(sku, prices[key]?.amount, prices[key]?.currency, key === 'yearly' && trialDays() > 0);
  trackCheckoutStarted(sku, prices[key]?.amount, prices[key]?.currency);
  const isNew = isSub(sku) ? !subActive() : !owned.has(sku);
  try {
    const r = await Store.Purchases.purchaseStoreProduct(product);
    if (!isSub(sku)) addOwned([sku]);
    takeIn(r.customerInfo);
    if (isNew) reportSale(sku);
    return 'bought';
  } catch (e: any) {
    const code = e?.code;
    if (code === Store.PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR || e?.userCancelled)
      return 'cancelled';
    if (code === Store.PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) {
      // "Ask to Buy" or a slow payment method: it unlocks by itself once approved.
      awaitingApproval = sku;
      return 'pending';
    }
    if (code === Store.PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR) {
      // Bought before on this account (another phone): unlock it, but it isn't a new sale.
      await syncOwned();
      if (!isSub(sku) && !owned.has(sku)) addOwned([sku]);
      return 'bought';
    }
    return 'failed';
  }
}

/** "Restore purchases": bring back what this Apple / Google account already bought. */
export async function restore(): Promise<'restored' | 'nothing' | 'offline'> {
  if (TEST_MODE) return tier === 'free' ? 'nothing' : 'restored';
  if (!(await initPurchases())) return 'offline';
  try {
    takeIn(await Store.Purchases.restorePurchases());
  } catch {
    if (!(await syncOwned())) return 'offline';
  }
  return tier === 'free' && !everPaid ? 'nothing' : 'restored';
}

/**
 * Quietly ask the store again what this account owns (no sign-in prompt). Used when the app
 * comes back to the front, and after redeeming an offer code in the App Store.
 */
export async function checkStore(afterCode = false): Promise<void> {
  if (TEST_MODE) return refresh();
  if (!(await initPurchases())) return refresh();
  // A code redeemed in the App Store only reaches RevenueCat once the phone passes it on.
  if (afterCode) await Store.Purchases.syncPurchases().catch(() => {});
  await syncOwned();
}

/**
 * Web preview helper: put the preview into one of the states a real person can be in, so
 * every screen can be looked at. Does nothing in the real app.
 */
export function setForTesting(
  to: 'free' | 'medium' | 'trial' | 'yearly' | 'lifetime' | 'lapsed' | 'trial-over',
) {
  if (!TEST_MODE) return;
  const day = 24 * 3600 * 1000;
  const y = (expiresAt: number, trial: boolean, ended: boolean): Sub => ({
    product: PRODUCTS.yearly,
    expiresAt,
    trial,
    ended,
  });
  owned = new Set(
    to === 'medium' ? [PRODUCTS.medium] : to === 'lifetime' ? [PRODUCTS.lifetime] : [],
  );
  sub =
    to === 'trial'
      ? y(Date.now() + 2 * day, true, false)
      : to === 'yearly'
        ? y(Date.now() + 200 * day, false, false)
        : to === 'lapsed'
          ? y(Date.now() - day, false, true)
          : to === 'trial-over'
            ? y(Date.now() - day, true, true)
            : null;
  everPaid = to === 'yearly' || to === 'lapsed';
  giftUntil = 0;
  giftDismissed = 0;
  save();
  refresh(true);
}
export const resetForTesting = () => setForTesting('free');

/** React hook: re-renders when what's owned (or the prices) change. */
export function useTier(): Tier {
  return usePlan().tier;
}
/** React hook: the full plan (tier, trial, when it renews). */
export function usePlan(): Plan {
  useSyncExternalStore(
    subscribe,
    () => prices,
    () => prices,
  );
  useSyncExternalStore(
    subscribe,
    () => trialEligible,
    () => trialEligible,
  );
  return useSyncExternalStore(subscribe, getPlan, getPlan);
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
