// Workshop timeline: the game's adapters the portal clips share. Targets for a hands.js gesture (its key times, read
// from ACTIONS and written back in place) and for CAST_TIMING's fields; the portals as the game holds them; the hint's
// fade; the portal's open and close curves.
import { handsCtl } from "../../ours/handsRig";
import { CAST_TIMING } from "../../ours/hands.js";
import { CARRY_SCALE } from "../../29-portal/portal";
import { eq, FPS, n3, type ClipCtx, type ClipEdit, type Span, type Target } from "../clip";
import { num, value } from "../targets";

const W = window as unknown as Record<string, any>;

// ---- a hands.js gesture (ACTIONS[name]): the right hand's key times are the layer's keys; the left hand and the finger
// lag scale with the whole. The tables as they were when the page loaded are kept, and the live ones rewritten from them.
type Key = { t: number; [k: string]: unknown };
type Action = { dur: number; fd?: number; peak?: number; R: Key[]; L: Key[] | string; [k: string]: unknown };
const pristine: Record<string, Action> = {};
const actions = (): Record<string, Action> | null => (handsCtl.hands as any)?._tune?.ACTIONS ?? null;
const clone = (a: Action): Action => ({ ...a, R: a.R.map((k) => ({ ...k })), L: Array.isArray(a.L) ? a.L.map((k) => ({ ...k })) : a.L });
// piecewise-linear: a time on the original keys to the same place between the moved ones
const mapTime = (from: number[], to: number[], t: number) => {
  for (let i = 0; i < from.length - 1; i++) if (t <= from[i + 1]) return to[i] + ((t - from[i]) / Math.max(1e-6, from[i + 1] - from[i])) * (to[i + 1] - to[i]);
  return to[to.length - 1];
};

// A copy of a gesture under another name (the placed close's own "dismissPlaced", from ACTIONS.dismiss as the page
// loaded), for a clip to retime apart from the original. Made once; true if it is there.
export function copyAction(from: string, to: string) {
  const A = actions();
  if (!A || !A[from]) return false;
  if (!pristine[from]) pristine[from] = clone(A[from]);
  if (!A[to]) A[to] = clone(pristine[from]);
  return true;
}

// The gesture's key times as a target. `named`: CAST_TIMING fields that hold some of them (written in Copy edits).
export function gestureTarget(name: string, fallback: number[], named: [string, number][] = []): Target<number[]> {
  const original = () => {
    const A = actions();
    if (A && A[name] && !pristine[name]) pristine[name] = clone(A[name]);
    return pristine[name] ?? null;
  };
  return value<number[]>({
    name: `ACTIONS.${name}`,
    file: "hands.js",
    note: "R key times, s; the L keys and the finger lag scale with the whole",
    get: () => original()?.R.map((k) => k.t) ?? fallback,
    set(keys) {
      const P = original(), live = actions()?.[name];
      if (!P || !live || keys.length !== P.R.length) return;
      const f = keys[keys.length - 1] / P.dur;
      live.dur = keys[keys.length - 1];
      live.fd = (P.fd ?? 0.02) * f;
      if (P.peak !== undefined) live.peak = mapTime(P.R.map((k) => k.t), keys, P.peak);
      live.R = P.R.map((k, i) => ({ ...k, t: keys[i] }));
      if (Array.isArray(P.L)) live.L = P.L.map((k) => ({ ...k, t: k.t * f }));
    },
    same: (a, b) => a.length === b.length && a.every((t, i) => eq(t, b[i])),
    format: (k) => k.map(n3).join(" "),
    lines(k, was) {
      const f = k[k.length - 1] / was[was.length - 1];
      const ct = named.filter(([, i]) => i < k.length && !eq(k[i], was[i])).map(([nm, i]) => `CAST_TIMING.${nm} ${n3(was[i])} → ${n3(k[i])}`);
      return [`R key times ${was.map(n3).join(" ")} → ${k.map(n3).join(" ")}`, ...(eq(f, 1) ? [] : [`L key times and fd ×${n3(f)}`]), ...ct];
    }
  });
}

// A CAST_TIMING field (hands.js), seconds. `fallback`: its value while the game leaves it unset.
export const timing = (key: string, note: string, fallback?: () => number, unit: "s" | "×" = "s") =>
  num(CAST_TIMING as Record<string, any>, key, { name: `CAST_TIMING.${key}`, file: "hands.js", unit, note, fallback });
