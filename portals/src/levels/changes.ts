// Change lists (LEVELS.md "Change lists"): what the owner and the agents send each other instead of whole levels. A list of
// changes against a known level `rev`, keyed by piece ids, each carrying the value it expects to find (`from`, `was`),
// so a change made against an older level is caught as a conflict instead of being applied blind (JSON Patch's `test`).
// Pure data: no React, no renderer, no store. The page (review.ts), the apply tool (tools/applyChanges.ts) and the
// test (test/changes.ts) all use it.
import { levelText, type LevelFile, type Piece, type V3 } from "../ours/level";

export const CHANGES_FORMAT = "portals-level-changes";
export const CHANGES_VERSION = 1;

// set: one value of a piece (`piece` + `path`, "max.1" is the top) or of the level itself (`path` alone, "room.exposure",
//      "room.lamps.lamp-collapse.intensity": a word on a list finds the item of that id). `from` left out: the key was
//      not there; `to` left out: the key is taken away.
// add: a whole piece, after the piece `after` (left out: at the end).
// remove: the piece of that id; `was` is the piece as it was.
// comment: a note, a reply to a pin (`reply`) or on a piece or a spot (`on`, `at`). Changes nothing in the level.
export type SetChange = { id: string; op: "set"; piece?: string; path: string; from?: unknown; to?: unknown; why?: string };
export type AddChange = { id: string; op: "add"; piece: Piece; after?: string; why?: string };
export type RemoveChange = { id: string; op: "remove"; piece: string; was?: Piece; why?: string };
export type CommentChange = { id: string; op: "comment"; reply?: string; on?: string; at?: V3; view?: PinView; text: string; why?: string };
export type Change = SetChange | AddChange | RemoveChange | CommentChange;

// A view to look from: an id of one of the level's views (cistern.ts CISTERN_VIEWS), or a camera of its own.
export type ViewRef = string | { id: string; label: string; position: V3; target: V3; fov?: number };
// A pin: a note dropped on a spot or a piece (the page keeps them; they travel in "Copy for Claude").
// (Studio M7) `view`: the camera it was dropped from (or an agent's), so "Look" opens the exact shot.
export type PinView = { position: V3; target: V3; fov?: number };
export type Pin = { id: string; on?: string; at: V3; view?: PinView; text: string; by?: string; resolved?: boolean; replies?: { by: string; text: string }[] };
export type Variant = { id: string; label: string; drop: string[] };
export type ChangeList = {
  format: typeof CHANGES_FORMAT;
  version: number;
  level: string;
  base: string;
  by?: string;
  title?: string;
  why?: string;
  views?: ViewRef[];
  changes: Change[];
  variants?: Variant[];
  pins?: Pin[];
  // what the owner did with a proposal (in "Copy for Claude"): which one, and which changes kept or dropped
  review?: { proposal: string; accepted: string[]; rejected: string[] };
};

// ---- rev: which version of a level (a short hash of its text; the bar shows it, a change list's `base` names it)
export function revOf(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 6);
}
export const levelRev = (l: LevelFile) => revOf(levelText(l));

// ---- paths ("max.1", "room.lamps.lamp-collapse.intensity")
type Seg = string | number;
export function segs(path: string, root: unknown): Seg[] | null {
  const out: Seg[] = [];
  let at: unknown = root;
  for (const s of path.split(".")) {
    if (Array.isArray(at)) {
      const i = /^\d+$/.test(s) ? +s : at.findIndex((x) => x && typeof x === "object" && (x as { id?: unknown }).id === s);
      if (i < 0) return null;
      out.push(i);
      at = at[i];
    } else if (at && typeof at === "object") {
      out.push(s);
      at = (at as Record<string, unknown>)[s];
    } else return null;
  }
  return out;
}
function getAt(root: unknown, ss: Seg[]): unknown {
  let at: unknown = root;
  for (const s of ss) {
    if (!at || typeof at !== "object") return undefined;
    at = (at as Record<string | number, unknown>)[s];
  }
  return at;
}
function setAt(root: unknown, ss: Seg[], v: unknown) {
  let at = root as Record<string | number, unknown>;
  for (const s of ss.slice(0, -1)) at = at[s] as Record<string | number, unknown>;
  const k = ss[ss.length - 1];
  if (v === undefined && !Array.isArray(at)) delete at[k];
  else at[k] = v;
}

