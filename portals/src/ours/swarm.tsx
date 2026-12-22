// Finding the power, seen and heard: the moment the lure vanishes its sparks pour out of it toward you, gather and
// circle you (round and round, closing in) while the power takes hold, and at the burst rush into your hands.
// Two sound designs for it (swarmSound A or B), placed round the listener so the stream comes at you and the swarm
// circles your head:
//   A, "Light": crystalline. A rising airy rush with a spray of glass pings, a choir of high sines shimmering as they
//      circle, a low swell under it, the air sucked in before the burst, a deep bloom at it, and a long glittering tail.
//      With the opening's synthesised layers (the breath, the sub drop, the glass chord): the design you heard.
//   B, "Fire": embers. The stream a roar of sparks, the swarm a crackling ring of fire circling (recorded fireflies and
//      crackle, each in its own place round you), a heartbeat and a rising rumble, the burst a blast; with the
//      opening's recorded layers (the grip, the heartbeat, the knuckles, the blast, the hum) as well as its synthesised.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three/webgpu";
import { sound } from "../shared/engine/sound";
import { hall, hiss, play, tone } from "../29-portal/sound";
import { DISCOVER } from "./moments";
import { mixNode } from "./mix";
import { asset } from "../shared/assets";

export type SwarmSound = "A" | "B";
const N = 90;
const EYE = 1.62;

type Run = { t0: number; from: THREE.Vector3; aim: boolean; burst: number; end: number; sound: SwarmSound; voices: Voice[] };
type Voice = { panner: PannerNode; angle: number; speed: number; radius: number; height: number };

let run: Run | null = null;
const listeners = new Set<() => void>();

export const swarmCtl = {
  // From where the lure was (null: 3.5 m ahead of the eye, low, as in the workshop); `burstAt` seconds from now, when
  // they rush into the hands.
  start(from: THREE.Vector3 | null, sound: SwarmSound = "A", burstAt = 0.15 + DISCOVER.timeline.burst) {
    stopVoices();
    run = { t0: performance.now() / 1000, from: from ? from.clone() : new THREE.Vector3(), aim: !from, burst: burstAt, end: DRIFT_END, sound, voices: [] };
    for (const l of listeners) l();
    swarmSound(run);
  },
  stop() {
    stopVoices();
    run = null;
  },
  get debug() {
    return run && { t: performance.now() / 1000 - run.t0, burst: run.burst, end: run.end, sound: run.sound, from: run.from.toArray() };
  },
  get active() {
    return !!run;
  }
};
function stopVoices() {
  if (!run) return;
  for (const v of run.voices) v.panner.disconnect();
  live.forEach((s) => {
    try {
      s.stop();
    } catch {
      /* done */
    }
  });
  live.clear();
}

// ---- what you see ---------------------------------------------------------------------------------------------------

