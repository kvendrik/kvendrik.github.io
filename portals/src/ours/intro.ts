// The opening (the cistern, the first visit only). The loader's bar fades and "Click to play" comes up; a click lifts the
// black slowly. He starts right at the back wall (the sealed doorway he will one day come back through), letterboxed,
// the controls not yet his, and is already walking a few slow steps in as the black lifts (the walk's own head bob and
// footsteps), his eyes low. As the room clears his look is caught up and to the left, toward the light, and he slows to a
// stop gazing up; his look crosses the high wall and holds there as he says to himself, softly, "What is this place?";
// then the gallery, and down to the small portal lying on the floor; the bars slide away, the controls are his, and:
// "…and what's that?".
// Coming back in through the top door never plays it again (it is once a page load).
// index.tsx drives the look with stepIntro() every frame while it runs, walks him with `introWalk`, and ignores input
// while `locked()` is true. Every timing and distance is in INTRO (below), read each frame: the workshop's timeline
// (src/timeline/clips/intro.ts) changes it live; as written here, the opening plays as designed. The look is a keyed
// curve (ours/curve.ts), evaluated by the same code the timeline draws it with.
import { voiceLine } from "./moments";
import { evalCurve, unwrapAngles, type CurveKey, type Ease } from "./curve";

export const VOICE_PLACE = "sounds/voice-place.mp3"; // "What is this place?" (1.8 s)
export const VOICE_THAT = "sounds/voice-that.mp3"; // "…and what's that?" (1.8 s)

type Phase = "waiting" | "playing" | "done";
export const intro = {
  phase: "waiting" as Phase,
  cinematic: false, // false: a click just starts play (the hall, or a later visit)
  t: 0,
  said: 0,
  from: { yaw: 0, pitch: 0 },
};
(globalThis as unknown as { __intro: unknown }).__intro = intro;

// (User, playtest 4 Dec: "starts all the way at the back wall looking ahead, walks a few steps slowly and starts looking
// around and says his line".) Where he stands as the black lifts: this far in from the sealed doorway's face, his back
// against it (the body is 0.3 m round, so 6 cm to spare).
export const START_FROM_WALL = 0.36; // (INTRO.startFromWall)
// The walk-in, read by index.tsx each frame while the opening plays: `x`/`z` the velocity he walks at (m/s, 0 standing),
// `stride` the step length (m) the footsteps and the head bob count while he walks, and `gait` the speed that counts as
// a full walk for the bob (his slow walk is a whole walk, not a shuffle: full strides, just unhurried). All 0 otherwise.
export const introWalk = { x: 0, z: 0, stride: 0, gait: 0 };
(globalThis as unknown as { __introWalk: unknown }).__introWalk = introWalk;
const stopWalk = () => {
  introWalk.x = introWalk.z = introWalk.stride = introWalk.gait = 0;
};

// Input belongs to the player only once the opening is over (or there is none).
export const locked = () => intro.phase !== "done";

const bars = () => document.getElementById("bars");

// The click on the loader (main.tsx): with the cinematic, it plays; otherwise play starts at once.
export function beginIntro() {
  if (intro.phase !== "waiting") return;
  if (!intro.cinematic) return finishIntro();
  intro.phase = "playing";
  intro.t = 0;
  intro.said = 0;
  stopWalk();
  // the bars are there already as the black lifts (no slide in)
  const b = bars();
  if (b) {
    for (const i of Array.from(b.children) as HTMLElement[]) i.style.transition = "none";
    b.classList.add("on");
    void b.offsetHeight;
    for (const i of Array.from(b.children) as HTMLElement[]) i.style.transition = "";
  }
}

export function finishIntro() {
  intro.phase = "done";
  stopWalk();
  bars()?.classList.remove("on");
  window.dispatchEvent(new Event("intro:done"));
}

// Skip straight to play (the dev panel, the tests): wherever the walk had got to, he stops there.
export function skipIntro() {
  if (intro.phase === "done") return;
  document.getElementById("load")?.classList.add("done");
  finishIntro();
}
(globalThis as unknown as { __skipIntro: unknown }).__skipIntro = skipIntro;

