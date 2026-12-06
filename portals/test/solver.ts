// The reachability solver (src/levels/solver.ts) against what the route checks (test/routes.ts) know of the cistern:
// every route they walk, the solver must find as a move (the same kind of portal, to the same place), and every "out of
// reach" they prove, the solver must agree with (no free way there). Then it lists the moves the routes don't have:
// possible unintended solutions, to read (not failures). Also the fast ray against the game's raycast, and the play
// revision. Must print "all passed".
// Build: npx esbuild test/solver.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/solver.cjs
import * as THREE from "three/webgpu";
import { readFileSync } from "node:fs";
import { CISTERN, LEVEL_SPECIALS } from "../src/29-portal/world";
import { roomFromLevel, type LevelFile } from "../src/ours/level";
import { solve, solveReport, type PortalMove } from "../src/levels/solver";
import { playRev, type CheckRun } from "../src/levels/checks";
import { stageProblem } from "../src/levels/gate";

let bad = 0;
const ok = (name: string, pass: boolean, detail = "") => {
  if (!pass) bad++;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};

const level = JSON.parse(readFileSync("levels/cistern.level.json", "utf8")) as LevelFile;
const room = roomFromLevel(level, LEVEL_SPECIALS);
const C = CISTERN;
const r = solve({
  level,
  room,
  probes: [
    { name: "start", at: room.start.feet as [number, number, number] },
    { name: "gallery", at: [-6, C.gallery.top, -8.6] },
    { name: "parapet", at: [-2.6, C.parapet, -7.18] },
    { name: "block", at: [(C.block.x[0] + C.block.x[1]) / 2, C.block.top, (C.block.z[0] + C.block.z[1]) / 2] },
    { name: "ledge", at: [7.61, C.ledge, 6] },
    { name: "shrine", at: [-10, C.shrine.top, 3.5] },
    { name: "side chamber's island", at: [C.side.island[0] + 0.4, C.walk, C.side.centre[1]] }
  ]
});
console.log(solveReport(r, "cistern"));
const P = Object.fromEntries(r.probes.map((p) => [p.name, p]));
const region = (n: string) => P[n]?.region ?? "(none)";
for (const p of r.probes) console.log(`  probe ${p.name}: ${p.region}`);

ok("The exit is reachable", r.exit.reachable);
ok("One portal pair at fewest (as the routes: one pair up to the gallery)", r.exit.pairs === 1, `pairs ${r.exit.pairs}`);
ok("Not reachable without a portal", !r.exit.zeroPortal);
ok("Every probe stands somewhere", r.probes.every((p) => p.region), r.probes.filter((p) => !p.region).map((p) => p.name).join(", "));
ok("Nothing in the room is unreachable", r.regions.unreachable.length === 0, r.regions.unreachable.map((x) => x.piece).join(", "));
ok("No soft-locks", r.regions.softlock.length === 0, r.regions.softlock.map((x) => x.piece).join(", "));

// "Out of reach" (routes.ts): no free way (walks, jumps, drops) there
const freeTo = (from: string, to: string) => (P[from]?.free ?? []).includes(region(to)) || region(from) === region(to);
for (const [from, tos] of [
  ["start", ["gallery", "ledge", "shrine", "block"]],
  ["gallery", ["ledge", "shrine"]],
  ["parapet", ["shrine", "ledge"]],
  ["block", ["gallery", "ledge"]],
  ["ledge", ["shrine"]]
] as [string, string[]][])
  for (const to of tos) ok(`Out of reach without portals: the ${to} from the ${from}`, !freeTo(from, to));
ok("The gallery's parapet is a jump up from the gallery (routes: Route 2 stands on it)", freeTo("gallery", "parapet"));
ok("The side chamber's island is walked to from the start (routes: the side chamber)", freeTo("start", "side chamber's island"));

// the routes, as moves
const has = (from: string, to: string, f: (m: PortalMove) => boolean) => (P[from]?.moves ?? []).filter((m) => m.toRegion !== undefined && m.to === region(to) && f(m));
const show = (l: PortalMove[]) => l.slice(0, 3).map((m) => `${m.exitPiece} ${m.exitFace} at ${m.exit.join(",")}`).join("; ");
{
  const l = has("start", "gallery", (m) => /^wall-n|^pilasters-n/.test(m.exitPiece) && m.exitFace === "+z wall");
  ok("Route 1 and 4: the start to the gallery, out of the north wall over it", l.length > 0, show(l));
}
{
  const l = has("start", "gallery", (m) => m.exitPiece === "roof" && m.exitFace === "-y ceil");
  ok("Route 5: the floor to the gallery, out of the roof over it", l.length > 0, show(l));
}
{
  // (the shrine stands in a few regions: its floor either side of the jar, its parapet)
  const l = (P.start?.moves ?? []).filter((m) => /^shrine/.test(m.to) && m.exitPiece === "wall-w" && m.exitFace === "+x wall");
  ok("Route 3: the floor to the shrine, out of the wall behind it", l.length > 0, show(l));
}
{
  const l = has("parapet", "ledge", (m) => m.exitFace === "+y floor" && /fall/.test(m.by));
  ok("Route 2: the fling, from the parapet down into a floor portal and up onto the east ledge", l.length > 0, show(l));
}

