// Web preview version of offline-maps.ts: the browser has no map engine, so the Maps
// page shows a few made-up areas (one of each state) to check the layout with.
import { useSyncExternalStore } from 'react';
import { Bounds, boundsAround, planDownload } from './map-areas';

export type AreaState = 'done' | 'downloading' | 'paused';
export type Area = {
  id: string;
  name: string;
  bounds: Bounds;
  megabytes: number;
  maxZoom: number;
  state: AreaState;
  percent: number;
  replaces?: string;
};

const demo = (
  id: string,
  name: string,
  miles: number,
  state: AreaState,
  percent: number,
  [lon, lat] = [-80.19, 25.77],
) => {
  const bounds = boundsAround(lon, lat, miles);
  const plan = planDownload(bounds);
  return { id, name, bounds, megabytes: plan.megabytes, maxZoom: plan.maxZoom, state, percent };
};
let areas: Area[] = [
  demo('1', 'Home · Town', 15, 'done', 100),
  demo('4', 'Family · Town', 15, 'done', 100, [-80.14, 26.12]),
  demo('5', 'Way out · Region', 40, 'done', 100, [-81.78, 24.56]),
  demo('2', 'Family · Region', 40, 'downloading', 42, [-82.46, 27.95]),
  demo('3', 'Way out · Wide area', 120, 'paused', 63, [-81.38, 28.54]),
];
// `localStorage['demo-maps'] = 1` previews someone with one map.
areas = areas.slice(0, Number(globalThis.localStorage?.getItem('demo-maps')) || areas.length);
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export async function refreshAreas() {}
export const setStoppedHandler = (_fn: (area: Area) => void) => {};
export async function downloadArea(
  _bounds: Bounds,
  _name: string,
  _opts?: { walk?: boolean; replaces?: string },
) {}
export async function resumeArea(id: string) {
  areas = areas.map((a) => (a.id === id ? { ...a, state: 'downloading' as const } : a));
  emit();
}
export async function removeArea(id: string) {
  areas = areas.filter((a) => a.id !== id);
  emit();
}
export function useAreas() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => areas,
  );
  return { areas: list, loaded: true };
}
export const getAreas = () => areas;
