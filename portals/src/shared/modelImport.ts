// Models in levels (Studio M3; ASSETS.md "Import records", LEVELS.md "Props: kinds and collision"): a placed model's
// file, its import record, and the box a prop's kind gives it. Pure (no renderer, no DOM): the game (cistern.ts loads
// the props), kits.ts (a prop's boxes), the Levels page, the tests and the tools all use it.
//
// A prop piece names its model by `params.file`: an asset id ("model:lion", what the Levels page's asset drawer writes)
// or, as the cistern's props always have, the stem of a file in assets/cistern/ ("antique_ceramic_vase_01").
//
// Its behaviour is the piece's `kind`, never the mesh's:
//   (left out)  dressing, as every prop was before M3: drawn, no box, nothing to walk into or throw a portal at
//   "static"    solid: one box from its import record (`collision`: its bounds, or a hand box), no portal on it
//   "portals"   solid, and its box takes portals (only where the record says `portals: true` is it offered)
//   "pickup"    drawn, no box (the game has no general pick-up yet: the knife's is a scripted moment; this marks it)
//   "hands"     drawn by the hands, not by the props code: where a thing the hands hold lies (the knife, at the prop a
//               knife clip's `pickup` slot binds: levelClips.ts lays it there). No mesh, no box; its `file` names it
//               ("model:knife") for the catalogue and Used in.
// There is no "physics": the game has no rigid bodies (its collision is boxes), so none is invented.
import { ASSETS, asset, type AssetEntry, type AssetImport } from "./assets";

export type V3 = [number, number, number];
export const PROP_KINDS = ["static", "portals", "pickup", "hands"] as const;
export type PropKind = (typeof PROP_KINDS)[number];
export const isPropKind = (k: unknown): k is PropKind => typeof k === "string" && (PROP_KINDS as readonly string[]).includes(k);
export const PROP_KIND_LABEL: Record<PropKind | "dressing", string> = {
  dressing: "Dressing (no collision)",
  static: "Static (solid)",
  portals: "Takes portals (solid)",
  pickup: "Pick-up (no collision)",
  hands: "Drawn by the hands (the knife)",
};
// Whether the props code (cistern.ts) draws the piece's model: not for one the hands draw.
export const drawnAsProp = (piece: { kind?: unknown }) => piece.kind !== "hands";

const CISTERN_ROOT = "assets/cistern";
const stemOf = (f: string) => f.replace(/^.*\//, "").replace(/\.(gltf\.json|gltf|glb)$/i, "");
const BY_ID = new Map(ASSETS.filter((e) => e.kind === "model").map((e) => [e.id, e]));
const BY_STEM = new Map<string, AssetEntry>();
for (const e of ASSETS) if (e.kind === "model") for (const f of e.files) if (!BY_STEM.has(stemOf(f))) BY_STEM.set(stemOf(f), e);

// The catalogue entry a prop's `file` names (by id, or by its file's stem), or null.
export function modelOfProp(file: unknown): AssetEntry | null {
  if (typeof file !== "string" || !file) return null;
  if (file.startsWith("model:")) return BY_ID.get(file) ?? null;
  return BY_STEM.get(file) ?? null;
}
// The file to load for a prop: an id's file from the catalogue, else the cistern's folder as before.
export function propUrl(file: string): string {
  return file.startsWith("model:") ? asset(file) : `${CISTERN_ROOT}/${file}.gltf.json`;
}
// The models a level can place (the Levels page's drawer): every catalogue model with a file of its own that is shipped
// and drawn as a plain model (not the styled knife, not the hands).
export function placeableModels(): AssetEntry[] {
  return ASSETS.filter((e) => e.kind === "model" && e.files.length > 0 && e.shipped !== false && (e.viewer?.kind ?? "gltf") === "gltf" && !!e.import?.size);
}
export const modelPageLink = (id: string) => `models/#model=${id.replace(/^model:/, "")}`;

// A new prop piece's params for a model dropped at `at` (the floor's point): at its real height, facing the camera's yaw.
export function propParams(e: AssetEntry, at: V3, yaw = 0): Record<string, unknown> {
  const rec = e.import ?? {};
  const h = rec.set && rec.parts?.length ? rec.parts[0][1] : (rec.height ?? 1);
  const p: Record<string, unknown> = { file: e.id, height: round(h, 3), at: at.map((v) => round(v, 4)), yaw: round(yaw, 3) };
  if (rec.set) p.part = 0;
  return p;
}
const round = (v: number, n: number) => Math.round(v * 10 ** n) / 10 ** n;

// ---- the collision box ------------------------------------------------------------------------------------------------
type Params = { file?: string; part?: number; height?: number; across?: number; at?: V3; yaw?: number; tip?: [number, number]; sink?: number; flush?: boolean };
const corners = (min: V3, max: V3): V3[] => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]]);
// tip (Euler x, 0, z, order XYZ, as cistern.ts), then yaw about y
function turn(p: V3, tip: [number, number] | undefined, yaw: number): V3 {
  let [x, y, z] = p;
  if (tip) {
    const [a, c] = tip;
    // R = Rx(a) · Rz(c): z first, then x
    const [cz, sz] = [Math.cos(c), Math.sin(c)];
    [x, y] = [x * cz - y * sz, x * sz + y * cz];
    const [cx, sx] = [Math.cos(a), Math.sin(a)];
    [y, z] = [y * cx - z * sx, y * sx + z * cx];
  }
  const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
  return [x * cy + z * sy, y, -x * sy + z * cy];
}
function aabb(points: V3[]): { min: V3; max: V3 } {
  const min: V3 = [Infinity, Infinity, Infinity], max: V3 = [-Infinity, -Infinity, -Infinity];
  for (const q of points) for (let a = 0; a < 3; a++) (min[a] = Math.min(min[a], q[a])), (max[a] = Math.max(max[a], q[a]));
  return { min, max };
}

