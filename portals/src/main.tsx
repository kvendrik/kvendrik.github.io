// Standalone host for Codevember Day 29 "Portal" by Adam Chernick (MIT, see LICENSE-codevember.txt).
// Adapted from shared/engine/Stage.tsx: the same WebGPU renderer (WebGL 2 fallback), quality tiers, settings store,
// post stack and shader warm-up, without the site's hub or HUD. The only UI is a loading bar with a line of text.
import { Canvas, extend, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three/webgpu";
import "./shared/engine/instancing";
import "./ours/studioLink"; // the studio's live link: overrides from open workshop pages (DATA.md)
import { Post } from "./shared/engine/Post";
import { AdaptiveQuality, initialTier, topDpr, QualityProvider, scenePhase, useQuality, type QualityChoice } from "./shared/engine/quality";
import { SettingsProvider, useCreateSettings } from "./shared/engine/settings";
import { CameraRig, GrabProvider, useGrabRegistry } from "./shared/engine/controls";
import { sound } from "./shared/engine/sound";
import { DEFAULT_LOOK, type Look, type QualityTier } from "./shared/engine/types";
import day, { playCistern } from "./29-portal/index";
import { cisternLoaded } from "./29-portal/cistern";
import { beginIntro, skipIntro } from "./ours/intro";
(globalThis as unknown as { __cisternLoaded: unknown }).__cisternLoaded = cisternLoaded;
import { hintSound, muffle, throughAir, warmVoices } from "./ours/moments";
import { storyCtl } from "./ours/handsRig";
import { warmSwarm } from "./ours/swarm";
import { windAmount } from "./29-portal/plants";
(window as unknown as { __wind: unknown }).__wind = windAmount; // for checks (tools/): the plants' wind
import { ambience } from "./ours/music";
import { CanvasSlot } from "./ours/slot";
import { uploadGradually } from "./ours/upload";
import { mountReadout, PerfProbe, quality as perfQuality, STEPS as QUALITY_STEPS } from "./ours/perf";
import { levelFromAddress } from "./ours/levels";
import { putLevel } from "./ours/levelSlot";
import { enableLinks } from "./ours/linkCrossing";

extend(THREE as never);

// ---- the studio: `?level=<id>` plays that level (a hidden one too: LEVELS.md "The level registry"), put in the game's
// one level slot before anything is built; it starts from its start, the opening is the start level's alone.
{
  const asked = levelFromAddress();
  if (asked) putLevel(asked);
  enableLinks(); // (links between levels the address lets the game follow, `?links=<flag>`: ours/linkCrossing.ts)
}

// ---- the loading bar
const bar = document.querySelector("#bar i") as HTMLElement | null;
const label = document.querySelector("#label") as HTMLElement | null;
let shown = 0;
const progress = (f: number, text?: string) => {
  shown = Math.max(shown, f);
  if (bar) bar.style.transform = `scaleX(${shown})`;
  if (text && label) label.textContent = text;
};
// Port: loaded, the bar fades and "Click to play" comes up; the click lifts the black slowly and starts the opening
// (ours/intro.ts: the cistern's, the first time; elsewhere play just begins). The click also captures the cursor.
const finishLoading = () => {
  progress(1);
  const load = document.getElementById("load");
  window.setTimeout(() => load?.classList.add("ready"), 500);
  const go = () => {
    if (!load?.classList.contains("ready") || load.classList.contains("done")) return;
    load.classList.add("done");
    const canvas = document.querySelector("#root canvas") as HTMLCanvasElement | null;
    if (canvas && !matchMedia("(pointer: coarse)").matches) {
      try {
        (canvas.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => undefined);
      } catch {
        /* dragging still looks round */
      }
    }
    beginIntro();
  };
  load?.addEventListener("click", go);
  // a key works as well as a click
  window.addEventListener("keydown", (e) => {
    if (e.code === "Enter" || e.code === "Space") go();
  });
};
THREE.DefaultLoadingManager.onProgress = (_url, done, total) => progress(0.1 + 0.6 * (done / Math.max(1, total)), "Loading the stone and brick");

// ---- a hidden readout (?fps in the address, or I): how fast, the 1% low, draw calls, the resolution step, which
// renderer and tier (ours/perf.ts). Off unless asked for.
const info = { renderer: "", tier: "", fps: 0 };
mountReadout(document.getElementById("info"), () => `${info.renderer || "starting"} · ${info.tier} tier`);

// ---- quiet music of our own (ours/music.ts), started by the first press; their sound engine plays the effects
muffle.set = (seconds) => ambience.muffle(seconds);
const wake = () => {
  ambience.start();
  window.setTimeout(warmVoices, 200);
  window.setTimeout(warmSwarm, 400);
};
for (const e of ["pointerdown", "keydown"]) window.addEventListener(e, wake, { capture: true });
if (sound.muted) sound.setMuted(false);

// ---- warm-up, as in Stage.tsx: compile everything behind the loader, then show
type Pipelines = { getForRender: (o: unknown, p?: { push: (p: Promise<void>) => void } | null) => unknown; updateForRender: (o: unknown) => void };
function buildInBackground(gl: THREE.WebGPURenderer, count: { pending: number; lastNewAt: number }) {
  const pipelines = (gl as unknown as { _pipelines?: Pipelines })._pipelines;
  if (!pipelines || !pipelines.getForRender) return () => {};
  const own = Object.prototype.hasOwnProperty.call(pipelines, "updateForRender");
  const before = pipelines.updateForRender;
  const tracker = {
    push(promise: Promise<void>) {
      count.pending += 1;
      count.lastNewAt = performance.now();
      const settle = () => (count.pending -= 1);
      promise.then(settle, settle);
    }
  };
  pipelines.updateForRender = (o) => {
    pipelines.getForRender(o, tracker);
  };
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (own) pipelines.updateForRender = before;
    else delete (pipelines as Partial<Pipelines>).updateForRender;
  };
}