// Equal as data (numbers to a nanometre: a hand-written 3.2 is the file's 3.2).
export function same(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) <= 1e-9;
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (a && b && typeof a === "object" && typeof b === "object") {
    const ka = Object.keys(a).filter((k) => (a as Record<string, unknown>)[k] !== undefined);
    const kb = Object.keys(b).filter((k) => (b as Record<string, unknown>)[k] !== undefined);
    return ka.length === kb.length && ka.every((k) => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
  }
  return a === b;
}
const clone = <T>(x: T): T => (x === undefined ? x : (JSON.parse(JSON.stringify(x)) as T));

// ---- how a change stands against a level
// pending: it applies (what it expects is there); applied: the level already has it; conflict: the level has something
// else than it expects (`now` is what is there); note: a comment (changes nothing in the level).
export type Status = { state: "pending" | "applied" | "conflict" | "note"; now?: unknown; why?: string };
export function statusOf(l: LevelFile, ch: Change): Status {
  if (ch.op === "comment") return { state: "note" };
  if (ch.op === "add") {
    const p = l.pieces.find((x) => x.id === ch.piece.id);
    if (!p) return { state: "pending" };
    return same(p, ch.piece) ? { state: "applied" } : { state: "conflict", now: p, why: `there is already a piece "${ch.piece.id}"` };
  }
  if (ch.op === "remove") {
    const p = l.pieces.find((x) => x.id === ch.piece);
    if (!p) return { state: "applied" };
    if (ch.was && !same(p, ch.was)) return { state: "conflict", now: p, why: `"${ch.piece}" has changed since` };
    return { state: "pending" };
  }
  // set
  const root = ch.piece !== undefined ? l.pieces.find((x) => x.id === ch.piece) : l;
  if (!root) return { state: "conflict", why: `no piece "${ch.piece}"` };
  const ss = segs(ch.path, root);
  if (!ss) return { state: "conflict", why: `nothing at "${ch.path}"${ch.piece ? ` on "${ch.piece}"` : ""}` };
  const now = getAt(root, ss);
  if (same(now, ch.to)) return { state: "applied" };
  if (same(now, ch.from)) return { state: "pending" };
  return { state: "conflict", now, why: `it is ${show(now)} here, the change expects ${show(ch.from)}` };
}
// Apply one change to a level (in place). It must be pending (statusOf); returns false, changing nothing, if not.
export function applyChange(l: LevelFile, ch: Change): boolean {
  const st = statusOf(l, ch);
  if (st.state === "applied" || st.state === "note") return true;
  if (st.state !== "pending") return false;
  if (ch.op === "add") {
    const i = ch.after ? l.pieces.findIndex((x) => x.id === ch.after) : -1;
    if (i < 0) l.pieces.push(clone(ch.piece));
    else l.pieces.splice(i + 1, 0, clone(ch.piece));
  } else if (ch.op === "remove") l.pieces = l.pieces.filter((x) => x.id !== ch.piece);
  else if (ch.op === "set") {
    const root = ch.piece !== undefined ? l.pieces.find((x) => x.id === ch.piece) : l;
    setAt(root, segs(ch.path, root)!, clone(ch.to));
  }
  return true;
}
// Walk a list in order against a copy of the level: each change's status as it would stand at its turn (a change on a
// piece an earlier change adds is pending, not a conflict), and the level with every included pending change applied.
export function walk(l: LevelFile, list: Change[], include: (ch: Change) => boolean = () => true) {
  const out = clone(l);
  const status = new Map<string, Status>();
  for (const ch of list) {
    const st = statusOf(out, ch);
    status.set(ch.id, st);
    if (st.state === "pending" && include(ch)) applyChange(out, ch);
  }
  return { level: out, status };
}

