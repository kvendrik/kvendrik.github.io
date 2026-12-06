// Workshop timeline: what an animation (a clip) declares. The engine, the clock and the panel know nothing about portals,
// hands or the opening; a clip says how to reach its start and play it, and declares its layers in data: each a layer
// kind (layers/), bound to targets in the game (targets.ts) that it reads its defaults from and writes edits to. The UI,
// Reset, undo, Copy edits and Export all come from that declaration. See TIMELINE.md, "How to add an animation".
// Times are seconds from the trigger, at FPS frames a second.
import type { ReactNode } from "react";

export const FPS = 60;

// ---- what the timeline may change about one layer (plain JSON: saved, exported, undone)
// `delay` its start, `dur` its length; `keys` key times (from its start; the last is its end), `vals` its other numbers
// (a line's gain, where he stands), `kv` each key's own (a curve key's values, ease and tangents).
export type LayerEdit = { delay: number; dur: number; keys?: number[]; vals?: Record<string, number>; kv?: Record<string, number>[] };
export type ClipEdit = Record<string, LayerEdit>;
// The export format, and what a later "apply to the game" step would load: one clip's edits, versioned.
export type EditsFile = { clip: string; version: number; edits: ClipEdit };
export const EDITS_VERSION = 1;

export type Mark = { t: number; label: string };
// Where a layer sits on the ruler: from `start` to `end` (past its own length when it runs on: a release, a duck, a
// spring settling), and its named moments.
export type Span = { start: number; end: number; marks: Mark[] };

// ---- targets: a named value in the game (a constant, a table, a gesture), and how to reach it. `get` reads the game's
// value (at load: the default), `set` writes one into the running game. `file`, `name` and `unit` write Copy edits.
export type Unit = "s" | "m" | "m/s" | "rad" | "×" | "";
export type Target<V = number> = {
  name: string; // "CAST_TIMING.closeDur", "INTRO.settle"
  file: string; // "hands.js", "intro.ts"
  unit?: Unit;
  note?: string; // where the game reads it
  get(): V;
  set(v: V): void;
  same?(a: V, b: V): boolean; // (numbers: within half a millisecond / millimetre)
  // Where it lives in a data file (DATA.md): its table and path. A target with one is saved by the studio's Save (into the
  // file, or a change list); one without (a hands.js gesture's keys) still goes only by Copy edits.
  data?: { table: string; path: string };
  format?(v: V): string; // one value, for Copy edits
  lines?(v: V, was: V): string[]; // or whole lines (a table)
};
// A layer field bound to a target: `read` the target's value from the edit, `write` the game's value into the edit
// (the defaults, in order). `bind(path, target)` for the plain case (targets.ts).
export type Binding = { target: Target<any>; read: (l: LayerEdit, e: ClipEdit) => unknown; write: (l: LayerEdit, v: any) => void };

// ---- inspector fields, by kind. `path` is in the layer's edit: "delay", "dur", "vals.<name>", or for the selected key
// "key.t", "key.<name>" (its kv). Numbers are stored as the game has them; `scale` shows them otherwise (1000: ms).
export type Field =
  | { kind: "number"; label: string; path: string; unit?: string; min: number; max: number; step: number; scale?: number; title?: string }
  | { kind: "angle"; label: string; path: string; min: number; max: number; step: number; words?: [string, string] } // radians, shown in degrees; words for − and +
  | { kind: "toggle"; label: string; path: string; note?: string }
  | { kind: "select"; label: string; path: string; options: { value: number; label: string }[] }
  | { kind: "readout"; label: string; text: (l: LayerEdit, e: ClipEdit) => string }
  // "Set from view": `read` what the live view shows for `paths` (the camera's yaw and pitch, say); a drag on the view
  // moves a held value (`hold`, scaled by `drag` per pixel) until it is set or let go.
  | { kind: "view"; label: string; paths: string[]; read: (ctx: ClipCtx) => number[]; hold?: (v: number[] | null, ctx: ClipCtx) => void; drag?: [number, number]; limits?: [number, number][] };

