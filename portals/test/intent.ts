// Studio M7: a level's plan and intent checks (src/levels/intent.ts), whole-level proposals (src/levels/levelProposal.ts,
// tools/proposeLevel.ts, tools/addLevel.ts with --variant), the role and brief in Copy for Claude and pins with their
// camera (src/levels/proposals.ts), without a browser. The plan writes back byte for byte; each kind of intent check
// passes and fails where it should; packaging refuses a level whose exit can't be reached, whose intent fails, or whose
// kept shortcut is none the solver found; every published level proposal still reads, solves, passes its intent checks
// and its recorded route still replays.
// Build: npx esbuild test/intent.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/intent.cjs && node test/intent.cjs
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { execFileSync } from "child_process";
import { LEVEL_SPECIALS } from "../src/29-portal/world";
import { levelProblem, levelText, planProblem, roomFromLevel, type LevelFile } from "../src/ours/level";
import { solve } from "../src/levels/solver";
import { checksOf, replay, type CheckRun } from "../src/levels/checks";
import { evalIntent, intentProbes, recordedRoute, withoutPortals } from "../src/levels/intent";
import { packageProposal, proposalProblem, proposalText, variantOf, type LevelProposal } from "../src/levels/levelProposal";
import * as L from "../src/levels/store";
import * as P from "../src/levels/proposals";

let fails = 0;
const check = (ok: boolean, what: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
  if (!ok) fails++;
};
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const ROOT = path.resolve(__dirname, "..");
const PROPS = path.join(ROOT, "levels/proposals");

// ---- the published level proposals (the draft's, for the rest of the test)
const files = fs.existsSync(PROPS) ? fs.readdirSync(PROPS).flatMap((d) => fs.readdirSync(path.join(PROPS, d)).filter((f) => f.endsWith(".level-proposal.json")).map((f) => path.join(PROPS, d, f))) : [];
check(files.length > 0, "there is at least one whole-level proposal", String(files.length));
let draft: LevelProposal | null = null;
for (const f of files) {
  const text = fs.readFileSync(f, "utf8");
  const p = JSON.parse(text) as LevelProposal;
  const bad = proposalProblem(p);
  check(!bad, `${path.relative(ROOT, f)} reads as a level proposal`, bad ?? `${p.level}, ${p.variants.length} variant(s)`);
  if (bad) continue;
  check(proposalText(p) === text, `${path.relative(ROOT, f)} is as the writer writes it`);
  check(path.basename(path.dirname(f)) === p.level, `${path.relative(ROOT, f)} is in its level's folder`);
  for (const v of p.variants) {
    const l = v.level;
    const room = roomFromLevel(l, LEVEL_SPECIALS);
    const r = solve({ level: l, room, probes: intentProbes(l) });
    const intent = evalIntent(l, room, r);
    check(r.exit.reachable && r.exit.pairs === v.solver.pairs, `${p.level} ${v.id}: the solver still finds the exit, in the pairs it sent`, `${r.exit.pairs} pair(s), sent ${v.solver.pairs}`);
    check(intent.length > 0 && intent.every((x) => x.ok), `${p.level} ${v.id}: every intent check passes`, intent.map((x) => `${x.id} ${x.ok ? "ok" : "FAILS: " + x.detail}`).join("; "));
    const route = checksOf(l).find((c) => c.id === v.route.check) as CheckRun | undefined;
    const res = route ? replay(l, room, route) : null;
    check(!!res?.ok && route!.by === "agent", `${p.level} ${v.id}: its recorded route replays (an agent's run)`, res?.detail ?? "no route check");
    check(levelText(l) === levelText(JSON.parse(levelText(l))), `${p.level} ${v.id}: its level writes back byte for byte`);
  }
  if (p.level.startsWith("draft-")) draft = p;
}
if (!draft) {
  check(false, "the draft proposal (draft-…) is there");
  process.exit(1);
}
const A = clone(variantOf(draft, "A")!.level);

