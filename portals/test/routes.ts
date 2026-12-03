// The cistern's portal routes, checked headless: the game's own walking (copied from src/29-portal/index.tsx: the same
// constants, the same axis-by-axis collision with stepping up, the same crossing of a portal's face) run in the cistern,
// with portals thrown by the game's own raycast and landing() from where a player would stand, aiming where they would.
// Build: npx esbuild test/routes.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/routes.cjs
import * as THREE from "three/webgpu";
import { CISTERN, CISTERN_ROOM, inPool, raycast, room } from "../src/29-portal/world";
import { extent, HALF, landing, local, makePortal, partnerOf, through, within, type Portal } from "../src/29-portal/portal";

room.current = CISTERN_ROOM;
const C = CISTERN;

const EYE = 1.62;
const RADIUS = 0.3;
const HEIGHT = 1.75;
const WALK = 4.2;
const RUN = 7;
const GRAVITY = 13.5;
const JUMP = 6.6;
const STEP = 0.36;
const START_SIZE = 1.6;

const portals: Portal[] = [0, 1, 2, 3].map(makePortal);
const partner = (p: Portal) => portals[partnerOf(p.index)];
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const state = { feet: v3(0, 0, 0), vel: v3(0, 0, 0), grounded: false, yaw: 0 };

// Throws portal `i` from an eye at `from` toward `at`, as the game's fire() and launch() do; returns what it hit.
function throwPortal(i: number, from: THREE.Vector3, at: THREE.Vector3, size = START_SIZE) {
  const p = portals[i];
  const f = at.clone().sub(from).normalize();
  const hit = raycast(from, f);
  const others = portals.filter((q) => q !== p && q.state === "locked");
  const spot = hit ? landing(hit, f, size, others) : null;
  if (!hit || !spot) return { ok: false, why: hit ? `refused (box ${hit.box}, ${CISTERN_ROOM.boxes[hit.box].kind})` : "no hit" };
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
  return { ok: true, box: hit.box, kind: CISTERN_ROOM.boxes[hit.box].kind, pos: p.pos.toArray().map((v) => +v.toFixed(2)), size: +p.size.toFixed(2), normal: p.normal.toArray().map((v) => +v.toFixed(2)) };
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
const passing = (box: number, standY = state.feet.y) => {
  const b = room.current.boxes[box];
  for (const p of portals) {
    if (p.state !== "locked" || partner(p).state !== "locked") continue;
    body.copy(state.feet).y += HEIGHT / 2;
    local(p, body, inPortal);
    if (inPortal.z > 1.2 || inPortal.z < -0.6) continue;
    if (!overOpening(p, inPortal)) continue;
    if (p.box === box) return true;
    if (Math.abs(p.normal.y) < 0.5 && inPortal.z < 0.9 && b.max.y > standY + 0.02) return true;
  }
  return false;
};
const moveAxis = (axis: 0 | 1 | 2, delta: number) => {
  if (delta === 0) return;
  const standY = axis === 1 ? Math.max(state.feet.y, state.feet.y + delta) : state.feet.y;
  state.feet.setComponent(axis, state.feet.getComponent(axis) + delta);
  const lo = [state.feet.x - RADIUS, state.feet.y, state.feet.z - RADIUS];
  const hi = [state.feet.x + RADIUS, state.feet.y + HEIGHT, state.feet.z + RADIUS];
  const boxes = room.current.boxes;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (hi[0] <= b.min.x || lo[0] >= b.max.x || hi[1] <= b.min.y || lo[1] >= b.max.y || hi[2] <= b.min.z || lo[2] >= b.max.z) continue;
    if (passing(i, standY)) continue;
    const rise = b.max.y - state.feet.y;
    if (axis !== 1 && rise > 0 && rise <= STEP) {
      state.feet.y = b.max.y + 1e-4;
      lo[1] = state.feet.y;
      hi[1] = state.feet.y + HEIGHT;
      continue;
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
  }
};
let passes = 0;
const before = v3(0, 0, 0);
const after = v3(0, 0, 0);
const map = new THREE.Matrix4();
const rigid = new THREE.Matrix4();
const turn = new THREE.Matrix3();
// One frame of the game's walking. `ahead`, `side` in -1..1; `jump` presses Space.
function step(dt: number, ahead: number, side: number, run: boolean, jump = false) {
  const sin = Math.sin(state.yaw);
  const cos = Math.cos(state.yaw);
  const wish = v3(-sin * ahead + cos * side, 0, -cos * ahead - sin * side);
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
    state.grounded = false;
    passes++;
    break;
  }
}
const DT = 1 / 60;
// Runs frames while `until` is false, up to `seconds`; `input` gives the keys each frame.
function run(seconds: number, input: (t: number) => { ahead?: number; side?: number; run?: boolean; jump?: boolean; yaw?: number }, until?: () => boolean) {
  for (let t = 0; t < seconds; t += DT) {
    const k = input(t);
    if (k.yaw !== undefined) state.yaw = k.yaw;
    step(DT, k.ahead ?? 0, k.side ?? 0, !!k.run, !!k.jump);
    if (until?.()) return t;
  }
  return seconds;
}
const settle = () => run(1.5, () => ({}));
const reset = () => portals.forEach((p) => (p.state = "off"));
// The yaw that faces from one point toward another (the game's: 0 looks down -z).
const facing = (from: THREE.Vector3, to: THREE.Vector3) => Math.atan2(-(to.x - from.x), -(to.z - from.z));
const where = () => state.feet.toArray().map((v) => +v.toFixed(2));
const put = (x: number, y: number, z: number) => {
  state.feet.set(x, y, z);
  state.vel.set(0, 0, 0);
  settle();
};

