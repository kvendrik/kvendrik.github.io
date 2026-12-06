// Studio data (DATA.md): data change lists, what a page's Save makes where it can't write the files itself (the live site,
// a browser without folder access), and what an agent applies with tools/applyData.ts, without retyping a value. The
// Levels page's change lists (src/levels/changes.ts, `portals-level-changes`) are the model: each change carries the
// value it expects to find (`from`), so a change made against an older file is caught as a conflict, never applied blind.
// Pure: no React, no DOM.
import { validate } from "./schema";
import { clone, dataRev, getAt, same, setAt, type DataFile, type TableDef } from "./table";

export const DATA_CHANGES_FORMAT = "portals-data-changes";
export const DATA_CHANGES_VERSION = 1;

// set: one value of a table's data. `from` left out: the key was not there; `to` left out: the key is taken away.
// `why`: in words, what it is ("Workshop › Mixer › Footsteps 100% → 80%").
export type DataChange = { id: string; op: "set"; table: string; path: string; from?: unknown; to?: unknown; why?: string };
// `base`: each table's rev the list was made against. `by`: the page or agent; `title`/`why`: what it is for.
export type DataChangeList = { format: typeof DATA_CHANGES_FORMAT; version: number; base: Record<string, string>; by?: string; title?: string; why?: string; changes: DataChange[] };

export function makeList(changes: Omit<DataChange, "id" | "op">[], base: Record<string, string>, extra: { by?: string; title?: string; why?: string } = {}): DataChangeList {
  return {
    format: DATA_CHANGES_FORMAT,
    version: DATA_CHANGES_VERSION,
    base,
    ...extra,
    changes: changes.map((c, i) => ({ id: `c${i + 1}`, op: "set", table: c.table, path: c.path, ...(c.from !== undefined ? { from: clone(c.from) } : {}), ...(c.to !== undefined ? { to: clone(c.to) } : {}), ...(c.why ? { why: c.why } : {}) }))
  };
}

// ---- the text: one change a line, short to paste and to read
const num = (n: number) => (Object.is(n, -0) ? "0" : JSON.stringify(n));
const ORDER = ["id", "op", "table", "path", "from", "to", "why"];
function flat(v: unknown, order: string[] = []): string {
  if (typeof v === "number") return num(v);
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map((x) => flat(x)).join(", ") + "]";
  const o = v as Record<string, unknown>;
  const keys = [...order.filter((k) => k in o), ...Object.keys(o).filter((k) => !order.includes(k))].filter((k) => o[k] !== undefined);
  return keys.length ? "{ " + keys.map((k) => `${JSON.stringify(k)}: ${flat(o[k])}`).join(", ") + " }" : "{}";
}
export function listText(c: DataChangeList): string {
  const o = c as unknown as Record<string, unknown>;
  const keys = ["format", "version", "base", "by", "title", "why", "changes"];
  const all = [...keys.filter((k) => k in o), ...Object.keys(o).filter((k) => !keys.includes(k))].filter((k) => o[k] !== undefined);
  const line = (k: string) => {
    const v = o[k];
    const val = k === "changes" && Array.isArray(v) ? (v.length ? "[\n" + v.map((x) => "    " + flat(x, ORDER)).join(",\n") + "\n  ]" : "[]") : flat(v, ORDER);
    return `  ${JSON.stringify(k)}: ${val}`;
  };
  return "{\n" + all.map(line).join(",\n") + "\n}\n";
}

// ---- reading one (pasted with words round it, or in a ``` block)
export function listProblem(x: unknown): string | null {
  const c = x as Partial<DataChangeList>;
  if (!c || typeof c !== "object" || Array.isArray(c)) return "Not a data change list";
  if (c.format !== DATA_CHANGES_FORMAT) return `Not a data change list (format "${String(c.format)}")`;
  if (c.version !== DATA_CHANGES_VERSION) return `Data change list version ${String(c.version)}: this reads ${DATA_CHANGES_VERSION}`;
  if (!c.base || typeof c.base !== "object" || !Array.isArray(c.changes)) return "A data change list needs its base revs and its changes";
  const ids = new Set<string>();
  for (const ch of c.changes as DataChange[]) {
    if (!ch || typeof ch.id !== "string") return "A change without an id";
    if (ids.has(ch.id)) return `Two changes called "${ch.id}"`;
    ids.add(ch.id);
    if (ch.op !== "set") return `${ch.id}: unknown op "${String(ch.op)}" (data change lists only set)`;
    if (typeof ch.table !== "string" || typeof ch.path !== "string" || !ch.path) return `${ch.id}: a set needs its table and path`;
  }
  return null;
}
export function readList(text: string): DataChangeList | string {
  let x: unknown;
  const t = text.trim();
  try {
    x = JSON.parse(t);
  } catch {
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a < 0 || b < a) return "Not JSON";
    try {
      x = JSON.parse(t.slice(a, b + 1));
    } catch {
      return "Not JSON";
    }
  }
  return listProblem(x) ?? (x as DataChangeList);
}

// ---- applying a list's changes for one table to its file (the tool, a page writing into the repo folder)
export type Outcome = { change: DataChange; state: "applied" | "already" | "conflict"; now?: unknown };
export function applyToFile(def: TableDef, file: DataFile, changes: DataChange[]): { file: DataFile; outcomes: Outcome[]; problems: string[] } {
  const data = clone(file.data);
  const outcomes: Outcome[] = [];
  for (const ch of changes) {
    if (ch.table !== def.id) continue;
    const now = getAt(data, ch.path);
    if (same(now, ch.to)) outcomes.push({ change: ch, state: "already" });
    else if (!same(now, ch.from)) outcomes.push({ change: ch, state: "conflict", now });
    else if (!setAt(data, ch.path, ch.to)) outcomes.push({ change: ch, state: "conflict", now });
    else outcomes.push({ change: ch, state: "applied" });
  }
  const problems = validate(def.schema, data);
  return { file: { ...file, data, rev: dataRev(data) }, outcomes, problems };
}

export const describe = (ch: DataChange) => `${ch.table} ${ch.path}: ${ch.from === undefined ? "(not set)" : flat(ch.from)} → ${ch.to === undefined ? "(taken away)" : flat(ch.to)}`;
