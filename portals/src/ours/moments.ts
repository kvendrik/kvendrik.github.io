// The story's voiced moments: a voice line played in the hall (through the game's own reverb), the music ducked under
// it, and a layer of sound design on the hands' beats. The animation starts on the very audio frame the voice does.
import { sound } from "../shared/engine/sound";
import { play, tone, hiss } from "../29-portal/sound";
import type { MixGroup } from "./mix";
import { asset } from "../shared/assets";
import { WHAT_IS_TABLE } from "./whatIs.data";
// Studio M5: the voice lines' table and queue (voice.data.ts, voiceQueue.ts): a level trigger's `say` goes through sayLine
import { assetFiles } from "../shared/assets";
import { voiceLines } from "./voice.data";
import { onTable } from "../shared/data/table";
import { VoiceQueue, type SayOpts } from "./voiceQueue";

// The voice lines' files come from the asset catalogue (src/shared/assets.ts, assets/registry.json: id voice:<name>).
export const VOICE = {
  weird: asset("voice:weird"), // "Huh. … That's weird." when the doorway behind him is gone (ours/doorLoop.ts)
  discover: asset("voice:discover"), // "Ugh… ugh… what was that?" (7.0 s)
  marvel: asset("voice:marvel"), // "Oh… oh." after the first portal lands (2.35 s)
};

// "What is this?" — two ways of finding the power quietly, for the workshop (hands.js whatA / whatB). The lure's embers
// come to his hands and settle on the skin; he turns them over and asks under his breath.
//   A, quiet wonder: "[softly] [breathless] What… is this…?" ("What" 0.24 s in, "this" 1.48 s): no pain at all.
//   B, the pull: "[exhales] [whispers] What is this?" (exhale 0-0.64 s, "What" 1.12 s, "this" 1.6 s): the embers rush in
//   and sting, he holds his breath, lets go, then asks.
const W = (f: string) => `sounds/discover/${f}.mp3`;
// The files, item for item with the numbers in data/clips/whatIs.json (whatIs.data.ts; DATA.md): each line's time, level,
// reverb and how long it ducks the rest, then each sound's time, level, reverb and fades. WHAT_IS joins the two each
// time it is read, so the studio's overrides and an edited file play at once.
const WHAT_IS_FILES = {
  A: {
    voice: "sounds/voice-whatis-a.mp3",
    sfx: [
      W("glow_fireflies_875330"), // the embers drifting in
      W("glow_orb_hum_670641"), // warm on the skin
      W("pulse_heartbeat_21409"), // the glow's pulse, faint
      W("turn_cloth_19291"), // turning the hands over…
      W("turn_cloth_19291"), // …and back
      W("fade_power_down_169994"), // sinking in
    ],
  },
  B: {
    voice: "sounds/voice-whatis-b.mp3",
    sfx: [
      W("glow_fireflies_875330"), // embers hanging in the air
      W("tremor_crackle_238597"), // drawn in, crackling
      W("pulse_heartbeat_21409"), // his pulse under it
      W("burst_mirror_blast_814051"), // the rush, peaking as they sink in
      W("clench_knuckles_449608"), // fists: the knuckles give
      W("glow_orb_hum_670641"), // alive in his hands
      W("turn_cloth_19291"),
      W("turn_cloth_19291"),
      W("fade_power_down_169994"),
    ],
  },
};
const whatIs = (k: "A" | "B") => {
  const { sfx, ...line } = WHAT_IS_TABLE.live[k];
  return { voice: WHAT_IS_FILES[k].voice, ...line, sfx: sfx.map((s, i) => ({ url: WHAT_IS_FILES[k].sfx[i], ...s })) };
};
export const WHAT_IS = {
  get A() {
    return whatIs("A");
  },
  get B() {
    return whatIs("B");
  },
};
export function whatIsSound(which: "A" | "B") {
  for (const s of WHAT_IS[which].sfx) sampleAt(s.url, s.at, { ...s, group: "power" });
  play(
    (x) => {
      if (which === "A") {
        // a slow breath in as the hands come up, and a glassy chord in the score's key swelling under the embers
        hiss(x, { type: "bandpass", from: 700, to: 1500, q: 0.9, attack: 0.7, release: 0.5, gain: 0.018, delay: 1.5 });
        [293.7, 440, 659.3].forEach((f, i) => tone(x, { from: f, attack: 2.6, hold: 2.6, release: 4, gain: [0.012, 0.009, 0.006][i], delay: 3.2 + i * 0.25 }));
        tone(x, { from: 1174.7, to: 1100, attack: 0.5, hold: 0.3, release: 1.8, gain: 0.005, delay: 11.0 });
      } else {
        // a sharp breath in, the strain held low under the rush, a thump as they sink in, then the breath let go
        hiss(x, { type: "bandpass", from: 900, to: 2600, q: 1.1, attack: 0.16, release: 0.12, gain: 0.032, delay: 1.1 });
        tone(x, { from: 38, to: 58, glide: 2.0, attack: 1.4, hold: 0.4, release: 0.6, gain: 0.22, delay: 1.3 });
        tone(x, { from: 72, to: 34, attack: 0.01, release: 1.0, gain: 0.26, delay: 2.9 });
        hiss(x, { type: "lowpass", from: 1300, to: 380, q: 0.4, attack: 0.08, release: 1.1, gain: 0.03, delay: 4.4 });
        [293.7, 440, 659.3].forEach((f, i) => tone(x, { from: f, attack: 0.6 + i * 0.1, hold: 1.2, release: 3.4, gain: [0.014, 0.011, 0.007][i], delay: 4.5 + i * 0.05 }));
      }
    },
    0,
    0.5,
    "power"
  );
}

