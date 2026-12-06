// The level's story as the game reads it (levels M6, M9): the spots you start at and find the power at, the door loop
// (which doorway leads into which, the slab that shuts behind you, how long it waits) and the triggers, volumes and
// moments that play a voice line or a moment of the hands. All from the level file: the shipped one when you play the
// game, the Levels page's working copy when you press Play there (levelLive.ts's LIVE.level, which the page sets).
// For the shipped cistern every number is the code's own (test/level.ts), and the one trigger it has is the line that
// was in code before (doorLoop.ts: "Huh. That's weird." once the slab is shut and you turn to where the doorway was),
// checked in the same frame, in the same order and against the same numbers, so the game plays exactly as it did.
import * as THREE from "three/webgpu";
import { CISTERN, CISTERN_ROOM } from "../29-portal/world";
import type { LevelFile, LevelLink, LevelTrigger, TriggerAction } from "./level";
import { LIVE } from "./levelLive";
import { doorLoop, SLAB, VOICE_WEIRD, type Doorway } from "./doorLoop";
import { VOICE, voiceLine } from "./moments";
import { VOICE_PLACE, VOICE_THAT } from "./intro";
import { handsCtl, storyCtl } from "./handsRig";
import { assetIds } from "../shared/assets";

type V3 = [number, number, number];
const level = (): LevelFile => LIVE.level;

// ---- spots: where you start (room.start) and where the lure lies (spots.lure; spots.altar goes with it, 0.2 m east)
const setArr = (to: number[], from: readonly number[]) => from.forEach((v, i) => (to[i] = v));
export function applySpots(l: LevelFile = level()) {
  const s = l.spots as { lure?: V3; altar?: V3 } | undefined;
  const C = CISTERN as unknown as { lure: V3; altar: V3 };
  if (s?.lure) setArr(C.lure, s.lure);
  if (s?.altar) setArr(C.altar, s.altar);
  const st = l.room?.start;
  if (st) {
    setArr(CISTERN_ROOM.start.feet, st.feet);
    CISTERN_ROOM.start.yaw = st.yaw;
  }
}

// ---- the door loop (links: kind "seamless-pair"): `top` leads in through `bottom`; each names a doorway, a spot of the
// level (spots.exit: pos, normal, width, height) or a stair piece (its params); `slab` the piece that shuts the bottom
// one; `wait` and `close` (s) the slab's timing, SLAB's own when left out.
export const SLAB_DEFAULT = { ...SLAB };
export const doorLink = (l: LevelFile = level()) => (l.links ?? []).find((k) => k.kind === "seamless-pair") as (LevelLink & { top?: string; bottom?: string; slab?: string; wait?: number; close?: number }) | undefined;
export function doorwayOf(name: string | undefined, l: LevelFile = level()): Doorway | undefined {
  if (!name) return undefined;
  const C = CISTERN as unknown as Record<string, unknown>;
  // a spot: the game's own object (the shipped numbers, the same object everything else holds)
  if ((l.spots as Record<string, unknown> | undefined)?.[name] && C[name]) return C[name] as Doorway;
  const sp = (l.spots as Record<string, unknown> | undefined)?.[name] as Doorway | undefined;
  if (sp?.pos && sp.normal) return sp;
  const p = l.pieces.find((x) => x.id === name) as { params?: Partial<Doorway> } | undefined;
  const q = p?.params;
  if (q?.pos && q.normal && q.width && q.height) return { pos: q.pos, normal: q.normal, width: q.width, height: q.height };
  return undefined;
}
// The two doorways the game's loop uses (index.tsx cisternExtras): the link's. (The studio: a level with no door-loop
// link has no loop, a new level's doorways are only doorways; before, the cistern's code doorways stood in for it.)
export function loopDoors(): { exit?: Doorway; entry?: Doorway } {
  const k = doorLink();
  if (!k) return {};
  return { exit: doorwayOf(k.top), entry: doorwayOf(k.bottom) };
}
// The link's slab timing into SLAB (doorLoop.ts reads it), and its slab piece's boxes tagged as the slab.
export function applyLink(l: LevelFile = level()) {
  const k = doorLink(l);
  SLAB.wait = typeof k?.wait === "number" ? k.wait : SLAB_DEFAULT.wait;
  SLAB.close = typeof k?.close === "number" ? k.close : SLAB_DEFAULT.close;
}

// ---- what a trigger can do: say a line, or play a moment of the hands (a clip on the Animations page)
export const SAY: Record<string, { url: string; label: string }> = {
  weird: { url: VOICE_WEIRD, label: "“Huh. That's weird.”" },
  place: { url: VOICE_PLACE, label: "“What is this place?”" },
  that: { url: VOICE_THAT, label: "“…and what's that?”" },
  discover: { url: VOICE.discover, label: "“Ugh… what was that?”" },
  marvel: { url: VOICE.marvel, label: "“Oh… oh.”" }
};
export const MOMENTS: Record<string, { label: string; clip?: string; play: () => void }> = {
  marvel: { label: "Marvel (the hands, at a portal)", play: () => handsCtl.playMarvel() },
  "what-is-a": { label: "What is this? (A, quiet)", play: () => void handsCtl.playWhatIs("A") },
  "what-is-b": { label: "What is this? (B, the pull)", play: () => void handsCtl.playWhatIs("B") },
  knife: { label: "The knife: pick up, look, put away", clip: "knifeAll", play: () => void handsCtl.playKnifeAll() },
  "knife-pickup": { label: "The knife: pick it up", clip: "knifePickup", play: () => void handsCtl.playKnifePickup() },
  "knife-inspect": { label: "The knife: look at it", clip: "knifeInspect", play: () => void handsCtl.playKnifeInspect() },
  "knife-stow": { label: "The knife: put it away", clip: "knifeStow", play: () => void handsCtl.playKnifeStow() },
  power: { label: "The power is yours (skip the finding)", play: () => storyCtl.skip() }
};
// The Animations page's clips by id (src/timeline/clips), for "Open in Animations".
export const CLIPS = assetIds("clip").map((id) => id.slice("clip:".length)); // the asset catalogue's clip:<id>, in its order

