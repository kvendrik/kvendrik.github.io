// The cistern's sound, placed in the room (once the lion heads pouring and the brazier crackling; both gone now):
// gallery, and drops falling from the roof into the pool, each from where it is (HRTF panners, the listener following
// the camera) and into the hall's reverb. Under them, the level's stereo bed (wind through the doorway, birds far outside; no water).
// Recordings: CC0, Freesound (sounds/cistern/CREDITS-cistern-sound.txt).
import * as THREE from "three/webgpu";
import { sound } from "../shared/engine/sound";
import { hall, reverbRoom } from "../29-portal/sound";
import { mixNode } from "./mix";
import { CISTERN } from "../29-portal/world";
import { asset } from "../shared/assets";

type Live = { c: AudioContext; out: GainNode; loops: AudioBufferSourceNode[]; timer: number };
let live: Live | null = null;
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
const DRIPS = Array.from({ length: 12 }, (_, i) => asset("sound:cistern-drips", `drip-${String(i + 1).padStart(2, "0")}`));

function panner(c: AudioContext, x: number, y: number, z: number, ref: number, roll = 1.1) {
  const p = c.createPanner();
  p.panningModel = "HRTF";
  p.distanceModel = "inverse";
  p.refDistance = ref;
  p.rolloffFactor = roll;
  p.maxDistance = 40;
  p.positionX.value = x;
  p.positionY.value = y;
  p.positionZ.value = z;
  return p;
}

// A sound at a place: through its panner to the room's output, and a share of it into the reverb.
function placed(L: Live, master: AudioNode, node: AudioNode, at: [number, number, number], ref: number, wet: number) {
  const p = panner(L.c, at[0], at[1], at[2], ref);
  node.connect(p).connect(L.out);
  const send = L.c.createGain();
  send.gain.value = wet;
  node.connect(send).connect(mixNode(L.c, "drips", hall(L.c, master).send));
}

function loopAt(L: Live, master: AudioNode, url: string, at: [number, number, number], gain: number, ref: number, wet: number, rate = 1) {
  void get(L.c, url).then((b) => {
    if (!b || live !== L) return;
    const src = L.c.createBufferSource();
    src.buffer = b;
    src.loop = true;
    src.playbackRate.value = rate;
    const g = L.c.createGain();
    g.gain.value = gain;
    src.connect(g);
    placed(L, master, g, at, ref, wet);
    src.start(L.c.currentTime + 0.05, Math.random() * b.duration);
    L.loops.push(src);
  });
}

// One drop from the roof: only under its holes (most under the collapse, some through the oculus), landing in the
// water or on the wet walk.
function drip(L: Live, master: AudioNode) {
  const h = Math.random() < 0.6 ? CISTERN.collapse : CISTERN.oculus;
  // (the studio: a level in the cistern's style without that hole has it far away: no drop)
  if (Math.abs(h[0]) > 1000) return;
  const x = h[0] + Math.random() * (h[1] - h[0]);
  const z = h[2] + Math.random() * (h[3] - h[2]);
  const inWater = x > CISTERN.pool.x[0] && x < CISTERN.pool.x[1] && z > CISTERN.pool.z[0] && z < CISTERN.pool.z[1];
  const y = inWater ? CISTERN.water : CISTERN.walk;
  void get(L.c, DRIPS[Math.floor(Math.random() * DRIPS.length)]).then((b) => {
    if (!b || live !== L) return;
    const src = L.c.createBufferSource();
    src.buffer = b;
    src.playbackRate.value = 0.8 + Math.random() * 0.45;
    const g = L.c.createGain();
    g.gain.value = 0.16 + Math.random() * 0.22;
    src.connect(g);
    placed(L, master, g, [x, y, z], 1.2, 0.75);
    src.start();
  });
}

// On or off (the workshop's "Play its sound", or entering the room in the game).
export function cisternSound(on: boolean) {
  reverbRoom(on ? "cistern" : "hall"); // polish: the cistern's own longer, darker echo while its sounds play
  if (!on) {
    if (!live) return;
    const L = live;
    live = null;
    window.clearTimeout(L.timer);
    L.out.gain.setTargetAtTime(0, L.c.currentTime, 0.4);
    window.setTimeout(() => {
      L.loops.forEach((s) => s.stop());
      L.out.disconnect();
    }, 2000);
    return;
  }
  if (live) return;
  sound.custom((c, master) => {
    if (live) return;
    const out = c.createGain();
    out.gain.setValueAtTime(0, c.currentTime);
    out.gain.linearRampToValueAtTime(1, c.currentTime + 2.5);
    out.connect(mixNode(c, "drips", master));
    const L: Live = { c, out, loops: [], timer: 0 };
    live = L;
    // the lion heads pouring into the channel (each its own pitch, so the two don't phase into one)
    // (the fountain and the brazier are gone from the room, and their sounds with them; the drops stay)
    const next = () => {
      if (live !== L) return;
      drip(L, master);
      if (Math.random() < 0.2) window.setTimeout(() => live === L && drip(L, master), 120 + Math.random() * 300);
      L.timer = window.setTimeout(next, 700 + Math.random() * 2600);
    };
    L.timer = window.setTimeout(next, 800);
  });
}

// Every frame: the listener where the camera is, facing where it looks.
const fwd = new THREE.Vector3();
const up = new THREE.Vector3();
let heardBy: AudioListener | null = null;
const heard = new THREE.Vector3(), heardFwd = new THREE.Vector3(), heardUp = new THREE.Vector3();
export function cisternListener(camera: THREE.Camera) {
  if (!live) return;
  const l = live.c.listener;
  const t = live.c.currentTime;
  camera.getWorldDirection(fwd);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  // Port (perf): standing still, the listener is already there: no nine automation events a frame for nothing
  if (heardBy === l && heard.equals(camera.position) && heardFwd.equals(fwd) && heardUp.equals(up)) return;
  heardBy = l;
  heard.copy(camera.position);
  heardFwd.copy(fwd);
  heardUp.copy(up);
  if (l.positionX) {
    l.positionX.setTargetAtTime(camera.position.x, t, 0.02);
    l.positionY.setTargetAtTime(camera.position.y, t, 0.02);
    l.positionZ.setTargetAtTime(camera.position.z, t, 0.02);
    l.forwardX.setTargetAtTime(fwd.x, t, 0.02);
    l.forwardY.setTargetAtTime(fwd.y, t, 0.02);
    l.forwardZ.setTargetAtTime(fwd.z, t, 0.02);
    l.upX.setTargetAtTime(up.x, t, 0.02);
    l.upY.setTargetAtTime(up.y, t, 0.02);
    l.upZ.setTargetAtTime(up.z, t, 0.02);
  } else {
    (l as any).setPosition(camera.position.x, camera.position.y, camera.position.z);
    (l as any).setOrientation(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z);
  }
}
