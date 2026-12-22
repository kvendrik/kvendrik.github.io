// Workshop timeline: drives the real game to an exact frame after a clip's trigger, forward or back. The clip brings
// the game to its start (on the frozen clock, undrawn); then the whole state the animation touches is saved (the game's
// savers, gameState.ts, and the engine's own: the clock, the pending timers, the random seed). Frame f is then: put that
// back, run one frame (the moment of the trigger, drawn when f is 0), trigger, and run f frames more, drawing only the
// last. Going forward just runs on; going back starts again from the nearest saved checkpoint (one every 12 frames), so
// a scrub is a handful of frames. The engine knows no clip: each clip's checkpoints, context and variants live in its
// own track, and its edits are plain JSON (undone, saved, exported) applied through its bindings (layers/model.ts).
import { clock, freeze, getSeed, hooks, loadTimers, realRaf, realSetTimeout, saveTimers, seedRandom, setAudible, step } from "./clock";
import { handsCtl } from "../ours/handsRig";
import { cloneEdit, EDITS_VERSION, FPS, sameLayer, type Clip, type ClipCtx, type ClipEdit, type EditsFile, type LayerEdit, type Runner } from "./clip";
import { r3f, SAVERS } from "./gameState";
import { applyOf, changedFrom, changesOf, changeWords, copyOf, defaultsOf, rangeOf } from "./layers/model";
import { studio, type Overrides } from "../shared/data/studio";
import { tables } from "../shared/data/table";
import { LIVE } from "../ours/levelLive";
import { bundledLevel, LEVEL_INDEX, startLevelId } from "../ours/levels";
import { CLIP_DEFS, openingOf, parseBind, placeOf, type Place } from "../ours/clipBind";
import type { LevelFile } from "../ours/level";

const W = window as unknown as Record<string, any>;
const FRAME = 1000 / FPS;
const SEED = 20261204;

hooks.afterSkip = () => {
  const s = r3f();
  if (!s) return;
  s.scene.updateMatrixWorld();
  if (s.camera.parent === null) s.camera.updateMatrixWorld();
};
function snapshot() {
  return {
    game: SAVERS.map((s) => s.save()),
    t: clock.t, // the clock itself goes back too, so every time the game noted (timers, deadlines, the scene clock) holds
    timers: saveTimers(),
    seed: getSeed()
  };
}
type Snap = ReturnType<typeof snapshot>;
function load(s: Snap) {
  SAVERS.forEach((x, i) => x.load(s.game[i]));
  clock.t = s.t;
  loadTimers(s.timers);
  seedRandom(s.seed);
}

// ---- the store the panel reads
export type Status = "booting" | "preparing" | "ready" | "error";
const LS = "tw-animations-edits";
const LS_OLD = "tw-timeline-edits"; // (the page's name before: read once, moved over)
const LS_VARIANTS = "tw-animations-variants";
let clips: Clip[] = [];
export const clipList = () => clips;
export const S = {
  status: "booting" as Status,
  message: "Loading the game",
  clip: "",
  frame: 0,
  frames: 60, // the last frame on the ruler
  playing: false,
  speed: 1,
  loop: true,
  exact: true, // false if the hands could not be saved and put back exactly (an older hands.js)
  edits: {} as Record<string, ClipEdit>,
  base: {} as Record<string, ClipEdit>,
  variants: {} as Record<string, Record<string, string>>,
  version: 0
};
export const current = (): Clip => clips.find((c) => c.id === S.clip) ?? clips[0];
export const edit = () => S.edits[S.clip];
export const baseEdit = () => S.base[S.clip];
const subs = new Set<() => void>();
const emit = () => {
  S.version++;
  for (const l of subs) l();
};
export const subscribe = (l: () => void) => (subs.add(l), () => void subs.delete(l));
export const getVersion = () => S.version;
// A drag on the game's view, when a field asks for one ("Set from view"); null: the view takes no mouse.
export const view = { drag: null as null | ((dx: number, dy: number, phase: "start" | "move" | "end") => void) };
export function setViewDrag(fn: typeof view.drag) {
  if (view.drag === fn) return;
  view.drag = fn;
  emit();
}

