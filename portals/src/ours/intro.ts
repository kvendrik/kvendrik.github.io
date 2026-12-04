// The opening (the cistern, the first visit only). The loader's bar fades and "Click to play" comes up; a click lifts the
// black slowly. He stands right at the back wall (the sealed doorway he will one day come back through), letterboxed,
// the controls not yet his, looking straight ahead into the room. A moment's stillness; then he walks a few slow steps in
// (the walk's own head bob and footsteps), stops, looks round slowly, up toward the light, and says to himself, softly,
// "What is this place?". His look drifts across the room and settles on the small portal lying on the floor; the bars
// slide away, the controls are his, and: "…and what's that?".
// Coming back in through the top door never plays it again (it is once a page load).
// index.tsx drives the look with stepIntro() every frame while it runs, walks him with `introWalk`, and ignores input
// while `locked()` is true.
import { voiceLine } from "./moments";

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
export const START_FROM_WALL = 0.36;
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

// The walk-in (seconds after the click). He stands still while the black lifts (the user: the wait before he moves is
// good), then walks WALK_M straight ahead at an unhurried WALK_V, easing into it over WALK_IN and to a stop over a long
// WALK_OUT (a smoothstep of the speed both ways: no dolly start or stop).
const WALK_AT = 2.4;
const WALK_M = 3.2;
const WALK_V = 1.25; // m/s (his full walk is 4.2)
const WALK_IN = 1.0;
const WALK_OUT = 1.6;
const WALK_T = WALK_M / WALK_V + (WALK_IN + WALK_OUT) / 2; // 3.86 s
const WALK_END = WALK_AT + WALK_T; // 6.26 s
const WALK_STRIDE = 0.72; // m a step: about 1.7 steps a second at his pace, 4 footfalls and the last half step
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
function walkSpeed(t: number) {
  const u = t - WALK_AT;
  if (u <= 0 || u >= WALK_T) return 0;
  return WALK_V * Math.min(smooth(u / WALK_IN), smooth((WALK_T - u) / WALK_OUT));
}

// The look, as yaw/pitch keys over time. Yaw is relative to where he starts facing; the last key is the portal on the
// floor, worked out each frame. Between keys: a smooth cubic; `rest` keys are at rest (no speed through them, so a move
// away from one starts from still: no pop).
// (User, on the strip: "looking around should start while he's walking so it doesn't feel too sequenced".) The look round
// starts while he walks (LOOK, after his third step), the eyes drifting up and to the left as the feet slow; he comes to
// a stop halfway up that look, and says his line as he stops. The look itself is the one from before the walk was added,
// a little wider and higher for being 3 m further into the room. The head bob runs on under it and dies with the walk.
const LOOK = WALK_AT + 2.5; // 4.9 s, 1.4 s before he stops
const KEYS: { t: number; yaw: number; pitch: number; rest?: boolean }[] = [
  { t: 0.0, yaw: 0, pitch: -0.02, rest: true }, // straight ahead, level, into the room, as the black lifts
  { t: WALK_AT, yaw: 0, pitch: -0.02, rest: true }, // (user: a moment of stillness before anything happens)
  { t: WALK_AT + 1.3, yaw: 0.02, pitch: -0.06 }, // walking, the eyes drop a little to the floor ahead
  { t: LOOK, yaw: 0.02, pitch: -0.04, rest: true }, // then lift, up and to the left, as he slows
  { t: LOOK + 3.0, yaw: 0.68, pitch: 0.38 }, // up and left, toward the light from the roof (stopped 1.4 s into this)
  { t: LOOK + 5.5, yaw: 0.1, pitch: 0.46 }, // across the high wall
  { t: LOOK + 7.7, yaw: -0.52, pitch: 0.22 }, // the gallery, and the doorway up on the right
];
const SETTLE = LOOK + 10.1; // on the portal (15.0 s)
const BARS_OFF = SETTLE + 0.2; // the bars slide away (1.3 s)
export const LENGTH = SETTLE + 0.9; // 15.9 s: the controls are his; then, after a long breath, "…and what's that?"
const THAT_AFTER = 2400; // ms after the controls (user: +2 s)
const SAY_PLACE = WALK_END - 0.1; // as he comes to a stop, the eyes going up toward the light

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function hermite(p0: number, p1: number, m0: number, m1: number, u: number) {
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1;
}

