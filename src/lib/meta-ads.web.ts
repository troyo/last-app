// Web preview only: there are no Meta ads for the browser preview, so nothing is measured.
// Same shape as meta-ads.ts.
export function startMetaAds() {}
export async function askTrackingPermission(): Promise<void> {}
export function logSetupDone(_savedFreeGuides: boolean) {}
export function logCheckoutStarted(
  _productId: string,
  _price?: number | null,
  _currency?: string | null,
  _trial?: boolean,
) {}
export function logStartTrial(_productId: string, _price?: number | null, _currency?: string | null) {}
export function logSubscribe(
  _productId: string,
  _price?: number | null,
  _currency?: string | null,
  _converted?: boolean,
) {}
export function logPaywallView(_source: string) {}
export function logPurchase(_productId: string, _price?: number | null, _currency?: string | null) {}
export function logPopup(_event: string, _tags: Record<string, string | number>) {}
export async function metaAnonymousId(): Promise<string | null> {
  return null;
}
