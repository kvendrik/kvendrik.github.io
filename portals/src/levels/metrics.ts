// The studio's measures (LEVELS.md "The studio"), without React or a renderer so the tests run them: the movement
// overlays (the jump arcs, how high a step and a jump reach, the fling out of a portal from a drop), from the game's own
// walking (simBody.ts, the numbers in movement.ts); the ruler's words; the budget.
import { CISTERN_ROOM, room } from "../29-portal/world";
import { isKit } from "../ours/kits";
import type { LevelFile, V3 } from "../ours/level";
import { DT, GRAVITY, JUMP, makeBody, RUN, WALK } from "./simBody";

const r2 = (v: number) => Math.round(v * 100) / 100;
// How high the feet rise in a jump (m): a ledge up to this is jumped onto.
export const JUMP_UP = (JUMP * JUMP) / (2 * GRAVITY);
export type Arc = { pts: V3[]; land: V3 | null; dist: number };
// One arc: from `from` (feet), facing `yaw`, `speed` along the ground, `up` the jump's speed (or none: a fling out of a
// wall portal), holding ahead (`ahead`: the keys the player would hold). Until it lands, or 4 s.
export function arcFrom(from: V3, yaw: number, speed: number, up: number, ahead: number, run: boolean): Arc {
  const b = makeBody({ tracing: false });
  const prev = room.current;
  room.current = CISTERN_ROOM;
  b.state.feet.set(from[0], from[1], from[2]);
  b.state.yaw = yaw;
  b.state.vel.set(-Math.sin(yaw) * speed, up, -Math.cos(yaw) * speed);
  b.state.grounded = false;
  const pts: V3[] = [[...from] as V3];
  let land: V3 | null = null;
  for (let t = 0, i = 0; t < 4; t += DT, i++) {
    b.step(DT, ahead, 0, run, false);
    if (i % 2 === 0) pts.push([b.state.feet.x, b.state.feet.y, b.state.feet.z]);
    if (b.state.grounded && t > 0.05) {
      land = [b.state.feet.x, b.state.feet.y, b.state.feet.z];
      pts.push(land);
      break;
    }
    if (b.state.feet.y < from[1] - 30) break;
  }
  room.current = prev;
  const dist = land ? Math.hypot(land[0] - from[0], land[2] - from[2]) : 0;
  return { pts, land, dist };
}
// A fall of `h` metres into a floor portal comes out of a wall one at √(2gh) (at least 2.2 m/s: index.tsx).
export const flingSpeed = (h: number) => Math.max(2.2, Math.sqrt(2 * GRAVITY * h));
// A run-jump on the flat (simBody's walking, no wall in the way): how far one goes.
let flat: { walk: number; run: number } | null = null;
export function flatJumps() {
  if (flat) return flat;
  // (in the air, on nothing: the time up and down again is 2·JUMP/g; the speed held is the walk's or the run's)
  const t = (2 * JUMP) / GRAVITY;
  flat = { walk: r2(WALK * t), run: r2(RUN * t) };
  return flat;
}
export function rulerText(ru: { a: [number, number]; b: [number, number] }) {
  const d = Math.hypot(ru.b[0] - ru.a[0], ru.b[1] - ru.a[1]);
  const j = flatJumps();
  return `${d.toFixed(2)} m · ${(d / j.run).toFixed(1)} run-jumps · ${(d / j.walk).toFixed(1)} walk-jumps`;
}

// What the level costs against what the game can carry. The limits are the cistern's own numbers with room to spare
// (RESEARCH.md: about 70 draw calls, 620k triangles); draw calls are estimated (the room's boxes are drawn merged by
// kind, a prop is a mesh or two, a lamp's light in the puddles a pass). A bar goes amber past 80 %, red past the limit.
export const BUDGET = { boxes: 700, draws: 90, lamps: 8, props: 40 };
export function budgetOf(l: LevelFile, boxes: number) {
  const props = l.pieces.filter((p) => p.kit === "prop").length;
  const lamps = l.room.lamps.length + ((l.room as { sconces?: unknown[] }).sconces?.length ?? 0);
  const kinds = new Set(CISTERN_ROOM.boxes.map((b) => b.kind)).size;
  const kits = new Set(l.pieces.filter(isKit).map((p) => p.kit)).size;
  // the post stack, the sky, the hands, the portals, the sun's shafts and motes (about 18), the room's merged kinds and
  // its kits' own meshes, a prop's mesh or two, a lamp's pass
  const draws = Math.round(18 + kinds * 1.5 + kits * 1.5 + props * 1.2 + lamps * 0.5);
  return { boxes, draws, lamps, props };
}
