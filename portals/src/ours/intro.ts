// The opening (the cistern, the first visit only). The loader's bar fades and "Click to play" comes up; a click lifts the
// black slowly. He stands with his back to the wall, letterboxed, the controls not yet his: he looks round slowly, up
// toward the light, and says to himself, softly, "What is this place?". His look drifts across the room and settles on
// the small portal lying on the floor; the bars slide away, the controls are his, and: "…and what's that?".
// (User, 5 Dec: "the start animation is not good. even what we had before we introduced the walking was better. lets go
// back to that". This is that opening, as it was on 3 Dec (23b8b40): no walk-in, the same look and the same times.)
// Coming back in through the top door never plays it again (it is once a page load).
// index.tsx drives the look with stepIntro() every frame while it runs, and ignores input while `locked()` is true.
// Every timing is in INTRO (below), read each frame: the workshop's timeline (src/timeline/clips/intro.ts) changes it
// live; as written here, the opening plays as designed. The look is a keyed curve (ours/curve.ts), evaluated by the same
// code the timeline draws it with.
import { voiceLine } from "./moments";
import { asset } from "../shared/assets";
import { evalCurve, unwrapAngles, type CurveKey, type Ease } from "./curve";
import { INTRO_TABLE } from "./intro.data";

export const VOICE_PLACE = asset("voice:place"); // "What is this place?" (1.8 s)
export const VOICE_THAT = asset("voice:that"); // "…and what's that?" (1.8 s)

type Phase = "waiting" | "playing" | "done";
export const intro = {
  phase: "waiting" as Phase,
  cinematic: false, // false: a click just starts play (the hall, or a later visit)
  t: 0,
  said: 0,
  from: { yaw: 0, pitch: 0 },
};
(globalThis as unknown as { __intro: unknown }).__intro = intro;

// Where he stands as the black lifts: this far in from the sealed doorway he will one day come back through, his back to
// it, facing the room (index.tsx puts him there as the room is made). (INTRO.startFromWall, as the file has it)
export const START_FROM_WALL = INTRO_TABLE.bundled.startFromWall;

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
  bars()?.classList.remove("on");
  window.dispatchEvent(new Event("intro:done"));
}

// Skip straight to play (the dev panel, the tests).
export function skipIntro() {
  if (intro.phase === "done") return;
  document.getElementById("load")?.classList.add("done");
  finishIntro();
}
(globalThis as unknown as { __skipIntro: unknown }).__skipIntro = skipIntro;

// The opening's tuning, all in one place and read every frame: data/clips/intro.json (its schema, with each value's
// meaning, is intro.data.ts; DATA.md), as it was written here until 6 Dec, number for number (test/clips.ts). Times in
// seconds from the click, distances in metres, yaw/pitch in radians (yaw from where he faces at the start):
//   startFromWall 0.62  where he stands, his back to the sealed doorway
//   keys                the look (Catmull-Rom through the neighbours, ours/curve.ts; `rest` keys and the first and last
//                       have no speed through them): eyes low as the black lifts (0 s), still a couple of seconds (2 s),
//                       up and left toward the light (4.9 s), across the high wall (7.4 s), the gallery and the doorway
//                       up on the right (9.6 s); then the portal on the floor, worked out each frame, at `settle`
//   settle 12           on the portal
//   barsOff 12.2        the bars slide away (1.3 s)
//   length 12.9         the controls are his; then, after a long breath, "…and what's that?"
//   sayPlace 5.5        "What is this place?" as his look goes up toward the light
//   sayThat 15.3        "…and what's that?", 2.4 s after the controls are his (user: +2 s), on the wall clock once they are
//   placeGain, thatGain the two lines' levels
// `aim` is the timeline's alone ("Set from view": the look held there while you aim): null in the game, not in the file.
// INTRO is the table's live values: the timeline and the studio's overrides write into it; it is never replaced.
export type IntroKey = { t: number; yaw: number; pitch: number; rest?: boolean; ease?: Ease; tan?: { yaw?: number; pitch?: number } };
export const INTRO = Object.assign(INTRO_TABLE.live as typeof INTRO_TABLE.live & { keys: IntroKey[] }, { aim: null as null | { yaw: number; pitch: number } });
export const LENGTH = INTRO_TABLE.bundled.length;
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
// Every frame while it plays: where he looks. `target` is the yaw/pitch that faces the portal on the floor.
export function stepIntro(dt: number, startYaw: number, target: { yaw: number; pitch: number }) {
  if (intro.phase !== "playing") return null;
  intro.t += Math.min(dt, 0.1);
  const t = intro.t;
  const I = INTRO;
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
    // (after the hand-off the opening's clock stops: the line waits on the wall clock, 2.4 s as written)
    if (!(intro.said & 4)) {
      intro.said |= 4;
      window.setTimeout(that, Math.round((I.sayThat - I.length) * 1000));
    }
  }
  return { yaw, pitch };
}
