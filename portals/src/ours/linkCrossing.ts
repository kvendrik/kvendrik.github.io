// Walking from one level into the next (the studio, M6; LEVELS.md "Links between levels", RESEARCH.md §11 "The linked
// crossing"). The game has one level slot (levelSlot.ts): one level's rooms, boxes, lights and story at a time. A link
// (ours/levelLinks.ts, the registry's `links`) joins a doorway of the level in the slot to a doorway of another; this
// is the crossing:
//   - Through a linked doorway you see a dark vestibule: the door copies (doorCopies.ts) shut it with a dark card in
//     place of the room beyond (the copies draw only the level in the slot; drawing the next one there is the work left).
//   - Near it (`PREPARE` m) the next level is made ready: its file (bundled, so no fetch) is checked and its boxes built.
//   - Walking in, the view goes dark over the last metre (the veil, `veilAt`), so you step into the dark of the passage.
//   - Over the plane where the door loop's portal hangs (0.6 m out, doorLoop.ts BEYOND), the swap: your place, your
//     look and your speed carried through the two doorways as through the door loop's pair (Source's info_landmark:
//     the same place relative to the doorway), the next level put in the slot and the game's scene built again for it
//     (index.tsx's SceneSlot, by a key), its new shaders compiled behind the dark, and the dark lifts.
//   - Arrived, the slab behind you waits and shuts as in the door loop; until it moves, back out through it takes you
//     back to the doorway you came from (the way back, `oneWay`), again through the dark.
// Only in the game (main.tsx enableLinks), only links the address allows (a flagged one needs `?links=<flag>`), and
// only to a level that is bundled and has the doorway: with no link followed nothing here runs, and the cistern's door
// loop and its copies are exactly as before.
import * as THREE from "three/webgpu";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import { scenePhase } from "../shared/engine/quality";
import { quatFrom, through, type Portal } from "../29-portal/portal";
import { LEVEL_SPECIALS } from "../29-portal/world";
import { roomFromLevel, type LevelFile, type V3 } from "./level";
import { bundledLevel, LEVEL_INDEX } from "./levels";
import { LIVE } from "./levelLive";
import { doorLink } from "./levelStory";
import { BEYOND, canGoBack, doorLinks } from "./doorLoop";
import { putLevel } from "./levelSlot";
import { allLinks, doorwayIn, linkFlags, linkLive, parseRef, type DoorRef, type Doorway, type ListedLink } from "./levelLinks";

export const LINKS = {
  enabled: false,
  flags: [] as string[],
  // how near a linked doorway the next level is made ready (m), and over what the view goes dark walking in (m from
  // the threshold: clear `veilFrom` inside, dark at `veilTo` out, just short of the crossing at BEYOND)
  prepare: 10,
  veilFrom: -0.6,
  veilTo: 0.56,
  fade: 0.6,
  // the longest the dark waits for the next level's shaders (s)
  warmCap: 6
};
// The game turns links on (main.tsx); the Levels page's Play never follows them (it edits one level).
// (Only when the registry has a link the address lets it follow: otherwise nothing here runs at all.)
export function enableLinks(search?: string) {
  LINKS.flags = linkFlags(search);
  LINKS.enabled = allLinks(LEVEL_INDEX).some((k) => linkLive(k, LINKS.flags));
}
const BODY_RADIUS = 0.3;

// ---- state: the swap, and how you came in
type Arrival = { feet: V3; vel: V3; yaw: number; pitch: number; keys: string[]; power: boolean; phase: "arrived" | "returned" };
export const linkState = {
  gen: 0,
  swap: "idle" as "idle" | "pending" | "mounted" | "warming" | "fading",
  t: 0,
  veil: 0,
  arrival: null as Arrival | null,
  // arrived through a link: the doorway you came in by (its name here) and where it leads back to
  via: null as null | { door: string; back: DoorRef; link: ListedLink },
  // the doorways armed for the dark (you have been in the room past `veilFrom` since you came in)
  armed: new Set<string>(),
  prepared: new Map<string, { level: LevelFile; ms: number }>(),
  // what happened (for the checks: __links)
  log: [] as { at: number; what: string; from?: string; to?: string; ms?: number }[]
};
(globalThis as unknown as { __links: unknown }).__links = { LINKS, linkState, get level() { return LIVE.level.id; } };
const subs = new Set<() => void>();
export const subscribeLinkGen = (f: () => void) => (subs.add(f), () => void subs.delete(f));
export const linkGen = () => linkState.gen;

