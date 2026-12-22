// Studio M5: a level's sounds and voice lines as data (LEVELS.md "Sounds", "Voice lines"). The cistern sounds as it did
// when its drips and bed were code (ours/cisternSound.ts and index.tsx's CisternEars, transcribed below as they were):
// both are run on one clock of the test's own, with the same random numbers, into an audio graph that writes down every
// node, and every drop (when, which file, where, its pitch, level, panner, echo send and mixer group), the bed (file,
// level, when it starts), the fades and the echo come out equal, number for number. The voice lines: the table holds
// what the code said them with, a trigger's line plays at the moment and with the numbers it did, and the queue keeps two
// lines from ever sounding at once (queue, queueTimeout, skipIfBusy, interruptAfter; a line the game's code says counts).
// Build: npx esbuild test/sound.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/sound.cjs && node test/sound.cjs
import * as fs from "fs";
import * as path from "path";

// ---- a page, a clock and an audio graph of the test's own ------------------------------------------------------------
const G = globalThis as any;
let now = 0; // ms
type Timer = { at: number; n: number; f: () => void };
let timers: Timer[] = [];
let tn = 0;
G.window = G;
G.addEventListener = () => undefined;
G.removeEventListener = () => undefined;
G.document = { hidden: false, visibilityState: "visible", addEventListener() {}, removeEventListener() {}, createElement: () => ({ style: {}, setAttribute() {} }), body: { appendChild() {} } };
const mem = new Map<string, string>();
G.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, String(v)), removeItem: (k: string) => void mem.delete(k) };
G.setTimeout = (f: () => void, ms = 0) => {
  const t = { at: now + Math.max(0, ms), n: ++tn, f };
  timers.push(t);
  return t.n;
};
G.clearTimeout = (n: number) => void (timers = timers.filter((t) => t.n !== n));
Object.defineProperty(G, "performance", { value: { now: () => now }, configurable: true, writable: true });
const flush = () => new Promise<void>((r) => setImmediate(r));
async function runTo(ms: number) {
  for (;;) {
    timers.sort((a, b) => a.at - b.at || a.n - b.n);
    const t = timers[0];
    if (!t || t.at > ms) break;
    timers.shift();
    now = t.at;
    t.f();
    await flush();
  }
  now = ms;
  await flush();
}
// the files: each fetch gives a buffer that knows its url
const fetched: string[] = [];
G.fetch = async (url: string) => {
  fetched.push(url);
  const raw = { url, slice() { return raw; }, byteLength: 8 };
  return { ok: true, status: 200, arrayBuffer: async () => raw };
};
// the bed: an audio element
type El = { url: string; loop: boolean; volume: number; played: number[]; paused: number[] };
const els: El[] = [];
G.Audio = class {
  url: string;
  loop = false;
  volume = 1;
  played: number[] = [];
  paused: number[] = [];
  constructor(url: string) {
    this.url = url;
    els.push(this as unknown as El);
  }
  play() {
    this.played.push(now);
    return Promise.resolve();
  }
  pause() {
    this.paused.push(now);
  }
};
// Math.random, seeded (the same numbers for the old code and the new)
let seed = 1;
const rnd = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
Math.random = rnd;

