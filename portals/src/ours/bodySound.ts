// His breathing and his clothes, heard from inside the head: close, nearly dry, under the footsteps. The breaths are
// asked for by bodyFeel.ts (when, which bank, how hard); this plays them.
// Recordings (CC0, Freesound; sounds/breath/CREDITS-breath.txt), single breaths cut out and levelled per kind:
// - soft (walking, the end of a recovery): a man's even breaths, in through the nose, out through the mouth;
// - heavy (running): a man's fast breaths, short enough for one every second;
// - deep (recovering after a run): slower, fuller, effortful breaths;
// - grunt (a real drop); cloth (a crouch, a crouched step); knee (now and then, crouching).
// Each is picked at random but never the one before, its pitch varied a few per cent and a touch low (a big man), and
// trimmed to the time it has (a breath never runs into the next). While a voice line or a story moment plays, they wait.
import { sound } from "../shared/engine/sound";
import { play, type Ctx } from "../29-portal/sound";
import { feelSettings, type BreathEvent } from "./bodyFeel";
import { momentsBusy } from "./moments";
import { asset } from "../shared/assets";

const FILES: Record<string, number> = { "soft-in": 5, "soft-out": 5, "heavy-in": 5, "heavy-out": 5, "deep-in": 3, "deep-out": 3, grunt: 4, cloth: 8, knee: 3 };
const bufs: Record<string, AudioBuffer[]> = {};
const last: Record<string, AudioBuffer | undefined> = {};
let asked = false;
function load(c: BaseAudioContext) {
  if (asked) return;
  asked = true;
  for (const [name, n] of Object.entries(FILES)) {
    bufs[name] = [];
    for (let i = 1; i <= n; i++)
      fetch(asset("sound:breath", `${name}-${String(i).padStart(2, "0")}`))
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((d) => (d ? c.decodeAudioData(d) : null))
        .then((b) => void (b && bufs[name].push(b)))
        .catch((e) => (console.warn("Portals sound: a sound file did not load", e), undefined)); // Port (sound): said, not silent
  }
}
// Fetched as audio wakes (the game calls this with its other warm-ups), so the first breath has its recording.
export function warmBody() {
  sound.custom((c) => load(c));
}
function pick(name: string) {
  const list = bufs[name];
  if (!list || !list.length) return null;
  let b = list[Math.floor(Math.random() * list.length)];
  if (b === last[name] && list.length > 1) b = list[(list.indexOf(b) + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length];
  last[name] = b;
  return b;
}
const vary = (a: number) => 1 + (Math.random() * 2 - 1) * a;

// One clip: dark-ish (a low-pass), at `gain`, cut off with a short fade where its slot ends.
function clip(x: Ctx, b: AudioBuffer, o: { gain: number; rate: number; slot?: number; lp?: number; delay?: number }) {
  const { c } = x;
  const at = x.at + (o.delay ?? 0);
  const src = c.createBufferSource();
  src.buffer = b;
  src.playbackRate.value = o.rate;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = o.lp ?? 6500;
  f.Q.value = 0.5;
  const g = c.createGain();
  const len = b.duration / o.rate;
  const end = o.slot ? Math.min(len, Math.max(0.12, o.slot)) : len;
  g.gain.setValueAtTime(o.gain, at);
  if (end < len) {
    g.gain.setValueAtTime(o.gain, at + Math.max(0.02, end - 0.08));
    g.gain.linearRampToValueAtTime(0.0001, at + end);
  }
  src.connect(f).connect(g).connect(x.out);
  src.start(at);
  src.stop(at + end + 0.02);
}

// Levels (the engine's mix before its master, measured by scratchpad/tools/bodyfeel/levels.py): a walking step's boot is
// about -30 dBFS RMS, a running one -27.6. A walking exhale sits 13 dB under a walking step; running, the exhales climb
// from 10 dB under (5 s) through 6.6 (10 s) to 2.8 dB under (30 s, blown). Voice lines (about -31 dBFS) are never under a
// breath: breaths wait while one plays and come back over a second and a half.
const BREATH = 0.28;
const TRIM = { soft: 1.15, heavy: 1, deep: 1 };
let quietUntil = 0;
function ducked() {
  const now = performance.now();
  if (momentsBusy()) quietUntil = now + 1500;
  return now < quietUntil ? 0 : 1;
}

// For checks (tools/): the last breaths asked for, and whether each was played or waited out.
const log: (BreathEvent & { t: number; played: boolean })[] = [];
if (typeof window !== "undefined") (window as unknown as { __breaths: unknown }).__breaths = log;
export function breathSound(e: BreathEvent) {
  const played = feelSettings.breath && !sound.muted && !!ducked();
  log.push({ ...e, t: performance.now(), played });
  if (log.length > 60) log.shift();
  if (!played) return;
  sound.custom((c) => load(c));
  const curve = 0.12 + 0.88 * e.level;
  play(
    (x) => {
      const rate = 0.95 * vary(0.04);
      if (e.kind === "in" || e.kind === "out") {
        const b = pick(`${e.bank}-${e.kind}`);
        if (b) clip(x, b, { gain: BREATH * TRIM[e.bank] * curve, rate, slot: e.slot + 0.15, lp: 5200 + 1800 * e.level });
      } else if (e.kind === "catch") {
        // the start of a fast inhale only: quick and sharp
        const b = pick("heavy-in");
        if (b) clip(x, b, { gain: BREATH * 1.5 * curve, rate: rate * 1.04, slot: e.slot, lp: 6500 });
      } else if (e.kind === "land") {
        const b = pick("heavy-out");
        if (b) clip(x, b, { gain: BREATH * 0.55 * curve, rate: rate * 0.94, slot: 0.34, lp: 4200 });
      } else {
        const b = pick("grunt");
        if (b) clip(x, b, { gain: BREATH * 0.45 * curve, rate: rate * 0.92, slot: 0.55, lp: 3600 });
      }
    },
    0,
    0.05,
    "body"
  );
}

// Clothes moving as he crouches or steps crouched; a knee now and then.
export function clothSound(level = 1) {
  if (sound.muted) return;
  sound.custom((c) => load(c));
  play(
    (x) => {
      const b = pick("cloth");
      if (b) clip(x, b, { gain: 0.14 * level * vary(0.2), rate: vary(0.06), lp: 5500, delay: Math.random() * 0.03 });
    },
    (Math.random() - 0.5) * 0.2,
    0.08,
    "body"
  );
}
export function kneeSound(level = 1) {
  if (sound.muted) return;
  sound.custom((c) => load(c));
  play(
    (x) => {
      const b = pick("knee");
      if (b) clip(x, b, { gain: 0.1 * level * vary(0.2), rate: 0.85 * vary(0.05), lp: 3000, delay: 0.05 + Math.random() * 0.08 });
    },
    (Math.random() - 0.5) * 0.3,
    0.1,
    "body"
  );
}
