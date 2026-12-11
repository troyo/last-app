// How many offline maps someone can keep. Free includes one saved map; All-Access (and the
// old Medium and Large packs) lifts the limit. Maps saved before this rule stay: nothing is
// ever taken away, a free user at the limit just can't add another until one is deleted.
import { getAreas } from './offline-maps';
import { openPaywall } from './paywall';
import { getTier, Tier } from './purchases';

export const FREE_MAPS = 1;

/** True when this person may start downloading one more map. */
export const canAddMap = (tier: Tier = getTier(), have: number = getAreas().length) =>
  tier !== 'free' || have < FREE_MAPS;

/**
 * Call before starting a new map. Returns true to go ahead; otherwise opens the paywall,
 * whose headline explains the limit, and returns false.
 */
export function checkMapLimit(): boolean {
  if (canAddMap()) return true;
  openPaywall('map');
  return false;
}