// ---- each clip's track: its saved start and checkpoints, the frame the game is on for it, its context
type Track = { base: Snap | null; cps: Map<number, Snap>; cur: number; ctx: ClipCtx };
const tracks = new Map<string, Track>();
export function track(id = S.clip): Track {
  let t = tracks.get(id);
  if (!t) {
    const c = clips.find((x) => x.id === id);
    const ctx: ClipCtx = { vars: {}, variant: (v) => S.variants[id]?.[v] ?? c?.variants?.find((x) => x.id === v)?.default ?? "" };
    t = { base: null, cps: new Map(), cur: -1, ctx };
    tracks.set(id, t);
  }
  return t;
}
export const ctx = (id = S.clip) => track(id).ctx;
export const ruler = () => S.frames / FPS;

// ---- frames
function forward(T: Track, n: number) {
  for (let i = 1; i <= n; i++) {
    step(FRAME, i === n);
    T.cur++;
    if (T.cur % 12 === 0 && !T.cps.has(T.cur)) T.cps.set(T.cur, snapshot());
  }
}
function seekNow(f: number, redraw = false) {
  const T = track();
  if (!T.base) return;
  f = Math.max(0, Math.min(S.frames, Math.round(f)));
  if (f === T.cur && !redraw) return;
  if (f > T.cur && T.cur >= 0) forward(T, f - T.cur);
  else {
    let k = -1;
    for (const c of T.cps.keys()) if (c < f && c > k) k = c;
    if (k >= 0) {
      load(T.cps.get(k)!);
      T.cur = k;
      forward(T, f - k);
    } else {
      load(T.base);
      step(FRAME, f === 0);
      T.cur = 0;
      current().trigger(T.ctx, edit());
      if (f > 0) forward(T, f);
    }
  }
  S.frame = T.cur;
}
let pending: { f: number; redraw: boolean } | null = null;
// Seeks are put off to the next frame and merged, so a fast drag doesn't queue up replays.
export function seek(f: number, redraw = false) {
  pending = { f, redraw: redraw || !!pending?.redraw };
  if (!S.playing) S.frame = Math.max(0, Math.min(S.frames, Math.round(f)));
  emit();
}
export const redraw = () => seek(S.frame, true);
// The view changed size: the scene's own resize waits on a timer, which the frozen clock holds (and a replay would
// undo), so it is sized here at once, then the frame drawn again.
export function fitView() {
  const s = r3f(), root = document.getElementById("root");
  if (s && root) {
    const r = root.getBoundingClientRect();
    if (Math.round(r.width) !== Math.round(s.size.width) || Math.round(r.height) !== Math.round(s.size.height)) s.setSize(r.width, r.height, r.top, r.left);
  }
  redraw();
}

// ---- playing: game time at speed × real time, in whole frames
let acc = 0, last = 0;
const tick = (now: number) => {
  const dt = last ? Math.min(100, now - last) : 0;
  last = now;
  if (S.status === "ready") {
    if (pending) {
      const p = pending;
      pending = null;
      seekNow(p.f, p.redraw);
      emit();
    }
    if (S.playing) {
      acc += dt * S.speed;
      let n = Math.floor(acc / FRAME);
      acc -= n * FRAME;
      n = Math.min(n, 4);
      const T = track();
      if (n > 0) {
        if (T.cur + n > S.frames) {
          if (S.loop) {
            setAudible(S.speed === 1);
            seekNow(0);
          } else {
            seekNow(S.frames);
            S.playing = false;
            setAudible(false);
          }
        } else forward(T, n);
        S.frame = T.cur;
        emit();
      }
    }
  }
  realRaf(tick);
};
realRaf(tick);

