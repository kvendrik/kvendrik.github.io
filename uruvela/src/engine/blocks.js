// Cutting big meshes into blocks, so that what is out of view is never drawn, and thinning them for distant views and shadows.
import * as THREE from 'three';

// at(i, out) writes the position of vertex i. Returns [{ index, sphere }], one per cube of the given size that holds triangles.
export function split(index, at, size) {
  const n = index.length / 3,
    key = new Int32Array(n),
    count = new Map(),
    p = [0, 0, 0],
    c = (v) => Math.floor(v / size) + 512;
  for (let t = 0; t < n; t++) {
    at(index[t * 3], p);
    const k = (key[t] = (c(p[0]) * 1024 + c(p[1])) * 1024 + c(p[2]));
    count.set(k, (count.get(k) || 0) + 1);
  }
  const out = new Map();
  for (const [k, m] of count)
    out.set(k, { index: new Uint32Array(m * 3), n: 0, box: new THREE.Box3() });
  const v = new THREE.Vector3();
  for (let t = 0; t < n; t++) {
    const o = out.get(key[t]);
    for (let j = 0; j < 3; j++) {
      const i = index[t * 3 + j];
      o.index[o.n++] = i;
      at(i, p);
      o.box.expandByPoint(v.set(...p));
    }
  }
  return [...out.values()].map((o) => ({
    index: o.index,
    sphere: o.box.getBoundingSphere(new THREE.Sphere()),
  }));
}

// vertices that share a small cube become one; triangles that collapse are dropped
export function merge(index, at, size) {
  const p = [0, 0, 0],
    first = new Map(),
    rep = new Map(),
    to = (i) => {
      let r = rep.get(i);
      if (r === undefined) {
        at(i, p);
        const k = p.map((v) => Math.floor(v / size)).join();
        r = first.get(k);
        if (r === undefined) first.set(k, (r = i));
        rep.set(i, r);
      }
      return r;
    },
    out = [];
  for (let t = 0; t < index.length; t += 3) {
    const a = to(index[t]),
      b = to(index[t + 1]),
      c = to(index[t + 2]);
    if (a != b && b != c && a != c) out.push(a, b, c);
  }
  return new Uint32Array(out);
}

// the same vertices with another index
export function part(geometry, { index, sphere }) {
  const g = new THREE.BufferGeometry();
  for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]);
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.boundingSphere = sphere;
  return g;
}
