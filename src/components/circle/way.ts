// Walking directions to someone's home or the meeting spot: on the saved map that covers it, or
// with the arrow when there is none.
import { router } from 'expo-router';
import type { Spot } from '../../lib/circle';
import { getAreas } from '../../lib/offline-maps';

/** `my` is the place's id among your own places: "circle-meet", or "circle-" and the person. */
export function showWay(my: string, at: Spot) {
  const area = getAreas().find(
    ({ state, bounds: b }) =>
      state === 'done' && at.lon >= b[0] && at.lon <= b[2] && at.lat >= b[1] && at.lat <= b[3],
  );
  if (area)
    router.push({ pathname: '/map-view', params: { area: area.id, my, lon: at.lon, lat: at.lat } });
  else router.push({ pathname: '/closest', params: { my } });
}
