// The player's hands in the port: "Rigged hand" by Elena FF (sketchfab.com/elenaferfor), CC BY-SA 4.0, animated by
// hands.js. Loaded before the warm-up (so their shaders compile behind the loader), drawn on a layer of their own that
// the views through portals leave out, and moved with the camera every frame. The game writes `handsCtl.input` and calls
// `handsCtl.hands.trigger(...)`; this reads the one and owns the other.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { suspend } from "suspend-react";
import * as THREE from "three/webgpu";
import { loadGltfJson } from "./gltfLoad";
import { asset } from "../shared/assets";
import * as TSL from "three/tsl";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
// @ts-expect-error plain JS module
import { createHands } from "./hands.js";
import { CHOICES } from "./choices.data";
import { onTable } from "../shared/data/table";
// @ts-expect-error plain JS module
export { CAST_TIMING } from "./hands.js"; // the cast and close timing, one place (hands.js)

export const HANDS_LAYER = 15;
// The scanned "Rigged hand" model, only when asked for: #scanned or ?scanned in the address (also with other words, as
// in #dev-scanned). Otherwise the procedural hands build, as the user saw and preferred them before the model loaded.
// Port: off for the public release (the model is CC BY-SA and is not shipped); flip to the line below to try it locally.
// const wantScanned = () => typeof location !== "undefined" && (/scanned/.test(location.hash) || new URLSearchParams(location.search).has("scanned"));
const wantScanned = () => false;
// The portal pair's colours (Ember): orange, blue.
const ORANGE = new THREE.Color("#ff4a0a");
const BLUE = new THREE.Color("#2e52ff");

type HandsApi = {
  group: THREE.Group;
  update: (dt: number, ctx: unknown) => void;
  trigger: (name: string, opts?: { onPeak?: () => void; timeline?: Record<string, number> }) => void;
  setPortalColor: (a: THREE.Color, b: THREE.Color) => void;
  setDebugPose: (name: string | null) => void;
  poses: string[];
  sequences: string[];
  cameraPitchOffset: number;
  busy: boolean;
  credit: string;
  dispose: () => void;
  // The found knife (hands.js, knife.js): only when built with one (<Hands knife />).
  cameraHeightOffset?: number;
  cameraForwardOffset?: number;
  cameraRollOffset?: number;
  knifeParts?: [string, number, number][];
  seqTime?: () => { name: string; t: number } | null;
  onStep?: ((side: number, info: { knife: boolean }) => void) | null;
  knife?: KnifeApi | null;
};
export type KnifeApi = {
  object: THREE.Group;
  credit: string;
  readonly held: boolean;
  readonly inHand: boolean;
  place: (position: THREE.Vector3, yaw?: number) => void;
  reset: () => void;
  take: () => void;
  readonly stowed: boolean;
};

// The found knife, loaded only where <Hands knife />: the ceremonial restyle (knifeStyle.ts, models/knife_ceremonial.gltf.json)
// of "Shabby Knife" by Hesoyam (sketchfab.com/soup110), CC BY 4.0. Its bare silver and steel reflect knife.js's stand-in
// for the room (the hall has no environment map).
import { KNIFE_SFX, knifeAllSound, knifeInspectSound, knifePickupSound, knifeStepSound, knifeStowSound } from "./moments";
import { createStyledKnife } from "./knifeStyle";
// @ts-expect-error plain JS module
import { roomEnv } from "./knife.js";
const styledKnife = (T: unknown, g: unknown, tsl: unknown, o: Record<string, unknown>) => createStyledKnife(T, g, tsl, { found: 1, envNode: roomEnv(tsl), ...o });
import { orbitPoint } from "../shared/engine/controls";

import { DISCOVER, DISCOVER_SFX, VOICE, WHAT_IS, whatIsSound, decodeAll, discoverSound, marvelSound, preloadVoices, stopMoments, voiceLine, voiceSlices } from "./moments";

// Port (perf): the tilt's axes, made once (not two vectors a frame)
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);
if (typeof window !== "undefined") preloadVoices();

