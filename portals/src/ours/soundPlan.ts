// Studio M5: a level's placed sounds as plans, apart from Web Audio (levelSound.ts plays them; test/sound.ts runs them on
// a clock of its own against the cistern's old code, number for number). Pure: no audio, no renderer, no DOM.
//   - a random emitter: the first after `first` s, then each one: where it is (a point, or a spot under one of its holes,
//     on the floor there or in the pool's water), which file, maybe a second one right after (`again`), the wait to the
//     next; and, as the file's sound is ready, its pitch and level. In that order, as cisternSound.ts drew them.
//   - a zone: which one you are in (inside its box, the highest priority; a zone with no box is everywhere).
import type { LevelSound, SoundEmitter, SoundZone, V3 } from "./level";

export type Rng = () => number;
// Where an emitter's holes are: [x0, x1, z0, z1] (far away, or null: the level has no such hole), the floor, the pool.
export type Places = {
  hole: (id: string) => [number, number, number, number] | null;
  walk: number;
  water: number;
  pool: { x: [number, number]; z: [number, number] };
};
// The clock it runs on: `after(ms, fn)` (window.setTimeout), `alive()` (still the run that started it).
export type Clock = { after: (ms: number, fn: () => void) => void; alive: () => boolean };
// One sound to play: the file and where; `finish` draws its pitch and level (called when its file is ready).
export type Shot = { file: string; at: V3; finish: () => { rate: number; gain: number } };

const range = (r: Rng, [a, b]: [number, number]) => a + r() * (b - a);
const FAR = 1000;

// Where one of an emitter's sounds is: its point, or a spot under one of its holes (picked by weight), or null (that
// hole isn't in this level).
export function placeOf(e: SoundEmitter, rng: Rng, P: Places): V3 | null {
  if (e.at) return [e.at[0], e.at[1], e.at[2]];
  const u = e.under!;
  const w = u.weights ?? u.holes.map(() => 1 / u.holes.length);
  const r = rng();
  let i = 0;
  for (let acc = w[0]; i < u.holes.length - 1 && !(r < acc); acc += w[++i]);
  const h = P.hole(u.holes[i]);
  if (!h || Math.abs(h[0]) > FAR) return null;
  const x = h[0] + rng() * (h[1] - h[0]);
  const z = h[2] + rng() * (h[3] - h[2]);
  const inWater = x > P.pool.x[0] && x < P.pool.x[1] && z > P.pool.z[0] && z < P.pool.z[1];
  return [x, u.land === "floor" || u.land === undefined ? (inWater ? P.water : P.walk) : P.walk, z];
}

// One of a random emitter's sounds (null: nowhere to be).
export function shotOf(e: SoundEmitter, files: string[], rng: Rng, P: Places): Shot | null {
  const at = placeOf(e, rng, P);
  if (!at) return null;
  const file = files[Math.floor(rng() * files.length)];
  return { file, at, finish: () => ({ rate: range(rng, e.pitch), gain: range(rng, e.gain) }) };
}

// A random emitter's run: `fire(shot)` for each sound, on `clock`.
export function runRandom(e: SoundEmitter, files: string[], rng: Rng, P: Places, clock: Clock, fire: (s: Shot) => void) {
  const one = () => {
    const s = shotOf(e, files, rng, P);
    if (s) fire(s);
  };
  const next = () => {
    if (!clock.alive()) return;
    one();
    if (e.again && rng() < e.again.chance) clock.after(range(rng, e.again.after) * 1000, () => clock.alive() && one());
    clock.after(range(rng, e.interval ?? [1, 1]) * 1000, next);
  };
  clock.after((e.first ?? 0) * 1000, next);
}

// A looping emitter: its file, pitch and level (drawn once) and where in the file it starts (0-1 of its length).
export function loopOf(e: SoundEmitter, files: string[], rng: Rng) {
  const file = files[Math.floor(rng() * files.length)];
  return { file, rate: range(rng, e.pitch), gain: range(rng, e.gain), offset: rng() };
}

// The zone you are in: inside its box (the feet; a zone with no box is everywhere), the highest priority, the first of
// equals.
export function zoneAt(list: LevelSound[] | undefined, feet: { x: number; y: number; z: number }): SoundZone | null {
  let best: SoundZone | null = null;
  for (const s of list ?? []) {
    if (s.kind !== "zone") continue;
    const inside = !s.min || !s.max || (feet.x >= s.min[0] && feet.x <= s.max[0] && feet.y >= s.min[1] - 0.05 && feet.y <= s.max[1] && feet.z >= s.min[2] && feet.z <= s.max[2]);
    if (inside && (!best || (s.priority ?? 0) > (best.priority ?? 0))) best = s;
  }
  return best;
}
// Solo and mute (the Levels page): whether a sound is heard.
export const heard = (id: string, m: { solo: string | null; mute: string[] }) => (m.solo ? m.solo === id : !m.mute.includes(id));

