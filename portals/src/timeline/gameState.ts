// Workshop timeline: the game's state the engine saves and puts back with each checkpoint, as a list of savers. Each
// saves one part of the game (the portals, the player, the hands, the opening) and puts it back exactly; the engine adds
// its own (the clock, the timers, the random seed) and knows nothing of what is in here. A new kind of target (lights,
// objects, particles, the slab) that keeps state between frames adds its saver here.
import { _roots } from "@react-three/fiber";
import { handsCtl } from "../ours/handsRig";
import { intro, introWalk } from "../ours/intro";
import * as THREE from "three/webgpu";

const W = window as unknown as Record<string, any>;
export type Saver = { id: string; save(): unknown; load(s: any): void };

// ---- saving and putting back plain state (numbers, three.js vectors, typed arrays, plain objects)
const isMath = (v: any) => v && (v.isVector3 || v.isVector2 || v.isVector4 || v.isQuaternion || v.isColor || v.isEuler || v.isMatrix4);
const isPlain = (v: any) => v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype;
export function cap(v: any, depth: number): any {
  if (v === null || typeof v !== "object") return v;
  if (ArrayBuffer.isView(v)) return (v as unknown as Float32Array).slice();
  if (isMath(v)) return v.clone();
  if (Array.isArray(v)) return depth > 0 ? v.map((x) => cap(x, depth - 1)) : v;
  if (isPlain(v) && depth > 0) {
    const o: any = {};
    for (const k of Object.keys(v)) o[k] = cap(v[k], depth - 1);
    return o;
  }
  return v; // anything else (meshes, sets, functions) is kept as the same object
}
function put(target: any, key: string | number, saved: any, depth: number) {
  const cur = target[key];
  if (saved === null || typeof saved !== "object") target[key] = saved;
  else if (ArrayBuffer.isView(saved)) {
    if (cur && ArrayBuffer.isView(cur) && (cur as any).length === (saved as any).length) (cur as any).set(saved);
    else target[key] = (saved as any).slice();
  } else if (isMath(saved)) {
    if (cur && cur.constructor === saved.constructor) cur.copy(saved);
    else target[key] = saved.clone();
  } else if (Array.isArray(saved) && depth > 0) {
    if (Array.isArray(cur) && cur.length === saved.length) saved.forEach((x, i) => put(cur, i, x, depth - 1));
    else target[key] = cap(saved, depth);
  } else if (isPlain(saved) && depth > 0) {
    if (isPlain(cur)) restore(cur, saved, depth - 1, false);
    else target[key] = cap(saved, depth);
  } else target[key] = saved;
}
export function restore(target: any, saved: any, depth: number, prune: boolean) {
  if (prune) for (const k of Object.keys(target)) if (!(k in saved)) delete target[k];
  for (const k of Object.keys(saved)) put(target, k, saved[k], depth);
}

// the scene's own store (react-three-fiber), for its clock and drawing
export const r3f = () => {
  const canvas = document.querySelector("#root canvas");
  const root = canvas && (_roots as Map<Element, { store: { getState: () => any } }>).get(canvas);
  return root ? root.store.getState() : null;
};

// ---- the hands (hands.js): their springs and poses, the playing gestures, the camera offsets they ask for
function loadHands(H: any, s: any) {
  const S = H?._state;
  if (H) H._tune.hands.forEach((h: any, i: number) => s.hands[i] && restore(h, s.hands[i], 2, false));
  if (S && s.st) restore(S.st, s.st, 2, false);
  if (S && s.slots) S.slots.forEach((slot: any, i: number) => { const x = s.slots[i]; Object.assign(slot, { ...x, from: x.from ? x.from.map((a: Float32Array) => a.slice()) : x.from }); });
  if (H && s.seq) Object.assign(H, s.seq);
  Object.assign(handsCtl.input, s.ctl.input);
  handsCtl.marvelUntil = s.ctl.marvelUntil;
  handsCtl.momentToken = s.ctl.momentToken;
  if (H?._knife && s.knife) {
    const kn = H._knife.kn, A = H._knife.ARMS;
    for (const k of KN_PLAIN) kn[k] = Array.isArray(s.knife.kn[k]) ? s.knife.kn[k].slice() : s.knife.kn[k];
    kn.floorPos.copy(s.knife.kn.floorPos);
    kn.look.copy(s.knife.kn.look);
    kn.floor.copy(s.knife.kn.floor);
    for (const k of Object.keys(s.knife.arms)) A[k] = s.knife.arms[k].slice();
  }
}
// The knife (only where the page loads it): where it lies, whether he has it, its dust, the reach's step and wrists,
// and its arm placements (ARMS k…: the reach is solved each frame from the last); the hands' group (the camera, as the
// frame left it) and the group as the last update started (see the load).
const KN_PLAIN = ["held", "stowed", "found", "stepK", "grabW", "supW", "floorOn", "grabFor", "yaw", "restY"];
const knifeHook = { update: null as null | ((dt: number, ctx: unknown) => void), ctx: null as unknown, start: new THREE.Matrix4(), on: null as unknown };
function watchUpdate(H: any) {
  if (knifeHook.on === H) return;
  knifeHook.on = H;
  H.group.updateMatrixWorld();
  knifeHook.start.copy(H.group.matrixWorld); // (first saved at a clip's start: the player still, the group where it was)
  const update = H.update;
  knifeHook.update = update;
  H.update = function (dt: number, ctx: unknown) {
    knifeHook.start.copy(H.group.matrixWorld);
    knifeHook.ctx = ctx;
    return update.call(H, dt, ctx);
  };
}
function saveKnife(H: any) {
  watchUpdate(H);
  const kn = H._knife.kn, A = H._knife.ARMS;
  H.group.updateMatrixWorld();
  return {
    kn: { ...Object.fromEntries(KN_PLAIN.map((k) => [k, Array.isArray(kn[k]) ? kn[k].slice() : kn[k]])), floorPos: kn.floorPos.clone(), look: kn.look.clone(), floor: kn.floor.clone() },
    arms: Object.fromEntries(Object.keys(A).filter((k) => /^k[A-Z]/.test(k)).map((k) => [k, A[k].slice()])),
    start: knifeHook.start.clone(),
    end: H.group.matrixWorld.clone()
  };
}
function putGroup(H: any, m: THREE.Matrix4) {
  m.decompose(H.group.position, H.group.quaternion, H.group.scale);
  H.group.updateMatrixWorld(true);
}

