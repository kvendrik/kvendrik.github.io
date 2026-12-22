// Studio M5: the voice lines as a table (data/voice.json; DATA.md, LEVELS.md "Voice lines"). One entry a line, by the id
// a trigger's `say` names: its file (a `voice:` id of the asset catalogue), its transcript (the caption), its length
// and word times, the level, echo and music duck it is said with when the trigger doesn't say, and its queue rules
// (Portal 2's scene table): `queue` (wait for the line that is sounding, at most `queueTimeout` s, then dropped),
// `skipIfBusy` (not said at all over another), `interruptAfter` (queued this long, it cuts the other one off). Lines
// said by the game's own code (the opening's two, the marvel, the finding) play when that code says, as before; they
// count as sounding, so a trigger's line waits for them. ours/voiceQueue.ts keeps the queue, moments.ts sayLine plays it.
import file from "../../data/voice.json";
import { defineTable } from "../shared/data/table";
import type { Field, Schema } from "../shared/data/schema";

const s = (label: string, max = 30, help?: string): Field => ({ type: "number", label, unit: "s", min: 0, max, step: 0.01, ...(help ? { help } : {}) });
export const LINE: Field = {
  type: "object",
  fields: {
    file: { type: "string", label: "File", help: "A voice: id of the asset catalogue (assets/registry.json)." },
    transcript: { type: "string", label: "Transcript", help: "What is said: the caption." },
    duration: s("Length", 30, "The recording's length: how long it counts as sounding."),
    words: { type: "json", label: "Word times", help: "[word, from, to] each, seconds into the file (estimated by a speech recogniser; check by ear)." },
    gain: { type: "number", label: "Level", unit: "×", min: 0, max: 2, step: 0.01, default: 1 },
    wet: { type: "number", label: "Echo", unit: "×", min: 0, max: 1, step: 0.01, default: 0.16 },
    duckFor: s("Music ducked for", 20),
    queue: { type: "boolean", label: "Waits for a line that is sounding", default: true },
    queueTimeout: s("Waits at most", 30, "Past this, a queued line is dropped."),
    skipIfBusy: { type: "boolean", label: "Not said over another line", default: false, help: "Dropped at once if another line is sounding (over queue)." },
    interruptAfter: { type: "number", label: "Cuts the other off after", unit: "s", min: 0, max: 30, step: 0.05, optional: true, help: "Queued this long, it stops the sounding line and is said." },
    note: { type: "string", label: "Where it is said", optional: true }
  }
};
export type VoiceLine = {
  file: string;
  transcript: string;
  duration: number;
  words: [string, number, number][];
  gain: number;
  wet: number;
  duckFor: number;
  queue: boolean;
  queueTimeout: number;
  skipIfBusy: boolean;
  interruptAfter?: number;
  note?: string;
};
const data = (file as { data?: { lines?: Record<string, unknown> } }).data;
// the lines' ids are the file's (a new line: an entry in the file; the schema follows)
const schema: Schema = { lines: { type: "object", label: "Lines", fields: Object.fromEntries(Object.keys(data?.lines ?? {}).map((k) => [k, { ...LINE, label: k } as Field])) } };
export const VOICE_TABLE = defineTable<{ lines: Record<string, VoiceLine> }>({ id: "voice", file: "data/voice.json", label: "Voice lines", page: "levels", version: 1, help: "Every voice line: its file, caption, level, echo and queue rules.", schema }, file);
export const voiceLines = () => VOICE_TABLE.live.lines;
