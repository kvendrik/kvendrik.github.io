// Every level plays (LEVELS.md "Checks, stages and the gate"): for each levels/<id>.level.json the reachability solver
// finds the exit, and every recorded check in it passes when replayed; a level at Ready must also pass the gate (a run
// recorded in Play on its current revision, passing). Builds tools/solve.ts (the solver the Levels page runs in its
// worker) and runs it on each level with --json.
//   error: the exit can't be reached; a recorded check fails; a level at Ready without what Ready needs
//   warn:  unreachable places or soft-locks; a stage past Played with no run recorded on this revision; reachable
//          without a portal (a hidden level, the Gym, only notes it)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ORDER = ["Plan", "Blockout", "Played", "Look", "Light", "Sound", "Polish", "Ready"];

export default {
  id: "levels-play",
  title: "Every level's exit is reachable and its recorded checks pass",
  run(ctx, report) {
    const PORT = ctx.paths.PORT;
    if (!ctx.levels.length) return report.info("no-levels", "no level files here");
    const esbuild = path.join(PORT, "node_modules", ".bin", "esbuild");
    if (!fs.existsSync(esbuild)) return report.warn("no-esbuild", "esbuild isn't installed (npm ci in port/): the levels weren't solved");
    let index = { levels: [] };
    try {
      index = JSON.parse(fs.readFileSync(path.join(PORT, "levels", "index.json"), "utf8"));
    } catch {
      /* stage from the files only */
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "portals-solve-"));
    const out = path.join(dir, "solve.cjs");
    try {
      execFileSync(esbuild, ["tools/solve.ts", "--bundle", "--platform=node", "--format=cjs", "--alias:three/webgpu=three", `--outfile=${out}`, "--log-level=error"], { cwd: PORT });
      for (const { id, file, json } of ctx.levels) {
        const where = path.relative(PORT, file);
        let text;
        try {
          text = execFileSync("node", [out, file, "--json"], { cwd: PORT, encoding: "utf8", maxBuffer: 64 << 20 });
        } catch (e) {
          text = String(e.stdout ?? "");
          if (!text.trim().startsWith("{")) {
            report.error("solve-failed", `${id}: ${String(e.stderr || e.message).trim().split("\n")[0]}`, where);
            continue;
          }
        }
        const { solve: r, checks, gate } = JSON.parse(text);
        const entry = (index.levels ?? []).find((e) => e.id === id);
        const stage = json.stage ?? entry?.stage ?? "Blockout";
        const hidden = !!entry?.hidden;
        if (!r.exit.found) report.error("no-exit", `${id}: the level names no exit, or there is no floor just through it`, where);
        else if (!r.exit.reachable) report.error("exit-unreachable", `${id}: the solver finds no way from the start to the exit`, where);
        else report.info("exit", `${id}: exit reachable, ${r.exit.pairs} portal pair(s) at fewest (${r.ms} ms)`, where);
        if (r.exit.zeroPortal) (hidden ? report.info : report.warn)("no-portal-needed", `${id}: the exit is reachable without a portal`, where);
        for (const x of r.regions.unreachable) report.warn("unreachable", `${id}: ${x.piece} (${x.cells} cells at ${x.at.join(", ")}) can't be reached`, where);
        for (const x of r.regions.softlock) report.warn("soft-lock", `${id}: ${x.piece} (${x.cells} cells at ${x.at.join(", ")}) is reached but leads nowhere: no way on to the exit`, where);
        for (const c of checks) if (!c.ok) report.error("check-fails", `${id}: "${c.name}" ${c.detail}${c.current ? "" : " (recorded on an older revision)"}`, where);
        const i = ORDER.indexOf(stage);
        if (i >= ORDER.indexOf("Played") && !gate.played) report.warn("not-played", `${id}: stage ${stage}, but no run recorded in Play on this revision (${gate.rev})`, where);
        if (stage === "Ready" && gate.ready) report.error("not-ready", `${id}: stage Ready, but ${gate.ready.replace(/^Ready /, "it ")}`, where);
      }
    } finally {
      if (fs.existsSync(out)) fs.unlinkSync(out);
      fs.rmdirSync(dir);
    }
  },
};
