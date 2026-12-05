// Port (perf): one frame meter for the whole page, shared by the game's hidden readout (`?fps`, or I) and the workshop's
// meter (perfMeter.tsx); an adaptive-resolution safety net; and the frame recorder behind the workshop's Record button.
// Everything here runs once a frame and allocates nothing then: ring buffers and typed arrays made up front, the DOM
// touched at most four times a second.
//
// The safety net: if the frame rate stays under 60 for three seconds running, the drawing buffer's resolution steps down
// a notch (DPR × 0.9, 0.8, 0.7 of the pixel budget's ceiling, never above it); after a long spell back at 60 it tries the
// step above again, and if that falls short within a few seconds it waits twice as long before the next try. A notch is a
// tenth of the resolution, which on a Retina screen reads as nothing; only a machine that can't hold 60 ever gets there.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { flushSync } from "react-dom";
import { scenePhase } from "../shared/engine/quality";

// ---- the frame meter ------------------------------------------------------------------------------------------------
const RING = 512; // the last ~8 s at 60 fps (~4 s at 120)
const ring = new Float32Array(RING);
const sorted = new Float32Array(RING);
export const meter = {
  head: 0,
  count: 0,
  last: 0, // the last frame's time, ms
  fps: 0, // smoothed over ~0.5 s
  low1: 0, // the 1% low: the 99th percentile frame time over the ring, ms
  worst: 0, // the worst frame in the ring, ms
  draws: 0, // draw calls in the last frame (all passes: the scene, the portals' views, shadows, post)
  tris: 0,
  passes: 0, // renderer.render() calls in the last frame
  // read by the readouts; `version` moves on at most four times a second
  version: 0
};
/** The last `n` frame times, oldest first, into `out` (which must hold n). Returns how many were written. */
export function recentFrames(out: Float32Array, n = out.length) {
  const k = Math.min(n, meter.count);
  for (let i = 0; i < k; i++) out[i] = ring[(meter.head - k + i + RING) % RING];
  return k;
}

const readouts = new Set<() => void>();
export const onMeter = (fn: () => void) => {
  readouts.add(fn);
  return () => void readouts.delete(fn);
};

// ---- the quality step (resolution) ------------------------------------------------------------------------------------
export const STEPS = [1, 0.9, 0.8, 0.7];
const off = typeof location !== "undefined" && /[?&](noadapt|noperf)\b/.test(location.search);
export const quality = {
  step: 0,
  dpr: 1, // the DPR in use (set by main.tsx)
  // Held: no change of resolution (each one resizes the canvas and the render targets: a stall and a flash). The opening
  // holds it by itself, from the loader until the controls are the player's (see `heldNow`); `hold(true/false)` is for
  // any other shot that must not be cut into. A spell that was short of 60 while held steps down once, at the release.
  held: false,
  hold(on: boolean) {
    this.held = on;
  },
  listeners: new Set<(step: number) => void>(),
  set(step: number) {
    step = Math.max(0, Math.min(STEPS.length - 1, step));
    if (step === this.step) return;
    this.step = step;
    changedAt = performance.now();
    recorder.flag(FLAG.quality);
    pendingStep = step;
    console.info(`Portal resolution step ${step} (×${STEPS[step]})`);
  }
};
let changedAt = 0;
// (Door batch, the black frame as the slab starts: it was this, not the slab. QA's captures step the game at 20 fps, so
// the net stepped down ~3 s into play, about when the slab's wait ran out.) The step was judged after the frame was drawn
// (PerfProbe, priority 1000) and the canvas resized when React next got round to it, between frames: a resize clears the
// canvas, and the browser showed it cleared, one black frame. Now it is applied at the start of the next frame, before
// anything is drawn (PerfProbe's first callback, flushSync so the canvas has its new size before the frame renders).
let pendingStep = -1;
// the adaptive state: one-second windows
const judge = { t: 0, frames: 0, sum: 0, slow: 0, bad: 0, good: 0, upWait: 8, triedUpAt: -1e9 };
const BUDGET = 1000 / 54; // a window averaging slower than this (under ~54 fps) is short of 60
// the opening (intro.ts) runs from the loader's "Click to play" until it hands the controls over: held all through
const heldNow = () => quality.held || ((globalThis as unknown as { __intro?: { phase: string } }).__intro?.phase ?? "done") !== "done";
let wasHeld = false;
function judgeWindow(now: number) {
  const avg = judge.sum / Math.max(1, judge.frames);
  const over = avg > BUDGET || judge.slow > judge.frames * 0.25;
  const fine = avg < 17.2 && judge.slow <= 1;
  judge.t = judge.frames = judge.sum = judge.slow = 0;
  const held = heldNow();
  if (held !== wasHeld) {
    wasHeld = held;
    if (!off) console.info(held ? "Portal resolution held (the opening)" : `Portal resolution released at step ${quality.step}${judge.bad >= 3 ? ", short of 60 while held: one step down" : ""}`);
    // short of 60 through the end of the hold: the one step down now, at the hand-off, not mid-shot
    if (!held && !off && judge.bad >= 3 && quality.step < STEPS.length - 1) {
      judge.bad = judge.good = 0;
      quality.set(quality.step + 1);
      return;
    }
  }
  if (off || now - changedAt < 2500) return; // a change is let settle (targets reallocated) before it is judged
  judge.bad = over ? judge.bad + 1 : 0;
  judge.good = fine ? judge.good + 1 : 0;
  if (held) return; // counted, never acted on
  if (judge.bad >= 3 && quality.step < STEPS.length - 1) {
    // fell short soon after trying the step above: wait twice as long before trying again
    if (now - judge.triedUpAt < 10000) judge.upWait = Math.min(120, judge.upWait * 2);
    judge.bad = judge.good = 0;
    quality.set(quality.step + 1);
  } else if (judge.good >= judge.upWait && quality.step > 0) {
    judge.bad = judge.good = 0;
    judge.triedUpAt = now;
    quality.set(quality.step - 1);
  }
}