// ---- layers, by kind (layers/model.ts has what each does)
type Base = {
  id: string;
  name: string;
  color: string; // a CSS colour
  note: string; // where it lives in the game
  bind?: Binding[];
  fields?: Field[]; // beyond the kind's own
  readOnly?: boolean;
  triggerVals?: string[]; // its vals the trigger reads (where he starts): a change plays again from the trigger
};
// a bar: shift, stretch, trim; optional eased ends (`ease`: the vals holding their lengths), readouts on the bar, a
// value drawn on it, marks and an end past its length; `derive` for one that is only shown (read-only)
export type SpanLayer = Base & {
  kind: "span";
  minDur?: number;
  ease?: { in: string; out: string };
  label?: (l: LayerEdit, e: ClipEdit) => string;
  curve?: (l: LayerEdit, e: ClipEdit, seconds: number) => Curve;
  marks?: (l: LayerEdit, e: ClipEdit) => Mark[];
  end?: (l: LayerEdit, e: ClipEdit) => number;
  derive?: (e: ClipEdit, ctx: ClipCtx) => Span;
  graph?: (e: ClipEdit, ctx: ClipCtx, seconds: number) => Curve | Curve[]; // a value drawn on a read-only (derived) bar
};
// named diamonds that move in time (a gesture's keys); the bar shifts them, its edges stretch them together
export type KeysLayer = Base & { kind: "keys"; keyNames: string[]; minDur?: number; label?: string };
// a graph of one or more channels over time: keys with eases and tangents (ours/curve.ts evalCurve); `end` a last key
// worked out by the game (where the portal is), `tension` the curve's
export type Channel = { id: string; name: string; color: string; angle?: boolean; unit?: string; words?: [string, string] };
export type CurveLayer = Base & {
  kind: "curve";
  channels: Channel[];
  keyNames?: (i: number, n: number) => string;
  end?: { label: string; value: (e: ClipEdit, ctx: ClipCtx) => number[] };
  tension?: number;
};
// a recorded line: its own length (`length`), a gain, and how long it ducks the rest of the mix
export type AudioLayer = Base & { kind: "audio"; length: number; duck?: number; words?: string };
// one moment
export type MarkerLayer = Base & { kind: "marker"; label: string };
// read-only moments worked out from the other layers (the knife's sounds); `labels` names each (else "label n")
export type TicksLayer = Base & { kind: "ticks"; from: (e: ClipEdit) => number[]; label: string; labels?: (e: ClipEdit) => string[] };
export type LayerDef = SpanLayer | KeysLayer | CurveLayer | AudioLayer | MarkerLayer | TicksLayer;

// A value over time drawn on a bar (the portal's open-ness): a sample a frame from the trigger, 0 to about 1.2, cut after
// `until` frames. `range` maps [lo, hi] to the bar's height instead.
export type Curve = { values: number[]; until?: number; range?: [number, number]; color?: string; faint?: boolean };

// ---- a top-down map (the room's floor): shapes, points to drag (each on its constraint), lines and look wedges. x and
// z in metres; a yaw of 0 faces −z (the game's).
export type Pt = [number, number];
export type MapShape = { kind: "rect"; x: Pt; z: Pt; cls: string } | { kind: "line"; a: Pt; b: Pt; cls: string } | { kind: "dot"; at: Pt; cls: string };
export type Constraint =
  | { kind: "axis"; origin: Pt; dir: Pt; min: number; max: number; set: (e: ClipEdit, d: number) => void }
  | { kind: "polar"; origin: (e: ClipEdit, ctx: ClipCtx) => Pt; min: number; max: number; set: (e: ClipEdit, r: number, yaw: number, ctx: ClipCtx) => void }
  | { kind: "free"; set: (e: ClipEdit, at: Pt) => void };