const results: { name: string; ok: boolean; detail: string }[] = [];
const check = (name: string, ok: boolean, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};

// ---- Out of reach: from each height, the next is beyond a running jump.
// The best a jump can do: from every standing spot near the target, run at it and jump at the last moment.
function reachable(fromY: number, starts: THREE.Vector3[], targetTop: number, inTarget: (p: THREE.Vector3) => boolean) {
  for (const s of starts) {
    for (let a = 0; a < 16; a++) {
      put(s.x, fromY + 0.3, s.z);
      const yaw = (a / 16) * Math.PI * 2;
      let jumped = false;
      run(3, (t) => ({ ahead: 1, run: true, yaw, jump: t > 0.35 && !jumped && (jumped = true) }));
      if (state.feet.y > targetTop - 0.05 && inTarget(state.feet)) return `from ${s.toArray()} yaw ${yaw.toFixed(2)} reached ${where()}`;
    }
  }
  return "";
}
{
  const onGallery = (p: THREE.Vector3) => p.z < C.gallery.front && p.y > C.gallery.top - 0.05;
  const onLedge = (p: THREE.Vector3) => p.x > 7.1 && p.z > C.ledgeFrom - 0.3 && p.y > C.ledge - 0.05;
  const onShrine = (p: THREE.Vector3) => p.x < C.shrine.x[1] + 0.3 && p.z > C.shrine.z[0] - 0.3 && p.z < C.shrine.z[1] + 0.3 && p.y > C.shrine.top - 0.05;
  const floorStarts = [v3(0.0, 0, -6.3), v3(4.9, 0, -6.39), v3(6.56, 0, 5.6), v3(6.48, 0, 1.22), v3(-6.48, 0, 3.68), v3(-9.54, 0, 4.02), v3(0.0, 0, -1.84), v3(-3.85, 0, -6.39)];
  { const r = reachable(C.walk, floorStarts, C.gallery.top, onGallery); check("Gallery out of reach from the floor (running jumps)", !r, r); }
  { const r = reachable(C.walk, floorStarts, C.ledge, onLedge); check("East ledge out of reach from the floor", !r, r); }
  check("Shrine out of reach from the floor", !reachable(C.walk, floorStarts, C.shrine.top, onShrine), "");
  const galleryStarts = [v3(6.12, 0, -8.05), v3(10.5, 0, -8.05), v3(-10.5, 0, -8.05), v3(-6.12, 0, -8.05)];
  check("East ledge out of reach from the gallery", !reachable(C.gallery.top, galleryStarts, C.ledge, onLedge), "");
  check("Shrine out of reach from the gallery", !reachable(C.gallery.top, galleryStarts, C.shrine.top, onShrine), "");
  const parapetStarts = [v3(-10.5, 0, -7.16), v3(-7.35, 0, -7.16), v3(7.35, 0, -7.16), v3(10.5, 0, -7.16)];
  check("Shrine out of reach from the parapet's top", !reachable(C.parapet, parapetStarts, C.shrine.top, onShrine), "");
  check("East ledge out of reach from the parapet's top", !reachable(C.parapet, parapetStarts, C.ledge, onLedge), "");
  // The fallen block before the gallery (round 3): its top just past a jump from the floor round it, or from the piers'
  // bases nearby; and from its top, the gallery still out of reach.
  const B = C.block;
  const onBlock = (p: THREE.Vector3) => p.x > B.x[0] - 0.25 && p.x < B.x[1] + 0.25 && p.z > B.z[0] - 0.25 && p.z < B.z[1] + 0.25 && p.y > B.top - 0.05;
  // (On the west side now: these are mirrored from where it first stood.)
  const blockStarts = [v3(-5.29, 0, -4.73), v3(-3.81, 0, -6.04), v3(-5.38, 0, -6.91), v3(-6.87, 0, -6.12), v3(-6.69, 0, -4.73), v3(-4.16, 0, -4.2), v3(-6.43, 0, -7.17)];
  { const r = reachable(C.walk, blockStarts, B.top, onBlock); check("The fallen block's top out of reach from the floor round it", !r, r); }
  const baseStarts = [v3(-7.61, 0, -4.55), v3(-7.61, 0, -4.9), v3(-7.17, 0, -4.55), v3(-6.56, 0, -7.09), v3(-3.94, 0, -7.09)];
  check("The fallen block's top out of reach from the piers' bases", !reachable(C.walk + 0.38, baseStarts, B.top, onBlock), "");
  const topStarts = [v3(-5.34, 0, -6.04), v3(-4.68, 0, -6.48), v3(-5.99, 0, -6.48), v3(-5.34, 0, -5.6)];
  put((B.x[0] + B.x[1]) / 2, B.top + 0.3, (B.z[0] + B.z[1]) / 2);
  check("Standing on the block's top (set there)", onBlock(state.feet), where().join(","));
  { const r = reachable(B.top, topStarts, C.gallery.top, onGallery); check("Gallery out of reach from the block's top", !r, r); }
  check("East ledge out of reach from the block's top", !reachable(B.top, topStarts, C.ledge, onLedge), "");
  const ledgeStarts = [v3(7.61, 0, 3.0), v3(7.61, 0, 6.0), v3(7.61, 0, 9.3)];
  { const r = reachable(C.ledge, ledgeStarts, C.shrine.top, onShrine); check("Shrine out of reach from the east ledge", !r, r); }
}

