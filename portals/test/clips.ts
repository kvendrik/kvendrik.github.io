// Studio 1b: the clips whose timings moved into data files (data/clips/*.json, data/cast.json; DATA.md) play frame for
// frame as they did when their numbers were constants in code. The opening's look (intro.ts introLook) is sampled at every
// frame (1/60 s) of its length; the knife's four sequences and the casts and closes are played on real hands (hands.js,
// built in Node with canvases that draw nothing) and every frame's pose (every bone's position and rotation, and the
// camera offsets the hands hand the host) is hashed; "What is this?" is its schedule (each sound's file, time and level).
// The reference is test/clips.frames.ts, written from the code as it was before the move. A deliberate change to one of
// these clips (the owner's edits, applied) changes its frames: write the reference again with --write, and say so.
// Build: npx esbuild test/clips.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/clips.cjs && node test/clips.cjs [--write]
import * as fs from "fs";
import * as path from "path";
import "./nodeCanvas";
import * as THREE from "three";
import { createHands, CAST_TIMING } from "../src/ours/hands.js";
import { INTRO, introLook } from "../src/ours/intro";
import { WHAT_IS } from "../src/ours/moments";
import FRAMES from "./clips.frames";
import { CISTERN } from "../src/29-portal/world";
import { clipAfter, clipUses, knifeEvents, needsKnife, openingEvents, openingOf, parseBind, placeOf, playsClip, slotProblem, CLIP_DEFS, type KnifePart } from "../src/ours/clipBind";
import type { LevelFile } from "../src/ours/level";

let fails = 0;
const check = (ok: boolean, what: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
  if (!ok) fails++;
};

