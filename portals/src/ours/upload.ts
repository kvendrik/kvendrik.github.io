// Port (memory): the scene's textures uploaded a few at a time behind the loader (main.tsx, Warmup), before the shaders
// are built and the look round draws everything: not all in the first frame, a burst of hundreds of megabytes that a
// laptop's GPU process could not take. A texture is found wherever a material uses it: as a property, or anywhere in
// its node graphs (TSL), each node visited once.
import * as THREE from "three/webgpu";

function sceneTextures(scene: THREE.Object3D) {
  const found = new Set<THREE.Texture>();
  const seen = new Set<unknown>();
  const visit = (node: { isNode?: boolean; isTextureNode?: boolean; value?: unknown; getChildren?: () => unknown[] }) => {
    if (!node || seen.has(node)) return;
    seen.add(node);
    if (node.isTextureNode && (node.value as THREE.Texture | undefined)?.isTexture) found.add(node.value as THREE.Texture);
    for (const c of node.getChildren?.() ?? []) visit(c as typeof node);
  };
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    for (const mat of Array.isArray(m) ? m : m ? [m] : []) {
      if (seen.has(mat)) continue;
      seen.add(mat);
      for (const v of Object.values(mat) as { isTexture?: boolean; isNode?: boolean }[]) {
        if (v?.isTexture) found.add(v as unknown as THREE.Texture);
        else if (v?.isNode) visit(v as never);
      }
    }
  });
  return [...found];
}

// Its size, roughly, as uploaded (RGBA, with mipmaps); null if it isn't loaded yet or is drawn into (a render target's).
function bytesOf(t: THREE.Texture) {
  const anyT = t as THREE.Texture & { isRenderTargetTexture?: boolean; isDepthTexture?: boolean };
  if (anyT.isRenderTargetTexture || anyT.isDepthTexture || t.version === 0) return null;
  const img = t.image as { width?: number; height?: number; depth?: number } | undefined;
  if (!img || !img.width || !img.height) return null;
  return img.width * img.height * (img.depth || 1) * 4 * (t.generateMipmaps ? 4 / 3 : 1);
}

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

// Uploads up to `budget` bytes a frame; resolves when all are up. Returns what it did, for checks.
export async function uploadGradually(gl: THREE.WebGPURenderer, scene: THREE.Object3D, budget = 24 * 2 ** 20, cancelled = () => false) {
  const list = sceneTextures(scene)
    .map((t) => ({ t, bytes: bytesOf(t) }))
    .filter((x): x is { t: THREE.Texture; bytes: number } => x.bytes !== null)
    .sort((a, b) => b.bytes - a.bytes);
  let used = 0,
    frames = 1,
    total = 0;
  for (const { t, bytes } of list) {
    if (used > 0 && used + bytes > budget) {
      await frame();
      if (cancelled()) break;
      used = 0;
      frames++;
    }
    try {
      gl.initTexture(t);
    } catch (e) {
      console.warn(e);
    }
    used += bytes;
    total += bytes;
  }
  const done = { textures: list.length, mb: Math.round(total / 2 ** 20), frames };
  (window as unknown as { __uploads: unknown }).__uploads = done;
  return done;
}
