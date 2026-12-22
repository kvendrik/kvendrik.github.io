// The opening's table (data/clips/intro.json; DATA.md): intro.ts INTRO, read every frame while it plays. Times in seconds
// from the click; the look's keys (yaw from where he faces at the start, + left; pitch + up; radians; ours/curve.ts eases);
// where he stands (m in from the sealed doorway); the two lines' levels. The Animations page's Opening clip writes it.
import file from "../../data/clips/intro.json";
import { defineTable } from "../shared/data/table";
import type { NumberField } from "../shared/data/schema";
import { EASES } from "./curve";

const s = (label: string, help: string): NumberField => ({ type: "number", label, help, unit: "s", min: 0, max: 60, step: 1 / 60 });
const rad = (label: string): NumberField => ({ type: "number", label, unit: "rad", min: -7, max: 7, show: { scale: 180 / Math.PI, unit: "°" } });
export const INTRO_TABLE = defineTable<{
  startFromWall: number; keys: { t: number; yaw: number; pitch: number; rest?: boolean; ease?: string; tan?: { yaw?: number; pitch?: number } }[];
  settle: number; barsOff: number; length: number; sayPlace: number; sayThat: number; placeGain: number; thatGain: number;
}>(
  {
    id: "intro", file: "data/clips/intro.json", label: "Opening", page: "animations", version: 1,
    schema: {
      startFromWall: { type: "number", label: "From the wall", help: "where he stands, in from the sealed doorway (index.tsx, as the room is made)", unit: "m", min: 0.31, max: 8, step: 0.01 },
      keys: {
        type: "list", label: "Look keys", minItems: 1,
        help: "the look before it settles on the portal on the floor (the last key, at `settle`, is worked out by the game)",
        of: {
          type: "object",
          fields: {
            t: s("Time", "seconds from the click"),
            yaw: rad("Yaw"),
            pitch: rad("Pitch"),
            rest: { type: "boolean", label: "At rest", optional: true },
            ease: { type: "enum", label: "Ease", optional: true, options: EASES.map((e) => ({ value: e, label: e })) },
            tan: { type: "object", label: "Own tangents", optional: true, fields: { yaw: { type: "number", optional: true }, pitch: { type: "number", optional: true } } }
          }
        }
      },
      settle: s("On the portal", "SETTLE: the look settles on the portal on the floor"),
      barsOff: s("Bars off", "BARS_OFF: the bars slide away (1.3 s)"),
      length: s("Hand-off", "LENGTH: the controls are his"),
      sayPlace: s("“What is this place?”", "SAY_PLACE: voiceLine(VOICE_PLACE), 1.8 s"),
      sayThat: s("“…and what's that?”", "SAY_THAT: voiceLine(VOICE_THAT), 1.8 s; after the hand-off it waits on the wall clock"),
      placeGain: { type: "number", label: "Place line level", unit: "×", min: 0, max: 1.5, step: 0.01 },
      thatGain: { type: "number", label: "That line level", unit: "×", min: 0, max: 1.5, step: 0.01 }
    }
  },
  file
);
