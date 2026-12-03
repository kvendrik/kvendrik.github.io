// Loading our .gltf.json models (glTF JSON with the binary embedded as a base64 data: URI, since the artifact host
// won't serve .glb) without ever fetching a data: or blob: URL: the published page's content security rules refuse
// those ("THREE.GLTFLoader: Failed to load buffer data:…"), though a plain browser and the test runner allow them.
// The JSON is fetched like any file; its embedded buffer is decoded here and the whole thing handed to the loader as a
// .glb in memory; its images are decoded straight from their bytes (createImageBitmap on a Blob, no URL).
import * as THREE from "three/webgpu";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";

const WRAP: Record<number, THREE.Wrapping> = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping, 10497: THREE.RepeatWrapping };

function decodeBase64(b64: string) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// glTF JSON with data: buffers → one .glb (the buffers concatenated into its BIN chunk, their views shifted to match).
function toGlb(json: any): ArrayBuffer {
  const parts: Uint8Array[] = [];
  const starts: number[] = [];
  let at = 0;
  for (const b of json.buffers ?? []) {
    const uri: string = b.uri ?? "";
    const comma = uri.indexOf(",");
    if (!uri.startsWith("data:") || comma < 0) throw new Error("gltfLoad: only embedded (data:) buffers are supported");
    const bytes = decodeBase64(uri.slice(comma + 1));
    starts.push(at);
    parts.push(bytes);
    at += bytes.length;
    const pad = (4 - (at % 4)) % 4;
    if (pad) {
      parts.push(new Uint8Array(pad));
      at += pad;
    }
  }
  const j = { ...json, buffers: [{ byteLength: at }] };
  j.bufferViews = (json.bufferViews ?? []).map((v: any) => ({ ...v, buffer: 0, byteOffset: (v.byteOffset ?? 0) + starts[v.buffer ?? 0] }));
  let text = new TextEncoder().encode(JSON.stringify(j));
  const tpad = (4 - (text.length % 4)) % 4;
  if (tpad) {
    const t = new Uint8Array(text.length + tpad);
    t.set(text);
    t.fill(0x20, text.length);
    text = t;
  }
  const total = 12 + 8 + text.length + 8 + at;
  const glb = new ArrayBuffer(total);
  const dv = new DataView(glb);
  const u8 = new Uint8Array(glb);
  dv.setUint32(0, 0x46546c67, true); // "glTF"
  dv.setUint32(4, 2, true);
  dv.setUint32(8, total, true);
  dv.setUint32(12, text.length, true);
  dv.setUint32(16, 0x4e4f534a, true); // "JSON"
  u8.set(text, 20);
  let o = 20 + text.length;
  dv.setUint32(o, at, true);
  dv.setUint32(o + 4, 0x004e4942, true); // "BIN\0"
  o += 8;
  for (const p of parts) {
    u8.set(p, o);
    o += p.length;
  }
  return glb;
}

// Textures decoded from their bytes, never through a URL.
class BytesImages {
  name = "PORT_bytes_images";
  constructor(private parser: any) {}
  loadTexture(index: number) {
    const p = this.parser;
    const def = p.json.textures[index];
    const img = p.json.images?.[def.source];
    if (!img) return null;
    const uri: string = img.uri ?? "";
    let bytes: Promise<ArrayBuffer | Uint8Array>;
    let type = img.mimeType || "image/png";
    if (img.bufferView !== undefined) bytes = p.getDependency("bufferView", img.bufferView);
    else if (uri.startsWith("data:")) {
      // an image embedded as a data: URI: decoded here, not fetched
      const comma = uri.indexOf(",");
      type = uri.slice(5, uri.indexOf(";")) || type;
      bytes = Promise.resolve(decodeBase64(uri.slice(comma + 1)));
    } else return null; // a plain file: the loader's own way
    return bytes.then(async (buf) => {
      const blob = new Blob([buf as BlobPart], { type });
      const bitmap = await createImageBitmap(blob, { imageOrientation: "none", premultiplyAlpha: "none", colorSpaceConversion: "none" } as ImageBitmapOptions);
      const tex = new THREE.Texture(bitmap as unknown as HTMLImageElement);
      tex.flipY = false;
      tex.name = def.name || img.name || "";
      const s = p.json.samplers?.[def.sampler] ?? {};
      tex.magFilter = s.magFilter === 9728 ? THREE.NearestFilter : THREE.LinearFilter;
      tex.minFilter = s.minFilter === 9728 ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
      tex.wrapS = WRAP[s.wrapS] ?? THREE.RepeatWrapping;
      tex.wrapT = WRAP[s.wrapT] ?? THREE.RepeatWrapping;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      p.associations.set(tex, { textures: index });
      return tex;
    });
  }
}

export async function loadGltfJson(url: string): Promise<GLTF> {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url}: HTTP ${answer.status}`);
  const json = await answer.json();
  const glb = toGlb(json);
  const loader = new GLTFLoader();
  loader.register((parser: any) => new BytesImages(parser));
  return loader.parseAsync(glb, "");
}
