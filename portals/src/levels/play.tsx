// Play (M6): the level as it stands on the page, walked in the real game: the game's own Scene (hands, portals, the
// throw, Q, the door loop, the triggers) mounted in the page's canvas in place of the editor's room and tools, from the
// level's start, the opening skipped. Esc lets go of the cursor; Esc again (or "Back to editing") and you're editing
// again, everything as you left it: the level, the selection, the camera view. The game reads the page's working copy
// (levelLive.ts's LIVE.level, set on every edit; ours/levelStory.ts its spots, door loop and triggers).
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { useThree } from "@react-three/fiber";
import day from "../29-portal/index";
import { skipIntro } from "../ours/intro";
import { handsCtl, storyCtl } from "../ours/handsRig";
import { applyLink, applySpots, disarmTriggers, said } from "../ours/levelStory";
import { doorLoop } from "../ours/doorLoop";
import type { LevelFile } from "../ours/level";
import * as L from "./store";
import { setTool, subscribeTools, T, toolsEmit, toolsVersion } from "./tools";
import { runEnd } from "./hooks";

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
export const usePlaying = () => useSyncExternalStore(subscribeTools, () => T.playing);
const P = { power: false, lockedOnce: false, live: false };
// While playing, the game's own pixel budget (main.tsx: about 2.2 million pixels drawn, whatever the screen's DPR).
export const playDpr = () => Math.max(0.75, Math.round(Math.sqrt(2.2e6 / Math.max(1, innerWidth * innerHeight)) * 20) / 20);

const canvas = () => document.querySelector(".lv-3d canvas") as HTMLCanvasElement | null;
const lock = () => {
  try {
    (canvas()?.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => undefined);
  } catch {
    /* dragging looks round */
  }
};

// Press Play: from the level's start, the opening skipped (ours/intro.ts), the lure where the level puts it. `power`:
// the power already yours (no lure to find).
export function startPlay(power = false) {
  if (T.playing) return;
  runEnd.power = power; // (the recorded run says so: hooks.ts)
  L.syncRoom(); // (the game's room is the page's working copy, every box as the level says)
  applySpots(L.S.level);
  applyLink(L.S.level);
  disarmTriggers();
  skipIntro();
  handsCtl.discovered = false; // (the finding plays again each time)
  P.power = power;
  P.live = false;
  if (L.S.sel.length) L.select(null);
  setTool({ playing: true, playN: T.playN + 1, pick: null, placing: false });
  L.S.message = "";
  lock();
}
// The view menu set to each of `ids` in turn, a frame apart (in one go React would see no change).
export function setView(sel: HTMLSelectElement, ids: string[]) {
  const [v, ...rest] = ids;
  if (v === undefined) return;
  sel.value = v;
  sel.dispatchEvent(new Event("change", { bubbles: true }));
  if (rest.length) requestAnimationFrame(() => setView(sel, rest));
}
// Back to editing: the room the editor draws is built again from the level (the game moved the slab's box, and
// drew its own room).
export function stopPlay() {
  if (!T.playing) return;
  if (document.pointerLockElement) document.exitPointerLock();
  setTool({ playing: false });
  disarmTriggers();
  L.syncRoom();
  L.S.built = clone(L.S.level) as LevelFile;
  L.S.building = true;
  L.S.buildN++;
  L.emit();
  // the camera back on the view you were on (the game had it): the view menu set again (index.tsx)
  window.setTimeout(() => {
    const sel = document.querySelector(".lv-views select") as HTMLSelectElement | null;
    if (!sel) return;
    const id = sel.value;
    const other = [...sel.options].map((o) => o.value).find((v) => v !== id);
    if (other) setView(sel, [other, id]);
  }, 0);
}

// In the canvas while playing: the game.
export function PlayInCanvas() {
  const n = useSyncExternalStore(subscribeTools, () => T.playN);
  return (
    <Suspense fallback={<Building />}>
      <day.Scene key={n} />
      <AfterMount power={P.power} />
    </Suspense>
  );
}
// (while the game's room is built: Play's overlay says so)
function Building() {
  useEffect(() => {
    P.live = false;
    toolsEmit();
  }, []);
  return null;
}
function AfterMount({ power }: { power: boolean }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    P.live = true;
    (window as unknown as { __levelsPlayLive: boolean }).__levelsPlayLive = true;
    toolsEmit();
    return () => {
      P.live = false;
      (window as unknown as { __levelsPlayLive: boolean }).__levelsPlayLive = false;
    };
  }, []);
  useEffect(() => {
    if (!power) return;
    const t = window.setTimeout(() => storyCtl.skip(), 300);
    return () => window.clearTimeout(t);
  }, [power]);
  useEffect(() => void gl.domElement.focus?.(), [gl]);
  return null;
}

// Over the 3D view while playing: the crosshair, the way back, what a trigger just said.
export function PlayUi() {
  const playing = usePlaying();
  const [locked, setLocked] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => {
    document.querySelector(".lv-app")?.classList.toggle("lv-playing", playing);
    if (!playing) return;
    const change = () => {
      const on = document.pointerLockElement === canvas();
      if (on) P.lockedOnce = true;
      setLocked(on);
    };
    change();
    document.addEventListener("pointerlockchange", change);
    // Esc with the cursor free: back to editing (with it captured, the browser's Esc lets it go first)
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.pointerLockElement) {
        e.preventDefault();
        e.stopImmediatePropagation();
        stopPlay();
      }
    };
    window.addEventListener("keydown", key, true);
    const t = window.setInterval(() => tick((k) => k + 1), 250);
    return () => {
      document.querySelector(".lv-app")?.classList.remove("lv-playing");
      document.removeEventListener("pointerlockchange", change);
      window.removeEventListener("keydown", key, true);
      window.clearInterval(t);
    };
  }, [playing]);
  if (!playing) return null;
  const recent = said.last && performance.now() - said.at < 4000;
  return (
    <div className="lv-play-ui">
      {!P.live && (
        <div className="lv-play-wait">
          <b>Building the room to play</b>
          <span>the level as it stands, in the game (on a slow machine this takes a while) · Esc goes back</span>
        </div>
      )}
      {locked && P.live && <div className="lv-play-cross" />}
      {recent && <div className="lv-play-say">{said.last}</div>}
      {!locked && (
        <div className="lv-play-msg" style={{ pointerEvents: "auto" }}>
          <b>Playing the level</b> · click the view to look round · WASD walk · Q a portal · click throws ·{" "}
          <span className="lv-kbd">Esc</span> back to editing{" "}
          <button onClick={stopPlay} style={{ marginLeft: 8 }}>Back to editing</button>
        </div>
      )}
      <div className="lv-play-state lv-dim" aria-live="polite">
        {storyCtl.phase()} · door {doorLoop.phase}
      </div>
    </div>
  );
}

// The bar's Play button: Play from the start; ⇧-click with the power already yours.
export function PlayButton() {
  const playing = usePlaying();
  useSyncExternalStore(subscribeTools, toolsVersion);
  return (
    <button
      className={playing ? "lv-on" : ""}
      aria-pressed={playing}
      onClick={(e) => (playing ? stopPlay() : startPlay(e.shiftKey))}
      title={playing ? "Back to editing (Esc)" : "Walk the level in the game: from its start, the opening skipped (⇧-click: with the power already yours). Esc comes back."}
    >
      {playing ? "Stop" : "Play"}
    </button>
  );
}
