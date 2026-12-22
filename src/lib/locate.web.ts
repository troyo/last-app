// Web preview version of locate.ts, using the browser's location.
export type Fix = { lat: number; lon: number };

export function locate(timeoutMs = 20000): Promise<Fix | null> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => resolve(null),
      // Never reuse an old position from somewhere else.
      { timeout: timeoutMs, maximumAge: 5 * 60 * 1000 },
    );
  });
}

/** The browser always asks, so never locate without a tap. */
export const canLocateQuietly = () => false;

export const locationRefused = () => false;

export function followMe(onMove: (fix: Fix) => void): () => void {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return () => {};
  const id = navigator.geolocation.watchPosition(
    (pos) => onMove({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
    () => {},
  );
  return () => navigator.geolocation.clearWatch(id);
}

export type Sharp = Fix & { off: number };

export function pinDown(onFix: (fix: Sharp) => void, onRefused: () => void): () => void {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return () => {};
  const id = navigator.geolocation.watchPosition(
    (pos) =>
      onFix({
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        off: pos.coords.accuracy || 0,
      }),
    onRefused,
    { enableHighAccuracy: true },
  );
  return () => navigator.geolocation.clearWatch(id);
}
