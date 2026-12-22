// Studio M5: a level's style as data (data/styles/<style>.json; DATA.md "Styles", LEVELS.md "Styles"). A style is a
// complete look: the light a level in it gets (sun colour and strength, the sky's fill, the sky seen in the holes, the
// shafts, the air, the wind), the defaults for a new lamp, the water (puddles and the holes' sky in them), the dust in
// the shafts, the clouds and leaves, and which echo its sounds go into. A level names its style (`style` in its file)
// and so gets all of it; it may override a few values in its own file (`look: { … }`, the same paths). The game reads
// `lookOf(room)` where the look is chosen (room.tsx, fx.tsx), and roomFromLevel (level.ts) fills a level's light from
// it. The owner tunes a style live on the Levels page (its Style panel, made from this schema): the light follows at
// once, what is built into the room's shaders when the room is next built (the page rebuilds a second after).
// Pure: no React, no renderer (the tools and tests import it).
import cistern from "../../data/styles/cistern.json";
import { defineTable, type Table } from "../shared/data/table";
import type { Field, NumberField, Schema } from "../shared/data/schema";

const n = (label: string, min: number, max: number, step: number, help?: string, unit?: string): NumberField => ({ type: "number", label, min, max, step, ...(help ? { help } : {}), ...(unit ? { unit } : {}) });
const colour = (label: string, help?: string): Field => ({ type: "string", label, ...(help ? { help } : {}) });
const group = (label: string, fields: Record<string, Field>, help?: string): Field => ({ type: "object", label, fields, ...(help ? { help } : {}) });

export const STYLE_SCHEMA: Schema = {
  label: { type: "string", label: "Name" },
  about: { type: "string", label: "What it looks like" },
  light: group("Light", {
    sun: group("Sun", { colour: colour("Colour"), intensity: n("Strength", 0, 40, 0.1), soft: n("Shadow softness", 0, 3, 0.01) }, "The sun's direction is the level's own (room.sun.dir: where its holes are)."),
    fill: group("Fill from the sky", { sky: colour("From above"), ground: colour("From below"), intensity: n("Strength", 0, 4, 0.01) }),
    sky: group("Sky in the holes", { low: colour("Low"), high: colour("High"), glow: n("Glow", 0, 6, 0.05) }),
    shafts: group("Shafts of sun", { colour: colour("Colour"), strength: n("Strength", 0, 3, 0.01) }),
    air: group("Air", { tint: colour("Tint"), amount: n("Haze", 0, 0.3, 0.001) }),
    wind: n("Draught in the plants", 0, 1, 0.005),
    exposure: n("Exposure", 0.3, 3, 0.01, "Kept with the light; the game's exposure is its post stack's (1.15) for now."),
    lamp: group("A new lamp", { colour: colour("Colour"), intensity: n("Strength", 0, 60, 0.1) }, "What “+ Lamp” on the Levels page starts from.")
  }),
  water: group("Water", {
    puddleRoughness: n("Puddle roughness", 0, 1, 0.01, "How sharp the reflections in the standing water are (lower is sharper)."),
    holeSoft: n("Holes' edge in the water", 0, 1, 0.01, "How soft the sky seen through a hole is at its edges, in the water."),
    holeDisc: { type: "boolean", label: "Roof holes as a round disc of sky", help: "In the water, a hole in the roof is a soft round disc, not its square." },
    holeSky: group("The holes' sky in the water", { r: n("Red", 0, 1, 0.005), g: n("Green", 0, 1, 0.005), b: n("Blue", 0, 1, 0.005) }, "The sky seen in a puddle, times these: dim, so it reads as a pale smudge, not a glowing tile."),
    ripples: n("Drops stirring the water under the holes", 0, 2, 0.01),
    lampsInPuddles: { type: "boolean", label: "Lamps seen in the puddles", help: "Off: the lamps stand for light off the sunlit stone, nothing to see in the water." }
  }),
  shafts: group("Shafts", {
    endOnLanding: { type: "boolean", label: "A shaft ends on what it lands on", help: "No lit haze under a deck or gallery." },
    clearNear: n("Clear near the eye", 0, 6, 0.05, "No dust counted within this many metres of the lens.", "m"),
    softSides: n("Soft sides", 0, 2, 0.01)
  }),
  dust: group("Dust", {
    beamsOnly: { type: "boolean", label: "Real dust: only in the beams", help: "Seen almost only where it crosses a shaft, toward the sun; slower, softer, fewer." },
    lensDiscs: n("Discs at the lens", 0, 0.2, 0.005, "The share of motes drawn as soft discs near the lens."),
    lensDim: n("Lens discs' brightness", 0, 2, 0.01),
    glints: n("Glints", 0, 16, 0.1),
    inShade: n("Glow in shade", 0, 0.1, 0.001)
  }),
  sky: group("Sky", { clouds: n("Clouds", 0, 1, 0.01), throughLeaf: n("Sun through the leaves", 0, 1, 0.01) }),
  sound: group("Sound", {
    reverb: { type: "enum", label: "Echo", options: [{ value: "cistern", label: "Cistern: long and dark" }, { value: "hall", label: "Hall" }] },
    sounds: { type: "json", label: "Its sounds", help: "The placed sounds (emitters and zones, LEVELS.md \"Sounds\") of a level in this style that has none of its own; New level copies them into the new file." }
  })
};