type Ev = [string, number, number];
class Param {
  value = 0;
  events: Ev[] = [];
  setValueAtTime(v: number, t: number) { this.events.push(["set", v, t]); this.value = v; return this; }
  linearRampToValueAtTime(v: number, t: number) { this.events.push(["lin", v, t]); this.value = v; return this; }
  exponentialRampToValueAtTime(v: number, t: number) { this.events.push(["exp", v, t]); this.value = v; return this; }
  setTargetAtTime(v: number, t: number, k: number) { this.events.push(["target", v, t + k * 1e-6]); this.value = v; return this; }
  cancelScheduledValues() { return this; }
}
class Node {
  outs: Node[] = [];
  started: number[] = [];
  stopped = 0;
  [k: string]: any;
  constructor(public kind: string, params: string[]) {
    for (const p of params) this[p] = new Param();
  }
  connect(d: Node) { this.outs.push(d); return d; }
  disconnect() { this.outs = []; }
  addEventListener() {}
  start() { this.started.push(now); }
  stop() { this.stopped++; }
}
class Ctx {
  sampleRate = 8000;
  state = "running";
  nodes: Node[] = [];
  destination = new Node("destination", []);
  listener = new Node("listener", ["positionX", "positionY", "positionZ", "forwardX", "forwardY", "forwardZ", "upX", "upY", "upZ"]);
  get currentTime() { return now / 1000; }
  private mk(kind: string, params: string[]) { const n = new Node(kind, params); this.nodes.push(n); return n; }
  createGain() { return this.mk("gain", ["gain"]); }
  createPanner() { return this.mk("panner", ["positionX", "positionY", "positionZ", "orientationX", "orientationY", "orientationZ"]); }
  createStereoPanner() { return this.mk("stereo", ["pan"]); }
  createBufferSource() { return this.mk("source", ["playbackRate", "detune"]); }
  createBiquadFilter() { return this.mk("filter", ["frequency", "Q", "gain", "detune"]); }
  createConvolver() { return this.mk("convolver", []); }
  createDynamicsCompressor() { return this.mk("compressor", ["threshold", "knee", "ratio", "attack", "release"]); }
  createDelay() { return this.mk("delay", ["delayTime"]); }
  createOscillator() { return this.mk("osc", ["frequency", "detune"]); }
  createMediaElementSource() { return this.mk("element", []); }
  createBuffer(ch: number, n: number, sr: number) { const d = Array.from({ length: ch }, () => new Float32Array(n)); return { duration: n / sr, length: n, numberOfChannels: ch, getChannelData: (i: number) => d[i] }; }
  decodeAudioData(raw: { url: string }) { return Promise.resolve({ url: raw.url, duration: DUR[raw.url] ?? 1 }); }
}
const DUR: Record<string, number> = {};

// ---- the code -----------------------------------------------------------------------------------------------------------
/* eslint-disable @typescript-eslint/no-var-requires */
const { sound } = require("../src/shared/engine/sound");
const { hall, reverbRoom } = require("../src/29-portal/sound");
const { mixFactor, mixElement, mixNode } = require("../src/ours/mix");
const { CISTERN } = require("../src/29-portal/world");
const { asset, assetFiles } = require("../src/shared/assets");
const { levelSound, levelEcho, places } = require("../src/ours/levelSound");
const { LIVE } = require("../src/ours/levelLive");
const { levelLook, STYLE_TABLES } = require("../src/ours/styles.data");
const { voiceLines } = require("../src/ours/voice.data");
const { VoiceQueue } = require("../src/ours/voiceQueue");
const moments = require("../src/ours/moments");
const { runRandom } = require("../src/ours/soundPlan");
const { levelProblem, soundsProblem } = require("../src/ours/level");

let C: Ctx = new Ctx();
let MASTER = new Node("master", ["gain"]);
sound.custom = (make: (c: unknown, out: unknown, at: number) => void) => make(C, MASTER, C.currentTime + 0.002);
sound.whenRunning = () => undefined;

let fails = 0;
const check = (ok: boolean, what: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
  if (!ok) fails++;
};
const ROOT = path.join(__dirname, "..");
const cistern = JSON.parse(fs.readFileSync(path.join(ROOT, "levels/cistern.level.json"), "utf8"));
const near = (a: unknown, b: unknown, eps = 1e-9): boolean => {
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => near(x, b[i], eps));
  if (a && b && typeof a === "object" && typeof b === "object") {
    const ka = Object.keys(a as object), kb = Object.keys(b as object);
    return ka.length === kb.length && ka.every((k) => near((a as any)[k], (b as any)[k], eps));
  }
  return a === b;
};
const firstDiff = (a: any[], b: any[]) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (!near(a[i], b[i])) return `#${i}: ${JSON.stringify(a[i])} vs ${JSON.stringify(b[i])}`;
  return "";
};

