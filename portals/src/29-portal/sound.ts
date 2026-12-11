import { sound } from "../shared/engine/sound";
import { mixNode, mixParam, type MixGroup } from "../ours/mix";
import { asset } from "../shared/assets"; // Port: files by id from the asset catalogue (ASSETS.md)

// Every sound a portal makes, all but two synthesised: a deep whoomp as it is called up, a whoosh as it is thrown, a sub
// drop and splat as it lands, a chord when the two link, the recorded cinematic whoosh as you walk through, its collapse,
// and the recorded hum while it is open; and footsteps on stone. Everything goes through a big concrete hall's reverb.
// (The other sets and the pickers that chose between them are shelved in notes/codevember/shelved/29-portal/.)

type Ctx = { c: AudioContext; out: AudioNode; wet: AudioNode; at: number };

// ---- The hall's reverb, made once ----------------------------------------------------------------------------------

// Port (polish): the tail decays faster in the highs than the lows, as stone rooms do (air and surfaces soak up the top),
// instead of one white-noise decay at every pitch, which hissed. Two spaces, crossfaded by `reverbRoom`: the hall (about
// 3.2 s in the mids) and the cistern, a bigger, wetter, darker stone room (about 4.6 s, its top gone in 2 s).
// rt: seconds to fall 60 dB below 300 Hz, 300 Hz-2.5 kHz and above; pre: the gap before the first reflections arrive.
type Space = { seconds: number; rt: [number, number, number]; pre: number; level: number };
const SPACES: Record<"hall" | "cistern", Space> = {
  hall: { seconds: 3.4, rt: [3.6, 3.2, 1.6], pre: 0.012, level: 1 },
  cistern: { seconds: 5.6, rt: [5.2, 4.6, 2.0], pre: 0.028, level: 1.12 }
};
// Port (perf): the impulse is written a slice at a time (a generator: `yield` every SLICE samples), so the reverb can be
// built over idle moments after audio wakes instead of all at once in one task (about a million random samples and two
// convolvers: a stall of tens of ms right as the black lifts). The samples are the same as when it was built in one go.
const SLICE = 32768;
function* impulse(c: BaseAudioContext, s: Space): Generator<void, AudioBuffer> {
  const sr = c.sampleRate, n = Math.ceil(sr * s.seconds);
  const buffer = c.createBuffer(2, n, sr);
  const a1 = Math.exp((-2 * Math.PI * 300) / sr), a2 = Math.exp((-2 * Math.PI * 2500) / sr);
  const m = s.rt.map((r) => Math.exp(-6.91 / r / sr)); // per-sample decay of each band
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let l1 = 0, l2 = 0, d0 = 1, d1 = 1, d2 = 1;
    for (let i0 = 0; i0 < n; i0 += SLICE) {
      const end = Math.min(n, i0 + SLICE);
      for (let i = i0; i < end; i++) {
        const t = i / sr, w = Math.random() * 2 - 1;
        l1 = (1 - a1) * w + a1 * l1;
        l2 = (1 - a2) * w + a2 * l2;
        // complementary bands (they sum back to the noise), each with its own decay
        const v = l1 * d0 + (l2 - l1) * d1 + (w - l2) * d2;
        d0 *= m[0]; d1 *= m[1]; d2 *= m[2];
        const onset = t < s.pre ? 0 : t < s.pre + 0.01 ? (t - s.pre) / 0.01 : 1;
        data[i] = v * onset * (t > s.seconds - 0.3 ? (s.seconds - t) / 0.3 : 1);
      }
      yield;
    }
  }
  return buffer;
}
type Hall = { send: GainNode; rooms: Record<string, GainNode> };
const halls = new WeakMap<BaseAudioContext, Hall>();
let roomNow: "hall" | "cistern" = "hall";
// The build, as steps: each impulse a slice at a time, each convolver given its impulse in a step of its own.
function* buildHall(c: AudioContext, master: AudioNode): Generator<void, Hall> {
  const send = c.createGain();
  mixParam("reverb", c, send.gain, 0.5); // the dev mixer's reverb (0.5 at 100%)
  const tone = c.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 5200;
  tone.connect(master);
  const rooms: Record<string, GainNode> = {};
  for (const name of Object.keys(SPACES) as (keyof typeof SPACES)[]) {
    const convolver = c.createConvolver();
    const buffer = yield* impulse(c, SPACES[name]);
    convolver.buffer = buffer;
    yield;
    const g = c.createGain();
    g.gain.value = name === roomNow ? SPACES[name].level * wetNow : 0;
    send.connect(g).connect(convolver).connect(tone);
    rooms[name] = g;
  }
  const h = { send, rooms };
  halls.set(c, h);
  return h;
}
const building = new WeakMap<BaseAudioContext, Generator<void, Hall>>();
function hall(c: AudioContext, master: AudioNode) {
  const h = halls.get(c);
  if (h) return h;
  // wanted now (a sound before the build in idle time is done): the rest of it at once
  const b = building.get(c) ?? buildHall(c, master);
  building.set(c, b);
  for (;;) {
    const r = b.next();
    if (r.done) return r.value;
  }
}
// The build in idle moments, a few ms at a time (true once done).
function hallSoon(c: AudioContext, master: AudioNode) {
  if (halls.get(c)) return true;
  if (building.get(c)) return false;
  const b = buildHall(c, master);
  building.set(c, b);
  const idle = (globalThis as unknown as { requestIdleCallback?: (f: (d: { timeRemaining(): number }) => void, o?: { timeout: number }) => number }).requestIdleCallback;
  const run = (d?: { timeRemaining(): number }) => {
    const until = performance.now() + Math.min(4, d ? Math.max(1, d.timeRemaining()) : 4);
    let steps = 0; // and at most 2 steps (~65k samples) a go, wherever the clock can't be trusted
    while (!halls.get(c)) {
      b.next();
      if (performance.now() > until || ++steps >= 2) break;
    }
    if (!halls.get(c)) {
      if (idle) idle(run, { timeout: 200 });
      else window.setTimeout(run, 16);
    }
  };
  if (idle) idle(run, { timeout: 200 });
  else window.setTimeout(run, 16);
  return false;
}
// Which room's echo every sound goes into (the game sets it as it enters a room); crossfaded over a second.
// Studio M5: `wet`, a factor on that echo's level (a level's sound zone says it; 1 as designed).
let wetNow = 1;
export function reverbRoom(name: string, wet = 1) {
  const want = name === "cistern" ? "cistern" : "hall";
  if (want === roomNow && wet === wetNow) return;
  roomNow = want;
  wetNow = wet;
  sound.custom((c) => {
    const h = halls.get(c);
    if (!h) return;
    for (const [k, g] of Object.entries(h.rooms)) g.gain.setTargetAtTime(k === want ? SPACES[k as keyof typeof SPACES].level * wet : 0, c.currentTime, 0.3);
  });
}

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(c: BaseAudioContext) {
  let b = noises.get(c);
  if (!b) {
    b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noises.set(c, b);
  }
  return b;
}

