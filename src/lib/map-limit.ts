// How many offline maps someone can keep. Free includes one saved map; Unlimited (and the
// old Medium and Large packs) lifts the limit. Maps saved before this rule stay: nothing is
// ever taken away, a free user at the limit just can't add another until one is deleted.
//
// Anyone can look around and pick a place. The limit only comes up when they tap Save, and the
// paywall then shows the very map they picked, with the free way out: swap it for the one they
// have.
import type { Bounds } from './map-areas';
import { downloadArea, getAreas } from './offline-maps';
import { openPaywall } from './paywall';
import { getTier, Tier } from './purchases';

export const FREE_MAPS = 1;

/** A map someone picked: where, what to call it, and whether to save walking directions. */
export type PickedMap = { bounds: Bounds; title: string; name: string; walk: boolean };

/** True when this person may start downloading one more map. */
export const canAddMap = (tier: Tier = getTier(), have: number = getAreas().length) =>
  tier !== 'free' || have < FREE_MAPS;

/**
 * Call when they tap Save. Returns true to go ahead; otherwise opens the paywall about the map
 * they picked, and returns false.
 */
export function checkMapLimit(map: PickedMap): boolean {
  if (canAddMap()) return true;
  openPaywall('map', { map });
  return false;
}

// Set when the paywall started the picked map, so the picker underneath knows to close.
let saved = false;

/** From the paywall: save the map they picked, in place of `replaces` if given. */
export async function savePickedMap(map: PickedMap, replaces?: string) {
  await downloadArea(map.bounds, map.name, { walk: map.walk, replaces });
  saved = true;
}
/** True once after the paywall saved the picked map. */
export function pickedMapSaved(): boolean {
  const was = saved;
  saved = false;
  return was;
}