const SPIN = 16; // frames of the look round behind the loader: 8 directions, level and up
function Warmup({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl) as unknown as THREE.WebGPURenderer;
  const size = useThree((s) => s.size);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const run = useRef({ frames: 0, smooth: 0, gpuDone: false, gpuDoneAt: 0, finished: false, warmAt: 0 });
  const compiling = useRef({ pending: 0, lastNewAt: 0, release: () => {} });
  const unhidden = useRef<THREE.Object3D[]>([]);
  useEffect(() => {
    let cancelled = false;
    scenePhase.current = "hold";
    progress(0.75, "Warming up the shaders");
    compiling.current.release = buildInBackground(gl, compiling.current);
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(async () => {
        // Port: the cistern's scans and props load in the background; wait for them behind the loader, so they're
        // uploaded and their shaders built now, not a few seconds into play (that was the stutter at the start).
        if (playCistern()) {
          progress(0.78, "Bringing in the cistern");
          const t0 = performance.now();
          while (!cancelled && !(cisternLoaded.textures >= 6 && cisternLoaded.models) && performance.now() - t0 < 20000) {
            await new Promise((r) => window.setTimeout(r, 120));
          }
          // a few frames for the props to be added to the scene
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          if (cancelled) return;
          progress(0.82, "Warming up the shaders");
        }
        // Port (memory): the textures first, a few a frame (ours/upload.ts), hidden things' too, then the shaders.
        await uploadGradually(gl, scene, undefined, () => cancelled);
        if (cancelled) return;
        const hidden: THREE.Object3D[] = [];
        scene.traverse((o) => {
          if (o.visible) return;
          o.visible = true;
          hidden.push(o);
        });
        try {
          await Promise.race([gl.compileAsync(scene, camera), new Promise((r) => window.setTimeout(r, 15000))]);
        } catch (e) {
          console.warn(e);
        }
        for (const o of hidden) o.visible = false;
        if (cancelled) return;
        gl.setSize(size.width, size.height, false);
        scenePhase.current = "warm";
        progress(0.9);
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      compiling.current.release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame(() => {
    if (scenePhase.current !== "warm") return;
    // Port: behind the loader, the eye turns all the way round, level and then looking up, so that everything in every
    // direction is drawn once for real (its pipelines built, its textures uploaded) before "Click to play": not in the
    // first seconds of play, which froze the page for seconds on a first visit.
    const k = run.current.frames;
    if (k < SPIN) {
      const yaw = (k % (SPIN / 2)) * ((Math.PI * 2) / (SPIN / 2));
      const pitch = k < SPIN / 2 ? -0.05 : 0.65;
      camera.quaternion.setFromEuler(new THREE.Euler(pitch, camera.rotation.y + yaw, 0, "YXZ"));
      camera.updateMatrixWorld();
      progress(0.9 + 0.09 * (k / SPIN), "Almost there");
    }
    if (k >= 3) return;
    scene.traverse((o) => {
      if (o.visible) return;
      o.visible = true;
      unhidden.current.push(o);
    });
  }, 0.5);
  useFrame((_, delta) => {
    const s = run.current;
    for (const o of unhidden.current) o.visible = false;
    unhidden.current.length = 0;
    if (scenePhase.current !== "warm" || s.finished) return;
    s.frames += 1;
    if (s.frames === 1) {
      s.warmAt = performance.now();
      const done = () => {
        s.gpuDone = true;
        s.gpuDoneAt = performance.now();
      };
      const device = (gl.backend as unknown as { device?: { queue: { onSubmittedWorkDone: () => Promise<void> } } }).device;
      if (device) device.queue.onSubmittedWorkDone().then(done, done);
      else done();
      return;
    }
    const shaders = compiling.current;
    const overdue = performance.now() - s.warmAt > 30000;
    if (!overdue && s.frames < SPIN + 2) return; // the look round first
    if (!overdue && (!s.gpuDone || shaders.pending > 0 || performance.now() - shaders.lastNewAt < 150)) return;
    s.smooth = delta < 1 / 12 ? s.smooth + 1 : 0;
    if (!(overdue || s.smooth >= 4 || performance.now() - s.gpuDoneAt > 2500)) return;
    s.finished = true;
    shaders.release();
    scenePhase.current = "live";
    onReady();
  }, 2);
  return null;
}

// M mutes. The room (Hall) and the edge (Ember) stay at their defaults.
function Keys({ settings }: { settings: ReturnType<typeof useCreateSettings> }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "KeyM") {
        const muted = ambience.toggleMute();
        sound.setMuted(muted);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [settings]);
  return null;
}

function Pointer() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const dom = gl.domElement;
    const change = () => document.body.classList.toggle("locked", document.pointerLockElement === dom);
    document.addEventListener("pointerlockchange", change);
    return () => document.removeEventListener("pointerlockchange", change);
  }, [gl]);
  return null;
}

