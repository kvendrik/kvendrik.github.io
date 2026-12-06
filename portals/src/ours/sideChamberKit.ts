// The side chamber as a special piece with parameters (levels, LEVELS.md): the octagonal altar room off the cistern's
// east wall, still its own code (its boxes here, its look in sideChamber.ts), but placed and sized by its piece in the
// level file: where its middle is, how wide and tall, its vault's courses, the altar's height, its oculus, the arch
// through the hall's wall. `sideLayout` is world.ts's SIDE made from those (the same steps, so the shipped parameters
// give the same numbers to the last bit), and `sideChamberBoxes` world.ts's sideChamber() made from a layout (its frozen
// copy stays in world.ts, the reference test/level.ts checks this against).
import * as THREE from "three/webgpu";
import type { Box, Kind } from "../29-portal/world";
import type { LevelFile, SpecialPiece } from "./level";
import { pierced } from "./kits";

export type SideParams = {
  centre: [number, number];
  inradius: number;
  wallTop: number;
  courses: number;
  course: number;
  altarTop: number;
  hole: number;
  walk: number;
  roof: number;
  arch: { from: number; z: [number, number]; y: [number, number]; spring: number; lintel: number };
  stela: number;
};
export const SIDE_DEFAULT: SideParams = {
  centre: [17.1, -0.5],
  inradius: 4.9,
  wallTop: 4.6,
  courses: 6,
  course: 0.5,
  altarTop: 1.45,
  hole: 1.0,
  walk: 0.7,
  roof: 10.5,
  arch: { from: 11, z: [-1.5, 0.5], y: [0.7, 3.4], spring: 2.4, lintel: 0.3 },
  stela: 2.6
};
export const sideParams = (p: SpecialPiece | undefined): SideParams => {
  const q = (p?.params ?? {}) as Partial<SideParams>;
  return { ...SIDE_DEFAULT, ...q, arch: { ...SIDE_DEFAULT.arch, ...(q.arch ?? {}) } };
};
// The sun's slope (x and z per metre of height), from the level's sun as written: the crown's oculus sits up-sun of
// the altar.
export const sunSlope = (level: LevelFile): [number, number] => {
  const d = level.room.sun.dir;
  return [d[0] / d[1], d[2] / d[1]];
};

// world.ts SIDE, from parameters.
export function sideLayout(P: SideParams, sun: [number, number]) {
  const inradius = P.inradius;
  const centre: [number, number] = [P.centre[0], P.centre[1]];
  const wallTop = P.wallTop;
  const courses = P.courses;
  const course = P.course;
  const crown = wallTop + courses * course;
  const altarTop = P.altarTop;
  const lean: [number, number] = [sun[0] * (crown - altarTop), sun[1] * (crown - altarTop)];
  const top: [number, number] = [centre[0] + lean[0], centre[1] + lean[1]];
  const hole = P.hole;
  return {
    centre,
    inradius,
    wallTop,
    courses,
    course,
    crown,
    oculus: [top[0] - hole, top[0] + hole, top[1] - hole, top[1] + hole] as [number, number, number, number],
    oculusCentre: top,
    oculusRadius: hole,
    lean,
    pool: { x: [centre[0] - 2.7, centre[0] + 2.7] as [number, number], z: [centre[1] - 2.7, centre[1] + 2.7] as [number, number] },
    island: [centre[0] - 1.1, centre[0] + 1.1, centre[1] - 1.1, centre[1] + 1.1] as [number, number, number, number],
    altar: [centre[0], altarTop, centre[1]] as [number, number, number],
    arch: { x: [P.arch.from, centre[0] - inradius] as [number, number], z: [P.arch.z[0], P.arch.z[1]] as [number, number], y: [P.arch.y[0], P.arch.y[1]] as [number, number], spring: P.arch.spring, lintel: P.arch.lintel },
    stela: { x: [centre[0] + inradius - 0.9, centre[0] + inradius - 0.55] as [number, number], z: [centre[1] - 0.55, centre[1] + 0.55] as [number, number], height: P.stela }
  };
}
export type SideLayout = ReturnType<typeof sideLayout>;

const T = 0.6;
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, kind: Kind = "block"): Box => ({
  min: new THREE.Vector3(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)),
  max: new THREE.Vector3(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)),
  kind
});

