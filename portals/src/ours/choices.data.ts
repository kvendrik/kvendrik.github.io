// The A/B choices' table (data/choices.json; DATA.md): which of two designs the game plays. The Workshop's Choices section
// is made from this schema; handsRig.tsx reads it (the power sound, the moment the power is found).
import file from "../../data/choices.json";
import { defineTable } from "../shared/data/table";

export type PowerMoment = "discover" | "A" | "B";
export const CHOICES = defineTable<{ powerSound: "A" | "B"; powerMoment: PowerMoment }>(
  {
    id: "choices", file: "data/choices.json", label: "Choices", page: "workshop", version: 1,
    schema: {
      powerSound: { type: "enum", label: "Power sound", default: "A", options: [{ value: "A", label: "A · Light" }, { value: "B", label: "B · Fire" }], help: "the sound design with finding the power (swarm.tsx); each player's own pick, if any, wins" },
      powerMoment: {
        type: "enum", label: "Power moment", default: "discover",
        options: [
          { value: "discover", label: "Finding", help: "Finding the power: the grunts and the burst" },
          { value: "A", label: "A · Wonder", help: "“What is this?” in quiet wonder" },
          { value: "B", label: "B · Pull", help: "“What is this?” as the pull" }
        ],
        help: "what plays as the power is found; A or B replaces the designed moment (confirm with the owner)"
      }
    }
  },
  file
);
