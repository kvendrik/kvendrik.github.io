// Workshop timeline clips: the found knife (hands.js knifePickup, knifeInspect, knifeStow and knifeAll, the three
// chained; KNIFE-NOTES.md). Played as the workshop's Knife buttons played them (handsRig playKnife*): the hands'
// trigger, and the KNIFE_SFX samples (moments.ts) each at its time, here on the timeline's clock so a pause, a scrub
// or a loop keeps them in step. The knife is the ceremonial one in its own material, lying where the workshop laid it
// ("Where the knife lies"), on a page of its own (<Hands knife />). Read-only: the beats (PICKUP_BEATS, INSPECT_BEATS,
// STOW_BEATS), the sounds and the camera's tracks (camY, camZ, roll, aim and look), all read from hands.js and
// moments.ts as they are.
import * as THREE from "three/webgpu";
import { handsCtl } from "../../ours/handsRig";
import { decodeAll, KNIFE_SFX, sampleAt } from "../../ours/moments";
import { touchActions } from "../../29-portal/touch";
import { FPS, type Clip, type Curve, type LayerDef, type Mark, type Runner, type Span } from "../clip";
import { held } from "./common";
import { boundPlace } from "../engine";
import { knifeEvents, type KnifePart } from "../../ours/clipBind";

const W = window as unknown as Record<string, any>;
const H = () => handsCtl.hands as any;
const ACTIONS = (): Record<string, any> => H()?._tune?.ACTIONS ?? {};

// Where the knife lies (the workshop's view): on clear paving in the hall, he stands 0.8 m back from it at eye height,
// looking down past it. (Studio M4: opened in a level at a piece, `?level=<id>&bind=<prop>`, it lies where that prop is,
// turned as it is, and he stands to it as here, turned with it.)
const KNIFE_AT = { x: 2.0, y: 0, z: -3.3 };
const KNIFE_YAW = -0.25;
const STAND = { x: KNIFE_AT.x + 0.05, z: KNIFE_AT.z + 0.8, yaw: 0, pitch: -Math.atan2(1.62, 1.9) };
function lies() {
  const b = boundPlace("pickup");
  if (!b) return { at: KNIFE_AT, yaw: KNIFE_YAW, stand: STAND, bound: false };
  const at = { x: b.at[0], y: b.at[1], z: b.at[2] }, yaw = b.yaw ?? 0, a = yaw - KNIFE_YAW;
  const dx = STAND.x - KNIFE_AT.x, dz = STAND.z - KNIFE_AT.z;
  return { at, yaw, stand: { x: at.x + dx * Math.cos(a) + dz * Math.sin(a), z: at.z - dx * Math.sin(a) + dz * Math.cos(a), yaw: a, pitch: STAND.pitch }, bound: true };
}

type Name = "knifePickup" | "knifeInspect" | "knifeStow";
const SFX: Record<Name, typeof KNIFE_SFX.pickup> = { knifePickup: KNIFE_SFX.pickup, knifeInspect: KNIFE_SFX.inspect, knifeStow: KNIFE_SFX.stow };
const BEATS: Record<Name, string> = { knifePickup: "pickup", knifeInspect: "inspect", knifeStow: "stow" };
const PART: Record<Name, { label: string; table: string }> = {
  knifePickup: { label: "Pick it up", table: "PICKUP_BEATS" },
  knifeInspect: { label: "Look it over", table: "INSPECT_BEATS" },
  knifeStow: { label: "Put it away", table: "STOW_BEATS" }
};
const ALL_URLS = [...new Set([...KNIFE_SFX.pickup, ...KNIFE_SFX.inspect, ...KNIFE_SFX.stow].map((s) => s.url))];

// A clip's parts: [name, where it starts, where it is cut] (the whole sequence: hands.js knifeParts, as chained)
function partsOf(action: string): [Name, number, number][] {
  if (action === "knifeAll") return (H()?.knifeParts ?? []) as [Name, number, number][];
  const a = ACTIONS()[action];
  return a ? [[action as Name, 0, a.dur]] : [];
}
// Its sounds, as knifeAllSound (or the part's own) plays them: each part's samples from where that part starts, those
// before its cut
const cuesOf = (action: string) =>
  partsOf(action).flatMap(([name, start, cut]) => SFX[name].filter((s) => s.at < cut).map((s) => ({ t: start + s.at, s }))).sort((a, b) => a.t - b.t);