const ADAPT_OFF = /[?&]noadapt\b/.test(location.search);
const NO_PERF = /[?&]noperf\b/.test(location.search);
const PIXEL_BUDGET = 2.2e6;
const pixelBudgetDpr = () => Math.max(0.75, Math.round(Math.sqrt(PIXEL_BUDGET / Math.max(1, innerWidth * innerHeight)) * 20) / 20);

function App() {
  const making = useRef<Promise<never> | null>(null);
  const [autoTier, setAutoTier] = useState<QualityTier>(initialTier);
  const [isWebGPU, setIsWebGPU] = useState(true);
  const [failed, setFailed] = useState<string | null>(null);
  const settings = useCreateSettings(day.settings);
  const look = useMemo<Look>(() => ({ ...DEFAULT_LOOK, ...day.look }), []);
  const registry = useGrabRegistry();
  // Port (memory): a pixel budget on top of the cap: every target the frame draws into (the scene's passes, the portals'
  // views) is sized from the drawing buffer, so a big high-DPI screen (a 3024x1964 laptop at DPR 2) is held to about
  // 2.2 million pixels; it follows the window's size.
  const [budgetDpr, setBudgetDpr] = useState(pixelBudgetDpr);
  useEffect(() => {
    const resize = () => setBudgetDpr(pixelBudgetDpr());
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  // Port (perf): the safety net's resolution step (ours/perf.ts), a fraction of the budget's DPR, which stays the ceiling.
  const [qualityStep, setQualityStep] = useState(perfQuality.step);
  useEffect(() => {
    perfQuality.listeners.add(setQualityStep);
    return () => void perfQuality.listeners.delete(setQualityStep);
  }, []);
  const dpr = Math.round(Math.min(topDpr(), day.maxDpr ?? Infinity, budgetDpr) * QUALITY_STEPS[qualityStep] * 100) / 100;
  perfQuality.dpr = dpr;
  const tier = autoTier;
  // Port (perf): the tier (which rebuilds the whole post stack: a stall, and the bounce light swapped for plain occlusion)
  // only steps down once the resolution has stepped as far as it goes; `?noadapt` holds both, `?noperf` is as before.
  const tierChoice: QualityChoice = ADAPT_OFF ? tier : NO_PERF || qualityStep >= QUALITY_STEPS.length - 1 ? "auto" : tier;
  const p = day.passes ?? {};
  info.tier = tier;

  useEffect(() => {
    if (failed) progress(1, failed);
  }, [failed]);

  return (
    <Canvas
      className="cv-canvas"
      shadows="percentage"
      dpr={dpr}
      camera={{ fov: 36, near: 0.05, far: 400 }}
      gl={(props) =>
        (making.current ??= (async () => {
          progress(0.04, "Starting the renderer");
          let renderer = new THREE.WebGPURenderer({ ...(props as object), antialias: false, alpha: false });
          try {
            await renderer.init();
          } catch (e) {
            console.error(e);
            renderer = new THREE.WebGPURenderer({ ...(props as object), antialias: false, alpha: false, forceWebGL: true });
            try {
              await renderer.init();
            } catch (again) {
              console.error(again);
              setFailed("This needs WebGPU or WebGL 2");
              return new Promise<never>(() => {});
            }
          }
          const webgpu = (renderer.backend as unknown as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
          setIsWebGPU(webgpu);
          (window as unknown as { __portalRenderer: string }).__portalRenderer = webgpu ? "webgpu" : "webgl";
          (window as unknown as { __portalGL: unknown }).__portalGL = renderer; // for checks: renderer.info (draw calls, triangles)
          info.renderer = webgpu ? "WebGPU" : "WebGL 2 fallback";
          console.info("Portal renderer:", info.renderer);
          making.current = null;
          progress(0.1, "Loading the stone and brick");
          return renderer as never;
        })())
      }
    >
      <QualityProvider value={{ tier, isWebGPU }}>
        <SettingsProvider value={settings}>
          <GrabProvider value={registry}>
            <Post look={look} quality={tier} hasHaze={p.haze !== false} bounce={p.bounce !== false} halfBounce={p.halfBounce === true} overlay={p.overlay === true} veil={p.veil === true} veilScale={p.veilScale} veilBare={p.veilBare === true} depthOfField={p.depthOfField} sideBlur={p.sideBlur} chromatic={p.chromatic} rush={p.rush ?? day.explore === true} toneMapping={p.toneMapping} temporal={p.temporal} occlusion={p.occlusion} phase={scenePhase} />
            <AdaptiveQuality choice={tierChoice} floor={day.autoFloor} tier={tier} phase={scenePhase} onDowngrade={setAutoTier} onFps={(fps) => { info.fps = fps; }} />
            <CameraRig position={day.camera.position} target={day.camera.target} fov={day.camera.fov} sprintFov={day.camera.sprintFov ?? 0} limits={day.camera.limits} registry={registry} />
            <Keys settings={settings} />
            <Pointer />
            <CanvasSlot />
            <PerfProbe />
            <Suspense fallback={null}>
              <day.Scene />
              <Warmup
                onReady={() => {
                  finishLoading();
                  (window as unknown as { __portalReady: boolean }).__portalReady = true;
                }}
              />
            </Suspense>
          </GrabProvider>
        </SettingsProvider>
      </QualityProvider>
    </Canvas>
  );
}

// ---- the tutorial: one hint at a time, each shown once, each gone the moment it's done; a soft glint as each appears
{
  const hint = document.getElementById("hint");
  const seen = new Set<string>();
  let timer = 0;
  const KEY = (k: string) => `<kbd>${k}</kbd>`;
  const show = (key: string, html: string, delay: number, level = 1, low = false) => {
    if (seen.has(key)) return;
    seen.add(key);
    window.clearTimeout(timer);
    hint?.classList.remove("on");
    timer = window.setTimeout(() => {
      if (want() !== key) return; // QA: things moved on in the last moment (the 150 ms poll hadn't caught it yet)
      if (hint) hint.innerHTML = html; // fixed strings only
      hint?.classList.add("on");
      hintSound(level, low);
    }, delay);
  };
  const hide = () => {
    window.clearTimeout(timer);
    hint?.classList.remove("on");
  };
  // Port: the hint follows the portals' real state at every step (Q can take one back, a placed one can be peeled off),
  // from the moment the power is his until he first steps through. Each change waits its beat before it shows.
  type Slot = { state: string; casting?: boolean };
  const LESSONS: Record<string, { html: string; delay: number; level: number; low?: boolean }> = {
    q: { html: `Press ${KEY("Q")}`, delay: 1400, level: 1 },
    click: { html: "Click a wall to place it", delay: 700, level: 0.8 },
    q2: { html: `Press ${KEY("Q")} again`, delay: 1100, level: 0.8 },
    step: { html: "Step through", delay: 1000, level: 0.8, low: true }
  };
  let active = false;
  let showing = "";
  const been = new Set<string>();
  const want = () => {
    const ps = (window as unknown as { __portalState?: { portals: Slot[] } }).__portalState?.portals;
    if (!ps) return "";
    const pair = [ps[0], ps[1]];
    // QA: the throw is under way from the click (the arm goes out, the portal leaves at its peak, 0.2 s later): "Click a
    // wall" no longer, or its 0.7 s timer could put it up for a moment as you click.
    if (pair.some((p) => p.state === "carried" && !p.casting)) return "click";
    if (pair.some((p) => p.state === "flying" || p.state === "carried")) return "";
    const down = pair.filter((p) => p.state === "locked").length;
    return down === 2 ? "step" : down === 1 ? "q2" : "q";
  };
  const follow = () => {
    const key = active ? want() : "";
    if (key === showing) return;
    showing = key;
    if (!key) return hide();
    const l = LESSONS[key];
    // A step back (Q took the portal away) re-shows a hint sooner than the first time.
    const again = been.has(key);
    been.add(key);
    seen.delete(key);
    show(key, l.html, again ? Math.min(l.delay, 500) : l.delay, l.level, l.low);
  };
  window.addEventListener("portal:power", () => {
    if (seen.has("done")) return;
    active = true;
    showing = "";
    follow();
  });
  for (const ev of ["portal:summoned", "portal:landed", "portal:closed", "portal:thrown"]) window.addEventListener(ev, follow);
  window.setInterval(follow, 150); // (peels, room changes and story resets send no event)
  window.addEventListener("portal:through", () => {
    seen.add("done");
    active = false;
    showing = "";
    hide();
    throughAir();
  });
}

// For checks (tools/): the story's controls (skip it, start it again). The tuning sidebar lives in the workshop only.
(window as unknown as { __storyCtl: unknown }).__storyCtl = storyCtl;

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
