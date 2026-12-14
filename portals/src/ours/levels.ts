// The level registry (the studio, LEVELS.md "The level registry"): levels/index.json lists every level of the game, and
// each level is its own file, levels/<id>.level.json. Both are bundled (esbuild: the index as JSON, the files by a
// pattern, so a new level is one file dropped in and one line in the index; no fetch, no CSP change). The game opens in
// the index's `start` level (the cistern); any other is played by its id in the address, `?level=<id>`, hidden or not
// (a hidden level is never reached from the game itself). The game has one level slot (world.ts CISTERN_ROOM and
// CISTERN, levelLive.ts): a level is played by putting it there before anything is built (levelSlot.ts putLevel; kept
// apart so this module stays light: the Levels page's store and the node tests read the registry without the game's story).
import index from "../../levels/index.json";
import type { LevelFile } from "./level";
import { levelProblem } from "./level";

export type LevelStage = "Plan" | "Blockout" | "Played" | "Look" | "Light" | "Sound" | "Polish" | "Ready";
export const STAGES: LevelStage[] = ["Plan", "Blockout", "Played", "Look", "Light", "Sound", "Polish", "Ready"];
// One level's line in the index. `links`: where its doorways lead, a chain first, `{ from, to, oneWay?, flag?, note? }`
// each ("cistern:exit" → "stair-hall:entry"; ours/levelLinks.ts, LEVELS.md "Links between levels").
export type LevelLinkRef = { from: string; to: string; oneWay?: boolean; flag?: string; note?: string };
export type LevelEntry = { id: string; label: string; style: string; stage: LevelStage | string; hidden?: boolean; links: LevelLinkRef[]; note?: string };
export type LevelIndex = { format: "portals-levels"; version: number; start: string; note?: string; levels: LevelEntry[] };

export const LEVEL_INDEX = index as unknown as LevelIndex;
export const ID_RE = /^[a-z][a-z0-9-]{1,39}$/;
// The game's own rooms' names: a level can't be called one of them (the room keeps the level's id as its name).
export const RESERVED = ["hall", "gallery", "night", "court", "stairhall", "level", "new"];

declare const require: (id: string) => unknown;
// A level's file as bundled, or null when there is none of that id.
export function bundledLevel(id: string): LevelFile | null {
  if (!ID_RE.test(id)) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const l = require(`../../levels/${id}.level.json`) as LevelFile;
    return levelProblem(l) ? null : (l as LevelFile);
  } catch {
    return null;
  }
}
export const entryOf = (id: string) => LEVEL_INDEX.levels.find((l) => l.id === id);
export const startLevelId = () => LEVEL_INDEX.start ?? "cistern";
// The level the game opens in. (Which level plays an opening is the level's own `opening` now: Studio M4, clipBind.ts.)
export const isStartLevel = (l: LevelFile) => l.id === startLevelId();

// The index's line for a level (what an agent adds to levels/index.json for a new one; the page's export writes it).
// A level's stage: its file's, else its line in levels/index.json (the shipped cistern's file says none: Polish), else
// Blockout (a level made here).
export const stageFor = (l: LevelFile): LevelStage | string => l.stage ?? entryOf(l.id)?.stage ?? "Blockout";
export const entryFor = (l: LevelFile, hidden = true): LevelEntry => ({ id: l.id, label: l.label, style: l.style ?? l.room.name, stage: l.stage ?? "Blockout", hidden, links: [] });
// The index's text: one level a line, so a diff shows the level that changed.
export function indexText(x: LevelIndex) {
  const flat = (v: unknown): string =>
    Array.isArray(v) ? "[" + v.map(flat).join(", ") + "]" : v && typeof v === "object" ? "{ " + Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${flat(x)}`).join(", ") + " }" : JSON.stringify(v);
  const line = (e: LevelEntry) => "    " + flat(e);
  return `{\n  "format": "portals-levels",\n  "version": ${x.version},\n  "start": ${JSON.stringify(x.start)},\n${x.note ? `  "note": ${JSON.stringify(x.note)},\n` : ""}  "levels": [\n${x.levels.map(line).join(",\n")}\n  ]\n}\n`;
}

// `?level=<id>` in the game's address: that level, if it is one (hidden ones too). Null: the start level, as always.
export function levelFromAddress(search = typeof location === "undefined" ? "" : location.search): LevelFile | null {
  const id = new URLSearchParams(search).get("level");
  if (!id || id === startLevelId()) return null;
  return bundledLevel(id);
}
