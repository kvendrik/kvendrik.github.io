// A level's plan and its intent checks (Studio M7, LEVELS.md "The plan and intent checks"), and what an agent's
// whole-level proposal carries besides the level: the recorded route (the solver's shortest route replayed in the
// game's walking, so it is a real check) and the shortcuts (the portal moves the solver found off that route).
//
// Intent checks say what the level means to ask of the player, in words the owner reads and numbers the solver checks:
//   pairs       the exit's fewest portal pairs is within min..max ("the exit needs at least one pair")
//   portalOnly  the place at `at` is reached, and not without a portal (a second solve with every face refusing one)
//   reach       the place at `at` is reached (expect true) or never (expect false)
//   noSoftlock  nowhere the player can get to and then not on to the exit
//   route       the shortest route goes into a portal by `by` (walk, run, step, fall, jump: "the ledge only by fling")
//
// Pure: no DOM, no React, no renderer. The solver's worker, tools/proposeLevel.ts and test/intent.ts use it.
import { LEVEL_SPECIALS, type Room } from "../29-portal/world";
import { roomFromLevel, type IntentCheck, type LevelFile, type LevelPlan, type V3 } from "../ours/level";
import { solve, type PortalMove, type SolveResult } from "./solver";
import { AIR, exitDoorOf, JUMPED, RAN, replay, THROUGH, type CheckResult, type CheckRun, type RunShot } from "./checks";
import { EYE, RUN, WALK } from "./simBody";

export type IntentResult = { id: string; text: string; kind: string; ok: boolean; detail: string };
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

export const planOf = (l: LevelFile): LevelPlan | null => l.plan ?? null;
export const intentOf = (l: LevelFile): IntentCheck[] => l.plan?.intent ?? [];

// ---- what the solver must be asked for the checks: the places they name (its probes)
export const intentProbes = (l: LevelFile) => intentOf(l).filter((c) => c.at).map((c) => ({ name: `intent:${c.id}`, at: c.at as V3 }));

// Is the place reached in this result? It has a cell (the probe found one), and it is not among the unreachable cells.
function reachedAt(r: SolveResult, id: string, at: V3): "yes" | "no" | "none" {
  const pr = r.probes.find((p) => p.name === `intent:${id}`);
  if (!pr || pr.region === null) return "none";
  const u = r.unreachable, tol = r.cell * 0.75;
  for (let i = 0; i < u.length; i += 3) if (Math.abs(u[i] - at[0]) <= tol && Math.abs(u[i + 1] - at[2]) <= tol && Math.abs(u[i + 2] - at[1]) < 0.4) return "no";
  return "yes";
}

// The level with every face refusing a portal: where the player gets without one.
export function withoutPortals(l: LevelFile): LevelFile {
  const c = clone(l);
  for (const p of c.pieces) {
    (p as { refuse?: boolean }).refuse = true;
    delete (p as { faces?: unknown }).faces;
  }
  return c;
}

