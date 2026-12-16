// The phone's air pressure sensor, loaded carefully: an older app build doesn't have it.
type Sensors = typeof import('expo-sensors');
export type Baro = {
  isAvailableAsync: () => Promise<boolean>;
  addListener: (fn: (m: { pressure: number }) => void) => { remove: () => void };
};

let mod: Sensors | null | undefined;
export function barometer(): Baro | null {
  if (mod === undefined) {
    try {
      mod = require('expo-sensors') as Sensors;
    } catch {
      mod = null;
    }
  }
  return mod?.Barometer ?? null;
}
