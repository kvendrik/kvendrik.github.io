// hands.js: first-person hands for the portal game (three.js r160; THREE is passed in, never imported).
//
// Primary mesh: "Rigged hand" by Elena FF (sketchfab.com/elenaferfor), licensed CC BY-SA 4.0.
// The host loads that GLB twice and passes both results as opts.models; the second copy is mirrored into
// the left hand. Without models, a fully procedural hand is built: an implicit (SDF) surface meshed with
// surface nets, skinned to its own skeleton and shaded with procedural pores, creases and subsurface wrap.
//
// Hand space: origin at the wrist joint, fingers along -Z, back of the hand +Y, thumb toward -X (right
// hand), metres. Each hand is an anchor Object3D placed in camera space. The left hand is the right hand
// seen through a scale.x = -1 node, so every pose value is shared and mirrored for free.

import { createKnife, KNIFE_CREDIT } from './knife.js';

const CREDIT = 'Rigged hand by Elena FF (sketchfab.com/elenaferfor), CC BY-SA 4.0';

// ---------------------------------------------------------------- pose channels
const PX = 0, PY = 1, PZ = 2, RX = 3, RY = 4, RZ = 5, WF = 6, WD = 7, WP = 8, CUP = 9,
  TF = 10, TA = 11, TR = 12, TM = 13, TI = 14, FI = 15, GLOW = 31, TREM = 32, TENS = 33, NCH = 34;
// spring natural frequency / damping per channel group (arm lags and overshoots, fingers are crisper)
const OMEGA = new Float32Array(NCH), ZETA = new Float32Array(NCH);
for (let c = 0; c < NCH; c++) {
  OMEGA[c] = c < 3 ? 13 : c < 6 ? 12 : c < 9 ? 16 : c < 31 ? 23 : 9;
  ZETA[c] = c < 6 ? 0.6 : c < 9 ? 0.75 : c < 31 ? 0.82 : 1;
}

// Hand shapes: [cup, thumb cmcFlex, cmcAbd, cmcRoll, mcp, ip, then per finger (index, middle, ring, pinky):
// mcp flex, spread (+ toward thumb), pip, dip]. Radians; flexion positive.
const SH = {
  relaxed: [0.10, 0.10, 0.10, 0.05, 0.18, 0.18, 0.26, 0.04, 0.36, 0.20, 0.32, 0.0, 0.46, 0.24, 0.38, -0.04, 0.54, 0.28, 0.46, -0.09, 0.60, 0.30],
  loose: [0.06, 0.0, 0.05, 0.0, 0.10, 0.10, 0.14, 0.07, 0.20, 0.12, 0.16, 0.0, 0.26, 0.14, 0.20, -0.06, 0.32, 0.16, 0.26, -0.13, 0.36, 0.18],
  open: [0.0, -0.06, -0.12, 0.0, 0.04, 0.04, 0.05, 0.07, 0.05, 0.03, 0.04, 0.0, 0.05, 0.03, 0.05, -0.06, 0.06, 0.04, 0.07, -0.12, 0.07, 0.04],
  spread: [-0.06, -0.22, -0.30, -0.08, -0.05, -0.12, -0.14, 0.24, -0.04, 0.0, -0.12, 0.03, -0.04, 0.0, -0.10, -0.16, -0.04, 0.0, -0.06, -0.32, -0.02, 0.0],
  flat: [0.0, 0.12, -0.05, 0.0, 0.04, 0.02, 0.02, -0.02, 0.03, 0.02, 0.02, 0.0, 0.03, 0.02, 0.02, 0.02, 0.03, 0.02, 0.03, 0.04, 0.04, 0.02],
  fist: [0.30, 0.55, 0.15, 0.45, 0.55, 0.50, 1.40, 0.0, 1.65, 0.85, 1.45, 0.0, 1.70, 0.90, 1.50, 0.0, 1.70, 0.90, 1.55, -0.05, 1.65, 0.90],
  claw: [0.24, 0.20, 0.28, 0.28, 0.25, 0.35, 0.42, 0.13, 0.82, 0.66, 0.48, 0.02, 0.92, 0.72, 0.52, -0.08, 0.96, 0.74, 0.58, -0.18, 0.96, 0.72],
  tense: [0.20, 0.25, 0.20, 0.25, 0.30, 0.30, 0.34, 0.10, 0.74, 0.52, 0.40, 0.02, 0.84, 0.58, 0.45, -0.06, 0.88, 0.60, 0.50, -0.14, 0.88, 0.58],
  pinchOpen: [0.10, 0.10, 0.30, 0.30, 0.10, 0.05, 0.50, 0.05, 0.45, 0.25, 0.70, 0.0, 0.90, 0.50, 0.85, -0.03, 1.05, 0.60, 0.95, -0.08, 1.10, 0.60],
  pinch: [0.15, 0.42, 0.30, 0.45, 0.30, 0.25, 0.72, 0.0, 0.72, 0.38, 0.82, 0.0, 1.00, 0.55, 0.98, -0.03, 1.18, 0.64, 1.08, -0.08, 1.18, 0.64],
  point: [0.28, 0.50, 0.08, 0.40, 0.45, 0.35, 0.02, 0.03, 0.04, 0.02, 1.40, 0.0, 1.65, 0.85, 1.45, 0.0, 1.70, 0.90, 1.50, -0.05, 1.65, 0.90],
  cupUp: [0.20, 0.05, 0.15, 0.12, 0.15, 0.20, 0.24, 0.06, 0.30, 0.18, 0.27, 0.0, 0.36, 0.20, 0.31, -0.05, 0.40, 0.22, 0.37, -0.12, 0.44, 0.24],
  unsure: [0.14, 0.12, 0.10, 0.10, 0.25, 0.25, 0.34, 0.05, 0.46, 0.26, 0.42, 0.0, 0.56, 0.30, 0.50, -0.04, 0.62, 0.34, 0.56, -0.10, 0.66, 0.36],
  fistTight: [0.40, 0.65, 0.20, 0.55, 0.65, 0.60, 1.55, 0.0, 1.80, 1.00, 1.60, 0.0, 1.85, 1.00, 1.65, 0.0, 1.85, 1.00, 1.70, -0.05, 1.80, 1.00],
  // holding a portal by force across a gap: fingers spread wide and gently curled toward it
  grip: [0.16, 0.05, 0.38, 0.20, 0.20, 0.28, 0.30, 0.20, 0.55, 0.38, 0.34, 0.03, 0.62, 0.42, 0.38, -0.12, 0.66, 0.44, 0.44, -0.28, 0.66, 0.42],
  surprise: [-0.04, -0.15, -0.20, -0.05, -0.02, -0.08, -0.10, 0.16, -0.03, 0.0, -0.08, 0.02, -0.03, 0.0, -0.07, -0.10, -0.03, 0.0, -0.04, -0.22, -0.02, 0.0],
  feel: [0.18, 0.15, 0.12, 0.15, 0.25, 0.30, 0.42, 0.08, 0.66, 0.42, 0.48, 0.02, 0.74, 0.46, 0.54, -0.04, 0.80, 0.48, 0.60, -0.10, 0.82, 0.48],
  question: [0.16, 0.10, 0.12, 0.12, 0.22, 0.26, 0.40, 0.05, 0.62, 0.40, 0.46, 0.0, 0.70, 0.44, 0.52, -0.04, 0.76, 0.46, 0.58, -0.10, 0.78, 0.46],
  // the found knife: a hammer grip round its 23 mm grip (knife, fitted to the scanned hand by contact), the same eased for weighing it (kLoose); the fingers
  // spread to come down over it (kOpen) and half closed round it as it lies on the floor (kPinch); the thumb lifted onto
  // the spine (kThumb0) and stroked along it toward the tip (kThumb1)
  knife: [0.26, 0.42, 0.22, 0.42, 0.42, 0.36, 1.375, 0.02, 1.04, 0.5, 1.44, 0.0, 1.10, 0.51, 1.525, -0.03, 1.15, 0.51, 1.6, -0.08, 1.15, 0.5],
  kLoose: [0.20, 0.32, 0.20, 0.36, 0.34, 0.28, 1.25, 0.03, 0.92, 0.44, 1.31, 0.0, 0.98, 0.45, 1.39, -0.04, 1.03, 0.45, 1.46, -0.09, 1.03, 0.44],
  kOpen: [0.02, -0.04, -0.06, 0.0, 0.06, 0.06, 0.22, 0.06, 0.30, 0.15, 0.25, 0.0, 0.34, 0.16, 0.28, -0.05, 0.38, 0.18, 0.32, -0.10, 0.40, 0.20],
  kPinch: [0.18, 0.30, 0.20, 0.35, 0.35, 0.30, 0.80, 0.02, 1.05, 0.50, 0.85, 0.0, 1.12, 0.52, 0.90, -0.03, 1.15, 0.52, 0.95, -0.08, 1.15, 0.50],
  kThumb0: [0.26, 0.05, 0.40, 0.20, 0.12, 0.22, 1.375, 0.02, 1.04, 0.5, 1.44, 0.0, 1.10, 0.51, 1.525, -0.03, 1.15, 0.51, 1.6, -0.08, 1.15, 0.5],
  kThumb1: [0.26, -0.08, 0.32, 0.14, -0.02, 0.04, 1.375, 0.02, 1.04, 0.5, 1.44, 0.0, 1.10, 0.51, 1.525, -0.03, 1.15, 0.51, 1.6, -0.08, 1.15, 0.5],
};
for (const k in SH) SH[k] = Float32Array.from(SH[k]);

// Arm placements, right hand in camera space: wrist position xyz, forearm euler (YXZ) and wrist flex,
// deviation, pronation. The left hand mirrors x and the y/z rotations.
// Rest and walk keep both hands just below the bottom edge (fov 70): they only come up for gestures, discover and
// holding. "peek" placements (left only) let a few fingers show at the lower-left during right-hand gestures.
const ARMS = {
  rest: [0.200, -0.400, -0.270, 0.20, 0.20, -0.30, 0.05, 0.12, 0],
  show: [0.190, -0.205, -0.300, 0.30, 0.22, -0.30, 0.05, 0.12, 0], // in view, for inspecting hand shapes
  showL: [0.198, -0.212, -0.308, 0.28, 0.24, -0.25, 0.08, 0.15, 0],
  restL: [0.205, -0.410, -0.275, 0.18, 0.22, -0.25, 0.08, 0.15, 0],
  hold: [0.150, -0.170, -0.400, 0.28, 0.12, -0.05, -1.00, -0.15, 0],
  holdL: [0.215, -0.370, -0.285, 0.25, 0.25, -0.35, 0.05, 0.12, 0],
  peekL: [0.232, -0.325, -0.300, 0.50, 0.35, -0.45, -0.10, 0.10, 0],
  reach: [0.110, -0.150, -0.450, 0.22, 0.30, -0.55, -1.00, 0, 0],
  summon: [0.140, -0.185, -0.360, 0.30, 0.30, -1.90, -0.30, 0, 0],
  discLow: [0.110, -0.330, -0.290, 0.70, 0.55, -2.30, 0.20, 0, 0],
  look: [0.115, -0.165, -0.320, 0.95, 0.55, -2.50, 0.15, 0, 0],
  lookFist: [0.105, -0.160, -0.315, 1.00, 0.55, -2.30, 0.25, 0, 0],
  lookBack: [0.150, -0.170, -0.330, 0.70, 0.32, -0.35, 0.30, 0, 0],
  peel: [0.130, -0.165, -0.420, 0.20, 0.32, -0.70, -0.45, 0, 0],
  flickIn: [0.120, -0.180, -0.360, 0.30, 0.45, -0.90, 0.35, 0.25, 0],
  flickOut: [0.250, -0.215, -0.330, 0.15, 0.05, -0.20, -0.45, -0.35, 0],
  sweepIn: [0.210, -0.190, -0.380, 0.35, 0.10, -1.45, 0, 0, 0],
  sweepOut: [0.010, -0.225, -0.400, 0.30, 0.60, -1.45, 0.10, 0.20, 0],
  // marvel: one hand up in front of the face, palm to the eyes (camera dips ~0.2 rad), then turned to its side/back
  faceMid: [0.110, -0.170, -0.360, 0.75, 0.30, -1.70, 0, 0, 0],
  faceIn: [0.055, -0.150, -0.300, 1.20, 0.30, -2.80, 0.10, 0, 0],
  faceSide: [0.065, -0.150, -0.305, 1.10, 0.25, -1.35, 0.15, 0, 0],
  faceLow: [0.120, -0.340, -0.290, 0.70, 0.40, -2.20, 0.20, 0, 0],
  brace: [0.180, -0.130, -0.290, 0.60, 0.35, -0.55, -0.90, 0, 0],
  braceL: [0.225, -0.290, -0.280, 0.65, 0.35, -0.55, -0.70, 0, 0],
};

// One-shot sequences. Keys: t, A arm placement (aw weight), d arm offsets (9), S shape (sw weight), g glow,
// tr tremor, te tension, e ease into this key ('io' | 'out' | 'in' | 'lin'). First and last keys are the
// live pose, so every sequence starts and ends seamlessly; interrupts cross-fade from the current pose.
const PEEK = (t0, t1, dur, aw = 1) => [{ t: 0 }, { t: t0, A: 'peek', aw, S: 'loose' }, { t: t1, A: 'peek', aw, S: 'relaxed' }, { t: dur }];
// marvel follows the first portal landing, timed to two breathy, amazed "Oh"s (2.35 s):
const MARVEL_BEATS = [
  { t: 0.00, name: 'draw back, palm in' }, { t: 0.20, name: 'oh-1' }, { t: 0.45, name: 'oh-1 peak: surprise' },
  { t: 0.50, name: 'breath: fingers curl (pinky first), glow fades' }, { t: 1.00, name: 'pause: turn to the back' },
  { t: 1.40, name: 'oh-2' }, { t: 1.70, name: 'oh-2 peak: palm again, fingers open' }, { t: 2.10, name: 'lower out of view' }, { t: 3.20, name: 'end' },
];
// Cast and close timing (cast timing, 3 Dec): seconds from the key or click. All of it is here, in one place: the
// gestures below and the host (29-portal/index.tsx, through handsRig's re-export) read these, so a timeline can drive them.
export const CAST_TIMING = {
  summonWait: 0.06, // Q: the portal starts to open this long after the press, so the hand moves first (portal.ts wait)
  summonSwell: 0.24, // Q: the summon sound swells to its peak as the portal is full open (sound.ts WHOOMP.summon)
  summonSpread: 0.11, // Q: the hand is up with the fingers spread (ACTIONS.summon)
  summonClaw: 0.45, // Q: it has clawed on, into the hold
  summonDur: 0.8, // Q: the gesture's end
  placePeak: 0.22, // click: the portal leaves the hand as the arm thrusts (ACTIONS.place peak)
  placeDur: 0.92, // click: the reach's follow-through ends
  closeDur: 0.22, // Q, let go: the portal is gone this long after the press, on the curve in portal.ts collapse; also the close sound's swell
  closeFist: 0.17, // Q, let go: the fist is shut (ACTIONS.dismiss)
  dismissDur: 0.62, // Q, let go: the hand's follow-through ends; nothing waits on it
  // Q, let go from its wall (Q with the pair out, or Q held; tuned on the Animations page's "Close open portal", 5 Dec):
  closePlacedWait: 0.05, // the portal starts to shut this long after the press, so the rising hand is seen to do it
  closePlacedSoundWait: 0.05, // its close sound, with it
};
const T = CAST_TIMING;
const ACTIONS = {
  marvel: {
    dur: 3.2, busy: 2.4, fd: 0.06, rev: 1, stiff: 1.5, beats: MARVEL_BEATS,
    cam: [[0, 0], [0.18, -0.24], [0.45, -0.2], [2.05, -0.2], [2.9, 0]],
    R: [{ t: 0, A: 'faceMid', aw: 0.8, S: 'relaxed', sw: 0.5 }, // no live first key: live is below the frame now
      { t: 0.12, A: 'faceMid', S: 'relaxed', sw: 0.7 },                                     // drawing back from wherever it was
      { t: 0.24, A: 'faceIn', S: 'relaxed', sw: 0.5 },                                      // palm turning in
      { t: 0.42, A: 'faceIn', S: 'surprise', g: 0.6, tr: 0.35, te: 0.6, e: 'out' },        // oh-1: in front of the face, stiff fingers
      { t: 0.55, A: 'faceIn', d: [0, 0.003, 0.004, 0.02, 0, 0, 0, 0, 0], S: 'surprise', g: 0.45, tr: 0.2, te: 0.4 },
      { t: 0.95, A: 'faceIn', d: [0, 0.002, 0.004, 0.01, 0, 0, 0.05, 0, 0], S: 'feel', g: 0, tr: 0.1 },    // ripple curl, glow gone
      { t: 1.35, A: 'faceSide', S: 'feel', sw: 0.8 },                                      // pronate: side and back
      { t: 1.72, A: 'faceIn', S: 'open', sw: 0.95 },                                        // oh-2: palm again, fingers open
      { t: 2.10, A: 'faceIn', d: [0, 0.004, -0.004, 0.02, 0, 0, 0, 0, 0], S: 'open' },
      { t: 2.75, A: 'faceLow', S: 'relaxed', e: 'in' },                                     // lowering out of view
      { t: 3.2 }],
    L: [{ t: 0 }, { t: 3.2 }],
  },
  place: { // (cast timing, 3 Dec) the click moves the hand on the next frame (snapIn; the cross-fade held it still for
    // 10 frames) and the throw goes 80 ms sooner, at 0.22 s, as the arm thrusts; the reach follows through after it
    dur: T.placeDur, peak: T.placePeak, fd: 0.02, snapIn: 1,
    R: [{ t: 0 }, { t: 0.06, d: [0.004, -0.010, 0.022, -0.10, 0, 0, -0.25, 0, 0], S: 'grip', sw: 0.6 },
      { t: T.placePeak, A: 'reach', S: 'tense', tr: 1, te: 1, g: 0.5, e: 'out' },
      { t: 0.34, A: 'reach', d: [0, 0.004, -0.022, 0.04, 0, 0, 0.10, 0, 0], S: 'tense', tr: 0.6, te: 0.8, g: 0.35 },
      { t: 0.54, A: 'reach', aw: 0.6, d: [0, -0.010, -0.010, 0, 0, 0, 0.30, 0, 0], S: 'open', sw: 0.8, te: 0.2 },
      { t: T.placeDur }],
    L: PEEK(0.2, 0.55, T.placeDur, 0.6),
  },
  summon: { // calls a portal up. (cast timing, 3 Dec) It used to draw back first and open only at 0.38 s, long after the
    // portal had bloomed (full at 0.15 s): now the hand comes up and opens from the first frame, the portal opening
    // as the hand comes into view (CAST_TIMING.summonWait), full as the fingers spread; then it claws on and settles to the hold
    dur: T.summonDur, fd: 0.02, snapIn: 1,
    R: [{ t: 0 }, { t: T.summonSpread, A: 'summon', S: 'spread', g: 0.7, e: 'out' },
      { t: T.summonClaw, A: 'summon', d: [0, 0.008, 0, 0, 0, 0, 0, 0, 0], S: 'claw', g: 1.0, tr: 0.5, te: 0.5 }, { t: T.summonDur }],
    L: PEEK(0.2, 0.55, T.summonDur),
  },
  peel: {
    dur: 0.85, fd: 0.02,
    R: [{ t: 0 }, { t: 0.18, A: 'peel', S: 'pinchOpen' }, { t: 0.32, A: 'peel', S: 'pinch', e: 'out', te: 0.6 },
      { t: 0.56, A: 'peel', d: [0.030, -0.020, 0.080, -0.20, -0.20, 0.50, 0, 0, 0], S: 'pinch', te: 0.4 },
      { t: 0.70, A: 'peel', aw: 0.5, d: [0.020, -0.020, 0.050, 0, 0, 0.3, 0, 0, 0], S: 'open', sw: 0.7 }, { t: 0.85 }],
    L: PEEK(0.25, 0.6, 0.85, 0.7),
  },
  shut: { // dismiss the held portal: a short gather, then an outward back-hand flick that flings the fingers open
    dur: 0.75, fd: 0.03,
    R: [{ t: 0 }, { t: 0.10, A: 'flickIn', aw: 0.7, S: 'claw', te: 0.6, g: 0.2 },
      { t: 0.26, A: 'flickOut', S: 'spread', e: 'out', g: 0.05, te: 0.5 },
      { t: 0.42, A: 'flickOut', aw: 0.8, d: [0.01, -0.012, 0.004, 0, -0.05, 0, 0.15, 0, 0], S: 'open', sw: 0.8 }, { t: 0.75 }],
    L: PEEK(0.2, 0.45, 0.75, 0.6),
  },
  closeAll: { // a flat-handed sweep across the lower view that wipes every portal away
    dur: 0.9, fd: 0.02,
    R: [{ t: 0 }, { t: 0.18, A: 'sweepIn', S: 'flat' }, { t: 0.46, A: 'sweepOut', S: 'flat', e: 'io', te: 0.5 },
      { t: 0.60, A: 'sweepOut', d: [-0.01, -0.01, 0, 0, 0.05, 0, 0, 0, 0], S: 'open' }, { t: 0.9 }],
    L: PEEK(0.3, 0.6, 0.9),
  },
  dismiss: { // (playtest 11) Q lets a portal go by hand. (cast timing, 3 Dec) The user: "the portal is just slightly
    // behind his gesture" and "it feels a bit slow because we're waiting for him to do the whole animation": no wind-up
    // and no waiting. From the hold the hand pushes at it and closes into a fist at once, curling from the first frame,
    // shut at about 0.2 s; the host shrinks the portal on the same curve from the same frame (index.tsx dismiss,
    // CAST_TIMING.closeDur), gone as the fist shuts. Then the fist draws back and lets go; nothing waits on that.
    dur: T.dismissDur, fd: 0.015, snapIn: 1,
    R: [{ t: 0 },
      { t: T.closeFist, A: 'reach', aw: 0.85, d: [-0.05, 0.012, -0.008, 0, 0, 0, -0.08, 0, 0], S: 'fist', g: 0.9, tr: 0.4, te: 0.8, e: 'out' },
      { t: 0.32, A: 'reach', aw: 0.8, d: [-0.03, -0.004, 0.035, 0.06, 0, 0, 0.10, 0, 0], S: 'fist', g: 0.25, te: 0.5 },
      { t: 0.48, A: 'reach', aw: 0.4, d: [0, -0.02, 0.04, 0, 0, 0, 0.2, 0, 0], S: 'open', sw: 0.7 }, { t: T.dismissDur }],
    L: PEEK(0.15, 0.35, T.dismissDur, 0.6),
  },
  through: {
    dur: 0.8, fd: 0.015,
    R: [{ t: 0 }, { t: 0.09, A: 'brace', S: 'spread', e: 'out', tr: 0.6, te: 0.8 },
      { t: 0.36, A: 'brace', d: [0, -0.010, 0.006, 0, 0, 0, 0, 0, 0], S: 'spread', tr: 0.3 }, { t: 0.8 }],
    L: [{ t: 0 }, { t: 0.09, A: 'brace', S: 'spread', e: 'out', tr: 0.6 }, { t: 0.36, A: 'brace', S: 'spread', tr: 0.3 }, { t: 0.8 }],
  },
  jump: { // additive: the arms swing up so the hands rise briefly into the bottom of the view
    dur: 0.6, add: 1,
    R: [{ t: 0 }, { t: 0.08, d: [0, -0.012, 0, -0.05, 0, 0, 0, 0, 0] }, { t: 0.28, d: [0, 0.11, -0.03, 0.25, 0, 0, -0.1, 0, 0], S: 'open', sw: 0.35 }, { t: 0.6 }],
    L: [{ t: 0 }, { t: 0.08, d: [0, -0.012, 0, -0.05, 0, 0, 0, 0, 0] }, { t: 0.28, d: [0, 0.07, -0.02, 0.2, 0, 0, -0.1, 0, 0], S: 'open', sw: 0.35 }, { t: 0.6 }],
  },
  land: {
    dur: 0.55, add: 1,
    R: [{ t: 0 }, { t: 0.06, d: [0, -0.03, 0.01, -0.10, 0, 0, 0.15, 0, 0], e: 'out' }, { t: 0.2, d: [0, 0.10, -0.02, 0.25, 0, 0, -0.2, 0, 0], S: 'spread', sw: 0.5, tr: 0.3 }, { t: 0.55 }],
    L: [{ t: 0 }, { t: 0.06, d: [0, -0.03, 0.01, -0.10, 0, 0, 0.15, 0, 0], e: 'out' }, { t: 0.2, d: [0, 0.065, -0.015, 0.2, 0, 0, -0.2, 0, 0], S: 'spread', sw: 0.5 }, { t: 0.55 }],
  },
};
ACTIONS.throw = ACTIONS.place;