// Finding the power, paced out (seconds after the lure vanishes). The hands follow the same beats (hands.js
// discover timeline); the voice line plays in slices at them: each slice is [from, to] in the recording.
export const DISCOVER = {
  timeline: { grunt1: 2.0, grunt2: 3.6, holdEnd: 5.6, burst: 5.8, calm: 6.4, what: 9.4, was: 10.4, that: 10.8, fade: 11.6, end: 13.0 },
  slices: [
    // The grunts are pain: full, and out in the hall. "What was that?" is to himself: quiet, close and dry.
    { at: 1.95, from: 0.15, to: 1.8, gain: 1, wet: 0.2 }, // "Ugh" and its breath
    { at: 3.55, from: 1.85, to: 3.25, gain: 1.05, wet: 0.22 }, // "ugh"
    { at: 7.2, from: 3.35, to: 4.85, gain: 0.95, wet: 0.12 }, // ragged breaths after the burst
    { at: 9.35, from: 4.85, to: 6.95, gain: 0.5, wet: 0.05 }, // "what… was that?"
  ],
};

// The sound design under it: CC0 recordings from Freesound (sounds/discover/, credits in CREDITS-discover.txt), each
// placed so its own peak lands on its beat, and a few synthesized layers tying it to the score.
const D = (f: string) => asset("sound:discover", f); // sounds/discover/<f>.mp3, from the asset catalogue
export const DISCOVER_SFX = [
  { url: D("clench_grip_704921"), at: 2.1, gain: 0.42, wet: 0.15 }, // spasm into fists: its peak (0.3) on 2.4
  { url: D("pulse_heartbeat_21409"), at: 3.35, gain: 0.7, wet: 0.05 }, // heartbeat under the tension, done by the burst
  { url: D("clench_knuckles_449608"), at: 3.7, gain: 0.4, wet: 0.12 }, // the tighter clench: the knuckles give
  { url: D("tremor_crackle_238597"), at: 3.65, gain: 0.26, wet: 0.2, rampIn: 2.0, rampOut: 0.4 }, // the glow crackling under the skin, building
  { url: D("burst_mirror_blast_814051"), at: 5.05, gain: 0.7, wet: 0.35, rampOut: 2.0 }, // rushes in; its peak (0.75) on the burst
  { url: D("burst_sparkle_880771"), at: 5.74, gain: 0.5, wet: 0.4, rampOut: 1.4 }, // the burst's bright edge
  { url: D("glow_orb_hum_670641"), at: 5.9, gain: 0.13, wet: 0.3, rampIn: 0.6, rampOut: 2.6 }, // the power alive in his hands
  { url: D("glow_fireflies_875330"), at: 6.0, gain: 0.07, wet: 0.35, rampIn: 0.8, rampOut: 2.6 }, // faint sparkle of the glow flowing
  { url: D("turn_cloth_19291"), at: 9.3, gain: 0.18, wet: 0.08 }, // the sleeve as he turns the hands over…
  { url: D("turn_cloth_19291"), at: 10.15, gain: 0.12, wet: 0.08 }, // …and back
  { url: D("fade_power_down_169994"), at: 11.5, gain: 0.24, wet: 0.2, rampOut: 1.2 }, // the glow settling into him
];
// `recorded`: with the recorded layers too (the swarm's sound B, "Fire"); without, only the synthesised ones (sound A,
// "Light": the design as first heard, when the recordings weren't loading).
export function discoverSound(recorded = true) {
  if (recorded) for (const s of DISCOVER_SFX) sampleAt(s.url, s.at, { ...s, group: "power" });
  play(
    (x) => {
      // Before the first grunt: a sharp breath in through the teeth.
      hiss(x, { type: "bandpass", from: 900, to: 2600, q: 1.1, attack: 0.18, release: 0.12, gain: 0.03, delay: 1.62 });
      // The burst's weight: a sub drop, and a glassy chord in the score's key (D, A, E, then D an octave up).
      tone(x, { from: 72, to: 34, attack: 0.01, release: 1.1, gain: 0.34, delay: 5.8 });
      tone(x, { from: 145, to: 70, attack: 0.006, release: 0.3, gain: 0.06, delay: 5.8 });
      [293.7, 440, 659.3, 1174.7].forEach((f, i) => tone(x, { from: f, attack: 0.08 + i * 0.05, hold: 0.6, release: 3.2, gain: [0.02, 0.016, 0.011, 0.007][i], delay: 5.82 + i * 0.03 }));
      // The fade: the chord's last note, high and thin, going out with the glow.
      tone(x, { from: 1174.7, to: 1100, attack: 0.4, hold: 0.3, release: 1.6, gain: 0.006, delay: 11.5 });
    },
    0,
    0.5,
    "power"
  );
}

