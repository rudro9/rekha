import { useRef, useState } from "react";
import exifr from "exifr";
import { along, findBeat, roadPath, templates, type Point } from "./extras";
import maplibregl from "maplibre-gl";
import { allLayers, mapStyle } from "./style";
import type { Theme } from "./themes";

type Stop = { name: string; lng: number; lat: number; date: string; photo?: HTMLImageElement; path?: Point[]; km?: number };
type Kind = "My city" | "Journey" | "Love story" | "Travel memories" | "Friends’ map";
const hints: Record<Kind, string[]> = {
  "My city": ["My city"], Journey: ["Starting point", "Destination"],
  "Love story": ["Where we first met", "Our first date", "Our favourite place", "Our special location"],
  "Travel memories": ["First stop", "Next stop"], "Friends’ map": ["Your name", "A friend’s name"],
};
const shapes = { "9:16 Reels": [540, 960], "1:1 Square": [720, 720], "16:9 YouTube": [960, 540] } as const;
const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const km = (a: Stop, b: Stop) => {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const wide = (a: Stop, b: Stop) => Math.min(13, Math.log2(360 / Math.max(Math.abs(a.lng - b.lng), Math.abs(a.lat - b.lat), 0.04)) - 0.8);

async function record(stops: Stop[], title: string, theme: Theme, shape: keyof typeof shapes, three: boolean, music: File | null, roads: boolean, sync: boolean, say: (s: string) => void) {
  const [w, h] = shapes[shape];
  const type = ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => window.MediaRecorder?.isTypeSupported(t));
  if (!type) throw new Error("This browser can’t record video.");
  const audio = music ? new AudioContext() : null;
  const box = document.createElement("div");
  box.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px`;
  document.body.append(box);
  const style = { ...mapStyle(theme, allLayers, 1), projection: { type: "globe" as const } };
  if (three) style.layers.push({ id: "tall", type: "fill-extrusion", source: "osm", "source-layer": "building", minzoom: 13, paint: { "fill-extrusion-color": theme.building, "fill-extrusion-height": ["coalesce", ["get", "render_height"], 8], "fill-extrusion-opacity": 0.85 } });
  const map = new maplibregl.Map({ container: box, style, center: [stops[0].lng, stops[0].lat], zoom: 1.3, interactive: false, attributionControl: false, pixelRatio: 2, maxPitch: 70, canvasContextAttributes: { preserveDrawingBuffer: true } });
  const idle = () => new Promise<void>((done) => { const t = setTimeout(done, 6000); map.once("idle", () => { clearTimeout(t); done(); }); map.triggerRepaint(); });
  try {
    const song = audio && music ? await audio.decodeAudioData(await music.arrayBuffer()) : null;
    const rhythm = song && sync ? findBeat(song) : null;
    const snap = (sec: number) => (rhythm ? Math.max(1, Math.round(sec / rhythm.beat)) * rhythm.beat : sec);
    if (roads) {
      say("Finding road routes…");
      stops = [...stops];
      for (let n = 1; n < stops.length; n++) {
        const found = await roadPath(stops[n - 1], stops[n]);
        stops[n] = { ...stops[n], path: found?.path, km: found?.km };
      }
    }
    const pathTo = (n: number): Point[] => stops[n].path ?? [[stops[n - 1].lng, stops[n - 1].lat], [stops[n].lng, stops[n].lat]];
    say("Loading map tiles…");
    await idle();
    for (const s of stops) for (const zoom of [5, 9, 13]) { map.jumpTo({ center: [s.lng, s.lat], zoom }); await idle(); }
    const c = document.createElement("canvas");
    c.width = w * 2; c.height = h * 2;
    const g = c.getContext("2d")!;
    const W = c.width, H = c.height, U = Math.min(W, H);
    const intro = snap(8), travel = snap(3.5), leg = travel + snap(1.5), end = intro + leg * (stops.length - 1) + 5;
    const total = stops.slice(1).reduce((n, s, i) => n + (s.km ?? km(stops[i], s)), 0);
    const last = stops[stops.length - 1];
    const text = (v: string, y: number, size: number, alpha: number) => {
      g.globalAlpha = ease(alpha);
      g.font = `700 ${U * size}px "Playfair Display", "Noto Serif Bengali", serif`;
      g.textAlign = "center";
      g.lineWidth = U * size * 0.18; g.strokeStyle = theme.land; g.lineJoin = "round";
      g.strokeText(v, W / 2, y, W * 0.9);
      g.fillStyle = theme.ink; g.fillText(v, W / 2, y, W * 0.9);
      g.globalAlpha = 1;
    };
    const draw = (t: number) => {
      const i = Math.min(stops.length - 2, Math.max(0, Math.floor((t - intro) / leg)));
      const moving = stops.length > 1 && t >= intro;
      const a = stops[moving ? i : 0], b = stops[moving ? i + 1 : 0];
      const p = moving ? ease((t - intro - i * leg) / travel) : 0;
      const gone = moving ? along(pathTo(i + 1), p) : null;
      let [lng, lat] = gone ? gone[gone.length - 1] : [a.lng, a.lat];
      let zoom = t < intro ? mix(1.3, 13, ease((t - 0.8) / 6)) : 13;
      if (moving) zoom = mix(13, Math.min(13, wide(a, b)), Math.sin(Math.PI * p));
      const out = stops.length > 1 ? ease((t - (end - 5)) / 2.5) : 0;
      if (out > 0) {
        const lngs = stops.map((s) => s.lng), lats = stops.map((s) => s.lat);
        const lo = { ...last, lng: Math.min(...lngs), lat: Math.min(...lats) }, hi = { ...last, lng: Math.max(...lngs), lat: Math.max(...lats) };
        lng = mix(lng, (lo.lng + hi.lng) / 2, out); lat = mix(lat, (lo.lat + hi.lat) / 2, out);
        zoom = mix(zoom, wide(lo, hi) - 0.4, out);
      }
      map.jumpTo({ center: [lng, lat], zoom, pitch: three ? 62 * ease((t - 5) / 3) * (1 - out) : 0, bearing: three ? Math.max(0, t - 5) * 7 * (1 - out) : 0 });
      for (const [id, at] of [["river", 4], ["major", 4.8], ["mid", 5.6], ["minor", 6.4]] as const)
        if (map.getLayer(id)) map.setPaintProperty(id, "line-opacity", ease((t - at) / 1.2));
      map.redraw();
      g.drawImage(map.getCanvas(), 0, 0, W, H);
      const xy = (x: number, y: number) => { const q = map.project([x, y]); return [q.x * 2, q.y * 2] as const; };
      const dot = (x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = theme.ink; g.fill(); g.lineWidth = r * 0.45; g.strokeStyle = theme.land; g.stroke(); };
      if (t > 6.5) {
        g.strokeStyle = theme.ink; g.lineWidth = U * 0.008; g.setLineDash([U * 0.02, U * 0.015]);
        for (let n = 0; moving && n <= i; n++) {
          const pts = n < i ? pathTo(n + 1) : gone!;
          g.beginPath();
          pts.forEach(([x, y], k) => (k ? g.lineTo(...xy(x, y)) : g.moveTo(...xy(x, y))));
          g.stroke();
        }
        g.setLineDash([]);
        stops.forEach((s, n) => { if (!n || (moving && (n <= i || p > 0.99))) dot(...xy(s.lng, s.lat), U * 0.012); });
        if (moving && p < 0.99) dot(...xy(...gone![gone!.length - 1]), U * (0.02 + 0.003 * Math.sin(t * 8)));
      }
      const here = !moving ? stops[0] : p > 0.9 ? b : null;
      const since = !moving ? t - 6.5 : t - intro - i * leg - travel;
      if (here && t < end - 5) {
        if (here.photo) {
          const k = (U * 0.55) / Math.max(here.photo.width, here.photo.height), pw = here.photo.width * k, ph = here.photo.height * k;
          g.globalAlpha = ease(since);
          g.fillStyle = theme.land; g.fillRect((W - pw) / 2 - 14, H * 0.16 - 14, pw + 28, ph + 28);
          g.drawImage(here.photo, (W - pw) / 2, H * 0.16, pw, ph);
        }
        text(here.name, H * 0.8, 0.065, since);
        if (here.date) text(here.date, H * 0.8 + U * 0.06, 0.038, since - 0.3);
      }
      const fin = (t - (end - 3.5)) / 1;
      if (fin > 0) {
        g.globalAlpha = ease(fin); g.strokeStyle = theme.land; g.lineWidth = U * 0.09; g.strokeRect(0, 0, W, H); g.fillStyle = theme.land; g.fillRect(0, H * 0.74, W, H * 0.26); g.globalAlpha = 1;
        text(title, H * 0.84, 0.095, fin);
        if (total >= 0.1) text(`${total.toFixed(total < 10 ? 1 : 0)} km of memories`, H * 0.9, 0.032, fin - 0.3);
      }
      g.font = `${U * 0.018}px system-ui`; g.textAlign = "right"; g.fillStyle = theme.ink;
      g.fillText("© OpenStreetMap contributors · rekha-rv.vercel.app", W - U * 0.06, H - U * 0.055);
    };
    draw(0);
    const stream = c.captureStream(30);
    let source: AudioBufferSourceNode | null = null;
    if (audio && song) {
      const dest = audio.createMediaStreamDestination();
      source = audio.createBufferSource();
      source.buffer = song; source.loop = true; source.connect(dest);
      stream.addTrack(dest.stream.getAudioTracks()[0]);
    }
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 });
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    const stopped = new Promise((done) => (rec.onstop = done));
    rec.start(); source?.start(0, rhythm?.offset ?? 0);
    await new Promise<void>((done) => {
      const start = performance.now();
      const frame = (now: number) => {
        const t = (now - start) / 1000;
        draw(Math.min(t, end));
        say(`Recording ${Math.min(end, Math.ceil(t))} of ${end} seconds. Keep this tab open.`);
        if (t < end) requestAnimationFrame(frame); else done();
      };
      requestAnimationFrame(frame);
    });
    rec.stop(); await stopped;
    const ext = type.includes("mp4") ? "mp4" : "webm";
    return new File(parts, `rekha-story.${ext}`, { type: `video/${ext}` });
  } finally {
    map.remove(); box.remove(); void audio?.close();
  }
}

function fromLink(): Stop[] {
  try {
    if (!location.hash.startsWith("#friends=")) return [];
    const list = JSON.parse(decodeURIComponent(location.hash.slice(9)));
    return list.slice(0, 8).filter((x: unknown[]) => Number.isFinite(x[1]) && Number.isFinite(x[2])).map((x: unknown[]) => ({ name: String(x[0]).slice(0, 60), lng: x[1] as number, lat: x[2] as number, date: "" }));
  } catch { return []; }
}

export function Studio({ theme, onClose }: { theme: Theme; onClose: () => void }) {
  const [kind, setKind] = useState<Kind>(() => (location.hash.startsWith("#friends=") ? "Friends’ map" : "My city"));
  const [title, setTitle] = useState(() => (location.hash.startsWith("#friends=") ? "Our hometowns" : "My Dhaka"));
  const [stops, setStops] = useState<Stop[]>(fromLink);
  const [roads, setRoads] = useState(false);
  const [sync, setSync] = useState(true);
  const [captions, setCaptions] = useState<readonly string[]>([]);
  const [query, setQuery] = useState("");
  const [shape, setShape] = useState<keyof typeof shapes>("9:16 Reels");
  const [three, setThree] = useState(false);
  const [music, setMusic] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [video, setVideo] = useState<{ file: File; url: string } | null>(null);
  const searching = useRef(false);
  const edit = (i: number, patch: Partial<Stop>) => setStops((all) => all.map((s, n) => (n === i ? { ...s, ...patch } : s)));
  async function add() {
    if (!query.trim() || searching.current || stops.length >= 8) return;
    searching.current = true;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`);
      const [hit] = await res.json();
      if (!hit) return setStatus("No place found. Add the city or country name.");
      setStops((all) => [...all, { name: kind === "Friends’ map" ? hit.name : captions[all.length] ?? hints[kind][all.length] ?? hit.name, lng: +hit.lon, lat: +hit.lat, date: "" }]);
      setQuery(""); setStatus(`Added ${hit.name}.`);
    } catch { setStatus("Search failed. Try again."); } finally { searching.current = false; }
  }
  async function fromPhotos(files: FileList) {
    setStatus("Reading photos on your device…");
    const found: Stop[] = [];
    for (const f of Array.from(files).slice(0, 8)) {
      try {
        const at = await exifr.gps(f);
        if (!at) continue;
        const taken = (await exifr.parse(f, ["DateTimeOriginal"]))?.DateTimeOriginal as Date | undefined;
        const img = new Image();
        img.src = URL.createObjectURL(f);
        await img.decode().catch(() => {});
        const date = taken ? `${taken.getFullYear()}-${String(taken.getMonth() + 1).padStart(2, "0")}-${String(taken.getDate()).padStart(2, "0")}` : "";
        found.push({ name: `Memory ${found.length + 1}`, lng: at.longitude, lat: at.latitude, date, photo: img.naturalWidth ? img : undefined });
      } catch { /* unreadable photo */ }
    }
    found.sort((a, b) => a.date.localeCompare(b.date));
    setStops((all) => [...all, ...found].slice(0, 8));
    setStatus(found.length ? `Added ${found.length} of ${files.length} photos.` : "These photos have no location saved.");
  }
  async function invite() {
    const url = `${location.origin}/#friends=${encodeURIComponent(JSON.stringify(stops.map((s) => [s.name, +s.lng.toFixed(3), +s.lat.toFixed(3)])))}`;
    try { await navigator.clipboard.writeText(url); setStatus("Link copied. A friend adds their place, then sends the new link on."); } catch { setStatus(url); }
  }
  async function make() {
    setBusy(true); setVideo(null);
    try {
      const file = await record(stops, title, theme, shape, three, music, roads, sync, setStatus);
      setVideo({ file, url: URL.createObjectURL(file) });
      setStatus("Your video is ready.");
    } catch (e) { setStatus(e instanceof Error ? e.message : "Recording failed."); }
    setBusy(false);
  }
  const share = async () => {
    if (video && navigator.canShare?.({ files: [video.file] })) await navigator.share({ files: [video.file] }).catch(() => {});
    else setStatus("Sharing files isn’t supported here. Download the video instead.");
  };
  return (
    <div className="studio" role="dialog" aria-label="Cinematic studio">
      <div className="sheet">
        <h2>Cinematic studio</h2>
        <div className="chips">{templates.map((x) => <button key={x.name} onClick={() => { setKind(x.kind); setTitle(x.title); setCaptions(x.stops); setStops([]); setStatus(`Add ${x.stops.length} places, starting with: ${x.stops[0]}.`); }}>{x.name}</button>)}</div>
        <label>Story<select value={kind} onChange={(e) => { const k = e.target.value as Kind; setKind(k); setTitle(k === "My city" ? "My Dhaka" : k === "Love story" ? "Our story" : k); setStops([]); setCaptions([]); }}>{Object.keys(hints).map((k) => <option key={k}>{k}</option>)}</select></label>
        <label>Video title<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label>{captions[stops.length] ?? hints[kind][stops.length] ?? "Another place"}<input placeholder="Type a place, then press Enter" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void add(); }} /></label>
        <button onClick={add}>Add place</button>
        <label>Or build from trip photos<input type="file" accept="image/*" multiple onChange={(e) => { if (e.target.files?.length) void fromPhotos(e.target.files); }} /></label>
        {stops.map((s, i) => (
          <fieldset key={i}>
            <input aria-label="Caption" value={s.name} onChange={(e) => edit(i, { name: e.target.value })} />
            <input aria-label="Date" type="date" value={s.date} onChange={(e) => edit(i, { date: e.target.value })} />
            <label>Photo<input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; const img = new Image(); img.onload = () => edit(i, { photo: img }); img.src = URL.createObjectURL(f); }} /></label>
            <button onClick={() => setStops(stops.filter((_, n) => n !== i))}>Remove</button>
          </fieldset>
        ))}
        <label>Music (your own file)<input type="file" accept="audio/*" onChange={(e) => setMusic(e.target.files?.[0] ?? null)} /></label>
        <label><span><input type="checkbox" checked={sync} onChange={() => setSync(!sync)} /> Time stops to the music’s beat</span></label>
        <label><span><input type="checkbox" checked={roads} onChange={() => setRoads(!roads)} /> Follow real roads</span></label>
        {kind === "Friends’ map" && <button disabled={!stops.length} onClick={invite}>Copy friends’ link</button>}
        <label>Shape<select value={shape} onChange={(e) => setShape(e.target.value as keyof typeof shapes)}>{Object.keys(shapes).map((k) => <option key={k}>{k}</option>)}</select></label>
        <label><span><input type="checkbox" checked={three} onChange={() => setThree(!three)} /> 3D flyover</span></label>
        <button className="primary" disabled={busy || !stops.length} onClick={make}>{busy ? "Working…" : "Create video"}</button>
        <p role="status">{status}</p>
        {video && <><video src={video.url} controls playsInline /><button onClick={share}>Share</button><a className="btn" href={video.url} download={video.file.name}>Download video</a></>}
        <button disabled={busy} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
