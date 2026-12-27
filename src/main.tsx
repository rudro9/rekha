import { StrictMode, useMemo, useEffect, useRef, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./app.css";
import { districts } from "./districts";
import { themes, riverThemes } from "./themes";
import { recordReveal, reveals, type Reveal } from "./video";
import { Studio } from "./Studio";
import { checkDesign } from "./checks";
import { geocode, loadPlaces, remember, type Hit } from "./search";
import { links } from "./links";
import { adjust, noAdjust } from "./color";
import { languages, translate } from "./i18n";
import { allLayers, mapStyle } from "./style";

const fonts = ["Playfair Display", "Montserrat", "Oswald", "Space Grotesk", "Noto Serif Bengali"];
const sizes = [
  { name: "Poster 3:4", w: 2400, h: 3200 }, { name: "A4 print", w: 2480, h: 3508 },
  { name: "Square", w: 2400, h: 2400 }, { name: "Phone wallpaper", w: 1170, h: 2532 },
];
fonts.push("Hind Siliguri", "Galada");
const bnDigits = (s: string) => s.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);
sizes.push({ name: "A3 print", w: 3508, h: 4961 }, { name: "Instagram 4:5", w: 2160, h: 2700 }, { name: "Story 9:16", w: 2160, h: 3840 }, { name: "Desktop 16:9", w: 3840, h: 2160 });
const layouts = ["Classic", "Top title", "Framed", "Solid band", "River of your name"];
fonts.push("Cinzel", "Lora", "Raleway", "Poppins", "Cormorant Garamond", "Dancing Script", "Courier Prime", "Josefin Sans", "Atma", "Baloo Da 2", "Mina", "Bebas Neue", "Abril Fatface", "DM Serif Display", "Righteous", "Pacifico", "Great Vibes", "Tiro Bangla");
const NAME_FACE = 'Anton, "Noto Sans Bengali", sans-serif';
const nameFont = (px: number) => `900 ${px}px ${NAME_FACE}`;
function fitName(text: string, w: number, h: number) {
  const g = document.createElement("canvas").getContext("2d")!;
  g.font = nameFont(100);
  const m = g.measureText(text);
  const size = Math.min((w * 0.9 * 100) / Math.max(m.width, 1), h * 0.45);
  const k = size / 100;
  return { size, y: h * 0.44 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * k) / 2 };
}
const colorKeys = ["land", "water", "park", "road", "building", "ink"] as const;
const CREDIT = "© OpenStreetMap contributors, © OpenMapTiles, OpenFreeMap";
const coords = (lat: number, lng: number) =>
  `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? "E" : "W"}`;

const effects: [string, Partial<typeof noAdjust>][] = [["Original", {}], ["Vivid", { saturation: 45, contrast: 15 }], ["Faded", { saturation: -35, contrast: -20, brightness: 8 }], ["Vintage", { saturation: -25, warmth: 45 }], ["Cool", { warmth: -45 }], ["Dreamy", { hue: 30, brightness: 8 }], ["Deep", { contrast: 30, brightness: -12 }], ["Mono", { grayscale: true }], ["Negative", { invert: true }]];
const icons: Record<string, string> = {
  Place: "M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  Text: "M5 6V4h14v2M12 4v16M9 20h6", Theme: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",
  Layout: "M4 4h16v16H4zM4 10h16M10 10v10", Color: "M12 3a9 9 0 1 0 0 18c2 0 1-3 3-3h3c2 0 3-2 3-4 0-6-4-11-9-11zM8 9h.01M12 7h.01M16 9h.01",
  Layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5", Pins: "M9 3h6l-1 7 3 4H7l3-4zM12 14v7",
  Ideas: "M9 18h6M10 22h4M12 2a7 7 0 0 0-4 13v1h8v-1a7 7 0 0 0-4-13z",
  Settings: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4",
};
const fileParts = ["title", "subtitle", "theme", "date", "time", "custom"];

