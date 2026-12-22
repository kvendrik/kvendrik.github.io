// His right arm: a scanned hand on a small skeleton. Fingers blend between solved poses; the arm follows the hand by two-bone IK.
import * as THREE from 'three';
import { G, lit, depthOnly, CAST } from '../engine/renderer.js';
import { SKIN_VS, SKIN_FS } from './skin.js';
import { merge, part } from '../engine/blocks.js';
import POSES from './poses.json';
const { Vector3: V3, Quaternion: Q4, Matrix4: M4 } = THREE,
  v = (x, y, z) => new V3(x, y, z),
  Y = v(0, 1, 0),
  HAND = 2,
  NF = 19;
const pose = Object.fromEntries(
  Object.entries(POSES).map(([k, p]) => [
    k,
    { q: p.q.map((q) => new Q4(...q)), c: v(...p.c), a: v(...p.a) },
  ]),
);

export class Arm {
  constructor(H, tx, mirror = false) {
    const m = H.meta;
    this.rest = m.rest.map((a) => new M4().fromArray(a));
    this.inv = this.rest.map((a) => a.clone().invert());
    this.par = m.par;
    this.local = this.rest.map((a, i) =>
      this.par[i] < 0 ? a.clone() : this.inv[this.par[i]].clone().multiply(a),
    );
    this.rq = this.rest.map((a) => new Q4().setFromRotationMatrix(a));
    this.rp = this.rest.map((a) => new V3().setFromMatrixPosition(a));
    this.W = this.rest.map((a) => a.clone());
    this.B = this.rest.map(() => new M4());
    this.fq = Array.from({ length: NF }, () => new Q4());
    this.ft = this.fq.map((q) => q.clone());
    this.mirror = mirror;
    this.l1 = this.rp[0].distanceTo(this.rp[1]);
    this.l2 = this.rp[1].distanceTo(this.rp[2]);
    this.up = 1.42; // upper arm is stretched a little to a man's proportions
    const g = new THREE.BufferGeometry(),
      at = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, !!norm));
    at('position', H.p, 3, 1);
    at('aN', H.n, 2, 1);
    at('aT', H.t, 4, 0);
    at('aUV', H.uv, 2, 1);
    at('aJ', H.j, 4, 0);
    at('aW', H.w, 4, 1);
    g.setIndex(new THREE.BufferAttribute(H.i, 1));
    this.g = g;
    this.U = {
      uB: { value: this.B },
      uLo: { value: v(...m.box.lo) },
      uEx: { value: v(...m.box.ext) },
      uAge: { value: 0 },
      uFade: { value: 0 },
      tS: { value: tx.handD },
      tO: { value: tx.handO },
      tR: { value: tx.handN },
      uFlip: { value: mirror ? -1 : 1 },
    };
    this.mesh = new THREE.Mesh(
      g,
      lit({
        uniforms: this.U,
        vs: SKIN_VS,
        fs: SKIN_FS,
        defines: { NB: this.B.length },
        side: mirror ? THREE.BackSide : THREE.FrontSide,
      }),
    );
    this.depth = new THREE.Mesh(
      part(g, {
        index: merge(
          H.i,
          (i, o) => {
            for (let a = 0; a < 3; a++) o[a] = (H.p[i * 3 + a] / 65535) * m.box.ext[a];
            return o;
          },
          0.005,
        ),
        sphere: null,
      }),
      depthOnly({ uniforms: this.U, vs: SKIN_VS, defines: { NB: this.B.length } }),
    );
    this.mesh.frustumCulled = this.depth.frustumCulled = false;
    this.fire = this.depth.clone();
    this.hand = new M4();
    this.pos = v(0, 0, 0);
    this.quat = new Q4();
    this.fingers('loose', null, 0, 1);
  }
  add(scene, casters, fireCasters) {
    scene.add(this.mesh);
    casters.add(this.depth);
    this.depth.layers.set(CAST.clearing);
    fireCasters?.add(this.fire);
    return this;
  }
  set visible(b) {
    this.mesh.visible = this.depth.visible = this.fire.visible = b;
  }
  get visible() {
    return this.mesh.visible;
  }
  // blend of two named poses, approached smoothly
  fingers(a, b, t = 0, k = 1) {
    const A = pose[a],
      B = pose[b] || A;
    for (let i = 0; i < NF; i++) {
      this.ft[i].copy(A.q[i]).slerp(B.q[i], t);
      if (k >= 1) this.fq[i].copy(this.ft[i]);
      else this.fq[i].slerp(this.ft[i], k);
    }
    this.c = A.c.clone().lerp(B.c, t);
    this.a = A.a.clone().lerp(B.a, t).normalize();
  }
  // hand frame from two world directions: where the fingers point, and where the palm faces
  static frame(fing, palm, out = new Q4()) {
    const y = fing.clone().normalize(),
      x = palm.clone().addScaledVector(y, -palm.dot(y)).normalize(),
      z = x.clone().cross(y);
    return out.setFromRotationMatrix(new M4().makeBasis(x, y, z));
  }
  // orientation from world directions, in the space this arm is solved in (the left arm is the right one in a mirror)
  aim(fing, palm) {
    const m = this.mirror ? -1 : 1;
    return Arm.frame(v(fing.x * m, fing.y, fing.z), v(palm.x * m, palm.y, palm.z));
  }
  // solve everything for a wrist position and hand orientation; shoulder and elbow hint in world space
  solve(pos, quat, shoulder, pole) {
    const mir = this.mirror,
      P = pos.clone(),
      S = shoulder.clone(),
      E0 = pole.clone();
    const q = quat.clone();
    if (mir) for (const p of [P, S, E0]) p.x *= -1;
    const a = this.l1 * this.up,
      b = this.l2,
      d = P.clone().sub(S);
    let L = Math.min(d.length(), (a + b) * 0.999);
    d.normalize();
    const S2 = P.clone().addScaledVector(d, -L),
      c = (a * a + L * L - b * b) / (2 * a * L),
      h = a * Math.sqrt(Math.max(1 - c * c, 0)),
      pd = E0.clone().sub(S2);
    pd.addScaledVector(d, -pd.dot(d)).normalize();
    const E = S2.clone()
      .addScaledVector(d, a * c)
      .addScaledVector(pd, h);
    const W = this.W,
      set = (i, p, r) => W[i].compose(p, r, new V3(1, 1, 1)),
      up = (i, from, to) => {
        const y0 = Y.clone().applyQuaternion(this.rq[i]),
          dir = to.clone().sub(from).normalize();
        return new Q4().setFromUnitVectors(y0, dir).multiply(this.rq[i]);
      };
    // upper arm and forearm: least twist from rest, but turned so the elbow hinge matches the bend
    const hinge = (q0, dir, n) => {
      const x = v(1, 0, 0).applyQuaternion(q0),
        t = n.clone().addScaledVector(dir, -n.dot(dir)).normalize(),
        s = x.clone().addScaledVector(dir, -x.dot(dir)).normalize();
      let an = Math.acos(THREE.MathUtils.clamp(s.dot(t), -1, 1));
      if (s.clone().cross(t).dot(dir) < 0) an = -an;
      return new Q4().setFromAxisAngle(dir, an).multiply(q0);
    };
    const d1 = E.clone().sub(S2).normalize(),
      d2 = P.clone().sub(E).normalize(),
      inside = d2.clone().sub(d1).normalize();
    let q1 = hinge(up(0, S2, E), d1, inside),
      q2 = hinge(up(1, E, P), d2, inside.clone().sub(d1.clone().multiplyScalar(0.2)));
    set(0, S2, q1);
    W[0].multiply(new M4().makeScale(1, this.up, 1));
    set(1, E, q2);
    set(HAND, P, q);
    // forearm twist follows the hand
    const rel = q2
      .clone()
      .invert()
      .multiply(q)
      .multiply(this.rq[1].clone().invert().multiply(this.rq[HAND]).invert());
    let tw = 2 * Math.atan2(rel.y, rel.w);
    if (tw > Math.PI) tw -= 2 * Math.PI;
    if (tw < -Math.PI) tw += 2 * Math.PI;
    this.twist = tw;
    const n = W.length;
    for (let k = 0; k < 3; k++) {
      const f = (k + 1) / 3;
      set(
        n - 3 + k,
        E.clone().lerp(P, f),
        q2.clone().multiply(new Q4().setFromAxisAngle(Y, tw * f)),
      );
    }
    for (let i = 0; i < NF; i++) {
      const j = HAND + 1 + i;
      W[j]
        .multiplyMatrices(W[this.par[j]], this.local[j])
        .multiply(new M4().makeRotationFromQuaternion(this.fq[i]));
    }
    const F = new M4().makeScale(mir ? -1 : 1, 1, 1);
    for (let i = 0; i < n; i++) {
      this.B[i].multiplyMatrices(W[i], this.inv[i]);
      if (mir) this.B[i].premultiply(F);
    }
    this.hand.copy(W[HAND]);
    if (mir) this.hand.premultiply(F);
    this.elbow = E;
    if (mir) this.elbow.x *= -1;
  }
  // world position of the pinch between thumb and forefinger, for a hand at pos / quat
  contact(out = new V3()) {
    return out.copy(this.c).applyMatrix4(this.hand);
  }
  // wrist position that puts the pinch at p
  wristFor(p, quat) {
    const o = this.c.clone().applyQuaternion(quat);
    if (this.mirror) o.x *= -1;
    return p.clone().sub(o);
  }
}
