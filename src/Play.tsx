import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { allLayers, mapStyle } from "./style";
import { themes } from "./themes";
import { districts } from "./districts";
import { cities, cityOfDay, dayNumber, directions, likeness, seasons } from "./puzzle";

type Place = { name: string; lng: number; lat: number };
const SITE = "https://rekha-rv.vercel.app";
const DB = import.meta.env.VITE_SUPABASE_URL as string | undefined, KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };
const roadsOnly = () => mapStyle(themes[0], { ...allLayers, building: false, park: false, forest: false, rail: false, airport: false }, 1);

export function invitedBy(): Place | null {
  try {
    if (!location.hash.startsWith("#pair=")) return null;
    const [name, lng, lat] = JSON.parse(decodeURIComponent(location.hash.slice(6)));
    return Number.isFinite(lng) && Number.isFinite(lat) && Math.abs(lat) <= 90 ? { name: String(name).slice(0, 40), lng, lat } : null;
  } catch { return null; }
}

function Guess() {
  const day = dayNumber(), [answer, lng, lat] = cityOfDay(day);
  const box = useRef<HTMLDivElement>(null);
  const [tries, setTries] = useState<string[]>(() => JSON.parse(read(`rekha-guess-${day}`) ?? "[]"));
  const [guess, setGuess] = useState("");
  const [note, setNote] = useState("");
  const won = tries.includes(answer), over = won || tries.length >= 4;
  useEffect(() => {
    const m = new maplibregl.Map({ container: box.current!, style: roadsOnly(), center: [lng, lat], zoom: 12.3, interactive: false, attributionControl: false });
    return () => m.remove();
  }, []);
  function submit() {
    const hit = cities.find((c) => c[0].toLowerCase() === guess.trim().toLowerCase());
    if (!hit || over) return setNote(hit ? "" : "Pick a city from the list.");
    const next = [...tries, hit[0]];
    setTries(next); setGuess(""); write(`rekha-guess-${day}`, JSON.stringify(next));
    const km = Math.round(111 * Math.hypot((hit[1] - lng) * Math.cos((lat * Math.PI) / 180), hit[2] - lat));
    setNote(hit[0] === answer ? "Correct!" : `Not ${hit[0]}. It’s roughly ${km} km away.`);
  }
  async function share() {
    const text = `Rekha Guess the city #${day} ${won ? tries.length : "X"}/4 ${tries.map((t) => (t === answer ? "🟩" : "🟥")).join("")}\n${SITE}`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setNote("Result copied."); } } catch { /* closed */ }
  }
  return (
    <>
      <div ref={box} className="puzzle" role="img" aria-label="Roads of a mystery city" />
      <small>© OpenStreetMap contributors</small>
      {over ? <><p>It was <strong>{answer}</strong>. A new city arrives tomorrow.</p><button className="primary" onClick={share}>Share my result</button></> : (
        <><label>Guess {tries.length + 1} of 4<input list="cities" value={guess} onChange={(e) => setGuess(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") submit(); }} /></label>
          <datalist id="cities">{cities.map((c) => <option key={c[0]} value={c[0]} />)}</datalist>
          <button onClick={submit}>Guess</button></>
      )}
      <p role="status">{note}</p>
    </>
  );
}

const twins = ["Paris", "Barcelona", "New York", "Tokyo", "Venice", "London", "Amsterdam", "Cairo"];

async function findTwin(here: [number, number], say: (s: string) => void) {
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:-9999px;top:0;width:512px;height:512px";
  document.body.append(box);
  const map = new maplibregl.Map({ container: box, style: roadsOnly(), center: here, zoom: 13, interactive: false, attributionControl: false });
  const measure = async (center: [number, number]) => {
    map.jumpTo({ center });
    await new Promise<void>((done) => { const t = setTimeout(done, 8000); map.once("idle", () => { clearTimeout(t); done(); }); map.triggerRepaint(); });
    return directions(map.querySourceFeatures("osm", { sourceLayer: "transportation" }).flatMap((f) => (f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.type === "MultiLineString" ? f.geometry.coordinates : [])));
  };
  try {
    const mine = await measure(here);
    if (!mine.some(Boolean)) throw new Error("No streets loaded here.");
    let best = { name: "", score: -1 };
    for (const name of twins) {
      say(`Comparing with ${name}…`);
      const c = cities.find((x) => x[0] === name)!;
      const score = likeness(mine, await measure([c[1], c[2]]));
      if (score > best.score) best = { name, score };
    }
    return best;
  } finally { map.remove(); box.remove(); }
}

type Props = { autoPlay: boolean; title: string; center: () => [number, number]; pair: (a: Place, b: Place) => void; season: (s: (typeof seasons)[number]) => void };

export function Play({ autoPlay, title, center, pair, season }: Props) {
  const [playing, setPlaying] = useState(autoPlay);
  const [twin, setTwin] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [district, setDistrict] = useState("Dhaka");
  const [board, setBoard] = useState<{ district: string; votes: number }[]>([]);
  const friend = invitedBy();
  const soon = seasons.map((s) => ({ ...s, days: Math.ceil((new Date(`${s.date}T23:59:59`).getTime() - Date.now()) / 864e5) - 1 })).filter((s) => s.days >= 0).slice(0, 2);
  const headers = { apikey: KEY ?? "", Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
  const load = () => fetch(`${DB}/rest/v1/district_votes?select=district,votes&order=votes.desc&limit=5`, { headers }).then((r) => (r.ok ? r.json() : [])).then(setBoard, () => {});
  useEffect(() => { if (DB && KEY) void load(); }, []);

  async function twinUp() {
    setBusy(true);
    try {
      const best = await findTwin(center(), setTwin);
      setTwin(`${title}’s street pattern is closest to ${best.name}: ${best.score}% alike. Just for fun.`);
    } catch (e) { setTwin((e as Error).message); }
    setBusy(false);
  }
  async function invite() {
    const [lng, lat] = center();
    const url = `${location.origin}/#pair=${encodeURIComponent(JSON.stringify([title, +lng.toFixed(3), +lat.toFixed(3)]))}`;
    try { await navigator.clipboard.writeText(url); setNote("Invite link copied. Send it to them."); } catch { setNote(url); }
  }
  async function vote() {
    const today = new Date().toDateString();
    if (read("rekha-voted") === today) return setNote("You’ve voted today. Come back tomorrow.");
    const res = await fetch(`${DB}/rest/v1/rpc/vote`, { method: "POST", headers, body: JSON.stringify({ d: district }) }).catch(() => null);
    if (!res?.ok) return setNote("Couldn’t send your vote. Try again.");
    write("rekha-voted", today); setNote(`Voted for ${district}.`); void load();
  }

  return (
    <>
      {friend && <><h2>{friend.name} invited you</h2><p>Move the map to your hometown, then press the button.</p>
        <button className="primary" onClick={() => { const [lng, lat] = center(); pair(friend, { name: title, lng, lat }); }}>Make our poster</button></>}
      <h2>Guess the city</h2>
      <button onClick={() => setPlaying(!playing)}>{playing ? "Hide puzzle" : "Play today’s puzzle"}</button>
      {playing && <Guess />}
      <h2>Two hometowns</h2>
      <button onClick={invite}>Invite someone from {title}</button>
      <h2>Street twin</h2>
      <button onClick={twinUp} disabled={busy}>{busy ? "Comparing…" : "Find this map’s twin"}</button>
      <p role="status">{twin}</p>
      <h2>Coming up</h2>
      {soon.map((s) => <button key={s.name} onClick={() => season(s)}>{s.name}: {s.days ? `in ${s.days} days` : "today"}</button>)}
      {DB && KEY && <><h2>District battle</h2>
        <select aria-label="District" value={district} onChange={(e) => setDistrict(e.target.value)}>{districts.map((d) => <option key={d.en} value={d.en}>{d.en} ({d.bn})</option>)}</select>
        <button onClick={vote}>Back my district</button>
        <ol>{board.map((b) => <li key={b.district}>{b.district}: {b.votes}</li>)}</ol></>}
      <p role="status">{note}</p>
    </>
  );
}