// ---- Surfaces: every large face takes a portal (walls, roof, the gallery's face); the small or special parts refuse one
// (the masks' bosses, the drowned pool floor).
{
  reset();
  const eye = v3(0, C.walk + EYE, 9.2);
  const wall = throwPortal(0, eye, v3(C.hall.x, 2.5, -3.4)); // the east wall of the aisle (north of the side chamber's arch)
  check("The east wall takes a portal", wall.ok, JSON.stringify(wall));
  reset();
  const roof = throwPortal(0, eye, v3(-4.2, C.roof, 0.8));
  check("The roof takes a portal", roof.ok, JSON.stringify(roof));
  reset();
  const west = throwPortal(0, v3(-4.2, C.walk + EYE, 0.9), v3(-C.hall.x, 2.2, 1.2));
  check("The west wall takes a portal, sat down on the walk", west.ok && Math.abs((west.pos?.[1] ?? 0) - (C.walk + 0.06 + HALF.y * (west.size ?? 1))) < 0.05, JSON.stringify(west));
  reset();
  const under = throwPortal(0, v3(-3.0, C.walk + EYE, -3.0), v3(-3.0, 2.2, -C.hall.z));
  check("The north wall under the gallery takes a portal, kept under the deck", under.ok && (under.pos?.[1] ?? 9) + HALF.y * (under.size ?? 1) <= C.gallery.deck + 1e-3, JSON.stringify(under));
  reset();
  const deck = throwPortal(0, v3(-3.0, C.walk + 0.4, -8.6), v3(-3.0, C.gallery.deck, -9.8));
  check("The gallery's deck takes one from under it (a ceiling)", deck.ok, JSON.stringify(deck));
  reset();
  const north = throwPortal(0, eye, v3(-2.8, 6.6, -C.hall.z));
  check("The north wall over the gallery takes a portal, sat down on the gallery", north.ok && Math.abs((north.pos?.[1] ?? 0) - (C.gallery.top + 0.06 + HALF.y * (north.size ?? 1))) < 0.05, JSON.stringify(north));
  reset();
  const court = throwPortal(0, v3(0, C.walk + EYE, 3.6), v3(-3.5, C.walk, 0.7));
  check("The floor where the pool was takes one", court.ok, JSON.stringify(court));
  reset();
  const door = throwPortal(0, v3(0, C.walk + EYE, 7.0), v3(0, 2.0, C.hall.z));
  // (Playtest 2: shut, the slab passes for wall, and takes a portal as wall does: sat down on the floor, to walk into.)
  check("The entry's shut door takes one, as the wall it passes for", door.ok && Math.abs((door.pos?.[2] ?? 0) - C.hall.z) < 0.05 && (door.pos?.[1] ?? 9) - HALF.y * (door.size ?? 1) < C.walk + 0.1, JSON.stringify(door));
  reset();
  const block = throwPortal(0, v3(-6.1, C.walk + EYE, -1.2), v3(-6.1, 2.0, -6.2));
  check("The fallen block's face takes one", block.ok, JSON.stringify(block));
  reset();
  const panel = throwPortal(0, eye.clone().setZ(7.3), v3(-7.0, 2.1, C.hall.z));
  check("The south wall by the way in takes one", panel.ok, JSON.stringify(panel));
  reset();
}