export function play(on = !S.playing) {
  if (S.status !== "ready") return;
  if (on && track().cur >= S.frames) seekNow(0);
  S.playing = on;
  acc = 0;
  setAudible(on && S.speed === 1);
  emit();
}
export function setSpeed(v: number) {
  S.speed = v;
  setAudible(S.playing && v === 1);
  emit();
}
export const setLoop = (v: boolean) => { S.loop = v; emit(); };
export function stepBy(n: number) {
  if (S.playing) play(false);
  seek(S.frame + n);
}

// The frames from time t on are played again on the next seek (those before are kept).
export function invalidateFrom(t: number, id = S.clip) {
  const T = track(id), keep = Math.floor(t * FPS) - 1;
  for (const k of [...T.cps.keys()]) if (k > keep) T.cps.delete(k);
  T.cur = -1;
}

// ---- the studio (DATA.md): the edits that land in a data file (the opening's INTRO, CAST_TIMING) are this page's
// overrides of those tables: kept with the page's own, sent live to any open game tab, counted as unsaved until Save.
// What Save would write, table → path → value, from every clip's changes whose target lives in a file.
export function dataOverrides(): Record<string, Overrides> {
  const out: Record<string, Overrides> = {};
  for (const c of clips) {
    if (!S.base[c.id] || !S.edits[c.id]) continue;
    for (const ch of changesOf(c, S.edits[c.id], S.base[c.id])) if (ch.target.data) (out[ch.target.data.table] ??= {})[ch.target.data.path] = ch.value;
  }
  return out;
}
// A change in words, for the change list ("Opening › SAY_PLACE (intro.ts): 5.5 → 6").
export function dataWhy(table: string, path: string, from: unknown, to: unknown) {
  for (const c of clips)
    for (const d of c.layers)
      for (const b of d.bind ?? []) {
        const at = b.target.data;
        if (!at || at.table !== table || (path !== at.path && !path.startsWith(at.path + "."))) continue;
        const v = (x: unknown) => (x === undefined ? "(not set)" : typeof x === "number" ? String(+x.toFixed(4)) : JSON.stringify(x));
        return `Animations › ${c.label} › ${b.target.name}${path === at.path ? "" : " " + path.slice(at.path.length + 1)} (${b.target.file}): ${v(from)} → ${v(to)}${b.target.unit ? " " + b.target.unit : ""}`;
      }
  return undefined;
}
studio.join("animations", { owns: tables().filter((t) => t.page === "animations").map((t) => t.id), source: dataOverrides });

