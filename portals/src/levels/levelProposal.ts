// Whole-level proposals (Studio M7, LEVELS.md "Whole-level proposals"): an agent sends a whole new level for review, as
// one or more variants on the same brief (A, B…). Each variant carries the level file (its plan in it, the recorded
// route in its checks), the solver's report, the intent checks' results, the recorded route's replay, and the shortcuts
// the solver found that the agent decided to keep, each with why. `packageProposal` makes one and refuses (writing
// nothing) when a variant doesn't build, the solver can't find the exit, an intent check fails, or the route doesn't
// replay. Published at levels/proposals/<id>/<n>.level-proposal.json beside the change lists (the release lists both in
// levels/proposals/index.json); the Levels page opens one, plays each variant, and accepts one (an agent then adds it
// with tools/addLevel.ts) or rejects it.
//
// Pure: no DOM, no React, no renderer. tools/proposeLevel.ts, tools/addLevel.ts, the page (proposals.ts) and
// test/intent.ts use it.
import { LEVEL_SPECIALS } from "../29-portal/world";
import { boxesOf, levelProblem, levelText, roomFromLevel, type LevelFile } from "../ours/level";
import { idProblem, mandatoryProblem } from "./templates";
import { solve, SOLVER_VERSION, type RouteLeg } from "./solver";
import { checksOf, playRev, type LevelCheck } from "./checks";
import { evalIntent, intentOf, intentProbes, recordedRoute, shortcutsOf, type IntentResult } from "./intent";

export const LEVEL_PROPOSAL_FORMAT = "portals-level-proposal";
export const LEVEL_PROPOSAL_VERSION = 1;
export const ROLES = ["suggest", "propose", "build", "finish"] as const;
export type Role = (typeof ROLES)[number];

export type SolverReport = { version: number; rev: string; reachable: boolean; pairs: number | null; shots: number | null; zeroPortal: boolean; unreachable: number; softlocks: number; route: RouteLeg[]; warnings: string[] };
export type ProposalVariant = {
  id: string;
  label: string;
  why?: string;
  solver: SolverReport;
  intent: IntentResult[];
  // the recorded route: the id of its check in the level's `checks`, and how its replay went
  route: { check: string; detail: string };
  // the portal moves off the shortest route the agent keeps, each with why; `found`: every one the solver found
  shortcuts: { move: string; why: string }[];
  found: string[];
  level: LevelFile;
};
export type LevelProposal = {
  format: typeof LEVEL_PROPOSAL_FORMAT;
  version: number;
  level: string; // the id the level gets
  by: string;
  role: Role;
  title: string;
  why: string;
  brief: string[]; // the brief both variants answer (their plans say it too)
  variants: ProposalVariant[];
};

export function proposalProblem(x: unknown): string | null {
  const p = x as Partial<LevelProposal>;
  if (!p || typeof p !== "object") return "Not a level proposal";
  if (p.format !== LEVEL_PROPOSAL_FORMAT) return `Not a level proposal (format "${String(p.format)}")`;
  if (p.version !== LEVEL_PROPOSAL_VERSION) return `Level proposal version ${String(p.version)}: this reads ${LEVEL_PROPOSAL_VERSION}`;
  if (typeof p.level !== "string" || !Array.isArray(p.variants) || !p.variants.length) return "A level proposal needs its level's id and at least one variant";
  const ids = new Set<string>();
  for (const v of p.variants) {
    if (!v || typeof v.id !== "string" || !v.level) return "A variant needs an id and its level";
    if (ids.has(v.id)) return `Two variants called "${v.id}"`;
    ids.add(v.id);
    if (v.level.id !== p.level) return `Variant ${v.id} is the level "${v.level.id}", not "${p.level}"`;
    const lp = levelProblem(v.level);
    if (lp) return `Variant ${v.id}: ${lp}`;
  }
  return null;
}
export const variantOf = (p: LevelProposal, id?: string) => p.variants.find((v) => v.id === id) ?? (id ? undefined : p.variants[0]);

