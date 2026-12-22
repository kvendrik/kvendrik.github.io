// The Workshop's old per-setting keys (before the studio's store) are taken over as its unsaved changes even when another
// page opened first and the store already exists (DATA.md, "The override layer"); a page that owns nothing makes no
// store; it happens once, so Reset all doesn't bring them back. Pages as in test/sync.ts (test/syncPage.ts bundled per page).
// Build: npx esbuild test/oldSettings.ts --bundle --platform=node --format=cjs --outfile=test/oldSettings.cjs && node test/oldSettings.cjs
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

const mem = new Map<string, string>();
const g = globalThis as any;
g.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, String(v)), removeItem: (k: string) => void mem.delete(k) };
g.window = { addEventListener() {} };

let fails = 0;
const check = (ok: boolean, what: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
  if (!ok) fails++;
};
const tick = () => new Promise((r) => setTimeout(r, 30));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "portals-old-"));
const esbuild = require(path.join(__dirname, "..", "node_modules", "esbuild"));
const pages: any[] = [];
function page(name: string) {
  const out = path.join(dir, name + ".cjs");
  esbuild.buildSync({ entryPoints: [path.join(__dirname, "syncPage.ts")], bundle: true, platform: "node", format: "cjs", outfile: out, logLevel: "error" });
  const p = require(out);
  pages.push(p);
  return p;
}
const OWNS = ["mix", "music", "body", "choices"];

(async () => {
  try {
    // the owner's tuning from before the store, in this browser
    mem.set("portal-mix", JSON.stringify({ steps: 0.5 }));
    mem.set("tw-piece", JSON.stringify("cistern"));
    mem.set("portal.bodyFeel", JSON.stringify({ bob: false, breath: true, strength: 1 }));
    mem.set("power-sound", "B");

    // a game tab and the Levels page open first: they own none of the Workshop's tables
    const game = page("game");
    game.studio.join("game");
    const levels = page("levels");
    levels.studio.join("levels");
    await tick();
    check(!mem.has("portals-studio"), "a page with nothing to keep makes no store");

    // the store as the old publish() left it ({"v":1,"tables":{}}), and another page's own table in it
    mem.set("portals-studio", JSON.stringify({ v: 1, tables: { castTiming: { set: { x: 1 } } } }));
    const ws = page("workshop");
    ws.takeOldSettings();
    ws.studio.join("workshop", { owns: OWNS });
    await tick();
    const live = (t: string) => ws.tableById(t).live;
    check(live("mix").steps === 0.5 && live("music").piece === "cistern" && live("body").bob === false && live("choices").powerSound === "B", "the old keys are taken over though the store existed", JSON.stringify({ steps: live("mix").steps, piece: live("music").piece, bob: live("body").bob, ps: live("choices").powerSound }));
    check(ws.studio.count() === 4, "as 4 unsaved changes", String(ws.studio.count()));
    check(!!JSON.parse(mem.get("portals-studio")!).tables.castTiming, "another page's table in the store is kept");
    check(game.tableById("mix").live.steps === 0.5, "and the open game plays them");

    // Reset all, then the Workshop opens again: the old keys are not taken over a second time
    ws.studio.reset();
    await tick();
    const ws2 = page("workshop2");
    ws2.takeOldSettings();
    ws2.studio.join("workshop", { owns: OWNS });
    await tick();
    check(ws2.tableById("mix").live.steps === 1 && ws2.tableById("music").live.piece === "hall", "after Reset all they don't come back");

    // a browser whose store already holds the Workshop's tables: left as it is
    mem.clear();
    mem.set("portal-mix", JSON.stringify({ steps: 0.5 }));
    mem.set("portals-studio", JSON.stringify({ v: 1, tables: { mix: { set: { steps: 0.7 } } } }));
    const ws3 = page("workshop3");
    ws3.takeOldSettings();
    check(JSON.parse(mem.get("portals-studio")!).tables.mix.set.steps === 0.7, "a store that holds the Workshop's own is not overwritten");
  } finally {
    for (const f of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, f));
    fs.rmdirSync(dir);
  }
  console.log(fails ? `\n${fails} FAILED` : "\nall passed");
  process.exit(fails ? 1 : 0);
})();
