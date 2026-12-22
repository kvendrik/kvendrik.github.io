// The Gym (LEVELS.md "The Gym"): a hidden level of the movement's limits, each a just-possible and just-impossible pair,
// with a recorded-style check each, so a change to the walking, the jump or the portals that moves a limit fails a test
// (test/gym.ts). This writes levels/gym.level.json: it measures each limit with the same replay the checks use
// (src/levels/checks.ts, the game's walking in simBody.ts), sets the pair either side of it by a margin, and saves the
// checks against the file's play revision. Nothing here is a copied number: the step is movement.ts's STEP, the portal
// sizes portal.ts's, and the rest is measured.
//
// Build (from port/): npx esbuild tools/gym.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/gym.cjs
// Run:   node tools/gym.cjs [--write]          (without --write: measures and prints, writes nothing)
import { writeFileSync } from "node:fs";
import { LEVEL_SPECIALS } from "../src/29-portal/world";
import { HALF, SIZES } from "../src/29-portal/portal";
import { levelProblem, levelText, roomFromLevel, type LevelFile, type Piece, type V3 } from "../src/ours/level";
import { blankLevel } from "../src/levels/templates";
import { AIR, JUMPED, playRev, RAN, replay, THROUGH, COAST, type CheckRun, type CheckThrow, type LevelCheck } from "../src/levels/checks";
import { EYE, START_SIZE, STEP } from "../src/levels/simBody";

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const r2 = (v: number) => Math.round(v * 100) / 100;

// ---- the layout (metres; north is -z, as the game's yaw 0 looks)
const FLOOR = { x: [-26, 26] as [number, number], z: [-15, 21] as [number, number], under: -3.6 };
const START: V3 = [0, 0, 18];
const EXIT_Z = -15;
// the lanes, west of the middle walk: x of each
const LANE = { stepOk: -23, stepNo: -20, ledgeOk: -17, ledgeNo: -14, gapOk: -10, gapNo: -5 };
// the portal panels: in a row east of the middle, their south faces at z = PANEL_Z
const PANEL_Z = -9;
// the flings: two lanes east, south of the panels
const FLING = { ok: 8, no: 18, wallZ: 1, tower: 3 };
const PLAT = 2.5; // the gap lanes' platforms: higher than any jump, so falling between them is a miss

type Params = { ledgeOk: number; ledgeNo: number; gapOk: number; gapNo: number; flingOk: number; flingNo: number };
type Rect = { x0: number; x1: number; z0: number; z1: number };

const box = (id: string, group: string, kind: string, min: V3, max: V3, note?: string, extra: Record<string, unknown> = {}): Piece =>
  ({ id, group, kit: "box", kind, min: min.map(r3) as V3, max: max.map(r3) as V3, ...extra, ...(note ? { note } : {}) }) as unknown as Piece;

// The floor, 3.6 m thick, with holes (the fling's pits): strips between the holes' x edges, each cut round them in z.
function floorWithHoles(holes: Rect[]): Piece[] {
  const xs = [...new Set([FLOOR.x[0], FLOOR.x[1], ...holes.flatMap((h) => [h.x0, h.x1])])].sort((a, b) => a - b);
  const out: Piece[] = [];
  let n = 0;
  for (let i = 0; i + 1 < xs.length; i++) {
    const [a, b] = [xs[i], xs[i + 1]];
    const cut = holes.filter((h) => h.x0 <= a + 1e-6 && h.x1 >= b - 1e-6).sort((p, q) => p.z0 - q.z0);
    let z = FLOOR.z[0];
    for (const h of [...cut, { z0: FLOOR.z[1], z1: FLOOR.z[1] }]) {
      if (h.z0 > z + 1e-6) out.push(box(`floor-${++n}`, "floor", "floor", [a, FLOOR.under, z], [b, 0, h.z0]));
      z = Math.max(z, h.z1);
    }
  }
  for (const [k, h] of holes.entries()) out.push(box(`pit-bottom-${k + 1}`, "floor", "floor", [h.x0, FLOOR.under - 0.6, h.z0], [h.x1, FLOOR.under, h.z1], "A pit's bottom: deeper than any jump, so a fall in is a miss."));
  return out;
}
// A stair up to height h, x0..x1, climbing north onto a top whose south edge is at zTop: steps lower than the step-up
// (STEP), 0.4 m deep, going south from it.
function stair(id: string, group: string, x0: number, x1: number, zTop: number, h: number): Piece[] {
  const n = Math.ceil(h / (STEP * 0.8));
  const rise = h / n;
  return Array.from({ length: n - 1 }, (_, k) => box(`${id}-${k + 1}`, group, "block", [x0, 0, zTop + 0.4 * k], [x1, h - rise * (k + 1), zTop + 0.4 * (k + 1)]));
}