export const SAVERS: Saver[] = [
  {
    id: "portals",
    save: () => W.__portalState.portals.map((p: any) => cap(p, 3)),
    load: (s: any[]) => W.__portalState.portals.forEach((p: any, i: number) => s[i] && restore(p, s[i], 3, true))
  },
  {
    id: "player",
    save: () => ({ state: cap(W.__portalState.state, 2), feel: cap(W.__portalState.feel, 2) }),
    load: (s) => { restore(W.__portalState.state, s.state, 2, false); restore(W.__portalState.feel, s.feel, 2, false); }
  },
  {
    id: "hands",
    save: () => {
      const H = handsCtl.hands as any, S = H?._state;
      return {
        hands: H ? H._tune.hands.map((h: any) => cap(h, 2)) : [],
        st: S ? cap(S.st, 2) : null,
        slots: S ? S.slots.map((s: any) => ({ ...s, from: s.from ? s.from.map((a: Float32Array) => a.slice()) : s.from })) : null,
        seq: H ? { cameraPitchOffset: H.cameraPitchOffset, cameraRollOffset: H.cameraRollOffset, cameraHeightOffset: H.cameraHeightOffset, cameraForwardOffset: H.cameraForwardOffset, busy: H.busy } : null,
        ctl: { input: { ...handsCtl.input }, marvelUntil: handsCtl.marvelUntil, momentToken: handsCtl.momentToken },
        knife: H?._knife ? saveKnife(H) : null
      };
    },
    load: (s) => {
      const H = handsCtl.hands as any;
      loadHands(H, s);
      if (H?._knife && s.knife) {
        // The knife's reach is solved, each update, against the group's inverse as the last update left it (worked out
        // from the group as that update started). Put the group where that update started, run an update of no time to
        // work it out again, then everything back (the update's other effects included) and the group as the frame left it.
        putGroup(H, s.knife.start);
        try { knifeHook.update?.call(H, 0, knifeHook.ctx ?? {}); } catch { /* */ }
        loadHands(H, s);
        putGroup(H, s.knife.end);
        knifeHook.start.copy(s.knife.start);
      }
    }
  },
  {
    id: "scene clock",
    save: () => ({ elapsed: r3f()?.clock.elapsedTime ?? 0, oldTime: r3f()?.clock.oldTime ?? 0 }),
    load: (s) => { const st = r3f(); if (st) { st.clock.elapsedTime = s.elapsed; st.clock.oldTime = s.oldTime; } }
  },
  {
    // the opening: its clock and lines, the walk, the loader and the bars (their classes)
    id: "opening",
    save: () => ({ intro: { ...intro, from: { ...intro.from } }, walk: { ...introWalk }, load: document.getElementById("load")?.className ?? null, bars: document.getElementById("bars")?.className ?? null }),
    load: (s) => {
      Object.assign(intro, s.intro, { from: { ...s.intro.from } });
      Object.assign(introWalk, s.walk);
      const l = document.getElementById("load"), b = document.getElementById("bars");
      if (l && s.load !== null && l.className !== s.load) l.className = s.load;
      if (b && s.bars !== null && b.className !== s.bars) b.className = s.bars;
    }
  }
];