// world.ts sideChamber(), from a layout: the side chamber's solid parts. None takes a portal.
export function sideChamberBoxes(list: Box[], S: SideLayout, W: number, roof: number) {
  const [cx, cz] = S.centre;
  const R = S.inradius;
  const hallX = S.arch.x[0];
  const add = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, kind: Kind = "hidden") => {
    const b = box(x0, y0, z0, x1, y1, z1, kind);
    b.refuse = true;
    list.push(b);
    return b;
  };
  const [ax0, ax1] = S.arch.x;
  const [az0, az1] = S.arch.z;
  add(ax0, -T, az0, ax1, W, az1, "floor");
  add(ax0, W, az0, ax1, S.arch.spring, az0 + 0.04, "accent");
  add(ax0, W, az1 - 0.04, ax1, S.arch.spring, az1, "accent");
  const steps = 4;
  const rise = (S.arch.y[1] - S.arch.spring) / steps;
  const inset = (az1 - az0 - 0.4) / 2 / steps;
  for (let i = 0; i < steps; i++) {
    const y0 = S.arch.spring + i * rise;
    add(ax0, y0, az0, ax1, y0 + rise, az0 + inset * (i + 1), "accent");
    add(ax0, y0, az1 - inset * (i + 1), ax1, y0 + rise, az1, "accent");
  }
  const shy = ax1 - 0.02;
  add(ax0, S.arch.y[1], az0, ax1, S.arch.y[1] + S.arch.lintel, az1, "accent");
  add(ax0, S.arch.y[1] + S.arch.lintel, az0, hallX + T, roof, az1, "block");
  add(hallX + T, S.arch.y[1] + S.arch.lintel, az0, shy, S.wallTop, az1, "block");
  add(ax0 - 0.07, W, az0 - 0.32, ax0, S.arch.y[1], az0, "accent");
  add(ax0 - 0.07, W, az1, ax0, S.arch.y[1], az1 + 0.32, "accent");
  add(ax0 - 0.07, S.arch.y[1], az0 - 0.32, ax0, S.arch.y[1] + 0.32, az1 + 0.32, "accent");
  add(hallX + T, 0, az0 - T, shy, S.wallTop, az0, "block");
  add(hallX + T, 0, az1, shy, S.wallTop, az1 + T, "block");
  const pool: [number, number, number, number] = [S.pool.x[0], S.pool.x[1], S.pool.z[0], S.pool.z[1]];
  list.push(...pierced(cx - R, cx + R, cz - R, cz + R, -T, W, [pool], "hidden").map((b) => ((b.refuse = true), b)));
  add(S.pool.x[0], -T, S.pool.z[0], S.pool.x[1], 0, S.pool.z[1], "floor");
  add(cx - R - T, 0, cz - R, cx - R, S.wallTop, az0);
  add(cx - R - T, 0, az1, cx - R, S.wallTop, cz + R);
  add(cx + R, 0, cz - R - T, cx + R + T, S.wallTop, cz + R + T);
  add(cx - R - T, 0, cz - R - T, cx + R, S.wallTop, cz - R);
  add(cx - R - T, 0, cz + R, cx + R, S.wallTop, cz + R + T);
  const half = R * Math.tan(Math.PI / 8);
  const n = 6;
  for (const [sx, sz] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1]
  ]) {
    for (let i = 0; i < n; i++) {
      const xa = half + ((R - half) * i) / n;
      const xb = half + ((R - half) * (i + 1)) / n;
      const za = R + half - (xa + xb) / 2;
      const [x0, x1] = [cx + sx * xa, cx + sx * R].sort((p, q) => p - q);
      const [z0, z1] = [cz + sz * za, cz + sz * R].sort((p, q) => p - q);
      add(x0, 0, z0, x1, S.wallTop, z1);
    }
  }
  const [ix0, ix1, iz0, iz1] = S.island;
  add(ix0, -T, iz0, ix1, W, iz1, "accent");
  add(ix0 - 0.45, 0, cz - 0.5, ix0, 0.35, cz + 0.5, "accent");
  add(S.pool.x[0], 0, cz - 0.8, S.pool.x[0] + 0.45, 0.35, cz + 0.8, "accent");
  add(cx - 0.65, W, cz - 0.4, cx + 0.65, S.altar[1], cz + 0.4);
  add(S.stela.x[0], W, S.stela.z[0], S.stela.x[1], W + S.stela.height, S.stela.z[1]);
}
// The special's code (world.ts LEVEL_SPECIALS): its boxes from its piece and the level's sun.
export function sideChamberSpecial(list: Box[], piece: SpecialPiece, level: LevelFile) {
  const P = sideParams(piece);
  sideChamberBoxes(list, sideLayout(P, sunSlope(level)), P.walk, P.roof);
}
