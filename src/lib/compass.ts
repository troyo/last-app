// Which way the top of the phone points. No signal needed.
// iPhone: the Compass app's own heading from Core Location (calibrated, steady when tilted,
// true north once GPS has a rough fix). Elsewhere, or in builds without it: the raw magnet
// sensor, which is magnetic north and only right with the phone held flat.
// The sensor part is loaded carefully: an app build from before it was added reports
// "no compass" instead of failing.
import { useEffect, useState } from 'react';
import { NativeHeading } from '../../modules/heading';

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

/** Degrees clockwise from magnetic north (0 = north, 90 = east), with the phone held flat. */
export function headingFrom(x: number, y: number): number {
  const angle = (Math.atan2(y, x) * 180) / Math.PI;
  return (((angle - 90) % 360) + 360) % 360;
}

export const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const pointOf = (deg: number) => POINTS[Math.round(deg / 45) % 8];
const WORDS: Record<string, string> = {
  N: 'North',
  NE: 'North-east',
  E: 'East',
  SE: 'South-east',
  S: 'South',
  SW: 'South-west',
  W: 'West',
  NW: 'North-west',
};
export const pointWords = (deg: number) => WORDS[pointOf(deg)];

/** `heading` is null until the first reading; `missing` is true when the phone has no compass. */
export function useHeading(): {
  heading: number | null;
  missing: boolean;
  /** Pointing to true north (map north) rather than magnetic north. */
  trueNorth: boolean;
} {
  const [heading, setHeading] = useState<number | null>(null);
  const [missing, setMissing] = useState(false);
  const [trueNorth, setTrueNorth] = useState(false);
  useEffect(() => {
    if (NativeHeading?.isAvailable()) {
      const sub = NativeHeading.addListener('onHeading', (e) => {
        const isTrue = e.true >= 0;
        setTrueNorth(isTrue);
        setHeading(isTrue ? e.true : e.magnetic);
      });
      return () => sub.remove();
    }
    const m = sensors()?.Magnetometer;
    if (!m) {
      setMissing(true);
      return;
    }
    let sub: { remove: () => void } | undefined;
    let live = true;
    m.isAvailableAsync()
      .then((ok) => {
        if (!live) return;
        if (!ok) return setMissing(true);
        m.setUpdateInterval(200);
        let smooth: number | null = null;
        sub = m.addListener(({ x, y }) => {
          const h = headingFrom(x, y);
          // Ease toward the new reading (the short way round the circle) so the needle is calm.
          if (smooth === null) smooth = h;
          else smooth = (smooth + (((h - smooth + 540) % 360) - 180) * 0.25 + 360) % 360;
          setHeading(smooth);
        });
      })
      .catch(() => live && setMissing(true));
    return () => {
      live = false;
      sub?.remove();
    };
  }, []);
  return { heading, missing, trueNorth };
}
