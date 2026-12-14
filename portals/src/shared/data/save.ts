// Studio data (DATA.md): Save, two ways.
//  1. Into the repo folder (Chrome, Edge: the File System Access API). "Connect repo folder" asks for the checkout once
//     (readwrite); the handle is kept in this browser (IndexedDB) and permission is asked again each session. Save then
//     writes each changed table's file (data/<table>.json, data/clips/<id>.json) straight into it, through the same writer
//     as the tools (table.ts dataText), so the diff is just the changed values and the rev. If the file on disk is not the
//     one this page was built from (someone else saved, an agent applied a list), the changes are applied onto it only
//     where each one's `from` still matches; otherwise that table is left alone and the page says so.
//  2. Anywhere else (the live site, Safari, Firefox): Save makes a change list (changes.ts, `portals-data-changes`) to
//     copy or download and send; an agent applies it with tools/applyData.ts. No values are retyped.
// Either way the changes stop counting as unsaved (studio.markSaved) and stay applied until a build bundles the file.
import { studio } from "./studio";
import { dataRev, dataText, fileProblem, tableById, type DataFile } from "./table";
import { applyToFile, listText, makeList, type DataChange, type DataChangeList } from "./changes";
import { validate } from "./schema";

// ---- the folder handle, kept in IndexedDB (a handle can't go in localStorage)
const DB = "portals-studio";
const idb = () =>
  new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("handles");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
async function idbDo<V>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<V>): Promise<V> {
  const db = await idb();
  return new Promise<V>((ok, no) => {
    const tx = db.transaction("handles", mode);
    const q = fn(tx.objectStore("handles"));
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  });
}

type Dir = any; // FileSystemDirectoryHandle (not in every TS lib)
export type FolderState = "unsupported" | "none" | "ask" | "ready";
const subs = new Set<() => void>();
const emit = () => {
  for (const s of subs) s();
};
export const folder = {
  state: (typeof window !== "undefined" && "showDirectoryPicker" in window ? "none" : "unsupported") as FolderState,
  name: "",
  where: "", // the data folder inside it ("portals/data", "port/data", "data")
  handle: null as Dir,
  root: null as Dir, // the folder that holds data/
  subscribe(fn: () => void) {
    subs.add(fn);
    return () => void subs.delete(fn);
  },
  // On load: the folder connected before, if any (its permission is asked again on the first Save).
  async restore() {
    if (this.state === "unsupported") return;
    try {
      const h = await idbDo<Dir>("readonly", (s) => s.get("repo"));
      if (!h) return;
      this.handle = h;
      this.name = h.name;
      this.state = (await h.queryPermission({ mode: "readwrite" })) === "granted" ? "ready" : "ask";
      if (this.state === "ready") await this.find();
    } catch {
      /* no IndexedDB, or the handle is gone */
    }
    emit();
  },
  async connect() {
    const h: Dir = await (window as any).showDirectoryPicker({ id: "portals-repo", mode: "readwrite" });
    this.handle = h;
    this.name = h.name;
    this.state = "ready";
    const found = await this.find();
    if (!found) {
      this.state = "none";
      emit();
      throw new Error(`No data folder in "${h.name}": choose the repository's folder (it has portals/data), or portals/ itself`);
    }
    await idbDo("readwrite", (s) => s.put(h, "repo")).catch(() => undefined);
    emit();
  },
  async grant() {
    if (!this.handle) return false;
    const ok = (await this.handle.requestPermission({ mode: "readwrite" })) === "granted";
    this.state = ok ? "ready" : "ask";
    if (ok) await this.find();
    emit();
    return ok;
  },
  async forget() {
    this.handle = this.root = null;
    this.name = this.where = "";
    this.state = "none";
    await idbDo("readwrite", (s) => s.delete("repo")).catch(() => undefined);
    emit();
  },
  // The folder that holds data/: the repository (portals/data), a working copy (port/data), or portals/ itself.
  async find() {
    for (const sub of ["portals", "port", ""]) {
      try {
        const base: Dir = sub ? await this.handle.getDirectoryHandle(sub) : this.handle;
        const data: Dir = await base.getDirectoryHandle("data");
        await data.getFileHandle("mix.json");
        this.root = base;
        this.where = (sub ? sub + "/" : "") + "data";
        return true;
      } catch {
        /* not here */
      }
    }
    return false;
  }
};