export const T0 = { ...CAST_TIMING } as Record<string, any>; // as the game has it, before any edit

// ---- the portals, as the game holds them (the first two are the player's)
export const portals = (): any[] => (W.__portalState?.portals ?? []).slice(0, 2);
export const portalsOut = () => portals().filter((p) => p.state !== "off");
export const held = () => portals().find((p) => p.state === "carried");
export const CARRY = CARRY_SCALE;
export const handBusy = () => !!handsCtl.busy;
export const handIdle = () => !handBusy() && !(handsCtl.hands as any)?.seqTime?.();
// Where the portals' clips start: the hall, 3 m from its middle, facing the far wall, looking a little down (the pose
// the engine's boot leaves him in, so from a fresh page this changes nothing; after another clip it puts him back).
// The height is left as it is (settled on the floor).
export function homePose() {
  const s = W.__portalState?.state;
  if (!s) return;
  s.feet.x = 0;
  s.feet.z = 3;
  s.vel.set(0, 0, 0);
  s.yaw = 0;
  s.pitch = -0.08;
}

// ---- the hint (main.tsx LESSONS): the one on screen fades at `hide`, the next shows at `show`, each over the hint's
// 1.4 s opacity transition (CSS `ease`, near enough)
export function hintFade(before: string, next: string, hide: number, show: number, t: number) {
  const ease = (u: number) => {
    u = Math.min(1, Math.max(0, u));
    return u * u * (3 - 2 * u);
  };
  if (t < show) return { text: before, opacity: 1 - ease((t - hide) / 1.4) };
  const from = 1 - ease((show - hide) / 1.4);
  return { text: next, opacity: from + (1 - from) * ease((t - show) / 1.4) };
}
export const HINT_BEAT = 0.5; // main.tsx: the next lesson, once seen before, shows 500 ms after the last one goes
// the hint as a read-only layer: one fades at `hide(e)`, the next shows a beat later
export const hintLayer = (texts: (ctx: ClipCtx) => [string, string], hide: (e: ClipEdit) => number) => ({
  kind: "span" as const, id: "hint", name: "Hint", color: "var(--tl-hint)", note: "main.tsx LESSONS, read-only", readOnly: true,
  derive: (e: ClipEdit, ctx: ClipCtx): Span => {
    const [a, b] = texts(ctx), h = hide(e);
    return { start: h, end: h + HINT_BEAT + 0.25, marks: [{ t: h, label: `“${a}” fades` }, { t: h + HINT_BEAT, label: `“${b}” shows` }] };
  }
});

// ---- a sound (sound.ts WHOOMP) that swells to its peak, then its release: the layer's marks and tail
export const swellMarks = (l: { delay: number; dur: number }) => [{ t: l.delay, label: "Starts" }, { t: l.delay + l.dur, label: "Peak" }];

// ---- the portal's shapes over time, for drawing on its bar
// a smoothstep from open to nothing (portal.ts collapse), per frame from the press
export function closeCurve(delay: number, dur: number, seconds: number) {
  const out: number[] = [];
  for (let f = 0; f <= Math.round(seconds * FPS); f++) {
    const t = f / FPS - delay;
    if (t <= 0) { out.push(1); continue; }
    const u = Math.min(1, t / dur);
    out.push(u >= 1 ? 0 : 1 - u * u * (3 - 2 * u));
  }
  return out;
}
export const closeMarks = (l: { delay: number; dur: number }, first = "Starts to shrink") => [{ t: l.delay, label: first }, { t: l.delay + l.dur / 2, label: "Fastest" }, { t: l.delay + l.dur, label: "Gone" }];
// the opening, the way portal.ts steps it at 60 fps: from shut to the carry size on its spring (k 140, damping 0.42),
// `rate` times as fast; per frame from the press, as a share of the carry size
export function openCurve(wait: number, rate: number, seconds = 1.4) {
  const dt = 1 / FPS, k = 140 * rate * rate, out: number[] = [0];
  let s = 0, v = 0, w = wait;
  for (let f = 1; f <= Math.round(seconds * FPS); f++) {
    if (w > 0) w -= dt;
    else {
      v += ((CARRY - s) * k - v * 2 * Math.sqrt(k) * 0.42) * dt;
      s = Math.max(0, s + v * dt);
    }
    out.push(s / CARRY);
  }
  return out;
}
