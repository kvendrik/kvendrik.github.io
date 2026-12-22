// The sun's shafts in the top door's view (ours/doorLoop.ts, portals.tsx). The frame lays the hall's shafts of lit dust
// over the picture in a pass of its own (fx.tsx, the overlay), which the views through portals never had: the room seen
// through the door had none, so they were faded out as you came up to it and back in once you were through, and that
// was the light changing as you walked through (user: "it should feel like you're just walking through a normal door").
// Now the door's view gets them too, worked out the same way along each of its rays (from the eye carried through the
// door), cut short by what the view itself shows: drawn into a target of their own, reading the view's depth, then added
// to the view. With them there, the frame keeps its shafts all the way to the door and through it.
import * as THREE from "three/webgpu";
import { abs, cameraPosition, exp, float, Fn, max, min, mx_noise_float, normalize, positionView, positionWorld, screenUV, smoothstep, step, texture, uniform, vec2, vec3, vec4 } from "three/tsl";
import { clock, depthToNdc } from "../29-portal/look";
import { CISTERN, CISTERN_ROOM, styleOf, type Opening, type Room } from "../29-portal/world";

/* eslint-disable @typescript-eslint/no-explicit-any -- TSL's node types do not model every operator. */

// (As fx.tsx's `sunlit`: a point is in an opening's beam if it lies behind the opening's plane and the sun's ray back
// through it falls within the opening.)
const sunlit = (p: any, o: Opening, sun: THREE.Vector3, soft: any) => {
  const [ua, va] = ([0, 1, 2] as const).filter((a) => a !== o.axis);
  const at = (v: any, a: number) => (a === 0 ? v.x : a === 1 ? v.y : v.z) as any;
  const sa = sun.getComponent(o.axis);
  const back = float(o.at).sub(at(p, o.axis)).div(sa) as any;
  const u0 = at(p, ua).add(back.mul(sun.getComponent(ua))) as any;
  const v0 = at(p, va).add(back.mul(sun.getComponent(va))) as any;
  const blur = soft.add(back.mul(0.035)) as any;
  const within = (x: any, lo: number, hi: number) => smoothstep(lo, float(lo).add(blur), x).mul(float(1).sub(smoothstep(float(hi).sub(blur), hi, x))) as any;
  return within(u0, o.u[0], o.u[1])
    .mul(within(v0, o.v[0], o.v[1]))
    .mul(step(0, back)) as any;
};

// (As fx.tsx's `landing`: in the cistern each roof hole's beam ends on what it lands on.)
const landing = (o: Opening) => {
  const at = (h: [number, number, number, number]) => Math.abs(o.u[0] - h[0]) < 0.01 && Math.abs(o.v[0] - h[2]) < 0.01;
  return o.axis !== 1 ? -99 : at(CISTERN.galleryHole) ? CISTERN.gallery.top : at(CISTERN.shrineHole) ? CISTERN.shrine.top : CISTERN.walk;
};

// The shafts along each pixel's ray, exactly as fx.tsx's `shaftsFor` draws them in the frame (keep the two alike), but
// cut short where the door's view meets something: its depth, turned back into a distance through its bent projection
// (as look.ts does for the air).
function shafts(room: Room, depth: any, row: any, focal: any) {
  const sun = room.sun.dir;
  const colour = new THREE.Color(room.shafts.colour);
  return Fn(() => {
    const o = cameraPosition as any;
    const d = normalize(positionWorld.sub(cameraPosition)) as any;
    const dv = normalize(positionView) as any;
    const xn = screenUV.x.mul(2).sub(1) as any;
    const yn = float(1).sub(screenUV.y.mul(2)) as any;
    const sceneZ = row.w.div(depth.r.mul(depthToNdc.x).add(depthToNdc.y).negate().add(row.x.mul(xn).div(focal.x)).add(row.y.mul(yn).div(focal.y)).sub(row.z)) as any;
    const tScene = sceneZ.div(min(dv.z, -1e-4)) as any;
    const at = (v: any, a: number) => (a === 0 ? v.x : a === 1 ? v.y : v.z) as any;
    let light: any = float(0);
    let weighted: any = float(0);
    for (const op of room.openings) {
      const [ua, va] = ([0, 1, 2] as const).filter((a) => a !== op.axis);
      const sa = sun.getComponent(op.axis);
      const backAt = (v: any) => float(op.at).sub(at(v, op.axis)).div(sa) as any;
      const backD = at(d, op.axis).negate().div(sa) as any;
      const measures = [
        { f0: backAt(o), fd: backD, lo: 0, hi: 40 },
        { f0: at(o, ua).add(backAt(o).mul(sun.getComponent(ua))), fd: at(d, ua).add(backD.mul(sun.getComponent(ua))), lo: op.u[0], hi: op.u[1] },
        { f0: at(o, va).add(backAt(o).mul(sun.getComponent(va))), fd: at(d, va).add(backD.mul(sun.getComponent(va))), lo: op.v[0], hi: op.v[1] },
        { f0: o.y, fd: d.y, lo: styleOf(room) === "cistern" ? Math.max(room.inside.min.y, landing(op)) : room.inside.min.y, hi: Math.min(room.inside.max.y, 30) }
      ];
      let enter: any = float(styleOf(room) === "cistern" ? 2.2 : 0);
      let leave: any = tScene;
      // (Fix, as fx.tsx's: a divisor never under 1e-4, its sign kept, and the middle kept in reach, so no NaN line along the sun.)
      for (const m of measures) {
        const fd = step(0, m.fd as any).mul(2).sub(1).mul(abs(m.fd as any).max(1e-4)) as any;
        const a = float(m.lo).sub(m.f0).div(fd) as any;
        const b = float(m.hi).sub(m.f0).div(fd) as any;
        enter = max(enter, min(a, b));
        leave = min(leave, max(a, b));
      }
      const span = leave.sub(enter).max(0) as any;
      const middle = enter.add(leave).mul(0.5).clamp(0, 200) as any;
      const mid = o.add(d.mul(middle)) as any;
      const edge = sunlit(mid, op, sun, float(styleOf(room) === "cistern" ? 0.45 : 0.12)) as any;
      const lit = span.mul(edge).mul(exp(backAt(mid).mul(-0.05))) as any;
      light = light.add(lit);
      weighted = weighted.add(lit.mul(middle));
    }
    const mid = o.add(d.mul(weighted.div(light.max(1e-4)))) as any;
    const dust = mx_noise_float(mid.mul(0.45).add(vec3(clock.mul(0.03), clock.mul(0.012), 0)))
      .mul(0.5)
      .add(0.72) as any;
    const glow = float(1).sub(exp(light.mul(dust).mul(-0.06))) as any;
    return vec4(vec3(colour.r, colour.g, colour.b).mul(glow).mul(room.shafts.strength), 1);
  })();
}

