// The body in first person: how the eye moves with the legs, the crouch, and how hard he is breathing.
// Pure maths, no three.js and no audio, so it can be stepped in Node (tools/bodyfeel-sim) and plotted.
// The game (29-portal/index.tsx) feeds it the stride it already keeps for the footsteps, and applies `out` to the camera
// after its own transform; the breaths it asks for are played by bodySound.ts. Research and sources: CHARACTER-FEEL.md.
//
// The head bob follows the legs, not a sine on a timer:
// - vertical: lowest just after each heel strike (the weight comes onto the leg), highest at mid-stance; with a little
//   spring kick at each footfall on top, so the steps land rather than float;
// - lateral: the weight shifts over the standing foot, so it swings side to side once every two steps;
// - a tiny roll with the sway, a tiny nod at each footfall, and a small surge forward and back (the push-off, the catch);
// - all of it scaled by speed and eased in and out as you start and stop; nothing at all in the air.
// Walking is subtle (about 2 cm up and down, under 2 cm across). Running is deeper and quicker, its low point later in
// the step. Crouch-walking is the most: short, slow steps with the legs bent, so each step lifts and drops the body and
// the weight rocks further from foot to foot, the body leaning forward over the knees.
// Comfort: translation carries most of it (the eyes stay on what you look at, as real eyes do), the rotations are a
// fraction of a degree, and the dev panel can turn it down or off (Xbox Accessibility Guideline 117).

import { BODY } from "./bodyFeel.data";
import { onTable } from "../shared/data/table";

// ---- settings (the dev panel's Body row), kept per browser ----------------------------------------------------------
// How every player starts is a data file (data/body.json; bodyFeel.data.ts; DATA.md); each player's own choice is kept here.
// The workshop's Body section edits the file's values through the studio's override layer, and they become this
// browser's choice too (as the sidebar always did), so the game plays them.
const KEY = "portal.bodyFeel";
export const feelSettings = {
  bob: BODY.live.bob,
  breath: BODY.live.breath,
  strength: BODY.live.strength,
  listeners: new Set<() => void>(),
  set(patch: Partial<{ bob: boolean; breath: boolean; strength: number }>) {
    Object.assign(this, patch);
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ bob: this.bob, breath: this.breath, strength: this.strength }));
    } catch {}
    for (const l of this.listeners) l();
  }
};
try {
  const saved = typeof window !== "undefined" ? JSON.parse(window.localStorage.getItem(KEY) || "null") : null;
  if (saved) Object.assign(feelSettings, { bob: saved.bob !== false, breath: saved.breath !== false, strength: Math.max(0, Math.min(2, +saved.strength || BODY.bundled.strength)) });
} catch {}
onTable("body", () => feelSettings.set({ bob: BODY.live.bob, breath: BODY.live.breath, strength: BODY.live.strength }));

// ---- the crouch ------------------------------------------------------------------------------------------------------
// Down: the eye drops 0.58 m (1.62 -> 1.04, a squat-walk for a big man) over a quarter of a second; up a little slower.
// The body's collision height drops with it (1.75 -> 1.17), so you fit under things about 1.2 m high.
export const CROUCH = { drop: 0.58, height: 1.17, speed: 1.8, stride: 0.72, down: 0.24, up: 0.3 };
const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);

// ---- the gaits -------------------------------------------------------------------------------------------------------
// v: vertical half-range (m); lat: side-to-side half-range (m); roll, nod (rad); surge: fore-aft (m); lag: where in the
// step the low point falls (0 = the heel strike); impact: the footfall's spring kick (m/s, downward).
type Gait = { v: number; lat: number; roll: number; nod: number; surge: number; lag: number; impact: number };
const WALK_G: Gait = { v: 0.011, lat: 0.008, roll: 0.004, nod: 0.003, surge: 0.003, lag: 0.05, impact: 0.05 };
const RUN_G: Gait = { v: 0.019, lat: 0.006, roll: 0.0055, nod: 0.005, surge: 0.004, lag: 0.14, impact: 0.1 };
const CROUCH_G: Gait = { v: 0.024, lat: 0.019, roll: 0.0085, nod: 0.0065, surge: 0.009, lag: 0.1, impact: 0.08 };
const mix = (a: Gait, b: Gait, t: number): Gait => {
  const o = { ...a };
  for (const k of Object.keys(a) as (keyof Gait)[]) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
};
// The vertical shape over one step, from the heel strike (u = 1 there): a narrower trough than a sine, a broader crest,
// its mean taken out so it never shifts the eye on average. mean of cos^(2k) over a cycle, k = 1.6: 0.413.
const BOB_K = 1.6;
const BOB_MEAN = 0.413;