// ---- the plan in the file: written as a block, read back the same; its shape checked
{
  const t = levelText(A);
  check(/\n  "plan": \{\n    "brief": \[/.test(t) && t.indexOf('"plan"') < t.indexOf('"grid"'), "the plan is written after the note, one key a line");
  check(levelText(JSON.parse(t)) === t, "a level with a plan reads and writes back byte for byte");
  check(planProblem(undefined) === null && planProblem(A.plan) === null, "a good plan (or none) has no problem");
  check(!!planProblem({ brief: "one line" }), "a brief that isn't a list of lines is a problem", String(planProblem({ brief: "one line" })));
  check(!!planProblem({ intent: [{ id: "x", text: "t", kind: "flies" }] }), "an unknown intent kind is a problem");
  check(!!planProblem({ intent: [{ id: "x", text: "t", kind: "portalOnly" }] }), "portalOnly without `at` is a problem");
  const b = clone(A);
  (b.plan as unknown as { brief: unknown }).brief = 3;
  check(!!levelProblem(b), "levelProblem reads the plan too", String(levelProblem(b)));
  const cis = fs.readFileSync(path.join(ROOT, "levels/cistern.level.json"), "utf8");
  check(levelText(JSON.parse(cis)) === cis && !/"plan"/.test(cis), "the cistern (no plan) writes back byte for byte");
}

// ---- each kind of intent check, passing and failing
{
  const room = roomFromLevel(A, LEVEL_SPECIALS);
  const ledge = A.plan!.intent!.find((c) => c.kind === "portalOnly")!.at!;
  const l = clone(A);
  l.plan!.intent = [
    { id: "p1", text: "at least one pair", kind: "pairs", min: 1 },
    { id: "p0", text: "no pair at all", kind: "pairs", max: 0 },
    { id: "only", text: "the ledge only by portal", kind: "portalOnly", at: ledge },
    { id: "floor", text: "the floor is reached", kind: "reach", at: [0, 0, 2] },
    { id: "nofloor", text: "the floor is never reached", kind: "reach", at: [0, 0, 2], expect: false },
    { id: "floor-only", text: "the floor only by portal", kind: "portalOnly", at: [0, 0, 2] },
    { id: "soft", text: "no soft-locks", kind: "noSoftlock" },
    // (stepping in, out over the ledge: since the movement fix of 13 Dec the body comes out onto the ledge, not into it)
    { id: "step", text: "the route steps onto a floor portal", kind: "route", by: "floor portal" },
    { id: "fling", text: "the route flings out of a floor portal", kind: "route", by: "fall" }
  ];
  const r = solve({ level: l, room, probes: intentProbes(l) });
  const res = new Map(evalIntent(l, room, r).map((x) => [x.id, x]));
  const want: Record<string, boolean> = { p1: true, p0: false, only: true, floor: true, nofloor: false, "floor-only": false, soft: true, step: true, fling: false };
  for (const [id, ok] of Object.entries(want)) check(res.get(id)?.ok === ok, `intent ${id}: ${ok ? "passes" : "fails"} as it should`, res.get(id)?.detail);
  const bare = withoutPortals(l);
  check(bare.pieces.every((p) => (p as { refuse?: boolean }).refuse === true), "without portals: every piece refuses one");
}

// ---- the recorded route: the solver's route as a run that replays
{
  const room = roomFromLevel(A, LEVEL_SPECIALS);
  const r = solve({ level: A, room });
  const rr = recordedRoute(A, room, r, "x");
  check(!!rr.run && rr.run.shots.length === 2 * (r.exit.pairs ?? 0) && rr.run.goal === "exit", "the solver's route becomes a run with two shots a pair, to the exit", rr.tried.join("; "));
}

// ---- packaging: what it refuses, what it keeps
{
  const inp = (levels: { id: string; level: LevelFile; keep?: { move: string; why: string }[] }[]) => ({ title: "t", why: "w", variants: levels.map((v) => ({ ...v, label: v.id })), taken: ["cistern", "gym"] });
  const ok = packageProposal(inp([{ id: "A", level: A }]));
  check(!!ok.proposal && ok.proposal.variants[0].route.check === "route-solver", "one variant packages, its route kept as a check", ok.refused.join("; ") || ok.warnings.join("; "));
  check(!!ok.proposal && checksOf(ok.proposal.variants[0].level).filter((c) => c.id === "route-solver").length === 1, "packaging again replaces the old route, not adds another");
  const noPlan = clone(A);
  delete noPlan.plan;
  check(!packageProposal(inp([{ id: "A", level: noPlan }])).proposal, "refused: no brief, no intent checks");
  const wants0 = clone(A);
  wants0.plan!.intent!.push({ id: "none", text: "no portal needed", kind: "pairs", max: 0 });
  const f0 = packageProposal(inp([{ id: "A", level: wants0 }]));
  check(!f0.proposal && f0.refused.some((s) => s.includes('"none"')), "refused: an intent check fails", f0.refused.join("; "));
  const shut = clone(A);
  for (const p of shut.pieces) (p as { refuse?: boolean }).refuse = true;
  const f1 = packageProposal(inp([{ id: "A", level: shut }]));
  check(!f1.proposal && f1.refused.some((s) => s.includes("can't reach the exit")), "refused: the solver can't reach the exit", f1.refused.join("; "));
  const f2 = packageProposal(inp([{ id: "A", level: A, keep: [{ move: "no such move", why: "x" }] }]));
  check(!f2.proposal && f2.refused.some((s) => s.includes("none the solver found")), "refused: a kept shortcut the solver didn't find", f2.refused.join("; "));
  const f3 = packageProposal({ ...inp([{ id: "A", level: A }]), taken: ["draft-ledge"] });
  check(!f3.proposal, "refused: a level of that id is in the registry already");
  const other = clone(A);
  other.plan!.brief = ["Another brief."];
  const f4 = packageProposal(inp([{ id: "A", level: A }, { id: "B", level: other }]));
  check(!f4.proposal && f4.refused.some((s) => s.includes("brief")), "refused: variants answer different briefs", f4.refused.join("; "));
}

// ---- the tools: proposeLevel (dry run, refusing) and addLevel taking a proposal's variant
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "intent-"));
  const run = (tool: string, ...a: string[]) => {
    try {
      return { code: 0, out: execFileSync("node", [path.join(ROOT, "tools", tool), ...a], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) };
    } catch (e) {
      const x = e as { status: number; stdout: string; stderr: string };
      return { code: x.status, out: x.stdout + x.stderr };
    }
  };
  for (const t of ["proposeLevel", "addLevel"]) execFileSync("npx", ["esbuild", `tools/${t}.ts`, "--bundle", "--platform=node", "--format=cjs", "--alias:three/webgpu=three", `--outfile=tools/${t}.cjs`, "--log-level=warning"], { cwd: ROOT });
  const fa = path.join(tmp, "a.level.json");
  fs.writeFileSync(fa, levelText(A));
  const d = run("proposeLevel.cjs", fa);
  check(d.code === 0 && /a dry run/.test(d.out) && /PASS intent/.test(d.out), "proposeLevel: a level file alone, a dry run", d.out.split("\n").slice(-3).join(" | "));
  const fb = path.join(tmp, "b.level.json");
  fs.writeFileSync(fb, levelText(clone({ ...A, plan: { ...A.plan, intent: [...A.plan!.intent!, { id: "none", text: "no portal needed", kind: "pairs", max: 0 }] } } as LevelFile)));
  const e = run("proposeLevel.cjs", fb, "--write");
  check(e.code === 1 && /Refused: .*"none"/.test(e.out), "proposeLevel: refuses (and writes nothing) when an intent check fails", e.out.split("\n").filter((s) => s.startsWith("Refused")).join(" | "));
  const rel = path.relative(ROOT, files.find((f) => f.includes(draft!.level))!);
  const a1 = run("addLevel.cjs", rel);
  check(a1.code === 1 && /--variant/.test(a1.out), "addLevel: a proposal of two variants needs --variant");
  const a2 = run("addLevel.cjs", rel, "--variant", "A");
  check(a2.code === 0 && /hidden/.test(a2.out) && /a dry run/.test(a2.out), "addLevel: --variant A adds it hidden (dry run)", a2.out.split("\n")[1]);
  const a3 = run("addLevel.cjs", "levels/cistern.level.json", "--replace");
  const line = JSON.parse((a3.out.match(/levels\/index\.json: (\{.*\})/) ?? [, "{}"])[1]);
  check(a3.code === 0 && line.stage === "Polish" && line.hidden === false && line.links?.length === 1, "addLevel --replace of the start level keeps its stage, shown and links (dry run)", JSON.stringify(line));
}

