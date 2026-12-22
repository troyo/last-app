// The downloaded map areas, kept in one place so the Maps page, the area picker and the
// map viewer all agree on what is downloaded, what is still downloading and what stopped
// part way. A download keeps going after you leave the picker; its progress shows on the
// Maps page.
import {
  OfflineManager,
  OfflinePack,
  TransformRequestManager,
} from '@maplibre/maplibre-react-native';
import { useEffect, useSyncExternalStore } from 'react';
import { trackUse } from './analytics';
import { Bounds, MAP_STYLE, planDownload } from './map-areas';
import { getWalkRoutes, removeWalkRoutes } from './walk-routes';

// OpenFreeMap asks apps that save maps offline to identify themselves.
TransformRequestManager.addHeader({
  id: 'last-app-user-agent',
  name: 'User-Agent',
  value: 'LastApp/1.0 (offline preparedness guide)',
});
// Room for several downloaded areas on one phone.
OfflineManager.setTileCountLimit(40000);

export type AreaState = 'done' | 'downloading' | 'paused';
export type Area = {
  id: string;
  name: string;
  bounds: Bounds;
  megabytes: number;
  maxZoom: number; // the finest detail downloaded
  state: AreaState;
  percent: number;
  /** The map this one takes the place of. That one goes once this one is fully saved. */
  replaces?: string;
};

let areas: Area[] = [];
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const update = (id: string, change: Partial<Area>) => {
  areas = areas.map((a) => (a.id === id ? { ...a, ...change } : a));
  emit();
};

/** What the map engine says a finished map takes, in MB. The guess from before is only a guess. */
const realSize = (st: { completedResourceSize?: number } | null) =>
  Math.round(Number(st?.completedResourceSize ?? 0) / 1e6);

function toArea(p: OfflinePack, percent: number, state: AreaState): Area {
  const bounds = p.bounds as Bounds;
  return {
    id: p.id,
    name: String(p.metadata?.name ?? 'Downloaded area'),
    bounds,
    megabytes: Number(p.metadata?.megabytes ?? 0),
    maxZoom: Number(p.metadata?.maxZoom ?? planDownload(bounds).maxZoom),
    state,
    percent,
    replaces: p.metadata?.replaces ? String(p.metadata.replaces) : undefined,
  };
}

/** Swapping maps: the old one stays until the new one is safely on the phone, then goes. */
function dropReplaced() {
  for (const a of areas)
    if (a.state === 'done' && a.replaces && areas.some((x) => x.id === a.replaces))
      removeArea(a.replaces);
}

/** Read the list again from the map engine. */
export async function refreshAreas() {
  try {
    const packs = await OfflineManager.getPacks();
    const next = await Promise.all(
      packs.map(async (p: OfflinePack) => {
        // Ask how far each one really got: a download that stopped half way must
        // never look downloaded.
        const status = await p.status().catch(() => null);
        const percent = status ? Math.floor(Number(status.percentage) || 0) : 100;
        const mine = areas.find((a) => a.id === p.id);
        const state: AreaState =
          !status || status.state === 'complete' || percent >= 100
            ? 'done'
            : mine?.state === 'downloading' || status.state === 'active'
              ? 'downloading'
              : 'paused';
        const area = toArea(p, Math.min(percent, 100), state);
        const size = state === 'done' ? realSize(status) : 0;
        return size ? { ...area, megabytes: size } : area;
      }),
    );
    areas = next;
    loaded = true;
    emit();
    dropReplaced();
  } catch {
    // the map engine isn't ready yet; try again next time
  }
}

const onProgress = (
  pack: OfflinePack,
  status: { percentage: number; state: string; completedResourceSize?: number },
) => {
  const percent = Math.min(100, Math.floor(Number(status.percentage) || 0));
  if (status.state === 'complete' || percent >= 100) {
    // The map engine can say "done" more than once: count the first.
    if (areas.find((a) => a.id === pack.id)?.state === 'downloading')
      trackUse('map_download', { status: 'finished' });
    const size = realSize(status);
    update(pack.id, { state: 'done', percent: 100, ...(size && { megabytes: size }) });
    dropReplaced();
  } else update(pack.id, { state: 'downloading', percent });
};
let onStopped: ((area: Area) => void) | null = null;
const onError = (pack: OfflinePack) => {
  const a = areas.find((x) => x.id === pack.id);
  if (a?.state === 'downloading') trackUse('map_download', { status: 'stopped' });
  update(pack.id, { state: 'paused' });
  if (a) onStopped?.(a);
};
/** Called when a download stops part way (usually a lost connection). */
export const setStoppedHandler = (fn: (area: Area) => void) => (onStopped = fn);

/** Start downloading an area. Resolves once the download has started. */
export async function downloadArea(
  bounds: Bounds,
  name: string,
  opts: { walk?: boolean; replaces?: string } = {},
) {
  const plan = planDownload(bounds);
  const pack = await OfflineManager.createPack(
    {
      mapStyle: MAP_STYLE,
      bounds,
      minZoom: plan.minZoom,
      maxZoom: plan.maxZoom,
      metadata: {
        name,
        megabytes: plan.megabytes,
        maxZoom: plan.maxZoom,
        ...(opts.replaces && { replaces: opts.replaces }),
      },
    },
    onProgress,
    onError,
  );
  areas = [...areas.filter((a) => a.id !== pack.id), toArea(pack, 0, 'downloading')];
  trackUse('map_download', { status: 'started' });
  emit();
  // Its streets and footpaths too, for walking directions with no internet.
  if (opts.walk !== false) getWalkRoutes(pack.id, bounds);
}

/** Carry on with a download that stopped part way. */
export async function resumeArea(id: string) {
  update(id, { state: 'downloading' });
  try {
    const pack = await OfflineManager.getPack(id);
    await OfflineManager.addListener(id, onProgress, onError);
    await pack.resume();
  } catch (e) {
    update(id, { state: 'paused' });
    throw e;
  }
}

export async function removeArea(id: string) {
  OfflineManager.removeListener(id);
  await OfflineManager.deletePack(id).catch(() => {});
  removeWalkRoutes(id);
  areas = areas.filter((a) => a.id !== id);
  emit();
}

/** Every downloaded (or downloading) area, newest last. */
export function useAreas(): { areas: Area[]; loaded: boolean } {
  // `loaded` is module state; the React Compiler would cache its first value.
  'use no memo';
  useEffect(() => {
    if (!loaded) refreshAreas();
  }, []);
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => areas,
    () => areas,
  );
  return { areas: list, loaded };
}

export const getAreas = () => areas;