// ---- the probe: inside the Canvas, once ---------------------------------------------------------------------------
type Info = { render: { drawCalls: number; triangles: number; frameCalls: number } };
let lastAt = 0,
  shownAt = 0,
  fpsFrames = 0,
  fpsTime = 0;
const visible = () => typeof document === "undefined" || document.visibilityState === "visible";
export function PerfProbe() {
  const gl = useThree((s) => s.gl) as unknown as { info: Info };
  useEffect(() => {
    // a hidden tab stops the frames; the gap when it comes back is not a frame
    const vis = () => {
      lastAt = 0;
    };
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, []);
  // Before every other frame callback: a resolution step judged last frame, applied before this one is drawn.
  useFrame(() => {
    if (pendingStep < 0) return;
    const step = pendingStep;
    pendingStep = -1;
    flushSync(() => {
      for (const l of quality.listeners) l(step);
    });
  }, -1000);
  // After every other frame callback (the post stack renders at priority 1): the frame's draw calls are all in.
  useFrame(() => {
    const info = gl.info.render;
    perfTick(performance.now(), info.drawCalls, info.triangles, info.frameCalls);
  }, 1000);
  return null;
}

/** One frame's measure (PerfProbe calls it after every other frame callback; exported for tests). */
export function perfTick(now: number, draws: number, tris: number, passes: number) {
  const dt = lastAt ? now - lastAt : 0;
  lastAt = now;
  meter.draws = draws;
  meter.tris = tris;
  meter.passes = passes;
  if (dt <= 0) return;
  meter.last = dt;
  ring[meter.head] = dt;
  meter.head = (meter.head + 1) % RING;
  if (meter.count < RING) meter.count++;
  fpsFrames++;
  fpsTime += dt;
  recorder.frame(now, dt);
  // the safety net judges only play (not the loader's warm-up), in a visible tab, and not the long gap of a pause
  if (scenePhase.current === "live" && visible() && dt < 250) {
    judge.t += dt;
    judge.frames++;
    judge.sum += dt;
    if (dt > 20) judge.slow++;
    if (judge.t >= 1000) judgeWindow(now);
  }
  if (now - shownAt < 250 || readouts.size === 0) return;
  shownAt = now;
  // fps over the last ~0.5 s, eased so the digits don't jitter
  const fps = (1000 * fpsFrames) / Math.max(1, fpsTime);
  meter.fps = meter.fps ? meter.fps + (fps - meter.fps) * 0.6 : fps;
  fpsFrames = fpsTime = 0;
  const k = Math.min(meter.count, RING);
  for (let i = 0; i < k; i++) sorted[i] = ring[i];
  const view = sorted.subarray(0, k);
  view.sort();
  meter.low1 = k ? view[Math.min(k - 1, Math.floor(k * 0.99))] : 0;
  meter.worst = k ? view[k - 1] : 0;
  meter.version++;
  for (const fn of readouts) fn();
}

// ---- the hidden readout in the game: ?fps, or I --------------------------------------------------------------------
export function mountReadout(el: HTMLElement | null, extra: () => string) {
  if (!el) return;
  let on = /[?&]fps\b/.test(location.search);
  let stop: (() => void) | null = null;
  const paint = () => {
    el.textContent = `${Math.round(meter.fps)} fps · 1% low ${meter.low1.toFixed(1)} ms · ${meter.draws} draws · ${meter.passes} passes · quality ${quality.step === 0 ? "full" : "−" + quality.step} (DPR ${quality.dpr.toFixed(2)}) · ${extra()}`;
  };
  const apply = () => {
    el.hidden = !on;
    // top left, clear of the hints at the bottom; a soft shadow to read over bright stone
    Object.assign(el.style, { fontVariantNumeric: "tabular-nums", top: "max(14px, env(safe-area-inset-top, 0px))", bottom: "auto", right: "16px", textShadow: "0 1px 2px rgba(0,0,0,0.6)" });
    if (on && !stop) stop = onMeter(paint);
    if (!on && stop) {
      stop();
      stop = null;
    }
    if (on) paint();
  };
  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyI" && !e.repeat) {
      on = !on;
      apply();
    }
  });
  apply();
}

