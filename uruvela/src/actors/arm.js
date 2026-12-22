// His right arm: a scanned arm on a skeleton. Fingers blend between solved poses; the arm follows the hand by two-bone IK.
import * as THREE from 'three';
import { lit, depthOnly, CAST } from '../engine/renderer.js';
import { SKIN_VS, SKIN_FS } from './skin.js';
import { merge, part } from '../engine/blocks.js';
import POSES from './poses.json';
const { Vector3: V3, Quaternion: Q4, Matrix4: M4 } = THREE,
  v = (x, y, z) => new V3(x, y, z),
  Y = v(0, 1, 0),
  ONE = v(1, 1, 1),
  [UPPER, FORE, HAND] = [0, 1, 2],
  NF = 19;
const pose = Object.fromEntries(
  Object.entries(POSES).map(([k, p]) => [
    k,
    { q: p.q.map((q) => new Q4(...q)), c: v(...p.c), a: v(...p.a) },
  ]),
);

// triangles beyond a point on the arm go last, so that they can be left out where a shoulder or a sleeve takes over
const last = (index, hid) => {
  const a = [],
    b = [];
  for (let t = 0; t < index.length; t += 3)
    (hid[index[t]] && hid[index[t + 1]] && hid[index[t + 2]] ? b : a).push(
      index[t],
      index[t + 1],
      index[t + 2],
    );
  return [index.constructor.from(a.concat(b)), a.length];
};

