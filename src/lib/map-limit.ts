// How many offline maps someone can keep. The free pack includes one saved map; any paid
// pack (Medium or Large) lifts the limit. Maps saved before this rule stay: nothing is
// ever taken away, a free user at the limit just can't add another until one is deleted.
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { getAreas } from './offline-maps';
import { getTier, Tier } from './purchases';

export const FREE_MAPS = 1;

/** True when this person may start downloading one more map. */
export const canAddMap = (tier: Tier = getTier(), have: number = getAreas().length) =>
  tier !== 'free' || have < FREE_MAPS;

/**
 * Call before starting a new map. Returns true to go ahead; otherwise explains the limit,
 * offers the packs, and returns false.
 */
export function checkMapLimit(): boolean {
  if (canAddMap()) return true;
  Alert.alert(
    'Your free map is saved',
    'The free pack keeps 1 map on your phone. Any bigger pack lets you save as many maps as you like. You can also delete your map and save a different one.',
    [
      { text: 'Not now', style: 'cancel' },
      { text: 'See the packs', onPress: () => router.push('/packs') },
    ],
  );
  return false;
}
