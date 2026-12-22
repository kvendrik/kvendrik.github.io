// The body the camera belongs to: feet on the ground, a neck, breath, and an unhurried walk.
import * as THREE from 'three';
import { height, pathX } from './world/terrain.js';
import { EYE } from './actors/body.js';
const { smoothstep } = THREE.MathUtils,
  D = Math.PI / 180,
  clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export class Rig {
  constructor(camera) {
    this.cam = camera;
    this.x = 0;
    this.z = 0;
    this.side = 0;
    this.eye = 1.62;
    this.yaw = 0;
    this.pitch = 0;
    this.sy = 0;
    this.sp = 0;
    this.vy = 0;
    this.v = 0;
    this.phase = 0;
    this.seated = false;
    this.calm = false;
    this.lim = null;
    this.fov = 52;
    this.shake = 0;
    this.t = 0;
    this.turn = 0;
    this.lift = 0;
    this.breath = 0;
    this.base = null;
    this.lean = 0;
  }
  look(yaw, pitch) {
    this.yaw = this.sy = yaw * D;
    this.pitch = this.sp = pitch * D;
    this.turn = 0;
  }
  stand(z, yaw, pitch) {
    this.seated = false;
    this.z = z;
    this.x = pathX(z);
    this.side = this.v = this.phase = 0;
    this.base = null;
    this.eye = 1.62;
    this.look(yaw, pitch);
    this.lim = { lo: -58, hi: 74 };
  }
  sit(yaw, pitch) {
    this.seated = true;
    this.v = 0;
    this.look(yaw, pitch);
    // he can look down at his own hands, but with the head turned the chin meets the shoulder
    this.lim = { lo: -78, side: -42, hi: 78, mid: 0, half: 128 };
  }
  // walk along the old path: f forward (toward dz), s sideways. Returns true when a foot falls.
  walk(f, s, dir, z0, z1, dt, speed = 1.22) {
    const want = f * speed;
    this.v = damp(this.v, want, 3.2, dt);
    if (Math.abs(this.v) < 0.004) this.v = 0;
    const e = 0.3,
      k = Math.hypot(1, (pathX(this.z + e) - pathX(this.z - e)) / (2 * e));
    this.z += (dir * this.v * dt) / k;
    if ((this.z - z1) * dir > 0) {
      this.z = z1;
      this.v = Math.min(this.v, 0);
    }
    if ((this.z - z0) * dir < 0) {
      this.z = z0;
      this.v = Math.max(this.v, 0);
    }
    this.side = clamp(this.side + s * dt * 0.8, -0.55, 0.55);
    if (!s) this.side = damp(this.side, this.side * 0.7, 0.4, dt);
    this.x = pathX(this.z) + this.side;
    const p0 = Math.floor(this.phase);
    this.phase += (Math.abs(this.v) * dt) / 0.64;
    return Math.floor(this.phase) != p0;
  }
  update(dt, look) {
    this.t += dt;
    const y0 = this.yaw,
      p0 = this.pitch;
    this.yaw += look.yaw;
    this.pitch += look.pitch;
    const L = this.lim;
    if (L) {
      let lo = L.lo;
      if (L.half) {
        this.yaw = clamp(this.yaw, (L.mid - L.half) * D, (L.mid + L.half) * D);
        lo += (L.side - L.lo) * smoothstep(Math.abs(this.yaw / D - L.mid), 35, 105);
      }
      this.pitch = clamp(this.pitch, lo * D, L.hi * D);
    }
    // how fast the head turns, in degrees a second (the measure of stillness)
    const w =
      Math.hypot((this.yaw - y0) * Math.cos(this.pitch), this.pitch - p0) / D / Math.max(dt, 1e-3);
    this.turn = damp(this.turn, w, w > this.turn ? 14 : 3.2, dt);
    const k = this.calm ? 40 : 17;
    this.sy = damp(this.sy, this.yaw, k, dt);
    this.sp = damp(this.sp, this.pitch, k, dt);
    const c = this.cam,
      t = this.t,
      m = this.calm ? 0 : 1,
      a = m * clamp(Math.abs(this.v) / 1.2, 0, 1),
      ph = this.phase * Math.PI;
    const n = (f, s) => Math.sin(t * f + s) * 0.6 + Math.sin(t * f * 1.73 + s * 2.1) * 0.4;
    if (this.seated)
      c.position.set(
        EYE.x + 0.085 * this.lean,
        EYE.y - 0.125 * this.lean,
        EYE.z - 0.15 * this.lean,
      );
    else {
      const h = height(this.x, this.z);
      this.base = this.base == null ? h : damp(this.base, h, 7, dt);
      c.position.set(this.x, this.base + this.eye, this.z);
    }
    c.position.y +=
      this.lift +
      m * (0.0035 * Math.sin(t * 1.35) + this.breath * 0.01) -
      a * 0.016 * Math.abs(Math.sin(ph)) +
      this.shake * 0.006 * n(31, 1);
    const r = Math.cos(ph) * a * 0.011 + m * 0.0025 * n(0.6, 3) + this.shake * 0.006 * n(27, 5);
    c.position.x += Math.cos(this.sy) * r;
    c.position.z -= Math.sin(this.sy) * r;
    c.rotation.set(
      this.sp +
        m * (0.0022 * n(0.47, 0) + 0.0016 * Math.sin(t * 1.35 - 0.5)) +
        a * 0.0026 * Math.sin(ph * 2) +
        this.shake * 0.0045 * n(23, 2),
      this.sy + m * 0.0022 * n(0.38, 7) + this.shake * 0.003 * n(29, 4),
      m * 0.002 * n(0.31, 4) - a * 0.003 * Math.cos(ph),
    );
    const asp = innerWidth / innerHeight;
    c.fov =
      asp > 1.05
        ? this.fov
        : Math.min(74, (2 * Math.atan(Math.tan(this.fov * 0.48 * D) / Math.max(0.46, asp))) / D);
  }
  // ease the view toward a direction while the player is not looking around by hand
  guide(yaw, pitch, k, dt, idle) {
    if (this.calm || idle < 1.1) return;
    const e = Math.min(1, (idle - 1.1) / 1.4) * k;
    let d = yaw * D - this.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.yaw += d * (1 - Math.exp(-e * dt));
    this.pitch += (pitch * D - this.pitch) * (1 - Math.exp(-e * dt));
  }
}
