import * as THREE from "three/webgpu";
import { carvedPanel, type CarvedPanel } from "../ours/carvings";
import { CISTERN } from "./world";

// The cistern's side chamber (world.ts SIDE has its layout and its solid parts): a small sacred room unlike the hall it
// opens off. Octagonal, its walls dark smooth ashlar to the vault (room.tsx; the old plaster is gone), a procession
// cut in line round seven of its eight faces at eye height, a corbel vault stepping in six courses to the oculus at its
// crown, leaning a little so the sun through it falls on the altar. Still water in a square pool, the island and altar in
// it (boxes, drawn by room.tsx), a stela across the water from the arch, three offering bowls on the island.

const S = CISTERN.side;
const W = CISTERN.walk;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// Flat-shaded triangles from quads, each turned to face `towards` (a direction, or a point it should face).
class Builder {
  pos: number[] = [];
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, facing: THREE.Vector3) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a));
    const [p, q, r, s] = n.dot(facing) >= 0 ? [a, b, c, d] : [a, d, c, b];
    for (const t of [p, q, r, p, r, s]) this.pos.push(t.x, t.y, t.z);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.computeVertexNormals();
    const n = this.pos.length / 3;
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(n * 2).fill(0), 2));
    return g;
  }
}

// An octagon's corners (flat faces square to x and z), round a centre, at a height.
const octagon = (c: [number, number], r: number, y: number) => {
  const R = r / Math.cos(Math.PI / 8);
  return Array.from({ length: 8 }, (_, k) => {
    const a = Math.PI / 8 + (k * Math.PI) / 4;
    return v(c[0] + R * Math.cos(a), y, c[1] + R * Math.sin(a));
  });
};

// The faces of the walls (k = 0..7, the face between corners k and k+1, its middle at 45° (k + 1) from +x toward +z):
// where each face's middle is, which way it looks (in), and how wide it is. Face 3 (west) has the arch.
export function chamberFaces() {
  const c = S.centre;
  const width = 2 * S.inradius * Math.tan(Math.PI / 8);
  return Array.from({ length: 8 }, (_, k) => {
    const a = ((k + 1) * Math.PI) / 4;
    const out = v(Math.cos(a), 0, Math.sin(a));
    return { k, middle: v(c[0] + out.x * S.inradius, 0, c[1] + out.z * S.inradius), inward: out.clone().negate(), width };
  });
}

