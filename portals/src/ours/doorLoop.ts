// The cistern's way out leads back in. The door up on the gallery looks into this very room, seen from the doorway at
// its foot, because it is a portal: an edgeless pair (portals 2 and 3), one just beyond each doorway, facing in. Walk
// out through the top door and you walk in through the bottom one. Behind you the doorway stands open a few seconds,
// and until the slab starts to move it works both ways (user: "you should be able to go back until the door starts
// closing"): back out through it and you come out of the top door onto the gallery, and through that again, as often as
// you like. Then, once you have stood clear of it for SLAB.wait after your last arrival at the bottom, the slab grinds
// slowly shut and hits home in a cloud of dust; turn round and the doorway is gone, only wall. Under his breath: "Huh.
// That's weird." The portals you threw are back in hand: play the room again, and the same thing happens. Shut, the
// bottom doorway stays sealed (its slab is left out of the views through portals, so the top door still shows the room).
// The level (world.ts / cistern.ts) gives the two doorways (CISTERN.exit, CISTERN.entry: the middle of the threshold, the
// normal pointing out of the room, width, height) and the slab that closes the entry (setEntryDoor, its box tagged
// 'entryDoor').
import * as THREE from "three/webgpu";
import { slabClose, warmDoor } from "../29-portal/sound";
import { entryGlow, puffDust, stepEntryDust } from "../29-portal/cistern";
import { overlayLevel } from "../shared/engine/Post";
import { HALF, quatFrom, resetShape, through, type Portal } from "../29-portal/portal";
import { asset } from "../shared/assets";

export type Doorway = { pos: [number, number, number]; normal: [number, number, number]; width: number; height: number };
type Opts = {
  exit?: Doorway;
  entry?: Doorway;
  setEntryDoor?: (open: number) => void;
  boxes: { min: THREE.Vector3; max: THREE.Vector3; tag?: string; refuse?: boolean }[];
  closePortals: () => void;
};

export const VOICE_WEIRD = asset("voice:weird"); // "Huh. … That's weird." (2.6 s)
export const DOOR_PAIR = [2, 3] as const; // [in the top doorway, in the bottom one]
// Whether a doorway of the pair (0 the top, 1 the bottom) leads into another level now (links between levels: ours/
// linkCrossing.ts sets this when the game follows a link; kept here so the door's code needs nothing of the swap's).
export const doorLinks = { linked: (_k: 0 | 1): boolean => false };
export const doorLinkedAt = (i: number) => (i === DOOR_PAIR[0] ? doorLinks.linked(0) : i === DOOR_PAIR[1] ? doorLinks.linked(1) : false);
// ("back": you went back out through the bottom doorway, onto the gallery; the slab stands open, waiting for you.)
export const doorLoop = { phase: "idle" as "idle" | "arrived" | "back" | "closing" | "closed", t: 0, loops: 0, backs: 0, said: false, open: 0 };
(globalThis as unknown as { __doorLoop: unknown }).__doorLoop = doorLoop;

const flat = (v: [number, number, number]) => new THREE.Vector3(v[0], 0, v[2]).normalize();
// How far beyond the threshold each portal hangs: behind the slab at the bottom, so a shut slab hides it.
export const BEYOND = 0.6;

// Each doorway's half width and height, [top, bottom], as placed.
const doorHalves = [new THREE.Vector2(), new THREE.Vector2()];

// The pair, set in their doorways: edgeless, a little larger than the opening (the frame hides the rest).
export function placeDoorPortals(portals: Portal[], o: Pick<Opts, "exit" | "entry">) {
  const { exit, entry } = o;
  if (!exit || !entry) return false;
  [exit, entry].forEach((d, k) => {
    const p = portals[DOOR_PAIR[k]];
    const out = flat(d.normal);
    const n = out.clone().negate(); // facing into the room
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(up, n).normalize();
    // the smallest oval that covers the doorway's rectangle, with a margin
    const size = Math.sqrt(((d.width / 2 / HALF.x) ** 2 + (d.height / 2 / HALF.y) ** 2) / 0.55);
    resetShape(p);
    p.seamless = true;
    p.twin = false;
    p.pos.set(d.pos[0], d.pos[1] + d.height / 2, d.pos[2]).addScaledVector(out, BEYOND);
    doorHalves[k].set(d.width / 2, d.height / 2);
    p.quat.copy(quatFrom(right, up, n));
    p.normal.copy(n);
    p.right.copy(right);
    p.size = p.sizeGoal = size;
    p.scale = 1;
    p.scaleVel = 0;
    p.vel.set(0, 0, 0);
    p.box = -1;
    p.goal = null;
    p.state = "locked";
  });
  return true;
}

