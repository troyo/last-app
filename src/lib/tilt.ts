// How far the phone is tipped from lying flat, for measuring a solar panel's tilt.
// Loaded carefully: an older app build doesn't have the sensors.
import { useEffect, useState } from 'react';

type Sensors = typeof import('expo-sensors');
let mod: Sensors | null | undefined;
function sensors(): Sensors | null {
  if (mod === undefined) {
    try {
      mod = require('expo-sensors') as Sensors;
    } catch {
      mod = null;
    }
  }
  return mod;
}

/** Degrees from flat (0) to standing up (90), whichever way the phone is turned. */
export const tiltFrom = (x: number, y: number, z: number) =>
  (Math.acos(Math.min(1, Math.abs(z) / (Math.hypot(x, y, z) || 1))) * 180) / Math.PI;

/** Null until the first reading, or when the phone can't tell. */
export function useTilt(): number | null {
  const [tilt, setTilt] = useState<number | null>(null);
  useEffect(() => {
    const m = sensors()?.Accelerometer;
    if (!m) return;
    let live = true;
    let sub: { remove: () => void } | undefined;
    m.isAvailableAsync()
      .then((ok) => {
        if (!live || !ok) return;
        m.setUpdateInterval(150);
        let smooth: number | null = null;
        sub = m.addListener(({ x, y, z }) => {
          const now = tiltFrom(x, y, z);
          smooth = smooth === null ? now : smooth + (now - smooth) * 0.3;
          setTilt(Math.round(smooth));
        });
      })
      .catch(() => {});
    return () => {
      live = false;
      sub?.remove();
    };
  }, []);
  return tilt;
}