// ---- Two recordings (ElevenLabs, made by the owner; licensed to this site only) ------------------------------------
// Fetched and decoded once, in warmSound(), never on a click. The open-source copy has no audio, and until they are
// decoded the synthesised Whoomp versions play in their place.

// Port: the original recordings are not in the repo; these are CC0 stand-ins from Freesound (see CREDITS in the artifact).
const RECORDED = { whoosh: asset("sound:portal-whoosh"), hum: asset("sound:portal-hum") };
const recorded: { whoosh: AudioBuffer | null; hum: AudioBuffer | null } = { whoosh: null, hum: null };
let recordingsAsked = false;

// The hum made into a seamless loop: its last 0.6 s faded (equal power) into its first, and that tail cut off, so the
// end runs on into the start with no click and no dip.
function seamless(b: AudioBuffer) {
  const fade = Math.floor(b.sampleRate * 0.6);
  const length = b.length - fade;
  const out = new AudioBuffer({ numberOfChannels: b.numberOfChannels, length, sampleRate: b.sampleRate });
  for (let ch = 0; ch < b.numberOfChannels; ch++) {
    const from = b.getChannelData(ch);
    const to = out.getChannelData(ch);
    to.set(from.subarray(0, length));
    for (let i = 0; i < fade; i++) {
      const k = (i / fade) * (Math.PI / 2);
      to[i] = from[i] * Math.sin(k) + from[length + i] * Math.cos(k);
    }
  }
  return out;
}

function loadRecordings() {
  if (recordingsAsked) return;
  recordingsAsked = true;
  const Offline = window.OfflineAudioContext;
  if (!Offline) return;
  const load = (url: string) =>
    fetch(url)
      .then((answer) => (answer.ok ? answer.arrayBuffer() : null))
      .then((data) => (data ? new Offline(1, 1, 48000).decodeAudioData(data) : null))
      .catch((e) => (console.warn("Portals sound: a sound file did not load", e), null)); // Port (sound): said, not silent
  void load(RECORDED.whoosh).then((b) => (recorded.whoosh = b));
  void load(RECORDED.hum).then((b) => (recorded.hum = b ? seamless(b) : null));
}

// ---- Building blocks -----------------------------------------------------------------------------------------------

// `group`: which of the dev mixer's levels it goes through (ours/mix.ts), dry and into the reverb alike.
function play(make: (x: Ctx) => void, pan = 0, wet = 0.35, group?: MixGroup) {
  sound.custom((c, master, at) => {
    const panner = c.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    panner.connect(group ? mixNode(c, group, master) : master);
    const send = c.createGain();
    send.gain.value = wet;
    const verb = hall(c, master).send;
    panner.connect(send).connect(group ? mixNode(c, group, verb) : verb);
    make({ c, out: panner, wet: send, at });
  });
}

function env(c: AudioContext, at: number, attack: number, hold: number, release: number, peak: number) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), at + attack);
  g.gain.setValueAtTime(Math.max(peak, 0.0002), at + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release);
  return g;
}

// A tone gliding from one pitch to another (exponentially) over `glide` seconds.
function tone(x: Ctx, o: { type?: OscillatorType; from: number; to?: number; glide?: number; attack?: number; hold?: number; release: number; gain: number; delay?: number; lp?: number }) {
  const { c } = x;
  const at = x.at + (o.delay ?? 0);
  const osc = c.createOscillator();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.from, at);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + (o.glide ?? (o.attack ?? 0.005) + (o.hold ?? 0) + o.release));
  const g = env(c, at, o.attack ?? 0.005, o.hold ?? 0, o.release, o.gain);
  let node: AudioNode = osc;
  if (o.lp) {
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = o.lp;
    node = node.connect(f);
  }
  node.connect(g).connect(x.out);
  osc.start(at);
  osc.stop(at + (o.attack ?? 0.005) + (o.hold ?? 0) + o.release + 0.05);
  return osc;
}