// ---- the old code, as it was (ours/cisternSound.ts and index.tsx's CisternEars before Studio M5) -----------------------
const OLD = (() => {
  type Live = { c: any; out: any; loops: any[]; timer: number };
  let live: Live | null = null;
  const bufs = new Map<string, Promise<any>>();
  const get = (c: any, url: string) => {
    let p = bufs.get(url);
    if (!p) {
      p = fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((d) => (d ? c.decodeAudioData(d) : null))
        .catch(() => null);
      bufs.set(url, p);
    }
    return p;
  };
  const DRIPS = Array.from({ length: 12 }, (_, i) => asset("sound:cistern-drips", `drip-${String(i + 1).padStart(2, "0")}`));
  function panner(c: any, x: number, y: number, z: number, ref: number, roll = 1.1) {
    const p = c.createPanner();
    p.panningModel = "HRTF";
    p.distanceModel = "inverse";
    p.refDistance = ref;
    p.rolloffFactor = roll;
    p.maxDistance = 40;
    p.positionX.value = x;
    p.positionY.value = y;
    p.positionZ.value = z;
    return p;
  }
  function placed(L: Live, master: any, node: any, at: [number, number, number], ref: number, wet: number) {
    const p = panner(L.c, at[0], at[1], at[2], ref);
    node.connect(p).connect(L.out);
    const send = L.c.createGain();
    send.gain.value = wet;
    node.connect(send).connect(mixNode(L.c, "drips", hall(L.c, master).send));
  }
  function drip(L: Live, master: any) {
    const h = Math.random() < 0.6 ? CISTERN.collapse : CISTERN.oculus;
    if (Math.abs(h[0]) > 1000) return;
    const x = h[0] + Math.random() * (h[1] - h[0]);
    const z = h[2] + Math.random() * (h[3] - h[2]);
    const inWater = x > CISTERN.pool.x[0] && x < CISTERN.pool.x[1] && z > CISTERN.pool.z[0] && z < CISTERN.pool.z[1];
    const y = inWater ? CISTERN.water : CISTERN.walk;
    void get(L.c, DRIPS[Math.floor(Math.random() * DRIPS.length)]).then((b) => {
      if (!b || live !== L) return;
      const src = L.c.createBufferSource();
      src.buffer = b;
      src.playbackRate.value = 0.8 + Math.random() * 0.45;
      const g = L.c.createGain();
      g.gain.value = 0.16 + Math.random() * 0.22;
      src.connect(g);
      placed(L, master, g, [x, y, z], 1.2, 0.75);
      src.start();
    });
  }
  function cisternSound(on: boolean) {
    reverbRoom(on ? "cistern" : "hall");
    if (!on) {
      if (!live) return;
      const L = live;
      live = null;
      window.clearTimeout(L.timer);
      L.out.gain.setTargetAtTime(0, L.c.currentTime, 0.4);
      window.setTimeout(() => {
        L.loops.forEach((s) => s.stop());
        L.out.disconnect();
      }, 2000);
      return;
    }
    if (live) return;
    sound.custom((c: any, master: any) => {
      if (live) return;
      const out = c.createGain();
      out.gain.setValueAtTime(0, c.currentTime);
      out.gain.linearRampToValueAtTime(1, c.currentTime + 2.5);
      out.connect(mixNode(c, "drips", master));
      const L: Live = { c, out, loops: [], timer: 0 };
      live = L;
      const next = () => {
        if (live !== L) return;
        drip(L, master);
        if (Math.random() < 0.2) window.setTimeout(() => live === L && drip(L, master), 120 + Math.random() * 300);
        L.timer = window.setTimeout(next, 700 + Math.random() * 2600);
      };
      L.timer = window.setTimeout(next, 800);
    });
  }
  // CisternEars: mounted, then the first key or click, then unmounted
  let bed: any = null, unmix: () => void = () => undefined;
  return {
    mount() {
      bed = Object.assign(new Audio(asset("sound:cistern-ambience")), { loop: true, volume: 0.4 });
      unmix = mixElement(bed, "cisternBed", 0.4);
      reverbRoom("cistern");
    },
    start() {
      cisternSound(true);
      bed.play().catch(() => undefined);
    },
    unmount() {
      cisternSound(false);
      reverbRoom("hall");
      unmix();
      bed.pause();
    }
  };
})();
// the new: index.tsx's LevelEars
const NEW = {
  mount: () => levelEcho(cistern),
  start: () => levelSound(true, cistern),
  unmount: () => {
    levelSound(false);
    reverbRoom("hall");
  }
};

