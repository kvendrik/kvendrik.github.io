"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three/webgpu";
import { cameraTaken } from "../shared/engine/controls";
import { focusDistance, lensShade, lensSplit, rushAmount } from "../shared/engine/Post";
import { dismissPrompt } from "../shared/engine/prompt";
import { useQuality } from "../shared/engine/quality";
import { useSetting, useSettingAction } from "../shared/engine/settings";
import type { DayDefinition } from "../shared/engine/types";
import { Motes, Sparks, sparkBursts, SunShafts } from "./fx";
import { AIR, EDGES } from "./look";
import { CARRY_SCALE, extent, HALF, isOpen, landing, local, partnerOf, poke, quatFrom, resetShape, shiver, SIZES, splat, through, within, type Portal } from "./portal";
import { aim, partner, Portals, portals } from "./portals";
import { Rooms, wetMaps } from "./room";
import { CAST_TIMING, devHold, Hands, handsCtl, powerSound, storyCtl } from "../ours/handsRig";
import { Swarm, swarmCtl, warmSwarm } from "../ours/swarm";
import { addWake } from "../ours/wakes";
import { wadeFrame, wadePlunge, wadeSlow, wadeStride, waterDepth } from "../ours/wading";
import { land, makeLoop, portalSound, reverbRoom, step, stoneDoor, warmDoor, warmSound } from "./sound";
import { isTouch, stick, touchActions, TouchControls, touchState } from "./touch";
import { CISTERN, CISTERN_ROOM, raycast, room, ROOMS, setRoom, type RoomName } from "./world";
import { levelEcho, levelListener, levelSound } from "../ours/levelSound"; // Studio M5: the level's placed sounds, from its file
import "../ours/captions"; // Studio M5: captions of the voice lines, off unless ?captions
import { intro, INTRO, locked as introLocked, stepIntro } from "../ours/intro";
import * as CisternLevel from "./world";
import * as CisternBits from "./cistern";
import { arrivedThroughDoor, canGoBack, DOOR_PAIR, doorLinkedAt, doorShake, focusThroughDoor, placeDoorPortals, resetDoorLoop, slabMesh, stepDoorLoop, wentBackThroughDoor, type Doorway } from "../ours/doorLoop";
import { DoorCopies } from "../ours/doorCopies";
import { STAIRHALL_ROOM } from "./world";
import { fadeThrough, resetStairDoor, stairDoor, STAIRHALL_AMBIENCE, stepStairDoor, throughDoor } from "./stairhall";
import { breathFrame, breathJump, breathLand, breathStep, CROUCH, crouchStep, feelFootfall, feelFrame, feelJump, feelLand, makeFeel } from "../ours/bodyFeel";
import { breathSound, clothSound, kneeSound, warmBody } from "../ours/bodySound";
import { mixElement } from "../ours/mix";
import { loopDoors, openingLook, openingNow, openingWall, resetTriggers, stepTriggers } from "../ours/levelStory";
import { levelHas, LIVE } from "../ours/levelLive";
import { LINKS, linkCrossing, LinkVeil, linkGen, subscribeLinkGen, takeArrival } from "../ours/linkCrossing";

// Port: what the level gives for the cistern's door loop (optional until it does).
const cisternExtras = () => {
  // (Levels M9: the doorways from the level's door-loop link, ours/levelStory.ts: the shipped file's are CISTERN's own.)
  const C = loopDoors();
  const L = CisternLevel as unknown as { setEntryDoor?: (open: number) => void };
  const B = CisternBits as unknown as { setEntryDoor?: (open: number) => void };
  return { exit: C.exit, entry: C.entry, setEntryDoor: L.setEntryDoor ?? B.setEntryDoor };
};
// Port: the cistern is the first level and where the game starts; #hall in the address plays the old hall instead.
// (The studio: the Levels page's `#level=<id>` is a level's name, never a room's: left out of these tests.)
const roomTag = () => location.hash.replace(/(^#|&)(level|proposal)=[^&]*/g, "");
export const playCistern = () => !/hall/.test(roomTag()) && !new URLSearchParams(location.search).has("hall");
// Port: #stairhall in the address plays the next level, the Stair Hall (stairhall.ts), with the power already yours.
export const playStairhall = () => /stairhall/.test(roomTag()) || new URLSearchParams(location.search).has("stairhall");
// The studio: Play on the Levels page sets these (play.tsx): a fall out of the level hands back to editing there, from
// the last place you stood, instead of starting again from the level's start.
export const playHooks = { fell: null as null | ((lastStood: THREE.Vector3) => boolean) };
const EXTRA = playStairhall() ? [STAIRHALL_ROOM] : playCistern() ? [CISTERN_ROOM] : undefined;

// Rooms to throw portals round. Press Q and a portal comes alive in front of you, a blob of loose jelly that never stops
// moving; it hangs there on a loose spring as you look round, sloshing as it's swung. Click a wall, the floor or the
// ceiling and it flies there and splats flat. The next one you call up is its twin; after that, a new pair. Walk through
// one and out of the other, keeping your speed.

// (The body's numbers, a new portal's size among them, live in movement.ts: the route checks and the Levels page's
// solver move by the same ones.)
import { EYE, GRAVITY, HEIGHT, JUMP, clearAtExit, RADIUS, RUN, START_SIZE, STEP, WALK } from "./movement";
// Port (cast timing, 3 Dec): the cast and close timing lives in one place, hands.js CAST_TIMING. Let go by Q, the portal
// is gone closeDur after the press, as the fist shuts; called up, it waits summonWait before it opens, so the hand moves first.
// Workshop (the animation timeline, src/timeline): it may also set these on CAST_TIMING (seconds after the press; summonOpen
// speeds the opening spring). Unset in the game, so each part starts at the press, as above. The *Placed ones are a
// portal let go from its wall (Q with the pair out, or Q held), tuned apart from one let go from the hand; unset, it
// takes the hand's (and dismissPlacedAction names the hand's gesture for it, a copy of ACTIONS.dismiss the timeline
// retimes: unset, "dismiss").
type AnimWaits = { dismissWait?: number; closeWait?: number; closeSoundWait?: number; closeSwell?: number; summonHandWait?: number; summonSoundWait?: number; summonOpen?: number;
  dismissPlacedWait?: number; dismissPlacedAction?: string; closePlacedWait?: number; closePlacedDur?: number; closePlacedSoundWait?: number; closePlacedSwell?: number };
const WAITS = CAST_TIMING as typeof CAST_TIMING & AnimWaits;
const after = (s: number | undefined, fn: () => void) => void (s && s > 0 ? window.setTimeout(fn, s * 1000) : fn());
// Port (playtest 12): the size, shown under the middle of the view while it changes: the oval's height and where it sits
// in the range, fading a moment after the last change. Made here, styled like the hint (out/index.html #hint).
let sizeEl: HTMLDivElement | null = null;
let sizeFade = 0;
const showSize = (size: number, atEnd = false) => {
  if (typeof document === "undefined") return;
  if (!sizeEl) {
    sizeEl = document.createElement("div");
    sizeEl.id = "portal-size";
    sizeEl.setAttribute("aria-live", "off");
    sizeEl.style.cssText =
      "position:fixed;left:50%;top:calc(50% + 46px);transform:translateX(-50%);display:flex;align-items:center;gap:8px;" +
      "color:rgba(239,226,207,.85);font:12px/1 system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:.02em;" +
      "text-shadow:0 1px 8px rgba(0,0,0,.6);pointer-events:none;z-index:3;opacity:0;transition:opacity .35s ease;white-space:nowrap";
    sizeEl.innerHTML =
      '<span data-v></span><span style="position:relative;width:64px;height:3px;border-radius:2px;background:rgba(239,226,207,.22)">' +
      '<span data-f style="position:absolute;left:0;top:0;bottom:0;border-radius:2px;background:rgba(239,226,207,.8)"></span></span>';
    document.body.appendChild(sizeEl);
  }
  const u = (Math.log(size) - Math.log(SIZES.min)) / (Math.log(SIZES.max) - Math.log(SIZES.min));
  (sizeEl.querySelector("[data-v]") as HTMLElement).textContent = `${(2 * HALF.y * size).toFixed(1)} m${atEnd ? (u > 0.5 ? " (largest)" : " (smallest)") : ""}`;
  (sizeEl.querySelector("[data-f]") as HTMLElement).style.width = `${Math.round(Math.max(0.04, Math.min(1, u)) * 100)}%`;
  sizeEl.style.transitionDuration = "";
  sizeEl.style.opacity = "1";
  window.clearTimeout(sizeFade);
  sizeFade = window.setTimeout(() => sizeEl && (sizeEl.style.opacity = "0"), 1100);
};
// QA (pass 2): gone, in a quick fade, as the portal leaves the hand (thrown, or let go), not a second after the last
// change: it stayed through the throw.
const hideSize = () => {
  window.clearTimeout(sizeFade);
  if (!sizeEl) return;
  sizeEl.style.transitionDuration = ".12s";
  sizeEl.style.opacity = "0";
};
// The owner's track, looping under everything (29 Nov).
const MUSIC = "/codevember/music/tech-glitch.mp3";
const LOOK = 0.0042;
// The view's height in degrees. On a phone held upright that would be a slot side to side, so it opens until it is about
// 56 degrees across, up to 90 high.
const FOV = 70;
const baseFov = (aspect: number) => (aspect >= 1 ? FOV : Math.min(90, Math.max(FOV, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(28)) / aspect)))));

