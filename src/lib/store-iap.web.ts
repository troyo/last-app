// Web preview only: there is no App Store in a browser, so purchases run in
// test mode there (see purchases.ts). These stubs keep the same shape.
export const STORE_AVAILABLE = false;
export const API_KEY = '';
export const configureStore = () => false;
export const appUserId = async () => '';
export const tagCustomer = (_attrs: Record<string, string | number>) => {};
export const linkMetaId = (_id: string | null) => {};
const no = async (): Promise<never> => {
  throw new Error('No store in the web preview.');
};
export const Purchases = {
  getProducts: no,
  getCustomerInfo: no,
  purchaseStoreProduct: no,
  restorePurchases: no,
  syncPurchases: no,
  checkTrialOrIntroductoryPriceEligibility: no,
  addCustomerInfoUpdateListener: () => {},
};
export const PURCHASES_ERROR_CODE = {
  PURCHASE_CANCELLED_ERROR: '1',
  PRODUCT_ALREADY_PURCHASED_ERROR: '6',
  PAYMENT_PENDING_ERROR: '20',
} as const;
export const PRODUCT_CATEGORY = {
  NON_SUBSCRIPTION: 'NON_SUBSCRIPTION',
  SUBSCRIPTION: 'SUBSCRIPTION',
} as const;
export const INTRO_ELIGIBILITY_STATUS = {
  INTRO_ELIGIBILITY_STATUS_INELIGIBLE: 1,
  INTRO_ELIGIBILITY_STATUS_ELIGIBLE: 2,
} as const;
