// The solver, the recorded runs and the stage on the Levels page (LEVELS.md "Checks, stages and the gate"), hung on the
// page's hook points (hooks.ts): two panels in the right-hand column (the solver; checks and stage), the solver's
// overlays and route on the plan, and the "not played yet" banner over the Look view. Mounted by one line each in
// extras.tsx. The solving runs in a Web Worker (solver.worker.ts, built beside levels.js) a moment after every change.
//
// Recording: every Play is recorded from the game's own state (window.__portalState, each frame) and its events
// (portal:thrown, portal:through, portal:closed): the start, the feet's path with how it moved (ran, jumped, in the
// air, through a portal), each portal shot. A run that gets through the exit can be saved with "Save as check": it
// goes into the level's `checks` against its play revision, the level reaches Played, and from then on the worker,
// tools/solve and the node tests replay it.
import "./checks.css";
import { useSyncExternalStore } from "react";
import { STAGES, stageFor, type LevelStage } from "../ours/levels";
import { partnerOf } from "../29-portal/portal";
import { EYE, JUMP } from "../29-portal/movement";
import type { LevelFile } from "../ours/level";
import * as L from "./store";
import { subscribeTools, T } from "./tools";
import { addPanel, setStage, setStageGate } from "./hooks";
import { R as Rv } from "./proposals";
import { AIR, checksOf, exitDoorOf, JUMPED, pastDoor, playRev, RAN, THROUGH, type CheckResult, type CheckRun, type LevelCheck, type RunShot } from "./checks";
import { isPlayed, readyProblem, stageIndex, stageProblem } from "./gate";
import type { SolveResult } from "./solver";
import type { SolverReply } from "./solver.worker";
import type { IntentResult } from "./intent";

type V3 = [number, number, number];
const r3 = (v: number) => Math.round(v * 1000) / 1000;

// ---- the state the parts share
const C = {
  running: false,
  result: null as SolveResult | null,
  checks: null as CheckResult[] | null,
  rev: "",
  error: "",
  ms: 0,
  overlay: true,
  route: true,
  run: null as Recorded | null,
  note: "",
  // (Studio M7: the plan's intent checks on the same solve; planUi.tsx shows them)
  intent: null as IntentResult[] | null
};
const subs = new Set<() => void>();
let ver = 0;
const emit = () => {
  ver++;
  for (const f of subs) f();
};
const useC = () => (useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => ver), C);
// (Studio M7: the solver's state for the plan panel, planUi.tsx)
export { C as solverState, useC as useSolver };
const useLevel = () => (useSyncExternalStore(L.subscribe, L.version), L.S.level);

// ---- the worker: the level a moment after it last changed (only what play depends on, and the checks)
let worker: Worker | null = null;
let sent = 0;
let lastKey = "";
let timer = 0;
function startWorker() {
  if (worker || typeof Worker === "undefined") return;
  try {
    // (beside levels.js, with its version: a new page gets the worker built with it)
    worker = new Worker(new URL("solver.worker.js" + new URL(import.meta.url).search, import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<SolverReply>) => {
      if (e.data.id !== sent) return;
      C.running = false;
      C.result = e.data.result;
      C.checks = e.data.checks;
      C.intent = e.data.intent ?? null;
      C.rev = e.data.rev;
      C.error = e.data.error ?? "";
      C.ms = e.data.ms;
      emit();
    };
    worker.onerror = (e) => {
      C.running = false;
      C.error = "The solver stopped: " + (e.message || "error");
      emit();
    };
  } catch (e) {
    C.error = "No solver here (no Web Worker): " + String(e);
  }
}
function solveSoon(now = false) {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    const l = L.S.level;
    let key = "";
    try {
      key = playRev(l) + JSON.stringify(checksOf(l)) + JSON.stringify(exitDoorOf(l)) + JSON.stringify(l.plan?.intent ?? null);
    } catch {
      key = String(Math.random());
    }
    if (key === lastKey && !now) return;
    lastKey = key;
    startWorker();
    if (!worker) return emit();
    C.running = true;
    worker.postMessage({ id: ++sent, level: JSON.parse(JSON.stringify(l)) as LevelFile });
    emit();
  }, now ? 0 : 600);
}
L.subscribe(() => {
  if (!T.playing) solveSoon();
});