export type FeelInput = {
  dt: number;
  speed: number; // horizontal, m/s
  walk: number; // the walking speed, m/s (what speed 1x means)
  grounded: boolean;
  run: number; // 0..1, eased: how flat out he is running
  phase: number; // 0..1 through the current step, 0 at the heel strike
};

export function makeFeel() {
  return {
    t: 0,
    steps: 0, // footfalls so far: with phase, where in the two-step cycle the body is
    move: 0, // eased bob amount (0 standing, 1 walking, more running)
    run: 0,
    // the crouch: wanted, its linear progress, and that eased (what the eye and the body follow)
    crouchWant: false,
    crouchLin: 0,
    crouch: 0,
    // springs: the eye's vertical give (footfalls, landing, take-off) and its pitch nod
    y: 0,
    yv: 0,
    p: 0,
    pv: 0,
    // the chest rising with each breath (eased toward heaveGoal)
    heave: 0,
    heaveGoal: 0,
    heaveRate: 2,
    // breathing
    exert: 0,
    nextIn: 1.5,
    nextOut: -1,
    runSteps: 0,
    locked: false,
    lastStepDur: 0.33,
    out: { y: 0, x: 0, z: 0, roll: 0, pitch: 0 }
  };
}
export type Feel = ReturnType<typeof makeFeel>;

// The crouch key: moves the crouch toward down or up. `canStand` says there is room over the head to stand.
export function crouchStep(f: Feel, dt: number, want: boolean, canStand: boolean) {
  f.crouchWant = want || (f.crouchLin > 0 && !canStand);
  const goal = f.crouchWant ? 1 : 0;
  const rate = 1 / (goal > f.crouchLin ? CROUCH.down : CROUCH.up);
  f.crouchLin = goal > f.crouchLin ? Math.min(goal, f.crouchLin + rate * dt) : Math.max(goal, f.crouchLin - rate * dt);
  f.crouch = smoother(f.crouchLin);
  return f.crouch;
}

// A footfall (the game's step). Each one kicks the eye down a little, harder running.
export function feelFootfall(f: Feel) {
  f.steps += 1;
  if (!feelSettings.bob) return;
  const g = mix(mix(WALK_G, RUN_G, f.run), CROUCH_G, f.crouch * (1 - f.run));
  f.yv -= g.impact * Math.min(1.3, f.move) * feelSettings.strength;
}

// Landing from a fall: the knees give, and the head nods with it. `fall` is the speed coming down (m/s): a jump onto
// level ground lands at about 6.6, a drop of 3 m at about 9.
export function feelLand(f: Feel, fall: number) {
  if (!feelSettings.bob || fall < 2.2) return;
  const s = feelSettings.strength;
  f.yv -= Math.min(1.5, (fall - 2) * 0.16) * s;
  f.pv -= Math.min(0.3, (fall - 2) * 0.03) * s;
}
// Taking off: the body goes up and the head, a beat behind it, dips a centimetre.
export function feelJump(f: Feel) {
  if (!feelSettings.bob) return;
  f.yv -= 0.3 * feelSettings.strength;
}

