// The stages and the Ready gate (LEVELS.md "Checks, stages and the gate"). A level goes Plan → Blockout → Played → Look →
// Light → Sound → Polish → Ready (its `stage`, in its file and its line in levels/index.json).
//   - Played (and every stage after it) needs a clear run recorded in Play on the level's current play revision (a
//     check `by: "play"`, kind run, saved with "Save as check"): the blockout has been played through to the exit as it
//     stands. A box moved after makes a new revision and the run is old: play it again.
//   - Ready (and being linked from a shown level: linkProblem below) needs more: the solver finds the exit, and a recorded run on
//     the current revision passes when it is replayed.
// Going back down is always allowed. Pure: the page (checksUi.tsx), tools/solve.ts and tools/checks/40-levels.mjs use it.
import { STAGES, stageFor, type LevelStage } from "../ours/levels";
import type { LevelFile } from "../ours/level";
import { checksOf, playRev, type CheckResult, type CheckRun } from "./checks";
import { linkFindings, type LinkOf, type LinkWorld } from "../ours/levelLinks";

export const stageIndex = (s: string | undefined) => {
  const i = STAGES.indexOf((s ?? "Blockout") as LevelStage);
  return i < 0 ? STAGES.indexOf("Blockout") : i;
};
// the runs recorded in Play on the level as it stands
export const playedRuns = (level: LevelFile, rev = playRev(level)) =>
  checksOf(level).filter((c): c is CheckRun => c.kind === "run" && c.by === "play" && c.rev === rev && (c.expect ?? "reach") === "reach" && c.goal === "exit");
export const isPlayed = (level: LevelFile) => playedRuns(level).length > 0;

export type GateFacts = { exitFound: boolean | null; results: CheckResult[] | null };
// Why the level can't be put at `to` (null: it can). `facts`: the solver's answer and the checks replayed (null while
// they're still being worked out, which refuses Ready until they're in).
export function stageProblem(level: LevelFile, to: LevelStage, facts: GateFacts): string | null {
  const i = stageIndex(to), from = stageIndex(stageFor(level));
  if (i <= from || i < stageIndex("Played")) return null;
  if (!isPlayed(level)) return `${to} needs the blockout played: play it through to the exit and "Save as check" (a run recorded on this revision)`;
  if (to !== "Ready") return null;
  return readyProblem(level, facts);
}
// Ready, and linkable from another level: the solver finds the exit and a recorded run on this revision passes.
export function readyProblem(level: LevelFile, facts: GateFacts): string | null {
  if (facts.exitFound === null || facts.results === null) return "Ready waits for the solver and the checks to finish";
  if (!facts.exitFound) return "Ready needs the solver to find the exit";
  const rev = playRev(level);
  const runs = new Set(playedRuns(level, rev).map((c) => c.id));
  if (!runs.size) return "Ready needs a run recorded in Play on this revision";
  if (!facts.results.some((r) => runs.has(r.id) && r.ok)) return "Ready needs a recorded run on this revision that passes when replayed";
  return null;
}
// Being linked to (LEVELS.md "Links between levels"): why a link can't stand, or null. Both doorways there and the same
// (size and outside: ours/levelLinks.ts doorwayMismatch), and a level that isn't Ready can't be linked from a shown
// level; hidden to hidden is allowed (testing), as is a link the game follows only under a flag (`?links=<flag>`).
// `facts`: the target's solver answer and replayed checks, when known (then Ready's own gate must pass too).
export function linkProblem(link: LinkOf, world: LinkWorld, facts?: (id: string) => GateFacts | null): string | null {
  const ready = (id: string) => {
    const l = world.level(id);
    if (!l) return `no level "${id}"`;
    const stage = l.stage ?? world.entry(id)?.stage ?? "Blockout";
    if (stage !== "Ready") return `${id} is at ${stage}`;
    const f = facts?.(id);
    return f ? readyProblem(l, f) : null;
  };
  const bad = linkFindings(link, world, ready).find((f) => f.level === "error");
  return bad ? bad.message : null;
}
