// Recorded runs as checks (Levels M2, LEVELS.md "Checks, stages and the gate"): a level's `checks` are runs that must
// still play. A run is recorded during Play on the Levels page (checksUi.tsx: the start, the path, every portal shot)
// and saved with "Save as check" against the level's play revision; the route harness (test/routes.ts, tools/solve.ts,
// the page) replays each one in the game's walking (simBody.ts), following the path, jumping where it jumped and
// throwing each portal from where the body is toward where it landed. A new level needs no hand-written routes.
//
// Kinds:
//   run   a path from a start to a goal (the exit doorway, or a volume); `expect: "miss"` turns it round: the goal
//         must NOT be reached (the Gym's just-impossible gaps).
//   throw a portal thrown from an eye toward a point: it must land (at least `minSize`) or be refused.
//
// The play revision (`playRev`) is a hash of only what play depends on: the boxes (where they are and which faces take a
// portal), the start, the room's inside and the exit. A change of light, look or sound keeps it, so a level can go on
// to Look and Light without its run going stale; a moved box makes a new revision, and its runs are "on an older
// revision" until replayed and saved again.
//
// Pure: no DOM, no React, no renderer.
import * as THREE from "three/webgpu";
import { LEVEL_SPECIALS, room, type Room } from "../29-portal/world";
import { boxesOf, type LevelFile } from "../ours/level";
import { revOf } from "./changes";
import { EYE, facing, makeBody, type V3 } from "./simBody";

export const JUMPED = 1, THROUGH = 2, RAN = 4, AIR = 8, COAST = 16;
export type RunShot = { t: number; index: number; eye: V3; at: V3; size: number; pos?: V3 };
export type CheckRun = {
  id: string;
  kind: "run";
  name: string;
  rev: string;
  by: "play" | "agent";
  made?: string;
  note?: string;
  start: { feet: V3; yaw: number };
  // flat [t, x, y, z, flags, …], about every 0.15 s and at each event; flags: JUMPED, THROUGH (the first sample after
  // going through a portal), RAN, AIR, COAST (no keys held on the way to this point: an agent's check of a fling
  // that lets go in the air; a recorded run never sets it)
  path: number[];
  shots: RunShot[];
  // went through portal `index` at `t`; a portal let go at `t`
  through?: { t: number; index: number }[];
  gone?: { t: number; index: number }[];
  goal: "exit" | { min: V3; max: V3 };
  expect?: "reach" | "miss";
  secs: number;
};
export type CheckThrow = { id: string; kind: "throw"; name: string; rev: string; by: "play" | "agent"; note?: string; eye: V3; at: V3; size: number; expect: "lands" | "refused"; minSize?: number; maxSize?: number };
export type LevelCheck = CheckRun | CheckThrow;
export type CheckResult = { id: string; name: string; kind: string; by: string; ok: boolean; current: boolean; detail: string; secs?: number; trace?: { walk: V3[][]; throws: { index: number; from: V3; at: V3; ok: boolean; pos?: V3; normal?: V3; size?: number }[] } };

export const checksOf = (l: LevelFile) => ((l as { checks?: LevelCheck[] }).checks ?? []) as LevelCheck[];

// ---- the exit: the link's `top` (a doorway spot or a stair piece's params), else spots.exit
export type Door = { pos: V3; normal: V3; width: number; height?: number };
export function exitDoorOf(level: LevelFile): Door | null {
  const spots = (level.spots ?? {}) as Record<string, unknown>;
  const link = (level.links ?? []).find((l) => typeof (l as { top?: unknown }).top === "string") as { top?: string } | undefined;
  const name = link?.top ?? "exit";
  const d = spots[name] as Door | undefined;
  if (d && Array.isArray(d.pos)) return d;
  const p = level.pieces.find((q) => q.id === name) as { params?: Door } | undefined;
  return p?.params && Array.isArray(p.params.pos) ? p.params : null;
}
// feet just through the doorway (past its line by `past`, within its width, at its floor)
export function pastDoor(d: Door, x: number, y: number, z: number, past = 0.15) {
  const L = Math.hypot(d.normal[0], d.normal[2]) || 1;
  const ux = d.normal[0] / L, uz = d.normal[2] / L;
  const dx = x - d.pos[0], dz = z - d.pos[2];
  const along = dx * ux + dz * uz;
  return along > past && along < 3 && Math.abs(-dx * uz + dz * ux) < d.width / 2 && Math.abs(y - d.pos[1]) < 0.6;
}

