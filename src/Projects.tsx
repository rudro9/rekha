import { useEffect, useState } from "react";
import { fromFile, listProjects, putProject, removeProject, toFile, type Project } from "./projectStore";

type Snapshot = () => { design: Record<string, any>; thumb: string };

export function Projects({ snapshot, open, title }: { snapshot: Snapshot; open: (p: Project) => void; title: string }) {
  const [list, setList] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const [doomed, setDoomed] = useState("");
  const [current, setCurrent] = useState(() => { try { return localStorage.getItem("rekha-project") ?? ""; } catch { return ""; } });

  const refresh = () => listProjects().then(setList, () => setStatus("This browser blocked project storage."));
  useEffect(() => { void refresh(); }, []);

  const select = (id: string) => {
    setCurrent(id);
    try { localStorage.setItem("rekha-project", id); } catch { /* storage blocked */ }
  };
  async function store(p: Project, done: string) {
    try { await putProject(p); setStatus(done); await refresh(); return true; }
    catch { setStatus("Couldn’t save. Device storage may be full."); return false; }
  }
  async function saveNew() {
    const p = { id: crypto.randomUUID(), name: name.trim() || title || "My poster", updated: Date.now(), ...snapshot() };
    if (await store(p, `Saved “${p.name}”.`)) { select(p.id); setName(""); }
  }
  function download(p: Project) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([toFile(p)], { type: "application/json" }));
    a.download = `${p.name.replace(/[\\/:*?"<>|]+/g, "-")}.rekha.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function restore(file: File) {
    try {
      if (file.size > 1_000_000) throw new Error("too big");
      const found = fromFile(await file.text());
      await store({ id: crypto.randomUUID(), updated: Date.now(), thumb: "", ...found }, `Imported “${found.name}”.`);
    } catch { setStatus("That isn’t a Rekha project file."); }
  }

  return (
    <>
      <h2>My projects</h2>
      <label>Name<input maxLength={60} placeholder={title} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <button className="primary" onClick={saveNew}>Save as new project</button>
      <p role="status">{status}</p>
      {!list.length && <small>No saved projects yet. They stay in this browser only.</small>}
      {list.map((p) => (
        <article key={p.id} className="project" aria-current={p.id === current}>
          {p.thumb && <img src={p.thumb} alt="" />}
          <input aria-label="Project name" defaultValue={p.name} maxLength={60} onBlur={(e) => { const n = e.target.value.trim(); if (n && n !== p.name) void store({ ...p, name: n }, "Renamed."); }} />
          <small>{new Date(p.updated).toLocaleString()}{p.id === current ? " · open now" : ""}</small>
          <div className="chips">
            <button onClick={() => { select(p.id); open(p); }}>Open</button>
            {p.id === current && <button onClick={() => store({ ...p, updated: Date.now(), ...snapshot() }, "Changes saved.")}>Save changes</button>}
            <button onClick={() => store({ ...p, id: crypto.randomUUID(), name: `${p.name} copy`, updated: Date.now() }, "Duplicated.")}>Duplicate</button>
            <button onClick={() => download(p)}>Back up</button>
            <button onClick={async () => { if (doomed !== p.id) return setDoomed(p.id); await removeProject(p.id).catch(() => setStatus("Couldn’t delete.")); await refresh(); }}>{doomed === p.id ? "Tap again to delete" : "Delete"}</button>
          </div>
        </article>
      ))}
      <label>Import a backup<input type="file" accept=".json,application/json" onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = ""; }} /></label>
    </>
  );
}
