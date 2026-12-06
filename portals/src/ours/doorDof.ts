// The door's view through the frame's own lens. The engine's post stack (shared/engine/Post.tsx) gives the frame depth of
// field (WebGPU, Medium and High: in focus only ±2 m about what you look at) before the portals' views are laid over it,
// so the room seen through the top door was sharp to the last leaf while the room you step into was soft: on the crossing
// frame it went soft and the ivy on the gallery's parapet vanished (user's recording, 5 Dec). Here the door's view gets
// the same depth of field, the same focus (index.tsx, through the door: ours/doorLoop.ts focusThroughDoor), from its own
// depth, before the portal shows it. Nothing where the frame has none (Low).
import * as THREE from "three/webgpu";
import { Fn, float, mix, screenUV, texture, uniform } from "three/tsl";
import { dof } from "three/addons/tsl/display/DepthOfFieldNode.js";
import { focusBlur, focusDistance, postFlags, postSharp } from "../shared/engine/Post";
import { depthToNdc } from "../29-portal/look";

type Parts = { colour: any; depth: any; row: any; focal: any; range: any; sky: any; quad: THREE.QuadMesh; outs: Map<THREE.RenderTarget, THREE.RenderTarget> };
let parts: Parts | null = null;

function make(target: THREE.RenderTarget): Parts {
  const colour = texture(target.texture);
  const depth = texture(target.depthTexture!);
  const row = uniform(new THREE.Vector4(0, 0, -1, -0.1));
  const focal = uniform(new THREE.Vector2(1, 1));
  const range = uniform(2);
  const sky = uniform(0);
  // Distance along the view's eye's look (negative, as viewZ), solved from its bent near plane's depth as look.ts does.
  const viewZ = Fn(() => {
    const d = (depth as any).sample(screenUV).r;
    const xn = (screenUV as any).x.mul(2).sub(1);
    const yn = float(1).sub((screenUV as any).y.mul(2));
    const r = row as any;
    const z = r.w.div(d.mul((depthToNdc as any).x).add((depthToNdc as any).y).negate().add(r.x.mul(xn).div((focal as any).x)).add(r.y.mul(yn).div((focal as any).y)).sub(r.z));
    // (the sky kept sharp, as the frame's `sharpSky`)
    // (kept finite: at the bent near plane, a hand's breadth off as you step through, the solve can run off to infinity)
    return d.greaterThanEqual(0.99999).and((sky as any).greaterThan(0.5)).select((focusDistance as any).negate(), z.clamp(-2000, -0.01));
  })();
  const blurred = dof(colour as any, viewZ as any, focusDistance, range, focusBlur);
  const material = new THREE.NodeMaterial();
  material.colorNode = mix(blurred, colour, postSharp) as any;
  return { colour, depth, row, focal, range, sky, quad: new THREE.QuadMesh(material), outs: new Map() };
}

// The door's view, `target`, drawn from `camera`, blurred into a target of its own; null where the frame has no depth of
// field. Its depth stays in `target` (the portal reads it for the air).
export function doorDof(renderer: THREE.WebGPURenderer, target: THREE.RenderTarget, camera: THREE.Camera): THREE.Texture | null {
  if (!postFlags.dof || !target.depthTexture) return null;
  parts ??= make(target);
  const p = parts;
  let out = p.outs.get(target);
  if (!out) {
    out = new THREE.RenderTarget(target.width, target.height, { type: THREE.HalfFloatType, depthBuffer: false });
    p.outs.set(target, out);
  }
  if (out.width !== target.width || out.height !== target.height) out.setSize(target.width, target.height);
  p.colour.value = target.texture;
  p.depth.value = target.depthTexture;
  const e = (camera as THREE.PerspectiveCamera).projectionMatrix.elements;
  p.row.value.set(e[2], e[6], e[10], e[14]);
  p.focal.value.set(e[0], e[5]);
  p.range.value = postFlags.range;
  p.sky.value = postFlags.sharpSky ? 1 : 0;
  const before = renderer.getRenderTarget();
  const mrt = renderer.getMRT();
  try {
    renderer.setMRT(null);
    renderer.setRenderTarget(out);
    p.quad.render(renderer);
  } finally {
    renderer.setRenderTarget(before);
    renderer.setMRT(mrt);
  }
  return out.texture;
}