// Filtered noise, its filter swept from one frequency to another.
function hiss(x: Ctx, o: { type?: BiquadFilterType; from: number; to?: number; q?: number; attack?: number; hold?: number; release: number; gain: number; delay?: number }) {
  const { c } = x;
  const at = x.at + (o.delay ?? 0);
  const src = c.createBufferSource();
  src.buffer = noise(c);
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = o.type ?? "bandpass";
  f.Q.value = o.q ?? 0.8;
  const length = (o.attack ?? 0.005) + (o.hold ?? 0) + o.release;
  f.frequency.setValueAtTime(o.from, at);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, at + length);
  const g = env(c, at, o.attack ?? 0.005, o.hold ?? 0, o.release, o.gain);
  src.connect(f).connect(g).connect(x.out);
  src.start(at, Math.random());
  src.stop(at + length + 0.05);
}

// ---- Whoomp: deep sub drops and air -------------------------------------------------------------------------------

type Hum = { type: OscillatorType; f: number; detune: number; lp: number; wobble: number; gain: number; rush: number };

type Voice = {
  summon: (x: Ctx, swell?: number) => void;
  land: (x: Ctx, hard: number) => void;
  link: (x: Ctx) => void;
  through: (x: Ctx) => void;
  close: (x: Ctx, swell?: number) => void;
  fizzle: (x: Ctx) => void;
  hum: Hum;
};
const WHOOMP: Voice = {
  // `swell`: how long it builds (s; 0.25 by default). Port (cast timing): called up, it peaks as the portal is full open.
  summon: (x, swell = 0.25) => {
    const k = swell / 0.25;
    tone(x, { from: 48, to: 110, glide: 0.45 * k, attack: 0.25 * k, release: 0.4, gain: 0.55 });
    hiss(x, { type: "bandpass", from: 300, to: 2400, q: 0.7, attack: 0.3 * k, release: 0.35, gain: 0.25 });
    tone(x, { type: "triangle", from: 220, to: 440, attack: 0.3 * k, release: 0.3, gain: 0.06 });
  },
  // Port: low and heavy, no audible pitch sweep (the old 150→34 Hz glide read as a cartoon "bloop"). A deep thud
  // with barely any pitch movement, a muffled body hit, a low wet splat of the jelly meeting the wall, and a dark rumble
  // that rolls out into the hall.
  land: (x, hard) => {
    // Weight where small speakers can still carry it (70-250 Hz), with the sub underneath for those that go lower.
    tone(x, { from: 50, to: 36, glide: 0.5, attack: 0.006, release: 0.8, gain: 0.35 * hard });
    tone(x, { from: 92, to: 68, glide: 0.25, attack: 0.004, release: 0.4, gain: 0.95 * hard });
    tone(x, { from: 150, to: 118, glide: 0.15, attack: 0.003, release: 0.18, gain: 0.32 * hard });
    hiss(x, { type: "lowpass", from: 700, to: 140, q: 0.5, attack: 0.004, release: 0.32, gain: 1.35 * hard });
    hiss(x, { type: "bandpass", from: 420, to: 190, q: 0.8, attack: 0.012, release: 0.24, gain: 0.45 * hard, delay: 0.015 });
    hiss(x, { type: "lowpass", from: 260, to: 80, q: 0.4, attack: 0.08, release: 1.4, gain: 0.3 * hard, delay: 0.05 });
  },
  link: (x) => {
    [110, 165, 220, 330].forEach((f, i) => tone(x, { type: "sine", from: f, attack: 0.4, hold: 0.3, release: 1.6, gain: 0.12 / (1 + i * 0.3), delay: i * 0.06 }));
    tone(x, { from: 40, to: 80, attack: 0.3, release: 0.8, gain: 0.4 });
  },
  through: (x) => {
    hiss(x, { type: "bandpass", from: 220, to: 3200, q: 0.9, attack: 0.18, release: 0.5, gain: 0.5 });
    tone(x, { from: 140, to: 40, attack: 0.01, release: 0.7, gain: 0.7 });
  },
  // `swell`: how long it builds (s; 0.25 by default). Port (cast timing): let go by hand, it peaks as the portal is gone.
  close: (x, swell = 0.25) => {
    const k = swell / 0.25;
    tone(x, { from: 40, to: 160, glide: 0.3 * k, attack: 0.25 * k, release: 0.12, gain: 0.6 });
    hiss(x, { type: "bandpass", from: 2400, to: 200, q: 0.8, attack: 0.28 * k, release: 0.1, gain: 0.3 });
  },
  fizzle: (x) => {
    tone(x, { from: 90, to: 60, attack: 0.004, release: 0.18, gain: 0.5 });
    tone(x, { from: 80, to: 50, attack: 0.004, release: 0.2, gain: 0.4, delay: 0.14 });
  },
  hum: { type: "sine", f: 55, detune: 1.5, lp: 380, wobble: 0.3, gain: 0.22, rush: 1 }
};

// The recorded hum's level; the oscillators are silent while it plays. Without it, Whoomp's hum.
const RECORDED_HUM = 0.5;
const HUSH: Hum = { ...WHOOMP.hum, gain: 0, rush: 0.8 };
function humNow() {
  return recorded.hum ? { h: HUSH, level: RECORDED_HUM } : { h: WHOOMP.hum, level: 0 };
}

// Walking through: the cinematic whoosh (mastered far hotter than the synth, hence its low level), a little higher or
// lower each time, cut where its tail goes silent and faded over its last fifth. Without it, Whoomp's rush.
function through(x: Ctx) {
  const b = recorded.whoosh;
  if (!b) return WHOOMP.through(x);
  const seconds = 3.45;
  const level = 0.35;
  const src = x.c.createBufferSource();
  src.buffer = b;
  src.playbackRate.value = 0.96 + Math.random() * 0.08;
  const g = x.c.createGain();
  g.gain.setValueAtTime(level, x.at);
  g.gain.setValueAtTime(level, x.at + seconds * 0.8);
  g.gain.linearRampToValueAtTime(0, x.at + seconds);
  src.connect(g).connect(x.out);
  src.start(x.at);
  src.stop(x.at + seconds + 0.02);
}