export type StyleData = {
  label: string;
  about: string;
  light: {
    sun: { colour: string; intensity: number; soft: number };
    fill: { sky: string; ground: string; intensity: number };
    sky: { low: string; high: string; glow: number };
    shafts: { colour: string; strength: number };
    air: { tint: string; amount: number };
    wind: number;
    exposure: number;
    lamp: { colour: string; intensity: number };
  };
  water: { puddleRoughness: number; holeSoft: number; holeDisc: boolean; holeSky: { r: number; g: number; b: number }; ripples: number; lampsInPuddles: boolean };
  shafts: { endOnLanding: boolean; clearNear: number; softSides: number };
  dust: { beamsOnly: boolean; lensDiscs: number; lensDim: number; glints: number; inShade: number };
  sky: { clouds: number; throughLeaf: number };
  sound: { reverb: "cistern" | "hall"; sounds: unknown[] };
};

const def = (name: string, label: string) => ({ id: `style-${name}`, file: `data/styles/${name}.json`, label: `Style: ${label}`, page: "levels" as const, version: 1, schema: STYLE_SCHEMA });
// Every style, by the name a level gives (`style`). A new style: its file (a copy of cistern.json), a line here.
export const STYLE_TABLES: Record<string, Table<StyleData>> = {
  cistern: defineTable<StyleData>(def("cistern", "Cistern"), cistern)
};
export const styleTable = (name: string | undefined) => (name && Object.prototype.hasOwnProperty.call(STYLE_TABLES, name) ? STYLE_TABLES[name] : null);

// ---- a level's own overrides (`look` in its file): the same paths as the style, deep-merged over it
export type LookOverrides = { [k: string]: unknown };
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
export function mergeLook<T>(base: T, over: LookOverrides | undefined): T {
  if (!over || !Object.keys(over).length) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over)) out[k] = plain(v) && plain(out[k]) ? mergeLook(out[k], v) : v;
  return out as T;
}
// What a `look` has that the style doesn't (a misspelt path): for levelProblem and the check.
export function lookProblems(look: unknown, at = "look"): string[] {
  if (look === undefined) return [];
  if (!plain(look)) return [`${at}: a group of the style's values`];
  const out: string[] = [];
  const walk = (o: Record<string, unknown>, f: Record<string, Field>, path: string) => {
    for (const [k, v] of Object.entries(o)) {
      const sub = f[k];
      if (!sub) out.push(`${path}.${k}: the style has no such value`);
      else if (sub.type === "object") plain(v) ? walk(v, sub.fields, `${path}.${k}`) : out.push(`${path}.${k}: a group`);
      else if (sub.type === "number" && typeof v !== "number") out.push(`${path}.${k}: a number`);
      else if ((sub.type === "string" || sub.type === "enum") && typeof v !== "string") out.push(`${path}.${k}: text`);
      else if (sub.type === "boolean" && typeof v !== "boolean") out.push(`${path}.${k}: true or false`);
    }
  };
  walk(look, STYLE_SCHEMA, at);
  return out;
}

// ---- the look of a room the game draws: its style's (live: tuned on the page) with its level's `look` over it. Null
// for the game's own rooms (hall, gallery, court, night, the stair hall), which have no style table: their looks stay
// in code. The overrides are kept per Room object (roomFromLevel and levelLive.ts fillRoom set them).
const overrides = new WeakMap<object, { style?: string; look?: LookOverrides }>();
export function setRoomLook(room: object, style: string | undefined, look: LookOverrides | undefined) {
  overrides.set(room, { style, look });
}
export function lookOf(room: { name: string; style?: string }): StyleData | null {
  const o = overrides.get(room);
  const t = styleTable(o?.style ?? room.style ?? room.name);
  return t ? mergeLook(t.live, o?.look) : null;
}
// The style a level names, with its own `look` over it (null: no such style).
export function levelLook(l: { style?: string; look?: LookOverrides; room?: { name?: string } }): StyleData | null {
  const t = styleTable(l.style ?? l.room?.name);
  return t ? mergeLook(t.live, l.look) : null;
}
