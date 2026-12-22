"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { clear, preload } from "suspend-react";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as THREE from "three/webgpu";
import {
  abs,
  atan,
  attribute,
  cameraPosition,
  cameraViewMatrix,
  dot,
  exp,
  float,
  floor,
  fract,
  hash,
  length,
  max,
  min,
  mix,
  normalize,
  normalMap,
  normalWorld,
  positionWorld,
  pow,
  reflect,
  select,
  sin,
  smoothstep,
  step,
  texture,
  time,
  uniform,
  vec2,
  vec3,
  vec4
} from "three/tsl";
import { useDispose } from "../shared/engine/dispose";
import { airAmount, airTint } from "../shared/engine/Post";
import { scenePhase, useQuality } from "../shared/engine/quality";
import type { QualityTier } from "../shared/engine/types";
import { loadRetried, suspendRetried } from "../shared/engine/retry";
import { buildBirds } from "./birds";
import { bakeGround, puddles, type Ground } from "./grime";
import { isTouch } from "./touch";
import { buildPlants, DETAIL_LAYER, plantMaterials, sunColour, sunDirection, throughLeaf, windAmount } from "./plants";
import { buildPipes } from "./pipes";
import { brickPier, lantern, plainBox, seenFaces, stoneBox } from "./shapes";
import { cisternMoss, mossField } from "../ours/cisternMoss";
import { cisternProps, cisternTextures, doorway, ENTRY_DOOR, entryDoor, entryDustMesh, forgetCisternTextures, SHADOW_ONLY_LAYER, shadowBlockers, type CisternTextures } from "./cistern";
import { levelHas, livePuddles } from "../ours/levelLive";
import { CISTERN, FLAG_ROW, inPool, inStairPool, ROOMS, roomsBuilt, STAIRHALL, styleOf, type Box, type Kind, type Room, type RoomName } from "./world";
import { lookOf } from "../ours/styles.data"; // Studio M5: the style as data (its light, water, dust, sky)
import { onStyle } from "../ours/styleLive"; // Studio M5: a style tuned live sets the lights again
import { asRoomShape, buildStairhall, stairDoor, stairhallProps } from "./stairhall";
import { chamberCarvings, chamberGeometry } from "./sideChamber";
import { wakeSlope } from "../ours/wakes";

/* eslint-disable @typescript-eslint/no-explicit-any -- TSL's node types do not model every operator. */

// The rooms themselves, all built at load and shown one at a time: their materials from CC0 scans, weathered (moss along
// the walls' feet and on the ledges, damp and streaks down the walls), what has grown over them (plants.ts), and one
// light rig (a sun or moon with its soft shadow, a sky and ground fill, a bounce off the lit floor, two lamps) set to
// each room's light. Every room's boxes are merged into one mesh per material, so a room is a handful of draws.

const ROOT = "assets/29-portal";
// A touch screen takes every scan at 1k, made offline (portal/1k): sixteen 2k maps with their mips are some 350 MB of a
// phone tab's memory, and 42 MB to download. Shrinking them on a canvas at load still decoded each at 2k first, a spike
// in-app browsers on phones did not survive.
// Port (memory): the normal and roughness maps are 1k everywhere (at play distance, tiled, they look the same, at a quarter
// of the memory); a phone takes the colour at 1k too.
const sized = (file: string) =>
  (isTouch() || /_(nor_gl|nor|rough)_2k\./.test(file)) && file.includes("_2k.") ? file.replace(`${ROOT}/`, `${ROOT}/1k/`).replace("_2k.", "_1k.") : file;
const FILES = {
  concrete: `${ROOT}/dirty_concrete_diff_2k.jpg`,
  concreteNormal: `${ROOT}/dirty_concrete_nor_gl_2k.jpg`,
  paving: `${ROOT}/concrete_pavement_diff_2k.jpg`,
  pavingNormal: `${ROOT}/concrete_pavement_nor_gl_2k.jpg`,
  pavingRough: `${ROOT}/concrete_pavement_rough_2k.jpg`,
  oak: `${ROOT}/oak_veneer_05_diff_2k.jpg`,
  oakNormal: `${ROOT}/oak_veneer_05_nor_gl_2k.jpg`,
  oakRough: `${ROOT}/oak_veneer_05_rough_2k.jpg`,
  brick: `${ROOT}/red_brick_03_diff_2k.jpg`,
  brickNormal: `${ROOT}/red_brick_03_nor_gl_2k.jpg`,
  granite: `${ROOT}/granite_tile_diff_2k.jpg`,
  graniteNormal: `${ROOT}/granite_tile_nor_gl_2k.jpg`,
  sandstone: `${ROOT}/coast_sand_rocks_02_diff_2k.jpg`,
  sandstoneNormal: `${ROOT}/coast_sand_rocks_02_nor_gl_2k.jpg`,
  sand: `${ROOT}/sand_diff_2k.jpg`,
  sandNormal: `${ROOT}/sand_nor_2k.jpg`,
  moss: `${ROOT}/moss_diff_1k.jpg`,
  bark: `${ROOT}/bark_brown_02_diff_1k.jpg`,
  barkNormal: `${ROOT}/bark_brown_02_nor_gl_1k.jpg`
};
type Textures = Record<keyof typeof FILES, THREE.Texture>;
const COLOUR = new Set(["concrete", "paving", "oak", "brick", "granite", "sandstone", "sand", "moss", "bark"]);

// Anything still over 1k on a touch screen is shrunk at load (none is, now the 1k files exist).
const LIGHT_SIZE = 1024;
const lighter = (t: THREE.Texture) => {
  const image = t.image as HTMLImageElement | undefined;
  if (!image || !(image.width > LIGHT_SIZE)) return;
  const canvas = document.createElement("canvas");
  canvas.width = LIGHT_SIZE;
  canvas.height = Math.round((image.height / image.width) * LIGHT_SIZE);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  t.image = canvas;
};

// Port (memory): a level (the cistern, the stair hall) has its own scans (cistern.ts) and uses only these of the hall's;
// the others stand in as one pixel, never drawn.
const LEVEL_FILES: (keyof typeof FILES)[] = ["sand", "sandNormal", "moss", "bark", "barkNormal"];
let unused: THREE.DataTexture | null = null;
function useTextures(only?: (keyof typeof FILES)[]): Textures {
  const gl = useThree((s) => s.gl);
  const keys = only ?? (Object.keys(FILES) as (keyof typeof FILES)[]);
  const loaded = suspendRetried(() => Promise.all(keys.map((k) => loadRetried(new THREE.TextureLoader(), sized(FILES[k])))), ["portal-rooms", ...keys.map((k) => sized(FILES[k]))]);
  return useMemo(() => {
    const out = {} as Textures;
    unused ??= Object.assign(new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1), { needsUpdate: true });
    for (const k of Object.keys(FILES) as (keyof typeof FILES)[]) if (!keys.includes(k)) out[k] = unused;
    keys.forEach((k, i) => {
      const t = loaded[i] as THREE.Texture;
      if (isTouch()) lighter(t);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(isTouch() ? 4 : 8, (gl as any).getMaxAnisotropy?.() ?? 8);
      if (COLOUR.has(k)) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      out[k] = t;
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loaded once.
  }, [loaded, gl]);
}

// Texture coordinates from the world, by which way a face points: every box is square to the axes.
const worldUv = () => {
  const n = abs(normalWorld) as any;
  return select(n.x.greaterThan(0.5), positionWorld.zy, select(n.y.greaterThan(0.5), positionWorld.xz, positionWorld.xy)) as any;
};
// Along a face, whichever way it points (z on a wall facing x, x otherwise).
const along = () => select((abs(normalWorld) as any).x.greaterThan(0.5), positionWorld.z, positionWorld.x) as any;
// Soft blotches over metres, read from a small tiling noise baked once at load rather than worked out per pixel: every
// surface of a room is drawn up to seven times a frame (the scene, its overlays, the portals' views), and two noises a
// pixel on every wall were most of the rooms' cost.
const blotches = (() => {
  const N = 256;
  const data = new Uint8Array(N * N * 4);
  const lattice = (cells: number, seed: number) => {
    const v = new Float32Array(cells * cells);
    let x = seed;
    for (let i = 0; i < v.length; i++) {
      x = (x * 16807) % 2147483647;
      v[i] = x / 2147483647;
    }
    return (u: number, w: number) => {
      const fu = u * cells;
      const fw = w * cells;
      const i0 = Math.floor(fu);
      const j0 = Math.floor(fw);
      const tu = fu - i0;
      const tw = fw - j0;
      const su = tu * tu * (3 - 2 * tu);
      const sw = tw * tw * (3 - 2 * tw);
      const at = (i: number, j: number) => v[(((j % cells) + cells) % cells) * cells + (((i % cells) + cells) % cells)];
      const a = at(i0, j0) + (at(i0 + 1, j0) - at(i0, j0)) * su;
      const b = at(i0, j0 + 1) + (at(i0 + 1, j0 + 1) - at(i0, j0 + 1)) * su;
      return a + (b - a) * sw;
    };
  };
  // Two independent noises (red and green), each four octaves.
  const octaves = [0, 1].map((k) => [4, 8, 16, 32].map((c, o) => lattice(c, 9301 + k * 131 + o * 17)));
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < 2; k++) {
        let sum = 0;
        let weight = 0;
        octaves[k].forEach((f, o) => {
          const w = 1 / (1 << o);
          sum += f(i / N, j / N) * w;
          weight += w;
        });
        data[(j * N + i) * 4 + k] = Math.round((sum / weight) * 255);
      }
      data[(j * N + i) * 4 + 3] = 255;
    }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
})();
// Stretched so the octave noise (which sits round 0.5) spans most of 0 to 1.
const blotch = (uvw: any, channel: "r" | "g" = "r") => (texture(blotches, uvw) as any)[channel].sub(0.5).mul(2.4).add(0.5).clamp(0, 1) as any;
const big = (scale: number) => blotch(worldUv().mul(scale * 0.35)) as any;
const grey = (c: any) => dot(c, vec3(0.3, 0.59, 0.11)) as any;

type Materials = Record<Exclude<Kind, "hidden">, THREE.Material>;

function standard(colour: any, normal: any, roughness: any, metalness = 0) {
  const m = new THREE.MeshStandardNodeMaterial({ metalness });
  m.colorNode = colour;
  if (normal) m.normalNode = normal;
  m.roughnessNode = typeof roughness === "number" ? float(roughness) : roughness;
  return m;
}

// A floor whose puddles lie flat and mirror the room: its normal map gives way to the water's in them.
// `glint`: how much of the lights' own highlight a puddle keeps (its F0 and F90; the mirror, the traced `shine`, is not
// touched): under 1, a physical material for its specular intensity.
function wetFloor(f: { colour: any; roughness: any; shine: any; puddle: any; flat: any }, normal: any, glint = 1) {
  const n = f.flat ? mix(normal, f.flat, f.puddle) : normal;
  let m: THREE.MeshStandardNodeMaterial;
  if (glint < 1) {
    const p = new THREE.MeshPhysicalNodeMaterial({ metalness: 0 });
    p.colorNode = f.colour;
    p.normalNode = n;
    p.roughnessNode = f.roughness;
    p.specularIntensityNode = mix(float(1), float(glint), f.puddle);
    m = p;
  } else m = standard(f.colour, n, f.roughness);
  if (f.flat) m.emissiveNode = f.shine;
  return m;
}

// Board-formed concrete: tie holes every 1.2 by 0.9 m and a darker line where each pour began.
function formwork(w: any) {
  const cell = fract(w.div(vec2(1.2, 0.9)).add(vec2(0.5, 0.5))) as any;
  const hole = float(1).sub(smoothstep(0.012, 0.022, length(cell.sub(0.5).mul(vec2(1.2, 0.9))))) as any;
  const pour = float(1).sub(
    smoothstep(
      0.0,
      0.02,
      abs(fract(positionWorld.y.div(1.8)).sub(0.5))
        .sub(0.49)
        .abs()
    )
  ) as any;
  return float(1)
    .sub(hole.mul(0.4))
    .mul(float(1).sub(pour.mul(0.18).mul(float(1).sub(smoothstep(0.85, 1.0, normalWorld.y))))) as any;
}

// The brick scan: 14 courses a repeat, its joints a hair below each fourteenth (from the image, flipped as it is sampled).
// Drawn at a real 75 mm a course, so the piers can be laid to the same joints.
const BRICK = { scale: 1 / (14 * 0.075), joint: -0.0088 };