// Port: the portals' effects, a little lower overall (about -4 dB), their hum about -2.5 dB.
const PORTAL_LEVEL = 0.63;
const HUM_LEVEL = 0.75;
// (Port: the hum no longer steps back under a voice line; the line fits over it: ours/handsRig.tsx playMarvel.)
function pplay(make: (x: Ctx) => void, pan = 0, wet = 0.35) {
  play((x) => {
    const g = x.c.createGain();
    g.gain.value = PORTAL_LEVEL;
    g.connect(x.out);
    make({ ...x, out: g });
  }, pan, wet, "portal");
}

export const portalSound = {
  summon: (pan = 0, swell?: number) => pplay((x) => WHOOMP.summon(x, swell), pan, 0.3),
  land: (pan = 0, hard = 1) => pplay((x) => WHOOMP.land(x, hard), pan, 0.45),
  link: () => pplay((x) => WHOOMP.link(x), 0, 0.5),
  through: () => pplay((x) => through(x), 0, 0.4),
  close: (pan = 0, swell?: number) => pplay((x) => WHOOMP.close(x, swell), pan, 0.35),
  fizzle: () => pplay((x) => WHOOMP.fizzle(x), 0, 0.2),
  // Thrown: a whoosh that falls in pitch as it flies off, longer the further it goes.
  throw: (pan = 0, far = 4) =>
    pplay(
      (x) => {
        // Port: a soft, dark rush of air and a push you feel, longer the further it flies. No whistle, no falling tone.
        const time = 0.22 + Math.min(far, 14) * 0.025;
        hiss(x, { type: "lowpass", from: 1100, to: 300, q: 0.5, attack: 0.05, release: time, gain: 0.5 });
        hiss(x, { type: "bandpass", from: 360, to: 170, q: 0.6, attack: 0.03, release: time * 0.8, gain: 0.3 });
        tone(x, { from: 70, to: 54, glide: time, attack: 0.03, release: time, gain: 0.12 });
      },
      pan,
      0.3
    ),
  // Peeled off a wall: a sucking pop, then it comes away.
  peel: (pan = 0) =>
    pplay(
      (x) => {
        hiss(x, { type: "bandpass", from: 300, to: 1800, q: 2.5, attack: 0.08, release: 0.05, gain: 0.3 });
        tone(x, { from: 180, to: 520, glide: 0.08, attack: 0.002, release: 0.09, gain: 0.45, delay: 0.12 });
        WHOOMP.summon({ ...x, at: x.at + 0.12 });
      },
      pan,
      0.3
    ),
  // Stretched bigger or squeezed smaller: a rubbery wub, pitched by the size it is going to.
  resize: (size: number, pan = 0) =>
    pplay(
      (x) => {
        const f = 220 / Math.sqrt(size);
        tone(x, { type: "triangle", from: f * 0.85, to: f, glide: 0.12, attack: 0.01, release: 0.14, gain: 0.12 });
        hiss(x, { type: "bandpass", from: f * 4, to: f * 6, q: 4, attack: 0.01, release: 0.1, gain: 0.08 });
      },
      pan,
      0.2
    )
};

// ---- A portal's own sound while it is open: a hum, louder close, and a rush of air as it moves -----------------------

type Loop = { update: (near: number, speed: number, pan: number, carried: boolean) => void; retune: () => void };
const loops: Loop[] = [];