// One frame of the eye: fills f.out with offsets to apply after the camera's own transform (y up, x along the view's
// flat right, z along its flat forward; roll and pitch in radians).
export function feelFrame(f: Feel, i: FeelInput) {
  const dt = Math.min(i.dt, 0.05);
  f.t += dt;
  const s = feelSettings.bob ? feelSettings.strength : 0;
  // How much the legs move the eye: eased in over about a quarter of a second, out over a third.
  const want = i.grounded ? Math.min(1.35, i.speed / Math.max(0.1, i.walk * (1 - 0.55 * f.crouch))) : 0;
  f.move += (want - f.move) * (1 - Math.exp(-dt * (want > f.move ? 7 : 5)));
  f.run += (i.run - f.run) * (1 - Math.exp(-dt * 4));
  const g = mix(mix(WALK_G, RUN_G, f.run), CROUCH_G, f.crouch * (1 - f.run));
  const m = Math.min(1, f.move) * s;
  const P = f.steps + Math.min(0.999, Math.max(0, i.phase));
  const u = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * (P - g.lag)), BOB_K);
  const vert = -(u - BOB_MEAN) * 2 * g.v;
  const lat = Math.sin(Math.PI * (P - g.lag * 0.5)) * g.lat;
  const roll = -Math.sin(Math.PI * (P - g.lag)) * g.roll;
  const nod = -(u - BOB_MEAN) * g.nod;
  const surge = -Math.sin(2 * Math.PI * (P - g.lag)) * g.surge;
  // The springs (integrated in steps of at most 8 ms): critically-ish damped, a little give and back.
  const n = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / n;
  for (let k = 0; k < n; k++) {
    f.yv += (-130 * f.y - 15 * f.yv) * h;
    f.y += f.yv * h;
    f.pv += (-150 * f.p - 17 * f.pv) * h;
    f.p += f.pv * h;
  }
  f.y = Math.max(-0.14, Math.min(0.05, f.y));
  f.heave += (f.heaveGoal - f.heave) * (1 - Math.exp(-dt * f.heaveRate));
  const breathe = f.heave * 0.0014 * (0.3 + f.exert) * (feelSettings.bob ? 1 : 0);
  // Crouched, the body leans forward over the knees (the eye a few centimetres ahead), more as he walks.
  const lean = f.crouch * (0.05 + 0.03 * Math.min(1, f.move));
  f.out.y = vert * m + f.y + breathe;
  f.out.x = lat * m;
  f.out.z = surge * m + lean;
  f.out.roll = roll * m;
  f.out.pitch = nod * m + f.p;
  return f.out;
}

// ---- breathing ---------------------------------------------------------------------------------------------------------
// Exertion (0..1) climbs while running, slowly (about half after 10 s, most of the way after 30 s), and falls back at rest
// over 20 s or so; walking settles it near 0.12, a crouch-walk near 0.2 (the legs work). Each jump adds a little.
// Running, the breaths lock to the strides as runners' do (locomotor-respiratory coupling): in on one footfall, out a few
// steps later; a breath every three strides (6 steps) when fresh, 2.5 as it builds, every two (4 steps) when blown.
// Otherwise they run free, their period from the exertion (4 s at rest down to 1.15 s blown), with a little jitter.
// At rest and fresh they fall silent (still timed, so the chest still moves).
export type BreathEvent = { kind: "in" | "out" | "catch" | "land" | "grunt"; bank: "soft" | "heavy" | "deep"; level: number; slot: number };
type Emit = (e: BreathEvent) => void;

const period = (f: Feel) => (4 - 2.85 * Math.pow(f.exert, 0.8)) * (1 - 0.1 * f.crouch);
const level = (f: Feel, walking: number) => Math.max(0, Math.min(1, f.exert * 0.9 + 0.1 * walking));
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bankFor = (f: Feel, slotHint: number, rnd: () => number): BreathEvent["bank"] =>
  rnd() < smoothstep(0.28, 0.58, f.exert) ? (slotHint > 1.6 ? "deep" : "heavy") : "soft";