// What a trigger's actions did last (the Levels page shows it while you play).
export const said = { last: "", at: 0, n: 0, log: [] as string[] };
export function playAction(a: TriggerAction) {
  const run = () => {
    if (a.say && SAY[a.say]) {
      const o: { gain?: number; wet?: number; duckFor?: number } = {};
      if (a.gain !== undefined) o.gain = a.gain;
      if (a.wet !== undefined) o.wet = a.wet;
      if (a.duckFor !== undefined) o.duckFor = a.duckFor;
      voiceLine(SAY[a.say].url, () => undefined, o);
    }
    if (a.moment && MOMENTS[a.moment]) MOMENTS[a.moment].play();
    said.last = a.say ? SAY[a.say]?.label ?? a.say : a.moment ? MOMENTS[a.moment]?.label ?? a.moment : "";
    said.at = performance.now();
    said.n++;
    said.log.push(said.last);
    if (said.log.length > 20) said.log.shift();
  };
  if (a.delay) window.setTimeout(run, a.delay * 1000);
  else run();
}

// ---- triggers, every frame in the cistern, straight after the door loop's step (index.tsx)
const fired = new Map<string, string>(); // id -> the time round the loop it fired in (once: "loop"), or "play" (once: true)
const storyT = { phase: "", since: 0, visit: 0, armed: false };
// A new visit (index.tsx, with resetDoorLoop): every trigger may play again. Until then none plays: the frames before
// the room is set up have you at the Scene's first place, not the level's start.
export function resetTriggers() {
  fired.clear();
  storyT.phase = "";
  storyT.visit++;
  storyT.armed = true;
}
// The game is going (the Levels page's Play ends): none plays until the next visit is set up.
export function disarmTriggers() {
  storyT.armed = false;
}
// Each time round the door loop (doorLoop.ts: an arrival through the top door starts one, as does a new visit: where its
// `said` latch was cleared).
const loopKey = () => `${storyT.visit}:${doorLoop.loops}`;
const inside = (t: LevelTrigger, f: THREE.Vector3) =>
  !t.min || !t.max || (f.x >= t.min[0] && f.x <= t.max[0] && f.y >= t.min[1] - 0.05 && f.y <= t.max[1] && f.z >= t.min[2] && f.z <= t.max[2]);
// `after`: "door-loop:<phase>" (doorLoop.phase: arrived, back, closing, closed) or "story:<phase>" (seek, vanish,
// discover, free); its time is how long it has been so.
function afterTime(after: string): number | null {
  const [what, phase] = after.split(":");
  if (what === "door-loop") return doorLoop.phase === phase ? doorLoop.t : null;
  if (what === "story") return storyCtl.phase() === phase ? (performance.now() - storyT.since) / 1000 : null;
  return null;
}
const look = new THREE.Vector3();
const toward = new THREE.Vector3();
export function stepTriggers(feet: THREE.Vector3, camera: THREE.Camera, entry?: Doorway) {
  const list = level().triggers;
  if (!storyT.armed) return;
  if (storyCtl.phase() !== storyT.phase) {
    storyT.phase = storyCtl.phase();
    storyT.since = performance.now();
  }
  if (!list?.length) return;
  for (const t of list) {
    if (!t.do?.length) continue;
    // once: each time round the door loop (as doorLoop.ts's `said` latch was), or once a visit
    if (t.once === "loop" ? fired.get(t.id) === loopKey() : t.once && fired.has(t.id)) continue;
    if (t.after) {
      const s = afterTime(t.after);
      if (s === null || (t.within !== undefined && !(s < t.within))) continue;
    }
    if (!inside(t, feet)) continue;
    if (t.look) {
      const d = t.look.toward === "entry" || t.look.toward === "exit" ? (t.look.toward === "entry" ? entry : loopDoors().exit) : doorwayOf(t.look.toward);
      const spot = !d && (level().spots as Record<string, unknown> | undefined)?.[t.look.toward];
      if (d) toward.set(d.normal[0], 0, d.normal[2]).normalize();
      else if (Array.isArray(spot)) toward.set(spot[0] - feet.x, 0, spot[2] - feet.z).normalize();
      else continue;
      look.set(0, 0, -1).applyQuaternion(camera.quaternion).setY(0).normalize();
      if (!(look.dot(toward) > (t.look.dot ?? 0.6))) continue;
    }
    if (t.once === "loop") {
      doorLoop.said = true; // (as before, for the checks that read it: tools/qalog.js)
      fired.set(t.id, loopKey());
    } else if (t.once) fired.set(t.id, "play");
    for (const a of t.do) playAction(a);
  }
}

// The shipped level's spots and link, read when the game loads (the same numbers as the code's: test/level.ts).
applySpots();
applyLink();
