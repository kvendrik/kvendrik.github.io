// Links between levels without a browser (LEVELS.md "Links between levels", "Budgets"): the registry's links read and
// written back, the doorway match (size and outside) and copying the vestibule across, the gate's linkProblem (a shown
// level links only to a Ready one; hidden to hidden and flagged test links are allowed), the landmark (a place by the
// one doorway lands by the other as the door loop's pair carries it), the address's link flags, and the budgets (the
// defaults hold the cistern, an exception needs its note).
// Build: npx esbuild test/links.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/links.cjs && node test/links.cjs
import * as THREE from "three/webgpu";
import { LEVEL_SPECIALS } from "../src/29-portal/world";
import { quatFrom, through, type Portal } from "../src/29-portal/portal";
import { boxesOf, levelText, type LevelFile } from "../src/ours/level";
import { bundledLevel, entryOf, indexText, LEVEL_INDEX, type LevelIndex } from "../src/ours/levels";
import { allLinks, copyVestibule, doorwayIn, doorwayMismatch, landmarkPoint, linkFindings, linkFlags, linkLive, outsideOf, parseRef, type Doorway } from "../src/ours/levelLinks";
import { linkProblem } from "../src/levels/gate";
import { BUDGET_DEFAULT, budgetFor, overBudget, assetsOf, type Usage } from "../src/levels/budget";
import { budgetOf } from "../src/levels/metrics";

let fails = 0;
const check = (ok: boolean, what: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
  if (!ok) fails++;
};
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const cistern = bundledLevel("cistern")!;
const vest = bundledLevel("vestibule-test")!;

// ---- the registry
check(indexText(LEVEL_INDEX) === indexText(clone(LEVEL_INDEX)), "the index with links writes back the same");
const links = allLinks(LEVEL_INDEX);
check(links.length === 2 && links.every((k) => k.flag === "test" && k.oneWay === true), "the registry holds the two test links, both flagged and one-way", links.map((k) => `${k.from}→${k.to}`).join(", "));
check(!!vest && entryOf("vestibule-test")?.hidden === true, "vestibule-test is bundled and hidden");
check(JSON.stringify(parseRef("cistern:exit")) === '{"level":"cistern","door":"exit"}' && parseRef("cistern") === null && parseRef("Cistern:exit") === null, "a link's ends read as <level>:<doorway>");
check(levelText(vest) === levelText(clone(vest)) && levelText(vest).includes('"budget": { "tris": 200000'), "vestibule-test writes back byte for byte, its budget after its note");

// ---- flags: the shipped game follows no link
check(linkFlags("").length === 0 && !links.some((k) => linkLive(k, linkFlags(""))), "no flag in the address: no link is followed (the shipped game unchanged)");
check(links.every((k) => linkLive(k, linkFlags("?links=test"))) && !links.some((k) => linkLive(k, linkFlags("?links=other"))), "?links=test follows the test links, another flag doesn't");
check(JSON.stringify(linkFlags("?a=1&links=a,%20b")) === '["a","b"]', "several flags, comma-separated");

// ---- doorways match: size and outside
const world = { level: (id: string) => bundledLevel(id), entry: (id: string) => entryOf(id) };
check(doorwayMismatch(cistern, "exit", vest, "entry").length === 0, "cistern:exit and vestibule-test:entry match (2.6 × 3.6 m, the same stair outside)");
check(doorwayMismatch(vest, "exit", cistern, "entry").length === 0, "vestibule-test:exit and cistern:entry match");
check(!!outsideOf(cistern, "exit") && outsideOf(cistern, "exit")!.id === "exit-stair" && outsideOf(vest, "entry")!.id === "entry-stair", "each doorway's outside is the stair kit at its place");
const narrow = clone(vest);
(narrow.spots as Record<string, Doorway>).entry.width = 2.2;
check(doorwayMismatch(cistern, "exit", narrow, "entry").some((m) => /differ in size/.test(m)), "a narrower doorway is a mismatch", doorwayMismatch(cistern, "exit", narrow, "entry")[0]);
const sill = clone(vest);
((sill.pieces.find((p) => p.id === "entry-stair") as unknown) as { params: Record<string, number> }).params.sill = 0.9;
check(doorwayMismatch(cistern, "exit", sill, "entry").some((m) => /outsides differ \(sill 1.3 \/ 0.9\)/.test(m)), "a different stair outside is a mismatch", doorwayMismatch(cistern, "exit", sill, "entry")[0]);
const fixed = copyVestibule(cistern, "exit", narrow, "entry")!;
const fixed2 = copyVestibule(cistern, "exit", sill, "entry")!;
check(!!fixed && doorwayMismatch(cistern, "exit", fixed, "entry").length === 0 && doorwayMismatch(cistern, "exit", fixed2, "entry").length === 0, "copying the vestibule across mends both");
check(JSON.stringify(doorwayIn(fixed, "entry")!.pos) === JSON.stringify(doorwayIn(vest, "entry")!.pos) && boxesOf(fixed2, LEVEL_SPECIALS).boxes.length === boxesOf(vest, LEVEL_SPECIALS).boxes.length, "…keeping the doorway where it stands, and the level builds");
check(doorwayMismatch(cistern, "exit", vest, "nowhere").some((m) => /not a doorway/.test(m)) && doorwayMismatch(cistern, "exit", null, "entry").some((m) => /no level/.test(m)), "a missing doorway or level says so");