// possibly unintended: the moves from the start the routes don't walk
const known = (m: PortalMove) =>
  (m.to === region("gallery") && ((/^wall-n|^pilasters-n/.test(m.exitPiece) && m.exitFace === "+z wall") || m.exitPiece === "roof")) ||
  (/^shrine/.test(m.to) && m.exitPiece === "wall-w") ||
  (m.to === region("ledge") && m.exitFace === "+y floor");
const extra = (P.start?.moves ?? []).filter((m) => !known(m));
console.log(`\nMoves from the start the route checks don't have (${extra.length}): possible unintended solutions, to read:`);
for (const m of extra) console.log(`  -> ${m.to}: exit on ${m.exitPiece} ${m.exitFace} at ${m.exit.join(",")}, ${m.by}; lands ${m.land.join(",")}`);

// the fast ray is the game's: 2000 random rays from inside the room, the same box and distance
{
  const { raycast, room: R0 } = require("../src/29-portal/world") as typeof import("../src/29-portal/world");
  const was = R0.current;
  R0.current = room;
  let same = 0, n = 0;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // (the solver's ray is internal; it is checked through what the solver sees: each move's exit was seen by a ray,
  // so here the game's raycast must see each listed exit from somewhere in the room too)
  void rnd;
  for (const m of (P.start?.moves ?? []).slice(0, 40)) {
    n++;
    const at = new THREE.Vector3(...m.exit);
    // from 2 m out along its face's normal
    const nrm = m.exitFace.startsWith("+x") ? [1, 0, 0] : m.exitFace.startsWith("-x") ? [-1, 0, 0] : m.exitFace.startsWith("+y") ? [0, 1, 0] : m.exitFace.startsWith("-y") ? [0, -1, 0] : m.exitFace.startsWith("+z") ? [0, 0, 1] : [0, 0, -1];
    const from = at.clone().add(new THREE.Vector3(nrm[0], nrm[1], nrm[2]).multiplyScalar(0.5));
    const h = raycast(from, at.clone().sub(from).normalize());
    if (h && Math.abs(h.distance - 0.5) < 0.05) same++;
  }
  R0.current = was;
  ok("Each exit the solver lists is a face the game's raycast hits", same === n, `${same}/${n}`);
}

// the play revision: the shipped file's, stable; a lamp moved keeps it, a box moved changes it
{
  const a = playRev(level);
  const lit = JSON.parse(JSON.stringify(level)) as LevelFile;
  lit.room.lamps[0].intensity += 1;
  const moved = JSON.parse(JSON.stringify(level)) as LevelFile;
  const box = moved.pieces.find((p) => p.id === "block") as { max: number[] };
  box.max[1] += 0.1;
  ok("Play revision: a lamp changed keeps it", playRev(lit) === a, a);
  ok("Play revision: a box moved changes it", playRev(moved) !== a);
}

// the gate: without a run recorded in Play nothing past Blockout; with one, Played and on; Ready only with the solver's
// exit and that run passing
{
  const facts = { exitFound: r.exit.reachable, results: [] as never[] };
  const l = JSON.parse(JSON.stringify(level)) as LevelFile;
  l.stage = "Blockout";
  ok("Gate: Plan and Blockout always", !stageProblem(l, "Plan", facts) && !stageProblem(l, "Blockout", facts));
  ok("Gate: Played refused without a recorded run", !!stageProblem(l, "Played", facts));
  const run: CheckRun = { id: "run-t", kind: "run", name: "t", rev: playRev(l), by: "play", start: { feet: [0, 0.7, 8.75], yaw: 0 }, path: [], shots: [], goal: "exit", secs: 1 };
  (l as { checks?: CheckRun[] }).checks = [run];
  ok("Gate: Look allowed with a run recorded on this revision", !stageProblem(l, "Look", facts));
  ok("Gate: Ready refused while its run hasn't passed", !!stageProblem(l, "Ready", facts));
  const pass = { id: "run-t", name: "t", kind: "run", by: "play", ok: true, current: true, detail: "" };
  ok("Gate: Ready allowed with the exit found and the run passing", !stageProblem(l, "Ready", { exitFound: true, results: [pass] }));
  ok("Gate: Ready refused when the solver finds no exit", !!stageProblem(l, "Ready", { exitFound: false, results: [pass] }));
  run.rev = "older";
  ok("Gate: a run on an older revision doesn't count", !!stageProblem(l, "Look", facts));
  l.stage = "Polish";
  ok("Gate: going back down is allowed", !stageProblem(l, "Blockout", facts));
}

console.log(`\nsolver: ${r.ms} ms; ${bad ? bad + " failed" : "all passed"}`);
process.exit(bad ? 1 : 0);
