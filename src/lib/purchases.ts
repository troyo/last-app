// Paying for the bigger packs.
//
//   Small   free
//   Medium  one-time purchase (about $15)
//   Large   one-time purchase (about $30), or a $15 upgrade for people who
//           already own Medium, so nobody pays more than $30 in total.
//
// These are three "non-consumable" products in App Store Connect and Google
// Play Console. Their IDs are below and must match the stores exactly. The
// stores set the real price in each country; the labels here are only shown
// while the phone has not heard back from the store yet (for example offline).
//
// What someone owns is saved on the phone the moment they buy, so the packs
// stay unlocked with no signal. When there is a connection the app asks the
// store again, which also catches purchases made on another phone.
//
// The store connection goes through RevenueCat (store-iap.ts). Products are bought by
// their store IDs directly, so no RevenueCat "offerings" or "entitlements" are needed
// for the app to work.
//
// Everything else in the app only talks to this file.

import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { PackId } from './catalog';
import { File, Paths } from './fs';
import { logCheckoutStarted, logPurchase } from './meta-ads';
import { trackCheckoutStarted, trackPurchase } from './analytics';
import * as Store from './store-iap';

/** Test mode: nothing is charged and buttons just flip the switch. Only the web preview. */
export const TEST_MODE = !Store.STORE_AVAILABLE;

export const PRODUCTS = {
  medium: 'pack_medium',
  large: 'pack_large',
  upgrade: 'pack_large_upgrade',
} as const;
export type ProductKey = keyof typeof PRODUCTS;

const FALLBACK_PRICE: Record<ProductKey, string> = {
  medium: '$15',
  large: '$30',
  upgrade: '$15',
};

/** What this person can open, from what they bought. */
export type Tier = 'free' | 'medium' | 'large';

const SAVED = new File(Paths.document, 'purchases.json');
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

let owned = new Set<string>(readSaved());
// What the store told us about each product: the price as shown ("$14.99") and, for the ads
// measurement, the amount and currency behind it.
type Price = { display: string; amount: number | null; currency: string | null };
let prices: Partial<Record<ProductKey, Price>> = {};