// One run: mounted, a key at 1.3 s, a minute and a half of drops, unmounted, and three seconds of it dying away.
type Drop = { t: number; file: string; rate: number; gain: number; at: number[]; ref: number; rolloff: number; max: number; model: string; distance: string; wet: number; dry: string; echo: string };
async function run(who: typeof NEW, s: number) {
  C = new Ctx();
  MASTER = new Node("master", ["gain"]);
  timers = [];
  now = 0;
  els.length = 0;
  seed = s;
  who.mount();
  await runTo(1300);
  who.start();
  await runTo(91300);
  who.unmount();
  await runTo(95000);
  const c = C;
  const echo = hall(c as any, MASTER as any);
  const dripsDry = mixNode(c, "drips", MASTER), dripsWet = mixNode(c, "drips", echo.send);
  const drops: Drop[] = [];
  for (const src of c.nodes.filter((n) => n.kind === "source" && n.started.length)) {
    const g = src.outs[0];
    const p = g.outs.find((n: Node) => n.kind === "panner");
    const send = g.outs.find((n: Node) => n.kind === "gain");
    const out = p.outs[0];
    drops.push({
      t: src.started[0],
      file: src.buffer.url,
      rate: src.playbackRate.value,
      gain: g.gain.value,
      at: [p.positionX.value, p.positionY.value, p.positionZ.value],
      ref: p.refDistance,
      rolloff: p.rolloffFactor,
      max: p.maxDistance,
      model: p.panningModel,
      distance: p.distanceModel,
      wet: send.gain.value,
      dry: out.outs[0] === dripsDry ? "drips" : "?",
      echo: send.outs[0] === dripsWet ? "drips (echo)" : "?"
    });
  }
  // the drops' output: its fade in and out, where it goes, stopped
  const outs = c.nodes.filter((n) => n.kind === "gain" && n.gain.events.length && n.gain.events[0][0] === "set" && n.gain.events[0][1] === 0 && n.gain.events.some((e: Ev) => e[0] === "lin"));
  const rooms = Object.fromEntries(Object.entries(echo.rooms as Record<string, Node>).map(([k, g]) => [k, [g.gain.value, g.gain.events.map((e) => [e[0], e[1]])]]));
  const bed = els.map((e) => ({ url: e.url, loop: e.loop, volume: e.volume, played: e.played, paused: e.paused }));
  return { drops, outs: outs.map((o) => o.gain.events), rooms, bed, fetched: [...new Set(fetched.splice(0))].sort() };
}