// The intent checks against a solve of the level (`r`, with intentProbes asked); portalOnly solves it once more with
// no portal anywhere (only when a check needs it).
export function evalIntent(level: LevelFile, room: Room, r: SolveResult, opts: { cell?: number } = {}): IntentResult[] {
  const list = intentOf(level);
  let bare: SolveResult | null = null;
  const noPortals = () => {
    if (bare) return bare;
    const l2 = withoutPortals(level);
    bare = solve({ level: l2, room: roomFromLevel(l2, LEVEL_SPECIALS), cell: opts.cell ?? r.cell, probes: intentProbes(level) });
    return bare;
  };
  return list.map((c) => {
    const out = (ok: boolean, detail: string): IntentResult => ({ id: c.id, text: c.text, kind: c.kind, ok, detail });
    const e = r.exit;
    switch (c.kind) {
      case "pairs": {
        if (!e.reachable || e.pairs === null) return out(false, "the exit can't be reached");
        const lo = c.min ?? 0, hi = c.max ?? Infinity;
        const ok = e.pairs >= lo && e.pairs <= hi;
        return out(ok, `the exit takes ${e.pairs} pair${e.pairs === 1 ? "" : "s"} at fewest (${c.min !== undefined ? `at least ${c.min}` : ""}${c.min !== undefined && c.max !== undefined ? ", " : ""}${c.max !== undefined ? `at most ${c.max}` : ""} wanted)`);
      }
      case "reach": {
        const want = c.expect !== false;
        const got = reachedAt(r, c.id, c.at!);
        if (got === "none") return out(false, `nowhere to stand at ${c.at!.join(", ")}`);
        return out((got === "yes") === want, got === "yes" ? "reached" : "never reached");
      }
      case "portalOnly": {
        const got = reachedAt(r, c.id, c.at!);
        if (got === "none") return out(false, `nowhere to stand at ${c.at!.join(", ")}`);
        if (got === "no") return out(false, "never reached, even with portals");
        const b = reachedAt(noPortals(), c.id, c.at!);
        return out(b !== "yes", b === "yes" ? "reached without a portal too (walking, jumping or dropping)" : "reached, and only through a portal");
      }
      case "noSoftlock": {
        const n = r.regions.softlock.length;
        return out(n === 0, n ? `${n} place${n === 1 ? "" : "s"} you can get to and not on from: ${r.regions.softlock.slice(0, 3).map((x) => `${x.piece} (top ${x.y} m)`).join(", ")}` : "no soft-locks");
      }
      case "route": {
        const by = c.by ?? "";
        const legs = r.route.filter((g) => g.kind === "portal") as Extract<SolveResult["route"][number], { kind: "portal" }>[];
        const hit = legs.find((g) => g.enter.by.includes(by));
        if (!e.reachable) return out(false, "the exit can't be reached");
        return out(!!hit, hit ? `the shortest route goes in by "${hit.enter.by}"` : `the shortest route goes in by ${legs.map((g) => `"${g.enter.by}"`).join(", ") || "no portal"}`);
      }
    }
    return out(false, `unknown kind "${String((c as { kind?: unknown }).kind)}"`);
  });
}