function readSaved(): string[] {
  try {
    if (!SAVED.exists) return [];
    const v = JSON.parse(SAVED.textSync());
    return Array.isArray(v.owned) ? v.owned.filter((x: unknown) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function save() {
  try {
    SAVED.writeSync(JSON.stringify({ owned: [...owned] }));
  } catch {
    // Disk full or similar: it still counts for this session, and restore brings it back.
  }
}
function addOwned(ids: string[]) {
  const before = owned.size;
  ids.forEach((id) => owned.add(id));
  if (owned.size !== before) {
    save();
    tier = computeTier();
    emit();
  }
}

function computeTier(): Tier {
  const has = (k: ProductKey) => owned.has(PRODUCTS[k]);
  if (has('large') || (has('medium') && has('upgrade'))) return 'large';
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

/** Which product unlocks this pack for this person right now (null if nothing to buy). */
export function productFor(pack: PackId): ProductKey | null {
  if (!needsUnlock(pack)) return null;
  if (pack === 'medium') return 'medium';
  return tier === 'medium' ? 'upgrade' : 'large';
}

/** The store's local price, like "$14.99" or "14,99 €". */
export function priceOf(key: ProductKey): string {
  return prices[key]?.display ?? FALLBACK_PRICE[key];
}

// ---------------------------------------------------------------------------
// Talking to the store (through RevenueCat, see store-iap.ts)

type StoreProduct = Awaited<ReturnType<typeof Store.Purchases.getProducts>>[number];
type CustomerInfo = Awaited<ReturnType<typeof Store.Purchases.getCustomerInfo>>;

let ready: Promise<boolean> | null = null;
let products: Partial<Record<ProductKey, StoreProduct>> = {};
let inFlight: { key: ProductKey; result: Promise<BuyResult> } | null = null;
// A sale waiting for approval ("Ask to Buy"): counted for the ads measurement if the store
// says it went through while the app is still running. Approvals after a restart aren't counted.
let awaitingApproval: string | null = null;

// People who bought before RevenueCat was added: their purchases are already unlocked from
// purchases.json, and this one-time sync also copies them into RevenueCat's records so the
// dashboard and "restore" know about them. It doesn't ask them to sign in.
const SYNCED = new File(Paths.document, 'revenuecat-synced.json');

/** Every product this account has bought, from RevenueCat's answer. */
function ownedFrom(info: CustomerInfo | null | undefined): string[] {
  if (!info) return [];
  return [
    ...(info.allPurchasedProductIdentifiers ?? []),
    ...(info.nonSubscriptionTransactions ?? []).map((t) => t.productIdentifier),
  ];
}

function keyOf(productId: string): ProductKey | undefined {
  return (Object.keys(PRODUCTS) as ProductKey[]).find((k) => PRODUCTS[k] === productId);
}

function reportSale(productId: string) {
  const price = prices[keyOf(productId) as ProductKey];
  logPurchase(productId, price?.amount, price?.currency);
  trackPurchase(productId, price?.amount, price?.currency);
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
      if (awaitingApproval && ids.includes(awaitingApproval) && !owned.has(awaitingApproval)) {
        reportSale(awaitingApproval);
        awaitingApproval = null;
      }
      addOwned(ids);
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

async function loadPrices(): Promise<boolean> {
  try {
    const list = await Store.Purchases.getProducts(
      Object.values(PRODUCTS),
      Store.PRODUCT_CATEGORY.NON_SUBSCRIPTION as any,
    );
    const nextPrices: typeof prices = {};
    const nextProducts: typeof products = {};
    for (const p of list ?? []) {
      const key = keyOf(p.identifier);
      if (!key) continue;
      nextProducts[key] = p;
      nextPrices[key] = {
        display: p.priceString,
        amount: typeof p.price === 'number' ? p.price : null,
        currency: p.currencyCode || null,
      };
    }
    products = nextProducts;
    prices = nextPrices;
    emit();
    return true;
  } catch {
    return false;
  }
}

/** Ask the store what this account already owns. Never takes anything away offline. */
async function syncOwned(): Promise<boolean> {
  try {
    addOwned(ownedFrom(await Store.Purchases.getCustomerInfo()));
    return true;
  } catch {
    return false;
  }
}

export type BuyResult = 'bought' | 'pending' | 'cancelled' | 'failed' | 'offline';

/** Show the App Store / Google Play payment sheet for one product. */
export async function buy(key: ProductKey): Promise<BuyResult> {
  if (TEST_MODE) {
    addOwned([PRODUCTS[key]]);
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

async function checkout(key: ProductKey): Promise<BuyResult> {
  if (!(await initPurchases())) return Store.API_KEY ? 'offline' : 'failed';
  const sku = PRODUCTS[key];
  if (!products[key] && !(await loadPrices())) return 'offline';
  const product = products[key];
  if (!product) return 'failed';
  logCheckoutStarted(sku, prices[key]?.amount, prices[key]?.currency);
  trackCheckoutStarted(sku, prices[key]?.amount, prices[key]?.currency);
  const isNew = !owned.has(sku);
  try {
    const r = await Store.Purchases.purchaseStoreProduct(product);
    addOwned([sku, ...ownedFrom(r.customerInfo)]);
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
      if (!owned.has(sku)) addOwned([sku]);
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
    addOwned(ownedFrom(await Store.Purchases.restorePurchases()));
  } catch {
    if (!(await syncOwned())) return 'offline';
  }
  return tier === 'free' ? 'nothing' : 'restored';
}

/**
 * Quietly ask the store again what this account owns (no sign-in prompt). Used when someone
 * comes back from redeeming an offer code in the App Store.
 */
export async function checkStore(): Promise<void> {
  if (TEST_MODE || !(await initPurchases())) return;
  await syncOwned();
}

/** Web preview helper: lock the packs again. */
export function resetForTesting() {
  if (!TEST_MODE) return;
  owned = new Set();
  save();
  tier = computeTier();
  emit();
}

/** React hook: re-renders when what's owned (or the prices) change. */
export function useTier(): Tier {
  useSyncExternalStore(
    subscribe,
    () => prices,
    () => prices,
  );
  return useSyncExternalStore(
    subscribe,
    () => tier,
    () => tier,
  );
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
