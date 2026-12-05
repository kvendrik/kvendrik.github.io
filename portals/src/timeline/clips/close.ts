// Workshop timeline clip: the portal's close. With a portal in hand, Q lets it go: the hand closes into a fist
// (hands.js ACTIONS.dismiss), the portal shrinks on a timed curve (portal.ts collapse over CAST_TIMING.closeDur), its
// sound peaks as it goes (sound.ts WHOOMP.close), and the hint moves on. index.tsx dismiss() starts each part, reading
// the CAST_TIMING waits (unset in the game: 0) once, at the press.
import { touchActions } from "../../29-portal/touch";
import type { Clip } from "../clip";
import { bind } from "../targets";
import { CARRY, closeCurve, closeMarks, gestureTarget, handBusy, held, HINT_BEAT, homePose, hintFade, hintLayer, portalsOut, swellMarks, T0, timing } from "./common";

const KEYS = ["Push", "Fist shut", "Drawn back", "Let go", "End"];

export const close: Clip = {
  id: "close",
  label: "Portal close (Q)",
  short: "Close",
  group: "Portals",
  preparing: "Calling up a portal to let go of",
  layers: [
    {
      kind: "keys", id: "hand", name: "Hand", color: "var(--tl-hand)", note: "hands.js ACTIONS.dismiss", keyNames: KEYS, minDur: 0.1, label: "ACTIONS.dismiss",
      bind: [bind("delay", timing("dismissWait", "index.tsx dismiss(): the gesture this long after the press")), bind("keys", gestureTarget("dismiss", [0, 0.17, 0.32, 0.48, 0.62], [["closeFist", 1], ["dismissDur", 4]]))]
    },
    {
      kind: "span", id: "portal", name: "Portal", color: "var(--tl-portal)", note: "portal.ts collapse, CAST_TIMING.closeDur",
      curve: (l, _e, s) => ({ values: closeCurve(l.delay, l.dur, s), until: Math.round((l.delay + l.dur) * 60) + 2 }),
      marks: (l) => closeMarks(l),
      bind: [bind("delay", timing("closeWait", "index.tsx dismiss(): close() this long after the press")), bind("dur", timing("closeDur", "portal.ts collapse"))]
    },
    {
      kind: "span", id: "sound", name: "Sound", color: "var(--tl-sound)", note: "sound.ts WHOOMP.close", end: (l) => l.delay + l.dur + 0.12, marks: swellMarks,
      bind: [bind("delay", timing("closeSoundWait", "index.tsx dismiss(): portalSound.close this long after the press")), bind("dur", timing("closeSwell", "index.tsx dismiss(): portalSound.close peaks this long after it starts", () => T0.closeDur))]
    },
    hintLayer(() => ["Click a wall to place it", "Press Q"], (e) => e.portal.delay)
  ],
  async prepare(r) {
    homePose();
    // a portal in hand, open and still, the gesture that called it long over
    if (!held()) {
      if (portalsOut().length) { touchActions.drop(); await r.run(() => !portalsOut().length, 4, "letting go"); }
      await r.run(() => !handBusy(), 4, "the hand").catch(() => undefined);
      touchActions.summon();
      await r.run(() => !!held(), 4, "the portal");
    }
    await r.wait(0.8);
    await r.run(() => { const p = held(); return !!p && Math.abs(p.scale - CARRY) < 0.004 && Math.abs(p.scaleVel) < 0.02; }, 4, "the hold").catch(() => undefined);
    await r.wait(0.6);
  },
  trigger: () => touchActions.summon(), // Q: with a portal in hand, it lets it go
  hint: (e, t) => hintFade("Click a wall to place it", "Press Q", e.portal.delay, e.portal.delay + HINT_BEAT, t)
};