// ---- which doorways are linked, in the level in the slot
const here = () => LIVE.level;
const listed = () => allLinks(LEVEL_INDEX);
// The link out through `door` (a doorway's name in the level in the slot), if the game follows one there.
export function linkOut(door: string): { link: ListedLink; to: DoorRef; level: LevelFile; doorway: Doorway } | null {
  if (!LINKS.enabled) return null;
  const id = here().id;
  for (const k of listed()) {
    if (!linkLive(k, LINKS.flags)) continue;
    const f = parseRef(k.from), t = parseRef(k.to);
    if (!f || !t || f.level !== id || f.door !== door || t.level === id) continue;
    const level = linkState.prepared.get(t.level)?.level ?? bundledLevel(t.level);
    const doorway = doorwayIn(level, t.door);
    if (!level || !doorway || !doorwayIn(here(), door)) continue;
    return { link: k, to: t, level, doorway };
  }
  return null;
}
// The way back through `door`: the doorway you came in by, while its slab stands open and still (as the door loop's).
export function linkBack(door: string) {
  const v = linkState.via;
  if (!LINKS.enabled || !v || v.door !== door || !canGoBack()) return null;
  const level = bundledLevel(v.back.level);
  const doorway = doorwayIn(level, v.back.door);
  return level && doorway ? { link: v.link, to: v.back, level, doorway } : null;
}
// The door loop's doorway names: [top, bottom] (the level's seamless-pair link).
const loopNames = (): [string | undefined, string | undefined] => {
  const k = doorLink();
  return [k?.top, k?.bottom];
};
// Whether the door loop's doorway `k` (0 the top, the way out; 1 the bottom, the way in) leads to another level now:
// the door copies shut it dark (doorCopies.ts), the doorway draws no view of its own (portals.tsx), the lens doesn't
// focus through it (doorLoop.ts), and index.tsx doesn't take you round the loop through it.
export function doorLinked(k: 0 | 1): boolean {
  if (!LINKS.enabled) return false;
  const name = loopNames()[k];
  return !!name && !!(k === 0 ? linkOut(name) : linkBack(name) ?? linkOut(name));
}
doorLinks.linked = doorLinked;
// Every doorway of the level in the slot that leads elsewhere now.
function linkedDoors(): { name: string; d: Doorway; back: boolean }[] {
  if (!LINKS.enabled) return [];
  const out: { name: string; d: Doorway; back: boolean }[] = [];
  const spots = Object.keys((here().spots ?? {}) as object);
  for (const name of spots) {
    const back = !!linkBack(name);
    if (!back && !linkOut(name)) continue;
    const d = doorwayIn(here(), name);
    if (d) out.push({ name, d, back });
  }
  return out;
}

// ---- the landmark: a doorway's portal as the door loop places it (doorLoop.ts placeDoorPortals), for `through`
function portalAt(d: Doorway): Portal {
  const out = new THREE.Vector3(d.normal[0], 0, d.normal[2]).normalize();
  const n = out.clone().negate();
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(up, n).normalize();
  const pos = new THREE.Vector3(d.pos[0], d.pos[1] + d.height / 2, d.pos[2]).addScaledVector(out, BEYOND);
  return { pos, quat: quatFrom(right, up, n), size: 1, normal: n, right, up } as unknown as Portal;
}
// How far out of a doorway a point is (from its threshold, along its outward normal), how far to its side, how high.
function inDoor(d: Doorway, p: THREE.Vector3) {
  const o = new THREE.Vector2(d.normal[0], d.normal[2]).normalize();
  const x = p.x - d.pos[0], z = p.z - d.pos[2];
  return { out: x * o.x + z * o.y, side: x * -o.y + z * o.x, up: p.y - d.pos[1] };
}