// ---- the recorder (the workshop's Record button) -------------------------------------------------------------------
export const FLAG = {
  cast: 1, // a portal thrown or landed
  close: 2, // a portal closed or taken back
  summon: 4, // a portal called up
  through: 8, // stepped through a portal
  door: 16, // came through the top door (the loop)
  compile: 32, // a shader or pipeline was built this frame
  texture: 64, // a texture was created or a large one uploaded
  longtask: 128, // the main thread was busy 50 ms or more (GC shows up here, among other things)
  hidden: 256, // the tab was hidden
  unlocked: 512, // the cursor wasn't captured (paused, Esc)
  quality: 1024, // the safety net changed the resolution step
  resize: 2048 // the window was resized
} as const;
const CHUNK = 16384;
const MAX_FRAMES = 30 * 60 * 120; // 30 minutes at 120 fps
const MAX_MS = 30 * 60 * 1000;
type Chunk = {
  t: Float32Array;
  dt: Float32Array;
  x: Int32Array;
  y: Int32Array;
  z: Int32Array;
  yaw: Int16Array;
  pitch: Int16Array;
  room: Uint8Array;
  step: Uint8Array;
  draws: Uint16Array;
  q: Uint8Array;
  open: Uint8Array;
  flags: Uint16Array;
};
const makeChunk = (): Chunk => ({
  t: new Float32Array(CHUNK),
  dt: new Float32Array(CHUNK),
  x: new Int32Array(CHUNK),
  y: new Int32Array(CHUNK),
  z: new Int32Array(CHUNK),
  yaw: new Int16Array(CHUNK),
  pitch: new Int16Array(CHUNK),
  room: new Uint8Array(CHUNK),
  step: new Uint8Array(CHUNK),
  draws: new Uint16Array(CHUNK),
  q: new Uint8Array(CHUNK),
  open: new Uint8Array(CHUNK),
  flags: new Uint16Array(CHUNK)
});

type PortalLike = { state: string; seamless?: boolean };
type GameState = {
  state: { feet: { x: number; y: number; z: number }; yaw: number; pitch: number };
  portals: PortalLike[];
  room: { current: { name: string } };
};
const g = globalThis as unknown as {
  __portalState?: GameState;
  __story?: { phase: string };
  __intro?: { phase: string };
  __doorLoop?: { phase: string; loops: number };
  __portalGL?: { backend?: Record<string, unknown> };
};
const PORTAL_EVENTS: [string, number][] = [
  ["portal:thrown", FLAG.cast],
  ["portal:landed", FLAG.cast],
  ["portal:closed", FLAG.close],
  ["portal:summoned", FLAG.summon],
  ["portal:through", FLAG.through]
];

