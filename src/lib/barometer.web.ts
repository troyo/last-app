// Web preview version of barometer.ts. A browser has no pressure sensor, so the preview can
// set `globalThis.__hpa` to stand in for one. With nothing set, it reports no sensor.
import type { Baro } from './barometer';

export type { Baro };

export function barometer(): Baro | null {
  const hpa = (globalThis as { __hpa?: number }).__hpa;
  if (typeof hpa !== 'number') return null;
  return {
    isAvailableAsync: async () => true,
    addListener: (fn) => {
      const id = setTimeout(() => fn({ pressure: hpa }), 50);
      return { remove: () => clearTimeout(id) };
    },
  };
}