// Which portal is in hand, for the HUD.
const held = {
  value: -1,
  listeners: new Set<() => void>(),
  set(v: number) {
    if (v === this.value) return;
    this.value = v;
    for (const l of this.listeners) l();
  }
};
const useHeld = () =>
  useSyncExternalStore(
    (l) => {
      held.listeners.add(l);
      return () => held.listeners.delete(l);
    },
    () => held.value,
    () => -1
  );

// The studio (links between levels, ours/linkCrossing.ts): the scene keyed by the level in the game's one slot, so
// crossing into another level builds it again for that level (in a Suspense of its own from then on: the first is the
// game's loader's, as before), with the dark that hides the swap beside it. No link followed: the scene, as it was.
function SceneSlot() {
  const gen = useSyncExternalStore(subscribeLinkGen, linkGen);
  return (
    <>
      {gen === 0 ? <Scene key={0} /> : <Suspense fallback={null}><Scene key={gen} /></Suspense>}
      {LINKS.enabled && <LinkVeil />}
    </>
  );
}

function Scene() {
  const { camera, gl } = useThree();
  // Counts are set by the tier the visit started on, so Auto stepping down never rebuilds them.
  const startTier = useRef(useQuality().tier).current;
  const edgeName = useSetting<string>("edge");
  const roomName = useSetting<string>("room") as RoomName;
  // Port: the owner's track is not in the repo; the host plays its own quiet ambience instead.
  const edge = EDGES.find((e) => e.value === edgeName)?.index ?? 0;
  const current = playStairhall() ? STAIRHALL_ROOM : playCistern() ? CISTERN_ROOM : (ROOMS.find((r) => r.name === roomName) ?? ROOMS[0]);

  const state = useMemo(
    () => ({
      feet: new THREE.Vector3(0, 0, 6.5),
      vel: new THREE.Vector3(),
      yaw: 0,
      pitch: -0.04,
      grounded: true,
      stride: 0,
      strideSide: 1,
      keys: new Set<string>(),
      press: null as null | { id: number; x: number; y: number; sx: number; sy: number; look: boolean; button: number },
      kick: 0,
      // How flat out you are running, eased, 0 to 1.
      sprint: 0,
      // Port (body): the body's height for collisions (lower crouched) and the stride length now (ours/bodyFeel.ts).
      height: HEIGHT,
      strideLen: 1.4,
      loops: portals.map(() => makeLoop()),
      lastResize: 0,
      lastClamp: 0,
      touch: isTouch()
    }),
    []
  );

  useEffect(() => {
    cameraTaken.current = true;
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = baseFov(cam.aspect);
    cam.near = 0.03;
    cam.far = 300;
    cam.updateProjectionMatrix();
    return () => {
      cameraTaken.current = false;
      cam.near = 0.05;
      cam.updateProjectionMatrix();
    };
  }, [camera]);

  // The lens is shared with the engine: left clear for whatever comes next.
  useEffect(
    () => () => {
      lensSplit.value = lensShade.value = rushAmount.value = 0;
    },
    []
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (warmSound()) {
        warmBody(); // Port (body): the breaths and the clothes
        window.clearInterval(timer);
      }
    }, 400);
    return () => window.clearInterval(timer);
  }, []);

  // Port: the story's opening. You can't use portals yet: a small orange one lies on the floor at the far end of the hall.
  // Walking toward it, you slow; close to it, it vanishes, and the power finds you ("Finding the power"). Then it's yours.
  const story = useMemo(() => ({ phase: "seek" as "seek" | "vanish" | "discover" | "free", run: 0 }), []);
  const canUsePortals = () => story.phase === "free";
  const [storyRun, setStoryRun] = useState(0);
  useEffect(() => {
    storyCtl.phase = () => story.phase;
    (window as unknown as { __story: unknown }).__story = story;
    storyCtl.skip = () => {
      if (story.phase === "seek") close(portals[0]);
      portals[0].twin = false;
      story.run += 1;
      handsCtl.stopMoment();
      swarmCtl.stop();
      story.phase = "free";
      window.dispatchEvent(new Event("portal:power"));
    };
    storyCtl.restart = () => {
      story.run += 1;
      handsCtl.stopMoment();
      swarmCtl.stop();
      for (const p of portals) close(p);
      setStoryRun((n) => n + 1);
    };
  });

  // A new room: every portal shut, and you at its door.
  useEffect(() => {
    if (current === CISTERN_ROOM || current === STAIRHALL_ROOM) room.current = current;
    else setRoom(current.name);
    for (const p of portals) {
      p.state = "off";
      p.scale = 0;
      p.scaleVel = 0;
      p.box = -1;
      p.goal = null;
    }
    state.feet.set(...current.start.feet);
    state.vel.set(0, 0, 0);
    state.yaw = current.start.yaw;
    state.pitch = -0.04;
    // The lure: the orange portal, small and flat on the floor, leading nowhere yet. Port: in the cistern it lies on the
    // altar in the oculus's light, and it is both colours, orange and blue, turning.
    story.phase = "seek";
    // Port: in the stair hall the power is already yours (found in the cistern): no lure, the door shut.
    if (current === STAIRHALL_ROOM) {
      resetStairDoor();
      story.phase = "free";
      window.setTimeout(() => window.dispatchEvent(new Event("portal:power")), 600);
      return;
    }
    if (current === CISTERN_ROOM) {
      resetDoorLoop({ setEntryDoor: cisternExtras().setEntryDoor, boxes: room.current.boxes });
      resetTriggers();
      placeDoorPortals(portals, cisternExtras());
      // (The studio, links: come in through a linked doorway where the last level's left you, the slab open behind you;
      // your speed and keys back when the dark lifts: ours/linkCrossing.ts. Nothing to take when no link was crossed.)
      const arrival = takeArrival(
        (a) => {
          state.feet.set(...a.feet);
          state.yaw = a.yaw;
          state.pitch = a.pitch;
          const x = cisternExtras();
          if (a.phase === "arrived" && levelHas().loop) arrivedThroughDoor({ exit: x.exit, entry: x.entry, setEntryDoor: x.setEntryDoor, boxes: room.current.boxes, closePortals: () => undefined });
          if (a.power || !levelHas().lure) story.phase = "free";
        },
        (a) => {
          state.vel.set(...a.vel);
          for (const k of a.keys) state.keys.add(k);
        }
      );
      if (arrival && story.phase === "free") return;
      // Port: the opening (ours/intro.ts), the first visit only: he starts with his back to the wall.
      // (Studio M4: in a level that names one, `opening`, its `wall` the doorway at his back (the cistern's: its entry,
      // the door loop's way in); a level without one starts from its start.)
      if (intro.phase === "waiting" && openingNow()) {
        intro.cinematic = true;
        const entry = openingWall() ?? cisternExtras().entry;
        if (entry) {
          // 0.62 m in from the (sealed) doorway he will one day come back through, facing the room (INTRO.startFromWall)
          const n = Math.hypot(entry.normal[0], entry.normal[2]) || 1;
          state.feet.x = entry.pos[0] - (entry.normal[0] / n) * INTRO.startFromWall;
          state.feet.z = entry.pos[2] - (entry.normal[2] / n) * INTRO.startFromWall;
        }
      }
    }
    // (The studio: a level without a lure: the power is yours from the start, as in the stair hall.)
    if (current === CISTERN_ROOM && !levelHas().lure) {
      story.phase = "free";
      window.setTimeout(() => window.dispatchEvent(new Event("portal:power")), 600);
      return;
    }
    const lure = portals[0];
    const onAltar = current === CISTERN_ROOM;
    lure.twin = onAltar;
    // Port: on the floor where the level says (CISTERN.lure), or the old altar spot until it does.
    const lureAt = (CISTERN as unknown as { lure?: [number, number, number] }).lure;
    const from = onAltar
      ? lureAt
        ? new THREE.Vector3(lureAt[0], lureAt[1] + 0.8, lureAt[2])
        : new THREE.Vector3(CISTERN.altar[0] - 0.2, CISTERN.altar[1] + 0.8, CISTERN.altar[2])
      : new THREE.Vector3(0, 1, -2.6);
    const hit = raycast(from, new THREE.Vector3(0, -1, 0));
    // (On the altar it lies across it, its long way along the altar's length: lengthwise it wouldn't fit.)
    const spot = hit && landing(hit, onAltar ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, -1), onAltar ? 1.6 : 0.6, []);
    if (spot) {
      resetShape(lure);
      lure.pos.copy(spot.pos);
      lure.quat.copy(spot.quat);
      lure.box = spot.box;
      // Port: in the cistern it is tiny (nobody goes through it), a spark of the power more than a door.
      lure.size = lure.sizeGoal = onAltar ? spot.size * 0.75 : spot.size; // the user: on the floor, 75% of a normal portal
      lure.state = "locked";
    } else story.phase = "free";
  }, [current, state, story, storyRun]);

  // Port (body): the eye's height, the crouch, the head bob and the breathing (ours/bodyFeel.ts, bodySound.ts).
  const feel = useMemo(makeFeel, []);
  const eyeHeight = () => EYE - CROUCH.drop * feel.crouch;
  const eye = () => state.feet.clone().add(new THREE.Vector3(0, eyeHeight(), 0));
  const forward = () => new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const carried = () => portals.find((p) => p.state === "carried") ?? null;

  const panOf = (p: Portal) => {
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const to = p.pos.clone().sub(camera.position);
    return to.lengthSq() > 1e-6 ? right.dot(to.normalize()) : 0;
  };

  // The open portal under the crosshair, if one is nearer than the wall.
  const aimed = () => {
    const o = eye();
    const f = forward();
    const wall = raycast(o, f)?.distance ?? Infinity;
    let best: Portal | null = null;
    let bestT = wall + 0.05;
    for (const p of portals) {
      if (!isOpen(p) || p.state === "closing" || p.state === "carried") continue;
      const facing = f.dot(p.normal);
      if (facing > -0.05) continue;
      const t = p.pos.clone().sub(o).dot(p.normal) / facing;
      if (t < 0 || t > bestT) continue;
      const hit = o.clone().addScaledVector(f, t);
      if (!within(p, local(p, hit), 1.15)) continue;
      best = p;
      bestT = t;
    }
    return best;
  };

  // Port (playtest 4): the portals you left behind, gone at once and silently as you come through the top door: the
  // door's view never showed them (portals.tsx), so the room you step into mustn't either, not even closing.
  const gone = (p: Portal) => {
    p.state = "off";
    p.goal = null;
    p.box = -1;
    p.scale = 0;
    p.scaleVel = 0;
    window.dispatchEvent(new CustomEvent("portal:closed", { detail: { index: p.index } }));
  };
  const close = (p: Portal, snap = false, quiet = false, dur = CAST_TIMING.closeDur) => {
    if (p.state === "off" || p.state === "closing") return;
    p.state = "closing";
    p.goal = null;
    p.box = -1;
    // Port (playtest 11; cast timing): let go by the hand, it shuts on a timed curve that keeps pace with the fist
    // closing (portal.ts collapse; hands.js ACTIONS.dismiss), its sound peaking as it goes.
    if (snap) p.collapse = { t: 0, dur, from: Math.max(p.scale, 0.05) };
    if (!quiet) portalSound.close(panOf(p), snap ? dur : undefined);
    window.dispatchEvent(new CustomEvent("portal:closed", { detail: { index: p.index } }));
  };
  // Port (playtest 11; cast timing, 3 Dec): Q lets portals go by hand. The user: "it feels a bit slow because we're
  // waiting for him to do the whole animation with his hand". So the press acts at once: the hand closes into a fist
  // straight from the hold (no wind-up) and the portal shrinks with the curl from the next frame, gone as the fist shuts
  // (CAST_TIMING.closeDur), the sound peaking there; the hand's follow-through plays on after it and blocks nothing.
  const dismiss = (list: Portal[]) => {
    const go = list.filter((q) => q.state !== "off" && q.state !== "closing");
    if (!go.length) return;
    hideSize();
    handsCtl.input.portal = go.length === 1 ? go[0].index : null;
    // Workshop (the timeline's "Close open portal"): off their walls, the placed timings where set, else the hand's
    const onWall = go.every((q) => q.state === "locked");
    const pick = <T,>(placed: T | undefined, held: T | undefined) => (onWall && placed !== undefined ? placed : held);
    const handWait = pick(WAITS.dismissPlacedWait, WAITS.dismissWait), closeWait = pick(WAITS.closePlacedWait, WAITS.closeWait);
    const soundWait = pick(WAITS.closePlacedSoundWait, WAITS.closeSoundWait), swell = pick(WAITS.closePlacedSwell, WAITS.closeSwell);
    const dur = pick(WAITS.closePlacedDur, CAST_TIMING.closeDur) as number;
    const gesture = pick(WAITS.dismissPlacedAction, "dismiss") as string;
    after(handWait, () => handsCtl.trigger(gesture));
    const ownSound = soundWait !== undefined; // (the timeline's sound layer, moved apart from the portal)
    for (const q of go) {
      after(closeWait, () => {
        shiver(q, 3);
        close(q, true, ownSound, dur);
      });
      if (ownSound) after(soundWait, () => portalSound.close(panOf(q), swell ?? dur));
    }
  };

  // A new portal: the twin of one waiting for a partner if there is one, else the first of a new pair.
  const summon = () => {
    dismissPrompt();
    if (!canUsePortals()) return;
    // Port: a gesture in progress blocks Q, except his look at his hand after the first step through, which Q cuts short.
    if (handsCtl.busy && !handsCtl.marveling) return;
    if (handsCtl.marveling) handsCtl.stopMoment();
    // Port: Q while holding one lets it go.
    if (carried()) {
      dismiss([carried()!]);
      return;
    }
    // Port: one pair only, orange (0) then blue (1). With both out, Q takes both back.
    const [orange, blue] = portals;
    // A portal still closing (shrinking away) counts as free: reused at once, as the orange lure is right after it vanishes.
    const free = (q: Portal) => q.state === "off" || q.state === "closing";
    if (!free(orange) && !free(blue)) {
      dismiss([orange, blue]);
      return;
    }
    const p = free(orange) ? orange : blue;
    const f = forward();
    p.pos.copy(eye()).addScaledVector(f, 0.9);
    p.vel.copy(f).multiplyScalar(3);
    p.quat.copy(aim.carry.quat);
    p.scale = 0;
    p.scaleVel = 0;
    // Port (cast timing): the hand starts first, the portal opening a frame or two into the gesture (portal.ts wait).
    p.collapse = null;
    p.wait = CAST_TIMING.summonWait;
    p.openRate = WAITS.summonOpen;
    handsCtl.input.portal = p.index;
    // A twin takes its partner's size.
    const other = partner(p);
    p.size = p.sizeGoal = isOpen(other) ? other.sizeGoal : START_SIZE;
    resetShape(p);
    p.state = "carried";
    after(WAITS.summonSoundWait, () => portalSound.summon(0, CAST_TIMING.summonSwell)); // (its swell peaks as the portal is full open)
    after(WAITS.summonHandWait, () => handsCtl.trigger("summon"));
    window.dispatchEvent(new CustomEvent("portal:summoned", { detail: { index: p.index } }));
    // Port: the first portal he ever holds, he stops and marvels at it.
    handsCtl.firstHold(() => portals.some((q) => q.state === "carried"));
  };

  // The portal looked at comes off its wall and back to hand.
  const peel = () => {
    dismissPrompt();
    if (!canUsePortals()) return;
    if (carried() || handsCtl.busy) return;
    const p = aimed();
    if (!p) return;
    p.state = "carried";
    p.goal = null;
    p.box = -1;
    p.returning = true; // QA: back through whatever stands between (portal.ts stepPortal)
    handsCtl.input.portal = p.index;
    handsCtl.trigger("peel");
    poke(p, Math.PI / 2, 4);
    portalSound.peel(panOf(p));
  };

  const fire = () => {
    const p = carried();
    if (!p || handsCtl.busy || (p as unknown as { casting?: boolean }).casting) return;
    const f = forward();
    const hit = raycast(eye(), f);
    const spot = hit
      ? landing(
          hit,
          f,
          p.sizeGoal,
          portals.filter((q) => q !== p)
        )
      : null;
    if (!spot) {
      shiver(p, 6);
      portalSound.fizzle();
      return;
    }
    // Port: the arm stretches out and the hand tenses; the portal goes at the peak of it.
    const cast = p as unknown as { casting?: boolean };
    cast.casting = true;
    handsCtl.input.portal = p.index;
    handsCtl.trigger("place", {
      onPeak: () => {
        cast.casting = false;
        if (p.state !== "carried") return;
        // Port (playtest 12): scrolled while the arm went out, it lands at the size it has now, fitted afresh.
        const now = hit ? landing(hit, f, p.sizeGoal, portals.filter((q) => q !== p)) : null;
        launch(p, now ?? spot, hit);
      }
    });
  };
  const launch = (p: Portal, spot: NonNullable<ReturnType<typeof landing>>, hit: ReturnType<typeof raycast>) => {
    p.goal = spot;
    // Squeezed to fit a small face; its twin, if still in the air or in hand, matches it.
    if (spot.size < p.sizeGoal) {
      p.sizeGoal = spot.size;
      const other = partner(p);
      if (isOpen(other) && other.state !== "locked") other.sizeGoal = spot.size;
    }
    p.state = "flying";
    p.flightTime = 0;
    hideSize();
    window.dispatchEvent(new CustomEvent("portal:thrown", { detail: { index: p.index } }));
    portalSound.throw(panOf(p), hit?.distance ?? 4);
  };

  const resize = (factor: number) => {
    const p = carried() ?? aimed();
    if (!p) return false;
    const next = Math.min(SIZES.max, Math.max(SIZES.min, p.sizeGoal * factor));
    if (next === p.sizeGoal) {
      // At the end of the range it shivers (once a beat, however fast the wheel or trackpad goes).
      const t = performance.now();
      if (t - state.lastClamp > 260) shiver(p, 3);
      state.lastClamp = t;
      showSize(p.sizeGoal, true);
      return true;
    }
    // A placed portal grows only if it still fits where it is.
    if (p.state === "locked") {
      const hit = raycast(p.pos.clone().addScaledVector(p.normal, 0.3), p.normal.clone().negate());
      const spot =
        hit &&
        landing(
          hit,
          p.up
            .clone()
            .negate()
            .multiplyScalar(p.normal.y > 0 ? -1 : 1),
          next,
          portals.filter((q) => q !== p && q !== partner(p))
        );
      if (!spot || spot.size < next - 1e-4) {
        shiver(p, 4);
        portalSound.fizzle();
        return true;
      }
      p.pos.copy(spot.pos);
    }
    p.sizeGoal = next;
    showSize(next, next <= SIZES.min || next >= SIZES.max);
    // Twins stay the same size, so you fit through both.
    const other = partner(p);
    if (isOpen(other) && other.state !== "locked") other.sizeGoal = next;
    const now = performance.now();
    if (now - state.lastResize > 70) {
      portalSound.resize(next, panOf(p));
      state.lastResize = now;
    }
    return true;
  };

  const clear = () => {
    for (const p of portals) if (!p.seamless) close(p); // (the doorway pair stays)
  };

  useSettingAction("new", summon);
  useSettingAction("clear", clear);

  // The touch screen's buttons (touch.tsx).
  useEffect(() => {
    touchActions.summon = summon;
    touchActions.fire = fire;
    touchActions.drop = () => {
      const p = carried();
      if (p) close(p);
    };
    touchActions.peel = peel;
    touchActions.shut = () => {
      const p = carried() ?? aimed();
      if (p) close(p);
    };
    touchActions.resize = resize;
    touchActions.jump = (down) => (down ? state.keys.add("Space") : state.keys.delete("Space"));
    return () => {
      touchActions.summon = touchActions.fire = touchActions.drop = touchActions.peel = touchActions.shut = () => {};
      touchActions.resize = touchActions.jump = () => {};
      state.keys.delete("Space");
    };
  });

  // Look by dragging; a click (a press that doesn't move) throws the portal in hand; a right click lets it go.
  useEffect(() => {
    const dom = gl.domElement;
    // Port: a click captures the cursor (pointer lock) and moving the mouse looks round; a click then calls up a portal,
    // or throws the one in hand. Dragging still works wherever pointer lock is refused.
    let lockRefused = false;
    const locked = () => document.pointerLockElement === dom;
    const refuse = () => (lockRefused = true);
    document.addEventListener("pointerlockerror", refuse);
    // Port (body): the held keys start afresh whenever the cursor is captured or let go (Esc), so a key whose release
    // was lost meanwhile (Shift: running) doesn't stay held.
    // (input) when it changed: the first locked move can carry a jump of half the view (headless Chromium: -W/2, -H/2)
    let lockAt = -1e9;
    const lockChange = () => {
      lockAt = performance.now();
      releaseKeys();
    };
    document.addEventListener("pointerlockchange", lockChange);
    const down = (event: PointerEvent) => {
      if (introLocked()) return; // Port: the opening plays
      if (locked()) {
        if (event.button === 0) {
          if (carried()) fire();
          else if (portals[0].state === "off" || portals[1].state === "off") summon();
        } else if (event.button === 2) {
          const p = carried();
          if (p) dismiss([p]); // Port (QA): let go by hand, as Q does (was close(): no gesture, the hand just dropped away)
        }
        return;
      }
      if (!lockRefused && event.pointerType === "mouse") {
        try {
          const request = dom.requestPointerLock() as unknown as Promise<void> | undefined;
          request?.catch?.(refuse);
        } catch {
          refuse();
        }
        return;
      }
      if (state.press) return;
      state.press = { id: event.pointerId, x: event.clientX, y: event.clientY, sx: event.clientX, sy: event.clientY, look: false, button: event.button };
    };
    const move = (event: PointerEvent) => {
      if (introLocked()) return;
      if (locked()) {
        // Port (QA): drop a jump of over a quarter of the view just after the cursor was captured; it isn't the mouse.
        if (performance.now() - lockAt < 100 && (Math.abs(event.movementX) > innerWidth / 4 || Math.abs(event.movementY) > innerHeight / 4)) return;
        state.yaw -= event.movementX * LOOK * 0.55;
        state.pitch = Math.max(-1.5, Math.min(1.5, state.pitch - event.movementY * LOOK * 0.55));
        return;
      }
      const press = state.press;
      if (!press || press.id !== event.pointerId) return;
      const dx = event.clientX - press.x;
      const dy = event.clientY - press.y;
      press.x = event.clientX;
      press.y = event.clientY;
      if (!press.look && Math.hypot(event.clientX - press.sx, event.clientY - press.sy) > 6) {
        press.look = true;
        dom.setPointerCapture?.(event.pointerId);
      }
      if (press.look) {
        state.yaw -= dx * LOOK;
        state.pitch = Math.max(-1.5, Math.min(1.5, state.pitch - dy * LOOK));
      }
    };
    const up = (event: PointerEvent) => {
      const press = state.press;
      if (!press || press.id !== event.pointerId) return;
      state.press = null;
      if (press.look) return;
      if (press.button === 0) fire();
      else if (press.button === 2) {
        const p = carried();
        if (p) dismiss([p]); // (as above)
      }
    };
    const menu = (event: Event) => event.preventDefault();
    // Port (playtest 12): scroll sizes the portal in hand (casting too) or the one looked at, in proportion to the
    // scroll: a mouse wheel's notch is about an eighth, a trackpad's many small steps add up the same, and the size eases
    // there (portal.ts). On the window, ahead of the camera rig's zoom, which would otherwise swallow it.
    const wheel = (event: WheelEvent) => {
      if (event.target !== dom || introLocked()) return;
      const px = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1);
      if (!px || !resize(Math.exp(-Math.max(-150, Math.min(150, px)) * 0.0012))) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    // Port: Q held takes back the portals you've placed (handy with only one out); a tap does what it always did. When
    // nothing is placed there's nothing to hold for, so a tap acts at once; otherwise it acts on release, or the hold
    // takes them back after 0.38 s.
    // QA (pass 2): decided by the key events' own times, not by when the page got round to them. After a frame stall
    // longer than the hold, the expired timer and the queued release ran in either order, so a tap could take the
    // portals back instead of calling up the twin. A timer that fires late waits a frame (the queued release is handled
    // first) and a release counts as a hold only when it came 0.38 s or more after the press; on smooth frames the hold
    // still acts at 0.38 s.
    const HOLD_MS = 380;
    const qHold = { timer: 0, frame: 0, armed: false, fired: false, down: 0, at: 0 };
    const holdNow = () => {
      if (!qHold.armed || qHold.fired) return;
      qHold.fired = true;
      takeBack();
    };
    const placed = () => [portals[0], portals[1]].filter((q) => q.state === "locked");
    const takeBack = () => {
      if (!canUsePortals()) return;
      const out = placed();
      if (!out.length) return;
      dismiss(out);
    };
    // Port (body): Ctrl+W, T and N belong to the browser and can't be stopped; crouch-walking forward is Ctrl+W. While
    // Control is held (and a moment after), the page asks before it is closed or left.
    let guardOff = 0;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const armGuard = () => {
      window.clearTimeout(guardOff);
      window.addEventListener("beforeunload", guard);
    };
    const disarmGuard = () => {
      window.clearTimeout(guardOff);
      guardOff = window.setTimeout(() => window.removeEventListener("beforeunload", guard), 800);
    };
    const key = (event: KeyboardEvent) => {
      // Port (body): a release always counts, wherever it lands (a text field, the opening), or the key stays held
      if (event.type === "keyup") state.keys.delete(event.code);
      syncMods(event);
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (introLocked()) return; // Port: the opening plays; the controls aren't his yet
      if (event.type === "keydown") {
        state.keys.add(event.code);
        if (event.code === "ArrowUp") resize(1.12);
        if (event.code === "ArrowDown") resize(1 / 1.12);
        if (event.code.startsWith("Arrow")) event.preventDefault();
        if (!event.repeat) {
          if (event.code === "KeyQ") {
            if (!carried() && placed().length) {
              qHold.armed = true;
              qHold.fired = false;
              qHold.down = event.timeStamp;
              qHold.at = performance.now();
              window.clearTimeout(qHold.timer);
              cancelAnimationFrame(qHold.frame);
              qHold.timer = window.setTimeout(() => {
                if (performance.now() - qHold.at > HOLD_MS + 60) qHold.frame = requestAnimationFrame(holdNow);
                else holdNow();
              }, HOLD_MS);
            } else summon();
          }
          if (event.code === "KeyE") peel();
          if (event.code === "KeyC") clear();
          if (event.code === "KeyX" || event.code === "Backspace") {
            const p = carried() ?? aimed();
            if (p) close(p);
          }
          if (event.code === "Escape") {
            const p = carried();
            if (p) close(p);
          }
        }
        if (event.code === "Space") event.preventDefault();
        // Port (body): Control (held) crouches: its shortcuts are the game's while you play (Ctrl+S, D, F, R...).
        if (event.ctrlKey && !event.metaKey && (locked() || target === document.body || target === dom)) {
          event.preventDefault();
          if (event.code.startsWith("Control")) armGuard();
        }
      } else {
        state.keys.delete(event.code);
        if (event.code.startsWith("Control")) {
          event.preventDefault();
          disarmGuard();
        }
        if (event.code === "KeyQ" && qHold.armed) {
          window.clearTimeout(qHold.timer);
          cancelAnimationFrame(qHold.frame);
          if (!qHold.fired && event.timeStamp - qHold.down >= HOLD_MS) holdNow();
          else if (!qHold.fired) summon();
          qHold.armed = false;
        }
      }
    };
    // Port (body): let go of every held key (the window lost focus, the tab was hidden, the cursor was captured or freed)
    const releaseKeys = () => {
      state.keys.clear();
      disarmGuard();
    };
    const blur = releaseKeys;
    const hidden = () => {
      if (document.hidden) releaseKeys();
    };
    // Port (body): every key and mouse event says whether Shift and Control are down; trust that over a keydown whose
    // keyup never came
    // (a Shift or Control press itself never counts against it: some systems report the flag only from the next event)
    // Keyboard events only: headless and some setups report Shift up on pointer events while it is held, which stopped
    // running (playtest 3 Dec, body handover). The pointer-lock release and keyup handling cover the Esc case.
    const syncMods = (event: KeyboardEvent) => {
      const own = event.type === "keydown" ? (event as KeyboardEvent).code : "";
      if (!event.shiftKey && !own.startsWith("Shift")) {
        state.keys.delete("ShiftLeft");
        state.keys.delete("ShiftRight");
      }
      if (!event.ctrlKey && !own.startsWith("Control")) {
        state.keys.delete("ControlLeft");
        state.keys.delete("ControlRight");
      }
    };
    dom.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    dom.addEventListener("contextmenu", menu);
    window.addEventListener("wheel", wheel, { capture: true, passive: false });
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      document.removeEventListener("pointerlockerror", refuse);
      document.removeEventListener("pointerlockchange", lockChange);
      dom.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      dom.removeEventListener("contextmenu", menu);
      window.removeEventListener("wheel", wheel, { capture: true });
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", blur);
      window.clearTimeout(guardOff);
      window.removeEventListener("beforeunload", guard);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the handlers read the memoised state.
  }, [gl, state]);

  // A portal's opening lets you into the box behind it, once its twin is down too.
  const body = useMemo(() => new THREE.Vector3(), []);
  const inPortal = useMemo(() => new THREE.Vector3(), []);
  // (the studio: the last place the feet stood, for Play's fall back to editing, playHooks)
  const lastStood = useMemo(() => new THREE.Vector3(), []);
  // Whether the body's middle (in a portal's frame) is over its opening, very generously: anywhere across its width plus
  // the body's own, from a little below its foot to just over its top, or anywhere within its wandering outline. The
  // same test lets the body into the wall and takes it through, so nothing can catch between the two.
  const overOpening = (p: Portal, l: THREE.Vector3) => {
    const hx = HALF.x * extent(p);
    const hy = HALF.y * extent(p);
    // Port (QA: off-centre through the top door, you came out inside the south wall beside the bottom one, and stuck).
    // A doorway's pair is an oval a little larger than its doorway (the frame hides the rest): its outline and its width
    // let the body into the jambs' stone either side, and through, at an offset that is wall at the other doorway. So
    // there it is the doorway's own width less the body's (a hair over, so a body sliding along a jamb still goes in).
    if (p.seamless) {
      const d = p.index === DOOR_PAIR[0] ? cisternExtras().exit : cisternExtras().entry;
      if (d) return Math.abs(l.x) < d.width / 2 - RADIUS + 0.01 && l.y > -hy - 0.7 && l.y < hy + 0.5;
    }
    if (within(p, l, 1.35)) return true;
    if (Math.abs(p.normal.y) > 0.5) return Math.hypot(l.x / (hx + RADIUS), l.y / (hy + RADIUS)) < 1.1;
    return Math.abs(l.x) < hx * 1.05 + RADIUS && l.y > -hy - 0.7 && l.y < hy + 0.5;
  };
  const passing = (box: number, standY = state.feet.y, flat = false) => {
    const b = room.current.boxes[box];
    for (const p of portals) {
      if (p.state !== "locked" || partner(p).state !== "locked") continue;
      if (flat && Math.abs(p.normal.y) < 0.5) continue; // (only a floor or roof portal's)
      if (p.seamless && p.index === DOOR_PAIR[1] && !canGoBack()) continue; // Port: the bottom doorway, a door once its slab moves
      body.copy(state.feet).y += state.height / 2;
      local(p, body, inPortal);
      if (inPortal.z > 1.2 || inPortal.z < -0.6) continue;
      if (!overOpening(p, inPortal)) continue;
      if (p.box === box) return true;
      // At a wall portal, nothing else at its mouth stops you either (the skirting along the wall's foot, a sill, a
      // pilaster's edge), only what you stand on.
      if (Math.abs(p.normal.y) < 0.5 && inPortal.z < 0.9 && b.max.y > standY + 0.02) return true;
    }
    return false;
  };

  // Moves the body along one axis and puts it back out of anything it ran into.
  const moveAxis = (axis: 0 | 1 | 2, delta: number) => {
    if (delta === 0) return;
    // Port: what you stood on before the move (a slow frame's fall sinks the feet well into the floor at a doorway's mouth).
    const standY = axis === 1 ? Math.max(state.feet.y, state.feet.y + delta) : state.feet.y;
    const from = state.feet.getComponent(axis);
    state.feet.setComponent(axis, from + delta);
    const lo = [state.feet.x - RADIUS, state.feet.y, state.feet.z - RADIUS];
    const hi = [state.feet.x + RADIUS, state.feet.y + state.height, state.feet.z + RADIUS];
    const boxes = room.current.boxes;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (hi[0] <= b.min.x || lo[0] >= b.max.x || hi[1] <= b.min.y || lo[1] >= b.max.y || hi[2] <= b.min.z || lo[2] >= b.max.z) continue;
      if (passing(i, standY)) continue;
      // Low things (a kerb, a step, skirting) are stepped up onto, not walked into.
      const rise = b.max.y - state.feet.y;
      if (axis !== 1 && rise > 0 && rise <= STEP) {
        state.feet.y = b.max.y + 1e-4;
        lo[1] = state.feet.y;
        hi[1] = state.feet.y + state.height;
        continue;
      }
      // Port (solver): sunk into the floor (or roof) beside a floor (or roof) portal's opening, which lets the body in all
      // round its rim, a step that takes it out of the opening's reach is not taken (it goes on down through the portal),
      // rather than putting it out of the floor sideways, metres in one frame (movement.ts, clearAtExit, says more).
      if (axis !== 1 && rise > STEP) {
        const to = state.feet.getComponent(axis);
        state.feet.setComponent(axis, from);
        if (passing(i, state.feet.y, true)) {
          state.vel.setComponent(axis, 0);
          lo[axis] = from - RADIUS;
          hi[axis] = from + RADIUS;
          continue;
        }
        state.feet.setComponent(axis, to);
      }
      const below = axis === 1 ? 0 : RADIUS;
      const above = axis === 1 ? state.height : RADIUS;
      if (delta > 0) state.feet.setComponent(axis, b.min.getComponent(axis) - above - 1e-4);
      else {
        state.feet.setComponent(axis, b.max.getComponent(axis) + below + 1e-4);
        if (axis === 1) state.grounded = true;
      }
      state.vel.setComponent(axis, 0);
      lo[axis] = state.feet.getComponent(axis) - (axis === 1 ? 0 : RADIUS);
      hi[axis] = state.feet.getComponent(axis) + (axis === 1 ? state.height : RADIUS);
    }
  };

  // Port (body): whether there is room over a crouched body's head to stand up (nothing between its top and full height).
  const roomToStand = () => {
    const x0 = state.feet.x - RADIUS + 0.02, x1 = state.feet.x + RADIUS - 0.02, z0 = state.feet.z - RADIUS + 0.02, z1 = state.feet.z + RADIUS - 0.02;
    const y0 = state.feet.y + state.height - 0.01, y1 = state.feet.y + HEIGHT;
    const boxes = room.current.boxes;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (x1 <= b.min.x || x0 >= b.max.x || y1 <= b.min.y || y0 >= b.max.y || z1 <= b.min.z || z0 >= b.max.z) continue;
      if (b.max.y <= state.feet.y + STEP) continue; // what you stand on (or step onto)
      if (passing(i)) continue;
      return false;
    }
    return true;
  };

  // Port: a handle for automated checks.
  (window as unknown as { __portalState: unknown }).__portalState = { state, portals, feel, room };
  const tmp = useMemo(
    () => ({
      before: new THREE.Vector3(),
      after: new THREE.Vector3(),
      map: new THREE.Matrix4(),
      rigid: new THREE.Matrix4(),
      turn: new THREE.Matrix3(),
      euler: new THREE.Euler(0, 0, 0, "YXZ"),
      up: new THREE.Vector3(),
      right: new THREE.Vector3(),
      toCam: new THREE.Vector3(),
      hang: new THREE.Vector3(),
      shake: new THREE.Vector3(),
      opening: new THREE.Vector3() // where the opening's look settles, when the level binds it (not the lure)
    }),
    []
  );

  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 20);
    // Port: the opening (ours/intro.ts) has the look, and no keys are held while it plays.
    if (introLocked()) {
      state.keys.clear();
      // (where the look settles: the lure on the floor, or what the level's opening binds as `look`)
      const at = openingLook();
      const lure = at ? { pos: tmp.opening.set(at[0], at[1], at[2]) } : portals[0];
      const eyeY = state.feet.y + EYE;
      const dx = lure.pos.x - state.feet.x, dz = lure.pos.z - state.feet.z;
      const look = stepIntro(Math.min(raw, 0.1), room.current.start.yaw, { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(lure.pos.y - eyeY, Math.hypot(dx, dz)) });
      if (look) {
        state.yaw = look.yaw;
        state.pitch = look.pitch;
      }
    }
    const k = state.keys;
    // Port (body): Control held crouches (and keeps you down while there's no room overhead to stand); crouched, you
    // can't run. The body shrinks with the crouch, so you fit under things.
    const crouchWas = feel.crouchWant;
    crouchStep(feel, dt, k.has("ControlLeft") || k.has("ControlRight"), feel.crouchLin === 0 || roomToStand());
    state.height = HEIGHT - (HEIGHT - CROUCH.height) * feel.crouch;
    if (feel.crouchWant !== crouchWas) {
      clothSound(feel.crouchWant ? 1 : 0.7);
      if (feel.crouchWant && Math.random() < 0.3) kneeSound();
    }
    const run = (k.has("ShiftLeft") || k.has("ShiftRight")) && !feel.crouchWant;
    const ahead = Math.max(-1, Math.min(1, (k.has("KeyW") ? 1 : 0) - (k.has("KeyS") ? 1 : 0) + stick.y));
    const side = Math.max(-1, Math.min(1, (k.has("KeyD") ? 1 : 0) - (k.has("KeyA") ? 1 : 0) + stick.x));
    if (k.has("ArrowLeft")) state.yaw += dt * 2;
    if (k.has("ArrowRight")) state.yaw -= dt * 2;
    const sin = Math.sin(state.yaw);
    const cos = Math.cos(state.yaw);
    const wish = new THREE.Vector3(-sin * ahead + cos * side, 0, -cos * ahead - sin * side);
    if (wish.lengthSq() > 1) wish.normalize();
    wish.multiplyScalar(run ? RUN : WALK + (CROUCH.speed - WALK) * feel.crouch);
    // Port: drawn toward the lure, you slow gradually as you near it (from 9 m out, easing to under half pace). About
    // 3.5 m from it, it vanishes in a burst; you drift to a halt and stand while the power takes you.
    if (story.phase === "seek") {
      const lure = portals[0];
      const d = Math.hypot(state.feet.x - lure.pos.x, state.feet.z - lure.pos.z);
      const k = Math.min(1, Math.max(0, (d - 3.5) / 5.5));
      wish.multiplyScalar(0.42 + 0.58 * k * k * (3 - 2 * k));
      if (d < 3.5) {
        story.phase = "vanish";
        close(lure);
        sparkBursts.push({ portal: lure.index, strength: 1.6 });
        // Port: its sparks pour out toward you and circle you while the power takes hold, then rush into your hands.
        const design = powerSound.get();
        swarmCtl.start(lure.pos, design);
        window.setTimeout(() => (lure.twin = false), 900); // Port: once it has shrunk away, an ordinary orange portal again
        const run = story.run;
        window.setTimeout(() => {
          if (story.run !== run) return;
          story.phase = "discover";
          handsCtl.playDiscover(undefined, true, design === "B");
          const until = () => {
            if (story.run !== run) return;
            if (handsCtl.busy) window.setTimeout(until, 200);
            else {
              story.phase = "free";
              window.dispatchEvent(new Event("portal:power"));
            }
          };
          window.setTimeout(until, handsCtl.hands ? 3000 : 0);
        }, 150);
      }
    } else if (story.phase !== "free") wish.set(0, 0, 0);
    // While he stops to look at his hand, he slows to a wondering walk.
    else if (handsCtl.marveling) wish.multiplyScalar(0.4);
    // Port: knee-deep in water, the going is slower.
    wish.multiplyScalar(wadeSlow(waterDepth(room.current.name, state.feet.x, state.feet.z, state.feet.y)));
    // Coming to a halt after the lure vanishes is a slow drift, not a stop.
    const halting = story.phase === "vanish" || story.phase === "discover";
    // Full grip on the ground; in the air, only a little, so a fling out of a portal carries.
    const grip = state.grounded ? 1 - Math.exp(-dt * (halting ? 2.2 : 14)) : 1 - Math.exp(-dt * (wish.lengthSq() > 0 ? 1.2 : 0.05));
    state.vel.x += (wish.x - state.vel.x) * grip;
    state.vel.z += (wish.z - state.vel.z) * grip;
    if (state.grounded && k.has("Space")) {
      state.vel.y = JUMP;
      state.grounded = false;
      handsCtl.trigger("jump");
      feelJump(feel);
      breathJump(feel, breathSound);
    }
    state.vel.y -= GRAVITY * dt;
    const falling = -state.vel.y;

    // A funnel: walking at a wall portal from a little off to one side steers you in toward its middle, so you can't
    // clip its edge.
    body.copy(state.feet).y += state.height / 2;
    for (const p of portals) {
      if (p.state !== "locked" || partner(p).state !== "locked" || Math.abs(p.normal.y) > 0.5) continue;
      local(p, body, inPortal);
      if (inPortal.z < 0 || inPortal.z > 2.5) continue;
      const hx = HALF.x * extent(p);
      if (Math.abs(inPortal.x) > hx + 1.2 || -state.vel.dot(p.normal) < 0.6) continue;
      const pull = 7 * (1 - inPortal.z / 2.5) * dt;
      state.vel.addScaledVector(p.right, -inPortal.x * pull * (Math.abs(inPortal.x) > hx * 0.4 ? 1 : 0.3));
    }

    tmp.before.copy(state.feet).y += state.height / 2;
    const wasGrounded = state.grounded;
    state.grounded = false;
    moveAxis(0, state.vel.x * dt);
    moveAxis(2, state.vel.z * dt);
    moveAxis(1, state.vel.y * dt);
    if (state.grounded && !wasGrounded && falling > 4) handsCtl.trigger("land");
    const depth = waterDepth(room.current.name, state.feet.x, state.feet.z, state.feet.y);
    if (state.grounded && !wasGrounded && falling > 4) {
      // Port: dropping into the pool is a plunge; onto stone, a landing.
      if (depth > 0.15) wadePlunge(state.feet.x, state.feet.z, Math.min(1.5, 0.6 + falling / 8));
      else land(Math.min(1.5, falling / 9), wetMaps.get(room.current.name)?.(state.feet.x, state.feet.z) ?? 0);
    }
    // Port (body): landing, the knees give (the eye dips with the fall) and the breath is knocked out.
    if (state.grounded && !wasGrounded) {
      feelLand(feel, falling);
      breathLand(feel, falling, breathSound);
    }
    if (state.grounded) {
      const speedNow = Math.hypot(state.vel.x, state.vel.z);
      // Port (body): crouched, short steps (0.72 m); when the length changes the stride keeps its proportion, so the
      // head bob and the footsteps never jump.
      const len = run ? 1.7 : 1.4 + (CROUCH.stride - 1.4) * feel.crouch;
      if (len !== state.strideLen) {
        state.stride *= len / state.strideLen;
        state.strideLen = len;
      }
      state.stride += speedNow * dt;
      // Port: a heavy man's stride (about 3 steps a second walking, 4 running), not a scurry.
      if (state.stride > len) {
        state.stride = 0;
        // Port: the step knows the ground under it: dry gritty paving, or a splash where the room's puddles are.
        // Port: wading, a stride through the water and a ring where the foot went; in a puddle, a small ring too.
        if (depth > 0.15) wadeStride(state.feet.x, state.feet.z, state.yaw, (state.strideSide = -(state.strideSide || 1)), depth, speedNow, run ? 1.2 : 0.9);
        else {
          const wet = wetMaps.get(room.current.name)?.(state.feet.x, state.feet.z) ?? 0;
          // Port (body): crouched, the foot is set down with care (quieter), the clothes shift, a knee now and then.
          step((run ? 1.2 : 0.9) * (1 - 0.45 * feel.crouch), wet);
          if (feel.crouch > 0.5) {
            clothSound(0.5 + 0.4 * Math.random());
            if (Math.random() < 0.07) kneeSound(0.6);
          }
          if (wet > 0.5) addWake(state.feet.x, state.feet.z, 0.4);
        }
        feelFootfall(feel);
        breathStep(feel, len / Math.max(0.5, speedNow), breathSound);
      }
    }
    wadeFrame(room.current.name, state.feet.x, state.feet.z, state.feet.y, state.yaw, Math.hypot(state.vel.x, state.vel.z), state.grounded, dt);
    if (state.grounded) lastStood.copy(state.feet);
    if (state.feet.y < -8 && !playHooks.fell?.(lastStood)) {
      state.feet.set(...room.current.start.feet);
      state.vel.set(0, 0, 0);
    }
    // Port: the cistern's way out leads back in (ours/doorLoop.ts).
    if (room.current === CISTERN_ROOM) {
      const x = cisternExtras();
      stepDoorLoop(state.feet, dt, camera, { exit: x.exit, entry: x.entry, setEntryDoor: x.setEntryDoor, boxes: room.current.boxes, closePortals: () => undefined });
      stepTriggers(state.feet, camera, x.entry); // (Levels M9: the level's triggers, the weird line among them)
    }
    // Port: the stair hall's disc and door; out through the open door, to black, and the game begins again.
    if (room.current === STAIRHALL_ROOM) {
      const wasOpen = stairDoor.open;
      stepStairDoor(dt, state.feet, state.grounded);
      if (stairDoor.open !== wasOpen) stoneDoor(stairDoor.open); // Port (polish): the door grinds up and slams down
      if (!stairRestart.on && throughDoor(state.feet)) {
        stairRestart.on = true;
        stairDoor.events.push([+stairDoor.clock.toFixed(2), "door-passed"]);
        fadeThrough(() => {
          for (const p of portals) {
            p.state = "off";
            p.scale = 0;
            p.box = -1;
            p.goal = null;
          }
          resetStairDoor();
          state.feet.set(...room.current.start.feet);
          state.vel.set(0, 0, 0);
          state.yaw = room.current.start.yaw;
          state.pitch = -0.04;
          stairRestart.on = false;
          stairDoor.events.push([+stairDoor.clock.toFixed(2), "restarted"]);
        });
      }
    }

    // Through a portal: the body's middle crossed its face over the opening (leniently, so walking, running, jumping or
    // falling in all go through).
    tmp.after.copy(state.feet).y += state.height / 2;
    // (The studio, links: out through a doorway that leads to another level, that level is put in this one's place, and
    // the door loop's pair doesn't take you round through that doorway: ours/linkCrossing.ts. No link followed: false.)
    const linked = linkCrossing(tmp.before, tmp.after, state, camera, story.phase === "free");
    for (const p of portals) {
      if (linked) break;
      if (p.state !== "locked") continue;
      if (p.seamless && p.index === DOOR_PAIR[1] && !canGoBack()) continue; // Port: back through the bottom doorway only until its slab starts (ours/doorLoop.ts)
      if (p.seamless && doorLinkedAt(p.index)) continue;
      const other = partner(p);
      if (other.state !== "locked") continue;
      const a = local(p, tmp.before);
      const b = local(p, tmp.after);
      if (!(a.z >= 0.04 && b.z < 0.04)) continue;
      const t = (a.z - 0.04) / Math.max(a.z - b.z, 1e-6);
      const at = a.clone().lerp(b, t);
      if (!overOpening(p, at)) continue;
      through(p, other, tmp.map);
      through(p, other, tmp.rigid, false);
      tmp.turn.setFromMatrix4(tmp.rigid);
      const middleOut = tmp.after.clone().applyMatrix4(tmp.map).addScaledVector(other.normal, 0.12);
      state.vel.applyMatrix3(tmp.turn);
      const out = state.vel.dot(other.normal);
      if (out < 2.2 && !p.seamless) state.vel.addScaledVector(other.normal, 2.2 - out);
      const look = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).applyMatrix3(tmp.turn).normalize();
      state.yaw = Math.atan2(-look.x, -look.z);
      state.pitch = Math.max(-1.5, Math.min(1.5, Math.asin(Math.max(-1, Math.min(1, look.y)))));
      state.feet.copy(middleOut).y -= state.height / 2;
      if (state.feet.y < room.current.inside.min.y && Math.abs(other.normal.y) < 0.5) state.feet.y = room.current.inside.min.y;
      // Port (solver): out of a wall portal onto the floor or ledge in front of it, or under the roof, not in it (movement.ts)
      if (!p.seamless && Math.abs(other.normal.y) < 0.5) state.feet.y = clearAtExit(state.feet, state.height, other.pos, other.normal, HALF.y * extent(other), room.current.boxes);
      state.grounded = false;
      if (p.seamless) {
        // Port: out through the top door, in through the bottom one (or, while its slab stands open, back out through the
        // bottom one and out of the top one): no flash, no sound, it should just happen.
        const x = cisternExtras();
        const down = p.index === DOOR_PAIR[0];
        const to = down ? x.entry : x.exit;
        if (to) {
          // you stepped off the one threshold a little before the portal: come in standing on the other
          state.feet.y = Math.max(state.feet.y, to.pos[1]);
          // and within it, side to side (QA: never in the wall beside it; overOpening keeps you to the width already)
          const side = new THREE.Vector3(-to.normal[2], 0, to.normal[0]);
          const off = (state.feet.x - to.pos[0]) * side.x + (state.feet.z - to.pos[2]) * side.z;
          const lim = to.width / 2 - RADIUS;
          if (Math.abs(off) > lim) state.feet.addScaledVector(side, Math.sign(off) * lim - off);
          state.vel.y = Math.max(0, state.vel.y);
          state.grounded = true;
        }
        if (down) arrivedThroughDoor({ exit: x.exit, entry: x.entry, setEntryDoor: x.setEntryDoor, boxes: room.current.boxes, closePortals: () => [portals[0], portals[1]].forEach((q) => q.state !== "off" && gone(q)) });
        else wentBackThroughDoor({ setEntryDoor: x.setEntryDoor, boxes: room.current.boxes });
        break;
      }
      state.kick = 1;
      // The jelly shivers as you pass.
      poke(p, Math.atan2(at.y, at.x), 3);
      splat(other, 1.5);
      portalSound.through();
      // Port: the first time through, the moment he looks at his hand.
      window.dispatchEvent(new Event("portal:through"));
      // (Port: the "Oh… oh." now comes the first time he holds a portal, not on stepping through.)
      break;
    }

    // Port (body): the head bob and the breathing, driven by the stride the footsteps keep (ours/bodyFeel.ts).
    const speedXZ = Math.hypot(state.vel.x, state.vel.z);
    const feelIn = { dt, speed: speedXZ, walk: WALK, grounded: state.grounded, run: state.sprint, phase: state.stride / state.strideLen, running: state.sprint > 0.5 && state.grounded && speedXZ > WALK * 1.1 };
    const bob = feelFrame(feel, feelIn);
    breathFrame(feel, feelIn, breathSound);
    tmp.euler.set(Math.max(-1.55, Math.min(1.55, state.pitch + handsCtl.pitchOffset + bob.pitch)), state.yaw, bob.roll);
    {
      const i = handsCtl.input, inHandNow = carried();
      i.moveSpeed = Math.hypot(state.vel.x, state.vel.z) / WALK;
      i.onGround = state.grounded;
      i.yaw = state.yaw;
      i.pitch = state.pitch;
      i.holding = !!inHandNow || devHold.on;
      if (inHandNow) i.portal = inHandNow.index; // Port: the hand glows the colour of the one it holds
      i.hang = 2.3 * Math.max(0.8, inHandNow ? inHandNow.size : 1);
    }
    camera.quaternion.setFromEuler(tmp.euler);
    camera.position.copy(state.feet).y += eyeHeight() + bob.y;
    {
      // the bob's sideways and fore-aft parts, along the view's flat right and forward
      const s = Math.sin(state.yaw), c = Math.cos(state.yaw);
      camera.position.x += c * bob.x - s * bob.z;
      camera.position.z += -s * bob.x - c * bob.z;
    }
    camera.position.add(doorShake(tmp.shake)); // Port: the slab hitting home behind you (ours/doorLoop.ts)
    state.kick *= Math.exp(-dt * 2.2);
    state.sprint += ((run && wish.lengthSq() > 0 && state.grounded ? 1 : 0) - state.sprint) * (1 - Math.exp(-dt * 4));
    // Through a portal: the view punches wide and the colours tear apart, then settle. Running: wider, the edges streak
    // and darken.
    const kick = state.kick;
    lensSplit.value = Math.pow(kick, 1.5);
    lensShade.value = Math.max(state.sprint * 0.6, kick * 0.9);
    rushAmount.value = state.sprint * 0.45 + kick * 0.7;
    const cam = camera as THREE.PerspectiveCamera;
    const fov = baseFov(cam.aspect) + state.sprint * 11 + kick * 30;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt * (kick > 0.3 ? 16 : 6)));
      cam.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();

    // Where a carried portal hangs: ahead (further for a big one), a little low, square to the eye.
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    tmp.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    tmp.right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const inHand = carried();
    const hang = 2.3 * Math.max(0.8, inHand ? inHand.size : 1);
    aim.carry.pos.copy(camera.position).addScaledVector(f, hang).addScaledVector(tmp.up, -0.12);
    quatFrom(tmp.right, tmp.up, f.clone().negate(), aim.carry.quat);

    held.set(inHand ? inHand.index : -1);
    if (state.touch) touchState.set(!!inHand, !inHand && !!aimed());
    aim.ghost = null;
    const hit = raycast(camera.position, f);
    if (inHand) {
      const spot = hit
        ? landing(
            hit,
            f,
            inHand.sizeGoal,
            portals.filter((q) => q !== inHand)
          )
        : null;
      // Port: no dotted preview of where it would land.
      aim.carry.snapped = false;
      // Port: a carried portal never sinks into what it hangs against. If the surface you look at comes closer than the
      // portal's own reach (the oval, at carry size, measured toward that surface), it flattens onto it, squared to the
      // face, as the ghost would land; where it can't land there, it rides just off the surface instead.
      if (hit) {
        const n = hit.normal;
        const rx = HALF.x * CARRY_SCALE * inHand.size, ry = HALF.y * CARRY_SCALE * inHand.size;
        const reach = Math.hypot(rx * tmp.right.dot(n), ry * tmp.up.dot(n)) + 0.05;
        const off = tmp.hang.copy(aim.carry.pos).sub(hit.point).dot(n);
        if (hit.distance < hang + 0.05 || off < reach) {
          if (spot) {
            aim.carry.pos.copy(spot.pos).addScaledVector(n, 0.05);
            aim.carry.quat.copy(spot.quat);
            aim.carry.snapped = true;
          } else aim.carry.pos.addScaledVector(n, reach - off);
        }
      }
    }
    // Focus on what's in hand, else on what's looked at.
    // (Port: a look through the door focuses on the room it shows: ours/doorLoop.ts, ours/doorDof.ts)
    const want = inHand ? camera.position.distanceTo(inHand.pos) : (focusThroughDoor(portals, camera.position, f, hit?.distance ?? Infinity, raycast) ?? hit?.distance ?? 10);
    focusDistance.value += (want - focusDistance.value) * (1 - Math.exp(-dt * 8));

    // A fired portal lands.
    for (const p of portals) {
      if (p.state !== "flying" || !p.goal) continue;
      const near = p.pos.distanceTo(p.goal.pos);
      if (near > 0.05 && p.flightTime < 0.8) continue;
      const speed = p.vel.length();
      p.pos.copy(p.goal.pos);
      p.quat.copy(p.goal.quat);
      p.box = p.goal.box;
      p.state = "locked";
      p.goal = null;
      splat(p, 3 + Math.min(speed, 12) * 0.35);
      const twin = portals[p.index ^ 1];
      window.dispatchEvent(new CustomEvent("portal:landed", { detail: { index: p.index, twinOut: twin.state !== "off", bothDown: twin.state === "locked" } }));
      sparkBursts.push({ portal: p.index, strength: 1 });
      portalSound.land(panOf(p), Math.min(1.3, 0.7 + speed * 0.05));
      if (portals[partnerOf(p.index)].state === "locked") window.setTimeout(() => portalSound.link(), 260);
    }

    // Each portal's own sound: its hum, near or in hand, and the rush as it moves.
    portals.forEach((p, i) => {
      const open = p.state !== "off" && p.state !== "closing" && !p.seamless; // (a doorway hums not)
      tmp.toCam.copy(p.pos).sub(camera.position);
      const d = tmp.toCam.length();
      const near = open ? (p.state === "carried" ? 1 : Math.max(0, 1 - d / 9) ** 2) * Math.min(1, p.scale / CARRY_SCALE) : 0;
      state.loops[i].update(near, p.vel.length(), d > 1e-3 ? tmp.right.dot(tmp.toCam) / d : 0, p.state === "carried");
    });
  });

  return (
    <>
      {/* Not in a Suspense of its own: the loader waits for the rooms, so they are there for the engine's precompile and
          for every warm-up (theirs, and the views through the portals). Arriving late, their shaders for the portal views
          were built the first time a pair linked (eleven pipelines, a second-long freeze). */}
      <Rooms name={current.name} extra={EXTRA} />
      {/* (The studio: the level's own sounds, from its file (Studio M5); the slab and the door copies for a level with the door loop.) */}
      {current === CISTERN_ROOM && <LevelEars />}
      {current === CISTERN_ROOM && levelHas().loop && <SlabForTheEyeOnly />}
      {/* Port (owner: "Do C"): the room beyond the door loop's doorways, drawn into the frame itself (ours/doorCopies.ts). */}
      {current === CISTERN_ROOM && levelHas().loop && <DoorCopies />}
      {current === STAIRHALL_ROOM && <StairEars />}
      <Hands />
      <Swarm />
      <Portals edge={edge} tier={startTier} />
      <Sparks edge={edge} />
      <SunShafts room={current} extra={EXTRA} />
      <Motes room={current} count={startTier === "low" ? 600 : 1600} extra={EXTRA} />
    </>
  );
}