export const recorder = {
  on: false,
  chunks: [] as Chunk[],
  n: 0,
  t0: 0,
  pending: 0, // flags for the next recorded frame
  rooms: [] as string[],
  steps: [] as string[],
  loops: -1,
  header: null as null | Record<string, unknown>,
  settings: () => "",
  stopped: false,
  flag(f: number) {
    if (this.on) this.pending |= f;
  },
  index(list: string[], s: string) {
    let i = list.indexOf(s);
    if (i < 0) {
      if (list.length >= 255) return 255;
      list.push(s);
      i = list.length - 1;
    }
    return i;
  },
  frame(now: number, dt: number) {
    if (!this.on) return;
    const i = this.n;
    if (i >= MAX_FRAMES || now - this.t0 > MAX_MS) {
      this.stop();
      return;
    }
    const c = i % CHUNK;
    if (c === 0 && this.chunks.length <= i / CHUNK) this.chunks.push(makeChunk());
    const k = this.chunks[(i / CHUNK) | 0];
    const P = g.__portalState;
    k.t[c] = now - this.t0;
    k.dt[c] = dt;
    let flags = this.pending;
    this.pending = 0;
    if (P) {
      const f = P.state.feet;
      k.x[c] = Math.round(f.x * 100);
      k.y[c] = Math.round(f.y * 100);
      k.z[c] = Math.round(f.z * 100);
      let yaw = (P.state.yaw * 180) / Math.PI;
      yaw -= Math.round(yaw / 360) * 360;
      k.yaw[c] = Math.round(yaw * 10);
      k.pitch[c] = Math.round(((P.state.pitch * 180) / Math.PI) * 10);
      k.room[c] = this.index(this.rooms, P.room.current.name);
      let open = 0;
      for (const p of P.portals) if (p.state !== "off" && !p.seamless) open++; // (the door loop's doorway pair not counted)
      k.open[c] = open;
    }
    // the story step: the opening, the lure, the power, play, or the door loop's stage
    const intro = g.__intro?.phase;
    const door = g.__doorLoop;
    const step = intro && intro !== "done" && intro !== "off" ? "intro:" + intro : door && door.phase !== "idle" ? "door:" + door.phase : g.__story?.phase ?? "";
    k.step[c] = this.index(this.steps, step);
    if (door) {
      if (this.loops >= 0 && door.loops !== this.loops) flags |= FLAG.door;
      this.loops = door.loops;
    }
    if (document.visibilityState !== "visible") flags |= FLAG.hidden;
    if (!document.pointerLockElement) flags |= FLAG.unlocked;
    k.draws[c] = Math.min(65535, meter.draws);
    k.q[c] = quality.step;
    k.flags[c] = flags;
    this.n++;
  },
  async start(settings?: () => string) {
    if (this.on) return;
    if (settings) this.settings = settings;
    this.chunks = [];
    this.n = 0;
    this.rooms = [];
    this.steps = [];
    this.loops = -1;
    this.pending = 0;
    this.stopped = false;
    this.t0 = performance.now();
    this.header = await sessionHeader(this.settings());
    hookRenderer();
    listen(true);
    this.on = true;
  },
  stop() {
    if (!this.on) return;
    this.on = false;
    this.stopped = true;
    listen(false);
    for (const l of this.listeners) l();
  },
  listeners: new Set<() => void>(),
  /** Column `k` for frames 0..n-1, as a plain array (only at export). */
  column<K extends keyof Chunk>(key: K): number[] {
    const out: number[] = new Array(this.n);
    for (let i = 0; i < this.n; i++) out[i] = this.chunks[(i / CHUNK) | 0][key][i % CHUNK];
    return out;
  }
};

// event listeners and observers live only while recording
const onPortal = (e: Event) => {
  for (const [name, f] of PORTAL_EVENTS) if (e.type === name) recorder.flag(f);
};
const onResize = () => recorder.flag(FLAG.resize);
let longTasks: PerformanceObserver | null = null;
function listen(on: boolean) {
  for (const [name] of PORTAL_EVENTS) (on ? addEventListener : removeEventListener)(name, onPortal);
  (on ? addEventListener : removeEventListener)("resize", onResize);
  if (on && typeof PerformanceObserver !== "undefined") {
    try {
      longTasks = new PerformanceObserver(() => recorder.flag(FLAG.longtask));
      longTasks.observe({ type: "longtask", buffered: false });
    } catch {
      longTasks = null;
    }
  } else if (!on && longTasks) {
    longTasks.disconnect();
    longTasks = null;
  }
}