// The walk-in (seconds after the click). (User, on the Animations page: "walk from the start and blend walking with
// looking more. make it feel natural instead of sequenced".) He is already walking as the black lifts: WALK_M straight
// ahead, easing into it over WALK_IN (mostly still under the black) and to a stop over a long WALK_OUT that begins as his
// eyes lift to the light, so the look slows him: he drifts to a halt gazing up, rather than stopping and then looking.
// (A smoothstep of the speed both ways: no dolly start or stop.) (INTRO.walk*: these are its defaults.)
const WALK_AT = 0;
const WALK_M = 3.1;
const WALK_V = 0.85; // m/s at his most (his full walk is 4.2): a slow, awed walk
const WALK_IN = 1.2;
const WALK_OUT = 3.0; // from 2.75 s, as the turn up to the light gets going, to the stop at 5.75 s
const WALK_T = WALK_M / WALK_V + (WALK_IN + WALK_OUT) / 2; // 5.75 s
const WALK_END = WALK_AT + WALK_T; // 5.75 s
// m a step: a slow walk's short step (about 1.4 steps a second at 0.85 m/s, not 1.1 with 0.72 m steps, which read as
// slow motion), 5 footfalls (1.4, 2.1, 2.8, 3.6, 4.8 s) and the feet brought together as he stops
const WALK_STRIDE = 0.6;
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const walkTime = () => INTRO.walkM / INTRO.walkV + (INTRO.walkIn + INTRO.walkOut) / 2;
function walkSpeed(t: number) {
  const u = t - INTRO.walkAt, T = walkTime();
  if (u <= 0 || u >= T) return 0;
  return INTRO.walkV * Math.min(smooth(u / INTRO.walkIn), smooth((T - u) / INTRO.walkOut));
}

// The look, as yaw/pitch keys over time. Yaw is relative to where he starts facing; the last key is the portal on the
// floor, worked out each frame. Between keys: a smooth cubic; `rest` keys are at rest (no speed through them, so a move
// away from one starts from still: no pop).
// (User, on the strip: "looking around should start while he's walking so it doesn't feel too sequenced"; then, on the
// Animations page: "walk from the start and blend walking with looking more. make it feel natural instead of
// sequenced".) Shaped on how the head moves on a slow, awed walk into a big space: no stop-and-go while walking (no rest
// key until he has stopped); the look begins while he walks, as the black clears, and slows him; a quick head turn to
// what catches the eye (about 35°/s at its fastest, landing a touch past and drifting back), then holds on things of
// interest with only a slow drift, a slow pan between them, and the line said into a held look. The keys he moves through
// have their own tangents (ease "tangent"): the turn's start with no wind-up the other way first, its landing still on
// the way up the shaft, the pan's arrival smooth in acceleration into the hold. The head bob (bodyFeel.ts, from the
// stride) runs on under it and dies with the walk.
const KEYS: { t: number; yaw: number; pitch: number; rest?: boolean; ease?: Ease; tan?: { yaw?: number; pitch?: number } }[] = [
  { t: 0.0, yaw: -0.03, pitch: -0.07, rest: true }, // out of the black, walking in: the eyes on the floor a few steps ahead
  { t: 2.5, yaw: 0.06, pitch: -0.02, ease: "tangent", tan: { yaw: 0.1, pitch: 0.06 } }, // the room clears: the eyes lift, the turn begins
  { t: 4.2, yaw: 0.72, pitch: 0.39, ease: "tangent", tan: { yaw: 0, pitch: 0.045 } }, // up and left to the light, the head a touch past it
  { t: 6.7, yaw: 0.665, pitch: 0.47, rest: true }, // held on the shaft of light, drifting back and up it (he has stopped, 5.75 s)
  { t: 9.9, yaw: 0.1, pitch: 0.46, ease: "tangent", tan: { yaw: -0.12, pitch: -0.01 } }, // a slow pan across the high wall
  { t: 11.85, yaw: 0.06, pitch: 0.445, rest: true }, // held there through "What is this place?"
  { t: 12.95, yaw: -0.195, pitch: 0.22, rest: true }, // the gallery and the doorway: a moment on it, then down to the portal
];
const SETTLE = 15.0; // on the portal
const BARS_OFF = SETTLE + 0.2; // the bars slide away (1.3 s)
export const LENGTH = SETTLE + 0.9; // 15.9 s: the controls are his; then, after a breath, "…and what's that?"
// The two lines, each at its own time from the click (moving the walk or the hand-off moves neither). "What is this
// place?" 0.4 s after the slow pan lands on the high wall, into the held look (user: 10.3 s); "…and what's that?" once
// the controls are his and he is looking at the portal (user: 17.167 s).
const SAY_PLACE = 10.3;
const SAY_THAT = 17.167;

// The opening's tuning, all in one place and read every frame: times in seconds from the click, distances in metres,
// yaw/pitch in radians (yaw from where he faces at the start). The keys are the look's (the portal on the floor is the
// last, at `settle`; each key may have its own ease or tangents: ours/curve.ts); `walkTurn` turns the walk off straight
// ahead. `aim` is the timeline's alone ("Set from view": the look held there while you aim): null in the game.
export type IntroKey = { t: number; yaw: number; pitch: number; rest?: boolean; ease?: Ease; tan?: { yaw?: number; pitch?: number } };
export const INTRO = {
  startFromWall: START_FROM_WALL,
  walkAt: WALK_AT,
  walkM: WALK_M,
  walkV: WALK_V,
  walkIn: WALK_IN,
  walkOut: WALK_OUT,
  stride: WALK_STRIDE,
  walkTurn: 0,
  keys: KEYS as IntroKey[],
  settle: SETTLE,
  barsOff: BARS_OFF,
  length: LENGTH,
  sayPlace: SAY_PLACE,
  sayThat: SAY_THAT,
  placeGain: 0.62,
  thatGain: 0.6,
  aim: null as null | { yaw: number; pitch: number },
};
(globalThis as unknown as { __INTRO: unknown }).__INTRO = INTRO;