// The slab is drawn for your eyes only: the views through portals leave it out, so the top doorway always shows the
// room from the bottom one, though the slab is shut. index.tsx hides it just before the portal views are drawn
// (useFrame 0.9) and shows it again before the eye's own frame (the post stack, 1).
export function slabMesh() {
  return (globalThis as unknown as { __cisternEntry?: { door?: { mesh?: THREE.Object3D | null } } }).__cisternEntry?.door?.mesh ?? null;
}

// The slab's collision: away while it's open, back when it's shut.
const parked = new WeakMap<object, { min: THREE.Vector3; max: THREE.Vector3 }>();
function entrySolid(boxes: Opts["boxes"], solid: boolean) {
  for (const b of boxes) {
    if (b.tag !== "entryDoor") continue;
    if (!parked.has(b)) parked.set(b, { min: b.min.clone(), max: b.max.clone() });
    const home = parked.get(b)!;
    if (solid) {
      b.min.copy(home.min);
      b.max.copy(home.max);
    } else {
      b.min.set(1e5, 1e5, 1e5);
      b.max.set(1e5 + 0.01, 1e5 + 0.01, 1e5 + 0.01);
    }
  }
}
function setSlab(o: Pick<Opts, "setEntryDoor" | "boxes">, open: number) {
  doorLoop.open = open;
  o.setEntryDoor?.(open);
  entrySolid(o.boxes, open < 0.5);
  entryTakes(o.boxes, open < 0.001);
}
// Shut, the slab takes a portal as the wall it passes for (playtest 2); moving or open (its box then the unseen wall
// behind you, or parked out of the way) it takes none.
function entryTakes(boxes: Opts["boxes"], takes: boolean) {
  for (const b of boxes) if (b.tag === "entryDoor") b.refuse = !takes;
}

// Whether the bottom doorway takes you back out (index.tsx: its crossing, and the body let into its stone): only while
// the slab stands open and still, after an arrival through the top door. Once it has started to move, it is a door.
export const canGoBack = () => doorLoop.phase === "arrived";
const RADIUS = 0.3;
// How far out through the bottom doorway the body is (its middle; the slab's path is 0 to 0.6 m out).
function outThroughEntry(o: Pick<Opts, "entry">, feet: THREE.Vector3) {
  const e = o.entry;
  if (!e) return -Infinity;
  const out = flat(e.normal);
  return (feet.x - e.pos[0]) * out.x + (feet.z - e.pos[2]) * out.z;
}

// How the slab comes down: it waits a while after you last arrive (and until you're clear of its path), then grinds shut
// over CLOSE seconds, slow to get going, then steady, hitting home at speed: a thud, a shake, dust off the lintel.
export const SLAB = { wait: 3.0, close: 3.8 };
// (User: its weight.) Its speed: up from nothing over the first 30% of the time, steady, then in the last 12% easing to a
// third, so it settles home heavily (still a thud) rather than slamming at full speed.
function travel(u: number) {
  const ramp = 0.3;
  const ease = 0.12;
  const drop = 0.65;
  const dist = (x: number) => {
    if (x < ramp) return (x * x) / (2 * ramp);
    if (x < 1 - ease) return ramp / 2 + (x - ramp);
    const y = x - (1 - ease);
    return ramp / 2 + (1 - ease - ramp) + y - (drop * y * y) / (2 * ease);
  };
  return dist(Math.min(1, Math.max(0, u))) / dist(1);
}
const shake = { amount: 0, t: 0 };
// The camera's little jolt as the slab hits home (index.tsx adds it to the eye).
export function doorShake(out: THREE.Vector3) {
  const k = shake.amount * Math.exp(-shake.t * 5.5);
  return out.set(Math.sin(shake.t * 41) * 0.005 * k, Math.sin(shake.t * 57 + 1) * 0.011 * k, 0);
}

// How far the eye's look runs through a doorway into the room it shows, when that is what it falls on first (index.tsx:
// the lens focuses there, so the door's view, ours/doorDof.ts, is in focus where the room you step into will be, and
// nothing refocuses as you cross); else null. `near`: how far the look runs in the room itself.
const ray = { at: new THREE.Vector3(), dir: new THREE.Vector3(), map: new THREE.Matrix4(), rot: new THREE.Matrix3() };
export function focusThroughDoor(portals: Portal[], origin: THREE.Vector3, dir: THREE.Vector3, near: number, cast: (o: THREE.Vector3, d: THREE.Vector3) => { distance: number } | null) {
  for (let k = 0; k < 2; k++) {
    if (k === 1 && !canGoBack()) continue;
    if (doorLinks.linked(k as 0 | 1)) continue; // (a doorway into another level shows its dark vestibule: ours/linkCrossing.ts)
    const p = portals[DOOR_PAIR[k]];
    const other = portals[DOOR_PAIR[1 - k]];
    if (p.state !== "locked" || other.state !== "locked" || !p.seamless) continue;
    const facing = dir.dot(p.normal);
    if (facing > -1e-3) continue;
    const t = ray.at.copy(p.pos).sub(origin).dot(p.normal) / facing;
    if (t <= 0 || t >= near) continue;
    ray.at.copy(origin).addScaledVector(dir, t).sub(p.pos);
    if (Math.abs(ray.at.dot(p.right)) > doorHalves[k].x || Math.abs(ray.at.dot(p.up)) > doorHalves[k].y) continue;
    through(p, other, ray.map, false);
    ray.at.add(p.pos).applyMatrix4(ray.map);
    ray.dir.copy(dir).applyMatrix3(ray.rot.setFromMatrix4(ray.map)).normalize();
    // (from the doorway's own face: a shut slab, out beyond it, is not in the view)
    const skip = BEYOND / Math.max(-ray.dir.dot(other.normal), 0.2);
    const hit = cast(ray.at.addScaledVector(ray.dir, skip), ray.dir);
    return t + skip + (hit ? hit.distance : 10);
  }
  return null;
}

