"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three/webgpu";
import { cameraFar, cameraNear, perspectiveDepthToViewZ, screenUV } from "three/tsl";
import { useDispose } from "../shared/engine/dispose";
import { overlayLink, VEIL_LAYER } from "../shared/engine/Post";
import { scenePhase } from "../shared/engine/quality";
import type { QualityTier } from "../shared/engine/types";
import {
  braid,
  BRAID,
  clock,
  edgeColours,
  edgeIndex,
  GHOST_REACH,
  ghostMaterial,
  ghostUniforms,
  makeRimTexture,
  portalMaterial,
  portalUniforms,
  writeBlobs,
  writeRim,
  type PortalUniforms
} from "./look";
import { ENTRY_DOOR, entryGlowInView } from "./cistern";
import { DETAIL_LAYER } from "./plants";
import { addDoorAir } from "../ours/doorAir";
import { doorDof } from "../ours/doorDof";
import { canGoBack, doorLinkedAt } from "../ours/doorLoop";
import { doorCopiesOn } from "../ours/doorCopies";
import { CISTERN } from "./world";
import { CARRY_SCALE, extent, HALF, isOpen, local, makePortal, MAX_PORTALS, partnerOf, REACH, stepPortal, through, type Portal } from "./portal";

// Every portal, their looks, and the views through them: each frame, through each of the few that matter most (open,
// linked, in view, largest on screen), what its partner faces.

export const portals: Portal[] = Array.from({ length: MAX_PORTALS }, (_, i) => makePortal(i));
export const partner = (p: Portal) => portals[partnerOf(p.index)];
export const isLinked = (p: Portal) => isOpen(p) && isOpen(partner(p));

// The main camera sees the portals in the engine's veil pass (VEIL_LAYER), laid over the finished frame, premultiplied,
// after occlusion and bounce light: drawn in the scene pass, even their faint glow wrote over the normals those read, and
// left a dark patch round each portal. The views through them are drawn with STUB_LAYER instead: there the same portals
// show a view of their own, one level deeper (rendered first, from the view's own eye carried through them once more),
// and past that only their swirl, so a pair facing each other shows two portals deep (a surface can't show the very view
// being drawn into, and every level is a whole scene drawn again).
export const STUB_LAYER = 13;
// How many views are drawn a frame, at what fraction of the screen's resolution, how many of the portals seen in the main
// view show a level deeper, and how many portals light the room, by tier: every view is the whole room drawn again, which
// a phone (on Low) can afford for one linked pair seen at a time, one level deep.
const BUDGET = {
  high: { VIEWS: 4, VIEW_RES: 0.6, DEEP: 2, LIGHTS: 4 },
  medium: { VIEWS: 3, VIEW_RES: 0.55, DEEP: 2, LIGHTS: 4 },
  low: { VIEWS: 2, VIEW_RES: 0.5, DEEP: 1, LIGHTS: 2 }
};
// The views are drawn without the frame's bounce light and occlusion, so the room's sky fill is raised while they are,
// to stand in for the light that bounce would have added.
const VIEW_FILL = 1.8;
// Port: the door loop's doorway (an edgeless pair) gets a view of its own, sharper than the others (it can fill the
// screen, and you walk through into what it showed), at this share of the screen's size per tier.
const DOOR_RES: Record<QualityTier, number> = { high: 1, medium: 0.85, low: 0.7 };
// Port: how a doorway's view is lit and scaled to match the frame you step into: the sky fill raised for it (in place of
// bounce light and occlusion, as VIEW_FILL), and a gain on what it shows. Matched on crossing frames (tools/ccross.js).
// (Door light: the fill is raised only where the frame has bounce light to stand in for, WebGPU on High; elsewhere the
// frame has none, and the raised fill lit the room through the door brighter than the room you stepped into: `flat`.)
// (User recording, 5 Dec, a Mac on WebGPU High: there too ×1.8 lit the view brighter than the room you arrive in, walls
// 22%, pillars 28%, ceiling 14%, floor 7% in the frame's own values: its bounce is about spent on its occlusion. So 1 on
// every tier until it is matched on High: `__doorFill.value` tries another in the running game.)
export const DOOR_FILL = { value: 1, flat: 1, gain: 1 };
// Port (door copies): the portals' own lights, which the room beyond a doorway is drawn without (ours/doorCopies.ts).
export const portalLights: THREE.PointLight[] = [];
(globalThis as unknown as { __doorFill: unknown }).__doorFill = DOOR_FILL;

function makeTarget() {
  // `samples: 1` is single-sampled like 0, but keys the views' own render context: three shares one (and its render
  // objects) between targets alike in count, format, type, samples, depth and stencil. Shared with the rooms' puddle
  // cubes (half-float with depth too), the sky's pipeline for the views was built again the first time a pair linked.
  const target = new THREE.RenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true, samples: 1 });
  // Kept, so a portal can tell how far off what it shows is, and lay the room's air over it.
  target.depthTexture = new THREE.DepthTexture(4, 4);
  return target;
}