// marvel while holding a portal: the same beats as marvel, but only relative layers over the live hold (arm offsets
// d, shape deltas ds, tremor scale trk), so the hand never lets go. Not busy: 'place' may interrupt at any point.
// ds order: cup, thumb cmcFlex/cmcAbd/cmcRoll/mcp/ip, then index, middle, ring, pinky as mcp/spread/pip/dip.
const DS = (cup, th, mcp, spr, pip, dip) => Float32Array.from([cup, ...th, mcp, spr[0], pip, dip, mcp, spr[1], pip, dip, mcp, spr[2], pip, dip, mcp, spr[3], pip, dip]);
ACTIONS.marvelHold = {
  dur: 3.2, fd: 0.07, rev: 1, beats: MARVEL_BEATS,
  cam: [[0, 0], [0.6, -0.08], [1.7, -0.08], [2.6, 0]],
  R: [{ t: 0 },
    { t: 0.42, d: [0, 0.006, 0.008, 0.04, 0, 0, -0.08, 0, 0], ds: DS(-0.05, [-0.05, -0.10, 0, -0.05, -0.08], -0.12, [0.07, 0, -0.06, -0.12], -0.16, -0.12), te: 0.8, e: 'out' }, // oh-1: stiffen, spread
    { t: 0.62, d: [0, 0.004, 0.006, 0.03, 0, 0, -0.06, 0, 0], ds: DS(-0.03, [-0.04, -0.08, 0, -0.04, -0.06], -0.10, [0.06, 0, -0.05, -0.10], -0.12, -0.10), te: 0.7 },
    { t: 0.92, d: [0, 0.002, 0.004, 0.02, 0, 0, 0, 0, 0], ds: DS(0.06, [0.06, 0, 0.05, 0.08, 0.08], 0.16, [-0.02, 0, 0.02, 0.04], 0.30, 0.20), te: 0.7 },     // ripple flex: feeling the pull
    { t: 1.10, d: [0, 0.002, 0.004, 0.02, 0, 0.10, 0, 0, 0], ds: DS(0.02, [0.02, 0, 0.02, 0.03, 0.03], 0.06, [0, 0, 0, 0], 0.10, 0.06) },
    { t: 1.36, d: [0, 0.002, 0.004, 0.02, 0, 0.32, 0, 0, 0], ds: DS(0.02, [0, 0, 0, 0.02, 0.02], 0.04, [0, 0, 0, 0], 0.06, 0.04) },                     // wrist turns ~18 deg
    { t: 1.75, d: [0, 0.004, 0.004, 0.03, 0, 0.12, -0.04, 0, 0], ds: DS(-0.04, [-0.04, -0.08, 0, -0.04, -0.06], -0.10, [0.06, 0, -0.05, -0.10], -0.14, -0.10), trk: 0.65, e: 'io' }, // oh-2: open in awe
    { t: 2.10, d: [0, 0.003, 0.003, 0.02, 0, 0.05, -0.02, 0, 0], ds: DS(-0.03, [-0.03, -0.06, 0, -0.03, -0.04], -0.08, [0.05, 0, -0.04, -0.08], -0.10, -0.08), trk: 0.7 },
    { t: 3.2 }],
  L: [{ t: 0 }, { t: 3.2 }],
};

// discover ("finding the power") is built from a timeline of beats (seconds from the trigger) so the host can pace
// it to separately scheduled voice slices. Keys sit ~0.05 s ahead of each beat and the arm springs are stiffened
// so motion lands on the beat; holds scale with the gaps between beats.
const DISCOVER_DEFAULTS = { grunt1: 2.0, grunt2: 3.6, holdEnd: 5.6, burst: 5.8, calm: 6.4, what: 9.4, was: 10.2, that: 10.6, fade: 11.6, end: 13.0 };
function buildDiscover(timeline) {
  const T = Object.assign({}, DISCOVER_DEFAULTS, timeline || {});
  const { grunt1: g1, grunt2: g2, holdEnd: he, burst: b, calm: c, what: w, was: wa, that: th, fade: f, end: e } = T;
  const gap1 = Math.max(0.6, g2 - g1), hold = Math.max(0, he - (g2 + 0.3));
  const K = [{ t: 0 },
    { t: g1 - 0.2 },                                                                       // pause: out of view
    { t: g1, A: 'discLow', S: 'loose', e: 'in' },                                          // coming up from below
    { t: g1 + 0.36, A: 'lookFist', S: 'fist', tr: 1.8, te: 1.1, e: 'out' },                // grunt 1 peak: jerk up, fists
    { t: g1 + 0.55 * gap1, A: 'lookFist', d: [0, 0.004, 0.004, 0.03, 0, 0, 0.05, 0, 0], S: 'fist', tr: 1.4, te: 1.0 },
    { t: g2 - 0.25, A: 'lookFist', d: [0, -0.008, 0.006, -0.03, 0, 0, 0, 0, 0], S: 'fist', tr: 0.9, te: 0.8 }, // breath trails off
    { t: g2 - 0.03, A: 'lookFist', d: [0, -0.006, 0.006, -0.02, 0, 0, 0, 0, 0], S: 'fist', tr: 0.9, te: 0.8 },
    { t: g2 + 0.25, A: 'lookFist', d: [0, 0.006, 0.004, 0.05, 0.04, 0.08, 0.45, 0.10, 0], S: 'fistTight', tr: 1.7, te: 1.4, g: 0.22, e: 'out' }, // grunt 2
    { t: g2 + 0.3 + hold * 0.35, A: 'lookFist', d: [0, 0.002, 0.004, 0.03, 0.02, 0.05, 0.35, 0.06, 0], S: 'fistTight', tr: 1.2, te: 1.2, g: 0.28 },
    { t: g2 + 0.3 + hold * 0.7, A: 'lookFist', d: [0, 0.004, 0.003, 0.04, 0.03, 0.06, 0.40, 0.08, 0], S: 'fistTight', tr: 1.4, te: 1.3, g: 0.36 },
    { t: he, A: 'lookFist', d: [0, 0.003, 0.004, 0.03, 0.03, 0.06, 0.42, 0.08, 0], S: 'fistTight', tr: 1.6, te: 1.4, g: 0.45 },  // tension and pulse grow
    { t: b + 0.15, A: 'look', d: [0, 0.012, -0.006, 0.06, 0, 0, -0.10, 0, 0], S: 'spread', g: 1.7, tr: 0.4, te: 0.7, e: 'out' }, // THE BURST
    { t: b + 0.15 + Math.max(0.3, c - b) * 0.8, A: 'look', d: [0, 0.006, -0.004, 0.03, 0, 0, 0, 0, 0], S: 'spread', sw: 0.8, g: 1.4, tr: 0.35, te: 0.4 },
    { t: c + 0.35 * (w - c), A: 'look', d: [0, 0.002, 0, 0, 0, 0.03, 0, 0, 0], S: 'open', g: 1.05, tr: 0.25 },    // ragged breaths
    { t: c + 0.7 * (w - c), A: 'look', d: [0, 0.004, -0.002, 0.02, 0, -0.02, 0, 0, 0], S: 'cupUp', g: 0.95, tr: 0.2 },
    { t: w - 0.05, A: 'look', S: 'cupUp', g: 0.85, tr: 0.15 },
    { t: w + 0.4, A: 'lookBack', S: 'open', g: 0.65 },                                     // "what": backs of the hands
    { t: wa - 0.05, A: 'lookBack', d: [0, 0.004, 0, 0, 0.05, 0.10, 0.10, 0, 0], S: 'relaxed', g: 0.55 },
    { t: wa + 0.3, A: 'look', S: 'cupUp', g: 0.45 },                                       // "was": palms again
    { t: th + 0.18, A: 'look', S: 'question', g: 0.4 },                                    // "that?": questioning flex
    { t: th + 0.45, A: 'look', S: 'open', sw: 0.9, g: 0.3 },
    { t: Math.min(f + 0.75, e - 0.3), A: 'discLow', S: 'relaxed', g: 0, e: 'in' },        // glow fades, hands lower away
    { t: e }];
  for (let i = 1; i < K.length; i++) K[i].t = Math.max(K[i].t, K[i - 1].t + 0.02); // keep keys ordered whatever the timeline
  const beats = [
    { t: 0, name: 'pause' }, { t: g1, name: 'grunt1' }, { t: g1 + 0.4, name: 'grunt1 peak: fists' }, { t: g2, name: 'grunt2: convulsion, glow pulses' },
    { t: he, name: 'holdEnd' }, { t: b, name: 'burst' }, { t: c, name: 'calm' }, { t: w, name: 'what: backs' },
    { t: wa, name: 'was: palms' }, { t: th, name: 'that?: questioning flex' }, { t: f, name: 'fade' }, { t: e, name: 'end' },
  ];
  return {
    dur: e, busy: e - 0.4, lagL: 0.04, fd: 0.015, stiff: 1.7, beats, timeline: T,
    cam: [[0, 0], [Math.max(0, g1 - 1.2), 0], [g1 + 0.2, -0.36], [f, -0.36], [e - 0.25, 0]],
    R: K, L: 'R',
  };
}
ACTIONS.discover = buildDiscover();
// "What is this?": the power found quietly. The lure's embers drift to his hands and settle on the skin; he turns the
// hands over and, under his breath, asks. `embers`: [t, rate per second, how far out they start (m)], linear between.
// A, quiet wonder: no pain; the hands rise slowly, the embers come to him, the glow creeps in like a pulse.
ACTIONS.whatA = {
  dur: 12.8, busy: 12.4, lagL: 0.12, fd: 0.03, stiff: 0.9,
  cam: [[0, 0], [1.2, 0], [2.6, -0.34], [11.0, -0.34], [12.6, 0]],
  embers: [[0, 0, 0.9], [0.6, 6, 0.9], [2.0, 16, 0.75], [3.6, 22, 0.6], [5.2, 6, 0.5], [6.5, 1.5, 0.4], [10.0, 0, 0.4]],
  R: [{ t: 0 }, { t: 1.3 },
    { t: 2.9, A: 'look', aw: 0.85, S: 'relaxed', sw: 0.8, e: 'io' },                      // the hands rise slowly
    { t: 3.8, A: 'look', S: 'open', sw: 0.8, g: 0.08 },                                     // the embers land: open
    { t: 4.6, A: 'look', d: [0, 0.004, 0, 0.03, 0, 0, 0, 0, 0], S: 'feel', sw: 0.7, g: 0.22, tr: 0.25 }, // fingers feel them
    { t: 5.5, A: 'look', S: 'feel', sw: 0.5, g: 0.3, tr: 0.2 },
    { t: 6.7, A: 'lookBack', S: 'open', sw: 0.8, g: 0.32, e: 'io' },                       // backs of the hands, slowly
    { t: 7.6, A: 'lookBack', d: [0, 0.003, 0, 0, 0.04, 0.08, 0.08, 0, 0], S: 'relaxed', g: 0.32 },
    { t: 8.5, A: 'look', S: 'cupUp', g: 0.34, e: 'io' },                                   // "What…": palms again
    { t: 9.35, A: 'look', S: 'cupUp', sw: 0.9, g: 0.36 },
    { t: 9.75, A: 'look', S: 'question', g: 0.34 },                                         // "…this?": a slow flex
    { t: 10.6, A: 'look', S: 'open', sw: 0.9, g: 0.22 },
    { t: 12.0, A: 'discLow', S: 'relaxed', g: 0, e: 'in' },                                // the glow sinks in, hands lower
    { t: 12.8 }],
  L: 'R',
};
// B, the pull: the embers rush to his hands and sink in; it stings (fists, held breath), then lets go, and he looks.
ACTIONS.whatB = {
  dur: 12.0, busy: 11.6, lagL: 0.05, fd: 0.015, stiff: 1.5,
  cam: [[0, 0], [0.8, 0], [1.5, -0.36], [10.4, -0.36], [11.8, 0]],
  embers: [[0, 0, 1.0], [0.9, 4, 1.0], [1.4, 55, 0.85], [2.6, 70, 0.7], [3.3, 10, 0.5], [4.2, 2, 0.4], [9.0, 0, 0.4]],
  R: [{ t: 0 }, { t: 0.85 },
    { t: 1.35, A: 'look', aw: 0.9, d: [0, 0.01, -0.03, 0.05, 0, 0, 0, 0, 0], S: 'spread', sw: 0.9, tr: 0.8, te: 0.5, e: 'out' }, // pulled up
    { t: 2.2, A: 'look', d: [0, 0.006, -0.02, 0.04, 0, 0, 0, 0, 0], S: 'spread', g: 0.35, tr: 1.1, te: 0.8 },
    { t: 2.9, A: 'lookFist', d: [0, 0.004, 0.004, 0.04, 0.03, 0.06, 0.4, 0.08, 0], S: 'fistTight', g: 0.75, tr: 1.6, te: 1.3, e: 'out' }, // they sink in: it stings
    { t: 3.6, A: 'lookFist', d: [0, 0.002, 0.004, 0.03, 0.02, 0.05, 0.35, 0.06, 0], S: 'fistTight', g: 0.9, tr: 1.3, te: 1.2 },
    { t: 4.5, A: 'look', S: 'open', sw: 0.85, g: 0.45, tr: 0.3, e: 'io' },               // let go: open, breathing
    { t: 5.3, A: 'look', S: 'feel', sw: 0.6, g: 0.4, tr: 0.15 },
    { t: 6.2, A: 'lookBack', S: 'open', g: 0.38, e: 'io' },                                // backs
    { t: 6.9, A: 'look', S: 'cupUp', g: 0.38, e: 'io' },                                   // palms
    { t: 7.75, A: 'look', S: 'cupUp', sw: 0.9, g: 0.38 },                                  // "What…
    { t: 8.25, A: 'look', S: 'question', g: 0.34 },                                         // …is this?"
    { t: 9.2, A: 'look', S: 'open', sw: 0.9, g: 0.2 },
    { t: 11.2, A: 'discLow', S: 'relaxed', g: 0, e: 'in' },
    { t: 12.0 }],
  L: 'R',
};
// ---- the found knife (knifeStyle.ts, the ceremonial restyle; knife.js, the old scan). One continuous sequence, also
// playable in its three parts: he steps in and squats (the left hand going down to the floor for balance), opens his
// fingers over the handle, takes it, feels its weight and stands; brings it up to his eyes and turns it slowly (one face,
// the spine with his thumb along it, the other face, the edge tipped to the light), steadies the blade with his left hand
// and tries the edge with that thumb, looks at the carved head on the pommel; then lowers it point down and slides it
// into his right trouser pocket, pats it once and lets the hands fall out of view.
// Arm placements named k* are solved for where the knife must be (createHands: knifeArms() once, pickupArms() and
// leftArms() every frame from where the knife or the floor is). The knife actions interpolate their keys with a
// monotone cubic (act.smooth), so a key that is passed through keeps its speed and only a repeated key makes a hold.
// Camera tracks besides `cam` (pitch, radians), each a monotone cubic through [t, value]: look, the weight of looking
// straight at the knife on the floor; aim, [t, weight, pitch]: easing the head toward an absolute pitch (looking at it in
// the hand, glancing down at the hip); camY, the eye's drop (m); camZ, the step and lean forward (m, authored for a knife
// 0.8 m ahead and scaled to where it lies); roll, the head's roll (radians, + leaning right).
// Knife events (seconds into the action): grab, it leaves the floor for the hand; regrip, [from, to] the floor grip easing
// into the carry grip; stow, let go in the pocket (below the frame) and hidden; found, a track of knifeStyle's dust.
const KNIFE_SH = { // hand shapes for the knife, fitted to the scanned hand round the ceremonial knife's oval handle (21 x 26 mm)
  knife: [0.12, 0.18, 0.32, 0.40, 0.40, 0.34, 1.30, -0.05, 1.00, 0.50, 1.38, 0.0, 1.06, 0.50, 1.46, 0.04, 1.10, 0.50, 1.52, 0.08, 1.0, 0.3],
  kLoose: [0.10, 0.14, 0.30, 0.36, 0.34, 0.28, 1.18, -0.05, 0.90, 0.44, 1.25, 0.0, 0.95, 0.45, 1.32, 0.04, 1.00, 0.45, 1.40, 0.08, 0.92, 0.28],
  kOpen: [0.0, -0.10, -0.10, -0.02, 0.02, 0.02, 0.10, 0.10, 0.16, 0.08, 0.10, 0.02, 0.18, 0.08, 0.12, -0.08, 0.20, 0.10, 0.14, -0.16, 0.22, 0.10],
  // (round 4) a pinch from above, the palm clear of the handle and the fingertips down its sides to the floor (fitted with
  // knifeseq/node: no skin into the floor; it lies on its flat, so fingers wrapped under it went 35-40 mm into the stone)
  kPinch: [0.16, -0.4, 0.18, 0.34, 0.27, 0.23, 0.461, 0.02, 0.591, 0.284, 0.496, 0.0, 0.626, 0.295, 0.442, -0.03, 0.553, 0.251, 0.381, -0.08, 0.455, 0.199],
  kWrapF: [0.20, 0.36, 0.24, 0.38, 0.38, 0.32, 1.00, 0.02, 1.02, 0.50, 1.08, 0.0, 1.08, 0.51, 1.14, -0.03, 1.12, 0.51, 1.20, -0.08, 1.12, 0.50],
  kThumb0: [0.12, -0.02, 0.44, 0.18, 0.14, 0.14, 1.30, -0.05, 1.00, 0.50, 1.38, 0.0, 1.06, 0.50, 1.46, 0.04, 1.10, 0.50, 1.52, 0.08, 1.0, 0.3],
  kThumb1: [0.12, -0.08, 0.38, 0.12, 0.06, 0.08, 1.30, -0.05, 1.00, 0.50, 1.38, 0.0, 1.06, 0.50, 1.46, 0.04, 1.10, 0.50, 1.52, 0.08, 1.0, 0.3],
  // the left hand: fingertips planted on the floor (kPlant); palm up under the blade, fingers curled a little round the
  // spine, the thumb up beside the near flat (kSup) and brushed over the edge (kSupT)
  kPlant: [0.04, -0.10, -0.25, -0.05, 0.05, 0.05, 0.32, 0.16, 0.30, 0.10, 0.30, 0.03, 0.30, 0.10, 0.30, -0.10, 0.30, 0.10, 0.32, -0.22, 0.30, 0.10],
  kSup: [0.12, -0.05, 0.10, 0.10, 0.10, 0.10, 0.42, 0.04, 0.40, 0.20, 0.46, 0.0, 0.44, 0.22, 0.50, -0.05, 0.48, 0.24, 0.56, -0.12, 0.50, 0.24],
  kSupT: [0.12, 0.30, 0.30, 0.30, 0.25, 0.20, 0.42, 0.04, 0.40, 0.20, 0.46, 0.0, 0.44, 0.22, 0.50, -0.05, 0.48, 0.24, 0.56, -0.12, 0.50, 0.24],
  // letting go in the pocket, and the pat
  kLet: [0.06, 0.05, 0.10, 0.05, 0.12, 0.10, 0.40, 0.04, 0.50, 0.26, 0.46, 0.0, 0.56, 0.30, 0.52, -0.04, 0.62, 0.32, 0.58, -0.10, 0.66, 0.34],
};
for (const k in KNIFE_SH) SH[k] = Float32Array.from(KNIFE_SH[k]);
const SEQ_D = (py, pz, rx, wf, wd, wp) => [0, py, pz, rx, 0, 0, wf || 0, wd || 0, wp || 0];
const DXYZ = (px, py, pz) => [px, py, pz, 0, 0, 0, 0, 0, 0];
// 1. Picking it up (from standing, looking down at it)
const PICKUP_BEATS = [
  { t: 0.00, name: 'standing: sees it' }, { t: 0.14, name: 'anticipation: breath in, a rise onto the toes' },
  { t: 0.36, name: 'steps in and squats (cloth)' }, { t: 0.82, name: 'the right hand comes up into view' },
  { t: 1.12, name: 'left fingertips on the floor' }, { t: 1.30, name: 'bottom of the squat: knee (creak), a dip and settle' },
  { t: 1.34, name: 'over the handle, fingers spread' }, { t: 1.60, name: 'hand down round the handle' },
  { t: 1.74, name: 'fingers close (the blade on the stone)' }, { t: 1.88, name: 'a squeeze' },
  { t: 2.04, name: 'lift-off: weight check (tick)' }, { t: 2.18, name: 'it dips: heavier than it looked' },
  { t: 2.32, name: 'left hand pushes off; rising (breath out)' }, { t: 3.05, name: 'standing; the grip settles' }, { t: 3.6, name: 'end' },
];
ACTIONS.knifePickup = {
  dur: 3.6, busy: 3.3, fd: 0.035, knife: 'pickup', smooth: 1, stiff: 1.15, grab: 1.76, regrip: [2.0, 2.35], beats: PICKUP_BEATS,
  crouch: { y: -0.9, z: 0.52 }, lookBias: 0.27, // looks a little above it: it sits in the lower half, the shoulder below the frame // the bottom of the squat, for choosing the reach (camY, camZ)
  found: [[0, 1], [1.76, 1], [2.6, 0.8]],
  cam: [[0, 0], [3.6, 0]],
  look: [[0, 0.82], [0.2, 0.9], [0.9, 1], [2.1, 1], [2.9, 0.15], [3.6, 0]],
  camY: [[0, 0], [0.14, 0.014], [0.36, 0.006], [0.82, -0.52], [1.22, -0.885], [1.32, -0.92], [1.52, -0.895], [1.95, -0.9], [2.16, -0.915], [2.4, -0.82], [2.95, -0.05], [3.12, 0.008], [3.45, 0]],
  camZ: [[0, 0], [0.3, 0], [0.9, 0.4], [1.3, 0.52], [2.15, 0.52], [2.9, 0.07], [3.45, 0]],
  roll: [[0, 0], [0.3, 0], [0.75, 0.032], [1.3, 0.012], [2.1, 0.015], [2.5, -0.012], [3.0, 0.004], [3.4, 0]],
  R: [{ t: 0 },
    { t: 0.36, d: SEQ_D(0.006, 0.004, 0.03) },                                // anticipation (still below the frame)
    { t: 0.82, A: 'kApproach', S: 'relaxed' },                                // up into the lower right, accelerating
    { t: 1.16, A: 'kHover', aw: 0.7, S: 'kOpen', sw: 0.7 },                   // passing on toward it, opening
    { t: 1.36, A: 'kHover', S: 'kOpen' },                                     // over the handle, slowing: aims
    { t: 1.48, A: 'kHover', d: DXYZ(0, -0.006, 0), S: 'kOpen' },
    { t: 1.58, A: 'kGrab', S: 'kOpen', sw: 0.6 },                             // down round it
    { t: 1.76, A: 'kGrab', S: 'kPinch', te: 0.35 },                           // fingers close
    { t: 1.9, A: 'kGrab', S: 'kPinch', te: 0.6 },                             // squeeze (still a pinch: it lies on the floor)
    { t: 2.04, A: 'kLift', S: 'kPinch', te: 0.45 },                           // lift-off: it slides into the palm (regrip)
    { t: 2.18, A: 'kLift', d: SEQ_D(-0.014, 0, -0.03, 0.10), S: 'kLoose', te: 0.5 }, // it dips in the wrist: the weight; the fingers close round it
    { t: 2.34, A: 'kLift', d: SEQ_D(0.004, 0, 0.01), S: 'knife', te: 0.35 },
    { t: 2.62, A: 'kTurn', S: 'knife', sw: 0.6, te: 0.3 },                   // rising, the hand turning palm up
    { t: 2.95, A: 'kRise', S: 'knife', te: 0.2 },                             // rising with it, the grip settling, palm toward him
    { t: 3.6, only: 'solo' }],
  L: [{ t: 0 },
    { t: 0.5 },
    { t: 0.92, A: 'kFloorUp', S: 'relaxed' },                                 // down along the line of the arm
    { t: 1.12, A: 'kFloor', S: 'kPlant' },                                    // fingertips to the floor as he lands
    { t: 1.3, A: 'kFloor', d: DXYZ(0, -0.004, 0), S: 'kPlant', te: 0.4 },     // taking weight
    { t: 2.1, A: 'kFloor', S: 'kPlant', te: 0.4 },
    { t: 2.3, A: 'kFloor', d: DXYZ(0, -0.006, 0.004), S: 'kPlant', te: 0.7 }, // pushes off
    { t: 2.6, A: 'kFloorUp', S: 'relaxed' },                                  // back up the line of the arm, out of view
    { t: 2.95 }, { t: 3.6 }],
};
// 2. Looking it over (from carrying it, or straight on from standing up with it)
const INSPECT_BEATS = [
  { t: 0.00, name: 'carrying' }, { t: 0.22, name: 'anticipation: dips' }, { t: 0.95, name: 'up before the eyes: one face (grip creaks)' },
  { t: 1.25, name: 'thumb along the spine' }, { t: 1.75, name: 'turning it over at the wrist (sleeve)' }, { t: 2.3, name: 'half way: the spine' },
  { t: 2.95, name: 'the other face' }, { t: 3.65, name: 'tipped: the edge to the light (glint)' },
  { t: 4.15, name: 'the left hand steadies the blade' }, { t: 4.7, name: 'thumb tries the edge' }, { t: 5.0, name: 'and again' },
  { t: 5.5, name: 'left hand away; turning to the pommel' }, { t: 6.05, name: 'the carved head: a long look' },
  { t: 6.9, name: 'back down to carry' }, { t: 7.6, name: 'end' },
];
ACTIONS.knifeInspect = {
  dur: 7.6, busy: 7.1, fd: 0.03, knife: 'held', smooth: 1, stiff: 1.1, beats: INSPECT_BEATS, left: [3.7, 5.75],
  found: [[0, 0.8], [1.2, 0.7], [4.9, 0.35], [5.4, 0.3]],
  cam: [[0, 0], [0.9, -0.03], [3.6, -0.03], [3.85, 0.02], [4.1, -0.05], [5.4, -0.05], [6.05, -0.07], [6.8, -0.07], [7.6, 0]],
  aim: [[0, 0, -0.32], [0.9, 0.85, -0.32], [6.7, 0.85, -0.32], [7.6, 0, -0.32]],
  roll: [[0, 0], [1.6, 0], [2.2, -0.01], [2.9, 0.008], [3.6, 0], [7.6, 0]],
  R: [{ t: 0 },
    { t: 0.22, d: SEQ_D(-0.012, 0.006, -0.05), only: 'solo' },               // anticipation
    { t: 0.95, A: 'kInA', S: 'knife', te: 0.3 },                              // up, palm toward him: one face
    { t: 1.25, A: 'kInA', d: SEQ_D(0.002, -0.002, 0.008), S: 'kThumb0' },    // the thumb onto the spine
    { t: 1.6, A: 'kInA', d: SEQ_D(0.003, -0.003, 0.015, 0, 0, -0.04), S: 'kThumb1' }, // and along it
    { t: 1.8, A: 'kInA', d: SEQ_D(0.003, -0.003, 0.015, 0, 0, -0.04), S: 'knife' }, // the grip closed again before it turns
    { t: 2.3, A: 'kInS', S: 'knife' },                                        // turning it over at the wrist: the spine
    { t: 3.2, A: 'kInB', S: 'knife' },                                        // the other face (the back of the hand toward him)
    { t: 3.45, A: 'kInB', d: SEQ_D(0.002, 0, 0, 0, 0, 0.04), S: 'knife' },
    { t: 3.85, A: 'kInE', S: 'knife', te: 0.25 },                             // the edge tipped to the light
    { t: 4.15, A: 'kInL', S: 'knife' },                                       // lowered a touch, edge up: the left hand steadies it
    { t: 5.4, A: 'kInL', d: SEQ_D(0.002, 0, 0, 0.02), S: 'knife' },
    { t: 6.05, A: 'kInP', S: 'knife' },                                       // the pommel's carved head
    { t: 6.75, A: 'kInP', d: SEQ_D(0.003, 0.004, 0.02, 0, 0, 0.05), S: 'knife' },
    { t: 7.25, A: 'kCarry', S: 'knife' },                                     // back to carrying it, palm toward him
    { t: 7.6 }],
  L: [{ t: 0 }, { t: 3.7 },
    { t: 3.95, A: 'kSup', aw: 0.5, S: 'relaxed' },
    { t: 4.25, A: 'kSup', S: 'kSup' },                                        // up under the blade
    { t: 4.55, A: 'kSup', S: 'kSup' },
    { t: 4.72, A: 'kSup', S: 'kSupT' },                                       // thumb over the edge
    { t: 4.86, A: 'kSup', S: 'kSup' },
    { t: 5.02, A: 'kSup', S: 'kSupT' },                                       // and again
    { t: 5.2, A: 'kSup', S: 'kSup' },
    { t: 5.7, A: 'kSup', aw: 0.6, d: DXYZ(0.02, -0.08, 0.04), S: 'relaxed' }, { t: 6.4 }, { t: 7.6 }],
};
// 3. Putting it away (from carrying it, or straight on from looking it over)
const STOW_BEATS = [
  { t: 0.00, name: 'holding it' }, { t: 0.5, name: 'lowered, point turning down' }, { t: 0.95, name: 'at the pocket (glance down)' },
  { t: 1.05, name: 'slides in (cloth)' }, { t: 1.3, name: 'pushed home: let go' }, { t: 1.5, name: 'a pat' },
  { t: 2.4, name: 'hands at rest' }, { t: 2.7, name: 'end' },
];
ACTIONS.knifeStow = {
  dur: 2.7, busy: 2.3, fd: 0.03, knife: 'stow', smooth: 1, stiff: 1.15, stow: 1.3, beats: STOW_BEATS,
  found: [[0, 0.3], [2.7, 0.3]],
  cam: [[0, 0], [2.7, 0]],
  aim: [[0, 0, -0.32], [0.45, 0.85, -0.45], [0.95, 0.9, -0.72], [1.4, 0.9, -0.76], [1.8, 0.85, -0.6], [2.7, 0, -0.45]],
  roll: [[0, 0], [0.9, 0.03], [1.5, 0.02], [2.6, 0]],
  R: [{ t: 0 },
    { t: 0.5, A: 'kDown', S: 'knife', te: 0.2 },                              // lowered, the point turning down
    { t: 0.95, A: 'kPocket', S: 'knife' },                                    // at the pocket's mouth (below the frame)
    { t: 1.3, A: 'kPush', S: 'knife', te: 0.4 },                              // slid home
    { t: 1.42, A: 'kPush', d: DXYZ(0, 0.03, 0.01), S: 'kLet' },               // let go, the hand lifts
    { t: 1.56, A: 'kPush', d: DXYZ(0, -0.004, 0), S: 'kLet', te: 0.2 },       // a pat
    { t: 1.75, A: 'kPush', d: DXYZ(0, 0.01, 0.01), S: 'relaxed' },
    { t: 2.7 }],
  L: [{ t: 0 }, { t: 2.7 }],
};
// The whole of it, one continuous sequence: the parts chained (the solo-only keys dropped, the joins kept smooth).
const TRACK_REST = { cam: [0], look: [0], aim: [0, -0.32], camY: [0], camZ: [0], roll: [0] };
function chainKnife(parts) {
  const act = { busy: 0, fd: 0.03, knife: 'all', smooth: 1, stiff: 1.12, beats: [], R: [{ t: 0 }], L: [{ t: 0 }], parts: [] };
  const tracks = ['cam', 'look', 'aim', 'camY', 'camZ', 'roll', 'found'];
  for (const k of tracks) act[k] = [];
  let off = 0;
  parts.forEach(([name, cut], i) => {
    const a = ACTIONS[name], end = cut ?? a.dur, last = i === parts.length - 1;
    for (const b of a.beats) if (b.t <= end && !(i && b.t === 0)) act.beats.push({ t: +(b.t + off).toFixed(3), name: b.name });
    for (const side of ['R', 'L']) for (const k of a[side]) {
      if (k.only === 'solo' || (k.t === 0 && Object.keys(k).length === 1) || k.t > end) continue;
      if (!last && k.t === a.dur) continue;
      act[side].push({ ...k, t: +(k.t + off).toFixed(3) });
    }
    for (const k of tracks) {
      if (a[k]) { for (const p of a[k]) if (p[0] <= end && !(i && p[0] === 0 && act[k].length)) act[k].push([+(p[0] + off).toFixed(3), ...p.slice(1)]); }
      else if (TRACK_REST[k]) { act[k].push([off + (i ? 0.4 : 0), ...TRACK_REST[k]], [off + end, ...TRACK_REST[k]]); } // a part without it: back to rest
    }
    for (const k of ['grab', 'stow']) if (a[k] !== undefined) act[k] = a[k] + off;
    if (a.regrip) act.regrip = a.regrip.map((v) => v + off);
    if (a.left) act.left = a.left.map((v) => v + off);
    if (a.crouch) { act.crouch = a.crouch; act.lookBias = a.lookBias; }
    act.parts.push([name, off, end]);
    off += end;
  });
  act.dur = off; act.busy = off - 0.4;
  for (const side of ['R', 'L']) { act[side].sort((p, q) => p.t - q.t); for (let i = 1; i < act[side].length; i++) act[side][i].t = Math.max(act[side][i].t, act[side][i - 1].t + 0.02); }
  for (const k of tracks) if (!act[k].length) delete act[k];
  return act;
}
ACTIONS.knifeAll = chainKnife([['knifePickup', 3.0], ['knifeInspect', 7.3], ['knifeStow']]); // (round 4) the put-away from the carry, palm toward him
const KNIFE_ARMS = ['kCarry', 'kRise', 'kInA', 'kInS', 'kInB', 'kInE', 'kInL', 'kInP', 'kDown', 'kPocket', 'kPush', 'kApproach', 'kHover', 'kGrab', 'kLift', 'kTurn', 'kFloorL', 'kFloorUpL', 'kSupL'];
for (const k of KNIFE_ARMS) ARMS[k] = (k.endsWith('L') ? ARMS.restL : ARMS.rest).slice(); // until solved (createHands)
const SEQUENCES = ['discover', 'whatA', 'whatB', 'marvel', 'place', 'summon', 'dismiss', 'peel', 'shut', 'closeAll', 'jump', 'land', 'through', 'knifePickup', 'knifeInspect', 'knifeStow', 'knifeAll'];
const DEBUG = {
  rest: null, walk: 'walk', hold: 'hold', fist: ['S', 'fist'], open: ['S', 'open'], point: ['S', 'point'],
  summon: ['summon', T.summonClaw], dismiss: ['dismiss', 0.20], throw: ['place', 0.34], 'place-peak': ['place', T.placePeak], peel: ['peel', 0.40],
  shut: ['shut', 0.30], closeAll: ['closeAll', 0.46], through: ['through', 0.22],
  'marvel-surprise': ['marvel', 0.45], 'marvel-curl': ['marvel', 0.9], 'marvel-turn': ['marvel', 1.3], 'marvel-open': ['marvel', 1.8],
  'marvel-holding': ['marvelHold', 0.45],
  'discover-ugh': ['discover', 2.6], 'discover-clench': ['discover', 3.9], 'discover-glow': ['discover', 6.2],
  'discover-look': ['discover', 7.8], 'discover-backs': ['discover', 9.8], 'discover-palms': ['discover', 10.5], 'discover-that': ['discover', 10.8],
  'knife-floor': ['knifePickup', 0.0], 'knife-squat': ['knifePickup', 1.3], 'knife-over': ['knifePickup', 1.4], 'knife-grab': ['knifePickup', 1.8],
  'knife-weight': ['knifePickup', 2.2], 'knife-rise': ['knifePickup', 2.7], 'knife-face': ['knifeInspect', 1.5], 'knife-spine': ['knifeInspect', 2.5],
  'knife-other': ['knifeInspect', 3.4], 'knife-edge': ['knifeInspect', 4.0], 'knife-steady': ['knifeInspect', 4.5], 'knife-test': ['knifeInspect', 4.72],
  'knife-pommel': ['knifeInspect', 6.5], 'knife-lower': ['knifeStow', 0.5], 'knife-pocket': ['knifeStow', 1.1],
  'knife-carry': 'kcarry', 'knife-walk': 'kwalk',
};
const POSES = Object.keys(DEBUG);

