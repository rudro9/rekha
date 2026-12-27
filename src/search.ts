export type Hit = { lat: string; lon: string; name?: string; display_name: string; address?: { country?: string } };
export type Saved = { label: string; hit: Hit; fav?: boolean };

/** Reads "23.76, 90.39" as latitude, longitude. */
export function parseCoords(q: string) {
  const m = q.trim().match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = +m[1], lon = +m[2];
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

const cache = new Map<string, Hit | null>();
let last = 0;
let active: AbortController | undefined;

/** One result per query. Cached, at most one request a second, and a new search cancels the old one. */
export async function geocode(query: string, lang: string, bd: boolean): Promise<Hit | null> {
  active?.abort();
  const mine = (active = new AbortController());
  const c = parseCoords(query);
  if (c) return { lat: String(c.lat), lon: String(c.lon), name: "My place", display_name: `${c.lat}, ${c.lon}` };
  const key = `${lang}|${bd}|${query.trim().toLowerCase()}`;
  if (cache.has(key)) return cache.get(key)!;
  await new Promise((done) => setTimeout(done, Math.max(0, last + 1100 - Date.now())));
  mine.signal.throwIfAborted();
  last = Date.now();
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&accept-language=${lang}${bd ? "&countrycodes=bd" : ""}&q=${encodeURIComponent(query)}`, { signal: mine.signal });
  if (res.status === 429) throw new Error("busy");
  if (!res.ok) throw new Error("failed");
  const hit: Hit | null = (await res.json())[0] ?? null;
  cache.set(key, hit);
  return hit;
}

export function loadPlaces(): Saved[] {
  try { return JSON.parse(localStorage.getItem("rekha-places") ?? "[]"); } catch { return []; }
}

/** Newest first; favorites are kept, other places are limited to six. */
export function remember(list: Saved[], item: Saved): Saved[] {
  const old = list.find((x) => x.label === item.label);
  const all = [{ ...item, fav: old?.fav }, ...list.filter((x) => x.label !== item.label)];
  let recent = 0;
  return all.filter((x) => x.fav || ++recent <= 6);
}