// ---- the gate on the stage select (hooks.ts setStage asks it)
const facts = () => ({ exitFound: C.result && C.rev === playRev(L.S.level) ? C.result.exit.reachable : null, results: C.rev === playRev(L.S.level) ? C.checks : null });
setStageGate((s) => stageProblem(L.S.level, s, facts()));

// ---- recording Play
type Recorded = { level: string; rev: string; start: { feet: V3; yaw: number }; path: number[]; shots: RunShot[]; through: { t: number; index: number }[]; gone: { t: number; index: number }[]; cleared: boolean; secs: number; done: boolean };
type GameState = { state: { feet: { x: number; y: number; z: number }; vel: { y: number }; grounded: boolean; yaw: number; keys: Set<string> }; portals: { index: number; state: string; pos: { x: number; y: number; z: number }; goal?: { pos: { x: number; y: number; z: number }; size: number } | null }[] };
const game = () => (window as unknown as { __portalState?: GameState }).__portalState;
const live = () => !!(window as unknown as { __levelsPlayLive?: boolean }).__levelsPlayLive;
let rec: Recorded | null = null;
let t0 = 0, lastT = -1, raf = 0;
let prev: { t: number; x: number; y: number; z: number; grounded: boolean } | null = null;
const now = () => (performance.now() - t0) / 1000;
function sample(t: number, x: number, y: number, z: number, f: number) {
  if (!rec) return;
  rec.path.push(r3(t), r3(x), r3(y), r3(z), f);
  lastT = t;
}
function flagsNow(g: GameState) {
  const s = g.state;
  return (s.keys.has("ShiftLeft") || s.keys.has("ShiftRight") ? RAN : 0) | (s.grounded ? 0 : AIR);
}
function frame() {
  raf = requestAnimationFrame(frame);
  const g = game();
  if (!rec || rec.done || !g || !live()) return;
  const s = g.state, t = now();
  if (!rec.path.length) {
    rec.start = { feet: [r3(s.feet.x), r3(s.feet.y), r3(s.feet.z)], yaw: r3(s.yaw) };
    sample(0, s.feet.x, s.feet.y, s.feet.z, 0);
    t0 = performance.now();
    prev = { t: 0, x: s.feet.x, y: s.feet.y, z: s.feet.z, grounded: s.grounded };
    return;
  }
  // a jump: the frame before it left the ground is where it was pressed
  if (prev && prev.grounded && !s.grounded && s.vel.y > JUMP * 0.5) sample(prev.t, prev.x, prev.y, prev.z, JUMPED | flagsNow(g));
  else if (t - lastT >= 0.15) sample(t, s.feet.x, s.feet.y, s.feet.z, flagsNow(g));
  prev = { t, x: s.feet.x, y: s.feet.y, z: s.feet.z, grounded: s.grounded };
  const door = exitDoorOf(L.S.level);
  if (door && pastDoor(door, s.feet.x, s.feet.y, s.feet.z)) {
    sample(t, s.feet.x, s.feet.y, s.feet.z, flagsNow(g));
    rec.cleared = true;
    rec.done = true;
    rec.secs = r3(t);
    C.run = rec;
    emit();
  }
}
const onThrown = (e: Event) => {
  const g = game(), i = (e as CustomEvent<{ index: number }>).detail?.index;
  if (!rec || rec.done || !g || !live() || i === undefined) return;
  const p = g.portals[i], goal = p?.goal;
  if (!goal) return;
  const s = g.state, t = now();
  sample(t, s.feet.x, s.feet.y, s.feet.z, flagsNow(g));
  const pos: V3 = [r3(goal.pos.x), r3(goal.pos.y), r3(goal.pos.z)];
  rec.shots.push({ t: r3(t), index: i, eye: [r3(s.feet.x), r3(s.feet.y + EYE), r3(s.feet.z)], at: pos, size: r3(goal.size), pos });
};
const onThrough = () => {
  const g = game();
  if (!rec || rec.done || !g || !live()) return;
  const s = g.state, t = now();
  // which one was gone into: the partner of the one the body is coming out of (the nearest open portal)
  const mid = { x: s.feet.x, y: s.feet.y + 0.875, z: s.feet.z };
  let best = -1, bd = Infinity;
  for (const p of g.portals) {
    if (p.state !== "locked") continue;
    const d = Math.hypot(p.pos.x - mid.x, p.pos.y - mid.y, p.pos.z - mid.z);
    if (d < bd) (bd = d), (best = p.index);
  }
  if (best < 0) return;
  rec.through.push({ t: r3(t - 0.001), index: partnerOf(best) });
  sample(t, s.feet.x, s.feet.y, s.feet.z, THROUGH | flagsNow(g));
};
const onClosed = (e: Event) => {
  const i = (e as CustomEvent<{ index: number }>).detail?.index;
  if (!rec || rec.done || !live() || i === undefined) return;
  rec.gone.push({ t: r3(now()), index: i });
};
let wasPlaying = false;
subscribeTools(() => {
  if (T.playing && !wasPlaying) {
    rec = { level: L.S.level.id, rev: playRev(L.S.level), start: { feet: [0, 0, 0], yaw: 0 }, path: [], shots: [], through: [], gone: [], cleared: false, secs: 0, done: false };
    t0 = performance.now();
    lastT = -1;
    prev = null;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
    window.addEventListener("portal:thrown", onThrown);
    window.addEventListener("portal:through", onThrough);
    window.addEventListener("portal:closed", onClosed);
  } else if (!T.playing && wasPlaying) {
    cancelAnimationFrame(raf);
    window.removeEventListener("portal:thrown", onThrown);
    window.removeEventListener("portal:through", onThrough);
    window.removeEventListener("portal:closed", onClosed);
    if (rec && rec.path.length) {
      if (!rec.done) rec.secs = r3(now());
      rec.done = true;
      C.run = rec;
      C.note = "";
    }
    rec = null;
    emit();
    solveSoon(true);
  }
  wasPlaying = T.playing;
});

