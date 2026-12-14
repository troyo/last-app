// Storm watch: the phone's own air pressure sensor, read with no signal.
// Pressure that drops fast means rough weather is on its way, often hours before it arrives.
// A phone can't read the sensor while the app is closed, so a reading is kept each time the
// app is opened, and the change is worked out from those.
import { useEffect, useState } from 'react';
import { barometer } from './barometer';
import { File, Paths } from './fs';

/** One reading: when (ms) and the pressure in hPa (the same as millibars). */
export type Reading = { at: number; hpa: number };

const FILE = new File(Paths.document, 'pressure-log.json');
const KEEP_MS = 48 * 3600e3;
/** Readings closer together than this add nothing. */
const GAP_MS = 10 * 60e3;

export function pressureLog(): Reading[] {
  try {
    if (!FILE.exists) return [];
    const rows = JSON.parse(FILE.textSync()) as Reading[];
    return Array.isArray(rows) ? rows.filter((r) => r && r.at > 0 && r.hpa > 300) : [];
  } catch {
    return [];
  }
}

/** Storm watch has been opened, so the phone has already asked about the sensor. */
export const pressureStarted = () => {
  try {
    return FILE.exists;
  } catch {
    return false;
  }
};

export function addReading(hpa: number, at = Date.now()): Reading[] {
  const rows = pressureLog().filter((r) => at - r.at < KEEP_MS);
  const last = rows[rows.length - 1];
  if (!last || at - last.at >= GAP_MS) rows.push({ at, hpa: Math.round(hpa * 10) / 10 });
  try {
    FILE.writeSync(JSON.stringify(rows));
  } catch {
    // keep going with what is in memory
  }
  return rows;
}

/** One reading from the sensor, or null when the phone has none or says no. */
export function readPressure(timeoutMs = 4000): Promise<number | null> {
  return new Promise((resolve) => {
    const b = barometer();
    if (!b) return resolve(null);
    let done = false;
    let sub: { remove: () => void } | null = null;
    const finish = (v: number | null) => {
      if (done) return;
      done = true;
      sub?.remove();
      resolve(v);
    };
    setTimeout(() => finish(null), timeoutMs);
    b.isAvailableAsync()
      .then((ok) => {
        if (!ok) return finish(null);
        sub = b.addListener((m) => {
          if (m.pressure > 300) finish(m.pressure);
        });
        if (done) sub.remove();
      })
      .catch(() => finish(null));
  });
}

/** Quietly keep a reading when the app opens, once the person has used Storm watch. */
export function logPressure() {
  if (!pressureStarted()) return;
  readPressure()
    .then((hpa) => hpa !== null && addReading(hpa))
    .catch(() => {});
}

export type TrendKind = 'wait' | 'steady' | 'falling' | 'fast' | 'veryFast' | 'rising';
export type Trend = {
  kind: TrendKind;
  /** Change in hPa, scaled to three hours. Negative is falling. */
  per3h: number;
  /** How long the readings behind it cover, in minutes. */
  spanMin: number;
};

/**
 * How pressure has moved, using the bands weather services use for change over three hours:
 * under 1.6 hPa is steady, 1.6 to 3.5 is falling, 3.6 to 6 is falling quickly, more is very
 * rapid. Needs readings at least 45 minutes apart; looks back no more than four hours.
 */
export function trendOf(rows: Reading[], now: Reading): Trend {
  const old = rows.filter((r) => now.at - r.at >= 45 * 60e3 && now.at - r.at <= 4 * 3600e3);
  if (!old.length) return { kind: 'wait', per3h: 0, spanMin: 0 };
  // The reading closest to three hours back gives the steadiest answer.
  const from = old.reduce((a, b) =>
    Math.abs(now.at - b.at - 3 * 3600e3) < Math.abs(now.at - a.at - 3 * 3600e3) ? b : a,
  );
  const hours = (now.at - from.at) / 3600e3;
  const per3h = ((now.hpa - from.hpa) / hours) * 3;
  const kind: TrendKind =
    per3h <= -6
      ? 'veryFast'
      : per3h <= -3.6
        ? 'fast'
        : per3h <= -1.6
          ? 'falling'
          : per3h >= 1.6
            ? 'rising'
            : 'steady';
  return { kind, per3h, spanMin: Math.round(hours * 60) };
}

/** Live pressure while a screen is open. `missing` is true when the phone has no sensor. */
export function usePressure(): { hpa: number | null; missing: boolean } {
  const [hpa, setHpa] = useState<number | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    const b = barometer();
    if (!b) {
      setMissing(true);
      return;
    }
    let sub: { remove: () => void } | null = null;
    let gone = false;
    b.isAvailableAsync()
      .then((ok) => {
        if (gone) return;
        if (!ok) return setMissing(true);
        sub = b.addListener((m) => m.pressure > 300 && setHpa(m.pressure));
      })
      .catch(() => setMissing(true));
    return () => {
      gone = true;
      sub?.remove();
    };
  }, []);
  return { hpa, missing };
}