// A hash of a run of doubles, exact to the bit (FNV-1a over their bytes).
const f64 = new Float64Array(1), u8 = new Uint8Array(f64.buffer);
function hashNums(nums: number[]) {
  let h = 0x811c9dc5;
  for (const v of nums) {
    f64[0] = v;
    for (let i = 0; i < 8; i++) h = Math.imul(h ^ u8[i], 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
// The same random numbers every run (the hands' tremor and the like).
function seed(s: number) {
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Run = { frames: number; hashes: string[]; cam: number[] };
const out: Record<string, unknown> = {};

// ---- the opening's look: every frame from the click to two seconds past the hand-off
{
  const startYaw = 2.7, target = { yaw: -0.4, pitch: -0.35 };
  const n = Math.round((INTRO.length + 2) * 60);
  const vals: number[] = [];
  for (let f = 0; f <= n; f++) {
    const { yaw, pitch } = introLook(f / 60, startYaw, target);
    vals.push(yaw, pitch);
  }
  const times = [INTRO.startFromWall, INTRO.settle, INTRO.barsOff, INTRO.length, INTRO.sayPlace, INTRO.sayThat, INTRO.placeGain, INTRO.thatGain];
  out.intro = { frames: n + 1, hash: hashNums(vals), times, keys: JSON.parse(JSON.stringify(INTRO.keys)), sample: vals.filter((_, i) => i % 60 < 2) };
}

// ---- "What is this?": what plays, when and how loud
out.whatIs = JSON.parse(JSON.stringify(WHAT_IS));

// ---- the hands: the knife's sequences, the casts and the closes, a frame at a time
const knifeGltf = () => {
  const sc = new THREE.Group();
  sc.add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.3, 0.03, 2, 8, 2)));
  return { scene: sc };
};
function play(name: string, seconds: number, holding = false): Run {
  seed(20261206);
  const h = (createHands as any)(THREE, { knife: knifeGltf() });
  const objs: THREE.Object3D[] = [];
  h.group.traverse((o: THREE.Object3D) => objs.push(o));
  for (let i = 0; i < 30; i++) h.update(1 / 60, { holding }); // settle into the rest pose
  h.trigger(name);
  const frames = Math.round(seconds * 60), hashes: string[] = [], cam: number[] = [];
  for (let f = 0; f < frames; f++) {
    h.update(1 / 60, { holding });
    const v: number[] = [h.cameraPitchOffset, h.cameraHeightOffset, h.cameraForwardOffset, h.cameraRollOffset];
    for (const o of objs) v.push(o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w, o.visible ? 1 : 0);
    hashes.push(hashNums(v));
    if (f % 6 === 0) cam.push(v[0], v[1], v[2], v[3]);
  }
  h.dispose?.();
  return { frames, hashes, cam };
}
const RUNS: [string, string, number, boolean?][] = [
  ["knifePickup", "knifePickup", 4.2],
  ["knifeInspect", "knifeInspect", 8.2],
  ["knifeStow", "knifeStow", 3.3],
  ["knifeAll", "knifeAll", 13.4],
  ["summon", "summon", 1.4],
  ["place", "place", 1.5, true],
  ["dismiss", "dismiss", 1.2, true]
];
for (const [id, name, s, holding] of RUNS) out[id] = play(name, s, holding);
out.cast = JSON.parse(JSON.stringify(CAST_TIMING));

// ---- write the reference, or compare with it
const file = path.join(__dirname, "clips.frames.ts");
if (process.argv.includes("--write")) {
  fs.writeFileSync(file, `// Written by test/clips.ts --write: the clips' frames as the code played them (see that file).\nexport default ${JSON.stringify(out)} as Record<string, any>;\n`);
  console.log(`Wrote ${file}`);
  process.exit(0);
}
const ref = FRAMES as Record<string, any>;
const I = out.intro as any;
check(I.hash === ref.intro?.hash, `the opening's look: all ${I.frames} frames the same`, I.hash === ref.intro?.hash ? "" : `first differing sample at ${I.sample.findIndex((v: number, i: number) => !Object.is(v, ref.intro?.sample?.[i]))}`);
check(JSON.stringify(I.times) === JSON.stringify(ref.intro?.times) && JSON.stringify(I.keys) === JSON.stringify(ref.intro?.keys), "the opening's times, levels and look keys", JSON.stringify(I.times));
check(JSON.stringify(out.whatIs) === JSON.stringify(ref.whatIs), "“What is this?” A and B: the same sounds at the same times and levels");
check(JSON.stringify(out.cast) === JSON.stringify(ref.cast), "CAST_TIMING: the same numbers");
for (const [id] of RUNS) {
  const a = out[id] as Run, b = ref[id] as Run | undefined;
  const at = b ? a.hashes.findIndex((x, i) => x !== b.hashes[i]) : 0;
  check(!!b && a.frames === b.frames && at < 0, `${id}: all ${a.frames} frames the same (every bone, the camera offsets)`, at >= 0 ? `first differs at frame ${at}` : "");
}
// ---- Studio M4, clips in levels (ours/clipBind.ts): the cistern's opening, bound, acts on what it acted on before;
// a knife clip bound in the cistern acts on its piece
{
  const level = JSON.parse(fs.readFileSync(path.join(__dirname, "../levels/cistern.level.json"), "utf8")) as LevelFile;
  const op = openingOf(level);
  const link = (level.links ?? []).find((k) => k.kind === "seamless-pair") as { bottom?: string } | undefined;
  // index.tsx: the opening plays where the level names one (the cistern: the start level, as before); he stands
  // startFromWall in from its `wall` doorway, which levelStory.ts doorwayOf resolves as it does the door loop's `bottom`
  // (the doorway index.tsx used before: cisternExtras().entry); his look settles on the lure portal (`look: "lure"`,
  // index.tsx's own aim, unchanged)
  check(!!op && op.clip === "intro" && op.bind.wall === link?.bottom && op.bind.wall === "entry" && op.bind.look === "lure", "the cistern opens with clip:intro, its wall the door loop's way in, its look the lure", JSON.stringify(op));
  const C = CISTERN as unknown as { entry: { pos: number[]; normal: number[] } };
  const spot = (level.spots as Record<string, { pos: number[]; normal: number[] }>).entry;
  check(JSON.stringify(spot.pos) === JSON.stringify(C.entry.pos) && JSON.stringify(spot.normal) === JSON.stringify(C.entry.normal), "its wall is the same doorway as the game's CISTERN.entry", JSON.stringify(spot.pos));
  const ev = openingEvents(INTRO);
  check(ev.find((e) => e.name === "handoff")?.t === INTRO.length && ev.find((e) => e.name === "bars")?.t === INTRO.barsOff && ev.find((e) => e.name === "end")?.t === INTRO.sayThat + 1.8, "the opening's events are its own times", ev.map((e) => `${e.name} ${e.t}`).join(", "));
  check(!needsKnife(level) && clipUses(level).length === 1 && !(level.triggers ?? []).some((t) => t.do.some(playsClip)), "the cistern plays no other clip: its hands are built as before (no knife), its triggers as before");
  check(openingOf({ ...level, opening: undefined } as LevelFile) === null && openingOf({ ...level, opening: "clip:intro" } as LevelFile)?.bind.wall === "entry", "no opening: none plays (a new level starts in play); \"clip:intro\" alone binds the door loop's way in");

  // a copy of the cistern with the found knife on the floor, picked up by a trigger: the clip acts on that piece
  const knife = { id: "knife-1", group: "props", kit: "prop", params: { file: "knife", at: [1.2, 0.7, 3.4], yaw: 0.6 } };
  const l2 = JSON.parse(JSON.stringify(level)) as LevelFile;
  l2.pieces.push(knife as never);
  l2.triggers = [...(l2.triggers ?? []), { id: "t-knife", min: [0.2, 0.7, 2.4], max: [2.2, 3, 4.4], once: true, do: [{ clip: "knifeAll", bind: { pickup: "knife-1" } }] }, { id: "t-after", after: "clip:knifeAll:stowed", within: 5, once: true, do: [{ say: "weird" }] }];
  const uses = clipUses(l2);
  const use = uses.find((u) => u.where !== "opening");
  check(!!use && use.plays && use.clip === "knifeAll" && use.bind.pickup === "knife-1" && needsKnife(l2) && slotProblem(l2, CLIP_DEFS.knifeAll.slots.pickup, "knife-1") === null && slotProblem(l2, CLIP_DEFS.knifeAll.slots.pickup, "floor") !== null, "a trigger's knife clip, bound to the prop knife-1 (a box won't do)", JSON.stringify(use));
  check(JSON.stringify(parseBind(l2, "knifeAll", "knife-1")) === JSON.stringify({ pickup: "knife-1" }) && JSON.stringify(parseBind(l2, "clip:knife", "pickup:knife-1")) === JSON.stringify({ pickup: "knife-1" }), "?bind=knife-1 (and pickup:knife-1) opens it at that piece");
  const at = placeOf(l2, "knife-1")!;
  seed(20261206);
  const h = (createHands as any)(THREE, { knife: knifeGltf() });
  for (let i = 0; i < 30; i++) h.update(1 / 60, {});
  // levelClips.ts: the knife laid where the slot's piece is, then the clip's trigger
  h.knife.reset();
  h.knife.place(new THREE.Vector3(...at.at), at.yaw);
  const lies = h.knife.floorPosition as THREE.Vector3;
  check(lies.x === 1.2 && lies.y === 0.7 && lies.z === 3.4 && at.yaw === 0.6, "the knife lies at knife-1's place", `${lies.x}, ${lies.y}, ${lies.z}`);
  h.trigger("knifeAll");
  const events = knifeEvents("knifeAll", h.knifeParts as KnifePart[], h._tune.ACTIONS);
  const stowedAt = events.find((e) => e.name === "stowed")!.t;
  let held = -1, stowed = -1;
  for (let f = 1; f <= Math.round(13.4 * 60); f++) {
    h.update(1 / 60, {});
    if (held < 0 && h.knife.held) held = f / 60;
    if (stowed < 0 && h.knife.stowed) stowed = f / 60;
  }
  const grabbedAt = events.find((e) => e.name === "grabbed")!.t;
  check(held > 0 && Math.abs(held - grabbedAt) < 0.1 && stowed > 0 && Math.abs(stowed - stowedAt) < 0.1, "picked up from there: in his hand at its grabbed event, pocketed at its stowed event", `held ${held.toFixed(2)} s (grabbed ${grabbedAt}), stowed ${stowed.toFixed(2)} s (stowed ${stowedAt})`);
  check(JSON.stringify(events.map((e) => e.name)) === JSON.stringify(Object.keys(CLIP_DEFS.knifeAll.events)) && JSON.stringify(clipAfter("clip:knife:stowed")) === JSON.stringify({ clip: "knifeAll", event: "stowed" }), "its events in order, and after: \"clip:knife:stowed\" waits on knifeAll's", events.map((e) => `${e.name} ${e.t}`).join(", "));
  h.dispose?.();
}

console.log(fails ? `\n${fails} FAILED` : "\nall passed");
process.exit(fails ? 1 : 0);