// Port: the stair hall's restart in progress (out through the door, fading to black).
const stairRestart = { on: false };
// Port: the stair hall's sound bed, from the first touch of a key or the mouse.
function StairEars() {
  useEffect(() => {
    const bed = Object.assign(new Audio(STAIRHALL_AMBIENCE), { loop: true, volume: 0.45 });
    const unmix = mixElement(bed, "stairBed", 0.45); // the dev mixer
    const start = () => {
      bed.play().catch(() => undefined);
      window.setTimeout(warmDoor, 300);
    };
    window.addEventListener("pointerdown", start, { once: true });
    window.addEventListener("keydown", start, { once: true });
    (window as unknown as { __stairhall: unknown }).__stairhall = stairDoor;
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
      unmix();
      bed.pause();
    };
  }, []);
  return null;
}

// Port: the cistern's placed sounds (the lion heads, the brazier, the drops), heard from where the camera is.
// Port: the bottom doorway's slab is left out of the top door's view (so it shows the room: portals.tsx hides it just
// for that draw), and drawn everywhere else, the views through your own portals too (playtest 2: through one it must
// still read as wall). This only makes sure it is back for the eye.
function SlabForTheEyeOnly() {
  useFrame(() => {
    const m = slabMesh();
    if (m) m.visible = true;
  }, 0.95);
  return null;
}