export function makeLoop(): Loop {
  let nodes: null | {
    c: AudioContext;
    a: OscillatorNode;
    b: OscillatorNode;
    lfo: OscillatorNode;
    lfoDepth: GainNode;
    lp: BiquadFilterNode;
    humGain: GainNode;
    rush: BiquadFilterNode;
    rushGain: GainNode;
    pan: StereoPannerNode;
    sample: AudioBufferSourceNode | null;
    sampleLp: BiquadFilterNode;
    sampleGain: GainNode;
  } = null;
  const build = () =>
    sound.custom((c, master) => {
      if (nodes) return;
      const pan = c.createStereoPanner();
      pan.connect(mixNode(c, "hum", master));
      const send = c.createGain();
      send.gain.value = 0.25;
      pan.connect(send).connect(mixNode(c, "hum", hall(c, master).send));
      const a = c.createOscillator();
      const b = c.createOscillator();
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      const humGain = c.createGain();
      humGain.gain.value = 0;
      a.connect(lp);
      b.connect(lp);
      lp.connect(humGain).connect(pan);
      const lfo = c.createOscillator();
      const lfoDepth = c.createGain();
      lfo.connect(lfoDepth);
      lfoDepth.connect(a.frequency);
      lfoDepth.connect(b.frequency);
      const src = c.createBufferSource();
      src.buffer = noise(c);
      src.loop = true;
      const rush = c.createBiquadFilter();
      rush.type = "bandpass";
      rush.Q.value = 0.7;
      const rushGain = c.createGain();
      rushGain.gain.value = 0;
      src.connect(rush).connect(rushGain).connect(pan);
      const sampleLp = c.createBiquadFilter();
      sampleLp.type = "lowpass";
      sampleLp.frequency.value = 2500;
      const sampleGain = c.createGain();
      sampleGain.gain.value = 0;
      sampleLp.connect(sampleGain).connect(pan);
      a.start();
      b.start();
      lfo.start();
      src.start();
      nodes = { c, a, b, lfo, lfoDepth, lp, humGain, rush, rushGain, pan, sample: null, sampleLp, sampleGain };
      loop.retune();
    });
  const loop: Loop = {
    retune: () => {
      if (!nodes) return;
      const { h } = humNow();
      const t = nodes.c.currentTime;
      nodes.a.type = h.type;
      nodes.b.type = h.type;
      nodes.a.frequency.setTargetAtTime(h.f, t, 0.05);
      nodes.b.frequency.setTargetAtTime(h.f + h.detune, t, 0.05);
      nodes.lp.frequency.setTargetAtTime(h.lp, t, 0.05);
      nodes.lfo.frequency.setTargetAtTime(2 + h.wobble * 3, t, 0.05);
      nodes.lfoDepth.gain.setTargetAtTime(h.f * 0.02 * h.wobble, t, 0.05);
    },
    update: (near, speed, pan, carried) => {
      if (!nodes) {
        if (near > 0.001) build();
        return;
      }
      const { h, level } = humNow();
      const t = nodes.c.currentTime;
      // The recording starts once, when first wanted, somewhere random in it, so a pair never hums in phase.
      if (level && !nodes.sample && recorded.hum) {
        const src = nodes.c.createBufferSource();
        src.buffer = recorded.hum;
        src.loop = true;
        src.connect(nodes.sampleLp);
        src.start(0, Math.random() * recorded.hum.duration);
        nodes.sample = src;
      }
      const loud = near * (carried ? 1 : 0.6) * (1 + Math.min(speed, 3) * 0.25);
      nodes.sampleGain.gain.setTargetAtTime(loud * level * HUM_LEVEL, t, 0.08);
      nodes.sample?.playbackRate.setTargetAtTime(1 + Math.min(speed, 6) * 0.025, t, 0.08);
      nodes.sampleLp.frequency.setTargetAtTime(2500 * (1 + Math.min(speed, 6) * 0.5), t, 0.08);
      nodes.humGain.gain.setTargetAtTime(loud * h.gain * HUM_LEVEL, t, 0.08);
      nodes.rushGain.gain.setTargetAtTime(near * h.rush * Math.min(speed * speed * 0.03, 0.4), t, 0.05);
      nodes.rush.frequency.setTargetAtTime(300 + Math.min(speed, 8) * 380, t, 0.05);
      nodes.lp.frequency.setTargetAtTime(h.lp * (1 + Math.min(speed, 6) * 0.4), t, 0.08);
      nodes.pan.pan.setTargetAtTime(Math.max(-0.9, Math.min(0.9, pan)), t, 0.05);
    }
  };
  loops.push(loop);
  return loop;
}

// The reverb, the noise and every portal's hum built (silent) as soon as audio wakes, between frames, so the first summon
// or throw doesn't build them on the spot. True once done.
let warmed = false;
export function warmSound() {
  loadRecordings();
  if (warmed) return true;
  sound.custom((c, master) => {
    noise(c);
    loadSteps(c);
    warmed = hallSoon(c, master); // Port (perf): built over idle moments; done on a later call (this runs every 400 ms)
  });
  if (warmed) for (const loop of loops) loop.update(0.0011, 0, 0, false);
  return warmed;
}

// ---- Footsteps (port: rewritten for the hall's floor) -----------------------------------------------------------------
// A big, heavy man in worn boots on old, dusty concrete. Every step is three layers, each picked and varied on its own:
// - the boot: a recorded heel-and-toe on concrete and stone (12 of them, from four recordings, matched in tone and
//   loudness and pitched a little down), with a short low push under it for the weight of a big body;
// - the grit: a recorded scuff on gritty concrete (8), high-passed so only the crunch of the dust and sand is left;
// - in a puddle (`wet` near 1, from the room's wet map), a recorded splash in shallow water (12) takes the grit's place,
//   and the boot under it is muffled a little; on the damp rim, something between.
// The recordings are CC0, from Freesound (see sounds/steps/CREDITS-steps.txt). They are fetched and decoded once, the
// first time audio wakes; until they are (or if they never arrive) a synthesised step of the same shape plays instead.

const vary = (amount: number) => 1 + (Math.random() * 2 - 1) * amount;
const ball = () => 0.075 + Math.random() * 0.03;
const WET = 0.12;
// Port (polish): 0.32 -> 0.48 (+3.5 dB). Measured in the cistern, a step at 0.32 sat under the room's bed and 10 dB under a
// wading stride; now about 6 dB under the stride and clear of the bed.
const STEP_LEVEL = 0.48;
// The layers' levels against each other (the files are loudness-matched: boot and splash alike, the grit 4 dB under).
// Measured offline, a step lands at about the old synthesised one's loudness, with its energy in the weight (40-150 Hz)
// and the body (150-800 Hz) instead of in clicks.
const BOOT = 0.7;
const GRIT = 0.5;
const SPLASH = 0.85;
const WEIGHT = 0.13;

