// Workshop timeline clip: the portal's close. With a portal in hand, Q lets it go: the hand closes into a fist
// (hands.js ACTIONS.dismiss), the portal shrinks on a timed curve (portal.ts collapse over CAST_TIMING.closeDur), its
// sound peaks as it goes (sound.ts WHOOMP.close), and the hint moves on. index.tsx dismiss() starts each part; the
// waits it reads (CAST_TIMING.dismissWait, closeWait, closeSoundWait, closeSwell) are unset in the game.
import { CAST_TIMING } from "../../ours/hands.js";
import { touchActions } from "../../29-portal/touch";
import { FPS, eq, ms, n3, sgn, type Clip, type ClipEdit, type Span } from "../clip";
import { CARRY, gesture, handBusy, held, HINT_BEAT, hintFade, peakSummary, portalsOut } from "./common";

const T0 = { ...CAST_TIMING }; // as the game has it, before any edit
type Timing = typeof CAST_TIMING & Record<string, number | undefined>;
const hand = gesture("dismiss", ["Push", "Fist shut", "Drawn back", "Let go", "End"], [0, 0.17, 0.32, 0.48, 0.62]);
const SOUND_TAIL = 0.12; // the release after the peak

// a smoothstep from open to nothing (portal.ts collapse), per frame from the press
export function closeCurve(delay: number, dur: number, seconds: number) {
  const out: number[] = [];
  for (let f = 0; f <= Math.round(seconds * FPS); f++) {
    const t = f / FPS - delay;
    if (t <= 0) { out.push(1); continue; }
    const u = Math.min(1, t / dur);
    out.push(u >= 1 ? 0 : 1 - u * u * (3 - 2 * u));
  }
  return out;
}

export const close: Clip = {
  id: "close",
  label: "Portal close (Q)",
  short: "Close",
  preparing: "Calling up a portal to let go of",
  layers: [
    { id: "hand", name: "Hand", color: "var(--tl-hand)", editable: true, note: "hands.js ACTIONS.dismiss", keyNames: ["Push", "Fist shut", "Drawn back", "Let go", "End"], minDur: 0.1, barLabel: "ACTIONS.dismiss" },
    {
      id: "portal", name: "Portal", color: "var(--tl-portal)", editable: true, note: "portal.ts collapse, CAST_TIMING.closeDur",
      curve: (e, seconds) => ({ values: closeCurve(e.portal.delay, e.portal.dur, seconds), until: Math.round((e.portal.delay + e.portal.dur) * FPS) + 2 })
    },
    { id: "sound", name: "Sound", color: "var(--tl-sound)", editable: true, note: "sound.ts WHOOMP.close", summary: peakSummary },
    { id: "hint", name: "Hint", color: "var(--tl-hint)", editable: false, note: "main.tsx LESSONS, read-only" }
  ],
  defaults: () => ({
    hand: hand.layer(0),
    portal: { delay: 0, dur: T0.closeDur },
    sound: { delay: 0, dur: T0.closeDur }
  }),
  async prepare(r) {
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
  apply(e) {
    const T = CAST_TIMING as Timing;
    T.closeDur = e.portal.dur;
    T.closeWait = e.portal.delay;
    T.dismissWait = e.hand.delay;
    T.closeSoundWait = e.sound.delay;
    T.closeSwell = e.sound.dur;
    hand.apply(e.hand.keys!);
  },
  spans(e) {
    const h = e.hand, k = h.keys!, p = e.portal, s = e.sound;
    const hintHide = p.delay, hintShow = p.delay + HINT_BEAT;
    const out: Record<string, Span> = {
      hand: { start: h.delay, end: h.delay + h.dur, marks: k.map((t, i) => ({ t: h.delay + t, label: hand.keyName(i, k.length) })) },
      portal: { start: p.delay, end: p.delay + p.dur, marks: [{ t: p.delay, label: "Starts to shrink" }, { t: p.delay + p.dur / 2, label: "Fastest" }, { t: p.delay + p.dur, label: "Gone" }] },
      sound: { start: s.delay, end: s.delay + s.dur + SOUND_TAIL, marks: [{ t: s.delay, label: "Starts" }, { t: s.delay + s.dur, label: "Peak" }] },
      hint: { start: hintHide, end: hintShow + 0.25, marks: [{ t: hintHide, label: "“Click a wall…” fades" }, { t: hintShow, label: "“Press Q” shows" }] }
    };
    return out;
  },
  changes(e, d) {
    const out = hand.changes(e.hand, d.hand);
    if (!eq(e.portal.delay, d.portal.delay)) out.push(`portal.offset ${sgn(e.portal.delay - d.portal.delay)}`);
    if (!eq(e.portal.dur, d.portal.dur)) out.push(`portal.duration ${ms(e.portal.dur)} (was ${ms(d.portal.dur)})`);
    if (!eq(e.sound.delay, d.sound.delay)) out.push(`sound.offset ${sgn(e.sound.delay - d.sound.delay)}`);
    if (!eq(e.sound.dur, d.sound.dur)) out.push(`sound.swell ${ms(e.sound.dur)} (was ${ms(d.sound.dur)})`);
    return out;
  },
  copyLines(e, d) {
    const out: string[] = [];
    const g = hand.copyLine(e.hand, d.hand, [["closeFist", 1], ["dismissDur", d.hand.keys!.length - 1]]);
    if (g) out.push(g);
    if (!eq(e.hand.delay, d.hand.delay)) out.push(`index.tsx dismiss(): the hand's trigger ${ms(e.hand.delay)} after the press (CAST_TIMING.dismissWait ${n3(e.hand.delay)})`);
    if (!eq(e.portal.dur, d.portal.dur)) out.push(`CAST_TIMING.closeDur ${n3(d.portal.dur)} → ${n3(e.portal.dur)}`);
    if (!eq(e.portal.delay, d.portal.delay)) out.push(`index.tsx dismiss(): close() ${ms(e.portal.delay)} after the press (CAST_TIMING.closeWait ${n3(e.portal.delay)})`);
    if (!eq(e.sound.delay, d.sound.delay) || !eq(e.sound.dur, d.sound.dur))
      out.push(`index.tsx dismiss(): portalSound.close ${ms(e.sound.delay)} after the press, swell ${n3(e.sound.dur)} (CAST_TIMING.closeSoundWait ${n3(e.sound.delay)}, closeSwell ${n3(e.sound.dur)})`);
    return out;
  },
  hint: (e: ClipEdit, t: number) => hintFade("Click a wall to place it", "Press Q", e.portal.delay, e.portal.delay + HINT_BEAT, t)
};
