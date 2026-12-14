// The game's walking, without a browser or a renderer: one body in a room of boxes, moved frame by frame as
// src/29-portal/index.tsx moves the player (the same numbers, from movement.ts; the same axis-by-axis collision with
// stepping up; the same crossing of a portal's face, keeping your speed, at least 2.2 m/s out), with portals thrown by
// the game's own raycast and landing(). It was the inside of routeSim.ts; it is its own module now so the route checks
// (routeSim.ts), the recorded runs (checks.ts) and the reachability solver (solver.ts) all move by the same code.
//
// Not modelled (the game has them; a route that needs them is not found here): crouching under things, wading's slower
// going in the pool, the funnel that steers you to a wall portal's middle, the door loop's seamless pair (the checks set
// it up by hand where they need it).
import * as THREE from "three/webgpu";
import { raycast as raycastGame, room, type Box } from "../29-portal/world";
import { extent, HALF, landing, local, makePortal, partnerOf, through, within, type Portal } from "../29-portal/portal";
import { EYE, GRAVITY, HEIGHT, JUMP, clearAtExit, RADIUS, RUN, START_SIZE, STEP, WALK } from "../29-portal/movement";

export { EYE, GRAVITY, HEIGHT, JUMP, RADIUS, RUN, START_SIZE, STEP, WALK };
export type V3 = [number, number, number];
export type RouteThrow = { index: number; from: V3; at: V3; ok: boolean; pos?: V3; normal?: V3; size?: number; box?: number; why?: string };
// One frame's keys: `ahead`, `side` in -1..1, run, jump (Space, taken when grounded), and the yaw to face (0 looks down -z).
export type Keys = { ahead?: number; side?: number; run?: boolean; jump?: boolean; yaw?: number };
// A broadphase: the boxes that may touch the body's box `lo`..`hi` (indices into room.current.boxes, ascending, so
// the collision resolves in the same order as a scan of them all). Left out, every box is tried.
export type Near = (lo: number[], hi: number[]) => ArrayLike<number>;

export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const arr = (v: THREE.Vector3): V3 => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];
// The yaw that faces from one point toward another (the game's: 0 looks down -z).
export const facing = (from: { x: number; z: number }, to: { x: number; z: number }) => Math.atan2(-(to.x - from.x), -(to.z - from.z));
export const DT = 1 / 60;

export type Body = ReturnType<typeof makeBody>;

