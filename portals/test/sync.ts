// Studio 1b: the live link between open pages (DATA.md, "The live link"), in Node: two pages, each its own copy of the
// tables and the override layer (test/syncPage.ts bundled twice), one browser's storage, and Node's BroadcastChannel
// (which delivers between instances as a browser does between tabs). The Workshop's edits reach an open game at once;
// the game doesn't take stored edits when no owner is open (unless ?studio); it says what it shows; Reset reaches it.
// Build: npx esbuild test/sync.ts --bundle --platform=node --format=cjs --outfile=test/sync.cjs && node test/sync.cjs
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

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "portals-sync-"));
const esbuild = require(path.join(__dirname, "..", "node_modules", "esbuild"));
function page(name: string) {
  const out = path.join(dir, name + ".cjs");
  esbuild.buildSync({ entryPoints: [path.join(__dirname, "syncPage.ts")], bundle: true, platform: "node", format: "cjs", outfile: out, logLevel: "error" });
  return require(out);
}

(async () => {
  try {
    // the owner's old session left an edit in this browser; a game tab opens alone
    mem.set("portals-studio", JSON.stringify({ v: 1, tables: { mix: { set: { steps: 0.5 } } } }));
    const game = page("game");
    game.studio.join("game");
    await tick();
    check(game.tableById("mix").live.steps === 1, "a game alone doesn't play stored, unsaved edits");
    const peek = page("peek");
    peek.studio.join("game", { takeStored: true });
    check(peek.tableById("mix").live.steps === 0.5, "?studio: the game takes the stored edits");

    // the Workshop opens: its stored edit comes back and reaches the game
    const ws = page("workshop");
    ws.studio.join("workshop", { owns: ["mix", "music", "body", "choices"] });
    await tick();
    check(ws.tableById("mix").live.steps === 0.5 && ws.studio.count() === 1, "the Workshop takes its stored edit back: 1 unsaved");
    check(game.tableById("mix").live.steps === 0.5, "an open game plays the Workshop's edits");
    ws.studio.set("mix", "steps", 0.8);
    ws.studio.set("music", "piece", "cistern");
    ws.studio.set("music", "layers.bells", 0.4);
    await tick();
    const gm = game.tableById("music").live;
    check(game.tableById("mix").live.steps === 0.8 && gm.piece === "cistern" && gm.layers.bells === 0.4, "each edit reaches the game at once", JSON.stringify({ steps: game.tableById("mix").live.steps, piece: gm.piece, bells: gm.layers.bells }));
    check(game.tableById("music").live.layers === gm.layers && game.studio.count() === 0, "the game's tables stay the same objects; the game counts nothing (it owns nothing)");

    // the game says what it shows
    game.studio.announce({ level: "cistern", room: "cistern" });
    await tick();
    const seen = [...ws.peers.values()].find((p: any) => p.page === "game" && p.showing?.level === "cistern");
    check(!!seen, "the Workshop hears what the game shows", JSON.stringify([...ws.peers.values()]));

    // a game opened later asks and gets them
    const late = page("late");
    late.studio.join("game");
    await tick();
    check(late.tableById("mix").live.steps === 0.8 && late.tableById("music").live.piece === "cistern", "a game opened later gets them when it asks");

    // Reset all on the Workshop
    ws.studio.reset();
    await tick();
    check(game.tableById("mix").live.steps === 1 && game.tableById("music").live.piece === "hall" && game.tableById("music").live.layers.bells === 1, "Reset all reaches the game");
    check(ws.studio.count() === 0 && !JSON.parse(mem.get("portals-studio")!).tables.mix, "nothing unsaved, nothing kept");
  } finally {
    for (const f of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, f));
    fs.rmdirSync(dir);
  }
  console.log(fails ? `\n${fails} FAILED` : "\nall passed");
  process.exit(fails ? 1 : 0);
})();