// What a room has gathered over the years. Where the ground meets anything standing on it, grime (`dirt`, its colour)
// drifts into the angle on the ground and splashes up the face from its foot, both thickest in the inside corners (the
// room's ground map, grime.ts, says how hemmed in each point is); earth is trodden out round the plants' roots; moss on
// the ground in the angles, up the faces' feet and in patches on tops; a faint shadow all the way up where two walls
// meet; water stains run down every face from its top; and the wet stands dark and glossy. Returns the weathered colour
// and roughness. `moss`, `damp` and `grime` say how much of each the room has; `tone` tints the moss.
type Weather = { moss: number | any; damp: number; grime: number; tone: [number, number, number]; dirt: [number, number, number] };
function weathered(r: Room, tex: Textures, ground: Ground, colour: any, roughness: any, w: Weather) {
  const p = positionWorld as any;
  const n = normalWorld as any;
  const up = n.y as any;
  // The map read a few centimetres out in front of a face, so a face's foot reads the ground in front of it.
  const at = p.xz.add(n.xz.mul(0.05)).sub(vec2(ground.origin.x, ground.origin.y)).div(vec2(ground.size.x, ground.size.y)) as any;
  const map = texture(ground.texture, at) as any;
  const hem = map.r as any;
  const base = map.g.mul(ground.top) as any;
  const level = smoothstep(0.5, 0.9, up) as any;
  const onGround = level.mul(float(1).sub(smoothstep(0.04, 0.12, abs(p.y.sub(base))))) as any;
  const side = float(1).sub(smoothstep(0.35, 0.6, abs(up))) as any;
  const foot = p.y.sub(base) as any;
  const ragged = blotch(worldUv().mul(1.7), "g") as any;
  const fine = blotch(worldUv().mul(7.3)) as any;
  // Grime: on the ground into the angle, and up the face from its foot, taller in the corners; ragged at its edge.
  const floorDirt = onGround.mul(smoothstep(0.07, 0.42, hem.mul(ragged.mul(0.9).add(0.6)).add(fine.sub(0.5).mul(0.1)))) as any;
  const band = hem.mul(1.15).add(0.07).add(fine.sub(0.5).mul(0.1)).add(ragged.sub(0.5).mul(0.22)).max(0.02) as any;
  const faceDirt = side.mul(float(1).sub(smoothstep(band.mul(0.2), band, foot))).mul(step(-0.05, foot)) as any;
  const grime = max(floorDirt, faceDirt).mul(w.grime).clamp(0, 1) as any;
  const earth = onGround.mul(smoothstep(0.06, 0.45, map.b.add(fine.sub(0.5).mul(0.35)))) as any;
  // Moss: in the angles on the ground, up the faces' feet, in patches on ledges and tops.
  const patch = blotch(worldUv().mul(0.3).add(0.37), "g") as any;
  const scan = texture(tex.moss, worldUv().mul(0.9)).rgb as any;
  const floorMoss = onGround.mul(smoothstep(0.15, 0.55, hem)) as any;
  const footMoss = side.mul(float(1).sub(smoothstep(0.0, band.mul(1.6), foot))) as any;
  const topMoss = level
    .mul(smoothstep(0.1, 0.3, p.y))
    .mul(float(1).sub(onGround.mul(0.5)))
    .mul(0.7) as any;
  const where = max(max(floorMoss, footMoss), max(topMoss, earth.mul(0.6))) as any;
  const cover = smoothstep(0.35, 0.6, where.mul(1.15).sub(float(1).sub(patch).mul(0.85)).add(grey(scan).sub(0.3).mul(0.6)))
    .mul(smoothstep(0.02, 0.2, where))
    .mul(w.moss) as any;
  const mossColour = scan.mul(vec3(...w.tone)) as any;
  // Stains: dark streaks run down from the top of each face (from a ledge, a sill, the wall's head), long and broken.
  const top = attribute("aTop", "float") as any;
  const streak = texture(blotches, vec2(along().mul(1.4), p.y.mul(0.05))).r as any;
  const stains = side.mul(smoothstep(0.52, 0.78, streak.add(fine.sub(0.5).mul(0.12)))).mul(exp(top.sub(p.y).max(0).mul(-0.3)).mul(0.75).add(0.25)) as any;
  const corner = side.mul(smoothstep(0.4, 0.8, hem)).mul(0.4) as any;
  const dark = float(1).sub(stains.mul(0.32).add(corner).add(footMoss.mul(0.2)).mul(w.damp)) as any;
  const dirt = vec3(...w.dirt).mul(fine.mul(0.5).add(0.75)) as any;
  const soil = vec3(0.1, 0.075, 0.05).mul(fine.mul(0.5).add(0.75)) as any;
  // Standing water: a damp darkened rim where the map is wet, a puddle where it is deep, mirror-smooth and reflecting the
  // room (a cube captured at load, box-projected onto the room so the walls and lamps sit where they should), stirred by
  // drops falling into it. The mirror is the cube; the lights' own highlight is kept at roughness 0.1, since at 0.015 the
  // hall's low sun glinting in a puddle overflowed the half-float frame and the bloom spread it over the whole screen.
  const wetness = map.a as any;
  const damp = level.mul(smoothstep(0.06, 0.4, wetness.add(fine.sub(0.5).mul(0.12)))) as any;
  let puddle: any = float(0);
  let shine: any = vec3(0);
  let flat: any = null;
  const pool = ground.reflection;
  if (pool) {
    puddle = level.mul(smoothstep(0.3, 0.4, wetness.add(ragged.sub(0.5).mul(0.2)).add(fine.sub(0.5).mul(0.05))));
    // Rings spreading from where drops land: each a short wave travelling out, fading as it goes.
    const ring = (c: any, t: any) => {
      const off = p.xz.sub(c) as any;
      const d = length(off) as any;
      const w = d.sub(t.mul(0.34)) as any;
      const amp = sin(w.mul(75))
        .mul(exp(abs(w).mul(-28)))
        .mul(float(1).sub(t).mul(float(1).sub(t))) as any;
      return off.div(d.max(0.001)).mul(amp) as any;
    };
    let slope: any = vec2(0);
    pool.ripples.forEach((q, i) => {
      slope = slope.add(ring(vec2(q.x, q.z), fract(time.div(1.7 + (i % 5) * 0.47).add(i * 0.37))));
    });
    if (pool.rain) {
      const cell = floor(p.xz.mul(2.4)) as any;
      const h = hash(cell.x.mul(57).add(cell.y.mul(113))) as any;
      const centre = cell.add(vec2(h.mul(0.5).add(0.25), fract(h.mul(13.7)).mul(0.5).add(0.25))).div(2.4) as any;
      slope = slope.add(ring(centre, fract(time.mul(0.85).add(h.mul(7)))).mul(pool.rain(p.x, p.z)));
    }
    // Port: rings where you wade or step in a puddle (ours/wakes.ts).
    slope = slope.add(wakeSlope(p.xz).mul(1.1));
    const N = normalize(vec3(slope.x.mul(-0.5), 1, slope.y.mul(-0.5))) as any;
    const V = normalize(p.sub(cameraPosition)) as any;
    const R = reflect(V, N).add(vec3(1e-5, 1e-5, 1e-5)) as any;
    // The reflected ray traced to the room's box: the wall it meets (its own scan, lit by a rough tint, brighter higher
    // up), the sky where it leaves through an opening or over the walls, and every lamp it passes close to.
    const far = max(vec3(pool.max.x, pool.max.y, pool.max.z).sub(p).div(R), vec3(pool.min.x, pool.min.y, pool.min.z).sub(p).div(R)) as any;
    const t = min(min(far.x, far.y), far.z) as any;
    const hit = p.add(R.mul(t)) as any;
    const onX = step(far.x, t.add(1e-4)) as any;
    const onY = step(far.y, t.add(1e-4)).mul(float(1).sub(onX)) as any;
    const face = select(onX.greaterThan(0.5), hit.zy, select(onY.greaterThan(0.5), hit.xz, hit.xy)) as any;
    const height = pool.max.y - pool.min.y;
    let env: any = texture(pool.wall, face.mul(pool.scale))
      .rgb.mul(vec3(...pool.tint))
      .mul(smoothstep(-0.5, height, hit.y).mul(0.6).add(0.55));
    const sky = mix(skyLow, skyHigh, smoothstep(0, 0.7, R.y)).mul(skyGlow.mul(0.5).add(0.5)) as any;
    let open: any = step(pool.wallTop, hit.y);
    for (const o of r.openings) {
      const [ua, va] = ([0, 1, 2] as const).filter((x) => x !== o.axis);
      const at = (v: any, k: number) => (k === 0 ? v.x : k === 1 ? v.y : v.z) as any;
      // Port: the temples' holes in the roof are seen softened in their water, a bright sky disc fading at its edges
      // (rippled by the drops), not a hard white rectangle; the other rooms' are as they were.
      const soft = lookOf(r)?.water.holeSoft ?? (r.name === "stairhall" ? 0.35 : 0); // (Studio M5: the style's, data/styles)
      const edge = (lo: number, x: any, hi: number) => (soft ? smoothstep(lo - soft * 0.2, lo + soft, x).mul(float(1).sub(smoothstep(hi - soft, hi + soft * 0.2, x))) : step(lo, x).mul(step(x, hi))) as any;
      // Port: and in the cistern a hole in the roof is a round bright disc of sky, soft-edged, not the hole's hard square.
      const disc = !!lookOf(r)?.water.holeDisc && o.axis === 1;
      const half = Math.min(o.u[1] - o.u[0], o.v[1] - o.v[0]) / 2;
      const round = disc ? (float(1).sub(smoothstep(0, half * 1.3, vec2(at(hit, ua).sub((o.u[0] + o.u[1]) / 2), at(hit, va).sub((o.v[0] + o.v[1]) / 2)).length())) as any) : null;
      const inside = (round ?? edge(o.u[0], at(hit, ua), o.u[1]).mul(edge(o.v[0], at(hit, va), o.v[1]))).mul(float(1).sub(smoothstep(0.03, 0.12, abs(at(hit, o.axis).sub(o.at))))) as any;
      open = max(open, inside);
    }
    // (Port: the cistern's a warm, dimmer sky: bright in the dark water, not a white tile.)
    // (Playtest 8: still read as a glowing orb lying in a puddle, under the bloom. Dimmer: a pale smudge of sky.)
    const holeSky = lookOf(r)?.water.holeSky; // (Studio M5: the style's; the cistern's 0.17, 0.165, 0.15)
    env = mix(env, holeSky ? sky.mul(vec3(holeSky.r, holeSky.g, holeSky.b)) : r.name === "stairhall" ? sky.mul(0.55) : sky, open.clamp(0, 1));
    for (const l of pool.lamps) {
      const to = vec3(l.at.x, l.at.y, l.at.z).sub(p) as any;
      const ahead = dot(to, R).max(0) as any;
      const miss = dot(to, to).sub(ahead.mul(ahead)).max(0) as any;
      env = env.add(
        vec3(...l.colour)
          .mul(exp(miss.div(-l.size * l.size)))
          .mul(step(0.01, ahead))
      );
    }
    const facing = dot(N, V.negate()).clamp(0, 1) as any;
    const fresnel = float(0.07).add(pow(float(1).sub(facing), float(4)).mul(0.93)) as any;
    shine = env.mul(fresnel.mul(1.8)).mul(puddle.add(damp.mul(float(1).sub(puddle)).mul(0.2))) as any;
    flat = normalize(cameraViewMatrix.mul(vec4(N, 0)).xyz) as any;
  }
  // Rust weeping from the pipes' joints: a streak down the wall behind, widening as it goes, and a stain on the floor.
  let rust: any = float(0);
  for (const d of ground.drips) {
    const below = float(d.wall.y).sub(p.y) as any;
    const width = below.mul(0.015).add(0.035).add(fine.sub(0.5).mul(0.03)) as any;
    const across = length(p.xz.sub(vec2(d.wall.x, d.wall.z))) as any;
    rust = rust.add(
      side
        .mul(float(1).sub(smoothstep(width.mul(0.3), width, across)))
        .mul(step(0, below))
        .mul(exp(below.mul(-0.4)))
    );
    const spot = length(p.xz.sub(vec2(d.floor.x, d.floor.z))) as any;
    rust = rust.add(onGround.mul(float(1).sub(smoothstep(0.05, 0.4, spot.add(fine.sub(0.5).mul(0.25))))).mul(0.7));
  }
  rust = rust.mul(fine.mul(0.7).add(0.5)).clamp(0, 1);
  const base0 = mix(mix(mix(colour.mul(dark), dirt, grime.mul(0.9)), soil, earth.mul(0.9)), vec3(0.24, 0.11, 0.045), rust.mul(0.7)) as any;
  const rough = typeof roughness === "number" ? float(roughness) : roughness;
  return {
    colour: mix(base0, mossColour, cover)
      .mul(float(1).sub(damp.mul(0.35)))
      .mul(float(1).sub(puddle.mul(0.45))) as any,
    // (Port, the opening: the cistern's puddles a little less sharp; see its floor in cisternMaterials.)
    roughness: mix(mix(mix(rough, float(0.95), max(grime.mul(0.7), max(cover, earth))), float(0.3), damp), float(lookOf(r)?.water.puddleRoughness ?? 0.1), puddle) as any,
    // For a floor: the puddles' reflection (as emissive) and their flat, rippled normal (view space) where they are.
    shine,
    puddle,
    flat
  };
}

