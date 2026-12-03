// The cistern's way out leads back in. The door up on the gallery looks into this very room, seen from the doorway at
// its foot, because it is a portal: an edgeless pair (portals 2 and 3), one just beyond each doorway, facing in. Walk
// out through the top door and you walk in through the bottom one. Behind you the doorway stands open a few seconds
// (with no way back: an unseen wall follows you in), then the slab grinds slowly shut and hits home in a cloud of
// dust; turn round and the doorway is gone, only wall. Under his breath: "Huh. That's weird." The portals you threw are back in hand: play the
// room again, and the same thing happens. The way is one-way: the bottom doorway stays sealed (its slab is left out of
// the views through portals, so the top door still shows the room).
// The level (world.ts / cistern.ts) gives the two doorways (CISTERN.exit, CISTERN.entry: the middle of the threshold, the
// normal pointing out of the room, width, height) and the slab that closes the entry (setEntryDoor, its box tagged
// 'entryDoor').
import * as THREE from "three/webgpu";
import { slabClose, warmDoor } from "../29-portal/sound";
import { puffDust, stepEntryDust } from "../29-portal/cistern";
import { overlayLevel } from "../shared/engine/Post";
import { HALF, quatFrom, resetShape, type Portal } from "../29-portal/portal";
import { voiceLine } from "./moments";

export type Doorway = { pos: [number, number, number]; normal: [number, number, number]; width: number; height: number };
type Opts = {
  exit?: Doorway;
  entry?: Doorway;
  setEntryDoor?: (open: number) => void;
  boxes: { min: THREE.Vector3; max: THREE.Vector3; tag?: string; refuse?: boolean }[];
  closePortals: () => void;
};

export const VOICE_WEIRD = "sounds/voice-weird.mp3"; // "Huh. … That's weird." (2.6 s)
export const DOOR_PAIR = [2, 3] as const; // [in the top doorway, in the bottom one]
export const doorLoop = { phase: "idle" as "idle" | "arrived" | "closing" | "closed", t: 0, loops: 0, said: false, open: 0 };
(globalThis as unknown as { __doorLoop: unknown }).__doorLoop = doorLoop;

const flat = (v: [number, number, number]) => new THREE.Vector3(v[0], 0, v[2]).normalize();
// How far beyond the threshold each portal hangs: behind the slab at the bottom, so a shut slab hides it.
const BEYOND = 0.6;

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

// While the slab still stands open behind you, an unseen wall a hand's breadth behind your back, in the doorway: it only
// ever moves in after you, so from the moment you arrive there is no way back out.
const RADIUS = 0.3;
const guard = { at: Infinity };
function guardBehind(o: Pick<Opts, "entry" | "boxes">, feet: THREE.Vector3) {
  const e = o.entry;
  if (!e) return;
  const out = flat(e.normal);
  const along = (feet.x - e.pos[0]) * out.x + (feet.z - e.pos[2]) * out.z; // how far out through the doorway
  guard.at = Math.max(0.01, Math.min(guard.at, along + RADIUS + 0.04));
  for (const b of o.boxes) {
    if (b.tag !== "entryDoor") continue;
    const side = new THREE.Vector3(-out.z, 0, out.x).multiplyScalar(e.width / 2 + 0.1);
    const a = new THREE.Vector3(e.pos[0], e.pos[1], e.pos[2]).addScaledVector(out, guard.at).add(side);
    const c = new THREE.Vector3(e.pos[0], e.pos[1] + e.height, e.pos[2]).addScaledVector(out, guard.at + 0.6).sub(side);
    b.min.set(Math.min(a.x, c.x), a.y, Math.min(a.z, c.z));
    b.max.set(Math.max(a.x, c.x), c.y, Math.max(a.z, c.z));
  }
}

