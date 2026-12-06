// The Gym (levels/gym.level.json, made by tools/gym.ts): every check in it replayed in the game's walking, so a change
// to the walking, the jump or the portals that moves a limit fails here. Each limit is a pair: the just-possible one must
// still be reached and the just-impossible one still missed. Then the solver on the gym: it must agree with the pairs it
// can see (a ledge it can jump onto and one it can't; a gap it can clear and one it can't). Must print "all passed".
// Build: npx esbuild test/gym.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/gym.cjs
import { readFileSync } from "node:fs";
import { LEVEL_SPECIALS } from "../src/29-portal/world";
import { levelProblem, roomFromLevel, type LevelFile } from "../src/ours/level";
import { checksOf, playRev, replayAll } from "../src/levels/checks";
import { solve } from "../src/levels/solver";

let bad = 0;
const ok = (name: string, pass: boolean, detail = "") => {
  if (!pass) bad++;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};

const level = JSON.parse(readFileSync("levels/gym.level.json", "utf8")) as LevelFile;
ok("The gym is a level", !levelProblem(level), levelProblem(level) ?? "");
const room = roomFromLevel(level, LEVEL_SPECIALS);
const checks = checksOf(level);
const rev = playRev(level);
ok("Its checks are on its current revision (tools/gym.ts --write after a change to it)", checks.every((c) => c.rev === rev), rev);
ok("It has a pair for each limit", ["step", "ledge", "gap", "panel", "fling"].every((k) => checks.filter((c) => c.id.includes(`-${k}-`)).length >= 2));
for (const r of replayAll(level, room)) ok(r.name, r.ok, r.detail);

// the solver agrees
const piece = (re: RegExp) => level.pieces.find((p) => re.test(p.id)) as { id: string; min: number[]; max: number[] } | undefined;
const top = (p?: { min: number[]; max: number[] }) => (p ? ([(p.min[0] + p.max[0]) / 2, p.max[1], (p.min[2] + p.max[2]) / 2] as [number, number, number]) : ([0, -99, 0] as [number, number, number]));
const ledgeOk = piece(/^ledge-.*-reached$/), ledgeNo = piece(/^ledge-.*-out-of-reach$/);
const gapFromOk = piece(/^gap-ok-from$/), gapOk = piece(/^gap-.*-cleared$/), gapFromNo = piece(/^gap-no-from$/), gapNo = piece(/^gap-.*-too-wide$/);
const r = solve({
  level,
  room,
  probes: [
    { name: "start", at: level.room.start.feet as [number, number, number] },
    { name: "ledge ok", at: top(ledgeOk) },
    { name: "ledge no", at: top(ledgeNo) },
    { name: "gap ok from", at: top(gapFromOk) },
    { name: "gap ok to", at: top(gapOk) },
    { name: "gap no from", at: top(gapFromNo) },
    { name: "gap no to", at: top(gapNo) }
  ]
});
const P = Object.fromEntries(r.probes.map((p) => [p.name, p]));
const free = (a: string, b: string) => !!P[a]?.region && !!P[b]?.region && (P[a].region === P[b].region || P[a].free.includes(P[b].region!));
console.log(`  solver on the gym: ${r.ms} ms, exit ${r.exit.reachable ? `reachable (${r.exit.pairs} pairs)` : "NOT reachable"}; ${r.warnings.join(" ")}`);
ok("Solver: the gym's exit is reachable", r.exit.reachable);
ok("Solver: and without a portal (the gym is open; it says so)", r.exit.zeroPortal && r.warnings.some((w) => /without a portal/.test(w)));
ok(`Solver: the ledge ${ledgeOk?.max[1]} m is a jump from the floor`, free("start", "ledge ok"));
ok(`Solver: the ledge ${ledgeNo?.max[1]} m is not`, !free("start", "ledge no"));
ok(`Solver: the gap ${gapOk?.id} is a jump`, free("gap ok from", "gap ok to"));
ok(`Solver: the gap ${gapNo?.id} is not`, !free("gap no from", "gap no to"));

console.log(`\ngym: ${checks.length} checks; ${bad ? bad + " failed" : "all passed"}`);
process.exit(bad ? 1 : 0);