// ---- the changes from one level to another (what "Copy for Claude" sends): pieces added, removed and changed, value by
// value, and the level's other parts (room, spots, links…) value by value. A piece's place in the list is kept with
// `after` when it is not added at the end.
export function diffLevels(a: LevelFile, b: LevelFile): Change[] {
  const out: Change[] = [];
  let n = 0;
  const id = () => `ch${++n}`;
  // the level's own values
  const top = (o: LevelFile) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== "pieces"));
  diffValue(top(a), top(b), "", (path, from, to) => out.push(mk({ id: id(), op: "set", path, from, to })));
  const was = new Map(a.pieces.map((p) => [p.id, p]));
  const now = new Set(b.pieces.map((p) => p.id));
  for (const p of a.pieces) if (!now.has(p.id)) out.push({ id: id(), op: "remove", piece: p.id, was: clone(p) });
  b.pieces.forEach((p, i) => {
    const o = was.get(p.id);
    if (!o) {
      const ch: AddChange = { id: id(), op: "add", piece: clone(p) };
      const atEnd = b.pieces.slice(i + 1).every((q) => !was.has(q.id));
      // (a piece added first of all has no `after` and would go at the end: the page never adds one there)
      if (!atEnd && i > 0) ch.after = b.pieces[i - 1].id;
      out.push(ch);
      return;
    }
    diffValue(o, p, "", (path, from, to) => out.push(mk({ id: id(), op: "set", piece: p.id, path, from, to })));
  });
  return out;
}
// a set change without `from` or `to` keys when they are absent (JSON has no undefined)
function mk(c: SetChange): SetChange {
  if (c.from === undefined) delete c.from;
  if (c.to === undefined) delete c.to;
  return c;
}
// Value by value: numbers in a list of numbers one by one ("max.1"), lists of things with ids item by item, objects key
// by key; anything else whole.
function diffValue(a: unknown, b: unknown, path: string, put: (path: string, from: unknown, to: unknown) => void) {
  const at = (k: string | number) => (path ? path + "." : "") + k;
  if (same(a, b)) return;
  const nums = (x: unknown): x is number[] => Array.isArray(x) && x.every((v) => typeof v === "number");
  const withIds = (x: unknown): x is { id: string }[] => Array.isArray(x) && x.every((v) => v && typeof v === "object" && typeof (v as { id?: unknown }).id === "string");
  if (nums(a) && nums(b) && a.length === b.length && path) return a.forEach((v, i) => !same(v, b[i]) && put(at(i), v, b[i]));
  if (withIds(a) && withIds(b) && path && a.map((x) => x.id).join("\n") === b.map((x) => x.id).join("\n")) return a.forEach((x, i) => diffValue(x, b[i], at(x.id), put));
  const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
  if (obj(a) && obj(b)) {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    for (const k of keys) diffValue(a[k], b[k], at(k), put);
    return;
  }
  if (!path) return;
  put(path, clone(a), clone(b));
}

// ---- reading one: a change list from text (pasted with words round it, or in a ``` block, as a chat reply comes)
export function changesProblem(x: unknown): string | null {
  const c = x as Partial<ChangeList>;
  if (!c || typeof c !== "object" || Array.isArray(c)) return "Not a change list";
  if (c.format !== CHANGES_FORMAT) return `Not a change list (format "${String(c.format)}")`;
  if (c.version !== CHANGES_VERSION) return `Change list version ${String(c.version)}: this reads ${CHANGES_VERSION}`;
  if (typeof c.level !== "string" || !Array.isArray(c.changes)) return "A change list needs a level and its changes";
  const ids = new Set<string>();
  for (const ch of c.changes as Change[]) {
    if (!ch || typeof ch.id !== "string") return "A change without an id";
    if (ids.has(ch.id)) return `Two changes called "${ch.id}"`;
    ids.add(ch.id);
    if (ch.op === "set") {
      if (typeof ch.path !== "string" || !ch.path) return `${ch.id}: a set needs a path`;
    } else if (ch.op === "add") {
      if (!ch.piece || typeof ch.piece !== "object" || typeof ch.piece.id !== "string" || typeof ch.piece.kit !== "string") return `${ch.id}: an add needs a whole piece (id, kit…)`;
    } else if (ch.op === "remove") {
      if (typeof ch.piece !== "string") return `${ch.id}: a remove names its piece by id`;
    } else if (ch.op === "comment") {
      if (typeof ch.text !== "string") return `${ch.id}: a comment needs its text`;
    } else return `${(ch as { id: string }).id}: unknown op "${String((ch as { op?: unknown }).op)}"`;
  }
  return null;
}
// The JSON in a text: the whole text, or from its first "{" to its last "}".
export function jsonIn(text: string): unknown {
  const t = text.trim();
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a < 0 || b < a) throw new Error("No JSON in it");
    return JSON.parse(t.slice(a, b + 1));
  }
}
export function readChanges(text: string): ChangeList | string {
  let x: unknown;
  try {
    x = jsonIn(text);
  } catch {
    return "Not JSON";
  }
  return changesProblem(x) ?? (x as ChangeList);
}