// Every source a moment schedules, so a skipped moment can be silenced at once.
const live = new Set<AudioScheduledSourceNode>();
const track = (src: AudioScheduledSourceNode) => {
  live.add(src);
  src.addEventListener("ended", () => live.delete(src));
  return src;
};
// Port (body): whether a voice line or a story sound is playing now (the breathing waits for it: ours/bodySound.ts).
export const momentsBusy = () => live.size > 0;
export function stopMoments() {
  for (const s of live) {
    try {
      s.stop();
    } catch {}
  }
  live.clear();
  duck.set(1, 0);
  voiceQueue.clear(); // (Studio M5: and nothing is sounding or waiting)
}

// The host ducks its music with this: down to `level` of itself, held for `seconds`, then back.
export const duck = { set: (_level: number, _seconds: number) => {} };

const raw = new Map<string, Promise<ArrayBuffer | null>>();
const decoded = new Map<string, Promise<AudioBuffer | null>>();
// Port (sound): a file that fails to load or decode is said in the console and not kept, so its next use tries again
// (a dropped request on a load left that line or sound silent for the whole visit).
const failed = (url: string, why: unknown) => {
  console.warn(`Portals sound: could not load ${url} (${why instanceof Error ? why.message : String(why)})`);
  raw.delete(url);
  decoded.delete(url);
  return null;
};
const fetchRaw = (url: string) => {
  if (!raw.has(url)) raw.set(url, fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`)))).catch((e) => failed(url, e)));
};
export function preloadVoices() {
  for (const url of Object.values(VOICE)) fetchRaw(url);
}
function bufferFor(c: BaseAudioContext, url: string) {
  let p = decoded.get(url);
  if (!p) {
    if (!raw.has(url)) preloadVoices();
    // Port: any other sample (sound design) is fetched on first use too, not only the voice lines.
    fetchRaw(url);
    p = (raw.get(url) ?? Promise.resolve(null)).then((b) => (b ? c.decodeAudioData(b.slice(0)) : null)).catch((e) => failed(url, e));
    decoded.set(url, p);
  }
  return p;
}
// Decode ahead in the engine's context, once it exists, so a line starts without a wait.
export function warmVoices() {
  sound.custom((c) => {
    for (const url of Object.values(VOICE)) void bufferFor(c, url);
    // and the opening's sound design, so it starts on its beat
    for (const s of DISCOVER_SFX) void bufferFor(c, s.url);
  });
}

// Plays a line; `onStart` runs the moment it sounds (or at once, muted or without audio).
// Port (body): `presence` (dB) lets a line sit over a low sound (the portal's hum) without that sound stepping back: the
// voice's low end, where the hum lives, thinned (high-pass 150 Hz), and its presence, where the hum is all but silent
// (the hum is low-passed at 2.5 kHz), lifted by that much (a wide peak at 3 kHz).
// Studio M5: `queued` (sayLine's own call): the queue already counts it as sounding; any other line is `heard` by the
// queue as it starts, so a trigger's line waits for it.
export function voiceLine(url: string, onStart: () => void, { wet = 0.16, gain = 1, pan = 0, duckFor = 0, presence = 0, queued = false, started: told }: { wet?: number; gain?: number; pan?: number; duckFor?: number; presence?: number; queued?: boolean; started?: (stop: () => void) => void } = {}) {
  let started = false;
  const go = () => {
    if (started) return;
    started = true;
    onStart();
  };
  if (sound.muted) return go();
  let reached = false;
  sound.custom((c) => {
    reached = true;
    bufferFor(c, url).then((buffer) => {
      if (!buffer) return go();
      play(
        (x) => {
          const src = track(x.c.createBufferSource());
          src.buffer = buffer;
          const g = x.c.createGain();
          g.gain.value = gain;
          if (presence) {
            const hp = x.c.createBiquadFilter();
            hp.type = "highpass";
            hp.frequency.value = 150;
            hp.Q.value = 0.7;
            const peak = x.c.createBiquadFilter();
            peak.type = "peaking";
            peak.frequency.value = 3000;
            peak.Q.value = 0.8;
            peak.gain.value = presence;
            src.connect(hp).connect(peak).connect(g).connect(x.out);
          } else src.connect(g).connect(x.out);
          src.start(x.at);
          if (duckFor) duck.set(0.4, duckFor);
          const stop = () => {
            try {
              src.stop();
            } catch {}
          };
          if (!queued) heardVoice(url, buffer.duration, stop);
          told?.(stop);
          go();
        },
        pan,
        wet,
        "voice"
      );
      window.setTimeout(go, 50);
    });
  });
  if (!reached) {
    go();
    // Port (sound): audio was not running as the line came due (the browser still holding it, the tab just back): it is
    // said once audio runs, if that is within 3 s, rather than never.
    sound.whenRunning(() => voiceLine(url, () => undefined, { wet, gain, pan, duckFor, presence, queued, started: told }), 3000);
  }
}

// Plays a recording in slices at given times (a line paced out with pauses). `onStart` runs as the clock starts.
export function voiceSlices(url: string, slices: { at: number; from: number; to: number; gain?: number; wet?: number }[], onStart: () => void, { wet = 0.16, gain = 1, duckFor = 0 } = {}) {
  let started = false;
  const go = () => {
    if (started) return;
    started = true;
    onStart();
  };
  if (sound.muted) return go();
  let reached = false;
  sound.custom((c) => {
    reached = true;
    bufferFor(c, url).then((buffer) => {
      if (!buffer) return go();
      // Each slice its own level and its own reverb send, all on one clock.
      const t0 = (sound as unknown as { context: AudioContext | null }).context?.currentTime ?? 0;
      slices.forEach((s, i) =>
        play(
          (x) => {
            const src = track(x.c.createBufferSource());
            src.buffer = buffer;
            const g = x.c.createGain();
            const level = gain * (s.gain ?? 1);
            const t = t0 + 0.004 + s.at, len = s.to - s.from;
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(level, t + 0.015);
            g.gain.setValueAtTime(level, t + len - 0.06);
            g.gain.linearRampToValueAtTime(0, t + len);
            src.connect(g).connect(x.out);
            src.start(t, s.from, len);
            if (i === 0) {
              if (duckFor) duck.set(0.4, duckFor);
              // (Studio M5: the whole paced line counts as sounding, to its last slice's end)
              heardVoice(url, Math.max(...slices.map((q) => 0.004 + q.at + Math.min(q.to, buffer.duration) - q.from)), () => undefined);
              go();
            }
          },
          0,
          s.wet ?? wet,
          "voice"
        )
      );
      window.setTimeout(go, 50);
    });
  });
  if (!reached) go();
}

// Decodes a set of files in the engine's context ahead of use (resolves at once if audio isn't awake yet).
export function decodeAll(urls: string[]) {
  return new Promise<void>((resolve) => {
    let reached = false;
    sound.custom((c) => {
      reached = true;
      Promise.all(urls.map((u) => bufferFor(c, u))).then(() => resolve());
    });
    if (!reached) resolve();
  });
}
// A sample in the hall, `delay` seconds from now.
export function sampleAt(url: string, delay: number, { gain = 1, wet = 0.25, pan = 0, rampIn = 0, rampOut = 0, group = "power" as MixGroup } = {}) {
  sound.custom((c) => {
    bufferFor(c, url).then((buffer) => {
      if (!buffer) return;
      play(
        (x) => {
          const src = track(x.c.createBufferSource());
          src.buffer = buffer;
          const g = x.c.createGain();
          const t = x.at + Math.max(0, delay);
          // Optionally swells in from nothing (a texture building) and dies away over its tail.
          g.gain.setValueAtTime(rampIn ? 0.0001 : gain, t);
          if (rampIn) g.gain.linearRampToValueAtTime(gain, t + rampIn);
          if (rampOut) {
            const end = t + buffer.duration;
            g.gain.setValueAtTime(gain, Math.max(t + rampIn, end - rampOut));
            g.gain.linearRampToValueAtTime(0.0001, end);
          }
          src.connect(g).connect(x.out);
          src.start(t);
        },
        pan,
        wet,
        group
      );
    });
  });
}

// A hint arriving: a soft, warm two-note glint in the score's key (D and A), far back in the hall. `level` < 1 for the
// later, quieter ones; `low` for the last, a fourth lower (A and E).
export function hintSound(level = 1, low = false) {
  play(
    (x) => {
      const [a, b] = low ? [440, 659.3] : [587.3, 880];
      tone(x, { from: a, attack: 0.18, hold: 0.1, release: 1.8, gain: 0.018 * level });
      tone(x, { from: b, attack: 0.22, hold: 0.08, release: 1.6, gain: 0.011 * level, delay: 0.09 });
      tone(x, { from: a * 2, attack: 0.3, release: 1.0, gain: 0.003 * level, delay: 0.12 });
      hiss(x, { type: "highpass", from: 5000, attack: 0.25, release: 0.6, gain: 0.0025 * level });
    },
    0,
    0.55,
    "hint"
  );
}

// Stepping through a portal: a soft rush of air drawn through with you, layered on the recorded whoosh. And the music
// is heard for a moment as if from the other side (muffled, then opening) via `muffle`, set by the host.
export const muffle = { set: (_seconds: number) => {} };
export function throughAir() {
  play(
    (x) => {
      hiss(x, { type: "bandpass", from: 500, to: 1700, q: 0.7, attack: 0.16, release: 0.12, gain: 0.05 });
      hiss(x, { type: "bandpass", from: 1700, to: 260, q: 0.7, attack: 0.02, release: 0.5, gain: 0.05, delay: 0.26 });
      tone(x, { from: 64, to: 48, attack: 0.04, release: 0.5, gain: 0.08, delay: 0.24 });
    },
    0,
    0.35,
    "portal"
  );
  muffle.set(1.1);
}

// After the first portal lands: he draws the hand in and looks at it. "Oh" (0.45), fingers curl (0.55–0.95), the wrist
// turns (1.0–1.4), "Oh" again (1.7), the hand lowers (2.1–3.2). Soft, in the music's key (D aeolian), mostly in the hall.
export function marvelSound(level = 1) {
  play(
    (xx) => {
      const g = xx.c.createGain();
      g.gain.value = level;
      g.connect(xx.out);
      const x = { ...xx, out: g };
      // 0.0: a breath of air drawn in, swelling into the first "Oh".
      hiss(x, { type: "bandpass", from: 260, to: 1500, q: 0.9, attack: 0.38, release: 0.08, gain: 0.045 });
      // 0.45: a heartbeat, felt more than heard.
      tone(x, { from: 62, to: 47, attack: 0.008, release: 0.34, gain: 0.3, delay: 0.43 });
      tone(x, { from: 124, to: 94, attack: 0.006, release: 0.12, gain: 0.05, delay: 0.43 });
      // A glassy chord blooms with it: D5, A5, E6.
      [587.3, 880, 1318.5].forEach((f, i) => tone(x, { from: f, attack: 0.25, hold: 0.3, release: 2.2, gain: [0.016, 0.012, 0.008][i], delay: 0.45 + i * 0.04 }));
      // 0.55–0.92: a glint as each finger curls, little finger to index, each a step higher, fading like the glow.
      [0.56, 0.68, 0.8, 0.92].forEach((d, i) => {
        const f = [2349.3, 2637, 2960, 3520][i];
        const g = [0.013, 0.011, 0.009, 0.007][i];
        tone(x, { from: f, to: f * 1.003, attack: 0.002, release: 0.26, gain: g, delay: d });
        tone(x, { from: f * 2.76, attack: 0.001, release: 0.07, gain: g * 0.3, delay: d });
      });
      // 1.0–1.4: the sleeve as the wrist turns.
      hiss(x, { type: "bandpass", from: 1900, to: 1150, q: 0.6, attack: 0.12, hold: 0.1, release: 0.2, gain: 0.016, delay: 1.0 });
      // 1.7: a softer second heartbeat; the chord rises (D6, A6) and a warm swell comes up from below (D2, A2).
      tone(x, { from: 58, to: 45, attack: 0.008, release: 0.3, gain: 0.2, delay: 1.68 });
      [1174.7, 1760].forEach((f, i) => tone(x, { from: f, attack: 0.35, hold: 0.25, release: 2.4, gain: [0.011, 0.006][i], delay: 1.7 + i * 0.05 }));
      [73.4, 110].forEach((f, i) => tone(x, { type: "triangle", from: f, attack: 0.6, hold: 0.3, release: 1.7, gain: [0.05, 0.03][i], delay: 1.45, lp: 420 }));
    },
    0.12,
    0.55,
    "marvel"
  );
}

// ---- The found knife (hands.js knifePickup / knifeInspect). CC0 recordings from Freesound (sounds/knife/, credits in
// CREDITS-knife.txt), cut, filtered and levelled offline (each cut's loudest 100 ms at -22 dBFS RMS), each placed so its
// own peak lands on its animation beat. Low and close: under the voice and the portal sounds, about a footstep's level.
const K = (f: string) => asset("sound:knife", f); // sounds/knife/<f>.mp3, from the asset catalogue
type Sfx = { url: string; at: number; gain: number; wet?: number; pan?: number; rampIn?: number; rampOut?: number };
export const KNIFE_SFX: { pickup: Sfx[]; inspect: Sfx[]; stow: Sfx[]; carry: Sfx[] } = {
  // (knife worker, the ceremonial knife) re-timed to the new beats (hands.js PICKUP_BEATS, INSPECT_BEATS, STOW_BEATS); the
  // rubber-grip squeaks and creaks are gone (the handle is carved ebony now), the rusty tick is the bolster on the stone.
  pickup: [
    { url: K("breath-in"), at: 0.0, gain: 0.2, wet: 0.06 }, // anticipation: a breath in through the nose (its peak 0.34)
    { url: K("crouch-cloth"), at: 0.07, gain: 0.22, wet: 0.1 }, // the jacket as he steps in and goes down: its peak on 0.75
    { url: K("pat-soft"), at: 1.07, gain: 0.08, wet: 0.08, pan: -0.25 }, // the left hand's fingertips on the stone: on 1.12
    { url: K("knee-crack"), at: 1.16, gain: 0.13, wet: 0.08 }, // a knee at the bottom of the squat: on 1.32
    { url: K("grab-scrape"), at: 1.67, gain: 0.2, wet: 0.12 }, // the fingers close, the blade shifts on the gritty stone: on 1.76
    { url: K("lift-off"), at: 1.78, gain: 0.22, wet: 0.1 }, // taken up off the floor: its peak on 2.04
    { url: K("rust-tick"), at: 1.99, gain: 0.12, wet: 0.14 }, // the bolster's tick as it leaves the stone: on 2.02
    { url: K("breath-out"), at: 2.02, gain: 0.3, wet: 0.06 }, // the breath out as he rises: its peak on 2.4
    { url: K("stow-rub"), at: 2.3, gain: 0.1, wet: 0.06 }, // the sleeve as he straightens: on 2.6
  ],
  inspect: [
    { url: K("sleeve-turn"), at: 0.55, gain: 0.08, wet: 0.06 }, // brought up to the eyes: on 0.86
    { url: K("thumb-rust"), at: 1.33, gain: 0.1, wet: 0.05 }, // (round 4) the thumb drawn along the spine, palm toward him: on 1.4
    { url: K("sleeve-turn"), at: 1.75, gain: 0.11, wet: 0.06 }, // the wrist turns it over: on 2.05
    { url: K("sleeve-turn"), at: 2.6, gain: 0.08, wet: 0.06 }, // over to the other face: on 2.9
    { url: K("edge-ring"), at: 3.73, gain: 0.08, wet: 0.25 }, // a faint ring as the edge catches the light: on 3.85
    { url: K("thumb-rust"), at: 4.66, gain: 0.05, wet: 0.04 }, // the left thumb tries the edge: on 4.72
    { url: K("thumb-rust"), at: 4.96, gain: 0.04, wet: 0.04 }, // and again: on 5.02
    { url: K("sleeve-turn"), at: 5.45, gain: 0.08, wet: 0.06 }, // turned to the pommel: on 5.75
  ],
  stow: [
    { url: K("stow-rub"), at: 0.31, gain: 0.14, wet: 0.05 }, // the arm down past the jacket: its peak on 0.6
    { url: K("pocket-slide"), at: 0.91, gain: 0.2, wet: 0.04 }, // into the trouser pocket, cloth on cloth: on 1.15
    { url: K("blade-in"), at: 0.89, gain: 0.06, wet: 0.04 }, // the blade sliding down into the lining: on 1.25
    { url: K("pat"), at: 1.47, gain: 0.2, wet: 0.04 }, // one pat on the pocket: on 1.56
  ],
  // Carrying it: now and then, on a footfall, a faint tick of the guard or a creak of the grip.
  carry: [
    { url: K("rust-tick"), at: 0.03, gain: 0.05, wet: 0.1 },
    { url: K("stow-rub"), at: 0.1, gain: 0.03, wet: 0.05 }, // (the sleeve; the rubber squeak went with the old grip)
  ],
};
export function knifePickupSound() {
  for (const s of KNIFE_SFX.pickup) sampleAt(s.url, s.at, { ...s, group: "knife" });
}
export function knifeInspectSound() {
  for (const s of KNIFE_SFX.inspect) sampleAt(s.url, s.at, { ...s, group: "knife" });
}
export function knifeStowSound() {
  for (const s of KNIFE_SFX.stow) sampleAt(s.url, s.at, { ...s, group: "knife" });
}
// The whole sequence: each part's sounds from where that part starts in it (hands.js api.knifeParts, [name, start, cut]).
export function knifeAllSound(parts: [string, number, number][]) {
  const of: Record<string, Sfx[]> = { knifePickup: KNIFE_SFX.pickup, knifeInspect: KNIFE_SFX.inspect, knifeStow: KNIFE_SFX.stow };
  for (const [name, start, cut] of parts) for (const s of of[name] ?? []) if (s.at < cut) sampleAt(s.url, start + s.at, { ...s, group: "knife" });
}
// Carrying it: about one footfall in seven, one of the carry sounds, a little to the right where the hand is.
let knifeStepsWarm = false;
export function knifeStepSound(side: number) {
  if (!knifeStepsWarm) {
    knifeStepsWarm = true;
    void decodeAll(KNIFE_SFX.carry.map((s) => s.url));
    return;
  }
  if (Math.random() > 0.14) return;
  const s = KNIFE_SFX.carry[Math.floor(Math.random() * KNIFE_SFX.carry.length)];
  sampleAt(s.url, s.at, { ...s, gain: s.gain * (0.7 + Math.random() * 0.6), pan: 0.15 + side * 0.03, group: "knife" });
}

// ---- Studio M5: the voice lines' table and queue (LEVELS.md "Voice lines")
// A line's file, or none: a file id the asset catalogue doesn't have (an edit on the Levels page, a table sent) skips the
// line with a warning, once, instead of throwing in the frame loop (tools/checks/45-level-sound.mjs refuses it in a release).
const warned = new Set<string>();
export function voiceUrl(id: string, file: string): string | undefined {
  try {
    return assetFiles(file)[0];
  } catch {
    if (!warned.has(file)) {
      warned.add(file);
      console.warn(`voice line "${id}": no asset "${file}"; the line is skipped`);
    }
    return undefined;
  }
}
// A line by its id in the voice table (data/voice.json): said now, after the sounding one, or not, by its queue rules;
// `over` is a trigger's own level, echo and duck (else the line's). The queue's clock is the page's.
export const voiceQueue = new VoiceQueue(
  { now: () => performance.now() / 1000, after: (sec, f) => setTimeout(f, sec * 1000) },
  voiceLines,
  (_id, line, o) => {
    const h: { stop?: () => void } = {};
    const url = voiceUrl(_id, line.file);
    if (url) voiceLine(url, () => undefined, { gain: o.gain, wet: o.wet, duckFor: o.duckFor, queued: true, started: (stop) => (h.stop = stop) });
    return h;
  }
);
export const sayLine = (id: string, over: SayOpts = {}) => voiceQueue.say(id, over);
// A trigger's `say` (levelStory.ts playAction): its own level, echo and duck where it gives them, else the line's.
export function sayAction(a: { say?: string; gain?: number; wet?: number; duckFor?: number }) {
  if (!a.say) return "unknown";
  const o: SayOpts = {};
  if (a.gain !== undefined) o.gain = a.gain;
  if (a.wet !== undefined) o.wet = a.wet;
  if (a.duckFor !== undefined) o.duckFor = a.duckFor;
  return sayLine(a.say, o);
}
// A line said by the game's own code (voiceLine, voiceSlices): the queue hears it (and its caption shows).
// (made again when the voice table changes: an edit on the Levels page, or one sent live from it)
let byFile: Map<string, string> | null = null;
onTable("voice", () => void (byFile = null));
function heardVoice(url: string, duration: number, stop: () => void) {
  if (!byFile) {
    byFile = new Map();
    for (const [id, l] of Object.entries(voiceLines())) {
      const u = voiceUrl(id, l.file);
      if (u) byFile.set(u, id);
    }
  }
  voiceQueue.heard(byFile.get(url) ?? url, duration, stop);
}