const ease = (u: number) => u * u * (3 - 2 * u);
// Port (the user's note): not a swarm. As the portal goes, its sparks drift out of it a little way toward you, rising and
// slowing, and fade out as the power takes hold; then the opening plays.
const DRIFT_END = 3.8;
export function Swarm() {
  const seeds = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => ({
        delay: Math.pow(Math.random(), 1.6) * 0.5,
        // how far toward you it gets (m) and how long it lives (s)
        reach: 0.6 + Math.random() * 1.2,
        life: 1.6 + Math.random() * 2.0,
        lift: 0.15 + Math.random() * 0.55,
        side: (Math.random() - 0.5) * 1.2,
        bob: Math.random() * 6.28,
        size: 0.012 + Math.random() * 0.018,
        blue: i % 2 === 1,
        spread: new THREE.Vector3((Math.random() - 0.5) * 0.25, Math.random() * 0.1, (Math.random() - 0.5) * 0.25)
      })),
    []
  );
  const mesh = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.6)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, N);
    m.frustumCulled = false;
    m.visible = false;
    for (let i = 0; i < N; i++) m.setColorAt(i, new THREE.Color(0, 0, 0));
    return m;
  }, []);
  (globalThis as unknown as { __swarmMesh: unknown }).__swarmMesh = mesh;
  const tmp = useRef({ m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), c: new THREE.Color(), a: new THREE.Vector3(), b: new THREE.Vector3(), mid: new THREE.Vector3(), fwd: new THREE.Vector3(), right: new THREE.Vector3(), hand: new THREE.Vector3(), centre: new THREE.Vector3() });
  const orange = useMemo(() => new THREE.Color(1.0, 0.38, 0.08), []);
  const blue = useMemo(() => new THREE.Color(0.12, 0.45, 1.0), []);

  useFrame(({ camera }) => {
    const G = globalThis as unknown as { __swarmFrames?: number; __swarmLast?: string };
    G.__swarmFrames = (G.__swarmFrames ?? 0) + 1;
    if (!run) {
      if (mesh.visible) mesh.visible = false;
      return;
    }
    // (checks can hold the moment still with __swarmT, to see it on a slow machine)
    const t = (G as { __swarmT?: number }).__swarmT ?? performance.now() / 1000 - run.t0;
    if (t > run.end) {
      run = null;
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const T = tmp.current;
    if (run.aim) {
      camera.getWorldDirection(T.fwd);
      T.fwd.y = 0;
      T.fwd.normalize();
      run.from.copy(camera.position).addScaledVector(T.fwd, 3.5);
      run.from.y = camera.position.y - 1.0;
      run.aim = false;
    }
    T.q.copy(camera.quaternion);
    camera.getWorldDirection(T.fwd);
    T.fwd.y = 0;
    T.fwd.normalize();
    T.right.set(-T.fwd.z, 0, T.fwd.x);
    T.centre.copy(camera.position);
    T.centre.y -= EYE;
    // toward you, flat
    T.a.copy(T.centre).sub(run.from);
    T.a.y = 0;
    const dist = Math.max(0.5, T.a.length());
    T.a.divideScalar(dist);
    T.mid.set(-T.a.z, 0, T.a.x);
    for (let i = 0; i < N; i++) {
      const s = seeds[i];
      const local = t - s.delay;
      let size = s.size;
      let bright = 0;
      if (local < 0 || local > s.life) size = 0;
      else {
        const u = local / s.life;
        // out fast, then slowing: an ease-out over its life, never more than reach (and never quite to you)
        const go = Math.min(s.reach, dist - 0.8) * (1 - (1 - u) * (1 - u));
        T.p.copy(run.from).add(s.spread).addScaledVector(T.a, go).addScaledVector(T.mid, s.side * go * 0.5);
        T.p.y += s.lift * u + 0.04 * Math.sin(t * 2.3 + s.bob);
        bright = Math.min(1, local / 0.12) * (1 - u) * (1 - u) * (0.75 + 0.25 * Math.sin(t * 11 + s.bob * 3)) * 1.6;
      }
      T.s.setScalar(size);
      T.m.compose(T.p, T.q, T.s);
      mesh.setMatrixAt(i, T.m);
      mesh.setColorAt(i, T.c.copy(s.blue ? blue : orange).multiplyScalar(4 * bright));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    // the sound's voices follow the swarm round the listener
    const c = audioCtx;
    if (c) {
      const l = c.listener;
      const at = c.currentTime;
      const up = T.a.set(0, 1, 0).applyQuaternion(camera.quaternion);
      const look = T.mid;
      camera.getWorldDirection(look);
      if (l.positionX) {
        l.positionX.setTargetAtTime(camera.position.x, at, 0.02);
        l.positionY.setTargetAtTime(camera.position.y, at, 0.02);
        l.positionZ.setTargetAtTime(camera.position.z, at, 0.02);
        l.forwardX.setTargetAtTime(look.x, at, 0.02);
        l.forwardY.setTargetAtTime(look.y, at, 0.02);
        l.forwardZ.setTargetAtTime(look.z, at, 0.02);
        l.upX.setTargetAtTime(up.x, at, 0.02);
        l.upY.setTargetAtTime(up.y, at, 0.02);
        l.upZ.setTargetAtTime(up.z, at, 0.02);
      }
      for (const v of run.voices) {
        // each voice rides the drift: from the portal a metre or so toward you, a little apart from the others
        const u = Math.min(1, t / 2.6);
        const go = Math.min(1.4, dist - 0.8) * (1 - (1 - u) * (1 - u));
        const x = run.from.x + T.a.x * go + Math.cos(v.angle) * 0.4 * u;
        const y = run.from.y + 0.3 * u + v.height * 0.2;
        const z = run.from.z + T.a.z * go + Math.sin(v.angle) * 0.4 * u;
        v.panner.positionX.setTargetAtTime(x, at, 0.03);
        v.panner.positionY.setTargetAtTime(y, at, 0.03);
        v.panner.positionZ.setTargetAtTime(z, at, 0.03);
      }
    }
  }, 0.6);
  return <primitive object={mesh} />;
}

// ---- what you hear --------------------------------------------------------------------------------------------------

let audioCtx: AudioContext | null = null;
const live = new Set<AudioScheduledSourceNode>();
const bufs = new Map<string, Promise<AudioBuffer | null>>();
const get = (c: BaseAudioContext, url: string) => {
  let p = bufs.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((d) => (d ? c.decodeAudioData(d) : null))
      .catch((e) => (console.warn("Portals sound: a sound file did not load", e), null)); // Port (sound): said, not silent
    bufs.set(url, p);
  }
  return p;
};
export function warmSwarm() {
  sound.custom((c) => {
    for (const f of ["glow_fireflies_875330", "tremor_crackle_238597", "burst_cinematic_177242"]) void get(c, asset("sound:discover", f));
  });
}

