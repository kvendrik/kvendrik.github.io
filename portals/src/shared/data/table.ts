// Studio data (DATA.md): a table is one data file (data/<id>.json, data/clips/<id>.json) that the game bundles (esbuild
// imports JSON at build time: no fetch), its schema (schema.ts) and two copies of its values: `bundled`, what the file
// says (frozen), and `live`, what the game reads. The game keeps references into `live` (INTRO, CAST_TIMING, the mixer's
// levels), so it is never replaced: edits and the studio's overrides (studio.ts) are written into it in place.
// Pure: no React, no DOM (the Node tools and tests import it).
import { validate, withDefaults, join, type Schema } from "./schema";

export const DATA_FORMAT = "portals-data";

// The file as it is on disk. `rev` is a short hash of the data's text (revOf(dataText(data))): a change list names the rev
// it was made against. `notes`: words for some paths (what a key of the knife's pose is), kept as they are.
export type DataFile = {
  format: typeof DATA_FORMAT;
  table: string;
  version: number;
  rev: string;
  note?: string;
  data: Record<string, unknown>;
  notes?: Record<string, string>;
};

export type TableDef = {
  id: string; // "mix", "intro"
  file: string; // where it lives, from the source's root (port/ in the working copy, portals/ in the repository)
  label: string;
  help?: string;
  version: number; // the schema version this code reads
  schema: Schema;
  readOnly?: boolean; // no page edits it (the knife's clips): changes come only by hand or a change list
  page?: "workshop" | "animations" | "levels"; // the page that edits it (levels: the styles and the voice lines, Studio M5)
};
export type Table<T = Record<string, any>> = TableDef & {
  live: T;
  bundled: Readonly<T>;
  rev: string; // the bundled data's rev, worked out
  fileRev: string; // the rev the file says (differs from `rev` if the file was edited by hand without tools/applyData)
  note?: string;
  notes: Record<string, string>;
  problems: string[]; // what the check would say about the bundled file
};

// ---- the file's text: one writer for the pages (Save) and the tools, so a saved file diffs cleanly. A value goes on one
// line when it fits in about 110 characters, otherwise one item a line.
const num = (n: number) => (Object.is(n, -0) ? "0" : JSON.stringify(n));
function flat(v: unknown): string {
  if (typeof v === "number") return num(v);
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(flat).join(", ") + "]";
  const keys = Object.keys(v).filter((k) => (v as Record<string, unknown>)[k] !== undefined);
  return keys.length ? "{ " + keys.map((k) => `${JSON.stringify(k)}: ${flat((v as Record<string, unknown>)[k])}`).join(", ") + " }" : "{}";
}
// `indent`: the line's indentation; `col`: the column the value starts at (after its key).
export function pretty(v: unknown, indent = 0, col = indent): string {
  const one = flat(v);
  if (one.length + col <= 118 || v === null || typeof v !== "object") return one;
  const pad = " ".repeat(indent + 2), end = " ".repeat(indent);
  if (Array.isArray(v)) return "[\n" + v.map((x) => pad + pretty(x, indent + 2)).join(",\n") + "\n" + end + "]";
  const o = v as Record<string, unknown>;
  const keys = Object.keys(o).filter((k) => o[k] !== undefined);
  return "{\n" + keys.map((k) => `${pad}${JSON.stringify(k)}: ${pretty(o[k], indent + 2, indent + 4 + JSON.stringify(k).length)}`).join(",\n") + "\n" + end + "}";
}
export function revOf(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
}
export const dataRev = (data: unknown) => revOf(pretty(data));
// The whole file, with its rev worked out from its data.
export function dataText(f: Omit<DataFile, "rev"> & { rev?: string }): string {
  const o: DataFile = { format: DATA_FORMAT, table: f.table, version: f.version, rev: dataRev(f.data), ...(f.note ? { note: f.note } : {}), data: f.data, ...(f.notes && Object.keys(f.notes).length ? { notes: f.notes } : {}) };
  const lines = Object.keys(o).map((k) => `  ${JSON.stringify(k)}: ${pretty((o as Record<string, unknown>)[k], 2, 4 + JSON.stringify(k).length)}`);
  return "{\n" + lines.join(",\n") + "\n}\n";
}
export function fileProblem(x: unknown): string | null {
  const f = x as Partial<DataFile>;
  if (!f || typeof f !== "object") return "Not a data file";
  if (f.format !== DATA_FORMAT) return `Not a data file (format "${String(f.format)}")`;
  if (typeof f.table !== "string" || typeof f.version !== "number" || !f.data || typeof f.data !== "object") return "A data file needs its table, version and data";
  return null;
}