// ---- edits, and undo
const applyAll = () => { for (const c of clips) applyOf(c, S.edits[c.id], S.base[c.id], ctx(c.id)); };
type Undo = { clip: string; before: ClipEdit; after: ClipEdit; group?: string; at: number };
const undos: Undo[] = [], redos: Undo[] = [];
const save = () => {
  try {
    const out: Record<string, EditsFile> = {};
    for (const c of clips) out[c.id] = { clip: c.id, version: EDITS_VERSION, edits: S.edits[c.id] };
    localStorage.setItem(LS, JSON.stringify(out));
  } catch { /* not remembered */ }
  studio.publish();
};
// An edit's clip set to `next`: into the game, its frames from where it changes played again, remembered.
function commit(id: string, prev: ClipEdit, next: ClipEdit) {
  S.edits[id] = next;
  applyAll();
  const c = clips.find((x) => x.id === id)!;
  invalidateFrom(changedFrom(c, prev, next, ctx(id)), id);
  if (id === S.clip) {
    S.frames = Math.round(rangeOf(c, next, ctx(id)) * FPS);
    if (track().base) {
      const f = Math.min(S.frame, S.frames);
      if (S.playing) seekNow(f, true);
      else seek(f, true);
    }
  }
  save();
  emit();
}
// Change the clip's edit. `group` merges a run of changes (one drag, one slider) into one undo step.
export function setEdits(fn: (e: ClipEdit) => void, group?: string) {
  const before = cloneEdit(S.edits[S.clip]);
  const next = cloneEdit(before);
  fn(next);
  if (Object.keys(next).every((k) => before[k] && sameLayer(next[k], before[k]))) return;
  const top = undos[undos.length - 1], now = performance.now();
  if (group && top && top.group === group && top.clip === S.clip && now - top.at < 1500) {
    top.after = cloneEdit(next);
    top.at = now;
  } else undos.push({ clip: S.clip, before, after: cloneEdit(next), group, at: now });
  if (undos.length > 200) undos.shift();
  redos.length = 0;
  commit(S.clip, before, next);
}
let dragN = 0;
export const newGroup = (what: string) => `${what}#${++dragN}`; // one per drag
export const canUndo = () => undos.length > 0;
export const canRedo = () => redos.length > 0;
export function undo() {
  const u = undos.pop();
  if (!u) return;
  redos.push(u);
  commit(u.clip, S.edits[u.clip], cloneEdit(u.before));
}
export function redo() {
  const u = redos.pop();
  if (!u) return;
  undos.push(u);
  commit(u.clip, S.edits[u.clip], cloneEdit(u.after));
}
export const layerChanged = (layer: string) => !!edit()?.[layer] && !sameLayer(edit()[layer], baseEdit()[layer]);
export const resetLayer = (layer: string) => setEdits((e) => { e[layer] = cloneEdit({ x: baseEdit()[layer] }).x; });
export const resetAll = () => {
  const id = S.clip;
  for (const c of clips) if (c.id !== id && !c.layers.every((d) => !S.edits[c.id][d.id] || sameLayer(S.edits[c.id][d.id], S.base[c.id][d.id]))) {
    undos.push({ clip: c.id, before: cloneEdit(S.edits[c.id]), after: cloneEdit(S.base[c.id]), at: 0 });
    commit(c.id, S.edits[c.id], cloneEdit(S.base[c.id]));
  }
  setEdits((e) => { for (const k of Object.keys(e)) e[k] = cloneEdit({ x: S.base[id][k] }).x; });
};
const changesOfClip = (c: Clip) => changesOf(c, S.edits[c.id], S.base[c.id]);
export const count = () => clips.reduce((n, c) => n + changesOfClip(c).length, 0);
export function text() {
  const n = count();
  const lines = [`Animation timeline (${n ? `${n} changed` : "nothing changed"}; times in seconds from the trigger, ${FPS} fps)`];
  for (const c of clips) {
    const ch = changesOfClip(c);
    if (!ch.length) continue;
    lines.push(`${c.id}: ${changeWords(ch).join(", ")}`);
    for (const x of copyOf(ch)) lines.push("  " + x);
  }
  return lines.join("\n");
}
export function copy(): Promise<string> {
  const t = text();
  const done = () => t;
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(t).then(done, done);
  return Promise.resolve(t);
}
// The clip's edits as a file ({clip, version, edits}), and one read back (if it fits the clip).
export const exportEdits = (): EditsFile => ({ clip: S.clip, version: EDITS_VERSION, edits: cloneEdit(edit()) });
export function importEdits(f: unknown): string | null {
  const x = f as Partial<EditsFile>;
  if (!x || typeof x !== "object" || typeof x.clip !== "string" || !x.edits) return "Not an edits file";
  if (x.version !== EDITS_VERSION) return `Version ${x.version}: this page reads ${EDITS_VERSION}`;
  const c = clips.find((y) => y.id === x.clip);
  if (!c) return `No clip "${x.clip}" here`;
  if (!fits(x.edits, S.base[c.id])) return `It doesn't fit ${c.label} as it is now`;
  if (c.id !== S.clip) return `It is for ${c.label}: switch to it first`;
  setEdits((e) => { for (const k of Object.keys(e)) e[k] = cloneEdit({ x: x.edits![k] }).x; });
  return null;
}