export function chamberGeometry() {
  const c = S.centre;
  const centre = v(c[0], 0, c[1]);
  // The walls, from the floor to the vault's spring; the west face round the arch.
  const walls = new Builder();
  const lo = octagon(c, S.inradius, W);
  const hi = octagon(c, S.inradius, S.wallTop);
  for (let k = 0; k < 8; k++) {
    const k1 = (k + 1) % 8;
    const inward = centre.clone().sub(lo[k].clone().add(lo[k1]).multiplyScalar(0.5)).setY(0);
    if (k !== 3) {
      walls.quad(lo[k], lo[k1], hi[k1], hi[k], inward);
      continue;
    }
    const x = c[0] - S.inradius;
    const [z0, z1] = [lo[k].z, lo[k1].z].sort((p, q) => p - q);
    const [a0, a1] = S.arch.z;
    // (from the top of the arch's lintel: below that, the lintel's own end is the wall, as world.ts draws it; both drawn
    // there, they z-fought)
    const yTop = S.arch.y[1] + S.arch.lintel;
    walls.quad(v(x, W, z0), v(x, W, a0), v(x, S.wallTop, a0), v(x, S.wallTop, z0), inward);
    walls.quad(v(x, W, a1), v(x, W, z1), v(x, S.wallTop, z1), v(x, S.wallTop, a1), inward);
    walls.quad(v(x, yTop, a0), v(x, yTop, a1), v(x, S.wallTop, a1), v(x, S.wallTop, a0), inward);
  }
  // The corbel vault: each course a ring stepping in (its underside, then its face), each a little further up-sun, to the
  // oculus at the crown.
  const vault = new Builder();
  const down = v(0, -1, 0);
  for (let i = 1; i <= S.courses; i++) {
    const t0 = (i - 1) / S.courses;
    const t1 = i / S.courses;
    const c0: [number, number] = [c[0] + S.lean[0] * t0, c[1] + S.lean[1] * t0];
    const c1: [number, number] = [c[0] + S.lean[0] * t1, c[1] + S.lean[1] * t1];
    const r0 = S.inradius - (S.inradius - S.oculusRadius) * t0;
    const r1 = S.inradius - (S.inradius - S.oculusRadius) * t1;
    const y0 = S.wallTop + (i - 1) * S.course;
    const outer = octagon(c0, r0, y0);
    const inner = octagon(c1, r1, y0);
    const top = octagon(c1, r1, y0 + S.course);
    for (let k = 0; k < 8; k++) {
      const k1 = (k + 1) % 8;
      vault.quad(outer[k], outer[k1], inner[k1], inner[k], down);
      const mid = inner[k].clone().add(inner[k1]).multiplyScalar(0.5);
      vault.quad(inner[k], inner[k1], top[k1], top[k], v(c1[0], 0, c1[1]).sub(mid).setY(0));
    }
  }
  // The floor round the pool (to the walls' square: what lies past the diagonal walls is never seen), and the pool's sides.
  const floor = new Builder();
  const up = v(0, 1, 0);
  const [px0, px1] = S.pool.x;
  const [pz0, pz1] = S.pool.z;
  const [sx0, sx1, sz0, sz1] = [c[0] - S.inradius, c[0] + S.inradius, c[1] - S.inradius, c[1] + S.inradius];
  const rect = (x0: number, z0: number, x1: number, z1: number) => floor.quad(v(x0, W, z0), v(x1, W, z0), v(x1, W, z1), v(x0, W, z1), up);
  rect(sx0, sz0, sx1, pz0);
  rect(sx0, pz1, sx1, sz1);
  rect(sx0, pz0, px0, pz1);
  rect(px1, pz0, sx1, pz1);
  const side = (a: THREE.Vector3, b: THREE.Vector3, facing: THREE.Vector3) => floor.quad(a, b, b.clone().setY(W), a.clone().setY(W), facing);
  side(v(px0, 0, pz0), v(px1, 0, pz0), v(0, 0, 1));
  side(v(px0, 0, pz1), v(px1, 0, pz1), v(0, 0, -1));
  side(v(px0, 0, pz0), v(px0, 0, pz1), v(1, 0, 0));
  side(v(px1, 0, pz0), v(px1, 0, pz1), v(-1, 0, 0));
  // The stela: a tall slab, its top a little rounded at the shoulders.
  const st = S.stela;
  const stela = new THREE.BoxGeometry(st.x[1] - st.x[0], st.height, st.z[1] - st.z[0], 1, 8, 4);
  {
    const p = stela.getAttribute("position");
    const hz = (st.z[1] - st.z[0]) / 2;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / (st.height / 2);
      const z = p.getZ(i) / hz;
      if (y > 0.8) p.setY(i, p.getY(i) - Math.pow(Math.abs(z), 3) * 0.18 * (y - 0.8) * 5);
    }
    stela.computeVertexNormals();
    stela.translate((st.x[0] + st.x[1]) / 2, W + st.height / 2, (st.z[0] + st.z[1]) / 2);
  }
  // Offering bowls: shallow, thick-walled, on the island's corners.
  const profile = [
    [0, 0],
    [0.09, 0],
    [0.12, 0.015],
    [0.155, 0.06],
    [0.165, 0.085],
    [0.15, 0.09],
    [0.135, 0.065],
    [0.1, 0.03],
    [0, 0.03]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  // (One on the altar, two at its foot on the island, all in the shaft.)
  const [ax, ay, az] = S.altar;
  const bowls = (
    [
      [ax - 0.25, ay, az + 0.12, 0.9],
      [ax - 0.35, W, az + 0.62, 1.0],
      [ax + 0.3, W, az - 0.62, 1.15]
    ] as [number, number, number, number][]
  ).map(([x, y, z, s]) => {
    const g = new THREE.LatheGeometry(profile, 20);
    g.scale(s, s, s);
    g.translate(x, y, z);
    return g;
  });
  // The altar: one plain block (1.3 × 0.8 m, 0.75 m high), its edges and corners worn round.
  const altar = new THREE.BoxGeometry(1.3, ay - W, 0.8, 12, 8, 8);
  {
    const p = altar.getAttribute("position");
    const h = [0.65, (ay - W) / 2, 0.4];
    const r = 0.06;
    const q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      q.set(p.getX(i), p.getY(i), p.getZ(i));
      // Pull each point in toward a box shrunk by the rounding radius, then out by the radius: rounded edges.
      const inner = new THREE.Vector3(THREE.MathUtils.clamp(q.x, -h[0] + r, h[0] - r), THREE.MathUtils.clamp(q.y, -h[1] + r, h[1] - r), THREE.MathUtils.clamp(q.z, -h[2] + r, h[2] - r));
      const d = q.clone().sub(inner);
      if (d.lengthSq() > 1e-8) q.copy(inner.add(d.setLength(r)));
      p.setXYZ(i, q.x, q.y, q.z);
    }
    altar.computeVertexNormals();
    altar.translate(ax, W + (ay - W) / 2, az);
  }
  return { walls: walls.geometry(), vault: vault.geometry(), floor: floor.geometry(), stela, bowls, altar };
}

