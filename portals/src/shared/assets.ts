// The asset catalogue (ASSETS.md): every shipped model, texture, sound, voice line, piece of music and clip, by a
// permanent typed id ("model:knife", "sound:steps", "voice:weird", "clip:intro"). The id never changes; the path is just
// a field of the entry (port/assets/registry.json, bundled at build time like the level files: no fetch).
//
// Code names an asset only through these helpers, with the id written out as a string literal, so tools/refs.mjs can find
// every use with a regex ("used by"), and tools/check.mjs can say when one is missing, of the wrong kind or an old alias:
//   asset("voice:weird")                 its file, as the page loads it ("sounds/voice-weird.mp3")
//   asset("sound:steps", "dry-03")       one file of a set, by its name without the extension
//   assetFiles("sound:steps")            all of a set's files, in the registry's order
//   assetEntry("model:knife")            the whole entry (source, licence, changes, tags, note, viewer…)
//   assetIds("clip")                     every id of a kind, in the registry's order
// File paths are relative to the page, as the game always wrote them: "sounds/…" and "models/…" (the release moves both
// under assets/ and rewrites the strings), "assets/<room>/…" for the rest.
import registry from "../../assets/registry.json";

export type AssetKind = "model" | "tex" | "sound" | "voice" | "music" | "clip" | "font" | "image";
export type AssetSource = {
  site: string; // freesound, sketchfab, polyhaven, ambientcg, elevenlabs, own, own-copy…
  licence: string; // an SPDX id (CC0-1.0, CC-BY-4.0, MIT, OFL-1.1…), LicenseRef-<name>, or UNKNOWN
  title?: string;
  author?: string;
  authorUrl?: string;
  url?: string;
  retrieved?: string; // YYYY-MM-DD, set at import (not known for the assets that came before the registry)
  note?: string;
  // a set or mix made from several recordings or scans under the same licence: each with the files cut from it
  parts?: { title?: string; label?: string; author?: string; authorUrl?: string; url?: string; files?: string[] }[];
};
export type AssetViewer = {
  group: string;
  kind: "gltf" | "knife" | "hands";
  scale?: number;
  scaleNote?: string;
  rot?: [number, number, number];
  view?: [number, number];
  float?: number;
  aim?: number;
};
// A model's import record (ASSETS.md "Import records", src/shared/modelImport.ts): the choices (scale and rot as the
// Models page shows it, a set of parts, collision, whether portals land on it, its budget) and the numbers measured from
// the file by tools/modelRecords.mjs (height, size in metres; pivot, the bottom-centre in file units; triangles…).
export type AssetImport = {
  scale?: number;
  scaleNote?: string;
  rot?: [number, number, number];
  set?: boolean;
  collision?: "box" | "none" | { min: [number, number, number]; max: [number, number, number] };
  portals?: boolean;
  class?: "background" | "room" | "hero";
  budget?: { tris: number; tex: number; bytes: number };
  accept?: Record<string, string>;
  note?: string;
  height?: number;
  size?: [number, number, number];
  pivot?: [number, number, number];
  origin?: number;
  parts?: [number, number, number][];
  stats?: { tris: number; verts: number; meshes: number; tex: number; bytes: number };
  thumb?: string;
};
export type AssetEntry = {
  id: string;
  kind: AssetKind;
  label: string;
  files: string[];
  shipped?: false; // in the working copy but not published (release/exclude.json)
  module?: string; // made in code: the source file that makes it (music, clips, the procedural hands)
  source: AssetSource;
  changes?: string;
  transcript?: string;
  tags?: string[];
  credits: string; // the credits.md section it is listed in (models, textures, voice, sounds), or prose / none
  licenceFile?: string;
  note?: string;
  viewer?: AssetViewer; // shown on the Models page
  import?: AssetImport; // a model's import record
};
type Registry = { format: string; version: number; aliases: { from: string; to: string }[]; entries: AssetEntry[] };

const REG = registry as unknown as Registry;
export const ASSETS: readonly AssetEntry[] = REG.entries;
const BY_ID = new Map(ASSETS.map((e) => [e.id, e]));
const ALIAS = new Map(REG.aliases.map((a) => [a.from, a.to]));

// An id to its entry, through the aliases left by a rename (the check reports any still in use). Unknown: an error,
// loud and at once, never a silent missing file.
export function assetEntry(id: string): AssetEntry {
  let e = BY_ID.get(id);
  for (let n = 0; !e && ALIAS.has(id) && n < 8; n++) e = BY_ID.get((id = ALIAS.get(id) as string));
  if (!e) throw new Error(`asset: no asset "${id}" in assets/registry.json`);
  return e;
}
const stem = (f: string) => f.replace(/^.*\//, "").replace(/\.(gltf\.json|[a-z0-9]+)$/i, "");
export function asset(id: string, name?: string): string {
  const e = assetEntry(id);
  if (name === undefined) {
    if (!e.files.length) throw new Error(`asset: "${id}" has no file (it is made in code: ${e.module ?? "?"})`);
    return e.files[0];
  }
  const f = e.files.find((x) => stem(x) === name);
  if (!f) throw new Error(`asset: "${id}" has no file "${name}"`);
  return f;
}
export const assetFiles = (id: string): string[] => assetEntry(id).files.slice();
export const assetIds = (kind?: AssetKind): string[] => ASSETS.filter((e) => !kind || e.kind === kind).map((e) => e.id);
export const hasAsset = (id: string): boolean => BY_ID.has(id) || ALIAS.has(id);