export type ProposalInput = {
  title: string;
  why: string;
  by?: string;
  variants: { id: string; label: string; why?: string; level: LevelFile; keep?: { move: string; why: string }[] }[];
  taken?: string[]; // level ids already in the registry
};
// Package the variants as one proposal, or say why not (every reason, per variant).
export function packageProposal(inp: ProposalInput, log: (s: string) => void = () => {}): { proposal: LevelProposal | null; refused: string[]; warnings: string[] } {
  const refused: string[] = [];
  const warnings: string[] = [];
  const first = inp.variants[0]?.level;
  if (!first) return { proposal: null, refused: ["no variants"], warnings };
  const id = first.id;
  const idErr = idProblem(id, inp.taken ?? []);
  if (idErr) refused.push(`${id}: ${idErr}`);
  const brief = first.plan?.brief ?? [];
  if (!brief.length) refused.push("the level has no brief (plan.brief): write the owner's two lines first");
  const out: ProposalVariant[] = [];
  for (const v of inp.variants) {
    const l = JSON.parse(JSON.stringify(v.level)) as LevelFile;
    const no = (m: string) => refused.push(`variant ${v.id}: ${m}`);
    if (l.id !== id) {
      no(`its id is "${l.id}"; every variant is the same level ("${id}")`);
      continue;
    }
    const p = levelProblem(l) ?? mandatoryProblem(l);
    if (p) {
      no(p);
      continue;
    }
    try {
      boxesOf(l, LEVEL_SPECIALS);
    } catch (e) {
      no(`it doesn't build: ${(e as Error).message}`);
      continue;
    }
    if (JSON.stringify(l.plan?.brief ?? []) !== JSON.stringify(brief)) no("its brief differs from the first variant's: variants answer the same brief");
    if (!intentOf(l).length) no("its plan has no intent checks (plan.intent): say what the level means to ask");
    // (an old route of ours goes; the owner's runs stay)
    (l as { checks?: LevelCheck[] }).checks = checksOf(l).filter((c) => c.id !== "route-solver");
    if (!(l as { checks?: LevelCheck[] }).checks!.length) delete (l as { checks?: LevelCheck[] }).checks;
    const room = roomFromLevel(l, LEVEL_SPECIALS);
    const r = solve({ level: l, room, probes: intentProbes(l) });
    log(`variant ${v.id}: ${r.exit.reachable ? `exit reachable, ${r.exit.pairs} pair(s)` : r.exit.found ? "EXIT NOT REACHABLE" : "NO EXIT"} (${r.ms} ms)`);
    if (!r.exit.found) {
      no("the solver finds no exit (spots.exit)");
      continue;
    }
    if (!r.exit.reachable) {
      no("the solver can't reach the exit from the start");
      continue;
    }
    const intent = evalIntent(l, room, r);
    for (const x of intent) log(`  ${x.ok ? "PASS" : "FAIL"} intent ${x.id}: ${x.text} (${x.detail})`);
    for (const x of intent.filter((i) => !i.ok)) no(`intent check "${x.id}" fails: ${x.text} (${x.detail})`);
    const rev = playRev(l);
    const rr = recordedRoute(l, room, r, rev);
    log(`  route: ${rr.tried.join("; ")}`);
    if (!rr.run) {
      no(`the solver's route doesn't replay (${rr.tried.join("; ")})`);
      continue;
    }
    (l as { checks?: LevelCheck[] }).checks = [...checksOf(l), rr.run];
    const found = shortcutsOf(r);
    const kept: { move: string; why: string }[] = [];
    for (const k of v.keep ?? []) {
      const hit = found.filter((m) => m.includes(k.move));
      if (!hit.length) no(`kept shortcut "${k.move}" is none the solver found (it found: ${found.join(" | ") || "none"})`);
      else if (!k.why?.trim()) no(`kept shortcut "${k.move}" needs a why`);
      else for (const m of hit) kept.push({ move: m, why: k.why });
    }
    const loose = found.filter((m) => !kept.some((k) => k.move === m));
    if (loose.length) warnings.push(`variant ${v.id}: ${loose.length} portal move(s) off the shortest route not kept with a why (change the level, or keep them): ${loose.join(" | ")}`);
    if (r.exit.zeroPortal) warnings.push(`variant ${v.id}: the exit is reachable without a portal`);
    out.push({
      id: v.id,
      label: v.label,
      ...(v.why ? { why: v.why } : {}),
      solver: { version: SOLVER_VERSION, rev, reachable: r.exit.reachable, pairs: r.exit.pairs, shots: r.exit.shots, zeroPortal: r.exit.zeroPortal, unreachable: r.regions.unreachable.length, softlocks: r.regions.softlock.length, route: r.route, warnings: r.warnings },
      intent,
      route: { check: rr.run.id, detail: rr.result!.detail },
      shortcuts: kept,
      found,
      level: JSON.parse(levelText(l)) as LevelFile
    });
  }
  if (refused.length) return { proposal: null, refused, warnings };
  return { proposal: { format: LEVEL_PROPOSAL_FORMAT, version: LEVEL_PROPOSAL_VERSION, level: id, by: inp.by ?? "agent", role: "build", title: inp.title, why: inp.why, brief, variants: out }, refused, warnings };
}

// The file's text: the proposal's own fields one a line, each variant's report compact and its level as the level
// writer writes it (so a level reads the same in its proposal as in its file).
export function proposalText(p: LevelProposal): string {
  const head = (["format", "version", "level", "by", "role", "title", "why", "brief"] as const).map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(p[k])}`);
  const variant = (v: ProposalVariant) => {
    const keys = Object.keys(v).filter((k) => k !== "level") as (keyof ProposalVariant)[];
    const lines = keys.map((k) => `      ${JSON.stringify(k)}: ${JSON.stringify(v[k])}`);
    const lvl = levelText(v.level).trimEnd().split("\n").map((s, i) => (i ? "      " + s : s)).join("\n");
    return "    {\n" + [...lines, `      "level": ${lvl}`].join(",\n") + "\n    }";
  };
  return "{\n" + [...head, `  "variants": [\n${p.variants.map(variant).join(",\n")}\n  ]`].join(",\n") + "\n}\n";
}