// sRGB skin albedo for the procedural hand (back of hand, palm), and a tint for the scanned texture
const TONES = {
  light: { back: [0.88, 0.70, 0.59], palm: [0.92, 0.74, 0.65], tint: [1.12, 1.08, 1.06], sss: [1.0, 0.40, 0.28], vein: 1.0 },
  // (knife worker, round 4) medium desaturated (back 49% -> 37%, palm 41% -> 32% saturation) and its scatter less red: under
  // the cistern's warm light it read saturated orange
  medium: { back: [0.66, 0.50, 0.415], palm: [0.76, 0.60, 0.515], tint: [1, 1, 1], sss: [0.88, 0.42, 0.31], vein: 0.6 },
  tan: { back: [0.60, 0.40, 0.28], palm: [0.77, 0.54, 0.42], tint: [0.80, 0.74, 0.70], sss: [0.95, 0.32, 0.18], vein: 0.35 },
  deep: { back: [0.36, 0.22, 0.15], palm: [0.64, 0.45, 0.36], tint: [0.50, 0.43, 0.40], sss: [0.80, 0.26, 0.15], vein: 0.12 },
};

const ease = (u, e) => e === 'lin' ? u : e === 'out' ? 1 - (1 - u) * (1 - u) * (1 - u) : e === 'in' ? u * u * u : u * u * (3 - 2 * u);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// Monotone cubic Hermite (Fritsch-Carlson slopes) between (t1, v1) and (t2, v2), with neighbours (t0, v0) and (t3, v3):
// no overshoot between keys, zero slope at a hold or a turn, and a key passed through keeps its speed.
function mono(t0, v0, t1, v1, t2, v2, t3, v3, t) {
  const h = Math.max(1e-4, t2 - t1), u = clamp((t - t1) / h, 0, 1), d1 = (v2 - v1) / h;
  const slope = (ha, da, hb, db) => { if (da * db <= 0) return 0; const p = (da * hb + db * ha) / (ha + hb); return (Math.sign(da) + Math.sign(db)) * Math.min(Math.abs(da), Math.abs(db), 0.5 * Math.abs(p)); };
  const m1 = slope(Math.max(1e-4, t1 - t0), (v1 - v0) / Math.max(1e-4, t1 - t0), h, d1), m2 = slope(h, d1, Math.max(1e-4, t3 - t2), (v3 - v2) / Math.max(1e-4, t3 - t2));
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v1 + (u3 - 2 * u2 + u) * h * m1 + (-2 * u3 + 3 * u2) * v2 + (u3 - u2) * h * m2;
}
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// small 3-vector helpers on arrays (generation only)
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vmad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vnrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
const vlerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const D2R = Math.PI / 180;

// ======================================================================= procedural hand (fallback)
// Proportions after hand anthropometry (hand length ~185 mm, breadth ~82 mm) and phalanx ratios of
// roughly 1 : 0.6 : 0.5 (proximal : middle : distal, functional lengths).
const FING = [ // name, MCP joint, yaw deg, lengths P1 P2 P3(to tip), width radii at MCP, PIP, DIP, tip, metacarpal base
  ['index', [-0.0235, 0.0005, -0.0835], 7, [0.0410, 0.0245, 0.0215], [0.0098, 0.0089, 0.0079, 0.0070], [-0.0125, 0.001, -0.017]],
  ['middle', [-0.0040, 0.0012, -0.0870], 1, [0.0455, 0.0280, 0.0225], [0.0101, 0.0093, 0.0082, 0.0072], [-0.0020, 0.003, -0.018]],
  ['ring', [0.0150, -0.0003, -0.0828], -5, [0.0430, 0.0270, 0.0215], [0.0095, 0.0087, 0.0077, 0.0068], [0.0095, 0.001, -0.018]],
  ['pinky', [0.0318, -0.0040, -0.0730], -12, [0.0335, 0.0200, 0.0190], [0.0083, 0.0076, 0.0068, 0.0060], [0.0190, -0.002, -0.015]],
];

function buildProcRig() {
  const bones = [];
  const B = (name, parent, head, tail, up, r0, r1, kind, fi = -1, si = -1) => {
    const dir = vnrm(vsub(tail, head));
    let y = vnrm(vmad(up, dir, -vdot(up, dir)));
    const z = [-dir[0], -dir[1], -dir[2]], x = vcross(y, z);
    bones.push({ name, parent, head, tail, dir, ex: x, ey: y, ez: z, r0, r1, kind, fi, si, len: vlen(vsub(tail, head)) });
    return bones.length - 1;
  };
  const fa = B('forearm', -1, [0, 0.002, 0.27], [0, 0.001, 0.12], [0, 1, 0], 0.036, 0.031, 'arm');
  const tw = B('forearmTwist', fa, [0, 0.001, 0.12], [0, 0, 0.004], [0, 1, 0], 0.031, 0.025, 'arm');
  const wr = B('wrist', tw, [0, 0, 0.004], [0, -0.001, -0.017], [0, 1, 0], 0.023, 0.021, 'palm');
  const pm = B('palm', wr, [0, -0.001, -0.017], [-0.004, 0.001, -0.084], [0, 1, 0], 0.017, 0.016, 'palm');
  const fingers = [];
  FING.forEach(([name, J0, yaw, L, r, base], fi) => {
    const up = [(fi - 1.2) * 0.06, 1, 0];
    const dirs = [-3, -9, -14].map((p) => { const y = yaw * D2R, pp = p * D2R; return [-Math.sin(y) * Math.cos(pp), Math.sin(pp), -Math.cos(y) * Math.cos(pp)]; });
    const J1 = vmad(J0, dirs[0], L[0]), J2 = vmad(J1, dirs[1], L[1]), tip = vmad(J2, dirs[2], L[2]);
    let par = pm;
    if (fi >= 2) par = B(name + 'Meta', pm, base, J0, up, 0.016, 0.016, 'palm');
    const b1 = B(name + 'MCP', par, J0, J1, up, r[0], r[1], 'finger', fi, 0);
    const b2 = B(name + 'PIP', b1, J1, J2, up, r[1], r[2], 'finger', fi, 1);
    const b3 = B(name + 'DIP', b2, J2, tip, up, r[2], r[3], 'finger', fi, 2);
    fingers.push({ name, J: [J0, J1, J2, tip], r, L, dirs, base, bones: [b1, b2, b3], meta: par, up });
  });
  const cmc = [-0.0190, -0.0100, -0.0150];
  const td = [vnrm([-0.60, -0.36, -0.72]), vnrm([-0.44, -0.30, -0.85]), vnrm([-0.30, -0.26, -0.92])];
  const tL = [0.044, 0.031, 0.027], tr = [0.0125, 0.0105, 0.0097, 0.0083], tup = [-0.80, 0.58, 0.05];
  const T1 = vmad(cmc, td[0], tL[0]), T2 = vmad(T1, td[1], tL[1]), T3 = vmad(T2, td[2], tL[2]);
  const t0 = B('thumbCMC', pm, cmc, T1, tup, tr[0], tr[1], 'palm', 4, -1);
  const t1 = B('thumbMCP', t0, T1, T2, tup, tr[1], tr[2], 'finger', 4, 0);
  const t2 = B('thumbIP', t1, T2, T3, tup, tr[2], tr[3], 'finger', 4, 1);
  const thumb = { J: [cmc, T1, T2, T3], r: tr, L: tL, bones: [t0, t1, t2], up: tup };
  // extra weight segments for the palm bone (index metacarpal)
  const segs = bones.map((b, i) => ({ b: i, a: b.head, c: b.tail, ra: b.r0, rb: b.r1 }));
  segs.push({ b: pm, a: FING[0][5], c: FING[0][1], ra: 0.016, rb: 0.016 });
  return { bones, fingers, thumb, segs, ids: { fa, tw, wr, pm } };
}

// --- SDF primitives (closures over scalars for speed)
function sdCaps(a, b, ra, rb, ex, ey, depth, off) {
  const ax = a[0] + ey[0] * off, ay = a[1] + ey[1] * off, az = a[2] + ey[2] * off;
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L2 = dx * dx + dy * dy + dz * dz, L = Math.sqrt(L2);
  const ux = dx / L, uy = dy / L, uz = dz / L, [e0, e1, e2] = ex, [f0, f1, f2] = ey, id = 1 / depth, corr = (1 + depth) / 2;
  return (x, y, z) => {
    let px = x - ax, py = y - ay, pz = z - az;
    let t = (px * dx + py * dy + pz * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    px -= dx * t; py -= dy * t; pz -= dz * t;
    const qx = px * e0 + py * e1 + pz * e2, qy = (px * f0 + py * f1 + pz * f2) * id, qa = px * ux + py * uy + pz * uz;
    return (Math.sqrt(qx * qx + qy * qy + qa * qa) - (ra + (rb - ra) * t)) * corr;
  };
}
function sdEll(c, ex, ey, ez, rx, ry, rz) {
  const [cx, cy, cz] = c;
  return (x, y, z) => {
    const px = x - cx, py = y - cy, pz = z - cz;
    const lx = (px * ex[0] + py * ex[1] + pz * ex[2]) / rx, ly = (px * ey[0] + py * ey[1] + pz * ey[2]) / ry, lz = (px * ez[0] + py * ez[1] + pz * ez[2]) / rz;
    const k0 = Math.sqrt(lx * lx + ly * ly + lz * lz), k1 = Math.sqrt(lx * lx / (rx * rx) + ly * ly / (ry * ry) + lz * lz / (rz * rz));
    return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
  };
}
const X3 = [1, 0, 0], Y3 = [0, 1, 0], Z3 = [0, 0, 1];
function frameAlong(dir, up) { const d = vnrm(dir); const y = vnrm(vmad(up, d, -vdot(up, d))); return [vcross(y, d), y, d]; }

function buildField(rig) {
  const palm = [], chains = [], tend = [];
  const prim = (arr, f, c, R, k) => arr.push({ f, cx: c[0], cy: c[1], cz: c[2], R, k });
  // forearm, wrist and carpus
  prim(palm, sdCaps([0, 0.0005, 0.004], [0, 0.0025, 0.118], 0.0272, 0.0312, X3, Y3, 0.72, 0), [0, 0, 0.06], 0.09, 0);
  prim(palm, sdEll([0, -0.0015, -0.010], X3, Y3, Z3, 0.027, 0.0165, 0.018), [0, 0, -0.01], 0.03, 0.016);
  prim(palm, sdEll([0.0225, 0.0075, 0.012], X3, Y3, Z3, 0.0062, 0.0062, 0.0062), [0.0225, 0.0075, 0.012], 0.007, 0.007);
  prim(palm, sdEll([-0.024, 0.002, 0.008], X3, Y3, Z3, 0.005, 0.005, 0.006), [-0.024, 0.002, 0.008], 0.007, 0.008);
  prim(palm, sdEll([0.004, -0.0035, -0.050], X3, Y3, Z3, 0.039, 0.0128, 0.037), [0.004, -0.0035, -0.05], 0.04, 0.012);
  for (const f of rig.fingers) {
    const [ex, ey] = frameAlong(f.dirs[0], f.up), J0 = f.J[0];
    prim(palm, sdCaps(f.base, vmad(J0, f.dirs[0], -0.003), 0.0090, 0.0088, ex, ey, 0.9, 0), vlerp(f.base, J0, 0.5), 0.05, 0.010);
    prim(palm, sdEll(vmad(J0, ey, 0.0012), ex, ey, f.dirs[0], f.r[0], f.r[0] * 0.88, f.r[0] * 0.9), J0, 0.012, 0.005);
    prim(palm, sdEll(vmad(vmad(J0, ey, -0.0095), f.dirs[0], -0.004), ex, ey, f.dirs[0], f.r[0] * 0.95, 0.0068, 0.011), J0, 0.025, 0.007);
  }
  const th = rig.thumb, [tex, tey] = frameAlong(vsub(th.J[1], th.J[0]), th.up);
  prim(palm, sdCaps(th.J[0], th.J[1], 0.0128, 0.0104, tex, tey, 0.9, 0), vlerp(th.J[0], th.J[1], 0.5), 0.04, 0.010);
  prim(palm, sdEll(th.J[1], tex, tey, vnrm(vsub(th.J[1], th.J[0])), 0.0108, 0.0098, 0.0085), th.J[1], 0.012, 0.004);
  { const d = vnrm([-0.45, -0.2, -0.87]), [a, b] = frameAlong(d, Y3); prim(palm, sdEll([-0.024, -0.0145, -0.032], a, b, d, 0.0155, 0.012, 0.025), [-0.024, -0.0145, -0.032], 0.027, 0.012); }
  { const d = vnrm([0.12, 0, -1]), [a, b] = frameAlong(d, Y3); prim(palm, sdEll([0.029, -0.011, -0.042], a, b, d, 0.0115, 0.011, 0.030), [0.029, -0.011, -0.042], 0.032, 0.012); }
  prim(palm, sdCaps([-0.025, -0.002, -0.066], [-0.041, -0.019, -0.050], 0.0055, 0.005, X3, Y3, 1, 0), [-0.033, -0.01, -0.058], 0.02, 0.012);
  for (let i = 0; i < 3; i++) {
    const a = vadd(vlerp(rig.fingers[i].J[0], rig.fingers[i + 1].J[0], 0.5), [0, -0.004, 0.002]);
    const b = vmad(a, vnrm(vadd(rig.fingers[i].dirs[0], rig.fingers[i + 1].dirs[0])), 0.012);
    prim(palm, sdCaps(a, b, 0.0055, 0.0045, X3, Y3, 1, 0), vlerp(a, b, 0.5), 0.02, 0.006);
  }
  const CARVE = { on: true };
  const chain = (segs) => {
    const parts = [];
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const s of segs) {
      parts.push(s);
      for (const p of s.pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
    }
    const c = vlerp(lo, hi, 0.5);
    chains.push({ parts, cx: c[0], cy: c[1], cz: c[2], R: vlen(vsub(hi, lo)) / 2 + 0.012 });
  };
  const fingerChain = (J, r, up, isThumb) => {
    const segs = [];
    const n = J.length - 1;
    for (let s = (isThumb ? 1 : 0); s < n; s++) {
      const dir = vnrm(vsub(J[s + 1], J[s])), [ex, ey] = frameAlong(dir, up), L = vlen(vsub(J[s + 1], J[s]));
      const last = s === n - 1;
      const end = last ? vmad(J[s + 1], dir, -0.9 * r[s + 1]) : J[s + 1];
      let f = sdCaps(J[s], end, r[s], r[s + 1], ex, ey, 0.88, -0.1 * r[s]);
      if (last) { // sink the nail bed slightly so the nail plate tucks under the folds
        const g = f, h0 = J[s], s0 = 0.38 * L, hw = 0.78 * r[s + 1];
        f = (x, y, z) => {
          let d = g(x, y, z); if (!CARVE.on) return d;
          const px = x - h0[0], py = y - h0[1], pz = z - h0[2];
          const a = px * dir[0] + py * dir[1] + pz * dir[2], yy = px * ey[0] + py * ey[1] + pz * ey[2];
          if (a < s0 - 0.001 || yy < 0.25 * r[s]) return d;
          const l = Math.abs(px * ex[0] + py * ex[1] + pz * ex[2]);
          return d + 0.00055 * (1 - sstep(hw - 0.0009, hw, l)) * sstep(s0 - 0.0003, s0 + 0.0007, a) * sstep(0.25 * r[s], 0.55 * r[s], yy);
        };
      }
      segs.push({ f, k: 0.002, pts: [J[s], J[s + 1]] });
      const rr = r[s];
      const padC = vmad(vmad(J[s], dir, (last ? 0.55 : 0.5) * L), ey, -(last ? 0.28 : 0.3) * rr);
      segs.push({ f: sdEll(padC, ex, ey, dir, 0.80 * rr, 0.55 * rr, (last ? 0.42 : 0.42) * L), k: 0.006, pts: [padC] });
      if (s > (isThumb ? 1 : 0)) {
        const kc = vmad(J[s], ey, 0.06 * rr);
        segs.push({ f: sdEll(kc, ex, ey, dir, 0.98 * rr, 0.80 * rr, 0.70 * rr), k: 0.005, pts: [kc] });
      }
    }
    chain(segs);
  };
  for (const f of rig.fingers) fingerChain(f.J, f.r, f.up, false);
  fingerChain(th.J, th.r, th.up, true);
  const hollow = sdEll([0.003, -0.0255, -0.050], X3, Y3, Z3, 0.021, 0.0085, 0.020);
  const KF = 0.0065, KT = 0.0045;
  // primitives are bucketed into 12 mm cells; a cell keeps only primitives that can matter within ~12 mm of
  // the surface, so each evaluation touches a handful of closures instead of ~60
  const CS = 0.012, BMIN = [-0.09, -0.066, -0.205], BN = [13, 9, 30], RC = CS * 0.87, CUT = 0.005;
  const cellOf = (x, y, z) => {
    const i = Math.floor((x - BMIN[0]) / CS), j = Math.floor((y - BMIN[1]) / CS), k = Math.floor((z - BMIN[2]) / CS);
    return (i < 0 || j < 0 || k < 0 || i >= BN[0] || j >= BN[1] || k >= BN[2]) ? -1 : i + BN[0] * (j + BN[1] * k);
  };
  const bucket = (list, extra) => {
    const out = new Array(BN[0] * BN[1] * BN[2]);
    for (let k = 0; k < BN[2]; k++) for (let j = 0; j < BN[1]; j++) for (let i = 0; i < BN[0]; i++) {
      const cx = BMIN[0] + (i + 0.5) * CS, cy = BMIN[1] + (j + 0.5) * CS, cz = BMIN[2] + (k + 0.5) * CS;
      out[i + BN[0] * (j + BN[1] * k)] = list.filter((p) => Math.hypot(cx - p.cx, cy - p.cy, cz - p.cz) - p.R - RC < CUT + (p.k || 0) + extra);
    }
    return out;
  };
  const evalPalm = (x, y, z, L) => {
    let d = 1e9;
    for (let i = 0; i < L.length; i++) { const p = L[i], v = p.f(x, y, z); d = p.k > 0 ? smin(d, v, p.k) : Math.min(d, v); }
    return d;
  };
  const evalBase = (x, y, z, LP, LC) => {
    const dp = evalPalm(x, y, z, LP);
    let df = 1e9;
    for (let i = 0; i < LC.length; i++) {
      const c = LC[i].parts || LC[i]; let d = 1e9;
      for (let j = 0; j < c.length; j++) { const v = c[j].f(x, y, z); d = j ? smin(d, v, c[j].k) : v; }
      df = Math.min(df, d);
    }
    let d = smin(dp, df, KF);
    const h = hollow(x, y, z);
    if (h < 0.009) d = -smin(-d, h, 0.009);
    return d;
  };
  // extensor tendons laid just under the dorsal surface (found by marching down onto it)
  const surfY = (x, z) => { let y = 0.04; for (let i = 0; i < 40; i++) { const d = evalBase(x, y, z, palm, chains); if (d < 1e-5) break; y -= Math.max(d, 1e-4); } return y; };
  rig.tendons = [];
  rig.fingers.forEach((f, i) => {
    const w = [-0.004 + i * 0.004, 0, 0.002], m = vmad(f.J[0], f.dirs[0], -0.004), pts = [];
    for (let k = 0; k <= 5; k++) { const p = vlerp(w, m, k / 5); pts.push([p[0], surfY(p[0], p[2]) - 0.0009, p[2]]); }
    rig.tendons.push(pts);
    for (let k = 0; k < 5; k++) prim(tend, sdCaps(pts[k], pts[k + 1], 0.0012, 0.0012, X3, Y3, 1, 0), vlerp(pts[k], pts[k + 1], 0.5), 0.02, KT);
  });
  // chain parts get their own bounds so a cell only keeps the segments/pads/knuckles near it
  for (const c of chains) for (const p of c.parts) {
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const q of p.pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); }
    const cc = vlerp(lo, hi, 0.5); p.cx = cc[0]; p.cy = cc[1]; p.cz = cc[2]; p.R = vlen(vsub(hi, lo)) / 2 + 0.012;
  }
  const BP = bucket(palm, 0), BT = bucket(tend, 0);
  const BC = bucket(chains, KF).map((L, ci) => L.map((c) => c.parts.filter((p) => BP && Math.hypot(BMIN[0] + ((ci % BN[0]) + 0.5) * CS - p.cx, BMIN[1] + ((((ci / BN[0]) | 0) % BN[1]) + 0.5) * CS - p.cy, BMIN[2] + (((ci / (BN[0] * BN[1])) | 0) + 0.5) * CS - p.cz) - p.R - RC < CUT + KF + p.k)).filter((l) => l.length));
  const F = (x, y, z) => {
    const c = cellOf(x, y, z);
    if (c < 0) return CUT;
    const LP = BP[c], LC = BC[c], LT = BT[c];
    if (LP.length === 0 && LC.length === 0) return CUT;
    let d = evalBase(x, y, z, LP, LC);
    for (let i = 0; i < LT.length; i++) d = smin(d, LT[i].f(x, y, z), KT);
    return d;
  };
  return { F, CARVE, bmin: [-0.082, -0.058, -0.195], bmax: [0.054, 0.034, 0.136] };
}

