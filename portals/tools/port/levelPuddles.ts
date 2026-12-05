// Levels, M7: puts the cistern's puddles (room.tsx wetFor's list for the cistern) into its level file as
// `room.puddles` ([x, z, size] each, in the code's order; every number the same), so the Levels page can move them and
// the game reads them from the file. Nothing else changes. Written through levelText. Run once (it refuses a file that
// already has them):
// npx esbuild tools/levelPuddles.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/levelPuddles.cjs && node tools/levelPuddles.cjs
import * as fs from "fs";
import * as path from "path";
import { levelText, type LevelFile } from "../src/ours/level";
import { puddlesFromCode } from "../src/ours/propsFromCode";

const file = path.resolve(__dirname, "../levels/cistern.level.json");
const text0 = fs.readFileSync(file, "utf8");
const level = JSON.parse(text0) as LevelFile;
const room = level.room as LevelFile["room"] & { puddles?: number[][] };
if (room.puddles) throw new Error("this file already has puddles: nothing to do");
room.puddles = puddlesFromCode();
const text = levelText(level);
const back = (JSON.parse(text) as { room: { puddles: number[][] } }).room.puddles;
if (!puddlesFromCode().every((p, i) => p.every((v, k) => Object.is(v, back[i][k])))) throw new Error("the puddles read back different");
const rest = JSON.parse(text) as LevelFile & { room: { puddles?: unknown } };
delete rest.room.puddles;
if (levelText(rest) !== text0) throw new Error("something else changed");
fs.writeFileSync(file, text);
console.log(`${back.length} puddles added to room.puddles. Wrote ${file} (${text.length} bytes).`);
