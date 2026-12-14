// Studio 1b: the data files (DATA.md). Every file passes its schema and is exactly what the writer writes (so a page's
// Save and the tool's diff cleanly); the Workshop's tables hold the values the code held before (test/clips.ts checks
// the clips' frames); a change list made from edits, written as text, read back and applied gives the edited data;
// a change against an older value is a conflict and one out of range is refused; the override layer counts, saves and
// resets as the pages need.
// Build: npx esbuild test/data.ts --bundle --platform=node --format=cjs --outfile=test/data.cjs && node test/data.cjs
import * as fs from "fs";
import * as path from "path";

// a browser's storage, for the override layer (studio.ts)
const mem = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, String(v)), removeItem: (k: string) => void mem.delete(k) };

import { ALL_TABLES } from "../src/shared/data/registry";
import { clone, dataRev, dataText, diffData, getAt, setAt, tableById, type DataFile } from "../src/shared/data/table";
import { applyToFile, listText, makeList, readList } from "../src/shared/data/changes";
import { validate } from "../src/shared/data/schema";
import { studio } from "../src/shared/data/studio";
import { folder, saveToFolder } from "../src/shared/data/save";
import { MIX_GROUPS } from "../src/ours/mix.data";

let fails = 0;
const check = (ok: boolean, what: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
  if (!ok) fails++;
};
const ROOT = path.join(__dirname, "..");
const read = (file: string) => fs.readFileSync(path.join(ROOT, file), "utf8");

// ---- every file
for (const t of ALL_TABLES) {
  const text = read(t.file);
  const f = JSON.parse(text) as DataFile;
  check(t.problems.length === 0, `${t.file}: passes its schema, its table and version, its rev`, t.problems.join("; "));
  check(dataText(f) === text, `${t.file}: written exactly as the writer writes it`);
  check(JSON.stringify(t.live) === JSON.stringify(t.bundled), `${t.file}: the game reads what the file says`);
}

// ---- the Workshop's tables: the values the code held (the clips: test/clips.ts)
const mix = tableById("mix")!, music = tableById("music")!, body = tableById("body")!, choices = tableById("choices")!;
check(MIX_GROUPS.every((g) => mix.bundled[g.id] === 1) && Object.keys(mix.bundled).length === 18, "mix: every group at 1 (as designed), 18 groups");
check(music.bundled.piece === "hall" && JSON.stringify(music.bundled.layers) === JSON.stringify({ drone: 1, pads: 1, bells: 1, wind: 1 }), "music: The Hall, every layer at 1");
check(JSON.stringify(body.bundled) === JSON.stringify({ bob: true, breath: true, strength: 1 }), "body: bob and breathing on, strength 1");
check(JSON.stringify(choices.bundled) === JSON.stringify({ powerSound: "A", powerMoment: "discover" }), "choices: power sound A, the designed moment");

// ---- a change list: made from edits, as text, read back, applied
{
  const intro = tableById("intro")!;
  const edited = clone(intro.bundled) as Record<string, any>;
  edited.sayPlace = 6.1;
  edited.keys[2].yaw = 0.7;
  edited.keys.push({ t: 10.5, yaw: -0.2, pitch: 0.1 });
  const m = clone(mix.bundled) as Record<string, any>;
  m.steps = 0.8;
  const ch = [...diffData(intro.schema, intro.bundled, edited).map((d) => ({ ...d, table: "intro" })), ...diffData(mix.schema, mix.bundled, m).map((d) => ({ ...d, table: "mix", why: "Workshop › Mixer › Footsteps: 100% → 80%" }))];
  check(ch.length === 3 && ch.some((c) => c.path === "keys") && ch.some((c) => c.path === "sayPlace") && ch.some((c) => c.path === "steps"), "the smallest paths: a value, a whole list whose length changed", ch.map((c) => c.path).join(", "));
  const list = makeList(ch, { intro: intro.rev, mix: mix.rev }, { by: "test" });
  const back = readList("here it is:\n```\n" + listText(list) + "```\n");
  check(typeof back !== "string" && JSON.stringify(back) === JSON.stringify(list), "the list's text reads back the same (with words round it)");
  const fi = JSON.parse(read(intro.file)) as DataFile, fm = JSON.parse(read(mix.file)) as DataFile;
  const ri = applyToFile(intro, fi, list.changes), rm = applyToFile(mix, fm, list.changes);
  check(ri.outcomes.every((o) => o.state === "applied") && JSON.stringify(ri.file.data) === JSON.stringify(edited) && !ri.problems.length, "applied to the opening's file: exactly the edited data");
  check(rm.outcomes.every((o) => o.state === "applied") && (rm.file.data as any).steps === 0.8 && rm.file.rev === dataRev(rm.file.data), "applied to the mixer's file, its rev worked out");
  const again = applyToFile(mix, rm.file, list.changes);
  check(again.outcomes.every((o) => o.state === "already"), "applied twice: already so, nothing changes");
  const stale = clone(fm);
  (stale.data as any).steps = 0.9;
  check(applyToFile(mix, stale, list.changes).outcomes.some((o) => o.state === "conflict"), "a change whose `from` the file no longer holds is a conflict");
  const big = makeList([{ table: "mix", path: "steps", from: 1, to: 7 }], { mix: mix.rev });
  check(applyToFile(mix, fm, big.changes).problems.length > 0, "a value out of its range is refused (the schema)", applyToFile(mix, fm, big.changes).problems[0]);
  const optional = makeList([{ table: "cast", path: "closePlacedDur", to: 0.3 }], { cast: tableById("cast")!.rev });
  const rc = applyToFile(tableById("cast")!, JSON.parse(read("data/cast.json")), optional.changes);
  check(rc.outcomes[0].state === "applied" && !rc.problems.length && (rc.file.data as any).closePlacedDur === 0.3, "a field the file leaves out (the game falls back) is added");
  check(validate(mix.schema, { ...mix.bundled, extra: 1 }).length === 1, "a field not in the schema is refused");
}

