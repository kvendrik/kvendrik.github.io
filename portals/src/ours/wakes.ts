// Rings on the water where you wade: each footfall in the pool (or a puddle) starts one, and moving through the water
// leaves a trail of small ones. The floors' water shader (room.tsx, weathered) reads them from one uniform array.
// Each wake is (x, z, age in seconds, strength); a strength of 0 is a free slot.
import * as THREE from "three/webgpu";
import { abs, exp, length, sin, uniformArray, vec2 } from "three/tsl";

export const WAKES = 12;
const data = Array.from({ length: WAKES }, () => new THREE.Vector4(0, 0, 99, 0));
const born = new Float64Array(WAKES);
const scale = new Float32Array(WAKES).fill(1);
let next = 0;
export const wakeUniform = uniformArray(data, "vec4");

const now = () => performance.now() / 1000;

// A new ring at (x, z). `strength` about 1 for a stride in the pool, less for a trailing ripple or a puddle step.
export function addWake(x: number, z: number, strength = 1) {
  // reuse the oldest slot
  let i = next++ % WAKES;
  for (let k = 0; k < WAKES; k++) if (data[k].w === 0) { i = k; break; }
  data[i].set(x, z, 0, strength);
  born[i] = now();
  scale[i] = 1;
}

// Every frame: age the rings, and free the ones that have died away.
export function updateWakes() {
  const t = now();
  for (let i = 0; i < WAKES; i++) {
    if (data[i].w === 0) continue;
    const age = t - born[i];
    data[i].z = age;
    if (age > 5) data[i].set(0, 0, 99, 0);
  }
}
export function clearWakes() {
  for (const d of data) d.set(0, 0, 99, 0);
}

// The slope the wakes add at a point on the water (xz): each a few wave crests running out from where it began,
// spreading and fading, the leading crest strongest.
export function wakeSlope(pxz: any) {
  let slope: any = vec2(0);
  for (let i = 0; i < WAKES; i++) {
    const q = wakeUniform.element(i) as any;
    const off = pxz.sub(q.xy) as any;
    const d = length(off) as any;
    const age = q.z as any;
    const w = d.sub(age.mul(0.62).add(0.06)) as any;
    const amp = sin(w.mul(26))
      .mul(exp(abs(w).mul(-5)))
      .mul(exp(age.mul(-0.9)))
      .mul(q.w)
      .div(d.mul(2.2).add(0.5)) as any;
    slope = slope.add(off.div(d.max(0.001)).mul(amp));
  }
  return slope;
}

// For checks and the dev panel.
(globalThis as unknown as { __addWake: typeof addWake }).__addWake = addWake;
