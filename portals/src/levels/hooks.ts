// Hook points on the Levels page for parts built apart from it (LEVELS.md "Hook points"): the solver, the recorded runs
// and the Ready gate hang here without editing the page's layout. Three of them:
//   - a panel slot: `addPanel({ id, label, render })` puts a collapsible panel in the right-hand column, under the
//     review (rendered by index.tsx's <HookPanels />, in the order added; React, so it can use the page's store);
//   - Play's recorded path: every Play on the page (Play, ⇧Play, Play from here) is recorded as the feet's path, a point
//     every 0.1 s, with how it ended; `onPlayEnded(f)` hears each finished run, `lastRun()` is the last one;
//   - the level's stage: `stageOf()` and `setStage(s)` (an edit of the level file's `stage`, undone and exported like
//     any other; levels/index.json carries it too, written by tools/addLevel.ts and the release).
// No renderer here; the page's React is only in the panel's render.
import type { ReactNode } from "react";
import type { V3 } from "../ours/level";
import { STAGES, stageFor, type LevelStage } from "../ours/levels";
import * as L from "./store";
import { subscribeTools, T } from "./tools";

// ---- the panel slot
// `open`: whether it starts open (default closed, so the column stays readable: the inspector and what you open); a
// function is asked each time until you open or close the panel yourself, which is remembered (this browser).
export type HookPanel = { id: string; label: string; render: () => ReactNode; open?: boolean | (() => boolean) };
export const panels: HookPanel[] = [];
const subs = new Set<() => void>();
let ver = 0;
export const panelsVersion = () => ver;
export const subscribePanels = (f: () => void) => (subs.add(f), () => subs.delete(f));
const bump = () => {
  ver++;
  for (const f of subs) f();
};
export function addPanel(p: HookPanel) {
  const i = panels.findIndex((x) => x.id === p.id);
  if (i >= 0) panels[i] = p;
  else panels.push(p);
  bump();
}
const OPEN_KEY = "portals-levels-panels";
const chosen: Record<string, boolean> = (() => {
  try {
    const o = JSON.parse((typeof localStorage !== "undefined" && localStorage.getItem(OPEN_KEY)) || "{}");
    return o && typeof o === "object" ? o : {};
  } catch {
    return {};
  }
})();
export function panelOpen(p: HookPanel): boolean {
  if (typeof chosen[p.id] === "boolean") return chosen[p.id];
  return typeof p.open === "function" ? p.open() : (p.open ?? false);
}
// `keep` false: opened for the moment (the guide), not remembered as your choice
export function setPanelOpen(id: string, on: boolean, keep = true) {
  if (keep) {
    chosen[id] = on;
    delete shown[id];
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify(chosen));
    } catch {
      /* not kept */
    }
  } else shown[id] = on;
  bump();
}
const shown: Record<string, boolean> = {};
export const panelShown = (p: HookPanel) => shown[p.id] ?? panelOpen(p);

// ---- Play's recorded path
export type PlayRun = {
  level: string;
  rev: string; // the level's rev when it was played
  from: V3; // where it started (the level's start, or the cursor for Play from here)
  path: V3[]; // the feet, every 0.1 s
  t: number; // seconds played
  ended: "stopped" | "fell"; // Esc / Back to editing, or a fall (Play from here drops back to editing)
  power: boolean; // started with the power already yours
};
let run: (PlayRun & { at: number }) | null = null;
let last: PlayRun | null = null;
let timer = 0;
const heard = new Set<(r: PlayRun) => void>();
export const lastRun = () => last;
export const onPlayEnded = (f: (r: PlayRun) => void) => (heard.add(f), () => heard.delete(f));
const feet = (): V3 | null => {
  const s = (window as unknown as { __portalState?: { state?: { feet?: { x: number; y: number; z: number } } } }).__portalState?.state?.feet;
  return s ? [+s.x.toFixed(3), +s.y.toFixed(3), +s.z.toFixed(3)] : null;
};
// (play.tsx and studio.tsx say how a run ends; a stop without a word was a plain stop)
export const runEnd = { why: "stopped" as PlayRun["ended"], power: false };
let wasPlaying = false;
subscribeTools(() => {
  if (T.playing && !wasPlaying) {
    run = { level: L.S.level.id, rev: L.rev(), from: [...L.S.cursor] as V3, path: [], t: 0, ended: "stopped", power: runEnd.power, at: performance.now() };
    runEnd.why = "stopped";
    window.clearInterval(timer);
    timer = window.setInterval(() => {
      const f = feet();
      if (run && f && (window as unknown as { __levelsPlayLive?: boolean }).__levelsPlayLive) {
        if (!run.path.length) run.from = f;
        run.path.push(f);
      }
    }, 100);
  } else if (!T.playing && wasPlaying && run) {
    window.clearInterval(timer);
    const { at, ...r } = run;
    r.t = +((performance.now() - at) / 1000).toFixed(1);
    r.ended = runEnd.why;
    last = r;
    run = null;
    runEnd.power = false;
    for (const f of heard) f(r);
  }
  wasPlaying = T.playing;
});

// ---- the level's stage
export const stageOf = (): LevelStage | string => stageFor(L.S.level);
// (the Ready gate, checksUi.tsx, may refuse a stage: it says why, and the stage stays)
let stageGate: ((s: LevelStage) => string | null) | null = null;
export const setStageGate = (f: (s: LevelStage) => string | null) => void (stageGate = f);
export function setStage(s: LevelStage): string | null {
  if (!STAGES.includes(s)) return null;
  const why = stageGate?.(s) ?? null;
  if (why) {
    L.S.message = why;
    L.emit();
    return why;
  }
  L.edit((l) => void (l.stage = s));
  return null;
}
