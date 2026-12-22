// Clips in levels (Studio M4): a clip is an asset a level uses, as a Level Sequence or a Valve scene is (research/studio
// anim-models-sound.md §1). A clip declares named **slots**, the things in a level it acts on (the knife's: where it lies,
// "a prop"); the level fills them with its own piece or spot ids where it uses the clip: a trigger's clip action
// (`{ "clip": "knifeAll", "bind": { "pickup": "knife-1" } }`) or its opening (`"opening": { "clip": "clip:intro", "bind":
// { "wall": "entry", "look": "lure" } }`). A clip has named **events** (its marker layers, its lines and its beats that
// matter, and `end`), and a trigger can wait on one: `"after": "clip:knifeAll:stowed"`. The Animations page opens a clip
// in a level at a piece (`?clip=knifeAll&level=<id>&bind=knife-1`), so it is tuned where it plays.
// Pure: no React, no renderer, no game state (the game's side is ours/levelStory.ts; the Animations page's clips are
// src/timeline/clips/, which take their slots and events from here). Node tests import it.
import type { LevelFile, LevelTrigger, TriggerAction } from "./level";

type V3 = [number, number, number];

// ---- what a slot takes: a doorway (a doorway spot, `spots.<name>` with pos and normal, or a stair piece's), a prop
// piece (where it stands: `params.at`, turned by `params.yaw`), or any place (a prop, a piece's top, a spot, or "lure":
// the lure portal where it lies)
export type SlotKind = "doorway" | "prop" | "place";
export type Slot = { kind: SlotKind; label: string; default?: (l: LevelFile) => string | undefined };
export type ClipEvent = { name: string; t: number; label: string };
export type ClipDef = {
  id: string;
  label: string;
  slots: Record<string, Slot>;
  // its events by name, in time order, with what each is (LEVELS.md "Clips in a level" lists them)
  events: Record<string, string>;
  // how a level uses it: as its opening, from a trigger (a clip action), or not at all (the player's own gestures)
  use: "opening" | "trigger" | "player";
};

// The door loop's way in (the cistern's sealed doorway): where the opening has him stand, his back to it, by default.
const loopBottom = (l: LevelFile) => {
  const k = (l.links ?? []).find((x) => x.kind === "seamless-pair") as { bottom?: string } | undefined;
  return k?.bottom;
};
const LINE = 1.8; // the opening's two lines are 1.8 s each (the Animations page's audio layers)

export const CLIP_DEFS: Record<string, ClipDef> = {
  intro: {
    id: "intro", label: "The opening", use: "opening",
    slots: {
      wall: { kind: "doorway", label: "The doorway at his back (he stands INTRO.startFromWall in from it)", default: loopBottom },
      look: { kind: "place", label: "Where his look settles (lure: the portal on the floor)", default: () => "lure" }
    },
    events: { place: "“What is this place?” starts (sayPlace)", bars: "the bars slide away (barsOff)", handoff: "the controls are his (length)", that: "“…and what's that?” starts (sayThat)", end: "the last line is over (sayThat + 1.8 s)" }
  },
  knifeAll: {
    id: "knifeAll", label: "The knife: pick it up, look it over, put it away", use: "trigger",
    slots: { pickup: { kind: "prop", label: "Where the knife lies (a prop piece: its at and yaw)" } },
    events: { grabbed: "his fingers close on it (the pick-up's grab)", up: "standing, it in his hand (the look-over starts)", looked: "looked over (the put-away starts)", stowed: "pushed home in his pocket (the put-away's stow)", end: "hands at rest" }
  },
  knifePickup: {
    id: "knifePickup", label: "The knife: pick it up", use: "trigger",
    slots: { pickup: { kind: "prop", label: "Where the knife lies (a prop piece: its at and yaw)" } },
    events: { grabbed: "his fingers close on it", end: "standing, the grip settled" }
  },
  knifeInspect: { id: "knifeInspect", label: "The knife: look it over (in his hand)", use: "trigger", slots: {}, events: { end: "back down to carry" } },
  knifeStow: { id: "knifeStow", label: "The knife: put it away", use: "trigger", slots: {}, events: { stowed: "pushed home in his pocket", end: "hands at rest" } },
  cast: { id: "cast", label: "Call up a portal (Q)", use: "player", slots: {}, events: { end: "its end" } },
  close: { id: "close", label: "Close the held portal", use: "player", slots: {}, events: { end: "its end" } },
  closeOpen: { id: "closeOpen", label: "Close an open portal", use: "player", slots: {}, events: { end: "its end" } }
};
// Older and shorter names a level may use (the triggers' moments, the research's "knife").
export const CLIP_ALIAS: Record<string, string> = { knife: "knifeAll", "knife-pickup": "knifePickup", "knife-inspect": "knifeInspect", "knife-stow": "knifeStow", opening: "intro" };
// "clip:knifeAll", "knifeAll" or "knife" → "knifeAll"
export const clipId = (ref: string | undefined) => {
  const s = String(ref ?? "").replace(/^clip:/, "");
  return CLIP_ALIAS[s] ?? s;
};
export const clipDef = (ref: string | undefined): ClipDef | undefined => CLIP_DEFS[clipId(ref)];
// The clips a trigger can play, and the ones a level can open with.
export const TRIGGER_CLIPS = Object.values(CLIP_DEFS).filter((c) => c.use === "trigger").map((c) => c.id);
export const OPENING_CLIPS = Object.values(CLIP_DEFS).filter((c) => c.use === "opening").map((c) => c.id);