// How the slab comes down: it waits a while after you arrive (and until you're clear of its path), then grinds shut
// over CLOSE seconds, slow to get going, then steady, hitting home at speed: a thud, a shake, dust off the lintel.
export const SLAB = { wait: 3.0, close: 3.8 };
function travel(u: number) {
  const ramp = 0.3; // the share of the way it spends getting going
  const d = u < ramp ? (u * u) / (2 * ramp) : ramp / 2 + (u - ramp);
  return d / (1 - ramp / 2);
}
const shake = { amount: 0, t: 0 };
// The camera's little jolt as the slab hits home (index.tsx adds it to the eye).
export function doorShake(out: THREE.Vector3) {
  const k = shake.amount * Math.exp(-shake.t * 5.5);
  return out.set(Math.sin(shake.t * 41) * 0.005 * k, Math.sin(shake.t * 57 + 1) * 0.011 * k, 0);
}

// You came through the top door and out of the bottom one (index.tsx calls this when the pair is crossed).
export function arrivedThroughDoor(o: Opts) {
  o.closePortals();
  entryTakes(o.boxes, false);
  // Open where you stand, but no way back: an unseen wall behind you from this moment.
  doorLoop.open = 1;
  o.setEntryDoor?.(1);
  guard.at = Infinity;
  doorLoop.phase = "arrived";
  doorLoop.t = 0;
  doorLoop.said = false;
  doorLoop.loops += 1;
  // The views through portals don't show the overlay (the shafts and the dust in them): it comes back in gently, so
  // the room you step into looks as it did through the door.
  overlayLevel.value = 0;
  warmDoor();
}

// Every frame, in the cistern.
export function stepDoorLoop(feet: THREE.Vector3, dt: number, camera: THREE.Camera, o: Opts) {
  const { entry } = o;
  // (Playtest 4.) The views through portals have no overlay (the shafts, the dust in them). Walking up to the top door,
  // its view comes to fill the eye: the overlay goes with it, over the last metre and a half, so none of it is left to
  // drop away the moment you cross; past the door it comes back in gently (arrivedThroughDoor set it to 0).
  const reach = approach(o.exit, feet);
  overlayLevel.value = Math.min(reach, overlayLevel.value < 1 ? Math.min(1, overlayLevel.value + dt / 1.8) : 1);
  shake.t += dt;
  stepEntryDust(dt, camera);
  if (!entry) return;
  doorLoop.t += dt;
  const back = flat(entry.normal); // out of the room through the bottom doorway
  const look = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).setY(0).normalize();
  if (doorLoop.phase === "arrived") {
    guardBehind(o, feet);
    // behind you, after a moment, once you're clear of it, the stone starts to move
    if (doorLoop.t > SLAB.wait && guard.at <= 0.02) {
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
  if (doorLoop.phase === "closed" && !doorLoop.said && doorLoop.t < 20 && look.dot(back) > 0.6) {
    // he turns round, and it's gone
    doorLoop.said = true;
    window.setTimeout(() => voiceLine(VOICE_WEIRD, () => undefined, { gain: 0.6, wet: 0.08, duckFor: 3 }), 450);
  }
}

// How far the overlay may show as you come up to the top doorway: 1 more than 1.7 m short of it (or off to the side, or
// not on its floor), down to 0 within 0.25 m of the threshold.
function approach(exit: Doorway | undefined, feet: THREE.Vector3) {
  if (!exit || doorLoop.phase === "arrived" || doorLoop.phase === "closing") return 1;
  const out = flat(exit.normal);
  const dx = feet.x - exit.pos[0];
  const dz = feet.z - exit.pos[2];
  const short = -(dx * out.x + dz * out.z); // metres still to go, before the threshold
  const aside = Math.abs(dx * -out.z + dz * out.x);
  if (aside > exit.width / 2 + 0.6 || Math.abs(feet.y - exit.pos[1]) > 0.8 || short > 1.7 || short < -1) return 1;
  const u = Math.min(1, Math.max(0, (short - 0.25) / 1.45));
  return u * u * (3 - 2 * u);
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
