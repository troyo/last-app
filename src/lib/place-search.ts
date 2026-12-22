// Turns what someone types ("Central Library", "88 Pine St") into a real spot on the map.
// With a signal it asks an address search service. With no signal it still finds the
// hospitals, fire stations, police, shelters and pharmacies that ship inside the app.
// All of the online part lives in `online()` so the service can be swapped in one place.
// iPhone: Apple Maps search (the Maps app's own places, no key; the words go only to Apple).
// Android, web and builds without it: Photon, an OpenStreetMap search.
import { ApplePlaceSearch, AppleHit } from '../../modules/place-search';
import { getProfile } from './place';
import { milesBetween, placesIn } from './places-db';

export type Found = {
  title: string;
  sub: string;
  town?: string;
  area?: string;
  lat: number;
  lon: number;
};
type Near = { lat: number; lon: number };

const SEARCH = 'https://photon.komoot.io/api/';

type Feature = {
  geometry?: { coordinates?: [number, number] };
  properties?: Record<string, string | undefined>;
};

const BOROUGHS = ['Manhattan', 'Brooklyn', 'Queens', 'Bronx', 'The Bronx', 'Staten Island'];

/**
 * The town, and the line that tells two streets of the same name apart: "Brooklyn, NY 11215".
 * New York's boroughs repeat street names and are all "New York" to Apple, so the borough leads.
 */
function whereIn(p: { city?: string; area?: string; state?: string; zip?: string }) {
  const borough = p.area && BOROUGHS.includes(p.area) ? p.area : '';
  const town = borough || p.city || '';
  const part = !borough && p.area !== p.city ? p.area : '';
  const end = [p.state, p.zip].filter(Boolean).join(' ');
  return { town, area: [part, town, end].filter(Boolean).join(', ') };
}

/** Apple's parts in the same shape as Photon's: an address has no name, so it leads with the street. */
const fromApple = (h: AppleHit): Found | null => {
  const title = h.name || h.street;
  if (!title || !Number.isFinite(h.lat) || !Number.isFinite(h.lon)) return null;
  const at = whereIn(h);
  const sub = [h.name && h.name !== h.street ? h.street : '', at.area].filter(Boolean).join(', ');
  return { title, sub, ...at, lat: h.lat, lon: h.lon };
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
      const at = whereIn({
        city: p.city || p.county,
        area: p.district,
        state: p.state,
        zip: p.postcode,
      });
      const sub = [p.name ? street : '', at.area].filter(Boolean).join(', ');
      out.push({ title, sub, ...at, lat: c[1], lon: c[0] });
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

/** The street address at a spot, from Apple. Null with no internet, or away from an iPhone. */
export async function addressAt(lat: number, lon: number) {
  try {
    const hit = await Promise.race([
      ApplePlaceSearch?.addressAt(lat, lon),
      new Promise<null>((r) => setTimeout(() => r(null), 5000)),
    ]);
    return hit?.street ? { label: hit.street, ...whereIn(hit) } : null;
  } catch {
    return null;
  }
}
