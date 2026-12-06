// The reachability solver on the command line (LEVELS.md "The solver"): the same code the Levels page runs in its
// worker (src/levels/solver.ts), on a level file. Prints whether the exit can be reached and how (the fewest portal
// pairs, the route), the unreachable and soft-lock regions, and every portal move it found; then replays the level's
// recorded checks (src/levels/checks.ts) and says where it stands against the stage gate (src/levels/gate.ts: Played, Ready).
// Exits 1 when the exit can't be reached or a recorded check fails.
//
// Build (from port/): npx esbuild tools/solve.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/solve.cjs
// Run:   node tools/solve.cjs levels/cistern.level.json [--moves] [--json] [--cell 0.25] [--no-checks]
import { readFileSync } from "node:fs";
import { LEVEL_SPECIALS } from "../src/29-portal/world";
import { levelProblem, roomFromLevel, type LevelFile } from "../src/ours/level";
import { solve, solveReport } from "../src/levels/solver";
import { playRev, replayAll } from "../src/levels/checks";
import { isPlayed, readyProblem } from "../src/levels/gate";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--") && !/^\d/.test(a));
if (!file) {
  console.error("usage: node tools/solve.cjs <level.json> [--moves] [--json] [--cell 0.25] [--no-checks]");
  process.exit(2);
}
const level = JSON.parse(readFileSync(file, "utf8")) as LevelFile;
const bad = levelProblem(level);
if (bad) {
  console.error(`${file}: ${bad}`);
  process.exit(2);
}
const ci = args.indexOf("--cell");
const cell = ci >= 0 ? Number(args[ci + 1]) : undefined;
const room = roomFromLevel(level, LEVEL_SPECIALS);
const r = solve({ level, room, cell });
let failed = !r.exit.reachable;
const checks = args.includes("--no-checks") ? [] : replayAll(level, room);
const gate = { stage: level.stage ?? null, rev: playRev(level), played: isPlayed(level), ready: args.includes("--no-checks") ? "checks not replayed" : readyProblem(level, { exitFound: r.exit.reachable, results: checks }) };
if (args.includes("--json")) console.log(JSON.stringify({ solve: r, checks: checks.map(({ trace, ...c }) => (void trace, c)), gate }, null, 1));
else {
  console.log(solveReport(r, `${level.id} (rev ${playRev(level)}, stage ${(level as { stage?: string }).stage ?? "unset"})`));
  if (args.includes("--moves")) {
    console.log(`  portal moves found (${r.moves.length}), from each region the player reaches:`);
    for (const m of r.moves) console.log(`    ${m.from} -> ${m.to}: exit on ${m.exitPiece} ${m.exitFace} at ${m.exit.join(",")}, ${m.by} (${m.speed} m/s), lands ${m.land.join(",")}`);
  }
  console.log(`  recorded checks: ${checks.length ? "" : "none"}`);
  for (const c of checks) console.log(`    ${c.ok ? "PASS" : "FAIL"}  ${c.name}${c.current ? "" : " (made on an older revision)"}${c.detail ? "  — " + c.detail : ""}`);
  console.log(`  gate: ${gate.played ? "played on this revision" : "not played on this revision (no run recorded in Play)"}; Ready ${gate.ready ? "refused: " + gate.ready : "allowed"}`);
}
if (checks.some((c) => !c.ok)) failed = true;
process.exit(failed ? 1 : 0);