// What a portal needs of the camera its view was drawn from, to turn depth back into distance.
function setDepthRow(u: PortalUniforms, camera: THREE.PerspectiveCamera) {
  const e = camera.projectionMatrix.elements;
  u.depthRow.value.set(e[2], e[6], e[10], e[14]);
  u.focal.value.set(e[0], e[5]);
}

export const aim = {
  carry: { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), snapped: false },
  ghost: null as null | { pos: THREE.Vector3; quat: THREE.Quaternion; portal: number; size: number }
};

const keptClear = new THREE.Color();
const viewReport: string[] = [];
// (Door light, user: "when you walk through the door the light changes".) three takes a light's colour × intensity once
// per animation frame, at the first render that frame (AnalyticLightNode's FRAME update), so a view's own lighting (its
// fill ×VIEW_FILL or ×DOOR_FILL, its portal lights off, the entry's glow) held for the main render too whenever a view
// was drawn first: the room you look at lit as its views are, and lit otherwise the moment none is drawn (through the
// door, on WebGPU High, its fill ×1.8 went out). A new frame id for the node updates after each change of a view's
// lighting, and again once it is put back, makes each render take its own.
function relatch(renderer: THREE.WebGPURenderer) {
  const frame = (renderer as unknown as { _nodes?: { nodeFrame?: { frameId: number } } })._nodes?.nodeFrame;
  if (frame) frame.frameId++;
}
function renderAlone(renderer: THREE.WebGPURenderer, target: THREE.RenderTarget, scene: THREE.Scene, camera: THREE.Camera) {
  const before = renderer.getRenderTarget();
  const face = renderer.getActiveCubeFace();
  const level = renderer.getActiveMipmapLevel();
  const mrt = renderer.getMRT();
  renderer.getClearColor(keptClear);
  const alpha = renderer.getClearAlpha();
  const autoClear = renderer.autoClear;
  try {
    renderer.setMRT(null);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 1);
    renderer.autoClear = false;
    renderer.clear();
    renderer.render(scene, camera);
  } finally {
    renderer.setRenderTarget(before, face, level);
    renderer.setMRT(mrt);
    renderer.setClearColor(keptClear, alpha);
    renderer.autoClear = autoClear;
  }
}

function clearTarget(renderer: THREE.WebGPURenderer, target: THREE.RenderTarget, size: THREE.Vector2) {
  if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
  const before = renderer.getRenderTarget();
  const mrt = renderer.getMRT();
  try {
    renderer.setMRT(null);
    renderer.setRenderTarget(target);
    renderer.clear();
  } finally {
    renderer.setRenderTarget(before);
    renderer.setMRT(mrt);
  }
}

// Bends a camera's near plane onto a portal's face (Lengyel's oblique frustum, for a 0 to 1 depth range), so nothing
// between the camera and the far portal (the wall it sits in) gets in the way.
const planeNormal = new THREE.Vector3();
const planePoint = new THREE.Vector3();
const corner = new THREE.Vector4();
const plane = new THREE.Vector4();
const inverse = new THREE.Matrix4();
// (QA pass 2, finding 15: from the room's floor the top door read as a flat dark hole.) That form is for WebGPU's 0 to 1
// depth; the WebGL backend's runs -1 to 1, where it put the cut not at the portal but halfway between the eye and it, so
// from across the room the door's view drew the outside of the far doorway (its sill and stair, unlit) in front of the
// room it shows. There it is Lengyel's -1 to 1 form, the cut on the face, from 0.6 m out; nearer, the old form, whose cut
// is then within 0.3 m of the face, where outside the doorway there is only its sill (the -1 to 1 form gave a one-frame
// fault 0.14 m before the top door: work/doorlight/portals.oblique-trial.ts).
let depthMinusOneToOne = false;
function oblique(camera: THREE.PerspectiveCamera, normal: THREE.Vector3, point: THREE.Vector3) {
  planeNormal.copy(normal).transformDirection(camera.matrixWorldInverse);
  planePoint.copy(point).applyMatrix4(camera.matrixWorldInverse);
  plane.set(planeNormal.x, planeNormal.y, planeNormal.z, -planeNormal.dot(planePoint));
  if (plane.w > -1e-4) return false;
  const e = camera.projectionMatrix.elements;
  inverse.copy(camera.projectionMatrix).invert();
  corner.set(Math.sign(plane.x), Math.sign(plane.y), 1, 1).applyMatrix4(inverse);
  const a = (e[3] * corner.x + e[7] * corner.y + e[11] * corner.z + e[15] * corner.w) / plane.dot(corner);
  if (depthMinusOneToOne && plane.w < -0.6) {
    e[2] = 2 * plane.x * a - e[3];
    e[6] = 2 * plane.y * a - e[7];
    e[10] = 2 * plane.z * a - e[11];
    e[14] = 2 * plane.w * a - e[15];
  } else {
    e[2] = plane.x * a;
    e[6] = plane.y * a;
    e[10] = plane.z * a;
    e[14] = plane.w * a;
  }
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  return true;
}

