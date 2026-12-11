// Workshop timeline (the Animations page, workshop/animations): the game on a clock we drive, on the principle of tools/fixedstep.js. Imported before
// the game, so everything the game makes sees it. Until freeze() the page runs as usual; frozen, performance.now()
// stands still, the page's requestAnimationFrame callbacks and the timers it sets wait, and step() runs one exact frame:
// the clock moved on, due timers fired, then the frame (the game's update and, unless told not to, its render).
// Also here: a master gain in front of every AudioContext's speakers (so scrubbing is silent), and a seedable
// Math.random (so a replayed frame is the same frame).

type Timer = { at: number; cb: (...a: unknown[]) => void; args: unknown[]; every: number };

const realNow = performance.now.bind(performance);
export const realRaf = window.requestAnimationFrame.bind(window);
export const realSetTimeout = window.setTimeout.bind(window);
export const realClearTimeout = window.clearTimeout.bind(window);
const realSI = window.setInterval.bind(window), realCI = window.clearInterval.bind(window);

export const clock = {
  on: false,
  t: 0,
  q: [] as FrameRequestCallback[],
  timers: new Map<number, Timer>(),
  tid: 7e6,
  rid: 3e6,
  frames: 0,
  skipping: false
};
const C = clock;

performance.now = () => (C.on ? C.t : realNow());
// (a callback asked for before the freeze but due after it waits for the next step, as one asked for while frozen)
window.requestAnimationFrame = (cb) => {
  if (!C.on) return realRaf((t) => (C.on ? void C.q.push(cb) : cb(t)));
  C.q.push(cb);
  return C.rid++;
};
const virt = (cb: Timer["cb"], d: unknown, args: unknown[], every: number) => {
  const id = C.tid++;
  C.timers.set(id, { at: C.t + Math.max(0, Number(d) || 0), cb, args, every });
  return id;
};
window.setTimeout = ((cb: TimerHandler, d?: number, ...args: unknown[]) =>
  typeof cb !== "function" ? realSetTimeout(cb, d, ...args)
  : C.on ? virt(cb as Timer["cb"], d, args, 0)
  : realSetTimeout(() => (C.on ? virt(cb as Timer["cb"], 0, args, 0) : (cb as Timer["cb"])(...args)), d)) as typeof window.setTimeout;
window.setInterval = ((cb: TimerHandler, d?: number, ...args: unknown[]) =>
  C.on && typeof cb === "function" ? virt(cb as Timer["cb"], d, args, Math.max(1, Number(d) || 0)) : realSI(cb, d, ...args)) as typeof window.setInterval;
window.clearTimeout = ((id?: number) => (id !== undefined && C.timers.delete(id) ? undefined : realClearTimeout(id))) as typeof window.clearTimeout;
window.clearInterval = ((id?: number) => (id !== undefined && C.timers.delete(id) ? undefined : realCI(id))) as typeof window.clearInterval;

const runTimers = () => {
  for (let guard = 0; guard < 1000; guard++) {
    let best: Timer | null = null, bestId = 0;
    for (const [id, x] of C.timers) if (x.at <= C.t && (!best || x.at < best.at || (x.at === best.at && id < bestId))) { best = x; bestId = id; }
    if (!best) return;
    if (best.every) best.at += best.every;
    else C.timers.delete(bestId);
    try { best.cb(...best.args); } catch (e) { console.error("anim clock timer", e); }
  }
};

// Every render call is skipped while `skipping`: the game updates, nothing is drawn (fast replays).
type Renderer = { render: (...a: unknown[]) => unknown; renderAsync?: (...a: unknown[]) => unknown; __animPatched?: boolean };
const patchRenderer = () => {
  const r = (window as unknown as { __portalGL?: Renderer }).__portalGL;
  if (!r || r.__animPatched) return;
  r.__animPatched = true;
  const render = r.render.bind(r);
  r.render = (...a) => (C.skipping ? undefined : render(...a));
  if (r.renderAsync) {
    const ra = r.renderAsync.bind(r);
    r.renderAsync = (...a) => (C.skipping ? Promise.resolve() : ra(...a));
  }
};