function materialsFor(r: Room, tex: Textures, ground: Ground, ctex: CisternTextures | null): Materials {
  // (the studio: drawn by its style, the level's own or the room's name: world.ts styleOf)
  const name: RoomName = styleOf(r);
  const w = worldUv();
  const glow = new THREE.MeshBasicNodeMaterial();
  glow.colorNode = vec3(6, 3.4, 1.4);
  const soilColour = (moss: number) => {
    const s = texture(tex.sand, positionWorld.xz.mul(0.6)).rgb as any;
    const base = grey(s)
      .mul(vec3(0.3, 0.21, 0.14))
      .mul(mix(float(0.7), float(1.1), big(1.4))) as any;
    return weathered(r, tex, ground, base, 0.95, { moss, damp: 0, grime: 0, tone: [0.55, 0.65, 0.4], dirt: [0.1, 0.08, 0.06] });
  };
  const soil = (moss: number) => {
    const s = soilColour(moss);
    return standard(s.colour, normalMap(texture(tex.sandNormal, positionWorld.xz.mul(0.6)), vec2(1.2)), s.roughness);
  };
  // Still water: black, glossy, a slow shiver across it.
  const water = new THREE.MeshStandardNodeMaterial({ roughness: 0.04, metalness: 0 });
  water.colorNode = vec3(0.004, 0.006, 0.008);
  water.normalNode = normalMap(texture(tex.sandNormal, positionWorld.xz.mul(0.35).add(vec2(time.mul(0.012), time.mul(0.007)))), vec2(0.08)) as any;
  if (name === "hall") {
    const s = w.mul(0.42) as any;
    const scan = texture(tex.concrete, s).rgb as any;
    const plain = mix(vec3(0.36), vec3(grey(scan)), 0.5)
      .mul(1.25)
      .mul(mix(float(0.86), float(1.08), big(0.16))) as any;
    const hallDirt: [number, number, number] = [0.13, 0.11, 0.085];
    const walls = weathered(r, tex, ground, plain.mul(formwork(w)), 0.88, { moss: 0.85, damp: 1, grime: 1, tone: [0.5, 0.62, 0.32], dirt: hallDirt });
    const wall = standard(walls.colour, normalMap(texture(tex.concreteNormal, s), vec2(0.8)), walls.roughness);
    // Pilasters and beams: the same concrete cast finer and smoother, a shade darker.
    const a = w.mul(0.7) as any;
    const accents = weathered(r, tex, ground, mix(vec3(0.3), vec3(grey(texture(tex.concrete, a).rgb)), 0.4).mul(1.15), 0.8, { moss: 0.6, damp: 1, grime: 1, tone: [0.5, 0.62, 0.32], dirt: hallDirt });
    const accent = standard(accents.colour, normalMap(texture(tex.concreteNormal, a), vec2(0.5)), accents.roughness);
    const f = positionWorld.xz.mul(0.3) as any;
    const floors = weathered(
      r,
      tex,
      ground,
      texture(tex.paving, f)
        .rgb.mul(vec3(0.95, 0.92, 0.88))
        .mul(mix(float(0.82), float(1.08), big(0.22))),
      texture(tex.pavingRough, f)
        .r.mul(0.55)
        .add(mix(float(0.1), float(0.45), smoothstep(0.35, 0.7, big(0.22)))),
      { moss: 1, damp: 0.6, grime: 1, tone: [0.55, 0.66, 0.34], dirt: hallDirt }
    );
    const floor = wetFloor(floors, normalMap(texture(tex.pavingNormal, f), vec2(0.6)));
    const trim = standard(vec3(0.08), null, 0.6);
    return { wall, floor, block: wall, accent, trim, soil: soil(0.6), water, glow };
  }
  if (name === "gallery") {
    // White plaster: the concrete scan reduced to a faint mottle on near-white, a little green damp at the foot.
    const s = w.mul(0.3) as any;
    const mottle = grey(texture(tex.concrete, s).rgb) as any;
    const walls = weathered(
      r,
      tex,
      ground,
      vec3(0.86, 0.85, 0.83)
        .mul(mottle.mul(0.12).add(0.94))
        .mul(mix(float(0.96), float(1.02), big(0.2))),
      0.92,
      { moss: 0.35, damp: 0.25, grime: 0.35, tone: [0.7, 0.8, 0.55], dirt: [0.42, 0.4, 0.36] }
    );
    const wall = standard(walls.colour, normalMap(texture(tex.concreteNormal, s), vec2(0.15)), walls.roughness);
    // Oak boards 20 cm wide running along x, each 2.4 m long with its ends staggered row by row, each board its own
    // shade and its own stretch of the veneer.
    const row = positionWorld.z.div(0.2).floor() as any;
    const shift = hash(row).mul(2.4) as any;
    const board = positionWorld.x.add(shift).div(2.4).floor() as any;
    const seam = max(
      float(1).sub(
        smoothstep(
          0.0,
          0.03,
          abs(fract(positionWorld.z.div(0.2)).sub(0.5))
            .sub(0.5)
            .abs()
        )
      ),
      float(1).sub(
        smoothstep(
          0.0,
          0.0025,
          abs(fract(positionWorld.x.add(shift).div(2.4)).sub(0.5))
            .sub(0.5)
            .abs()
        )
      )
    ) as any;
    const tone = hash(row.mul(31).add(board.mul(7)))
      .mul(0.22)
      .add(0.9) as any;
    const f = positionWorld.xz.mul(vec2(0.25, 0.5)).add(vec2(board.mul(0.37), row.mul(0.11))) as any;
    const floor = standard(
      texture(tex.oak, f)
        .rgb.mul(vec3(1.05, 1.0, 0.95))
        .mul(tone)
        .mul(float(1).sub(seam.mul(0.55))),
      normalMap(texture(tex.oakNormal, f), vec2(0.7)),
      texture(tex.oakRough, f).r.mul(0.6).add(0.12).add(seam.mul(0.3))
    );
    // Oak beams and planters, the grain along their length.
    const g = vec2(positionWorld.z.mul(0.25), positionWorld.x.add(positionWorld.y).mul(0.5)) as any;
    const accent = standard(texture(tex.oak, g).rgb.mul(vec3(0.78, 0.68, 0.56)), normalMap(texture(tex.oakNormal, g), vec2(0.6)), texture(tex.oakRough, g).r.mul(0.5).add(0.3));
    const block = standard(vec3(0.8, 0.79, 0.77), null, 0.7);
    // The window frames: dark bronze.
    const trim = standard(vec3(0.05, 0.045, 0.04), null, 0.4, 0.6);
    return { wall, floor, block, accent, trim, soil: soil(0.3), water, glow };
  }
  if (name === "night") {
    // Brick at its real size (75 mm a course), each repeat of the scan a little different in tone.
    const s = w.mul(BRICK.scale) as any;
    const nightDirt: [number, number, number] = [0.07, 0.055, 0.045];
    const bricks = weathered(r, tex, ground, texture(tex.brick, s).rgb.mul(mix(float(0.72), float(1.05), big(0.12))), 0.85, {
      moss: 0.9,
      damp: 1,
      grime: 1,
      tone: [0.45, 0.58, 0.32],
      dirt: nightDirt
    });
    const brick = standard(bricks.colour, normalMap(texture(tex.brickNormal, s), vec2(1.1)), bricks.roughness);
    const f = positionWorld.xz.mul(0.28) as any;
    // Polished granite: dark, glossy, the lamps and the moon gleaming in it; mossy and dull along the walls, wet under
    // the open slot.
    const floors = weathered(r, tex, ground, texture(tex.granite, f).rgb.mul(0.55), mix(float(0.06), float(0.22), big(0.3)), {
      moss: 0.8,
      damp: 0.5,
      grime: 1,
      tone: [0.4, 0.52, 0.3],
      dirt: nightDirt
    });
    const floor = wetFloor(floors, normalMap(texture(tex.graniteNormal, f), vec2(0.4)));
    // Pale limestone dressings: the sandstone scan, greyed and lightened, finer.
    const a = w.mul(0.5) as any;
    const stones = weathered(r, tex, ground, mix(vec3(grey(texture(tex.sandstone, a).rgb)), vec3(0.62, 0.6, 0.56), 0.5).mul(1.05), 0.8, {
      moss: 0.7,
      damp: 1,
      grime: 1,
      tone: [0.45, 0.58, 0.32],
      dirt: nightDirt
    });
    const accent = standard(stones.colour, normalMap(texture(tex.sandstoneNormal, a), vec2(0.6)), stones.roughness);
    const trim = standard(vec3(0.045, 0.04, 0.035), null, 0.55, 0.5);
    // The lanterns' warm pools, worked out in these materials alone (real lights would cost every room's every surface):
    // each a point of light falling off with distance, on what faces it.
    let pools: any = float(0);
    for (const l of r.sconces) {
      const c = new THREE.Vector3(...l.at).addScaledVector(new THREE.Vector3(...l.out), 0.27).add(new THREE.Vector3(0, -0.1, 0));
      const to = vec3(c.x, c.y, c.z).sub(positionWorld) as any;
      const d2 = dot(to, to) as any;
      pools = pools.add(
        dot(normalWorld, normalize(to))
          .max(0)
          .mul(float(3.8).div(d2.add(0.12)))
          .mul(float(1).sub(smoothstep(9, 30, d2)))
      );
    }
    const warm = vec3(1, 0.56, 0.24).mul(pools) as any;
    for (const m of [brick, floor, accent, trim]) (m as THREE.MeshStandardNodeMaterial).emissiveNode = ((m as THREE.MeshStandardNodeMaterial).colorNode as any).mul(warm);
    floor.emissiveNode = (floor.emissiveNode as any).add(floors.shine);
    return { wall: brick, floor, block: brick, accent, trim, soil: soil(0.8), water, glow };
  }
  if (name === "cistern" && ctex) return cisternMaterials(r, tex, ground, ctex, soil(0.7), glow);
  if (name === "stairhall" && ctex) return stairMaterials(r, tex, ground, ctex, soil(0.7), glow);
  const s = w.mul(0.22) as any;
  const courtDirt: [number, number, number] = [0.3, 0.22, 0.15];
  const stone = weathered(
    r,
    tex,
    ground,
    // The scan's coastal rock, warmed and paled toward a dry honey sandstone (its own green algae greyed out).
    mix(vec3(grey(texture(tex.sandstone, s).rgb)).mul(vec3(1.25, 1.0, 0.72)), vec3(0.62, 0.48, 0.32), 0.3).mul(mix(float(0.85), float(1.1), big(0.1))),
    0.92,
    { moss: 0.35, damp: 0.6, grime: 1, tone: [0.62, 0.66, 0.38], dirt: courtDirt }
  );
  const sandstone = standard(stone.colour, normalMap(texture(tex.sandstoneNormal, s), vec2(1.2)), stone.roughness);
  const a = w.mul(0.45) as any;
  const pale = weathered(r, tex, ground, mix(vec3(grey(texture(tex.sandstone, a).rgb)), vec3(0.8, 0.72, 0.6), 0.6), 0.85, {
    moss: 0.3,
    damp: 0.6,
    grime: 0.8,
    tone: [0.62, 0.66, 0.38],
    dirt: courtDirt
  });
  const accent = standard(pale.colour, normalMap(texture(tex.sandstoneNormal, a), vec2(0.7)), pale.roughness);
  // Flagstones of the same sandstone, worn smooth and pale, laid in rows of flags of every length (world.ts's layout),
  // each cut from its own part of the scan and its own shade; dust and sand packed in the joints, the flags' edges worn
  // darker into them.
  const p = positionWorld as any;
  const row = floor(p.z.div(FLAG_ROW)) as any;
  const rowHash = (k: number) => fract(sin(row.mul(k)).mul(43758.5453)) as any;
  const length = rowHash(12.9898).mul(0.55).add(0.65) as any;
  const u = p.x.add(rowHash(78.233).mul(length)).div(length) as any;
  const flag = floor(u) as any;
  const fu = fract(u) as any;
  const fv = fract(p.z.div(FLAG_ROW)) as any;
  const toJoint = min(min(fu, float(1).sub(fu)).mul(length), min(fv, float(1).sub(fv)).mul(FLAG_ROW)) as any;
  const id = fract(sin(flag.mul(37.13).add(row.mul(91.71))).mul(43758.5453)) as any;
  const fuv = p.xz.mul(0.42).add(vec2(id.mul(3.7), id.mul(5.3))) as any;
  const cut = grey(texture(tex.sandstone, fuv).rgb) as any;
  // Some flags greyer and darker (a different bed of the stone), stains spread over several, sun-bleached patches.
  const odd = smoothstep(0.88, 0.9, fract(id.mul(7.31))) as any;
  const stain = smoothstep(0.5, 0.85, blotch(p.xz.mul(0.16), "g")) as any;
  const honey = mix(vec3(cut).mul(vec3(1.3, 1.08, 0.82)), vec3(0.74, 0.62, 0.47), 0.5) as any;
  const flagColour = mix(honey, honey.mul(vec3(0.84, 0.86, 0.9)), odd)
    .mul(id.mul(0.22).add(0.86))
    .mul(mix(float(0.86), float(1.06), big(0.12)))
    .mul(float(1).sub(stain.mul(0.2))) as any;
  const fine = blotch(worldUv().mul(9)) as any;
  const joint = float(1).sub(smoothstep(0.005, 0.016, toJoint.add(fine.sub(0.5).mul(0.012)))) as any;
  const arris = float(1)
    .sub(smoothstep(0.012, 0.06, toJoint))
    .mul(0.16) as any;
  const sand = texture(tex.sand, p.xz.mul(0.35)).rgb.mul(vec3(0.62, 0.55, 0.45)) as any;
  const floors = weathered(r, tex, ground, mix(flagColour.mul(float(1).sub(arris)), sand, joint), mix(float(0.78), float(0.97), joint), {
    moss: 0.4,
    damp: 0.3,
    grime: 1,
    tone: [0.66, 0.68, 0.4],
    dirt: courtDirt
  });
  const paving = wetFloor(floors, normalMap(texture(tex.sandstoneNormal, fuv), vec2(0.45)));
  return { wall: sandstone, floor: paving, block: sandstone, accent, trim: sandstone, soil: soil(0.12), water, glow };
}

