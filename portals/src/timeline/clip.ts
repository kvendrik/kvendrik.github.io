// Workshop timeline: what an animation (a clip) gives the timeline. The engine, the clock and the panel know nothing
// about portals or hands; each clip (clips/*.ts) says how to reach its start, how to play it, what its layers are and
// what the timeline may change about them, and how to write those changes up. See TIMELINE.md.
// Times are seconds from the trigger (the press of Q for the portal's two), at FPS frames a second.

export const FPS = 60;

// What the timeline may change about one layer: when it starts (after the trigger) and how long it takes. A layer
// with keys (a hands.js gesture) has them as times from its own start, the last one its end, so `dur` is that last key.
export type LayerEdit = { delay: number; dur: number; keys?: number[] };
export type ClipEdit = Record<string, LayerEdit>;

export type Mark = { t: number; label: string };
// How a layer sits on the timeline: from `start` to `end` (past start + dur when it runs on: a sound's release, a
// spring settling), and its named moments.
export type Span = { start: number; end: number; marks: Mark[] };

export type LayerDef = {
  id: string;
  name: string;
  color: string; // a CSS colour (timeline.css has the four the portal uses)
  editable: boolean; // false: shown for timing only (the hint)
  note: string; // where it lives in the game
  keyNames?: string[]; // a layer with keys: their names, the last its end
  minDur?: number; // the shortest it may be stretched to (default 2 frames)
  barLabel?: string; // written on its bar
  summary?: (e: LayerEdit) => string; // its offset and length in words, beside its name (default "delay ms · dur ms")
  curve?: (e: ClipEdit, seconds: number) => Curve; // drawn on its bar
};

// A layer's value over time, for drawing on its bar (the portal's open-ness): one sample a frame from the trigger,
// 0 to about 1.2, cut after `until` frames when the rest is flat.
export type Curve = { values: number[]; until?: number };

// Running the game from inside prepare(): frames on the frozen clock, undrawn.
export type Runner = {
  run: (ok: () => boolean, maxSeconds: number, what: string) => Promise<void>; // until ok (throws past the limit)
  wait: (seconds: number) => Promise<void>;
  calm: () => void; // the player stood still, looking where the timeline looks
};

export interface Clip {
  id: string;
  label: string; // the animation switch
  short: string; // the same, for narrow windows
  preparing: string; // the status while prepare() runs
  layers: LayerDef[]; // top to bottom
  // The game's own timings (read from its tables at the time of the call): what Reset puts back.
  defaults(): ClipEdit;
  // From whatever the game is doing to the moment before the trigger, still and repeatable. The engine freezes the
  // clock before, and saves the state after.
  prepare(r: Runner): Promise<void>;
  // The trigger (the press of Q).
  trigger(): void;
  // The edits into the running game, so the next trigger plays them.
  apply(e: ClipEdit): void;
  spans(e: ClipEdit): Record<string, Span>;
  // What changed, in a few words each ("portal.offset +50ms"): counted, and the first line of the clip's block.
  changes(e: ClipEdit, d: ClipEdit): string[];
  // How to make the changes in the game's source: the rest of the clip's block in Copy edits.
  copyLines(e: ClipEdit, d: ClipEdit): string[];
  // The on-screen hint, if the clip changes it, at time t (the game's own is hidden: it runs on the wall clock).
  hint?(e: ClipEdit, t: number): { text: string; opacity: number } | null;
}

// ---- small helpers the clips share
export const ms = (s: number) => `${Math.round(s * 1000)}ms`;
export const sgn = (s: number) => (s >= 0 ? "+" : "−") + ms(Math.abs(s));
export const n3 = (v: number) => String(+v.toFixed(3));
export const eq = (a: number, b: number) => Math.abs(a - b) < 5e-4;
export const sameLayer = (a: LayerEdit, b: LayerEdit) =>
  eq(a.delay, b.delay) && eq(a.dur, b.dur) && (a.keys ?? []).length === (b.keys ?? []).length && (a.keys ?? []).every((t, i) => eq(t, b.keys![i]));
export const cloneEdit = (e: ClipEdit): ClipEdit => JSON.parse(JSON.stringify(e));
// Everything the clip's layers reach, plus a beat: the length of the ruler (at least a second).
export const rangeOf = (c: Clip, e: ClipEdit) => {
  const L = c.spans(e);
  const end = Math.max(...Object.values(L).map((s) => s.end));
  return Math.max(1, Math.ceil((end + 0.1) * 10) / 10);
};