// Shader and pipeline builds, texture creation and large uploads, flagged on the frame they happen in. Wrapped once,
// for good (a wrapper per build or upload, never per frame); harmless while not recording.
let hooked = false;
function hookRenderer() {
  const be = g.__portalGL?.backend as Record<string, unknown> | undefined;
  if (hooked || !be) return;
  hooked = true;
  const wrap = (k: string, test: (a: unknown) => boolean, f: number) => {
    const orig = be[k];
    if (typeof orig !== "function") return;
    be[k] = function (this: unknown, ...a: unknown[]) {
      if (recorder.on && test(a[0])) recorder.flag(f);
      return (orig as (...x: unknown[]) => unknown).apply(this, a);
    };
  };
  const yes = () => true;
  wrap("createProgram", yes, FLAG.compile);
  wrap("createRenderPipeline", yes, FLAG.compile);
  wrap("createComputePipeline", yes, FLAG.compile);
  wrap("createTexture", yes, FLAG.texture);
  wrap("updateTexture", (t) => {
    const img = (t as { image?: { width?: number; height?: number } } | undefined)?.image;
    return !!img && (img.width ?? 0) * (img.height ?? 0) >= 512 * 512;
  }, FLAG.texture);
}

// The session, once: the device and GPU as the browser describes them, the screen, and the build. No time zone, locale
// or anything else about the person.
async function sessionHeader(settings: string) {
  let gpu: Record<string, string> | null = null;
  try {
    const nav = navigator as unknown as { gpu?: { requestAdapter: () => Promise<{ info?: Record<string, string> } | null> } };
    const a = nav.gpu ? await nav.gpu.requestAdapter() : null;
    if (a?.info) gpu = { vendor: a.info.vendor, architecture: a.info.architecture, device: a.info.device, description: a.info.description };
  } catch {
    gpu = null;
  }
  const canvas = document.querySelector("#root canvas") as HTMLCanvasElement | null;
  const script = [...document.scripts].map((s) => s.src).find((s) => /(app|workshop)\.js/.test(s)) ?? "";
  const renderer = (globalThis as unknown as { __portalRenderer?: string }).__portalRenderer ?? "";
  return {
    userAgent: navigator.userAgent,
    gpu,
    renderer,
    screen: { width: screen.width, height: screen.height },
    window: { width: innerWidth, height: innerHeight },
    devicePixelRatio,
    canvas: canvas ? { width: canvas.width, height: canvas.height } : null,
    dpr: quality.dpr,
    build: (script.match(/[?&]v=([0-9a-f]+)/) ?? [])[1] ?? script.split("/").pop() ?? "",
    page: location.pathname.split("/").filter(Boolean).pop() ?? "",
    settings
  };
}