// The part of the screen (0 to 1, top down, as screenUV) a portal's quad covers seen through `viewProjection`, padded for
// the edges that read the view off to one side (Mercury's lip, the heat shimmer): its view is drawn only there. False when
// the quad reaches behind the eye, where the whole frame is drawn.
const cornerAt = new THREE.Vector4();
const RECT_PAD = 0.1;
function screenRect(p: Portal, viewProjection: THREE.Matrix4, out: THREE.Vector4) {
  const hx = HALF.x * REACH * extent(p);
  const hy = HALF.y * REACH * extent(p);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let k = 0; k < 4; k++) {
    planePoint
      .set(k & 1 ? hx : -hx, k & 2 ? hy : -hy, 0)
      .applyQuaternion(p.quat)
      .add(p.pos);
    cornerAt.set(planePoint.x, planePoint.y, planePoint.z, 1).applyMatrix4(viewProjection);
    if (cornerAt.w < 0.05) return false;
    const u = (cornerAt.x / cornerAt.w) * 0.5 + 0.5;
    const v = 0.5 - (cornerAt.y / cornerAt.w) * 0.5;
    x0 = Math.min(x0, u);
    x1 = Math.max(x1, u);
    y0 = Math.min(y0, v);
    y1 = Math.max(y1, v);
  }
  x0 = Math.max(0, x0 - RECT_PAD);
  y0 = Math.max(0, y0 - RECT_PAD);
  x1 = Math.min(1, x1 + RECT_PAD);
  y1 = Math.min(1, y1 + RECT_PAD);
  if (x1 <= x0 || y1 <= y0) return false;
  out.set(x0, y0, x1 - x0, y1 - y0);
  return true;
}

// Port: the doorway an edgeless portal hangs in (CISTERN.exit or .entry, the nearer): half its width and height with a
// 0.12 m margin the frame hides, and whether the entry's slab closes it.
const doorHalf = { half: new THREE.Vector2(), slabbed: false };
// What the door pass hides while it draws (playtest 3), kept to put back.
const doorVeil = { list: [] as THREE.Object3D[], glow: [] as number[] };
function doorwayOf(p: Portal) {
  const ways = [CISTERN.exit, CISTERN.entry].filter(Boolean) as { pos: number[]; width: number; height: number }[];
  let best = ways[0];
  let far = Infinity;
  for (const w of ways) {
    const dist = Math.hypot(w.pos[0] - p.pos.x, w.pos[2] - p.pos.z);
    if (dist < far) {
      far = dist;
      best = w;
    }
  }
  if (!best || far > 3) {
    // Not one of the cistern's: the rectangle inside its oval, at the cistern doorway's proportions.
    doorHalf.half.set(HALF.x * p.size * 0.6, HALF.y * p.size * 0.52);
    doorHalf.slabbed = false;
    return doorHalf;
  }
  doorHalf.half.set(best.width / 2 + 0.12, best.height / 2 + 0.12);
  doorHalf.slabbed = best === CISTERN.entry;
  return doorHalf;
}