(async () => {
  // ---- the data: the cistern's file says what the code did
  const snd = cistern.sounds as any[];
  const drips = snd.find((s) => s.id === "drips"), bed = snd.find((s) => s.id === "bed");
  check(!!drips && drips.kind === "emitter" && drips.play === "random" && !!bed && bed.kind === "zone", "the cistern's file has its drips (an emitter) and its bed (a zone)");
  check(near([drips.distance.ref, drips.distance.rolloff, drips.distance.max, drips.wet, drips.fade, drips.first], [1.2, 1.1, 40, 0.75, 2.5, 0.8]) && drips.group === "drips", "drips: panner 1.2 m / 1.1 / 40 m, echo 0.75, fade in 2.5 s, first at 0.8 s, mixer group drips");
  check(near([drips.interval, drips.gain, drips.pitch, drips.again.chance, drips.again.after], [[0.7, 3.3], [0.16, 0.38], [0.8, 1.25], 0.2, [0.12, 0.42]]), "drips: every 0.7–3.3 s, level 0.16–0.38, pitch 0.8–1.25, a second one 1 in 5 after 0.12–0.42 s");
  check(JSON.stringify(drips.under) === JSON.stringify({ holes: ["collapse", "oculus"], weights: [0.6, 0.4], land: "floor" }), "drips: under the collapse (0.6) and the oculus (0.4), landing on the floor or in the water");
  const oldDrips = Array.from({ length: 12 }, (_, i) => asset("sound:cistern-drips", `drip-${String(i + 1).padStart(2, "0")}`));
  check(JSON.stringify(assetFiles(drips.files[0])) === JSON.stringify(oldDrips) && drips.files.length === 1, "drips: the twelve drop files, in the code's order");
  check(bed.bed === "sound:cistern-ambience" && bed.gain === 0.4 && bed.group === "cisternBed" && bed.reverb === "cistern" && bed.wet === 1 && !bed.min && !bed.lowpass, "bed: the ambience at 0.4 in cisternBed, everywhere, the cistern's echo at its level, no low-pass (an audio element, as before)");
  check(JSON.stringify(STYLE_TABLES.cistern.bundled.sound.sounds) === JSON.stringify(cistern.sounds) && levelLook(cistern).sound.reverb === "cistern", "the cistern style's own sounds are the same two (a level in the style without any); its echo the cistern's");
  const P = places(cistern);
  check(JSON.stringify(P.hole("collapse")) === JSON.stringify(CISTERN.collapse) && JSON.stringify(P.hole("oculus")) === JSON.stringify(CISTERN.oculus) && P.walk === CISTERN.walk && P.water === CISTERN.water, "its holes, floor and water are the cistern's");
  check(levelProblem(cistern) === null && soundsProblem(cistern.sounds) === null, "the cistern's file passes, sounds and all");
  check(soundsProblem([{ id: "x", kind: "emitter", files: [], play: "random", gain: [0, 1], pitch: [1, 1], distance: { ref: 1 }, group: "drips" }]) !== null, "an emitter with no files is a problem");
  check(soundsProblem([{ id: "a", kind: "zone" }, { id: "a", kind: "zone" }]) !== null, "two sounds with one id are a problem");

  // ---- the sound: the old code and the new, on one clock with the same numbers
  for (const s of [1, 7, 20260412]) {
    const a = await run(OLD, s);
    const b = await run(NEW, s);
    check(a.drops.length > 30 && a.drops.length === b.drops.length && !firstDiff(a.drops, b.drops), `seed ${s}: ${a.drops.length} drops in 90 s, each at the same ms, file, place, pitch, level, panner, echo send and mixer group`, firstDiff(a.drops, b.drops) || `${a.drops.length} vs ${b.drops.length}`);
    check(near(a.outs, b.outs) && a.outs.length === 1, `seed ${s}: their output fades in over 2.5 s from the key and out (0.4 s) as you leave`, JSON.stringify(a.outs) + " / " + JSON.stringify(b.outs));
    check(near(a.rooms, b.rooms), `seed ${s}: the echo: the cistern's, at its level, then the hall's as you leave`, JSON.stringify(a.rooms) + " / " + JSON.stringify(b.rooms));
    check(near(a.bed, b.bed), `seed ${s}: the bed: the same file, looping, at the same volume (0.4 × its mixer group), playing from the key, paused as you leave`, JSON.stringify(a.bed) + " / " + JSON.stringify(b.bed));
    check(JSON.stringify(a.fetched) === JSON.stringify(b.fetched), `seed ${s}: the same files fetched`);
    if (s === 1) {
      const t = a.drops.map((d) => d.t);
      console.log(`      (seed 1: first drops at ${t.slice(0, 5).join(", ")} ms; levels ${a.drops.slice(0, 3).map((d) => d.gain.toFixed(4)).join(", ")}; bed volume ${a.bed[0]?.volume})`);
    }
  }
  // the plan alone: a level without the hole has no drops (as a level in the style without it had)
  {
    let n = 0;
    const far = { ...P, hole: (id: string) => (id === "collapse" ? [1e4, 1e4 + 1, 0, 1] : null) };
    const t: (() => void)[] = [];
    seed = 3;
    let k = 0;
    runRandom(drips, oldDrips, rnd, far, { after: (_ms: number, f: () => void) => void t.push(f), alive: () => k < 500 }, () => n++);
    while (t.length && k++ < 500) t.shift()!();
    check(n === 0, "a level without those holes: no drops");
  }

  // ---- the voice lines: the table holds what the code said them with
  const L = voiceLines();
  const code: Record<string, [string, number, number, number]> = {
    weird: ["voice:weird", 0.6, 0.08, 3], // the cistern's t-weird trigger (was doorLoop.ts)
    place: ["voice:place", 1, 0.14, 3], // intro.ts (its level: INTRO.placeGain)
    that: ["voice:that", 1, 0.12, 3],
    marvel: ["voice:marvel", 1.35, 0.08, 3.2] // handsRig.tsx
  };
  for (const [id, [file, , wet, duck]] of Object.entries(code)) check(L[id]?.file === file && L[id].wet === wet && L[id].duckFor === duck, `voice line ${id}: its file, echo and duck are the code's`);
  check(L.weird.gain === 0.6 && L.marvel.gain === 1.35, "the trigger's and the marvel's levels too");
  for (const [id, l] of Object.entries(L) as [string, any][]) {
    check(asset(l.file) === assetFiles(l.file)[0] && l.duration > 0.5 && l.words.length > 0 && l.words.every((w: any) => w[1] <= w[2] && w[2] <= l.duration + 0.05) && l.transcript.length > 2, `voice line ${id}: a file, a transcript, ${l.duration} s, ${l.words.length} word times inside it`);
  }
  for (const t of cistern.triggers ?? []) for (const a of t.do) if (a.say) check(!!L[a.say], `trigger ${t.id} says "${a.say}": a line in the table`);

  // ---- t-weird: said at the same moment, with the same numbers, as doorLoop.ts / levelStory.ts said it
  async function sayRun(how: "old" | "new") {
    C = new Ctx();
    MASTER = new Node("master", ["gain"]);
    timers = [];
    now = 5000;
    moments.voiceQueue.clear();
    const ducks: [number, number, number][] = [];
    moments.duck.set = (lv: number, s: number) => void ducks.push([now, lv, s]);
    const a = cistern.triggers.find((t: any) => t.id === "t-weird").do[0];
    if (how === "old") window.setTimeout(() => moments.voiceLine(asset("voice:weird"), () => undefined, { gain: a.gain, wet: a.wet, duckFor: a.duckFor }), a.delay * 1000);
    else window.setTimeout(() => moments.sayAction(a), a.delay * 1000); // levelStory.ts playAction: its delay, then its say
    await runTo(9000);
    const src = C.nodes.find((n) => n.kind === "source" && n.started.length)!;
    const g = src.outs[0];
    const pan = g.outs[0];
    const dry = mixNode(C, "voice", MASTER), wet = mixNode(C, "voice", hall(C as any, MASTER as any).send);
    const send = pan.outs[1]; // the panner: to the voice group, and a send into the voice group's echo
    return { t: src.started[0], file: src.buffer.url, gain: g.gain.value, wet: send.gain.value, pan: pan.pan.value, dry: pan.outs[0] === dry, echo: send.outs[0] === wet, ducks };
  }
  DUR[asset("voice:weird")] = 2.586;
  const o = await sayRun("old"), n = await sayRun("new");
  check(near(o, n) && o.t === 5450 && o.wet === 0.08 && o.dry && o.echo, "t-weird: “Huh. That's weird.” 0.45 s after it holds, the same file, level 0.6, echo 0.08, the music ducked for 3 s", JSON.stringify(o) + " / " + JSON.stringify(n));
  check(moments.voiceQueue.log.some((e: any) => e.id === "weird" && e.what === "said"), "…through the queue, said at once (nothing else sounding)");

  // ---- the queue: two lines never at once
  {
    let t = 0;
    const later: { at: number; f: () => void }[] = [];
    const clock = { now: () => t, after: (s: number, f: () => void) => void later.push({ at: t + s, f }) };
    const tick = (to: number) => {
      for (;;) {
        later.sort((a, b) => a.at - b.at);
        const x = later[0];
        if (!x || x.at > to + 1e-9) break;
        later.shift();
        t = x.at;
        x.f();
      }
      t = to;
    };
    const lines: Record<string, any> = {
      a: { file: "voice:weird", transcript: "A", duration: 2, words: [], gain: 1, wet: 0.1, duckFor: 2, queue: true, queueTimeout: 4, skipIfBusy: false },
      b: { file: "voice:place", transcript: "B", duration: 1.5, words: [], gain: 1, wet: 0.1, duckFor: 2, queue: true, queueTimeout: 4, skipIfBusy: false },
      long: { file: "voice:discover", transcript: "L", duration: 7, words: [], gain: 1, wet: 0.1, duckFor: 7, queue: true, queueTimeout: 4, skipIfBusy: false },
      skip: { file: "voice:that", transcript: "S", duration: 1, words: [], gain: 1, wet: 0.1, duckFor: 2, queue: true, queueTimeout: 4, skipIfBusy: true },
      cut: { file: "voice:marvel", transcript: "C", duration: 1, words: [], gain: 1, wet: 0.1, duckFor: 2, queue: true, queueTimeout: 4, skipIfBusy: false, interruptAfter: 0.3 },
      over: { file: "voice:marvel", transcript: "O", duration: 1, words: [], gain: 1, wet: 0.1, duckFor: 2, queue: false, queueTimeout: 4, skipIfBusy: false }
    };
    const played: { id: string; at: number; stopped?: number; opts: any }[] = [];
    const caps: string[] = [];
    const q = new VoiceQueue(clock, () => lines, (id: string, _l: any, opts: any) => {
      const p: any = { id, at: t, opts };
      played.push(p);
      return { stop: () => (p.stopped = t) };
    });
    q.captions.add((c: any) => caps.push(`${c.text}@${c.at}`));
    const fresh = () => {
      played.length = 0;
      caps.length = 0;
      later.length = 0;
      q.clear();
      t = 0;
    };
    const overlaps = () => played.some((p, i) => i > 0 && p.at < (played[i - 1].stopped ?? played[i - 1].at + lines[played[i - 1].id].duration) - 1e-9);
    fresh();
    check(q.say("a") === "said" && played[0]?.at === 0 && near(played[0].opts, { gain: 1, wet: 0.1, duckFor: 2 }), "nothing sounding: said at once, with the line's own numbers");
    t = 0.5;
    check(q.say("b", { gain: 0.7 }) === "queued", "a second line over it: queued");
    tick(10);
    check(played.map((p) => `${p.id}@${p.at}`).join(" ") === "a@0 b@2" && played[1].opts.gain === 0.7 && !overlaps(), "…and said as the first ends (2 s), with the trigger's own level", played.map((p) => `${p.id}@${p.at}`).join(" "));
    check(caps.join(" ") === "A@0 B@2", "each line's caption (its transcript) as it is said");
    fresh();
    q.say("long");
    t = 1;
    q.say("b");
    tick(20);
    check(played.map((p) => p.id).join(" ") === "long" && q.log.some((e: any) => e.id === "b" && e.what === "dropped"), "queued longer than its queueTimeout (4 s, behind a 7 s line): dropped");
    fresh();
    q.say("a");
    t = 0.2;
    check(q.say("skip") === "skipped", "skipIfBusy over another line: not said");
    tick(10);
    check(played.length === 1, "…and not later either");
    fresh();
    q.say("long");
    t = 0.5;
    q.say("cut");
    tick(20);
    check(played.map((p) => `${p.id}@${p.at}`).join(" ") === "long@0 cut@0.8" && played[0].stopped === 0.8 && !overlaps(), "interruptAfter 0.3 s: the sounding line is stopped and it is said", JSON.stringify(played));
    fresh();
    q.say("a");
    t = 0.4;
    check(q.say("over") === "said" && played.length === 2, "neither queue nor skip: said over it (as a line may choose)");
    fresh();
    q.heard("place", 1.881);
    t = 1;
    q.say("a");
    tick(10);
    check(played.map((p) => `${p.id}@${p.at}`).join(" ") === "a@1.881", "a line the game's own code says (the opening's) counts: a trigger's line waits for it", played.map((p) => `${p.id}@${p.at}`).join(" "));
    fresh();
    // many at once: never two sounding
    for (let i = 0; i < 6; i++) {
      t = i * 0.3;
      q.say(i % 2 ? "a" : "b");
    }
    tick(60);
    check(!overlaps() && played.length >= 3, `six lines asked for within 1.5 s: ${played.length} said, one after another, none over another`);
  }

  console.log(fails ? `\n${fails} FAILED` : "\nall passed");
  process.exit(fails ? 1 : 0);
})();
