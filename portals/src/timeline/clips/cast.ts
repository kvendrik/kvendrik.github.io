// Workshop timeline clip: the portal's opening (the cast). With none in hand, Q calls one up: the hand rises, spreads
// and claws (hands.js ACTIONS.summon), the portal waits CAST_TIMING.summonWait and opens on its spring to the carry size,
// overshooting and settling (portal.ts), its sound swells (sound.ts WHOOMP.summon over CAST_TIMING.summonSwell), and the
// hint moves on. index.tsx summon() starts each part; the waits it reads (summonHandWait, summonSoundWait) and the
// spring's speed (summonOpen) are unset in the game.
import { CAST_TIMING } from "../../ours/hands.js";
import { touchActions } from "../../29-portal/touch";
import { FPS, eq, ms, n3, sgn, type Clip, type ClipEdit, type Span } from "../clip";
import { CARRY, gesture, handBusy, HINT_BEAT, hintFade, peakSummary, portalsOut } from "./common";

const T0 = { ...CAST_TIMING };
type Timing = typeof CAST_TIMING & Record<string, number | undefined>;
const hand = gesture("summon", ["Up", "Fingers spread", "Claw", "End"], [0, 0.11, 0.45, 0.8]);
const SOUND_TAIL = 0.4;

// the opening, the way portal.ts steps it at 60 fps: from shut to the carry size on its spring (k 140, damping 0.42),
// `rate` times as fast; per frame from the press, as a share of the carry size
export function openCurve(wait: number, rate: number, seconds = 1.4) {
  const dt = 1 / FPS, k = 140 * rate * rate, out: number[] = [0];
  let s = 0, v = 0, w = wait;
  for (let f = 1; f <= Math.round(seconds * FPS); f++) {
    if (w > 0) w -= dt;
    else {
      v += ((CARRY - s) * k - v * 2 * Math.sqrt(k) * 0.42) * dt;
      s = Math.max(0, s + v * dt);
    }
    out.push(s / CARRY);
  }
  return out;
}
// full size: the first frame the opening reaches it from its start (it overshoots on, to about 1.2×, and settles)
const fullAt = (rate: number) => {
  const c = openCurve(0, rate);
  for (let f = 1; f < c.length; f++) if (c[f] >= 1) return f / FPS;
  return 0.25;
};
export const OPEN_FULL = fullAt(1);