function build(p: Params) {
  const L = blankLevel("gym", "Gym", "cistern");
  L.note =
    "The Gym (hidden; play it at ?level=gym): the movement's limits side by side, each a pair just either side of it, measured by tools/gym.ts with the checks' own replay. A step a walk takes and one it doesn't; a ledge a jump reaches and one it doesn't; a gap a running jump clears and one it doesn't; walls of shrinking size for a portal; and a fall into a floor portal flung out of a wall over a pit it clears and one it doesn't. Each has its check below; test/gym.ts replays them.";
  (L as { stage?: string }).stage = "Blockout";
  const exit = L.spots.exit as { pos: V3; normal: V3; width: number; height: number };
  exit.pos = [0, 0, EXIT_Z];
  const w = exit.width / 2, top = exit.height + 1, T = 0.6;
  const entry = L.spots.entry as { pos: V3; normal: V3 };
  entry.pos = [...START];
  L.room.start = { feet: [...START], yaw: 0 };
  L.room.inside = { min: [FLOOR.x[0], -5, FLOOR.z[0]], max: [FLOOR.x[1], 12, FLOOR.z[1]] };
  const views = L.views as { position: V3; target: V3 }[];
  views[0].position = [START[0], START[1] + EYE, START[2]];
  views[0].target = [0, 1.5, EXIT_Z];
  views[1].position = [0, 30, 34];
  const stairPiece = L.pieces.find((q) => q.kit === "stair") as { params: { pos: V3 } };
  stairPiece.params.pos = [0, 0, EXIT_Z];

  const holes: Rect[] = [];
  const pieces: Piece[] = [];
  // the exit's short wall, its doorway in the middle
  pieces.push(
    box("exit-wall-w", "doorways", "wall", [-5, 0, EXIT_Z - T], [-w, top, EXIT_Z], undefined, { floorAt: 0 }),
    box("exit-wall-e", "doorways", "wall", [w, 0, EXIT_Z - T], [5, top, EXIT_Z], undefined, { floorAt: 0 }),
    box("exit-lintel", "doorways", "wall", [-w, exit.height, EXIT_Z - T], [w, top, EXIT_Z])
  );
  for (const q of pieces) (q as { kit: string }).kit = "box";

  // the lanes walled apart (higher than a jump from a platform), open at the south end: so nothing in one lane is a
  // jump from the next, and each pair stands for its limit alone
  for (const [k, xd] of [-21.5, -18.5, -15.5, -12, -7.5, -2.5].entries())
    pieces.push(box(`lane-wall-${k + 1}`, "lanes", "wall", [xd - 0.15, 0, -13], [xd + 0.15, 5, 14.5], k ? undefined : "Walls between the lanes: no lane's top is a jump from the next.", { floorAt: 0 }));
  // steps: walked up without a jump
  const stepBox = (id: string, x: number, h: number, note: string) => box(id, "steps", "block", [x - 1.2, 0, -6], [x + 1.2, h, 4], note);
  const sOk = r3(STEP - 0.02), sNo = r3(STEP + 0.04);
  pieces.push(stepBox(`step-${sOk}-walks`, LANE.stepOk, sOk, `A step of ${sOk} m: walked onto without a jump (the step-up is ${STEP} m).`));
  pieces.push(stepBox(`step-${sNo}-needs-jump`, LANE.stepNo, sNo, `A step of ${sNo} m: a walk stops at it (the step-up is ${STEP} m).`));
  // ledges: jumped onto from a run-up
  const ledge = (id: string, x: number, h: number, note: string) => box(id, "ledges", "block", [x - 1.2, 0, -8], [x + 1.2, h, -2], note);
  pieces.push(ledge(`ledge-${r2(p.ledgeOk)}-reached`, LANE.ledgeOk, p.ledgeOk, `A ledge ${r2(p.ledgeOk)} m up: just within a running jump.`));
  pieces.push(ledge(`ledge-${r2(p.ledgeNo)}-out-of-reach`, LANE.ledgeNo, p.ledgeNo, `A ledge ${r2(p.ledgeNo)} m up: just past a running jump.`));
  // gaps: a stair up to a platform, the gap, a platform no jump reaches from the floor
  const gapLane = (tag: string, x: number, g: number, note: string) => {
    const zA = 4; // platform A's north edge
    pieces.push(...stair(`gap-${tag}-stair`, `gap-${tag}`, x - 1.2, x + 1.2, zA + 6.4, PLAT));
    pieces.push(box(`gap-${tag}-from`, `gap-${tag}`, "block", [x - 1.2, 0, zA], [x + 1.2, PLAT, zA + 6 + 0.4]));
    pieces.push(box(`gap-${r2(g)}-${tag === "ok" ? "cleared" : "too-wide"}`, `gap-${tag}`, "block", [x - 1.2, 0, zA - g - 4], [x + 1.2, PLAT, zA - g], note));
  };
  gapLane("ok", LANE.gapOk, p.gapOk, `The far side of a gap of ${r2(p.gapOk)} m: just within a running jump.`);
  gapLane("no", LANE.gapNo, p.gapNo, `The far side of a gap of ${r2(p.gapNo)} m: just past a running jump.`);
  // portal panels: free-standing walls, narrower and narrower; the size each takes (portal.ts landing: half extents
  // HALF × size, 6 cm margin)
  for (const pn of panels()) pieces.push(box(pn.id, "panels", "wall", [pn.x - pn.w / 2, 0, PANEL_Z - 0.6], [pn.x + pn.w / 2, 4.6, PANEL_Z], pn.note, { floorAt: 0 }));
  // flings: off a tower into a floor portal at its foot, out of a portal on a wall's south face, south over a pit
  const flingLane = (tag: string, x: number, d: number, note: string) => {
    const zW = FLING.wallZ;
    pieces.push(box(`fling-${tag}-wall`, `fling-${tag}`, "wall", [x - 2, 0, zW - 0.6], [x + 2, 4.6, zW], "The wall the fling comes out of (its south face).", { floorAt: 0 }));
    const pit: Rect = { x0: x - 2, x1: x + 2, z0: zW + 0.8, z1: zW + 0.8 + d };
    holes.push(pit);
    pieces.push(box(`fling-${tag}-pit-mark`, `fling-${tag}`, "trim", [pit.x0 - 0.2, 0, pit.z1], [pit.x1 + 0.2, 0.05, pit.z1 + 0.2], note));
    const zT = pit.z1 + 3;
    pieces.push(box(`fling-${tag}-tower`, `fling-${tag}`, "block", [x - 1.5, 0, zT], [x + 1.5, FLING.tower, zT + 3], `A tower ${FLING.tower} m high: off its east edge into a floor portal at its foot.`));
    pieces.push(...stair(`fling-${tag}-stair`, `fling-${tag}`, x - 1.5, x + 1.5, zT + 3, FLING.tower));
  };
  flingLane("ok", FLING.ok, p.flingOk, `The far edge of a pit ${r2(p.flingOk)} m across: a fall of ${FLING.tower} m into a floor portal clears it.`);
  flingLane("no", FLING.no, p.flingNo, `The far edge of a pit ${r2(p.flingNo)} m across: a fall of ${FLING.tower} m into a floor portal does not clear it.`);

  L.pieces = [...floorWithHoles(holes), ...pieces, ...L.pieces.filter((q) => q.kit === "stair")];
  return L;
}