// The story's switches, set by the game (index.tsx) for the dev panel: skip the opening, or play it again.
export const storyCtl = { skip: () => {}, restart: () => {}, phase: () => "seek" as string };
// While set, the dev panel says whether a portal is held (the game otherwise decides).
export const devHold = { on: false };

// Which sound design plays with finding the power (swarm.tsx): A "Light" or B "Fire". The game's is data/choices.json
// (choices.data.ts; DATA.md); a viewer's own pick, remembered in their browser, wins. The workshop's Choices section edits
// the file's through the studio's override layer, and that becomes the viewer's pick (none, when it is the file's).
export const powerSound = {
  get(): "A" | "B" {
    try {
      const v = localStorage.getItem("power-sound");
      return v === "A" || v === "B" ? v : CHOICES.live.powerSound;
    } catch {
      return CHOICES.live.powerSound;
    }
  },
  set(v: "A" | "B") {
    try {
      localStorage.setItem("power-sound", v);
    } catch {
      /* not remembered */
    }
  }
};

onTable("choices", () => {
  try {
    if (CHOICES.live.powerSound === CHOICES.bundled.powerSound) localStorage.removeItem("power-sound");
    else powerSound.set(CHOICES.live.powerSound);
  } catch {
    /* not remembered */
  }
});