// ---- the play revision: what a run depends on. Each box's place, its kind (where portals go, what is solid: world.ts,
// kits.ts) and its own refuse and faces; the start, the inside and the exit door. A lamp or a colour keeps it.
export function playRev(level: LevelFile): string {
  let lines: string[] = [];
  try {
    lines = boxesOf(level, LEVEL_SPECIALS).boxes.map((b) => {
      const f = (b as { faces?: Record<string, string> }).faces;
      return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, b.refuse ? 1 : 0, f ? JSON.stringify(f) : "", b.floorAt ?? "", b.seeThrough ? 1 : 0, b.tag ?? "", b.kind].join(",");
    });
  } catch {
    lines = ["(does not build)"];
  }
  return revOf(lines.join("\n") + "|" + JSON.stringify(level.room.start) + JSON.stringify(level.room.inside) + JSON.stringify(exitDoorOf(level)));
}

// ---- replaying
const P = (c: CheckRun, k: number) => ({ t: c.path[k * 5], x: c.path[k * 5 + 1], y: c.path[k * 5 + 2], z: c.path[k * 5 + 3], f: c.path[k * 5 + 4] });
const r3 = (v: THREE.Vector3): V3 => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)];

export function replay(level: LevelFile, R: Room, c: LevelCheck): CheckResult {
  const was = room.current;
  room.current = R;
  try {
    return c.kind === "throw" ? replayThrow(level, c) : replayRun(level, R, c);
  } finally {
    room.current = was;
  }
}
export function replayAll(level: LevelFile, R: Room) {
  return checksOf(level).map((c) => replay(level, R, c));
}

function base(level: LevelFile, c: LevelCheck) {
  return { id: c.id, name: c.name, kind: c.kind, by: c.by, current: c.rev === playRev(level) };
}

function replayThrow(level: LevelFile, c: CheckThrow): CheckResult {
  const B = makeBody({ tracing: true });
  const r = B.throwPortal(0, new THREE.Vector3(...c.eye), new THREE.Vector3(...c.at), c.size);
  const size = r.size ?? 0;
  let ok = c.expect === "lands" ? r.ok && size >= (c.minSize ?? 0) - 1e-3 && size <= (c.maxSize ?? Infinity) + 1e-3 : !r.ok;
  const detail = r.ok ? `landed, size ${size.toFixed(2)}${r.pos ? " at " + r.pos.join(",") : ""}` : r.why ?? "refused";
  ok = !!ok;
  return { ...base(level, c), ok, detail, trace: { walk: [], throws: B.tr.throws } };
}