// Where he looks at time t (seconds from the click), as yaw/pitch: the keys, then the portal on the floor (`target`, the
// yaw/pitch that faces it), with a breath and a little sway in it (introSway). The keys' path is introPath, which the
// workshop's timeline draws.
export function introPath(t: number, startYaw: number, target: { yaw: number; pitch: number }, I = INTRO) {
  const keys = [...I.keys.map((k) => ({ ...k, yaw: startYaw + k.yaw, pitch: k.pitch, rest: !!k.rest })), { t: I.settle, yaw: target.yaw, pitch: target.pitch, rest: true }] as CurveKey[];
  unwrapAngles(keys, "yaw"); // the path never swings the long way round
  const [yaw, pitch] = evalCurve(keys, ["yaw", "pitch"], t);
  return { yaw, pitch };
}
export function introLook(t: number, startYaw: number, target: { yaw: number; pitch: number }, I = INTRO) {
  const SETTLE = I.settle;
  let yaw: number, pitch: number;
  if (I.aim) {
    // (the timeline aiming a key: held there, the breath and sway as at that moment)
    yaw = startYaw + I.aim.yaw;
    pitch = I.aim.pitch;
  } else ({ yaw, pitch } = introPath(t, startYaw, target, I));
  const sway = introSway(t, SETTLE);
  pitch += sway.pitch;
  yaw += sway.yaw;
  return { yaw, pitch };
}
// A breath in it, and the small unsteadiness of a head held still.
// QA: the sway eases down to half as he settles (it halved in one frame at SETTLE: a 0.3° snap of the view)
export function introSway(t: number, SETTLE = INTRO.settle) {
  const settled = Math.min(1, Math.max(0, (t - SETTLE) / 0.9));
  const calm = 1 - 0.5 * settled * settled * (3 - 2 * settled);
  return { pitch: calm * (0.012 * Math.sin(t * 1.25) + 0.004 * Math.sin(t * 3.1 + 1)), yaw: calm * (0.008 * Math.sin(t * 0.71 + 0.4) + 0.003 * Math.sin(t * 2.3)) };
}
// The walk's speed at time t (m/s; 0 standing), and its length in seconds (the workshop's timeline draws them).
export const introWalkSpeed = (t: number) => walkSpeed(t);
export const introWalkTime = () => walkTime();

// Every frame while it plays: where he looks (and, through `introWalk`, how he walks). `target` is the yaw/pitch that
// faces the portal on the floor.
export function stepIntro(dt: number, startYaw: number, target: { yaw: number; pitch: number }) {
  if (intro.phase !== "playing") return null;
  intro.t += Math.min(dt, 0.1);
  const t = intro.t;
  // the walk: straight ahead along the way he faces at the start
  const I = INTRO;
  const v = walkSpeed(t);
  if (v > 0) {
    introWalk.x = -Math.sin(startYaw + I.walkTurn) * v;
    introWalk.z = -Math.cos(startYaw + I.walkTurn) * v;
    introWalk.stride = I.stride;
    introWalk.gait = I.walkV * 1.15; // the bob of a real walk (at 1/4.2 of it, his slow steps barely moved the eye)
  } else stopWalk();
  const { yaw, pitch } = introLook(t, startYaw, target);

  // each once, at its own time (`said`: 1 the place line, 2 the bars, 4 the that line)
  const that = () => voiceLine(VOICE_THAT, () => undefined, { gain: I.thatGain, wet: 0.12, duckFor: 3 });
  if (!(intro.said & 1) && t > I.sayPlace) {
    intro.said |= 1;
    voiceLine(VOICE_PLACE, () => undefined, { gain: I.placeGain, wet: 0.14, duckFor: 3 });
  }
  if (!(intro.said & 2) && t > I.barsOff) {
    intro.said |= 2;
    bars()?.classList.remove("on");
  }
  if (!(intro.said & 4) && t > I.sayThat) {
    intro.said |= 4;
    that();
  }
  if (t >= I.length) {
    finishIntro();
    // (after the hand-off the opening's clock stops: the line waits on the wall clock)
    if (!(intro.said & 4)) {
      intro.said |= 4;
      window.setTimeout(that, Math.round((I.sayThat - I.length) * 1000));
    }
  }
  return { yaw, pitch };
}
