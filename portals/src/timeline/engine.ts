// Workshop timeline: drives the real game to an exact frame after a clip's trigger, forward or back. The clip brings
// the game to its start (on the frozen clock, undrawn); then the whole state the animation touches is saved: the
// portals, the player, the hands (their springs, sequences and clock), the hand controller, the scene clock, the clock
// itself, the pending timers and the random seed. Frame f is then: put that back, run one frame (the moment of the
// trigger, drawn when f is 0), trigger, and run f frames more, drawing only the last. Going forward just runs on; going
// back starts again from the nearest saved checkpoint (one every 12 frames), so a scrub is a handful of frames.
import { _roots } from "@react-three/fiber";
import { clock, freeze, getSeed, hooks, loadTimers, realRaf, realSetTimeout, saveTimers, seedRandom, setAudible, step } from "./clock";
import { handsCtl } from "../ours/handsRig";
import { cloneEdit, FPS, rangeOf, sameLayer, type Clip, type ClipEdit, type LayerEdit, type Runner } from "./clip";

const W = window as unknown as Record<string, any>;
const FRAME = 1000 / FPS;
const SEED = 20261204;

// ---- saving and putting back plain state (numbers, three.js vectors, typed arrays, plain objects)
const isMath = (v: any) => v && (v.isVector3 || v.isVector2 || v.isVector4 || v.isQuaternion || v.isColor || v.isEuler || v.isMatrix4);
const isPlain = (v: any) => v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype;
function cap(v: any, depth: number): any {
  if (v === null || typeof v !== "object") return v;
  if (ArrayBuffer.isView(v)) return (v as unknown as Float32Array).slice();
  if (isMath(v)) return v.clone();
  if (Array.isArray(v)) return depth > 0 ? v.map((x) => cap(x, depth - 1)) : v;
  if (isPlain(v) && depth > 0) {
    const o: any = {};
    for (const k of Object.keys(v)) o[k] = cap(v[k], depth - 1);
    return o;
  }
  return v; // anything else (meshes, sets, functions) is kept as the same object
}
function put(target: any, key: string | number, saved: any, depth: number) {
  const cur = target[key];
  if (saved === null || typeof saved !== "object") target[key] = saved;
  else if (ArrayBuffer.isView(saved)) {
    if (cur && ArrayBuffer.isView(cur) && (cur as any).length === (saved as any).length) (cur as any).set(saved);
    else target[key] = (saved as any).slice();
  } else if (isMath(saved)) {
    if (cur && cur.constructor === saved.constructor) cur.copy(saved);
    else target[key] = saved.clone();
  } else if (Array.isArray(saved) && depth > 0) {
    if (Array.isArray(cur) && cur.length === saved.length) saved.forEach((x, i) => put(cur, i, x, depth - 1));
    else target[key] = cap(saved, depth);
  } else if (isPlain(saved) && depth > 0) {
    if (isPlain(cur)) restore(cur, saved, depth - 1, false);
    else target[key] = cap(saved, depth);
  } else target[key] = saved;
}
function restore(target: any, saved: any, depth: number, prune: boolean) {
  if (prune) for (const k of Object.keys(target)) if (!(k in saved)) delete target[k];
  for (const k of Object.keys(saved)) put(target, k, saved[k], depth);
}

