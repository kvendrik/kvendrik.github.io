// Body feel's table (data/body.json; DATA.md): how every player starts. Each player's own choice is kept in their browser
// (bodyFeel.ts feelSettings), so these are the defaults for someone who hasn't chosen. The Workshop's Body section is made
// from this schema.
import file from "../../data/body.json";
import { defineTable } from "../shared/data/table";

export const BODY = defineTable<{ bob: boolean; breath: boolean; strength: number }>(
  {
    id: "body", file: "data/body.json", label: "Body", page: "workshop", version: 1,
    schema: {
      bob: { type: "boolean", label: "Head bob", default: true, help: "the view moves with his steps (off for every player: ask the owner first)" },
      breath: { type: "boolean", label: "Breathing", default: true, help: "his breaths and the catch of breath (off for every player: ask the owner first)" },
      strength: { type: "number", label: "Bob strength", unit: "×", min: 0, max: 2, step: 0.05, default: 1, help: "a factor on every bob, sway and landing kick" }
    }
  },
  file
);