// ---- the panels: the width each needs for a size
const MARGIN = 0.06;
const widthFor = (size: number) => 2 * (HALF.x * size + MARGIN);
function panels() {
  const list = [
    { size: START_SIZE, w: widthFor(START_SIZE) + 0.3, about: "wide enough for a whole portal" },
    { size: 1.0, w: widthFor(1.0), about: "a portal shrinks to fit it" },
    { size: 0.6, w: widthFor(0.6), about: "smaller still" },
    { size: SIZES.min, w: widthFor(SIZES.min) + 0.02, about: "just takes the smallest portal" },
    { size: 0, w: widthFor(SIZES.min) - 0.04, about: "just too narrow for the smallest portal: refused" }
  ];
  let x = 4;
  return list.map((p, i) => {
    x += (i ? list[i - 1].w / 2 : 0) + 1.6 + p.w / 2;
    const w = r3(p.w);
    const fits = Math.min(START_SIZE, (w / 2 - MARGIN) / HALF.x);
    return { id: `panel-${w}`, x: r3(x), w, size: p.size ? r3(fits) : 0, note: `A wall ${w} m wide: ${p.about}${p.size ? ` (a portal ${r2(fits)} big)` : ""}.` };
  });
}

// ---- the checks
const flat = (pts: [number, V3, number][]) => pts.flatMap(([t, q, f]) => [r3(t), r3(q[0]), r3(q[1]), r3(q[2]), f]);
function stepCheck(x: number, h: number, expect: "reach" | "miss"): CheckRun {
  return {
    id: `gym-step-${h}`, kind: "run", name: `Step ${h} m: ${expect === "reach" ? "walked up" : "a walk stops at it"}`, rev: "", by: "agent",
    start: { feet: [x, 0, 7], yaw: 0 },
    path: flat([[0, [x, 0, 7], 0], [1.0, [x, 0, 5], 0], [2.0, [x, h, 2], 0]]),
    shots: [], goal: { min: [x - 1.2, h, -6], max: [x + 1.2, h + 0.5, 4] }, expect, secs: 3
  };
}
function ledgeCheck(x: number, h: number, take: number, expect: "reach" | "miss"): CheckRun {
  const face = -2;
  return {
    id: `gym-ledge-${r2(h)}`, kind: "run", name: `Ledge ${r2(h)} m: ${expect === "reach" ? "a running jump reaches it" : "out of a running jump's reach"}`, rev: "", by: "agent",
    start: { feet: [x, 0, face + 8], yaw: 0 },
    path: flat([[0, [x, 0, face + 8], RAN], [0.9, [x, 0, face + take], RAN | JUMPED], [1.5, [x, h, face - 1.5], RAN | AIR]]),
    shots: [], goal: { min: [x - 1.2, h, -8], max: [x + 1.2, h + 0.5, -2] }, expect, secs: 2
  };
}
function gapCheck(x: number, g: number, take: number, expect: "reach" | "miss"): CheckRun {
  const zA = 4;
  return {
    id: `gym-gap-${r2(g)}`, kind: "run", name: `Gap ${r2(g)} m: ${expect === "reach" ? "a running jump clears it" : "too wide for a running jump"}`, rev: "", by: "agent",
    start: { feet: [x, PLAT, zA + 6], yaw: 0 },
    path: flat([[0, [x, PLAT, zA + 6], RAN], [0.9, [x, PLAT, zA + take], RAN | JUMPED], [1.6, [x, PLAT, zA - g - 1.5], RAN | AIR]]),
    shots: [], goal: { min: [x - 1.2, PLAT, zA - g - 4], max: [x + 1.2, PLAT + 0.5, zA - g] }, expect, secs: 2
  };
}
function flingCheck(x: number, d: number, coast: boolean, expect: "reach" | "miss"): CheckRun {
  const zW = FLING.wallZ;
  const zT = zW + 0.8 + d + 3;
  const H = FLING.tower;
  const st: V3 = [x + 0.6, H, zT + 1.5];
  const eye: V3 = [st[0], H + EYE, st[2]];
  const f = coast ? COAST : 0;
  return {
    id: `gym-fling-${r2(d)}${coast ? "-coast" : ""}`, kind: "run",
    name: `Fling over ${r2(d)} m: ${expect === "reach" ? "a fall of " + H + " m into a floor portal clears it" : "a fall of " + H + " m into a floor portal does not clear it"}${coast ? " (no keys held in the air)" : ""}`,
    rev: "", by: "agent",
    start: { feet: st, yaw: -Math.PI / 2 },
    path: flat([[0, st, 0], [0.4, [x + 1.4, H, zT + 1.5], 0], [1.5, [x, 0.5, zW + 0.6], THROUGH | AIR | f], [2.2, [x, 0, zW + 0.8 + d + 1.2], AIR | f]]),
    shots: [
      { t: 0, index: 0, eye, at: [x + 3.5, 0, zT + 1.5], size: START_SIZE },
      { t: 0, index: 1, eye, at: [x, 1.0, zW], size: START_SIZE }
    ],
    through: [{ t: 1.2, index: 0 }],
    goal: { min: [x - 2, 0, zW + 0.8 + d], max: [x + 2, 0.5, zT] }, expect, secs: 3
  };
}
function throwCheck(pn: ReturnType<typeof panels>[number]): CheckThrow {
  const eye: V3 = [pn.x, EYE, PANEL_Z + 6];
  const at: V3 = [pn.x, 1.2, PANEL_Z];
  return pn.size
    ? { id: `gym-panel-${pn.w}`, kind: "throw", name: `Portal on a wall ${pn.w} m wide: lands, ${r2(pn.size)} big`, rev: "", by: "agent", eye, at, size: START_SIZE, expect: "lands", minSize: r3(pn.size - 0.02), maxSize: r3(pn.size + 0.02) }
    : { id: `gym-panel-${pn.w}`, kind: "throw", name: `Portal on a wall ${pn.w} m wide: refused (narrower than the smallest portal)`, rev: "", by: "agent", eye, at, size: START_SIZE, expect: "refused" };
}

