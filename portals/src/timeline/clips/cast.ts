// Workshop timeline clip: the portal's opening (the cast). With none in hand, Q calls one up: the hand rises, spreads
// and claws (hands.js ACTIONS.summon), the portal waits CAST_TIMING.summonWait and opens on its spring to the carry size,
// overshooting and settling (portal.ts), its sound swells (sound.ts WHOOMP.summon over CAST_TIMING.summonSwell), and the
// hint moves on. index.tsx summon() starts each part, reading the waits (summonHandWait, summonSoundWait: unset, 0) and
// the spring's speed (summonOpen: unset, 1) at the press. The portal's length is how long it takes to first reach full
// size, which the spring's speed sets.
import { touchActions } from "../../29-portal/touch";
import { FPS, type Clip, type LayerEdit } from "../clip";
import { bind, derived } from "../targets";
import { gestureTarget, handBusy, HINT_BEAT, homePose, hintFade, hintLayer, openCurve, portalsOut, swellMarks, timing } from "./common";

// full size: the first frame the opening reaches it from its start (it overshoots on, to about 1.2×, and settles)
const fullAt = (rate: number) => {
  const c = openCurve(0, rate);
  for (let f = 1; f < c.length; f++) if (c[f] >= 1) return f / FPS;
  return 0.25;
};
export const OPEN_FULL = fullAt(1);
// the opening's moments: fastest, the overshoot's peak, settled (frames)
function opening(l: LayerEdit) {
  const c = openCurve(l.delay, OPEN_FULL / l.dur);
  let settle = c.length - 1, fast = 1, best = 0, peak = 1;
  for (let f = c.length - 1; f > 0; f--) if (Math.abs(c[f] - 1) > 0.02) { settle = f + 1; break; }
  for (let f = 1; f < c.length; f++) if (c[f] - c[f - 1] > best) { best = c[f] - c[f - 1]; fast = f; }
  for (let f = 1; f < c.length - 1; f++) if (c[f] >= 1 && c[f] >= c[f - 1] && c[f] > c[f + 1]) { peak = f; break; }
  return { c, settle, fast, peak };
}

export const cast: Clip = {
  id: "cast",
  label: "Portal open / cast (Q)",
  short: "Cast",
  group: "Portals",
  preparing: "Letting go, so there is none in hand",
  layers: [
    {
      kind: "keys", id: "hand", name: "Hand", color: "var(--tl-hand)", note: "hands.js ACTIONS.summon", keyNames: ["Up", "Fingers spread", "Claw", "End"], minDur: 0.1, label: "ACTIONS.summon",
      bind: [bind("delay", timing("summonHandWait", "index.tsx summon(): the gesture this long after the press")), bind("keys", gestureTarget("summon", [0, 0.11, 0.45, 0.8], [["summonSpread", 1], ["summonClaw", 2], ["summonDur", 3]]))]
    },
    {
      kind: "span", id: "portal", name: "Portal", color: "var(--tl-portal)", note: "portal.ts wait + opening spring",
      curve: (l, _e, s) => ({ values: openCurve(l.delay, OPEN_FULL / l.dur, s) }),
      end: (l) => opening(l).settle / FPS,
      marks: (l) => {
        const o = opening(l);
        return [{ t: l.delay, label: "Starts to open" }, { t: o.fast / FPS, label: "Fastest" }, { t: l.delay + l.dur, label: "Full size" }, { t: o.peak / FPS, label: `Overshoot ${o.c[o.peak].toFixed(2)}×` }, { t: o.settle / FPS, label: "Settled" }];
      },
      bind: [
        bind("delay", timing("summonWait", "index.tsx summon(): the portal opens this long after the press")),
        derived(timing("summonOpen", "index.tsx summon(): the opening spring's speed (portal.ts k 140 × its square)", () => 1, "×"), (l) => OPEN_FULL / l.dur, (l, v) => { l.dur = OPEN_FULL / v; })
      ]
    },
    {
      kind: "span", id: "sound", name: "Sound", color: "var(--tl-sound)", note: "sound.ts WHOOMP.summon", end: (l) => l.delay + l.dur + 0.4, marks: swellMarks,
      bind: [bind("delay", timing("summonSoundWait", "index.tsx summon(): portalSound.summon this long after the press")), bind("dur", timing("summonSwell", "sound.ts WHOOMP.summon: the swell to its peak"))]
    },
    hintLayer(() => ["Press Q", "Click a wall to place it"], () => 0)
  ],
  async prepare(r) {
    homePose();
    // none out, the hand lowered out of the hold
    if (portalsOut().length) {
      touchActions.drop();
      await r.run(() => !portalsOut().length, 4, "letting go");
    }
    await r.run(() => !handBusy(), 4, "the hand").catch(() => undefined);
    await r.wait(1.5);
  },
  trigger: () => touchActions.summon(),
  hint: (_e, t) => hintFade("Press Q", "Click a wall to place it", 0, HINT_BEAT, t)
};