type Snap = ReturnType<typeof snapshot>;
const r3f = () => {
  const canvas = document.querySelector("#root canvas");
  const root = canvas && (_roots as Map<Element, { store: { getState: () => any } }>).get(canvas);
  return root ? root.store.getState() : null;
};
hooks.afterSkip = () => {
  const s = r3f();
  if (!s) return;
  s.scene.updateMatrixWorld();
  if (s.camera.parent === null) s.camera.updateMatrixWorld();
};
function snapshot() {
  const P = W.__portalState, H = handsCtl.hands as any, S = H?._state;
  return {
    portals: P.portals.map((p: any) => cap(p, 3)),
    state: cap(P.state, 2),
    feel: cap(P.feel, 2),
    hands: H ? H._tune.hands.map((h: any) => cap(h, 2)) : [],
    st: S ? cap(S.st, 2) : null,
    slots: S ? S.slots.map((s: any) => ({ ...s, from: s.from ? s.from.map((a: Float32Array) => a.slice()) : s.from })) : null,
    seq: H ? { cameraPitchOffset: H.cameraPitchOffset, cameraRollOffset: H.cameraRollOffset, cameraHeightOffset: H.cameraHeightOffset, cameraForwardOffset: H.cameraForwardOffset, busy: H.busy } : null,
    ctl: { input: { ...handsCtl.input }, marvelUntil: handsCtl.marvelUntil, momentToken: handsCtl.momentToken },
    elapsed: r3f()?.clock.elapsedTime ?? 0,
    oldTime: r3f()?.clock.oldTime ?? 0,
    t: clock.t, // the clock itself goes back too, so every time the game noted (timers, deadlines, the scene clock) holds
    timers: saveTimers(),
    seed: getSeed()
  };
}
function load(s: Snap) {
  const P = W.__portalState, H = handsCtl.hands as any, S = H?._state;
  P.portals.forEach((p: any, i: number) => s.portals[i] && restore(p, s.portals[i], 3, true));
  restore(P.state, s.state, 2, false);
  restore(P.feel, s.feel, 2, false);
  if (H) H._tune.hands.forEach((h: any, i: number) => s.hands[i] && restore(h, s.hands[i], 2, false));
  if (S && s.st) restore(S.st, s.st, 2, false);
  if (S && s.slots) S.slots.forEach((slot: any, i: number) => { const x = s.slots![i]; Object.assign(slot, { ...x, from: x.from ? x.from.map((a: Float32Array) => a.slice()) : x.from }); });
  if (H && s.seq) Object.assign(H, s.seq);
  Object.assign(handsCtl.input, s.ctl.input);
  handsCtl.marvelUntil = s.ctl.marvelUntil;
  handsCtl.momentToken = s.ctl.momentToken;
  clock.t = s.t;
  const st = r3f();
  if (st) { st.clock.elapsedTime = s.elapsed; st.clock.oldTime = s.oldTime; }
  loadTimers(s.timers);
  seedRandom(s.seed);
}

// ---- the store the panel reads
export type Status = "booting" | "preparing" | "ready" | "error";
const LS = "tw-timeline-edits";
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

// ---- frames
let base: Snap | null = null;
let cps = new Map<number, Snap>();
let cur = -1; // the frame the game is on (-1: not on the timeline)
function forward(n: number) {
  for (let i = 1; i <= n; i++) {
    step(FRAME, i === n);
    cur++;
    if (cur % 12 === 0 && !cps.has(cur)) cps.set(cur, snapshot());
  }
}
function seekNow(f: number, redraw = false) {
  if (!base) return;
  f = Math.max(0, Math.min(S.frames, Math.round(f)));
  if (f === cur && !redraw) return;
  if (f > cur && cur >= 0) forward(f - cur);
  else {
    let k = -1;
    for (const c of cps.keys()) if (c < f && c > k) k = c;
    if (k >= 0) {
      load(cps.get(k)!);
      cur = k;
      forward(f - k);
    } else {
      load(base);
      step(FRAME, f === 0);
      cur = 0;
      current().trigger();
      if (f > 0) forward(f);
    }
  }
  S.frame = cur;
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
      if (n > 0) {
        if (cur + n > S.frames) {
          if (S.loop) {
            setAudible(S.speed === 1);
            seekNow(0);
          } else {
            seekNow(S.frames);
            S.playing = false;
            setAudible(false);
          }
        } else forward(n);
        S.frame = cur;
        emit();
      }
    }
  }
  realRaf(tick);
};
realRaf(tick);

