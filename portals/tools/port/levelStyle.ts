// Studio M5, run once: (1) each level's room light that is its style's own is left out of its file (so it follows the
// style, data/styles/<style>.json), any that differs kept as its `look`; (2) the cistern's sounds, the drips and the bed
// that were ours/cisternSound.ts and index.tsx's CisternEars in code, written into its file as `sounds`, and the same
// two as the cistern style's sounds (a level in the style with none of its own). Each level is checked to build the
// same room (every number of the light it had) before it is written, through levelText.
// npx esbuild tools/levelStyle.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/levelStyle.cjs && node tools/levelStyle.cjs [--write]
import * as fs from "fs";
import * as path from "path";
import { levelText, lookMigrated, withLight, type LevelFile, type LevelSound } from "../src/ours/level";
import { dataText } from "../src/shared/data/table";

const W = process.argv.includes("--write");
const root = path.resolve(__dirname, "..");
// The cistern's sounds as the code had them (cisternSound.ts, index.tsx CisternEars), as data.
export const CISTERN_SOUNDS: LevelSound[] = [
  {
    id: "bed",
    kind: "zone",
    label: "The hall: its bed and echo",
    bed: "sound:cistern-ambience",
    gain: 0.4,
    group: "cisternBed",
    reverb: "cistern",
    wet: 1,
    fade: 2,
    priority: 0,
    note: "Everywhere in the level (no box): the stereo bed under the placed sounds (wind through the doorway, birds far outside; no water) at 0.4, and the cistern's long dark echo. Was index.tsx's CisternEars."
  },
  {
    id: "drips",
    kind: "emitter",
    label: "Drops from the roof",
    under: { holes: ["collapse", "oculus"], weights: [0.6, 0.4], land: "floor" },
    files: ["sound:cistern-drips"],
    play: "random",
    interval: [0.7, 3.3],
    first: 0.8,
    again: { chance: 0.2, after: [0.12, 0.42] },
    gain: [0.16, 0.38],
    pitch: [0.8, 1.25],
    distance: { ref: 1.2, rolloff: 1.1, max: 40 },
    wet: 0.75,
    group: "drips",
    fade: 2.5,
    note: "One drop at a time, only under the holes (most under the collapse, some through the oculus), landing in the water or on the wet walk; now and then a second just after. Was ours/cisternSound.ts."
  }
];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
for (const f of ["cistern", "gym"]) {
  const file = path.join(root, "levels", `${f}.level.json`);
  const text0 = fs.readFileSync(file, "utf8");
  const l0 = JSON.parse(text0) as LevelFile;
  let l = lookMigrated(l0);
  if (f === "cistern" && !l.sounds) l = { ...l, sounds: CISTERN_SOUNDS };
  // the light it builds with is the light it had
  const a = withLight(l0).room, b = withLight(l).room;
  for (const k of ["sun", "fill", "sky", "shafts", "air", "wind", "exposure"] as const) if (!same(a[k], b[k])) throw new Error(`${f}: room.${k} would change: ${JSON.stringify(a[k])} -> ${JSON.stringify(b[k])}`);
  const text = levelText(l);
  console.log(`${f}: ${text0.length} -> ${text.length} bytes; look ${JSON.stringify(l.look ?? null)}; sounds ${(l.sounds ?? []).length}`);
  if (W && text !== text0) fs.writeFileSync(file, text);
}
// the style's own sounds: the same two
const sfile = path.join(root, "data", "styles", "cistern.json");
const sf = JSON.parse(fs.readFileSync(sfile, "utf8"));
if (!same(sf.data.sound.sounds, CISTERN_SOUNDS)) {
  sf.data.sound.sounds = CISTERN_SOUNDS;
  sf.notes.sound = "The echo its sounds go into (29-portal/sound.ts reverbRoom), and the sounds of a level in the style that has none of its own (the cistern's drips and bed; the cistern's own file has them too).";
  const t = dataText(sf);
  console.log(`style cistern: sounds ${CISTERN_SOUNDS.length}`);
  if (W) fs.writeFileSync(sfile, t);
}
if (!W) console.log("(dry run: --write to write)");