// The cistern: walls of dark weathered ashlar (its moulded course every three metres set to start at the walk), damp
// and mossy, streaked from every ledge; piers, lintels, the gallery and the fallen block of pale lichened limestone; the floor
// and the sunken court paved in the same, puddled where the rain comes in. (No water, so no caustics, now.)
function cisternMaterials(r: Room, tex: Textures, ground: Ground, ctex: CisternTextures, soil: THREE.Material, glow: THREE.Material): Materials {
  const w = worldUv() as any;
  const dirt: [number, number, number] = [0.075, 0.07, 0.055];
  const tone: [number, number, number] = [0.44, 0.46, 0.24]; // (olive, toward the room's warm light: never lime)
  const P = positionWorld as any;
  // Port (user, round 4: more moss, lush where the sun reaches, sparse in the dark): how near a point is to where the sun
  // comes in through the holes in the roof. Its ray up the sun to the roof, and how far that lands from each hole: `lit`
  // in the light itself, `nearLit` the damp warm ground and walls round it.
  const sunAt = P.xz.add(vec2(0.22, 0.34).mul(float(CISTERN.roof).sub(P.y))) as any;
  let lit: any = float(0);
  let nearLit: any = float(0);
  // (Port, env: the sun's patch as a rounded, lobed shape, not the hole's square: the distance to the hole's box rounded at
  // the corners and wavered by a slow noise, so the bare stone in the light and the moss round it never run in a straight line.)
  const waver = blotch(sunAt.mul(0.37).add(vec2(0.13, 0.58)), "g").sub(0.5).mul(1.1).add(blotch(sunAt.mul(1.3).add(0.29)).sub(0.5).mul(0.3)) as any;
  for (const [x0, x1, z0, z1] of [CISTERN.oculus, CISTERN.collapse, CISTERN.lightHole, CISTERN.galleryHole, CISTERN.shrineHole]) {
    const d = vec2(max(float(x0).sub(sunAt.x), sunAt.x.sub(x1)), max(float(z0).sub(sunAt.y), sunAt.y.sub(z1))) as any;
    const out = length(max(d, vec2(0))).add(min(max(d.x, d.y), 0)).add(waver) as any;
    lit = max(lit, float(1).sub(smoothstep(-0.2, 0.5, out)));
    nearLit = max(nearLit, float(1).sub(smoothstep(0.0, 4.5, out)));
  }
  // (moss grows round the light, not in it: where the sun lands all day it dries, and the stone shows warm)
  const mossy = nearLit.mul(1.1).add(0.45).mul(float(1).sub(lit.mul(0.85))) as any;
  // (Port, round 4: the scanned clumps' field, ours/cisternMoss.ts: where they grow, with a halo; the lure's ring bare.)
  const MF = mossField();
  const fieldAt = (xz: any) => texture(MF.texture!, xz.sub(vec2(MF.x0, MF.z0)).div(vec2(MF.w, MF.d))).r as any;
  const lureBare = smoothstep(1.55, 2.15, length(P.xz.sub(vec2(CISTERN.lure[0], CISTERN.lure[2])))) as any;
  // Port (user, round 4: the walls): coursed ashlar, laid from the plain block scan at its own scale (2.3 m a tile, four
  // courses of about 0.58 m), each course slid along by its own amount (the scan's joints lie at these heights, so the cut
  // falls in a joint) and given its own shade, as stone from different beds: no repeat to see, no stretched blocks.
  const tile = 2.3;
  const cv = P.y.sub(CISTERN.walk).div(tile) as any;
  const fv = fract(cv) as any;
  const band = step(0.172, fv).add(step(0.428, fv)).add(step(0.688, fv)).add(step(0.928, fv)) as any;
  const course = cv.floor().mul(4).add(band) as any;
  const cuv = vec2(along().div(tile).add(hash(course.mul(1.37).add(4.1)).mul(9.7)), cv) as any;
  const side = float(1).sub(smoothstep(0.35, 0.6, abs(normalWorld.y))) as any;
  const coursed = texture(ctex.stone, cuv).rgb.mul(hash(course.mul(2.91).add(0.7)).mul(0.2).add(0.86)) as any;
  const flatScan = texture(ctex.stone, w.div(tile)).rgb as any;
  let wallStone: any = mix(flatScan, coursed, side).mul(vec3(0.84, 0.77, 0.64)).mul(mix(float(0.8), float(1.06), big(0.12)));
  // (coordinator, round 4: the walls tile and read flat at this size) stone from different beds: a slow warm/cool drift
  // along each course, and here and there a block-sized patch darker or paler (a replaced stone, a long stain), soft-edged
  // so it never cuts a block in two
  const drift = blotch(vec2(along().mul(0.11).add(course.mul(0.53)), course.mul(0.071)), "g") as any;
  wallStone = wallStone.mul(mix(vec3(0.9, 0.93, 1.0), vec3(1.07, 1.0, 0.9), drift));
  const cellU = along().mul(0.85).add(hash(course.mul(5.3)).mul(3.1)) as any;
  const cellPick = hash(cellU.floor().add(course.mul(17.0))) as any;
  const cellEdge = smoothstep(0.0, 0.22, fract(cellU)).mul(smoothstep(1.0, 0.78, fract(cellU))) as any;
  const odd = cellEdge.mul(side).mul(step(0.88, cellPick)) as any;
  wallStone = mix(wallStone, wallStone.mul(mix(float(0.62), float(1.18), step(0.95, cellPick))), odd.mul(0.75));
  // water that has run down for centuries: from under each hole in the roof and from the cornice, long dark streaks,
  // greening where the light reaches them
  const runTex = texture(blotches, vec2(along().mul(1.7), P.y.mul(0.035))).r as any;
  const runs = side.mul(smoothstep(0.5, 0.74, runTex)).mul(nearLit.mul(0.85).add(smoothstep(CISTERN.roof - 4, CISTERN.roof - 0.5, P.y).mul(0.35))) as any;
  wallStone = mix(wallStone, wallStone.mul(vec3(0.5, 0.52, 0.46)), runs.mul(0.7));
  // rising damp: darker, cooler and greener up the foot of the walls to a wavering tide-line, salts blooming pale along it
  const tideAt = float(CISTERN.walk + 1.15).add(blotch(vec2(along().mul(0.21), 0.37)).sub(0.5).mul(0.9)) as any;
  const wet = float(1).sub(smoothstep(tideAt.sub(0.35), tideAt, P.y)).mul(side) as any;
  const salts = smoothstep(0.12, 0.0, abs(P.y.sub(tideAt).sub(0.04))).mul(side).mul(smoothstep(0.35, 0.75, blotch(vec2(along().mul(1.3), P.y.mul(2.1))))) as any;
  wallStone = mix(wallStone, wallStone.mul(vec3(0.6, 0.64, 0.58)), wet.mul(0.8));
  wallStone = mix(wallStone, vec3(0.6, 0.58, 0.52), salts.mul(0.45));
  // smoke and age high up, where no light has reached in centuries; less where the sun comes in
  wallStone = wallStone.mul(float(1).sub(smoothstep(5.5, CISTERN.roof, P.y).mul(0.32).mul(float(1).sub(nearLit.mul(0.6)))));
  // a string course at the gallery's height, carved: a smoother pale band with a groove above and below
  const courseLine = abs(P.y.sub(CISTERN.gallery.top + 0.12)) as any;
  const stringBand = float(1).sub(smoothstep(0.1, 0.13, courseLine)).mul(side) as any;
  const groove = smoothstep(0.03, 0.0, abs(courseLine.sub(0.135))).mul(side) as any;
  wallStone = mix(wallStone, texture(ctex.stone, vec2(along().div(3.1), P.y.div(3.1))).rgb.mul(vec3(0.82, 0.78, 0.7)), stringBand.mul(0.85)).mul(float(1).sub(groove.mul(0.6)));
  const walls = weathered(r, tex, ground, wallStone, mix(texture(ctex.stoneRough, w.div(tile)).r, texture(ctex.stoneRough, cuv).r, side).mul(0.45).add(0.45).sub(wet.mul(0.12)), {
    moss: mossy,
    damp: 1,
    grime: 1,
    tone,
    dirt
  });
  // moss up the wall's foot where the floor in front of it is mossy (the clumps' field), into the joints first, one or two
  // courses high; and in the runs where the sun reaches
  {
    const front = fieldAt(P.xz.add(normalWorld.xz.mul(0.45))) as any;
    const crack = smoothstep(0.36, 0.2, grey(texture(ctex.stone, cuv).rgb)) as any;
    const high = P.y.sub(CISTERN.walk) as any;
    const climb = float(1).sub(smoothstep(front.mul(0.9), front.mul(1.9).add(0.05), high)).mul(step(-0.05, high)) as any;
    const scanM = texture(tex.moss, vec2(along(), P.y).mul(0.9)).rgb.mul(vec3(...tone)).mul(0.85) as any;
    const amt = climb.mul(crack.mul(0.7).add(0.35)).mul(front.mul(1.4).min(1)).add(runs.mul(nearLit).mul(0.5)).mul(side).clamp(0, 0.85) as any;
    walls.colour = mix(walls.colour, scanM, amt);
  }
  const wallNormal = normalMap(texture(ctex.stoneNormal, cuv), vec2(1.15)) as any;
  const wall = standard(walls.colour, select(side.greaterThan(0.5), wallNormal, normalMap(texture(ctex.stoneNormal, w.div(tile)), vec2(1.0))), walls.roughness);
  const a = w.div(2.4).add(vec2(0.37, 0.11)) as any;
  const stones = weathered(r, tex, ground, texture(ctex.stone, a).rgb.mul(vec3(0.86, 0.86, 0.82)).mul(mix(float(0.8), float(1.04), big(0.2))), texture(ctex.stoneRough, a).r.mul(0.4).add(0.5), {
    moss: mossy.mul(0.9),
    damp: 1,
    grime: 1,
    tone,
    dirt
  });
  const accent = standard(stones.colour, normalMap(texture(ctex.stoneNormal, a), vec2(1.0)), stones.roughness);
  const f = w.div(3).add(vec2(0.21, 0.63)) as any;
  const floors = weathered(
    r,
    tex,
    ground,
    texture(ctex.stone, f).rgb.mul(vec3(0.88, 0.81, 0.7)).mul(mix(float(0.74), float(1.0), big(0.25))),
    texture(ctex.stoneRough, f)
      .r.mul(0.35)
      .add(mix(float(0.3), float(0.6), smoothstep(0.35, 0.7, big(0.25)))),
    { moss: mossy.mul(0.8).mul(lureBare), damp: 0.7, grime: 1, tone, dirt }
  );
  // Port (user, round 4: more moss): moss in the floor's joints and hollows, thick round where the sun lands, thin in the
  // dark, and a soft green bloom on the damp stone in the light itself.
  {
    const crevice = smoothstep(0.34, 0.2, grey(texture(ctex.stone, f).rgb)) as any;
    const patchy = smoothstep(0.3, 0.7, blotch(P.xz.mul(0.23).add(0.61), "g")) as any;
    const mossScan = texture(tex.moss, P.xz.mul(0.8)).rgb.mul(vec3(...tone)).mul(0.78) as any; // (not neon in the sun)
    const near = fieldAt(P.xz) as any; // round the scanned clumps: thick in the joints, a soft halo on the stone
    const amount = crevice
      .mul(nearLit.mul(0.85).add(0.12).add(near.mul(1.2)))
      .mul(patchy.mul(0.7).add(0.3))
            .add(near.mul(near).mul(0.45))
      .clamp(0, 0.85)
      .mul(lureBare)
      .mul(float(1).sub(lit.mul(0.8))) as any;
    floors.colour = mix(floors.colour, mossScan, amount.mul(smoothstep(0.5, 0.9, normalWorld.y)));
  }
  // (Port, the opening: the lamp nearest the entry, 12.8 and only a stand-in for light off the sunlit stone, glinted in the
  // puddle 2-3 m ahead of the start as a pin-point, the brightest thing on screen, sparkling as the head moved and
  // flaring under the bloom: likely the user's white flash at the start. Spread wider, it was a big hot blob instead; at a
  // fifth it still burned out. The puddles keep a twentieth of the lights' highlight, a little softer (roughness 0.16,
  // above): its lamps are no lamps to see in their water (as `lamps` in the reflection, below); their mirror, the traced
  // reflection of the room and its sky, is as it was, so they read as wet as before.)
  const floor = wetFloor(floors, normalMap(texture(ctex.stoneNormal, f), vec2(0.8)), 0.05);
  const trim = standard(walls.colour.mul(0.55), null, 0.8);
  // The water: dark and green, mirroring the room; where the light comes down into it, the murk in it lit.
  const pools = weathered(r, tex, ground, vec3(0.014, 0.03, 0.026), 0.06, { moss: 0, damp: 0, grime: 0, tone, dirt });
  const water = wetFloor(pools, normalMap(texture(tex.sandNormal, positionWorld.xz.mul(0.3).add(vec2(time.mul(0.01), time.mul(0.006)))), vec2(0.06)));
  water.colorNode = (water.colorNode as any).add(vec3(0.006, 0.018, 0.015));
  // (Port: no caustics now: there is no water to throw them.)
  floor.emissiveNode = floors.shine;
  // Port (user: the ceilings looked like stretched stripes): every face turned down (the roof, the gallery's deck seen from
  // under it, the beams' and lintels' soffits) is laid slabs, not the walls' coursed ashlar: 1.6 × 1.1 m slabs along the
  // room, each its own shade, mortar joints between, sooted and damp toward the walls, salts blooming from the joints,
  // moss creeping out from the holes in the roof; and lifted a little, warm, by the light off the sunlit floor.
  {
    const p = positionWorld as any;
    const down = smoothstep(-0.45, -0.75, normalWorld.y) as any;
    const size = vec2(1.6, 1.1);
    const q = p.xz.div(size) as any;
    const cell = q.floor() as any;
    const f = fract(q) as any;
    const edge = min(min(f.x, float(1).sub(f.x)).mul(size.x), min(f.y, float(1).sub(f.y)).mul(size.y)) as any;
    const joint = float(1).sub(smoothstep(0.008, 0.03, edge)) as any;
    const shade = hash(cell.x.mul(7.1).add(cell.y.mul(13.7))).mul(0.24).add(0.82) as any;
    const slabUv = q.mul(0.42).add(vec2(hash(cell.x.add(cell.y.mul(3.1))), hash(cell.y.add(cell.x.mul(5.3))))) as any;
    const slab = texture(ctex.stone, slabUv).rgb.mul(vec3(0.72, 0.71, 0.67)).mul(shade) as any;
    const wallward = float(1).sub(smoothstep(0.0, 2.2, min(float(CISTERN.hall.x).sub(abs(p.x)), float(CISTERN.hall.z).sub(abs(p.z))))) as any;
    const salts = float(1).sub(smoothstep(0.02, 0.16, edge)).mul(smoothstep(0.45, 0.8, big(1.1))) as any;
    let holes: any = float(0);
    for (const [x0, x1, z0, z1] of [CISTERN.oculus, CISTERN.collapse, CISTERN.lightHole, CISTERN.galleryHole, CISTERN.shrineHole]) {
      const out = max(max(float(x0).sub(p.x), p.x.sub(x1)), max(float(z0).sub(p.z), p.z.sub(z1))) as any;
      holes = max(holes, float(1).sub(smoothstep(0.0, 1.3, out)));
    }
    let ceiling: any = slab.mul(float(1).sub(joint.mul(0.55))).mul(float(1).sub(wallward.mul(0.4)));
    ceiling = mix(ceiling, vec3(0.62, 0.6, 0.53), salts.mul(0.35));
    ceiling = mix(ceiling, vec3(0.16, 0.21, 0.09), holes.mul(smoothstep(0.3, 0.7, big(2.2))).mul(0.7));
    const ceilingNormal = normalMap(texture(ctex.stoneNormal, slabUv), vec2(0.7)) as any;
    for (const m of [wall, accent] as THREE.MeshStandardNodeMaterial[]) {
      m.colorNode = mix(m.colorNode as any, ceiling, down) as any;
      m.normalNode = select(down.greaterThan(0.5), ceilingNormal, m.normalNode as any) as any;
      m.emissiveNode = ceiling.mul(vec3(0.07, 0.06, 0.045)).mul(down) as any;
    }
  }
  // Dappled sun (env idea 1): a leaf-shadow gobo over every pool of sun.
  {
    const p = positionWorld as any;
    // Dappled sun, as a leaf-shadow gobo: each point the sun reaches through a hole is traced back up the sun to the
    // canopy's height over the roof, and the fig's leaves there (two scales of blotches: big soft masses, small sharp
    // gaps) decide whether it is lit. Traced along the sun, the flecks stretch along it as real ones do, sharp where
    // the gap is small, soft where it is big. Only inside each hole's sun footprint, and only the sun's share is cut.
    const dir = new THREE.Vector3(0.22, 1, 0.34);
    const roof = CISTERN.roof;
    const t = float(roof + 1.6).sub(p.y).max(0) as any;
    const q = p.xz.add(vec2(dir.x, dir.z).mul(t)) as any;
    const h = p.xz.add(vec2(dir.x, dir.z).mul(float(roof).sub(p.y).max(0))) as any;
    const masses = blotch(q.mul(0.55), "g") as any;
    const leaves = blotch(q.mul(2.3)) as any;
    const twigs = blotch(q.mul(6.1).add(vec2(0.31, 0.77)), "g") as any;
    const open = masses.mul(0.55).add(leaves.mul(0.33)).add(twigs.mul(0.12)) as any;
    // Port (env, user: the patch under the oculus "too square"): the crown hangs over each hole's rim, so the leaves close
    // in toward its edges, by a lobed, wavering amount: what light comes through is an irregular dapple that thins out
    // before the hole's square edge, never a square pool.
    const rimWaver = blotch(h.mul(0.8).add(vec2(0.41, 0.07)), "g").sub(0.5).add(blotch(h.mul(2.1).add(0.63)).sub(0.5).mul(0.5)) as any;
    let cut: any = float(0);
    for (const [x0, x1, z0, z1] of [CISTERN.oculus, CISTERN.collapse, CISTERN.lightHole, CISTERN.galleryHole, CISTERN.shrineHole]) {
      const inside = smoothstep(x0 - 0.15, x0 + 0.25, h.x)
        .mul(float(1).sub(smoothstep(x1 - 0.25, x1 + 0.15, h.x)))
        .mul(smoothstep(z0 - 0.15, z0 + 0.25, h.y))
        .mul(float(1).sub(smoothstep(z1 - 0.25, z1 + 0.15, h.y))) as any;
      const half = Math.min(x1 - x0, z1 - z0) / 2;
      const fromRim = min(min(h.x.sub(x0), float(x1).sub(h.x)), min(h.y.sub(z0), float(z1).sub(h.y))).div(half) as any;
      const shut = float(1).sub(smoothstep(0.05, 0.75, fromRim.add(rimWaver.mul(0.6)))) as any;
      // Big gaps soft-edged (the sun's disc blurs them), small ones sharp: the edge's width follows the gap's size.
      const gap = smoothstep(float(0.5), float(0.53).add(masses.mul(0.08)), open.sub(shut.mul(0.32))) as any;
      cut = max(cut, inside.mul(float(1).sub(gap)));
    }
    // Port (env): a leaf's shadow takes away the sun, and only the sun: it is laid on the sun's shadow (the only light that
    // casts one), not on the stone's colour. Dimming the colour dimmed the room's fill and bounce with it, so the shaded
    // flecks went darker than the unlit paving round the pool: a dark square stain with the sun's flecks pale inside it.
    const sunThrough = float(1).sub(cut.mul(0.9)) as any;
    for (const m of [floor, wall, accent] as THREE.MeshStandardNodeMaterial[]) {
      (m as any).receivedShadowNode = (shadow: any) => shadow.mul(sunThrough);
    }
  }
  return { wall, floor, block: wall, accent, trim, soil, water, glow };
}