// Save the last run as a check (only a run that got through the exit, on the level as it stands).
export function saveRun(name?: string): string | null {
  const r = C.run;
  if (!r) return "Play first: the run is recorded as you play";
  if (!r.cleared) return "This run didn't get through the exit";
  if (r.level !== L.S.level.id || r.rev !== playRev(L.S.level)) return "The level changed since this run: play it again";
  const st = L.S.level.room.start.feet;
  if (Math.hypot(r.start.feet[0] - st[0], r.start.feet[2] - st[2]) > 1.5) return "Only a run from the level's start (Play, not Play from here)";
  const n = checksOf(L.S.level).filter((c) => c.by === "play").length + 1;
  const c: CheckRun = {
    id: `run-${Date.now().toString(36)}`,
    kind: "run",
    name: name ?? `Played to the exit (${n})`,
    rev: r.rev,
    by: "play",
    made: new Date().toISOString().slice(0, 10),
    start: r.start,
    path: r.path,
    shots: r.shots,
    ...(r.through.length ? { through: r.through } : {}),
    ...(r.gone.length ? { gone: r.gone } : {}),
    goal: "exit",
    secs: r.secs
  };
  L.edit((l) => {
    const x = l as LevelFile & { checks?: LevelCheck[] };
    x.checks = [...(x.checks ?? []), c];
    if (stageIndex(stageFor(l)) < stageIndex("Played")) l.stage = "Played"; // (a level past it, by its file or its index line, stays)
  });
  C.run = null;
  C.note = `Saved "${c.name}": the level is played on this revision`;
  emit();
  return null;
}
export function removeCheck(id: string) {
  L.edit((l) => {
    const x = l as LevelFile & { checks?: LevelCheck[] };
    x.checks = (x.checks ?? []).filter((c) => c.id !== id);
    if (!x.checks.length) delete x.checks;
  });
}
// (scripts and tests: the state, solve now, save the run)
Object.assign(window as unknown as Record<string, unknown>, { __levelsSolver: { C, solveSoon, saveRun, removeCheck } });

