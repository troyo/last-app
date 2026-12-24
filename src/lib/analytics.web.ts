// Web preview only: nothing is measured in the browser preview. Same shape as analytics.ts.
import type { Use } from './analytics-events';

let lastScreen = '';
export function trackScreen(path: string) {
  if (path) lastScreen = path;
}
export const currentScreen = () => lastScreen;
export function trackGuideOpen(_guide: {
  id: string;
  title: string;
  topic: string;
  type: string;
  tier: string;
}) {}
export function trackSetupDone(_savedFreeGuides: boolean) {}
export function trackCheckoutStarted(
  _productId: string,
  _price?: number | null,
  _currency?: string | null,
) {}
export function trackPurchase(
  _productId: string,
  _price?: number | null,
  _currency?: string | null,
) {}
export function trackShare(_what: string) {}
export function trackPopup(_event: string, _tags: Record<string, string | number>) {}
export function trackAsk(_r: { ai: boolean; found: boolean }) {}
export function trackAskFeedback(_r: { helpful: boolean; ai: boolean; top: string }) {}
export function trackUse<K extends keyof Use>(_name: K, _tags: Use[K]) {}
export function trackWho(_plan: string, _library: string) {}