// Walks from where you stand along the gallery to the doorway and out onto its sill: along the gallery's back, then in.
const atDoor = () => state.feet.y > C.gallery.top - 0.05 && state.feet.z < -C.hall.z - 0.15 && state.feet.x > C.door.x[0] && state.feet.x < C.door.x[1];
function toDoor() {
  const mid = (C.door.x[0] + C.door.x[1]) / 2;
  const legs = [v3(state.feet.x, 0, -8.6), v3(mid, 0, -8.6), v3(mid, 0, -C.hall.z - 1.6)];
  for (const leg of legs) run(8, () => ({ ahead: 1, yaw: facing(state.feet, leg) }), () => Math.hypot(state.feet.x - leg.x, state.feet.z - leg.z) < 0.3 || atDoor());
  settle();
  return atDoor();
}

// ---- Route 1, to the gallery: from the start, the pale panel over the gallery shows over its parapet; a portal there,
// its twin on the pale panel low on the south wall by the way in; walk into the twin.
let galleryOk = false;
{
  reset();
  put(...(CISTERN_ROOM.start.feet as [number, number, number]));
  const eye = state.feet.clone().add(v3(0, EYE, 0));
  const b = throwPortal(1, eye, v3(-6.2, 6.6, -C.hall.z));
  put(-4.2, C.walk, 7.8);
  const eye2 = state.feet.clone().add(v3(0, EYE, 0));
  const a = throwPortal(0, eye2, v3(-4.6, 2.0, C.hall.z));
  check("Route 1: portal on the north wall over the gallery, seen from the start", b.ok && Math.abs((b.pos?.[2] ?? 0) + C.hall.z) < 0.1, JSON.stringify(b));
  check("Route 1: its twin on the south wall by the way in", a.ok, JSON.stringify(a));
  const target = portals[0].pos.clone().setY(C.walk);
  run(4, () => ({ ahead: 1, yaw: facing(state.feet, target) }), () => passes > 0);
  settle();
  galleryOk = state.feet.y > C.gallery.top - 0.05 && state.feet.z < C.gallery.front;
  check("Route 1: you stand on the gallery", galleryOk, `at ${where()}`);
  passes = 0;
  check("Route 1: then along the gallery and out at the doorway", galleryOk && toDoor(), `at ${where()}`);
}

// ---- Route 4, wall to wall: from the walk by the way in, a portal low on the south wall, its twin on the north wall
// over the gallery (over the parapet, west of the doorway); walk in, out on the gallery, along it to the door.
{
  reset();
  put(-4.9, C.walk, 7.3);
  const eye = state.feet.clone().add(v3(0, EYE, 0));
  const a = throwPortal(0, eye, v3(-4.9, 2.0, C.hall.z));
  const b = throwPortal(1, eye, v3(-2.5, 6.6, -C.hall.z), portals[0].size);
  check("Route 4: a portal on the south wall, its twin on the north wall over the gallery", a.ok && b.ok, JSON.stringify([a, b]));
  const target = portals[0].pos.clone().setY(C.walk);
  run(6, () => ({ ahead: 1, yaw: facing(state.feet, target) }), () => passes > 0);
  settle();
  const up = state.feet.y > C.gallery.top - 0.05 && state.feet.z < C.gallery.front;
  check("Route 4: through the south wall, out on the gallery", up, `at ${where()}`);
  passes = 0;
  check("Route 4: then along the gallery and out at the doorway", up && toDoor(), `at ${where()}`);
}