export function play(on = !S.playing) {
  if (S.status !== "ready") return;
  if (on && cur >= S.frames) seekNow(0);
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

// ---- edits
const applyAll = () => { for (const c of clips) c.apply(S.edits[c.id]); };
export function setEdits(fn: (e: ClipEdit) => void) {
  fn(S.edits[S.clip]);
  applyAll();
  cps = new Map();
  S.frames = Math.round(rangeOf(current(), edit()) * FPS);
  try { localStorage.setItem(LS, JSON.stringify(S.edits)); } catch { /* not remembered */ }
  if (base) {
    const f = Math.min(S.frame, S.frames);
    if (S.playing) seekNow(f, true);
    else seek(f, true);
  }
  emit();
}
export const layerChanged = (layer: string) => !!edit()?.[layer] && !sameLayer(edit()[layer], baseEdit()[layer]);
export const resetLayer = (layer: string) => setEdits((e) => { e[layer] = JSON.parse(JSON.stringify(baseEdit()[layer])); });
export const resetAll = () => {
  for (const c of clips) S.edits[c.id] = cloneEdit(S.base[c.id]);
  setEdits(() => undefined);
};
export const count = () => clips.reduce((n, c) => n + c.changes(S.edits[c.id], S.base[c.id]).length, 0);
export function text() {
  const n = count();
  const lines = [`Animation timeline (${n ? `${n} changed` : "nothing changed"}; times from the trigger, ${FPS} fps)`];
  for (const c of clips) {
    const ch = c.changes(S.edits[c.id], S.base[c.id]);
    if (!ch.length) continue;
    lines.push(`${c.id}: ${ch.join(", ")}`);
    for (const x of c.copyLines(S.edits[c.id], S.base[c.id])) lines.push("  " + x);
  }
  return lines.join("\n");
}
export function copy(): Promise<string> {
  const t = text();
  const done = () => t;
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(t).then(done, done);
  return Promise.resolve(t);
}

// ---- getting to a clip's start: on the frozen clock, undrawn, so it is the same start on any machine
const sleep = (ms: number) => new Promise<void>((r) => realSetTimeout(r, ms));
const until = async (ok: () => boolean, ms = 30000) => {
  const end = Date.now() + ms;
  while (!ok()) {
    if (Date.now() > end) throw new Error("timed out");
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
// a still, level view down the hall
const calm = () => W.__portalState?.state.vel.set(0, 0, 0);
const runner: Runner = { run, wait, calm };
async function prepare(c: Clip) {
  S.status = "preparing";
  S.message = c.preparing;
  S.playing = false;
  setAudible(false);
  emit();
  cur = -1;
  base = null;
  cps = new Map();
  if (!clock.on) {
    freeze();
    await sleep(120); // the frame and the timers asked for before the freeze come in to wait for a step
    await until(() => clock.q.length > 0, 5000);
  }
  calm();
  await wait(0.25); // the scene clock catches up with the frozen one
  await c.prepare(runner);
  calm();
  seedRandom(SEED);
  step(FRAME, true);
  base = snapshot();
  S.frames = Math.round(rangeOf(c, edit()) * FPS);
  S.status = "ready";
  seekNow(0, true);
  S.frame = 0;
  emit();
}
let preparing: Promise<void> = Promise.resolve();
const fail = (e: unknown) => { S.status = "error"; S.message = String((e as Error)?.message ?? e); emit(); };
export function setClip(id: string) {
  if (id === S.clip && S.status === "ready") return;
  const c = clips.find((x) => x.id === id);
  if (!c) return;
  S.clip = id;
  preparing = preparing.then(() => prepare(c)).catch(fail);
  emit();
}

// Saved edits are kept only where they still fit the clip (the same layers, the same number of keys).
const fits = (saved: ClipEdit | undefined, d: ClipEdit) =>
  !!saved && Object.keys(d).every((k) => saved[k] && typeof saved[k].delay === "number" && typeof saved[k].dur === "number" && (saved[k].keys ?? []).length === (d[k].keys ?? []).length);
const readSaved = (): Record<string, ClipEdit> => {
  try {
    return JSON.parse(localStorage.getItem(LS) ?? "{}") ?? {};
  } catch {
    return {};
  }
};

// ---- boot: past the loader, the opening and the story, to the hall with the power his; then the first clip
export async function boot(list: Clip[]) {
  clips = list;
  S.clip = list[0].id;
  emit();
  try {
    await until(() => W.__portalReady === true && !!handsCtl.hands && !!W.__portalState, 240000);
    S.exact = !!(handsCtl.hands as any)._state;
    const saved = readSaved();
    for (const c of clips) {
      S.base[c.id] = c.defaults();
      S.edits[c.id] = fits(saved[c.id], S.base[c.id]) ? (saved[c.id] as ClipEdit) : cloneEdit(S.base[c.id]);
    }
    applyAll();
    S.message = "Skipping the opening";
    emit();
    await until(() => !!document.querySelector("#load.ready"), 20000).catch(() => undefined);
    (document.getElementById("load") as HTMLElement | null)?.click();
    if (document.pointerLockElement) document.exitPointerLock();
    await sleep(300);
    W.__skipIntro?.();
    W.__storyCtl?.skip?.();
    handsCtl.marveled = true; // no first-hold look: straight to the gesture
    await until(() => W.__story?.phase === "free", 60000).catch(() => undefined);
    const s = W.__portalState.state;
    s.feet.set(0, 0, 3);
    s.vel.set(0, 0, 0);
    s.yaw = 0;
    s.pitch = -0.08;
    await sleep(1200);
    const want = new URLSearchParams(location.search).get("clip");
    if (want && clips.some((c) => c.id === want)) S.clip = want;
    preparing = prepare(current()).catch(fail);
  } catch (e) {
    fail(e);
  }
}

export type { LayerEdit };
// for checks (tools/)
W.__timeline = { S, seek, play, setSpeed, setClip, setEdits, stepBy, text, count, clock, get cur() { return cur; } };
