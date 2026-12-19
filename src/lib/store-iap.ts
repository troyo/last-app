// The real App Store / Google Play connection, through RevenueCat
// (react-native-purchases). RevenueCat still uses Apple's and Google's own payment sheets;
// it adds a dashboard (sales, refunds, who owns what) and keeps a copy of each receipt on
// its servers, tied to a random ID for this install, not to a name or email.
// The web preview uses store-iap.web.ts instead.
import { Platform } from 'react-native';
import Purchases, {
  INTRO_ELIGIBILITY_STATUS,
  LOG_LEVEL,
  PURCHASES_ERROR_CODE,
  PRODUCT_CATEGORY,
} from 'react-native-purchases';
import { REVENUECAT_KEYS } from './revenuecat-keys';

export { Purchases, PURCHASES_ERROR_CODE, PRODUCT_CATEGORY, INTRO_ELIGIBILITY_STATUS };
export const STORE_AVAILABLE = true;

/** RevenueCat's public key for this platform ('' until it's filled in). */
export const API_KEY = Platform.OS === 'ios' ? REVENUECAT_KEYS.ios : REVENUECAT_KEYS.android;

/** RevenueCat's random id for this customer ('' when the store isn't set up). */
export async function appUserId(): Promise<string> {
  try {
    return configured ? await Purchases.getAppUserID() : '';
  } catch {
    return '';
  }
}

let configured = false;
/** Start RevenueCat once. False when there is no key for this platform yet. */
export function configureStore(): boolean {
  if (configured) return true;
  if (!API_KEY) return false;
  if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  Purchases.configure({ apiKey: API_KEY });
  // Apple Search Ads: lets RevenueCat see which campaign and keyword an install came from
  // (Apple's AdServices token; no tracking prompt needed). iPhone only.
  if (Platform.OS === 'ios')
    Purchases.enableAdServicesAttributionTokenCollection().catch(() => {
      // Attribution is nice to have. It must never get in the way of buying.
    });
  configured = true;
  return true;
}

/**
 * Notes about this customer for the RevenueCat dashboard: which paywall they saw, where in the
 * app it opened, how many times they'd seen it. Shows on each customer's page and can be used
 * to filter customer lists, so a sale can be traced without opening Google Analytics.
 * Values are short labels and counts, never anything that names the person.
 */
export function tagCustomer(attrs: Record<string, string | number>) {
  if (!configured) return;
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(attrs)) clean[k] = String(v).slice(0, 100);
  Purchases.setAttributes(clean).catch(() => {});
}

/**
 * Link this customer to Meta's anonymous install id, so RevenueCat's Meta integration can send
 * trials and sales back to Meta Ads Manager (that's how a sale gets credited to an ad campaign).
 */
export function linkMetaId(id: string | null) {
  if (!configured || !id) return;
  Purchases.setFBAnonymousID(id).catch(() => {});
}
