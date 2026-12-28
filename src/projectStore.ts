import { cleanDesign, VERSION } from "./document";

export type Project = { id: string; name: string; updated: number; thumb: string; design: Record<string, any> };

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("rekha", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("projects", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("projects", mode);
      const request = work(tx.objectStore("projects"));
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

export const listProjects = async () => (await run<Project[]>("readonly", (s) => s.getAll())).sort((a, b) => b.updated - a.updated);
export const putProject = (p: Project) => run("readwrite", (s) => s.put(p));
export const removeProject = (id: string) => run("readwrite", (s) => s.delete(id));

export const toFile = (p: Project) => JSON.stringify({ app: "rekha", version: VERSION, name: p.name, design: p.design });

/** Reads a backup file. Throws if it isn't a Rekha project. */
export function fromFile(text: string) {
  const raw = JSON.parse(text);
  if (raw?.app !== "rekha" || !(raw.version <= VERSION)) throw new Error("not a project");
  return { name: String(raw.name || "Imported poster").slice(0, 60), design: cleanDesign(raw.design) };
}