// Port: the cistern's side chamber (sideChamber.ts): its own stone, darker, smoother and cooler than the hall's, bare
// ashlar to the crown (the old plaster is gone: see the walls below), streaked and damp. Light thrown up off its pool where the shaft
// lands, as caustics, only in the chamber. A dark polished floor; the stela the dark stone; the bowls old clay.
function chamberMaterials(r: Room, ctex: CisternTextures) {
  const p = positionWorld as any;
  const w = worldUv() as any;
  const S = CISTERN.side;
  const s = w.div(3).sub(vec2(0, CISTERN.walk / 3)) as any;
  const scan = texture(ctex.wall, s).rgb as any;
  const stone = scan.mul(vec3(0.64, 0.66, 0.7)).mul(mix(float(0.86), float(1.0), big(0.2))) as any;
  // Caustics: veins of light off the water round the island, on the faces turned to it, brightest near.
  const at = vec3(S.altar[0], CISTERN.water, S.altar[2]) as any;
  const to = at.sub(p) as any;
  const d2 = dot(to, to) as any;
  const facing = dot(normalWorld, normalize(to)).max(0) as any;
  const above = smoothstep(CISTERN.water - 0.05, CISTERN.water + 0.25, p.y) as any;
  const inside = smoothstep(S.arch.x[1] - 0.3, S.arch.x[1] + 0.2, p.x) as any;
  // (Polish review: broad, slow veins, so they read as light on the stone, not a shimmer.)
  const a = (texture(blotches, w.mul(0.28).add(vec2(time.mul(0.009), time.mul(0.006)))) as any).r as any;
  const b = (texture(blotches, w.mul(0.36).add(vec2(time.mul(-0.007), time.mul(0.01))).add(0.31)) as any).g as any;
  const veins = pow(float(1).sub(abs(a.sub(b)).mul(3.5)).clamp(0, 1), float(3)) as any;
  const sun = new THREE.Color(r.sun.colour);
  // (Faint, and only low down near the water: the light thrown up is weak, the shaft is the light here.)
  const low = float(1).sub(smoothstep(1.2, 3.2, p.y)) as any;
  const caustic = vec3(sun.r, sun.g * 0.98, sun.b * 0.9).mul(facing.mul(above).mul(inside).mul(low).mul(float(1.2).div(d2.add(2.5))).mul(veins.mul(0.9).add(0.04))) as any;
  // Port (env, user: "this pattern in the room with the altar is weird. it repeats and im not sure what im looking at...
  // it should look like stone"): the lime plaster lost in patches is gone. Its losses came from one noise tiled every 1.8 m,
  // so the same dark "continents" marched round every face. Now the chamber is its own dark ashlar to the vault: the scan
  // laid on each of the eight faces, and on each course of the vault, slid along by its own amount (the cut falls in a
  // corner or a course's joint), each a shade of its own; weathered by gravity: streaks run down from under the vault's
  // first course and from each course's lip, lime weeping pale at their heads, rising damp at the foot with salts along
  // its tide-line, soot toward the crown.
  const sideOn = float(1).sub(smoothstep(0.35, 0.6, abs(normalWorld.y))) as any;
  // (Method `.floor()`, not the import: this function has a `floor` material of its own further down.)
  const sector = atan(p.z.sub(S.centre[1]), p.x.sub(S.centre[0])).div(Math.PI / 4).add(0.5).floor() as any;
  const ring = p.y.sub(S.wallTop).div(S.course).floor().max(-1) as any;
  const shift = hash(sector.mul(3.7).add(ring.mul(11.3)).add(1.9)).mul(9.1) as any;
  const runU = along().add(shift) as any;
  const ws = select(sideOn.greaterThan(0.5), vec2(runU, p.y.sub(CISTERN.walk)), p.xz.add(vec2(shift, shift.mul(0.7)))).div(3) as any;
  let wallStone: any = texture(ctex.wall, ws)
    .rgb.mul(vec3(0.64, 0.66, 0.7))
    .mul(hash(sector.mul(5.1).add(ring.mul(2.3)).add(0.4)).mul(0.16).add(0.88))
    .mul(mix(float(0.88), float(1.04), big(0.13))) as any;
  // Runs: from under the vault's first course down the wall, long and broken; on the vault, short ones under each lip.
  const streak = texture(blotches, vec2(runU.mul(0.9), p.y.mul(0.05))).r.mul(0.6).add(texture(blotches, vec2(runU.mul(2.3).add(0.4), p.y.mul(0.09))).g.mul(0.4)) as any;
  const head = select(ring.lessThan(0), float(S.wallTop), float(S.wallTop).add(ring.add(1).mul(S.course))) as any;
  const below = head.sub(p.y).max(0) as any;
  const runs = sideOn.mul(smoothstep(0.5, 0.7, streak)).mul(exp(below.mul(-0.45)).mul(0.8).add(0.2)) as any;
  wallStone = mix(wallStone, wallStone.mul(vec3(0.52, 0.55, 0.53)), runs.mul(0.65));
  const lime = sideOn.mul(smoothstep(0.6, 0.78, streak)).mul(float(1).sub(smoothstep(0.05, 0.7, below))).mul(step(ring, -0.5)) as any;
  wallStone = mix(wallStone, vec3(0.42, 0.42, 0.39), lime.mul(0.35));
  // Rising damp off the pool: darker and cooler up the foot to a wavering tide-line, salts blooming pale along it.
  const tideAt = float(CISTERN.walk + 0.95).add(blotch(vec2(runU.mul(0.21), 0.61)).sub(0.5).mul(0.6)) as any;
  const damp = float(1).sub(smoothstep(tideAt.sub(0.3), tideAt, p.y)).mul(sideOn) as any;
  // (a soft, broken bloom just under the line, not a drawn line: it read as a white squiggle round the room)
  const salts = float(1).sub(smoothstep(0.0, 0.22, abs(p.y.sub(tideAt).add(0.06)))).mul(sideOn).mul(smoothstep(0.55, 0.85, blotch(vec2(runU.mul(0.9), p.y.mul(1.4)).add(0.17)))) as any;
  wallStone = mix(wallStone, wallStone.mul(vec3(0.62, 0.66, 0.64)), damp.mul(0.75));
  wallStone = mix(wallStone, vec3(0.4, 0.4, 0.37), salts.mul(0.2));
  const foot = float(1).sub(smoothstep(CISTERN.walk, CISTERN.walk + 0.7, p.y)) as any;
  // The vault's stone sooted toward the crown.
  const wallColour = wallStone.mul(float(1).sub(smoothstep(4.4, 6.9, p.y).mul(0.3))).mul(float(1).sub(foot.mul(0.3))) as any;
  const wall = standard(wallColour, normalMap(texture(ctex.wallNormal, ws), vec2(0.45)), float(0.66).sub(damp.mul(0.14)).add(salts.add(lime).mul(0.2)));
  wall.emissiveNode = caustic.mul(wallColour).mul(1.6);
  wall.shadowSide = THREE.DoubleSide;
  wall.side = THREE.DoubleSide;
  const stela = standard(stone, normalMap(texture(ctex.wallNormal, s), vec2(0.5)), 0.6);
  stela.emissiveNode = caustic.mul(stone).mul(1.6);
  const f = p.xz.div(2.4).add(vec2(0.4, 0.2)) as any;
  const floorColour = texture(ctex.stone, f).rgb.mul(vec3(0.46, 0.47, 0.5)).mul(mix(float(0.8), float(1.0), big(0.3))) as any;
  const floor = standard(floorColour, normalMap(texture(ctex.stoneNormal, f), vec2(0.3)), 0.38);
  floor.emissiveNode = caustic.mul(floorColour).mul(1.6);
  const n = (texture(blotches, p.xz.mul(1.7)) as any).r as any;
  const clay = vec3(0.3, 0.19, 0.12).mul(n.mul(0.35).add(0.7)) as any;
  const bowl = standard(mix(clay, vec3(0.42, 0.39, 0.33), smoothstep(0.5, 0.9, normalWorld.y).mul(0.5)), null, 0.92);
  // The altar: the chamber's stone, one block; darker and damp at its foot, its top worn smooth and a little paler where
  // hands and the light have been.
  const onTop = smoothstep(0.85, 0.97, normalWorld.y) as any;
  const base = float(1).sub(smoothstep(CISTERN.walk, CISTERN.walk + 0.3, p.y)) as any;
  const altarColour = mix(stone.mul(1.08), stone.mul(1.25).add(vec3(0.03, 0.025, 0.015)), onTop).mul(float(1).sub(base.mul(0.4))) as any;
  const altar = standard(altarColour, normalMap(texture(ctex.wallNormal, s), vec2(0.4)), mix(mix(float(0.78), float(0.32), onTop), float(0.55), base));
  altar.emissiveNode = caustic.mul(altarColour).mul(1.6);
  return { wall, stela, floor, bowl, altar };
}