// Every frame while it plays: where he looks (and, through `introWalk`, how he walks). `target` is the yaw/pitch that
// faces the portal on the floor.
export function stepIntro(dt: number, startYaw: number, target: { yaw: number; pitch: number }) {
  if (intro.phase !== "playing") return null;
  intro.t += Math.min(dt, 0.1);
  const t = intro.t;
  // the walk: straight ahead along the way he faces at the start
  const v = walkSpeed(t);
  if (v > 0) {
    introWalk.x = -Math.sin(startYaw) * v;
    introWalk.z = -Math.cos(startYaw) * v;
    introWalk.stride = WALK_STRIDE;
    introWalk.gait = WALK_V * 1.15; // the bob of a real walk (at 1/4.2 of it, his slow steps barely moved the eye)
  } else stopWalk();
  const keys = [...KEYS.map((k) => ({ t: k.t, yaw: startYaw + k.yaw, pitch: k.pitch, rest: !!k.rest })), { t: SETTLE, yaw: target.yaw, pitch: target.pitch, rest: true }];
  // unwrap the yaws so the path never swings the long way round
  for (let i = 1; i < keys.length; i++) keys[i].yaw = keys[i - 1].yaw + wrap(keys[i].yaw - keys[i - 1].yaw);
  let yaw: number, pitch: number;
  if (t >= SETTLE) {
    yaw = keys[keys.length - 1].yaw;
    pitch = keys[keys.length - 1].pitch;
  } else {
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1];
    const span = b.t - a.t;
    const u = Math.max(0, Math.min(1, (t - a.t) / span));
    // tangents: Catmull-Rom through the neighbours (per second, scaled to this span), at rest at the ends and the rests
    const slope = (j: number, f: "yaw" | "pitch") => {
      if (j <= 0 || j >= keys.length - 1 || keys[j].rest) return 0;
      return ((keys[j + 1][f] - keys[j - 1][f]) / (keys[j + 1].t - keys[j - 1].t)) * span * 0.8;
    };
    yaw = hermite(a.yaw, b.yaw, slope(i, "yaw"), slope(i + 1, "yaw"), u);
    pitch = hermite(a.pitch, b.pitch, slope(i, "pitch"), slope(i + 1, "pitch"), u);
  }
  // a breath in it, and the small unsteadiness of a head held still
  // QA: the sway eases down to half as he settles (it halved in one frame at SETTLE: a 0.3° snap of the view)
  const settled = Math.min(1, Math.max(0, (t - SETTLE) / 0.9));
  const calm = 1 - 0.5 * settled * settled * (3 - 2 * settled);
  pitch += calm * (0.012 * Math.sin(t * 1.25) + 0.004 * Math.sin(t * 3.1 + 1));
  yaw += calm * (0.008 * Math.sin(t * 0.71 + 0.4) + 0.003 * Math.sin(t * 2.3));

  if (intro.said === 0 && t > SAY_PLACE) {
    intro.said = 1;
    voiceLine(VOICE_PLACE, () => undefined, { gain: 0.62, wet: 0.14, duckFor: 3 });
  }
  if (intro.said === 1 && t > BARS_OFF) {
    intro.said = 2;
    bars()?.classList.remove("on");
  }
  if (t >= LENGTH) {
    finishIntro();
    window.setTimeout(() => voiceLine(VOICE_THAT, () => undefined, { gain: 0.6, wet: 0.12, duckFor: 3 }), THAT_AFTER);
  }
  return { yaw, pitch };
}
