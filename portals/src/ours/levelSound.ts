// Studio M5: the level's placed sounds, played (LEVELS.md "Sounds"). The level file's `sounds` (levelLive.ts LIVE.level:
// the shipped file in the game, the page's working copy in the Levels page's Play) are emitters and zones:
//   - an emitter: its sounds each from where it is (an HRTF panner, the listener following the camera), a share of each
//     into the room's echo, through its mixer group (mix.ts), fading in as the room's sound starts; at random (the
//     cistern's drops from the roof) or a loop;
//   - a zone: its bed (a stereo loop under the placed sounds, as an audio element: the level of the old bed, its mixer
//     group's factor on it), the echo it sets (29-portal/sound.ts reverbRoom, `wet` a factor on it), fading as you cross
//     its edge; a low-pass on its bed if it has one.
// The plans (where, which file, when, how loud) are soundPlan.ts's, so test/sound.ts can run them against the old code.
// This was cisternSound.ts, the cistern's drips and bed in code; the cistern's file now says the same numbers.
// Recordings: CC0, Freesound (sounds/cistern/CREDITS-cistern-sound.txt; assets/registry.json).
import * as THREE from "three/webgpu";
import { sound } from "../shared/engine/sound";
import { hall, reverbRoom } from "../29-portal/sound";
import { mix, mixFactor, mixNode, MIX_GROUPS, type MixGroup } from "./mix";
import { CISTERN } from "../29-portal/world";
import { assetFiles } from "../shared/assets";
import type { LevelFile, LevelSound, SoundEmitter, SoundZone, V3 } from "./level";
import { LIVE, HOLE_SPOTS } from "./levelLive";
import { heard, loopOf, runRandom, zoneAt, type Places, type Shot } from "./soundPlan";
import { levelLook } from "./styles.data";

type Emitting = { e: SoundEmitter; out: GainNode; loops: AudioBufferSourceNode[]; on: boolean };
type Bed = { z: SoundZone; el: HTMLAudioElement; level: number; filter?: { gain: GainNode }; off: () => void };
type Live = { c: AudioContext | null; master: AudioNode | null; emitters: Map<string, Emitting>; beds: Map<string, Bed>; zone: SoundZone | null; level: LevelFile };
let live: Live | null = null;
// Solo and mute (the Levels page's sound list): ids. Heard at once.
export const soundMix = { solo: null as string | null, mute: [] as string[] };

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
// A list of `sound:` ids as files (a set is each of its files, in the catalogue's order). Unknown ids are said, not thrown.
export function filesOf(ids: string[]): string[] {
  const out: string[] = [];
  for (const id of ids) {
    try {
      out.push(...assetFiles(id));
    } catch (e) {
      console.warn(`Portals sound: ${(e as Error).message}`);
    }
  }
  return out;
}
const group = (g: string | undefined, fallback: MixGroup): MixGroup => (g && MIX_GROUPS.some((x) => x.id === g) ? (g as MixGroup) : fallback);

// The level's holes, floor and pool, as the cistern's code knows them (CISTERN: the level's own, levelLive.ts).
export const places = (l: LevelFile): Places => ({
  hole(id) {
    const spot = HOLE_SPOTS[id];
    const C = CISTERN as unknown as Record<string, number[]>;
    if (spot) return C[spot] as [number, number, number, number];
    const o = l.room.openings.find((x) => x.id === id && x.axis === 1);
    return o ? [o.u[0], o.u[1], o.v[0], o.v[1]] : null;
  },
  walk: CISTERN.walk,
  water: CISTERN.water,
  pool: CISTERN.pool as Places["pool"]
});