export function breathFrame(f: Feel, i: FeelInput & { running: boolean }, emit: Emit, rnd: () => number = Math.random) {
  const dt = Math.min(i.dt, 0.05);
  const walking = i.grounded ? Math.min(1, i.speed / i.walk) : 0;
  if (i.running) f.exert += (1 - f.exert) * (dt / 16);
  else if (walking > 0.2) {
    const goal = 0.12 + 0.08 * f.crouch;
    f.exert += (goal - f.exert) * (dt / (f.exert < goal ? 14 : 16));
  } else f.exert -= f.exert * (dt / 10);
  f.exert = Math.max(0, Math.min(1, f.exert));
  // Running, the footfalls drive the breaths (breathStep); here only the free rhythm.
  const lockNow = i.running && i.grounded;
  if (lockNow !== f.locked) {
    f.locked = lockNow;
    f.runSteps = 0;
    if (!lockNow && i.grounded) {
      // out of the run (stopped, not jumped: a jump keeps its own catch of breath): the recovery takes over soon
      f.nextIn = Math.min(f.nextIn, f.t + 0.35);
      if (f.nextOut > 0) f.nextOut = Math.min(f.nextOut, f.t + 0.1);
    }
  }
  if (f.locked) return;
  const audible = f.exert > 0.05 || walking > 0.3;
  const lv = level(f, walking);
  if (f.nextOut > 0 && f.t >= f.nextOut) {
    const slot = Math.max(0.3, f.nextIn - f.t);
    if (audible) emit({ kind: "out", bank: bankFor(f, slot + 0.5, rnd), level: lv, slot });
    f.nextOut = -1;
    f.heaveGoal = 0;
    f.heaveRate = 2.2 / Math.max(0.4, slot);
  }
  if (f.t >= f.nextIn) {
    const T = period(f) * (0.94 + 0.12 * rnd());
    const inFor = T * (0.36 + 0.06 * rnd());
    if (audible) emit({ kind: "in", bank: bankFor(f, T, rnd), level: lv * 0.95, slot: inFor });
    f.nextOut = f.t + inFor;
    f.nextIn = f.t + T;
    f.heaveGoal = 1;
    f.heaveRate = 2.5 / Math.max(0.3, inFor);
  }
}

// Running: a footfall. `stepDur` is the time to the next footfall (s).
export function breathStep(f: Feel, stepDur: number, emit: Emit, rnd: () => number = Math.random) {
  f.lastStepDur = stepDur;
  if (!f.locked) return;
  const N = f.exert < 0.35 ? 6 : f.exert < 0.7 ? 5 : 4;
  const half = Math.floor(N / 2);
  const k = f.runSteps % N;
  f.runSteps += 1;
  const lv = level(f, 1);
  if (k === 0) {
    emit({ kind: "in", bank: f.exert > 0.3 ? "heavy" : bankFor(f, 1, rnd), level: lv * 0.95, slot: half * stepDur });
    f.heaveGoal = 1;
    f.heaveRate = 2.5 / Math.max(0.3, half * stepDur);
  } else if (k === half) {
    emit({ kind: "out", bank: f.exert > 0.3 ? "heavy" : bankFor(f, 1, rnd), level: lv, slot: (N - half) * stepDur });
    f.heaveGoal = 0;
    f.heaveRate = 2.2 / Math.max(0.3, (N - half) * stepDur);
  }
}

// Take-off: a quick, sharp catch of breath; the rhythm starts again after it.
export function breathJump(f: Feel, emit: Emit) {
  f.exert = Math.min(1, f.exert + 0.04);
  emit({ kind: "catch", bank: "heavy", level: 0.35 + 0.65 * f.exert, slot: 0.28 });
  f.nextIn = Math.max(f.nextIn, f.t + 0.9);
  f.nextOut = -1;
  f.runSteps = 0;
  f.heaveGoal = 1;
  f.heaveRate = 9;
}
// Landing: a soft breath pushed out by the impact, a low grunt only from a real drop. `fall` in m/s.
export function breathLand(f: Feel, fall: number, emit: Emit) {
  if (fall < 5) return;
  f.exert = Math.min(1, f.exert + Math.min(0.08, (fall - 5) * 0.012));
  const hard = Math.min(1, (fall - 5) / 7);
  emit({ kind: fall > 10.5 ? "grunt" : "land", bank: "heavy", level: 0.3 + 0.7 * hard, slot: 0.6 });
  f.nextIn = Math.max(f.nextIn, f.t + 0.8);
  f.nextOut = -1;
  f.runSteps = 0;
  f.heaveGoal = 0;
  f.heaveRate = 6;
}