export const cast: Clip = {
  id: "cast",
  label: "Portal open / cast (Q)",
  short: "Cast",
  preparing: "Letting go, so there is none in hand",
  layers: [
    { id: "hand", name: "Hand", color: "var(--tl-hand)", editable: true, note: "hands.js ACTIONS.summon", keyNames: ["Up", "Fingers spread", "Claw", "End"], minDur: 0.1, barLabel: "ACTIONS.summon" },
    { id: "portal", name: "Portal", color: "var(--tl-portal)", editable: true, note: "portal.ts wait + opening spring", curve: (e, seconds) => ({ values: openCurve(e.portal.delay, OPEN_FULL / e.portal.dur, seconds) }) },
    { id: "sound", name: "Sound", color: "var(--tl-sound)", editable: true, note: "sound.ts WHOOMP.summon", summary: peakSummary },
    { id: "hint", name: "Hint", color: "var(--tl-hint)", editable: false, note: "main.tsx LESSONS, read-only" }
  ],
  // the portal's length is how long it takes to first reach full size (the spring's speed sets it)
  defaults: () => ({
    hand: hand.layer(0),
    portal: { delay: T0.summonWait, dur: OPEN_FULL },
    sound: { delay: 0, dur: T0.summonSwell }
  }),
  async prepare(r) {
    // none out, the hand lowered out of the hold
    if (portalsOut().length) {
      touchActions.drop();
      await r.run(() => !portalsOut().length, 4, "letting go");
    }
    await r.run(() => !handBusy(), 4, "the hand").catch(() => undefined);
    await r.wait(1.5);
  },
  trigger: () => touchActions.summon(),
  apply(e) {
    const T = CAST_TIMING as Timing;
    T.summonWait = e.portal.delay;
    T.summonOpen = OPEN_FULL / e.portal.dur;
    T.summonHandWait = e.hand.delay;
    T.summonSoundWait = e.sound.delay;
    T.summonSwell = e.sound.dur;
    hand.apply(e.hand.keys!);
  },
  spans(e) {
    const h = e.hand, k = h.keys!, p = e.portal, s = e.sound;
    const c = openCurve(p.delay, OPEN_FULL / p.dur);
    let settle = c.length - 1, fast = 1, best = 0, peak = 1;
    for (let f = c.length - 1; f > 0; f--) if (Math.abs(c[f] - 1) > 0.02) { settle = f + 1; break; }
    for (let f = 1; f < c.length; f++) if (c[f] - c[f - 1] > best) { best = c[f] - c[f - 1]; fast = f; }
    for (let f = 1; f < c.length - 1; f++) if (c[f] >= 1 && c[f] >= c[f - 1] && c[f] > c[f + 1]) { peak = f; break; }
    const out: Record<string, Span> = {
      hand: { start: h.delay, end: h.delay + h.dur, marks: k.map((t, i) => ({ t: h.delay + t, label: hand.keyName(i, k.length) })) },
      portal: {
        start: p.delay, end: Math.max(p.delay + p.dur, settle / FPS),
        marks: [{ t: p.delay, label: "Starts to open" }, { t: fast / FPS, label: "Fastest" }, { t: p.delay + p.dur, label: "Full size" }, { t: peak / FPS, label: `Overshoot ${c[peak].toFixed(2)}×` }, { t: settle / FPS, label: "Settled" }]
      },
      sound: { start: s.delay, end: s.delay + s.dur + SOUND_TAIL, marks: [{ t: s.delay, label: "Starts" }, { t: s.delay + s.dur, label: "Peak" }] },
      hint: { start: 0, end: HINT_BEAT + 0.25, marks: [{ t: 0, label: "“Press Q” fades" }, { t: HINT_BEAT, label: "“Click a wall…” shows" }] }
    };
    return out;
  },
  changes(e, d) {
    const out = hand.changes(e.hand, d.hand);
    if (!eq(e.portal.delay, d.portal.delay)) out.push(`portal.offset ${sgn(e.portal.delay - d.portal.delay)} (starts ${ms(e.portal.delay)})`);
    if (!eq(e.portal.dur, d.portal.dur)) out.push(`portal.duration ${ms(e.portal.dur)} (was ${ms(d.portal.dur)})`);
    if (!eq(e.sound.delay, d.sound.delay)) out.push(`sound.offset ${sgn(e.sound.delay - d.sound.delay)}`);
    if (!eq(e.sound.dur, d.sound.dur)) out.push(`sound.swell ${ms(e.sound.dur)} (was ${ms(d.sound.dur)})`);
    return out;
  },
  copyLines(e, d) {
    const out: string[] = [];
    const g = hand.copyLine(e.hand, d.hand, [["summonSpread", 1], ["summonClaw", 2], ["summonDur", d.hand.keys!.length - 1]]);
    if (g) out.push(g);
    if (!eq(e.hand.delay, d.hand.delay)) out.push(`index.tsx summon(): the hand's trigger ${ms(e.hand.delay)} after the press (CAST_TIMING.summonHandWait ${n3(e.hand.delay)})`);
    if (!eq(e.portal.delay, d.portal.delay)) out.push(`CAST_TIMING.summonWait ${n3(d.portal.delay)} → ${n3(e.portal.delay)}`);
    if (!eq(e.portal.dur, d.portal.dur)) {
      const r = OPEN_FULL / e.portal.dur;
      out.push(`portal.ts opening spring in hand k 140 → ${Math.round(140 * r * r)} (×${n3(r)} speed; full open ${ms(e.portal.dur)}, was ${ms(d.portal.dur)}; CAST_TIMING.summonOpen ${n3(r)})`);
    }
    if (!eq(e.sound.delay, d.sound.delay)) out.push(`index.tsx summon(): portalSound.summon ${ms(e.sound.delay)} after the press (CAST_TIMING.summonSoundWait ${n3(e.sound.delay)})`);
    if (!eq(e.sound.dur, d.sound.dur)) out.push(`CAST_TIMING.summonSwell ${n3(d.sound.dur)} → ${n3(e.sound.dur)}`);
    return out;
  },
  hint: (_e: ClipEdit, t: number) => hintFade("Press Q", "Click a wall to place it", 0, HINT_BEAT, t)
};