// ---- getting to a clip's start: on the frozen clock, undrawn, so it is the same start on any machine
const sleep = (ms: number) => new Promise<void>((r) => realSetTimeout(r, ms));
// (QA pass 3, finding 18: under load a wall-clock wait ran out and said only "timed out"; each names what it waited for,
// and the waits on the game's first frames allow for a page drawing a frame every few seconds)
const until = async (ok: () => boolean, ms: number, what: string) => {
  const end = Date.now() + ms;
  while (!ok()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what} (${Math.round(ms / 1000)} s)`);
    await sleep(60);
  }
};
async function run(ok: () => boolean, max: number, what: string) {
  for (let i = 0; !ok(); i++) {
    if (i >= max * FPS) throw new Error("timed out: " + what);
    step(FRAME, false);
    if (i % 30 === 29) await sleep(0); // the page breathes
  }
}
const wait = (s: number) => { let n = 0; return run(() => n++ >= s * FPS, s + 1, "waiting"); };
const calm = () => W.__portalState?.state.vel.set(0, 0, 0);
async function prepare(c: Clip) {
  S.status = "preparing";
  S.message = c.preparing;
  S.playing = false;
  setAudible(false);
  emit();
  const T = track(c.id);
  T.cur = -1;
  T.base = null;
  T.cps = new Map();
  if (!clock.on) {
    freeze();
    await sleep(120); // the frame and the timers asked for before the freeze come in to wait for a step
    await until(() => clock.q.length > 0, 60000, "the game's first frame on the frozen clock");
  }
  W.__portalState?.state.keys.clear(); // (no key left held by a clip before: a walk)
  calm();
  await wait(0.25); // the scene clock catches up with the frozen one
  await c.prepare({ run, wait, calm, ctx: T.ctx } as Runner);
  if (!c.moving?.(T.ctx)) calm();
  seedRandom(SEED);
  step(FRAME, true);
  T.base = snapshot();
  S.frames = Math.round(rangeOf(c, edit(), T.ctx) * FPS);
  S.status = "ready";
  seekNow(0, true);
  S.frame = 0;
  emit();
}
let preparing: Promise<void> = Promise.resolve();
// One of the clip's variants changed: its start again.
export function setVariant(id: string, v: string) {
  const c = current();
  if (!c.variants?.some((x) => x.id === id) || ctx().variant(id) === v || S.status === "preparing") return;
  (S.variants[c.id] ??= {})[id] = v;
  try { localStorage.setItem(LS_VARIANTS, JSON.stringify(S.variants)); } catch { /* not remembered */ }
  preparing = preparing.then(() => prepare(c)).catch(fail);
  emit();
}
const fail = (e: unknown) => { S.status = "error"; S.message = String((e as Error)?.message ?? e); emit(); };
const roomOf = (c: Clip) => c.room ?? "hall";

// ---- where a clip plays (Studio M4): the hall, or a level. An opening plays in the level that names it (QA pass 3,
// finding 19: `?clip=intro` alone played in the hall); a clip with slots stays in the level the address names, on the
// pieces `?bind=` names (the Levels page's "Open in Animations": `?clip=knifeAll&level=<id>&bind=knife-1`); every
// other clip in its own room (`room`: the cistern, else the hall). The page's own place is its address's: `level=<id>`,
// or `room=cistern` (the level the game opens in), or the hall.
const Q = new URLSearchParams(location.search);
const pageLevel = (): string | null => Q.get("level") ?? (Q.get("room") === "cistern" ? startLevelId() : null);
const levelFile = (id: string): LevelFile | null => (id === LIVE.level.id ? LIVE.level : bundledLevel(id));
function openingLevel(id: string): string | null {
  const ids = [pageLevel(), startLevelId(), ...LEVEL_INDEX.levels.map((l) => l.id)].filter((x): x is string => !!x);
  for (const x of ids) {
    const l = levelFile(x);
    if (l && openingOf(l)?.clip === id) return x;
  }
  return null;
}
const hasSlots = (c: Clip) => Object.keys(CLIP_DEFS[c.id]?.slots ?? {}).length > 0;
// (a clip with slots in the address's level only when something there is bound to them: `?bind=`, or the level's own
// use of it; unbound, it plays where it always has)
const boundIn = (c: Clip, id: string) => {
  const l = levelFile(id) ?? workingCopy(id);
  return !!l && Object.keys(parseBind(l, c.id, Q.get("bind"))).length > 0;
};
export function placeFor(c: Clip): string {
  if (CLIP_DEFS[c.id]?.use === "opening") {
    const l = openingLevel(c.id);
    if (l) return l;
  }
  if (hasSlots(c) && Q.has("level") && boundIn(c, Q.get("level")!)) return Q.get("level")!;
  return roomOf(c) === "cistern" ? startLevelId() : "hall";
}
const pagePlace = () => pageLevel() ?? "hall";
// The page's address for a clip: its place, and the binds the page was opened with when it stays in that level.
function addressFor(c: Clip): string {
  const p = placeFor(c);
  const q = ["clip=" + encodeURIComponent(c.id)];
  const keep = p === pagePlace() && hasSlots(c) && Q.get("bind");
  if (p !== "hall") q.push(Q.has("level") || keep || p !== startLevelId() ? "level=" + encodeURIComponent(p) : "room=cistern");
  if (keep) q.push("bind=" + encodeURIComponent(Q.get("bind")!));
  q.push("noadapt");
  return location.pathname + "?" + q.join("&");
}
// What the page's clip acts on: its slots filled from `?bind=` against the page's level (the level as the game has it,
// or, for a piece added on the Levels page and not yet in the repo, that page's working copy in this browser).
export const where = { level: null as string | null, bind: {} as Record<string, string>, file: null as LevelFile | null };
function workingCopy(id: string): LevelFile | null {
  try {
    const t = (JSON.parse(localStorage.getItem("portals-levels") ?? "null") as { levels?: Record<string, string> } | null)?.levels?.[id];
    return t ? (JSON.parse(t) as LevelFile) : null;
  } catch {
    return null;
  }
}
function placeTheClip(c: Clip) {
  where.level = pagePlace() === "hall" ? null : pagePlace();
  where.bind = {};
  where.file = null;
  if (!where.level || !hasSlots(c)) return;
  const own = LIVE.level;
  const bind = parseBind(own, c.id, Q.get("bind"));
  const missing = Object.values(bind).some((v) => v !== "lure" && !placeOf(own, v) && !own.spots?.[v]);
  const copy = missing ? workingCopy(own.id) : null;
  where.file = copy ?? own;
  where.bind = copy ? parseBind(copy, c.id, Q.get("bind")) : bind;
}
// Where a slot of the page's clip is (null: not bound here; the clip plays where it always has).
export const boundPlace = (slot: string): Place | null => (where.file && where.bind[slot] ? placeOf(where.file, where.bind[slot]) : null);
const announce = (c: Clip) => studio.announce({ clip: c.id, room: roomOf(c), ...(where.level ? { level: where.level } : {}), at: Date.now() });

export function setClip(id: string) {
  if (id === S.clip && S.status === "ready") return;
  const c = clips.find((x) => x.id === id);
  if (!c) return;
  // a clip in another room (or one that needs the opening untouched, or the knife loaded) is a fresh page: the game
  // can't go back to its loader, changes room only by loading again, and builds the hands once (the edits are kept in
  // this browser)
  if (S.status !== "booting" && (placeFor(c) !== pagePlace() || c.keepOpening || current().keepOpening || !!c.knife !== !!current().knife)) {
    S.status = "preparing";
    S.message = "Loading " + c.label;
    emit();
    location.assign(addressFor(c));
    return;
  }
  S.clip = id;
  placeTheClip(c);
  announce(c);
  preparing = preparing.then(() => prepare(c)).catch(fail);
  emit();
}

// Saved edits are kept only where they still fit the clip (the same layers, the same number of keys).
const fits = (saved: ClipEdit | undefined, d: ClipEdit) =>
  !!saved && Object.keys(d).every((k) => saved[k] && typeof saved[k].delay === "number" && typeof saved[k].dur === "number" && (saved[k].keys ?? []).length === (d[k].keys ?? []).length &&
    (saved[k].kv ?? []).length === (d[k].kv ?? []).length && Object.keys(d[k].vals ?? {}).every((v) => typeof saved[k].vals?.[v] === "number") &&
    (d[k].kv ?? []).every((r, i) => Object.keys(r).every((v) => typeof saved[k].kv![i][v] === "number")));
const readSaved = (): Record<string, ClipEdit> => {
  try {
    const old = localStorage.getItem(LS_OLD);
    if (old !== null) {
      if (localStorage.getItem(LS) === null) localStorage.setItem(LS, old);
      localStorage.removeItem(LS_OLD);
    }
    const all = JSON.parse(localStorage.getItem(LS) ?? "{}") ?? {};
    // each clip's {clip, version, edits}, or (before) its edits alone
    return Object.fromEntries(Object.entries(all).map(([k, v]: [string, any]) => [k, v && typeof v === "object" && "version" in v ? (v.version === EDITS_VERSION ? v.edits : undefined) : v]));
  } catch {
    return {};
  }
};

// ---- boot: past the loader, the opening and the story, to the hall with the power his; then the first clip
export async function boot(list: Clip[]) {
  clips = list;
  S.clip = list[0].id;
  // a clip asked for in the wrong place (a hand-typed `?clip=intro`): the page again, where it plays
  {
    const asked = list.find((c) => c.id === Q.get("clip"));
    if (asked && placeFor(asked) !== pagePlace()) {
      S.message = "Loading " + asked.label + " where it plays";
      emit();
      location.replace(addressFor(asked));
      return;
    }
  }
  try { S.variants = JSON.parse(localStorage.getItem(LS_VARIANTS) ?? "{}") ?? {}; } catch { /* none */ }
  emit();
  try {
    await until(() => W.__portalReady === true && !!handsCtl.hands && !!W.__portalState, 240000, "the game to load");
    S.exact = !!(handsCtl.hands as any)._state;
    const saved = readSaved();
    for (const c of clips) {
      S.base[c.id] = defaultsOf(c);
      S.edits[c.id] = fits(saved[c.id], S.base[c.id]) ? (saved[c.id] as ClipEdit) : cloneEdit(S.base[c.id]);
    }
    applyAll();
    const want = new URLSearchParams(location.search).get("clip");
    if (want && clips.some((c) => c.id === want)) S.clip = want;
    placeTheClip(current());
    studio.publish();
    announce(current());
    if (current().keepOpening) {
      // the opening's own clip: the loader up, waiting for its click, in the cistern
      S.message = "Waiting for the loader";
      emit();
      await until(() => !!document.querySelector("#load.ready") && W.__intro?.phase === "waiting", 240000, "the loader's “Click to play”");
      preparing = prepare(current()).catch(fail);
      return;
    }
    S.message = "Skipping the opening";
    emit();
    await until(() => !!document.querySelector("#load.ready"), 20000, "the loader").catch(() => undefined);
    (document.getElementById("load") as HTMLElement | null)?.click();
    if (document.pointerLockElement) document.exitPointerLock();
    await sleep(300);
    W.__skipIntro?.();
    W.__storyCtl?.skip?.();
    handsCtl.marveled = true; // no first-hold look: straight to the gesture
    await until(() => W.__story?.phase === "free", 60000, "the power").catch(() => undefined);
    const s = W.__portalState.state;
    if (where.level) {
      // (a level: where it starts; the hall's spot may be inside its floor)
      const st = LIVE.level.room.start;
      s.feet.set(st.feet[0], st.feet[1], st.feet[2]);
      s.yaw = st.yaw;
    } else {
      s.feet.set(0, 0, 3);
      s.yaw = 0;
    }
    s.vel.set(0, 0, 0);
    s.pitch = -0.08;
    await sleep(1200);
    preparing = prepare(current()).catch(fail);
  } catch (e) {
    fail(e);
  }
}

export type { LayerEdit };
// for checks (tools/)
W.__timeline = { S, dataOverrides, seek, play, setSpeed, setClip, setVariant, setEdits, stepBy, text, count, clock, invalidateFrom, undo, redo, exportEdits, importEdits, get cur() { return track().cur; } };
