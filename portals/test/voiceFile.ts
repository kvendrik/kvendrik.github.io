// A voice line whose file id the asset catalogue doesn't have (an edit on the Levels page, a voice table sent live) is
// skipped with one warning instead of throwing in an open game's frame loop (moments.ts voiceUrl; levelStory.ts's SAY,
// which needs the renderer and isn't loaded here, makes its menu with it too and again when the table changes).
// Build: npx esbuild test/voiceFile.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/voiceFile.cjs && node test/voiceFile.cjs
const G = globalThis as any;
G.window = G;
G.addEventListener = () => undefined;
G.removeEventListener = () => undefined;
G.document = { hidden: false, visibilityState: "visible", addEventListener() {}, removeEventListener() {}, createElement: () => ({ style: {}, setAttribute() {}, getContext: () => null }), body: { appendChild() {} } };
const mem = new Map<string, string>();
G.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, String(v)), removeItem: (k: string) => void mem.delete(k) };

let fails = 0;
const check = (ok: boolean, what: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
  if (!ok) fails++;
};
const warns: string[] = [];
console.warn = (m: string) => void warns.push(String(m));

const { VOICE_TABLE } = require("../src/ours/voice.data");
const { tableChanged } = require("../src/shared/data/table");
const moments = require("../src/ours/moments");

const lines = VOICE_TABLE.live.lines;
check(!!moments.voiceUrl("weird", lines.weird.file) && warns.length === 0, "a line's file");
lines.weird.file = "voice:no-such-line";
tableChanged("voice");
let threw = "";
try {
  moments.sayLine("weird");
  moments.sayLine("weird");
  moments.sayAction({ say: "weird", gain: 0.6 });
} catch (e) {
  threw = (e as Error).message;
}
check(!threw, "saying it doesn't throw", threw);
check(warns.length === 1 && /no-such-line/.test(warns[0]), "one warning names the file", warns.join(" | "));
console.log(fails ? `\n${fails} FAILED` : "\nall passed");
process.exit(fails ? 1 : 0);