// ---- each frame in the game, before the portals are crossed (index.tsx). `before`, `after`: the body's middle last
// frame and now. True: you crossed into another level (the swap is under way; nothing else crosses this frame).
type Body = { feet: THREE.Vector3; vel: THREE.Vector3; yaw: number; pitch: number; height: number; keys: Set<string> };
export function linkCrossing(before: THREE.Vector3, after: THREE.Vector3, body: Body, camera: THREE.Camera, power: boolean): boolean {
  if (!LINKS.enabled) return false;
  // (the swap already asked for: the rest of this frame is the old level's; while the next is built you stand still)
  if (linkState.swap === "pending" || linkState.swap === "mounted" || linkState.swap === "warming") return true;
  for (const { name, d, back } of linkedDoors()) {
    const a = inDoor(d, before), b = inDoor(d, after);
    const plane = BEYOND - 0.04;
    if (!(a.out <= plane && b.out > plane)) continue;
    if (Math.abs(b.side) > d.width / 2 - BODY_RADIUS + 0.01 || b.up < -0.7 || b.up > d.height + 0.5) continue;
    const to = back ? linkBack(name)! : linkOut(name)!;
    // as through the door loop's pair (index.tsx): the body's middle carried through, a little in from the far portal
    const from = portalAt(d), far = portalAt(to.doorway);
    const map = through(from, far, new THREE.Matrix4(), false);
    const turn = new THREE.Matrix3().setFromMatrix4(map);
    const mid = after.clone().applyMatrix4(map).addScaledVector(far.normal, 0.12);
    const feet = mid.clone();
    feet.y -= body.height / 2;
    const vel = body.vel.clone().applyMatrix3(turn);
    const look = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).applyMatrix3(turn).normalize();
    // come in standing on the far threshold, within its width (index.tsx does the same for the loop)
    const td = to.doorway;
    feet.y = Math.max(feet.y, td.pos[1]);
    const side = new THREE.Vector3(-td.normal[2], 0, td.normal[0]);
    const off = (feet.x - td.pos[0]) * side.x + (feet.z - td.pos[2]) * side.z;
    const lim = td.width / 2 - BODY_RADIUS;
    if (Math.abs(off) > lim) feet.addScaledVector(side, Math.sign(off) * lim - off);
    vel.y = Math.max(0, vel.y);
    linkState.arrival = {
      feet: [feet.x, feet.y, feet.z],
      vel: [vel.x, vel.y, vel.z],
      yaw: Math.atan2(-look.x, -look.z),
      pitch: Math.max(-1.5, Math.min(1.5, Math.asin(Math.max(-1, Math.min(1, look.y))))),
      keys: [...body.keys],
      power,
      phase: back ? "returned" : "arrived"
    };
    watchKeys();
    const fromId = here().id;
    linkState.via = back ? null : { door: to.to.door, back: { level: fromId, door: name }, link: to.link };
    linkState.log.push({ at: performance.now(), what: back ? "back" : "through", from: `${fromId}:${name}`, to: `${to.to.level}:${to.to.door}` });
    swapTo(to.level);
    return true;
  }
  return false;
}

// ---- the swap: the next level into the slot once this frame is drawn (the rest of this frame is the old level's), the
// scene built again for it (index.tsx SceneSlot's key), and the dark held until it is ready
function swapTo(level: LevelFile) {
  linkState.swap = "pending";
  linkState.t = 0;
  linkState.veil = 1;
  showVeil(1);
  linkState.armed.clear();
  queueMicrotask(() => {
    putLevel(level);
    linkState.gen++;
    for (const f of subs) f();
  });
}
// The new scene's room effect takes the arrival (index.tsx): where you are and how you look. Your speed and the keys you
// hold come back when the dark lifts (`resume`), so you don't walk on blind while it is built.
// Only the keys still held then: one let go in the dark (watched from the crossing, `watchKeys`) doesn't come back stuck.
let resume: (() => void) | null = null;
const released = new Set<string>();
let blurred = false;
let unwatch: (() => void) | null = null;
function watchKeys() {
  released.clear();
  blurred = false;
  if (unwatch || typeof window === "undefined") return;
  const up = (e: KeyboardEvent) => void released.add(e.code);
  const down = (e: KeyboardEvent) => void released.delete(e.code);
  const blur = () => void (blurred = true); // (the page let go: no keyup comes for what was held)
  window.addEventListener("keyup", up, true);
  window.addEventListener("keydown", down, true);
  window.addEventListener("blur", blur);
  unwatch = () => {
    window.removeEventListener("keyup", up, true);
    window.removeEventListener("keydown", down, true);
    window.removeEventListener("blur", blur);
    unwatch = null;
  };
}
export function takeArrival(apply: (a: Arrival) => void, later: (a: Arrival) => void): Arrival | null {
  const a = linkState.arrival;
  if (!a) return null;
  linkState.arrival = null;
  apply(a);
  const held = a.keys;
  resume = () => {
    unwatch?.();
    later({ ...a, keys: blurred ? [] : held.filter((k) => !released.has(k)) });
    released.clear();
  };
  linkState.swap = "mounted";
  linkState.t = 0;
  return a;
}