const STEPS = { dry: 12, grit: 8, wet: 12 };
type Bank = keyof typeof STEPS;
const banks: Record<Bank, AudioBuffer[]> = { dry: [], grit: [], wet: [] };
const lastOf: Partial<Record<Bank, AudioBuffer>> = {};
let stepsAsked = false;
function loadSteps(c: BaseAudioContext) {
  if (stepsAsked) return;
  stepsAsked = true;
  for (const bank of Object.keys(STEPS) as Bank[]) {
    for (let i = 1; i <= STEPS[bank]; i++) {
      fetch(asset("sound:steps", `${bank}-${String(i).padStart(2, "0")}`))
        .then((answer) => (answer.ok ? answer.arrayBuffer() : null))
        .then((data) => (data ? c.decodeAudioData(data) : null))
        .then((b) => void (b && banks[bank].push(b)))
        .catch((e) => (console.warn("Portals sound: a sound file did not load", e), undefined)); // Port (sound): said, not silent
    }
  }
}
const recordedSteps = () => banks.dry.length >= 4 && banks.grit.length >= 3 && banks.wet.length >= 4;
// Any one of a bank but the one it played last.
function pick(bank: Bank) {
  const list = banks[bank];
  let b = list[Math.floor(Math.random() * list.length)];
  if (b === lastOf[bank] && list.length > 1) b = list[(list.indexOf(b) + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length];
  lastOf[bank] = b;
  return b;
}
function sample(x: Ctx, b: AudioBuffer, o: { gain: number; rate: number; delay?: number; lp?: number }) {
  const { c } = x;
  const src = c.createBufferSource();
  src.buffer = b;
  src.playbackRate.value = o.rate;
  let node: AudioNode = src;
  if (o.lp) {
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = o.lp;
    f.Q.value = 0.5;
    node = node.connect(f);
  }
  const g = c.createGain();
  g.gain.value = o.gain;
  node.connect(g).connect(x.out);
  src.start(x.at + (o.delay ?? 0));
}

// One recorded footfall. `side` is -1 for the left foot and 1 for the right: the left a touch lower. `pitch` below 1 is
// for a landing, all the weight coming down at once. Running, the sole scuffs the grit a little harder.
function recordedFootfall(x: Ctx, g: number, side: number, wet: number, run: boolean, pitch = 1) {
  const water = Math.min(1, Math.max(0, (wet - 0.1) / 0.6));
  const dry = Math.max(0, 1 - wet * 1.6);
  const rate = pitch * vary(0.03) * (1 - side * 0.012) * (run ? 1.02 : 1);
  sample(x, pick("dry"), { gain: g * BOOT * vary(0.1) * (1 - 0.3 * water), rate, lp: water > 0.05 ? 6000 - 3500 * water : 0 });
  // Under it, the weight: a short low push of the body coming down onto the heel, which close-up recordings lose.
  tone(x, { from: 92 * rate, to: 52, glide: 0.09, attack: 0.006, release: 0.1, gain: g * WEIGHT * vary(0.1) });
  if (dry > 0.02) sample(x, pick("grit"), { gain: g * GRIT * dry * (0.6 + Math.random() * 0.7) * (run ? 1.25 : 1), rate: vary(0.05), delay: 0.003 + Math.random() * 0.014 });
  if (water > 0) sample(x, pick("wet"), { gain: g * SPLASH * water * vary(0.12), rate: pitch * vary(0.04), delay: 0.002 + Math.random() * 0.008 });
}

// The synthesised stand-in, the same shape: a low thump for the heel and the body's weight on it, a smaller one for the
// ball of the foot a beat later, and a soft crunch of grit (a smear of fine grains, never a click) under both.
function crunch(x: Ctx, g: number, span: number) {
  hiss(x, { type: "bandpass", from: 3400 * vary(0.2), to: 2200, q: 0.7, attack: 0.006, hold: 0.015, release: span + 0.05, gain: 0.1 * g });
  const count = 10 + Math.floor(Math.random() * 6);
  for (let i = 0; i < count; i++) {
    hiss(x, { type: "bandpass", from: 2200 + Math.random() * 3800, q: 1.4, attack: 0.002, release: 0.006 + Math.random() * 0.01, gain: g * (0.06 + Math.random() * 0.08), delay: Math.random() * (span + 0.06) });
  }
}
function splash(x: Ctx, g: number, delay = 0) {
  hiss(x, { type: "bandpass", from: 1800 * vary(0.2), to: 650, q: 0.8, attack: 0.004, release: 0.16, gain: 0.45 * g, delay });
  hiss(x, { type: "highpass", from: 4200, q: 0.6, attack: 0.003, release: 0.09, gain: 0.12 * g, delay: delay + 0.012 });
  for (let i = 0; i < 4; i++) {
    const f = 900 + Math.random() * 1400;
    tone(x, { from: f, to: f * (1.4 + Math.random() * 0.5), glide: 0.03, attack: 0.002, release: 0.035 + Math.random() * 0.03, gain: 0.04 * g, delay: delay + 0.04 + Math.random() * 0.16 });
  }
  tone(x, { from: 190 * vary(0.15), to: 95, attack: 0.004, release: 0.09, gain: 0.14 * g, delay: delay + 0.015 });
}
function synthFootfall(x: Ctx, g: number, side: number, wet: number, pitch = 1) {
  const v = pitch * vary(0.08) * (1 - side * 0.02);
  const dry = Math.max(0, 1 - wet * 1.4);
  const muffle = 1 - 0.3 * Math.min(1, wet);
  // The heel, and the weight on it.
  tone(x, { from: 125 * v, to: 58 * v, glide: 0.06, attack: 0.004, release: 0.1, gain: 0.26 * g });
  hiss(x, { type: "lowpass", from: 520 * v * muffle, to: 130, q: 0.6, attack: 0.003, release: 0.09, gain: 0.45 * g });
  hiss(x, { type: "bandpass", from: 820 * v * muffle, to: 420, q: 0.9, attack: 0.003, release: 0.05, gain: 0.5 * g });
  // The ball of the foot.
  const b = ball();
  tone(x, { from: 110 * v, to: 64 * v, attack: 0.004, release: 0.06, gain: 0.1 * g, delay: b });
  hiss(x, { type: "bandpass", from: 650 * v * muffle, to: 300, q: 0.8, attack: 0.004, release: 0.05, gain: 0.28 * g, delay: b });
  if (dry > 0.05) crunch(x, g * dry, b);
  if (wet > 0.15) splash(x, g * Math.min(1, wet * 1.3), 0.005);
}

// One footfall, recorded once the recordings are in, synthesised until then.
function footfall(x: Ctx, g: number, side: number, wet: number, run: boolean, pitch = 1) {
  loadSteps(x.c);
  if (recordedSteps()) recordedFootfall(x, g, side, wet, run, pitch);
  else synthFootfall(x, g, side, wet, pitch);
}

// Footsteps, left and right in turn, a little to each side.
let foot = 1;
export function step(gain = 1, wet = 0) {
  foot = -foot;
  const side = foot;
  const g = gain * STEP_LEVEL * vary(0.12);
  play((x) => footfall(x, g, side, wet, gain > 1.1), side * 0.06 + (Math.random() - 0.5) * 0.04, WET + wet * 0.06, "steps");
}

// ---- Wading (port): knee-deep in the cistern's pool -----------------------------------------------------------------
// A heavy man wading: every stride is the leg driving through the water (a recorded wade, pitched down for his weight
// and darkened), the boot setting down on the drowned stone a beat later (a dull, muffled thud: it is under water), and
// the water running off the other leg as it lifts (a few small drops falling back in, into the room's long echo).
// Moving through the water at all, the legs stir it: a quiet recorded loop that follows his speed.
// The recordings are CC0, from Freesound (sounds/wade/CREDITS-wade.txt).
const WADE_LEVEL = 0.36;
const wades: AudioBuffer[] = [];
let lastWade: AudioBuffer | null = null;
let stirBuf: AudioBuffer | null = null;
let wadeAsked = false;
function loadWade(c: BaseAudioContext) {
  if (wadeAsked) return;
  wadeAsked = true;
  const get = (url: string) =>
    fetch(url)
      .then((a) => (a.ok ? a.arrayBuffer() : null))
      .then((d) => (d ? c.decodeAudioData(d) : null))
      .catch((e) => (console.warn("Portals sound: a sound file did not load", e), null)); // Port (sound): said, not silent
  for (let i = 1; i <= 15; i++) void get(asset("sound:wade", `wade-${String(i).padStart(2, "0")}`)).then((b) => void (b && wades.push(b)));
  void get(asset("sound:wade", "stir")).then((b) => (stirBuf = b ? seamless(b) : null));
}
function drops(x: Ctx, g: number, from: number) {
  const n = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const f = 700 + Math.random() * 900;
    tone(x, { from: f * 0.75, to: f, glide: 0.03, attack: 0.002, release: 0.07 + Math.random() * 0.08, gain: g * (0.025 + Math.random() * 0.03), delay: from + i * (0.06 + Math.random() * 0.12), lp: 2600 });
  }
}
export function wade(gain = 1, depth = 0.45, speed = 1) {
  foot = -foot;
  const side = foot;
  const g = gain * WADE_LEVEL * vary(0.12) * Math.min(1, 0.5 + depth);
  play(
    (x) => {
      loadWade(x.c);
      if (wades.length >= 4) {
        let b = wades[Math.floor(Math.random() * wades.length)];
        if (b === lastWade) b = wades[(wades.indexOf(b) + 1 + Math.floor(Math.random() * (wades.length - 1))) % wades.length];
        lastWade = b;
        sample(x, b, { gain: g * (0.75 + 0.35 * Math.min(1.4, speed)), rate: 0.86 * vary(0.04) * (1 - side * 0.015), lp: 3800 + Math.random() * 900 });
      } else {
        // until the recordings are in: a synthesised push of water
        hiss(x, { type: "bandpass", from: 500, to: 1400, q: 0.7, attack: 0.08, hold: 0.05, release: 0.25, gain: 0.35 * g });
        hiss(x, { type: "lowpass", from: 900, to: 300, q: 0.5, attack: 0.05, release: 0.3, gain: 0.3 * g });
      }
      // the boot on the drowned stone: low and muffled
      const at = 0.14 + Math.random() * 0.06;
      tone(x, { from: 78 * vary(0.06), to: 46, glide: 0.08, attack: 0.008, release: 0.14, gain: g * 0.16, delay: at });
      hiss(x, { type: "lowpass", from: 260, to: 90, q: 0.6, attack: 0.006, release: 0.12, gain: g * 0.35, delay: at });
      // the other leg lifting: water running off it
      drops(x, g, 0.28 + Math.random() * 0.12);
    },
    side * 0.08 + (Math.random() - 0.5) * 0.05,
    WET + 0.14,
    "wade"
  );
}
// Stepping into the water from the walk (or landing in it): a heavier plunge and a wash of water.
export function plunge(gain = 1) {
  const g = gain * WADE_LEVEL * 1.3;
  play(
    (x) => {
      loadWade(x.c);
      if (wades.length) sample(x, wades[Math.floor(Math.random() * wades.length)], { gain: g * 1.1, rate: 0.78, lp: 3200 });
      tone(x, { from: 70, to: 38, attack: 0.006, release: 0.25, gain: g * 0.22, delay: 0.05 });
      hiss(x, { type: "lowpass", from: 700, to: 150, q: 0.5, attack: 0.01, release: 0.5, gain: g * 0.4 });
      drops(x, g * 1.3, 0.3);
      drops(x, g, 0.55);
    },
    0,
    WET + 0.18,
    "wade"
  );
}
// The water stirred by the legs while wading, following his speed (0 when out of the water). Every frame.
let stir: { src: AudioBufferSourceNode; g: GainNode; f: BiquadFilterNode; c: AudioContext } | null = null;
export function wadeStir(speed: number, inWater: boolean) {
  if (!inWater && !stir) return;
  sound.custom((c, master) => {
    loadWade(c);
    if (!stir) {
      if (!stirBuf || !inWater) return;
      const src = c.createBufferSource();
      src.buffer = stirBuf;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 900;
      const g = c.createGain();
      g.gain.value = 0;
      const send = c.createGain();
      send.gain.value = 0.25;
      src.connect(f).connect(g).connect(mixNode(c, "wade", master));
      g.connect(send).connect(mixNode(c, "wade", hall(c, master).send));
      src.start();
      stir = { src, g, f, c };
    }
    const t = c.currentTime;
    const v = inWater ? Math.min(1, speed / 3) : 0;
    stir.g.gain.setTargetAtTime(v * 0.22, t, v > stir.g.gain.value ? 0.12 : 0.35);
    stir.f.frequency.setTargetAtTime(500 + 1600 * v, t, 0.2);
    stir.src.playbackRate.setTargetAtTime(0.85 + 0.15 * v, t, 0.3);
  });
}