// ---- events, worked out from the values that play (the game: the live tables and the hands; the Animations page: the
// edit on screen), so a retimed clip's events move with it
export type OpeningTimes = { sayPlace: number; barsOff: number; length: number; sayThat: number };
export function openingEvents(I: OpeningTimes): ClipEvent[] {
  const E = CLIP_DEFS.intro.events;
  const list = [
    { name: "place", t: I.sayPlace },
    { name: "bars", t: I.barsOff },
    { name: "handoff", t: I.length },
    { name: "that", t: I.sayThat },
    { name: "end", t: Math.max(I.length, I.sayThat + LINE) }
  ];
  return list.map((e) => ({ ...e, label: E[e.name] })).sort((a, b) => a.t - b.t);
}
// The knife's: from its parts as the hands chain them (hands.js knifeParts: [name, where it starts, where it is cut]) and
// each part's own times (ACTIONS: grab, stow, dur).
export type KnifePart = [string, number, number];
export function knifeEvents(id: string, parts: KnifePart[], A: Record<string, { dur: number; grab?: number; stow?: number }>): ClipEvent[] {
  const E = CLIP_DEFS[id]?.events ?? {};
  const own: KnifePart[] = id === "knifeAll" ? parts : A[id] ? [[id, 0, A[id].dur]] : [];
  const at = (name: string) => own.find((p) => p[0] === name);
  const out: { name: string; t: number }[] = [];
  const pick = at("knifePickup"), look = at("knifeInspect"), stow = at("knifeStow");
  if (pick && A.knifePickup?.grab !== undefined) out.push({ name: "grabbed", t: pick[1] + A.knifePickup.grab });
  if (id === "knifeAll" && look) out.push({ name: "up", t: look[1] });
  if (id === "knifeAll" && stow) out.push({ name: "looked", t: stow[1] });
  if (stow && A.knifeStow?.stow !== undefined) out.push({ name: "stowed", t: stow[1] + A.knifeStow.stow });
  const last = own[own.length - 1];
  if (last) out.push({ name: "end", t: last[1] + last[2] });
  return out.filter((e) => e.name in E).map((e) => ({ ...e, label: E[e.name] })).sort((a, b) => a.t - b.t);
}
// `after: "clip:<clip>:<event>"` → its clip and event (null: not a clip's)
export function clipAfter(after: string | undefined): { clip: string; event: string } | null {
  const m = /^clip:([^:]+):([^:]+)$/.exec(after ?? "");
  return m ? { clip: clipId(m[1]), event: m[2] } : null;
}

// ---- what a slot's id names in a level
export type Place = { at: V3; yaw?: number; piece?: string; spot?: string };
const isV3 = (a: unknown): a is V3 => Array.isArray(a) && a.length === 3 && a.every((n) => typeof n === "number");
// Where a piece or spot is: a prop's `params.at` (and its yaw); a doorway spot's or stair's `pos`; a box's top, in its
// middle; a spot given as a point. Null: nothing of that name, or nothing with a place.
export function placeOf(l: LevelFile, name: string | undefined): Place | null {
  if (!name) return null;
  const p = l.pieces.find((x) => x.id === name) as { params?: { at?: unknown; yaw?: number; pos?: unknown }; min?: V3; max?: V3 } | undefined;
  if (p) {
    if (isV3(p.params?.at)) return { at: [...p.params!.at] as V3, yaw: typeof p.params!.yaw === "number" ? p.params!.yaw : 0, piece: name };
    if (isV3(p.params?.pos)) return { at: [...p.params!.pos] as V3, piece: name };
    if (isV3(p.min) && isV3(p.max)) return { at: [(p.min[0] + p.max[0]) / 2, p.max[1], (p.min[2] + p.max[2]) / 2], piece: name };
    return null;
  }
  const s = (l.spots as Record<string, unknown> | undefined)?.[name];
  if (isV3(s)) return { at: [...s] as V3, spot: name };
  const d = s as { pos?: unknown } | undefined;
  if (d && isV3(d.pos)) return { at: [...d.pos] as V3, spot: name };
  return null;
}
const isDoorway = (l: LevelFile, name: string) => {
  const s = (l.spots as Record<string, { pos?: unknown; normal?: unknown }> | undefined)?.[name];
  if (s && isV3(s.pos) && isV3(s.normal)) return true;
  const q = (l.pieces.find((x) => x.id === name) as { params?: { pos?: unknown; normal?: unknown } } | undefined)?.params;
  return !!q && isV3(q.pos) && isV3(q.normal);
};
// What is wrong with filling a slot with `value` in this level (null: it fits).
export function slotProblem(l: LevelFile, slot: Slot, value: string | undefined): string | null {
  if (!value) return "nothing bound";
  if (slot.kind === "doorway") return isDoorway(l, value) ? null : `"${value}" isn't a doorway (a doorway spot or a stair)`;
  if (value === "lure" && slot.kind === "place") return null;
  if (slot.kind === "prop") {
    const p = l.pieces.find((x) => x.id === value);
    if (!p) return `no piece "${value}"`;
    return p.kit === "prop" ? null : `"${value}" isn't a prop`;
  }
  return placeOf(l, value) ? null : `nothing called "${value}" with a place`;
}
// A use's binds with each slot's default filled in (what plays).
export function bindsOf(l: LevelFile, ref: string, bind?: Record<string, string>): Record<string, string> {
  const def = clipDef(ref);
  const out: Record<string, string> = {};
  for (const [k, s] of Object.entries(def?.slots ?? {})) {
    const v = bind?.[k] ?? s.default?.(l);
    if (v) out[k] = v;
  }
  return out;
}