// Surface nets on a sparse grid: coarse pass at 2h, fine evaluation only near the surface, then each vertex
// is projected onto the zero set along the field gradient (which also gives smooth normals).
function polygonize(F, h, bmin, bmax) {
  const nx = Math.ceil((bmax[0] - bmin[0]) / h) + 1, ny = Math.ceil((bmax[1] - bmin[1]) / h) + 1, nz = Math.ceil((bmax[2] - bmin[2]) / h) + 1;
  const sx = 1, sy = nx, sz = nx * ny, val = new Float32Array(nx * ny * nz), done = new Uint8Array(nx * ny * nz);
  const X = (i) => bmin[0] + i * h, Y = (j) => bmin[1] + j * h, Z = (k) => bmin[2] + k * h;
  for (let k = 0; k < nz; k += 2) for (let j = 0; j < ny; j += 2) for (let i = 0; i < nx; i += 2) { const id = i + j * sy + k * sz; val[id] = F(X(i), Y(j), Z(k)); done[id] = 1; }
  const thr = 1.8 * h, cx = Math.ceil((nx - 1) / 2), cy = Math.ceil((ny - 1) / 2), cz = Math.ceil((nz - 1) / 2), near = new Uint8Array(cx * cy * cz);
  for (let K = 0; K < cz; K++) for (let J = 0; J < cy; J++) for (let I = 0; I < cx; I++) {
    const i0 = I * 2, j0 = J * 2, k0 = K * 2, i1 = Math.min(i0 + 2, nx - 1 - ((nx - 1) % 2)), j1 = Math.min(j0 + 2, ny - 1 - ((ny - 1) % 2)), k1 = Math.min(k0 + 2, nz - 1 - ((nz - 1) % 2));
    let mn = 1e9, avg = 0;
    for (const a of [i0, i1]) for (const b of [j0, j1]) for (const c of [k0, k1]) { const v = val[a + b * sy + c * sz]; mn = Math.min(mn, Math.abs(v)); avg += v; }
    const isNear = mn < thr; near[I + J * cx + K * cx * cy] = isNear;
    for (let k = k0; k <= Math.min(k0 + 2, nz - 1); k++) for (let j = j0; j <= Math.min(j0 + 2, ny - 1); j++) for (let i = i0; i <= Math.min(i0 + 2, nx - 1); i++) {
      const id = i + j * sy + k * sz; if (done[id] === 1) continue;
      if (isNear) { val[id] = F(X(i), Y(j), Z(k)); done[id] = 1; } else if (!done[id]) { val[id] = avg / 8; done[id] = 2; }
    }
  }
  const cellV = new Int32Array(nx * ny * nz).fill(-1), pos = [];
  const co = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (!near[(i >> 1) + (j >> 1) * cx + (k >> 1) * cx * cy]) continue;
    let mask = 0;
    for (let c = 0; c < 8; c++) { const v = val[(i + co[c][0]) + (j + co[c][1]) * sy + (k + co[c][2]) * sz]; cv[c] = v; if (v < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let ax = 0, ay = 0, az = 0, n = 0;
    for (const [a, b] of edges) {
      if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      ax += co[a][0] + (co[b][0] - co[a][0]) * t; ay += co[a][1] + (co[b][1] - co[a][1]) * t; az += co[a][2] + (co[b][2] - co[a][2]) * t; n++;
    }
    cellV[i + j * sy + k * sz] = pos.length / 3;
    pos.push(X(i) + ax / n * h, Y(j) + ay / n * h, Z(k) + az / n * h);
  }
  const idx = [];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (!flip) { const t = b; b = d; d = t; }
    const dac = (pos[a * 3] - pos[c * 3]) ** 2 + (pos[a * 3 + 1] - pos[c * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[c * 3 + 2]) ** 2;
    const dbd = (pos[b * 3] - pos[d * 3]) ** 2 + (pos[b * 3 + 1] - pos[d * 3 + 1]) ** 2 + (pos[b * 3 + 2] - pos[d * 3 + 2]) ** 2;
    if (dac < dbd) idx.push(a, b, c, a, c, d); else idx.push(a, b, d, b, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const id = i + j * sy + k * sz;
    if (cellV[id] < 0) continue; // every emitted quad includes the cell at (i, j, k)
    const v0 = val[id] < 0;
    if (v0 !== (val[id + sx] < 0)) quad(cellV[id], cellV[id - sy], cellV[id - sy - sz], cellV[id - sz], v0);
    if (v0 !== (val[id + sy] < 0)) quad(cellV[id], cellV[id - sz], cellV[id - sx - sz], cellV[id - sx], v0);
    if (v0 !== (val[id + sz] < 0)) quad(cellV[id], cellV[id - sx], cellV[id - sx - sy], cellV[id - sy], v0);
  }
  const P = new Float32Array(pos), N = new Float32Array(P.length), e = h * 0.25;
  for (let v = 0; v < P.length; v += 3) {
    const x = P[v], y = P[v + 1], z = P[v + 2];
    const d1 = F(x + e, y - e, z - e), d2 = F(x - e, y - e, z + e), d3 = F(x - e, y + e, z - e), d4 = F(x + e, y + e, z + e);
    let gx = d1 - d2 - d3 + d4, gy = -d1 - d2 + d3 + d4, gz = -d1 + d2 - d3 + d4; const gl = Math.hypot(gx, gy, gz) || 1;
    gx /= gl; gy /= gl; gz /= gl; const d = (d1 + d2 + d3 + d4) / 4;
    P[v] = x - gx * d; P[v + 1] = y - gy * d; P[v + 2] = z - gz * d; N[v] = gx; N[v + 1] = gy; N[v + 2] = gz;
  }
  return { P, N, I: new Uint32Array(idx) };
}

// polyline distance in the xz plane; returns signed distance (m) and the param along the line (0..1)
function polyDist(pts, x, z) {
  let best = 1e9, sg = 1, par = 0, acc = 0, tot = pts.tot;
  if (tot === undefined) { tot = 0; for (let i = 1; i < pts.length; i++) tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); pts.tot = tot; }
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (L * L), 0, 1), qx = ax + dx * t - x, qz = az + dz * t - z, d = Math.hypot(qx, qz);
    if (d < best) { best = d; sg = (dx * (z - az) - dz * (x - ax)) >= 0 ? 1 : -1; par = (acc + t * L) / tot; }
    acc += L;
  }
  return [best * sg, par];
}
const PALM_LINES = [
  [[0.042, -0.058], [0.030, -0.0625], [0.015, -0.066], [0.0, -0.068], [-0.010, -0.0715], [-0.016, -0.078]],
  [[-0.034, -0.051], [-0.020, -0.050], [-0.005, -0.046], [0.012, -0.041], [0.026, -0.036]],
  [[-0.034, -0.052], [-0.022, -0.046], [-0.013, -0.036], [-0.008, -0.024], [-0.007, -0.012], [-0.008, 0.0]],
];
const VEINS = [
  [[-0.012, -0.060], [-0.016, -0.040], [-0.022, -0.020], [-0.026, 0.0], [-0.024, 0.030], [-0.020, 0.060]],
  [[0.004, -0.062], [0.002, -0.045], [-0.006, -0.030], [-0.016, -0.022]],
  [[0.024, -0.058], [0.020, -0.040], [0.018, -0.022], [0.020, 0.0], [0.018, 0.030], [0.014, 0.060]],
  [[0.020, -0.040], [0.008, -0.038], [-0.004, -0.036], [-0.016, -0.034]],
];

// Skin weights (soft competition on normalised distance to each bone segment), detail attributes for the
// shader (creases, knuckle wrinkles, palm lines, veins, tendons), thickness probes and albedo.
function procAttributes(surf, rig, field, tone) {
  const { P, N } = surf, nv = P.length / 3, F = field.F, bones = rig.bones, segs = rig.segs;
  const skI = new Uint16Array(nv * 4), skW = new Float32Array(nv * 4), aBind = new Float32Array(nv * 4), aDet = new Float32Array(nv * 4), aMisc = new Float32Array(nv * 4), aPalm = new Float32Array(nv * 4), col = new Float32Array(nv * 3);
  const dn = new Float32Array(segs.length), wb = new Float32Array(bones.length);
  const SG = segs.map((S) => { const ab = vsub(S.c, S.a); return [S.a[0], S.a[1], S.a[2], ab[0], ab[1], ab[2], 1 / vdot(ab, ab), S.ra, S.rb - S.ra]; });
  const lin = (c) => c.map((v) => Math.pow(v, 2.2));
  const back = lin(tone.back), palmC = lin(tone.palm);
  const chainCum = rig.fingers.map((f) => [0, f.L[0], f.L[0] + f.L[1]]).concat([[0, rig.thumb.L[1]]]);
  const creases = rig.fingers.map((f) => [0.40 * f.L[0], f.L[0] - 0.0016, f.L[0] + 0.0004, f.L[0] + f.L[1] - 0.0003]).concat([[-0.0012, 0.0010, rig.thumb.L[1] - 0.0002]]);
  const palmCenter = [0.003, -0.012, -0.050];
  for (let v = 0; v < nv; v++) {
    const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], n = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]];
    let mn = 1e9;
    const px = p[0], py = p[1], pz = p[2];
    for (let s = 0; s < segs.length; s++) {
      const S = SG[s], t = clamp(((px - S[0]) * S[3] + (py - S[1]) * S[4] + (pz - S[2]) * S[5]) * S[6], 0, 1);
      const qx = px - S[0] - S[3] * t, qy = py - S[1] - S[4] * t, qz = pz - S[2] - S[5] * t;
      const d = Math.sqrt(qx * qx + qy * qy + qz * qz) / (S[7] + S[8] * t);
      dn[s] = d; if (d < mn) mn = d;
    }
    wb.fill(0);
    for (let s = 0; s < segs.length; s++) wb[segs[s].b] += Math.exp(-9 * (dn[s] - mn));
    // Port (the power's fists, 4 Dec): between a finger bone and its parent the weight follows where the vertex lies along
    // the finger (a smoothstep a finger radius either side of the joint), not the distance competition: that split the
    // skin round each knuckle evenly in a sphere about the joint, so in a tight fist (MCP ~90 deg) the knuckle's skin landed
    // halfway between the bones and folded into the finger: soft, smeared knuckles, "like the skin is loose" (the user).
    for (const fg of rig.fingers) for (let j = 0; j < 3; j++) {
      const C = fg.bones[j], Pb = j ? fg.bones[j - 1] : fg.meta, tot = wb[Pb] + wb[C];
      if (tot < 1e-4) continue;
      const cb = bones[C], J = fg.J[j], r = fg.r[j];
      const a = (px - J[0]) * cb.dir[0] + (py - J[1]) * cb.dir[1] + (pz - J[2]) * cb.dir[2];
      const sp = sstep(-r, r, a);
      wb[C] = tot * sp; wb[Pb] = tot * (1 - sp);
    }
    let ws = 0, b0 = 0;
    for (let k = 0; k < 4; k++) {
      let bi = 0; for (let q = 1; q < wb.length; q++) if (wb[q] > wb[bi]) bi = q;
      const w = Math.max(wb[bi], 0); wb[bi] = -1; skI[v * 4 + k] = bi; skW[v * 4 + k] = w; ws += w; if (!k) b0 = bi;
    }
    for (let k = 0; k < 4; k++) skW[v * 4 + k] /= ws;
    const best = bones[b0];
    // detail coordinates
    let crease = 99, dors = n[1], kz = 99, kw = 0, glab = sstep(0.0, -0.35, n[1]), pad = 0, red = 0, flow;
    const fi = best.fi;
    if (fi >= 0 && (best.kind === 'finger' || fi === 4)) {
      const ch = fi === 4 ? rig.thumb : rig.fingers[fi];
      const bi = fi === 4 ? Math.max(1, best.si + 1) : best.si;
      const ref = fi === 4 ? bones[ch.bones[Math.max(1, bi)]] : bones[ch.bones[bi]];
      const segBase = fi === 4 ? (best.si < 0 ? 0 : chainCum[4][best.si]) : chainCum[fi][best.si];
      const s = (fi === 4 && best.si < 0) ? vdot(vsub(p, rig.thumb.J[1]), bones[ch.bones[1]].dir) : segBase + vdot(vsub(p, ref.head), ref.dir);
      dors = vdot(n, ref.ey); glab = sstep(0.05, -0.3, dors);
      for (const c of creases[fi]) if (Math.abs(s - c) < Math.abs(crease)) crease = s - c;
      crease = crease * 1000 * (glab > 0.05 ? 1 : 0) + (glab > 0.05 ? 0 : 99);
      const joints = fi === 4 ? chainCum[4] : chainCum[fi];
      let jb = 0; for (let k = 1; k < joints.length; k++) if (Math.abs(s - joints[k]) < Math.abs(s - joints[jb])) jb = k;
      kz = (s - joints[jb]) * 1000; kw = vdot(vsub(p, ref.head), ref.ex) * 1000;
      const isDistal = (fi === 4 ? best.si === 1 : best.si === 2);
      pad = isDistal ? glab : 0;
      red = isDistal ? sstep(0.3, 0.9, (s - joints[joints.length - 1]) / ch.L[ch.L.length - 1]) * 0.8 : 0;
      red += Math.exp(-(((kz / 6)) ** 2) - (kw / 8) ** 2) * sstep(0.1, 0.6, dors) * 0.5;
      flow = vlen(vsub(ch.J[fi === 4 ? 1 : 0], palmCenter)) + Math.max(0, s);
    } else {
      flow = p[2] > 0.0 ? -p[2] : vlen(vsub(p, palmCenter));
      if (n[1] < -0.2 && p[2] > -0.006 && p[2] < 0.03) { let c = 99; for (const z of [0.001, 0.008, 0.016]) if (Math.abs(p[2] - z) < Math.abs(c)) c = p[2] - z; crease = c * 1000; }
      // MCP knuckles
      for (const f of rig.fingers) { const q = vsub(p, f.J[0]), a = vdot(q, f.dirs[0]); if (Math.abs(a) < Math.abs(kz / 1000) && Math.abs(vdot(q, X3)) < 0.012) { kz = a * 1000; kw = (q[0]) * 1000; } }
      red = Math.exp(-(((kz / 7)) ** 2) - (kw / 9) ** 2) * sstep(0.2, 0.7, n[1]) * 0.4 + sstep(0.2, -0.6, n[1]) * (p[2] < 0 ? 0.25 : 0);
    }
    // palm lines (only on the palmar surface of the palm)
    let pl = [99, 99, 99];
    if (n[1] < -0.3 && p[2] < 0.004 && p[2] > -0.085 && best.kind !== 'finger') {
      pl = PALM_LINES.map((L) => { const [d, u] = polyDist(L, p[0], p[2]); const fade = sstep(0, 0.12, u) * sstep(1, 0.82, u); return Math.sign(d) * (Math.abs(d) * 1000 + (1 - fade) * 1.5); });
    }
    // veins and tendons on the back of the hand / wrist
    let vein = 99, tcode = 999;
    if (n[1] > 0.2 && p[2] > -0.075 && best.kind !== 'finger') {
      for (const L of VEINS) vein = Math.min(vein, Math.abs(polyDist(L, p[0], p[2])[0]) * 1000);
      let bt = 60, bid = 0;
      rig.tendons2 = rig.tendons2 || rig.tendons.map((T) => T.map((q) => [q[0], q[2]]));
      rig.tendons2.forEach((T, i) => { const d = Math.abs(polyDist(T, p[0], p[2])[0]) * 1000; if (d < bt) { bt = d; bid = i; } });
      tcode = bid * 100 + bt;
    }
    // thickness probe (thin = fingertips, webs) and cavity occlusion
    let thick = 0.018;
    for (const t of [0.004, 0.008, 0.013]) if (F(p[0] - n[0] * t, p[1] - n[1] * t, p[2] - n[2] * t) > 0) { thick = t; break; }
    const thin = clamp(1 - (thick - 0.003) / 0.013, 0, 1);
    const ao = clamp(F(p[0] + n[0] * 0.003, p[1] + n[1] * 0.003, p[2] + n[2] * 0.003) / 0.003, 0, 1);
    aBind.set([p[0], p[1], p[2], flow], v * 4);
    aDet.set([crease, dors, kz, kw], v * 4);
    aMisc.set([thin, glab + pad * 2, vein, tcode], v * 4);
    const armK = sstep(0.01, 0.06, p[2]);
    for (let k = 0; k < 3; k++) {
      let c = back[k] + (palmC[k] - back[k]) * glab;
      c *= 1 + red * ([0.04, -0.10, -0.12][k]);
      c *= 1 + armK * ([0.03, 0.03, 0.04][k]);
      c *= 0.78 + 0.22 * ao;
      col[v * 3 + k] = c;
    }
    aPalm.set([pl[0], pl[1], pl[2], 0], v * 4);
  }
  return { skI, skW, aBind, aDet, aMisc, col, aPalm };
}