// The world box a prop stands in, placed exactly as cistern.ts places its mesh (centred over its base, sized by
// `height` or `across`, tipped, turned, its lowest point on `at` less `sink`, `flush` against a wall), from the import
// record's size (a set: the part's size). With a hand box (`collision: { min, max }`, metres in the model's own frame at
// its record's size, y up from its base, x and z from its middle) that box, placed the same way. Null: no record or no size.
export function propBounds(params: Params, rec: AssetImport | undefined, hand = true): { min: V3; max: V3 } | null {
  if (!rec?.size || !params.at) return null;
  const size: V3 = rec.set && rec.parts?.length && params.part !== undefined ? rec.parts[Math.min(params.part, rec.parts.length - 1)] : rec.size;
  if (!(size[1] > 0)) return null;
  const k = params.height ? params.height / size[1] : (params.across ?? 1) / Math.max(size[0], size[2]);
  const whole: { min: V3; max: V3 } = { min: [-size[0] / 2, 0, -size[2] / 2], max: [size[0] / 2, size[1], size[2] / 2] };
  const own = hand && rec.collision && typeof rec.collision === "object" ? { min: rec.collision.min, max: rec.collision.max } : whole;
  const place = (b: { min: V3; max: V3 }) => aabb(corners(b.min.map((v) => v * k) as V3, b.max.map((v) => v * k) as V3).map((c) => turn(c, params.tip, params.yaw ?? 0)));
  const all = place(whole);
  const box = own === whole ? all : place(own);
  const at = params.at;
  const dy = at[1] - all.min[1] - (params.sink ?? 0);
  const dz = params.flush ? at[2] - all.min[2] - 0.02 : at[2];
  const r = (v: number) => Math.round(v * 1e6) / 1e6;
  return { min: [r(box.min[0] + at[0]), r(box.min[1] + dy), r(box.min[2] + dz)], max: [r(box.max[0] + at[0]), r(box.max[1] + dy), r(box.max[2] + dz)] };
}

// A prop piece's collision: its kind's box, or null (dressing, a pick-up, a model whose record says collision "none").
export function propCollision(piece: { kind?: unknown; params?: Record<string, unknown> }): { min: V3; max: V3; refuse: boolean } | null {
  const kind = piece.kind;
  if (kind !== "static" && kind !== "portals") return null;
  const params = (piece.params ?? {}) as Params;
  const rec = modelOfProp(params.file)?.import;
  if (!rec || rec.collision === "none") return null;
  const b = propBounds(params, rec);
  return b && { ...b, refuse: kind !== "portals" };
}

// The record in words, for the Levels page's inspector and the Models page.
export function importLines(rec: AssetImport | undefined): string[] {
  if (!rec) return ["no import record"];
  const out: string[] = [];
  const m = (v: number) => (v >= 1 ? `${v.toFixed(2)} m` : `${Math.round(v * 100)} cm`);
  if (rec.size) out.push(`${rec.set ? "tallest part " + m(rec.parts?.[0]?.[1] ?? rec.height ?? 0) + "; whole set " : ""}${m(rec.size[0])} × ${m(rec.size[1])} × ${m(rec.size[2])} (w × h × d)`);
  if (rec.scale && rec.scale !== 1) out.push(`file × ${rec.scale}${rec.scaleNote ? `: ${rec.scaleNote}` : ""}`);
  if (rec.rot && rec.rot.some((v) => v)) out.push(`turned ${rec.rot.map((v) => Math.round((v * 180) / Math.PI) + "°").join(", ")} (x, y, z) to rest`);
  if (rec.pivot) out.push(`pivot: bottom-centre${rec.origin && rec.origin > 0.01 ? `, ${m(rec.origin)} from the file's origin` : ", at the file's origin"}`);
  out.push(`collision: ${rec.collision === "none" ? "none" : rec.collision && typeof rec.collision === "object" ? "a hand box" : "its bounds (box)"}${rec.portals ? "; takes portals" : "; no portals"}`);
  if (rec.stats) {
    const b = rec.budget;
    out.push(`${rec.stats.tris.toLocaleString("en")} triangles${b ? ` of ${b.tris.toLocaleString("en")}` : ""} · textures ${rec.stats.tex}px${b ? ` of ${b.tex}` : ""} · ${(rec.stats.bytes / 1e6).toFixed(2)} MB${b ? ` of ${b.bytes / 1e6}` : ""}${rec.class ? ` (${rec.class} budget)` : ""}`);
  }
  for (const [code, why] of Object.entries(rec.accept ?? {})) out.push(`accepted ${code}: ${why}`);
  if (rec.note) out.push(rec.note);
  return out;
}