// The carvings: a procession cut in line round the walls at eye height (all but the arch's face), and glyphs cut in
// relief on the stela's face. `stone` is the cistern's wall scan, as the walls have it.
export function chamberCarvings(stone: { colour: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture } | undefined, anisotropy = 8) {
  const out: CarvedPanel[] = [];
  for (const f of chamberFaces()) {
    if (f.k === 3) continue;
    const c = carvedPanel({ design: "procession", style: "line", width: f.width - 0.3, height: 0.8, density: 70, stone, tint: [0.5, 0.5, 0.52], moss: 0.15, grime: 0.7, pigment: 0.55, worn: 0.35, anisotropy });
    c.mesh.position.copy(f.middle).setY(W + 1.75).addScaledVector(f.inward, 0.0015);
    c.mesh.rotation.y = Math.atan2(f.inward.x, f.inward.z);
    out.push(c);
  }
  // A faint glyph or two cut on the altar's face toward the arch.
  const [ax, ay, az] = S.altar;
  const face = carvedPanel({ design: "glyphs", style: "line", width: 0.5, height: 0.42, density: 150, stone, tint: [0.6, 0.6, 0.62], grime: 0.6, pigment: 0.3, worn: 0.55, anisotropy, seed: 3 });
  face.mesh.position.set(ax - 0.65 - 0.0015, W + (ay - W) / 2, az);
  face.mesh.rotation.y = -Math.PI / 2;
  out.push(face);
  // A fret cut on the hall's wall over the arch, above its lintel band.
  const fret = carvedPanel({ design: "fret", style: "line", width: S.arch.z[1] - S.arch.z[0] + 0.64, height: 0.42, density: 90, stone, tint: [0.92, 0.95, 0.93], grime: 0.6, pigment: 0.2, anisotropy });
  fret.mesh.position.set(S.arch.x[0] - 0.0015, S.arch.y[1] + 0.32 + 0.3, (S.arch.z[0] + S.arch.z[1]) / 2);
  fret.mesh.rotation.y = -Math.PI / 2;
  out.push(fret);
  const st = S.stela;
  const g = carvedPanel({ design: "glyphs", style: "relief", width: st.z[1] - st.z[0] - 0.16, height: st.height - 0.5, density: 110, stone, tint: [0.46, 0.46, 0.47], moss: 0.3, grime: 0.8, wear: 0.6, anisotropy, seed: 7 });
  g.mesh.position.set(st.x[0] - 0.0015, W + st.height / 2 - 0.1, (st.z[0] + st.z[1]) / 2);
  g.mesh.rotation.y = -Math.PI / 2;
  out.push(g);
  return out;
}
