// Workshop timeline clip: the opening (ours/intro.ts), the cistern's first visit. The loader's click lifts the black; he
// stands at the sealed doorway, walks a few slow steps in, looks round (a curve of yaw and pitch), says "What is this
// place?", his look settles on the portal on the floor, the bars slide away, the controls are his and, after a breath,
// "…and what's that?". The user: "i need to tweak the timing of the looking around, the walking, the sound, how far he
// walks, from where he walks etc." and "also when the 'what is this place' plays".
// Every value is in INTRO, which the game reads each frame (readsLive); the start position is read as the room is made,
// so the trigger moves him to an edited one. Its own page: the cistern, the loader up (room "cistern", keepOpening).
import { CISTERN } from "../../29-portal/world";
import { intro, INTRO, introSway, type IntroKey } from "../../ours/intro";
import { FPS, type Clip, type ClipCtx, type ClipEdit, type LayerEdit, type Pt } from "../clip";
import { bindCurve } from "../layers/model";
import { bind, curveKeys, derived, num } from "../targets";

const W = window as unknown as Record<string, any>;
const LOOK_KEYS = ["Out of the black, walking: eyes low", "The room clears: the eyes lift, the turn begins", "Up and left to the light, a touch past", "Held on the light (he has stopped)", "Across the high wall", "Held there through the line", "The gallery and the doorway"];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const v = (key: string, name: string, unit: "s" | "m" | "m/s" | "rad" | "×" | "", note?: string) => num(INTRO as unknown as Record<string, any>, key, { name, file: "intro.ts", unit, note });

// ---- the walk: its speed from its length (the eases take half their length each), and its footfalls (index.tsx: a step
// each stride walked)
const speedOf = (l: LayerEdit) => l.vals!.m / (l.dur - (l.vals!.in + l.vals!.out) / 2);
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const speedAt = (l: LayerEdit, t: number) => {
  const u = t - l.delay;
  return u <= 0 || u >= l.dur ? 0 : speedOf(l) * Math.min(smooth(u / l.vals!.in), smooth((l.dur - u) / l.vals!.out));
};
function footfalls(l: LayerEdit) {
  const out: number[] = [];
  let s = 0;
  for (let f = Math.floor(l.delay * FPS); f <= Math.ceil((l.delay + l.dur) * FPS) + 1; f++) {
    s += speedAt(l, f / FPS) / FPS;
    if (s > l.vals!.stride) { s = 0; out.push(f / FPS); }
  }
  return out;
}

// ---- where he starts and stops on the floor, and the portal he settles on
const entry = (CISTERN as unknown as { entry: { pos: number[]; normal: number[] } }).entry;
const inward: Pt = (() => { const n = Math.hypot(entry.normal[0], entry.normal[2]) || 1; return [-entry.normal[0] / n, -entry.normal[2] / n]; })();
const startYaw = (ctx: ClipCtx) => (ctx.vars.startYaw as number | undefined) ?? Math.atan2(-inward[0], -inward[1]);
const startAt = (e: ClipEdit): Pt => [entry.pos[0] + inward[0] * e.walk.vals!.fromWall, entry.pos[2] + inward[1] * e.walk.vals!.fromWall];
const endAt = (e: ClipEdit, ctx: ClipCtx): Pt => {
  const [x, z] = startAt(e), a = startYaw(ctx) + e.walk.vals!.turn, m = e.walk.vals!.m;
  return [x - Math.sin(a) * m, z - Math.cos(a) * m];
};
const lure = (ctx: ClipCtx) => (ctx.vars.lure as number[] | undefined) ?? CISTERN.lure;
// the look that faces the portal from where the walk ends (yaw from the start's)
function onPortal(e: ClipEdit, ctx: ClipCtx) {
  const [x, z] = endAt(e, ctx), L = lure(ctx), eye = ((ctx.vars.floor as number | undefined) ?? CISTERN.walk) + 1.62;
  const dx = L[0] - x, dz = L[2] - z;
  return [wrap(Math.atan2(-dx, -dz) - startYaw(ctx)), Math.atan2(L[1] - eye, Math.hypot(dx, dz))];
}

const CH = [
  { id: "yaw", name: "Yaw", color: "var(--tl-look)", angle: true, words: ["right", "left"] as [string, string] },
  { id: "pitch", name: "Pitch", color: "#e8e8e8", angle: true, words: ["down", "up"] as [string, string] }
];
const C = CISTERN as unknown as { hall: { x: number; z: number }; gallery: { front: number }; block: { x: Pt; z: Pt } };