// The Stair Hall (stairhall.ts): the cistern's stone, but here only the pale limestone takes a portal, so everything
// else is the dark ashlar: the walls, the masonry, the landing, the rubble, and the paving underfoot (the dark stone laid
// flat, worn and puddled). The pale limestone is kept for what a portal takes (the slab by the disc, the panels). Its
// water is the cistern's.
function stairMaterials(r: Room, tex: Textures, ground: Ground, ctex: CisternTextures, soil: THREE.Material, glow: THREE.Material): Materials {
  const w = worldUv() as any;
  const dirt: [number, number, number] = [0.07, 0.065, 0.05];
  const tone: [number, number, number] = [0.42, 0.56, 0.3];
  const s = w.div(3).sub(vec2(0, STAIRHALL.walk / 3)) as any;
  const scan = texture(ctex.wall, s).rgb as any;
  const walls = weathered(r, tex, ground, scan.mul(vec3(0.9, 0.93, 0.94)).mul(mix(float(0.76), float(1.05), big(0.14))), texture(ctex.wallRough, s).r.mul(0.5).add(0.42), {
    moss: 1,
    damp: 1,
    grime: 1,
    tone,
    dirt
  });
  const wall = standard(walls.colour, normalMap(texture(ctex.wallNormal, s), vec2(1.1)), walls.roughness);
  const a = w.div(2.0).add(vec2(0.19, 0.41)) as any;
  const pale = weathered(r, tex, ground, texture(ctex.stone, a).rgb.mul(vec3(0.95, 0.94, 0.9)).mul(mix(float(0.88), float(1.08), big(0.2))), texture(ctex.stoneRough, a).r.mul(0.35).add(0.45), {
    moss: 0.35,
    damp: 0.6,
    grime: 0.6,
    tone,
    dirt
  });
  const accent = standard(pale.colour, normalMap(texture(ctex.stoneNormal, a), vec2(0.8)), pale.roughness);
  // The paving: the dark stone's scan at its own size, each repeat shifted, darker for the wet.
  const f = w.div(2.4).add(vec2(0.53, 0.17)) as any;
  const floors = weathered(
    r,
    tex,
    ground,
    texture(ctex.wall, f).rgb.mul(vec3(0.82, 0.83, 0.8)).mul(mix(float(0.72), float(1.0), big(0.25))),
    texture(ctex.wallRough, f)
      .r.mul(0.35)
      .add(mix(float(0.3), float(0.62), smoothstep(0.35, 0.7, big(0.25)))),
    { moss: 0.9, damp: 0.8, grime: 1, tone, dirt }
  );
  const floor = wetFloor(floors, normalMap(texture(ctex.wallNormal, f), vec2(0.9)));
  floor.emissiveNode = floors.shine;
  const trim = standard(walls.colour.mul(0.55), null, 0.8);
  const pools = weathered(r, tex, ground, vec3(0.014, 0.03, 0.026), 0.06, { moss: 0, damp: 0, grime: 0, tone, dirt });
  const water = wetFloor(pools, normalMap(texture(tex.sandNormal, positionWorld.xz.mul(0.3).add(vec2(time.mul(0.01), time.mul(0.006)))), vec2(0.06)));
  water.colorNode = (water.colorNode as any).add(vec3(0.006, 0.018, 0.015));
  return { wall, floor, block: wall, accent, trim, soil, water, glow };
}

// The pipes (pipes.ts), all rooms in one material, by each part's `aPaint`: rusty iron (dark mill scale eaten through to
// orange rust in blotches), copper gone to verdigris in patches, and paint (green, zinc grey, oxide red, white) chipped
// through to rust. Its blotches are in world space, so the run's joints don't show.
function pipeMaterial() {
  const m = new THREE.MeshStandardNodeMaterial();
  const kind = attribute("aPaint", "float") as any;
  const p = positionWorld as any;
  const a = blotch(vec2(p.x.add(p.z), p.y).mul(1.2)) as any;
  const b = blotch(vec2(p.x.sub(p.z), p.y).mul(4.3), "g") as any;
  const rust = mix(vec3(0.13, 0.055, 0.025), vec3(0.4, 0.18, 0.07), b) as any;
  const scaled = smoothstep(0.32, 0.7, a.add(b.mul(0.3)).sub(0.15)) as any;
  const iron = mix(vec3(0.06, 0.055, 0.05), rust, scaled) as any;
  const verdigris = smoothstep(0.5, 0.75, a) as any;
  const copper = mix(vec3(0.55, 0.3, 0.17), vec3(0.3, 0.5, 0.42), verdigris) as any;
  const paint = select(
    kind.lessThan(2.5),
    vec3(0.09, 0.17, 0.11),
    select(kind.lessThan(3.5), vec3(0.42, 0.44, 0.45), select(kind.lessThan(4.5), vec3(0.3, 0.08, 0.05), vec3(0.78, 0.78, 0.76)))
  ) as any;
  const chipped = smoothstep(0.66, 0.74, b.add(a.mul(0.25))) as any;
  const isIron = float(1).sub(step(0.5, kind)) as any;
  const isCopper = step(0.5, kind).mul(float(1).sub(step(1.5, kind))) as any;
  const painted = step(1.5, kind) as any;
  // Grime settles on their tops, and they darken underneath.
  const under = smoothstep(0.2, -0.8, normalWorld.y).mul(0.35) as any;
  m.colorNode = iron
    .mul(isIron)
    .add(copper.mul(isCopper))
    .add(mix(paint, rust, chipped).mul(painted))
    .mul(float(1).sub(under)) as any;
  m.metalnessNode = isIron
    .mul(float(0.55).sub(scaled.mul(0.45)))
    .add(isCopper.mul(float(0.9).sub(verdigris.mul(0.8))))
    .add(painted.mul(chipped.mul(0.3))) as any;
  m.roughnessNode = isIron
    .mul(mix(float(0.55), float(0.9), scaled))
    .add(isCopper.mul(mix(float(0.32), float(0.85), verdigris)))
    .add(painted.mul(mix(float(0.45), float(0.85), chipped))) as any;
  return m;
}

// How each box is drawn: stone with worn, chipped arrises (the court's sandstone heavily, the night atrium's limestone and
// the hall's concrete a little), the night atrium's piers in real brick courses, and everything else (walls, floors,
// the gallery's crisp plaster and oak) as plain boxes, only their faces that can be seen.
function shapeOf(r: Room, b: Box, i: number) {
  const seen = seenFaces(b, r.boxes);
  const tall = b.max.y - b.min.y;
  if (r.name === "night" && b.kind === "block" && tall > 5) return brickPier(b, 0.53, b.max.y, BRICK.scale, BRICK.joint, i + 1);
  const worn: Partial<Record<RoomName, Partial<Record<Kind, number>>>> = {
    court: { block: 0.075, accent: 0.04 },
    night: { accent: 0.022 },
    hall: { block: 0.012, accent: 0.01 },
    cistern: { floor: 0.03, accent: 0.045, block: 0.035 },
    stairhall: { floor: 0.03, accent: 0.03, block: 0.05 }
  };
  const radius = worn[styleOf(r)]?.[b.kind];
  return radius ? stoneBox(b, seen, radius, i + 1) : plainBox(b, seen);
}

// Where water stands in each room: under the night atrium's open slot where the rain comes in, under the joints of the
// pipes that weep, below the hall's slits where rain blows in, round the court's downpipes and its tap. The gallery is
// kept dry.
// How each wet room's walls look in its puddles: which scan, at what scale, how lit; and where the sky begins over the
// walls (the court's cornice; the others are roofed, their sky only through their openings).
const REFLECTS: Record<Exclude<RoomName, "gallery">, { wall: "concrete" | "brick" | "sandstone"; scale: number; tint: [number, number, number]; wallTop: number }> = {
  hall: { wall: "concrete", scale: 0.42, tint: [1.15, 0.8, 0.5], wallTop: 99 },
  night: { wall: "brick", scale: 1 / (14 * 0.075), tint: [0.09, 0.07, 0.09], wallTop: 99 },
  court: { wall: "sandstone", scale: 0.22, tint: [1.5, 1.2, 0.85], wallTop: 7.85 },
  // (Its own scan, not one of these: see Rooms.)
  cistern: { wall: "sandstone", scale: 1 / 3, tint: [0.55, 0.55, 0.5], wallTop: 99 },
  stairhall: { wall: "sandstone", scale: 1 / 3, tint: [0.5, 0.52, 0.5], wallTop: 99 }
};
const SPOUTS: Partial<Record<RoomName, [number, number][]>> = {
  // Where the lion heads' water falls, and drips from the roots under the collapse.
  // (Port: drips from the roots under the collapse; no fountains now.)
  cistern: [
    [2.54, 2.19],
    [4.02, 4.55],
    [4.55, 5.69],
    [1.75, 0.88],
    [-2.36, -3.24],
    // (Drops through the side chamber's oculus into its pool.)
    [CISTERN.side.oculusCentre[0] - 0.3, CISTERN.side.oculusCentre[1] - 0.2],
    [CISTERN.side.oculusCentre[0] + 0.35, CISTERN.side.oculusCentre[1] + 0.25]
  ],
  court: [
    [-7.5, 8.42],
    [1.2, 8.42],
    [11.4, -1.8],
    [3, -5.3]
  ]
};
// Port: each room's wet map, kept for the footsteps (index.tsx) to tell dry stone from a puddle.
export const wetMaps = new Map<RoomName, (x: number, z: number) => number>();
function wetFor(r: Room, drips: { floor: THREE.Vector3 }[]) {
  if (r.name === "gallery") return undefined;
  const list: [number, number, number][] = drips.map((d, i) => [d.floor.x, d.floor.z, 0.6 + ((i * 0.37) % 1) * 0.5]);
  if (r.name === "hall")
    list.push([8.0, -5.4, 1.3], [7.9, 1.9, 1.0], [8.0, 5.4, 1.2], [8.2, -1.9, 0.8], [2.4, -6.2, 1.0], [-1.6, 2.6, 1.5], [3.6, -2.4, 1.1], [-4.8, -3.2, 1.3], [0.8, -0.6, 0.7], [-6.4, 5.6, 0.9]);
  if (r.name === "court") list.push([-7.5, 8.0, 1.2], [1.2, 8.0, 1.1], [10.9, -1.8, 1.3], [3, -4.8, 1.0], [-0.5, 4.2, 1.3], [-4.2, -2.6, 1.0], [5.2, 2.6, 0.9], [9.5, -4.6, 0.8]);
  if (r.name === "stairhall") list.push([-7.6, 5.0, 1.1], [-8.0, -0.2, 0.9], [-2.0, 5.3, 1.0], [6.2, 5.0, 1.2], [7.8, -4.8, 0.9], [4.8, -5.0, 1.0], [-2.4, -6.6, 0.7], [0.8, 4.6, 0.8]);
  // (Port: and on the court, where the rain comes in under the oculus and the collapse.)
  // (Levels M7: the cistern's puddles are its level file's, room.puddles; the Levels page moves them.)
  if (styleOf(r) === "cistern") list.push(...livePuddles());
  if (r.name === "night") list.push([-4.6, 0.3, 1.4], [3.8, -0.4, 1.6], [-0.2, 2.2, 0.9], [5.8, 0.6, 0.9], [-8.8, -5.6, 0.8], [-6.5, 5.4, 1.1], [8.6, 2.2, 1.0], [-2.2, -5.4, 1.0], [0.4, 5.6, 0.9]);
  const pools = puddles(list);
  // The pool, wet through (its water is drawn as the deepest puddle there is).
  if (styleOf(r) === "cistern") return (x: number, z: number) => (inPool(x, z) ? 1 : pools(x, z));
  if (r.name === "stairhall") return (x: number, z: number) => (inStairPool(x, z) ? 1 : pools(x, z));
  if (r.name !== "night") return pools;
  // Under the slot, a long wet strip, deepest in its middle.
  return (x: number, z: number) => Math.max(pools(x, z), (Math.abs(x) < 7.4 && Math.abs(z) < 1.6 ? 1 - Math.abs(z) / 1.6 : 0) * (Math.sin(x * 1.3) * 0.3 + Math.sin(x * 0.47 + 1) * 0.4 + 0.45));
}

