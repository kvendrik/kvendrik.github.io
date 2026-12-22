// The reachability solver (Levels M2, LEVELS.md "The solver"): can the player get from the level's start to its exit,
// and how? Run over the level's boxes, the only thing collision and portals read, moving by the game's own walking
// (simBody.ts: index.tsx's numbers and collision) and throwing by the game's own raycast and landing().
//
// 1. Cells. Every place a body can stand: on a grid (25 cm) over the room, at each column the tops of the boxes under the
//    body's footprint with room for its height above. Walk edges join neighbours within a step (STEP) up or down; a
//    neighbour lower than that is a drop (one way). Cells joined by walking are a region (a component).
// 2. Jumps. Pairs of edge cells in different regions within a running jump's reach (the reach is measured once, by the
//    body jumping in an empty room) are tried with the body itself: run up, jump (or run off), and see where it lands.
// 3. Portals. Every face that takes a portal is sampled (1 m apart; landing() fits the portal as the game would) and
//    seen from a region if a ray from an eye in it (EYE over a cell) hits that face there. The way in sets the speed:
//    walking or running into a wall portal, stepping onto a floor one, or falling into a floor one from a ledge (the
//    fling, its speed from the drop). The body comes out of the exit portal at that speed (at least 2.2 m/s, the game's)
//    and the sim says where it lands, steering in the air toward what is near. A portal move costs one pair (two shots).
// 4. A breadth-first search over regions, walks and jumps free and portal moves one pair each, from the start's region:
//    the exit reachable or not, the fewest portal pairs and the route, the regions it never reaches (unreachable) and
//    those it reaches but from which the exit can't be reached (soft-locks).
//
// What it doesn't see (the game has them; LEVELS.md lists them): crouching, wading's slow going, the funnel at a wall
// portal, the door loop's pair, reusing a portal already placed (each move is counted as a fresh pair), a portal moving
// you sideways as it maps your speed (only the speed into it is kept). So it errs both ways a little: the recorded runs
// (checks.ts) are the proof that a level plays; this says where to look.
//
// Pure: no DOM, no React, no renderer. The Levels page runs it in a worker (solver.worker.ts), tools/solve.ts on the
// command line, test/solver.ts in the tests.
import * as THREE from "three/webgpu";
import { LEVEL_SPECIALS, room, type Box, type Hit, type Room } from "../29-portal/world";
import { HALF, landing, refusesFace } from "../29-portal/portal";
import { clearAtExit } from "../29-portal/movement";
import { boxesOf, type LevelFile } from "../ours/level";
import { exitDoorOf, pastDoor } from "./checks";
import { EYE, facing, GRAVITY, HEIGHT, JUMP, makeBody, RADIUS, RUN, START_SIZE, STEP, WALK, type Body, type V3 } from "./simBody";

export const SOLVER_VERSION = 1;
// `probes`: places to ask about (an agent's "what can I reach from here?"): every portal move from the region each stands
// in is worked out in full, and listed in the result's `probes`.
export type SolveOpts = { level: LevelFile; room: Room; cell?: number; log?: (s: string) => void; probes?: { name: string; at: V3 }[] };
export type RegionInfo = { id: number; cells: number; y: number; at: V3; min: V3; max: V3; piece: string; outside: boolean };
export type RouteLeg =
  | { kind: "walk"; path: V3[] }
  | { kind: "drop" | "jump"; from: V3; to: V3; path?: V3[] }
  | { kind: "portal"; eye: V3; exit: { pos: V3; normal: V3; size: number; piece: string }; enter: { pos: V3; normal: V3; size: number; piece: string; by: string; eye: V3 }; speed: number; to: V3; path: V3[] };
export type PortalMove = { from: string; to: string; exitPiece: string; exitFace: string; by: string; speed: number; exit: V3; land: V3; fromRegion: number; toRegion: number };
export type SolveResult = {
  version: number;
  ms: number;
  stats: { cells: number; regions: number; spots: number; sims: number; rays: number; pushes?: number; phases: Record<string, number> };
  start: V3 | null;
  exit: { found: boolean; at: V3 | null; reachable: boolean; pairs: number | null; shots: number | null; zeroPortal: boolean };
  route: RouteLeg[];
  // cells as flat [x, z, y] triples (for the overlays), and the regions they make up
  unreachable: number[];
  softlock: number[];
  regions: { unreachable: RegionInfo[]; softlock: RegionInfo[]; outside: number; specks: number };
  // the portal moves found out of every region the player can reach (for reading against the intended routes)
  moves: PortalMove[];
  warnings: string[];
  cell: number;
  probes: { name: string; region: string | null; free: string[]; moves: PortalMove[] }[];
};

const r3 = (x: number, y: number, z: number): V3 => [+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)];
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function solve(o: SolveOpts): SolveResult {
  const was = room.current;
  room.current = o.room;
  try {
    return run(o);
  } finally {
    room.current = was;
  }
}

