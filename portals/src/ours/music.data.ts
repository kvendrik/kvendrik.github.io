// The music's table (data/music.json; DATA.md): the piece the game plays and each layer's level (1 = as written).
// music.ts plays it; the Workshop's Music section is made from this schema.
import file from "../../data/music.json";
import { defineTable } from "../shared/data/table";
// @ts-expect-error plain JS module
import { LAYERS, PIECES } from "./audio.js";

// the short name, for a segment a third of the sidebar wide: "Hall", "Cistern", "Shrine"
export const pieceShort = (name: string) => name.replace(/^(The|Sunken) /, "");
const pieces = PIECES as { id: string; name: string; note?: string }[];
export const MUSIC = defineTable<{ piece: string; layers: Record<string, number> }>(
  {
    id: "music", file: "data/music.json", label: "Music", page: "workshop", version: 1,
    schema: {
      piece: { type: "enum", label: "Piece the game plays", default: "hall", options: pieces.map((p) => ({ value: p.id, label: pieceShort(p.name), help: p.note })) },
      layers: {
        type: "object", label: "Layers", help: "each layer's level in the piece, 1 = as written",
        fields: Object.fromEntries((LAYERS as string[]).map((l) => [l, { type: "number", label: l[0].toUpperCase() + l.slice(1), unit: "×", min: 0, max: 2, step: 0.05, default: 1, show: { scale: 100, unit: "%" } }]))
      }
    }
  },
  file
);
