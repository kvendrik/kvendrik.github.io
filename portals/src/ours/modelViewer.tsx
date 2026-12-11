// modelViewer.tsx (ours): the workshop's model viewer. Any of the game's models alone in a neutral grey studio, the way a
// modelling tool or Sketchfab shows one: a seamless grey backdrop, a soft contact shadow, studio light (a neutral room
// environment and three lights), no room, fog or grading. Orbit, pan and zoom with damping (three's OrbitControls), a
// double-click (or double-tap) focuses the point under it, and the panel's "Model viewer" section lists the models, the
// display options and the model's numbers.
//
// The viewer is its own renderer on its own canvas: the workshop's model page (src/models, ws/models/) shows it beside
// the sidebar, always on a model (pinViewer). Laid over a game's stage instead, the stage's frame loop is paused while
// it is up (<ViewerPause /> inside the stage's Canvas), and leaving it shows the stage exactly as it was.
// Models load only through loadGltfJson (gltfLoad.ts): the published page may not fetch data: or blob: URLs.
//
//   <ModelViewer onClose? />   the overlay: fills its nearest positioned parent (put it beside the stage's Canvas, e.g.
//                              in .ws-stage); shows only while a model is open (alias ModelViewerStage)
//   openModelViewer(id?)       opens it (on the first model by default); openModel(id) the same; closeViewer() leaves
//   useViewerOpen()            whether it is up; useViewerModel() the open model's id
//   pinViewer()                a page that is only the viewer: always on a model (no Close, Esc does nothing)
//   <ModelViewerControls />    its sidebar controls (model list, view, shading, studio, info), bare
//   <ModelViewerSection />     the same inside the workshop panel's collapsible Section
//   <ViewerPause />            inside the stage's <Canvas>: pauses the stage's frame loop while the viewer is up
//   #model=<id> in the address opens one at start (ids: MODELS below).
import { useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import * as THREE from "three/webgpu";
import * as TSL from "three/tsl";
import { abs, float, fract, fwidth, length, max, min, mix, normalLocal, positionLocal, positionWorld, screenUV, smoothstep, texture, uniform, vec2, vec3, vec4 } from "three/tsl";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { loadGltfJson } from "./gltfLoad";
import { createStyledKnife } from "./knifeStyle";
// @ts-expect-error plain JS module
import { createHands } from "./hands.js";
import { holdQuality } from "../shared/engine/quality";
import { Section } from "./wsSection";
import { DialButtons, DialSegmented, DialSlider, DialToggle } from "./dial";
import { ASSETS, asset, type AssetEntry } from "../shared/assets";
import { importLines } from "../shared/modelImport"; // (M3: the import record, in words)

// ---------------------------------------------------------------------------------------------------- the models
// Every model the workshop can show, at the size the game shows it (or a real-world size where the game doesn't place it):
// `scale` turns the file's units into metres. They come from the asset catalogue (src/shared/assets.ts,
// assets/registry.json): every model entry with a `viewer` block, in the registry's order; the page's id is the asset id
// without "model:" (#model=knife is model:knife). Source, licence and changes are the entry's own.
export type ModelEntry = {
  id: string;
  asset: string; // the asset id (model:<id>)
  label: string;
  group: string;
  kind: "gltf" | "knife" | "hands";
  file?: string;
  scale?: number;
  scaleNote?: string;
  rot?: [number, number, number]; // turned to rest as shown
  view?: [number, number]; // the first view: azimuth, elevation (degrees)
  float?: number; // held off the ground (metres)
  aim?: number; // the first view's aim above the middle (fraction of the half-height in view)
  credit: string;
  licence: string;
  source?: string;
  where: string;
  entry: AssetEntry;
};
const GROUPS = ["Statues and carvings", "Props", "Dressing", "In the hand", "Hands"]; // (M3: Dressing, the scanned plants, moss and debris)
// The licence as people write it (the registry keeps the SPDX id).
export const licenceName = (spdx: string) =>
  ({ "CC0-1.0": "CC0", "CC-BY-4.0": "CC BY 4.0", "CC-BY-SA-4.0": "CC BY-SA 4.0", MIT: "MIT", "OFL-1.1": "SIL OFL 1.1", UNKNOWN: "licence not recorded" })[spdx] ?? spdx.replace(/^LicenseRef-/, "");
const SITE: Record<string, string> = { sketchfab: "Sketchfab", polyhaven: "Poly Haven", freesound: "Freesound", ambientcg: "ambientCG", elevenlabs: "ElevenLabs" };
export const siteName = (site: string) => SITE[site] ?? "";
function creditOf(e: AssetEntry) {
  const s = e.source;
  if (s.site === "own") return (e.changes ?? "Made for the game").replace(/^./, (c) => c.toUpperCase());
  const who = s.author ? ` by ${s.author}` : "";
  if (s.site === "sketchfab") return `"${s.title}"${who}`;
  return `${s.title ?? e.label}${who}${SITE[s.site] ? ` (${SITE[s.site]})` : ""}`;
}
export const MODELS: ModelEntry[] = ASSETS.filter((e) => e.kind === "model" && e.viewer).map((e) => {
  const v = e.viewer as NonNullable<AssetEntry["viewer"]>;
  const m: ModelEntry = { id: e.id.slice("model:".length), asset: e.id, label: e.label, group: v.group, kind: v.kind, credit: creditOf(e), licence: licenceName(e.source.licence), where: e.note ?? "", entry: e };
  if (e.files.length) m.file = asset(e.id);
  for (const k of ["scale", "scaleNote", "rot", "view", "float", "aim"] as const) if (v[k] !== undefined) (m as Record<string, unknown>)[k] = v[k];
  // scale and rot live in the model's import record now (M3: ASSETS.md "Import records"); the viewer block's, if any, still count
  for (const k of ["scale", "scaleNote", "rot"] as const) if (e.import?.[k] !== undefined) (m as Record<string, unknown>)[k] = e.import[k];
  if (e.source.url ?? e.source.authorUrl) m.source = e.source.url ?? e.source.authorUrl;
  return m;
});
const byId = (id: string | null) => MODELS.find((m) => m.id === id) ?? null;

// ---------------------------------------------------------------------------------------------------- the state
type Shading = "textured" | "clay" | "matcap" | "normals";
type Backdrop = "light" | "mid" | "dark";
type TextureInfo = { name: string; slots: string[]; w: number; h: number; preview: HTMLCanvasElement | null };
export type ViewerInfo = {
  size: [number, number, number];
  fileSize: number | null;
  seconds: number;
  triangles: number;
  vertices: number;
  meshes: number;
  materials: { name: string; type: string }[];
  textures: TextureInfo[];
  animations: string[];
  poses: string[];
  gestures: string[];
  grid: number;
};
type Prefs = { shading: Shading; wire: boolean; grid: boolean; bounds: boolean; backdrop: Backdrop; light: number; height: number; exposure: number };
type State = Prefs & {
  model: string | null;
  status: "idle" | "loading" | "ready" | "error";
  message: string;
  info: ViewerInfo | null;
  spin: boolean;
  tip: number;
  pose: string;
  dust: number;
  anim: boolean;
};
const PREFS = "ws-viewer";
const DEFAULT_PREFS: Prefs = { shading: "textured", wire: false, grid: true, bounds: false, backdrop: "mid", light: 40, height: 45, exposure: 1 };
function loadPrefs(): Prefs {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS) || "{}") };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}
let state: State = { ...loadPrefs(), model: null, status: "idle", message: "", info: null, spin: false, tip: 0, pose: "live", dust: 1, anim: true };
const listeners = new Set<() => void>();
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  try {
    const p: Record<string, unknown> = {};
    for (const k of Object.keys(DEFAULT_PREFS)) p[k] = state[k as keyof Prefs];
    localStorage.setItem(PREFS, JSON.stringify(p));
  } catch {
    /* not remembered */
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
const useViewer = () => useSyncExternalStore(subscribe, () => state);
export const useViewerOpen = () => useSyncExternalStore(subscribe, () => state.model !== null);
export const useViewerModel = () => useSyncExternalStore(subscribe, () => state.model);
// Where each asset is used (tools/refs.mjs writes refs.json; the Models page fetches it and hands it over here). null:
// not asked for (the panel leaves the row out); "missing": asked for and not there.
export type AssetRefs = Record<string, { usedBy: string[]; uses: string[] }>;
let assetRefs: AssetRefs | "missing" | null = null;
export function setAssetRefs(r: AssetRefs | "missing") {
  assetRefs = r;
  listeners.forEach((l) => l());
}
const useAssetRefs = () => useSyncExternalStore(subscribe, () => assetRefs);
// A page that is only the viewer (the workshop's model page): it stays on a model, so there is nothing to close.
let pinned = false;
export function pinViewer() {
  pinned = true;
}

export function openModel(id: string) {
  if (!byId(id)) return;
  if (id === state.model && state.status !== "error") return;
  if (engine && id === state.model) engine.wanted = null; // try again
  set({ model: id, status: "loading", message: "", info: null, tip: 0, pose: "live", dust: 1, anim: true });
}
export function closeViewer() {
  if (pinned) return;
  if (state.model !== null) set({ model: null, status: "idle", info: null, spin: false });
}
const step = (d: number) => {
  const i = MODELS.findIndex((m) => m.id === state.model);
  openModel(MODELS[(i + d + MODELS.length) % MODELS.length].id);
};
// for checks (tools/): the viewer from outside
if (typeof window !== "undefined") Object.assign(window, { __viewer: { open: openModel, close: closeViewer, state: () => state, set, frame: () => engine?.frame(true), renders: () => engine?.renders ?? 0, engine: () => engine, debugContact: (on: boolean) => engine?.debugContact(on), parts: () => { const out: { name: string; min: number[]; max: number[] }[] = []; if (engine?.pivot) measure(engine.pivot, new THREE.Box3(), out); return out; } } });

// ---------------------------------------------------------------------------------------------------- helpers
const BACKDROPS: Record<Backdrop, { centre: string; edge: string; wire: string; grid: string }> = {
  light: { centre: "#e4e4e4", edge: "#b4b4b4", wire: "#000000", grid: "#3a3a3a" },
  mid: { centre: "#9c9c9c", edge: "#686868", wire: "#000000", grid: "#2a2a2a" },
  dark: { centre: "#3c3c3c", edge: "#1a1a1a", wire: "#ffffff", grid: "#d8d8d8" },
};
const SLOT_NAMES: Record<string, string> = {
  map: "base colour", normalMap: "normal", roughnessMap: "roughness", metalnessMap: "metalness", aoMap: "occlusion", emissiveMap: "emissive",
  alphaMap: "alpha", bumpMap: "bump", displacementMap: "displacement", specularIntensityMap: "specular", specularColorMap: "specular colour",
  clearcoatMap: "clearcoat", sheenColorMap: "sheen", transmissionMap: "transmission", lightMap: "light map", matcap: "matcap",
};
const isHelper = (o: THREE.Object3D) => !!o.userData.mvHelper;
function meshesOf(root: THREE.Object3D) {
  const out: THREE.Mesh[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !isHelper(m) && !(m as unknown as THREE.InstancedMesh).isInstancedMesh) out.push(m);
  });
  return out;
}
// The world box of what can be seen (skinned meshes posed as they are; instanced sparks and helpers left out).
function measure(root: THREE.Object3D, box = new THREE.Box3(), parts?: { name: string; min: number[]; max: number[] }[]) {
  box.makeEmpty();
  root.updateWorldMatrix(true, true); // its parents too (the holder's scale)
  const b = new THREE.Box3();
  for (const m of meshesOf(root)) {
    let hidden = false;
    for (let o: THREE.Object3D | null = m; o; o = o.parent) if (!o.visible) hidden = true;
    const mats = ([] as THREE.Material[]).concat(m.material as THREE.Material);
    if (mats.every((x) => !x.visible || x.colorWrite === false || (x.transparent && x.opacity === 0))) hidden = true;
    if (hidden) continue;
    if ((m as THREE.SkinnedMesh).isSkinnedMesh) {
      (m as THREE.SkinnedMesh).skeleton.update(); // posed as it is now, not as last drawn
      (m as THREE.SkinnedMesh).computeBoundingBox();
      b.copy((m as THREE.SkinnedMesh).boundingBox as THREE.Box3).applyMatrix4(m.matrixWorld);
    } else {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      b.copy(m.geometry.boundingBox as THREE.Box3).applyMatrix4(m.matrixWorld);
    }
    box.union(b);
    parts?.push({ name: m.name || m.type, min: b.min.toArray().map((v) => +v.toFixed(3)), max: b.max.toArray().map((v) => +v.toFixed(3)) });
  }
  return box;
}
function preview(tex: THREE.Texture) {
  const img = tex.image as CanvasImageSource & { width?: number; height?: number };
  if (!img || !img.width) return null;
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    c.getContext("2d")?.drawImage(img, 0, 0, 64, 64);
    return c;
  } catch {
    return null;
  }
}
function describe(meshes: THREE.Mesh[]) {
  let triangles = 0;
  let vertices = 0;
  const mats = new Map<string, THREE.Material>();
  const texs = new Map<string, TextureInfo>();
  for (const m of meshes) {
    const g = m.geometry;
    vertices += g.attributes.position?.count ?? 0;
    triangles += Math.round((g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3);
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (!mat) continue;
      mats.set(mat.uuid, mat);
      for (const [k, v] of Object.entries(mat)) {
        const t = v as THREE.Texture;
        if (!t || !t.isTexture) continue;
        const slot = SLOT_NAMES[k] ?? k.replace(/Map$/, "");
        const had = texs.get(t.uuid);
        if (had) {
          if (!had.slots.includes(slot)) had.slots.push(slot);
          continue;
        }
        const img = t.image as { width?: number; height?: number } | undefined;
        texs.set(t.uuid, { name: t.name || "", slots: [slot], w: img?.width ?? 0, h: img?.height ?? 0, preview: preview(t) });
      }
    }
  }
  const materials = [...mats.values()].map((m) => ({ name: m.name || "(unnamed)", type: m.type.replace(/^Mesh/, "").replace(/Material$/, "") || m.type }));
  return { triangles, vertices, meshes: meshes.length, materials, textures: [...texs.values()] };
}
// A clay matcap drawn here (no image file): warm light grey, lit from the upper left, a soft rim.
function makeMatcap() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d") as CanvasRenderingContext2D;
  x.fillStyle = "#000";
  x.fillRect(0, 0, 256, 256);
  const g = x.createRadialGradient(96, 84, 6, 128, 128, 128);
  g.addColorStop(0, "#fbf8f3");
  g.addColorStop(0.35, "#d6d0c7");
  g.addColorStop(0.75, "#8d867d");
  g.addColorStop(0.96, "#4a453f");
  g.addColorStop(1, "#6e6861");
  x.fillStyle = g;
  x.beginPath();
  x.arc(128, 128, 127, 0, Math.PI * 2);
  x.fill();
  const r = x.createRadialGradient(128, 128, 100, 128, 128, 128);
  r.addColorStop(0, "rgba(255,255,255,0)");
  r.addColorStop(0.85, "rgba(220,225,235,0.0)");
  r.addColorStop(1, "rgba(220,225,235,0.35)");
  x.fillStyle = r;
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const DEG = Math.PI / 180;

