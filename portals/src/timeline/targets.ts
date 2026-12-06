// Workshop timeline: targets, the adapter between a layer and the game. A target is a named value the game reads (a
// number in a table, a gesture's key times, a list of curve keys) with `get` and `set`; a binding ties one of a layer's
// fields to it. From these alone come a clip's defaults (the game's values when the page loaded), what an edit writes
// into the running game, what counts as changed, the lines of Copy edits (file, name, old → new, unit) and, for a value
// in a data file (its table's live values: INTRO, CAST_TIMING), what Save writes (`data`: its table and path).
// New kinds of target (a light, an object, the slab) are new adapters here; nothing else changes.
import type { CurveKey } from "../ours/curve";
import { eq, n3, type Binding, type ClipEdit, type LayerEdit, type Target, type Unit } from "./clip";
import { locate } from "../shared/data/table";

// ---- making targets
// A number on an object (CAST_TIMING.closeDur, INTRO.settle). `fallback`: the value while the game leaves it unset (the
// hand-held close's, for the placed close's own timing).
export function num(obj: Record<string, any>, key: string, meta: { name?: string; file: string; unit?: Unit; note?: string; fallback?: () => number }): Target<number> {
  const name = meta.name ?? key;
  return {
    name, file: meta.file, unit: meta.unit, note: meta.note, data: locate(obj, key) ?? undefined,
    get: () => (obj[key] ?? meta.fallback?.() ?? 0) as number,
    set: (v) => { obj[key] = v; }
  };
}
// Anything else: a table, a gesture. `same` and `format` (or `lines`) say how to compare and write it.
export const value = <V>(t: Target<V>): Target<V> => t;

// A list of curve keys on an object (ours/curve.ts: the opening's look), written as the table's lines.
export function curveKeys(obj: Record<string, any>, key: string, meta: { name: string; file: string; note?: string; channels: { id: string; angle?: boolean; words?: [string, string] }[]; comments?: string[] }): Target<CurveKey[]> {
  const ch = meta.channels;
  const sameKey = (a: CurveKey, b: CurveKey) =>
    eq(a.t, b.t) && ch.every((c) => eq(a[c.id] as number, b[c.id] as number)) && !!a.rest === !!b.rest && (a.ease ?? "smooth") === (b.ease ?? "smooth") && ch.every((c) => eq(a.tan?.[c.id] ?? 0, b.tan?.[c.id] ?? 0));
  const word = (c: (typeof ch)[number], v: number) => (c.angle ? `${Math.abs((v * 180) / Math.PI).toFixed(1)}°${c.words ? " " + (v < 0 ? c.words[0] : c.words[1]) : ""}` : n3(v));
  const line = (k: CurveKey, i: number) =>
    `{ t: ${n3(k.t)}, ${ch.map((c) => `${c.id}: ${n3(k[c.id] as number)}`).join(", ")}${k.rest ? ", rest: true" : ""}${k.ease ? `, ease: "${k.ease}"` : ""}${k.tan ? `, tan: { ${ch.map((c) => `${c.id}: ${n3(k.tan![c.id] ?? 0)}`).join(", ")} }` : ""} }, // ${meta.comments?.[i] ? meta.comments[i] + ": " : ""}${ch.map((c) => `${c.id} ${word(c, k[c.id] as number)}`).join(", ")}`;
  return {
    name: meta.name, file: meta.file, note: meta.note, data: locate(obj, key) ?? undefined,
    get: () => obj[key],
    set: (v) => { obj[key] = v; },
    same: (a, b) => a.length === b.length && a.every((k, i) => sameKey(k, b[i])),
    format: (v) => `${v.length} keys`,
    lines: (v) => v.map(line)
  };
}

// ---- binding a layer's field to a target
const getPath = (l: LayerEdit, path: string): unknown => {
  const [a, b] = path.split(".");
  return b === undefined ? (l as any)[a] : (l as any)[a]?.[b];
};
const setPath = (l: LayerEdit, path: string, v: unknown) => {
  const [a, b] = path.split(".");
  if (b === undefined) (l as any)[a] = v;
  else ((l as any)[a] ??= {})[b] = v;
};
export const bind = (path: string, target: Target<any>): Binding => ({ target, read: (l) => getPath(l, path), write: (l, v) => setPath(l, path, v) });
// a field the game holds in another form (a speed the timeline shows as a length): `read` it from the edit, `write` the
// edit from the game's
export const derived = <V>(target: Target<V>, read: (l: LayerEdit, e: ClipEdit) => V, write: (l: LayerEdit, v: V) => void): Binding => ({ target, read, write });

// ---- comparing and writing
export const same = (t: Target<any>, a: unknown, b: unknown) => (t.same ? t.same(a, b) : typeof a === "number" && typeof b === "number" ? eq(a, b) : JSON.stringify(a) === JSON.stringify(b));
const deg = (r: number) => `${((r * 180) / Math.PI).toFixed(1)}°`;
export function fmt(t: Target<any>, v: unknown) {
  if (t.format) return t.format(v);
  if (typeof v !== "number") return JSON.stringify(v);
  return n3(v);
}
const unitText = (t: Target<any>, a: unknown, b: unknown) => {
  if (t.format || !t.unit) return "";
  if (t.unit === "rad" && typeof a === "number" && typeof b === "number") return ` rad (${deg(b)} → ${deg(a)})`;
  return " " + t.unit;
};
// A changed target in a few words ("CAST_TIMING.closeDur 350 ms"): counted, and the clip's first line in Copy edits.
export function changeWord(t: Target<any>, v: unknown) {
  if (typeof v === "number" && !t.format) return `${t.name} ${t.unit === "s" ? Math.round(v * 1000) + " ms" : t.unit === "rad" ? deg(v) : n3(v) + (t.unit ? " " + t.unit : "")}`;
  return t.name;
}
// The lines for the game's source: "hands.js CAST_TIMING.closeDur 0.3 → 0.35 s (read by index.tsx dismiss())".
export function copyLines(t: Target<any>, v: unknown, was: unknown): string[] {
  const note = t.note ? ` (${t.note})` : "";
  if (t.lines) {
    const ls = t.lines(v, was);
    return [`${t.file} ${t.name}${note}:`, ...ls.map((x) => "  " + x)];
  }
  return [`${t.file} ${t.name} ${fmt(t, was)} → ${fmt(t, v)}${unitText(t, v, was)}${note}`];
}

// Each binding's value in an edit, by target name (for the bindings of a list of layers).
export type Bound = { target: Target<any>; value: unknown };
export function boundValues(layers: { id: string; bind?: Binding[] }[], e: ClipEdit): Bound[] {
  const out: Bound[] = [];
  for (const L of layers) for (const b of L.bind ?? []) if (e[L.id]) out.push({ target: b.target, value: b.read(e[L.id], e) });
  return out;
}