// Nail plates for the procedural hand: a curved patch sampled on the uncarved finger and tucked 0.2 mm under
// the nail folds, with lunula, free edge and ridges painted into a small canvas texture.
function buildNails(rig, field) {
  const pos = [], uv = [], idx = [], bonesIdx = [], F = field.F;
  field.CARVE.on = false;
  const NU = 9, NV = 11;
  const fingers = rig.fingers.map((f) => ({ J: f.J, r: f.r, b: f.bones[2], up: f.up })).concat([{ J: rig.thumb.J.slice(1), r: rig.thumb.r.slice(1), b: rig.thumb.bones[2], up: rig.thumb.up }]);
  for (const f of fingers) {
    const n = f.J.length, h0 = f.J[n - 2], tip = f.J[n - 1], dir = vnrm(vsub(tip, h0)), [ex, ey] = frameAlong(dir, f.up), L = vlen(vsub(tip, h0)), rt = f.r[n - 1];
    const s0 = 0.38 * L, s1 = L - 0.05 * rt, hw = 0.78 * rt, base = pos.length / 3;
    const grid = [];
    let vf = 1, prevY = null, slope = 0;
    for (let j = 0; j < NV; j++) {
      const v = j / (NV - 1), row = [];
      for (let i = 0; i < NU; i++) {
        const u = i / (NU - 1) * 2 - 1, a = s0 + (s1 - s0) * v + 0.0015 * u * u * (1 - v) - 0.0012 * u * u * v, l = u * hw * (0.84 + 0.16 * sstep(0, 0.25, v));
        const start = vmad(vmad(vmad(h0, dir, a), ex, l), ey, rt * 1.6);
        let t = 0, hit = false;
        for (let k = 0; k < 48; k++) { const q = vmad(start, ey, -t), d = F(q[0], q[1], q[2]); if (d < 2e-5) { hit = true; break; } t += Math.max(d, 1e-4); if (t > rt * 2.4) break; }
        row.push(hit ? rt * 1.6 - t : null);
      }
      // stop following the fingertip once it curves away: the free edge continues straight
      const c = row[(NU - 1) / 2];
      if (prevY !== null && (c === null || prevY - c > 0.3 * (s1 - s0) / (NV - 1) * 3) && vf === 1) vf = (j - 1) / (NV - 1);
      for (let i = 0; i < NU; i++) {
        if (vf < 1 || row[i] === null) row[i] = (grid[j - 1] ? grid[j - 1][i] : rt) + slope * 0.6 - 0.00004 * j;
      }
      if (grid.length) slope = row[(NU - 1) / 2] - grid[j - 1][(NU - 1) / 2];
      prevY = c !== null ? c : prevY; grid.push(row);
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const v = j / (NV - 1), u = i / (NU - 1) * 2 - 1, a = s0 + (s1 - s0) * v + 0.0015 * u * u * (1 - v) - 0.0012 * u * u * v, l = u * hw * (0.84 + 0.16 * sstep(0, 0.25, v));
      const p = vmad(vmad(vmad(h0, dir, a), ex, l), ey, grid[j][i] + 0.00012 - 0.0005 * u * u);
      pos.push(...p); uv.push(i / (NU - 1), v < vf ? 0.8 * v / vf : 0.8 + 0.2 * (v - vf) / Math.max(1e-3, 1 - vf)); bonesIdx.push(f.b);
    }
    for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NU - 1; i++) { const a = base + j * NU + i; idx.push(a, a + NU, a + 1, a + 1, a + NU, a + NU + 1); }
    // free edge thickness
    const eb = pos.length / 3;
    for (let i = 0; i < NU; i++) { const k = (base + (NV - 1) * NU + i) * 3; pos.push(pos[k] - ey[0] * 0.0005, pos[k + 1] - ey[1] * 0.0005, pos[k + 2] - ey[2] * 0.0005); uv.push(i / (NU - 1), 1); bonesIdx.push(f.b); }
    for (let i = 0; i < NU - 1; i++) { const a = base + (NV - 1) * NU + i, b = eb + i; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  field.CARVE.on = true;
  return { pos: new Float32Array(pos), uv: new Float32Array(uv), idx, bonesIdx };
}

// WebGPU allows at most 8 vertex buffers a draw, and three gives each plain attribute a buffer of its own. The
// module's extra per-vertex data (all vec4s) is therefore packed into one interleaved buffer, which counts once.
function packVec4s(THREE, geo, named) {
  const names = Object.keys(named), n = names.length, count = named[names[0]].length / 4;
  const data = new Float32Array(count * 4 * n);
  for (let k = 0; k < count; k++) for (let a = 0; a < n; a++) data.set(named[names[a]].subarray(k * 4, k * 4 + 4), (k * n + a) * 4);
  const buf = new THREE.InterleavedBuffer(data, 4 * n);
  names.forEach((name, a) => geo.setAttribute(name, new THREE.InterleavedBufferAttribute(buf, 4, a * 4)));
}

// ======================================================================= skin material (TSL node graph)
// Works on WebGPURenderer (WebGPU and its WebGL 2 fallback). Procedural micro-relief (pores, skin lines,
// creases, palm lines, knuckle wrinkles, fingerprints, veins, tendons) becomes a height field in millimetres
// that perturbs the normal by screen-space derivative bump mapping (Mikkelsen). Light bleeding through thin
// parts comes from MeshSSSNodeMaterial; portal energy is an emissive term under the skin.
const SRC_KEYS = ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'aoMap', 'specularIntensity', 'specularIntensityMap', 'specularColorMap', 'ior', 'side', 'transparent', 'alphaTest'];
function skinMaterial(THREE, T, U, proc, src) {
  const Cls = (T && (THREE.MeshSSSNodeMaterial || THREE.MeshPhysicalNodeMaterial)) || THREE.MeshPhysicalMaterial;
  const m = new Cls();
  if (src) {
    for (const k of SRC_KEYS) if (src[k] !== undefined && src[k] !== null) m[k] = src[k];
    if (src.color) m.color.copy(src.color);
    if (src.specularColor && m.specularColor) m.specularColor.copy(src.specularColor);
    if (src.normalScale && m.normalScale) m.normalScale.copy(src.normalScale);
    m.metalness = 0; m.roughness = 0.85;
  } else { m.vertexColors = true; m.roughness = 0.64; m.ior = 1.4; m.specularIntensity = 0.42; } // (round 4) rougher, a weaker sheen: it read as plastic
  m.sheen = src ? 0.22 : 0.12; m.sheenRoughness = src ? 0.5 : 0.7; m.sheenColor = new THREE.Color(0.85, 0.72, 0.66);
  if (!T || !m.isNodeMaterial) return m;
  const { float, vec3, mix, sin, abs, pow, smoothstep, clamp, length, fwidth, dFdx, dFdy, cross, dot, normalize, sign, step, mod, floor, exp, Fn } = T;
  const one = float(1);
  const bind = T.attribute('aBind', 'vec4'), misc = T.attribute('aMisc', 'vec4');
  const b = bind.xyz.mul(U.uScale).mul(1000); // bind-pose position in millimetres
  const n01 = (q) => T.mx_noise_float(q).mul(0.5).add(0.5);
  const groove = (d, w) => exp(d.mul(d).div(w.mul(w)).negate());
  const fw = length(fwidth(b));
  const fp = one.sub(smoothstep(0.18, 0.45, fw)), fm = one.sub(smoothstep(0.5, 1.2, fw));
  const thin = misc.x;
  let glab = float(0), dorsal = float(1), crease = float(0), vein = float(0);
  if (proc) { glab = clamp(misc.y, 0, 1); }
  const pores = smoothstep(0.62, 0.92, n01(b.mul(2.3))).mul(fp).mul(one.sub(glab));
  const l1 = one.sub(abs(sin(b.x.mul(0.71).add(b.z.mul(0.71)).add(n01(b.mul(0.5)).mul(2.5)).mul(2.6))));
  const l2 = one.sub(abs(sin(b.x.mul(0.71).sub(b.z.mul(0.71)).add(n01(b.mul(0.47).add(7)).mul(2.5)).mul(2.6))));
  let H = pores.mul(-0.035).sub(pow(l1, 8).add(pow(l2, 8)).mul(0.018).mul(fm)).add(n01(b.mul(0.35)).sub(0.5).mul(0.03));
  if (proc) {
    const det = T.attribute('aDet', 'vec4'), pal = T.attribute('aPalm', 'vec4');
    dorsal = smoothstep(-0.2, 0.4, det.y);
    const wc = T.max(fw.mul(0.8), 0.38), kc = float(0.38).div(wc);
    const cr = groove(det.x, wc).mul(kc).mul(smoothstep(0.1, -0.45, det.y));
    const pl = groove(pal.x, wc.mul(1.2)).add(groove(pal.y, wc.mul(1.2))).add(groove(pal.z, wc.mul(1.3))).mul(kc);
    const minor = pow(one.sub(abs(n01(b.mul(vec3(0.55, 0.3, 0.9))).mul(2).sub(1))), 10).mul(glab).mul(fm);
    const env = exp(pow(det.z.div(4.5), 2).add(pow(det.w.div(6.5), 2)).negate()).mul(dorsal);
    const kn = pow(one.sub(abs(sin(det.z.add(det.w.mul(det.w).mul(0.05)).add(n01(b.mul(0.8)).mul(0.8)).mul(2.6)))), 6).mul(env).mul(fm);
    const fpad = step(1.5, misc.y);
    const prints = sin(length(T.vec2(det.z.sub(10), det.w.mul(1.25))).mul(13.5).add(n01(b.mul(0.6)).mul(3))).mul(fpad).mul(fp);
    vein = groove(misc.z, float(1.5)).mul(U.uVein);
    const tid = floor(misc.w.div(100)), td = mod(misc.w, 100);
    const ext = U.uTend.x.mul(one.sub(step(0.5, tid))).add(U.uTend.y.mul(step(0.5, tid).sub(step(1.5, tid))))
      .add(U.uTend.z.mul(step(1.5, tid).sub(step(2.5, tid)))).add(U.uTend.w.mul(step(2.5, tid)));
    const tend = groove(td, float(1.7)).mul(ext);
    crease = clamp(cr.add(pl.mul(0.8)).add(kn.mul(0.6)), 0, 1.5);
    H = H.sub(cr.mul(0.22)).sub(pl.mul(0.17)).sub(minor.mul(0.03)).sub(kn.mul(0.09)).add(prints.mul(0.012)).add(vein.mul(0.3)).add(tend.mul(0.25));
  }
  m.normalNode = Fn(() => {
    const hm = H.mul(0.001).mul(U.uBumpK), nv = T.normalView;
    const dpx = dFdx(T.positionView), dpy = dFdy(T.positionView);
    const r1 = cross(dpy, nv), r2 = cross(nv, dpx), dt = dot(dpx, r1);
    const grad = sign(dt).mul(dFdx(hm).mul(r1).add(dFdy(hm).mul(r2)));
    return normalize(abs(dt).mul(nv).sub(grad));
  })();
  const mott = n01(b.mul(0.12)).mul(0.6).add(n01(b.mul(0.37)).mul(0.4));
  const blotch = smoothstep(0.55, 0.9, n01(b.mul(0.06).add(3))).mul(0.6);
  let col = T.materialColor.rgb.mul(mott.mul(0.12).add(0.94)).mul(mix(vec3(1), vec3(1.04, 0.9, 0.88), blotch)).mul(one.sub(crease.mul(0.18)));
  col = mix(col, col.mul(vec3(0.8, 0.88, 1.02)), vein.mul(0.4));
  m.colorNode = col;
  m.roughnessNode = clamp(T.materialRoughness.mul(crease.mul(0.25).add(1)).add(n01(b.mul(0.3)).sub(0.5).mul(0.08)), 0.2, 1);
  if (m.isMeshSSSNodeMaterial) {
    m.thicknessColorNode = U.uSSS.mul(mix(float(0.1), one, thin));
    m.thicknessDistortionNode = float(0.3); m.thicknessAmbientNode = float(0.12); m.thicknessAttenuationNode = float(0.9);
    m.thicknessPowerNode = float(3); m.thicknessScaleNode = float(2.5);
  }
  // portal energy: palm-facing light from the glow point, bleed in thin parts, pulses flowing out the fingers
  const tg = U.uGlowPos.sub(T.positionWorld), dg = length(tg);
  const facing = clamp(dot(T.normalWorld, tg.div(dg)).mul(0.6).add(0.4), 0, 1);
  const prox = facing.mul(facing).div(dg.mul(dg).mul(1500).add(1));
  const fres = pow(one.sub(T.saturate(dot(T.normalView, normalize(T.positionView.negate())))), 3);
  const flow = sin(bind.w.mul(90).sub(U.uFlow.mul(7)).add(n01(b.mul(0.4)).mul(2))).mul(0.5).add(0.5);
  const g = U.uGlow.mul(prox.mul(0.8).add(pow(thin, 1.5).mul(1.1).mul(flow.mul(0.8).add(0.2))).add(fres.mul(0.35)).add(vein.mul(0.8).mul(flow)).add(flow.mul(0.05)));
  m.emissiveNode = U.uGlowCol.mul(g).mul(mix(vec3(1), U.uSSS, 0.5)).mul(0.5);
  return m;
}

const PROC_CACHE = new Map();