export const handsCtl = {
  hands: null as HandsApi | null,
  // `portal`: the portal the hands are working (called up, held, thrown, let go): their glow and sparks take its colour.
  // null: both at once (the right hand orange, the left blue).
  input: { moveSpeed: 0, onGround: true, yaw: 0, pitch: 0, holding: false, hang: 2.3, portal: null as number | null },
  discovered: false,
  // The moment the power is found: once, the first time the player takes control.
  discover() {
    if (this.discovered || !this.hands) return;
    this.discovered = true;
    this.playDiscover();
  },
  // The voiced sequences, any time (the workshop's buttons too).
  // `designed`: with the sound design (DISCOVER_SFX); the workshop's options board plays its own picks instead.
  async playDiscover(alongside?: () => void, designed = true, recorded = true) {
    const hands = this.hands;
    if (!hands) return;
    // the moment the power is found, as the game plays it (data/choices.json powerMoment): "discover", the designed one;
    // A or B, one of the two quieter "What is this?" (the workshop's options)
    const moment = CHOICES.live.powerMoment;
    if (moment !== "discover") return this.playWhatIs(moment);
    const token = ++this.momentToken;
    if (designed && recorded) await decodeAll(DISCOVER_SFX.map((s) => s.url));
    if (token !== this.momentToken) return; // skipped or stopped while its sounds were loading
    voiceSlices(VOICE.discover, DISCOVER.slices, () => {
      hands.trigger("discover", { timeline: DISCOVER.timeline } as never);
      if (designed) discoverSound(recorded);
      alongside?.();
    }, { duckFor: DISCOVER.timeline.end });
  },
  // "What is this?" (two options for the workshop): the embers come to his hands, he asks under his breath.
  async playWhatIs(which: "A" | "B") {
    const hands = this.hands;
    if (!hands) return;
    const W = WHAT_IS[which];
    const token = ++this.momentToken;
    await decodeAll([W.voice, ...W.sfx.map((s) => s.url)]);
    if (token !== this.momentToken) return;
    voiceSlices(W.voice, [{ at: W.at, from: 0, to: 9, gain: W.gain, wet: W.wet }], () => {
      hands.trigger(which === "A" ? "whatA" : "whatB");
      whatIsSound(which);
    }, { duckFor: W.end });
  },
  // Stop any voiced moment in flight: the voice and its sounds, and the hands' sequence.
  momentToken: 0,
  stopMoment() {
    this.momentToken += 1;
    this.marvelUntil = 0;
    stopMoments();
    (this.hands as unknown as { stop?: () => void } | null)?.stop?.();
  },
  marveled: false,
  // The first time he steps through a portal: the whoosh dies away, a beat of quiet, then he looks at his hand and,
  // under his breath, "Oh… oh." He slows to a wondering walk while he looks.
  marvelUntil: 0,
  get marveling() {
    return performance.now() < this.marvelUntil;
  },
  // The first time he holds a portal (the user's choice): a beat of stillness looking at it, then under his breath,
  // "Oh… oh.", with the holding gesture. Only if he is still holding it by then (and not mid-gesture).
  firstHold(stillHolding: () => boolean) {
    if (this.marveled || !this.hands) return;
    this.marveled = true;
    window.setTimeout(() => {
      if (!stillHolding() || this.busy) {
        this.marveled = false; // try again the next time he holds one
        return;
      }
      this.marvelUntil = performance.now() + 3200;
      this.playMarvel(true);
    }, 2000);
  },
  firstThrough() {
    if (this.marveled || !this.hands) return;
    this.marveled = true;
    window.setTimeout(() => {
      if (this.busy) return; // already calling one up or placing one: no pause to look
      this.marvelUntil = performance.now() + 3200;
      this.playMarvel(false);
    }, 1500);
  },
  playMarvel(holding = false) {
    const hands = this.hands;
    if (!hands) return;
    // Port (body, 3 Dec playtest): the portal's hum no longer steps back for the line (that sounded unreal); the voice
    // fits over it instead: thinned below 150 Hz, where the hum is, lifted 6 dB round 3 kHz, where the hum is all but
    // silent, and 3 dB louder. (The music still dips under it: duckFor.)
    voiceLine(VOICE.marvel, () => {
      hands.trigger("marvel", holding ? ({ holding: true } as never) : undefined);
      marvelSound(holding ? 0.7 : 1);
    }, { duckFor: 3.2, gain: 1.35, wet: 0.08, presence: 6 }); // (user: louder; it was lost under the portal)
  },

  trigger(name: string, opts?: { onPeak?: () => void }) {
    if (this.hands) this.hands.trigger(name, opts);
    else opts?.onPeak?.();
  },
  get busy() {
    return this.hands?.busy ?? false;
  },
  get pitchOffset() {
    return this.hands?.cameraPitchOffset ?? 0;
  },

  // The found knife. `knife` in the input: true carries it (straight into the hand if it is on the floor), false lowers it
  // out of view, unset carries it once picked up. Crouching, the camera drops by heightOffset and leans by forwardOffset.
  knifeInput: { knife: undefined as boolean | undefined },
  async playKnifePickup() {
    const hands = this.hands;
    if (!hands?.knife) return;
    await decodeAll(KNIFE_SFX.pickup.map((s) => s.url));
    hands.trigger("knifePickup");
    knifePickupSound();
  },
  async playKnifeInspect() {
    const hands = this.hands;
    if (!hands?.knife) return;
    await decodeAll(KNIFE_SFX.inspect.map((s) => s.url));
    hands.trigger("knifeInspect");
    knifeInspectSound();
  },
  // Puts it away in his right trouser pocket (from carrying it; from the floor it comes up in the hand first).
  async playKnifeStow() {
    const hands = this.hands;
    if (!hands?.knife) return;
    await decodeAll(KNIFE_SFX.stow.map((s) => s.url));
    hands.trigger("knifeStow");
    knifeStowSound();
  },
  // The whole of it, one continuous sequence: picks it up, looks it over, puts it away.
  async playKnifeAll() {
    const hands = this.hands;
    if (!hands?.knife) return;
    await decodeAll([...KNIFE_SFX.pickup, ...KNIFE_SFX.inspect, ...KNIFE_SFX.stow].map((s) => s.url));
    hands.trigger("knifeAll");
    knifeAllSound(hands.knifeParts ?? []);
  },
  get heightOffset() {
    return this.hands?.cameraHeightOffset ?? 0;
  },
  get forwardOffset() {
    return this.hands?.cameraForwardOffset ?? 0;
  },
};

