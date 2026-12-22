// The solver's Web Worker (LEVELS.md "The solver"): the Levels page posts the level as it stands on every change; this
// builds its room, solves it (solver.ts) and replays its recorded checks (checks.ts), off the page's thread, and posts
// back both. Only the newest level counts: one that arrives while another is being solved replaces it.
// Build (from port/): npx esbuild src/levels/solver.worker.ts --bundle --format=esm --minify --target=es2022 --alias:three/webgpu=three --outfile=ws/levels/solver.worker.js
import { LEVEL_SPECIALS } from "../29-portal/world";
import { levelProblem, roomFromLevel, type LevelFile } from "../ours/level";
import { solve, type SolveResult } from "./solver";
import { playRev, replayAll, type CheckResult } from "./checks";
// (Studio M7: the plan's intent checks, evaluated on the same solve: intent.ts)
import { evalIntent, intentProbes, type IntentResult } from "./intent";

export type SolverRequest = { id: number; level: LevelFile };
export type SolverReply = { id: number; rev: string; result: SolveResult | null; checks: CheckResult[]; intent?: IntentResult[]; error?: string; ms: number };

let pending: SolverRequest | null = null;
let busy = false;
const post = (m: SolverReply) => (self as unknown as { postMessage: (m: unknown) => void }).postMessage(m);

function work() {
  if (busy || !pending) return;
  busy = true;
  const { id, level } = pending;
  pending = null;
  const t0 = performance.now();
  try {
    const bad = levelProblem(level);
    if (bad) throw new Error(bad);
    const room = roomFromLevel(level, LEVEL_SPECIALS);
    const result = solve({ level, room, probes: intentProbes(level) });
    // (the traces stay here: the page draws the solver's route, not the replays')
    const checks = replayAll(level, room).map(({ trace, ...c }) => (void trace, c));
    const intent = evalIntent(level, room, result);
    post({ id, rev: playRev(level), result, checks, intent, ms: Math.round(performance.now() - t0) });
  } catch (e) {
    post({ id, rev: "", result: null, checks: [], error: String((e as Error)?.message ?? e), ms: Math.round(performance.now() - t0) });
  }
  busy = false;
  // (whatever came in meanwhile, after letting the messages in)
  setTimeout(work, 0);
}
self.addEventListener("message", (e: MessageEvent<SolverRequest>) => {
  pending = e.data;
  setTimeout(work, 0);
});