// ---- Route 5, floor to ceiling: from the floor in the light, a portal on the roof over the gallery and one on the floor at
// your feet; step onto it, drop through, fall out of the roof onto the gallery, and walk to the door.
{
  reset();
  put(0, C.walk, -3.4);
  const eye = state.feet.clone().add(v3(0, EYE, 0));
  const b = throwPortal(1, eye, v3(-2.6, C.roof, -8.4));
  put(0, C.walk, -3.6);
  const eye2 = state.feet.clone().add(v3(0, EYE, 0));
  const a = throwPortal(0, eye2, v3(0, C.walk, -1.6));
  check("Route 5: a portal on the roof over the gallery, its twin on the floor", a.ok && b.ok, JSON.stringify([a, b]));
  const target = portals[0].pos.clone();
  run(6, () => ({ ahead: 1, yaw: facing(state.feet, target) }), () => passes > 0);
  run(3, () => ({}));
  settle();
  const up = state.feet.y > C.gallery.top - 0.05 && state.feet.z < C.gallery.front;
  check("Route 5: into the platform, out of the roof onto the gallery", up, `passes ${passes}, at ${where()}`);
  passes = 0;
  check("Route 5: then along the gallery and out at the doorway", up && toDoor(), `at ${where()}`);
}

// ---- Route 2, to the east ledge, a fling: up on the gallery (route 1), jump onto its parapet at the west end; from
// there a portal on the west walk below, its twin on the walk under the hanging rope; step off the parapet, fall into
// the first and come up out of the second fast enough to rise past the lintel, onto the ledge.
{
  reset();
  put(-2.6, C.parapet + 0.1, -7.18);
  const onParapet = state.feet.y > C.parapet - 0.05;
  const eye = state.feet.clone().add(v3(0, EYE, 0));
  const a = throwPortal(0, eye, v3(-2.6, C.walk, -5.9));
  // The twin made small (two presses of the down arrow), to fit between the pool and the lintel above.
  const b = throwPortal(1, eye, v3(5.9, C.walk, 5.6), 0.8);
  check("Route 2: standing on the gallery's parapet", onParapet, where().join(","));
  check("Route 2: floor portal on the west walk below, thrown from the parapet", a.ok, JSON.stringify(a));
  check("Route 2: its twin on the walk under the rope, thrown from the parapet", b.ok, JSON.stringify(b));
  const target = portals[0].pos.clone();
  let top = 0;
  let frame = 0;
  run(4, () => {
    top = Math.max(top, state.feet.y);
    if (passes > 0 && frame++ % 6 === 0 && process.env.TRACE) console.log("  ", where().join(","), state.vel.toArray().map((v) => v.toFixed(1)).join(","));
    // Step off the parapet; out of the walk, lean east toward the ledge.
    if (passes > 0) return state.vel.y < 3 && state.feet.x < 7.3 ? { ahead: 1, yaw: -Math.PI / 2 } : {};
    return { ahead: state.feet.y > C.parapet - 0.1 ? 0.5 : 0, yaw: facing(state.feet, target) };
  });
  settle();
  const ok = state.feet.y > C.ledge - 0.05 && state.feet.x > 7.1;
  check("Route 2: you come up out of the walk and land on the east ledge", ok, `passes ${passes}, at ${where()}`);
  passes = 0;
}

