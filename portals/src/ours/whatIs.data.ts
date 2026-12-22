// "What is this?"'s table (data/clips/whatIs.json; DATA.md): moments.ts WHAT_IS's numbers (the files stay in moments.ts,
// item for item): the line's time and level, how long it ducks the rest, then each sound's time from the start, level,
// reverb and fades. Seconds.
import file from "../../data/clips/whatIs.json";
import { defineTable } from "../shared/data/table";
import type { Field, NumberField } from "../shared/data/schema";

const s = (label: string, optional = false): NumberField => ({ type: "number", label, unit: "s", min: 0, max: 30, step: 0.01, ...(optional ? { optional } : {}) });
const lv = (label: string): NumberField => ({ type: "number", label, unit: "×", min: 0, max: 2, step: 0.01 });
const option: Field = {
  type: "object",
  fields: {
    at: s("The line"), gain: lv("Line level"), wet: lv("Line reverb"), end: s("Ducks the rest until"),
    sfx: { type: "list", label: "Sounds", of: { type: "object", fields: { at: s("At"), gain: lv("Level"), wet: lv("Reverb"), rampIn: s("Fade in", true), rampOut: s("Fade out", true) } } }
  }
};
export type WhatIsTiming = { at: number; gain: number; wet: number; end: number; sfx: { at: number; gain: number; wet: number; rampIn?: number; rampOut?: number }[] };
export const WHAT_IS_TABLE = defineTable<{ A: WhatIsTiming; B: WhatIsTiming }>(
  { id: "whatIs", file: "data/clips/whatIs.json", label: "“What is this?”", version: 1, schema: { A: { ...option, label: "A, quiet wonder" } as Field, B: { ...option, label: "B, the pull" } as Field } },
  file
);