const file = (url: string) => url.replace(/^.*\//, "").replace(/\.mp3$/, "");

// ---- a camera track (hands.js `track`, smooth: a monotone cubic through its points), to draw it
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function mono(t0: number, v0: number, t1: number, v1: number, t2: number, v2: number, t3: number, v3: number, t: number) {
  const h = Math.max(1e-4, t2 - t1), u = clamp((t - t1) / h, 0, 1), d1 = (v2 - v1) / h;
  const slope = (ha: number, da: number, hb: number, db: number) => {
    if (da * db <= 0) return 0;
    const p = (da * hb + db * ha) / (ha + hb);
    return (Math.sign(da) + Math.sign(db)) * Math.min(Math.abs(da), Math.abs(db), 0.5 * Math.abs(p));
  };
  const m1 = slope(Math.max(1e-4, t1 - t0), (v1 - v0) / Math.max(1e-4, t1 - t0), h, d1), m2 = slope(h, d1, Math.max(1e-4, t3 - t2), (v3 - v2) / Math.max(1e-4, t3 - t2));
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v1 + (u3 - 2 * u2 + u) * h * m1 + (-2 * u3 + 3 * u2) * v2 + (u3 - u2) * h * m2;
}
type Track = number[][];
function trackAt(K: Track, t: number, i = 1) {
  let k = 0;
  while (k < K.length - 2 && K[k + 1][0] <= t) k++;
  const p = K[k - 1], n = K[k + 2], a = K[k], b = K[k + 1];
  return mono(p ? p[0] : a[0] - 1, p ? p[i] : a[i], a[0], a[i], b[0], b[i], n ? n[0] : b[0] + 1, n ? n[i] : b[i], t);
}
const sampled = (K: Track, dur: number, seconds: number, i = 1) => {
  const out: number[] = [];
  for (let f = 0; f <= Math.round(seconds * FPS); f++) out.push(trackAt(K, Math.min(f / FPS, dur), i));
  return out;
};
const deg = (r: number) => `${(r * 180 / Math.PI).toFixed(1)}°`;
const signed = (v: number, d = 2) => (v < 0 ? "−" : v > 0 ? "+" : "") + Math.abs(v).toFixed(d);

// A row for one or more of the action's camera tracks: read-only, the track drawn on it, its points as marks.
type Row = { id: string; name: string; tracks: { key: string; i?: number; color?: string; faint?: boolean }[]; range: [number, number]; note: string; mark: (key: string, p: number[]) => string };
const ROWS: Row[] = [
  { id: "camY", name: "Eye height", tracks: [{ key: "camY" }], range: [-1, 0.1], note: "the eye's drop and rise, m (cameraHeightOffset, after a spring)", mark: (_k, p) => `${signed(p[1])} m` },
  { id: "camZ", name: "Lean in", tracks: [{ key: "camZ" }], range: [-0.05, 0.6], note: "the step in and lean over the knees, m, times how far it lies (cameraForwardOffset, after a spring)", mark: (_k, p) => `${signed(p[1])} m` },
  { id: "roll", name: "Head roll", tracks: [{ key: "roll" }], range: [-0.04, 0.04], note: "the head's roll, radians (cameraRollOffset, after a spring)", mark: (_k, p) => deg(p[1]) },
  {
    id: "aim", name: "Look", range: [0, 1.05],
    tracks: [{ key: "look" }, { key: "aim", color: "#e8e8e8" }],
    note: "look: how far the head turns to the knife on the floor (0 to 1); aim: how far it eases toward a pitch (the hand, the hip), 0 to 1",
    mark: (k, p) => (k === "look" ? `Look at the knife: ${p[1].toFixed(2)}` : `Aim ${p[1].toFixed(2)} at ${deg(p[2])}`)
  }
];

function layersFor(action: string, rows: string[]): LayerDef[] {
  const parts = action === "knifeAll" ? (["knifePickup", "knifeInspect", "knifeStow"] as Name[]) : [action as Name];
  const partLayers: LayerDef[] = parts.map((name, n) => ({
    kind: "span", id: "part" + n, name: PART[name].label, color: "var(--tl-hand)", readOnly: true,
    note: `hands.js ACTIONS.${name}, its beats ${PART[name].table}, read-only`,
    derive: (): Span => {
      const p = partsOf(action).find((x) => x[0] === name);
      if (!p) return { start: 0, end: 0, marks: [] };
      const [, start, cut] = p, beats = (H()?.knifeBeats?.[BEATS[name]] ?? []) as { t: number; name: string }[];
      const marks: Mark[] = beats.filter((b) => b.t <= cut + 1e-6 && !(start > 0 && b.t === 0)).map((b) => ({ t: start + b.t, label: b.name }));
      return { start, end: start + cut, marks };
    }
  }));
  const sounds: LayerDef = {
    kind: "ticks", id: "sounds", name: "Sounds", color: "var(--tl-sound)", label: "Sound",
    note: "moments.ts KNIFE_SFX: each sample where it starts (placed so its peak lands on a beat), read-only",
    from: () => cuesOf(action).map((c) => c.t),
    labels: () => cuesOf(action).map((c) => `${file(c.s.url)} · gain ${c.s.gain}`)
  };
  const cam: LayerDef[] = ROWS.filter((r) => rows.includes(r.id)).map((r) => ({
    kind: "span", id: r.id, name: r.name, color: "var(--tl-look)", readOnly: true,
    note: `hands.js ACTIONS.${action}: ${r.note}, read-only`,
    derive: (): Span => {
      const a = ACTIONS()[action];
      if (!a) return { start: 0, end: 0, marks: [] };
      const marks: Mark[] = r.tracks.flatMap((x) => (a[x.key] as Track | undefined)?.map((p) => ({ t: p[0], label: r.mark(x.key, p) })) ?? []);
      return { start: 0, end: a.dur, marks };
    },
    graph: (_e, _ctx, seconds): Curve[] => {
      const a = ACTIONS()[action];
      if (!a) return [];
      return r.tracks.filter((x) => a[x.key]).map((x) => ({ values: sampled(a[x.key], a.dur, seconds, x.i ?? 1), until: Math.round(a.dur * FPS) + 1, range: r.range, color: x.color ?? "rgba(215,163,217,0.9)", faint: x.faint }));
    }
  }));
  // its events (Studio M4, ours/clipBind.ts): what a level's trigger can wait on, `after: "clip:<clip>:<event>"`
  const events: LayerDef = {
    kind: "ticks", id: "events", name: "Events", color: "var(--tl-hint)", label: "Event",
    note: `ours/clipBind.ts: the moments a level's trigger can wait on ("after": "clip:${action}:<event>"), read-only`,
    from: () => knifeEvents(action, (H()?.knifeParts ?? []) as KnifePart[], ACTIONS()).map((x) => x.t),
    labels: () => knifeEvents(action, (H()?.knifeParts ?? []) as KnifePart[], ACTIONS()).map((x) => `clip:${action}:${x.name} · ${x.label}`)
  };
  return [...partLayers, sounds, ...cam, events];
}

// ---- to the start: the knife where it lies (or in his hand), him standing over it, all of it settled
async function toStart(r: Runner, inHand: boolean) {
  const h = H();
  if (!h?.knife) throw new Error(`the knife isn't here (${W.__knifeStatus ?? "the hands were built without it"})`);
  await decodeAll(ALL_URLS);
  if (held()) {
    touchActions.drop();
    await r.run(() => !held(), 4, "letting go");
  }
  h.setDebugPose?.(null);
  h.stop?.();
  handsCtl.knifeInput.knife = undefined;
  const L = lies();
  h.knife.reset();
  h.knife.place(new THREE.Vector3(L.at.x, L.at.y, L.at.z), L.yaw);
  const s = W.__portalState?.state;
  if (s) {
    s.feet.x = L.stand.x;
    s.feet.z = L.stand.z;
    if (L.bound) s.feet.y = L.at.y; // (on the floor the prop stands on)
    s.vel.set(0, 0, 0);
    s.yaw = L.stand.yaw;
    s.pitch = L.stand.pitch;
  }
  if (inHand) h.knife.take();
  await r.wait(2); // the camera's offsets back to nothing, the hands (and the carry) settled
}

function knifeClip(id: string, label: string, short: string, rows: string[], inHand: boolean): Clip {
  return {
    id, label, short, group: "Knife",
    preparing: inHand ? "Going to the knife, in his hand" : "Going to where the knife lies",
    knife: true,
    layers: layersFor(id, rows),
    prepare: (r) => toStart(r, inHand),
    // handsRig playKnife*: the gesture, then its sounds (here each on the timeline's clock, at its time)
    trigger() {
      const h = H();
      if (!h?.knife) return;
      h.trigger(id);
      for (const c of cuesOf(id)) window.setTimeout(() => sampleAt(c.s.url, 0, { ...c.s, group: "knife" }), c.t * 1000);
    }
  };
}

export const knifeAll = knifeClip("knifeAll", "Whole sequence", "Knife", ["camY", "camZ", "roll", "aim"], false);
export const knifePickup = knifeClip("knifePickup", "Pick it up", "Pick up", ["camY", "camZ", "roll", "aim"], false);
export const knifeInspect = knifeClip("knifeInspect", "Look it over", "Look over", ["roll", "aim"], true);
export const knifeStow = knifeClip("knifeStow", "Put it away", "Put away", ["roll", "aim"], true);
