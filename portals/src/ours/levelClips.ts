// Clips in the game's level (Studio M4; the declarations, slots and events are ours/clipBind.ts): a trigger's clip action
// plays its clip on what its slots name (the knife lies at the bound prop and is picked up from there), and each clip
// that plays keeps a clock, so a trigger can wait on one of its events (`after: "clip:knifeAll:stowed"`). The opening
// is one too: its clock is the opening's own (intro.ts intro.t) while it plays, so `clip:intro:handoff` is the frame the
// controls are his. ours/levelStory.ts calls in here (playAction, afterTime, resetTriggers, stepTriggers).
import * as THREE from "three/webgpu";
import { LIVE } from "./levelLive";
import { handsCtl, handsOptions } from "./handsRig";
import { intro, INTRO } from "./intro";
import { bindsOf, clipId, clipUses, knifeEvents, needsKnife, openingEvents, placeOf, type ClipEvent, type KnifePart } from "./clipBind";
import type { TriggerAction } from "./level";

type Hands = NonNullable<typeof handsCtl.hands> & { _tune?: { ACTIONS?: Record<string, { dur: number; grab?: number; stow?: number }> } };
const hands = () => handsCtl.hands as Hands | null;

// The found knife is built into the hands when the level plays a knife clip (handsRig.tsx reads handsOptions.knife as the
// hands are made; the Animations page sets it for its own knife clips). The cistern plays none, so its hands are as before.
{
  const asked = { knife: handsOptions.knife };
  Object.defineProperty(handsOptions, "knife", {
    configurable: true,
    enumerable: true,
    get: () => asked.knife || needsKnife(LIVE.level),
    set: (v: boolean) => void (asked.knife = v)
  });
}

// ---- the clocks: each clip played in this visit, seconds since its trigger (null: not playing yet)
type Run = { start: number | null; events: () => ClipEvent[] };
const runs = new Map<string, Run>();
const introDone = { at: 0, t: 0 };
if (typeof window !== "undefined")
  window.addEventListener("intro:done", () => {
    // (skipped: every event up to the hand-off has happened; the last line keeps its time after it)
    introDone.at = performance.now();
    introDone.t = Math.max(intro.t, INTRO.length);
  });
export function clipSince(id: string): number | null {
  if (id === "intro") {
    if (!intro.cinematic || intro.phase === "waiting") return null;
    if (intro.phase === "playing") return intro.t;
    return introDone.at ? introDone.t + (performance.now() - introDone.at) / 1000 : null;
  }
  const r = runs.get(id);
  return r && r.start !== null ? (performance.now() - r.start) / 1000 : null;
}
export function clipEvents(id: string): ClipEvent[] {
  if (id === "intro") return openingEvents(INTRO);
  return runs.get(id)?.events() ?? [];
}
// How long ago a clip's event happened in this visit (null: not yet, or the clip hasn't played).
export function clipEventAgo(id: string, event: string): number | null {
  const s = clipSince(clipId(id));
  if (s === null) return null;
  const e = clipEvents(clipId(id)).find((x) => x.name === event);
  return e && s >= e.t ? s - e.t : null;
}

// ---- the knife where its pick-up's slot says it lies: put there as the visit starts (once the hands have it)
const placed = { visit: false };
function placeKnife(at: [number, number, number], yaw = 0) {
  const k = hands()?.knife;
  if (!k) return false;
  if (k.held || k.inHand) return true; // (he has it: the floor's knife is his)
  k.reset();
  k.place(new THREE.Vector3(at[0], at[1], at[2]), yaw);
  return true;
}
function knifeSpot(): { at: [number, number, number]; yaw?: number } | null {
  const l = LIVE.level;
  for (const u of clipUses(l)) if (u.plays && u.bind.pickup) return placeOf(l, u.bind.pickup);
  return null;
}
// A new visit (levelStory resetTriggers): nothing has played; the knife goes back where it lies.
export function resetClips() {
  runs.clear();
  placed.visit = false;
}
// Every frame (levelStory stepTriggers): the knife laid as soon as the hands are built with it.
export function stepClips() {
  if (placed.visit) return;
  const s = knifeSpot();
  if (!s) return void (placed.visit = true);
  if (placeKnife(s.at, s.yaw)) placed.visit = true;
}

// ---- a trigger's clip action: the clip, on what its slots name
const PLAY: Record<string, () => Promise<void>> = {
  knifeAll: () => handsCtl.playKnifeAll(),
  knifePickup: () => handsCtl.playKnifePickup(),
  knifeInspect: () => handsCtl.playKnifeInspect(),
  knifeStow: () => handsCtl.playKnifeStow()
};
export function playClip(a: TriggerAction): boolean {
  const id = clipId(a.clip);
  const h = hands();
  if (!PLAY[id] || !h?.knife) return false;
  const l = LIVE.level;
  const bind = bindsOf(l, id, a.bind);
  const at = bind.pickup ? placeOf(l, bind.pickup) : null;
  if (at) placeKnife(at.at, at.yaw);
  const run: Run = { start: null, events: () => knifeEvents(id, (h.knifeParts ?? []) as KnifePart[], h._tune?.ACTIONS ?? {}) };
  runs.set(id, run);
  // (its clock starts as the hands start it: after its sounds are decoded)
  void PLAY[id]().then(() => void (run.start = performance.now()));
  return true;
}