// ---- Copy for Claude: the role and the brief; pins keep their camera
{
  L.reset();
  P.setRole("build");
  L.edit((l) => void (l.plan = { brief: ["Line one.", "Line two."] }));
  const t = P.claudeText();
  check(/What I want from you: Build blockout/.test(t) && /The brief \(the level's plan\.brief\): Line one\. \/ Line two\./.test(t), "Copy for Claude says the role and the brief", t.split("\n").slice(1, 3).join(" | "));
  check(P.ownerChanges().changes.some((c) => c.op === "set" && c.path === "plan"), "the plan travels in the change list like any edit");
  P.setRole("suggest");
  check(/Suggest: comments only/.test(P.claudeText()), "another role, another line");
  const id = P.dropPin([1, 0.7, 2], undefined, { position: [0, 2, 5], target: [1, 0.7, 2], fov: 60 });
  P.setPin(id, (p) => void (p.text = "look here"));
  const pin = P.ownerChanges().pins?.find((p) => p.id === id);
  check(!!pin?.view && pin.view.position[2] === 5 && pin.view.target[0] === 1, "a pin keeps the camera it was dropped from, and sends it", JSON.stringify(pin?.view));
  P.removePin(id);
  L.reset();
}

// ---- a level proposal opened again (the menu, a #proposal= link) keeps the owner's edits and Accept
{
  const mem = new Map<string, string>();
  const g = globalThis as any;
  const had = g.localStorage;
  g.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, String(v)), removeItem: (k: string) => void mem.delete(k) };
  const id = draft!.level;
  const copy = () => JSON.parse(JSON.parse(mem.get("portals-levels")!).levels[id]) as LevelFile;
  const kept = () => JSON.parse(mem.get("portals-level-review")!).levels[id].levelProp;
  P.openLevelProposalFrom(draft!, "1", "f");
  check(copy().label === A.label && kept().state === "open" && kept().variant === "A", "opened: variant A is the working copy, open");
  L.keepLevel({ ...copy(), label: "Edited here" });
  const st = JSON.parse(mem.get("portals-level-review")!);
  st.levels[id].levelProp.state = "accepted";
  mem.set("portals-level-review", JSON.stringify(st));
  P.openLevelProposalFrom(draft!, "1", "f");
  check(copy().label === "Edited here" && kept().state === "accepted", "opened again: the edits and the Accept stay", `${copy().label}, ${kept().state}`);
  let asked = "";
  P.ask.confirm = (m) => ((asked = m), false);
  const v2 = clone(draft!);
  v2.title = (v2.title ?? "") + " (v2)";
  P.openLevelProposalFrom(v2, "1", "f");
  check(!!asked && copy().label === "Edited here" && kept().state === "accepted", "another version: asked first; No keeps it", asked);
  P.ask.confirm = () => true;
  P.openLevelProposalFrom(v2, "1", "f");
  check(copy().label === A.label && kept().state === "open" && kept().p.title === v2.title, "Yes replaces it");
  P.openLevelProposalFrom(v2, "1", "f", "B", true);
  check(kept().variant === "B", "another variant on the page replaces it without asking again");
  L.forgetLevel(id);
  g.localStorage = had;
}

console.log(fails ? `\n${fails} FAILED` : "\nall passed");
process.exit(fails ? 1 : 0);