// ---- the dark: a black veil over the page (DOM, so it is the same on every renderer and in every screenshot)
let veilEl: HTMLDivElement | null = null;
function showVeil(v: number) {
  if (typeof document === "undefined") return;
  if (!veilEl) {
    if (v <= 0) return;
    veilEl = document.createElement("div");
    veilEl.id = "link-veil";
    Object.assign(veilEl.style, { position: "fixed", inset: "0", background: "#040302", pointerEvents: "none", zIndex: "5", opacity: "0" });
    document.body.appendChild(veilEl);
  }
  veilEl.style.opacity = v <= 0.002 ? "0" : v.toFixed(3);
}
// How dark walking into a linked doorway makes the view (0 clear, 1 dark): over the last metre to the crossing, once you
// have been in the room past `veilFrom` since you came in (so arriving, in the next level's doorway, it doesn't stay dark).
export function veilAt(eye: THREE.Vector3): number {
  let v = 0;
  for (const { name, d } of linkedDoors()) {
    const p = inDoor(d, eye);
    if (p.out < LINKS.veilFrom) linkState.armed.add(name);
    if (!linkState.armed.has(name)) continue;
    if (Math.abs(p.side) > d.width / 2 + 0.4 || p.up < -1 || p.up > d.height + 1) continue;
    v = Math.max(v, THREE.MathUtils.smoothstep(p.out, LINKS.veilFrom, LINKS.veilTo));
  }
  return v;
}
// Make the next level ready when you're near its doorway: its file checked and its boxes built (the game bundles every
// level, so nothing is fetched; its style's shaders are the ones already built; the rest compile behind the dark).
function prepareNear(eye: THREE.Vector3) {
  for (const { name, d, back } of linkedDoors()) {
    if (back || Math.hypot(eye.x - d.pos[0], eye.z - d.pos[2]) > LINKS.prepare) continue;
    const to = linkOut(name);
    if (!to || linkState.prepared.has(to.to.level)) continue;
    const t0 = performance.now();
    roomFromLevel(to.level, LEVEL_SPECIALS);
    const ms = +(performance.now() - t0).toFixed(1);
    linkState.prepared.set(to.to.level, { level: to.level, ms });
    linkState.log.push({ at: performance.now(), what: "prepared", to: to.to.level, ms });
  }
}

// In the scene slot (index.tsx), beside the scene it keys: the dark, the warm-up after a swap, the preparing.
export function LinkVeil() {
  const gl = useThree((s) => s.gl) as unknown as THREE.WebGPURenderer;
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const frames = useRef(0);
  const eye = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    if (!LINKS.enabled) return;
    camera.getWorldPosition(eye.current);
    const s = linkState;
    if (s.swap === "pending") return;
    if (s.swap === "mounted") {
      // the new scene's first frames held (nothing drawn, nothing adapts), then its shaders compiled
      scenePhase.current = "hold";
      if (++frames.current < 2) return;
      frames.current = 0;
      s.swap = "warming";
      const t0 = performance.now();
      Promise.race([gl.compileAsync(scene, camera).catch(() => undefined), new Promise((r) => window.setTimeout(r, LINKS.warmCap * 1000))]).then(() => {
        s.log.push({ at: performance.now(), what: "warm", ms: Math.round(performance.now() - t0) });
        scenePhase.current = "live";
        s.swap = "fading";
        s.t = 0;
        resume?.();
        resume = null;
      });
      return;
    }
    if (s.swap === "warming") return;
    if (s.swap === "fading") {
      s.t += Math.min(dt, 1 / 20);
      const u = Math.min(1, s.t / LINKS.fade);
      s.veil = Math.max(1 - u, veilAt(eye.current));
      showVeil(s.veil);
      if (u >= 1) {
        s.swap = "idle";
        s.log.push({ at: performance.now(), what: "clear" });
      }
      return;
    }
    prepareNear(eye.current);
    s.veil = veilAt(eye.current);
    showVeil(s.veil);
  }, 0.5);
  return null;
}