export const freeze = () => {
  if (C.on) return;
  patchRenderer();
  C.t = realNow();
  C.on = true;
};
export const thaw = () => {
  if (!C.on) return;
  C.on = false;
  const q = C.q;
  C.q = [];
  for (const cb of q) realRaf(cb);
  for (const [, x] of C.timers) (x.every ? realSI : realSetTimeout)(x.cb as TimerHandler, Math.max(0, x.at - C.t), ...x.args);
  C.timers.clear();
};
// What a render would have done that the next frame reads (the scene's world matrices): run after an undrawn frame.
export const hooks = { afterSkip: null as null | (() => void) };
// One frame of `ms`; drawn unless `draw` is false.
export const step = (ms = 1000 / 60, draw = true) => {
  C.t += ms;
  runTimers();
  const q = C.q;
  C.q = [];
  C.skipping = !draw;
  try {
    for (const cb of q) {
      try { cb(C.t); } catch (e) { console.error("anim clock frame", e); }
    }
  } finally {
    C.skipping = false;
  }
  if (!draw && hooks.afterSkip) try { hooks.afterSkip(); } catch { /* */ }
  C.frames++;
};
// The virtual timers waiting now, to put back exactly as they were (a replay starts from the same queue).
export const saveTimers = () => [...C.timers].map(([id, x]) => [id, { ...x, args: [...x.args] }] as const);
export const loadTimers = (saved: ReturnType<typeof saveTimers>) => {
  C.timers.clear();
  for (const [id, x] of saved) C.timers.set(id, { ...x, args: [...x.args] });
};

// ---- Math.random, seeded on demand (mulberry32)
const realRandom = Math.random;
let seed = 0, seeded = false;
Math.random = () => {
  if (!seeded) return realRandom();
  seed = (seed + 0x6d2b79f5) | 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const seedRandom = (s: number) => { seed = s | 0; seeded = true; };
export const getSeed = () => seed;

// ---- every AudioContext's speakers behind one gain: muted while scrubbing or slowed
const masters: GainNode[] = [];
let volume = 1;
const AC = window.AudioContext;
if (AC) {
  class Muted extends AC {
    constructor(o?: AudioContextOptions) {
      super(o);
      const g = super.createGain();
      g.gain.value = volume;
      g.connect(super.destination);
      masters.push(g);
      Object.defineProperty(this, "destination", { value: g, configurable: true });
    }
  }
  (window as unknown as { AudioContext: unknown }).AudioContext = Muted;
  (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext = Muted;
}
export const setAudible = (on: boolean) => {
  volume = on ? 1 : 0;
  for (const g of masters) {
    try { g.gain.setTargetAtTime(volume, g.context.currentTime, 0.008); } catch { g.gain.value = volume; }
  }
};

// The panel needs the mouse: the game's pointer lock (taken on the loader's click, or a click on the view) would send every
// click to its canvas, so here it is never taken.
Element.prototype.requestPointerLock = function () { return Promise.resolve(); } as typeof Element.prototype.requestPointerLock;

// The timeline plays the hall (lighter than the cistern, and the room the timing checks use), its quality held still
// (the frame-rate safety net would read a frozen clock as a stall). `?room=cistern` plays the cistern instead, and
// `?level=<id>` that level (Studio M4: a clip in the level that uses it; engine.ts boot sends a clip there).
{
  const u = new URL(location.href);
  let changed = false;
  if (u.searchParams.get("room") !== "cistern" && !u.searchParams.has("level") && !u.searchParams.has("hall")) { u.searchParams.set("hall", ""); changed = true; }
  if (!u.searchParams.has("noadapt")) { u.searchParams.set("noadapt", ""); changed = true; }
  // (as typed: `?hall&noadapt`, not URLSearchParams' `?hall=&noadapt=`; nothing else on the page rewrites the address)
  if (changed) history.replaceState(null, "", u.pathname + "?" + [...u.searchParams].map(([k, v]) => (v ? `${encodeURIComponent(k)}=${encodeURIComponent(v)}` : encodeURIComponent(k))).join("&") + u.hash);
}
