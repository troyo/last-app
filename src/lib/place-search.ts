// Turns what someone types ("Central Library", "88 Pine St") into a real spot on the map.
// With a signal it asks an address search service. With no signal it still finds the
// hospitals, fire stations, police, shelters and pharmacies that ship inside the app.
// All of the online part lives in `online()` so the service can be swapped in one place.
// iPhone: Apple Maps search (the Maps app's own places, no key; the words go only to Apple).
// Android, web and builds without it: Photon, an OpenStreetMap search.
import { ApplePlaceSearch, AppleHit } from '../../modules/place-search';
import { getProfile } from './place';
import { milesBetween, placesIn } from './places-db';

export type Found = { title: string; sub: string; lat: number; lon: number };
type Near = { lat: number; lon: number };

const SEARCH = 'https://photon.komoot.io/api/';

type Feature = {
  geometry?: { coordinates?: [number, number] };
  properties?: Record<string, string | undefined>;
};

/** Apple's parts in the same shape as Photon's: an address has no name, so it leads with the street. */
const fromApple = (h: AppleHit): Found | null => {
  const title = h.name || h.street;
  if (!title || !Number.isFinite(h.lat) || !Number.isFinite(h.lon)) return null;
  const sub = [h.name && h.name !== h.street ? h.street : '', h.city, h.state]
    .filter(Boolean)
    .join(', ');
  return { title, sub, lat: h.lat, lon: h.lon };
};

async function online(q: string, near?: Near): Promise<Found[]> {
  if (ApplePlaceSearch) {
    try {
      const hits = await ApplePlaceSearch.search(q, near?.lat, near?.lon);
      const found = hits.map(fromApple).filter((f): f is Found => !!f);
      if (found.length) return found.slice(0, 5);
    } catch {
      // Fall through to Photon.
    }
  }
  return photon(q, near);
}

async function photon(q: string, near?: Near): Promise<Found[]> {
  const bias = near ? `&lat=${near.lat.toFixed(3)}&lon=${near.lon.toFixed(3)}` : '';
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 5000);
  try {
    const res = await fetch(`${SEARCH}?q=${encodeURIComponent(q)}&limit=5&lang=en${bias}`, {
      signal: stop.signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { features?: Feature[] };
    const out: Found[] = [];
    for (const f of data.features ?? []) {
      const c = f.geometry?.coordinates;
      const p = f.properties ?? {};
      if (!c || !Number.isFinite(c[0]) || !Number.isFinite(c[1])) continue;
      const street = [p.housenumber, p.street].filter(Boolean).join(' ');
      const title = p.name || street;
      if (!title) continue;
      const sub = [p.name ? street : '', p.city || p.county, p.state].filter(Boolean).join(', ');
      out.push({ title, sub, lat: c[1], lon: c[0] });
    }
    return out;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/** Places that ship in the app, so a landmark can still be found with no signal. */
function offline(q: string, near?: Near): Found[] {
  const state = getProfile()?.state;
  if (!state) return [];
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = placesIn(state).filter((p) => {
    const name = p.name.toLowerCase();
    return !!name && words.every((w) => name.includes(w));
  });
  if (near) {
    const from: [number, number] = [near.lon, near.lat];
    hits.sort((a, b) => milesBetween(from, [a.lon, a.lat]) - milesBetween(from, [b.lon, b.lat]));
  }
  return hits
    .slice(0, 4)
    .map((p) => ({ title: p.name, sub: 'Saved in the app', lat: p.lat, lon: p.lon }));
}

/** Up to six matches, online ones first. Never throws. */
export async function searchPlaces(q: string, near?: Near): Promise<Found[]> {
  const text = q.trim();
  if (text.length < 3) return [];
  const local = offline(text, near);
  const web = await online(text, near);
  const seen = new Set<string>();
  return [...web, ...local]
    .filter((f) => {
      const key = `${f.title.toLowerCase()}|${f.lat.toFixed(3)}|${f.lon.toFixed(3)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6);
}

/** What goes in the box once a match is picked. */
export const foundLabel = (f: Found) => {
  const street = f.sub.split(', ')[0];
  return street && /\d/.test(street) && street !== f.title ? `${f.title}, ${street}` : f.title;
};