function replayRun(level: LevelFile, R: Room, c: CheckRun): CheckResult {
  const B = makeBody({ tracing: true, count: 8 });
  const S = B.state;
  const n = Math.floor(c.path.length / 5);
  const door = c.goal === "exit" ? exitDoorOf(level) : null;
  const vol = c.goal === "exit" ? null : c.goal;
  const atGoal = () =>
    door ? pastDoor(door, S.feet.x, S.feet.y, S.feet.z) : !!vol && S.feet.x >= vol.min[0] && S.feet.x <= vol.max[0] && S.feet.y >= vol.min[1] - 0.05 && S.feet.y <= vol.max[1] && S.feet.z >= vol.min[2] && S.feet.z <= vol.max[2];
  const expect = c.expect ?? "reach";
  const out = (ok: boolean, detail: string, secs?: number): CheckResult => ({ ...base(level, c), ok: expect === "miss" ? !ok && !detail.startsWith("bad") : ok, detail: expect === "miss" ? (ok ? `reached the goal it must miss: ${detail}` : `missed, as it must (${detail})`) : detail, secs, trace: { walk: B.tr.walk.filter((s) => s.length > 1), throws: B.tr.throws } });
  if (!door && !vol) return out(false, "bad check: no goal (the level names no exit)");
  // events by the sample they follow
  const at = (t: number) => {
    let k = 0;
    while (k + 1 < n && P(c, k + 1).t <= t + 1e-6) k++;
    return k;
  };
  const shotsAt = new Map<number, RunShot[]>();
  for (const s of c.shots) {
    const k = at(s.t);
    shotsAt.set(k, [...(shotsAt.get(k) ?? []), s]);
  }
  const goneAt = new Map<number, number[]>();
  for (const g of c.gone ?? []) {
    const k = at(g.t);
    goneAt.set(k, [...(goneAt.get(k) ?? []), g.index]);
  }
  const throughAt = new Map<number, number>();
  for (const g of c.through ?? []) throughAt.set(at(g.t) + 1, g.index);

  S.feet.set(...c.start.feet);
  S.vel.set(0, 0, 0);
  S.yaw = c.start.yaw;
  B.newSeg();
  B.run(0.5, () => ({}));
  let reached = atGoal();
  let clock = 0;
  const DT = 1 / 60;
  const fire = (k: number) => {
    for (const i of goneAt.get(k) ?? []) B.portals[i] && (B.portals[i].state = "off");
    for (const s of shotsAt.get(k) ?? []) {
      if (!B.portals[s.index]) return `a shot with portal ${s.index}`;
      const eye = S.feet.clone();
      eye.y += EYE;
      const r = B.throwPortal(s.index, eye, new THREE.Vector3(...s.at), s.size);
      if (!r.ok) return `the throw at ${s.t.toFixed(1)} s from ${r3(eye)} was ${r.why ?? "refused"}`;
      if (s.pos && r.pos && Math.hypot(r.pos[0] - s.pos[0], r.pos[1] - s.pos[1], r.pos[2] - s.pos[2]) > 0.6) return `the throw at ${s.t.toFixed(1)} s landed at ${r.pos.join(",")}, not ${s.pos.join(",")}`;
    }
    return "";
  };
  {
    const bad = fire(0);
    if (bad) return out(false, bad, clock);
  }
  const limit = c.secs * 2 + 10;
  for (let k = 1; k < n && !reached; k++) {
    const p = P(c, k), q = P(c, k - 1);
    const dtRec = Math.max(0.05, p.t - q.t);
    let seg = 0;
    const via = throughAt.get(k);
    const passes0 = B.passes;
    let jumpNow = (q.f & JUMPED) !== 0;
    for (;;) {
      const dx = p.x - S.feet.x, dz = p.z - S.feet.z;
      const flat = Math.hypot(dx, dz);
      let yaw = facing(S.feet, { x: p.x, z: p.z });
      let ahead = flat > 0.05 && !(p.f & COAST) ? 1 : 0;
      if (via !== undefined && B.passes === passes0) {
        // into the portal it went through: at its middle (a floor one: over it, then drop)
        const portal = B.portals[via];
        if (portal && portal.state === "locked") {
          yaw = facing(S.feet, portal.pos);
          const off = Math.hypot(portal.pos.x - S.feet.x, portal.pos.z - S.feet.z);
          ahead = Math.abs(portal.normal.y) > 0.5 && off < 0.25 ? 0 : 1;
        }
      }
      S.yaw = yaw;
      B.step(DT, ahead, 0, (p.f & RAN) !== 0 || (q.f & RAN) !== 0, jumpNow);
      if (jumpNow && S.vel.y > 0) jumpNow = false;
      B.note();
      clock += DT;
      seg += DT;
      if (atGoal()) {
        reached = true;
        break;
      }
      if (S.feet.y < R.inside.min.y - 4) return out(false, `fell out of the room at ${clock.toFixed(1)} s`, clock);
      if (clock > limit) return out(false, `out of time at ${r3(S.feet)}`, clock);
      if (via !== undefined) {
        if (B.passes > passes0) break;
        if (seg > dtRec + 3) return out(false, `never went through portal ${via} (at ${r3(S.feet)}, ${clock.toFixed(1)} s)`, clock);
        continue;
      }
      const passed = (p.x - q.x) * dx + (p.z - q.z) * dz < 0 && Math.hypot(p.x - q.x, p.z - q.z) > 0.05;
      const air = !S.grounded;
      // (a take-off point is met within a frame's run: a jump's reach turns on where it is pressed; others within 40 cm)
      if (flat < ((p.f & JUMPED) !== 0 ? 0.06 : 0.4) || passed || (air && seg >= dtRec)) break;
      if (seg > dtRec + 3) return out(false, `stuck at ${r3(S.feet)} on the way to ${[p.x, p.y, p.z].map((v) => +v.toFixed(2))} (${clock.toFixed(1)} s)`, clock);
    }
    if (reached) break;
    const bad = fire(k);
    if (bad) return out(false, bad, clock);
  }
  // the last stretch: on toward the last point a little longer
  if (!reached && n) {
    const p = P(c, n - 1);
    B.run(2, () => ({ ahead: Math.hypot(p.x - S.feet.x, p.z - S.feet.z) > 0.2 && !(p.f & COAST) ? 1 : 0, run: (p.f & RAN) !== 0, yaw: facing(S.feet, { x: p.x, z: p.z }) }), () => (reached = atGoal()));
  }
  if (!reached) {
    B.settle();
    reached = atGoal();
  }
  return out(reached, reached ? `reached the ${door ? "exit" : "goal"} in ${clock.toFixed(1)} s` : `ended at ${r3(S.feet)} short of the ${door ? "exit" : "goal"}`, clock);
}