function Preview({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return <video src={url || undefined} controls autoPlay muted loop playsInline />;
}

function App() {
  const [saved] = useState<any>(() => { try { if (location.hash.startsWith("#d=")) return { ...JSON.parse(decodeURIComponent(location.hash.slice(3))), shared: true }; return { ...JSON.parse(localStorage.getItem("rekha-settings") ?? "{}"), ...JSON.parse(localStorage.getItem("rekha-draft") ?? "{}") }; } catch { return {}; } });
  const start = saved.place ?? { title: "Dhaka", subtitle: "Bangladesh", lng: 90.3889, lat: 23.7639, zoom: 12 };
  const [lang, setLang] = useState<string>(() => { try { return localStorage.getItem("rekha-lang") ?? "en"; } catch { return "en"; } });
  const tr = translate(lang);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" || lang === "ur" ? "rtl" : "ltr";
    try { localStorage.setItem("rekha-lang", lang); } catch { /* storage blocked */ }
  }, [lang]);
  const [ask, setAsk] = useState<boolean>(() => { try { return localStorage.getItem("rekha-welcome") !== "off"; } catch { return true; } });
  const [soon, setSoon] = useState(false);
  const privacy = useRef<HTMLDialogElement>(null);
  const welcome = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (ask && !saved.shared && !location.hash.startsWith("#friends=")) welcome.current?.showModal(); }, []);
  useEffect(() => { try { localStorage.setItem("rekha-welcome", ask ? "on" : "off"); } catch { /* storage blocked */ } }, [ask]);
  const [names, setNames] = useState<string[]>(saved.names ?? ["title", "theme", "date"]);
  const [custom, setCustom] = useState<string>(saved.custom ?? "rekha");
  const [unit, setUnit] = useState<string>(saved.unit ?? "cm");
  const [bold, setBold] = useState<boolean>(saved.bold ?? true);
  const [italic, setItalic] = useState<boolean>(saved.italic ?? false);
  const [subScale, setSubScale] = useState<number>(saved.subScale ?? 1);
  const [textColor, setTextColor] = useState<string>(saved.textColor ?? "");
  const [vignette, setVignette] = useState<boolean>(saved.vignette ?? false);
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const backBox = useRef<HTMLDivElement>(null);
  const back = useRef<maplibregl.Map | null>(null);
  const [base, setTheme] = useState(saved.colors ?? themes.find((x) => x.name === saved.theme) ?? themes[0]);
  const [adj, setAdj] = useState<typeof noAdjust>(saved.adj ?? noAdjust);
  const theme = useMemo(() => adjust(base, adj), [base, adj]);
  const [caps, setCaps] = useState<boolean>(saved.caps ?? true);
  const [spacing, setSpacing] = useState<number>(saved.spacing ?? 0.2);
  const [scale, setScale] = useState<number>(saved.scale ?? 1);
  const [parts, setParts] = useState<{ subtitle: boolean; divider: boolean; coordinates: boolean }>(saved.parts ?? { subtitle: true, divider: true, coordinates: true });
  const [locked, setLocked] = useState(() => window.matchMedia("(max-width: 800px)").matches);
  const home = useRef<[number, number]>([start.lng, start.lat]);
  const [font, setFont] = useState<string>(saved.font ?? fonts[0]);
  const [size, setSize] = useState(saved.size === "Custom" && saved.dims ? { name: "Custom", ...(saved.dims as { w: number; h: number }) } : sizes.find((x) => x.name === saved.size) ?? sizes[0]);
  const [cw, setCw] = useState("30");
  const [ch, setCh] = useState("40");
  const [cu, setCu] = useState("cm");
  const [sizeNote, setSizeNote] = useState("");
  function applySize(e: FormEvent) {
    e.preventDefault();
    const k = cu === "cm" ? 300 / 2.54 : cu === "in" ? 300 : 1;
    const w = Math.round(+cw * k), h = Math.round(+ch * k);
    if (!(w >= 500 && h >= 500 && w <= 8000 && h <= 8000 && w / h <= 4 && h / w <= 4))
      return setSizeNote(`That is ${w || 0} × ${h || 0} px. Each side must be 500–8000 px, and no side more than 4× the other.`);
    setSize({ name: "Custom", w, h });
    setSizeNote(`Using ${w} × ${h} px.`);
  }
  const [show, setShow] = useState<typeof allLayers>(saved.show ?? allLayers);
  const [roads, setRoads] = useState<number>(saved.roads ?? 1);
  const [zoom, setZoom] = useState<number>(start.zoom);
  const [bd, setBd] = useState<boolean>(saved.bd ?? false);
  const [bangla, setBangla] = useState<boolean>(saved.bangla ?? true);
  const [district, setDistrict] = useState<string>(saved.district ?? "Dhaka");
  const [pins, setPins] = useState<{ id: number; lng: number; lat: number; label: string }[]>(saved.pins ?? []);
  const [adding, setAdding] = useState(false);
  const addingRef = useRef(false);
  addingRef.current = adding;
  const [join, setJoin] = useState<boolean>(saved.join ?? false);
  const [note, setNote] = useState<string>(saved.note ?? "");
  const [tab, setTab] = useState("");
  const [layout, setLayout] = useState<string>(saved.layout ?? layouts[0]);
  const [mode, setMode] = useState(() => { try { return localStorage.getItem("rekha-ui") ?? "system"; } catch { return "system"; } });
  const about = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    document.documentElement.dataset.ui = mode;
    try { localStorage.setItem("rekha-ui", mode); } catch { /* storage blocked */ }
  }, [mode]);
  const [star, setStar] = useState<boolean>(saved.star ?? false);
  const [link, setLink] = useState<string>(saved.link ?? "");
  const [qr, setQr] = useState("");
  const [first, setFirst] = useState("");
  const [wall, setWall] = useState("");
  const wallBox = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let live = true;
    if (!link.trim()) setQr("");
    else import("qrcode").then((m) => m.default.toDataURL(link.trim(), { margin: 1, width: 600 })).then((u) => { if (live) setQr(u); }, () => { if (live) setQr(""); });
    return () => { live = false; };
  }, [link]);
  const shown = star && pins.length > 1
    ? pins.map((p, i) => {
        if (!i) return p;
        const h = pins[0], r = Math.PI / 180;
        const x = Math.sin(((p.lat - h.lat) * r) / 2) ** 2 + Math.cos(h.lat * r) * Math.cos(p.lat * r) * Math.sin(((p.lng - h.lng) * r) / 2) ** 2;
        return { ...p, label: `${p.label} ${Math.round(12742 * Math.asin(Math.sqrt(x)))} km`.trim() };
      })
    : pins;
  const lines = star ? pins.slice(1).flatMap((p) => [[pins[0].lng, pins[0].lat], [p.lng, p.lat], [pins[0].lng, pins[0].lat]]) : join ? pins.map((p) => [p.lng, p.lat]) : [];
  const river = !show.major && !show.minor;
  async function share() {
    const data = { ...JSON.parse(design), place: spot };
    const url = `${location.origin}${location.pathname}#d=${encodeURIComponent(JSON.stringify(data))}`;
    try { await navigator.clipboard.writeText(url); setStatus("Link copied."); } catch { setStatus(url); }
  }
  const occasions = [
    ["Wedding", "Blush", "Where forever began", "Great Vibes"],
    ["Birthday", "Pastel Dream", "Where your story started", "Pacifico"],
    ["Graduation", "Old Navy", "Where we earned it", "Cinzel"],
    ["Pohela Boishakh", "Coral", "শুভ নববর্ষ", "Galada"],
  ];
  const [mapError, setMapError] = useState("");
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState<string>(start.title);
  const [subtitle, setSubtitle] = useState<string>(start.subtitle);
  const [center, setCenter] = useState({ lat: start.lat as number, lng: start.lng as number });
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const design = JSON.stringify({ colors: base, size: size.name, dims: { w: size.w, h: size.h }, font, layout, note, pins, join, star, link, show, title, subtitle, adj, caps, spacing, scale, parts, bold, italic, subScale, textColor, vignette, roads, bd, bangla, district });
  const history = useRef({ now: design, past: [] as string[], future: [] as string[] });
  const [, redraw] = useState(0);
  useEffect(() => {
    const wait = setTimeout(() => {
      const h = history.current;
      if (design === h.now) return;
      h.past = [...h.past.slice(-49), h.now];
      h.now = design;
      h.future = [];
      redraw((n) => n + 1);
    }, 400);
    return () => clearTimeout(wait);
  }, [design]);
  function step(back: boolean) {
    const h = history.current;
    const next = (back ? h.past : h.future).pop();
    if (!next) return;
    (back ? h.future : h.past).push(h.now);
    h.now = next;
    const d = JSON.parse(next);
    setTheme(d.colors); setSize({ name: d.size, ...d.dims }); setFont(d.font); setLayout(d.layout); setNote(d.note); setPins(d.pins);
    setJoin(d.join); setStar(d.star); setLink(d.link); setShow(d.show); setTitle(d.title); setSubtitle(d.subtitle); setAdj(d.adj);
    setCaps(d.caps); setSpacing(d.spacing); setScale(d.scale); setParts(d.parts); setBold(d.bold); setItalic(d.italic);
    setSubScale(d.subScale); setTextColor(d.textColor); setVignette(d.vignette); setRoads(d.roads); setBd(d.bd); setBangla(d.bangla); setDistrict(d.district);
    redraw((n) => n + 1);
  }
  const spot = { title, subtitle, lng: center.lng, lat: center.lat, zoom };
  const fresh = useRef(false);
  useEffect(() => {
    if (saved.shared || fresh.current) return;
    try { localStorage.setItem("rekha-draft", JSON.stringify({ ...JSON.parse(design), place: spot })); } catch { /* storage blocked */ }
  }, [design, center, zoom]);
  function startFresh() {
    fresh.current = true;
    try { localStorage.removeItem("rekha-draft"); } catch { /* storage blocked */ }
    location.href = location.pathname;
  }
  useEffect(() => {
    const m = new maplibregl.Map({
      container: box.current!, style: mapStyle(themes[0], allLayers, 1), center: [start.lng, start.lat], zoom: start.zoom,
      attributionControl: false, maxCanvasSize: [8192, 8192],
      canvasContextAttributes: { preserveDrawingBuffer: true },
    });
    m.on("moveend", () => { setCenter(m.getCenter().wrap()); setZoom(m.getZoom()); });
    m.on("click", (e) => {
      if (addingRef.current) setPins((p) => [...p, { id: Date.now(), lng: e.lngLat.lng, lat: e.lngLat.lat, label: "" }]);
    });
    map.current = m;
    m.on("error", (e) => setMapError(e.error?.message || "Unknown map error"));
    m.on("data", (e) => { if ("tile" in e && e.tile) setMapError(""); });
    const b = new maplibregl.Map({ container: backBox.current!, style: mapStyle(themes[0], allLayers, 1), center: [start.lng, start.lat], zoom: start.zoom, interactive: false, attributionControl: false, pixelRatio: 1 });
    back.current = b;
    const sync = () => {
      const p = box.current!.getBoundingClientRect(), s = backBox.current!.getBoundingClientRect();
      b.easeTo({ center: m.getCenter(), zoom: m.getZoom(), bearing: m.getBearing(), pitch: m.getPitch(), duration: 0,
        offset: [p.x + p.width / 2 - s.x - s.width / 2, p.y + p.height / 2 - s.y - s.height / 2] });
    };
    m.on("move", sync);
    const watch = new ResizeObserver(() => { b.resize(); sync(); });
    watch.observe(box.current!);
    watch.observe(backBox.current!);
    return () => { watch.disconnect(); b.remove(); m.remove(); };
  }, []);

  useEffect(() => { const style = mapStyle(theme, show, roads, lines); map.current?.setStyle(style); back.current?.setStyle(style); }, [theme, show, roads, pins, join, star]);

  useEffect(() => {
    const markers = shown.map((p) => {
      const el = document.createElement("div");
      el.className = "pin";
      el.style.background = theme.ink;
      el.style.borderColor = theme.land;
      const tag = document.createElement("span");
      tag.textContent = p.label;
      tag.style.color = theme.ink;
      tag.style.textShadow = `0 0 4px ${theme.land}, 0 0 4px ${theme.land}`;
      el.append(tag);
      return new maplibregl.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map.current!);
    });
    return () => markers.forEach((x) => x.remove());
  }, [pins, theme, star]);

  function pick(en: string, useBn = bangla) {
    const d = districts.find((x) => x.en === en)!;
    setDistrict(en);
    setTitle(useBn ? d.bn : d.en);
    setSubtitle(useBn ? "বাংলাদেশ" : "Bangladesh");
    home.current = [d.lng, d.lat];
    map.current!.jumpTo({ center: home.current, zoom: 12 });
  }
  const place = bd && bangla
    ? bnDigits(coords(center.lat, center.lng)).replace("N", "উ").replace("S", "দ").replace("E", "পূ").replace("W", "প")
    : coords(center.lat, center.lng);

  function fileName(now = new Date(), two = (n: number) => String(n).padStart(2, "0")) {
    const value: Record<string, string> = { title, subtitle, theme: theme.name, custom, date: `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`, time: two(now.getHours()) + two(now.getMinutes()) };
    return names.map((n) => value[n]).filter(Boolean).join("_").replace(/[\\/:*?"<>|\s]+/g, "-") || "rekha";
  }
  function save() {
    const c = map.current!.getCenter().wrap();
    try {
      localStorage.setItem("rekha-settings", JSON.stringify({ theme: base.name, size: size.name, dims: { w: size.w, h: size.h }, font, ask, names, custom, unit, place: { title, subtitle, lng: c.lng, lat: c.lat, zoom: map.current!.getZoom() } }));
      setStatus("Settings saved on this device.");
    } catch { setStatus("This browser blocked saving."); }
  }

  function locate(done?: () => void) {
    if (!navigator.geolocation) return setStatus("This browser can’t share your location.");
    setStatus("Finding you…");
    navigator.geolocation.getCurrentPosition(async ({ coords: c }) => {
      home.current = [c.longitude, c.latitude];
      map.current!.jumpTo({ center: home.current, zoom: 13 });
      done?.();
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=${lang}&lat=${c.latitude}&lon=${c.longitude}`);
        const hit = await res.json();
        setTitle(hit.name || hit.address?.city || "My place");
        setSubtitle(hit.address?.country ?? "");
        setQuery(hit.display_name ?? "");
        setStatus("");
      } catch { setStatus("Moved the map, but couldn’t find the place name."); }
    }, () => setStatus("Location was blocked or unavailable. Search by name instead."));
  }

  async function search(e: FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setStatus("Searching…");
    try {
      const hit = await geocode(query, bd && bangla ? "bn" : "en", bd);
      if (!hit) return setStatus("No place found. Try adding the country name.");
      home.current = [+hit.lon, +hit.lat];
      map.current!.jumpTo({ center: home.current, zoom: 12 });
      setTitle(hit.name || query);
      setQuery(hit.display_name);
      keep(remember(places, { label: hit.display_name, hit }));
      setSubtitle(hit.address?.country ?? "");
      setStatus("");
      return true;
    } catch (err) {
      if ((err as Error).name !== "AbortError") setStatus((err as Error).message === "busy" ? "The search service is busy. Wait a moment and try again." : "Search failed. Check your connection and try again.");
    }
  }

  async function download(type: "png" | "pdf" | "wall" | "first" | "duo" | "share" | "video") {
    const m = map.current!;
    const cssW = box.current!.clientWidth, cssH = box.current!.clientHeight;
    const W = size.w, H = size.h;
    const oldRatio = m.getPixelRatio();
    setBusy(true);
    try {
      const idle = new Promise((done) => m.once("idle", done));
      m.setPixelRatio(W / cssW);
      m.triggerRepaint();
      await idle;
      await Promise.all([400, 700].map((n) => document.fonts.load(`${n} 100px "${font}"`, title + subtitle)));
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      const g = c.getContext("2d")!;
      g.drawImage(m.getCanvas(), 0, 0, W, H);
      const k = W / cssW;
      await document.fonts.load(`700 40px "${font}"`, pins.map((p) => p.label).join(""));
      for (const p of shown) {
        const at = m.project([p.lng, p.lat]);
        g.beginPath();
        g.arc(at.x * k, at.y * k, 7 * k, 0, Math.PI * 2);
        g.fillStyle = theme.ink; g.fill();
        g.lineWidth = 3 * k; g.strokeStyle = theme.land; g.stroke();
        g.font = `700 ${14 * k}px "${font}", "Noto Serif Bengali", serif`;
        g.textAlign = "center";
        g.lineWidth = 4 * k; g.strokeText(p.label, at.x * k, (at.y - 14) * k);
        g.fillText(p.label, at.x * k, (at.y - 14) * k);
      }
      const U = Math.min(W, H);
      const top = layout === "Top title", framed = layout === "Framed";
      const nameStyle = layout === "River of your name";
      if (nameStyle) {
        await document.fonts.load(nameFont(100), nameText);
        const cover = document.createElement("canvas");
        cover.width = W; cover.height = H;
        const q = cover.getContext("2d")!;
        q.fillStyle = theme.land;
        q.fillRect(0, 0, W, H);
        const f = fitName(nameText, W, H);
        q.font = nameFont(f.size);
        q.textAlign = "center";
        q.globalCompositeOperation = "destination-out";
        q.fillStyle = "#000";
        q.fillText(nameText, W / 2, f.y);
        q.globalCompositeOperation = "source-over";
        q.strokeStyle = textColor || theme.ink;
        q.lineWidth = W * 0.003;
        q.strokeText(nameText, W / 2, f.y);
        g.drawImage(cover, 0, 0);
      } else if (layout === "Solid band") {
        g.fillStyle = theme.land;
        g.fillRect(0, H - U * 0.3, W, U * 0.3);
      } else {
        const fade = g.createLinearGradient(0, H * (top ? 0.38 : 0.62), 0, H * (top ? 0.14 : 0.86));
        fade.addColorStop(0, theme.land + "00");
        fade.addColorStop(1, theme.land);
        g.fillStyle = fade;
        g.fillRect(0, top ? 0 : H * 0.62, W, H * 0.38);
      }
      if (framed) {
        g.strokeStyle = theme.land; g.lineWidth = U * 0.08; g.strokeRect(0, 0, W, H);
        g.strokeStyle = theme.ink; g.lineWidth = U * 0.004; g.strokeRect(U * 0.045, U * 0.045, W - U * 0.09, H - U * 0.09);
      }
      if (vignette) {
        const v = g.createRadialGradient(W / 2, H / 2, U * 0.35, W / 2, H / 2, Math.hypot(W, H) / 2);
        v.addColorStop(0, "#0000"); v.addColorStop(1, "#000a");
        g.fillStyle = v; g.fillRect(0, 0, W, H);
      }
      const Y = top ? U * 0.31 : framed ? H - U * 0.05 : H;
      g.fillStyle = textColor || theme.ink;
      g.textAlign = "center";
      const text = (s: string, size: number, y: number, weight = 400) => {
        g.font = `${italic ? "italic " : ""}${weight} ${U * size}px "${font}", "Noto Serif Bengali", serif`;
        g.fillText(s, W / 2, y, W * 0.9);
      };
      const up = (v: string) => (caps ? v.toUpperCase() : v);
      const gap = (v: string, em: number, size: number) => { g.letterSpacing = /[\u0980-\u09ff]/.test(v) ? "0px" : `${U * size * em}px`; };
      const lift = note ? U * 0.045 : 0;
      gap(title, spacing, 0.1 * scale);
      if (!nameStyle) text(up(title), 0.1 * scale, Y - U * 0.175 - lift, bold ? 700 : 400);
      g.letterSpacing = "0px";
      if (parts.divider) g.fillRect(W / 2 - U * 0.07, Y - U * 0.145 - lift, U * 0.14, U * 0.004);
      if (parts.subtitle) text(up(subtitle), 0.035 * subScale, Y - U * 0.1 - lift);
      if (note) text(note, 0.028, Y - U * 0.095);
      if (parts.coordinates) text(place, 0.024, Y - U * 0.055);
      const pad = U * (framed ? 0.065 : 0.02);
      g.font = `${U * 0.011}px system-ui, sans-serif`;
      g.textAlign = "left"; g.fillText("© 2026 Rekha · rekha-rv.vercel.app", pad, H - pad);
      g.textAlign = "right"; g.fillText(CREDIT, W - pad, H - pad);
      if (qr) {
        const img = new Image();
        img.src = qr;
        await img.decode();
        const q = Math.min(W, H) * 0.11;
        g.drawImage(img, W - q * 1.6, H - q * 1.8, q, q);
      }
      if (type === "first") { setFirst(c.toDataURL("image/png")); setStatus("First place saved. Now choose the second."); return; }
      if (type === "wall") { setWall(c.toDataURL("image/jpeg", 0.85)); wallBox.current!.showModal(); return; }
      if (type === "duo") {
        const img = new Image();
        img.src = first;
        await img.decode();
        const two = document.createElement("canvas");
        two.width = W * 2; two.height = H;
        const d = two.getContext("2d")!;
        d.drawImage(img, 0, 0, W, H);
        d.drawImage(c, W, 0);
        const out = await new Promise<Blob | null>((done) => two.toBlob(done, "image/png"));
        if (!out) throw new Error();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(out);
        a.download = "rekha-then-and-now.png";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        return;
      }
      if (type === "video") {
        setStatus("Recording 7 seconds. Keep this tab open.");
        setMedia(await recordReveal(c, reveal, theme.land));
        setStatus("Your video is ready.");
        return;
      }
      if (type === "share") {
        const png = await new Promise<Blob | null>((done) => c.toBlob(done, "image/png"));
        if (!png) throw new Error();
        setMedia(new File([png], "rekha-poster.png", { type: "image/png" }));
        setStatus("Your poster is ready.");
        return;
      }
      const now = new Date(), two = (n: number) => String(n).padStart(2, "0");
      const file = fileName(now, two);
      if (type === "pdf") {
        const mm = size.name === "A4 print" ? [210, 297] : size.name === "Custom" ? [W / 11.811, H / 11.811] : [210, (210 * H) / W];
        const { jsPDF } = await import("jspdf");
        const doc = new jsPDF({ unit: "mm", format: mm, orientation: mm[0] > mm[1] ? "l" : "p" });
        doc.addImage(c.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, mm[0], mm[1]);
        doc.save(`${file}.pdf`);
      } else {
        const blob = await new Promise<Blob | null>((done) => c.toBlob(done, "image/png"));
        if (!blob) throw new Error();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${file}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }
    } catch {
      setStatus("Export failed. Try again in a desktop browser.");
    } finally {
      m.setPixelRatio(oldRatio);
      setBusy(false);
    }
  }

  const nameText = caps ? title.toUpperCase() : title;
  const [, setFaceReady] = useState("");
  useEffect(() => {
    document.fonts.load(nameFont(100), nameText).then(() => setFaceReady(nameText), () => {});
  }, [nameText]);
  const nameH = (1000 * size.h) / size.w;
  const fit = fitName(nameText, 1000, nameH);

  const gallery = [
    { name: "Sylhet", lng: 91.869, lat: 24.895, theme: "Emerald City", layout: "Classic" },
    { name: "Cox’s Bazar", lng: 91.978, lat: 21.43, theme: "Florida Beach", layout: "Solid band" },
    { name: "Old Dhaka", lng: 90.407, lat: 23.709, theme: "Terracotta", layout: "Framed" },
    { name: "Chattogram", lng: 91.82, lat: 22.335, theme: "Midnight Blue", layout: "River of your name" },
    { name: "Paris", lng: 2.349, lat: 48.857, theme: "Japanese Ink", layout: "Classic" },
    { name: "Tokyo", lng: 139.76, lat: 35.681, theme: "Neon", layout: "Top title" },
  ];
  function openSample(x: (typeof gallery)[number]) {
    home.current = [x.lng, x.lat];
    map.current!.jumpTo({ center: home.current, zoom: 13 });
    setTheme(themes.find((t) => t.name === x.theme) ?? themes[0]);
    setAdj(noAdjust);
    setLayout(x.layout);
    setTitle(x.name);
    setSubtitle(x.name === "Paris" ? "France" : x.name === "Tokyo" ? "Japan" : "Bangladesh");
  }

  const dragFrom = useRef(0);
  const papers = [["A4", 8.27, 11.69], ["A3", 11.69, 16.54], ["A2", 16.54, 23.39]] as const;
  const dpi = (a: number, b: number) => Math.round(Math.min(Math.min(size.w, size.h) / a, Math.max(size.w, size.h) / b));

  const [studio, setStudio] = useState(() => location.hash.startsWith("#friends="));
  const [media, setMedia] = useState<File | null>(null);
  const [reveal, setReveal] = useState<Reveal>(reveals[0]);
  const [mine, setMine] = useState("Dhaka");
  function saveMedia(file: File) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function sendMedia(file: File) {
    if (!navigator.canShare?.({ files: [file] })) {
      saveMedia(file);
      return setStatus("This browser can’t share files, so it was downloaded.");
    }
    try { await navigator.share({ files: [file], text: "Where’s yours? https://rekha-rv.vercel.app" }); } catch { /* closed by the person */ }
  }
  function challenge() {
    setBd(true);
    pick(mine, true);
    setBangla(true);
    setFont("Noto Serif Bengali");
    setTheme(themes.find((t) => t.name === "Cream") ?? themes[0]);
    setAdj(noAdjust);
    setLayout("River of your name");
    setSize(sizes.find((x) => x.name === "Story 9:16") ?? sizes[0]);
  }

  const [places, setPlaces] = useState(loadPlaces);
  function keep(next: typeof places) {
    setPlaces(next);
    try { localStorage.setItem("rekha-places", JSON.stringify(next)); } catch { /* storage blocked */ }
  }
  function openPlace(label: string, hit: Hit) {
    home.current = [+hit.lon, +hit.lat];
    map.current!.jumpTo({ center: home.current, zoom: 12 });
    setTitle(hit.name || label);
    setSubtitle(hit.address?.country ?? "");
    setQuery(label);
  }
  const issues = checkDesign({ ink: textColor || theme.ink, land: theme.land, road: theme.road, title, note, width: size.w, height: size.h, zoom, minor: show.minor, qr: !!link.trim(), pins });
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      const typing = (e.target as HTMLElement).matches("input:not([type=range]):not([type=checkbox]), textarea");
      if (key === "s") { e.preventDefault(); save(); }
      else if (key === "z" && !typing) { e.preventDefault(); step(!e.shiftKey); }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });

  const searchBar = (
    <form onSubmit={search} className="search">
          <input aria-label="City or place" placeholder="City or place" value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>×</button>}
          <button aria-label={tr("Search")} title={tr("Search")}><svg viewBox="0 0 24 24"><path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5" /></svg></button>
          <button type="button" aria-label="Use my location" title="Use my location" onClick={() => locate()}><svg viewBox="0 0 24 24"><path d="M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 2v4M12 18v4M2 12h4M18 12h4M12 12h.01" /></svg></button>
          <button type="button" aria-label="Pin the map center" title="Pin the map center" onClick={() => { const c = map.current!.getCenter(); setPins([...pins, { id: Date.now(), lng: c.lng, lat: c.lat, label: "" }]); setTab("Pins"); }}><svg viewBox="0 0 24 24"><path d={icons.Place} /></svg></button>
        </form>
  );

  return (
    <main style={{ ["--tint" as string]: theme.water }}>
      <header>
        <div className="brand"><svg className="mark" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" /><path d="M14 8c4 18 30 14 26 30S20 46 30 58M40 6c-2 12 14 16 18 24M6 34c10-2 18 2 20 10" /></svg><h1>Rekha <span lang="bn">রেখা</span></h1><p className="motto">Where the roads remember you</p></div>
        <div className="actions">
          <span className="lang"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18" /></svg><select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)}>{languages.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></span>
          <span className="ui"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v18M12 7l6-1M12 12h9M12 17l6 1" /></svg><select aria-label="Website appearance" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
          </select></span>
          <button onClick={() => about.current!.showModal()} className="iconic" aria-label={tr("About")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5h.01" /></svg><span>{tr("About")}</span></button>
          {links.donate ? <a className="btn primary" href={links.donate} target="_blank" rel="noreferrer" aria-label={tr("Donate")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z" /></svg><span>{tr("Donate")}</span></a> : <button onClick={() => setSoon(!soon)} aria-live="polite" className="iconic" aria-label={tr("Donate")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z" /></svg><span>{soon ? "Soon" : tr("Donate")}</span></button>}
        </div>
      </header>
      <div className="msearch">{searchBar}<p role="status">{status}</p></div>
      <nav aria-label="Editor sections">
          {["Place", "Text", "Theme", "Layout", "Color", "Layers", "Pins", "Ideas", "Settings"].map((x) => (
            <button key={x} aria-current={tab === x} onClick={() => setTab(tab === x ? "" : x)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[x]} /></svg>{tr(x)}</button>
          ))}
        </nav>
      <section className="panel" hidden={!tab}>
        <button className="grab" aria-label="Close panel" onClick={() => setTab("")}
          onTouchStart={(e) => { dragFrom.current = e.touches[0].clientY; }}
          onTouchEnd={(e) => { if (e.changedTouches[0].clientY - dragFrom.current > 40) setTab(""); }} />
        
        <div className="tab" hidden={tab !== "Place"}>
        <div className="themes">
          <button aria-pressed={!bd} onClick={() => { setBd(false); setTitle("Dhaka"); setSubtitle("Bangladesh"); setFont(fonts[0]); setTheme(themes[0]); }}>Global</button>
          <button aria-pressed={bd} onClick={() => { setBd(true); setFont("Noto Serif Bengali"); setTheme(riverThemes[0]); pick(district); }}>Bangladesh</button>
        </div>
        {bd && (<>
          <label>District<select value={district} onChange={(e) => pick(e.target.value)}>{districts.map((d) => <option key={d.en} value={d.en}>{d.en} ({d.bn})</option>)}</select></label>
          <label className="check"><input type="checkbox" checked={bangla} onChange={() => { setBangla(!bangla); pick(district, !bangla); }} />Bangla poster text</label>
        </>)}
        {searchBar}
        <p role="status">{status}</p>
          {places.length > 0 && <h2>Recent and favorite places</h2>}
        {places.map((p) => (
          <div key={p.label} className="row place">
            <button onClick={() => openPlace(p.label, p.hit)}>{p.label}</button>
            <button aria-label={`Favorite ${p.label}`} aria-pressed={!!p.fav} onClick={() => keep(places.map((x) => (x === p ? { ...x, fav: !x.fav } : x)))}>{p.fav ? "★" : "☆"}</button>
          </div>
        ))}
        <h2>Gallery</h2>
        <div className="themes">{gallery.map((x) => <button key={x.name} onClick={() => openSample(x)}>{x.name}<br /><small>{x.theme}</small></button>)}</div>
        </div>
        <div className="tab" hidden={tab !== "Text"}>
        <h2>Poster text</h2>
        <label className="check"><input type="checkbox" checked={bold} onChange={() => setBold(!bold)} />Bold title</label>
        <label className="check"><input type="checkbox" checked={italic} onChange={() => setItalic(!italic)} />Italic title</label>
        <label>Subtitle size<input type="range" min={0.6} max={1.6} step={0.05} value={subScale} onChange={(e) => setSubScale(+e.target.value)} /></label>
        <label>Text color<input type="color" value={textColor || theme.ink} onChange={(e) => setTextColor(e.target.value)} /></label>
        <button onClick={() => setTextColor("")}>Use theme text color</button>
        <label className="check"><input type="checkbox" checked={caps} onChange={() => setCaps(!caps)} />Capital letters</label>
        <label>Title size<input type="range" min={0.6} max={1.4} step={0.05} value={scale} onChange={(e) => setScale(+e.target.value)} /></label>
        <label>Letter spacing<input type="range" min={0} max={0.6} step={0.02} value={spacing} onChange={(e) => setSpacing(+e.target.value)} /></label>
        {(Object.keys(parts) as (keyof typeof parts)[]).map((k) => (
          <label key={k} className="check"><input type="checkbox" checked={parts[k]} onChange={() => setParts({ ...parts, [k]: !parts[k] })} />Show {k}</label>
        ))}
        <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label>Subtitle<input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} /></label>
        <label>Font<select value={font} onChange={(e) => setFont(e.target.value)}>{fonts.map((f) => <option key={f}>{f}</option>)}</select></label>
        </div>
        <div className="tab" hidden={tab !== "Theme"}>
        <h2>Theme</h2>
        <div className="themes cards">
          {(bd ? [...riverThemes, ...themes] : themes).map((t) => (
            <button key={t.name} aria-pressed={t.name === theme.name} onClick={() => setTheme(t)}>
              <span className="sw">{[t.land, t.water, t.park, t.building, t.road].map((c, n) => <b key={n} style={{ background: c }} />)}</span>{t.name}
            </button>
          ))}
        </div>
        </div>
        <div className="tab" hidden={tab !== "Color"}>
        <h2>Color effects</h2>
        <div className="themes">{effects.map(([n, v]) => <button key={n} onClick={() => setAdj({ ...noAdjust, ...v })}>{n}</button>)}</div>
        <label className="check"><input type="checkbox" checked={vignette} onChange={() => setVignette(!vignette)} />Vignette</label>
        <h2>Adjust colors</h2>
        {(["brightness", "contrast", "saturation", "hue", "warmth"] as const).map((k) => (
          <label key={k}>{k}: {adj[k]}<input type="range" min={k === "hue" ? -180 : -100} max={k === "hue" ? 180 : 100} value={adj[k]} onChange={(e) => setAdj({ ...adj, [k]: +e.target.value })} /></label>
        ))}
        {(["invert", "grayscale"] as const).map((k) => (
          <label key={k} className="check"><input type="checkbox" checked={adj[k]} onChange={() => setAdj({ ...adj, [k]: !adj[k] })} />{k}</label>
        ))}
        <button onClick={() => setAdj(noAdjust)}>Reset adjustments</button>
        <h2>Single colors</h2>
        <div className="colors">
          {colorKeys.map((k) => (
            <label key={k}><input type="color" value={base[k]} onChange={(e) => setTheme({ ...base, name: "Custom", [k]: e.target.value })} />{k}</label>
          ))}
        </div>
        </div>
        <div className="tab" hidden={tab !== "Layers"}>
        <h2>Map layers</h2>
        <label>Zoom<input type="range" min={3} max={16} step={0.1} value={zoom} onChange={(e) => map.current?.jumpTo({ zoom: +e.target.value })} /></label>
        <label>Road thickness<input type="range" min={0.4} max={2.5} step={0.1} value={roads} onChange={(e) => setRoads(+e.target.value)} /></label>
        <div className="themes">
          {(Object.keys(show) as (keyof typeof show)[]).map((k) => (
            <label key={k} className="check"><input type="checkbox" checked={show[k]} onChange={() => setShow({ ...show, [k]: !show[k] })} />{k === "minor" ? "small roads" : k}</label>
          ))}
        </div>
        </div>
        <div className="tab" hidden={tab !== "Pins"}>
        <label className="check"><input type="checkbox" checked={adding} onChange={() => setAdding(!adding)} />Click the map to add a pin</label>
        {pins.map((p, i) => (
          <div key={p.id} className="row">
            <input aria-label={`Label for pin ${i + 1}`} placeholder="Where we met" value={p.label} onChange={(e) => setPins(pins.map((x) => (x.id === p.id ? { ...x, label: e.target.value } : x)))} />
            <button onClick={() => setPins(pins.filter((x) => x.id !== p.id))}>Remove</button>
          </div>
        ))}
        <label className="check"><input type="checkbox" checked={join} onChange={() => setJoin(!join)} />Join pins with a line</label>
        <label>Message<input maxLength={60} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        </div>
        <div className="tab" hidden={tab !== "Layout"}>
        <h2>Poster style</h2>
        <div className="themes">{layouts.map((x) => <button key={x} aria-pressed={layout === x} onClick={() => setLayout(x)}>{x}</button>)}</div>
        <h2>Size</h2>
        <div className="themes">{sizes.map((x) => <button key={x.name} aria-pressed={size.name === x.name} onClick={() => setSize(x)}>{x.name}<br /><small>{x.w} × {x.h}</small></button>)}</div>
        <h2>Design checks: {issues.length ? `${issues.length} to review` : "all clear"}</h2>
        <ul className="print">{issues.map((x) => <li key={x}>{x}</li>)}</ul>
        <h2>Print guide</h2>
        <ul className="print">
          {papers.map(([name, a, b]) => { const d = dpi(a, b); return <li key={name}>{name}: {d} DPI, {d >= 250 ? "sharp" : d >= 150 ? "good" : "may look soft"}</li>; })}
        </ul>
        <small>Ask the print shop for matte paper, 200 gsm or heavier. Choose “fit”, not “fill”, so nothing is cropped.</small>
        <h2>Custom size</h2>
        <form onSubmit={applySize} className="custom">
          <label>Width<input type="number" step="any" min="0" value={cw} onChange={(e) => setCw(e.target.value)} /></label>
          <label>Height<input type="number" step="any" min="0" value={ch} onChange={(e) => setCh(e.target.value)} /></label>
          <label>Unit<select value={cu} onChange={(e) => setCu(e.target.value)}><option value="cm">cm</option><option value="in">in</option><option value="px">px</option></select></label>
          <button className="primary">Apply size</button>
        </form>
        <small role="status">{sizeNote}</small>
        </div>
        <div className="tab" hidden={tab !== "Ideas"}>
        <button className="primary" onClick={() => setStudio(true)}>🎬 Open cinematic studio</button>
        <h2>My district</h2>
        <label>Home district<select value={mine} onChange={(e) => setMine(e.target.value)}>{districts.map((d) => <option key={d.en} value={d.en}>{d.en} ({d.bn})</option>)}</select></label>
        <button className="primary" onClick={challenge}>Make my district poster</button>
        <h2>Share</h2>
        <button onClick={() => download("share")} disabled={busy}>Prepare poster to share</button>
        <h2>Video</h2>
        <label>Animation<select value={reveal} onChange={(e) => setReveal(e.target.value as Reveal)}>{reveals.map((r) => <option key={r}>{r}</option>)}</select></label>
        <button onClick={() => download("video")} disabled={busy}>{busy ? "Working…" : "Create video"}</button>
        {media && (<div className="ready">
          {media.type.startsWith("video") && <Preview file={media} />}
          <button className="primary" onClick={() => sendMedia(media)}>Share {media.type.startsWith("video") ? "video" : "poster"}</button>
          <button onClick={() => saveMedia(media)}>Download</button>
        </div>)}
        <p role="status">{status}</p>
        <h2>River mode</h2>
        <button aria-pressed={river} onClick={() => setShow(river ? allLayers : { ...show, major: false, minor: false, paths: false, rail: false, airport: false, building: false, water: true })}>{river ? "Show roads again" : "Draw only water"}</button>
        <h2>Occasions</h2>
        <div className="themes">{occasions.map(([n, t, text, face]) => <button key={n} onClick={() => { setTheme(themes.find((x) => x.name === t) ?? themes[0]); setNote(text); setFont(face); setLayout("Framed"); }}>{n}</button>)}</div>
        <h2>Home star</h2>
        <label className="check"><input type="checkbox" checked={star} onChange={() => setStar(!star)} />Lines and distances from pin 1</label>
        <h2>Then and now</h2>
        <button onClick={() => download("first")} disabled={busy}>{first ? "Replace first place" : "Save this as first place"}</button>
        <button onClick={() => download("duo")} disabled={busy || !first}>Download side by side</button>
        <h2>Sound of the poster</h2>
        <label>Song or voice note link<input type="url" maxLength={300} placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} /></label>
        <h2>Preview and share</h2>
        <button onClick={() => download("wall")} disabled={busy}>See it on a wall</button>
        <button onClick={share}>Copy share link</button>
        <p role="status">{status}</p>
        </div>
        <div className="tab" hidden={tab !== "Settings"}>
        <h2>{tr("Settings")}</h2>
        <label>Language<select value={lang} onChange={(e) => setLang(e.target.value)}>{languages.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label>
        <label className="check"><input type="checkbox" checked={ask} onChange={() => setAsk(!ask)} />Ask for a place when the app opens</label>
        <h2>File name</h2>
        <div className="themes">{fileParts.map((n) => <button key={n} aria-pressed={names.includes(n)} onClick={() => setNames(names.includes(n) ? names.filter((x) => x !== n) : [...names, n])}>{n}</button>)}</div>
        <label>Custom text<input value={custom} onChange={(e) => setCustom(e.target.value)} /></label>
        <small>{fileName()}.png</small>
        <label>Unit<select value={unit} onChange={(e) => setUnit(e.target.value)}><option value="cm">Centimeters</option><option value="in">Inches</option></select></label>
        <label>App theme<select value={mode} onChange={(e) => setMode(e.target.value)}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
        <small>Saving keeps the current theme, size, font and map view as your defaults.</small>
        <button className="primary" onClick={save}>Save settings</button>
        <button onClick={() => { try { localStorage.removeItem("rekha-settings"); localStorage.removeItem("rekha-draft"); fresh.current = true; } catch { /* storage blocked */ } location.reload(); }}>Reset</button>
        <p role="status">{status}</p>
        </div>
      </section>
      <div className={locked ? "stage locked" : "stage"}>
        <div className="backdrop" aria-hidden="true"><div ref={backBox} /></div>
        <div className="summary">
          <h2>Current settings</h2>
          <dl>
            <div><dt>Location</dt><dd>{[title, subtitle].filter(Boolean).join(", ")}</dd></div>
            <div><dt>Theme</dt><dd>{theme.name}</dd></div>
            <div><dt>Layout</dt><dd>{size.name}, {layout}</dd></div>
            <div><dt>Poster size</dt><dd>{/Phone|Desktop|Instagram|Story/.test(size.name) ? `${size.w} × ${size.h} px` : `${(size.w / (unit === "cm" ? 118.11 : 300)).toFixed(1)} × ${(size.h / (unit === "cm" ? 118.11 : 300)).toFixed(1)} ${unit}`}</dd></div>
            <div><dt>Markers</dt><dd>{pins.length} {pins.length === 1 ? "marker" : "markers"}</dd></div>
            <div><dt>Coordinates</dt><dd>{center.lat.toFixed(4)}, {center.lng.toFixed(4)}</dd></div>
          </dl>
        </div><div className="poster" style={{ ["--r" as string]: size.w / size.h, aspectRatio: `${size.w} / ${size.h}`, width: `min(100%, calc((100vh - 210px) * ${size.w / size.h}))`, fontFamily: `"${font}", "Noto Serif Bengali", serif`, color: textColor || theme.ink, ["--land" as string]: theme.land }}>
        <div ref={box} className="map" />
        {vignette && <div className="vignette" />}
        {qr && <img className="qr" src={qr} alt="QR code for your link" />}
        {layout === "River of your name" && (
          <svg className="namefill" viewBox={`0 0 1000 ${nameH}`} role="img" aria-label={title}>
            <mask id="name-cut">
              <rect width="1000" height={nameH} fill="#fff" />
              <text x="500" y={fit.y} textAnchor="middle" fontSize={fit.size} fontWeight="900" fontFamily={NAME_FACE} fill="#000">{nameText}</text>
            </mask>
            <rect width="1000" height={nameH} fill={theme.land} mask="url(#name-cut)" />
            <text x="500" y={fit.y} textAnchor="middle" fontSize={fit.size} fontWeight="900" fontFamily={NAME_FACE} fill="none" stroke={textColor || theme.ink} strokeWidth="3">{nameText}</text>
          </svg>
        )}
        <div className={`caption ${layout.split(" ")[0]}`}>
          <strong style={{ fontWeight: bold ? 700 : 400, fontStyle: italic ? "italic" : "normal", fontSize: `${10 * scale}cqmin`, letterSpacing: /[\u0980-\u09ff]/.test(title) ? 0 : `${spacing}em`, textTransform: caps ? "uppercase" : "none" }}>{title}</strong>{parts.divider && <hr />}{parts.subtitle && <span style={{ fontSize: `${4 * subScale}cqmin`, textTransform: caps ? "uppercase" : "none" }}>{subtitle}</span>}{note && <span className="note">{note}</span>}
          {parts.coordinates && <small>{place}</small>}
        </div>
        {layout === "Framed" && <div className="frame" />}
        <div className={`corners ${layout.split(" ")[0]}`}><span>© 2026 Rekha</span><span>{CREDIT}</span></div>
      </div>
        {mapError && (
          <div className="maperror" role="alert">
            <strong>The map didn’t load.</strong> Check your connection, VPN or ad blocker, then reload.
            <small>{mapError}</small>
            <button onClick={() => location.reload()}>Reload</button>
          </div>
        )}
        <div className="download">
          <button className="primary" onClick={() => download("png")} disabled={busy}>{busy ? "…" : <><span className="long">{tr("Download PNG")}</span><span className="short">↓ PNG</span></>}</button>
          <button onClick={() => download("pdf")} disabled={busy}>PDF</button>
        </div>
        <footer className="mfoot">
          <button onClick={() => about.current!.showModal()}>{tr("About")}</button>
          <button onClick={() => privacy.current!.showModal()}>Privacy</button>
          <span>© 2026 Rekha. All rights reserved.</span>
          <span>Map data {CREDIT}</span>
        </footer>
        <div className="tools">
          <button onClick={() => step(true)} disabled={!history.current.past.length}>↶ Undo</button>
          <button onClick={() => step(false)} disabled={!history.current.future.length}>↷ Redo</button>
          <button onClick={startFresh}>Start fresh</button>
          <button onClick={() => map.current!.jumpTo({ center: home.current, zoom: 12 })}>Recenter</button>
          <button aria-pressed={locked} onClick={() => setLocked(!locked)}>{locked ? "Unlock map" : "Lock map"}</button>
        </div>
      </div>
      <dialog ref={welcome} className="welcome">
        <svg className="mark" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" /><path d="M14 8c4 18 30 14 26 30S20 46 30 58M40 6c-2 12 14 16 18 24M6 34c10-2 18 2 20 10" /></svg>
        <h2>Rekha <span lang="bn">রেখা</span></h2>
        <p className="motto">Where the roads remember you</p>
        <form onSubmit={async (e) => { e.preventDefault(); if (!query.trim() || (await search(e))) welcome.current!.close(); }}>
          <strong>Choose a location</strong>
          <button type="button" onClick={() => welcome.current!.close()}>Continue with {title} →</button>
          <input aria-label="City or place" placeholder="Type a city or place" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="button" onClick={() => locate(() => welcome.current!.close())}>Get my location</button>
          <button className="primary">OK</button>
          <p role="status">{status}</p>
          <label className="check"><input type="checkbox" checked={!ask} onChange={() => setAsk(!ask)} />Don’t show again</label>
        </form>
      </dialog>
      <dialog ref={wallBox} className="wall">
        <div className="room">{wall && <img src={wall} alt="Your poster framed on a wall" />}<div className="sofa" /></div>
        <button onClick={() => wallBox.current!.close()}>Close</button>
      </dialog>
      <footer className="sitefoot">
        <span>© 2026 Rekha. All rights reserved.</span>
        <span>Made with ♥ in Bangladesh by <a href={links.portfolio} target="_blank" rel="noreferrer">MD. Ashanur Islam Rudro</a></span>
        <span className="right">
          <button onClick={() => about.current!.showModal()}>{tr("About")}</button>
          <button onClick={() => privacy.current!.showModal()}>Privacy</button>
          {links.github && <a href={links.github} target="_blank" rel="noreferrer">GitHub</a>}
          <span>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors</span>
        </span>
      </footer>
      <dialog ref={privacy}>
        <h2>Privacy</h2>
        <p>Rekha has no accounts. Your design and settings are saved in this browser on your device.</p>
        <p>Place searches and location lookups go to Nominatim, map tiles come from OpenFreeMap, and fonts come from Google Fonts. These services receive your IP address.</p>
        <p>Following real roads sends your stops to the OSRM demo server. A friends’ link contains each name and place. A share link contains your place, pins, message and any song link, so send it only to people you trust.</p>
        <button onClick={() => privacy.current!.close()}>Close</button>
      </dialog>
      {studio && <Studio theme={theme} onClose={() => setStudio(false)} />}
      <dialog ref={about}>
        <h2>About Rekha</h2>
        <p>Rekha (রেখা) turns any place into a map poster. Search a city or pick a district, style it, pin your memories and download it. Map data © OpenStreetMap contributors, with OpenMapTiles, OpenFreeMap, Nominatim and MapLibre.</p>
        <h2>About me</h2>
        <p>I’m MD. Ashanur Islam Rudro, the developer of Rekha. I’m also building RVTUNE, a music player app.</p>
        <div className="actions">
          <a className="btn" href={links.portfolio} target="_blank" rel="noreferrer">Portfolio</a>
          {links.github ? <a className="btn" href={links.github} target="_blank" rel="noreferrer">GitHub</a> : <button onClick={() => setSoon(!soon)}>{soon ? "Link coming soon" : "GitHub"}</button>}
          <button onClick={() => about.current!.close()}>Close</button>
        </div>
      </dialog>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