// For checks (tools/): the same object the workshop exposes.
if (typeof window !== "undefined") Object.assign(window, { __handsCtl: handsCtl, __devHold: devHold });

// `fromCamera`: read the look (yaw, pitch) off the camera instead of the game, and tilt the camera by the hands'
// cameraPitchOffset itself (the workshop's orbit rig knows nothing of it).
// `knife`: also load the found knife (workshop only, for now) and hand it to hands.js. Its default is handsOptions.knife,
// which the Animations page sets for its knife clips (the game's own <Hands /> then loads it; the game never sets it).
export const handsOptions = { knife: false };
export function Hands({ fromCamera = false, visible = true, knife = handsOptions.knife }: { fromCamera?: boolean; visible?: boolean; knife?: boolean }) {
  const camera = useThree((s) => s.camera);
  const applied = useRef(0);
  const euler = useMemo(() => new THREE.Euler(0, 0, 0, "YXZ"), []);
  const tilt = useMemo(() => new THREE.Quaternion(), []);
  const models = suspend(async () => {
    // The procedural hands are the default (the user's choice); the scanned hand only with "scanned" in the address.
    if (!wantScanned()) return null;
    try {
      return await Promise.all([loadGltfJson(asset("model:rigged-hand")), loadGltfJson(asset("model:rigged-hand"))]);
    } catch (e) {
      console.warn("Hand model not loaded; using procedural hands", e);
      return null;
    }
  }, ["portal-hands"]);
  const knifeModel = suspend(async () => {
    if (!knife) return null;
    // (what stage the knife is at, shown by the workshop while it waits: a failure says why instead of waiting forever)
    const say = (m: string) => ((window as unknown as { __knifeStatus?: string }).__knifeStatus = m);
    try {
      say("fetching the model");
      const g = await loadGltfJson(asset("model:knife"));
      say("model loaded, building");
      return g;
    } catch (e) {
      console.warn("Knife model not loaded", e);
      say(`the model didn't load: ${(e as Error)?.message ?? e}`);
      return null;
    }
  }, ["portal-knife", knife]);
  const lifted = useMemo(() => new THREE.Vector3(), []);
  const lastEye = useMemo(() => new THREE.Vector3(), []);
  const lift = useMemo(() => new THREE.Vector3(), []);
  const hands = useMemo(() => {
    // Each build gets its own copies: building moves the meshes out of what it is given, and a remount (a suspense
    // retry) would otherwise find the cached model already emptied.
    const own = models?.map((g) => ({ ...g, scene: cloneSkinned(g.scene) as THREE.Group }));
    let h: HandsApi;
    try {
      h = createHands(THREE, { models: own, TSL, layer: HANDS_LAYER, knife: knifeModel, knifeFactory: styledKnife }) as HandsApi;
    } catch (e) {
      console.warn("Hand model failed; using procedural hands", e);
      h = createHands(THREE, { TSL, layer: HANDS_LAYER, knife: knifeModel, knifeFactory: styledKnife }) as HandsApi;
    }
    h.setPortalColor(ORANGE, BLUE);
    // Carrying the knife: now and then a faint sound of it on a footfall.
    h.onStep = (side, info) => {
      if (info.knife) knifeStepSound(side);
    };
    return h;
  }, [models, knifeModel]);
  useEffect(() => {
    // Vertex buffers per mesh (WebGPU's limit is 8; interleaved attributes share one), for checks.
    const report: { name: string; buffers: number }[] = [];
    hands.group.traverse((o) => {
      const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
      if (!g || !(o as THREE.Mesh).isMesh) return;
      const bufs = new Set<unknown>();
      for (const a of Object.values(g.attributes)) bufs.add((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data : a);
      if ((o as THREE.InstancedMesh).isInstancedMesh) bufs.add("instanceMatrix");
      report.push({ name: o.name || o.type, buffers: bufs.size });
    });
    (window as unknown as { __handsDebug: unknown }).__handsDebug = report;
    handsCtl.hands = hands;
    camera.layers.enable(HANDS_LAYER);
    return () => {
      handsCtl.hands = null;
      hands.dispose();
    };
  }, [hands, camera]);

  const last = useRef({ yaw: 0, pitch: 0, init: false });
  const ctx = useMemo(() => ({ time: 0, moveSpeed: 0, onGround: true, lookDelta: { x: 0, y: 0 }, holding: false, holdPoint: new THREE.Vector3(0, -0.12, -1.7) }), []);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 20);
    const i = handsCtl.input;
    hands.group.visible = visible;
    if (fromCamera) {
      // The orbit rig sets the camera afresh every frame (it runs first): read the look, then tilt it.
      euler.setFromQuaternion(camera.quaternion, "YXZ");
      i.yaw = euler.y;
      i.pitch = euler.x;
      applied.current = hands.cameraPitchOffset;
      camera.quaternion.multiply(tilt.setFromAxisAngle(AXIS_X, applied.current));
      // the head's roll (the knife: leaning onto a leg as he steps in, glancing at the hip)
      if (hands.cameraRollOffset) camera.quaternion.multiply(tilt.setFromAxisAngle(AXIS_Z, hands.cameraRollOffset));
      // Crouching for the knife: the eye drops and leans forward. Moved by the change since last frame, the orbit's point
      // with it, so the rig keeps looking the same way and hands the offset back next frame.
      lift.set(-Math.sin(euler.y), 0, -Math.cos(euler.y)).multiplyScalar(hands.cameraForwardOffset ?? 0);
      lift.y = hands.cameraHeightOffset ?? 0;
      // A new view puts the camera somewhere else outright, without the offset: start the offset again from nothing.
      if (camera.position.distanceTo(lastEye) > 0.3) lifted.set(0, 0, 0);
      camera.position.add(lifted.subVectors(lift, lifted));
      orbitPoint.current?.add(lifted);
      lifted.copy(lift);
      lastEye.copy(camera.position);
      camera.updateMatrixWorld();
    } else if (hands.knife) {
      // The knife in the game's own view (the Animations page): the game sets the camera afresh every frame and tilts it
      // by the pitch offset itself; the crouch (drop and lean) and the head's roll are added here, as the workshop did.
      if (hands.cameraRollOffset) camera.quaternion.multiply(tilt.setFromAxisAngle(AXIS_Z, hands.cameraRollOffset));
      const f = hands.cameraForwardOffset ?? 0;
      camera.position.x -= Math.sin(i.yaw) * f;
      camera.position.z -= Math.cos(i.yaw) * f;
      camera.position.y += hands.cameraHeightOffset ?? 0;
      camera.updateMatrixWorld();
    }
    if (!last.current.init) last.current = { yaw: i.yaw, pitch: i.pitch, init: true };
    ctx.time += dt;
    ctx.moveSpeed = i.moveSpeed;
    ctx.onGround = i.onGround;
    ctx.lookDelta.x = i.yaw - last.current.yaw;
    ctx.lookDelta.y = i.pitch - last.current.pitch;
    last.current.yaw = i.yaw;
    last.current.pitch = i.pitch;
    ctx.holding = i.holding;
    (ctx as { portal?: number | null }).portal = i.portal;
    ctx.holdPoint.set(0, -0.12, -Math.min(i.hang, 2.2));
    (ctx as { knife?: boolean; pitch?: number }).knife = handsCtl.knifeInput.knife;
    (ctx as { pitch?: number }).pitch = i.pitch; // the look without the hands' tilt (the knife pickup looks down from it)
    hands.update(dt, ctx);
    hands.group.position.copy(camera.position);
    hands.group.quaternion.copy(camera.quaternion);
    hands.group.updateMatrixWorld(true);
    // After the game has moved the camera this frame (priority 0), before the portal views (0.9) and the frame (1)
    // are drawn: run earlier, as a child's default would, the hands trail the camera by a frame and jitter as you walk.
  }, 0.5);
  return (
    <>
      <primitive object={hands.group} />
      {hands.knife && <primitive object={hands.knife.object} />}
    </>
  );
}
