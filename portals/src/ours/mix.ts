// The mixer: one level per group of sounds (1 = as designed, 0 to 2), and a master over all of them, from a data file
// (below). The game's own level constants stay the 100% point; these only scale them. Sounds in the engine's
// context pass through one shared GainNode per group and destination (`mixNode`), so a change is heard at once, even
// on a sound already playing. The music (its own context, audio.js) and the room beds (audio elements) read `mixFactor`.

// The levels are a data file (data/mix.json, all 1 as designed; its schema, with every group, is mix.data.ts; DATA.md).
// The workshop's Mixer edits them through the studio's override layer (shared/data/studio.ts), which keeps them in the
// workshop's browser and sends them to any open game tab; the public game plays the file.
import { MIX, MIX_GROUPS, type MixGroup } from "./mix.data";
import { onTable } from "../shared/data/table";
import { studio } from "../shared/data/studio";
export { MIX_GROUPS, type MixGroup };

const levels = MIX.live as Record<MixGroup, number>;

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

// Whenever the levels change (the Mixer, an override from another page, a reset), every bound sound follows.
onTable("mix", () => {
  for (const g of MIX_GROUPS) apply(g.id);
  for (const l of listeners) l();
});
export const mix = {
  get: (id: MixGroup) => levels[id],
  set(id: MixGroup, value: number) {
    studio.set("mix", id, Math.max(0, Math.min(2, value)));
  },
  // the groups that differ from the file (or from what Save last wrote into it)
  changed: () => MIX_GROUPS.filter((g) => levels[g.id] !== studio.baseAt("mix", g.id)).map((g) => g.id),
  reset() {
    studio.reset("mix");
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