function panner(c: AudioContext, at: V3, e: SoundEmitter) {
  const p = c.createPanner();
  p.panningModel = "HRTF";
  p.distanceModel = "inverse";
  p.refDistance = e.distance.ref;
  p.rolloffFactor = e.distance.rolloff ?? 1;
  p.maxDistance = e.distance.max ?? 40;
  p.positionX.value = at[0];
  p.positionY.value = at[1];
  p.positionZ.value = at[2];
  return p;
}
// A sound at a place: through its panner to the emitter's output, and a share of it into the echo.
function placed(L: Live, c: AudioContext, E: Emitting, node: AudioNode, at: V3) {
  node.connect(panner(c, at, E.e)).connect(E.out);
  const send = c.createGain();
  send.gain.value = E.e.wet ?? 0;
  node.connect(send).connect(mixNode(c, group(E.e.group, "master"), hall(c, L.master!).send));
}
function shot(L: Live, c: AudioContext, E: Emitting, s: Shot) {
  void get(c, s.file).then((b) => {
    if (!b || live !== L) return;
    const { rate, gain } = s.finish();
    const src = c.createBufferSource();
    src.buffer = b;
    src.playbackRate.value = rate;
    const g = c.createGain();
    g.gain.value = gain;
    src.connect(g);
    placed(L, c, E, g, s.at);
    src.start();
  });
}

function startEmitter(L: Live, c: AudioContext, e: SoundEmitter) {
  const out = c.createGain();
  out.gain.setValueAtTime(0, c.currentTime);
  const on = heard(e.id, soundMix);
  out.gain.linearRampToValueAtTime(on ? 1 : 0, c.currentTime + (e.fade ?? 0));
  out.connect(mixNode(c, group(e.group, "master"), L.master!));
  const E: Emitting = { e, out, loops: [], on };
  L.emitters.set(e.id, E);
  const files = filesOf(e.files);
  if (!files.length) return;
  if (e.play === "random") {
    runRandom(e, files, Math.random, places(L.level), { after: (ms, f) => void window.setTimeout(f, ms), alive: () => live === L && L.emitters.get(e.id) === E }, (s) => shot(L, c, E, s));
    return;
  }
  const p = loopOf(e, files, Math.random);
  const at = e.at ?? [0, 0, 0];
  void get(c, p.file).then((b) => {
    if (!b || live !== L || L.emitters.get(e.id) !== E) return;
    const src = c.createBufferSource();
    src.buffer = b;
    src.loop = true;
    src.playbackRate.value = p.rate;
    const g = c.createGain();
    g.gain.value = p.gain;
    src.connect(g);
    placed(L, c, E, g, at as V3);
    src.start(c.currentTime + 0.05, p.offset * b.duration);
    E.loops.push(src);
  });
}

// A zone's bed: an audio element, as the old bed was (its level times its group's factor), or through a low-pass.
function startBed(L: Live, z: SoundZone, c?: AudioContext): Bed | null {
  if (!z.bed) return null;
  const url = filesOf([z.bed])[0];
  if (!url) return null;
  const el = Object.assign(new Audio(url), { loop: true, volume: z.gain ?? 1 });
  const g = group(z.group, "master");
  const B: Bed = { z, el, level: L.zone === z ? 1 : 0, off: () => undefined };
  if (z.lowpass && c) {
    try {
      const src = c.createMediaElementSource(el);
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = z.lowpass;
      const gain = c.createGain();
      src.connect(f).connect(gain).connect(mixNode(c, g, L.master!));
      B.filter = { gain };
    } catch {
      /* no element source: the bed plays unfiltered */
    }
  }
  B.off = mix.subscribe(() => bedLevel(B));
  bedLevel(B);
  el.play().catch(() => undefined);
  return B;
}
function bedLevel(B: Bed) {
  const v = (B.z.gain ?? 1) * B.level * (heard(B.z.id, soundMix) ? 1 : 0);
  if (B.filter) {
    B.el.volume = 1;
    B.filter.gain.gain.value = v;
  } else B.el.volume = Math.max(0, Math.min(1, v * mixFactor(group(B.z.group, "master"))));
}
function setEcho(z: SoundZone | null, l: LevelFile) {
  const style = levelLook(l)?.sound.reverb;
  reverbRoom(z?.reverb ?? style ?? "hall", z?.wet ?? 1);
}