// The sky round everything: a gradient from the horizon up, a glow toward the sun, and stars at night.
const skyLow = uniform(new THREE.Color());
const skyHigh = uniform(new THREE.Color());
const skyGlow = uniform(1);
const skyStars = uniform(0);
const skySun = uniform(new THREE.Vector3(0, 1, 0));
const skyClouds = uniform(0);

// The heavy part of building the rooms, with no materials in it: each room's pipes, its ground map and its stone,
// merged a kind at a time. Done behind the loader, a step at a time with a break between, while the scans download: done
// in one go, it was a frame of a second or more (several on a phone), long enough for a phone to give up on the tab.
type Prepared = { pipes: ReturnType<typeof buildPipes>; ground: Ground; byKind: Map<Kind, THREE.BufferGeometry> };
async function prepareRooms(tier: QualityTier, list: Room[]) {
  // A break for the page to draw the loader (a message, not a timer, which a hidden tab holds back to a second).
  const pause = () =>
    new Promise((resolve) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = resolve;
      channel.port2.postMessage(0);
    });
  // A break whenever this has run for a few tens of milliseconds, so no frame of the loader waits long.
  let since = performance.now();
  const breathe = async () => {
    if (performance.now() - since < 25) return;
    await pause();
    since = performance.now();
  };
  const out = new Map<RoomName, Prepared>();
  for (const r of list) {
    const pipes = buildPipes(r.name, tier);
    await breathe();
    const wet = wetFor(r, pipes.drips);
    if (wet) wetMaps.set(r.name, wet);
    const ground = bakeGround(r, wet);
    ground.drips.push(...pipes.drips);
    await breathe();
    // One mesh a material: every box of that kind, merged.
    const lists = new Map<Kind, THREE.BufferGeometry[]>();
    const put = (kind: Kind, g: THREE.BufferGeometry) => {
      const list = lists.get(kind) ?? [];
      list.push(g);
      lists.set(kind, list);
    };
    for (let i = 0; i < r.boxes.length; i++) {
      const b = r.boxes[i];
      if (b.kind === "hidden") continue;
      put(b.kind, shapeOf(r, b, i));
      await breathe();
    }
    for (const l of r.sconces) {
      const parts = lantern(new THREE.Vector3(...l.at), new THREE.Vector3(...l.out), l.at[1] + 0.3);
      parts.iron.forEach((g) => put("trim", g));
      parts.glass.forEach((g) => put("glow", g));
    }
    const byKind = new Map<Kind, THREE.BufferGeometry>();
    for (const [kind, list] of lists) {
      byKind.set(kind, mergeGeometries(list)!);
      list.forEach((x) => x.dispose());
    }
    out.set(r.name, { pipes, ground, byKind });
    await breathe();
  }
  return out;
}

