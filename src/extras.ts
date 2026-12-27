export type Point = [number, number];

/** Point at fraction p of a path, plus the points travelled so far. */
export function along(path: Point[], p: number): Point[] {
  const len = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1]));
  let left = len.reduce((a, b) => a + b, 0) * p;
  const done: Point[] = [path[0]];
  for (let i = 0; i < len.length; i++) {
    const k = len[i] ? Math.min(1, left / len[i]) : 1;
    done.push([path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k]);
    left -= len[i];
    if (left <= 0) break;
  }
  return done;
}

/** Driving route from the OSRM demo server, or null when there is none. */
export async function roadPath(a: { lng: number; lat: number }, b: { lng: number; lat: number }) {
  try {
    await new Promise((done) => setTimeout(done, 1100));
    const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`, { signal: AbortSignal.timeout(8000) });
    const route = (await res.json()).routes?.[0];
    return route ? { path: route.geometry.coordinates as Point[], km: route.distance / 1000 } : null;
  } catch {
    return null;
  }
}

/** Rough tempo from loudness jumps: seconds per beat and the first strong beat. */
export function findBeat(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0), step = Math.round(buffer.sampleRate / 100);
  const loud: number[] = [];
  for (let i = 0; i + step < data.length && loud.length < 6000; i += step) {
    let sum = 0;
    for (let j = i; j < i + step; j += 4) sum += data[j] * data[j];
    loud.push(Math.sqrt(sum));
  }
  const rise = loud.map((v, i) => Math.max(0, v - (loud[i - 1] ?? v)));
  let lag = 50, best = 0;
  for (let l = 33; l <= 100; l++) {
    let score = 0;
    for (let i = l; i < rise.length; i++) score += rise[i] * rise[i - l];
    if (score > best) { best = score; lag = l; }
  }
  const head = rise.slice(0, lag * 2);
  return { beat: lag / 100, offset: Math.max(0, head.indexOf(Math.max(...head))) / 100 };
}

export const templates = [
  { name: "Our anniversary", kind: "Love story", title: "Our story", stops: ["Where we first met", "Our first date", "Where we are now"] },
  { name: "Campus to home", kind: "Journey", title: "The way home", stops: ["My campus", "Home"] },
  { name: "Eid journey home", kind: "Journey", title: "বাড়ি ফেরা", stops: ["Where I work", "My village"] },
] as const;