// ---- the text: one change a line (diffable, and short to paste)
const ORDER = ["id", "op", "piece", "path", "from", "to", "after", "was", "reply", "on", "at", "view", "text", "by", "resolved", "replies", "label", "drop", "why"];
const num = (n: number) => (Object.is(n, -0) ? "0" : JSON.stringify(n));
function flat(v: unknown, order: string[] = []): string {
  if (typeof v === "number") return num(v);
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map((x) => flat(x)).join(", ") + "]";
  const o = v as Record<string, unknown>;
  const keys = [...order.filter((k) => k in o), ...Object.keys(o).filter((k) => !order.includes(k))].filter((k) => o[k] !== undefined);
  return keys.length ? "{ " + keys.map((k) => `${JSON.stringify(k)}: ${flat(o[k])}`).join(", ") + " }" : "{}";
}
export function changesText(c: ChangeList): string {
  const o = c as unknown as Record<string, unknown>;
  const keys = ["format", "version", "level", "base", "by", "title", "why", "views", "review", "changes", "variants", "pins"];
  const all = [...keys.filter((k) => k in o), ...Object.keys(o).filter((k) => !keys.includes(k))].filter((k) => o[k] !== undefined);
  const line = (k: string) => {
    const v = o[k];
    const val = Array.isArray(v) && v.some((x) => x && typeof x === "object") ? (v.length ? "[\n" + v.map((x) => "    " + flat(x, ORDER)).join(",\n") + "\n  ]" : "[]") : flat(v, ORDER);
    return `  ${JSON.stringify(k)}: ${val}`;
  };
  return "{\n" + all.map(line).join(",\n") + "\n}\n";
}

// ---- words for a change (the review list, the apply tool's summary)
export const show = (v: unknown): string =>
  v === undefined ? "nothing" : typeof v === "number" ? String(Math.round(v * 1000) / 1000) : Array.isArray(v) && v.every((x) => typeof x === "number") ? v.map(show).join(", ") : typeof v === "object" ? JSON.stringify(v) : JSON.stringify(v);
const NAMES: Record<string, string> = { "max.1": "top", "min.1": "bottom", "min.0": "west side (min x)", "max.0": "east side (max x)", "min.2": "north side (min z)", "max.2": "south side (max z)", refuse: "refuses a portal", floorAt: "floorAt", kind: "kind" };
export function describe(ch: Change): string {
  if (ch.op === "set") return `${ch.piece ?? "level"} · ${NAMES[ch.path] ?? ch.path}: ${show(ch.from)} → ${show(ch.to)}`;
  if (ch.op === "add") {
    const p = ch.piece as { min?: V3; max?: V3; kit: string };
    const size = p.min && p.max ? ` · ${p.max.map((v, i) => show(v - p.min![i])).join(" × ")} m at ${p.min.map(show).join(", ")}` : ` · ${p.kit}`;
    return `+ ${ch.piece.id}${size}`;
  }
  if (ch.op === "remove") return `− ${ch.piece}`;
  return `${ch.reply ? `reply to ${ch.reply}` : ch.on ? `note on ${ch.on}` : "note"}: “${ch.text}”`;
}