// ---- the panels
function SolverPanel() {
  const c = useC();
  const level = useLevel();
  const r = c.result;
  const stale = r && c.rev !== playRev(level);
  return (
    <div className="lv-solver">
      <p className="lv-solver-head">
        {c.running ? <span className="lv-dim">Solving…</span> : c.error ? <span className="lv-bad">{c.error}</span> : !r ? <span className="lv-dim">Not solved yet</span> : null}
        {r && !c.running && <span className="lv-dim">{(r.ms / 1000).toFixed(1)} s · {r.stats.regions} places · {r.stats.spots} portal spots</span>}
        <span className="lv-spacer" />
        <button className="lv-small" onClick={() => solveSoon(true)} disabled={c.running} title="Solve the level as it is now">Solve</button>
      </p>
      {r && (
        <>
          <p className={r.exit.reachable ? "lv-good" : "lv-bad"}>
            {!r.exit.found ? "No exit: the level names no way out, or there is no floor just through it" : r.exit.reachable ? `Exit reachable: ${r.exit.pairs === 0 ? "without a portal" : `${r.exit.pairs} portal pair${r.exit.pairs === 1 ? "" : "s"} (${r.exit.shots} shots) at fewest`}` : "Exit not reachable from the start"}
            {stale && <span className="lv-dim"> (before the last change)</span>}
          </p>
          {r.exit.zeroPortal && <p className="lv-warn">The exit can be reached without a portal.</p>}
          <p>
            <i className="lv-swatch lv-swatch-bad" /> unreachable: {r.regions.unreachable.length ? `${r.regions.unreachable.length} place(s), ${r.unreachable.length / 3} cells` : "none"}
          </p>
          {r.regions.unreachable.slice(0, 6).map((x) => <p key={"u" + x.id} className="lv-solver-reg lv-mono">{x.piece} · {x.cells} cells · {x.at.join(", ")}</p>)}
          <p>
            <i className="lv-swatch lv-swatch-soft" /> soft-locks: {r.regions.softlock.length ? `${r.regions.softlock.length} place(s), ${r.softlock.length / 3} cells (reached, but no way on to the exit)` : "none"}
          </p>
          {r.regions.softlock.slice(0, 6).map((x) => <p key={"s" + x.id} className="lv-solver-reg lv-mono">{x.piece} · {x.cells} cells · {x.at.join(", ")}</p>)}
          {r.warnings.filter((w) => !/without a portal/.test(w)).map((w, i) => <p key={"w" + i} className="lv-warn">{w}</p>)}
          <p className="lv-solver-opts">
            <label className="lv-inl"><input type="checkbox" checked={c.overlay} onChange={(e) => ((C.overlay = e.target.checked), emit())} /> show on the plan</label>
            <label className="lv-inl"><input type="checkbox" checked={c.route} onChange={(e) => ((C.route = e.target.checked), emit())} /> the route</label>
          </p>
          <p className="lv-dim">{r.moves.length} portal moves found from the places you reach; tools/solve lists them.</p>
        </>
      )}
    </div>
  );
}