// ---- what Save would write: each table with changes, and the changes in words
export type Why = (table: string, path: string, from: unknown, to: unknown) => string | undefined;
export function pendingChanges(why?: Why): Omit<DataChange, "id" | "op">[] {
  return studio.pending().map((d) => ({ table: d.table, path: d.path, from: d.from, to: d.to, why: why?.(d.table, d.path, d.from, d.to) }));
}
export function changeList(why?: Why, extra: { title?: string; why?: string } = {}): DataChangeList {
  const ch = pendingChanges(why);
  const base = Object.fromEntries([...new Set(ch.map((c) => c.table))].map((id) => [id, studio.baseRev(id)]));
  return makeList(ch, base, { by: studio.page, ...extra });
}
// The list sent: those tables' changes count as saved (the agent applies them).
export function markSent(list: DataChangeList) {
  for (const id of Object.keys(list.base)) {
    const data = studio.wanted(id);
    if (data) studio.markSaved(id, dataRev(data), data, "export");
  }
}
export const listAsText = listText;

// ---- Save into the folder
export type SaveResult = { written: string[]; refused: string[] };
async function fileIn(root: Dir, rel: string, create: boolean) {
  const parts = rel.split("/");
  let d = root;
  for (const p of parts.slice(0, -1)) d = await d.getDirectoryHandle(p, { create });
  return d.getFileHandle(parts[parts.length - 1], { create });
}
export async function saveToFolder(why?: Why): Promise<SaveResult> {
  if (folder.state === "ask" && !(await folder.grant())) throw new Error("The folder wasn't allowed");
  if (folder.state !== "ready" || !folder.root) throw new Error("No repo folder connected");
  const out: SaveResult = { written: [], refused: [] };
  const changes = pendingChanges(why);
  for (const id of [...new Set(changes.map((c) => c.table))]) {
    const t = tableById(id);
    if (!t) continue;
    const mine = changes.filter((c) => c.table === id).map((c, i) => ({ ...c, id: `c${i + 1}`, op: "set" as const }));
    const rel = t.file.replace(/^data\//, "");
    let disk: DataFile | null = null;
    try {
      const fh = await fileIn(folder.root, "data/" + rel, false);
      disk = JSON.parse(await (await fh.getFile()).text());
    } catch {
      /* not there yet: written whole */
    }
    if (disk && fileProblem(disk)) {
      out.refused.push(`${t.file}: ${fileProblem(disk)}`);
      continue;
    }
    let data: Record<string, unknown>;
    // the rev recomputed from what the file holds, not the one written in it: a hand edit leaves the written rev as it was
    if (!disk || dataRev(disk.data) === studio.baseRev(id)) data = studio.wanted(id)!;
    else {
      // the file moved on since this page's build: only where each change's `from` still holds
      const r = applyToFile(t, disk, mine);
      const bad = r.outcomes.filter((o) => o.state === "conflict");
      if (bad.length) {
        out.refused.push(`${t.file}: changed on disk since this page was built (${bad.map((o) => o.change.path).join(", ")}); reload after a build, or Export instead`);
        continue;
      }
      data = r.file.data;
    }
    const problems = validate(t.schema, data);
    if (problems.length) {
      out.refused.push(`${t.file}: ${problems[0]}`);
      continue;
    }
    const text = dataText({ format: "portals-data", table: id, version: t.version, note: disk?.note ?? t.note, data, notes: disk?.notes ?? t.notes });
    const fh = await fileIn(folder.root, "data/" + rel, true);
    const w = await fh.createWritable();
    await w.write(text);
    await w.close();
    studio.markSaved(id, dataRev(data), data, "folder");
    out.written.push(`${folder.where}/${rel}`);
  }
  return out;
}