export const introClip: Clip = {
  id: "intro",
  label: "Opening",
  short: "Opening",
  group: "Opening",
  preparing: "The cistern, the loader up",
  room: "cistern",
  keepOpening: true,
  readsLive: true,
  layers: [
    {
      kind: "span", id: "black", name: "Black lift", color: "var(--tl-hint)", note: "out/index.html #load: the black lifts over 2.8 s from the click (CSS ease), read-only", readOnly: true,
      derive: () => ({ start: 0, end: 2.8, marks: [{ t: 0, label: "The click" }, { t: 2.8, label: "Clear" }] })
    },
    {
      kind: "span", id: "walk", name: "Walk", color: "var(--tl-walk)", note: "intro.ts WALK_AT, WALK_M, WALK_V, WALK_IN, WALK_OUT, WALK_STRIDE, START_FROM_WALL",
      ease: { in: "in", out: "out" },
      label: (l) => `${speedOf(l).toFixed(2)} m/s · ${footfalls(l).length} steps · ${l.vals!.m.toFixed(2)} m`,
      curve: (l, _e, s) => {
        const top = speedOf(l), out: number[] = [];
        for (let f = 0; f <= Math.round(s * FPS); f++) out.push((speedAt(l, f / FPS) / top) * 0.9);
        return { values: out, until: Math.round((l.delay + l.dur) * FPS) + 2 };
      },
      triggerVals: ["fromWall"],
      bind: [
        bind("delay", v("walkAt", "WALK_AT", "s", "seconds from the click")),
        bind("vals.m", v("walkM", "WALK_M", "m")),
        bind("vals.in", v("walkIn", "WALK_IN", "s")),
        bind("vals.out", v("walkOut", "WALK_OUT", "s")),
        bind("vals.stride", v("stride", "WALK_STRIDE", "m")),
        bind("vals.fromWall", v("startFromWall", "START_FROM_WALL", "m")),
        bind("vals.turn", v("walkTurn", "INTRO.walkTurn", "rad", "+ left of straight ahead; a new WALK_TURN for it")),
        derived(v("walkV", "WALK_V", "m/s", "the walk takes WALK_M / WALK_V + (WALK_IN + WALK_OUT) / 2"), speedOf, (l, s) => { l.dur = l.vals!.m / s + (l.vals!.in + l.vals!.out) / 2; })
      ],
      fields: [
        { kind: "number", label: "Distance", path: "vals.m", unit: "m", min: 0.3, max: 12, step: 0.05 },
        { kind: "number", label: "From the wall", path: "vals.fromWall", unit: "m", min: 0.31, max: 8, step: 0.01 },
        { kind: "number", label: "Stride", path: "vals.stride", unit: "m", min: 0.3, max: 1.4, step: 0.01 },
        { kind: "angle", label: "Direction", path: "vals.turn", min: -60, max: 60, step: 0.5, words: ["right", "left"] },
        { kind: "readout", label: "Speed", text: (l) => `${speedOf(l).toFixed(2)} m/s (his full walk 4.2)` },
        { kind: "readout", label: "Steps", text: (l) => `${footfalls(l).length}` }
      ]
    },
    { kind: "ticks", id: "steps", name: "Footsteps", color: "var(--tl-walk)", note: "index.tsx: a footfall each WALK_STRIDE walked (from the walk), read-only", label: "Footfall", from: (e) => footfalls(e.walk) },
    {
      kind: "curve", id: "look", name: "Look", color: "var(--tl-look)", note: "intro.ts KEYS, SETTLE: yaw and pitch from the start's, then the portal on the floor",
      channels: CH,
      keyNames: (i) => `Key ${i + 1}${LOOK_KEYS[i] ? ": " + LOOK_KEYS[i].toLowerCase() : ""}`,
      end: { label: "On the portal", value: onPortal },
      bind: bindCurve({ channels: CH }, curveKeys(INTRO as unknown as Record<string, any>, "keys", { name: "KEYS", file: "intro.ts", note: "seconds from the click; yaw from where he faces at the start, + left; pitch + up; radians", channels: CH, comments: LOOK_KEYS }), v("settle", "SETTLE", "s", "on the portal")),
      fields: [
        {
          kind: "view", label: "Set from view", paths: ["key.yaw", "key.pitch"], drag: [-0.004, -0.004], limits: [[-7, 7], [-1.45, 1.45]],
          // what the view shows, less the breath in it (introSway), from where he faced at the start
          read: (ctx) => {
            const s = W.__portalState.state, sw = introSway(intro.t);
            return [wrap(s.yaw - sw.yaw - startYaw(ctx)), s.pitch - sw.pitch];
          },
          hold: (h) => { INTRO.aim = h ? { yaw: h[0], pitch: h[1] } : null; }
        }
      ]
    },
    { kind: "audio", id: "place", name: "Place line", words: "“What is this place?”", color: "var(--tl-voice)", note: "intro.ts SAY_PLACE: voiceLine(VOICE_PLACE), 1.8 s; ducks the mix for 3 s", length: 1.8, duck: 3, bind: [bind("delay", v("sayPlace", "SAY_PLACE", "s", "seconds from the click")), bind("vals.gain", v("placeGain", "INTRO.placeGain", "×", "voiceLine(VOICE_PLACE)'s gain"))] },
    { kind: "audio", id: "that", name: "That line", words: "“…and what's that?”", color: "var(--tl-voice)", note: "intro.ts SAY_THAT: voiceLine(VOICE_THAT), 1.8 s; ducks the mix for 3 s", length: 1.8, duck: 3, bind: [bind("delay", v("sayThat", "SAY_THAT", "s", "seconds from the click")), bind("vals.gain", v("thatGain", "INTRO.thatGain", "×", "voiceLine(VOICE_THAT)'s gain"))] },
    { kind: "marker", id: "bars", name: "Bars off", color: "var(--tl-hint)", note: "intro.ts BARS_OFF: the bars slide away (1.3 s)", label: "The bars slide away", bind: [bind("delay", v("barsOff", "BARS_OFF", "s", "seconds from the click"))] },
    { kind: "marker", id: "handoff", name: "Hand-off", color: "var(--tl-hint)", note: "intro.ts LENGTH: the controls are his", label: "The controls are his", bind: [bind("delay", v("length", "LENGTH", "s", "seconds from the click"))] }
  ],
  // what runs on the wall clock: the black lifting (#load's opacity, 2.8 s ease), the bars sliding (1.3 s)
  wallClock: [
    { selector: "#load", prop: "opacity", start: () => 0, dur: 2.8, ease: [0.25, 0.1, 0.25, 1], value: (u) => String(1 - u) },
    { selector: "#bars i:first-child", prop: "transform", start: (e) => e.bars.delay, dur: 1.3, ease: [0.45, 0, 0.2, 1], value: (u) => `translateY(${-101 * u}%)` },
    { selector: "#bars i:last-child", prop: "transform", start: (e) => e.bars.delay, dur: 1.3, ease: [0.45, 0, 0.2, 1], value: (u) => `translateY(${101 * u}%)` }
  ],
  // the floor from above: the sealed doorway, where he starts (along the wall's normal) and stops (anywhere: the walk's
  // distance and direction), the portal, and where he looks now
  map: {
    bounds: { x: [-C.hall.x - 0.6, C.hall.x + 0.6], z: [-C.hall.z - 0.6, C.hall.z + 0.6] },
    shapes: [
      { kind: "rect", x: [-C.hall.x, C.hall.x], z: [-C.hall.z, C.hall.z], cls: "room" },
      { kind: "rect", x: [-C.hall.x, C.hall.x], z: [-C.hall.z, C.gallery.front], cls: "ledge" },
      { kind: "rect", x: C.block.x, z: C.block.z, cls: "block" },
      { kind: "line", a: [entry.pos[0] - 1.3, entry.pos[2]], b: [entry.pos[0] + 1.3, entry.pos[2]], cls: "door" },
      { kind: "dot", at: [CISTERN.lure[0], CISTERN.lure[2]], cls: "target" }
    ],
    points: [
      { id: "start", cls: "start", label: (e) => `Start: ${e.walk.vals!.fromWall.toFixed(2)} m from the wall (drag)`, at: startAt, drag: { kind: "axis", origin: [entry.pos[0], entry.pos[2]], dir: inward, min: 0.31, max: 8, set: (e, d) => { e.walk.vals!.fromWall = d; } } },
      {
        id: "end", cls: "end", label: (e) => `Where he stops: ${e.walk.vals!.m.toFixed(2)} m on (drag)`, at: endAt,
        drag: { kind: "polar", origin: (e) => startAt(e), min: 0.3, max: 14, set: (e, r, yaw, ctx) => { e.walk.vals!.m = r; e.walk.vals!.turn = Math.round(wrap(yaw - startYaw(ctx)) * 1000) / 1000; } }
      }
    ],
    lines: (e, ctx) => [[startAt(e), endAt(e, ctx)]],
    wedges: () => {
      const s = W.__portalState?.state;
      return s ? [{ at: [s.feet.x, s.feet.z] as Pt, yaw: s.yaw, half: 0.45 }] : [];
    },
    caption: "Doorway at the bottom"
  },
  async prepare(r) {
    await r.run(() => intro.phase === "waiting" && !!document.querySelector("#load.ready"), 20, "the loader");
    await r.wait(1);
    const s = W.__portalState.state, p = W.__portalState.portals?.[0];
    r.ctx.vars.startYaw = s.yaw;
    r.ctx.vars.floor = s.feet.y;
    if (p?.pos) r.ctx.vars.lure = [p.pos.x, p.pos.y, p.pos.z];
  },
  trigger(_ctx, e) {
    // an edited start (the room put him at the game's as it was made), then the click
    const s = W.__portalState.state, [x, z] = startAt(e);
    if (Math.abs(s.feet.x - x) > 1e-6 || Math.abs(s.feet.z - z) > 1e-6) {
      s.feet.x = x;
      s.feet.z = z;
      s.vel.set(0, 0, 0);
    }
    document.getElementById("load")?.click();
  }
};
export type { IntroKey };