type HandsApi = {
  group: THREE.Group;
  update: (dt: number, ctx: unknown) => void;
  trigger: (name: string) => void;
  setDebugPose: (name: string | null, snap?: boolean) => void;
  stop: () => void;
  poses: string[];
  sequences: string[];
  dispose: () => void;
};

// ---------------------------------------------------------------------------------------------------- the engine
class Viewer {
  host: HTMLElement;
  renderer!: THREE.WebGPURenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
  controls!: OrbitControls;
  ready: Promise<void>;
  disposed = false;
  // the model: pivot (its turn) in holder (scale, set on the ground)
  holder = new THREE.Group();
  pivot = new THREE.Group();
  model: THREE.Object3D | null = null;
  gltf: { scene: THREE.Object3D; animations: THREE.AnimationClip[] } | null = null;
  hands: HandsApi | null = null;
  knife: { setFound: (v: number) => void; dispose: () => void } | null = null;
  mixer: THREE.AnimationMixer | null = null;
  entry: ModelEntry | null = null;
  wanted: string | null = null;
  box = new THREE.Box3();
  radius = 1;
  token = 0;
  originals = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  wires: THREE.Mesh[] = [];
  // studio
  key = new THREE.DirectionalLight(0xffffff, 2.3);
  fill = new THREE.DirectionalLight(0xffffff, 0.55);
  rim = new THREE.DirectionalLight(0xffffff, 1.3);
  catcher: THREE.Mesh;
  contact: THREE.Mesh;
  grid: THREE.Mesh;
  bounds: THREE.Box3Helper;
  contactRT = new THREE.RenderTarget(512, 512);
  contactCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  contactMat = new THREE.MeshBasicNodeMaterial();
  u = {
    bgCentre: uniform(new THREE.Color()),
    bgEdge: uniform(new THREE.Color()),
    aspect: uniform(1),
    exposure: uniform(1),
    contactM: uniform(new THREE.Matrix4()),
    contactRange: uniform(1),
    contactBlur: uniform(0.02),
    debug: uniform(0),
    cell: uniform(0.1),
    gridFade: uniform(4),
    gridColor: uniform(new THREE.Color()),
    wireColor: uniform(new THREE.Color()),
    wireLift: uniform(0.001),
  };
  shared: Record<Exclude<Shading, "textured">, THREE.Material>;
  wireMat: THREE.MeshBasicNodeMaterial;
  applied: Partial<State> = {};
  tween: { t: number; from: [THREE.Vector3, THREE.Vector3]; to: [THREE.Vector3, THREE.Vector3] } | null = null;
  dirty = 2;
  contactDirty = false;
  frames = 0;
  renders = 0;
  last = performance.now();
  unsub: () => void;
  observer: ResizeObserver;
  handsCtx = { time: 0, moveSpeed: 0, onGround: true, lookDelta: { x: 0, y: 0 }, holding: false, holdPoint: new THREE.Vector3(0, -0.12, -1.7) };

