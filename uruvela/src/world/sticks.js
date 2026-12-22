// Tubes of wood: the fire's sticks, the one in his hand, and the four dry weeds by the river that will look like an army.
import * as THREE from 'three';
const V3 = THREE.Vector3;
// sweep: points with radii -> merged arrays ; a.k = position along the piece (0..1), used for char and embers
export function tube(out, pts, rad, ring = 7, wob = 0.12, seed = 1) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))),
    n = Math.max(4, Math.ceil(c.getLength() / 0.018)),
    F = c.computeFrenetFrames(n, false),
    base = out.p.length / 3,
    P = new V3();
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      f = t * (rad.length - 1),
      k = Math.min(Math.floor(f), rad.length - 2),
      r0 = rad[k] + (rad[k + 1] - rad[k]) * (f - k);
    c.getPointAt(t, P);
    for (let j = 0; j < ring; j++) {
      const a = (j / ring) * Math.PI * 2,
        r =
          r0 *
          (1 +
            wob *
              (Math.sin(a * 2 + seed * 3 + t * 9) * 0.5 +
                Math.sin(t * 31 + seed * 7 + a * 3) * 0.5)),
        nx = Math.cos(a),
        ny = Math.sin(a),
        N = F.normals[i],
        B = F.binormals[i];
      const x = N.x * nx + B.x * ny,
        y = N.y * nx + B.y * ny,
        z = N.z * nx + B.z * ny;
      out.p.push(P.x + x * r, P.y + y * r, P.z + z * r);
      out.n.push(x, y, z);
      out.u.push(j / ring, (t * c.getLength()) / 0.05, t);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < ring; j++) {
      const a = base + i * ring + j,
        b = base + i * ring + ((j + 1) % ring);
      out.i.push(a, b, a + ring, b, b + ring, a + ring);
    }
  const cap = (i, s) => {
    const q = out.p.length / 3;
    c.getPointAt(i / n, P);
    const T = F.tangents[i];
    out.p.push(P.x, P.y, P.z);
    out.n.push(T.x * s, T.y * s, T.z * s);
    out.u.push(0.5, (i / n) * 9, i / n);
    for (let j = 0; j < ring; j++) {
      const a = base + i * ring + j,
        b = base + i * ring + ((j + 1) % ring);
      s > 0 ? out.i.push(a, b, q) : out.i.push(b, a, q);
    }
  };
  cap(0, -1);
  cap(n, 1);
  return out;
}
export const blank = () => ({ p: [], n: [], u: [], i: [] });
export function toGeo(o) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
  g.setAttribute('aU', new THREE.Float32BufferAttribute(o.u, 3));
  g.setIndex(o.i);
  g.computeBoundingSphere();
  return g;
}
export function stick(len, r, seed) {
  const o = blank(),
    s = Math.sin(seed * 9.1),
    c = Math.cos(seed * 5.3),
    b = len * 0.05;
  tube(
    o,
    [
      [0, 0, 0],
      [b * s, b * 0.6 * c, len * 0.3],
      [b * 0.7 * c, -b * 0.4 * s, len * 0.62],
      [-b * 0.4 * s, b * 0.3, len],
    ],
    [r * 0.8, r, r * 0.92, r * 0.7],
    8,
    0.14,
    seed,
  );
  if (seed % 2 > 0.5)
    tube(
      o,
      [
        [b * 0.7 * c, 0, len * 0.6],
        [b * 0.7 * c + r * 2.2, r * 1.5, len * 0.66],
      ],
      [r * 0.5, r * 0.28],
      6,
      0.1,
      seed + 3,
    );
  return o;
}
// The army. Seen from the fire, seed heads, dead leaves and forked twigs line up into figures; from anywhere else they are only weeds.
// Each part is drawn in the light's own view (u = across, v = up, both as tangents) and pushed out to its own distance d.
export const LAMP = 0.124;
export function weeds() {
  let id = 0;
  const o = blank(),
    P = (u, v, d) => [u * d, LAMP + v * d, -d],
    t = (p, r, s = 1, n = 6) => {
      const k = o.u.length,
        c = id++ % 16;
      tube(o, p, r, n, 0.16, s);
      for (let i = k; i < o.u.length; i += 3) o.u[i] += c; // whole numbers tell the blades apart
    };
  const stem = (u, v, d, r = 0.0021, lean = 0.03) => {
    const [x, y, z] = P(u, v, d);
    t(
      [
        [x + lean, -0.02, z + lean * 0.6],
        [x + lean * 0.4, y * 0.5, z + lean * 0.2],
        [x, y, z],
      ],
      [r * 1.15, r, r * 0.75],
      u * 9 + d,
    );
  };
  const head = (u, v, d, ru, rv, s) => {
    const [x, y, z] = P(u, v, d),
      a = ru * d,
      b = rv * d;
    tube(
      o,
      [
        [x, y - b, z],
        [x + a * 0.1, y - b * 0.35, z],
        [x + a * 0.08, y + b * 0.4, z],
        [x, y + b, z],
      ],
      [a * 0.3, a * 0.86, a * 0.74, a * 0.15],
      10,
      0.22,
      s,
    );
    for (let i = 0; i < 26; i++) {
      const k = i * 2.39996,
        e = 1 - ((i + 0.5) / 26) * 1.55,
        c = Math.sqrt(1 - e * e),
        dx = Math.cos(k) * c,
        dz = Math.sin(k) * c,
        m = 0.72 + 0.5 * (Math.sin(i * 91.7 + s) * 0.5 + 0.5);
      t(
        [
          [x + dx * a * 0.7, y + e * b * 0.8, z + dz * a * 0.7],
          [x + dx * a * m * 1.2, y + e * b * m * 1.12 + a * 0.1, z + dz * a * m * 1.2],
        ],
        [0.0011, 0.0003],
        i,
        4,
      );
    }
  };
  // a tussock of dry sedge, as deep as it is wide, that fills an outline given as [v, half width]
  const leaf = (u, d, prof, bend, s) => {
    const N = 44,
      n = prof.length - 1,
      rnd = (i) => {
        const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453;
        return x - Math.floor(x);
      },
      // e: nearer or farther along the light's ray, which leaves the outline as it is
      at = (h, q, e = 0) => {
        const f = h * n,
          k = Math.min(Math.floor(f), n - 1),
          v = prof[k][0] + (prof[k + 1][0] - prof[k][0]) * (f - k),
          w = prof[k][1] + (prof[k + 1][1] - prof[k][1]) * (f - k);
        return P(u + w * q + bend * Math.sin(v * 9), v, d * (1 + w * e));
      },
      foot = [u * d, -d],
      wide = prof[0][1] * d * 0.62;
    for (let i = 0; i < N; i++) {
      const q = ((i + 0.5) / N) * 2 - 1,
        long = rnd(i + 20) > 0.62,
        top = long ? 1 : 0.55 + 0.42 * rnd(i) - 0.1 * q * q,
        e = (rnd(i + 50) * 2 - 1) * Math.sqrt(1 - q * q),
        lx = (rnd(i + 70) - 0.5) * (long ? 0.1 : 0.035),
        pts = [0, 0.25, 0.5, 0.75, 1].map((h, k) => {
          const g = 0.62 + 0.38 * Math.min(1, h * 2.2),
            [x, y, z] = at(
              Math.min(1, h * top),
              q * g * (1 + (rnd(i + 90 + k) - 0.5) * 0.14),
              e * g,
            );
          return [
            x + lx * h * h,
            k == 0
              ? -0.012
              : y * (long && h > 0.9 ? 1.1 : 1) - (long ? Math.abs(lx) * h * h * 0.5 : 0),
            z,
          ];
        });
      t(pts, [0.0014, 0.0021, 0.0023, 0.0018, 0.0004], i + s * 40, 4);
    }
    // last year's blades, bent over and lying around its foot
    for (let i = 0; i < 30; i++) {
      const a = i * 2.39996 + s,
        c = Math.cos(a),
        b = Math.sin(a),
        l = 0.024 + 0.05 * rnd(i + 300) ** 2,
        y = 0.006 + 0.03 * rnd(i + 330),
        w = (rnd(i + 360) - 0.5) * 0.02;
      t(
        [
          [foot[0] + c * wide * 0.75, -0.01, foot[1] + b * wide * 0.75],
          [foot[0] + c * (wide + l * 0.3), y, foot[1] + b * (wide + l * 0.3)],
          [
            foot[0] + c * (wide + l * 0.72) - b * w,
            y * 0.62,
            foot[1] + b * (wide + l * 0.72) + c * w,
          ],
          [foot[0] + c * (wide + l) - b * w * 2, 0.002, foot[1] + b * (wide + l) + c * w * 2],
        ],
        [0.0018, 0.0019, 0.0014, 0.0003],
        i + 3,
        4,
      );
    }
    for (let i = 0; i < 9; i++) {
      const q = rnd(i + 200) * 2 - 1,
        h = 0.35 + 0.4 * rnd(i + 230),
        [x, y, z] = at(h, q),
        k = (rnd(i + 260) - 0.5) * 2;
      t(
        [
          [x, y * 0.3, z],
          [x + k * 0.012, y, z + 0.01],
          [x + k * 0.046, y * 1.12, z + 0.035],
          [x + k * 0.075, y * 0.86, z + 0.062],
        ],
        [0.0014, 0.0016, 0.0012, 0.0003],
        i + 7,
        4,
      );
    }
  };
  const arc = (pts, d, r, s) =>
    t(
      pts.map(([u, v, k = 1]) => P(u, v, d * k)),
      r.map((x) => x * d),
      s,
    );
  // 1. horned, spear lifted
  {
    const u = -0.3;
    head(u, 0.262, 0.8, 0.0235, 0.029, 2);
    stem(u + 0.002, 0.235, 0.8);
    arc(
      [
        [u - 0.01, 0.284],
        [u - 0.034, 0.306],
        [u - 0.04, 0.345],
      ],
      0.8,
      [0.0062, 0.005, 0.0012],
      3,
    );
    arc(
      [
        [u + 0.01, 0.284],
        [u + 0.034, 0.304],
        [u + 0.046, 0.338],
      ],
      0.8,
      [0.0062, 0.005, 0.0012],
      4,
    );
    leaf(
      u,
      0.43,
      [
        [-0.1, 0.05],
        [-0.02, 0.064],
        [0.06, 0.058],
        [0.12, 0.062],
        [0.17, 0.073],
        [0.205, 0.06],
        [0.226, 0.022],
      ],
      0.004,
      1,
    );
    arc(
      [
        [u - 0.02, 0.196],
        [u - 0.1, 0.182, 1.02],
        [u - 0.128, 0.11, 1.04],
        [u - 0.12, 0.04, 1.05],
      ],
      0.6,
      [0.003, 0.0128, 0.0108, 0.0082, 0.0014],
      5,
    );
    arc(
      [
        [u + 0.02, 0.2],
        [u + 0.098, 0.206, 0.98],
        [u + 0.134, 0.268, 0.97],
      ],
      0.6,
      [0.003, 0.0128, 0.0108, 0.0016],
      6,
    );
    stem(u - 0.12, 0.04, 0.63);
    arc(
      [
        [u + 0.118, -0.1],
        [u + 0.137, 0.16],
        [u + 0.152, 0.4],
        [u + 0.16, 0.5],
      ],
      1.0,
      [0.005, 0.005, 0.0046, 0.0008],
      7,
    );
  }
  // 2. the great one, six arms
  {
    const u = 0.2;
    head(u, 0.3, 0.94, 0.029, 0.034, 9);
    stem(u, 0.268, 0.94, 0.0026);
    for (const s of [-1, 1])
      arc(
        [
          [u + s * 0.014, 0.326],
          [u + s * 0.046, 0.344],
          [u + s * 0.062, 0.392],
        ],
        0.94,
        [0.0066, 0.0056, 0.001],
        s + 3,
      );
    leaf(
      u + 0.002,
      0.47,
      [
        [-0.12, 0.07],
        [-0.02, 0.078],
        [0.07, 0.066],
        [0.14, 0.074],
        [0.2, 0.092],
        [0.238, 0.072],
        [0.262, 0.026],
      ],
      -0.004,
      4,
    );
    for (const [s, a, b, k, d] of [
      [1, 0.222, 0.34, 1.12, 0.66],
      [-1, 0.226, 0.318, 1.08, 0.71],
      [1, 0.186, 0.196, 1.22, 0.58],
      [-1, 0.19, 0.172, 1.24, 0.62],
      [1, 0.15, 0.062, 0.98, 0.75],
      [-1, 0.152, 0.078, 1.02, 0.55],
    ]) {
      arc(
        [
          [u + s * 0.03, a],
          [u + s * 0.098 * k, a + (b - a) * 0.25 + 0.006, 1.02],
          [u + s * 0.15 * k, b, 1.03],
          [u + s * 0.162 * k, b + 0.036, 1.03],
        ],
        d,
        [0.003, 0.0132, 0.011, 0.0078, 0.0014],
        a * 40 + s,
      );
      stem(u + s * 0.15 * k, b, d * 1.03, 0.0018, 0.05 * s);
    }
  }
  // 3. stooped, long armed
  {
    const u = -0.74;
    head(u + 0.06, 0.196, 0.7, 0.024, 0.028, 3);
    stem(u + 0.06, 0.17, 0.7, 0.002, -0.06);
    leaf(
      u,
      0.5,
      [
        [-0.12, 0.05],
        [-0.03, 0.062],
        [0.05, 0.06],
        [0.11, 0.068],
        [0.155, 0.06],
        [0.182, 0.024],
      ],
      0.055,
      2,
    );
    arc(
      [
        [u + 0.03, 0.152],
        [u + 0.108, 0.124],
        [u + 0.134, 0.04],
        [u + 0.17, -0.01],
      ],
      0.61,
      [0.003, 0.0122, 0.01, 0.0074, 0.0012],
      8,
    );
    arc(
      [
        [u - 0.02, 0.15],
        [u - 0.07, 0.09],
        [u - 0.074, 0.0],
        [u - 0.09, -0.05],
      ],
      0.64,
      [0.003, 0.0122, 0.01, 0.0074, 0.0012],
      9,
    );
  }
  // 4. plumed, thin
  {
    const u = 0.66;
    head(u, 0.24, 0.76, 0.0195, 0.03, 6);
    stem(u, 0.21, 0.76);
    for (let i = 0; i < 9; i++)
      arc(
        [
          [u, 0.262],
          [u - 0.02 - i * 0.004, 0.29 + i * 0.006],
          [u - 0.05 - i * 0.006, 0.292 - i * 0.01],
        ],
        0.76,
        [0.0036, 0.0032, 0.0008],
        i,
      );
    leaf(
      u,
      0.52,
      [
        [-0.1, 0.04],
        [-0.02, 0.05],
        [0.07, 0.045],
        [0.13, 0.05],
        [0.178, 0.056],
        [0.205, 0.02],
      ],
      -0.01,
      3,
    );
    arc(
      [
        [u + 0.02, 0.17],
        [u + 0.085, 0.15],
        [u + 0.11, 0.22],
        [u + 0.115, 0.3],
      ],
      0.66,
      [0.0026, 0.0108, 0.0088, 0.0064, 0.001],
      4,
    );
    arc(
      [
        [u - 0.02, 0.168],
        [u - 0.075, 0.12],
        [u - 0.086, 0.04],
      ],
      0.57,
      [0.0026, 0.0106, 0.0084, 0.0012],
      5,
    );
    stem(u + 0.11, 0.2, 0.66, 0.0016);
  }
  // the rest: spears, for all anyone can tell
  for (let i = 0; i < 20; i++) {
    const s = i * 12.9898,
      a = Math.abs(Math.sin(s) * 43758.5) % 1,
      w = Math.abs(Math.sin(s * 1.7) * 9143.3) % 1,
      u = -1.12 + (2.24 * (i + 0.15 + 0.7 * a)) / 20,
      d = 0.62 + 0.62 * w,
      v = 0.05 + 0.2 * a;
    stem(u, v, d, 0.0017, (w - 0.5) * 0.12);
    if (a > 0.35) head(u, v + 0.01, d, 0.0062 + 0.004 * w, 0.012 + 0.008 * a, i);
    else
      arc(
        [
          [u, v],
          [u + (w - 0.5) * 0.03, v + 0.05],
        ],
        d,
        [0.0024, 0.0004],
        i,
      );
  }
  for (let i = 0; i < 26; i++) {
    const a = Math.abs(Math.sin(i * 7.77) * 4758.5) % 1,
      w = Math.abs(Math.sin(i * 3.31) * 9143.3) % 1,
      u = -1.1 + 2.2 * a,
      d = 0.42 + 0.7 * w,
      x = u * d,
      l = 0.07 + 0.1 * w,
      k = a * 40;
    t(
      [
        [x, -0.01, -d],
        [x + Math.cos(k) * l * 0.35, l * 0.75, -d + Math.sin(k) * l * 0.35],
        [x + Math.cos(k) * l, l * 0.62, -d + Math.sin(k) * l],
        [x + Math.cos(k) * l * 1.35, l * 0.15, -d + Math.sin(k) * l * 1.35],
      ],
      [0.0016, 0.0022, 0.0018, 0.0005],
      i,
      5,
    );
  }
  return o;
}