export type MapDef = {
  bounds: { x: Pt; z: Pt };
  shapes: MapShape[];
  points: { id: string; label: (e: ClipEdit) => string; at: (e: ClipEdit, ctx: ClipCtx) => Pt; drag: Constraint; cls?: string }[];
  lines?: (e: ClipEdit, ctx: ClipCtx) => [Pt, Pt][];
  wedges?: (ctx: ClipCtx) => { at: Pt; yaw: number; half: number }[];
  caption?: string;
};

// ---- choices that change a clip's start (one portal or two, standing or walking): fed to prepare() through the context
export type Variant = { id: string; label: string; choices: { value: string; label: string }[]; default: string };

// What runs on the wall clock in the game (CSS transitions), drawn for the frame shown: `value(u)` for u 0..1 of the
// transition, from `start(e)` for `dur` seconds on a cubic-bezier `ease`.
export type WallClock = { selector: string; prop: string; start: (e: ClipEdit) => number; dur: number; ease: [number, number, number, number]; value: (u: number) => string; before?: string };

// The clip's own runtime state (the engine keeps one per clip): its variants' values, and whatever prepare() notes.
export type ClipCtx = { variant: (id: string) => string; vars: Record<string, any> };

// Running the game from inside prepare(): frames on the frozen clock, undrawn.
export type Runner = {
  run: (ok: () => boolean, maxSeconds: number, what: string) => Promise<void>; // until ok (throws past the limit)
  wait: (seconds: number) => Promise<void>;
  calm: () => void; // the player stood still
  ctx: ClipCtx;
};

export interface Clip {
  id: string;
  label: string; // in the clip switcher
  short: string; // the same, for narrow windows
  group: string; // the switcher's group ("Portals", "Opening")
  preparing: string; // the status while prepare() runs
  // The room the page must be in ("cistern": a page of its own, ?room=cistern; default the hall), and whether boot
  // leaves the loader and the opening alone (the opening's own clip).
  room?: "hall" | "cistern";
  keepOpening?: boolean;
  knife?: boolean; // the page loads the found knife (<Hands knife />, ours/handsRig.tsx): a page of its own too
  variants?: Variant[];
  moving?(ctx: ClipCtx): boolean;
  readsLive?: boolean; // the game reads its targets each frame, not once at the trigger (an edit replays from where it starts) // its start is in motion (walking): the player is not stopped after prepare()
  layers: LayerDef[]; // top to bottom
  setup?(): void; // makes what its targets write to (a copy of a gesture), before the defaults are read
  // From whatever the game is doing to the moment before the trigger, still and repeatable (the frozen clock).
  prepare(r: Runner): Promise<void>;
  trigger(ctx: ClipCtx, e: ClipEdit): void;
  apply?(e: ClipEdit, ctx: ClipCtx): void; // beyond the bindings
  // The on-screen hint at time t, if the clip changes it (the game's runs on the wall clock, so it is hidden here).
  hint?(e: ClipEdit, t: number, ctx: ClipCtx): { text: string; opacity: number } | null;
  wallClock?: WallClock[];
  map?: MapDef;
}

// ---- small helpers
export const ms = (s: number) => `${Math.round(s * 1000)}ms`;
export const n3 = (v: number) => String(+v.toFixed(3));
export const eq = (a: number, b: number) => Math.abs(a - b) < 5e-4;
const sameRec = (a: Record<string, number> = {}, b: Record<string, number> = {}) =>
  Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => k in b && eq(a[k], b[k]));
export const sameLayer = (a: LayerEdit, b: LayerEdit) =>
  eq(a.delay, b.delay) && eq(a.dur, b.dur) && (a.keys ?? []).length === (b.keys ?? []).length && (a.keys ?? []).every((t, i) => eq(t, b.keys![i])) &&
  sameRec(a.vals, b.vals) && (a.kv ?? []).length === (b.kv ?? []).length && (a.kv ?? []).every((r, i) => sameRec(r, b.kv![i]));
export const cloneEdit = (e: ClipEdit): ClipEdit => JSON.parse(JSON.stringify(e));
export type { ReactNode };
