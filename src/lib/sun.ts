// When the sun comes up and goes down, worked out on the phone from the date and where you
// are. No internet needed. Good to within a few minutes, which is all daylight planning needs.
// Method: the standard sunrise equation (NOAA's simplified solar calculator).

const RAD = Math.PI / 180;

export type SunTimes = {
  /** Null in the far north or south when the sun doesn't rise or doesn't set that day. */
  rise: Date | null;
  set: Date | null;
};

export function sunTimes(lat: number, lon: number, day = new Date()): SunTimes {
  // Days since the year 2000, at noon of the local calendar day.
  const noonUtc = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), 12);
  const n = Math.round(noonUtc / 86400000 - 10957.5 - lon / 360);
  const J = n - lon / 360;
  const M = (357.5291 + 0.98560028 * J) % 360;
  const C =
    1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
  const L = (M + C + 180 + 102.9372) % 360;
  const transit = 2451545 + J + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * L * RAD);
  const decl = Math.asin(Math.sin(L * RAD) * Math.sin(23.4397 * RAD));
  // -0.833 degrees: the sun's top edge on the horizon, allowing for the air bending its light.
  const cosH =
    (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(decl)) /
    (Math.cos(lat * RAD) * Math.cos(decl));
  if (cosH > 1 || cosH < -1) return { rise: null, set: null };
  const H = Math.acos(cosH) / RAD;
  const toDate = (julian: number) => new Date((julian - 2440587.5) * 86400000);
  return { rise: toDate(transit - H / 360), set: toDate(transit + H / 360) };
}

/** "5 hours 20 minutes", "40 minutes". */
export function spanWords(ms: number): string {
  const mins = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const hours = h ? `${h} ${h === 1 ? 'hour' : 'hours'}` : '';
  const minutes = m || !h ? `${m} ${m === 1 ? 'minute' : 'minutes'}` : '';
  return [hours, minutes].filter(Boolean).join(' ');
}

export const clock = (d: Date) =>
  d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