// ======================================================================= main factory
// Port (perf): the springs, each in a small function of its own. Inline in update() (a long function the engine runs
// unoptimised for a long while) every step of every channel boxed its numbers: tens of KB of garbage a frame. Same sums.
function springs(pos, vel, T, n, hh, stiff) {
  for (let c = 0; c < NCH; c++) {
    const w = c < 9 ? OMEGA[c] * stiff : OMEGA[c], z = ZETA[c]; let x = pos[c], v = vel[c]; const tg = T[c];
    for (let s = 0; s < n; s++) { v += (w * w * (tg - x) - 2 * z * w * v) * hh; x += v * hh; }
    pos[c] = x; vel[c] = v;
  }
}
function camSprings(st, cn, ch, camT, yT, zT, rT, w1, z1, w2, z2) {
  let cam = st.cam, camV = st.camV, camY = st.camY, camYV = st.camYV, camZ = st.camZ, camZV = st.camZV, roll = st.roll, rollV = st.rollV;
  for (let i = 0; i < cn; i++) {
    camV += (w1 * (camT - cam) - z1 * camV) * ch; cam += camV * ch;
    camYV += (w2 * (yT - camY) - z2 * camYV) * ch; camY += camYV * ch;
    camZV += (w2 * (zT - camZ) - z2 * camZV) * ch; camZ += camZV * ch;
    rollV += (w2 * (rT - roll) - z2 * rollV) * ch; roll += rollV * ch;
  }
  st.cam = cam; st.camV = camV; st.camY = camY; st.camYV = camYV; st.camZ = camZ; st.camZV = camZV; st.roll = roll; st.rollV = rollV;
}
export function createHands(THREE, opts = {}) {
  const T0 = (globalThis.performance || Date).now();
  const LOW = opts.quality === 'low';
  const tone = TONES[opts.skinTone] || TONES.medium;
  const group = new THREE.Group(); group.name = 'hands';
  const owned = { geos: [], mats: [], texs: [] };
  const own = (k, o) => (owned[k].push(o), o);
  const colA = new THREE.Color(1.0, 0.35, 0.06), colB = new THREE.Color(0.10, 0.45, 1.0);
  const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpM = new THREE.Matrix4(), groupInv = new THREE.Matrix4();
  const sssLin = new THREE.Vector3(...tone.sss.map((v) => Math.pow(v, 2.2)));
  const models = opts.models && opts.models[0] && opts.models[1] ? opts.models : null;
  let sparkMat = null, sparkG = null; const timing = {};
  let proc = null; // procedural data built once and shared by both hands

  const TSL = opts.TSL || THREE.TSL || null;
  let layer = Number.isInteger(opts.layer) ? opts.layer : 1;
  const U_ = (v) => (TSL ? TSL.uniform(v) : { value: v });
  const uniformsFor = (scale) => ({
    uSSS: U_(sssLin.clone()), uGlow: U_(0), uGlowCol: U_(new THREE.Color()), uGlowPos: U_(new THREE.Vector3()),
    uFlow: U_(0), uTend: U_(new THREE.Vector4()), uBumpK: U_(1), uVein: U_(tone.vein), uScale: U_(scale),
  });

  // ---- backend: the scanned GLB (right hand; the second copy is mirrored)
  function fromGLTF(gltf) {
    let mesh = null; gltf.scene.traverse((o) => { if (!mesh && o.isSkinnedMesh) mesh = o; });
    if (!mesh) throw new Error('hands: no SkinnedMesh in model');
    const sk = mesh.skeleton, bones = sk.bones, byName = (n) => bones.find((b) => b.name.replace(/[.:]/g, '').startsWith(n.replace(/[.:]/g, '')));
    // bind pose in mesh space = inverse of each inverse bind matrix
    const bind = bones.map((b, i) => { const m = sk.boneInverses[i].clone().invert(); const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); return { m, p, q }; });
    const root = new THREE.Object3D(); root.name = 'handModel';
    const idxOf = new Map(bones.map((b, i) => [b, i]));
    for (let i = 0; i < bones.length; i++) {
      const b = bones[i], par = b.parent && idxOf.has(b.parent) ? idxOf.get(b.parent) : -1;
      const local = par < 0 ? bind[i].m.clone() : bind[par].m.clone().invert().multiply(bind[i].m);
      local.decompose(b.position, b.quaternion, b.scale);
      if (par < 0) root.add(b);
    }
    if (mesh.parent) mesh.parent.remove(mesh);
    mesh.position.set(0, 0, 0); mesh.quaternion.identity(); mesh.scale.set(1, 1, 1); mesh.updateMatrix();
    root.add(mesh); root.updateMatrixWorld(true);
    mesh.bind(sk, new THREE.Matrix4());
    const find = (n) => { const b = byName(n); if (!b) throw new Error('hands: missing bone ' + n); return b; };
    const R = {
      forearm: find('pulseR'), wrist: find('handR_'), cmc: find('thumb_01R'), tmcp: find('thumb_02R'), tip: find('thumb_03R'), tbase: find('thumb_baseR'),
      rmeta: find('ring_baseR'), pmeta: find('pinky_baseR'), f: ['index', 'middle', 'ring', 'pinky'].map((n) => [1, 2, 3].map((k) => find(n + '_0' + k + 'R'))),
    };
    const BP = (b) => bind[idxOf.get(b)];
    return { root, mesh, bones, bind: (b) => BP(b), R, geo: mesh.geometry, mat: mesh.material, scaleHint: null };
  }

  // ---- backend: procedural
  function buildProcData() {
    const key = (LOW ? 'low' : 'high') + (opts.skinTone || 'medium');
    let C = PROC_CACHE.get(key);
    if (!C) { // the field, mesh and attributes are pure data: build once per quality/tone and reuse
      const now = () => (globalThis.performance || Date).now(), t0 = now();
      const rig = buildProcRig(), field = buildField(rig), t1 = now();
      const surf = polygonize(field.F, LOW ? 0.0029 : 0.0022, field.bmin, field.bmax), t2 = now();
      const at = procAttributes(surf, rig, field, tone), t3 = now();
      const nd = buildNails(rig, field);
      C = { rig, surf, at, nd, timing: { field: Math.round(t1 - t0), mesh: Math.round(t2 - t1), attrs: Math.round(t3 - t2) } };
      PROC_CACHE.set(key, C);
    }
    const { rig, surf, at, nd } = C; Object.assign(timing, C.timing);
    const g = own('geos', new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(surf.P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(surf.N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(at.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(at.skI, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(at.skW, 4));
    packVec4s(THREE, g, { aBind: at.aBind, aDet: at.aDet, aPalm: at.aPalm, aMisc: at.aMisc });
    g.setIndex(new THREE.BufferAttribute(surf.I, 1));
    const ng = own('geos', new THREE.BufferGeometry());
    ng.setAttribute('position', new THREE.BufferAttribute(nd.pos, 3)); ng.setAttribute('uv', new THREE.BufferAttribute(nd.uv, 2));
    const nsi = new Uint16Array(nd.bonesIdx.length * 4), nsw = new Float32Array(nd.bonesIdx.length * 4);
    nd.bonesIdx.forEach((b, i) => { nsi[i * 4] = b; nsw[i * 4] = 1; });
    ng.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(nsi, 4)); ng.setAttribute('skinWeight', new THREE.BufferAttribute(nsw, 4));
    ng.setIndex(nd.idx); ng.computeVertexNormals();
    return { rig, g, ng, tris: surf.I.length / 3 + nd.idx.length / 3 };
  }
  function fromProc() {
    if (!proc) proc = buildProcData();
    const { rig } = proc, root = new THREE.Object3D(); root.name = 'handModel';
    const bones = [], bindArr = [];
    rig.bones.forEach((d, i) => {
      const b = new THREE.Bone(); b.name = d.name;
      const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...d.ex), new THREE.Vector3(...d.ey), new THREE.Vector3(...d.ez)).setPosition(...d.head);
      const p = new THREE.Vector3(...d.head), q = new THREE.Quaternion().setFromRotationMatrix(m);
      bindArr.push({ m, p, q });
      const local = d.parent < 0 ? m.clone() : bindArr[d.parent].m.clone().invert().multiply(m);
      local.decompose(b.position, b.quaternion, b.scale);
      (d.parent < 0 ? root : bones[d.parent]).add(b); bones.push(b);
    });
    root.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(bones);
    const mesh = new THREE.SkinnedMesh(proc.g, null); root.add(mesh); mesh.bind(sk, new THREE.Matrix4());
    const nails = new THREE.SkinnedMesh(proc.ng, nailMaterial()); root.add(nails); nails.bind(sk, new THREE.Matrix4());
    const id = (n) => bones[rig.bones.findIndex((b) => b.name === n)];
    const R = {
      forearm: id('forearmTwist'), wrist: id('wrist'), cmc: id('thumbCMC'), tmcp: id('thumbMCP'), tip: id('thumbIP'), tbase: null,
      rmeta: id('ringMeta'), pmeta: id('pinkyMeta'), f: rig.fingers.map((f) => f.bones.map((i) => bones[i])),
    };
    return { root, mesh, extra: [nails], bones, bind: (b) => bindArr[bones.indexOf(b)], R, geo: proc.g, mat: null, proc: true };
  }
  let nailMat = null;
  function nailMaterial() {
    if (nailMat) return nailMat;
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
    const bed = tone.palm.map((v, k) => Math.round(255 * (v * 0.75 + [0.25, 0.12, 0.13][k])));
    x.fillStyle = `rgb(${bed})`; x.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,255,${0.03 + Math.random() * 0.05})`; x.fillRect(Math.random() * 64, 0, 1 + Math.random() * 1.5, 128); }
    const g = x.createRadialGradient(32, 0, 2, 32, 0, 30); g.addColorStop(0, 'rgba(250,236,230,0.85)'); g.addColorStop(0.75, 'rgba(250,236,230,0.6)'); g.addColorStop(1, 'rgba(250,236,230,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 32);
    x.fillStyle = 'rgba(120,70,60,0.35)'; x.fillRect(0, 0, 64, 4);
    x.fillStyle = 'rgba(190,120,110,0.5)'; x.fillRect(0, 99, 64, 4);
    x.fillStyle = 'rgb(242,234,218)'; x.fillRect(0, 103, 64, 25);
    const t = own('texs', new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace;
    nailMat = own('mats', new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.18, ior: 1.5 }));
    return nailMat;
  }

  // ---- sleeve: worn dark canvas jacket, built in hand space around the forearm, rigid with the anchor
  let sleeveGeo = null, sleeveMat = null;
  function makeSleeve(z0, rx, ry) {
    if (!sleeveGeo) {
      const NA = LOW ? 28 : 44, prof = [];
      // 0.28 m up the forearm: shorter, its open end came into the bottom of the frame at the throw's reach and in peel
      const zEnd = 0.28, NL = LOW ? 16 : 28;
      for (let i = 0; i <= NL; i++) { const z = zEnd - (zEnd - z0) * i / NL; prof.push([z, 1, 0]); }
      // (polish) the inside of the cuff kept well inside its folds (at 0.90 the dark lining showed through as a slit)
      prof.push([z0 - 0.0018, 0.95, 0], [z0, 0.86, 1], [z0 + 0.012, 0.81, 1], [z0 + 0.05, 0.79, 1]);
      const pos = [], uv = [], col = [], idx = []; let vacc = 0;
      prof.forEach(([z, sc, inner], j) => {
        if (j) vacc += Math.hypot(z - prof[j - 1][0], (sc - prof[j - 1][1]) * rx);
        const zz = (z - z0), grow = 1 + zz * 0.9;
        for (let i = 0; i <= NA; i++) {
          const th = i / NA * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th);
          const bunch = Math.exp(-(((zz - 0.035) / 0.03) ** 2)) + 0.5 * Math.exp(-(((zz - 0.11) / 0.04) ** 2));
          const fold = inner ? 0 : 0.0026 * Math.sin(zz * 160 + 1.4 * Math.sin(th * 2 + zz * 40) + th) * (0.4 + bunch) + 0.0012 * Math.sin(th * 5 + zz * 60) + 0.0018 * Math.sin(th * 3 - zz * 30) * bunch;
          const r = 1 + fold / rx;
          pos.push(cs * rx * grow * sc * r, sn * ry * grow * sc * r - 0.003 - zz * 0.02, z);
          uv.push(i / NA * 3, vacc * 14);
          const wear = inner ? 0.12 : clamp(0.8 + fold * 90 + (j >= NL - 2 ? 0.25 : 0), 0.5, 1.3);
          col.push(wear, wear, wear);
        }
      });
      for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      // end cap deep inside the sleeve so nothing behind the wrist is ever visible through the cuff
      const cb = pos.length / 3; pos.push(0, -0.004, z0 + 0.03); uv.push(0, 0); col.push(0.05, 0.05, 0.05);
      for (let i = 0; i <= NA; i++) { const th = i / NA * Math.PI * 2; pos.push(Math.cos(th) * rx, Math.sin(th) * ry - 0.004, z0 + 0.03); uv.push(0, 0); col.push(0.05, 0.05, 0.05); }
      for (let i = 0; i < NA; i++) idx.push(cb, cb + 1 + i + 1, cb + 1 + i);
      sleeveGeo = own('geos', new THREE.BufferGeometry());
      sleeveGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sleeveGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      sleeveGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); sleeveGeo.setIndex(idx); sleeveGeo.computeVertexNormals();
      // twill weave + abrasion, painted once
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
      // (polish) painted as light detail round a pale grey, the cloth's colour in the material: painted dark, the WebGPU
      // renderer's WebGL 2 path read the canvas as linear and the sleeve came out a pale grey-beige, six times too light.
      x.fillStyle = '#c6c2ba'; x.fillRect(0, 0, 256, 256);
      for (let i = -256; i < 256; i += 3) { x.strokeStyle = `rgba(${235 + Math.random() * 20},${232 + Math.random() * 20},${225 + Math.random() * 20},0.22)`; x.lineWidth = 1.2; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke(); }
      for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '40,38,34' : '255,250,240'},${Math.random() * 0.14})`; x.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1); }
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,250,235,${Math.random() * 0.07})`; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 20, 0, 7); x.fill(); }
      const tex = own('texs', new THREE.CanvasTexture(c)); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      sleeveMat = own('mats', new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.085, 0.076, 0.062), map: tex, bumpMap: tex, bumpScale: 1.2, vertexColors: true, roughness: 0.93, sheen: 0.3, sheenRoughness: 0.8, sheenColor: new THREE.Color(0.12, 0.11, 0.095), side: THREE.DoubleSide })); // (polish) a dark cloth's sheen: at 0.6 and pale it lit the sleeve grey-white in the game
    }
    const m = new THREE.Mesh(sleeveGeo, sleeveMat); m.name = 'sleeve'; return m;
  }

  // ---- per-hand assembly + anatomical joint axes computed from the bind pose (shared by both backends)
  const hands = [0, 1].map((i) => {
    const B = models ? fromGLTF(models[i]) : fromProc();
    const s = i === 0 ? 1 : -1;
    const anchor = new THREE.Object3D(); anchor.rotation.order = 'YXZ'; anchor.name = i ? 'leftHand' : 'rightHand';
    const space = new THREE.Object3D(); space.scale.x = s; anchor.add(space); space.add(B.root); group.add(anchor);
    const P = (b) => B.bind(b).p, Q = (b) => B.bind(b).q;
    const wristP = P(B.R.wrist).clone(), midP = P(B.R.f[1][0]).clone(), idxP = P(B.R.f[0][0]).clone(), pkyP = P(B.R.f[3][0]).clone();
    const d = midP.clone().sub(wristP).normalize();
    const t = idxP.clone().sub(pkyP); t.addScaledVector(d, -t.dot(d)).normalize();
    const n = new THREE.Vector3().crossVectors(t, d).normalize(); // palm normal (out of the palm)
    // model -> hand space transform (wrist at origin, fingers -Z, palm -Y, thumb -X, metres)
    const pos = B.geo.attributes.position;
    let len = 0; for (let k = 0; k < pos.count; k++) len = Math.max(len, tmpV.fromBufferAttribute(pos, k).sub(wristP).dot(d));
    const scale = models ? 0.182 / len : 1;
    const rot = new THREE.Matrix4().makeBasis(t.clone().negate(), n.clone().negate(), d.clone().negate()).transpose();
    const rq = new THREE.Quaternion().setFromRotationMatrix(rot);
    if (models) { B.root.quaternion.copy(rq); B.root.scale.setScalar(scale); B.root.position.copy(wristP).applyQuaternion(rq).multiplyScalar(-scale); }
    // joint descriptors: rest local rotation + axes in the bone's local frame
    const toLocal = (b, w) => w.clone().applyQuaternion(Q(b).clone().invert()).normalize();
    const J = (b, dirW, flexTo, sideTo) => {
      if (!b) return null;
      const fa = new THREE.Vector3().crossVectors(dirW, flexTo).normalize(), sa = new THREE.Vector3().crossVectors(dirW, sideTo).normalize();
      return { b, rest: b.quaternion.clone(), ax: [toLocal(b, fa), toLocal(b, sa), toLocal(b, dirW)], zero: 0 };
    };
    // fingertip points (model space) for particles: furthest skinned vertex along each distal bone
    const tipPts = [];
    const skI = B.geo.attributes.skinIndex, skW = B.geo.attributes.skinWeight, boneIdx = (b) => (B.mesh.skeleton.bones.indexOf(b));
    const distal = [...B.R.f.map((c) => c[2]), B.R.tip];
    distal.forEach((b, di) => {
      const bi = boneIdx(b), j0 = P(b), dir = di === 4 ? P(b).clone().sub(P(B.R.tmcp)).normalize() : P(b).clone().sub(P(B.R.f[di][1])).normalize();
      let best = -1; const bp = j0.clone();
      for (let k = 0; k < pos.count; k++) if (skI.getX(k) === bi && skW.getX(k) > 0.6) { tmpV.fromBufferAttribute(pos, k); const a = tmpV.clone().sub(j0).dot(dir); if (a > best) { best = a; bp.copy(tmpV); } }
      tipPts.push({ b, w: bp.clone(), local: bp.clone().sub(j0).multiplyScalar(0.92).add(j0).applyMatrix4(B.bind(b).m.clone().invert()) });
    });
    // finger joints; "zero" removes the curl already baked into the bind pose so shapes mean anatomical angles
    const fingers = B.R.f.map((ch, fi) => {
      const pts = [P(ch[0]).clone(), P(ch[1]).clone(), P(ch[2]).clone(), tipPts[fi].w];
      const meta = ch[0].parent && ch[0].parent.isBone ? P(ch[0].parent) : wristP;
      let pd = pts[0].clone().sub(meta).normalize();
      return ch.map((b, k) => {
        const cd = pts[k + 1].clone().sub(pts[k]).normalize();
        const j = J(b, cd, n, t), ax = new THREE.Vector3().crossVectors(pd, n).normalize();
        j.zero = clamp(Math.atan2(new THREE.Vector3().crossVectors(pd, cd).dot(ax), pd.dot(cd)), -0.2, 0.6);
        pd = cd; return j;
      });
    });
    const tdir = (a, b) => b.clone().sub(a).normalize();
    const thumbTipP = tipPts[4].local.clone().applyMatrix4(B.bind(B.R.tip).m);
    const tD = [tdir(P(B.R.cmc), P(B.R.tmcp)), tdir(P(B.R.tmcp), P(B.R.tip)), tdir(P(B.R.tip), thumbTipP)];
    const pad = n.clone().multiplyScalar(0.7).addScaledVector(t, -0.7);
    const perp = (v, dd) => v.clone().addScaledVector(dd, -v.dot(dd)).normalize();
    const thumb = [
      J(B.R.cmc, tD[0], t.clone().negate(), n), J(B.R.tmcp, tD[1], perp(pad, tD[1]), n), J(B.R.tip, tD[2], perp(pad, tD[2]), n),
      J(B.R.tbase, tD[0], t.clone().negate(), n),
    ];
    const mdir = (b, f) => tdir(P(b), P(f));
    const wrist = J(B.R.wrist, d, n, t), forearm = J(B.R.forearm, d, n, t);
    const rmeta = J(B.R.rmeta, mdir(B.R.rmeta, B.R.f[2][0]), n, t), pmeta = J(B.R.pmeta, mdir(B.R.pmeta, B.R.f[3][0]), n, t);
    // per-vertex glow helpers for the scanned mesh: thinness from finger weights, flow distance from palm
    const palmC = wristP.clone().lerp(midP, 0.55).addScaledVector(n, 0.12 * len / 1.4);
    if (!B.proc && !B.geo.attributes.aMisc) {
      const thinW = new Map(); B.R.f.forEach((c) => c.forEach((b, k) => thinW.set(boneIdx(b), [0.4, 0.7, 1][k])));
      [B.R.cmc, B.R.tmcp, B.R.tip].forEach((b, k) => thinW.set(boneIdx(b), [0.2, 0.55, 0.95][k]));
      const ab = new Float32Array(pos.count * 4), am = new Float32Array(pos.count * 4);
      for (let k = 0; k < pos.count; k++) {
        tmpV.fromBufferAttribute(pos, k);
        let th = 0; for (let c = 0; c < 4; c++) th += (thinW.get(skI.getComponent(k, c)) || 0) * skW.getComponent(k, c);
        ab.set([tmpV.x, tmpV.y, tmpV.z, tmpV.distanceTo(palmC) * scale], k * 4); am.set([th, 0, 99, 999], k * 4);
      }
      packVec4s(THREE, B.geo, { aBind: ab, aMisc: am });
      // The scan's second and third uv sets are unused (every texture reads the first): dropped, to stay under WebGPU's
      // eight vertex buffers.
      for (const extra of ['uv1', 'uv2', 'uv3']) if (B.geo.getAttribute(extra)) B.geo.deleteAttribute(extra);
    }
    // materials: a cloned + patched skin material per hand (own glow uniforms)
    const U = uniformsFor(scale);
    const skinMat = own('mats', skinMaterial(THREE, TSL, U, !!B.proc, B.proc ? null : B.mat));
    if (!B.proc) { skinMat.color.multiply(new THREE.Color().setRGB(...tone.tint)); U.uBumpK.value = 0.6; }
    B.mesh.material = skinMat;
    // sleeve: cuff sized from the wrist cross-section, right at the cut for the scan, mid-forearm otherwise
    const z0 = models ? 0.002 : 0.04;
    let mx = 0.026, my = 0.018;
    B.root.updateMatrixWorld(true); tmpM.copy(B.root.matrix);
    for (let k = 0; k < pos.count; k++) { tmpV.fromBufferAttribute(pos, k).applyMatrix4(tmpM); if (Math.abs(tmpV.z - z0 - 0.006) < 0.006) { mx = Math.max(mx, Math.abs(tmpV.x)); my = Math.max(my, Math.abs(tmpV.y + 0.002)); } }
    const sleeve = makeSleeve(z0, mx + 0.009, my + 0.010); space.add(sleeve);
    const meshes = [B.mesh, ...(B.extra || []), sleeve];
    for (const m of meshes) m.frustumCulled = false;
    // palm glow point (local to the wrist bone)
    const palmLocal = palmC.clone().addScaledVector(n, 0.25 * len).applyMatrix4(B.bind(B.R.wrist).m.clone().invert());
    // particles
    // sparks: additive camera-facing quads (WebGPU points are 1 px), in the hands group = camera space
    const NP = LOW ? 48 : 112;
    const pts = new THREE.InstancedMesh(sparkGeo(), sparkMaterial(), NP); pts.frustumCulled = false; group.add(pts); meshes.push(pts);
    for (let k = 0; k < NP; k++) { pts.setMatrixAt(k, tmpM.makeScale(0, 0, 0)); pts.setColorAt(k, new THREE.Color(0, 0, 0)); }
    return {
      i, s, B, anchor, space, meshes, U, fingers, thumb, wrist, forearm, rmeta, pmeta, tipPts, palmLocal, pts, NP,
      lastG: 0, pp: new Float32Array(NP * 3), pv: new Float32Array(NP * 3), plife: new Float32Array(NP), pmax: new Float32Array(NP), spawnAcc: 0,
      live: new Float32Array(NCH), tgt: new Float32Array(NCH), pos: new Float32Array(NCH), vel: new Float32Array(NCH), prim: new Float32Array(NCH),
      phase: Math.random() * 10, rnd: Array.from({ length: 12 }, () => Math.random() * 100),
    };
  });
  function sparkGeo() { return sparkG || (sparkG = own('geos', new THREE.PlaneGeometry(1, 1))); }
  function sparkMaterial() {
    if (sparkMat) return sparkMat;
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    const t = own('texs', new THREE.CanvasTexture(c));
    sparkMat = own('mats', new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    return sparkMat;
  }

  // ======================================================================= animation
  const st = { time: 0, hold: 0, walk: 0, air: 0, fling: 0, step: 0, stepN: 0, cam: 0, camV: 0, camY: 0, camYV: 0, camZ: 0, camZV: 0, knife: 0, debug: null, debugArg: null };
  const slots = [{ act: null, name: '', t: 0, xf: 1, from: [new Float32Array(NCH), new Float32Array(NCH)], peak: null, fired: true },
    { act: null, name: '', t: 0, xf: 1, from: [new Float32Array(NCH), new Float32Array(NCH)] }];
  const hp = new THREE.Vector3(0, -0.18, -1.7);
  const keysFor = (act, h) => (h.i && act.L !== 'R' ? act.L : act.R);
  const armOf = (name, h) => ARMS[name + (h.i ? 'L' : '')] || ARMS[name];

  function keyValue(k, c, live, h) {
    if (c < 9) { let v = live[c]; if (k.A) v += (armOf(k.A, h)[c] - v) * (k.aw ?? 1); return v + (k.d ? k.d[c] : 0); }
    if (c < 31) return (k.S ? live[c] + (SH[k.S][c - 9] - live[c]) * (k.sw ?? 1) : live[c]) + (k.ds ? k.ds[c - 9] : 0);
    if (c === GLOW) return live[c] + (k.g || 0);
    if (c === TREM) return Math.max(live[c] * (k.trk ?? 1), k.tr || 0);
    return Math.max(live[c], k.te || 0);
  }
  function sampleAction(act, t, h, live, out) {
    const keys = keysFor(act, h), fd = act.fd || 0.02, lag = h.i ? (act.lagL || 0) : 0;
    for (let c = 0; c < NCH; c++) {
      let tc = t - lag;
      if (c >= FI && c < GLOW) tc -= fd * (act.rev ? 3 - ((c - FI) >> 2) : ((c - FI) >> 2)); else if (c >= TF && c < FI) tc += fd * 0.5;
      tc = clamp(tc, 0, act.dur);
      let k = 0; while (k < keys.length - 2 && keys[k + 1].t <= tc) k++;
      const a = keys[k], b = keys[k + 1], u = clamp((tc - a.t) / Math.max(1e-4, b.t - a.t), 0, 1);
      const va = keyValue(a, c, live, h), vb = keyValue(b, c, live, h);
      if (act.smooth) { // monotone cubic through the keys (the knife's): passing keys keep their speed, repeated ones hold
        const p = keys[k - 1], n = keys[k + 2];
        out[c] = mono(p ? p.t : a.t - 1, p ? keyValue(p, c, live, h) : va, a.t, va, b.t, vb, n ? n.t : b.t + 1, n ? keyValue(n, c, live, h) : vb, tc);
      } else out[c] = va + (vb - va) * ease(u, b.e);
    }
  }
  // a camera track [[t, v, (v2)]]: eased per segment, or (smooth) a monotone cubic through its points; `i` picks the value
  function track(K, t, smooth, i = 1) {
    let k = 0; while (k < K.length - 2 && K[k + 1][0] <= t) k++;
    if (smooth) { const p = K[k - 1], n = K[k + 2], a = K[k], b = K[k + 1]; return mono(p ? p[0] : a[0] - 1, p ? p[i] : a[i], a[0], a[i], b[0], b[i], n ? n[0] : b[0] + 1, n ? n[i] : b[i], t); }
    const u = clamp((t - K[k][0]) / (K[k + 1][0] - K[k][0]), 0, 1); return K[k][i] + (K[k + 1][i] - K[k][i]) * ease(u, 'io');
  }
  function camAt(act, t) { return act && act.cam ? track(act.cam, t) : 0; }
  // the pitch offset that looks from the camera (where it is now) straight at the knife where it lay
  let lookCtx = {};
  function lookDown() {
    const cp = kV[4].setFromMatrixPosition(group.matrixWorld), L = kn.look;
    kE.setFromQuaternion(group.quaternion, 'YXZ');
    const want = Math.atan2(L.y - cp.y, Math.hypot(L.x - cp.x, L.z - cp.z));
    // the host's own pitch (without this offset) when it says, else the camera's less what was applied to it
    const act = slots[0].act || (st.debug && Array.isArray(DEBUG[st.debug]) ? ACTIONS[DEBUG[st.debug][0]] : null);
    return clamp(want + ((act && act.lookBias) || 0) - basePitch(), -1.35, 0.4);
  }
  // the host's own pitch (without the hands' offset) when it says, else the camera's less what was applied to it
  function basePitch() {
    if (typeof lookCtx.pitch === 'number') return lookCtx.pitch;
    kE.setFromQuaternion(group.quaternion, 'YXZ'); return kE.x - api.cameraPitchOffset;
  }

  function buildLive(h, ctx, frozen) {
    const L = h.live, right = h.i === 0, tm = st.time, hw = st.hold;
    const A = armOf('rest', h), H = armOf('hold', h);
    // holding: the right hand reaches toward the held portal, palm to it, fingers spread and curled by its pull;
    // the left hand stays below the frame
    const hk = right ? sstep(0, 1, hw) : hw;
    for (let c = 0; c < 9; c++) L[c] = A[c] + (H[c] - A[c]) * hk;
    const base = SH.relaxed, hs = right ? SH.grip : SH.loose, sk = right ? hk : hw * 0.5;
    for (let c = 0; c < 22; c++) L[9 + c] = base[c] + (hs[c] - base[c]) * sk;
    L[GLOW] = right ? hk * 0.55 : 0; L[TREM] = right ? hk * 0.4 : 0; L[TENS] = right ? hk * 0.55 : 0;
    if (right && hw > 0.01) { // aim the palm at the held portal
      L[RY] += Math.atan2(-hp.x, -hp.z) * 0.6 * hk; L[RX] += Math.atan2(hp.y + 0.15, -hp.z) * 0.6 * hk;
    }
    // carrying the knife: the right hand low at the right, the blade forward and down into the corner of the view
    const kc = right && kn ? sstep(0, 1, st.knife) * (1 - hk) : 0;
    if (kc > 0) {
      const KC = ARMS.kCarry, KS = SH.knife;
      for (let c = 0; c < 9; c++) L[c] += (KC[c] - L[c]) * kc;
      for (let c = 0; c < 22; c++) L[9 + c] += (KS[c] - L[9 + c]) * kc;
    }
    if (frozen === 'walk') { L[PY] -= 0.008; L[PX] += 0.004 * h.s; L[RZ] += 0.03; return; }
    if (frozen) return;
    // air: arms lift a touch and fingers open for balance
    for (let c = 0; c < 22; c++) L[9 + c] += (SH.open[c] - L[9 + c]) * st.air * 0.35 * (1 - kc);
    L[PY] += st.air * 0.03; L[RX] += st.air * 0.1;
    // walking bob, sway and arm swing; flinging fast pushes the hands up and back
    const w = st.walk, ph = st.step;
    L[PY] += (-0.010 * Math.abs(Math.sin(ph)) + 0.005) * w; L[PX] += 0.005 * Math.sin(ph) * w * h.s;
    L[PZ] += 0.012 * Math.sin(ph + (h.i ? Math.PI : 0)) * w; L[RX] += 0.025 * Math.sin(2 * ph) * w; L[RZ] += 0.03 * Math.sin(ph) * w;
    L[PY] += 0.03 * st.fling; L[PZ] += 0.03 * st.fling; L[RX] += 0.25 * st.fling;
    // the knife's weight swings a little in the wrist with each step
    if (kc > 0) { L[WD] += 0.05 * Math.sin(ph) * w * kc; L[WF] += 0.035 * Math.sin(2 * ph + 0.7) * w * kc; L[RY] += 0.02 * Math.sin(ph + 0.4) * w * kc; L[PZ] += 0.006 * Math.sin(ph) * w * kc; }
    // breathing and drift: never perfectly still
    const r = h.rnd, br = Math.sin(tm * 1.38 + r[0]);
    L[PY] += 0.0025 * br; L[RX] += 0.012 * Math.sin(tm * 1.38 + r[0] + 0.6); L[PX] += 0.0015 * Math.sin(tm * 0.31 + r[1]) * h.s;
    L[RZ] += 0.02 * Math.sin(tm * 0.23 + r[2]);
    for (let f = 0; f < 4; f++) {
      const pull = right ? 1 + 1.6 * hw : 1; // fingers drift more while feeling the portal's pull
      const dr = (0.035 * Math.sin(tm * (0.5 + f * 0.13) + r[3 + f]) + 0.02 * Math.sin(tm * (1.3 + f * 0.21) + r[7 + (f & 3)])) * pull;
      L[FI + f * 4 + 1] += 0.025 * (pull - 1) * Math.sin(tm * (0.7 + f * 0.17) + r[f]);
      const dk = dr * (1 - 0.85 * kc); // a hand round the knife's grip hardly drifts
      L[FI + f * 4] += dk; L[FI + f * 4 + 2] += dk * 0.8; L[FI + f * 4 + 3] += dk * 0.5;
    }
    L[TM] += 0.03 * Math.sin(tm * 0.7 + r[11]); L[WF] += 0.02 * Math.sin(tm * 0.4 + r[5]);
  }

  // primary slot cross-fades from the pose it interrupted; the additive slot cross-fades its offset
  function evalSlot(slot, h, live, out, add) {
    const F = slot.from[h.i];
    if (!slot.act) { out.set(live); return; }
    sampleAction(slot.act, slot.t, h, live, out);
    if (slot.xf < 1) {
      const u = ease(slot.xf, 'io');
      for (let c = 0; c < NCH; c++) out[c] = add ? live[c] + F[c] + (out[c] - live[c] - F[c]) * u : F[c] + (out[c] - F[c]) * u;
    }
  }

  function trigger(name, o = {}) {
    let act = ACTIONS[name]; if (!act) return;
    if (name === 'discover') { if (o.timeline) act = buildDiscover(o.timeline); api.discoverBeats = act.beats; }
    if (name === 'marvel' && o.holding) act = ACTIONS.marvelHold;
    if (act.knife) { // the knife's: picking it up puts it back on the floor first; looking it over puts it in the hand
      if (!kn) return;
      if (act.knife === 'pickup' || act.knife === 'all') { kn.held = false; kn.stowed = false; if (!knifeInReach()) knifeAhead(); stepFor(); chooseGrabWrist(); pickupArms(); }
      else { kn.held = true; kn.stowed = false; } // looking it over or putting it away: in the hand (from below the frame if it was not)
    }
    const slot = act.add ? slots[1] : slots[0];
    if (slot === slots[0] && slot.peak && !slot.fired) { slot.fired = true; try { slot.peak(); } catch (e) { /* host callback */ } }
    for (const h of hands) { const F = slot.from[h.i]; if (act.add) { for (let c = 0; c < NCH; c++) F[c] = slot.act ? h.tgt[c] - h.prim[c] : 0; } else F.set(h.prim); }
    // (cast timing) `snapIn`: starting from rest (nothing playing), no cross-fade: its first key is the live pose already,
    // and the fade's slow start held the first frames of motion back (the hand trailed the portal)
    const idle = !slot.act;
    slot.act = act; slot.name = name; slot.t = 0; slot.xf = act.snapIn && idle ? 1 : 0;
    if (!act.add) { slot.peak = act.peak !== undefined && typeof o.onPeak === 'function' ? o.onPeak : null; slot.fired = !slot.peak; }
  }

  const tmpArr = new Float32Array(NCH);
  function applyPose(h, P, dt) {
    const s = h.s, tm = st.time, tr = P[TREM], r = h.rnd;
    const n1 = Math.sin(tm * 31 + r[0]) * Math.sin(tm * 7.3 + r[1]), n2 = Math.sin(tm * 27 + r[2]) * Math.sin(tm * 5.1 + r[3]);
    h.anchor.position.set((P[PX] + tr * 0.0009 * n1) * s, P[PY] + tr * 0.0009 * n2, P[PZ]);
    h.anchor.rotation.set(P[RX] + tr * 0.004 * n2, P[RY] * s, P[RZ] * s);
    const set = setJ;
    set(h.forearm, 0, 0, P[WP] * 0.45);
    set(h.wrist, P[WF] + tr * 0.012 * n1, P[WD], P[WP] * 0.55);
    set(h.rmeta, P[CUP] * 0.35, 0, 0); set(h.pmeta, P[CUP] * 0.7, 0, 0);
    const T = h.thumb;
    set(T[3], P[TF] * 0.3, P[TA] * 0.3, 0);
    set(T[0], P[TF] * 0.7, P[TA] * 0.7, P[TR]);
    set(T[1], P[TM] + tr * 0.02 * n2, 0, 0); set(T[2], P[TI], 0, 0);
    for (let f = 0; f < 4; f++) {
      const c = FI + f * 4, j = h.fingers[f], tw = tr * 0.025 * Math.sin(tm * (29 + f * 3.7) + r[f]);
      set(j[0], P[c] + tw, P[c + 1], 0); set(j[1], P[c + 2] + tw * 0.8, 0, 0); set(j[2], P[c + 3] + tw * 0.5, 0, 0);
    }
    // shader uniforms: glow colour (A right, B left), tendons tighten with extension and tension
    const U = h.U, g = Math.max(0, P[GLOW]);
    h.rawG = g; // a faint glow pulses like a heartbeat under the skin; a strong one burns steadily
    U.uGlow.value = g < 0.6 ? g * (1 + 0.6 * Math.sin(tm * 8.5) * (1 - g / 0.6)) : g; U.uFlow.value = tm;
    // (cast timing, 3 Dec) the colour of the portal being worked (ctx.portal: 0 orange, 1 blue), on both hands, sparks too
    // (the user: "when he casts and holds a blue portal the particles on his hand are orange"); none named, the right
    // orange and the left blue; the lure's embers orange on both. Eased over a few frames, so a change never pops.
    // (4 Dec) Finding the power, the fists before the burst glow warm on both hands: a low blue glow in the shadows of the
    // curled fingers read as dark purple patches, like bruises. The two colours part at the burst, bright enough to read as light.
    const A0 = slots[0].act, warm = A0 && (A0.embers || (slots[0].name === 'discover' && A0.timeline && slots[0].t < A0.timeline.burst));
    const gw = warm ? colA : st.portal === 0 ? colA : st.portal === 1 ? colB : h.i ? colB : colA;
    if (!h.gcSet || !(dt > 0)) { U.uGlowCol.value.copy(gw); h.gcSet = 1; } else U.uGlowCol.value.lerp(gw, 1 - Math.exp(-dt * 14));
    const te = Math.max(0, P[TENS]);
    const tf = (f) => clamp(te * 0.9 + Math.max(0, 0.45 - P[FI + f * 4]) * 1.2, 0, 1.3);
    U.uTend.value.set(tf(0), tf(1), tf(2), tf(3));
  }

  const sparkC = new THREE.Color();
  // (polish) Embers and sparks burn at about 1600 K: the orange portal colour (#ff4a0a, nearly pure red in linear light)
  // made them flat red dots. Pulled toward a blackbody orange, their clipped cores read pale yellow, their edges orange.
  const EMBER = new THREE.Color(1.0, 0.42, 0.1), sparkTint = new THREE.Color();
  // the embers' rate and starting distance now, from the playing sequence's `embers` track
  function embersNow() {
    const act = slots[0].act, E = act && act.embers; if (!E) return [0, 0.6];
    const t = slots[0].t; if (t <= E[0][0]) return [E[0][1], E[0][2]];
    for (let i = 1; i < E.length; i++) if (t < E[i][0]) { const u = (t - E[i - 1][0]) / (E[i][0] - E[i - 1][0]); return [E[i - 1][1] + (E[i][1] - E[i - 1][1]) * u, E[i - 1][2] + (E[i][2] - E[i - 1][2]) * u]; }
    return [E[E.length - 1][1], E[E.length - 1][2]];
  }
  const tipNow = (h, ti, out) => out.copy(h.tipPts[ti].local).applyMatrix4(h.tipPts[ti].b.matrixWorld).applyMatrix4(groupInv);
  function updateParticles(h, dt) {
    const g = h.rawG || 0, A = h.pp, V = h.pv, col0 = h.U.uGlowCol.value, im = h.pts;
    if (!h.pmode) { h.pmode = new Uint8Array(h.NP); h.ptip = new Uint8Array(h.NP); h.poff = new Float32Array(h.NP * 3); h.inAcc = 0; }
    const M = h.pmode, O = h.poff;
    sparkTint.copy(col0); if (col0.r > col0.b) sparkTint.lerp(EMBER, 0.7);
    // embers coming in: born out in front of and below the hands, drifting, then drawn to a fingertip or the palm,
    // where they cling to the skin and crawl a little before they go out
    const [rate, far] = embersNow();
    h.inAcc = Math.min(12, h.inAcc + rate * dt * (h.i ? 0.7 : 1));
    // a steady stream while glowing, plus a burst when the glow flares (the discover moment)
    const rise = dt > 0 ? Math.max(0, g - h.lastG) / dt : 0; h.lastG = g;
    h.spawnAcc = Math.min(12, h.spawnAcc + Math.max(0, g - 0.3) * 50 * dt + rise * 6 * dt);
    const fast = 1 + Math.min(2.5, rise * 0.4);
    let any = false;
    for (let k = 0; k < h.NP; k++) {
      if (h.plife[k] <= 0 && h.inAcc >= 1) {
        h.inAcc -= 1; const ti = (Math.random() * 5) | 0; h.ptip[k] = ti; M[k] = 1;
        tipNow(h, ti, tmpV);
        const ang = Math.random() * Math.PI * 2, r = far * (0.6 + Math.random() * 0.6);
        A[k * 3] = tmpV.x + Math.cos(ang) * r * 0.6; A[k * 3 + 1] = tmpV.y - r * (0.35 + Math.random() * 0.4); A[k * 3 + 2] = tmpV.z - r * (0.5 + Math.random() * 0.5);
        V[k * 3] = (Math.random() - 0.5) * 0.1; V[k * 3 + 1] = 0.05 + Math.random() * 0.08; V[k * 3 + 2] = (Math.random() - 0.5) * 0.1;
        O[k * 3] = (Math.random() - 0.5) * 0.02; O[k * 3 + 1] = (Math.random() - 0.5) * 0.02; O[k * 3 + 2] = (Math.random() - 0.5) * 0.02;
        h.plife[k] = h.pmax[k] = 4.5 + Math.random() * 2.5;
      } else if (h.plife[k] <= 0 && h.spawnAcc >= 1) {
        h.spawnAcc -= 1; const tp = h.tipPts[(Math.random() * 5) | 0]; M[k] = 0;
        tmpV.copy(tp.local).applyMatrix4(tp.b.matrixWorld).applyMatrix4(groupInv);
        A[k * 3] = tmpV.x; A[k * 3 + 1] = tmpV.y; A[k * 3 + 2] = tmpV.z;
        V[k * 3] = (Math.random() - 0.5) * 0.04 * fast; V[k * 3 + 1] = (0.03 + Math.random() * 0.05) * fast; V[k * 3 + 2] = (Math.random() - 0.5) * 0.04 * fast;
        h.plife[k] = h.pmax[k] = 0.5 + Math.random() * 0.7;
      }
      if (h.plife[k] > 0) {
        any = true; h.plife[k] -= dt;
        let a = Math.max(0, h.plife[k] / h.pmax[k]), f, sz;
        if (M[k] === 1) { // drifting in, then drawn home
          const age = h.pmax[k] - h.plife[k];
          tipNow(h, h.ptip[k], tmpV); tmpV.x += O[k * 3]; tmpV.y += O[k * 3 + 1]; tmpV.z += O[k * 3 + 2];
          const dx = tmpV.x - A[k * 3], dy = tmpV.y - A[k * 3 + 1], dz = tmpV.z - A[k * 3 + 2], d = Math.hypot(dx, dy, dz) + 1e-5;
          const pull = Math.min(1, age / 1.6) * 3.2;
          V[k * 3] += (dx / d * pull - V[k * 3] * 1.4) * dt + Math.sin(st.time * 3 + k) * 0.05 * dt;
          V[k * 3 + 1] += (dy / d * pull - V[k * 3 + 1] * 1.4) * dt;
          V[k * 3 + 2] += (dz / d * pull - V[k * 3 + 2] * 1.4) * dt + Math.cos(st.time * 2.6 + k) * 0.05 * dt;
          A[k * 3] += V[k * 3] * dt; A[k * 3 + 1] += V[k * 3 + 1] * dt; A[k * 3 + 2] += V[k * 3 + 2] * dt;
          if (d < 0.012) { M[k] = 2; h.plife[k] = h.pmax[k] = 1.2 + Math.random() * 2.2; a = 1; }
          f = Math.min(1, age / 0.5) * (0.55 + 0.45 * Math.sin(st.time * 9 + k * 1.7)); sz = 0.0045 + 0.0025 * Math.min(1, age / 0.5);
        } else if (M[k] === 2) { // on the skin: it crawls a little, flickers and goes out
          O[k * 3] += Math.sin(st.time * 2.1 + k) * 0.004 * dt; O[k * 3 + 1] += 0.003 * dt; O[k * 3 + 2] += Math.cos(st.time * 1.7 + k) * 0.004 * dt;
          tipNow(h, h.ptip[k], tmpV);
          A[k * 3] = tmpV.x + O[k * 3]; A[k * 3 + 1] = tmpV.y + O[k * 3 + 1]; A[k * 3 + 2] = tmpV.z + O[k * 3 + 2];
          f = a * (0.6 + 0.4 * Math.sin(st.time * 23 + k * 2.3)); sz = 0.003 + 0.0025 * a;
        } else {
          f = a * a * (0.6 + 0.4 * Math.sin(st.time * 40 + k));
          A[k * 3] += V[k * 3] * dt; A[k * 3 + 1] += V[k * 3 + 1] * dt; A[k * 3 + 2] += V[k * 3 + 2] * dt;
          V[k * 3] *= 0.97; V[k * 3 + 2] *= 0.97; V[k * 3 + 1] += 0.01 * dt;
          sz = 0.004 + 0.004 * a;
        }
        im.setMatrixAt(k, tmpM.makeScale(sz, sz, sz).setPosition(A[k * 3], A[k * 3 + 1], A[k * 3 + 2]));
        im.setColorAt(k, sparkC.copy(sparkTint).multiplyScalar(f * 2.5));
      } else if (h.pmax[k] > 0) { h.pmax[k] = 0; any = true; im.setMatrixAt(k, tmpM.makeScale(0, 0, 0)); }
    }
    if (any) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  }

  // ======================================================================= the found knife (knife.js)
  // The knife is the hands' own. While it lies on the floor it is in `api.knife.object`, which the host adds to the scene
  // and places (api.knife.place); in the hand it moves into this group onto the right wrist, in a grip frame: the floor
  // grip (the half-closed fingers round it as it lay) easing into the carry grip (a hammer grip) as he stands up.
  // A grip frame is where knife space sits in hand space with the wrist straight: c, its origin (the middle of the grip);
  // th, how far the grip slants across the palm (from the heel of the little finger up to the index's base). The flats
  // lie in the palm's plane, the edge toward the knuckles.
  // (knife worker, ceremonial knife) re-fitted to its oval handle, 21 mm across the flats and 26 mm spine to edge
  const KGRIP = { carry: { c: [-0.018, -0.035, -0.061], th: 0.7 }, floor: { c: [-0.018, -0.066, -0.101], th: 0.287 } }; // (round 4) floor: raised off the palm
  // The left hand's holds, for the mirrored solve (see leftArms): fingertips planted on the floor (the floor's frame:
  // c its origin under the fingertips, tilt the heel of the hand raised off it), and supporting the blade (the spine
  // across the fingers' palm side at `at` along the blade, the edge up away from the palm, the tip toward the thumb).
  // (round 4) where the carry and the look sit (camera space), which way the blade points, how far it turns over at the
  // wrist to show the other face (radians of pronation), and which way the grip frame's +X flat must face for the palm to
  // face the eye (+1: toward it; checked on the bench, knifeseq/r4)
  const KPOSE = { carry: [0.13, -0.2, -0.37], carryBlade: [0.1, 0.8, -0.6], inspect: [0.06, -0.09, -0.33], inspectBlade: [0.15, 0.75, -0.65], turn: 2.9 };
  let KPALM = 1;
  const KLEFT = { plant: { c: [0.0, -0.05, -0.15], tilt: 0.28, wrist: [-0.85, 0.1, 0.0] }, sup: { c: [0.0, -0.022, -0.105], at: 0.13, roll: -0.75 } };
  const SX = new THREE.Matrix4().makeScale(-1, 1, 1), mirror = (M, out) => out.copy(SX).multiply(M).multiply(SX);
  const kM = [0, 1, 2, 3, 4, 5, 6].map(() => new THREE.Matrix4()), kV = [0, 1, 2, 3, 4].map(() => new THREE.Vector3());
  const kQ = new THREE.Quaternion(), kQ2 = new THREE.Quaternion(), kE = new THREE.Euler(0, 0, 0, 'YXZ'), elbowV = new THREE.Vector3();
  const bP = [new THREE.Vector3(), new THREE.Vector3()], bQ = [new THREE.Quaternion(), new THREE.Quaternion()], bS = [new THREE.Vector3(), new THREE.Vector3()];
  const R0 = hands[0];
  const kn = opts.knife ? buildKnife(opts.knife) : null;
  function setJ(j, a0, a1, a2) {
    if (!j) return; const q = j.b.quaternion.copy(j.rest);
    a0 -= j.zero; if (a0) q.multiply(tmpQ.setFromAxisAngle(j.ax[0], a0));
    if (a1) q.multiply(tmpQ.setFromAxisAngle(j.ax[1], a1));
    if (a2) q.multiply(tmpQ.setFromAxisAngle(j.ax[2], a2));
  }
  function buildKnife(gltf) {
    let K;
    // opts.knifeFactory builds another knife with createKnife's result shape (knifeStyle.ts: the ceremonial restyle)
    try { K = (opts.knifeFactory || createKnife)(THREE, gltf, TSL, opts.knifeOptions || {}); } catch (e) { console.warn('hands: knife not built', e); if (typeof window !== 'undefined') window.__knifeStatus = `the knife couldn't be built: ${e && e.message || e}`; return null; }
    own('geos', K.geometry); own('mats', K.material);
    const world = new THREE.Group(); world.name = 'knife';
    K.object.matrixAutoUpdate = false; world.add(K.object);
    // a soft contact shadow where it lies (it casts no shadow-map shadow, see knife.js)
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
    x.translate(64, 32); x.scale(1, 0.5);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 62); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.4, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 62, 0, 7); x.fill();
    const tex = own('texs', new THREE.CanvasTexture(c));
    const sm = own('mats', new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    const sg = own('geos', new THREE.PlaneGeometry(1, 1)); sg.rotateX(-Math.PI / 2);
    const shadow = new THREE.Mesh(sg, sm); shadow.name = 'knifeShadow'; shadow.renderOrder = 1; shadow.visible = false; world.add(shadow);
    return {
      K, world, obj: K.object, mesh: K.mesh, shadow, floor: new THREE.Matrix4(), floorPos: new THREE.Vector3(0, 0, -0.8), yaw: -0.25, restY: 0.02, held: false,
      Gc: new THREE.Matrix4(), Gf: new THREE.Matrix4(), pc: new THREE.Vector3(), qc: new THREE.Quaternion(), sc: new THREE.Vector3(),
      pf: new THREE.Vector3(), qf: new THREE.Quaternion(), sf: new THREE.Vector3(), grabW: [0, 0, 0], look: new THREE.Vector3(),
    };
  }
  // knife space -> hand space for a grip frame
  function gripHand(g, out) {
    const c = Math.cos(g.th), s = Math.sin(g.th);
    out.makeBasis(kV[0].set(0, -1, 0), kV[1].set(-c, 0, -s), kV[2].set(s, 0, -c)).setPosition(g.c[0], g.c[1], g.c[2]);
    if (g.roll) out.multiply(kM[6].makeRotationY(g.roll));
    return out;
  }
  // the right wrist bone in its anchor's space, the wrist at (flex, deviation, pronation)
  function wristRel(h, wf, wd, wp, out) {
    const fq = h.forearm ? kQ.copy(h.forearm.b.quaternion) : null, wq = kQ2.copy(h.wrist.b.quaternion);
    if (h.forearm) setJ(h.forearm, 0, 0, wp * 0.45);
    setJ(h.wrist, wf, wd, wp * 0.55);
    h.anchor.updateMatrixWorld(true);
    out.copy(h.anchor.matrixWorld).invert().multiply(h.wrist.b.matrixWorld);
    if (fq) h.forearm.b.quaternion.copy(fq);
    h.wrist.b.quaternion.copy(wq); h.anchor.updateMatrixWorld(true);
    return out;
  }
  // a knife pose from where its grip is, which way the blade points and which way the palm-side flat faces
  function knifeAt(pos, blade, flat, out) {
    const y = kV[0].set(...blade).normalize(), x = kV[1].set(...flat); x.addScaledVector(y, -x.dot(y)).normalize();
    return out.makeBasis(x, y, kV[2].crossVectors(x, y)).setPosition(pos[0], pos[1], pos[2]);
  }
  // The right arm's placement (an ARMS entry) that puts the knife at K (knife space -> the frame K is in) in grip G (knife
  // space -> wrist bone), with the wrist at (wf, wd, wp); `dir` gets the forearm's direction toward the elbow in that frame.
  function armFor(K, G, wf, wd, wp, prev, dir) {
    wristRel(R0, wf, wd, wp, kM[0]).invert();
    kM[2].copy(K).multiply(kM[1].copy(G).invert()).multiply(kM[0]);
    kM[2].decompose(kV[0], kQ, kV[1]);
    if (dir) dir.set(0, 0, 1).applyQuaternion(kQ);
    kE.setFromQuaternion(kQ, 'YXZ');
    const out = [kV[0].x, kV[0].y, kV[0].z, kE.x, kE.y, kE.z, wf, wd, wp];
    if (prev) for (let c = 3; c < 6; c++) out[c] = prev[c] + Math.atan2(Math.sin(out[c] - prev[c]), Math.cos(out[c] - prev[c]));
    return out;
  }
  // The same, choosing the wrist (within easy reach of its range) that best points the forearm toward the elbow.
  const WF_C = [-0.7, -0.45, -0.2, 0, 0.2, 0.45, 0.7], WD_C = [-0.5, -0.25, 0, 0.25, 0.5], WP_C = [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2];
  function bestArm(K, G, elbow, prev) {
    let best = null, bs = -1e9;
    for (const wf of WF_C) for (const wd of WD_C) for (const wp of WP_C) {
      const a = armFor(K, G, wf, wd, wp, prev, kV[3]);
      const sc = kV[3].dot(elbow) - 0.12 * (Math.abs(wf) + Math.abs(wd) + 0.5 * Math.abs(wp));
      if (sc > bs) { bs = sc; best = a; best.fit = +kV[3].dot(elbow).toFixed(2); }
    }
    return best;
  }
  const qDist = (a, b) => { kE.set(a[3], a[4], a[5], 'YXZ'); kQ.setFromEuler(kE); kE.set(b[3], b[4], b[5], 'YXZ'); kQ2.setFromEuler(kE); return kQ.angleTo(kQ2); };
  // A placement found by search: the knife's grip at `pos`, its blade near `blade` (within a small cone) and rolled about
  // its length however suits the arm best, unless `flat` asks which way the palm-side flat must face (at least `flatMin`
  // along it). Scored on how well the forearm points toward `elbow` (camera space), how little the wrist is bent, and
  // (`prev`) how near it stays to another placement.
  let wristTable = null;
  function solveArm(pos, blade, elbow, o = {}) {
    if (!wristTable) {
      wristTable = [];
      for (const wf of WF_C) for (const wd of WD_C) for (const wp of WP_C) wristTable.push({ w: [wf, wd, wp], inv: wristRel(R0, wf, wd, wp, new THREE.Matrix4()).invert(), cost: 0.1 * (Math.abs(wf) + Math.abs(wd) + 0.4 * Math.abs(wp)) });
    }
    // o.edge: which way the edge must face instead (the flat is then blade x edge)
    const b0 = new THREE.Vector3(...blade).normalize(), el = new THREE.Vector3(...elbow).normalize();
    const fw = o.flat ? new THREE.Vector3(...o.flat).normalize() : o.edge ? new THREE.Vector3().crossVectors(b0, new THREE.Vector3(...o.edge)).normalize() : null;
    const t1 = new THREE.Vector3().crossVectors(b0, Math.abs(b0.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize(), t2 = new THREE.Vector3().crossVectors(b0, t1);
    const Gi = (o.G || kn.Gc).clone().invert(), K = new THREE.Matrix4(), A = new THREE.Matrix4(), bd = new THREE.Vector3(), fl = new THREE.Vector3(), fd = new THREE.Vector3();
    const cone = o.cone ?? 0.2, prevQ = o.prev ? new THREE.Quaternion().setFromEuler(new THREE.Euler(o.prev[3], o.prev[4], o.prev[5], 'YXZ')) : null;
    let best = null, bs = -1e9;
    for (const [c1, c2] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      bd.copy(b0).addScaledVector(t1, c1 * cone).addScaledVector(t2, c2 * cone).normalize();
      for (let r = 0; r < 24; r++) {
        const ang = r / 24 * Math.PI * 2;
        fl.copy(t1).multiplyScalar(Math.cos(ang)).addScaledVector(t2, Math.sin(ang));
        fl.addScaledVector(bd, -fl.dot(bd)).normalize();
        let pen = 0.5 * (1 - bd.dot(b0));
        if (fw) pen += 2 * Math.max(0, (o.flatMin ?? 0.85) - fl.dot(fw));
        if (pen > 0.6) continue;
        knifeAt([pos[0], pos[1], pos[2]], [bd.x, bd.y, bd.z], [fl.x, fl.y, fl.z], K);
        K.multiply(Gi);
        for (const W of wristTable) {
          A.multiplyMatrices(K, W.inv);
          fd.set(A.elements[8], A.elements[9], A.elements[10]).normalize();
          let sc = fd.dot(el) - W.cost - pen;
          if (prevQ) { kQ.setFromRotationMatrix(A); sc -= 0.25 * kQ.angleTo(prevQ); }
          if (sc > bs) { bs = sc; best = { fl: fl.clone(), bd: bd.clone(), W: W.w, fit: fd.dot(el) }; }
        }
      }
    }
    const out = armFor(knifeAt(pos, [best.bd.x, best.bd.y, best.bd.z], [best.fl.x, best.fl.y, best.fl.z], kM[3]), o.G || kn.Gc, best.W[0], best.W[1], best.W[2], o.prev);
    out.fit = +best.fit.toFixed(2);
    return out;
  }
  // A placement turned about its own forearm (the anchor's +Z, toward the elbow) by `th`: positive pronates the right hand
  // (the palm turning away from the eye). With the anchor's YXZ euler that is its last angle alone, so the turn between two
  // such keys interpolates exactly as a turn at the wrist, the forearm's line and the wrist's place kept. `d` adds to it.
  function twist(a, th, d) { const o = a.slice(); o[5] += th; if (d) for (let c = 0; c < d.length; c++) o[c] += d[c]; return o; }
  // between two placements: positions and wrist lerped, the forearm's turn slerped (its euler kept near a's)
  function mixArm(a, b, u) {
    kE.set(a[3], a[4], a[5], 'YXZ'); kQ.setFromEuler(kE); kE.set(b[3], b[4], b[5], 'YXZ'); kQ2.setFromEuler(kE); kQ.slerp(kQ2, u); kE.setFromQuaternion(kQ, 'YXZ');
    const o = a.slice(), e = [kE.x, kE.y, kE.z];
    for (let c = 0; c < 9; c++) o[c] = c >= 3 && c < 6 ? a[c] + Math.atan2(Math.sin(e[c - 3] - a[c]), Math.cos(e[c - 3] - a[c])) : a[c] + (b[c] - a[c]) * u;
    return o;
  }
  // Placements solved once: carrying; rising with it; each beat of looking it over (A one face, S the spine toward the eye,
  // B the other face, E the edge tipped up to the light, P the pommel's carved head); and putting it away (D lowered with
  // the point turning down, the pocket's mouth at the right hip, pushed home). Each is kept near the one before so the
  // turns between them stay short; the flats face the eye (toward the camera), not the ceiling.
  function knifeArms() {
    const EL = [0.43, -0.73, 0.52], toCam = (p) => vnrm([-p[0], -p[1], -p[2]]), neg = (v) => [-v[0], -v[1], -v[2]];
    // (round 4) held as one holds a knife: the palm toward the eye (supinated), the fingers wrapped round the handle in
    // view, the blade up and out from the top of the fist (PALM: the flat that makes the palm face the eye).
    const PALM = (p) => vmad([0, 0, 0], toCam(p), KPALM);
    const pC = KPOSE.carry, pA = KPOSE.inspect, pL = [0.07, -0.1, -0.32], pP = [0.02, -0.06, -0.3];
    ARMS.kCarry = solveArm(pC, KPOSE.carryBlade, [0.2, -0.72, 0.66], { flat: PALM(pC), flatMin: 0.7, cone: 0.3 });
    ARMS.kRise = twist(ARMS.kCarry, -0.35, [-0.01, -0.05, 0.0]); // just below the carry, the hand not yet quite turned up
    // looking it over: brought up before the eyes as it is held, palm toward them (one face); then turned over at the wrist,
    // the forearm's line kept (S the spine on the way, B the other face with the back of the hand toward him); E turned
    // back part way and tipped, the edge up to the light
    const A = ARMS.kInA = solveArm(pA, KPOSE.inspectBlade, EL, { flat: PALM(pA), flatMin: 0.75, cone: 0.3, prev: ARMS.kCarry });
    ARMS.kInS = twist(A, KPOSE.turn * 0.5);
    ARMS.kInB = twist(A, KPOSE.turn);
    ARMS.kInE = twist(A, KPOSE.turn * 0.72, [0, 0.01, 0, 0, 0, 0, -0.25, 0.15, 0]);
    ARMS.kInL = solveArm(pL, [-0.9, 0.18, -0.3], EL, { edge: vnrm(vmad([0, 1, 0], toCam(pL), -0.15)), flatMin: 0.85, prev: ARMS.kInE });
    ARMS.kInP = solveArm(pP, [-0.6, 0.3, -0.74], EL, { flat: toCam(pP), flatMin: 0.6, prev: ARMS.kInL });
    // putting it away: from the carry straight down (no lift first), the hand turning the point down as it leaves the frame
    ARMS.kDown = twist(ARMS.kCarry, 0.5, [0.03, -0.2, 0.06, 0, 0, 0, 0.35, 0, 0]);
    ARMS.kPocket = solveArm([0.2, -0.44, -0.22], [0.04, -0.97, 0.18], [0.35, 0.3, 0.88], { prev: ARMS.kDown });
    ARMS.kPush = solveArm([0.2, -0.53, -0.19], [0.04, -0.97, 0.18], [0.35, 0.3, 0.88], { prev: ARMS.kPocket });
    // the left hand under the blade while it is tipped to the light: the wrist that best suits that pose
    const L = mirror(knifeFromArm(ARMS.kInL, kM[4]), kM[5]);
    const a = bestArm(L, kn.Gs, elbowV.set(0.5, -0.6, 0.62).normalize(), null);
    kn.supW = [a[6], a[7], a[8]];
  }
  // Where the knife is (camera space) with the right arm at placement `arm`, held in the carry grip.
  function knifeFromArm(arm, out) {
    kE.set(arm[3], arm[4], arm[5], 'YXZ'); kQ.setFromEuler(kE);
    out.compose(kV[0].set(arm[0], arm[1], arm[2]), kQ, kV[1].set(1, 1, 1));
    return out.multiply(wristRel(R0, arm[6], arm[7], arm[8], kM[6])).multiply(kn.Gc);
  }
  // How far he must step in to reach it: the horizontal distance from the eye to the knife less 0.28 m (squatting and
  // leaning in, the eye ends up just behind it, the shoulder near enough for a straight arm to reach),
  // as a fraction of the step for a knife 0.8 m ahead (the pickup's camZ is authored for that).
  function stepFor() {
    group.updateMatrixWorld();
    const e = kV[0].setFromMatrixPosition(group.matrixWorld), k = kV[1].setFromMatrixPosition(kn.floor);
    kn.stepK = clamp((Math.hypot(k.x - e.x, k.z - e.z) - 0.28) / 0.52, 0, 1.5);
  }
  // Where the crouched body will be, ahead of time, for choosing the reach's wrist: the eye at the bottom of the squat,
  // the shoulder a little right of and below it; the forearm should point from the knife back up toward it.
  function chooseGrabWrist() {
    const act = ACTIONS.knifePickup;
    group.updateMatrixWorld();
    kE.setFromQuaternion(group.quaternion, 'YXZ');
    const yaw = kE.y, f = kV[0].set(-Math.sin(yaw), 0, -Math.cos(yaw)), r = kV[1].set(Math.cos(yaw), 0, -Math.sin(yaw));
    const eye = kV[2].setFromMatrixPosition(group.matrixWorld).addScaledVector(f, -api.cameraForwardOffset);
    eye.y -= api.cameraHeightOffset;
    eye.y += act.crouch.y; eye.addScaledVector(f, act.crouch.z * (kn.stepK ?? 1));
    const shoulder = eye.addScaledVector(r, 0.19).addScaledVector(f, -0.02); shoulder.y -= 0.24;
    elbowV.copy(shoulder).sub(kV[3].setFromMatrixPosition(kn.floor)).normalize();
    const a = bestArm(kn.floor, kn.Gf, elbowV, null);
    kn.grabW = [a[6], a[7], a[8]];
  }
  // The reach, every frame of the pickup, in camera space: coming up from below toward it, over it, round its grip, and
  // lifting it; and the left hand's fingertips on the floor beside it (and lifted off it).
  const pkU = new THREE.Vector3(), pkB = new THREE.Vector3(), pkR = new THREE.Vector3(), pkP = new THREE.Vector3();
  function pickupArms() {
    kM[3].multiplyMatrices(groupInv, kn.floor);
    const g = ARMS.kGrab = armFor(kM[3], kn.Gf, kn.grabW[0], kn.grabW[1], kn.grabW[2], ARMS.kGrab);
    kE.setFromQuaternion(group.quaternion, 'YXZ'); const yaw = kE.y;
    pkU.set(0, 1, 0).transformDirection(groupInv);
    pkB.set(Math.sin(yaw), 0, Math.cos(yaw)).transformDirection(groupInv);
    pkR.set(Math.cos(yaw), 0, -Math.sin(yaw)).transformDirection(groupInv);
    const off = (a, dy, db, dr, dwf, U = pkU, Bk = pkB, Rt = pkR) => { const o = a.slice(); for (let c = 0; c < 3; c++) o[c] += U.getComponent(c) * dy + Bk.getComponent(c) * db + Rt.getComponent(c) * dr; o[6] += dwf; return o; };
    ARMS.kHover = off(g, 0.075, 0.03, 0, -0.12);
    // Before the bottom of the squat the reach is solved against where the eye will be then (body-anchored): solved against
    // the eye where it is now, still high, the hand flew out past the knife and swung back as he went down.
    const cp = crouchedEye(yaw), Kp = kM[2].copy(cp).invert().multiply(kn.floor), gp = armFor(Kp, kn.Gf, kn.grabW[0], kn.grabW[1], kn.grabW[2], ARMS.kApproach);
    ARMS.kApproach = along(off(gp, 0.03, 0, 0, 0.2, kV[0].set(0, 1, 0).transformDirection(kM[1].copy(cp).invert()), kV[1].set(Math.sin(yaw), 0, Math.cos(yaw)).transformDirection(kM[1]), kV[2].set(Math.cos(yaw), 0, -Math.sin(yaw)).transformDirection(kM[1])), 0.2); // drawn back up the line of its own forearm
    ARMS.kLift = off(g, 0.07, 0.035, 0, 0.05);
    ARMS.kTurn = mixArm(ARMS.kLift, ARMS.kRise, 0.5); // rising, the hand turning palm up on the way (slerped: the short way round)
    // the left hand: fingertips down on the floor left of the knife, about level with its grip, the fingers pointing ahead and in
    // a little; solved as a right hand in the mirror (the left hand is the right one seen through x = -x)
    const P = KLEFT.plant;
    pkP.copy(kn.floorPos).addScaledVector(kV[0].set(Math.sin(yaw), 0, Math.cos(yaw)), -0.03).addScaledVector(kV[1].set(Math.cos(yaw), 0, -Math.sin(yaw)), -0.25);
    pkP.y = kn.floorPos.y; pkP.applyMatrix4(groupInv);
    const fy = yaw - 0.3, fing = kV[2].set(-Math.sin(fy), 0, -Math.cos(fy)).transformDirection(groupInv);
    const Uy = kV[3].copy(pkU), Zw = kV[4].copy(fing).negate(); Zw.addScaledVector(Uy, -Zw.dot(Uy)).normalize();
    kM[4].makeBasis(kV[1].crossVectors(Uy, Zw), Uy, Zw).setPosition(pkP);
    mirror(kM[4], kM[5]);
    const fl = ARMS.kFloorL = armFor(kM[5], kn.Gp, P.wrist[0], P.wrist[1], P.wrist[2], ARMS.kFloorL);
    // and where it will be with the eye at the bottom of the squat (its way down there: body-anchored, as the reach's)
    kM[4].premultiply(group.matrixWorld).premultiply(kM[1].copy(cp).invert()); mirror(kM[4], kM[5]);
    const flp = armFor(kM[5], kn.Gp, P.wrist[0], P.wrist[1], P.wrist[2], ARMS.kFloorUpL);
    const mU = kV[0].set(-pkU.x, pkU.y, pkU.z), mB = kV[1].set(-pkB.x, pkB.y, pkB.z), mR = kV[2].set(-pkR.x, pkR.y, pkR.z);
    ARMS.kFloorUpL = along(off(flp, 0.03, 0, 0, 0.4, mU, mB, mR), 0.2); // above it, up the forearm's line (going down; lifting off)
  }
  // The eye at the bottom of the squat (world matrix): where it stands now less what the crouch has applied so far, dropped
  // and stepped in by the pickup's crouch, looking at the knife a little high (lookBias), as the camera tracks will.
  const cpM = new THREE.Matrix4(), cpE = new THREE.Euler(0, 0, 0, 'YXZ'), cpP = new THREE.Vector3();
  function crouchedEye(yaw) {
    const act = ACTIONS.knifePickup, f = kV[3].set(-Math.sin(yaw), 0, -Math.cos(yaw));
    cpP.setFromMatrixPosition(group.matrixWorld).addScaledVector(f, -api.cameraForwardOffset);
    cpP.y -= api.cameraHeightOffset;
    cpP.y += act.crouch.y; cpP.addScaledVector(f, act.crouch.z * (kn.stepK ?? 1));
    const L = kn.look, pitch = Math.atan2(L.y - cpP.y, Math.hypot(L.x - cpP.x, L.z - cpP.z)) + act.lookBias;
    return cpM.makeRotationFromEuler(cpE.set(pitch, yaw, 0, 'YXZ')).setPosition(cpP);
  }
  // A placement moved `d` metres back along its own forearm (toward the elbow), its orientation kept: a reach that comes
  // in along the arm's line, so the sleeve's far end stays where the arm comes from, below the frame.
  function along(a, d) { kE.set(a[3], a[4], a[5], 'YXZ'); kV[4].set(0, 0, 1).applyEuler(kE); const o = a.slice(); o[0] += kV[4].x * d; o[1] += kV[4].y * d; o[2] += kV[4].z * d; return o; }
  // The left hand under the blade (inspect), every frame of its beat, from where the knife is now.
  function leftArms() {
    mirror(kn.obj.matrix, kM[5]);
    ARMS.kSupL = armFor(kM[5], kn.Gs, kn.supW[0], kn.supW[1], kn.supW[2], ARMS.kSupL);
  }
  function placeKnife(p, yaw) {
    kn.floorPos.copy(p); kn.yaw = yaw;
    // on one flat (its +X down), the blade toward -X turned by `yaw`; then tipped forward until the tip touches as well
    kM[0].makeRotationY(yaw).multiply(kM[1].makeBasis(kV[0].set(0, -1, 0), kV[1].set(-1, 0, 0), kV[2].set(0, 0, -1)));
    const v = kn.K.verts, n = v.length / 3, tipY = kn.K.marks.tipY;
    let lo = 0;
    for (let a = 0; a <= 0.3; a += 0.004) {
      kM[2].copy(kM[0]).multiply(kM[3].makeRotationZ(-a));
      const e = kM[2].elements; let tip = 1e9; lo = 1e9;
      for (let i = 0; i < n; i++) { const y = e[1] * v[i * 3] + e[5] * v[i * 3 + 1] + e[9] * v[i * 3 + 2]; if (y < lo) lo = y; if (v[i * 3 + 1] > tipY - 0.03 && y < tip) tip = y; }
      if (tip <= lo + 0.0004) break;
    }
    kn.floor.makeTranslation(p.x, p.y - lo + 0.0004, p.z).multiply(kM[2]);
    kn.restY = kV[0].set(0, 0.05, 0).applyMatrix4(kn.floor).y;
    kn.look.set(0, 0.04, 0).applyMatrix4(kn.floor);
  }
  // Whether the knife lies where a crouch can reach it: within 1.4 m of where he stands, measured along the floor.
  function knifeInReach() {
    group.updateMatrixWorld();
    const e = kV[0].setFromMatrixPosition(group.matrixWorld), k = kV[1].setFromMatrixPosition(kn.floor);
    return Math.hypot(k.x - e.x, k.z - e.z) < 1.4;
  }
  // Otherwise it is laid 0.8 m ahead of him (a touch to the right), turned as it was relative to his view, on the same floor.
  function knifeAhead() {
    kE.setFromQuaternion(group.quaternion, 'YXZ');
    const yaw = kE.y, e = kV[2].setFromMatrixPosition(group.matrixWorld);
    const p = new THREE.Vector3(e.x - Math.sin(yaw) * 0.8 + Math.cos(yaw) * 0.05, kn.floorPos.y, e.z - Math.cos(yaw) * 0.8 - Math.sin(yaw) * 0.05);
    placeKnife(p, yaw - 0.25);
  }
  function blendM(a, b, u, out) {
    a.decompose(bP[0], bQ[0], bS[0]); b.decompose(bP[1], bQ[1], bS[1]);
    bP[0].lerp(bP[1], u); bQ[0].slerp(bQ[1], u); bS[0].lerp(bS[1], u);
    return out.compose(bP[0], bQ[0], bS[0]);
  }
  // Puts the knife where it is this frame: on the floor, or in the hand in the grip blended from floor to carry by `rg`
  // (eased in from where it lay over its first moments in the hand, `u`).
  function showKnife(inHand, u, rg, hidden) {
    const o = kn.obj;
    o.visible = !hidden; // put away: in his pocket
    if (inHand) {
      if (o.parent !== group) { group.add(o); o.traverse((x) => x.layers.set(layer)); }
      kV[0].lerpVectors(kn.pf, kn.pc, rg); kQ.slerpQuaternions(kn.qf, kn.qc, rg); kV[1].lerpVectors(kn.sf, kn.sc, rg);
      kM[0].compose(kV[0], kQ, kV[1]);
      kM[1].multiplyMatrices(groupInv, R0.wrist.b.matrixWorld);
      o.matrix.multiplyMatrices(kM[1], kM[0]);
      if (u < 1) blendM(kM[2].multiplyMatrices(groupInv, kn.floor), o.matrix, ease(u, 'io'), o.matrix);
      kM[3].multiplyMatrices(group.matrixWorld, o.matrix);
    } else {
      if (o.parent !== kn.world) { kn.world.add(o); o.traverse((x) => x.layers.set(0)); }
      o.matrix.copy(kn.floor); kM[3].copy(kn.floor);
    }
    o.matrixWorldNeedsUpdate = true;
    // contact shadow: under it where it lay, softening and fading as it leaves the floor
    const mid = kV[2].set(0, 0.05, 0).applyMatrix4(kM[3]), lift = Math.max(0, mid.y - kn.restY);
    const a = hidden ? 0 : 0.6 * (1 - sstep(0, 0.14, lift)), sh = kn.shadow;
    sh.visible = a > 0.01; sh.material.opacity = a;
    if (sh.visible) {
      const b = kV[3].set(0, 1, 0).transformDirection(kM[3]);
      sh.position.set(mid.x, kn.floorPos.y + 0.001, mid.z); sh.rotation.set(0, Math.atan2(-b.z, b.x), 0);
      const grow = 1 + lift * 4; sh.scale.set(0.31 * grow, 1, 0.075 * grow); sh.updateMatrix(); sh.matrixWorldNeedsUpdate = true;
    }
  }
  // the right sleeve, lengthened up the arm while the hand reaches far out (picking the knife off the floor)
  let sleeveExt = null;
  // the sleeve's reach over the arm, as far as the hand is out (Port (perf): a function, called per sleeve, for the loop
  // over a fresh array of pairs each frame)
  const sleeveTo = (m, h) => {
    const fa = h.anchor.position.length(), L = clamp(fa - 0.36, 0, 0.9) * sstep(0.42, 0.55, fa);
    m.visible = L > 0.004 && group.visible; m.scale.set(1, 1, Math.max(L, 1e-3));
  };
  if (kn) {
    const sl = R0.meshes.find((m) => m.name === 'sleeve'), sp = sl.geometry.attributes.position;
    // (sized and placed from the sleeve's own far end: it is 0.28 m long, its end flared and a little low)
    let rx = 0.03, y0 = 1, y1 = -1, zMax = 0;
    for (let i = 0; i < sp.count; i++) zMax = Math.max(zMax, sp.getZ(i));
    for (let i = 0; i < sp.count; i++) if (sp.getZ(i) > zMax - 0.01) { rx = Math.max(rx, Math.abs(sp.getX(i))); y0 = Math.min(y0, sp.getY(i)); y1 = Math.max(y1, sp.getY(i)); }
    const ry = Math.max(0.025, (y1 - y0) / 2), yc = (y0 + y1) / 2;
    const eg = own('geos', new THREE.CylinderGeometry(1, 1, 1, 28, 6, true)); eg.rotateX(Math.PI / 2); eg.translate(0, 0, 0.5);
    const ep = eg.attributes.position, col = [];
    for (let i = 0; i < ep.count; i++) { const z = ep.getZ(i), k = 0.97 + 0.12 * z; ep.setXYZ(i, ep.getX(i) * rx * k, ep.getY(i) * ry * k, z); col.push(0.55, 0.55, 0.55); }
    eg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); eg.computeVertexNormals();
    sleeveExt = new THREE.Mesh(eg, sl.material); sleeveExt.name = 'sleeveReach'; sleeveExt.frustumCulled = false; sleeveExt.visible = false;
    sleeveExt.position.set(0, yc, zMax - 0.006); R0.space.add(sleeveExt); R0.meshes.push(sleeveExt);
    // and the left's (it goes down to the floor): the same, in its mirrored space
    const lx = sleeveExt.clone(); lx.name = 'sleeveReachL'; hands[1].space.add(lx); hands[1].meshes.push(lx); sleeveExt.left = lx;
  }
  // The floor under the hands while he crouches (round 4: the planted left hand sank into it as the eye dipped). A hand is
  // never let into it: its lowest skin point (sampled vertices, skinned on the CPU) is kept FLOOR_SKIN above the floor by
  // lifting the whole hand, so the fingertips planted a touch low come to rest on the surface itself.
  // It is checked where the camera will be this frame (the host applies this update's offsets after it: checked where it
  // was, the hand sank by a frame's drop, 15 mm, as the eye came down).
  const FLOOR_SKIN = 0.0015, flP = new THREE.Vector3(), flQ = new THREE.Vector3(), flM = new THREE.Matrix4(), flN = new THREE.Matrix4(), flR = new THREE.Matrix4();
  // world -> world: from where the group is (the camera as the host last placed it, offsets `was`) to where the host will put it
  function predictGroup(was, out) {
    kE.setFromQuaternion(group.quaternion, 'YXZ'); const yaw = kE.y;
    out.copy(group.matrixWorld).multiply(flR.makeRotationZ(-was[1])).multiply(flR.makeRotationX(api.cameraPitchOffset - was[0])).multiply(flR.makeRotationZ(api.cameraRollOffset));
    const dF = api.cameraForwardOffset - was[3];
    out.elements[12] += -Math.sin(yaw) * dF; out.elements[13] += api.cameraHeightOffset - was[2]; out.elements[14] += -Math.cos(yaw) * dF;
    return out.multiply(flR.copy(group.matrixWorld).invert());
  }
  function floorClamp(h, W) {
    const m = h.B.mesh, pos = m.geometry.attributes.position;
    if (!h.floorIdx) { h.floorIdx = []; const st = Math.max(1, Math.floor(pos.count / 500)); for (let i = 0; i < pos.count; i += st) h.floorIdx.push(i); }
    m.updateMatrixWorld(true);
    let lo = 1e9;
    for (const i of h.floorIdx) { m.getVertexPosition(i, flP); flP.applyMatrix4(m.matrixWorld).applyMatrix4(W); if (flP.y < lo) lo = flP.y; }
    const d = kn.floorPos.y + FLOOR_SKIN - lo;
    if (!(d > 0)) return;
    const par = h.anchor.parent; flN.multiplyMatrices(W, par.matrixWorld).invert();
    h.anchor.getWorldPosition(flP).applyMatrix4(W); flQ.copy(flP); flQ.y += d;
    flP.applyMatrix4(flN); flQ.applyMatrix4(flN);
    h.anchor.position.add(flQ.sub(flP)); h.anchor.updateMatrixWorld(true);
  }
  // the left hand's holds as frames relative to the (mirrored) wrist bone: the floor under planted fingertips, the knife
  // lying across the fingers
  function leftGrips(rest) {
    const P = KLEFT.plant, S = KLEFT.sup;
    kn.Gp = rest.clone().multiply(kM[5].makeRotationX(P.tilt).setPosition(P.c[0], P.c[1], P.c[2]));
    kM[5].makeBasis(kV[0].set(0, 0, 1), kV[1].set(-1, 0, 0), kV[2].set(0, -1, 0)).setPosition(S.c[0] + S.at, S.c[1] - 0.013, S.c[2]);
    if (S.roll) kM[5].multiply(kM[6].makeRotationY(S.roll)); // the hand turned about the blade (its forearm rising from below)
    kn.Gs = rest.clone().multiply(kM[5]);
  }
  function knifeDebug(dbg) { // what a debug pose says about the knife
    const D = DEBUG[dbg];
    if (D === 'kcarry' || D === 'kwalk') return { act: null, t: 0, carry: true };
    if (Array.isArray(D) && ACTIONS[D[0]] && ACTIONS[D[0]].knife) { const a = ACTIONS[D[0]]; return { act: a, t: D[1], carry: (a.grab === undefined || D[1] >= a.grab) && !(D[1] >= a.stow) }; }
    return { act: null, t: 0, carry: false };
  }

  const api = {
    seqTime: () => (slots[0].act ? { name: slots[0].name, t: slots[0].t } : null), // for checks: where the playing sequence is
    group, credit: CREDIT, poses: POSES, sequences: SEQUENCES, cameraPitchOffset: 0, busy: false, discoverBeats: ACTIONS.discover.beats, marvelBeats: MARVEL_BEATS,
    source: models ? 'model' : 'procedural', stats: {},
    // the knife: metres the eye drops while crouching (negative) and leans forward over the knees; the host applies both
    // to its camera, as it does cameraPitchOffset. onStep(side, { knife }) is called at each footfall of the walk bob.
    // cameraRollOffset: the head's roll (radians), applied after the pitch.
    cameraHeightOffset: 0, cameraForwardOffset: 0, cameraRollOffset: 0, onStep: null,
    knifeBeats: { pickup: PICKUP_BEATS, inspect: INSPECT_BEATS, stow: STOW_BEATS, all: ACTIONS.knifeAll.beats },
    knifeParts: ACTIONS.knifeAll.parts, // the whole sequence's parts: [name, where it starts in it, where it is cut]
    knife: kn ? {
      object: kn.world, mesh: kn.mesh, material: kn.K.material, credit: KNIFE_CREDIT, length: kn.K.length,
      get held() { return kn.held; },
      get inHand() { return kn.obj.parent === group && kn.obj.visible; },
      get stowed() { return !!kn.stowed; }, // put away in his pocket (hidden)
      get floorPosition() { return kn.floorPos; },
      // Lays it on the floor: `position` is its grip's middle (y the floor's height), `yaw` turns it about the vertical
      // (0: the blade toward -X with the edge away along -Z). It settles on its guard and tip.
      place(position, yaw) { placeKnife(position, yaw ?? kn.yaw); },
      reset() { kn.held = false; kn.stowed = false; kn.found = 1; if (slots[0].act && slots[0].act.knife) { slots[0].act = null; slots[0].name = ''; } },
      take() { kn.held = true; kn.stowed = false; },
    } : null,
    _knife: kn ? { kn, R0, ARMS, KGRIP, KLEFT, SH, hands, refit: knifeGrips, solve: solveArm, knifeFromArm, KPOSE, setPalm: (v) => { KPALM = v; } } : null,
    _tune: { SH, ARMS, ACTIONS, DEBUG, hands }, // for checks and tuning benches (tools/): the shape and arm tables, live
    _state: { st, slots }, // for the workshop's animation timeline (src/timeline): saved and put back to replay a frame exactly
    _seqT() { return slots[0].act ? slots[0].t : 99; }, // for checks: how far into the playing sequence
    update(dt, ctx = {}) {
      dt = clamp(dt || 0, 0, 0.1); st.time += dt; lookCtx = ctx;
      const k = (r) => 1 - Math.exp(-dt * r);
      const ms = ctx.moveSpeed || 0;
      if (ctx.holdPoint) hp.copy(ctx.holdPoint);
      st.portal = ctx.portal === 0 || ctx.portal === 1 ? ctx.portal : null;
      st.hold += ((ctx.holding ? 1 : 0) - st.hold) * k(5);
      st.walk += (clamp(ms, 0, 1.2) * (ctx.onGround === false ? 0.3 : 1) - st.walk) * k(4);
      st.fling += (clamp(ms - 1, 0, 1) - st.fling) * k(4);
      st.air += ((ctx.onGround === false ? 1 : 0) - st.air) * k(5);
      st.step += dt * Math.PI * 2 * (1.6 + 0.5 * clamp(ms, 0, 2)) * (ms > 0.04 ? 1 : 0);
      { // a footfall at each low point of the bob: the host may hang a sound on it (api.onStep)
        const n = Math.floor((st.step + Math.PI / 2) / Math.PI);
        if (n !== st.stepN) { st.stepN = n; if (st.walk > 0.3 && api.onStep) try { api.onStep(n & 1 ? 1 : -1, { knife: st.knife > 0.5 }); } catch (e) { /* host */ } }
      }
      const ld = ctx.lookDelta || { x: 0, y: 0 }, lx = clamp(ld.x || 0, -0.2, 0.2), ly = clamp(ld.y || 0, -0.2, 0.2);
      const dbg = st.debug;
      // the knife: the host's carry switch, the reach while picking it up, how far the live pose is carrying it
      const kdb = kn && dbg ? knifeDebug(dbg) : null;
      if (kn) {
        const ka = dbg ? kdb.act : slots[0].act;
        if (!dbg && ctx.knife === true && !kn.held && !(ka && ka.knife)) { kn.held = true; kn.stowed = false; }
        if (ka && ka.grab !== undefined) {
          if (dbg && kn.grabFor !== dbg) { stepFor(); chooseGrabWrist(); kn.grabFor = dbg; }
          pickupArms();
        }
        const kt0 = dbg ? kdb.t : slots[0].t;
        kn.floorOn = !!(ka && ka.grab !== undefined && kt0 < ka.grab + 1.6); // crouched by it: the hands kept out of the floor
        if (ka && ka.left && kt0 > ka.left[0] - 0.3 && kt0 < ka.left[1] + 0.3 && kn.obj.parent === group) leftArms();
        const carry = dbg ? kdb.carry : kn.held && ctx.knife !== false;
        st.knife = dbg ? (carry ? 1 : 0) : st.knife + ((carry ? 1 : 0) - st.knife) * k(4);
      }
      for (const h of hands) {
        if (dbg) {
          const D = DEBUG[dbg], sv = st.hold; st.hold = dbg === 'hold' || dbg === 'marvel-holding' ? 1 : 0;
          buildLive(h, ctx, dbg === 'walk' || dbg === 'knife-walk' ? 'walk' : 1); st.hold = sv;
          if (Array.isArray(D) && D[0] === 'S') { h.live.set(armOf('show', h), 0); if (h.i === 0 || D[1] !== 'point') h.live.set(SH[D[1]], 9); }
          if (Array.isArray(D) && D[0] !== 'S') sampleAction(ACTIONS[D[0]], D[1], h, h.live, h.tgt); else h.tgt.set(h.live);
          h.prim.set(h.tgt);
        } else {
          buildLive(h, ctx, null);
          evalSlot(slots[0], h, h.live, h.prim, false);
          evalSlot(slots[1], h, h.prim, h.tgt, true);
        }
        // look lag: displace the spring state so the hands trail the turn, then settle with overshoot
        if (!dbg) {
          h.pos[PX] += lx * 0.12 * h.s; h.pos[RY] -= lx * 0.35 * h.s; h.pos[PY] -= ly * 0.10; h.pos[RX] -= ly * 0.3;
        }
        if (dbg && st.snap) { h.pos.set(h.tgt); h.vel.fill(0); } // a held pose shown exactly (stills, checks)
        const n = Math.max(1, Math.ceil(dt / 0.008)), hh = dt / n;
        const stiff = (!dbg && slots[0].act && slots[0].act.stiff) || 1; // discover's jerks need a tighter arm
        springs(h.pos, h.vel, h.tgt, n, hh, stiff);
        applyPose(h, h.pos, dt);
        h.anchor.updateMatrixWorld(true);
        tmpV2.copy(h.palmLocal).applyMatrix4(h.wrist.b.matrixWorld); h.U.uGlowPos.value.copy(tmpV2);
        if (h.i === 0) { group.updateMatrixWorld(); groupInv.copy(group.matrixWorld).invert(); }
        updateParticles(h, dt);
      }
      if (kn) { // the knife, on the floor or in the hand
        const ka = dbg ? kdb.act : slots[0].act, kt = dbg ? kdb.t : slots[0].t;
        let inHand = dbg ? kdb.carry : kn.held, u = 1, rg = 1;
        let hidden = !dbg && kn.stowed && !(ka && ka.knife);
        if (ka && ka.grab !== undefined) {
          inHand = kt >= ka.grab; u = clamp((kt - ka.grab) / 0.14, 0, 1); rg = sstep(ka.regrip[0], ka.regrip[1], kt);
          if (!dbg && inHand && !(kt >= ka.stow)) kn.held = true;
        }
        if (ka && ka.stow !== undefined && kt >= ka.stow) { // let go in the pocket: out of the hand and out of sight
          inHand = false; hidden = true;
          if (!dbg) { kn.held = false; kn.stowed = true; }
        }
        showKnife(inHand, u, rg, hidden);
        // its dust: as it lay (1), knocked off as he handles it (to about 0.3)
        if (kn.K.setFound) {
          const fT = ka && ka.found ? track(ka.found, kt, true) : kn.held || kn.stowed ? Math.min(kn.found ?? 1, 0.3) : 1;
          kn.found = ka && ka.found ? fT : (kn.found ?? 1) + (fT - (kn.found ?? 1)) * k(2);
          kn.K.setFound(kn.found);
        }
        const far = R0.anchor.position.length();
        if (sleeveExt) { sleeveTo(sleeveExt, R0); sleeveTo(sleeveExt.left, hands[1]); } // Port (perf): no arrays a frame
      }
      // advance sequences, fire the place peak exactly once, end and release
      const P0 = slots[0];
      for (const s of slots) {
        if (!s.act) continue;
        s.t += dt; s.xf = Math.min(1, s.xf + dt / 0.18);
        if (s === P0 && s.peak && !s.fired && s.act.peak !== undefined && s.t >= s.act.peak) { s.fired = true; try { s.peak(); } catch (e) { /* host */ } }
        if (s.t >= s.act.dur) { if (s === P0 && s.peak && !s.fired) { s.fired = true; try { s.peak(); } catch (e) { /* host */ } } s.act = null; s.name = ''; }
      }
      const camAct = dbg ? (Array.isArray(DEBUG[dbg]) && ACTIONS[DEBUG[dbg][0]] ? ACTIONS[DEBUG[dbg][0]] : null) : P0.act;
      const camTime = dbg ? (Array.isArray(DEBUG[dbg]) ? DEBUG[dbg][1] : 0) : P0.t;
      const sm = !!(camAct && camAct.smooth), tk = (K) => (camAct && camAct[K] ? track(camAct[K], camTime, sm) : 0);
      let camT = camAct && camAct.cam ? track(camAct.cam, camTime, sm) : 0;
      if (camAct && camAct.look && kn) camT += tk('look') * lookDown();
      // aim: the head eased toward an absolute pitch (looking at the knife in the hand, glancing down at the hip)
      if (camAct && camAct.aim) camT += track(camAct.aim, camTime, sm, 1) * clamp(track(camAct.aim, camTime, sm, 2) - basePitch(), -0.9, 0.9);
      const yT = tk('camY'), zT = tk('camZ') * (kn && kn.stepK !== undefined ? kn.stepK : 1), rT = tk('roll');
      if (dbg && st.snap) { st.cam = camT; st.camY = yT; st.camZ = zT; st.roll = rT; st.camV = st.camYV = st.camZV = st.rollV = 0; }
      // the knife's camera moves are authored as smooth curves: followed closely (the others are eased more)
      const w1 = sm ? 196 : 81, z1 = sm ? 28 : 18, w2 = sm ? 324 : 100, z2 = sm ? 36 : 20;
      // integrated in steps of at most 8 ms, like the hands' springs: in one step per frame they diverge at low frame rates
      const cn = Math.max(1, Math.ceil(dt / 0.008)), ch = dt / cn;
      st.roll = st.roll || 0; st.rollV = st.rollV || 0;
      camSprings(st, cn, ch, camT, yT, zT, rT, w1, z1, w2, z2);
      const camWas = kn && kn.floorOn ? [api.cameraPitchOffset, api.cameraRollOffset, api.cameraHeightOffset, api.cameraForwardOffset] : null;
      api.cameraRollOffset = Math.abs(st.roll) < 1e-5 && !P0.act ? 0 : st.roll;
      api.cameraPitchOffset = Math.abs(st.cam) < 1e-4 && !P0.act ? 0 : st.cam;
      api.cameraHeightOffset = Math.abs(st.camY) < 1e-4 && !P0.act ? 0 : st.camY;
      api.cameraForwardOffset = Math.abs(st.camZ) < 1e-4 && !P0.act ? 0 : st.camZ;
      if (camWas) { // crouched by the knife: the hands kept out of the floor, where the camera will be this frame
        predictGroup(camWas, flM);
        floorClamp(hands[1], flM);
        if (!(kn.obj.parent === group)) floorClamp(hands[0], flM); // the right only while the knife still lies there
      }
      api.busy = !!(P0.act && P0.act.busy && P0.t < P0.act.busy);
    },
    trigger,
    setPortalColor(a, b) { if (a) colA.copy(a); if (b) colB.copy(b); },
    // Cancel whatever is playing; the springs ease the hands back to their live pose (host: skipping a story beat).
    stop() { slots[0].act = slots[1].act = null; slots[0].name = slots[1].name = ''; },
    // `snap`: jump straight to the pose instead of easing there (stills and checks)
    setDebugPose(name, snap) { st.debug = name && DEBUG.hasOwnProperty(name) ? name : null; st.snap = !!snap; if (st.debug) { slots[0].act = slots[1].act = null; } },
    setVisible(v) { group.visible = !!v; },
    get layer() { return layer; },
    set layer(v) { layer = v | 0; group.traverse((o) => o.layers.set(layer)); },
    dispose() {
      if (group.parent) group.parent.remove(group);
      for (const k of ['geos', 'mats', 'texs']) for (const o of owned[k]) o.dispose();
      for (const h of hands) h.B.root.removeFromParent();
      if (kn) { kn.world.removeFromParent(); kn.obj.removeFromParent(); }
    },
  };
  // grips into the wrist bone's frame and the solved arm placements (again after tuning KGRIP or KLEFT: api._knife.refit)
  function knifeGrips() {
    const rest = wristRel(R0, 0, 0, 0, new THREE.Matrix4()).invert();
    kn.Gc.copy(rest).multiply(gripHand(KGRIP.carry, kM[5])); kn.Gc.decompose(kn.pc, kn.qc, kn.sc);
    kn.Gf.copy(rest).multiply(gripHand(KGRIP.floor, kM[5])); kn.Gf.decompose(kn.pf, kn.qf, kn.sf);
    leftGrips(rest);
    knifeArms();
  }
  if (kn) { knifeGrips(); placeKnife(kn.floorPos, kn.yaw); showKnife(false, 1, 1); }
  api.layer = layer;
  // settle springs on the initial pose (no visible pop on the first frame)
  for (const h of hands) { buildLive(h, {}, 1); h.prim.set(h.live); h.tgt.set(h.live); h.pos.set(h.live); }
  api.update(0, {});
  let tris = 0; for (const h of hands) for (const m of h.meshes) { const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; }
  api.stats = { triangles: Math.round(tris), buildMs: Math.round((globalThis.performance || Date).now() - T0), source: api.source, timing };
  return api;
}
