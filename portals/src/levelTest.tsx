// Level test: the Cistern on its own, with an orbit and fly camera, to look round and to shoot from set views.
// Built on the port of Codevember Day 29 "Portal" by Adam Chernick (MIT, see LICENSE-codevember.txt).
import { Canvas, extend, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three/webgpu";
import "./shared/engine/instancing";
import { Post } from "./shared/engine/Post";
import { initialTier, topDpr, QualityProvider, scenePhase } from "./shared/engine/quality";
import { SettingsProvider, useCreateSettings } from "./shared/engine/settings";
import { CameraRig, GrabProvider, useGrabRegistry } from "./shared/engine/controls";
import { DEFAULT_LOOK, type Look, type QualityTier } from "./shared/engine/types";
import day from "./29-portal/index";
import { Rooms } from "./29-portal/room";
import { Portals, portals } from "./29-portal/portals";
import { SunShafts, Motes } from "./29-portal/fx";
import { landing, resetShape, splat } from "./29-portal/portal";
import { CISTERN_ROOM, raycast, room, STAIRHALL_ROOM } from "./29-portal/world";
import { stairDoor, stairLoaded, STAIR_VIEWS, stepStairDoor } from "./29-portal/stairhall";
import { CISTERN_VIEWS, cisternLoaded } from "./29-portal/cistern";

extend(THREE as never);
// The cistern is built besides the game's rooms, not among them, and is the room on show.
// ?room=stairhall shows the Stair Hall instead.
const STAIR = new URLSearchParams(location.search).get("room") === "stairhall";
const SHOWN = STAIR ? STAIRHALL_ROOM : CISTERN_ROOM;
room.current = SHOWN;
const EXTRA = [SHOWN];
// The stair hall's door, stepped every frame (forced open from the script with __door(true)).
function DoorDriver() {
  useFrame((_, dt) => stepStairDoor(Math.min(dt, 1 / 20), null, false));
  return null;
}

const bar = document.querySelector("#bar i") as HTMLElement | null;
const label = document.querySelector("#label") as HTMLElement | null;
const progress = (f: number, text?: string) => {
  if (bar) bar.style.transform = `scaleX(${f})`;
  if (text && label) label.textContent = text;
};

type View = { id: string; label: string; position: [number, number, number]; target: [number, number, number]; fov?: number };
// The views to judge the room from.
const VIEWS: View[] = STAIR ? STAIR_VIEWS : CISTERN_VIEWS;

const viewCtl: { set?: (v: View) => void } = {};
const pairCtl: { place?: () => void } = {};

// A pair of portals: one on the east aisle's wall at the walk, its twin on the gallery's back wall.
function placePair(size: number) {
  const shots: [THREE.Vector3, THREE.Vector3][] = [
    [new THREE.Vector3(7.5, 1.9, -2.0), new THREE.Vector3(1, 0, 0)],
    [new THREE.Vector3(-1.8, 5.6, -6.5), new THREE.Vector3(0, 0, -1)]
  ];
  shots.forEach(([from, dir], i) => {
    const p = portals[i];
    const hit = raycast(from, dir);
    if (!hit) return;
    const spot = landing(hit, dir, size, portals.filter((q) => q !== p));
    if (!spot) return;
    resetShape(p);
    p.pos.copy(spot.pos);
    p.quat.copy(spot.quat);
    p.box = spot.box;
    p.size = p.sizeGoal = spot.size;
    p.scale = 0;
    p.scaleVel = 0;
    p.goal = null;
    p.state = "locked";
    splat(p, 4);
  });
}
pairCtl.place = () => placePair(1.5);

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

function Stage({ view }: { view: View }) {
  const [isWebGPU, setIsWebGPU] = useState(true);
  const making = useRef<Promise<never> | null>(null);
  const settings = useCreateSettings(day.settings);
  const look = useMemo<Look>(() => ({ ...DEFAULT_LOOK, ...day.look }), []);
  const registry = useGrabRegistry();
  const p = day.passes ?? {};
  const tier: QualityTier = (new URLSearchParams(location.search).get("tier") as QualityTier) || initialTier();
  return (
    <Canvas
      shadows="percentage"
      dpr={Math.min(topDpr(), day.maxDpr ?? Infinity)}
      camera={{ fov: 50, near: 0.05, far: 400 }}
      gl={(props) =>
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
            <Suspense fallback={null}>
              <Rooms name={SHOWN.name} extra={EXTRA} />
              {STAIR && <DoorDriver />}
              <Portals edge={0} tier={tier} />
              <SunShafts room={SHOWN} extra={EXTRA} />
              <Motes room={SHOWN} count={1400} extra={EXTRA} />
              <Warmup
                onReady={() => {
                  progress(1);
                  window.setTimeout(() => document.getElementById("load")?.classList.add("done"), 300);
                  (window as unknown as { __workshop: boolean }).__workshop = true;
                }}
              />
            </Suspense>
          </GrabProvider>
        </SettingsProvider>
      </QualityProvider>
    </Canvas>
  );
}

function Panel({ view, setView }: { view: View; setView: (v: View) => void }) {
  const [pair, setPair] = useState(false);
  return (
    <aside className="lt-panel">
      <h1>The Cistern</h1>
      <p>Drag to orbit, scroll to zoom, WASD to fly.</p>
      <div className="lt-chips">
        {VIEWS.map((v) => (
          <button key={v.id} aria-pressed={v.id === view.id} onClick={() => setView(v)}>
            {v.label}
          </button>
        ))}
      </div>
      <button
        className="lt-wide"
        onClick={() => {
          if (!pair) pairCtl.place?.();
          else for (const q of portals.slice(0, 2)) q.state = "closing";
          setPair(!pair);
        }}
      >
        {pair ? "Close the portals" : "Portal up to the gallery"}
      </button>
    </aside>
  );
}

function App() {
  const [view, setView] = useState(VIEWS[0]);
  viewCtl.set = setView;
  return (
    <>
      <div className="lt-stage">
        <Stage view={view} />
      </div>
      <Panel view={view} setView={setView} />
    </>
  );
}

// Handles for the screenshot script.
Object.assign(window as unknown as Record<string, unknown>, {
  __views: VIEWS,
  __view: (id: string | View) => {
    const v = typeof id === "string" ? VIEWS.find((x) => x.id === id) : id;
    if (v) viewCtl.set?.(v);
  },
  __pair: () => pairCtl.place?.(),
  __cistern: STAIR ? { textures: cisternLoaded.textures, get models() { return stairLoaded.models; } } : cisternLoaded,
  __door: (open: boolean) => (stairDoor.forced = open)
});

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