  constructor(host: HTMLElement) {
    this.host = host;
    const u = this.u;
    // the backdrop: a soft radial falloff, seamless (the ground under the model is only its shadows)
    const d = screenUV.sub(0.5).mul(vec2(u.aspect, 1)).length();
    this.scene.backgroundNode = mix(u.bgCentre, u.bgEdge, smoothstep(0.05, 0.85, d)).div(u.exposure);
    // the key light's shadow, caught on an invisible ground
    this.catcher = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowNodeMaterial({ opacity: 0.3, depthWrite: false }));
    this.catcher.rotation.x = -Math.PI / 2;
    this.catcher.receiveShadow = true;
    this.catcher.renderOrder = 1;
    // the contact shadow: the model seen from below (its height above the ground per texel), blurred here
    const cm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    const c = u.contactM.mul(vec4(positionWorld, 1));
    const at = vec2(c.x.mul(0.5).add(0.5), c.y.mul(-0.5).add(0.5));
    let dark: ReturnType<typeof float> = float(0);
    let weight = 0;
    const taps: [number, number, number][] = [[0, 0, 1]];
    for (let i = 0; i < 8; i++) taps.push([0.3, (i / 8) * Math.PI * 2, 0.9]);
    for (let i = 0; i < 12; i++) taps.push([0.62, ((i + 0.5) / 12) * Math.PI * 2, 0.7]);
    for (let i = 0; i < 16; i++) taps.push([1, (i / 16) * Math.PI * 2 + 0.2, 0.45]);
    for (const [r, a, w] of taps) {
      const h = texture(this.contactRT.texture, at.add(vec2(Math.cos(a) * r, Math.sin(a) * r).mul(u.contactBlur))).r;
      const o = float(1).sub(h);
      dark = dark.add(o.mul(o.add(1)).mul(0.5).mul(w)) as typeof dark;
      weight += w;
    }
    const edge = smoothstep(0, 0.08, at.x).mul(smoothstep(0, 0.08, at.y)).mul(smoothstep(0, 0.08, float(1).sub(at.x))).mul(smoothstep(0, 0.08, float(1).sub(at.y)));
    // (debug, for checks: the raw texture shown opaque)
    const raw = texture(this.contactRT.texture, at).r;
    cm.colorNode = mix(vec3(0), vec3(raw), u.debug);
    cm.opacityNode = mix(dark.div(weight).mul(0.9).mul(edge), float(1), u.debug);
    this.contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cm);
    this.contact.rotation.x = -Math.PI / 2;
    this.contact.renderOrder = 2;
    this.contactMat.colorNode = vec3(positionWorld.y.div(u.contactRange).clamp(0, 1));
    this.contactMat.side = THREE.DoubleSide;
    this.contactMat.toneMapped = false;
    this.contactCam.up.set(0, 0, -1);
    // the grid: lines every cell and every ten, anti-aliased, fading out
    const gm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    const p = positionWorld.xz.div(u.cell);
    const line = (q: ReturnType<typeof vec2>) => {
      const f = fwidth(q);
      const l = abs(fract(q.sub(0.5)).sub(0.5)).div(f);
      return float(1).sub(min(min(l.x, l.y), 1));
    };
    const fade = float(1).sub(smoothstep(u.gridFade.mul(0.35), u.gridFade, length(positionWorld.xz)));
    gm.colorNode = u.gridColor;
    gm.opacityNode = max(line(p).mul(0.05), line(p.div(10)).mul(0.12)).mul(fade);
    this.grid = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), gm);
    this.grid.rotation.x = -Math.PI / 2;
    this.grid.renderOrder = 3;
    this.bounds = new THREE.Box3Helper(this.box, 0xffb35c);
    for (const o of [this.catcher, this.contact, this.grid, this.bounds]) {
      o.userData.mvHelper = true;
      o.raycast = () => {};
    }
    // shading
    const clay = new THREE.MeshStandardNodeMaterial({ color: 0xc4beb5, roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
    clay.name = "clay";
    const matcap = new THREE.MeshMatcapNodeMaterial({ matcap: makeMatcap(), side: THREE.DoubleSide });
    const normals = new THREE.MeshNormalNodeMaterial({ side: THREE.DoubleSide });
    this.shared = { clay, matcap, normals };
    this.wireMat = new THREE.MeshBasicNodeMaterial({ wireframe: true, transparent: true, depthWrite: false });
    this.wireMat.colorNode = u.wireColor;
    this.wireMat.opacityNode = float(0.4);
    this.wireMat.positionNode = positionLocal.add(normalLocal.mul(u.wireLift));
    // lights
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024); // soft anyway (radius 5); memory: a second renderer over the game
    this.key.shadow.radius = 5;
    for (const l of [this.key, this.fill, this.rim]) this.scene.add(l, l.target);
    this.scene.add(this.holder, this.catcher, this.contact, this.grid, this.bounds);
    this.holder.add(this.pivot);
    this.camera.position.set(2, 1.5, 3);
    this.unsub = subscribe(() => this.sync());
    this.observer = new ResizeObserver(() => this.resize());
    this.ready = this.init();
  }

  async init() {
    let r = new THREE.WebGPURenderer({ antialias: true, alpha: false });
    try {
      await r.init();
    } catch {
      r = new THREE.WebGPURenderer({ antialias: true, alpha: false, forceWebGL: true });
      await r.init();
    }
    if (this.disposed) {
      r.dispose();
      return;
    }
    this.renderer = r;
    r.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.5)); // (memory: a second renderer, over the game)
    r.toneMapping = THREE.NeutralToneMapping;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.domElement.className = "mv-gl";
    this.host.appendChild(r.domElement);
    // studio light for reflections and fill: three's neutral room, prefiltered
    const pmrem = new THREE.PMREMGenerator(r);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    this.scene.environmentIntensity = 0.75;
    pmrem.dispose();
    room.dispose();
    const c = new OrbitControls(this.camera, r.domElement);
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.zoomToCursor = true;
    c.autoRotateSpeed = 1.6;
    c.addEventListener("change", () => (this.dirty = Math.max(this.dirty, 1)));
    this.controls = c;
    this.taps(r.domElement);
    this.observer.observe(this.host);
    this.resize();
    this.sync();
    r.setAnimationLoop(() => this.tick());
  }

  // a double-click or double-tap (two short presses in place) focuses the point under it
  taps(el: HTMLElement) {
    let down: { x: number; y: number; t: number } | null = null;
    let lastTap: { x: number; y: number; t: number } | null = null;
    el.addEventListener("pointerdown", (e) => {
      down = { x: e.clientX, y: e.clientY, t: performance.now() };
      this.tween = null;
    });
    el.addEventListener("pointerup", (e) => {
      if (!down) return;
      const now = performance.now();
      const still = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 && now - down.t < 350;
      down = null;
      if (!still) return void (lastTap = null);
      if (lastTap && now - lastTap.t < 380 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
        lastTap = null;
        this.focusAt(e.clientX, e.clientY);
      } else lastTap = { x: e.clientX, y: e.clientY, t: now };
    });
  }

  focusAt(x: number, y: number) {
    if (!this.model) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hit = ray.intersectObject(this.pivot, true).find((h) => !isHelper(h.object) && !(h.object as THREE.InstancedMesh).isInstancedMesh);
    const point = hit ? hit.point : ray.ray.intersectBox(this.box, new THREE.Vector3());
    if (!point) return;
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    const dist = Math.max(this.camera.position.distanceTo(point) * 0.55, this.radius * 0.12);
    this.moveTo(point, point.clone().addScaledVector(dir, dist));
    // a ring where it landed
    const ring = document.createElement("i");
    ring.className = "mv-ping";
    ring.style.left = `${x - rect.left}px`;
    ring.style.top = `${y - rect.top}px`;
    this.host.appendChild(ring);
    window.setTimeout(() => ring.remove(), 700);
  }

  moveTo(target: THREE.Vector3, position: THREE.Vector3, instant = false) {
    if (instant || !this.controls) {
      this.controls?.target.copy(target);
      this.camera.position.copy(position);
      this.tween = null;
    } else this.tween = { t: 0, from: [this.controls.target.clone(), this.camera.position.clone()], to: [target.clone(), position.clone()] };
    this.dirty = 2;
  }

  // Fit the model: from where the view is now (keep) or from its first view.
  frame(keep: boolean, instant = false) {
    if (!this.entry) return;
    const centre = this.box.getCenter(new THREE.Vector3());
    const tv = Math.tan(((this.camera.fov * DEG) / 2));
    const th = tv * this.camera.aspect;
    let dir: THREE.Vector3;
    if (keep && this.controls) dir = this.camera.position.clone().sub(this.controls.target).normalize();
    else {
      const [az, el] = this.entry.view ?? [35, 16];
      dir = new THREE.Vector3(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), Math.cos(az * DEG) * Math.cos(el * DEG));
    }
    // the box's corners fitted in view from that side, with about 15% to spare on the tighter axis
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    right.normalize();
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();
    const m = 1.15;
    let dist = 0;
    const p = new THREE.Vector3();
    for (let i = 0; i < 8; i++) {
      p.set(i & 1 ? this.box.max.x : this.box.min.x, i & 2 ? this.box.max.y : this.box.min.y, i & 4 ? this.box.max.z : this.box.min.z).sub(centre);
      const z = p.dot(dir);
      dist = Math.max(dist, z + (Math.abs(p.dot(right)) * m) / th, z + (Math.abs(p.dot(up)) * m) / tv);
    }
    dist = Math.max(dist, this.radius * 0.3);
    // aim a little above the middle (the model sits a little lower, clear of the title)
    const target = centre.clone().addScaledVector(up, dist * tv * (this.entry.aim ?? 0));
    this.moveTo(target, target.clone().addScaledVector(dir, dist), instant);
  }

  resize() {
    if (!this.renderer) return;
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.u.aspect.value = w / h;
    this.dirty = 2;
  }

  // ---- loading
  async load(entry: ModelEntry) {
    const token = ++this.token;
    await this.ready;
    if (this.disposed || token !== this.token) return;
    this.clear();
    this.entry = entry;
    const t0 = performance.now();
    try {
      let object: THREE.Object3D;
      let raw: THREE.Mesh[] = [];
      let extra: Partial<ViewerInfo> = {};
      if (entry.kind === "hands") {
        const h = createHands(THREE, { TSL, layer: 0 }) as HandsApi;
        this.hands = h;
        for (let i = 0; i < 40; i++) h.update(1 / 30, this.handsCtx);
        object = h.group;
        extra = { poses: h.poses.filter((p) => !/knife/.test(p)), gestures: h.sequences.filter((s) => !/knife/i.test(s)) };
      } else {
        const g = (await loadGltfJson(entry.file as string)) as unknown as { scene: THREE.Object3D; animations: THREE.AnimationClip[] };
        if (this.disposed || token !== this.token) return disposeTree(g.scene);
        this.gltf = g;
        raw = meshesOf(g.scene);
        if (entry.kind === "knife") {
          const K = createStyledKnife(THREE, g, TSL, { found: state.dust });
          this.knife = K;
          object = K.object;
        } else object = g.scene;
        if (g.animations.length) {
          this.mixer = new THREE.AnimationMixer(g.scene);
          for (const clip of g.animations) this.mixer.clipAction(clip).play();
          extra = { animations: g.animations.map((a) => a.name || "animation") };
        }
      }
      this.model = object;
      this.pivot.add(object);
      for (const m of meshesOf(object)) {
        m.castShadow = true;
        m.frustumCulled = false;
      }
      const shown = describe(meshesOf(object));
      // the file's own textures (the knife's styled material keeps its maps in nodes)
      if (entry.kind === "knife") {
        shown.textures = describe(raw).textures;
        shown.materials = [{ name: "knifeCeremonial", type: "TSL node: Damascus steel, engraved silver, carved ebony" }];
      }
      if (entry.kind === "hands") shown.materials = shown.materials.map((m) => ({ ...m, type: m.type + " (TSL)" }));
      this.place();
      const url = entry.file ? new URL(entry.file, document.baseURI).href : ""; // as fetched: against the page's <base>
      // (the published page tags the file with its version, ?v=…)
      const timing = url ? (performance.getEntriesByType("resource").find((e) => e.name.split("?")[0] === url) as PerformanceResourceTiming | undefined) : undefined;
      const size = this.box.getSize(new THREE.Vector3());
      set({
        status: "ready",
        message: "",
        info: {
          size: [size.x, size.y, size.z],
          fileSize: timing ? timing.decodedBodySize || timing.encodedBodySize || null : null,
          seconds: (performance.now() - t0) / 1000,
          ...shown,
          animations: [],
          poses: [],
          gestures: [],
          grid: this.u.cell.value,
          ...extra,
        },
      });
      this.applied = {};
      this.sync();
      this.frame(false, true);
      this.controls.update();
    } catch (e) {
      console.warn("Model viewer: not loaded", entry.file, e);
      if (token === this.token) set({ status: "error", message: (e as Error)?.message ?? String(e) });
    }
  }

  // Scale, turn and set the model on the ground, centred; the studio sized to it.
  place() {
    const e = this.entry as ModelEntry;
    const s = e.scale ?? 1;
    this.holder.scale.setScalar(s);
    this.holder.position.set(0, 0, 0);
    const rot = e.rot ?? [0, 0, 0];
    this.pivot.rotation.set(rot[0] + state.tip * (Math.PI / 2), rot[1], rot[2]);
    measure(this.pivot, this.box);
    const c = this.box.getCenter(new THREE.Vector3());
    this.holder.position.set(-c.x, -this.box.min.y + (e.float ?? 0), -c.z);
    measure(this.pivot, this.box);
    const size = this.box.getSize(new THREE.Vector3());
    const r = (this.radius = Math.max(size.length() / 2, 0.02));
    const foot = Math.max(size.x, size.z);
    // camera and controls to its scale
    this.camera.near = r * 0.01;
    this.camera.far = r * 200;
    this.camera.updateProjectionMatrix();
    this.controls.minDistance = r * 0.04;
    this.controls.maxDistance = r * 25;
    // ground
    this.catcher.scale.setScalar(r * 12);
    const span = foot * 0.8 + Math.min(size.y, foot) * 0.35 + r * 0.1;
    this.contact.scale.setScalar(span * 2);
    this.contact.position.set(0, r * 0.0004, 0);
    this.contactCam.left = this.contactCam.bottom = -span;
    this.contactCam.right = this.contactCam.top = span;
    this.contactCam.near = 0;
    this.contactCam.far = this.u.contactRange.value = Math.max(Math.min(size.y, foot) * 0.45, r * 0.12);
    this.contactCam.position.set(0, -r * 0.0002, 0);
    this.contactCam.lookAt(0, 1, 0);
    this.contactCam.updateProjectionMatrix();
    this.contactCam.updateMatrixWorld();
    this.u.contactM.value.multiplyMatrices(this.contactCam.projectionMatrix, this.contactCam.matrixWorldInverse);
    // a soft spread about a twelfth of its footprint (a few cm for the knife, a hand's width for a statue)
    this.u.contactBlur.value = Math.min(0.16, (foot * 0.17 + r * 0.04) / (2 * span));
    // the grid's cell: a power of ten (10 cm for the knife, 1 m for a statue)
    const cell = Math.pow(10, Math.floor(Math.log10(Math.max(size.x, size.y, size.z) * 0.6)));
    this.u.cell.value = cell;
    this.grid.scale.setScalar(r * 16);
    this.grid.position.y = r * 0.0008;
    this.u.gridFade.value = r * 4;
    this.u.wireLift.value = (r / (e.scale ?? 1)) * 0.0012;
    this.bounds.box = this.box;
    this.lights();
    this.contactDirty = true;
    this.dirty = 2;
  }

  lights() {
    const r = this.radius;
    const c = this.box.getCenter(new THREE.Vector3());
    const az = state.light * DEG;
    const el = Math.max(5, state.height) * DEG;
    const at = (l: THREE.DirectionalLight, a: number, e: number, d = r * 4) => {
      l.position.set(c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d);
      l.target.position.copy(c);
      l.target.updateMatrixWorld();
    };
    at(this.key, az, el);
    at(this.fill, az - 110 * DEG, 15 * DEG);
    at(this.rim, az + 160 * DEG, 40 * DEG);
    const sc = this.key.shadow.camera;
    sc.left = sc.bottom = -r * 1.25;
    sc.right = sc.top = r * 1.25;
    sc.near = r * 0.5;
    sc.far = r * 8;
    sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = r * 0.004;
    this.scene.environmentRotation.set(0, az, 0);
    this.dirty = 2;
  }

  clear() {
    this.mixer?.stopAllAction();
    this.mixer = null;
    for (const w of this.wires) w.removeFromParent();
    this.wires = [];
    // put the model's own materials back before disposing them
    for (const [m, mat] of this.originals) m.material = mat;
    this.originals.clear();
    if (this.hands) {
      this.hands.dispose();
      this.hands = null;
    }
    if (this.knife) {
      this.knife.dispose();
      this.knife = null;
    }
    if (this.gltf) disposeTree(this.gltf.scene);
    if (this.model) this.model.removeFromParent();
    this.gltf = null;
    this.model = null;
    this.entry = null;
  }

  // ---- the panel's state, applied as it changes
  sync() {
    const s = state;
    const a = this.applied;
    if (!this.renderer) return;
    if (s.model && s.model !== this.wanted) {
      this.wanted = s.model;
      const e = byId(s.model);
      if (e) void this.load(e);
      return;
    }
    if (!this.model) return;
    if (a.backdrop !== s.backdrop) {
      const b = BACKDROPS[s.backdrop];
      this.u.bgCentre.value.set(b.centre);
      this.u.bgEdge.value.set(b.edge);
      this.u.gridColor.value.set(b.grid);
      this.u.wireColor.value.set(b.wire);
    }
    if (a.exposure !== s.exposure) {
      this.renderer.toneMappingExposure = s.exposure;
      this.u.exposure.value = s.exposure;
    }
    if (a.light !== s.light || a.height !== s.height) this.lights();
    if (a.shading !== s.shading) this.shade(s.shading);
    if (a.wire !== s.wire) this.wire(s.wire);
    this.grid.visible = s.grid;
    this.bounds.visible = s.bounds;
    this.controls.autoRotate = s.spin;
    if (a.tip !== s.tip && a.tip !== undefined) {
      this.place();
      this.frame(true);
      const size = this.box.getSize(new THREE.Vector3());
      if (state.info) set({ info: { ...state.info, size: [size.x, size.y, size.z], grid: this.u.cell.value } });
    }
    if (a.dust !== s.dust) this.knife?.setFound(s.dust);
    if (this.hands && a.pose !== s.pose) {
      this.hands.setDebugPose(s.pose === "live" ? null : s.pose, true);
      this.contactDirty = true;
    }
    if (this.mixer && a.anim !== s.anim) this.mixer.timeScale = s.anim ? 1 : 0;
    Object.assign(a, { backdrop: s.backdrop, exposure: s.exposure, light: s.light, height: s.height, shading: s.shading, wire: s.wire, tip: s.tip, dust: s.dust, pose: s.pose, anim: s.anim });
    this.dirty = 2;
  }

  shade(mode: Shading) {
    if (!this.model) return;
    for (const m of meshesOf(this.model)) {
      if (!this.originals.has(m)) this.originals.set(m, m.material);
      const own = this.originals.get(m) as THREE.Material;
      // leave glows and sprites (the hands' sparks) as they are
      if (!Array.isArray(own) && own && (own.blending === THREE.AdditiveBlending || (own as unknown as { isSpriteNodeMaterial?: boolean }).isSpriteNodeMaterial)) continue;
      m.material = mode === "textured" ? own : this.shared[mode];
    }
  }

  wire(on: boolean) {
    if (on && !this.wires.length && this.model) {
      for (const m of meshesOf(this.model)) {
        const skinned = (m as THREE.SkinnedMesh).isSkinnedMesh;
        const w = skinned ? new THREE.SkinnedMesh(m.geometry, this.wireMat) : new THREE.Mesh(m.geometry, this.wireMat);
        if (skinned) {
          const sm = m as THREE.SkinnedMesh;
          (w as THREE.SkinnedMesh).bind(sm.skeleton, sm.bindMatrix);
          (w as THREE.SkinnedMesh).bindMode = sm.bindMode;
        }
        w.userData.mvHelper = true;
        w.raycast = () => {};
        w.frustumCulled = false;
        w.renderOrder = 4;
        m.add(w);
        this.wires.push(w);
      }
    }
    for (const w of this.wires) w.visible = on;
  }

  debugContact(on: boolean) {
    this.u.debug.value = on ? 1 : 0;
    this.contact.position.y = on ? this.box.max.y + this.radius * 0.05 : this.radius * 0.0004;
    this.dirty = 2;
  }

  renderContact() {
    const r = this.renderer;
    const s = this.scene;
    const hide = [this.catcher, this.contact, this.grid, this.bounds, ...this.wires];
    const was = hide.map((o) => o.visible);
    hide.forEach((o) => (o.visible = false));
    const bg = s.backgroundNode;
    s.backgroundNode = null;
    s.overrideMaterial = this.contactMat;
    const target = r.getRenderTarget();
    const clear = r.getClearColor(new THREE.Color());
    const alpha = r.getClearAlpha();
    r.setRenderTarget(this.contactRT);
    r.setClearColor(0xffffff, 1);
    r.clear();
    r.render(s, this.contactCam);
    r.setRenderTarget(target);
    r.setClearColor(clear, alpha);
    s.overrideMaterial = null;
    s.backgroundNode = bg;
    hide.forEach((o, i) => (o.visible = was[i]));
  }

  tick() {
    if (this.disposed || !this.renderer) return;
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.frames++;
    let live = false;
    if (this.hands) {
      this.handsCtx.time += dt;
      this.hands.update(dt, this.handsCtx);
      this.hands.group.updateMatrixWorld(true);
      live = true;
      if (this.frames % 10 === 0) this.contactDirty = true;
    }
    if (this.mixer && state.anim) {
      this.mixer.update(dt);
      live = true;
      if (this.frames % 10 === 0) this.contactDirty = true;
    }
    const moved = this.controls.update(dt);
    if (this.tween) {
      const tw = this.tween;
      tw.t = Math.min(1, tw.t + dt / 0.6);
      const k = ease(tw.t);
      this.controls.target.lerpVectors(tw.from[0], tw.to[0], k);
      this.camera.position.lerpVectors(tw.from[1], tw.to[1], k);
      this.camera.lookAt(this.controls.target);
      if (tw.t >= 1) this.tween = null;
      live = true;
    }
    if (!(moved || live || this.dirty > 0 || this.contactDirty || state.spin)) return;
    if (this.model && this.contactDirty) {
      this.contactDirty = false;
      this.renderContact();
    }
    this.renderer.render(this.scene, this.camera);
    this.renders++;
    if (this.dirty > 0) this.dirty--;
  }

  dispose() {
    this.disposed = true;
    this.token++;
    this.unsub();
    this.observer.disconnect();
    this.clear();
    if (!this.renderer) return;
    this.renderer.setAnimationLoop(null);
    this.controls.dispose();
    this.scene.environment?.dispose();
    this.contactRT.dispose();
    for (const m of [...Object.values(this.shared), this.wireMat, this.contactMat]) m.dispose();
    for (const o of [this.catcher, this.contact, this.grid]) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
    this.bounds.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry?.dispose();
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (!mat) continue;
      for (const v of Object.values(mat)) if ((v as THREE.Texture)?.isTexture) (v as THREE.Texture).dispose();
      mat.dispose();
    }
  });
}

