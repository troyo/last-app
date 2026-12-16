// How full the phone's battery is, for the "save your battery" offer.
// The battery part is loaded carefully: an app build from before it was added simply
// reports "don't know" instead of failing.
import { useEffect, useState } from 'react';

type BatteryModule = typeof import('expo-battery');
let mod: BatteryModule | null | undefined;
function battery(): BatteryModule | null {
  if (mod === undefined) {
    try {
      mod = require('expo-battery') as BatteryModule;
    } catch {
      mod = null;
    }
  }
  return mod;
}

export type Power = {
  /** 0 to 1, or null when the phone won't say. */
  level: number | null;
  charging: boolean;
  /** The phone's own Low Power Mode is on. */
  saver: boolean;
};

async function read(): Promise<Power> {
  const b = battery();
  if (!b) return { level: null, charging: false, saver: false };
  try {
    const p = await b.getPowerStateAsync();
    const level = typeof p.batteryLevel === 'number' && p.batteryLevel >= 0 ? p.batteryLevel : null;
    return {
      level,
      charging:
        p.batteryState === b.BatteryState.CHARGING || p.batteryState === b.BatteryState.FULL,
      saver: !!p.lowPowerMode,
    };
  } catch {
    return { level: null, charging: false, saver: false };
  }
}

/** The battery right now, re-read as it drains or is plugged in. */
export function usePower(): Power {
  const [power, setPower] = useState<Power>({ level: null, charging: false, saver: false });
  useEffect(() => {
    let live = true;
    const refresh = () => read().then((p) => live && setPower(p));
    refresh();
    const b = battery();
    const subs: { remove: () => void }[] = [];
    try {
      if (b) {
        subs.push(b.addBatteryLevelListener(refresh));
        subs.push(b.addBatteryStateListener(refresh));
        subs.push(b.addLowPowerModeListener(refresh));
      }
    } catch {
      // no live updates on this phone; the first reading still stands
    }
    return () => {
      live = false;
      subs.forEach((s) => s.remove());
    };
  }, []);
  return power;
}

/** Offer night mode at or under this much battery (Troy, 2026-12-13). */
export const LOW_BATTERY = 0.3;
