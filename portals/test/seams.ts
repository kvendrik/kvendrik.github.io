// Light through cracks, found without a browser: the cistern's sun shadow, worked out exactly from the geometry the game
// draws into the sun's shadow map, against the room as solid boxes.
//   npx esbuild test/seams.ts --bundle --platform=node --format=cjs --outfile=test/seams.cjs && node test/seams.cjs [--seal=0]
// What the shadow map holds: every box drawn as the game draws it (shapes.ts: only the faces that can be seen, worn edges
// on the stone kinds), and since the room's materials are front-sided, only the faces turned away from the sun; the side
// chamber's walls and vault (double-sided); the shadow-only stone (cistern.ts shadowBlockers, double-sided). A point on a
// sunlit-facing surface is a leak when the line from it to the sun runs through solid stone (a box the room is built of)
// yet crosses none of those faces: the sun gets through a joint. Points every 4 cm over every face turned to the sun;
// leaks grouped into spots (within 0.3 m of each other) and listed with the boxes their light came through.
import * as THREE from "three/webgpu";
import { CISTERN, CISTERN_ROOM } from "../src/29-portal/world";
import { plainBox, seenFaces, stoneBox } from "../src/29-portal/shapes";
import { chamberGeometry } from "../src/29-portal/sideChamber";
import { shadowBlockers } from "../src/29-portal/cistern";

const room = CISTERN_ROOM;
const sun = room.sun.dir.clone().normalize();
const worn: Record<string, number> = { floor: 0.03, accent: 0.045, block: 0.035 };
const STEP = +(process.env.STEP || 0.04);

// light space: u, v across the sun's rays, t along them (toward the sun)
const U = new THREE.Vector3(0, 1, 0).cross(sun).normalize();
const V = sun.clone().cross(U).normalize();
type Tri = { a: number[]; b: number[]; c: number[]; ta: number; tb: number; tc: number; src: string };
const tris: Tri[] = [];
const CELL = 0.25;
const grid = new Map<string, Tri[]>();
const key = (i: number, j: number) => i + "," + j;
const pa = new THREE.Vector3(), pb = new THREE.Vector3(), pc = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
function addGeometry(g: THREE.BufferGeometry, side: "back" | "double", src: string, m?: THREE.Matrix4) {
  const pos = g.getAttribute("position");
  const index = g.getIndex();
  const count = index ? index.count : pos.count;
  const at = (i: number) => (index ? index.getX(i) : i);
  for (let i = 0; i < count; i += 3) {
    pa.fromBufferAttribute(pos, at(i)); pb.fromBufferAttribute(pos, at(i + 1)); pc.fromBufferAttribute(pos, at(i + 2));
    if (m) { pa.applyMatrix4(m); pb.applyMatrix4(m); pc.applyMatrix4(m); }
    n.crossVectors(e1.subVectors(pb, pa), e2.subVectors(pc, pa));
    if (n.lengthSq() < 1e-14) continue;
    // front-sided materials draw their back faces into the shadow map: those facing away from the sun
    if (side === "back" && n.dot(sun) >= 0) continue;
    const t: Tri = { a: [pa.dot(U), pa.dot(V)], b: [pb.dot(U), pb.dot(V)], c: [pc.dot(U), pc.dot(V)], ta: pa.dot(sun), tb: pb.dot(sun), tc: pc.dot(sun), src };
    tris.push(t);
    const [u0, u1] = [Math.min(t.a[0], t.b[0], t.c[0]), Math.max(t.a[0], t.b[0], t.c[0])];
    const [v0, v1] = [Math.min(t.a[1], t.b[1], t.c[1]), Math.max(t.a[1], t.b[1], t.c[1])];
    for (let x = Math.floor(u0 / CELL); x <= Math.floor(u1 / CELL); x++)
      for (let y = Math.floor(v0 / CELL); y <= Math.floor(v1 / CELL); y++) {
        const k = key(x, y);
        let l = grid.get(k);
        if (!l) grid.set(k, (l = []));
        l.push(t);
      }
  }
}
const drawn = room.boxes.filter((b) => b.kind !== "hidden");
room.boxes.forEach((b, i) => {
  if (b.kind === "hidden") return;
  const seen = seenFaces(b, room.boxes);
  const r = worn[b.kind];
  addGeometry(r ? stoneBox(b, seen, r, i + 1) : plainBox(b, seen), "back", `box${i}:${b.kind}`);
});
const cg = chamberGeometry() as any;
addGeometry(cg.walls, "double", "chamber.walls");
addGeometry(cg.vault, "double", "chamber.vault");
for (const k of ["floor", "stela", "altar"]) if (cg[k]) addGeometry(cg[k], "back", "chamber." + k);
const blockers = shadowBlockers();
addGeometry(blockers.geometry, "double", "shadow-only");