// `extra`: rooms built besides the game's own (a level being made), each shown by its name like the rest.
export function Rooms({ name, extra }: { name: RoomName; extra?: Room[] }) {
  // Plants are counted by the tier the visit started on, so Auto stepping down never rebuilds them.
  const { tier } = useQuality();
  const startTier = useRef(tier).current;
  // Started before the scans are asked for, so the two go on together. Taken once a visit (the next visit builds again:
  // what this one took is disposed when it ends).
  // Port (memory): a level is built alone; the hall's rooms only for the hall (its rooms switch in place).
  const list = useRef(roomsBuilt(extra)).current;
  const buildKey = useMemo(() => ["portal-build", startTier, ...list.map((r) => r.name)] as string[], [startTier, list]);
  preload(() => prepareRooms(startTier, list), buildKey);
  const tex = useTextures(extra?.length ? LEVEL_FILES : undefined);
  const prepared = useRef<Map<RoomName, Prepared> | null>(null);
  if (!prepared.current) prepared.current = suspendRetried(() => prepareRooms(startTier, list), buildKey);
  useEffect(() => clear(buildKey), [buildKey]);
  const { scene, gl } = useThree();
  const parts = useMemo(() => {
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const groups = new Map<RoomName, THREE.Group>();
    // The stair hall's door, ring and daylight, stepped each frame; its carving, disposed with the rest.
    const stairUpdate: (() => void)[] = [];
    const stairDispose: (() => void)[] = [];
    const plants = plantMaterials({ colour: tex.bark, normal: tex.barkNormal });
    // The cistern's scans, arriving in the background (cistern.ts).
    // The cistern's scans, arriving in the background (cistern.ts), only when it is built.
    let ctex: CisternTextures | null = null;
    if (list.some((r) => styleOf(r) === "cistern" || r.name === "stairhall")) {
      forgetCisternTextures();
      ctex = cisternTextures(Math.min(isTouch() ? 4 : 8, (gl as any).getMaxAnisotropy?.() ?? 8));
      textures.push(...Object.values(ctex));
    }
    materials.push(...Object.values(plants));
    const pipe = pipeMaterial();
    materials.push(pipe);
    for (const r of list) {
      const { pipes, ground, byKind } = prepared.current!.get(r.name)!;
      // What its puddles reflect: the room's box, its walls, sky and lamps (see `weathered`).
      if (r.name !== "gallery") {
        const look = REFLECTS[styleOf(r) as Exclude<RoomName, "gallery">] ?? REFLECTS.cistern;
        ground.reflection = {
          min: r.inside.min.clone(),
          max: r.inside.max.clone().setY(Math.min(r.inside.max.y, 14)),
          wall: (styleOf(r) === "cistern" || r.name === "stairhall") && ctex ? ctex.wall : tex[look.wall],
          scale: look.scale,
          tint: look.tint,
          wallTop: look.wallTop,
          lamps: [
            ...r.sconces.map((l) => ({
              at: new THREE.Vector3(...l.at).addScaledVector(new THREE.Vector3(...l.out), 0.27).add(new THREE.Vector3(0, -0.1, 0)),
              colour: [9, 4.6, 1.8] as [number, number, number],
              size: 0.12
            })),
            // (The cistern's lamps are no lamps to see in a puddle: they stand for light off the sunlit stone. Its brazier,
            // once the one flame in its water, is gone, and its reflection with it: playtest 8, a bright orb in a puddle
            // by the gallery with nothing above it to cast it.)
            ...(r.name === "stairhall" ? r.lamps.slice(1) : lookOf(r) && !lookOf(r)!.water.lampsInPuddles ? [] : r.lamps).map((l) => ({ at: new THREE.Vector3(...l.pos), colour: [7, 3.6, 1.5] as [number, number, number], size: 0.2 }))
          ],
          ripples: [...pipes.drips.map((d) => d.floor), ...(SPOUTS[r.name] ?? []).map(([x, z]) => new THREE.Vector3(x, 0, z))].slice(0, 10),
          rain:
            r.name === "night"
              ? (x: any, z: any) => smoothstep(1.3, 0.9, abs(z)).mul(smoothstep(7.2, 6.8, abs(x)))
              : // Port: the cistern's water is stirred by drops only under the holes in the roof (the oculus and the
                // collapse), most where the hole is and fading out just past its edge; elsewhere it lies still.
                styleOf(r) === "cistern"
                ? (x: any, z: any) =>
                    [CISTERN.oculus, CISTERN.collapse, CISTERN.lightHole, CISTERN.side.oculus]
                      .map(([x0, x1, z0, z1]) => {
                        const out = max(max(float(x0).sub(x), x.sub(x1)), max(float(z0).sub(z), z.sub(z1))) as any;
                        return smoothstep(0.45, -0.1, out);
                      })
                      .reduce((a: any, b: any) => max(a, b))
                      .mul(lookOf(r)?.water.ripples ?? 0.85)
                : // The stair hall's: under its oculus and collapse too.
                  r.name === "stairhall"
                  ? (x: any, z: any) =>
                      [STAIRHALL.oculus, STAIRHALL.collapse]
                        .map(([x0, x1, z0, z1]) => {
                          const out = max(max(float(x0).sub(x), x.sub(x1)), max(float(z0).sub(z), z.sub(z1))) as any;
                          return smoothstep(0.45, -0.1, out);
                        })
                        .reduce((a: any, b: any) => max(a, b))
                        .mul(0.7)
                  : undefined
        };
      }
      const m = materialsFor(r, tex, ground, ctex);
      materials.push(...new Set(Object.values(m)));
      const group = new THREE.Group();
      for (const [kind, g] of byKind) {
        geometries.push(g);
        const mesh = new THREE.Mesh(g, m[kind as Exclude<Kind, "hidden">]);
        mesh.castShadow = kind !== "glow" && kind !== "water";
        mesh.receiveShadow = kind !== "glow";
        group.add(mesh);
      }
      if (pipes.geometry) {
        geometries.push(pipes.geometry);
        const mesh = new THREE.Mesh(pipes.geometry, pipe);
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      }
      const grown = buildPlants(r, plants, m.block, startTier, ground);
      ground.finish();
      textures.push(ground.texture);
      geometries.push(...grown.geometries);
      group.add(grown.group);
      if (styleOf(r) === "cistern") {
        // (The studio: the cistern's own parts go by what the level holds, levelLive.ts levelHas: the shipped cistern
        // holds them all; a new level only its doorways.)
        const has = levelHas();
        // Port: the daylight beyond both doorways (the way out, and the way in, the same), and the slab that shuts the way in.
        // (a doorway, with its width: a new level's entry can be only a spot on the floor)
        for (const d of [CISTERN.exit, CISTERN.entry]) {
          if (!d?.width) continue;
          const out = doorway(d);
          geometries.push(out.geometry);
          materials.push(out.material);
          group.add(out.mesh, out.light);
          if (d === CISTERN.entry && has.slab) ENTRY_DOOR.light = out.light;
        }
        // Port: the side chamber: its walls and vault, floor, stela, bowls, its pool's water, and its carvings.
        if (ctex && has.side) {
          const cm = chamberMaterials(r, ctex);
          materials.push(cm.wall, cm.stela, cm.floor, cm.bowl, cm.altar);
          const cg = chamberGeometry();
          for (const [g, mat] of [
            [cg.walls, cm.wall],
            [cg.vault, cm.wall],
            [cg.floor, cm.floor],
            [cg.stela, cm.stela],
            [cg.altar, cm.altar],
            ...cg.bowls.map((g) => [g, cm.bowl])
          ] as [THREE.BufferGeometry, THREE.Material][]) {
            geometries.push(g);
            const mesh = new THREE.Mesh(g, mat);
            mesh.castShadow = mesh.receiveShadow = true;
            group.add(mesh);
          }
          const { pool, water } = CISTERN;
          const sheet = plainBox({ min: new THREE.Vector3(pool.x[0], water - 0.01, pool.z[0]), max: new THREE.Vector3(pool.x[1], water, pool.z[1]), kind: "water" }, [false, false, false, true, false, false]);
          geometries.push(sheet);
          const surface = new THREE.Mesh(sheet, m.water);
          surface.receiveShadow = true;
          group.add(surface);
          for (const c of chamberCarvings({ colour: ctex.wall, normal: ctex.wallNormal, rough: ctex.wallRough }, isTouch() ? 4 : 8)) {
            geometries.push(c.mesh.geometry);
            materials.push(c.material);
            c.mesh.castShadow = false;
            c.mesh.receiveShadow = true;
            group.add(c.mesh);
          }
        }
        if (has.slab) {
          const slab = entryDoor(m.wall, m.trim);
          asRoomShape(slab.geometry, 0.6);
          geometries.push(slab.geometry);
          group.add(slab.mesh);
          if (slab.skirt) {
            asRoomShape(slab.skirt.geometry, 0.86);
            geometries.push(slab.skirt.geometry);
            group.add(slab.skirt);
          }
        }
        // Port (playtest 5, 7): stone only the sun's shadow sees, closing the cracks it shone through (cistern.ts).
        // (the cistern's hall and side chamber: a level with the side chamber is the cistern's hall)
        if (has.side) {
          const blockers = shadowBlockers();
          geometries.push(blockers.geometry);
          materials.push(blockers.material);
          group.add(blockers.mesh);
        }
        ENTRY_DOOR.light && (ENTRY_DOOR.light.intensity = ENTRY_DOOR.glow * ENTRY_DOOR.open);
        // Port: the dust the slab shakes from the lintel as it shuts (doorLoop.ts lets it go).
        if (has.slab) {
          const dust = entryDustMesh();
          geometries.push(dust.geometry);
          materials.push(dust.material);
          group.add(dust.mesh);
        }
      }
      if (r.name === "stairhall") {
        // The pools' water: each of its rectangles at the water's height.
        const top = [false, false, false, true, false, false];
        const sheets = STAIRHALL.pool.map(([x0, x1, z0, z1]) => plainBox({ min: new THREE.Vector3(x0, STAIRHALL.water - 0.01, z0), max: new THREE.Vector3(x1, STAIRHALL.water, z1), kind: "water" }, top));
        const sheet = mergeGeometries(sheets)!;
        sheets.forEach((g) => g.dispose());
        geometries.push(sheet);
        const surface = new THREE.Mesh(sheet, m.water);
        surface.receiveShadow = true;
        group.add(surface);
        const dressing = buildStairhall({ block: m.block, accent: m.accent, glow: m.glow }, ctex, isTouch() ? 4 : 8);
        geometries.push(...dressing.geometries);
        materials.push(...dressing.materials);
        group.add(dressing.group);
        stairUpdate.push(dressing.update);
        stairDispose.push(dressing.dispose);
      }
      if (r.name === "court") {
        const birds = buildBirds(startTier === "low" ? 14 : 26);
        geometries.push(birds.geometry);
        materials.push(birds.material);
        group.add(birds.mesh);
      }
      group.visible = false;
      groups.set(r.name, group);
    }
    const skyGeometry = new THREE.SphereGeometry(140, 48, 24);
    geometries.push(skyGeometry);
    const sky = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
    {
      const d = normalize(positionWorld) as any;
      const toSun = dot(d, skySun).max(0) as any;
      const cell = floor(d.mul(420)) as any;
      const star = hash(dot(cell, vec3(1, 57, 113))) as any;
      const twinkle = sin(time.mul(star.mul(3).add(1)).add(star.mul(40)))
        .mul(0.35)
        .add(0.65) as any;
      const stars = smoothstep(0.9965, 1, star)
        .mul(twinkle)
        .mul(smoothstep(0.05, 0.3, d.y))
        .mul(skyStars)
        .mul(2.5) as any;
      const clear = mix(skyLow as any, skyHigh as any, smoothstep(-0.05, 0.55, d.y))
        .mul(skyGlow.mul(0.5).add(0.5))
        .add((skyLow as any).mul(toSun.pow(12).mul(skyGlow).mul(2)))
        .add(vec3(0.8, 0.85, 1).mul(stars))
        .add(vec3(0.9, 0.95, 1).mul(smoothstep(0.9995, 0.9998, toSun).mul(skyStars).mul(4))) as any;
      // Clouds: fair-weather heaps on a sheet high overhead, drifting, from the baked noise at three sizes; bright and
      // a little warm where the sun is behind the eye, greyer underneath and in their thick middles, thinning to wisps
      // toward the horizon.
      const sheet = d.xz.div(d.y.max(0.03).add(0.1)).mul(0.45) as any;
      const drift = vec2(time.mul(0.0035), time.mul(0.0012)) as any;
      const heap = (texture(blotches, sheet.add(drift)) as any).r
        .mul(0.58)
        .add((texture(blotches, sheet.mul(2.9).add(drift.mul(1.7)).add(0.31)) as any).g.mul(0.28))
        .add((texture(blotches, sheet.mul(8.3).add(drift.mul(2.6)).add(0.7)) as any).r.mul(0.14)) as any;
      const cover = smoothstep(0.5, 0.68, heap)
        .mul(smoothstep(0.02, 0.2, d.y))
        .mul(skyClouds) as any;
      const thick = smoothstep(0.56, 0.8, heap) as any;
      const lit = mix(vec3(1.0, 0.97, 0.93), skyLow as any, 0.25)
        .mul(toSun.pow(3).mul(0.5).add(1.05))
        .mul(skyGlow.mul(0.35).add(0.6)) as any;
      const shade = mix(skyHigh as any, vec3(0.55, 0.58, 0.64), 0.55).mul(skyGlow.mul(0.35).add(0.6)) as any;
      sky.colorNode = mix(clear, mix(lit, shade, thick.mul(0.75)), cover) as any;
    }
    materials.push(sky);
    const skyMesh = new THREE.Mesh(skyGeometry, sky);
    skyMesh.frustumCulled = false;

    const sun = new THREE.DirectionalLight(0xffffff, 1);
    sun.castShadow = true;
    // A phone's sun shadow at 1k: the map is drawn only when a room comes up, but its memory is held all visit.
    sun.shadow.mapSize.setScalar(isTouch() ? 1024 : 2048);
    sun.shadow.bias = -0.00025;
    sun.shadow.normalBias = 0.012;
    // Port: what casts into it: the room (0) and its fine detail, as the eye's camera would have given it, and the stone
    // only the shadow sees (cistern.ts, playtest 5). Not the hands.
    sun.shadow.camera.layers.set(0);
    sun.shadow.camera.layers.enable(DETAIL_LAYER);
    sun.shadow.camera.layers.enable(SHADOW_ONLY_LAYER);
    // Nothing that casts a shadow moves far (leaves stir a little about where they are): the map is drawn when a room
    // comes up, and kept.
    sun.shadow.autoUpdate = false;
    const fill = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
    const bounce = new THREE.PointLight(0xffffff, 0, 16, 1.6);
    // (Port: as many as the rooms built here have: two, or the cistern's five with its side chamber.)
    const lamps = Array.from({ length: Math.max(2, ...list.map((r) => r.lamps.length)) }, () => new THREE.PointLight(0xffffff, 0, 14, 1.8));
    return { geometries, materials, textures, groups, skyMesh, sun, fill, bounce, lamps, stairUpdate, stairDispose };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- built once, at the tier the visit started on.
  }, [tex]);
  useDispose(...parts.geometries, ...parts.materials, ...parts.textures);
  useEffect(() => () => parts.stairDispose.forEach((d) => d()), [parts]);
  // The stair hall's props, added when they come (as the cistern's).
  useEffect(() => {
    if (!list.some((r) => r.name === "stairhall")) return;
    let alive = true;
    let props: THREE.Group | null = null;
    stairhallProps().then((g) => {
      if (!alive) return;
      props = g;
      parts.groups.get("stairhall")?.add(g);
      redraw.frames = 0;
    });
    return () => {
      alive = false;
      if (!props) return;
      props.removeFromParent();
      props.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        for (const mat of [mesh.material].flat()) mat.dispose();
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once a visit.
  }, [parts, list]);

  // The main camera draws the fine detail the portals' views leave out (plants.ts, DETAIL_LAYER).
  const camera = useThree((st) => st.camera);
  useEffect(() => {
    camera.layers.enable(DETAIL_LAYER);
    return () => camera.layers.disable(DETAIL_LAYER);
  }, [camera]);

  useEffect(() => {
    scene.add(parts.sun.target);
    return () => {
      scene.remove(parts.sun.target);
    };
  }, [scene, parts]);

  // Fits the sun's shadow round a room and points it there.
  const aimSun = (r: Room) => {
    const centre = r.inside.min.clone().add(r.inside.max).multiplyScalar(0.5);
    centre.y = 0;
    parts.sun.position.copy(r.sun.dir).multiplyScalar(45).add(centre);
    parts.sun.target.position.copy(centre);
    parts.sun.updateMatrixWorld();
    parts.sun.target.updateMatrixWorld();
    const cam = parts.sun.shadow.camera as THREE.OrthographicCamera;
    const reach = r.shadowReach ?? Math.hypot(r.inside.max.x - r.inside.min.x, r.inside.max.z - r.inside.min.z) / 2 + 1;
    cam.left = cam.bottom = -reach;
    cam.right = cam.top = reach;
    cam.near = 45 - reach - 12;
    cam.far = 45 + reach + 4;
    cam.updateProjectionMatrix();
  };

  const redraw = useMemo(() => ({ frames: 0, warm: 0 }), []);
  // The cistern's props, added when they come (and the sun's shadow drawn again round them).
  useEffect(() => {
    // (The studio: a level in the cistern's style: its props are its file's; the dressing code, the scanned debris and
    // moss, is the cistern's own, for the cistern's hall alone.)
    const lv = list.find((r) => styleOf(r) === "cistern");
    if (!lv) return;
    const own = lv.name === "cistern";
    // (The stair hall's props: in their own effect, below.)
    let alive = true;
    let props: THREE.Group | null = null;
    // (Port, round 4: the scanned moss and ferns, ours/cisternMoss.ts, in the same group.)
    Promise.all([cisternProps(own), own ? cisternMoss().catch(() => null) : null]).then(([g, green]) => {
      if (green) g.add(green);
      if (!alive) return;
      props = g;
      parts.groups.get(lv.name)?.add(g);
      redraw.frames = 0;
    });
    return () => {
      alive = false;
      if (!props) return;
      props.removeFromParent();
      props.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        for (const mat of [mesh.material].flat()) {
          for (const v of Object.values(mat)) if ((v as THREE.Texture)?.isTexture) (v as THREE.Texture).dispose();
          mat.dispose();
        }
      });
    };
  }, [parts, redraw, list]);
  // A room's light: its sun or moon, fills, lamps, sky and air.
  const light = (r: Room) => {
    aimSun(r);
    parts.sun.shadow.radius = r.sun.soft;
    parts.sun.color.set(r.sun.colour);
    parts.sun.intensity = r.sun.intensity;
    parts.fill.color.set(r.fill.sky);
    parts.fill.groundColor.set(r.fill.ground);
    parts.fill.intensity = r.fill.intensity;
    parts.bounce.position.set(...r.bounce.pos);
    parts.bounce.color.set(r.bounce.colour);
    parts.bounce.intensity = r.bounce.intensity;
    parts.lamps.forEach((lamp, i) => {
      const l = r.lamps[i];
      lamp.intensity = l ? l.intensity : 0;
      if (l) {
        lamp.position.set(...l.pos);
        lamp.color.set(l.colour);
      }
    });
    skyLow.value.set(r.sky.low);
    skyHigh.value.set(r.sky.high);
    skyGlow.value = r.sky.glow;
    skyStars.value = r.name === "night" ? 1 : 0;
    skyClouds.value = lookOf(r)?.sky.clouds ?? (r.name === "court" ? 1 : r.name === "gallery" ? 0.7 : r.name === "hall" || r.name === "stairhall" ? 0.5 : 0);
    skySun.value.copy(r.sun.dir);
    airTint.value.set(r.air.tint);
    airAmount.value = r.air.amount / 0.06;
    windAmount.value = r.wind;
    sunDirection.value.copy(r.sun.dir);
    sunColour.value.set(r.sun.colour);
    throughLeaf.value = lookOf(r)?.sky.throughLeaf ?? (r.name === "court" ? 0.9 : r.name === "night" ? 0.25 : r.name === "stairhall" ? 0.8 : 0.55);
  };
  useEffect(() => {
    for (const [key, group] of parts.groups) group.visible = key === name;
    light(list.find((x) => x.name === name) ?? ROOMS[0]);
    redraw.frames = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- aimSun reads the memoised parts.
  }, [name, parts, redraw]);
  // Studio M5: a style tuned live (the Levels page's Style panel): its light at once (styleLive.ts has put it in the room)
  useEffect(() => onStyle(() => light(list.find((x) => x.name === name) ?? ROOMS[0])), [name, parts]); // eslint-disable-line react-hooks/exhaustive-deps

  // The rooms arrive in their own Suspense, perhaps after the engine's warm-up has shown and drawn everything hidden.
  // So they warm themselves: for their first frames behind the loader every room is shown, and the sun's shadow drawn
  // round each in turn, so every room's shaders (the scene's and the shadow's) are built before anyone can switch.
  useFrame(() => {
    if (redraw.warm < 8 && scenePhase.current !== "live") {
      for (const group of parts.groups.values()) group.visible = true;
      aimSun(list[redraw.warm % list.length]);
      parts.sun.shadow.needsUpdate = true;
      redraw.warm++;
      return;
    }
    if (redraw.warm < 100) {
      redraw.warm = 100;
      for (const [key, group] of parts.groups) group.visible = key === name;
      aimSun(list.find((x) => x.name === name) ?? ROOMS[0]);
      redraw.frames = 0;
    }
    if (redraw.frames++ < 60 && redraw.frames % 10 === 1) parts.sun.shadow.needsUpdate = true;
    // The stair hall's door: the daylight through it as it opens, the door and the ring of glyphs.
    if (name === "stairhall") {
      for (const u of parts.stairUpdate) u();
      const day = stairDoor.lift * stairDoor.lift * (3 - 2 * stairDoor.lift);
      parts.lamps[0].intensity = 60 * day;
    }
    // The cistern's brazier breathes.
    // (Port: the cistern's brazier is gone, and its flicker with it.)
  }, 0.6);

  return (
    <>
      {[...parts.groups.values()].map((g, i) => (
        <primitive key={i} object={g} />
      ))}
      <primitive object={parts.skyMesh} />
      <primitive object={parts.sun} />
      <primitive object={parts.fill} />
      <primitive object={parts.bounce} />
      {parts.lamps.map((l, i) => (
        <primitive key={`lamp${i}`} object={l} />
      ))}
    </>
  );
}