let engine: Viewer | null = null;

// ---------------------------------------------------------------------------------------------------- the stage
// Inside the workshop stage's <Canvas>: its frame loop stops while the viewer is up, and starts again after.
export function ViewerPause() {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const open = useViewerOpen();
  const was = useRef(false);
  useEffect(() => {
    setFrameloop(open ? "never" : "always");
    // the first frames after the pause are long: don't let them count against the quality tier
    if (was.current && !open) holdQuality(4000);
    was.current = open;
  }, [open, setFrameloop]);
  return null;
}

const fmtM = (v: number) => (v >= 10 ? v.toFixed(1) : v >= 1 ? v.toFixed(2) : v >= 0.1 ? v.toFixed(3) : v.toFixed(4));
const fmtN = (n: number) => n.toLocaleString("en-GB");
const fmtCell = (c: number) => (c >= 1 ? `${c} m` : c >= 0.01 ? `${Math.round(c * 100)} cm` : `${Math.round(c * 1000)} mm`);
const touch = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

const ICON: Record<string, string> = {
  frame: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  reset: "M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5",
  spin: "M12 4a8 8 0 0 1 7.5 5.2M20 4v5h-5M12 20a8 8 0 0 1-7.5-5.2M4 20v-5h5",
  wire: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 3v18M4 7.5l16 9M20 7.5l-16 9",
  clay: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M8 9a4 4 0 0 1 4-3",
  prev: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  close: "M6 6l12 12M18 6L6 18",
};
const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