// Is the point (light-space u, v, t) under any drawn face?
function shaded(u: number, v: number, t: number) {
  const l = grid.get(key(Math.floor(u / CELL), Math.floor(v / CELL)));
  if (!l) return false;
  for (const q of l) {
    const d = (q.b[1] - q.c[1]) * (q.a[0] - q.c[0]) + (q.c[0] - q.b[0]) * (q.a[1] - q.c[1]);
    const w0 = ((q.b[1] - q.c[1]) * (u - q.c[0]) + (q.c[0] - q.b[0]) * (v - q.c[1])) / d;
    const w1 = ((q.c[1] - q.a[1]) * (u - q.c[0]) + (q.a[0] - q.c[0]) * (v - q.c[1])) / d;
    const w2 = 1 - w0 - w1;
    if (w0 < -1e-9 || w1 < -1e-9 || w2 < -1e-9) continue;
    if (w0 * q.ta + w1 * q.tb + w2 * q.tc > t + 0.01) return true;
  }
  return false;
}
// The solid room: the drawn boxes, and the side chamber's (drawn by sideChamber.ts) beyond the hall's east wall.
const solids = room.boxes.filter((b) => b.tag !== "entryDoor" && (b.kind !== "hidden" || b.min.x > CISTERN.hall.x - 0.01));
function solidHit(p: THREE.Vector3, skip: object): object | null {
  for (const b of solids) {
    if (b === skip) continue;
    let t0 = 0.02, t1 = 80;
    let ok = true;
    for (let a = 0; a < 3 && ok; a++) {
      const o = p.getComponent(a), d = sun.getComponent(a);
      const lo = b.min.getComponent(a), hi = b.max.getComponent(a);
      if (Math.abs(d) < 1e-9) { if (o <= lo + 1e-4 || o >= hi - 1e-4) ok = false; continue; }
      let ta = (lo - o) / d, tb = (hi - o) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
      if (t1 - t0 < 0.02) ok = false; // through it by more than 2 cm
    }
    if (ok) return b;
  }
  return null;
}
// Within the sun's shadow camera? (room.tsx fits it to the room's inside)
const inside = room.inside;
// RASTER=1: the map drawn as the GPU draws it, not exactly: the sun's camera as room.tsx aims it (2048 texels over
// twice the room's shadowReach), each corner snapped to 1/256 of a texel, a texel's centre covered by the top-left rule,
// the nearest depth kept; a point is looked up with the sun's normal bias and depth bias. A crack that only rasterising
// opens (a T where one face's edge runs past another's corners) shows here; and only where the line to the sun runs
// through solid stone a texel and a half to every side as well (so not the edge of a true shadow).
const RASTER = !!process.env.RASTER;
const MAP = 2048;
const REACH = room.shadowReach ?? Math.hypot(inside.max.x - inside.min.x, inside.max.z - inside.min.z) / 2 + 1;
const centre = inside.min.clone().add(inside.max).multiplyScalar(0.5).setY(0);
const cu = centre.dot(U), cv = centre.dot(V);
const px = (u: number, c: number) => ((u - c + REACH) / (2 * REACH)) * MAP;
const nearest = new Float32Array(RASTER ? MAP * MAP : 1).fill(-Infinity);
if (RASTER) {
  const SUB = 256;
  for (const q of tris) {
    const X = [q.a, q.b, q.c].map((w) => Math.round(px(w[0], cu) * SUB));
    const Y = [q.a, q.b, q.c].map((w) => Math.round(px(w[1], cv) * SUB));
    const T = [q.ta, q.tb, q.tc];
    let area = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]);
    if (area === 0) continue;
    if (area < 0) { [X[1], X[2]] = [X[2], X[1]]; [Y[1], Y[2]] = [Y[2], Y[1]]; [T[1], T[2]] = [T[2], T[1]]; area = -area; }
    const i0 = Math.max(0, Math.floor(Math.min(...X) / SUB - 0.5)), i1 = Math.min(MAP - 1, Math.ceil(Math.max(...X) / SUB));
    const j0 = Math.max(0, Math.floor(Math.min(...Y) / SUB - 0.5)), j1 = Math.min(MAP - 1, Math.ceil(Math.max(...Y) / SUB));
    // edges (k -> k+1); top-left: an edge going up (dy > 0) or flat going left (dy == 0 and dx < 0), counter-clockwise
    const tl = [0, 1, 2].map((k) => { const dx = X[(k + 1) % 3] - X[k], dy = Y[(k + 1) % 3] - Y[k]; return dy > 0 || (dy === 0 && dx < 0); });
    for (let j = j0; j <= j1; j++) {
      const yc = j * SUB + SUB / 2;
      for (let i = i0; i <= i1; i++) {
        const xc = i * SUB + SUB / 2;
        let inside3 = true;
        const w = [0, 0, 0];
        for (let k = 0; k < 3 && inside3; k++) {
          const k1 = (k + 1) % 3;
          const e = (X[k1] - X[k]) * (yc - Y[k]) - (Y[k1] - Y[k]) * (xc - X[k]);
          if (e < 0 || (e === 0 && !tl[k])) inside3 = false;
          w[(k + 2) % 3] = e;
        }
        if (!inside3) continue;
        const t = (w[0] * T[0] + w[1] * T[1] + w[2] * T[2]) / area;
        const at = j * MAP + i;
        if (t > nearest[at]) nearest[at] = t;
      }
    }
  }
}
const NORMAL_BIAS = 0.012;
const DEPTH_BIAS = 0.00025 * ((45 + REACH + 4) - (45 - REACH - 12));
const nb = new THREE.Vector3();
function rasterLit(p: THREE.Vector3, normal: THREE.Vector3) {
  nb.copy(p).addScaledVector(normal, NORMAL_BIAS);
  const i = Math.floor(px(nb.dot(U), cu)), j = Math.floor(px(nb.dot(V), cv));
  if (i < 0 || j < 0 || i >= MAP || j >= MAP) return false;
  return !(nearest[j * MAP + i] > nb.dot(sun) + DEPTH_BIAS);
}
const off = new THREE.Vector3();
function solidAround(p: THREE.Vector3, skip: object) {
  for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    off.copy(p).addScaledVector(U, du * 1.5 * (2 * REACH) / MAP).addScaledVector(V, dv * 1.5 * (2 * REACH) / MAP);
    if (!solidHit(off, skip)) return false;
  }
  return true;
}
// BEAM=1 (with RASTER): a leak is any lit point, anywhere in the room or the side chamber, the sun can reach only
// through stone: its line to the sun goes through none of the room's openings (the holes in the roof, the chamber's
// oculus), not even widened by 5 cm. This needs no solid model, so it covers the chamber's walls and vault too.
const BEAM = !!process.env.BEAM;
function inBeam(q: THREE.Vector3, margin = 0.05) {
  for (const o of room.openings) {
    const sa = sun.getComponent(o.axis);
    const back = (o.at - q.getComponent(o.axis)) / sa;
    if (back < 0) continue;
    const [ua, va] = ([0, 1, 2] as const).filter((x) => x !== o.axis);
    const u0 = q.getComponent(ua) + back * sun.getComponent(ua);
    const v0 = q.getComponent(va) + back * sun.getComponent(va);
    if (u0 > o.u[0] - margin && u0 < o.u[1] + margin && v0 > o.v[0] - margin && v0 < o.v[1] + margin) return true;
  }
  return false;
}
const faceNormal = new THREE.Vector3();
const leaks: { p: THREE.Vector3; on: number; through: number }[] = [];
let tested = 0;
const p = new THREE.Vector3();
room.boxes.forEach((b, bi) => {
  if (b.kind === "hidden" || b.kind === "glow" || b.kind === "water") return;
  const seen = seenFaces(b, room.boxes);
  for (let f = 0; f < 6; f++) {
    if (!seen[f]) continue;
    const axis = f >> 1, sign = f & 1 ? 1 : -1;
    if (sign * sun.getComponent(axis) < 0.15) continue; // faces turned to the sun only
    const [a, c] = [0, 1, 2].filter((x) => x !== axis);
    const ra = r(b, a), rc = r(b, c);
    // (worn edges pulled in: keep 6 cm off a face's edges)
    // (the grid set off the boxes' round numbers, so no point lies exactly in the plane of another box's face)
    // (EDGE: how near a face's edges to look; BEAM mode looks right up to them, where a wall's foot meets the floor)
    const M = +(process.env.EDGE || (BEAM ? 0.004 : 0.06));
    for (let s = ra[0] + M + 0.0013; s < ra[1] - M; s += STEP)
      for (let t = rc[0] + M + 0.0037; t < rc[1] - M; t += STEP) {
        p.setComponent(axis, (sign > 0 ? b.max : b.min).getComponent(axis) + sign * 0.003);
        p.setComponent(a, s); p.setComponent(c, t);
        if (p.x < inside.min.x - 1 || p.x > inside.max.x + 1 || p.z < inside.min.z - 1 || p.z > inside.max.z + 1 || p.y > inside.max.y) continue;
        // only what is seen from inside the room: not inside another box
        if (solids.some((o) => o !== b && p.x > o.min.x && p.x < o.max.x && p.y > o.min.y && p.y < o.max.y && p.z > o.min.z && p.z < o.max.z)) continue;
        tested++;
        // (only what is seen: the hall over its floor, and the side chamber)
        const ar = CISTERN.side.arch;
        const seenFrom = p.x < CISTERN.hall.x + 0.01 || p.x > CISTERN.side.centre[0] - CISTERN.side.inradius - 0.01 || (p.z > ar.z[0] - 0.01 && p.z < ar.z[1] + 0.01 && p.y < ar.y[1] + 0.01);
        if (BEAM && !(seenFrom && p.y > CISTERN.walk - 0.01 && p.x > -CISTERN.hall.x - 0.01 && p.z > -CISTERN.hall.z - 0.01 && p.z < CISTERN.hall.z + 0.01)) continue;
        const hit = BEAM ? (inBeam(p) ? null : b) : solidHit(p, b);
        if (!hit) continue;
        if (RASTER && BEAM) {
          faceNormal.set(0, 0, 0).setComponent(axis, sign);
          if (!rasterLit(p, faceNormal)) continue;
        } else if (RASTER) {
          faceNormal.set(0, 0, 0).setComponent(axis, sign);
          if (!rasterLit(p, faceNormal) || !solidAround(p, b)) continue;
        } else if (shaded(p.dot(U), p.dot(V), p.dot(sun))) continue;
        leaks.push({ p: p.clone(), on: bi, through: room.boxes.indexOf(hit as any) });
      }
  }
});
if (RASTER && BEAM) {
  // the side chamber's floor round the pool, and its octagon's walls (drawn by sideChamber.ts, not boxes)
  const S = CISTERN.side, [cx, cz] = S.centre, R = S.inradius, W = CISTERN.walk;
  const up = new THREE.Vector3(0, 1, 0);
  for (let x = cx - R + 0.05; x < cx + R - 0.05; x += STEP)
    for (let z = cz - R + 0.05; z < cz + R - 0.05; z += STEP) {
      if (x > S.pool.x[0] - 0.05 && x < S.pool.x[1] + 0.05 && z > S.pool.z[0] - 0.05 && z < S.pool.z[1] + 0.05) continue;
      if (Math.abs(x - cx) + Math.abs(z - cz) > R * 1.38) continue; // (inside the octagon)
      p.set(x, W + 0.003, z);
      tested++;
      if (!rasterLit(p, up) || inBeam(p)) continue;
      leaks.push({ p: p.clone(), on: -1, through: -1 });
    }
}
function r(b: { min: THREE.Vector3; max: THREE.Vector3 }, a: number) {
  return [b.min.getComponent(a), b.max.getComponent(a)];
}
// spots: leaks within 0.3 m of each other
const spots: { pts: typeof leaks }[] = [];
// (BEAM: within a texel and a half of a beam's edge is the shadow's own soft edge, not a crack)
for (const l of leaks) {
  const s = spots.find((s) => s.pts.some((q) => q.p.distanceTo(l.p) < 0.3));
  if (s) s.pts.push(l);
  else spots.push({ pts: [l] });
}
const fmt = (v: THREE.Vector3) => v.toArray().map((x) => +x.toFixed(2)).join(",");
console.log(`${RASTER ? "raster" : "exact"}: sun ${fmt(sun)}; ${tris.length} faces in the shadow map; ${tested} points tested; ${leaks.length} leaking; ${spots.length} spots`);
spots
  .sort((a, b) => b.pts.length - a.pts.length)
  .forEach((s, i) => {
    const c = s.pts.reduce((m, q) => m.add(q.p), new THREE.Vector3()).multiplyScalar(1 / s.pts.length);
    const on = [...new Set(s.pts.map((q) => q.on))].slice(0, 4).map((k) => (k < 0 ? "chamber floor" : `${k}:${room.boxes[k].kind}`));
    const through = [...new Set(s.pts.map((q) => q.through))].slice(0, 6).map((k) => (k < 0 ? "-" : `${k}:${room.boxes[k].kind}`));
    if (i < +(process.env.LIST || 40)) console.log(`spot ${i}: ${s.pts.length} pts at ${fmt(c)} on ${on.join(" ")} through ${through.join(" ")}`);
  });
