// The mixer's table (data/mix.json; DATA.md): each group of sounds' level, a factor on the game's own (1 = as designed,
// 0 to 2), and a master over all of them. mix.ts plays them; the Workshop's Mixer is made from this schema.
import file from "../../data/mix.json";
import { defineTable } from "../shared/data/table";
import type { NumberField } from "../shared/data/schema";

export const MIX_GROUPS = [
  { id: "master", label: "Master", note: "everything below" },
  { id: "music", label: "Music", note: "the score (audio.js, The Hall)" },
  { id: "stairBed", label: "Stair hall ambience", note: "its stereo bed" },
  { id: "cisternBed", label: "Cistern ambience", note: "wind, a far wash" },
  { id: "drips", label: "Cistern drips", note: "drops from the roof" },
  { id: "portal", label: "Portal effects", note: "call, throw, land, link, through, close, peel" },
  { id: "hum", label: "Portal hum", note: "while one is open" },
  { id: "steps", label: "Footsteps", note: "" },
  { id: "land", label: "Landing", note: "after a jump or a drop" },
  { id: "wade", label: "Wading", note: "strides, plunge, stir" },
  { id: "body", label: "Breathing and clothes", note: "breaths, crouch cloth, knee" },
  { id: "door", label: "Stone door", note: "stair hall" },
  { id: "voice", label: "Voice lines", note: "every spoken line" },
  { id: "power", label: "Finding the power", note: "its sound design and the sparks" },
  { id: "marvel", label: "“Oh” moment", note: "first portal: heartbeat, chord" },
  { id: "knife", label: "Knife", note: "pick up, look over, stow, carry" },
  { id: "hint", label: "Hint chime", note: "as each hint appears" },
  { id: "reverb", label: "Reverb (wet)", note: "the hall and cistern echo" }
] as const;
export type MixGroup = (typeof MIX_GROUPS)[number]["id"];

const level = (label: string, help: string): NumberField => ({ type: "number", label, help, unit: "×", min: 0, max: 2, step: 0.05, default: 1, show: { scale: 100, unit: "%" } });
export const MIX = defineTable<Record<MixGroup, number>>(
  { id: "mix", file: "data/mix.json", label: "Mixer", page: "workshop", version: 1, help: "A factor on each group's own level: 100% is as designed.", schema: Object.fromEntries(MIX_GROUPS.map((g) => [g.id, level(g.label, g.note)])) },
  file
);