// ---- the override layer, as a page uses it
{
  studio.join("workshop", { owns: ["mix", "music", "body", "choices"] });
  check(studio.count() === 0, "joined: nothing unsaved");
  studio.set("mix", "steps", 0.8);
  studio.set("music", "piece", "cistern");
  check((mix.live as any).steps === 0.8 && studio.count() === 2, "two edits: in the live values, 2 unsaved", String(studio.count()));
  const kept = JSON.parse(mem.get("portals-studio") ?? "{}");
  check(kept.tables?.mix?.set?.steps === 0.8 && kept.tables?.music?.set?.piece === "cistern", "kept in this browser as table → path → value");
  const p = studio.pending();
  check(p.some((d) => d.table === "mix" && d.path === "steps" && d.from === 1 && d.to === 0.8), "pending: each with what the file has and what it would get");
  studio.markSaved("mix", dataRev(studio.wanted("mix")), studio.wanted("mix")!, "folder");
  check(studio.count() === 1 && (mix.live as any).steps === 0.8 && studio.baseAt("mix", "steps") === 0.8, "saved: no longer counted, still played until a build bundles it");
  studio.reset("music");
  check((music.live as any).piece === "hall" && studio.count() === 0, "reset: back to the file");
  studio.reset("mix");
  check((mix.live as any).steps === 0.8, "reset after a save: back to what was saved, not the old file");
  const g = getAt(mix.live, "steps");
  setAt(mix.live as any, "steps", 1);
  check(g === 0.8 && getAt(mix.live, "steps") === 1, "paths read and write the live values in place");
  // the next load comes with a build of something else than what was saved (the list applied differently)
  const st = JSON.parse(mem.get("portals-studio")!);
  check(st.tables.mix.saved?.built === mix.rev, "the save notes the build it was made on");
  st.tables.mix.saved.built = "0badbeef";
  mem.set("portals-studio", JSON.stringify(st));
  studio.join("workshop", { owns: ["mix", "music", "body", "choices"] });
  check(studio.savedNote("mix") === null && studio.count() === 1 && studio.baseAt("mix", "steps") === 1, "a different build: the save note goes, what still differs is unsaved again");
  studio.reset();
  check((mix.live as any).steps === 1 && studio.count() === 0 && !JSON.parse(mem.get("portals-studio")!).tables.mix, "and Reset all goes to the new file");
}

// ---- Save into a folder: a hand edit that left the file's written rev as it was is not overwritten
(async () => {
  const files = new Map<string, string>([["data/mix.json", read("data/mix.json")]]);
  const dir = (pre: string): any => ({
    getDirectoryHandle: async (n: string) => dir(pre + n + "/"),
    getFileHandle: async (n: string, o?: { create?: boolean }) => {
      const k = pre + n;
      if (!files.has(k) && !o?.create) throw new Error("not there");
      return {
        getFile: async () => ({ text: async () => files.get(k)! }),
        createWritable: async () => {
          let buf = "";
          return { write: async (t: string) => void (buf += t), close: async () => void files.set(k, buf) };
        }
      };
    }
  });
  Object.assign(folder, { state: "ready", root: dir(""), where: "data", name: "repo" });
  const other = Object.keys(mix.bundled).find((k) => k !== "steps")!;
  const hand = JSON.parse(files.get("data/mix.json")!);
  hand.data[other] = 0.6; // edited by hand; "rev" left as it was
  files.set("data/mix.json", JSON.stringify(hand, null, 2) + "\n");
  studio.set("mix", "steps", 0.8);
  const r = await saveToFolder();
  const after = JSON.parse(files.get("data/mix.json")!);
  check(r.written.length === 1 && after.data.steps === 0.8 && after.data[other] === 0.6, "Save to folder keeps a hand edit the written rev doesn't show", JSON.stringify({ r, steps: after.data.steps, [other]: after.data[other] }));
  check(after.rev === dataRev(after.data), "and writes the file's true rev");
  console.log(fails ? `\n${fails} FAILED` : "\nall passed");
  process.exit(fails ? 1 : 0);
})();