// ---- the gate: who may link to whom
for (const k of links) check(linkProblem(k, world) === null, `the gate lets ${k.from} → ${k.to} stand (a flagged test link)`);
const shown = { from: "cistern:exit", to: "vestibule-test:entry", oneWay: true };
check(/only to a level at Ready/.test(linkProblem(shown, world) ?? ""), "unflagged, a shown level can't link to a level not at Ready", linkProblem(shown, world) ?? "");
const ix: LevelIndex = clone(LEVEL_INDEX);
const hiddenWorld = { level: (id: string) => bundledLevel(id), entry: (id: string) => ({ ...ix.levels.find((e) => e.id === id)!, hidden: true }) };
check(linkProblem(shown, hiddenWorld) === null, "hidden to hidden is allowed (testing)");
const readyVest = clone(vest);
readyVest.stage = "Ready";
const readyWorld = { level: (id: string) => (id === "vestibule-test" ? readyVest : bundledLevel(id)), entry: (id: string) => entryOf(id) };
check(linkProblem(shown, readyWorld) === null, "a shown level may link to a level at Ready");
check(/Ready needs the solver/.test(linkProblem(shown, readyWorld, () => ({ exitFound: false, results: [] })) ?? ""), "…and with the solver's facts, Ready's own gate must pass too");
const mismatchWorld = { level: (id: string) => (id === "vestibule-test" ? narrow : bundledLevel(id)), entry: (id: string) => entryOf(id) };
check(/differ in size/.test(linkProblem(links[0], mismatchWorld) ?? ""), "a doorway mismatch is a link problem, test link or not");
check(linkFindings({ from: "cistern:exit", to: "cistern:entry" }, world).some((f) => f.code === "link-self"), "a level can't link to itself (its own loop is its door-loop link)");

// ---- the landmark: as the door loop's pair carries a place (portals 0.6 m out of each threshold, doorLoop.ts)
const BEYOND = 0.6;
function portalAt(d: Doorway): Portal {
  const out = new THREE.Vector3(d.normal[0], 0, d.normal[2]).normalize();
  const n = out.clone().negate();
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(up, n).normalize();
  const pos = new THREE.Vector3(d.pos[0], d.pos[1] + d.height / 2, d.pos[2]).addScaledVector(out, BEYOND);
  return { pos, quat: quatFrom(right, up, n), size: 1 } as unknown as Portal;
}
const ex = doorwayIn(cistern, "exit")!, en = doorwayIn(vest, "entry")!;
const map = through(portalAt(ex), portalAt(en), new THREE.Matrix4(), false);
let worst = 0;
for (const p of [[6.83, 5.3, -9.9], [7.6, 5.3, -10.3], [6.1, 4.6, -10.38], [6.83, 6.0, -9.0]] as [number, number, number][]) {
  const a = new THREE.Vector3(...p).applyMatrix4(map);
  const b = landmarkPoint(ex, en, p, BEYOND);
  worst = Math.max(worst, a.distanceTo(new THREE.Vector3(...b)));
}
check(worst < 1e-9, "a place by cistern:exit lands by vestibule-test:entry where the pair's map puts it (the landmark)", `worst ${worst.toExponential(1)} m`);
const onPlane = landmarkPoint(ex, en, [ex.pos[0] + 0.5, ex.pos[1] + 1.2, ex.pos[2] - BEYOND], BEYOND);
check(Math.abs(onPlane[2] - (en.pos[2] + BEYOND)) < 1e-9 && Math.abs(onPlane[0] - (en.pos[0] + 0.5)) < 1e-9 && Math.abs(onPlane[1] - (en.pos[1] + 1.2)) < 1e-9, "on the crossing plane: the same height over the threshold, the same side of you (walking out of the one, in through the other), on the far plane", onPlane.map((v) => v.toFixed(2)).join(", "));

// ---- budgets
const refs = { "level:cistern": { uses: ["model:vase"] }, "code:src/29-portal/cistern.ts": { uses: ["tex:large-sandstone-blocks"] } };
const a = assetsOf(cistern, refs, (f) => (f === "antique_ceramic_vase_01" ? "model:vase" : null));
check((a.get("model:vase") ?? 0) >= 1 && a.has("tex:large-sandstone-blocks") && a.has("tex:sand"), "a level's assets: what it names, its style's, the game's", [...a.keys()].join(", "));
const vases = cistern.pieces.filter((p) => p.kit === "prop" && (p as { params?: { file?: string } }).params?.file === "antique_ceramic_vase_01").length;
check(a.get("model:vase") === vases, "a prop's model counted once per piece that places it", `${vases} vases`);
check(JSON.stringify(budgetFor(cistern)) === JSON.stringify(BUDGET_DEFAULT) && budgetFor(vest).tris === 200000 && budgetFor(vest).textureMB === 360, "the cistern takes the defaults, vestibule-test its own");
const u: Usage = { tris: 300000, textureMB: 400, draws: budgetOf(cistern, boxesOf(cistern, LEVEL_SPECIALS).boxes.length).draws, downloadMB: 40 };
check(overBudget(cistern, u).length === 0, "the cistern's own numbers are within the defaults", JSON.stringify(u));
const heavy = clone(vest);
check(overBudget(heavy, u).map((o) => o.k).join() === "tris,textureMB,draws", "over a level's own budget, by key", overBudget(heavy, u).map((o) => `${o.k} ${o.used}/${o.limit}`).join(", "));
heavy.budget = { ...heavy.budget, over: { tris: "  " , textureMB: "The test room carries the cistern's whole kit." } };
const o = overBudget(heavy, u);
check(!o[0].accepted && o[1].accepted === "The test room carries the cistern's whole kit.", "an exception is accepted only with a note");

console.log(fails ? `\n${fails} FAILED` : "\nall passed");
process.exit(fails ? 1 : 0);