// You came through the top door and out of the bottom one (index.tsx calls this when the pair is crossed).
export function arrivedThroughDoor(o: Opts) {
  o.closePortals();
  entryTakes(o.boxes, false);
  // Open where you stand, and the way back open too (its stone out of the way) until the slab starts.
  doorLoop.open = 1;
  o.setEntryDoor?.(1);
  entrySolid(o.boxes, false);
  doorLoop.phase = "arrived";
  doorLoop.t = 0;
  doorLoop.said = false;
  doorLoop.loops += 1;
  // (The overlay, the shafts of lit dust, stays as it is: the door's view has them too now, ours/doorAir.ts.)
  warmDoor();
}

// You went back out through the bottom doorway and came out of the top one (index.tsx). The slab stays open, and its
// wait starts again when you next arrive at the bottom: it never shuts behind you while you're up on the gallery.
export function wentBackThroughDoor(o: Pick<Opts, "setEntryDoor" | "boxes">) {
  doorLoop.open = 1;
  o.setEntryDoor?.(1);
  entrySolid(o.boxes, false);
  entryTakes(o.boxes, false);
  doorLoop.phase = "back";
  doorLoop.t = 0;
  doorLoop.backs += 1;
}

// Every frame, in the cistern.
export function stepDoorLoop(feet: THREE.Vector3, dt: number, camera: THREE.Camera, o: Opts) {
  const { entry } = o;
  // (Door light.) The overlay (the sun's shafts, the dust in them) was faded out over the last 1.5 m to the top door and
  // back in over 1.8 s once through, since the door's view had none: the light changing as you walked through. The view
  // has its shafts now (ours/doorAir.ts), so the overlay stays.
  overlayLevel.value = 1;
  // (The entry's daylight: its strength for this frame, before anything is drawn; out of reach while the slab is shut,
  // but for the top door's view of it. cistern.ts's entryGlow.)
  entryGlow();
  shake.t += dt;
  stepEntryDust(dt, camera);
  if (!entry) return;
  doorLoop.t += dt;
  if (doorLoop.phase === "arrived") {
    // behind you, a moment after you last came in, once you're clear of its path (your back a few cm inside the room's
    // face: a crossing back out can't be under way), the stone starts to move; from then on the doorway is a door
    if (doorLoop.t > SLAB.wait && outThroughEntry(o, feet) + RADIUS + 0.04 <= 0.02) {
      entrySolid(o.boxes, true);
      doorLoop.phase = "closing";
      doorLoop.t = 0;
      slabClose(SLAB.close);
      puffDust(6);
    }
  }
  if (doorLoop.phase === "closing") {
    const u = Math.min(1, doorLoop.t / SLAB.close);
    // a heavy thing, grinding: it judders a little on its way
    const judder = u > 0.02 && u < 0.98 ? Math.sin(doorLoop.t * 23) * 0.0025 + Math.sin(doorLoop.t * 61) * 0.0012 : 0;
    o.setEntryDoor?.(Math.max(0, 1 - travel(u) + judder));
    doorLoop.open = 1 - travel(u);
    if (Math.random() < dt * 9) puffDust(1);
    if (u >= 1) {
      setSlab(o, 0);
      doorLoop.phase = "closed";
      doorLoop.t = 0;
      shake.amount = 1;
      shake.t = 0;
      puffDust(46, true);
    }
  }
  // (Levels M9: "Huh. That's weird.", once the slab is shut and he turns round to where the doorway was, is the level's
  // trigger "t-weird" now, played by ours/levelStory.ts straight after this step, in the same frame: the same test.)
}

// A new visit: the slab shut (you've just come in), nothing pending.
export function resetDoorLoop(o: Pick<Opts, "setEntryDoor" | "boxes">) {
  doorLoop.phase = "idle";
  doorLoop.t = 0;
  doorLoop.said = false;
  overlayLevel.value = 1;
  shake.amount = 0;
  setSlab(o, 0);
}