// ---- measuring: the largest value a check still passes at (bisection over a range it passes at `lo` and not at `hi`)
const passes = (p: Params, c: CheckRun) => {
  const L = build(p);
  return replay(L, roomFromLevel(L, LEVEL_SPECIALS), { ...c, expect: "reach" }).ok;
};
function limit(lo: number, hi: number, ok: (v: number) => boolean, tol = 0.01) {
  if (!ok(lo)) return NaN;
  if (ok(hi)) return Infinity;
  while (hi - lo > tol) {
    const m = (lo + hi) / 2;
    if (ok(m)) lo = m;
    else hi = m;
  }
  return lo;
}
// the take-off points tried (metres short of the face or the edge; a gap's may be past its edge while the body's side is
// still on it), every 5 cm: the limit is the best of them
const steps = (a: number, b: number, d = 0.05) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, k) => r3(a + k * d));
const LEDGE_TAKES = steps(0.3, 1.6, 0.01);
const GAP_TAKES = steps(-0.3, 0.6, 0.005);
const base: Params = { ledgeOk: 1.5, ledgeNo: 2.4, gapOk: 2, gapNo: 6, flingOk: 2, flingNo: 9 };

function measure() {
  const out: Record<string, number | string> = {};
  // a ledge: the best of a few take-off points
  let ledgeMax = -1, ledgeTake = 0;
  for (const take of LEDGE_TAKES) {
    const v = limit(1.0, 2.6, (h) => passes({ ...base, ledgeOk: h }, ledgeCheck(LANE.ledgeOk, h, take, "reach")));
    if (v > ledgeMax) (ledgeMax = v), (ledgeTake = take);
  }
  let gapMax = -1, gapTake = 0;
  for (const take of GAP_TAKES) {
    const v = limit(1.0, 10, (g) => passes({ ...base, gapOk: g }, gapCheck(LANE.gapOk, g, take, "reach")));
    if (v > gapMax) (gapMax = v), (gapTake = take);
  }
  const flingKeys = limit(0.5, 12, (d) => passes({ ...base, flingOk: d }, flingCheck(FLING.ok, d, false, "reach")), 0.02);
  const flingCoast = limit(0.5, 12, (d) => passes({ ...base, flingOk: d }, flingCheck(FLING.ok, d, true, "reach")), 0.02);
  Object.assign(out, { ledgeMax, ledgeTake, gapMax, gapTake, flingKeys, flingCoast });
  return { ledgeMax, ledgeTake, gapMax, gapTake, flingKeys, flingCoast };
}