// ---- the recorded route: the solver's shortest route as a run (checks.ts), so it can be replayed like a played one.
// Walks at walking speed, jumps run up and pressed at the take-off point, each portal move two shots (the exit portal
// from where the solver saw it, the way in from in front of it) and then into the way in, out, and on to where it lands.
type Leg = SolveResult["route"][number];
export function routeRun(level: LevelFile, r: SolveResult, o: { run?: boolean; id?: string; name?: string } = {}): CheckRun | null {
  const door = exitDoorOf(level);
  if (!r.exit.reachable || !door) return null;
  const path: number[] = [];
  const shots: RunShot[] = [];
  const through: { t: number; index: number }[] = [];
  const start = level.room.start.feet as V3;
  let t = 0;
  let at: V3 = start;
  const put = (p: V3, f: number, speed = WALK) => {
    const d = Math.hypot(p[0] - at[0], p[2] - at[2]);
    if (path.length && d < 0.05 && !(f & (JUMPED | THROUGH))) return;
    t += path.length ? Math.max(0.1, d / speed) : 0;
    path.push(r3(t), r3(p[0]), r3(p[1]), r3(p[2]), f);
    at = p;
  };
  const tNow = () => (path.length ? path[path.length - 5] : 0);
  put(start, 0);
  const legs: Leg[] = r.route;
  for (let i = 0; i < legs.length; i++) {
    const g = legs[i];
    if (g.kind === "walk") {
      const nextJump = legs[i + 1]?.kind === "jump";
      g.path.forEach((p, k) => put(p, nextJump && k >= g.path.length - 3 ? RAN : o.run ? RAN : 0, nextJump || o.run ? RUN : WALK));
    } else if (g.kind === "jump") {
      put(g.from, RAN | JUMPED, RUN);
      put(g.to, RAN | AIR, RUN);
    } else if (g.kind === "drop") {
      put(g.from, 0);
      put(g.to, AIR);
    } else if (g.kind === "portal") {
      // the exit portal, from where it is seen (the walk before this leg ended there)
      put(g.eye, 0);
      shots.push({ t: tNow(), index: 1, eye: [g.eye[0], g.eye[1] + EYE, g.eye[2]], at: g.exit.pos, size: g.exit.size, pos: g.exit.pos });
      // in front of the way in, its portal, and in (running when the solver ran in)
      const running = /^run/.test(g.enter.by) || o.run;
      put(g.enter.eye, running ? RAN : 0);
      shots.push({ t: tNow(), index: 0, eye: [g.enter.eye[0], g.enter.eye[1] + EYE, g.enter.eye[2]], at: g.enter.pos, size: g.enter.size, pos: g.enter.pos });
      // (into a wall portal square on, from a run-up in front of its middle: going in at a slant comes out at one)
      const m = g.enter.normal;
      if (Math.abs(m[1]) < 0.5) put([g.enter.pos[0] + m[0] * (running ? 3 : 1.2), g.enter.eye[1], g.enter.pos[2] + m[2] * (running ? 3 : 1.2)], running ? RAN : 0, running ? RUN : WALK);
      through.push({ t: tNow(), index: 0 });
      const n = g.exit.normal;
      put([g.exit.pos[0] + n[0] * 0.6, g.exit.pos[1] + n[1] * 0.6, g.exit.pos[2] + n[2] * 0.6], THROUGH | AIR | (running ? RAN : 0), running ? RUN : WALK);
      put(g.to, AIR);
    }
  }
  // through the exit doorway
  const L = Math.hypot(door.normal[0], door.normal[2]) || 1;
  put([door.pos[0] + (door.normal[0] / L) * 1.2, door.pos[1], door.pos[2] + (door.normal[2] / L) * 1.2], o.run ? RAN : 0);
  const yaw = path.length >= 10 ? Math.atan2(-(path[6] - path[1]), -(path[8] - path[3])) : level.room.start.yaw;
  return {
    id: o.id ?? "route-solver",
    kind: "run",
    name: o.name ?? `The solver's shortest route (${r.exit.pairs} portal pair${r.exit.pairs === 1 ? "" : "s"}), replayed`,
    rev: "",
    by: "agent",
    note: "Made by tools/proposeLevel.ts from the solver's route, and replayed in the game's walking before it was kept (an agent's run: it doesn't count for Played).",
    start: { feet: start, yaw: r3(yaw) },
    path,
    shots,
    through,
    goal: "exit",
    secs: r3(t + 1)
  };
}
// The route as a run that replays: tried walking, then running; null with why when neither reaches the exit.
export function recordedRoute(level: LevelFile, room: Room, r: SolveResult, rev: string): { run: CheckRun | null; result: CheckResult | null; tried: string[] } {
  const tried: string[] = [];
  for (const run of [false, true]) {
    const c = routeRun(level, r, { run });
    if (!c) return { run: null, result: null, tried: ["the solver has no route to the exit"] };
    c.rev = rev;
    const res = replay(level, room, c);
    tried.push(`${run ? "running" : "walking"}: ${res.detail}`);
    if (res.ok) return { run: c, result: res, tried };
  }
  return { run: null, result: null, tried };
}

// ---- shortcuts: every portal move the solver found that the shortest route doesn't take, in words
export const moveText = (m: PortalMove) => `${m.from} -> ${m.to}: exit on ${m.exitPiece} ${m.exitFace}, ${m.by} (${m.speed} m/s)`;
export function shortcutsOf(r: SolveResult): string[] {
  const used = new Set(
    r.route.filter((g) => g.kind === "portal").map((g) => {
      const p = g as Extract<SolveResult["route"][number], { kind: "portal" }>;
      return `${p.exit.piece}|${p.enter.by}`;
    })
  );
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of r.moves) {
    const k = moveText(m);
    if (seen.has(k) || used.has(`${m.exitPiece}|${m.by}`)) continue;
    seen.add(k);
    out.push(k);
  }
  return out;
}
