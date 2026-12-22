// What a level may cost (the studio, M6; LEVELS.md "Budgets"). The game holds one level at a time (ours/levelSlot.ts),
// so each level is held to what the cistern costs today, with headroom: triangles, texture memory on the GPU, draw calls
// and what is downloaded. A level may set its own in its file (`budget`), and accept going over one with a note
// (`over: { "<key>": "<why>" }`); left out, the defaults below.
//
// What a level uses (`assetsOf`): what its file names (refs.json's `level:<id>`: its props, its triggers' lines and
// clips), what its style draws everything with (STYLE_ASSETS: the cistern style's stone, sand, moss and bark, its sound),
// what the game carries in every level (GAME_CODE: the hands, the knife, the portals' and the body's sounds, the voice),
// and what code places in that one level by its id (LEVEL_CODE: the cistern's dressing). tools/links.ts sums them from
// the files (a model's triangles from its glTF, a texture's pixels from its header, every file's size) and the check
// (tools/checks/60-links.mjs) warns past a budget and errors at release unless the level accepts it with a note; the
// Levels page's graph shows the same numbers (levels/budgets.json, written by the check and bundled into the page).
//
// The numbers are estimates made the same way for every level: the room's boxes at 12 triangles each and every model
// once per piece that places it; textures at the High tier's size (2k), four bytes a pixel and a third more for mips;
// draw calls as the studio's foot line estimates them (metrics.ts budgetOf). Measured in the browser the cistern is about
// 620k triangles, 70 draw calls and 190 MB of textures (RESEARCH.md §20; tools/membudget.js); these are its estimates.
import type { LevelFile } from "../ours/level";

export type BudgetKey = "tris" | "textureMB" | "draws" | "downloadMB";
export const BUDGET_KEYS: { k: BudgetKey; label: string; unit: string }[] = [
  { k: "tris", label: "Triangles", unit: "" },
  { k: "textureMB", label: "Texture memory", unit: "MB" },
  { k: "draws", label: "Draw calls", unit: "" },
  { k: "downloadMB", label: "Download", unit: "MB" }
];
export type Usage = Record<BudgetKey, number>;
// The defaults: the cistern's own estimates (tools/links.ts, 6 Dec: 308k triangles, 418 MB of textures at 2k, 155 of
// them the side chamber's carvings, 71 draw calls, 48 MB to download) with about a quarter more room, rounded.
export const BUDGET_DEFAULT: Usage = { tris: 400000, textureMB: 520, draws: 90, downloadMB: 62 };

// Every level carries these (the code that makes the hands, the portals' and the body's sounds, the story's voice).
export const GAME_CODE = ["src/ours/handsRig.tsx", "src/29-portal/sound.ts", "src/ours/moments.ts", "src/ours/intro.ts", "src/ours/bodySound.ts", "src/ours/swarm.tsx", "src/ours/doorLoop.ts"];
// A style's look: the code that draws it and the textures room.tsx loads for it.
export const STYLE_ASSETS: Record<string, { code: string[]; ids: string[] }> = {
  cistern: { code: ["src/29-portal/cistern.ts", "src/ours/cisternSound.ts"], ids: ["tex:sand", "tex:moss003", "tex:bark-brown-02"] }
};
// What code places in one level by its id (the cistern's own dressing: ferns, moss, stones, the old props).
export const LEVEL_CODE: Record<string, string[]> = {
  cistern: ["src/29-portal/envprops.ts", "src/ours/propsFromCode.ts", "src/ours/cisternMoss.ts"]
};
// A special piece's own code.
export const SPECIAL_CODE: Record<string, string> = { "special:side-chamber": "src/29-portal/sideChamber.ts" }; // (its carvings)

type RefsMap = Record<string, { uses?: string[] } | undefined>;
// The asset ids a level uses, each with how many times it is placed (a prop per piece; anything else once).
export function assetsOf(level: LevelFile, refs: RefsMap, byFile: (file: string) => string | null = () => null): Map<string, number> {
  const out = new Map<string, number>();
  const add = (id: string, n = 1) => out.set(id, Math.max(out.get(id) ?? 0, n));
  const code = (f: string) => (refs[`code:${f}`]?.uses ?? []).forEach((id) => add(id));
  for (const id of refs[`level:${level.id}`]?.uses ?? []) add(id);
  GAME_CODE.forEach(code);
  const style = STYLE_ASSETS[level.style ?? level.room.name] ?? STYLE_ASSETS.cistern;
  style.code.forEach(code);
  style.ids.forEach((id) => add(id));
  (LEVEL_CODE[level.id] ?? []).forEach(code);
  for (const p of level.pieces) if (SPECIAL_CODE[p.kit]) code(SPECIAL_CODE[p.kit]);
  // props: each piece places its model once more
  const props = new Map<string, number>();
  for (const p of level.pieces) {
    const f = (p as { params?: { file?: string } }).params?.file;
    if (p.kit !== "prop" || !f) continue;
    const id = byFile(f);
    if (id) props.set(id, (props.get(id) ?? 0) + 1);
  }
  for (const [id, n] of props) add(id, n);
  return out;
}

export type Facts = { tris: number; textureMB: number; downloadMB: number; files: string[]; images: string[] };
// The level's usage from its assets' facts (unique files and images counted once; a model's triangles once per place).
export function usageOf(level: LevelFile, assets: Map<string, number>, facts: (id: string) => Facts | null, boxes: number, draws: number, sizes: (file: string) => { bytes: number; gpuMB: number }): Usage {
  let tris = boxes * 12;
  const files = new Set<string>(), images = new Set<string>();
  for (const [id, n] of assets) {
    const f = facts(id);
    if (!f) continue;
    tris += f.tris * n;
    f.files.forEach((x) => files.add(x));
    f.images.forEach((x) => images.add(x));
  }
  let bytes = 0, gpu = 0;
  for (const f of files) bytes += sizes(f).bytes;
  for (const i of images) gpu += sizes(i).gpuMB;
  void level;
  return { tris: Math.round(tris), textureMB: +gpu.toFixed(1), draws, downloadMB: +(bytes / 1048576).toFixed(1) };
}

export type BudgetFinding = { k: BudgetKey; used: number; limit: number; accepted?: string };
// The level's budget: its own where it says, the defaults otherwise.
export const budgetFor = (level: Pick<LevelFile, "budget">): Usage => ({ ...BUDGET_DEFAULT, ...Object.fromEntries(BUDGET_KEYS.filter(({ k }) => typeof level.budget?.[k] === "number").map(({ k }) => [k, level.budget![k] as number])) });
// What is over its budget; `accepted`: the level's note for going over (an exception the release lets through).
export function overBudget(level: Pick<LevelFile, "budget">, u: Usage): BudgetFinding[] {
  const b = budgetFor(level);
  const over = level.budget?.over ?? {};
  return BUDGET_KEYS.filter(({ k }) => u[k] > b[k]).map(({ k }) => {
    const note = typeof over[k] === "string" && over[k].trim() ? over[k].trim() : undefined;
    return note ? { k, used: u[k], limit: b[k], accepted: note } : { k, used: u[k], limit: b[k] };
  });
}
// The studio's file of every level's usage (levels/budgets.json: tools/links.ts --write, which the check runs; the
// Levels page bundles it, so it shows the numbers of the last check before the page was built).
export type BudgetsFile = { format: "portals-level-budgets"; version: 1; note?: string; levels: Record<string, { usage: Usage; budget: Usage; over: BudgetFinding[] }> };