// ---- the opening: `"opening": "clip:intro"` or `{ "clip": "clip:intro", "bind": {…} }`; left out, the level starts in
// play. Null also for a clip that is no opening.
export type OpeningRef = string | { clip: string; bind?: Record<string, string> };
export function openingOf(l: LevelFile): { clip: string; bind: Record<string, string> } | null {
  const o = (l as LevelFile & { opening?: OpeningRef }).opening;
  if (!o) return null;
  const ref = typeof o === "string" ? o : o.clip;
  const def = clipDef(ref);
  if (!def || def.use !== "opening") return null;
  return { clip: def.id, bind: bindsOf(l, def.id, typeof o === "string" ? undefined : o.bind) };
}

// ---- a trigger's action plays a clip when it names one and neither a line nor a moment (with a moment, `clip` is only
// the Animations page's link, as before)
export const playsClip = (a: TriggerAction) => !!a.clip && !a.say && !a.moment && clipDef(a.clip)?.use === "trigger";

// Every place the level uses a clip: its opening, and each trigger action that plays one (or links one).
export type ClipUse = { where: "opening" | { trigger: string; action: number }; label: string; clip: string; bind: Record<string, string>; plays: boolean };
export function clipUses(l: LevelFile): ClipUse[] {
  const out: ClipUse[] = [];
  const op = openingOf(l);
  if (op) out.push({ where: "opening", label: "The opening", clip: op.clip, bind: op.bind, plays: true });
  for (const t of (l.triggers ?? []) as LevelTrigger[])
    (t.do ?? []).forEach((a, i) => {
      if (!a.clip) return;
      const id = clipId(a.clip);
      out.push({ where: { trigger: t.id, action: i }, label: t.label || t.id, clip: id, bind: bindsOf(l, id, a.bind), plays: playsClip(a) });
    });
  return out;
}
// Does any clip the level plays need the found knife? (The game then builds the hands with it.)
export const needsKnife = (l: LevelFile) => clipUses(l).some((u) => u.plays && /^knife/.test(u.clip));

// ---- the Animations page's address for a clip in a level at a piece, from the Levels page (absolute, beside it)
// `bind`: the piece the link is about (the page finds the use that binds it, and takes its other slots from there too),
// or "slot:piece,slot:piece".
export function animationsLink(clip: string, level?: string, bind?: Record<string, string> | string) {
  const q = ["clip=" + encodeURIComponent(clipId(clip))];
  if (level) q.push("level=" + encodeURIComponent(level));
  const b = typeof bind === "string" ? bind : bind ? Object.entries(bind).map(([k, v]) => `${k}:${v}`).join(",") : "";
  if (b) q.push("bind=" + encodeURIComponent(b));
  q.push("noadapt");
  // (from the page's own address, not its <base>, which points a folder or two up at the shared assets when published:
  // the Levels page is <workshop>/levels/, the Animations page <workshop>/animations/; as wsNav.tsx does)
  if (typeof location !== "undefined" && location.href) return new URL("../animations/?" + q.join("&"), location.href).href;
  return "animations/?" + q.join("&");
}
// `?bind=` read back against a level: "knife-1" (the use of this clip that binds it, else the clip's first slot) or
// "slot:piece,…". Each slot's default fills the rest.
export function parseBind(l: LevelFile, clip: string, s: string | null | undefined): Record<string, string> {
  const id = clipId(clip), def = CLIP_DEFS[id];
  const out: Record<string, string> = {};
  const items = String(s ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  for (const x of items) {
    const i = x.indexOf(":");
    if (i > 0) out[x.slice(0, i)] = x.slice(i + 1);
    else {
      const use = clipUses(l).find((u) => u.clip === id && Object.values(u.bind).includes(x));
      if (use) Object.assign(out, use.bind);
      else {
        const first = Object.keys(def?.slots ?? {})[0];
        if (first) out[first] = x;
      }
    }
  }
  // the level's own use of it (its opening, its one trigger) when the address names no piece
  if (!items.length) {
    const use = clipUses(l).find((u) => u.clip === id);
    if (use) Object.assign(out, use.bind);
  }
  return bindsOf(l, id, out);
}
