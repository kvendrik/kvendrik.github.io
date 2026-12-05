// Workshop timeline clip: closing a portal that is open on its wall (the user: "not while you're casting it but one or
// two are open and you've been doing something else and now you close them"). One or both placed a while ago, the hand
// at rest (or swinging with the walk), then the press: Q with the pair out (index.tsx summon() → dismiss([orange, blue])),
// or Q held 0.38 s with one out (takeBack()). The hand lets go from rest (a copy of ACTIONS.dismiss, "dismissPlaced"),
// each portal shivers and shrinks on its wall, the close sound swells, and the hint moves on.
// Its timing is the placed close's own (CAST_TIMING.dismissPlacedWait, dismissPlacedAction, closePlacedWait,
// closePlacedDur, closePlacedSoundWait, closePlacedSwell, read by index.tsx dismiss() at the press): unset in the game,
// where it takes the hand-held close's; set here, the "Portal close (Q)" clip is untouched.
import { CAST_TIMING } from "../../ours/hands.js";
import { touchActions } from "../../29-portal/touch";
import type { Clip } from "../clip";
import { bind } from "../targets";
import { closeCurve, closeMarks, copyAction, gestureTarget, handIdle, HINT_BEAT, hintFade, hintLayer, portals, portalsOut, swellMarks, T0, timing } from "./common";

const HOLD = 0.38; // index.tsx: Q held this long takes the placed ones back
const W = window as unknown as Record<string, any>;
// a key press for the game (the timeline's own key handler lets these through: app.tsx)
const press = (type: "keydown" | "keyup", code: string, key: string) => {
  const e = new KeyboardEvent(type, { code, key, bubbles: true });
  (e as unknown as { __timeline: boolean }).__timeline = true;
  window.dispatchEvent(e);
};
const texts = (one: boolean): [string, string] => [one ? "Press Q again" : "Step through", "Press Q"];

export const closeOpen: Clip = {
  id: "closeOpen",
  label: "Close open portal",
  short: "Close open",
  group: "Portals",
  preparing: "Placing portals and letting them be",
  variants: [
    { id: "count", label: "Portals", choices: [{ value: "both", label: "Both (Q)" }, { value: "one", label: "One (Q held)" }], default: "both" },
    { id: "move", label: "Moving", choices: [{ value: "still", label: "Still" }, { value: "walk", label: "Walking (sideways)" }], default: "still" }
  ],
  moving: (ctx) => ctx.variant("move") === "walk",
  // the placed close's own gesture: a copy of ACTIONS.dismiss, named for index.tsx dismiss() to play
  setup() {
    copyAction("dismiss", "dismissPlaced");
    (CAST_TIMING as Record<string, unknown>).dismissPlacedAction = "dismissPlaced";
  },
  layers: [
    {
      kind: "keys", id: "hand", name: "Hand", color: "var(--tl-hand)", note: "hands.js ACTIONS.dismissPlaced (a copy of ACTIONS.dismiss; CAST_TIMING.dismissPlacedAction)", keyNames: ["Push", "Fist shut", "Drawn back", "Let go", "End"], minDur: 0.1, label: "dismissPlaced",
      bind: [bind("delay", timing("dismissPlacedWait", "index.tsx dismiss(), portals on their walls: the gesture this long after the press", () => T0.dismissWait ?? 0)), bind("keys", gestureTarget("dismissPlaced", [0, 0.17, 0.32, 0.48, 0.62]))]
    },
    {
      kind: "span", id: "portal", name: "Portal", color: "var(--tl-portal)", note: "portal.ts collapse after shiver(), CAST_TIMING.closePlacedWait, closePlacedDur",
      curve: (l, _e, s) => ({ values: closeCurve(l.delay, l.dur, s), until: Math.round((l.delay + l.dur) * 60) + 2 }),
      marks: (l) => closeMarks(l, "Shivers and starts to shrink"),
      bind: [bind("delay", timing("closePlacedWait", "index.tsx dismiss(): shiver() and close() this long after the press", () => T0.closeWait ?? 0)), bind("dur", timing("closePlacedDur", "index.tsx dismiss() → close(): the collapse on the wall", () => T0.closeDur))]
    },
    {
      kind: "span", id: "sound", name: "Sound", color: "var(--tl-sound)", note: "sound.ts WHOOMP.close, CAST_TIMING.closePlacedSoundWait, closePlacedSwell", end: (l) => l.delay + l.dur + 0.12, marks: swellMarks,
      bind: [bind("delay", timing("closePlacedSoundWait", "index.tsx dismiss(): portalSound.close this long after the press", () => T0.closeSoundWait ?? 0)), bind("dur", timing("closePlacedSwell", "index.tsx dismiss(): it peaks this long after it starts", () => T0.closeSwell ?? T0.closeDur))]
    },
    hintLayer((ctx) => texts(ctx.variant("count") === "one"), (e) => e.portal.delay)
  ],
  async prepare(r) {
    const s = W.__portalState.state, one = r.ctx.variant("count") === "one";
    s.keys.delete("KeyA");
    // a clean start: nothing out, nothing in hand, the hand still
    if (portalsOut().length) {
      press("keydown", "KeyC", "c");
      press("keyup", "KeyC", "c");
      await r.run(() => !portalsOut().length, 4, "clearing the portals");
    }
    await r.run(handIdle, 6, "the hand").catch(() => undefined);
    // facing the hall's far wall, a few metres back from it
    s.feet.set(0, 0, 3);
    s.vel.set(0, 0, 0);
    s.yaw = 0;
    s.pitch = -0.02;
    // the pair (or one) thrown onto it, a little apart
    for (const [i, yaw] of (one ? [[0, 0.12]] : [[0, 0.16], [1, -0.16]]) as [number, number][]) {
      s.yaw = yaw;
      touchActions.summon();
      await r.run(() => portals()[i].state === "carried" && handIdle(), 6, "a portal in hand");
      await r.wait(0.3);
      touchActions.fire();
      await r.run(() => portals()[i].state === "locked", 6, "the portal on the wall");
    }
    s.yaw = 0;
    // a while ago: the throws long over, the hand at rest
    await r.run(handIdle, 6, "the hand at rest").catch(() => undefined);
    await r.wait(2.5);
    r.calm();
    if (r.ctx.variant("move") === "walk") {
      // walking across the room in front of them (A: sideways, facing them still), at full pace by the press; 2 m
      // further back than standing, clear of the plinth (x 2.2 to 4.6, to z 3.0) and the low block (to z 4.2)
      s.feet.set(4.5, 0, 5);
      s.keys.add("KeyA");
      await r.wait(0.8);
    } else await r.wait(0.5);
    // Q held: pressed 0.38 s before it takes them back, so the take-back lands on the trigger's frame
    if (one) {
      press("keydown", "KeyQ", "q");
      await r.wait(HOLD - 2 / 60);
    }
  },
  trigger(ctx) {
    if (ctx.variant("count") !== "one") touchActions.summon(); // Q with the pair out: both go
    // (one: the held Q's own timer takes it back on this frame)
  },
  hint: (e, t, ctx) => {
    const [a, b] = texts(ctx.variant("count") === "one");
    return hintFade(a, b, e.portal.delay, e.portal.delay + HINT_BEAT, t);
  }
};
