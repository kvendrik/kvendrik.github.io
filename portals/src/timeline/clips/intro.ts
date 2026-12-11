// Workshop timeline clip: the opening (ours/intro.ts), the cistern's first visit. The loader's click lifts the black; he
// stands with his back to the sealed doorway, looks round (a curve of yaw and pitch), says "What is this place?", his
// look settles on the portal on the floor, the bars slide away, the controls are his and, after a breath, "…and what's
// that?". The user: "i need to tweak the timing of the looking around, the walking, the sound, how far he walks, from
// where he walks etc." and "also when the 'what is this place' plays". (5 Dec: the walk-in is gone, the opening back
// to the 3 Dec one: "lets go back to that and we'll talk more about how to improve it".)
// Every value is in INTRO, which the game reads each frame (readsLive); where he stands (the Look layer's "From the
// wall", or the map) is read as the room is made, so the trigger moves him to an edited one. Its own page: the cistern,
// the loader up (room "cistern", keepOpening).
import { CISTERN } from "../../29-portal/world";
import { intro, INTRO, introSway, type IntroKey } from "../../ours/intro";
import { type Clip, type ClipCtx, type ClipEdit, type Pt } from "../clip";
import { bindCurve } from "../layers/model";
import { bind, curveKeys, num } from "../targets";
import { openingLook, openingWall } from "../../ours/levelStory";
import { openingEvents } from "../../ours/clipBind";

const W = window as unknown as Record<string, any>;
const LOOK_KEYS = ["Eyes low as the black lifts", "Still a moment (rest)", "Up and left, toward the light", "Across the high wall", "The gallery and the doorway"];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const v = (key: string, name: string, unit: "s" | "m" | "m/s" | "rad" | "×" | "", note?: string) => num(INTRO as unknown as Record<string, any>, key, { name, file: "intro.ts", unit, note });

// ---- where he stands on the floor, and the portal he settles on. (Studio M4: the opening is the clip a level names,
// `opening`; its `wall` slot is the doorway at his back, in the cistern its entry, the same object the game uses; the
// page plays it in that level, engine.ts placeFor.)
const entry = (openingWall() ?? (CISTERN as unknown as { entry: { pos: number[]; normal: number[] } }).entry) as { pos: number[]; normal: number[] };
const inward: Pt = (() => { const n = Math.hypot(entry.normal[0], entry.normal[2]) || 1; return [-entry.normal[0] / n, -entry.normal[2] / n]; })();
const startYaw = (ctx: ClipCtx) => (ctx.vars.startYaw as number | undefined) ?? Math.atan2(-inward[0], -inward[1]);
const startAt = (e: ClipEdit): Pt => [entry.pos[0] + inward[0] * e.look.vals!.fromWall, entry.pos[2] + inward[1] * e.look.vals!.fromWall];
const lure = (ctx: ClipCtx) => (ctx.vars.lure as number[] | undefined) ?? openingLook() ?? CISTERN.lure;
// the look that faces the portal from where he stands (yaw from the start's)
function onPortal(e: ClipEdit, ctx: ClipCtx) {
  const [x, z] = startAt(e), L = lure(ctx), eye = ((ctx.vars.floor as number | undefined) ?? CISTERN.walk) + 1.62;
  const dx = L[0] - x, dz = L[2] - z;
  return [wrap(Math.atan2(-dx, -dz) - startYaw(ctx)), Math.atan2(L[1] - eye, Math.hypot(dx, dz))];
}

const CH = [
  { id: "yaw", name: "Yaw", color: "var(--tl-look)", angle: true, words: ["right", "left"] as [string, string] },
  { id: "pitch", name: "Pitch", color: "#e8e8e8", angle: true, words: ["down", "up"] as [string, string] }
];
// the opening's times as the edit on screen has them (the events move with them)
const timesOf = (e: ClipEdit) => ({ sayPlace: e.place.delay, barsOff: e.bars.delay, length: e.handoff.delay, sayThat: e.that.delay });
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
      kind: "curve", id: "look", name: "Look", color: "var(--tl-look)", note: "intro.ts KEYS, SETTLE: yaw and pitch from the start's, then the portal on the floor; START_FROM_WALL: where he stands",
      channels: CH,
      keyNames: (i) => `Key ${i + 1}${LOOK_KEYS[i] ? ": " + LOOK_KEYS[i].toLowerCase() : ""}`,
      end: { label: "On the portal", value: onPortal },
      bind: [
        ...bindCurve({ channels: CH }, curveKeys(INTRO as unknown as Record<string, any>, "keys", { name: "KEYS", file: "intro.ts", note: "seconds from the click; yaw from where he faces at the start, + left; pitch + up; radians", channels: CH, comments: LOOK_KEYS }), v("settle", "SETTLE", "s", "on the portal")),
        bind("vals.fromWall", v("startFromWall", "START_FROM_WALL", "m", "where he stands, in from the sealed doorway (index.tsx, as the room is made)"))
      ],
      triggerVals: ["fromWall"],
      fields: [
        { kind: "number", label: "From the wall", path: "vals.fromWall", unit: "m", min: 0.31, max: 8, step: 0.01 },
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
    { kind: "marker", id: "handoff", name: "Hand-off", color: "var(--tl-hint)", note: "intro.ts LENGTH: the controls are his", label: "The controls are his", bind: [bind("delay", v("length", "LENGTH", "s", "seconds from the click"))] },
    // its events (Studio M4, ours/clipBind.ts): the markers and lines above as a level's trigger can wait on them
    // ("after": "clip:intro:handoff"), moving with them as they are retimed here
    {
      kind: "ticks", id: "events", name: "Events", color: "var(--tl-hint)", label: "Event",
      note: "ours/clipBind.ts openingEvents: what a level's trigger can wait on (\"after\": \"clip:intro:<event>\"), read-only",
      from: (e) => openingEvents(timesOf(e)).map((x) => x.t),
      labels: (e) => openingEvents(timesOf(e)).map((x) => `clip:intro:${x.name} · ${x.label}`)
    }
  ],
  // what runs on the wall clock: the black lifting (#load's opacity, 2.8 s ease), the bars sliding (1.3 s)
  wallClock: [
    { selector: "#load", prop: "opacity", start: () => 0, dur: 2.8, ease: [0.25, 0.1, 0.25, 1], value: (u) => String(1 - u) },
    { selector: "#bars i:first-child", prop: "transform", start: (e) => e.bars.delay, dur: 1.3, ease: [0.45, 0, 0.2, 1], value: (u) => `translateY(${-101 * u}%)` },
    { selector: "#bars i:last-child", prop: "transform", start: (e) => e.bars.delay, dur: 1.3, ease: [0.45, 0, 0.2, 1], value: (u) => `translateY(${101 * u}%)` }
  ],
  // the floor from above: the sealed doorway, where he stands (along the wall's normal), the portal, and where he looks
  // now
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
      { id: "start", cls: "start", label: (e) => `Where he stands: ${e.look.vals!.fromWall.toFixed(2)} m from the wall (drag)`, at: startAt, drag: { kind: "axis", origin: [entry.pos[0], entry.pos[2]], dir: inward, min: 0.31, max: 8, set: (e, d) => { e.look.vals!.fromWall = d; } } }
    ],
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
    const at = openingLook(); // (the level's opening may settle the look on another place than the lure)
    if (at) r.ctx.vars.lure = at;
    else if (p?.pos) r.ctx.vars.lure = [p.pos.x, p.pos.y, p.pos.z];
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
