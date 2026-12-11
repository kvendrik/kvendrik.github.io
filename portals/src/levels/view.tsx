// The Levels page's 3D view: the game's own renderer and room (room.tsx's Rooms, the sun's shafts and motes, the post
// stack; the level-test page's stage), with the editor drawn over it: the picked pieces outlined, a gizmo to move them,
// and click to pick. Two modes: Look (the room as the game draws it, rebuilt when you stop editing, the pieces changed
// since drawn as grey stand-ins until then) and Blockout (every box flat: pale takes a portal, dark refuses, at once).
import { Canvas, extend, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three/webgpu";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import "../shared/engine/instancing";
import { Post } from "../shared/engine/Post";
import { initialTier, topDpr, QualityProvider, scenePhase } from "../shared/engine/quality";
import { SettingsProvider, useCreateSettings } from "../shared/engine/settings";
import { CameraRig, GrabProvider, orbitControls, useGrabRegistry } from "../shared/engine/controls";
import { DEFAULT_LOOK, type Look, type QualityTier } from "../shared/engine/types";
import day from "../29-portal/index";
import { Rooms } from "../29-portal/room";
import { SunShafts, Motes } from "../29-portal/fx";
import { CISTERN_ROOM, raycast, room, type Box } from "../29-portal/world";
import { isBox, levelText, type BoxPiece, type LevelFile, type Piece, type V3 } from "../ours/level";
import { changedKitBoxes, goneKitBoxes, KitsInCanvas, placeOf } from "./kitsView";
import * as L from "./store";
import { useStore } from "./ui";
import { ViewReview } from "./review";
import { ExtrasInCanvas } from "./extras";
import { PlayInCanvas, playDpr, usePlaying } from "./play";
import { faceColours } from "./paint";
import { groupPickable, groupShown, T as Tools } from "./tools";
import { onStyle, styleRev } from "../ours/styleLive"; // (Studio M5: a style tuned on the page builds the room again)

extend(THREE as never);
room.current = CISTERN_ROOM;
const EXTRA = [CISTERN_ROOM];

const bar = () => document.querySelector("#bar i") as HTMLElement | null;
const progress = (f: number, text?: string) => {
  const b = bar();
  if (b) b.style.transform = `scaleX(${f})`;
  const label = document.querySelector("#label");
  if (text && label) label.textContent = text;
};

const COL = { pale: new THREE.Color("#d9d3c4"), dark: new THREE.Color("#4a4743"), sel: new THREE.Color("#f3b46b"), add: new THREE.Color("#7fcf8f"), hidden: new THREE.Color("#2c2a27") };
// a face's shade by its normal: lit from above, a little from the south-west
const SHADE = [0.78, 0.66, 1, 0.42, 0.88, 0.6]; // +x -x +y -y +z -z

// Boxes as one mesh, each face flat-shaded in its colour.
function boxesGeometry(list: { b: { min: V3 | THREE.Vector3; max: V3 | THREE.Vector3 }; c: THREE.Color; fc?: THREE.Color[] }[]) {
  const pos: number[] = [], col: number[] = [];
  const get = (v: V3 | THREE.Vector3): V3 => (Array.isArray(v) ? (v as V3) : [(v as THREE.Vector3).x, (v as THREE.Vector3).y, (v as THREE.Vector3).z]);
  for (const { b, c: whole, fc } of list) {
    const [x0, y0, z0] = get(b.min), [x1, y1, z1] = get(b.max);
    const faces: [V3, V3, V3, V3][] = [
      [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]],
      [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
      [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]],
      [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
      [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
      [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]
    ];
    faces.forEach((q, f) => {
      const c = fc?.[f] ?? whole; // (a face painted apart: paint.ts)
      for (const i of [0, 1, 2, 0, 2, 3]) {
        pos.push(...q[i]);
        col.push(c.r * SHADE[f], c.g * SHADE[f], c.b * SHADE[f]);
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
}
function edgesGeometry(list: { min: V3; max: V3 }[]) {
  const pos: number[] = [];
  for (const { min, max } of list) {
    const c = (i: number): V3 => [i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]];
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) pos.push(...c(a), ...c(b));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
const v3 = (b: Box): { min: V3; max: V3 } => ({ min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z] });
// the bounds of a piece's boxes (a special piece's too)
export function boundsOf(id: string): { min: V3; max: V3 } | null {
  let out: { min: V3; max: V3 } | null = null;
  CISTERN_ROOM.boxes.forEach((b, i) => {
    if (L.ownerOf(i) !== id) return;
    const { min, max } = v3(b);
    out = out ? { min: out.min.map((v, k) => Math.min(v, min[k])) as V3, max: out.max.map((v, k) => Math.max(v, max[k])) as V3 } : { min, max };
  });
  return out;
}

// Blockout: every box, flat. Pale takes a portal, dark refuses; the picked in the accent, added ones green.
function Blockout({ show }: { show: boolean }) {
  useStore();
  const ch = L.changes();
  const sel = new Set(L.S.sel);
  const geo = useMemo(() => {
    const list = CISTERN_ROOM.boxes.flatMap((b, i) => {
      const id = L.ownerOf(i);
      if (!groupShown(L.piece(id)?.group)) return []; // (the studio: a hidden group, or one not isolated)
      const c = sel.has(id) ? COL.sel : ch.of.get(id) === "added" ? COL.add : b.kind === "hidden" && b.refuse ? COL.hidden : b.refuse ? COL.dark : COL.pale;
      return [{ b, c, fc: sel.has(id) ? undefined : faceColours(b, COL.pale, COL.dark) }];
    });
    return boxesGeometry(list);
  }, [L.version()]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geo.dispose(), [geo]);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true }), []);
  return <mesh geometry={geo} material={mat} visible={show} />;
}

// Look mode's overlay: the pieces changed since the room was last drawn, as grey stand-ins (removed ones red lines).
function Proxies() {
  useStore();
  const built = L.S.built;
  const geo = useMemo(() => {
    if (!built) return null;
    const was = new Map(built.pieces.map((p) => [p.id, p]));
    const now = new Set(L.S.level.pieces.map((p) => p.id));
    const changed: { min: V3; max: V3 }[] = L.S.level.pieces.filter((p): p is BoxPiece => isBox(p) && JSON.stringify(p) !== JSON.stringify(was.get(p.id)));
    const gone: { min: V3; max: V3 }[] = built.pieces.filter((p): p is BoxPiece => isBox(p) && !now.has(p.id));
    // (M4: a changed or removed kit piece or the side chamber, its boxes as they are now / were: kitsView.tsx)
    changed.push(...changedKitBoxes(built));
    gone.push(...goneKitBoxes(built));
    return {
      solid: changed.length ? boxesGeometry(changed.map((b) => ({ b, c: new THREE.Color("#9a968c") }))) : null,
      gone: gone.length ? edgesGeometry(gone) : null
    };
  }, [L.version(), built]); // eslint-disable-line react-hooks/exhaustive-deps
  const mats = useMemo(() => ({ solid: new THREE.MeshBasicMaterial({ vertexColors: true }), gone: new THREE.LineBasicMaterial({ color: "#e0766a", depthTest: false, transparent: true }) }), []);
  if (!geo) return null;
  return (
    <>
      {geo.solid && <mesh geometry={geo.solid} material={mats.solid} />}
      {geo.gone && <lineSegments geometry={geo.gone} material={mats.gone} renderOrder={10} />}
    </>
  );
}

// The picked pieces outlined, over everything.
function Picked() {
  useStore();
  const geo = useMemo(() => {
    const list = L.S.sel.map(boundsOf).filter((b): b is { min: V3; max: V3 } => !!b);
    return list.length ? edgesGeometry(list) : null;
  }, [L.version()]); // eslint-disable-line react-hooks/exhaustive-deps
  const mat = useMemo(() => new THREE.LineBasicMaterial({ color: "#f3b46b", depthTest: false, transparent: true }), []);
  return geo ? <lineSegments geometry={geo} material={mat} renderOrder={11} /> : null;
}

// The gizmo: three's TransformControls on a point at the picked boxes' middle; a drag moves them all, snapped.
export const dragging = { current: false };
const gizmo: { current: TransformControls | null } = { current: null };
function Gizmo() {
  useStore();
  const camera = useThree((s) => s.camera);
  const dom = useThree((s) => s.gl.domElement) as HTMLCanvasElement;
  const scene = useThree((s) => s.scene);
  const anchor = useMemo(() => new THREE.Object3D(), []);
  const tc = useMemo(() => {
    const t = new TransformControls(camera, dom);
    t.setSize(0.8);
    gizmo.current = t;
    return t;
  }, [camera, dom]);
  // (M4: boxes, kit pieces and the side chamber, each at the middle of its boxes)
  const boxes = L.selectedMovable().map((p) => ({ id: p.id, ...(boundsOf(p.id) ?? placeOf(p)) }));
  const key = boxes.map((p) => p.id).join();
  // where the drag started, and the pieces as they were
  const start = useRef<{ at: THREE.Vector3; from: Map<string, Piece>; group: string } | null>(null);
  useEffect(() => {
    scene.add(anchor);
    const helper = tc.getHelper();
    scene.add(helper);
    const onDrag = (e: { value: unknown }) => {
      dragging.current = !!e.value;
      if (orbitControls.current) orbitControls.current.enabled = !e.value;
      if (e.value) start.current = { at: anchor.position.clone(), from: new Map(L.selectedMovable().map((p) => [p.id, JSON.parse(JSON.stringify(p))])), group: L.newGroup("gizmo") };
      else {
        start.current = null;
        L.emit();
      }
    };
    const onChange = () => {
      const s = start.current;
      if (!s) return;
      const d = anchor.position.clone().sub(s.at);
      L.moveBy([L.snapTo(d.x), L.snapTo(d.y), L.snapTo(d.z)], s.group, s.from);
    };
    tc.addEventListener("dragging-changed", onDrag as never);
    tc.addEventListener("objectChange", onChange);
    return () => {
      tc.removeEventListener("dragging-changed", onDrag as never);
      tc.removeEventListener("objectChange", onChange);
      tc.detach();
      scene.remove(helper, anchor);
      tc.dispose();
    };
  }, [tc, anchor, scene]);
  // follow the picked boxes (not while dragging: the gizmo moves the anchor itself)
  useEffect(() => {
    if (start.current) return;
    if (!boxes.length) {
      tc.detach();
      return;
    }
    const c = new THREE.Vector3();
    for (const p of boxes) c.add(new THREE.Vector3((p.min[0] + p.max[0]) / 2, (p.min[1] + p.max[1]) / 2, (p.min[2] + p.max[2]) / 2));
    anchor.position.copy(c.divideScalar(boxes.length));
    anchor.updateMatrixWorld();
    if (tc.object !== anchor) tc.attach(anchor);
  });
  void key;
  return null;
}

// Click (not drag) on the view: pick the piece under the pointer (shift adds), and put the cursor there.
function Picker() {
  const camera = useThree((s) => s.camera);
  const dom = useThree((s) => s.gl.domElement) as HTMLCanvasElement;
  useEffect(() => {
    let down: { x: number; y: number } | null = null;
    const ray = new THREE.Raycaster();
    // (a press on the gizmo's handles is the gizmo's, not a pick)
    const onDown = (e: PointerEvent) => (down = gizmo.current?.axis ? null : { x: e.clientX, y: e.clientY });
    const onUp = (e: PointerEvent) => {
      if (!down || dragging.current || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5 || e.button !== 0) return;
      if (Tools.tool !== "select" || Tools.placing) return; // (the paint tool's click paints, paintView.tsx; placing a spot, storyView.tsx; the studio's tools, studio.tsx)
      down = null;
      const r = dom.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = raycast(ray.ray.origin, ray.ray.direction, 200);
      if (!hit) return L.select(null, e.shiftKey);
      L.S.cursor = [hit.point.x, hit.normal.y > 0.5 ? hit.point.y : CISTERN_ROOM.start.feet[1], hit.point.z];
      const id = L.ownerOf(hit.box) ?? null;
      L.select(id && groupPickable(L.piece(id)?.group) ? id : null, e.shiftKey); // (a locked or hidden group: not picked)
    };
    dom.addEventListener("pointerdown", onDown);
    dom.addEventListener("pointerup", onUp);
    return () => {
      dom.removeEventListener("pointerdown", onDown);
      dom.removeEventListener("pointerup", onUp);
    };
  }, [camera, dom]);
  return null;
}

// The room as the game draws it, built again a moment after you stop editing (not mid-drag).
let builtStyle = 0;
function LookRebuild() {
  useStore();
  const [sr, setSr] = useState(styleRev.n);
  useEffect(() => onStyle(() => setSr(styleRev.n)), []);
  useEffect(() => {
    if (!L.S.built || (levelText(L.S.built) === L.text() && builtStyle === styleRev.n)) return;
    const t = window.setTimeout(function tick() {
      if (dragging.current || L.S.building) return void (t2 = window.setTimeout(tick, 400));
      L.S.built = JSON.parse(JSON.stringify(L.S.level)) as LevelFile;
      builtStyle = styleRev.n;
      L.S.building = true;
      L.S.buildN++;
      L.emit();
    }, 1200);
    let t2 = 0;
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(t2);
    };
  }, [L.version(), sr]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
function Built() {
  useEffect(() => {
    if (!L.S.built) L.S.built = JSON.parse(JSON.stringify(L.S.level)) as LevelFile;
    L.S.building = false;
    L.emit();
  }, []);
  return null;
}

function Warmup({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl) as unknown as THREE.WebGPURenderer;
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const done = useRef(false);
  const frames = useRef(0);
  useEffect(() => {
    progress(0.85, "Warming up the shaders");
    gl.compileAsync(scene, camera)
      .catch(() => undefined)
      .finally(() => (scenePhase.current = "warm"));
  }, [gl, scene, camera]);
  useFrame(() => {
    if (scenePhase.current !== "warm" || done.current) return;
    frames.current += 1;
    if (frames.current < 6) return;
    done.current = true;
    scenePhase.current = "live";
    onReady();
  });
  return null;
}

export type View = { id: string; label: string; position: V3; target: V3; fov?: number };
export function Stage({ view }: { view: View }) {
  // (drawn again only when the mode or the build changes: the overlays follow the edits themselves)
  useSyncExternalStore(L.subscribe, () => `${L.S.mode}|${L.S.buildN}|${L.S.building}`);
  const s = L.S;
  const [isWebGPU, setIsWebGPU] = useState(true);
  const making = useRef<Promise<never> | null>(null);
  const settings = useCreateSettings(day.settings);
  const look = useMemo<Look>(() => ({ ...DEFAULT_LOOK, ...day.look }), []);
  const registry = useGrabRegistry();
  const p = day.passes ?? {};
  const tier: QualityTier = (new URLSearchParams(location.search).get("tier") as QualityTier) || initialTier();
  const lookMode = s.mode === "look";
  const play = usePlaying(); // (M6: Play puts the game in place of the editor's room and tools: play.tsx)
  return (
    <Canvas
      shadows="percentage"
      dpr={Math.min(topDpr(), day.maxDpr ?? Infinity, play ? playDpr() : Infinity)}
      camera={{ fov: 50, near: 0.05, far: 400 }}
      gl={(props: unknown) =>
        (making.current ??= (async () => {
          progress(0.04, "Starting the renderer");
          let r = new THREE.WebGPURenderer({ ...(props as object), antialias: false, alpha: false });
          try {
            await r.init();
          } catch {
            r = new THREE.WebGPURenderer({ ...(props as object), antialias: false, alpha: false, forceWebGL: true });
            await r.init();
          }
          const gpu = (r.backend as unknown as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
          setIsWebGPU(gpu);
          (window as unknown as { __renderer: string }).__renderer = gpu ? "WebGPU" : "WebGL 2";
          making.current = null;
          progress(0.1, "Loading the stone");
          return r as never;
        })())
      }
    >
      <QualityProvider value={{ tier, isWebGPU }}>
        <SettingsProvider value={settings}>
          <GrabProvider value={registry}>
            <Post look={look} quality={tier} hasHaze={p.haze !== false} bounce={p.bounce !== false} halfBounce={p.halfBounce === true} overlay={p.overlay === true} veil={p.veil === true} veilScale={p.veilScale} veilBare={p.veilBare === true} depthOfField={undefined} sideBlur={p.sideBlur} chromatic={p.chromatic} rush={false} toneMapping={p.toneMapping} temporal={p.temporal} occlusion={p.occlusion} phase={scenePhase} />
            <CameraRig key={view.id} position={view.position} target={view.target} fov={view.fov ?? 60} sprintFov={0.2} registry={registry} />
            {!play && (<>
            <group visible={lookMode}>
              <Suspense fallback={null}>
                <Rooms key={s.buildN} name={CISTERN_ROOM.name} extra={EXTRA} />
                <Built key={"b" + s.buildN} />
                <Warmup
                  onReady={() => {
                    progress(1);
                    window.setTimeout(() => document.getElementById("load")?.classList.add("done"), 300);
                    (window as unknown as { __levelsReady: boolean }).__levelsReady = true;
                  }}
                />
              </Suspense>
              <Suspense fallback={null}>
                <SunShafts room={CISTERN_ROOM} extra={EXTRA} />
                <Motes room={CISTERN_ROOM} count={1400} extra={EXTRA} />
              </Suspense>
            </group>
            <Blockout show={!lookMode || s.building} />
            {lookMode && !s.building && <Proxies />}
            <Picked />
            <Gizmo />
            <Picker />
            <ViewReview />
            <ExtrasInCanvas />
            <KitsInCanvas />
            <LookRebuild />
            </>)}
            {play && <PlayInCanvas />}
          </GrabProvider>
        </SettingsProvider>
      </QualityProvider>
    </Canvas>
  );
}