// margins either side of each limit
const M = { ledge: 0.08, gap: 0.25, fling: 0.3 };
const m = measure();
console.log(`measured: ledge ${m.ledgeMax.toFixed(3)} m (take-off ${m.ledgeTake} m out), gap ${m.gapMax.toFixed(3)} m (take-off ${m.gapTake} m short), fling ${m.flingKeys.toFixed(2)} m holding forward, ${m.flingCoast.toFixed(2)} m coasting`);
if (![m.ledgeMax, m.gapMax, m.flingKeys, m.flingCoast].every(Number.isFinite)) {
  console.error("a limit could not be measured");
  process.exit(1);
}
const P: Params = {
  ledgeOk: r2(m.ledgeMax - M.ledge),
  ledgeNo: r2(m.ledgeMax + M.ledge),
  gapOk: r2(m.gapMax - M.gap),
  gapNo: r2(m.gapMax + M.gap),
  flingOk: r2(Math.min(m.flingKeys, m.flingCoast) - M.fling),
  flingNo: r2(Math.max(m.flingKeys, m.flingCoast) + M.fling)
};
const level = build(P);
const checks: LevelCheck[] = [
  stepCheck(LANE.stepOk, r3(STEP - 0.02), "reach"),
  stepCheck(LANE.stepNo, r3(STEP + 0.04), "miss"),
  ledgeCheck(LANE.ledgeOk, P.ledgeOk, m.ledgeTake, "reach"),
  ledgeCheck(LANE.ledgeNo, P.ledgeNo, m.ledgeTake, "miss"),
  gapCheck(LANE.gapOk, P.gapOk, m.gapTake, "reach"),
  gapCheck(LANE.gapNo, P.gapNo, m.gapTake, "miss"),
  ...panels().map(throwCheck),
  flingCheck(FLING.ok, P.flingOk, false, "reach"),
  flingCheck(FLING.ok, P.flingOk, true, "reach"),
  flingCheck(FLING.no, P.flingNo, false, "miss"),
  flingCheck(FLING.no, P.flingNo, true, "miss")
];
const rev = playRev(level);
for (const c of checks) c.rev = rev;
(level as { checks?: LevelCheck[] }).checks = checks;
// the miss checks must miss from every take-off tried, not only the one recorded
const R = roomFromLevel(level, LEVEL_SPECIALS);
let bad = levelProblem(level) ? 1 : 0;
for (const take of LEDGE_TAKES) if (!replay(level, R, ledgeCheck(LANE.ledgeNo, P.ledgeNo, take, "miss")).ok) (bad++, console.log(`ledge ${P.ledgeNo} reached from a take-off ${take} m out`));
for (const take of GAP_TAKES) if (!replay(level, R, gapCheck(LANE.gapNo, P.gapNo, take, "miss")).ok) (bad++, console.log(`gap ${P.gapNo} cleared from a take-off ${take} m short`));
for (const c of checks) {
  const r = replay(level, R, c);
  if (!r.ok) bad++;
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${c.name}  — ${r.detail}`);
}
console.log(`gym: rev ${rev}, ${level.pieces.length} pieces, ${checks.length} checks; ${bad ? bad + " problem(s)" : "all pass"}`);
if (process.argv.includes("--write")) {
  if (bad) {
    console.error("not written: fix the problems first");
    process.exit(1);
  }
  writeFileSync("levels/gym.level.json", levelText(level));
  console.log("wrote levels/gym.level.json");
}
process.exit(bad ? 1 : 0);