// ---- paths: "master", "walk.v", "keys.2.t" (a number steps into a list)
export const clone = <V>(v: V): V => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
export function getAt(root: unknown, path: string): unknown {
  let at: unknown = root;
  for (const s of path.split(".")) {
    if (at === null || typeof at !== "object") return undefined;
    at = (at as Record<string, unknown>)[s];
  }
  return at;
}
// Sets (or with `undefined`, takes away) the value at a path, making groups on the way. False if the path can't be made.
export function setAt(root: Record<string, unknown>, path: string, v: unknown): boolean {
  const ss = path.split(".");
  let at: Record<string, unknown> = root;
  for (const s of ss.slice(0, -1)) {
    const n = at[s];
    if (n === undefined) at[s] = {};
    else if (n === null || typeof n !== "object") return false;
    at = at[s] as Record<string, unknown>;
  }
  const last = ss[ss.length - 1];
  if (v === undefined) {
    if (Array.isArray(at)) return false;
    delete at[last];
  } else at[last] = clone(v);
  return true;
}
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
// `target` made equal to `src` in place: groups keep their identity (the game holds them), lists and values are copied.
export function assignDeep(target: Record<string, unknown>, src: Record<string, unknown>) {
  for (const k of Object.keys(target)) if (!(k in src)) delete target[k];
  for (const [k, v] of Object.entries(src)) {
    if (plain(v) && plain(target[k])) assignDeep(target[k] as Record<string, unknown>, v);
    else target[k] = clone(v);
  }
}
export const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

// What differs between two copies of a table's data, as the smallest paths: a value, a list item's field, or a whole list
// when its length changed. In the schema's order.
export type Diff = { path: string; from: unknown; to: unknown };
export function diffData(schema: Schema, base: unknown, now: unknown): Diff[] {
  const out: Diff[] = [];
  const walk = (a: unknown, b: unknown, at: string, f: Schema[string] | null) => {
    if (same(a, b)) return;
    const leaf = () => void out.push({ path: at, from: clone(a), to: clone(b) });
    if (f?.type === "object" || (f === null && at === "")) {
      if (!plain(a) || !plain(b)) return leaf();
      // a group the schema closes: its fields only (the game may hang its own things on it: INTRO.aim)
      const fields = f?.type === "object" ? f.fields : {};
      const keys = f?.type === "object" && !f.open ? Object.keys(fields) : [...Object.keys(fields), ...Object.keys(a), ...Object.keys(b)].filter((k, i, all) => all.indexOf(k) === i);
      for (const k of keys) walk(a[k], b[k], join(at, k), fields[k] ?? null);
      return;
    }
    // a list of the same length: item by item (an item of free JSON, a pose key, whole); otherwise the whole list
    if (f?.type === "list" && Array.isArray(a) && Array.isArray(b) && a.length === b.length) return void a.forEach((x, i) => walk(x, b[i], join(at, i), f.of));
    leaf();
  };
  walk(base, now, "", { type: "object", fields: schema });
  return out;
}

// ---- the tables the game has made (each module that reads one defines it once)
const TABLES = new Map<string, Table>();
const listeners = new Map<string, Set<() => void>>();
const where = new WeakMap<object, { table: string; path: string }>(); // the live groups, for the timeline's targets
const deepFreeze = <V>(v: V): V => {
  if (v && typeof v === "object") {
    Object.freeze(v);
    for (const x of Object.values(v)) deepFreeze(x);
  }
  return v;
};
const mark = (v: unknown, table: string, path: string) => {
  if (!plain(v)) return;
  where.set(v, { table, path });
  for (const [k, x] of Object.entries(v)) mark(x, table, join(path, k));
};

export function defineTable<T extends Record<string, any>>(def: TableDef, file: unknown): Table<T> {
  const f = file as DataFile;
  const problems: string[] = [];
  const fp = fileProblem(f);
  if (fp) problems.push(fp);
  else {
    if (f.table !== def.id) problems.push(`the file is for "${f.table}", not "${def.id}"`);
    if (f.version !== def.version) problems.push(`version ${f.version}: this code reads version ${def.version}`);
  }
  const data = withDefaults(def.schema, clone((f?.data ?? {}) as Record<string, unknown>));
  problems.push(...validate(def.schema, data));
  const rev = dataRev(f?.data ?? {});
  if (f?.rev !== rev) problems.push(`its rev says ${f?.rev}, its data is rev ${rev} (edited by hand? tools/applyData --rehash)`);
  const t: Table<T> = { ...def, live: data as T, bundled: deepFreeze(clone(data)) as T, rev, fileRev: f?.rev ?? "", note: f?.note, notes: f?.notes ?? {}, problems };
  if (TABLES.has(def.id)) throw new Error(`Two tables called "${def.id}"`);
  TABLES.set(def.id, t as Table);
  mark(t.live, def.id, "");
  return t;
}
export const tables = () => [...TABLES.values()];
export const tableById = (id: string) => TABLES.get(id);
// Where a group the game reads lives: (INTRO, "settle") → { table: "intro", path: "settle" }.
export function locate(obj: object, key: string): { table: string; path: string } | null {
  const w = where.get(obj);
  return w ? { table: w.table, path: join(w.path, key) } : null;
}
// After the live values change (an override, an edit, a reset): whoever follows the table hears it.
export function onTable(id: string, fn: () => void) {
  let s = listeners.get(id);
  if (!s) listeners.set(id, (s = new Set()));
  s.add(fn);
  return () => void s!.delete(fn);
}
export function tableChanged(id: string) {
  for (const fn of listeners.get(id) ?? []) fn();
}
// Live back to what the file says.
export function resetLive(t: Table) {
  assignDeep(t.live as Record<string, unknown>, clone(t.bundled) as Record<string, unknown>);
  mark(t.live, t.id, "");
}