export class Arm {
  // from: [bone, metres along it] where the arm comes out of the body
  constructor(H, tx, from, mirror = false) {
    const m = H.meta,
      rest = m.rest.map((a) => new M4().fromArray(a));
    this.par = m.par;
    this.half = m.half; // these bones turn half as far as the joint between two others, so bent fingers stay round
    this.nb = m.bones; // the last three of the others share out the turn of the forearm
    this.inv = rest.map((a) => a.clone().invert());
    this.rq = rest.map((a) => new Q4().setFromRotationMatrix(a));
    this.rp = rest.map((a) => new V3().setFromMatrixPosition(a));
    this.iq = this.rq.map((q) => q.clone().invert());
    // each bone as seen from the one it hangs on
    this.lq = this.rq.map((q, i) =>
      this.par[i] < 0 ? q.clone() : this.iq[this.par[i]].clone().multiply(q),
    );
    this.lp = this.rp.map((p, i) =>
      this.par[i] < 0
        ? p.clone()
        : p.clone().sub(this.rp[this.par[i]]).applyQuaternion(this.iq[this.par[i]]),
    );
    this.p = this.rp.map((p) => p.clone());
    this.q = this.rq.map((q) => q.clone());
    this.B = rest.map(() => new M4());
    this.fq = Array.from({ length: NF }, () => new Q4());
    this.ft = this.fq.map((q) => q.clone());
    this.mirror = mirror;
    this.l1 = this.rp[UPPER].distanceTo(this.rp[FORE]);
    this.l2 = this.rp[FORE].distanceTo(this.rp[HAND]);
    const g = new THREE.BufferGeometry(),
      at = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, !!norm));
    at('position', H.p, 3, 1);
    at('aN', H.n, 2, 1);
    at('aT', H.t, 4, 0);
    at('aUV', H.uv, 2, 1);
    at('aJ', H.j, 4, 0);
    at('aW', H.w, 4, 1);
    const { lo, ext } = m.box,
      spot = (i, o) => {
        for (let a = 0; a < 3; a++) o[a] = (H.p[i * 3 + a] / 65535) * ext[a] + lo[a];
        return o;
      },
      hid = Uint8Array.from(
        { length: H.p.length / 3 },
        (_, i) => +(v(...spot(i, [])).applyMatrix4(this.inv[from[0]]).y < from[1]),
      ),
      [index, n] = last(H.i, hid),
      [index2, n2] = last(merge(H.i, spot, 0.005), hid);
    g.setIndex(new THREE.BufferAttribute(index, 1));
    this.U = {
      uB: { value: this.B },
      uLo: { value: v(...lo) },
      uEx: { value: v(...ext) },
      uUp: { value: new THREE.Vector4(...[1, 5, 9, 13].map((k) => this.inv[UPPER].elements[k])) },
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
      part(g, { index: index2, sphere: null }),
      depthOnly({ uniforms: this.U, vs: SKIN_VS, defines: { NB: this.B.length } }),
    );
    this.mesh.frustumCulled = this.depth.frustumCulled = false;
    this.fire = this.depth.clone();
    this.ends = [
      [g, n],
      [this.depth.geometry, n2],
    ];
    this.hand = new M4();
    this.fingers('loose', null, 0, 1);
  }
  add(scene, casters, fireCasters) {
    scene.add(this.mesh);
    casters.add(this.depth);
    this.depth.layers.set(CAST.clearing);
    fireCasters?.add(this.fire);
    return this;
  }
  // worn: only what comes out of the body or the sleeve is drawn
  set worn(b) {
    for (const [g, n] of this.ends) g.setDrawRange(0, b ? n : Infinity);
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
    if (mir) for (const p of [P, S, E0]) p.x *= -1;
    const a = this.l1,
      b = this.l2,
      d = P.clone().sub(S),
      L = Math.min(d.length(), (a + b) * 0.999);
    d.normalize();
    const S2 = P.clone().addScaledVector(d, -L),
      c = (a * a + L * L - b * b) / (2 * a * L),
      h = a * Math.sqrt(Math.max(1 - c * c, 0)),
      pd = E0.clone().sub(S2);
    pd.addScaledVector(d, -pd.dot(d)).normalize();
    const E = S2.clone()
      .addScaledVector(d, a * c)
      .addScaledVector(pd, h);
    const set = (i, p, q) => {
        this.p[i].copy(p);
        this.q[i].copy(q);
      },
      // bone i laid from one point to another, turned so that the elbow folds toward n
      lay = (i, from, to, n) => {
        const dir = to.clone().sub(from).normalize(),
          q = new Q4()
            .setFromUnitVectors(Y.clone().applyQuaternion(this.rq[i]), dir)
            .multiply(this.rq[i]),
          s = v(1, 0, 0).applyQuaternion(q),
          t = n.clone().addScaledVector(dir, -n.dot(dir)).normalize();
        const an = Math.atan2(s.clone().cross(t).dot(dir), s.dot(t));
        return new Q4().setFromAxisAngle(dir, an).multiply(q);
      };
    const d1 = E.clone().sub(S2).normalize(),
      d2 = P.clone().sub(E).normalize(),
      inside = d2.clone().sub(d1).normalize();
    const q1 = lay(UPPER, S2, E, inside),
      q2 = lay(FORE, E, P, inside.clone().addScaledVector(d1, -0.2));
    set(UPPER, S2, q1);
    set(FORE, E, q2);
    set(HAND, P, quat);
    // forearm twist follows the hand
    const rel = q2.clone().invert().multiply(quat).multiply(this.lq[HAND].clone().invert());
    let tw = 2 * Math.atan2(rel.y, rel.w);
    if (tw > Math.PI) tw -= 2 * Math.PI;
    if (tw < -Math.PI) tw += 2 * Math.PI;
    this.twist = tw;
    for (let k = 1; k <= 3; k++)
      set(
        this.nb - 4 + k,
        E.clone().lerp(P, k / 3),
        q2.clone().multiply(new Q4().setFromAxisAngle(Y, (tw * k) / 3)),
      );
    for (let i = 0; i < NF; i++) {
      const j = HAND + 1 + i,
        o = this.par[j];
      this.p[j].copy(this.lp[j]).applyQuaternion(this.q[o]).add(this.p[o]);
      this.q[j].copy(this.q[o]).multiply(this.lq[j]).multiply(this.fq[i]);
    }
    this.half.forEach(([o, j], i) => {
      const k = this.nb + i;
      this.p[k].copy(this.p[j]);
      this.q[k].copy(this.q[o]).multiply(this.iq[o]).multiply(this.rq[j]).slerp(this.q[j], 0.5);
    });
    const F = new M4().makeScale(mir ? -1 : 1, 1, 1);
    for (let i = 0; i < this.B.length; i++) {
      this.B[i].compose(this.p[i], this.q[i], ONE).multiply(this.inv[i]);
      if (mir) this.B[i].premultiply(F);
    }
    this.hand.compose(this.p[HAND], this.q[HAND], ONE);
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