function run(o: SolveOpts): SolveResult {
  const t0 = now();
  const phases: Record<string, number> = {};
  let tp = t0;
  const phase = (name: string) => {
    const t = now();
    phases[name] = Math.round((t - tp) * 10) / 10;
    tp = t;
  };
  const log = o.log ?? (() => undefined);
  const R = o.room;
  const boxes = R.boxes;
  const nb = boxes.length;
  const G = o.cell ?? 0.25;
  const inside = R.inside;
  const warnings: string[] = [];
  const stats = { cells: 0, regions: 0, spots: 0, sims: 0, rays: 0, phases } as SolveResult["stats"];
  let pushNote = "";

  // ---- the boxes on a grid in x, z (1 m), for the body's broadphase and the rays
  const BG = 1;
  let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
  for (const b of boxes) {
    bx0 = Math.min(bx0, b.min.x);
    bz0 = Math.min(bz0, b.min.z);
    bx1 = Math.max(bx1, b.max.x);
    bz1 = Math.max(bz1, b.max.z);
  }
  bx0 = Math.floor(bx0) - 1;
  bz0 = Math.floor(bz0) - 1;
  const bnx = Math.ceil(bx1 - bx0) + 2;
  const bnz = Math.ceil(bz1 - bz0) + 2;
  const bcell: number[][] = Array.from({ length: bnx * bnz }, () => []);
  const bi = (x: number) => Math.max(0, Math.min(bnx - 1, Math.floor((x - bx0) / BG)));
  const bj = (z: number) => Math.max(0, Math.min(bnz - 1, Math.floor((z - bz0) / BG)));
  for (let i = 0; i < nb; i++) {
    const b = boxes[i];
    for (let a = bi(b.min.x); a <= bi(b.max.x); a++) for (let c = bj(b.min.z); c <= bj(b.max.z); c++) bcell[a * bnz + c].push(i);
  }
  const stamp = new Int32Array(nb);
  let stampN = 0;
  const found: number[] = [];
  // boxes whose footprint may overlap [x0, x1] × [z0, z1], ascending
  const boxesNear = (x0: number, z0: number, x1: number, z1: number) => {
    stampN++;
    found.length = 0;
    for (let a = bi(x0); a <= bi(x1); a++)
      for (let c = bj(z0); c <= bj(z1); c++) {
        const l = bcell[a * bnz + c];
        for (let k = 0; k < l.length; k++) {
          const i = l[k];
          if (stamp[i] === stampN) continue;
          stamp[i] = stampN;
          found.push(i);
        }
      }
    found.sort((p, q) => p - q);
    return found;
  };
  // (the body asks every move; the answer for the same grid cells is kept)
  const nearMemo = new Map<number, number[]>();
  const near = (lo: number[], hi: number[]) => {
    const a0 = bi(lo[0]), a1 = bi(hi[0]), c0 = bj(lo[2]), c1 = bj(hi[2]);
    const key = ((a0 * bnz + c0) * 4 + (a1 - a0)) * 4 + (c1 - c0);
    let l = nearMemo.get(key);
    if (!l) nearMemo.set(key, (l = boxesNear(lo[0], lo[2], hi[0], hi[2]).slice()));
    return l;
  };

  // ---- rays: world.ts raycast()'s slab test, with the grid to skip boxes far from the ray (the same first hit)
  const rayStamp = new Int32Array(nb);
  let rayN = 0;
  function ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): { box: number; t: number; axis: number; sign: number } | null {
    stats.rays++;
    rayN++;
    let best = -1, bestT = Infinity, bestAxis = -1, bestSign = 0;
    // walk the x-z grid cells along the ray (DDA)
    let ci = bi(ox), cj = bj(oz);
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = Math.abs(dx) > 1e-12 ? BG / Math.abs(dx) : Infinity;
    const tdz = Math.abs(dz) > 1e-12 ? BG / Math.abs(dz) : Infinity;
    let tx = Math.abs(dx) > 1e-12 ? ((dx > 0 ? bx0 + (ci + 1) * BG : bx0 + ci * BG) - ox) / dx : Infinity;
    let tz = Math.abs(dz) > 1e-12 ? ((dz > 0 ? bz0 + (cj + 1) * BG : bz0 + cj * BG) - oz) / dz : Infinity;
    let tCell = 0;
    for (;;) {
      const l = bcell[ci * bnz + cj];
      for (let k = 0; k < l.length; k++) {
        const i = l[k];
        if (rayStamp[i] === rayN) continue;
        rayStamp[i] = rayN;
        const b = boxes[i];
        if (b.seeThrough) continue;
        let nearT = -Infinity, farT = Infinity, axisHit = -1, sign = 0;
        let miss = false;
        for (let a = 0; a < 3; a++) {
          const oo = a === 0 ? ox : a === 1 ? oy : oz;
          const d = a === 0 ? dx : a === 1 ? dy : dz;
          const lo = a === 0 ? b.min.x : a === 1 ? b.min.y : b.min.z;
          const hi = a === 0 ? b.max.x : a === 1 ? b.max.y : b.max.z;
          if (Math.abs(d) < 1e-9) {
            if (oo < lo || oo > hi) {
              miss = true;
              break;
            }
            continue;
          }
          let t0 = (lo - oo) / d;
          let t1 = (hi - oo) / d;
          let s = -1;
          if (t0 > t1) {
            const q = t0;
            t0 = t1;
            t1 = q;
            s = 1;
          }
          if (t0 > nearT) {
            nearT = t0;
            axisHit = a;
            sign = s;
          }
          farT = Math.min(farT, t1);
        }
        if (miss || nearT > farT || nearT < 0 || axisHit < 0) continue;
        if (nearT < bestT || (nearT === bestT && i < best)) {
          best = i;
          bestT = nearT;
          bestAxis = axisHit;
          bestSign = sign;
        }
      }
      const tNext = Math.min(tx, tz);
      if (bestT <= tNext + 1e-9 || tNext === Infinity) break;
      tCell = tNext;
      if (tx < tz) {
        ci += sx;
        tx += tdx;
        if (ci < 0 || ci >= bnx) break;
      } else {
        cj += sz;
        tz += tdz;
        if (cj < 0 || cj >= bnz) break;
      }
    }
    void tCell;
    return best < 0 ? null : { box: best, t: bestT, axis: bestAxis, sign: bestSign };
  }

  // ---- 1. cells: where a body can stand
  const x0 = Math.floor((inside.min.x - 3) / G) * G, x1 = inside.max.x + 3;
  const z0 = Math.floor((inside.min.z - 3) / G) * G, z1 = inside.max.z + 3;
  const nx = Math.ceil((x1 - x0) / G) + 1;
  const nz = Math.ceil((z1 - z0) / G) + 1;
  const colCells: number[][] = Array.from({ length: nx * nz }, () => []);
  const cx: number[] = [], cy: number[] = [], cz: number[] = [], ccol: number[] = [], cgap: number[] = [], csup: number[] = [];
  const iv: [number, number, number][] = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = x0 + i * G, z = z0 + j * G;
      iv.length = 0;
      for (const k of boxesNear(x - RADIUS, z - RADIUS, x + RADIUS, z + RADIUS)) {
        const b = boxes[k];
        if (x + RADIUS <= b.min.x || x - RADIUS >= b.max.x || z + RADIUS <= b.min.z || z - RADIUS >= b.max.z) continue;
        iv.push([b.min.y, b.max.y, k]);
      }
      if (!iv.length) continue;
      iv.sort((p, q) => p[0] - q[0]);
      // merge into solid runs; the top of each run with a body's height free over it is a place to stand
      let lo = iv[0][0], hi = iv[0][1], top = iv[0][2];
      const runs: [number, number, number][] = [];
      for (let k = 1; k < iv.length; k++) {
        if (iv[k][0] <= hi + 1e-6) {
          if (iv[k][1] > hi) {
            hi = iv[k][1];
            top = iv[k][2];
          }
        } else {
          runs.push([lo, hi, top]);
          lo = iv[k][0];
          hi = iv[k][1];
          top = iv[k][2];
        }
      }
      runs.push([lo, hi, top]);
      for (let k = 0; k < runs.length; k++) {
        const y = runs[k][1];
        const gap = k + 1 < runs.length ? runs[k + 1][0] : Infinity;
        if (gap - y < HEIGHT + 2e-4) continue;
        if (y > inside.max.y - HEIGHT || y < inside.min.y - 1) continue;
        const id = cx.length;
        cx.push(x);
        cy.push(y);
        cz.push(z);
        ccol.push(i * nz + j);
        cgap.push(gap);
        csup.push(runs[k][2]);
        colCells[i * nz + j].push(id);
      }
    }
  const NC = cx.length;
  stats.cells = NC;
  const colOf = (x: number, z: number) => {
    const i = Math.round((x - x0) / G), j = Math.round((z - z0) / G);
    return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : i * nz + j;
  };
  // the cell a body stands on at (x, y, z): its column's (or a neighbour's) place at that height
  const cellAt = (x: number, y: number, z: number, tol = 0.12, ring = 1): number => {
    const i = Math.round((x - x0) / G), j = Math.round((z - z0) / G);
    let best = -1, bd = Infinity;
    for (let a = i - ring; a <= i + ring; a++)
      for (let c = j - ring; c <= j + ring; c++) {
        if (a < 0 || c < 0 || a >= nx || c >= nz) continue;
        for (const id of colCells[a * nz + c]) {
          if (Math.abs(cy[id] - y) > tol) continue;
          const d = (cx[id] - x) ** 2 + (cz[id] - z) ** 2 + (cy[id] - y) ** 2;
          if (d < bd) {
            bd = d;
            best = id;
          }
        }
      }
    // (standing where no cell is, on an edge or a narrow top: the nearest place within a step)
    if (best < 0 && ring === 1 && tol < STEP) return cellAt(x, y, z, STEP + 0.05, 2);
    // (or the highest place under it, within half a metre: where it steps down to)
    if (best < 0 && ring === 2) {
      for (let a = i - 2; a <= i + 2; a++)
        for (let c = j - 2; c <= j + 2; c++) {
          if (a < 0 || c < 0 || a >= nx || c >= nz) continue;
          for (const id of colCells[a * nz + c]) if (cy[id] <= y + 0.05 && (best < 0 || cy[id] > cy[best])) best = id;
        }
    }
    return best;
  };
  const outsideCell = (id: number) => cx[id] < inside.min.x || cx[id] > inside.max.x || cz[id] < inside.min.z || cz[id] > inside.max.z;
  phase("cells");

  // ---- walk edges, regions (union-find) and drops
  const parent = new Int32Array(NC).map((_, i) => i);
  const find = (a: number): number => {
    while (parent[a] !== a) a = parent[a] = parent[parent[a]];
    return a;
  };
  const drops: [number, number][] = [];
  const edgeDirs: number[][] = Array.from({ length: NC }, () => []);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  for (let id = 0; id < NC; id++) {
    const col = ccol[id];
    const i = Math.floor(col / nz), j = col % nz;
    for (let d = 0; d < 8; d++) {
      const a = i + DIRS[d][0], c = j + DIRS[d][1];
      if (a < 0 || c < 0 || a >= nx || c >= nz) {
        edgeDirs[id].push(d);
        continue;
      }
      let walked = false;
      let dropTo = -1;
      for (const o2 of colCells[a * nz + c]) {
        const dy = cy[o2] - cy[id];
        if (Math.abs(dy) <= STEP + 1e-3) {
          const hiY = Math.max(cy[o2], cy[id]);
          const lower = cy[o2] < cy[id] ? o2 : id;
          if (cgap[lower] >= hiY + HEIGHT) {
            walked = true;
            if (o2 > id) {
              const ra = find(id), rb = find(o2);
              if (ra !== rb) parent[ra] = rb;
            }
          }
        } else if (dy < 0 && cgap[o2] >= cy[id] + HEIGHT) dropTo = dropTo < 0 || cy[o2] > cy[dropTo] ? o2 : dropTo;
      }
      if (!walked) {
        edgeDirs[id].push(d);
        if (dropTo >= 0 && d < 4) drops.push([id, dropTo]);
      }
    }
  }
  const compOf = new Int32Array(NC);
  const roots = new Map<number, number>();
  for (let id = 0; id < NC; id++) {
    const r = find(id);
    if (!roots.has(r)) roots.set(r, roots.size);
    compOf[id] = roots.get(r)!;
  }
  const NR = roots.size;
  stats.regions = NR;
  const regionCells: number[][] = Array.from({ length: NR }, () => []);
  for (let id = 0; id < NC; id++) regionCells[compOf[id]].push(id);
  // region edges, free (walks between regions are drops and jumps): to -> [from cell, to cell, kind]
  const edges0: Map<number, { a: number; b: number; kind: "drop" | "jump" }>[] = Array.from({ length: NR }, () => new Map());
  const addEdge0 = (a: number, b: number, kind: "drop" | "jump") => {
    const X = compOf[a], Y = compOf[b];
    if (X === Y || edges0[X].has(Y)) return false;
    edges0[X].set(Y, { a, b, kind });
    return true;
  };
  for (const [a, b] of drops) addEdge0(a, b, "drop");
  phase("walks");

  // ---- the body
  const body: Body = makeBody({ tracing: false, near });
  body.useRaycast((from, dir) => {
    const h = ray(from.x, from.y, from.z, dir.x, dir.y, dir.z);
    if (!h) return null;
    const normal = new THREE.Vector3();
    normal.setComponent(h.axis, h.sign);
    return { point: from.clone().addScaledVector(dir, h.t), normal, distance: h.t, box: h.box } as Hit;
  });
  const S = body.state;
  const reachable0 = (X: number) => {
    const seen = new Set([X]);
    const q = [X];
    while (q.length) {
      const Y = q.pop()!;
      for (const Z of edges0[Y].keys()) if (!seen.has(Z)) seen.add(Z), q.push(Z);
    }
    return seen;
  };

  // ---- 2. jumps: the reach of a running jump, measured once by the body in an empty room
  const reachUp: { d: number; h: number }[] = [];
  {
    const flat: Box = { min: new THREE.Vector3(-60, -1, -5), max: new THREE.Vector3(0, 0, 5), kind: "floor" };
    const was = room.current;
    room.current = { ...R, boxes: [flat], inside: { min: new THREE.Vector3(-100, -100, -100), max: new THREE.Vector3(100, 100, 100) } };
    const b = makeBody({ tracing: false });
    b.state.feet.set(-30, 1e-4, 0);
    b.state.grounded = true;
    let x0j = 0, jumped = false;
    for (let t = 0; t < 8; t += 1 / 60) {
      const go = b.state.feet.x > -RADIUS - 0.05;
      b.state.yaw = -Math.PI / 2;
      b.step(1 / 60, 1, 0, true, go && !jumped);
      if (go && !jumped && b.state.vel.y > 0) {
        jumped = true;
        x0j = b.state.feet.x;
      }
      if (jumped) reachUp.push({ d: b.state.feet.x - x0j, h: b.state.feet.y });
      if (b.state.feet.y < -12) break;
    }
    room.current = was;
  }
  const apex = Math.max(...reachUp.map((p) => p.h));
  // the farthest a running jump carries the body over something `dh` higher (stepping up the last STEP)
  // (as a table, 5 cm a row, from 12 m down to the top of the arc)
  const reachTable: number[] = [];
  for (let k = 0; -12 + k * 0.05 <= apex + STEP + 0.05; k++) {
    const dh = -12 + k * 0.05;
    let d = -Infinity;
    for (const p of reachUp) if (p.h >= dh - STEP) d = Math.max(d, p.d);
    reachTable.push(d);
  }
  const reachFor = (dh: number) => (dh < -12 ? reachTable[0] : reachTable[Math.min(reachTable.length - 1, Math.floor((dh + 12) / 0.05))] ?? -Infinity);
  const MAX_REACH = reachFor(-12);
  // how far the body carries itself sideways in the air in t seconds, from still, pressing on (the game's weak grip in
  // the air), measured the same way
  const airReach: number[] = [];
  {
    const was = room.current;
    room.current = { ...R, boxes: [], inside: { min: new THREE.Vector3(-1e3, -1e3, -1e3), max: new THREE.Vector3(1e3, 1e3, 1e3) } };
    const b = makeBody({ tracing: false });
    b.state.feet.set(0, 0, 0);
    b.state.yaw = 0;
    for (let k = 0; k < 4 * 60; k++) {
      b.step(1 / 60, 1, 0, true);
      b.state.vel.y = 0;
      airReach.push(-b.state.feet.z);
    }
    room.current = was;
  }
  const airAt = (t: number) => airReach[Math.max(0, Math.min(airReach.length - 1, Math.round(t * 60)))];

  // boundary cells, every other one (50 cm), bucketed by 2 m
  const boundary: number[] = [];
  for (let id = 0; id < NC; id++) {
    if (!edgeDirs[id].length) continue;
    const col = ccol[id];
    const i = Math.floor(col / nz), j = col % nz;
    if ((i + j) % 2) continue;
    boundary.push(id);
  }
  const JB = 2;
  const jbuckets = new Map<number, number[]>();
  const jk = (x: number, z: number) => (Math.floor(x / JB) + 512) * 4096 + Math.floor(z / JB) + 512;
  // (the targets are every edge cell: with only every other one, the cell straight across an edge is never a target and
  // every pair goes at it slantwise)
  for (let id = 0; id < NC; id++) {
    if (!edgeDirs[id].length) continue;
    const k = jk(cx[id], cz[id]);
    let l = jbuckets.get(k);
    if (!l) jbuckets.set(k, (l = []));
    l.push(id);
  }
  // the best few candidate pairs for each pair of regions: how far inside the reach the target is
  const cands = new Map<string, { a: number; b: number; m: number }[]>();
  const span = Math.ceil(Math.min(MAX_REACH + 1, 9) / JB);
  for (const a of boundary) {
    const X = compOf[a];
    const ka = Math.floor(cx[a] / JB), kb = Math.floor(cz[a] / JB);
    for (let p = ka - span; p <= ka + span; p++)
      for (let q = kb - span; q <= kb + span; q++) {
        const l = jbuckets.get((p + 512) * 4096 + q + 512);
        if (!l) continue;
        for (const b of l) {
          const Y = compOf[b];
          if (Y === X) continue;
          const dh = cy[b] - cy[a];
          if (dh > apex + STEP) continue;
          const d = Math.hypot(cx[b] - cx[a], cz[b] - cz[a]);
          const m = reachFor(dh) + 2 * RADIUS + 0.3 - d;
          if (m < 0) continue;
          const key = X + ">" + Y;
          let c = cands.get(key);
          if (!c) cands.set(key, (c = []));
          // (spread out: a candidate within a metre of a kept one replaces it only if better, so a corner's many
          // near-equal pairs don't crowd out the rest of the edge)
          const near1 = c.findIndex((e) => Math.abs(cx[e.a] - cx[a]) + Math.abs(cz[e.a] - cz[a]) < 1);
          if (near1 >= 0) {
            if (m > c[near1].m) c[near1] = { a, b, m };
          } else if (c.length < 4) c.push({ a, b, m });
          else {
            let w = 0;
            for (let k = 1; k < 4; k++) if (c[k].m < c[w].m) w = k;
            if (m > c[w].m) c[w] = { a, b, m };
          }
        }
      }
  }
  // a run-up behind cell a, away from b, over cells of a's region (up to 2 m)
  const runUp = (a: number, ux: number, uz: number) => {
    let back = 0;
    for (let s = G; s <= 2 + 1e-6; s += G) {
      const c = cellAt(cx[a] - ux * s, cy[a], cz[a] - uz * s, STEP);
      if (c < 0 || compOf[c] !== compOf[a]) break;
      back = s;
    }
    return back;
  };
  // The body goes for b from a and lands somewhere: "stand" jumps where it stands and walks at b; "run" runs up from
  // behind a (up to 2 m) and jumps at a; "early" jumps 60 cm before a; "off" runs off the edge without a jump. It keeps
  // pressing on until it is 30 cm past b (over the top, not just touching it), then lets go (in the air it keeps its speed, as in the game).
  type Mode = "stand" | "run" | "early" | "off";
  const tryJump = (a: number, b: number, mode: Mode) => {
    stats.sims++;
    (stats as unknown as Record<string, number>).sim_jump = ((stats as unknown as Record<string, number>).sim_jump ?? 0) + 1;
    body.reset();
    const dx = cx[b] - cx[a], dz = cz[b] - cz[a];
    const L = Math.hypot(dx, dz) || 1;
    const ux = dx / L, uz = dz / L;
    const back = mode === "stand" ? 0 : runUp(a, ux, uz);
    const early = mode === "early" ? 0.6 : 0;
    S.feet.set(cx[a] - ux * back, cy[a] + 1e-4, cz[a] - uz * back);
    S.vel.set(0, 0, 0);
    S.grounded = true;
    S.yaw = facing({ x: 0, z: 0 }, { x: ux, z: uz });
    let air = false, jumped = mode === "off";
    const was = S.feet.clone();
    for (let t = 0; t < 4; t += 1 / 60) {
      const along = (S.feet.x - cx[a]) * ux + (S.feet.z - cz[a]) * uz;
      const jump = !jumped && along >= -early - 1e-3;
      const on = along < L + 0.3;
      was.copy(S.feet);
      body.step(1 / 60, on ? 1 : 0, 0, mode !== "stand", jump);
      if (was.distanceTo(S.feet) > 1) return -1;
      if (jump && S.vel.y > 0) jumped = true;
      if (!S.grounded) air = true;
      else if (air) break;
      if (S.feet.y < inside.min.y - 4) return -1;
    }
    for (let t = 0; t < 0.5; t += 1 / 60) body.step(1 / 60, 0, 0, false);
    return cellAt(S.feet.x, S.feet.y, S.feet.z);
  };
  {
    const pairs = [...cands.entries()].sort((p, q) => Math.max(...q[1].map((c) => c.m)) - Math.max(...p[1].map((c) => c.m)));
    for (const [, list] of pairs) {
      const X = compOf[list[0].a], Y = compOf[list[0].b];
      if (reachable0(X).has(Y)) continue;
      list.sort((p, q) => q.m - p.m);
      for (const c of list.slice(0, 2)) {
        const up = cy[c.b] > cy[c.a] + STEP;
        for (const mode of (up ? ["stand", "run", "early"] : ["run", "off"]) as Mode[]) {
          const land = tryJump(c.a, c.b, mode);
          if (land >= 0 && compOf[land] !== X) {
            addEdge0(c.a, land, "jump");
            log(`jump (${mode}) from ${cx[c.a]},${cy[c.a]},${cz[c.a]} to ${cx[land]},${cy[land]},${cz[land]}`);
          }
          if (land >= 0 && compOf[land] === Y) break;
        }
        if (reachable0(X).has(Y)) break;
      }
    }
  }
  phase("jumps");

  // ---- 3. portals: the spots on faces that take one
  type Spot = { id: number; box: number; n: THREE.Vector3; pos: THREE.Vector3; quat: THREE.Quaternion; size: number; type: "wall" | "floor" | "ceil"; region: number; enter: number };
  const spots: Spot[] = [];
  const SP = 1;
  const pointSolid = (x: number, y: number, z: number) => {
    for (const k of boxesNear(x, z, x, z)) {
      const b = boxes[k];
      if (x > b.min.x && x < b.max.x && y > b.min.y && y < b.max.y && z > b.min.z && z < b.max.z) return true;
    }
    return false;
  };
  for (let i = 0; i < nb; i++) {
    const b = boxes[i];
    if (b.seeThrough) continue;
    for (let a = 0; a < 3; a++)
      for (const sg of [-1, 1]) {
        const n = new THREE.Vector3();
        n.setComponent(a, sg);
        if (refusesFace(b, n)) continue;
        const plane = sg > 0 ? b.max.getComponent(a) : b.min.getComponent(a);
        if (plane < inside.min.getComponent(a) - 1e-6 || plane > inside.max.getComponent(a) + 1e-6) continue;
        const [u, v] = a === 0 ? [1, 2] : a === 1 ? [0, 2] : [0, 1];
        const lo = b.min.clone().max(inside.min), hi = b.max.clone().min(inside.max);
        const lu = hi.getComponent(u) - lo.getComponent(u), lv = hi.getComponent(v) - lo.getComponent(v);
        if (lu < 0.3 || lv < 0.3) continue;
        const nu = Math.max(1, Math.round(lu / SP)), nv = Math.max(1, Math.round(lv / SP));
        const mine: Spot[] = [];
        for (let p = 0; p < nu; p++)
          for (let q = 0; q < nv; q++) {
            const P = new THREE.Vector3();
            P.setComponent(a, plane);
            P.setComponent(u, lo.getComponent(u) + ((p + 0.5) * lu) / nu);
            P.setComponent(v, lo.getComponent(v) + ((q + 0.5) * lv) / nv);
            if (pointSolid(P.x + n.x * 0.02, P.y + n.y * 0.02, P.z + n.z * 0.02)) continue;
            const hit: Hit = { point: P, normal: n.clone(), distance: 1, box: i };
            let spot: ReturnType<typeof landing> = null;
            if (a === 1) {
              for (const f of [new THREE.Vector3(0, -sg, -1).normalize(), new THREE.Vector3(1, -sg, 0).normalize()]) {
                const s2 = landing(hit, f, START_SIZE, []);
                if (s2 && (!spot || s2.size > spot.size + 1e-6)) spot = s2;
              }
            } else spot = landing(hit, n.clone().negate(), START_SIZE, []);
            if (!spot) continue;
            if (mine.some((m) => m.pos.distanceTo(spot!.pos) < 0.3)) continue;
            const type = a === 1 ? (sg > 0 ? "floor" : "ceil") : "wall";
            const s: Spot = { id: spots.length, box: i, n, pos: spot.pos, quat: spot.quat, size: spot.size, type, region: -1, enter: -1 };
            mine.push(s);
            spots.push(s);
          }
      }
  }
  stats.spots = spots.length;
  // where each is walked into from: a floor portal's own cell; a wall portal's doorstep (a cell in front, low enough
  // for the body's middle to be over its opening)
  for (const s of spots) {
    if (s.type === "floor") {
      const c = cellAt(s.pos.x, s.pos.y - 0.012, s.pos.z, 0.05);
      if (c >= 0) (s.region = compOf[c]), (s.enter = c);
    } else if (s.type === "wall") {
      const hy = HALF.y * s.size;
      const bottom = s.pos.y - hy;
      for (const dist of [RADIUS + 0.2, RADIUS + 0.45]) {
        const col = colOf(s.pos.x + s.n.x * dist, s.pos.z + s.n.z * dist);
        if (col < 0) continue;
        for (const c of colCells[col]) if (cy[c] > bottom - 1.5 && cy[c] < bottom + 2 * hy - 0.4 && cy[c] <= bottom + 0.05) (s.region = compOf[c]), (s.enter = c);
        if (s.enter >= 0) break;
      }
    }
  }
  phase("spots");

  // ---- what each region sees: eyes over its cells (about one a square metre), a ray to each spot
  const EYES = 1.5;
  const eyes: number[][] = Array.from({ length: NR }, () => []);
  {
    const seen = new Set<string>();
    for (let id = 0; id < NC; id++) {
      const k = compOf[id] + ":" + Math.floor(cx[id] / EYES) + "," + Math.floor(cz[id] / EYES);
      if (seen.has(k)) continue;
      seen.add(k);
      eyes[compOf[id]].push(id);
    }
  }
  // whether region X sees spot s: the eye (cell) that does, or -1
  const seeMemo = new Map<number, number>();
  const sees = (X: number, sid: number) => {
    const key = X * spots.length + sid;
    const got = seeMemo.get(key);
    if (got !== undefined) return got;
    const tv = now();
    const s = spots[sid];
    const axis = Math.abs(s.n.x) > 0.5 ? 0 : Math.abs(s.n.y) > 0.5 ? 1 : 2;
    let eye = -1;
    for (const e of eyes[X]) {
      const ex = cx[e], ey = cy[e] + EYE, ez = cz[e];
      const dx = s.pos.x - ex, dy = s.pos.y - ey, dz = s.pos.z - ez;
      if (dx * s.n.x + dy * s.n.y + dz * s.n.z >= -0.05) continue;
      const L = Math.hypot(dx, dy, dz);
      const h = ray(ex, ey, ez, dx / L, dy / L, dz / L);
      if (h && h.box === s.box && h.axis === axis && Math.abs(h.t - L) < 0.1) {
        eye = e;
        break;
      }
    }
    seeMemo.set(key, eye);
    phases.seeing = Math.round(((phases.seeing ?? 0) + now() - tv) * 10) / 10;
    return eye;
  };

  // ---- the ways in each region has, and their speeds: walking or running into a wall portal, stepping onto a floor
  // one, falling into a floor one from a ledge (with a jump, faster)
  // (`level`: walked in at a wall portal's foot, so out of a wall one you come out at its foot too, as the game maps your
  // height across; else at its middle)
  type Way = { spot: number; by: string; speed: number; from: number; level?: boolean };
  const ways: Way[][] = Array.from({ length: NR }, () => []);
  const MIN_OUT = 2.2;
  for (const s of spots) {
    if (s.enter < 0) continue;
    if (s.type === "wall") {
      ways[s.region].push({ spot: s.id, by: "walk into a wall portal", speed: MIN_OUT, from: s.enter, level: true });
      ways[s.region].push({ spot: s.id, by: "walk into a wall portal", speed: WALK, from: s.enter, level: true });
      ways[s.region].push({ spot: s.id, by: "run into a wall portal", speed: RUN, from: s.enter, level: true });
    } else if (s.type === "floor") ways[s.region].push({ spot: s.id, by: "step onto a floor portal", speed: MIN_OUT, from: s.enter });
  }
  {
    // falls: a drop whose landing is over a floor spot's opening
    const floorSpots = spots.filter((s) => s.type === "floor" && s.enter >= 0);
    for (const [a, b] of drops) {
      for (const s of floorSpots) {
        const r = HALF.x * s.size;
        if (Math.hypot(cx[b] - s.pos.x, cz[b] - s.pos.z) > r || Math.abs(cy[b] - (s.pos.y - 0.012)) > 0.05) continue;
        const h = cy[a] - cy[b];
        ways[compOf[a]].push({ spot: s.id, by: `fall ${h.toFixed(1)} m into a floor portal`, speed: Math.sqrt(2 * GRAVITY * h), from: a });
        ways[compOf[a]].push({ spot: s.id, by: `jump and fall ${h.toFixed(1)} m into a floor portal`, speed: Math.sqrt(JUMP * JUMP + 2 * GRAVITY * h), from: a });
        break;
      }
    }
  }
  // per region, its ways at each speed (to 0.5 m/s), the fastest few falls kept
  const waysAt = new Map<number, Map<string, Way>>();
  const speedsOf = (X: number) => {
    let m = waysAt.get(X);
    if (m) return m;
    m = new Map<string, Way>();
    // the slowest way out (2.2 m/s), running in (RUN) and the falls faster than that, to the metre a second
    for (const Y of reachable0(X))
      for (const w of ways[Y]) {
        const k = w.speed <= MIN_OUT + 1e-6 ? MIN_OUT : w.speed <= RUN + 0.5 ? (w.speed >= RUN - 1e-6 ? RUN : -1) : 2 * Math.floor(w.speed / 2);
        if (k > 0 && !m.has(k + (w.level ? "L" : ""))) m.set(k + (w.level ? "L" : ""), { ...w, speed: k });
      }
    waysAt.set(X, m);
    return m;
  };

  // ---- coming out: the body leaves the exit portal at `speed` along its normal; where it comes to rest
  const exitPortal = body.portals[1];
  const farPortal = body.portals[0];
  const setPortal = (p: typeof exitPortal, s: Spot) => {
    p.pos.copy(s.pos);
    p.quat.copy(s.quat);
    p.box = s.box;
    p.size = p.sizeGoal = s.size;
    p.scale = 1;
    p.state = "locked";
    p.right.set(1, 0, 0).applyQuaternion(p.quat);
    p.up.set(0, 1, 0).applyQuaternion(p.quat);
    p.normal.set(0, 0, 1).applyQuaternion(p.quat);
  };
  // A body sunk into a box beside a portal's opening (passing() lets it in) and then out of the opening's reach is put
  // out of that box along whichever axis it moved on: metres in one frame, through a wall. The game does the same (it is
  // its code); the solver doesn't count where that puts you, and notes the first one it saw.
  const pushed = (was: THREE.Vector3, s: Spot) => {
    if (was.distanceTo(S.feet) < 1) return false;
    stats.pushes = (stats.pushes ?? 0) + 1;
    if (!pushNote) pushNote = `coming out of the ${s.type} portal at ${r3(s.pos.x, s.pos.y, s.pos.z).join(",")}, the body was put out of a box from ${r3(was.x, was.y, was.z).join(",")} to ${r3(S.feet.x, S.feet.y, S.feet.z).join(",")} in one frame`;
    return true;
  };
  const comeOut = (s: Spot, speed: number, level: boolean, steer: { x: number; z: number } | null, when: number): number => {
    stats.sims++;
    body.reset();
    setPortal(exitPortal, s);
    // its twin far away: falling back in takes the body there, which counts as nothing gained
    farPortal.state = "locked";
    farPortal.pos.set(1e4, 1e4, 1e4);
    farPortal.quat.identity();
    farPortal.box = -1;
    farPortal.size = 1;
    farPortal.scale = 1;
    farPortal.right.set(1, 0, 0);
    farPortal.up.set(0, 1, 0);
    farPortal.normal.set(0, 0, 1);
    body.passes = 0;
    S.feet.copy(s.pos).addScaledVector(s.n, 0.12);
    S.feet.y = feetOut(s, level);
    if (S.feet.y < inside.min.y && Math.abs(s.n.y) < 0.5) S.feet.y = inside.min.y;
    if (Math.abs(s.n.y) < 0.5) S.feet.y = clearAtExit(S.feet, HEIGHT, s.pos, s.n, HALF.y * s.size, boxes);
    S.vel.copy(s.n).multiplyScalar(Math.max(speed, MIN_OUT));
    S.grounded = false;
    S.yaw = steer ? facing({ x: 0, z: 0 }, steer) : Math.abs(s.n.y) < 0.5 ? facing({ x: 0, z: 0 }, { x: s.n.x, z: s.n.z }) : 0;
    let air = 0;
    const was = S.feet.clone();
    for (let t = 0; t < 4; t += 1 / 60) {
      const lean = steer && S.vel.y < when * speed;
      was.copy(S.feet);
      body.step(1 / 60, lean ? 1 : 0, 0, !!lean);
      if (body.passes > 0) return -1;
      if (pushed(was, s)) return -1;
      if (!S.grounded) air++;
      else if (air > 2 || t > 0.25) break;
      if (S.feet.y < inside.min.y - 4) return -1;
    }
    for (let t = 0; t < 0.3; t += 1 / 60) {
      was.copy(S.feet);
      body.step(1 / 60, 0, 0, false);
      if (body.passes > 0) return -1;
      if (pushed(was, s)) return -1;
    }
    return cellAt(S.feet.x, S.feet.y, S.feet.z);
  };
  // Where coming out of spot s at `speed` lands, guessed cheaply: a body thrown along the portal's normal, falling, over
  // the cells (stopped by what stands in its way). The real sim runs only where the guess is somewhere new.
  // the feet coming out: a wall portal walked into at its foot puts you on the floor at the exit's foot (when it has
  // one); else the body's middle comes out at the portal's middle (index.tsx: the crossing point mapped across)
  const feetOut = (s: Spot, level: boolean) => {
    if (level && s.type === "wall" && s.enter >= 0 && Math.abs(cy[s.enter] - (s.pos.y - HALF.y * s.size)) < 0.2) return cy[s.enter] + 1e-3;
    return s.pos.y + s.n.y * 0.12 - HEIGHT / 2;
  };
  const guess = (s: Spot, speed: number, level: boolean) => {
    // (from just clear of the face: the body's middle comes out 12 cm off it, its box overlapping the wall a little)
    const off = Math.abs(s.n.y) < 0.5 ? RADIUS + 0.02 : 0;
    let x = s.pos.x + s.n.x * off, z = s.pos.z + s.n.z * off;
    let y = feetOut(s, level);
    // (on the floor or ledge in front of a wall portal, or under the roof, not in it: as comeOut, movement.ts)
    if (Math.abs(s.n.y) < 0.5) y = clearAtExit({ x: s.pos.x + s.n.x * 0.12, y, z: s.pos.z + s.n.z * 0.12 }, HEIGHT, s.pos, s.n, HALF.y * s.size, boxes);
    const v = Math.max(speed, MIN_OUT);
    let vx = s.n.x * v, vz = s.n.z * v, vy = s.n.y * v;
    const dt = 1 / 30;
    for (let t = 0; t < 4; t += dt) {
      vy -= GRAVITY * dt;
      const ny = y + vy * dt;
      let col = colOf(x + vx * dt, z + vz * dt);
      if (col < 0) return -1;
      // blocked here (no room for the body at this height)? then straight down where it was
      let fits = false;
      for (const c of colCells[col]) if (cy[c] <= Math.max(y, ny) + STEP && cgap[c] >= Math.min(y, ny) + HEIGHT - 0.05) fits = true;
      if (fits) {
        x += vx * dt;
        z += vz * dt;
      } else {
        vx = vz = 0;
        col = colOf(x, z);
        if (col < 0) return -1;
      }
      let floor = -1;
      for (const c of colCells[col]) if (cy[c] <= y + 0.01 && (floor < 0 || cy[c] > cy[floor])) floor = c;
      y = ny;
      if (floor >= 0 && y <= cy[floor]) return floor;
    }
    return -1;
  };
  const simMemo = new Map<string, number>();
  const sim = (s: Spot, speed: number, level: boolean, steer: { x: number; z: number } | null, when: number) => {
    const key = s.id + "@" + speed + (level ? "L" : "") + (steer ? `>${steer.x.toFixed(1)},${steer.z.toFixed(1)}@${when}` : "");
    let c = simMemo.get(key);
    if (c === undefined) {
      simMemo.set(key, (c = comeOut(s, speed, level, steer, when)));
      const k = "sim_" + s.type + (steer ? "_steer" : "");
      (stats as unknown as Record<string, number>)[k] = ((stats as unknown as Record<string, number>)[k] ?? 0) + 1;
    }
    return c;
  };
  // the regions not in `known` coming out of spot s at `speed` lands in (each with the cell it landed on)
  // flung up out of a floor spot: the regions higher up within the arc and an air-steer's reach (each its nearest cell)
  // each region's extent (lowest and highest top, x, z) and a cell every 50 cm of it
  const rbox: number[][] = [];
  const samples: number[][] = [];
  for (let X = 0; X < NR; X++) {
    const b = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
    const l: number[] = [];
    for (const c of regionCells[X]) {
      b[0] = Math.min(b[0], cy[c]);
      b[1] = Math.max(b[1], cy[c]);
      b[2] = Math.min(b[2], cx[c]);
      b[3] = Math.max(b[3], cx[c]);
      b[4] = Math.min(b[4], cz[c]);
      b[5] = Math.max(b[5], cz[c]);
      const col = ccol[c];
      if ((Math.floor(col / nz) % 2) + (col % nz) % 2 === 0) l.push(c);
    }
    if (!l.length) l.push(regionCells[X][0]);
    rbox.push(b);
    samples.push(l);
  }
  const targetMemo = new Map<string, [number, number][]>();
  const targetsOf = (s: Spot, speed: number) => {
    const key = s.id + "@" + speed;
    let l = targetMemo.get(key);
    if (l) return l;
    const rise = (speed * speed) / (2 * GRAVITY);
    const reach = airAt((2 * speed) / GRAVITY) + 2 * RADIUS + 0.3;
    const yb = s.pos.y;
    const best = new Map<number, [number, number]>();
    for (let R0 = 0; R0 < NR; R0++) {
      const bb = rbox[R0];
      if (bb[1] <= yb + STEP || bb[0] > yb + rise + STEP) continue;
      if (s.pos.x < bb[2] - reach || s.pos.x > bb[3] + reach || s.pos.z < bb[4] - reach || s.pos.z > bb[5] + reach) continue;
      for (const id of samples[R0]) {
        if (cy[id] <= yb + STEP || cy[id] > yb + rise + STEP) continue;
        const d = Math.hypot(cx[id] - s.pos.x, cz[id] - s.pos.z);
        if (d > reach) continue;
        // still over its height (less a step) when it gets there?
        const h = cy[id] - STEP - yb;
        const tDown = (speed + Math.sqrt(Math.max(0, speed * speed - 2 * GRAVITY * h))) / GRAVITY;
        if (d > airAt(tDown) + 2 * RADIUS + 0.3) continue;
        const was = best.get(R0);
        if (!was || d < was[1]) best.set(R0, [id, d]);
      }
    }
    l = [...best.entries()].map(([R0, [id]]) => [R0, id] as [number, number]);
    targetMemo.set(key, l);
    return l;
  };
  const guessMemo = new Map<string, number>();
  const guessed = (s: Spot, speed: number, level: boolean) => {
    const key = s.id + "@" + speed + (level ? "L" : "");
    let g = guessMemo.get(key);
    if (g === undefined) guessMemo.set(key, (g = guess(s, speed, level)));
    return g;
  };
  // worth a sim? (somewhere not in `known` is in reach)
  const promising = (s: Spot, speed: number, level: boolean, known: Set<number>) => {
    if (s.type === "floor") return targetsOf(s, speed).some(([R0]) => !known.has(R0));
    const g = guessed(s, speed, level && s.type === "wall");
    return g < 0 || !known.has(compOf[g]);
  };
  // the regions not in `known` coming out of spot s at `speed` lands in (each with the cell it landed on)
  const outcomes = (s: Spot, speed: number, level: boolean, known: Set<number>) => {
    level = level && s.type === "wall";
    const m = new Map<number, number>();
    const add = (c: number) => {
      if (c >= 0 && !known.has(compOf[c]) && !m.has(compOf[c])) m.set(compOf[c], c);
    };
    if (s.type === "floor") {
      const targets = targetsOf(s, speed).filter(([R0]) => !known.has(R0));
      if (!targets.length) return m;
      add(sim(s, speed, level, null, 0));
      for (const [R0, id] of targets) {
        if (m.has(R0)) continue;
        const dir = { x: cx[id] - s.pos.x, z: cz[id] - s.pos.z };
        for (const when of [1, 0.4]) {
          add(sim(s, speed, level, dir, when));
          if (m.has(R0)) break;
        }
      }
    } else {
      // (pressing on out of a wall portal was tried too, and found nowhere the straight fall didn't: left out)
      add(sim(s, speed, level, null, 0));
    }
    return m;
  };

  // ---- the start and the exit
  const lvl = o.level;
  const start = R.start.feet;
  let startCell = cellAt(start[0], start[1], start[2], 0.3);
  if (startCell < 0) {
    // (dropped from where it says: the floor under it)
    const col = colOf(start[0], start[2]);
    if (col >= 0) for (const c of colCells[col]) if (cy[c] <= start[1] + STEP && (startCell < 0 || cy[c] > cy[startCell])) startCell = c;
  }
  if (startCell < 0) warnings.push("The start has no floor under it.");
  const door = exitDoorOf(lvl);
  const exitCells: number[] = [];
  if (door) {
    for (let id = 0; id < NC; id++) if (pastDoor(door, cx[id], cy[id], cz[id])) exitCells.push(id);
    if (!exitCells.length) warnings.push("The exit has no floor a body can stand on just through it.");
  } else warnings.push("The level names no exit (a link's `top`, or spots.exit).");
  const exitRegions = new Set(exitCells.map((c) => compOf[c]));
  phase("setup");

  // ---- 4. the search: walks and jumps free, a portal move one pair
  type Step = { kind: "drop" | "jump"; a: number; b: number } | { kind: "portal"; X: number; spot: number; eye: number; way: Way; land: number };
  const dist = new Array<number>(NR).fill(Infinity);
  const prev: (Step & { from: number } | null)[] = new Array(NR).fill(null);
  const moves: PortalMove[] = [];
  const ownerList = ownersOf(lvl, nb);
  // a region by what most of it stands on, and its height ("gallery 4.4 m"; "#n" where two would read the same)
  const names: string[] = [];
  {
    const count = new Map<string, number>();
    for (let X = 0; X < NR; X++) {
      const tally = new Map<string, number>();
      const ys = new Map<number, number>();
      for (const c of regionCells[X]) {
        const k = pieceOf(csup[c]);
        tally.set(k, (tally.get(k) ?? 0) + 1);
        const y = +cy[c].toFixed(2);
        ys.set(y, (ys.get(y) ?? 0) + 1);
      }
      const top = (m: Map<string | number, number>) => [...m.entries()].sort((p, q) => q[1] - p[1])[0][0];
      names[X] = `${top(tally as Map<string | number, number>)} ${top(ys as Map<string | number, number>)} m`;
      count.set(names[X], (count.get(names[X]) ?? 0) + 1);
    }
    for (let X = 0; X < NR; X++) if ((count.get(names[X]) ?? 0) > 1) names[X] += " #" + X;
  }
  const regionName = (X: number) => names[X];
  function pieceOf(box: number) {
    return ownerList[box] ?? "box-" + box;
  }
  // Region X's portal moves to regions not in `skip` (nor free from X): every face it sees, at every speed its ways in
  // give. The search passes the regions it already has as near (so each region's moves are worked out only as far as
  // they matter); `full` ones (skip empty) are kept for the soft-lock pass and the list of moves.
  const portalEdges = new Map<number, Step[]>();
  const fullDone = new Set<number>();
  const edgesOf = (X: number, skip: (Z: number) => boolean, full: boolean): Step[] => {
    const l = portalEdges.get(X) ?? [];
    portalEdges.set(X, l);
    const near0 = reachable0(X);
    const known = new Set<number>(near0);
    for (let Z = 0; Z < NR; Z++) if (skip(Z)) known.add(Z);
    for (const e of l) if (e.kind === "portal") known.add(compOf[e.land]);
    const sp = speedsOf(X);
    // out of a floor portal only the fastest way in, running in and the slowest are tried (a faster fling rises higher
    // and stays up longer, so it reaches what a slower one would)
    let fastest = 0;
    for (const w of sp.values()) fastest = Math.max(fastest, w.speed);
    // and a face that keeps failing for a region is given up on (each exit piece, in 3 m bands of height, 6 failed tries)
    const tries = new Map<string, number>();
    const got = new Set<string>(l.map((e) => (e.kind === "portal" ? compOf[e.land] + ":" + pieceOf(spots[e.spot].box) : "")));
    for (const s of spots) {
      const sid = s.id;
      let eye = -2;
      for (const way of sp.values()) {
        const speed = way.speed;
        if (way.spot === sid) continue;
        if (s.type === "floor" && speed !== fastest && speed !== RUN && speed !== MIN_OUT) continue;
        if (!promising(s, speed, !!way.level, full ? near0 : known)) continue;
        const tk = pieceOf(s.box) + "@" + s.type + "@" + Math.floor(s.pos.y / 3);
        if ((tries.get(tk) ?? 0) >= 6) continue;
        if (eye === -2) eye = sees(X, sid);
        if (eye < 0) break;
        const outs = outcomes(s, speed, !!way.level, full ? near0 : known);
        if (!outs.size) tries.set(tk, (tries.get(tk) ?? 0) + 1);
        for (const [Z, land] of outs) {
          const k = Z + ":" + pieceOf(s.box);
          if (got.has(k)) continue;
          got.add(k);
          if (!full) known.add(Z);
          l.push({ kind: "portal", X, spot: sid, eye, way, land });
          moves.push({
            from: regionName(X),
            to: regionName(Z),
            exitPiece: pieceOf(s.box),
            exitFace: (s.n.x > 0.5 ? "+x" : s.n.x < -0.5 ? "-x" : s.n.y > 0.5 ? "+y" : s.n.y < -0.5 ? "-y" : s.n.z > 0.5 ? "+z" : "-z") + " " + s.type,
            by: way.by,
            speed: +speed.toFixed(1),
            exit: r3(s.pos.x, s.pos.y, s.pos.z),
            land: r3(cx[land], cy[land], cz[land]),
            fromRegion: X,
            toRegion: Z
          });
        }
      }
    }
    if (full) fullDone.add(X);
    return l;
  };
  if (startCell >= 0) {
    const s0 = compOf[startCell];
    dist[s0] = 0;
    const dq: number[] = [s0];
    let head = 0;
    // 0-1 search: a deque as two lists (this layer, the next)
    let next: number[] = [];
    let layer = 0;
    const done = new Uint8Array(NR);
    for (;;) {
      while (head < dq.length) {
        const X = dq[head++];
        if (done[X]) continue;
        done[X] = 1;
        for (const [Y, e] of edges0[X]) {
          if (dist[Y] > layer) {
            dist[Y] = layer;
            prev[Y] = { ...e, from: X };
            dq.push(Y);
          }
        }
        for (const e of edgesOf(X, (Z) => dist[Z] <= layer + 1, X === s0)) {
          if (e.kind !== "portal") continue;
          const Y = compOf[e.land];
          if (dist[Y] > layer + 1) {
            dist[Y] = layer + 1;
            prev[Y] = { ...e, from: X };
            next.push(Y);
          }
        }
      }
      if (!next.length) break;
      layer++;
      dq.length = 0;
      head = 0;
      for (const Y of next) if (!done[Y] && dist[Y] === layer) dq.push(Y);
      next = [];
    }
  }
  phase("search");

  // ---- the answers
  const reached = (X: number) => dist[X] < Infinity;
  let bestExit = -1;
  for (const X of exitRegions) if (reached(X) && (bestExit < 0 || dist[X] < dist[bestExit])) bestExit = X;
  const pairs = bestExit >= 0 ? dist[bestExit] : null;
  // soft-locks: reached, but no way on to the exit (walks, jumps, portals: the edges found from every reached region)
  const canExit = new Uint8Array(NR);
  const proveExits = () => {
    canExit.fill(0);
    const back: number[][] = Array.from({ length: NR }, () => []);
    for (let X = 0; X < NR; X++) {
      if (!reached(X)) continue;
      for (const Y of edges0[X].keys()) back[Y].push(X);
      for (const e of portalEdges.get(X) ?? []) if (e.kind === "portal") back[compOf[e.land]].push(X);
    }
    const q = [...exitRegions].filter(reached);
    for (const X of q) canExit[X] = 1;
    while (q.length) {
      const Y = q.pop()!;
      for (const X of back[Y]) if (!canExit[X]) (canExit[X] = 1), q.push(X);
    }
  };
  if (bestExit >= 0) {
    // the search only looked for moves that got somewhere sooner; a region not yet shown to lead to the exit has all
    // its moves worked out (each once), until nothing changes
    for (let round = 0; round < NR; round++) {
      proveExits();
      let more = false;
      for (let X = 0; X < NR; X++)
        if (reached(X) && !canExit[X] && !fullDone.has(X)) {
          edgesOf(X, () => false, true);
          more = true;
        }
      if (!more) break;
    }
  }
  phase("soft-locks");
  const info = (X: number): RegionInfo => {
    const l = regionCells[X];
    let mnx = Infinity, mnz = Infinity, mxx = -Infinity, mxz = -Infinity, sy = 0;
    for (const c of l) {
      mnx = Math.min(mnx, cx[c]);
      mxx = Math.max(mxx, cx[c]);
      mnz = Math.min(mnz, cz[c]);
      mxz = Math.max(mxz, cz[c]);
      sy += cy[c];
    }
    const c = l[Math.floor(l.length / 2)];
    return { id: X, cells: l.length, y: +(sy / l.length).toFixed(2), at: r3(cx[c], cy[c], cz[c]), min: r3(mnx, 0, mnz), max: r3(mxx, 0, mxz), piece: names[X], outside: l.every(outsideCell) };
  };
  const unreachable: number[] = [], softlock: number[] = [];
  const uR: RegionInfo[] = [], sR: RegionInfo[] = [];
  let outside = 0, specks = 0;
  // (a speck: under 0.25 m² for the body's middle to stand on, a corner of a plinth or the like, too small to claim
  // either way: a jump at it lands beside it as often as on it)
  const SPECK = Math.ceil(0.25 / (G * G));
  for (let X = 0; X < NR; X++) {
    const inf = reached(X) && (bestExit < 0 || canExit[X]) ? null : info(X);
    if (!inf) continue;
    if (inf.outside) {
      outside++;
      continue;
    }
    if (inf.cells < SPECK) {
      specks++;
      continue;
    }
    const list = reached(X) ? softlock : unreachable;
    for (const c of regionCells[X]) if (!outsideCell(c)) list.push(+cx[c].toFixed(2), +cz[c].toFixed(2), +cy[c].toFixed(2));
    (reached(X) ? sR : uR).push(inf);
  }
  uR.sort((p, q) => q.cells - p.cells);
  sR.sort((p, q) => q.cells - p.cells);

  // the route: back from the exit, the steps; the walks within each region by a search over its cells
  const route: RouteLeg[] = [];
  if (bestExit >= 0 && startCell >= 0) {
    const chain: (Step & { from: number })[] = [];
    for (let Y = bestExit; prev[Y]; Y = prev[Y]!.from) chain.unshift(prev[Y]!);
    let at = startCell;
    const P = (c: number): V3 => r3(cx[c], cy[c], cz[c]);
    const walkTo = (a: number, goal: (c: number) => boolean) => {
      const X = compOf[a];
      const from = new Map<number, number>([[a, -1]]);
      const q = [a];
      let end = -1;
      for (let h = 0; h < q.length; h++) {
        const c = q[h];
        if (goal(c)) {
          end = c;
          break;
        }
        const col = ccol[c];
        const i = Math.floor(col / nz), j = col % nz;
        for (const [di, dj] of DIRS) {
          const a2 = i + di, c2 = j + dj;
          if (a2 < 0 || c2 < 0 || a2 >= nx || c2 >= nz) continue;
          for (const o2 of colCells[a2 * nz + c2]) if (compOf[o2] === X && !from.has(o2) && Math.abs(cy[o2] - cy[c]) <= STEP + 1e-3) from.set(o2, c), q.push(o2);
        }
      }
      if (end < 0) return { end: a, path: [P(a)] };
      const path: V3[] = [];
      for (let c = end; c >= 0; c = from.get(c)!) path.unshift(P(c));
      // every 4th point (a metre), and the ends
      return { end, path: path.filter((_, k) => k % 4 === 0 || k === path.length - 1) };
    };
    for (const st of chain) {
      if (st.kind === "portal") {
        const s = spots[st.spot];
        const w = st.way;
        const ws = spots[w.spot];
        // to where the exit portal is seen from, then to the way in
        const toEye = walkTo(at, (c) => c === st.eye);
        if (toEye.path.length > 1) route.push({ kind: "walk", path: toEye.path });
        const v = (q: THREE.Vector3): V3 => r3(q.x, q.y, q.z);
        const inEye = w.from;
        route.push({
          kind: "portal",
          eye: P(st.eye),
          exit: { pos: v(s.pos), normal: v(s.n), size: +s.size.toFixed(2), piece: pieceOf(s.box) },
          enter: { pos: v(ws.pos), normal: v(ws.n), size: +ws.size.toFixed(2), piece: pieceOf(ws.box), by: w.by, eye: P(inEye) },
          speed: +w.speed.toFixed(1),
          to: P(st.land),
          path: [P(inEye), v(ws.pos), v(s.pos), P(st.land)]
        });
        at = st.land;
      } else {
        const toA = walkTo(at, (c) => c === st.a);
        if (toA.path.length > 1) route.push({ kind: "walk", path: toA.path });
        route.push({ kind: st.kind, from: P(st.a), to: P(st.b) });
        at = st.b;
      }
    }
    const last = walkTo(at, (c) => exitRegions.has(compOf[c]) && exitCells.includes(c));
    if (last.path.length > 1) route.push({ kind: "walk", path: last.path });
  }

  const probes: SolveResult["probes"] = [];
  for (const pr of o.probes ?? []) {
    const c = cellAt(pr.at[0], pr.at[1], pr.at[2], 0.3);
    if (c < 0) {
      probes.push({ name: pr.name, region: null, free: [], moves: [] });
      continue;
    }
    const X = compOf[c];
    const n0 = moves.length;
    if (!fullDone.has(X)) edgesOf(X, () => false, true);
    const mine = moves.slice(n0).concat(moves.slice(0, n0).filter((m) => m.fromRegion === X));
    probes.push({ name: pr.name, region: regionName(X), free: [...reachable0(X)].filter((Y) => Y !== X).map(regionName), moves: mine });
  }
  const zeroPortal = pairs === 0;
  if (startCell >= 0 && door && bestExit < 0) warnings.push("The exit can't be reached from the start.");
  if (zeroPortal) warnings.push("The exit is reachable without a portal.");
  if (pushNote) warnings.push(`Possible movement glitch (${stats.pushes} time(s)): ${pushNote}. Not counted as a way anywhere.`);
  phase("answer");
  log(`solver: ${NC} cells, ${NR} regions, ${spots.length} portal spots, ${stats.sims} sims, ${stats.rays} rays`);
  const exitAt = exitCells.length ? r3(cx[exitCells[0]], cy[exitCells[0]], cz[exitCells[0]]) : null;
  return {
    version: SOLVER_VERSION,
    ms: Math.round(now() - t0),
    stats,
    start: startCell >= 0 ? r3(cx[startCell], cy[startCell], cz[startCell]) : null,
    exit: { found: !!door && exitCells.length > 0, at: exitAt, reachable: bestExit >= 0, pairs, shots: pairs === null ? null : pairs * 2, zeroPortal },
    route,
    unreachable,
    softlock,
    regions: { unreachable: uR, softlock: sR, outside, specks },
    moves: moves.filter((m) => reached(m.fromRegion)),
    warnings,
    cell: G,
    probes
  };
}