// Studio M5: the level's placed sounds (its file's `sounds`: the cistern's drops from the roof and its bed of wind and
// birds, its long dark echo; ours/levelSound.ts), from the first touch of a key or the mouse, heard from the camera.
function LevelEars() {
  useEffect(() => {
    levelEcho(); // Port (polish): the cistern's own longer, darker echo (the zone you start in, or the style's)
    const start = () => levelSound(true);
    window.addEventListener("pointerdown", start, { once: true });
    window.addEventListener("keydown", start, { once: true });
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
      levelSound(false);
      reverbRoom("hall");
    };
  }, []);
  useFrame(({ camera }) => levelListener(camera));
  return null;
}

function Overlay() {
  const inHand = useHeld();
  return (
    <div className="portal-ui">
      <style>{`
        .portal-ui { position: fixed; inset: 0; pointer-events: none; }
        .portal-ui .cross { position: absolute; left: 50%; top: 50%; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%; border: 1.5px solid rgba(255,255,255,0.8); box-shadow: 0 0 6px rgba(0,0,0,0.5); transition: transform 0.2s; }
        .portal-ui .cross.held { transform: scale(1.6); }
      `}</style>
      <div className={inHand >= 0 ? "cross held" : "cross"} aria-hidden />
      <TouchControls />
    </div>
  );
}

