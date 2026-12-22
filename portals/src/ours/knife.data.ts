// The knife's table (data/clips/knife.json; DATA.md): hands.js ACTIONS.knifePickup, knifeInspect and knifeStow, each with
// its beats (knifeAll is chained from them in code). Keys: t, A arm placement (aw weight), d arm offsets (9), S shape (sw
// weight), te tension, only "solo". Tracks: [t, value…]. Read-only on the Animations page; the hands read it as they play.
import file from "../../data/clips/knife.json";
import { defineTable } from "../shared/data/table";
import type { Field } from "../shared/data/schema";

const sec = (label: string, optional = false): Field => ({ type: "number", label, unit: "s", min: 0, max: 30, ...(optional ? { optional } : {}) });
const track = (label: string): Field => ({ type: "json", label, help: "[t, value…] keys", optional: true });
const part: Field = {
  type: "object",
  open: true,
  fields: {
    dur: sec("Length"), busy: sec("Busy for"), fd: sec("Finger lag"),
    knife: { type: "enum", label: "The knife", options: [{ value: "pickup", label: "on the floor, then picked up" }, { value: "held", label: "in the hand" }, { value: "stow", label: "put away" }] },
    smooth: { type: "number", label: "Smooth", min: 0, max: 1 }, stiff: { type: "number", label: "Stiffness", unit: "×", min: 0, max: 4 },
    grab: sec("Grabbed at", true), stow: sec("Stowed at", true), regrip: track("Regrip from, to"), left: track("Left hand from, to"),
    crouch: { type: "object", label: "Crouch", optional: true, fields: { y: { type: "number", unit: "m" }, z: { type: "number", unit: "m" } } },
    lookBias: { type: "number", label: "Look bias", optional: true },
    beats: { type: "list", label: "Beats", of: { type: "object", fields: { t: sec("At"), name: { type: "string", label: "What happens" } } } },
    found: track("Found"), cam: track("Camera pitch"), look: track("Look"), aim: track("Aim"), camY: track("Camera height"), camZ: track("Camera forward"), roll: track("Roll"),
    R: { type: "list", label: "Right hand keys", of: { type: "json" } },
    L: { type: "list", label: "Left hand keys", of: { type: "json" } }
  }
};
export const KNIFE = defineTable<Record<"pickup" | "inspect" | "stow", Record<string, any>>>(
  { id: "knife", file: "data/clips/knife.json", label: "The knife", version: 1, readOnly: true, schema: { pickup: { ...part, label: "Pick it up" } as Field, inspect: { ...part, label: "Look it over" } as Field, stow: { ...part, label: "Put it away" } as Field } },
  file
);
