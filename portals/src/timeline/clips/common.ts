// Workshop timeline: what the portal's two clips (close.ts, cast.ts) share. A hands.js gesture as a layer (its keys
// read from ACTIONS and written back in place), the portals as the game holds them, and the hint's fade.
import { handsCtl } from "../../ours/handsRig";
import { CARRY_SCALE } from "../../29-portal/portal";
import { eq, ms, n3, sgn, type LayerEdit } from "../clip";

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

export function gesture(name: string, keyNames: string[], fallback: number[]) {
  const original = () => {
    const A = actions();
    if (A && A[name] && !pristine[name]) pristine[name] = clone(A[name]);
    return pristine[name] ?? null;
  };
  const keyName = (i: number, n: number) => (keyNames.length === n ? keyNames[i] : i === n - 1 ? "End" : `Key ${i + 1}`);
  return {
    keyName,
    // the layer as the game has it
    layer(delay = 0): LayerEdit {
      const keys = original()?.R.map((k) => k.t) ?? fallback;
      return { delay, dur: keys[keys.length - 1], keys };
    },
    apply(keys: number[]) {
      const P = original(), live = actions()?.[name];
      if (!P || !live || keys.length !== P.R.length) return;
      const f = keys[keys.length - 1] / P.dur;
      live.dur = keys[keys.length - 1];
      live.fd = (P.fd ?? 0.02) * f;
      if (P.peak !== undefined) live.peak = mapTime(P.R.map((k) => k.t), keys, P.peak);
      live.R = P.R.map((k, i) => ({ ...k, t: keys[i] }));
      if (Array.isArray(P.L)) live.L = P.L.map((k) => ({ ...k, t: k.t * f }));
    },
    // "hand.offset +50ms", "hand.speed 1.20x (…)", or each key moved
    changes(e: LayerEdit, d: LayerEdit): string[] {
      const out: string[] = [];
      if (!eq(e.delay, d.delay)) out.push(`hand.offset ${sgn(e.delay - d.delay)}`);
      const k = e.keys!, dk = d.keys!, n = k.length;
      const f = k[n - 1] / dk[n - 1];
      const uniform = k.every((t, i) => eq(t, dk[i] * f));
      if (!eq(f, 1) && uniform) out.push(`hand.speed ${(1 / f).toFixed(2)}x (${ms(k[n - 1])}, was ${ms(dk[n - 1])})`);
      else if (!uniform) k.forEach((t, i) => { if (!eq(t, dk[i])) out.push(`hand.${keyName(i, n).toLowerCase().replace(/ /g, "-")} ${ms(t)} (was ${ms(dk[i])})`); });
      return out;
    },
    // the line for hands.js, naming the CAST_TIMING fields that hold some of the keys
    copyLine(e: LayerEdit, d: LayerEdit, named: [string, number][]): string | null {
      const k = e.keys!, dk = d.keys!;
      if (k.every((t, i) => eq(t, dk[i]))) return null;
      const f = k[k.length - 1] / dk[dk.length - 1];
      const ct = named.filter(([, i]) => i < k.length && !eq(k[i], dk[i])).map(([nm, i]) => `${nm} ${n3(dk[i])} → ${n3(k[i])}`);
      return `hands.js ACTIONS.${name}: R key times ${dk.map(n3).join(" ")} → ${k.map(n3).join(" ")}${eq(f, 1) ? "" : `; L keys and fd ×${n3(f)}`}${ct.length ? ` (CAST_TIMING.${ct.join(", ")})` : ""}`;
    }
  };
}

// ---- the portals, as the game holds them (the first two are the player's)
export const portals = (): any[] => (W.__portalState?.portals ?? []).slice(0, 2);
export const portalsOut = () => portals().filter((p) => p.state !== "off");
export const held = () => portals().find((p) => p.state === "carried");
export const CARRY = CARRY_SCALE;
export const handBusy = () => !!handsCtl.busy;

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

// ---- the sound (sound.ts WHOOMP): its release after the peak, for the layer's tail
export const peakSummary = (e: LayerEdit) => `${Math.round(e.delay * 1000)} ms · peak +${Math.round(e.dur * 1000)}`;