function ChecksPanel() {
  const c = useC();
  const level = useLevel();
  const rev = playRev(level);
  const list = checksOf(level);
  const res = new Map((c.rev === rev ? c.checks ?? [] : []).map((x) => [x.id, x]));
  const stage = stageFor(level) as LevelStage;
  const played = isPlayed(level);
  const ready = readyProblem(level, facts());
  const run = c.run;
  const st = level.room.start.feet;
  const runOk = !!run && run.cleared && run.level === level.id && run.rev === rev && Math.hypot(run.start.feet[0] - st[0], run.start.feet[2] - st[2]) <= 1.5;
  return (
    <div className="lv-checks">
      <label className="lv-field">
        <span>stage</span>
        <select value={stage} onChange={(e) => ((C.note = setStage(e.target.value as LevelStage) ?? ""), emit())} aria-label="The level's stage">
          {STAGES.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </label>
      <p className={played ? "lv-good" : "lv-dim"}>{played ? "Played: a run to the exit is recorded on this revision" : "Not played on this revision: play it to the exit, then Save as check"}</p>
      <p className={ready ? "lv-dim" : "lv-good"}>{ready ? `Ready: not yet (${ready.replace(/^Ready /, "")})` : "Ready: allowed (the solver finds the exit; a recorded run passes)"}</p>
      <p className="lv-checks-run">
        {run ? (
          <span>
            Last Play: {run.cleared ? `through the exit in ${run.secs.toFixed(0)} s` : `ended after ${run.secs.toFixed(0)} s, not through the exit`}, {run.shots.length} shot{run.shots.length === 1 ? "" : "s"}
          </span>
        ) : (
          <span className="lv-dim">No Play yet in this visit. Each Play is kept here for the moment; one from the start through the exit can be saved as a check.</span>
        )}
        <span className="lv-spacer" />
        <button className="lv-small lv-primary" disabled={!runOk} onClick={() => saveRun()} title={runOk ? "Add this run to the level's checks (replayed on every change)" : "Only a run from the start through the exit, on the level as it stands"}>Save as check</button>
      </p>
      {c.note && <p className="lv-dim">{c.note}</p>}
      {list.length > 0 && (
        <div className="lv-checks-list">
          {list.map((k) => {
            const x = res.get(k.id);
            const current = k.rev === rev;
            return (
              <p key={k.id} className="lv-checks-item" title={x?.detail ?? ""}>
                <i className={"lv-dot " + (!x ? "" : x.ok ? "lv-dot-ok" : "lv-dot-bad")} /> {k.name}
                <span className="lv-dim"> · {k.by === "play" ? "recorded" : "agent"}{current ? "" : " · older revision"}</span>
                <span className="lv-spacer" />
                <button className="lv-small" onClick={() => removeCheck(k.id)} aria-label={`Remove the check ${k.name}`}>×</button>
              </p>
            );
          })}
        </div>
      )}
    </div>
  );
}
addPanel({ id: "solver", label: "Solver", render: () => <SolverPanel />, open: () => Rv.role === "build" });
addPanel({ id: "checks", label: "Checks and stage", render: () => <ChecksPanel /> });

// ---- on the plan: unreachable (red) and soft-lock (amber) cells, the route
const cellsPath = (flat: number[], g: number) => {
  let d = "";
  for (let i = 0; i < flat.length; i += 3) d += `M${(flat[i] - g / 2).toFixed(2)},${(flat[i + 1] - g / 2).toFixed(2)}h${g}v${g}h${-g}z`;
  return d;
};
export function SolverPlan() {
  const c = useC();
  useLevel();
  const r = c.result;
  if (!r || T.playing) return null;
  const g = r.cell;
  return (
    <g className="lv-solver-plan" pointerEvents="none">
      {c.overlay && r.unreachable.length > 0 && <path className="lv-solver-unreach" d={cellsPath(r.unreachable, g)} />}
      {c.overlay && r.softlock.length > 0 && <path className="lv-solver-soft" d={cellsPath(r.softlock, g)} />}
      {c.route &&
        r.route.map((leg, i) =>
          leg.kind === "walk" ? (
            <polyline key={i} className="lv-solver-walk" points={leg.path.map((p) => `${p[0]},${p[2]}`).join(" ")} />
          ) : leg.kind === "portal" ? (
            <g key={i}>
              <line className="lv-solver-aim" x1={leg.eye[0]} y1={leg.eye[2]} x2={leg.exit.pos[0]} y2={leg.exit.pos[2]} />
              <polyline className="lv-solver-fling" points={leg.path.map((p) => `${p[0]},${p[2]}`).join(" ")} />
              <circle className="lv-solver-in" cx={leg.enter.pos[0]} cy={leg.enter.pos[2]} r={0.35} />
              <circle className="lv-solver-out" cx={leg.exit.pos[0]} cy={leg.exit.pos[2]} r={0.35} />
            </g>
          ) : (
            <line key={i} className="lv-solver-jump" x1={leg.from[0]} y1={leg.from[2]} x2={leg.to[0]} y2={leg.to[2]} />
          )
        )}
    </g>
  );
}

// ---- over the Look view: the blockout isn't played yet
export function NotPlayedBanner() {
  const level = useLevel();
  useSyncExternalStore(subscribeTools, () => T.playing);
  if (T.playing || L.S.mode !== "look" || isPlayed(level)) return null;
  // (a level past Played by its stage, as the shipped cistern is: only that no run is recorded on this revision yet)
  const past = stageIndex(stageFor(level)) >= stageIndex("Played");
  return (
    <div className={"lv-notplayed" + (past ? " lv-notplayed-soft" : "")} role="status">
      {past ? "No run recorded in Play on this revision yet: play it to the exit and Save as check when you can." : "Blockout not played yet: play it through to the exit and Save as check before the look goes on it."}
    </div>
  );
}
