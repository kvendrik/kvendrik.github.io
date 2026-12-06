// The cistern's portal routes, checked headless: the game's own walking run in the cistern, with portals thrown by the
// game's own raycast and landing() from where a player would stand, aiming where they would. The checks themselves are
// src/levels/routeSim.ts (the Levels page runs the same ones against the level being edited); this runs them all on the
// shipped level and prints them. Must be 56/56. TRACE=1 prints the flings' paths. Then every level's recorded checks
// (its `checks`: runs saved in Play, an agent's runs and throws; src/levels/checks.ts) replayed the same way: each must
// pass (the Gym's are test/gym.ts's too).
// Build: npx esbuild test/routes.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/routes.cjs
import { CISTERN_ROOM } from "../src/29-portal/world";
import { LEVEL_SPECIALS } from "../src/29-portal/world";
import { routeChecks, type RouteCheck } from "../src/levels/routeSim";
import { bundledLevel, LEVEL_INDEX } from "../src/ours/levels";
import { roomFromLevel } from "../src/ours/level";
import { replayAll } from "../src/levels/checks";

const results: RouteCheck[] = [];
const it = routeChecks({ room: CISTERN_ROOM, trace: false, log: process.env.TRACE ? (s) => console.log(s) : undefined });
for (let r = it.next(); !r.done; r = it.next()) {
  if (!r.value) continue;
  results.push(r.value);
  console.log(`${r.value.ok ? "PASS" : "FAIL"}  ${r.value.name}${r.value.detail ? "  — " + r.value.detail : ""}`);
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
let bad = 0, n = 0;
for (const e of LEVEL_INDEX.levels) {
  const l = bundledLevel(e.id);
  if (!l) continue;
  for (const c of replayAll(l, roomFromLevel(l, LEVEL_SPECIALS))) {
    n++;
    if (!c.ok) bad++;
    if (!c.ok || process.env.ALL) console.log(`${c.ok ? "PASS" : "FAIL"}  ${e.id}: ${c.name}${c.current ? "" : " (older revision)"}  — ${c.detail}`);
  }
}
console.log(`recorded checks: ${n - bad}/${n} passed (every level's)`);
process.exit(failed.length || bad ? 1 : 0);