if (process.env.JSON) require("fs").writeFileSync(process.env.JSON, JSON.stringify(leaks.map((l) => [...l.p.toArray().map((x) => +x.toFixed(3)), l.on, l.through])));
// DEBUG=x,y,z: the boxes the line from that point to the sun runs through, and the faces over it.
if (process.env.DEBUG) {
  const q = new THREE.Vector3(...process.env.DEBUG.split(",").map(Number));
  for (const [i, b] of room.boxes.entries()) {
    let t0 = 0, t1 = 80, ok = true;
    for (let a = 0; a < 3 && ok; a++) {
      const o = q.getComponent(a), d = sun.getComponent(a);
      let ta = (b.min.getComponent(a) - o) / d, tb = (b.max.getComponent(a) - o) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
      if (t1 <= t0) ok = false;
    }
    if (ok) console.log("through", i, b.kind, b.tag || "", fmt(b.min), fmt(b.max), "t", t0.toFixed(3), t1.toFixed(3), "seen", seenFaces(b, room.boxes).map((x) => (x ? 1 : 0)).join(""));
  }
  const u = q.dot(U), v = q.dot(V), t = q.dot(sun);
  const l = grid.get(key(Math.floor(u / CELL), Math.floor(v / CELL))) || [];
  const over = new Set<string>();
  for (const z of l) {
    const d = (z.b[1] - z.c[1]) * (z.a[0] - z.c[0]) + (z.c[0] - z.b[0]) * (z.a[1] - z.c[1]);
    const w0 = ((z.b[1] - z.c[1]) * (u - z.c[0]) + (z.c[0] - z.b[0]) * (v - z.c[1])) / d;
    const w1 = ((z.c[1] - z.a[1]) * (u - z.c[0]) + (z.a[0] - z.c[0]) * (v - z.c[1])) / d;
    if (w0 >= 0 && w1 >= 0 && 1 - w0 - w1 >= 0) over.add(z.src + "@" + (w0 * z.ta + w1 * z.tb + (1 - w0 - w1) * z.tc - t).toFixed(2));
  }
  console.log("faces over it:", [...over].join(" ") || "none", "| point t", t.toFixed(2));
}