function noiseBuffer(c: AudioContext) {
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
let noiseBuf: AudioBuffer | null = null;

// A voice that moves with the swarm (its panner positioned every frame), into the room's reverb as well.
function voice(c: AudioContext, master: AudioNode, r: Run, o: { angle: number; speed: number; radius: number; height: number; wet?: number }) {
  const p = c.createPanner();
  p.panningModel = "HRTF";
  p.distanceModel = "inverse";
  p.refDistance = 0.8;
  p.rolloffFactor = 1;
  p.positionX.value = r.from.x;
  p.positionY.value = r.from.y;
  p.positionZ.value = r.from.z;
  p.connect(master);
  const send = c.createGain();
  send.gain.value = o.wet ?? 0.3;
  p.connect(send).connect(mixNode(c, "power", hall(c, master).send));
  r.voices.push({ panner: p, angle: o.angle, speed: o.speed, radius: o.radius, height: o.height });
  return p;
}
const track = <T extends AudioScheduledSourceNode>(s: T) => {
  live.add(s);
  s.addEventListener("ended", () => live.delete(s));
  return s;
};

// Filtered noise through an envelope of [time, gain] points, its band swept by [time, Hz] points.
function air(c: AudioContext, out: AudioNode, t0: number, gains: [number, number][], band: [number, number][], q = 1.2, type: BiquadFilterType = "bandpass") {
  noiseBuf ??= noiseBuffer(c);
  const src = track(c.createBufferSource());
  src.buffer = noiseBuf;
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(band[0][1], t0 + band[0][0]);
  for (const [t, hz] of band.slice(1)) f.frequency.exponentialRampToValueAtTime(hz, t0 + t);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  for (const [t, v] of gains) g.gain.linearRampToValueAtTime(v, t0 + t);
  src.connect(f).connect(g).connect(out);
  src.start(t0, Math.random());
  src.stop(t0 + gains[gains.length - 1][0] + 0.05);
}
// A recorded texture through an envelope, looped.
function texture(c: AudioContext, out: AudioNode, url: string, t0: number, gains: [number, number][], rate = 1) {
  void get(c, url).then((b) => {
    if (!b || !run) return;
    const src = track(c.createBufferSource());
    src.buffer = b;
    src.loop = true;
    src.playbackRate.value = rate;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    for (const [t, v] of gains) g.gain.linearRampToValueAtTime(v, t0 + t);
    src.connect(g).connect(out);
    src.start(Math.max(t0, c.currentTime), Math.random() * b.duration * 0.5);
    src.stop(t0 + gains[gains.length - 1][0] + 0.05);
  });
}

function swarmSound(r: Run) {
  // The drift's sound, small to match it: the portal letting go of its sparks, which float out toward you and fade.
  // The opening's own sound (moments.ts discoverSound: A its synthesised layers, B with the recorded ones) carries the
  // rest, the grunts and the burst.
  sound.custom((c, master) => {
    audioCtx = c;
    const t0 = c.currentTime + 0.02;
    const bus = c.createGain();
    bus.gain.value = 0.9;
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -14;
    lim.knee.value = 8;
    lim.ratio.value = 8;
    lim.attack.value = 0.004;
    lim.release.value = 0.2;
    bus.connect(lim).connect(mixNode(c, "power", master));
    const v = [
      voice(c, bus, r, { angle: 0.4, speed: 0, radius: 0, height: 0.2, wet: 0.45 }),
      voice(c, bus, r, { angle: 2.6, speed: 0, radius: 0, height: -0.2, wet: 0.45 }),
      voice(c, bus, r, { angle: 4.4, speed: 0, radius: 0, height: 0.4, wet: 0.55 })
    ];
    if (r.sound === "A") {
      // a soft breath of air leaving the portal, rising a little in pitch as the sparks float out
      air(c, v[0], t0, [[0.03, 0.05], [0.5, 0.035], [2.4, 0.012], [3.4, 0.0001]], [[0, 900], [0.6, 2000], [3.4, 2600]], 1.3);
      // and a few glass pings among them, thinning out
      for (let i = 0; i < 26; i++) {
        const at = Math.pow(Math.random(), 1.7) * 2.8;
        const f = [1174.7, 1318.5, 1760, 2349.3, 2637][Math.floor(Math.random() * 5)] * (Math.random() < 0.2 ? 2 : 1);
        const o = c.createOscillator();
        o.frequency.value = f;
        const g = c.createGain();
        const peak = (0.004 + 0.008 * Math.random()) * (1 - at / 3.2);
        g.gain.setValueAtTime(0, t0 + at);
        g.gain.linearRampToValueAtTime(peak, t0 + at + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.3 + Math.random() * 0.6);
        o.connect(g).connect(v[i % 3]);
        track(o).start(t0 + at);
        o.stop(t0 + at + 1);
      }
    } else {
      // embers: a short flare of sparks as it goes, then a little crackle drifting toward you and dying
      air(c, v[0], t0, [[0.02, 0.07], [0.4, 0.04], [1.8, 0.01], [2.8, 0.0001]], [[0, 600], [0.5, 1400], [2.8, 1800]], 1.0);
      texture(c, v[1], asset("sound:discover", "glow_fireflies_875330"), t0, [[0.05, 0.35], [1.2, 0.22], [3.2, 0.0001]], 1.05);
      texture(c, v[2], asset("sound:discover", "tremor_crackle_238597"), t0, [[0.1, 0.18], [1.4, 0.1], [3.0, 0.0001]], 1.0);
    }
    // under both, as the portal goes: a soft low exhale of the room, felt more than heard
    play((x) => tone(x, { from: 58, to: 40, attack: 0.05, release: 1.6, gain: 0.08 }), 0, 0.5, "power");
  });
}

// For checks: a tap on the engine's output, and the swarm's control.
(globalThis as unknown as { __soundTap: unknown }).__soundTap = (cb: (c: AudioContext, master: AudioNode) => void) => sound.custom(cb);
(globalThis as unknown as { __swarm: unknown }).__swarm = swarmCtl;