// ---- the fields of a placed sound, as the Levels page's inspector shows them (one control each, by its type). A field
// added here is a control on the page. `path` is where it is in the piece ("distance.ref").
export type SoundField = {
  path: string;
  label: string;
  type: "text" | "number" | "range" | "bool" | "enum" | "point" | "sounds" | "sound" | "holes" | "group";
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: { value: string; label: string }[];
  help?: string;
  optional?: boolean;
  when?: (s: LevelSound) => boolean;
};
const random = (s: LevelSound) => s.kind === "emitter" && s.play === "random";
export const SOUND_FIELDS: Record<"emitter" | "zone", SoundField[]> = {
  emitter: [
    { path: "label", label: "Name", type: "text" },
    { path: "files", label: "Files", type: "sounds", help: "sound: ids of the asset catalogue; a set is each of its files. One is picked each time." },
    { path: "play", label: "Plays", type: "enum", options: [{ value: "random", label: "now and then" }, { value: "loop", label: "on a loop" }] },
    { path: "at", label: "At", type: "point", help: "A point (drag it on the plan). Or, instead, under some of the roof's holes." },
    { path: "under.holes", label: "Under the holes", type: "holes", help: "Each sound somewhere under one of these holes, on the floor there or in the water." },
    { path: "interval", label: "Every", type: "range", unit: "s", min: 0.05, max: 120, step: 0.05, when: random },
    { path: "first", label: "First after", type: "number", unit: "s", min: 0, max: 60, step: 0.05, optional: true, when: random },
    { path: "again.chance", label: "A second right after: chance", type: "number", min: 0, max: 1, step: 0.01, optional: true, when: random },
    { path: "again.after", label: "…after", type: "range", unit: "s", min: 0, max: 5, step: 0.01, optional: true, when: random },
    { path: "gain", label: "Level", type: "range", min: 0, max: 2, step: 0.01 },
    { path: "pitch", label: "Pitch", type: "range", unit: "×", min: 0.25, max: 4, step: 0.01 },
    { path: "distance.ref", label: "Full level within", type: "number", unit: "m", min: 0.1, max: 30, step: 0.1 },
    { path: "distance.rolloff", label: "Falls off", type: "number", min: 0, max: 5, step: 0.05, optional: true },
    { path: "distance.max", label: "No quieter past", type: "number", unit: "m", min: 1, max: 200, step: 1, optional: true },
    { path: "wet", label: "Into the echo", type: "number", min: 0, max: 2, step: 0.01, optional: true },
    { path: "group", label: "Mixer group", type: "group" },
    { path: "fade", label: "Fades in over", type: "number", unit: "s", min: 0, max: 20, step: 0.1, optional: true },
    { path: "note", label: "Note", type: "text", optional: true }
  ],
  zone: [
    { path: "label", label: "Name", type: "text" },
    { path: "min", label: "Box from", type: "point", optional: true, help: "No box: everywhere in the level." },
    { path: "max", label: "Box to", type: "point", optional: true },
    { path: "bed", label: "Its bed", type: "sound", optional: true, help: "A sound: id that loops while you are in it (a stereo bed, not placed)." },
    { path: "gain", label: "Bed level", type: "number", min: 0, max: 1, step: 0.01, optional: true },
    { path: "group", label: "Mixer group", type: "group", optional: true },
    { path: "reverb", label: "Echo", type: "enum", optional: true, options: [{ value: "cistern", label: "cistern" }, { value: "hall", label: "hall" }] },
    { path: "wet", label: "Echo level", type: "number", unit: "×", min: 0, max: 2, step: 0.01, optional: true },
    { path: "lowpass", label: "Low-pass", type: "number", unit: "Hz", min: 200, max: 20000, step: 10, optional: true, help: "Muffled, as from the next room (the bed then plays through audio)." },
    { path: "fade", label: "Fades over", type: "number", unit: "s", min: 0, max: 10, step: 0.1, optional: true },
    { path: "priority", label: "Priority", type: "number", min: -10, max: 10, step: 1, optional: true, help: "Where zones overlap, the highest is the one you are in." },
    { path: "note", label: "Note", type: "text", optional: true }
  ]
};