// ---- Route 3, to the shrine: from the east walk, the pale panel behind the shrine's balcony shows across the pool,
// between the west piers and over the balcony's parapet; a portal there, its twin on the panel by the way in; walk in.
{
  reset();
  put(7.4, C.walk, 4.8);
  const eye = state.feet.clone().add(v3(0, EYE, 0));
  const b = throwPortal(1, eye, v3(-C.hall.x, 7.75, 4.8));
  // Its twin, still in hand, came down to the same size; thrown low on the panel by the way in.
  put(-4.2, C.walk, 7.8);
  const eye2 = state.feet.clone().add(v3(0, EYE, 0));
  const a = throwPortal(0, eye2, v3(-5.4, 0.9, C.hall.z), portals[1].size);
  check("Route 3: portal on the wall behind the shrine, seen across the hall", b.ok, JSON.stringify(b));
  check("Route 3: its twin on the south wall by the way in", a.ok, JSON.stringify(a));
  const target = portals[0].pos.clone().setY(C.walk);
  run(4, () => ({ ahead: 1, yaw: facing(state.feet, target) }), () => passes > 0);
  if (process.env.TRACE) console.log("   out at", where().join(","), state.vel.toArray().map((v) => v.toFixed(1)).join(","));
  for (let k = 0; k < 6 && process.env.TRACE; k++) {
    run(0.1, () => ({}));
    console.log("  ", where().join(","), state.vel.toArray().map((v) => v.toFixed(1)).join(","), passes);
  }
  settle();
  const ok = state.feet.y > C.shrine.top - 0.05 && state.feet.x < C.shrine.x[1];
  check("Route 3: you stand in the shrine", ok, `at ${where()}`);
  passes = 0;
}

// ---- The tutorial, right after the power (it goes as you near it, about 3.5 m short of where it lay): throw straight
// ahead (north, under the gallery, between its piers, at the wall) and turn and throw behind (at the pale wall beside the
// door you came in by); then walk into the second and out of the first.
{
  reset();
  put(C.lure[0], C.walk, C.lure[2] + 3.4);
  const eye = state.feet.clone().add(v3(0, EYE, 0));
  const a = throwPortal(0, eye, v3(eye.x, eye.y, -20));
  // (The twin, called up after the first landed, comes at its size: index.tsx.)
  const b = throwPortal(1, eye, v3(-4.4, eye.y, C.hall.z), portals[0].size);
  check("Tutorial: the first throw, straight ahead, takes (the wall under the gallery)", a.ok, JSON.stringify(a));
  check("Tutorial: the second, behind, takes (the south wall by the door)", b.ok, JSON.stringify(b));
  const target = portals[1].pos.clone().setY(C.walk);
  if (process.env.TRACE) console.log("   passes before", passes, where());
  run(12, () => ({ ahead: 1, yaw: facing(state.feet, target) }), () => passes > 0);
  const out = where();
  settle();
  check("Tutorial: step through, walking to it", passes === 1, `passes ${passes}, came out at ${out}, now ${where()}`);
  passes = 0;
}

// ---- Playtest 2: a portal on the entry's shut slab (it passes for wall) works as one on the wall: from in front of it,
// one on the slab and one under the gallery; walk into the slab's and come out under the gallery.
{
  reset();
  put(0, C.walk, 6.8);
  const eye = state.feet.clone().add(v3(0, EYE, 0));
  const a = throwPortal(0, eye, v3(0, 1.6, C.hall.z));
  const b = throwPortal(1, eye, v3(-2.6, 2.0, -C.hall.z), portals[0].size);
  check("Entry slab: a portal on it and its twin under the gallery", a.ok && a.box === CISTERN_ROOM.boxes.findIndex((x) => x.tag === "entryDoor") && b.ok, JSON.stringify([a, b]));
  const target = portals[0].pos.clone().setY(C.walk);
  run(5, () => ({ ahead: 1, yaw: facing(state.feet, target) }), () => passes > 0);
  settle();
  check("Entry slab: walk into it, out under the gallery", passes === 1 && state.feet.z < -6, `passes ${passes}, at ${where()}`);
  passes = 0;
}

// ---- The power's portal: full size (1.6), flat on the floor where CISTERN.lure is, as index.tsx lays it (along x).
{
  reset();
  const [lx, ly, lz] = C.lure;
  const hit = raycast(v3(lx - 0.2, ly + 0.8, lz), v3(0, -1, 0));
  const spot = hit ? landing(hit, v3(1, 0, 0), 1.6, []) : null;
  check("The power's portal lies flat at full size on clear floor at CISTERN.lure", !!spot && spot.size > 1.59 && Math.abs(spot.pos.y - ly) < 0.05 && Math.hypot(spot.pos.x - lx, spot.pos.z - lz) < 0.3, JSON.stringify(spot && { pos: spot.pos.toArray().map((q) => +q.toFixed(2)), size: spot.size }));
}