// box i -> the id of the piece it came from (as boxesOf orders them)
function ownersOf(level: LevelFile, n: number): string[] {
  try {
    const o = boxesOf(level, LEVEL_SPECIALS).owner;
    return o.length === n ? o : [];
  } catch {
    return [];
  }
}

// A short report, for the command line and the agents.
export function solveReport(r: SolveResult, label = "level"): string {
  const L: string[] = [];
  const e = r.exit;
  L.push(`${label}: ${e.reachable ? `exit reachable, ${e.pairs} portal pair${e.pairs === 1 ? "" : "s"} (${e.shots} shots) at fewest` : e.found ? "EXIT NOT REACHABLE" : "NO EXIT"}`);
  L.push(`  ${r.stats.cells} cells (${r.cell} m), ${r.stats.regions} regions, ${r.stats.spots} portal spots, ${r.stats.sims} sims, ${r.stats.rays} rays, ${r.ms} ms (${Object.entries(r.stats.phases).map(([k, v]) => `${k} ${v}`).join(", ")})`);
  for (const w of r.warnings) L.push(`  WARNING: ${w}`);
  if (r.route.length) {
    L.push("  route:");
    for (const g of r.route) {
      if (g.kind === "walk") L.push(`    walk ${g.path.length > 1 ? `${g.path[0].join(",")} -> ${g.path[g.path.length - 1].join(",")}` : ""}`);
      else if (g.kind === "portal") L.push(`    portals: exit on ${g.exit.piece} at ${g.exit.pos.join(",")} (seen from ${g.eye.join(",")}), way in: ${g.enter.by} on ${g.enter.piece} at ${g.enter.pos.join(",")}, ${g.speed} m/s -> ${g.to.join(",")}`);
      else L.push(`    ${g.kind} ${g.from.join(",")} -> ${g.to.join(",")}`);
    }
  }
  const reg = (x: RegionInfo) => `${x.piece} (top ${x.y} m, ${x.cells} cells, x ${x.min[0]}..${x.max[0]}, z ${x.min[2]}..${x.max[2]})`;
  L.push(`  unreachable: ${r.regions.unreachable.length} region(s), ${r.unreachable.length / 3} cells` + (r.regions.outside ? ` (and ${r.regions.outside} outside the room, not counted)` : "") + (r.regions.specks ? ` (${r.regions.specks} speck(s) under 0.25 m² not claimed)` : ""));
  for (const x of r.regions.unreachable.slice(0, 30)) L.push(`    ${reg(x)}`);
  if (r.regions.unreachable.length > 30) L.push(`    … ${r.regions.unreachable.length - 30} more`);
  L.push(`  soft-locks: ${r.regions.softlock.length} region(s), ${r.softlock.length / 3} cells`);
  for (const x of r.regions.softlock.slice(0, 30)) L.push(`    ${reg(x)}`);
  return L.join("\n");
}