// On or off (the game entering the level, or the Levels page's Play): the level's sounds, from `level`.
export function levelSound(on: boolean, level: LevelFile = LIVE.level) {
  if (!on) {
    reverbRoom("hall");
    if (!live) return;
    const L = live;
    live = null;
    for (const E of L.emitters.values()) {
      E.out.gain.setTargetAtTime(0, L.c!.currentTime, 0.4);
      window.setTimeout(() => {
        E.loops.forEach((s) => s.stop());
        E.out.disconnect();
      }, 2000);
    }
    for (const B of L.beds.values()) {
      B.off();
      B.el.pause();
    }
    return;
  }
  if (live) return;
  const list = level.sounds ?? [];
  // the echo and the beds' place first: the zone where you start
  const st = level.room.start.feet;
  const z0 = zoneAt(list, { x: st[0], y: st[1], z: st[2] });
  setEcho(z0, level);
  const L: Live = { c: null, master: null, emitters: new Map(), beds: new Map(), zone: z0, level };
  live = L;
  // the beds at once, as the old bed (an audio element, played on the first key or click); a low-pass one needs audio
  for (const s of list) if (s.kind === "zone" && !s.lowpass) {
    const B = startBed(L, s);
    if (B) L.beds.set(s.id, B);
  }
  sound.custom((c, master) => {
    if (live !== L || L.c) return;
    L.c = c;
    L.master = master;
    for (const s of list) if (s.kind === "zone" && s.lowpass) {
      const B = startBed(L, s, c);
      if (B) L.beds.set(s.id, B);
    }
    for (const s of list) if (s.kind === "emitter") startEmitter(L, c, s);
  });
}
// The echo of where the level starts, before audio wakes (the old cistern set its echo as the room mounted).
export const levelEcho = (level: LevelFile = LIVE.level) => {
  const st = level.room.start.feet;
  setEcho(zoneAt(level.sounds, { x: st[0], y: st[1], z: st[2] }), level);
};
export const soundsOn = () => !!live;

// Solo and mute changed (the Levels page): every sound to its level at once.
export function applySoundMix() {
  const L = live;
  if (!L) return;
  for (const E of L.emitters.values()) {
    const on = heard(E.e.id, soundMix);
    if (on === E.on) continue;
    E.on = on;
    E.out.gain.setTargetAtTime(on ? 1 : 0, L.c!.currentTime, 0.05);
  }
  for (const B of L.beds.values()) bedLevel(B);
}

// Every frame: the listener where the camera is, facing where it looks; the zone you are in (its bed and echo).
const fwd = new THREE.Vector3();
const up = new THREE.Vector3();
let heardBy: AudioListener | null = null;
const heardAt = new THREE.Vector3(), heardFwd = new THREE.Vector3(), heardUp = new THREE.Vector3();
const feet = { x: 0, y: 0, z: 0 };
let lastT = 0;
export function levelListener(camera: THREE.Camera, eye = 1.62) {
  if (!live) return;
  const L = live;
  // the zone: the feet in its box (the camera's place, an eye's height down)
  feet.x = camera.position.x;
  feet.y = camera.position.y - eye;
  feet.z = camera.position.z;
  const now = performance.now() / 1000, dt = Math.min(0.1, lastT ? now - lastT : 0);
  lastT = now;
  const z = zoneAt(L.level.sounds, feet);
  if (z !== L.zone) {
    L.zone = z;
    setEcho(z, L.level);
  }
  for (const B of L.beds.values()) {
    const want = B.z === z ? 1 : 0;
    if (B.level === want) continue;
    const f = B.z.fade ?? 0;
    B.level = f > 0 ? (want > B.level ? Math.min(want, B.level + dt / f) : Math.max(want, B.level - dt / f)) : want;
    bedLevel(B);
  }
  if (!L.c) return;
  const l = L.c.listener;
  const t = L.c.currentTime;
  camera.getWorldDirection(fwd);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  // Port (perf): standing still, the listener is already there: no nine automation events a frame for nothing
  if (heardBy === l && heardAt.equals(camera.position) && heardFwd.equals(fwd) && heardUp.equals(up)) return;
  heardBy = l;
  heardAt.copy(camera.position);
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
// (for checks and the page: what is playing)
export const soundState = () => (live ? { zone: live.zone?.id ?? null, emitters: [...live.emitters.keys()], beds: [...live.beds.keys()], mix: { ...soundMix } } : null);
if (typeof window !== "undefined") (window as unknown as { __levelSound: unknown }).__levelSound = { soundState, soundMix, applySoundMix };
export type { LevelSound };
