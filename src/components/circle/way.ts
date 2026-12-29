// The way to someone's home or the meeting spot: walking directions on a saved map when it holds
// both ends of the walk, or the arrow, which works from anywhere.
import { router } from 'expo-router';
import { getCircle, lonLat, type Spot } from '../../lib/circle';
import { getAreas } from '../../lib/offline-maps';

type LonLat = [number, number];
const holds = (b: number[], [lon, lat]: LonLat) =>
  lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3];

/** The saved map with both of these on it. */
export const mapWithBoth = (from: LonLat, to: LonLat) =>
  getAreas().find((a) => a.state === 'done' && holds(a.bounds, from) && holds(a.bounds, to));

export const openStreets = (area: string, my: string, at: Spot) =>
  router.push({ pathname: '/map-view', params: { area, my, lon: at.lon, lat: at.lat } });

/** `my` is the place's id among your own places: "circle-meet", or "circle-" and the person. */
export function showWay(my: string, at: Spot) {
  const { home } = getCircle();
  const area = home ? mapWithBoth(lonLat(home), lonLat(at)) : undefined;
  if (area) openStreets(area.id, my, at);
  else router.push({ pathname: '/circle/way', params: { to: my } });
}
