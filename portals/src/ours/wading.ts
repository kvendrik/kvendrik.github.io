// Wading in the cistern's pool, for the game (index.tsx) and the workshop's walk (shared/engine/walk.tsx `ground`):
// slower going in the water, a wading stride instead of a footstep, a plunge stepping or dropping in, rings on the water
// at every stride and a trail of small ones while moving, and the water stirred by the legs.
import { CISTERN, inPool, inStairPool, STAIRHALL, styleNamed } from "../29-portal/world";
import { plunge, wade, wadeStir } from "../29-portal/sound";
import { addWake, updateWakes } from "./wakes";
import type { WalkGround } from "../shared/engine/walk";

// How deep the water is round the feet (0 out of it).
export function waterDepth(roomName: string, x: number, z: number, feetY: number) {
  // (The stair hall's pools too.)
  if (roomName === "stairhall") return inStairPool(x, z, -0.05) ? Math.max(0, STAIRHALL.water - feetY) : 0;
  // (the studio: by the room's style, a level's own; a level without the cistern's pool has none: CISTERN.pool far away)
  if (styleNamed(roomName) !== "cistern" || !inPool(x, z, -0.05)) return 0;
  return Math.max(0, CISTERN.water - feetY);
}

const st = { inWater: false, trail: 0 };
// Water drags at the legs: knee-deep, about 60% of the pace.
export const wadeSlow = (depth: number) => (depth > 0.15 ? 1 - Math.min(0.42, depth * 0.95) : 1);

// A stride in the water: the sound and a ring where that foot went down.
export function wadeStride(x: number, z: number, yaw: number, side: number, depth: number, speed: number, hard = 1) {
  wade(hard, depth, speed / 2);
  const rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  addWake(x + rx * side * 0.17 + fx * 0.12, z + rz * side * 0.17 + fz * 0.12, 1);
}
// Dropping or stepping into the water.
export function wadePlunge(x: number, z: number, strength = 1) {
  plunge(strength);
  addWake(x, z, 1.8 * strength);
}

// Every frame. Returns the depth.
export function wadeFrame(roomName: string, x: number, z: number, feetY: number, yaw: number, speed: number, grounded: boolean, dt: number) {
  const depth = waterDepth(roomName, x, z, feetY);
  const inWater = grounded && depth > 0.15;
  if (inWater && !st.inWater && speed > 0.4) wadePlunge(x, z, Math.min(1, 0.5 + speed / 4));
  st.inWater = inWater;
  // the trail: small rings pushed ahead of the legs as they move through the water
  st.trail -= dt;
  if (inWater && speed > 0.35 && st.trail <= 0) {
    st.trail = 0.17;
    addWake(x - Math.sin(yaw) * 0.32 + (Math.random() - 0.5) * 0.1, z - Math.cos(yaw) * 0.32 + (Math.random() - 0.5) * 0.1, 0.28 * Math.min(1, speed / 2.5));
  }
  wadeStir(speed, inWater);
  updateWakes();
  return depth;
}

// The same for the engine's walker (the workshop's walk through a room).
export function walkGround(roomName: () => string): WalkGround {
  return {
    slow: (p, h) => wadeSlow(waterDepth(roomName(), p.x, p.z, h)),
    stride: (p, h, yaw, side, speed) => {
      const d = waterDepth(roomName(), p.x, p.z, h);
      if (d <= 0.15) return false;
      wadeStride(p.x, p.z, yaw, side, d, speed, 0.9 + Math.min(1, speed / 4) * 0.3);
      return true;
    },
    landed: (p, h, fall) => {
      const d = waterDepth(roomName(), p.x, p.z, h);
      if (d <= 0.15) return false;
      wadePlunge(p.x, p.z, Math.min(1.5, 0.6 + fall / 8));
      st.inWater = true;
      return true;
    },
    frame: (p, h, yaw, speed, grounded, dt) => void wadeFrame(roomName(), p.x, p.z, h, yaw, speed, grounded, dt)
  };
}