// ---- exporting ------------------------------------------------------------------------------------------------------
const pad = (n: number) => String(n).padStart(2, "0");
export function traceName() {
  const d = new Date();
  return `portals-trace-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}
function refreshHz(dts: number[]) {
  const s = dts.filter((x) => x > 2 && x < 100).sort((a, b) => a - b);
  if (!s.length) return 0;
  return Math.round(1000 / s[Math.floor(s.length * 0.25)]);
}
export function traceJson() {
  const r = recorder;
  const cols: Record<string, number[]> = {};
  for (const k of ["t", "dt", "x", "y", "z", "yaw", "pitch", "room", "step", "draws", "q", "open", "flags"] as const) cols[k] = r.column(k);
  cols.t = cols.t.map((v) => Math.round(v * 10) / 10);
  cols.dt = cols.dt.map((v) => Math.round(v * 100) / 100);
  return {
    format: "portals-trace/1",
    units: { t: "ms since start", dt: "ms", x: "cm", y: "cm (feet)", z: "cm", yaw: "0.1 deg", pitch: "0.1 deg", q: "resolution step (0 = full; DPR x 1, 0.9, 0.8, 0.7)" },
    header: { ...r.header, refreshHz: refreshHz(cols.dt), frames: r.n, steps: STEPS },
    rooms: r.rooms,
    steps: r.steps,
    flags: FLAG,
    columns: cols
  };
}
/** The trace as a file to save: gzipped where the browser can. */
export async function traceFile(): Promise<{ blob: Blob; name: string }> {
  const text = JSON.stringify(traceJson());
  const name = traceName();
  const CS = (globalThis as unknown as { CompressionStream?: new (f: string) => GenericTransformStream }).CompressionStream;
  if (CS) {
    try {
      const stream = new Blob([text]).stream().pipeThrough(new CS("gzip") as unknown as TransformStream<Uint8Array, Uint8Array>);
      const blob = await new Response(stream).blob();
      return { blob: new Blob([blob], { type: "application/gzip" }), name: name + ".json.gz" };
    } catch {
      /* plain */
    }
  }
  return { blob: new Blob([text], { type: "application/json" }), name: name + ".json" };
}
export async function downloadTrace() {
  const { blob, name } = await traceFile();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

const FLAG_NAMES = Object.entries(FLAG) as [string, number][];
const flagText = (f: number) => FLAG_NAMES.filter(([, b]) => f & b).map(([k]) => k).join(" ");
const clock = (ms: number) => {
  const s = ms / 1000;
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
};
/** A short text summary: what to paste when the file can't be sent. */
export function traceSummary() {
  const r = recorder;
  const n = r.n;
  if (!n) return "Portals trace: nothing recorded.";
  const dt = r.column("dt"),
    t = r.column("t"),
    room = r.column("room"),
    step = r.column("step"),
    flags = r.column("flags"),
    x = r.column("x"),
    y = r.column("y"),
    z = r.column("z"),
    q = r.column("q");
  // pauses (a hidden tab, a gap of a second or more, unless every frame is that slow) aren't play; frames with the cursor
  // free still are (only flagged)
  const shown = [...dt.keys()].filter((i) => !(flags[i] & FLAG.hidden)).map((i) => dt[i]).sort((a, b) => a - b);
  const gap = Math.max(1000, 10 * (shown[shown.length >> 1] ?? 0));
  const play = [...dt.keys()].filter((i) => !(flags[i] & FLAG.hidden) && dt[i] < gap);
  const total = play.reduce((a, i) => a + dt[i], 0);
  const s = play.map((i) => dt[i]).sort((a, b) => a - b);
  const p99 = s.length ? s[Math.min(s.length - 1, Math.floor(s.length * 0.99))] : 0;
  const worst = [...play].sort((a, b) => dt[b] - dt[a]).slice(0, 5);
  const h = r.header ?? {};
  const gpu = (h.gpu as Record<string, string> | null) ?? null;
  const cv = h.canvas as { width: number; height: number } | null;
  const lines = [
    `Portals trace ${traceName().slice(14)} · ${clock(t[n - 1])} · ${n} frames (${play.length} in play)`,
    `Device: ${String(h.userAgent ?? "").replace(/^Mozilla\/5\.0 /, "")}`,
    `GPU: ${gpu ? [gpu.vendor, gpu.architecture, gpu.device, gpu.description].filter(Boolean).join(" ") : "unknown"} · ${h.renderer} · window ${(h.window as { width: number })?.width}x${(h.window as { height: number })?.height} @${h.devicePixelRatio} · canvas ${cv ? cv.width + "x" + cv.height : "?"} · ~${refreshHz(dt)} Hz`,
    `Average ${total ? ((1000 * play.length) / total).toFixed(1) : "?"} fps · 1% low ${p99.toFixed(1)} ms · resolution steps used: ${[...new Set(q)].sort().join(", ")}`,
    "Worst frames:"
  ];
  worst.forEach((i, k) => {
    lines.push(`  ${k + 1}. ${dt[i].toFixed(1)} ms at ${clock(t[i])} · ${r.rooms[room[i]] ?? "?"} / ${r.steps[step[i]] ?? "?"} · (${(x[i] / 100).toFixed(1)}, ${(y[i] / 100).toFixed(1)}, ${(z[i] / 100).toFixed(1)})${flags[i] ? " · " + flagText(flags[i]) : ""}`);
  });
  const below = new Map<string, number>(),
    inRoom = new Map<string, number>();
  for (const i of play) {
    const name = r.rooms[room[i]] ?? "?";
    inRoom.set(name, (inRoom.get(name) ?? 0) + dt[i]);
    if (dt[i] > 20) below.set(name, (below.get(name) ?? 0) + dt[i]);
  }
  lines.push(
    "Below 50 fps, by room: " +
      [...inRoom].map(([name, ms]) => `${name} ${((below.get(name) ?? 0) / 1000).toFixed(1)} s of ${(ms / 1000).toFixed(0)} s (${((100 * (below.get(name) ?? 0)) / ms).toFixed(1)}%)`).join(" · ")
  );
  return lines.join("\n");
}