// The overlay over the workshop's stage: the viewer's canvas and its few on-screen controls. It fills its nearest
// positioned parent and shows only while a model is open (openModel / openModelViewer); onClose is called when it is
// left (its Close button, Esc, closeViewer()).
export function ModelViewer({ onClose }: { onClose?: () => void }) {
  const open = useViewerOpen();
  const was = useRef(false);
  const closed = useRef(onClose);
  closed.current = onClose;
  useEffect(() => {
    if (was.current && !open) closed.current?.();
    was.current = open;
  }, [open]);
  return open ? <Overlay /> : null;
}
export const ModelViewerStage = ModelViewer;
// Opens the viewer on a model (by id, MODELS below; the first by default).
export const openModelViewer = (id: string = MODELS[0].id) => openModel(id);

function Overlay() {
  const host = useRef<HTMLDivElement>(null);
  const s = useViewer();
  const entry = byId(s.model);
  const [help, setHelp] = useState(true);
  useEffect(() => {
    const v = new Viewer(host.current as HTMLDivElement);
    engine = v;
    const t = window.setTimeout(() => setHelp(false), 9000);
    return () => {
      window.clearTimeout(t);
      v.dispose();
      if (engine === v) engine = null;
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && (el as HTMLInputElement).type !== "range") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const act: Record<string, () => void> = {
        escape: closeViewer,
        f: () => engine?.frame(true),
        r: () => engine?.frame(false),
        a: () => set({ spin: !state.spin }),
        w: () => set({ wire: !state.wire }),
        g: () => set({ grid: !state.grid }),
        "1": () => set({ shading: "textured" }),
        "2": () => set({ shading: "clay" }),
        "3": () => set({ shading: "matcap" }),
        "4": () => set({ shading: "normals" }),
        arrowleft: () => step(-1),
        arrowright: () => step(1),
      };
      if (!act[k]) return;
      e.preventDefault();
      e.stopPropagation();
      act[k]();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
  const info = s.info;
  const stats = info ? `${fmtM(info.size[0])} × ${fmtM(info.size[1])} × ${fmtM(info.size[2])} m · ${fmtN(info.triangles)} triangles` : "";
  return (
    <div className="mv-stage" data-backdrop={s.backdrop}>
      <div ref={host} className="mv-canvas" onPointerDown={() => setHelp(false)} />
      <div className="mv-top">
        <div className="mv-title">
          <label className="mv-pick">
            <span className="mv-sr">Model</span>
            <select value={s.model ?? ""} onChange={(e) => openModel(e.target.value)} aria-label="Model">
              {GROUPS.map((g) => (
                <optgroup key={g} label={g}>
                  {MODELS.filter((m) => m.group === g).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <span>{s.status === "ready" ? stats : s.status === "error" ? "didn't load" : "loading…"}</span>
        </div>
        {!pinned && (
          <button className="mv-close" onClick={closeViewer} aria-label="Leave the model viewer" title="Back to the workshop (Esc)">
            <Icon d={ICON.close} />
            <span>Close</span>
          </button>
        )}
      </div>
      {s.status === "loading" && (
        <div className="mv-wait" role="status">
          <i />
          Loading {entry?.label}
        </div>
      )}
      {s.status === "error" && (
        <div className="mv-wait" role="alert">
          {entry?.label} didn't load: {s.message}
        </div>
      )}
      {help && s.status === "ready" && (
        <p className="mv-help">{touch() ? "One finger to turn · two to zoom and pan · double-tap to focus" : "Drag to turn · right-drag or Shift-drag to pan · scroll to zoom · double-click to focus"}</p>
      )}
      <div className="mv-bar" role="toolbar" aria-label="Model viewer">
        <button onClick={() => step(-1)} aria-label="Previous model" title="Previous model (←)">
          <Icon d={ICON.prev} />
        </button>
        <button onClick={() => engine?.frame(true)} title="Fit the model in view (F)">
          <Icon d={ICON.frame} />
          <span>Frame</span>
        </button>
        <button onClick={() => engine?.frame(false)} title="Back to the first view (R)">
          <Icon d={ICON.reset} />
          <span>Reset</span>
        </button>
        <button aria-pressed={s.spin} onClick={() => set({ spin: !s.spin })} title="Turn slowly on its own (A)">
          <Icon d={ICON.spin} />
          <span>Spin</span>
        </button>
        <button aria-pressed={s.wire} onClick={() => set({ wire: !s.wire })} title="Wireframe over the model (W)">
          <Icon d={ICON.wire} />
          <span>Wire</span>
        </button>
        <button aria-pressed={s.shading === "clay"} onClick={() => set({ shading: s.shading === "clay" ? "textured" : "clay" })} title="Plain clay, to judge the shape (2)">
          <Icon d={ICON.clay} />
          <span>Clay</span>
        </button>
        <button onClick={() => step(1)} aria-label="Next model" title="Next model (→)">
          <Icon d={ICON.next} />
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------- the panel
// In the workshop's sidebar (tuner.tsx): DialKit's controls (dial.tsx), its rows and notes (tw-row, tw-label, tw-note).
function Swatch({ canvas }: { canvas: HTMLCanvasElement | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (ref.current && canvas) ref.current.replaceChildren(canvas);
  }, [canvas]);
  return <span className="mv-swatch" ref={ref} aria-hidden="true" />;
}
// "Used in": the level pieces, clips, data files and source files that name this asset (refs.json, from tools/refs.mjs).
const usedLabel = (r: string) => {
  const [kind, rest] = [r.slice(0, r.indexOf(":")), r.slice(r.indexOf(":") + 1)];
  if (kind === "level") return { group: `Level ${rest.split("#")[0]}`, item: rest.split("#")[1] ?? "" };
  if (kind === "code") return { group: "Code", item: rest.replace(/^src\//, "") };
  return { group: kind === "clip" ? "Animations" : kind === "data" ? "Data" : kind, item: rest };
};
function UsedIn({ id }: { id: string }) {
  const refs = useAssetRefs();
  if (refs === null) return null;
  const used = refs === "missing" ? null : refs[id]?.usedBy ?? [];
  const groups = new Map<string, string[]>();
  for (const r of used ?? []) {
    const { group, item } = usedLabel(r);
    groups.set(group, [...(groups.get(group) ?? []), item]);
  }
  return (
    <>
      <dt>Used in</dt>
      <dd>
        {used === null ? <span className="mv-dim">not known (refs.json didn&apos;t load)</span> : used.length === 0 ? <span className="mv-dim">nothing: no level, clip or code names it</span> : null}
        {[...groups].map(([g, items]) => (
          <div key={g}>
            {g}
            {items.some(Boolean) ? <span className="mv-dim">: {items.filter(Boolean).join(", ")}</span> : null}
          </div>
        ))}
      </dd>
    </>
  );
}
const Row = ({ label, children }: { label?: string; children: ReactNode }) => (
  <div className="tw-row">
    {label ? <div className="tw-label">{label}</div> : null}
    {children}
  </div>
);

const SHADINGS: { value: Shading; label: string }[] = [
  { value: "textured", label: "Textured" },
  { value: "clay", label: "Clay" },
  { value: "matcap", label: "Matcap" },
  { value: "normals", label: "Normals" },
];
const BACKDROP_CHOICES: { value: Backdrop; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "mid", label: "Mid grey" },
  { value: "dark", label: "Dark" },
];

// The panel section (the workshop's collapsible Section around the controls).
export function ModelViewerSection() {
  return (
    <Section title="Model viewer" hint="any model alone in a grey studio" open>
      <ModelViewerControls />
    </Section>
  );
}

// The viewer's controls, bare (to put in any sidebar section): the models, then, while one is open, the view, shading
// and studio options and the model's numbers.
export function ModelViewerControls() {
  const s = useViewer();
  const entry = byId(s.model);
  const info = s.info;
  return (
    <div className="mv-controls">
      {GROUPS.map((g) => (
        <Row key={g} label={g}>
          <div className="mv-models">
            {MODELS.filter((m) => m.group === g).map((m) => (
              <button key={m.id} className="mv-model" aria-pressed={s.model === m.id} onClick={() => (s.model === m.id ? closeViewer() : openModel(m.id))}>
                {m.label}
              </button>
            ))}
          </div>
        </Row>
      ))}
      {!entry && <p className="tw-note">Drag to turn it, right-drag or Shift-drag to pan, scroll or pinch to zoom, double-click to focus a point.</p>}
      {entry && (
        <>
          <Row label="View">
            <DialButtons
              buttons={[
                { label: "Frame", onClick: () => engine?.frame(true) },
                { label: "Reset view", onClick: () => engine?.frame(false) },
                { label: "Tip it 90°", onClick: () => set({ tip: (state.tip + 1) % 4 }) },
                ...(pinned ? [] : [{ label: "Close", onClick: closeViewer }]),
              ]}
            />
          </Row>
          <DialToggle label="Auto-rotate" checked={s.spin} onChange={(v) => set({ spin: v })} />
          <Row label="Shading">
            <DialSegmented options={SHADINGS} value={s.shading} onChange={(v) => set({ shading: v })} />
          </Row>
          <DialToggle label="Wireframe" checked={s.wire} onChange={(v) => set({ wire: v })} />
          <DialToggle label="Grid" checked={s.grid} onChange={(v) => set({ grid: v })} />
          <DialToggle label="Bounding box" checked={s.bounds} onChange={(v) => set({ bounds: v })} />
          <Row label="Backdrop">
            <DialSegmented options={BACKDROP_CHOICES} value={s.backdrop} onChange={(v) => set({ backdrop: v })} />
          </Row>
          <DialSlider label="Light turn" value={s.light} min={-180} max={180} step={1} unit="°" onChange={(v) => set({ light: v })} />
          <DialSlider label="Light height" value={s.height} min={5} max={88} step={1} unit="°" onChange={(v) => set({ height: v })} />
          <DialSlider label="Exposure" value={s.exposure} min={0.4} max={2} step={0.05} onChange={(v) => set({ exposure: v })} />
          {entry.kind === "knife" && <DialSlider label="Dust (as found)" value={s.dust} min={0} max={1} step={0.05} onChange={(v) => set({ dust: v })} />}
          {info && info.poses.length > 0 && (
            <>
              <Row label="Pose">
                <select className="mv-select" aria-label="Pose" value={s.pose} onChange={(e) => set({ pose: e.target.value })}>
                  <option value="live">Live (idle)</option>
                  {info.poses.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </Row>
              <Row label="Gesture">
                <select
                  className="mv-select"
                  aria-label="Play a gesture"
                  value=""
                  onChange={(e) => {
                    const g = e.target.value;
                    if (!g || !engine?.hands) return;
                    set({ pose: "live" });
                    engine.hands.setDebugPose(null);
                    engine.hands.trigger(g);
                  }}
                >
                  <option value="">Play one…</option>
                  {info.gestures.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </Row>
            </>
          )}
          {info && info.animations.length > 0 && <DialToggle label="Play its animation" checked={s.anim} onChange={(v) => set({ anim: v })} />}
          <Row label="About it">
            {s.status === "loading" && <p className="tw-note mv-tight">Loading {entry.label}…</p>}
            {s.status === "error" && <p className="tw-note mv-tight">It didn't load: {s.message}</p>}
            {info && (
              <dl className="mv-info">
                <dt>Name</dt>
                <dd>
                  {entry.label}
                  {entry.file && <span className="mv-dim"> · {entry.file.split("/").pop()}</span>}
                </dd>
                <dt>Size</dt>
                <dd>
                  {fmtM(info.size[0])} × {fmtM(info.size[1])} × {fmtM(info.size[2])} m <span className="mv-dim">(w × h × d)</span>
                  {entry.scale && entry.scale !== 1 ? <div className="mv-dim">file × {entry.scale}: {entry.scaleNote}</div> : null}
                  <div className="mv-dim">grid squares {fmtCell(info.grid)}</div>
                </dd>
                <dt>Triangles</dt>
                <dd>
                  {fmtN(info.triangles)}
                  <div className="mv-dim">
                    {fmtN(info.vertices)} vertices · {info.meshes} {info.meshes === 1 ? "mesh" : "meshes"}
                  </div>
                </dd>
                <dt>Materials</dt>
                <dd>
                  {info.materials.map((m, i) => (
                    <div key={i}>
                      {m.name} <span className="mv-dim">({m.type})</span>
                    </div>
                  ))}
                </dd>
                <dt>Textures</dt>
                <dd>
                  {info.textures.length === 0 && <span className="mv-dim">none: {entry.kind === "hands" ? "the skin is shaded from code" : "colour from the material"}</span>}
                  {info.textures.map((t, i) => (
                    <div key={i} className="mv-tex">
                      <Swatch canvas={t.preview} />
                      <span>
                        {t.slots.join(" + ")}
                        <span className="mv-dim">
                          {" "}
                          · {t.w}×{t.h}
                          {t.name ? ` · ${t.name}` : ""}
                        </span>
                      </span>
                    </div>
                  ))}
                </dd>
                {entry.file && (
                  <>
                    <dt>File</dt>
                    <dd>
                      {entry.file}
                      <div className="mv-dim">
                        {info.fileSize ? `${(info.fileSize / 1048576).toFixed(1)} MB · ` : ""}ready in {info.seconds.toFixed(1)} s
                      </div>
                    </dd>
                  </>
                )}
                <dt>In the game</dt>
                <dd>{entry.where}</dd>
                {entry.entry.import && (
                  <>
                    <dt>Import</dt>
                    <dd>
                      {importLines(entry.entry.import).map((s, i) => (
                        <div key={i} className={i ? "mv-dim" : undefined}>{s}</div>
                      ))}
                    </dd>
                  </>
                )}
                <UsedIn id={entry.asset} />
                <dt>Credit</dt>
                <dd>
                  {entry.credit}, {entry.licence}
                  {entry.source && (
                    <>
                      {" "}
                      · <a href={entry.source} target="_blank" rel="noreferrer">source</a>
                    </>
                  )}
                  {entry.entry.source.site !== "own" && siteName(entry.entry.source.site) ? <div className="mv-dim">from {siteName(entry.entry.source.site)}{entry.entry.source.authorUrl ? <> · <a href={entry.entry.source.authorUrl} target="_blank" rel="noreferrer">author</a></> : null}</div> : null}
                </dd>
                {entry.entry.changes && entry.entry.source.site !== "own" ? (
                  <>
                    <dt>Changes</dt>
                    <dd>{entry.entry.changes}</dd>
                  </>
                ) : null}
                <dt>Asset</dt>
                <dd>
                  <code className="mv-id">{entry.asset}</code>
                  <div className="mv-dim">{entry.entry.source.licence} · assets/registry.json</div>
                </dd>
              </dl>
            )}
          </Row>
          <p className="tw-note">Keys: F frame · R reset · A spin · W wireframe · G grid · 1–4 shading · ← → previous, next · Esc close.</p>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------- styles
const CSS = `
.mv-stage{position:absolute;inset:0;z-index:1;background:#7a7a7a;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;font:400 13px/20px var(--tw-font,system-ui,-apple-system,"Segoe UI",sans-serif);color:#efe2cf}
.mv-stage[data-backdrop=light]{background:#c8c8c8}.mv-stage[data-backdrop=dark]{background:#262626}
.mv-canvas{position:absolute;inset:0}
.mv-canvas canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}
.mv-canvas canvas:active{cursor:grabbing}
.mv-top{position:absolute;left:12px;right:12px;top:12px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;pointer-events:none}
.mv-top>*{pointer-events:auto}
.mv-title,.mv-bar,.mv-close,.mv-wait,.mv-help{background:rgba(22,18,14,.74);color:#efe2cf;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid rgba(239,226,207,.14)}
.mv-title{border-radius:10px;padding:7px 11px;display:grid;gap:1px;max-width:min(70%,520px)}
.mv-pick select{font:inherit;font-size:15px;font-weight:600;letter-spacing:-.01em;color:#efe2cf;background:transparent;border:0;padding:0 18px 0 0;min-height:0;appearance:none;-webkit-appearance:none;cursor:pointer;background-image:linear-gradient(45deg,transparent 50%,#efe2cf 50%),linear-gradient(135deg,#efe2cf 50%,transparent 50%);background-position:right 6px top 55%,right 1px top 55%;background-size:5px 5px;background-repeat:no-repeat;max-width:100%}
.mv-pick select option,.mv-pick select optgroup{color:#1b130c;background:#efe2cf}
.mv-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.mv-title span{font-size:12px;color:rgba(239,226,207,.7);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.mv-stage button{font:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px;color:#efe2cf;background:transparent;border:1px solid transparent;border-radius:8px;min-height:36px;padding:6px 10px}
.mv-stage button:hover{background:rgba(239,226,207,.12)}
.mv-stage button[aria-pressed=true]{background:#efe2cf;color:#1b130c}
.mv-close{border-radius:10px!important}
.mv-bar{position:absolute;left:50%;bottom:max(14px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;gap:2px;padding:4px;border-radius:12px;max-width:calc(100% - 24px)}
.mv-help{position:absolute;left:50%;bottom:calc(max(14px,env(safe-area-inset-bottom,0px)) + 58px);transform:translateX(-50%);margin:0;padding:6px 12px;border-radius:999px;font-size:12.5px;white-space:nowrap;pointer-events:none;animation:mv-fade 9s ease forwards}
@keyframes mv-fade{0%,80%{opacity:1}100%{opacity:0}}
.mv-wait{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:10px 16px;border-radius:12px;font-size:13px;display:flex;align-items:center;gap:10px;max-width:calc(100% - 32px)}
.mv-wait i{width:14px;height:14px;border-radius:50%;border:2px solid rgba(239,226,207,.25);border-top-color:#efe2cf;animation:mv-spin .8s linear infinite;flex:none}
@keyframes mv-spin{to{transform:rotate(360deg)}}
.mv-ping{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35);pointer-events:none;animation:mv-ping .7s ease-out forwards}
@keyframes mv-ping{from{transform:scale(.3);opacity:1}to{transform:scale(1.2);opacity:0}}
.mv-controls{display:grid;gap:8px;--mv-text:var(--tw-text,#ededed);--mv-dim:var(--tw-text-3,#8f8f8f);--mv-line:var(--tw-line,rgba(255,255,255,.09));--mv-surface:var(--dial-surface,#121212)}
.mv-models{display:flex;flex-wrap:wrap;gap:6px}
.mv-model{font:inherit;font-size:13px;line-height:20px;color:var(--mv-text);background:var(--mv-surface);border:1px solid var(--mv-line);border-radius:8px;padding:6px 11px;min-height:34px;cursor:pointer;transition:background .15s,border-color .15s}
.mv-model:hover{background:var(--dial-surface-hover,#1a1a1a);border-color:#3a3a3a}
.mv-model[aria-pressed=true]{background:var(--mv-text);color:#000;border-color:var(--mv-text)}
.mv-select{width:100%;font:inherit;font-size:13px;color:var(--mv-text);background:var(--mv-surface);border:1px solid var(--mv-line);border-radius:8px;padding:0 12px;height:40px}
.mv-tight{margin:0!important}
.mv-info{display:grid;grid-template-columns:76px minmax(0,1fr);gap:8px 12px;margin:0;font-size:13px;line-height:20px;color:var(--mv-text);user-select:text;-webkit-user-select:text}
.mv-info dt{color:var(--mv-dim)}
.mv-info dd{margin:0;overflow-wrap:anywhere}
.mv-info a{color:var(--mv-text)}
.mv-dim{color:var(--mv-dim)}
.mv-id{font:12px/18px var(--tw-mono,"JetBrains Mono",ui-monospace,monospace);color:var(--mv-text)}
.mv-tex{display:flex;align-items:center;gap:8px;margin-bottom:6px}
.mv-swatch{flex:none;width:32px;height:32px;border-radius:6px;overflow:hidden;background:#121212;border:1px solid var(--mv-line)}
.mv-swatch canvas{width:100%;height:100%;display:block}
@media (max-width:760px){
  .mv-bar button span{display:none}
  .mv-bar button{padding:6px 9px}
  .mv-close span{display:none}
  .mv-help{white-space:normal;width:max-content;max-width:calc(100% - 24px);text-align:center}
  .mv-top{left:8px;right:8px;top:8px}
}
@media (prefers-reduced-motion:reduce){.mv-ping,.mv-wait i{animation:none}}
`;
if (typeof document !== "undefined" && !document.getElementById("mv-style")) {
  const el = document.createElement("style");
  el.id = "mv-style";
  el.textContent = CSS;
  document.head.appendChild(el);
}

// #model=<id> in the address: open it once the workshop is up (a pinned page opens it itself).
if (typeof window !== "undefined") {
  const want = (location.hash.match(/model=([\w-]+)/) || location.search.match(/model=([\w-]+)/) || [])[1];
  if (want && byId(want)) {
    const wait = window.setInterval(() => {
      // the page's renderer warmed up first (the workshop's bench, or the game)
      const w = window as unknown as { __workshop?: boolean; __portalReady?: boolean };
      if (pinned) return window.clearInterval(wait);
      if (!w.__workshop && !w.__portalReady) return;
      window.clearInterval(wait);
      openModel(want);
    }, 300);
  }
}