const day: DayDefinition = {
  camera: { position: [0, EYE, 6.5], target: [0, 1.9, 0], fov: 70 },
  look: {
    background: "#000000",
    exposure: 1.15,
    bloom: 0.55,
    bloomThreshold: 0.75,
    gi: 4,
    ao: 1.35,
    aoRadius: 0.8,
    vignette: 0.5,
    grain: 0.022,
    haze: 0
  },
  // Every view through a portal is the room drawn again: a touch screen draws at 1.25.
  maxDpr: isTouch() ? 1.25 : 1.5,
  passes: {
    haze: false,
    rush: "lens",
    overlay: true,
    veil: true,
    veilScale: 1,
    veilBare: true,
    temporal: false,
    halfBounce: true,
    depthOfField: { range: 2.0, air: AIR.amount, airRate: AIR.rate, sharpSky: true }
  },
  settings: {
    new: { type: "action", label: isTouch() ? "New portal" : "New portal (Q)" },
    clear: { type: "action", label: isTouch() ? "Close them all" : "Close them all (C)" },
    room: { type: "choice", label: "Room", options: ROOMS.map((r) => ({ value: r.name, label: r.label })), value: "hall" },
    edge: { type: "choice", label: "Edge", options: EDGES.map((e) => ({ value: e.value, label: e.label, swatch: [e.a[0], e.b[0]] })), value: "ember" }
  },
  // (The day is loaded in the browser, so the prompt can say which controls this screen has.)
  prompt: isTouch()
    ? { title: "Throw down two portals to start", detail: "Tap Portal to call one up, drag the ring onto a wall and tap to throw · Portal again for its twin" }
    : { title: "Throw down two portals to start", detail: "Press Q to call one up, then click a wall to throw it · Q again for its twin", high: true },
  Overlay,
  hint: isTouch()
    ? "Portal calls one up and it hangs in front of you; drag to look round and it follows. Put the ring on a wall, the floor or the ceiling and tap anywhere to throw it there; Let go drops it. The next one is its twin; after that, a new pair, up to eight. − and + make the one in hand or looked at smaller or bigger, Peel takes a placed one back, Shut closes it. Walk through one and out of its twin, keeping your speed."
    : "Q calls up a portal and it hangs in front of you; look round and it follows. Click a wall, the floor or the ceiling to throw it there, right click to let it go. The next one is its twin; after that, a new pair, up to eight. ↑ ↓ or scroll to make the one in hand or looked at bigger or smaller. E peels a placed one off, X shuts it, C shuts them all. Walk through one and out of its twin, keeping your speed.",
  hintControls: isTouch()
    ? "Drag to look · stick to walk · Portal to call one up · tap to throw · − + size · Peel · Shut"
    : "Drag to look · WASD to walk · Space to jump · Q new portal · click to throw · ↑ ↓ size · E peel · X shut",
  notes: "Rooms to throw portals round. Call one up, a living blob of jelly that hangs in front of you as you look round, throw it at a wall, its twin at another, and walk through.",
  overview: [
    {
      title: "Jelly",
      points: [
        "Six metaballs on loose springs merge into its outline, so moving a portal pulls lobes out of it that slosh back.",
        "Over that, a rim of 128 masses tied by tension carries a knock round as a wave; it never quite stops moving.",
        "Carried, it hangs on a loose spring; thrown, it flies to the surface and splats flat, squeezed to fit the space there."
      ]
    },
    {
      title: "Through",
      points: [
        "Each linked portal in view shows its twin's side, drawn from a camera carried through, near plane bent onto the far face.",
        "Portals seen through the nearest one show a view of their own, two levels deep; past that, only the swirl.",
        "Going through turns your speed with the pair, so you can drop into a floor portal and fly out of a wall."
      ]
    },
    {
      title: "Edges",
      points: [
        "Five edges in one shader, picked by a uniform so switching compiles nothing: ember, plasma, pixels, mercury, singularity.",
        "Each is drawn along the metaball outline's distance field, with sparks on landing and the portals lighting the room."
      ]
    },
    {
      title: "Rooms",
      points: [
        "Four rooms of scanned stone, brick and wood, each merged into a handful of draws, with plants, pipes and grime built at load.",
        "Puddles trace the reflected ray to the room's walls in the floor shader, so walls, sky and lamps show in them at no extra render."
      ]
    }
  ],
  Scene: SceneSlot
};

export default day;