// ---- The side chamber (round 3): on foot from the hall through the arch, down into the pool, up onto the island by the
// altar; its walls and water take no portal; its pool is the only water.
{
  reset();
  const S = C.side;
  put(C.hall.x - 1.6, C.walk, -0.5);
  const toArch = v3(S.pool.x[0] - 0.6, 0, -0.5);
  run(6, () => ({ ahead: 1, yaw: facing(state.feet, toArch) }), () => state.feet.x > toArch.x - 0.2);
  settle();
  check("Side chamber: walk in from the hall through the arch", state.feet.x > S.arch.x[1] && Math.abs(state.feet.y - C.walk) < 0.05, `at ${where()}`);
  const altarSide = v3(S.island[0] + 0.3, 0, S.centre[1]);
  run(8, () => ({ ahead: 1, yaw: facing(state.feet, altarSide) }), () => state.feet.x > altarSide.x - 0.1 && state.feet.y > C.walk - 0.05);
  settle();
  check("Side chamber: down the step into the pool, up onto the island by the altar", state.feet.x > S.island[0] - 0.1 && Math.abs(state.feet.y - C.walk) < 0.05, `at ${where()}`);
  check("Side chamber: its pool is water (inPool), the hall's floor is not", inPool(S.pool.x[0] + 0.5, S.centre[1] + 1.5) && !inPool(0, -1.8) && !inPool(0, 6), "");
  put(S.pool.x[0] - 0.8, C.walk, S.centre[1] - 2.2);
  const eye = state.feet.clone().add(v3(0, EYE, 0));
  const wall = throwPortal(0, eye, v3(S.centre[0] + S.inradius, 2.2, S.centre[1] - 3.4));
  const water = throwPortal(0, eye, v3(S.pool.x[0] + 1.0, 0, S.centre[1] - 1.6));
  check("Side chamber: its walls and its water refuse a portal", !wall.ok && !water.ok, JSON.stringify([wall, water]));
  reset();
}

// ---- The walls round both doorways, with the door loop's edgeless pair hung beyond them (as doorLoop.ts places
// portals 2 and 3: 0.6 m out, facing in, sized to cover the opening): the pair never refuses a portal on a wall.
{
  reset();
  [C.exit, C.entry].forEach((d, k) => {
    const p = portals[2 + k];
    const out = v3(d.normal[0], 0, d.normal[2]).normalize();
    p.pos.set(d.pos[0], d.pos[1] + d.height / 2, d.pos[2]).addScaledVector(out, 0.6);
    p.normal.copy(out).negate();
    p.size = p.sizeGoal = Math.sqrt(((d.width / 2 / HALF.x) ** 2 + (d.height / 2 / HALF.y) ** 2) / 0.55);
    p.quat.setFromUnitVectors(v3(0, 0, 1), p.normal);
    p.right.set(0, 1, 0).cross(p.normal).normalize();
    p.scale = 1;
    p.seamless = true;
    p.state = "locked";
  });
  // Standing in the top doorway's mouth at a slow frame rate (the game clamps a frame to 1/20 s): the floor holds.
  {
    put(C.exit.pos[0], C.exit.pos[1], C.exit.pos[2] - 0.15);
    for (let t = 0; t < 1.5; t += 1 / 20) step(1 / 20, 0, 0, false);
    const y = state.feet.y;
    check("Top doorway: its floor holds you at 20 fps (beside the door pair)", Math.abs(y - C.exit.pos[1]) < 0.01, JSON.stringify(where()));
  }
  const g = C.gallery.top;
  for (const [name, feet, at] of [
    ["north wall west of the door", [4.2, g, -9.4], [5.2, 6.0, -C.hall.z]],
    ["north wall east of the door", [10.2, g, -9.4], [10.4, 6.0, -C.hall.z]],
    ["north wall over the door", [6.4, g, -9.0], [7.8, 9.2, -C.hall.z]],
    ["south wall beside the entry", [-5.6, C.walk, 7.0], [-5.6, 2.5, C.hall.z]],
    ["south wall over the entry", [0, C.walk, 6.0], [0, 6.5, C.hall.z]]
  ] as [string, number[], number[]][]) {
    const eye = v3(feet[0], feet[1] + EYE, feet[2]);
    const r = throwPortal(0, eye, v3(at[0], at[1], at[2]));
    check(`With the door loop's pair in place: ${name} takes a portal`, r.ok, JSON.stringify(r));
    portals[0].state = "off";
  }
  for (const k of [2, 3]) { portals[k].state = "off"; portals[k].seamless = false; }
  reset();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