export function Portals({ edge, tier }: { edge: number; tier: QualityTier }) {
  const { gl, scene, camera } = useThree();
  const { VIEWS, VIEW_RES, DEEP, LIGHTS } = BUDGET[tier];
  const parts = useMemo(() => {
    const rimTex = makeRimTexture();
    const targets = Array.from({ length: VIEWS }, makeTarget);
    const deep = Array.from({ length: DEEP }, makeTarget);
    // What a stub reads while it shows only its swirl: never a target being drawn into.
    const blank = makeTarget();
    const doorTargets = [makeTarget(), makeTarget()];
    const quad = new THREE.PlaneGeometry(1, 1);
    const each = portals.map((_, i) => {
      const u = portalUniforms();
      const su = portalUniforms();
      const main = portalMaterial(i, u, rimTex, targets[0]);
      const stub = portalMaterial(i, su, rimTex, blank);
      const mainMesh = new THREE.Mesh(quad, main.material);
      const stubMesh = new THREE.Mesh(quad, stub.material);
      mainMesh.layers.set(VEIL_LAYER);
      stubMesh.layers.set(STUB_LAYER);
      for (const m of [mainMesh, stubMesh]) {
        m.frustumCulled = false;
        m.renderOrder = 10;
      }
      return { u, su, main, stub, mainMesh, stubMesh };
    });
    const lights = Array.from({ length: LIGHTS }, () => new THREE.PointLight(0xffffff, 0, 7, 2));
    portalLights.length = 0;
    portalLights.push(...lights);
    const ghostU = ghostUniforms();
    const ghost = new THREE.Mesh(quad, ghostMaterial(ghostU, rimTex));
    ghost.layers.set(VEIL_LAYER);
    ghost.renderOrder = 9;
    const virtual = new THREE.PerspectiveCamera();
    virtual.matrixAutoUpdate = false;
    virtual.matrixWorldAutoUpdate = false;
    virtual.layers.set(0);
    virtual.layers.enable(STUB_LAYER);
    const virtual2 = virtual.clone();
    virtual2.matrixAutoUpdate = false;
    virtual2.matrixWorldAutoUpdate = false;
    return { rimTex, targets, deep, blank, doorTargets, quad, each, lights, ghost, ghostU, virtual, virtual2, fills: [] as THREE.HemisphereLight[], warmed: 0 };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- built once, at the tier the visit started on.
  }, []);
  useDispose(
    parts.rimTex,
    parts.quad,
    ...parts.targets,
    ...parts.deep,
    parts.blank,
    ...parts.doorTargets,
    ...parts.each.flatMap((e) => [e.mainMesh.material as THREE.Material, e.stubMesh.material as THREE.Material]),
    parts.ghost.material as THREE.Material
  );

  // Hidden behind whatever stands in front, by the scene's depth, once the veil pass has it.
  useEffect(
    () =>
      overlayLink.listen((depth) => {
        const sceneZ = perspectiveDepthToViewZ(depth.sample(screenUV).r, cameraNear, cameraFar);
        for (const e of parts.each) e.main.occlude(sceneZ);
      }),
    [parts]
  );

  useEffect(() => {
    edgeIndex.value = edge;
    braid.value = BRAID[edge] ?? 1;
    parts.each.forEach((e, i) => {
      const [deep, hot] = edgeColours(edge, i);
      e.u.deep.value.copy(deep);
      e.u.hot.value.copy(hot);
      e.su.deep.value.copy(deep);
      e.su.hot.value.copy(hot);
      // Port: its twin's colours, for a portal of both (the lure)
      const [deep2, hot2] = edgeColours(edge, i ^ 1);
      e.u.deep2.value.copy(deep2);
      e.u.hot2.value.copy(hot2);
      e.su.deep2.value.copy(deep2);
      e.su.hot2.value.copy(hot2);
    });
  }, [edge, parts]);

  const tmp = useMemo(
    () => ({
      size: new THREE.Vector2(),
      viewSize: new THREE.Vector2(),
      doorSize: new THREE.Vector2(),
      frustum: new THREE.Frustum(),
      sphere: new THREE.Sphere(),
      project: new THREE.Matrix4(),
      frustum2: new THREE.Frustum(),
      eye2: new THREE.Vector3(),
      at: new THREE.Vector3(),
      deeper: [] as Portal[],
      map: new THREE.Matrix4(),
      eye: new THREE.Vector3(),
      screen: new THREE.Vector3(),
      order: [] as { p: Portal; weight: number }[],
      rect: new THREE.Vector4(),
      rect2: new THREE.Vector4(),
      viewProjection: new THREE.Matrix4()
    }),
    []
  );

  useFrame((state, raw) => {
    const dt = Math.min(raw, 1 / 20);
    const t = state.clock.elapsedTime;
    clock.value = t;
    for (const p of portals) {
      if (isOpen(p)) stepPortal(p, dt, t, aim.carry);
      writeRim(parts.rimTex, p.index, p.rim);
      writeBlobs(parts.each[p.index].u, p);
      writeBlobs(parts.each[p.index].su, p);
      parts.each[p.index].u.twin.value = parts.each[p.index].su.twin.value = p.twin ? 1 : 0;
      parts.each[p.index].u.seamless.value = parts.each[p.index].su.seamless.value = p.seamless ? 1 : 0;
      if (p.seamless) {
        const d = doorwayOf(p);
        parts.each[p.index].u.door.value.copy(d.half);
        parts.each[p.index].su.door.value.copy(d.half);
      }
    }
    // Behind the loader, everything a portal can draw is drawn once, so nothing compiles the first time one opens or
    // links: every portal (main and stub) shown, and a view rendered into each target through the stubs. The engine
    // unhides hidden things for its warm frames, but this frame runs after it and would hide them again.
    const warming = scenePhase.current === "warm";
    camera.getWorldPosition(tmp.eye);
    gl.getDrawingBufferSize(tmp.size);
    tmp.viewSize.set(Math.max(4, Math.round(tmp.size.x * VIEW_RES)), Math.max(4, Math.round(tmp.size.y * VIEW_RES)));
    // Port (perf): known before the warm-up, which makes the doorways' targets at the size they're drawn at in play (at the
    // views' size, the second one was made again the moment you arrived through the top door: a new texture pair mid-step)
    tmp.doorSize.set(Math.max(4, Math.round(tmp.size.x * DOOR_RES[tier])), Math.max(4, Math.round(tmp.size.y * DOOR_RES[tier])));
    tmp.project.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    tmp.frustum.setFromProjectionMatrix(tmp.project, camera.coordinateSystem);

    tmp.order.length = 0;
    portals.forEach((p, i) => {
      const e = parts.each[i];
      const open = (isOpen(p) && p.scale > 0.002) || warming;
      const s = extent(p);
      for (const m of [e.mainMesh, e.stubMesh]) {
        m.visible = open;
        m.position.copy(p.pos);
        m.quaternion.copy(p.quat);
        m.scale.set(HALF.x * 2 * REACH * s, HALF.y * 2 * REACH * s, 1);
      }
      e.u.scale.value = e.su.scale.value = s;
      e.u.energy.value = e.su.energy.value = p.twin ? 2.2 : p.energy; // Port: the lure burns hotter
      e.u.linked.value = 0;
      e.su.linked.value = 0;
      e.stub.setView(parts.blank);
      tmp.screen.copy(p.pos).project(camera);
      e.u.centre.value.set(tmp.screen.x * 0.5 + 0.5, 0.5 - tmp.screen.y * 0.5);
      if (!open || warming) return;
      // Port: a doorway (the door loop's edgeless pair) is only as big as its doorway, not its portal's oval and edges.
      const door = p.seamless ? doorwayOf(p) : null;
      tmp.sphere.set(p.pos, door ? door.half.length() : HALF.y * REACH * s);
      const d = tmp.eye.distanceTo(p.pos);
      let seen = tmp.frustum.intersectsSphere(tmp.sphere) && tmp.eye.dot(p.normal) - p.pos.dot(p.normal) > -0.05; // Port (perf): no clone a portal a frame
      // Port (door copies, perf): a doorway's round holds the eye as you stand in it, and so counted as seen behind you
      // (the bottom doorway's view, drawn for nothing the moment you arrived: 42 passes a frame to 54). In a doorway, it
      // is seen only while you look into it.
      if (door && seen && d < tmp.sphere.radius) seen = -camera.getWorldDirection(tmp.at).dot(p.normal) > 0.05;
      // Nearer and bigger first, the one in hand above all.
      let weight = (seen ? 1 : 0.001) * (s / Math.max(d, 0.5)) * (p.state === "carried" ? 4 : 1);
      // Port: a doorway in sight always gets its view first (it reads as a doorway only with one); one behind the entry's
      // shut slab is out of sight and gets none.
      if (door) weight = seen && !(door.slabbed && ENTRY_DOOR.open < 0.02) ? 100 + weight : 0;
      tmp.order.push({ p, weight });
    });
    tmp.order.sort((a, b) => b.weight - a.weight);

    // The few lights go to the portals that count most.
    parts.lights.forEach((light, k) => {
      const o = tmp.order[k];
      if (!o) {
        light.intensity = 0;
        return;
      }
      const p = o.p;
      if (p.seamless) {
        light.intensity = 0; // Port: a doorway gives no portal light
        return;
      }
      light.color.copy(parts.each[p.index].u.deep.value);
      light.intensity = 6 * Math.min(1, p.scale / CARRY_SCALE) * p.size * (0.8 + 0.2 * p.energy);
      light.distance = 5 + 3 * p.size;
      if (p.twin) {
        // Port: the lure is tiny but burns bright, its light turning between its two colours and breathing.
        const u = parts.each[p.index].u;
        light.color.copy(u.deep.value).lerp(u.deep2.value, 0.5 + 0.5 * Math.sin(t * 0.6));
        // (Playtest 6: it read as a white disc on the floor. Its peak far lower, from higher up, falling off slowly: a
        // wide soft pool of its colour round it rather than a hot spot under it.)
        light.intensity = 5 * Math.min(1, p.scale / 0.5) * (0.88 + 0.12 * Math.sin(t * 2.3));
        light.distance = 10;
        light.decay = 1.3;
        light.position.copy(p.pos).addScaledVector(p.normal, 1.5);
        return;
      }
      light.decay = 2;
      light.position.copy(p.pos).addScaledVector(p.normal, 0.45 * p.size);
    });

    const g = aim.ghost;
    parts.ghost.visible = !!g || warming;
    if (g) {
      parts.ghost.position.copy(g.pos);
      parts.ghost.quaternion.copy(g.quat);
      parts.ghost.scale.set(HALF.x * GHOST_REACH * g.size, HALF.y * GHOST_REACH * g.size, 1);
      parts.ghostU.colour.value.copy(parts.each[g.portal].u.hot.value);
      parts.ghostU.row.value = g.portal;
      parts.ghostU.scale.value = g.size;
      writeBlobs(parts.ghostU as any, portals[g.portal]);
    }

    const cam = camera as THREE.PerspectiveCamera;
    const renderer = gl as unknown as THREE.WebGPURenderer;
    depthMinusOneToOne = renderer.coordinateSystem === THREE.WebGLCoordinateSystem;
    if (parts.fills.length === 0) scene.traverse((o) => (o as THREE.HemisphereLight).isHemisphereLight && parts.fills.push(o as THREE.HemisphereLight));
    // A view is drawn only over the part of the screen its portal covers (`rect`, as screenUV), else the whole target.
    const draw = (target: THREE.RenderTarget, v: THREE.Camera, rect: THREE.Vector4 | null = null, size = tmp.viewSize, viewFill = VIEW_FILL) => {
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
      target.scissorTest = !!rect;
      if (rect) {
        const x = Math.floor(rect.x * target.width);
        const y = Math.floor(rect.y * target.height);
        target.scissor.set(x, y, Math.ceil((rect.x + rect.z) * target.width) - x, Math.ceil((rect.y + rect.w) * target.height) - y);
      }
      for (const fill of parts.fills) fill.intensity *= viewFill;
      relatch(renderer);
      try {
        renderAlone(renderer, target, scene, v);
      } finally {
        for (const fill of parts.fills) fill.intensity /= viewFill;
        relatch(renderer);
      }
    };
    // Port (QA pass 3, finding 17): in the door's view the room is seen from its bottom doorway, and across it the top door
    // again; with no view of its own there it was a flat dark square, while from the floor (finding 15) it shows the lit
    // passage, so it popped from dark to lit the frame you arrived. As you come up to the door, the top door in its view
    // gets a view a level deeper (into the first deep target, drawn only over that doorway), faded in from 4.5 m to 2.5 m
    // so nothing pops; further off it stays dark, and the extra scene is drawn only in those last metres. Returns how far
    // it is shown (0: not drawn); the door pass puts the stub back to its swirl once its own view is drawn.
    const doorDeep = (p: Portal, other: Portal, v: THREE.PerspectiveCamera, outer: THREE.Vector4 | null, fill: number) => {
      const e = parts.each[p.index];
      const k = 1 - THREE.MathUtils.smoothstep(tmp.eye.distanceTo(p.pos), 2.5, 4.5);
      if (k <= 0.001 || !e.stubMesh.visible) return 0;
      tmp.eye2.setFromMatrixPosition(v.matrixWorld);
      if (tmp.at.copy(tmp.eye2).sub(p.pos).dot(p.normal) < 0.05) return 0;
      tmp.viewProjection.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse);
      const r = tmp.rect2;
      if (!screenRect(p, tmp.viewProjection, r)) return 0;
      if (outer) {
        const x0 = Math.max(r.x, outer.x);
        const y0 = Math.max(r.y, outer.y);
        const x1 = Math.min(r.x + r.z, outer.x + outer.z);
        const y1 = Math.min(r.y + r.w, outer.y + outer.w);
        if (x1 <= x0 || y1 <= y0) return 0;
        r.set(x0, y0, x1 - x0, y1 - y0);
      }
      const v2 = parts.virtual2;
      through(p, other, v2.matrixWorld).multiply(v.matrixWorld);
      v2.matrixWorldInverse.copy(v2.matrixWorld).invert();
      v2.projectionMatrix.copy(cam.projectionMatrix);
      if (!oblique(v2, other.normal, other.pos)) return 0;
      v2.layers.enable(DETAIL_LAYER);
      try {
        draw(parts.deep[0], v2, r, tmp.viewSize, fill);
      } finally {
        v2.layers.disable(DETAIL_LAYER);
      }
      setDepthRow(e.su, v2);
      e.stub.setView(parts.deep[0]);
      e.su.linked.value = k;
      e.su.gain.value = DOOR_FILL.gain;
      return k;
    };
    if (warming) {
      parts.virtual.matrixWorld.copy(cam.matrixWorld);
      parts.virtual.matrixWorldInverse.copy(cam.matrixWorldInverse);
      parts.virtual.projectionMatrix.copy(cam.projectionMatrix);
      parts.virtual.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
      // One view a frame, round the targets in turn: they share one format, so a single draw asks for every pipeline any
      // of them needs, and each gets its textures at their size. Drawing all seven every warm frame (a whole scene each,
      // nothing culled) made every load frame several times slower. The stubs show a view (never the one being drawn).
      const all = [...parts.targets, parts.blank, ...parts.deep, ...parts.doorTargets];
      // First every target cleared at its size, so each has its textures before any material reads it: a material bound
      // to a target not yet made gets a stand-in texture of another kind, a different binding layout, and so a second
      // pipeline once the real one exists (the stubs' did, the first time a pair linked).
      if (parts.warmed === 0) for (const t of all) clearTarget(renderer, t, parts.doorTargets.includes(t) ? tmp.doorSize : tmp.viewSize);
      const target = all[parts.warmed++ % all.length];
      const read = target === parts.deep[0] ? parts.blank : parts.deep[0];
      parts.each.forEach((e) => {
        e.stub.setView(read);
        e.su.linked.value = 1;
      });
      // Everything, not just what this eye sees: a view can look anywhere, and the views draw into targets of their own
      // format, so each thing's pipeline for them must be built now.
      // Hidden things too (the other rooms, once their own warm-up has put them away again).
      const culled: THREE.Object3D[] = [];
      const hidden: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (o.frustumCulled) {
          o.frustumCulled = false;
          culled.push(o);
        }
        if (!o.visible) {
          o.visible = true;
          hidden.push(o);
        }
      });
      try {
        draw(target, parts.virtual, null, parts.doorTargets.includes(target) ? tmp.doorSize : tmp.viewSize);
        if (parts.doorTargets.includes(target)) {
          addDoorAir(renderer, target, parts.virtual); // (its shafts' pipeline too)
          doorDof(renderer, target, parts.virtual); // (and its depth of field's)
        }
      } finally {
        for (const o of culled) o.frustumCulled = true;
        for (const o of hidden) o.visible = false;
      }
      parts.each.forEach((e) => {
        e.stub.setView(parts.blank);
        e.su.linked.value = 0;
      });
      parts.each.forEach((e, i) => {
        e.main.setView(parts.targets[i % VIEWS]);
        e.u.linked.value = 1;
      });
      return;
    }

    // Port: which views were drawn this frame, and why the others weren't (for the tests: `__portalViews`).
    const report = viewReport; // Port (perf): one array, emptied each frame (not a new one a frame)
    report.length = 0;
    (globalThis as unknown as { __portalViews: string[] }).__portalViews = report;
    // Port: first the doorways (the door loop's edgeless pair), each in a target of its own. From a little way off it is
    // drawn like any portal, inside its doorway. In the last few centimetres before the threshold (and the moment after,
    // should the eye cross it before the body does), it fills the screen from a quad just in front of the eye, so the
    // near plane never opens a gap onto what's really beyond the doorway; the view there is drawn without the bent
    // near plane if the eye has already passed it.
    let doors = 0;
    tmp.doorSize.set(Math.max(4, Math.round(tmp.size.x * DOOR_RES[tier])), Math.max(4, Math.round(tmp.size.y * DOOR_RES[tier])));
    for (const p of portals) {
      if (!p.seamless) continue;
      const e = parts.each[p.index];
      e.u.full.value = 0;
      if (!isOpen(p)) continue;
      // Port (door copies, owner: "Do C"): the room beyond the doorway is drawn into the frame itself (ours/doorCopies.ts),
      // so the doorway shows no view of its own: what you walk into is what you saw. (Nor does one that leads into another
      // level: ours/linkCrossing.ts; with the copies off, what is outside it shows.)
      if (doorCopiesOn() || doorLinkedAt(p.index)) {
        e.mainMesh.visible = false;
        continue;
      }
      const other = partner(p);
      const door = doorwayOf(p);
      local(p, tmp.eye, tmp.at);
      // (Playtest 4: never the bottom doorway's. The loop runs one way, so nobody walks into that one; but the moment
      // you arrive out of it the eye is a hand's breadth in front of it, facing away, and its view filled the screen:
      // two black frames. And only while you look into the doorway, not away from it.)
      const into = -cam.getWorldDirection(tmp.screen).dot(p.normal);
      const near = (!door.slabbed || canGoBack()) && into > 0.2 && Math.abs(tmp.at.x) < door.half.x && Math.abs(tmp.at.y) < door.half.y && tmp.at.z < 0.22 && tmp.at.z > -0.6;
      const o = tmp.order.find((x) => x.p === p);
      if (!near && (!o || o.weight < 100)) continue;
      if (!isOpen(other) || doors >= parts.doorTargets.length) continue;
      const target = parts.doorTargets[doors];
      through(p, other, tmp.map).multiply(cam.matrixWorld);
      const v = parts.virtual;
      v.matrixWorld.copy(tmp.map);
      v.matrixWorldInverse.copy(tmp.map).invert();
      v.projectionMatrix.copy(cam.projectionMatrix);
      if (!oblique(v, other.normal, other.pos)) {
        if (!near) {
          report.push(`${p.index}:door-oblique`);
          continue;
        }
        v.projectionMatrix.copy(cam.projectionMatrix);
        v.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
      }
      tmp.viewProjection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      const rect = !near && screenRect(p, tmp.viewProjection, tmp.rect) ? tmp.rect : null;
      // Port (playtest 3): the doorway shows what looks like the next room, so nothing of the portals you placed is in it:
      // none of them (nor its rim, nor the lure), and none of their light on the walls (they close as you come through:
      // index.tsx). The entry's slab is left out too: the view is from just beyond it (ours/doorLoop.ts).
      const veiled = doorVeil.list;
      veiled.length = 0;
      for (const q of portals) {
        const m = parts.each[q.index].stubMesh;
        if ((q === other || !q.seamless) && m.visible) {
          m.visible = false;
          veiled.push(m);
        }
      }
      parts.lights.forEach((l, k) => ((doorVeil.glow[k] = l.intensity), (l.intensity = 0)));
      const slab = ENTRY_DOOR.mesh;
      const shut = !!slab?.visible;
      if (slab) slab.visible = false;
      entryGlowInView(true); // (and its daylight, as the open doorway it shows: cistern.ts)
      // (Door light: the view has what the frame you step into has: its fine detail, plants.ts, and the sun's shafts,
      // ours/doorAir.ts; and its fill raised only where the frame has bounce light.)
      const bounceLit = tier === "high" && (renderer.backend as unknown as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
      v.layers.enable(DETAIL_LAYER);
      let deep = 0;
      let soft: THREE.Texture | null = null;
      try {
        deep = doorDeep(p, other, v, rect, bounceLit ? DOOR_FILL.value : DOOR_FILL.flat);
        draw(target, v, rect, tmp.doorSize, bounceLit ? DOOR_FILL.value : DOOR_FILL.flat);
        addDoorAir(renderer, target, v);
        soft = doorDof(renderer, target, v); // (the frame's depth of field, where it has one: ours/doorDof.ts)
      } finally {
        v.layers.disable(DETAIL_LAYER);
        if (deep > 0) {
          e.stub.setView(parts.blank);
          e.su.linked.value = 0;
        }
        for (const m of veiled) m.visible = true;
        parts.lights.forEach((l, k) => (l.intensity = doorVeil.glow[k]));
        if (slab) slab.visible = shut;
        entryGlowInView(false);
        relatch(renderer);
      }
      setDepthRow(e.u, v);
      e.main.setView(target, soft);
      e.u.linked.value = 1;
      e.u.gain.value = DOOR_FILL.gain;
      if (near) {
        // a screen-filling quad a little beyond the near plane, facing the eye
        e.u.full.value = 1;
        e.mainMesh.visible = true;
        e.mainMesh.quaternion.copy(cam.quaternion);
        e.mainMesh.position.set(0, 0, -Math.max(cam.near * 2, 0.08)).applyQuaternion(cam.quaternion).add(tmp.eye);
        const h = 8 * Math.max(cam.near * 2, 0.08) * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * Math.max(1, cam.aspect);
        e.mainMesh.scale.set(h, h, 1);
      }
      report.push(`${p.index}:door${doors}${near ? "-full" : ""}`);
      if (deep > 0) report.push(`${p.index}:door-deep(${deep.toFixed(2)})`);
      doors++;
    }

    // The views: through the most important linked portals in sight.
    let used = 0;
    for (const { p, weight } of tmp.order) {
      if (used >= VIEWS || weight < 0.01) {
        report.push(`${p.index}:skip(${weight.toFixed(3)})`);
        continue;
      }
      if (p.seamless) continue; // (drawn above)
      const other = partner(p);
      if (!isOpen(other)) continue;
      const target = parts.targets[used];
      if (target.width !== tmp.viewSize.x || target.height !== tmp.viewSize.y) target.setSize(tmp.viewSize.x, tmp.viewSize.y);
      through(p, other, tmp.map).multiply(cam.matrixWorld);
      const v = parts.virtual;
      v.matrixWorld.copy(tmp.map);
      v.matrixWorldInverse.copy(tmp.map).invert();
      v.projectionMatrix.copy(cam.projectionMatrix);
      if (!oblique(v, other.normal, other.pos)) {
        report.push(`${p.index}:oblique`);
        continue;
      }
      report.push(`${p.index}:view${used}`);
      // Through the most important view, the portals it sees show a view of their own, a level deeper.
      if (used === 0) {
        v.getWorldPosition(tmp.eye2);
        tmp.project.multiplyMatrices(cam.projectionMatrix, v.matrixWorldInverse);
        tmp.frustum2.setFromProjectionMatrix(tmp.project, cam.coordinateSystem);
        tmp.deeper.length = 0;
        for (const q of portals) {
          if (q === other || !isLinked(q) || q.state !== "locked") continue;
          // Beyond the exit (nothing nearer is drawn), facing the view's eye, and in its sight.
          local(other, q.pos, tmp.at);
          if (tmp.at.z < 0.05 || tmp.at.copy(tmp.eye2).sub(q.pos).dot(q.normal) < 0.05) continue;
          tmp.sphere.set(q.pos, HALF.y * REACH * extent(q));
          if (tmp.frustum2.intersectsSphere(tmp.sphere)) tmp.deeper.push(q);
        }
        tmp.deeper.sort((a, b) => a.pos.distanceToSquared(tmp.eye2) - b.pos.distanceToSquared(tmp.eye2));
        tmp.deeper.length = Math.min(tmp.deeper.length, DEEP);
        const v2 = parts.virtual2;
        tmp.viewProjection.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse);
        let k = 0;
        for (const q of tmp.deeper) {
          const qo = partner(q);
          through(q, qo, v2.matrixWorld).multiply(v.matrixWorld);
          v2.matrixWorldInverse.copy(v2.matrixWorld).invert();
          v2.projectionMatrix.copy(cam.projectionMatrix);
          if (!oblique(v2, qo.normal, qo.pos)) continue;
          const rect = screenRect(q, tmp.viewProjection, tmp.rect) ? tmp.rect : null;
          const exit = parts.each[qo.index].stubMesh;
          const shown = exit.visible;
          exit.visible = false;
          draw(parts.deep[k], v2, rect);
          exit.visible = shown;
          setDepthRow(parts.each[q.index].su, v2);
          tmp.deeper[k++] = q;
        }
        // Only once every deeper view is drawn, so none of them shows another (the third level is the swirl).
        for (let j = 0; j < k; j++) {
          const e = parts.each[tmp.deeper[j].index];
          e.stub.setView(parts.deep[j]);
          e.su.linked.value = 1;
        }
      }
      tmp.viewProjection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      const rect = screenRect(p, tmp.viewProjection, tmp.rect) ? tmp.rect : null;
      const hidden = parts.each[other.index].stubMesh;
      const was = hidden.visible;
      hidden.visible = false;
      draw(target, v, rect);
      hidden.visible = was;
      setDepthRow(parts.each[p.index].u, v);
      parts.each[p.index].main.setView(target);
      parts.each[p.index].u.linked.value = 1;
      // The other views see swirls in their portals: the deeper views were drawn for the first view's eye alone.
      if (used === 0)
        for (const e of parts.each) {
          e.stub.setView(parts.blank);
          e.su.linked.value = 0;
        }
      used++;
    }
  }, 0.9);

  return (
    <>
      {parts.each.map((e, i) => (
        <group key={i}>
          <primitive object={e.mainMesh} />
          <primitive object={e.stubMesh} />
        </group>
      ))}
      {parts.lights.map((light, i) => (
        <primitive key={`l${i}`} object={light} />
      ))}
      <primitive object={parts.ghost} />
    </>
  );
}