type Parts = {
  scene: THREE.Scene;
  air: THREE.RenderTarget;
  depth: any;
  row: any;
  focal: any;
  add: THREE.QuadMesh;
  addFrom: any;
};
let parts: Parts | null = null;
function make(room: Room): Parts {
  const row = uniform(new THREE.Vector4(0, 0, -1, -0.1));
  const focal = uniform(new THREE.Vector2(1, 1));
  // (a stand-in until the first view: the real one is set before every draw)
  const depth = texture(new THREE.DepthTexture(4, 4), screenUV);
  const size = room.inside.max.clone().sub(room.inside.min).addScalar(1);
  const geometry = new THREE.BoxGeometry(size.x, Math.min(size.y, 40), size.z);
  const centre = room.inside.min.clone().add(room.inside.max).multiplyScalar(0.5);
  geometry.translate(centre.x, Math.min(centre.y, 20), centre.z);
  const material = new THREE.MeshBasicNodeMaterial({ depthWrite: false, depthTest: false, side: THREE.BackSide });
  material.colorNode = shafts(room, depth, row, focal);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const air = new THREE.RenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  // Then laid onto the view: added, as the frame adds its overlay.
  const addFrom = texture(air.texture, screenUV);
  const blend = new THREE.MeshBasicNodeMaterial({ depthWrite: false, depthTest: false, transparent: true, blending: THREE.AdditiveBlending });
  blend.colorNode = vec4(addFrom.rgb, 1);
  const add = new THREE.QuadMesh(blend);
  return { scene, air, depth, row, focal, add, addFrom };
}

// After the door's view is drawn into `target` from `camera` (its projection bent onto the far doorway): its shafts,
// added in. In the cistern only (the one room with the door loop).
const keptClear = new THREE.Color();
export function addDoorAir(renderer: THREE.WebGPURenderer, target: THREE.RenderTarget, camera: THREE.Camera) {
  // (the depth's convention, for this and look.ts: QA finding 9)
  if (renderer.coordinateSystem === THREE.WebGLCoordinateSystem) depthToNdc.value.set(2, -1);
  else depthToNdc.value.set(1, 0);
  if (!target.depthTexture || CISTERN_ROOM.shafts.strength <= 0 || !CISTERN_ROOM.openings.length) return;
  parts ??= make(CISTERN_ROOM);
  const p = parts;
  if (p.air.width !== target.width || p.air.height !== target.height) p.air.setSize(target.width, target.height);
  const e = (camera as THREE.PerspectiveCamera).projectionMatrix.elements;
  p.row.value.set(e[2], e[6], e[10], e[14]);
  p.focal.value.set(e[0], e[5]);
  p.depth.value = target.depthTexture;
  const before = renderer.getRenderTarget();
  const mrt = renderer.getMRT();
  renderer.getClearColor(keptClear);
  const alpha = renderer.getClearAlpha();
  const autoClear = renderer.autoClear;
  try {
    renderer.setMRT(null);
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 1);
    p.air.scissorTest = target.scissorTest;
    p.air.scissor.copy(target.scissor);
    renderer.setRenderTarget(p.air);
    renderer.clear();
    renderer.render(p.scene, camera);
    renderer.setRenderTarget(target);
    p.add.render(renderer);
  } finally {
    renderer.setRenderTarget(before);
    renderer.setMRT(mrt);
    renderer.setClearColor(keptClear, alpha);
    renderer.autoClear = autoClear;
  }
}
