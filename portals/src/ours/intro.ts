// The opening (the cistern, the first visit only). The loader's bar fades and "Click to play" comes up; a click lifts the
// black slowly. He stands with his back to the wall, letterboxed, the controls not yet his: he looks round slowly, up
// toward the light, and says to himself, softly, "What is this place?". His look drifts across the room and settles on
// the small portal lying on the floor; the bars slide away, the controls are his, and: "…and what's that?".
// Coming back in through the top door never plays it again (it is once a page load).
// index.tsx drives the look with stepIntro() every frame while it runs, and ignores input while `locked()` is true.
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

// The look, as yaw/pitch keys over time (seconds after the click). Yaw is relative to where he starts facing; the last
// key is the portal on the floor, worked out each frame. Between keys: a smooth cubic, at rest at both ends.
const KEYS: { t: number; yaw: number; pitch: number }[] = [
  { t: 0.0, yaw: 0.22, pitch: -0.26 }, // eyes low, still taking it in as the black lifts
  { t: 2.0, yaw: 0.22, pitch: -0.25 }, // (user: a couple of seconds of stillness before he starts to look round)
  { t: 4.9, yaw: 0.62, pitch: 0.34 }, // up and left, toward the light from the roof
  { t: 7.4, yaw: 0.1, pitch: 0.42 }, // across the high wall
  { t: 9.6, yaw: -0.5, pitch: 0.2 }, // the gallery, and the doorway up on the right
];
const SETTLE = 12.0; // on the portal
const BARS_OFF = 12.2; // the bars slide away (1.3 s)
export const LENGTH = 12.9; // the controls are his; then, after a long breath, "…and what's that?"
const THAT_AFTER = 2400; // ms after the controls (user: +2 s)
const SAY_PLACE = 5.5;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function hermite(p0: number, p1: number, m0: number, m1: number, u: number) {
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1;
}

// Every frame while it plays: where he looks. `target` is the yaw/pitch that faces the portal on the floor.
export function stepIntro(dt: number, startYaw: number, target: { yaw: number; pitch: number }) {
  if (intro.phase !== "playing") return null;
  intro.t += Math.min(dt, 0.1);
  const t = intro.t;
  const keys = [...KEYS.map((k) => ({ t: k.t, yaw: startYaw + k.yaw, pitch: k.pitch })), { t: SETTLE, yaw: target.yaw, pitch: target.pitch }];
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
    // tangents: Catmull-Rom through the neighbours (per second, scaled to this span), at rest at the ends
    const slope = (j: number, f: "yaw" | "pitch") => {
      if (j <= 1 || j >= keys.length - 1) return 0; // at rest at the ends, and through the stillness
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