// Landing from a fall: both feet a beat apart on the same surface, a little lower and the first harder, and the body's
// weight under them.
export function land(gain = 1, wet = 0) {
  const g = gain * 0.32 * 1.4; // as before the footsteps were raised: a landing was already well over a step
  play(
    (x) => {
      const lead = Math.random() < 0.5 ? -1 : 1;
      footfall(x, g * 1.25, lead, wet, true, 0.9);
      footfall({ ...x, at: x.at + 0.02 + Math.random() * 0.015 }, g * 0.95, -lead, wet, true, 0.93);
      hiss(x, { type: "lowpass", from: 380, to: 80, q: 0.7, attack: 0.004, release: 0.2, gain: 0.4 * g });
      tone(x, { from: 85, to: 42, attack: 0.003, release: 0.16, gain: 0.3 * g });
    },
    0,
    WET + 0.06,
    "land"
  );
}

// Port (polish): the Stair Hall's stone door (CC0 recording, sounds/door/CREDITS-door.txt). Rising (0.9 s): a heavy grind
// and a dull knock as it seats in its housing. Falling shut (0.35 s): a short scrape and the slab's weight hitting stone.
const doorBufs: Record<string, AudioBuffer | null | undefined> = {};
function doorBuf(c: BaseAudioContext, name: string) {
  if (doorBufs[name] === undefined) {
    doorBufs[name] = null;
    void fetch(asset("sound:door", name))
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((d) => (d ? c.decodeAudioData(d) : null))
      .then((b) => void (doorBufs[name] = b))
      .catch((e) => (console.warn("Portals sound: a sound file did not load", e), undefined)); // Port (sound): said, not silent
  }
  return doorBufs[name];
}
export function stoneDoor(opening: boolean, pan = 0) {
  play(
    (x) => {
      const b = doorBuf(x.c, opening ? "grind-open" : "grind-shut");
      if (b) sample(x, b, { gain: opening ? 0.8 : 0.9, rate: 0.82, lp: 4200 });
      else hiss(x, { type: "bandpass", from: 240, to: 160, q: 0.8, attack: 0.05, hold: opening ? 0.6 : 0.2, release: 0.25, gain: 0.25 });
      const end = opening ? 0.88 : 0.33;
      tone(x, { from: opening ? 70 : 58, to: 34, attack: 0.004, release: opening ? 0.35 : 0.6, gain: opening ? 0.25 : 0.55, delay: end });
      hiss(x, { type: "lowpass", from: opening ? 500 : 700, to: 90, q: 0.6, attack: 0.004, release: opening ? 0.2 : 0.4, gain: opening ? 0.3 : 0.6, delay: end });
    },
    pan,
    0.5,
    "door"
  );
}
// Port (level): the cistern's entry slab sliding shut behind you, slowly (`seconds`, its whole travel): a long heavy
// grind (CC0, sounds/door/CREDITS-door.txt) over a low rumble, then the thud as it seats, a second smaller knock as it
// settles, and grit trickling down after.
export function slabClose(seconds: number, pan = 0) {
  play(
    (x) => {
      const b = doorBuf(x.c, "slab-close");
      if (b) sample(x, b, { gain: 1.0, rate: b.duration / (seconds + 0.15), lp: 5200 });
      else hiss(x, { type: "bandpass", from: 260, to: 150, q: 0.7, attack: 0.4, hold: seconds - 0.8, release: 0.4, gain: 0.22 });
      tone(x, { from: 41, to: 36, attack: 0.6, hold: seconds - 1.0, release: 0.5, gain: 0.32, lp: 120 });
      hiss(x, { type: "lowpass", from: 220, to: 120, q: 0.5, attack: 0.5, hold: seconds - 0.9, release: 0.45, gain: 0.2 });
      const end = seconds;
      tone(x, { from: 58, to: 27, attack: 0.003, release: 1.1, gain: 0.85, delay: end });
      hiss(x, { type: "lowpass", from: 650, to: 60, q: 0.6, attack: 0.003, release: 0.7, gain: 0.8, delay: end });
      tone(x, { from: 49, to: 31, attack: 0.004, release: 0.45, gain: 0.3, delay: end + 0.27 });
      hiss(x, { type: "lowpass", from: 420, to: 90, q: 0.6, attack: 0.004, release: 0.3, gain: 0.28, delay: end + 0.27 });
      hiss(x, { type: "bandpass", from: 3200, to: 1700, q: 1.1, attack: 0.08, hold: 0.5, release: 1.4, gain: 0.045, delay: end + 0.12 });
    },
    pan,
    0.6,
    "door"
  );
}

// Fetched as audio wakes, so the first opening has its recording.
export function warmDoor() {
  sound.custom((c) => {
    doorBuf(c, "grind-open");
    doorBuf(c, "grind-shut");
    doorBuf(c, "slab-close");
  });
}

// Port: the building blocks, for the story moments (../ours/moments.ts) to sound like they happen in the same hall.
export { play, tone, hiss, env, noise, hall };
export type { Ctx };
