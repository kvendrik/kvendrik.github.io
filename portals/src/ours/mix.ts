// The dev mixer: one level per group of sounds (1 = as designed, 0 to 2), and a master over all of them, remembered in
// this browser. The game's own level constants stay the 100% point; these only scale them. Sounds in the engine's
// context pass through one shared GainNode per group and destination (`mixNode`), so a change is heard at once, even
// on a sound already playing. The music (its own context, audio.js) and the room beds (audio elements) read `mixFactor`.

export const MIX_GROUPS = [
  { id: "master", label: "Master", note: "everything below" },
  { id: "music", label: "Music", note: "the score (audio.js, The Hall)" },
  { id: "stairBed", label: "Stair hall ambience", note: "its stereo bed" },
  { id: "cisternBed", label: "Cistern ambience", note: "wind, a far wash" },
  { id: "drips", label: "Cistern drips", note: "drops from the roof" },
  { id: "portal", label: "Portal effects", note: "call, throw, land, link, through, close, peel" },
  { id: "hum", label: "Portal hum", note: "while one is open" },
  { id: "steps", label: "Footsteps", note: "" },
  { id: "land", label: "Landing", note: "after a jump or a drop" },
  { id: "wade", label: "Wading", note: "strides, plunge, stir" },
  { id: "body", label: "Breathing and clothes", note: "breaths, crouch cloth, knee" },
  { id: "door", label: "Stone door", note: "stair hall" },
  { id: "voice", label: "Voice lines", note: "every spoken line" },
  { id: "power", label: "Finding the power", note: "its sound design and the sparks" },
  { id: "marvel", label: "“Oh” moment", note: "first portal: heartbeat, chord" },
  { id: "knife", label: "Knife", note: "pick up, look over, stow, carry" },
  { id: "hint", label: "Hint chime", note: "as each hint appears" },
  { id: "reverb", label: "Reverb (wet)", note: "the hall and cistern echo" }
] as const;
export type MixGroup = (typeof MIX_GROUPS)[number]["id"];

// Remembered only in the workshop (mix.remember()): the public game always plays at 100%, whatever was tuned in the
// workshop on the same site.
const STORE = "portal-mix";
const levels = {} as Record<MixGroup, number>;
for (const g of MIX_GROUPS) levels[g.id] = 1;
let remembering = false;
const save = () => {
  if (!remembering) return;
  try {
    localStorage.setItem(STORE, JSON.stringify(levels));
  } catch {
    /* not remembered */
  }
};

// What a group's sounds are multiplied by: its own level times the master's (the reverb's send is fed from the groups,
// so it has the master already).
export function mixFactor(id: MixGroup) {
  if (id === "master" || id === "reverb") return levels[id];
  return levels[id] * levels.master;
}

type Bound = { param: AudioParam; base: number; c: BaseAudioContext };
const bound = new Map<MixGroup, Set<Bound>>();
const listeners = new Set<() => void>();
function apply(id: MixGroup) {
  for (const b of bound.get(id) ?? []) b.param.setTargetAtTime(b.base * mixFactor(id), b.c.currentTime, 0.04);
}

export const mix = {
  get: (id: MixGroup) => levels[id],
  set(id: MixGroup, value: number) {
    levels[id] = Math.max(0, Math.min(2, value));
    if (id === "master") for (const g of MIX_GROUPS) apply(g.id);
    else apply(id);
    save();
    for (const l of listeners) l();
  },
  // The workshop: load what was saved, and save from now on.
  remember() {
    remembering = true;
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? "{}") as Record<string, unknown>;
      for (const g of MIX_GROUPS) {
        const v = saved[g.id];
        if (typeof v === "number" && isFinite(v)) levels[g.id] = Math.max(0, Math.min(2, v));
      }
    } catch {
      /* nothing saved, or no storage */
    }
    for (const g of MIX_GROUPS) apply(g.id);
    for (const l of listeners) l();
  },
  changed: () => MIX_GROUPS.filter((g) => levels[g.id] !== 1).map((g) => g.id),
  reset() {
    for (const g of MIX_GROUPS) levels[g.id] = 1;
    for (const g of MIX_GROUPS) apply(g.id);
    save();
    for (const l of listeners) l();
  },
  // Compact, for pasting back: percentages, only the ones moved from 100 (and the master always).
  json() {
    const out: Record<string, number> = {};
    for (const g of MIX_GROUPS) if (g.id === "master" || levels[g.id] !== 1) out[g.id] = Math.round(levels[g.id] * 100);
    return JSON.stringify({ mix: out });
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  }
};

// An AudioParam that follows a group: `base` at 100%.
export function mixParam(id: MixGroup, c: BaseAudioContext, param: AudioParam, base = 1) {
  let set = bound.get(id);
  if (!set) bound.set(id, (set = new Set()));
  set.add({ param, base, c });
  param.value = base * mixFactor(id);
}

// The group's gain in front of `dest` (made once per group and destination): connect a group's sounds to this instead
// of straight to `dest`.
const made = new WeakMap<AudioNode, Map<MixGroup, GainNode>>();
export function mixNode(c: BaseAudioContext, id: MixGroup, dest: AudioNode): GainNode {
  let m = made.get(dest);
  if (!m) made.set(dest, (m = new Map()));
  let g = m.get(id);
  if (!g) {
    g = c.createGain();
    mixParam(id, c, g.gain);
    g.connect(dest);
    m.set(id, g);
  }
  return g;
}

// An audio element's volume following a group (`base` at 100%; an element can't go over 1). Returns the unsubscribe.
export function mixElement(el: HTMLMediaElement, id: MixGroup, base: number) {
  const set = () => (el.volume = Math.max(0, Math.min(1, base * mixFactor(id))));
  set();
  return mix.subscribe(set);
}

if (typeof window !== "undefined") (window as unknown as { __mix: unknown }).__mix = mix; // for checks (tools/)
