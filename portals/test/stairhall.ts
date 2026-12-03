// The stair hall's puzzle, checked headless: the game's own walking (copied from src/29-portal/index.tsx: the same
// constants, the same axis-by-axis collision with stepping up, the same crossing of a portal's face) run in the cistern,
// with portals thrown by the game's own raycast and landing() from where a player would stand, aiming where they would.
// Build: npx esbuild test/routes.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/routes.cjs
import * as THREE from "three/webgpu";
import { STAIRHALL, STAIRHALL_ROOM, raycast, room } from "../src/29-portal/world";
import { onDisc, stairDoor, stepStairDoor, throughDoor } from "../src/29-portal/stairhall";
import { extent, HALF, landing, local, makePortal, partnerOf, through, within, type Portal } from "../src/29-portal/portal";

room.current = STAIRHALL_ROOM;
const S = STAIRHALL;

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
  if (!hit || !spot) return { ok: false, why: hit ? `refused (box ${hit.box}, ${STAIRHALL_ROOM.boxes[hit.box].kind})` : "no hit" };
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
  return { ok: true, box: hit.box, kind: STAIRHALL_ROOM.boxes[hit.box].kind, pos: p.pos.toArray().map((v) => +v.toFixed(2)), size: +p.size.toFixed(2), normal: p.normal.toArray().map((v) => +v.toFixed(2)) };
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
const passing = (box: number) => {
  const b = room.current.boxes[box];
  for (const p of portals) {
    if (p.state !== "locked" || partner(p).state !== "locked") continue;
    body.copy(state.feet).y += HEIGHT / 2;
    local(p, body, inPortal);
    if (inPortal.z > 1.2 || inPortal.z < -0.6) continue;
    if (!overOpening(p, inPortal)) continue;
    if (p.box === box) return true;
    if (Math.abs(p.normal.y) < 0.5 && inPortal.z < 0.9 && b.max.y > state.feet.y + 0.02) return true;
  }
  return false;
};
const moveAxis = (axis: 0 | 1 | 2, delta: number) => {
  if (delta === 0) return;
  state.feet.setComponent(axis, state.feet.getComponent(axis) + delta);
  const lo = [state.feet.x - RADIUS, state.feet.y, state.feet.z - RADIUS];
  const hi = [state.feet.x + RADIUS, state.feet.y + HEIGHT, state.feet.z + RADIUS];
  const boxes = room.current.boxes;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (hi[0] <= b.min.x || lo[0] >= b.max.x || hi[1] <= b.min.y || lo[1] >= b.max.y || hi[2] <= b.min.z || lo[2] >= b.max.z) continue;
    if (passing(i)) continue;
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
    stepStairDoor(DT, state.feet, state.grounded);
    if (until?.()) return t;
  }
  return seconds;
}
const settle = () => run(1.5, () => ({}));
const reset = () => portals.forEach((p) => (p.state = "off"));
const resetDoor = () => Object.assign(stairDoor, { open: false, lift: 0, timer: 0, onDisc: false });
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

// ---- Out of reach: the landing (4.4 m) from everything below it, by running jumps in 16 directions.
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
  const onLanding = (p: THREE.Vector3) => p.z < S.landing.front && p.y > S.landing.top - 0.05;
  const rubbleTop = [v3(7.6, 0, -2.6), v3(6.6, 0, -2.0), v3(8.6, 0, -3.4), v3(7.0, 0, -3.4)];
  const r1 = reachable(2.3, rubbleTop, S.landing.top, onLanding);
  check("Landing out of reach from the rubble's top (2.3 m)", !r1, r1);
  const head = [v3(5.4, 0, 4.1), v3(4.8, 0, 3.6)];
  const r2 = reachable(2.0, head, S.landing.top, onLanding);
  check("Landing out of reach from the head's crown (2.0 m)", !r2, r2);
}

// ---- Only the pale stone takes a portal.
{
  const eye = v3(S.disc.x, S.walk + EYE, S.disc.z);
  const wall = throwPortal(0, eye, v3(-3.0, 3, 6));
  check("The dark ashlar refuses a portal", !wall.ok, JSON.stringify(wall));
  const floor = throwPortal(0, eye, v3(-2.0, 0.7, -0.2));
  check("The floor refuses a portal", !floor.ok, JSON.stringify(floor));
  reset();
}

// ---- The puzzle: from the disc, a portal on the pale slab and one on the panel by the door (through the balustrade's
// posts); stand on the disc (the door opens), step off into the slab's portal, out on the landing, and through the door.
{
  reset();
  put(S.disc.x, S.walk, S.disc.z);
  const eye = state.feet.clone().add(v3(0, EYE, 0));
  const a = throwPortal(0, eye, v3(-5.0, 2.15, 0.7));
  const b = throwPortal(1, eye, v3(-0.4, 6.0, -7.95));
  check("Portal A on the pale slab, from the disc", a.ok && a.kind === "accent", JSON.stringify(a));
  check("Portal B on the panel by the door, from the disc, through the balustrade", b.ok && b.kind === "accent", JSON.stringify(b));
  run(1.5, () => ({}));
  check("Standing on the disc opens the door", stairDoor.open && stairDoor.lift > 0.95, JSON.stringify({ open: stairDoor.open, lift: stairDoor.lift }));
  const t0 = stairDoor.clock;
  let off = -1;
  let through = -1;
  let passed = -1;
  run(12, () => {
    if (off < 0 && !stairDoor.onDisc) off = stairDoor.clock;
    if (through < 0 && passes > 0) through = stairDoor.clock;
    if (passed < 0 && throughDoor(state.feet)) passed = stairDoor.clock;
    if (passes === 0) return { ahead: 1, yaw: Math.PI / 2 };
    // out on the landing: east along it past the panel, then in at the door
    const tx = state.feet.x < 2.9 ? 3.2 : 3.7;
    const tz = state.feet.x < 2.9 ? -7.2 : -9.5;
    return { ahead: 1, yaw: facing(state.feet, v3(tx, 0, tz)) };
  }, () => passed >= 0);
  const closedFirst = stairDoor.events.some(([t, e]) => e === "door-closed" && t > t0);
  check("Off the disc, through the portals, through the door before it shuts", passed >= 0 && !closedFirst, JSON.stringify({ offDisc: +(off - t0).toFixed(2), throughPortal: +(through - off).toFixed(2), atDoor: +(passed - off).toFixed(2), spare: +(5 - (passed - off)).toFixed(2), feet: where() }));
  passes = 0;
}

// ---- Too slow: the same, but stopping on the landing; the door shuts in front of you.
{
  reset();
  resetDoor();
  put(S.disc.x, S.walk, S.disc.z);
  const eye = state.feet.clone().add(v3(0, EYE, 0));
  throwPortal(0, eye, v3(-5.0, 2.15, 0.7));
  throwPortal(1, eye, v3(-0.4, 6.0, -7.95));
  run(1.5, () => ({}));
  run(4, () => (passes === 0 ? { ahead: 1, yaw: Math.PI / 2 } : {}), () => passes > 0);
  run(6, () => ({}));
  const shut = !stairDoor.open && stairDoor.lift < 0.05;
  put(3.7, S.landing.top, -7.2);
  run(3, () => ({ ahead: 1, yaw: 0 }));
  check("Dawdle on the landing and the door shuts, and holds", shut && !throughDoor(state.feet), JSON.stringify({ shut, feet: where() }));
  passes = 0;
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