// A body in room.current (set it before stepping). `tracing`: keep the walk and the throws for the page to draw.
// `count`: how many portals it has (the checks' four; a recorded run, the game's eight).
export function makeBody(o: { tracing?: boolean; near?: Near; count?: number } = {}) {
  const tracing = o.tracing !== false;
  const portals: Portal[] = Array.from({ length: o.count ?? 4 }, (_, i) => makePortal(i));
  const partner = (p: Portal) => portals[partnerOf(p.index)];
  const state = { feet: v3(0, 0, 0), vel: v3(0, 0, 0), grounded: false, yaw: 0 };
  // what it did since the trace was last cleared: the throws, the walk (lines of feet), places worth a mark
  const tr = { walk: [] as V3[][], throws: [] as RouteThrow[], marks: [] as V3[], seg: null as V3[] | null, frameN: 0 };
  const B = {
    portals,
    partner,
    state,
    tr,
    tracing,
    // times the body went through a portal (the checks reset it)
    passes: 0,
    // the room's boxes the broadphase may narrow (set by the caller)
    near: o.near as Near | undefined
  };
  const newSeg = () => {
    if (!tracing) return;
    tr.seg = [arr(state.feet)];
    tr.walk.push(tr.seg);
  };
  const note = () => {
    if (!tracing) return;
    if (!tr.seg) newSeg();
    else if (tr.frameN++ % 4 === 0) tr.seg.push(arr(state.feet));
  };
  const clearTrace = () => {
    tr.throws = [];
    tr.walk = [];
    tr.marks = [];
    tr.seg = null;
  };

  // Throws portal `i` from an eye at `from` toward `at`, as the game's fire() and launch() do; returns what it hit.
  function throwPortal(i: number, from: THREE.Vector3, at: THREE.Vector3, size = START_SIZE) {
    const p = portals[i];
    const f = at.clone().sub(from).normalize();
    const hit = raycastNow(from, f);
    const others = portals.filter((q) => q !== p && q.state === "locked");
    const spot = hit ? landing(hit, f, size, others) : null;
    if (!hit || !spot) {
      const why = hit ? `refused (box ${hit.box}, ${room.current.boxes[hit.box].kind})` : "no hit";
      if (tracing) tr.throws.push({ index: i, from: arr(from), at: arr(hit ? hit.point : at), ok: false, box: hit?.box, why });
      return { ok: false, why } as { ok: boolean; why?: string; box?: number; kind?: string; pos?: number[]; size?: number; normal?: number[] };
    }
    p.pos.copy(spot.pos);
    p.quat.copy(spot.quat);
    p.box = spot.box;
    p.size = p.sizeGoal = spot.size;
    // Twins stay the same size while the other is still unplaced; a placed twin keeps its own.
    p.scale = 1;
    p.state = "locked";
    p.right.set(1, 0, 0).applyQuaternion(p.quat);
    p.up.set(0, 1, 0).applyQuaternion(p.quat);
    p.normal.set(0, 0, 1).applyQuaternion(p.quat);
    if (tracing) tr.throws.push({ index: i, from: arr(from), at: arr(at), ok: true, pos: arr(p.pos), normal: arr(p.normal), size: p.size, box: hit.box });
    return { ok: true, box: hit.box, kind: room.current.boxes[hit.box].kind as string, pos: p.pos.toArray().map((v) => +v.toFixed(2)), size: +p.size.toFixed(2), normal: p.normal.toArray().map((v) => +v.toFixed(2)) } as { ok: boolean; why?: string; box?: number; kind?: string; pos?: number[]; size?: number; normal?: number[] };
  }

  // From index.tsx.
  const body = v3(0, 0, 0);
  const inPortal = v3(0, 0, 0);
  const overOpening = (p: Portal, l: THREE.Vector3) => {
    const hx = HALF.x * extent(p);
    const hy = HALF.y * extent(p);
    if (within(p, l, 1.35)) return true;
    if (Math.abs(p.normal.y) > 0.5) return Math.hypot(l.x / (hx + RADIUS), l.y / (hy + RADIUS)) < 1.1;
    return Math.abs(l.x) < hx * 1.05 + RADIUS && l.y > -hy - 0.7 && l.y < hy + 0.5;
  };
  const passing = (box: number, standY = state.feet.y, flat = false) => {
    const b = room.current.boxes[box];
    for (const p of portals) {
      if (p.state !== "locked" || partner(p).state !== "locked") continue;
      if (flat && Math.abs(p.normal.y) < 0.5) continue;
      body.copy(state.feet).y += HEIGHT / 2;
      local(p, body, inPortal);
      if (inPortal.z > 1.2 || inPortal.z < -0.6) continue;
      if (!overOpening(p, inPortal)) continue;
      if (p.box === box) return true;
      if (Math.abs(p.normal.y) < 0.5 && inPortal.z < 0.9 && b.max.y > standY + 0.02) return true;
    }
    return false;
  };
  const collide = (i: number, b: Box, axis: 0 | 1 | 2, delta: number, standY: number, lo: number[], hi: number[], from: number) => {
    if (hi[0] <= b.min.x || lo[0] >= b.max.x || hi[1] <= b.min.y || lo[1] >= b.max.y || hi[2] <= b.min.z || lo[2] >= b.max.z) return;
    if (passing(i, standY)) return;
    const rise = b.max.y - state.feet.y;
    if (axis !== 1 && rise > 0 && rise <= STEP) {
      state.feet.y = b.max.y + 1e-4;
      lo[1] = state.feet.y;
      hi[1] = state.feet.y + HEIGHT;
      return;
    }
    // (index.tsx: sunk into the floor beside a floor portal's opening, a step out of its reach is not taken)
    if (axis !== 1 && rise > STEP) {
      const to = state.feet.getComponent(axis);
      state.feet.setComponent(axis, from);
      if (passing(i, state.feet.y, true)) {
        state.vel.setComponent(axis, 0);
        lo[axis] = from - RADIUS;
        hi[axis] = from + RADIUS;
        return;
      }
      state.feet.setComponent(axis, to);
    }
    const below = axis === 1 ? 0 : RADIUS;
    const above = axis === 1 ? HEIGHT : RADIUS;
    if (delta > 0) state.feet.setComponent(axis, b.min.getComponent(axis) - above - 1e-4);
    else {
      state.feet.setComponent(axis, b.max.getComponent(axis) + below + 1e-4);
      if (axis === 1) state.grounded = true;
    }
    state.vel.setComponent(axis, 0);
    lo[axis] = state.feet.getComponent(axis) - (axis === 1 ? 0 : RADIUS);
    hi[axis] = state.feet.getComponent(axis) + (axis === 1 ? HEIGHT : RADIUS);
  };
  const moveAxis = (axis: 0 | 1 | 2, delta: number) => {
    if (delta === 0) return;
    const standY = axis === 1 ? Math.max(state.feet.y, state.feet.y + delta) : state.feet.y;
    const from = state.feet.getComponent(axis);
    state.feet.setComponent(axis, from + delta);
    const lo = [state.feet.x - RADIUS, state.feet.y, state.feet.z - RADIUS];
    const hi = [state.feet.x + RADIUS, state.feet.y + HEIGHT, state.feet.z + RADIUS];
    const boxes = room.current.boxes;
    if (B.near) {
      // (a step up moves the body's box: the broadphase is asked for the box as it was moved, plus the step's reach)
      const q = B.near(lo, [hi[0], hi[1] + STEP, hi[2]]);
      for (let k = 0; k < q.length; k++) collide(q[k], boxes[q[k]], axis, delta, standY, lo, hi, from);
    } else for (let i = 0; i < boxes.length; i++) collide(i, boxes[i], axis, delta, standY, lo, hi, from);
  };
  const before = v3(0, 0, 0);
  const after = v3(0, 0, 0);
  const map = new THREE.Matrix4();
  const rigid = new THREE.Matrix4();
  const turn = new THREE.Matrix3();
  const wishV = v3(0, 0, 0);
  // One frame of the game's walking. `ahead`, `side` in -1..1; `jump` presses Space. Returns the portal gone through, or -1.
  function step(dt: number, ahead: number, side: number, run: boolean, jump = false) {
    const sin = Math.sin(state.yaw);
    const cos = Math.cos(state.yaw);
    const wish = wishV.set(-sin * ahead + cos * side, 0, -cos * ahead - sin * side);
    if (wish.lengthSq() > 1) wish.normalize();
    wish.multiplyScalar(run ? RUN : WALK);
    const grip = state.grounded ? 1 - Math.exp(-dt * 14) : 1 - Math.exp(-dt * (wish.lengthSq() > 0 ? 1.2 : 0.05));
    state.vel.x += (wish.x - state.vel.x) * grip;
    state.vel.z += (wish.z - state.vel.z) * grip;
    if (state.grounded && jump) {
      state.vel.y = JUMP;
      state.grounded = false;
    }
    state.vel.y -= GRAVITY * dt;
    before.copy(state.feet).y += HEIGHT / 2;
    state.grounded = false;
    moveAxis(0, state.vel.x * dt);
    moveAxis(2, state.vel.z * dt);
    moveAxis(1, state.vel.y * dt);
    after.copy(state.feet).y += HEIGHT / 2;
    for (const p of portals) {
      if (p.state !== "locked") continue;
      const other = partner(p);
      if (other.state !== "locked") continue;
      const a = local(p, before);
      const b = local(p, after);
      if (!(a.z >= 0.04 && b.z < 0.04)) continue;
      const t = (a.z - 0.04) / Math.max(a.z - b.z, 1e-6);
      const at = a.clone().lerp(b, t);
      if (!overOpening(p, at)) continue;
      through(p, other, map);
      through(p, other, rigid, false);
      turn.setFromMatrix4(rigid);
      const middleOut = after.clone().applyMatrix4(map).addScaledVector(other.normal, 0.12);
      state.vel.applyMatrix3(turn);
      const out = state.vel.dot(other.normal);
      if (out < 2.2) state.vel.addScaledVector(other.normal, 2.2 - out);
      const look = v3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)).applyMatrix3(turn).normalize();
      if (Math.hypot(look.x, look.z) > 0.1) state.yaw = Math.atan2(-look.x, -look.z);
      state.feet.copy(middleOut).y -= HEIGHT / 2;
      if (state.feet.y < room.current.inside.min.y && Math.abs(other.normal.y) < 0.5) state.feet.y = room.current.inside.min.y;
      if (!p.seamless && Math.abs(other.normal.y) < 0.5) state.feet.y = clearAtExit(state.feet, HEIGHT, other.pos, other.normal, HALF.y * extent(other), room.current.boxes);
      state.grounded = false;
      B.passes++;
      // (the walk jumps here: a new line from where it comes out)
      newSeg();
      return p.index;
    }
    return -1;
  }
  // Runs frames while `until` is false, up to `seconds`; `input` gives the keys each frame.
  function run(seconds: number, input: (t: number) => Keys, until?: () => boolean) {
    for (let t = 0; t < seconds; t += DT) {
      const k = input(t);
      if (k.yaw !== undefined) state.yaw = k.yaw;
      step(DT, k.ahead ?? 0, k.side ?? 0, !!k.run, !!k.jump);
      note();
      if (until?.()) return t;
    }
    return seconds;
  }
  const settle = () => run(1.5, () => ({}));
  const reset = () => portals.forEach((p) => (p.state = "off"));
  const where = () => state.feet.toArray().map((v) => +v.toFixed(2));
  const put = (x: number, y: number, z: number) => {
    state.feet.set(x, y, z);
    state.vel.set(0, 0, 0);
    newSeg();
    settle();
  };
  // The game's raycast, or the caller's (the solver gives one with a broadphase: the same hits, sooner).
  let raycastNow = raycastGame;
  const useRaycast = (f: typeof raycastGame) => (raycastNow = f);
  return Object.assign(B, { newSeg, note, clearTrace, throwPortal, overOpening, passing, moveAxis, step, run, settle, reset, where, put, useRaycast });
}

