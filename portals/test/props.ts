// Models in levels (Studio M3; LEVELS.md "Props: kinds and collision", ASSETS.md "Import records"): every model has an
// import record; a prop's box is where cistern.ts puts its mesh (the same placing, done again in three.js on a box the
// record's size, for every tip, turn, sink and flush); the cistern's props have no kind and so no boxes (308 boxes, as
// before); a "static" prop is solid (the solver stands on it, the walk can't pass it) and refuses portals, a "portals"
// prop takes them (the game's raycast and landing()), a "pickup" or a model with collision "none" adds nothing; a hand box
// is used when the record has one; the drawer's new prop is at the model's real height; a prop named by id resolves.
// Build: npx esbuild test/props.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/props.cjs && node test/props.cjs
import * as THREE from "three/webgpu";
import { readFileSync } from "node:fs";
import { LEVEL_SPECIALS, raycast, room } from "../src/29-portal/world";
import { landing } from "../src/29-portal/portal";
import { boxesOf, levelText, roomFromLevel, type LevelFile, type Piece } from "../src/ours/level";
import { ASSETS, assetEntry } from "../src/shared/assets";
import { drawnAsProp, isPropKind, modelOfProp, placeableModels, propBounds, propCollision, propParams, propUrl } from "../src/shared/modelImport";
import { roomLevel } from "../src/levels/templates";
import { solve } from "../src/levels/solver";

let bad = 0;
const ok = (name: string, pass: boolean, detail = "") => {
  if (!pass) bad++;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

// ---- the records
const models = ASSETS.filter((e) => e.kind === "model");
ok("Every model has an import record", models.every((e) => !!e.import), models.filter((e) => !e.import).map((e) => e.id).join(", "));
ok(
  "Every model with a file has its measured numbers (height, size, pivot, stats) and a budget",
  models.filter((e) => e.files.length).every((e) => e.import?.size && e.import.height && e.import.pivot && e.import.stats && e.import.budget),
  models.filter((e) => e.files.length && !(e.import?.size && e.import.stats)).map((e) => e.id).join(", ")
);
ok("Scale and rot moved from the viewer block into the record", models.every((e) => e.viewer?.scale === undefined && e.viewer?.rot === undefined));
ok("A cistern prop's file stem resolves to its model", modelOfProp("antique_ceramic_vase_01")?.id === "model:vase" && modelOfProp("columns")?.id === "model:columns" && modelOfProp("fallen_stone")?.id === "model:fallen-stone");
ok("A prop by id resolves, and loads the catalogue's file", modelOfProp("model:lion")?.id === "model:lion" && propUrl("model:lion") === "assets/cistern/lion_head.gltf.json" && propUrl("columns") === "assets/cistern/columns.gltf.json");
const drawer = placeableModels().map((e) => e.id);
ok("The drawer offers the shipped plain models, not the knife, the hands or the unshipped rig", drawer.includes("model:vase") && drawer.includes("model:olmec") && !drawer.includes("model:knife") && !drawer.includes("model:hands") && !drawer.includes("model:rigged-hand"), `${drawer.length} models`);
{
  const p = propParams(assetEntry("model:vase"), [1, 0.7, 2], 0.5);
  ok("A dropped model stands at its real height (the record's)", p.file === "model:vase" && p.height === Math.round(assetEntry("model:vase").import!.height! * 1000) / 1000 && (p.at as number[])[1] === 0.7);
  const c = propParams(assetEntry("model:columns"), [0, 0, 0]);
  ok("A set's dropped model is its tallest part", c.part === 0 && c.height === Math.round(assetEntry("model:columns").import!.parts![0][1] * 1000) / 1000);
}

// ---- the box is where cistern.ts puts the mesh (its placing, step for step, on a box of the record's size)
function placedLikeCistern(size: [number, number, number], p: { height?: number; across?: number; at: [number, number, number]; yaw?: number; tip?: [number, number]; sink?: number; flush?: boolean }) {
  const object = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]));
  object.position.set(0.3, 0.2, -0.1); // off its origin, as a scan is
  const box = new THREE.Box3(), s = new THREE.Vector3(), centre = new THREE.Vector3();
  const inner = new THREE.Group();
  inner.add(object);
  box.setFromObject(object);
  box.getSize(s);
  box.getCenter(centre);
  object.position.sub(new THREE.Vector3(centre.x, box.min.y, centre.z));
  const scale = p.height ? p.height / s.y : (p.across ?? 1) / Math.max(s.x, s.z);
  inner.scale.setScalar(scale);
  const tipped = new THREE.Group();
  tipped.add(inner);
  if (p.tip) tipped.quaternion.setFromEuler(new THREE.Euler(p.tip[0], 0, p.tip[1]));
  const outer = new THREE.Group();
  outer.add(tipped);
  outer.rotation.y = p.yaw ?? 0;
  outer.updateMatrixWorld(true);
  box.setFromObject(outer);
  outer.position.set(p.at[0], p.at[1] - box.min.y - (p.sink ?? 0), p.flush ? p.at[2] - box.min.z - 0.02 : p.at[2]);
  outer.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(outer);
}
{
  const cistern = JSON.parse(readFileSync("levels/cistern.level.json", "utf8")) as LevelFile;
  const props = cistern.pieces.filter((p) => p.kit === "prop");
  let worst = 0, n = 0;
  const cases = props.map((p) => p.params as Parameters<typeof placedLikeCistern>[1] & { file: string; part?: number });
  cases.push({ file: "model:olmec", height: 3, at: [1, 0.7, -2], yaw: 0.7, tip: [0.4, -0.3], sink: 0.1 }, { file: "model:lion", across: 0.5, at: [-3, 1, 4], yaw: 2.4, flush: true });
  for (const q of cases) {
    const rec = modelOfProp(q.file)!.import!;
    const size = rec.set && rec.parts && q.part !== undefined ? rec.parts[Math.min(q.part, rec.parts.length - 1)] : rec.size!;
    const want = placedLikeCistern(size, q);
    const got = propBounds(q, rec, false)!;
    const d = Math.max(...[0, 1, 2].map((a) => Math.max(Math.abs(got.min[a] - want.min.getComponent(a)), Math.abs(got.max[a] - want.max.getComponent(a)))));
    worst = Math.max(worst, d);
    n++;
  }
  ok(`A prop's box is where cistern.ts's placing puts a box of the record's size (${n} placings: the cistern's 22, tipped, sunk, flush)`, worst < 1e-5, `worst ${worst.toExponential(2)} m`);

  // ---- the cistern: no kind, no boxes
  const { boxes, owner } = boxesOf(cistern, LEVEL_SPECIALS);
  ok("The cistern's props have no kind, so no boxes: still 308 boxes, none a prop's", boxes.length === 308 && !owner.some((o, i) => props.some((p) => p.id === o) && i < boxes.length), `${boxes.length} boxes`);
  ok("The cistern still reads and writes back byte for byte", levelText(JSON.parse(readFileSync("levels/cistern.level.json", "utf8"))) === readFileSync("levels/cistern.level.json", "utf8"));
}

// ---- kinds in a small level: the Room template with a prop in it
function withProp(kind: string | undefined, file: string, at: [number, number, number], height: number, extra: Record<string, unknown> = {}) {
  const l = roomLevel("props-test", "Props test");
  const piece = { id: "prop-1", group: "props", kit: "prop", ...(kind ? { kind } : {}), params: { file, height, at, yaw: 0, ...extra } } as unknown as Piece;
  l.pieces.push(piece);
  return l;
}
const at: [number, number, number] = [2, 0, 0];
{
  const l = withProp("static", "model:olmec", at, 1.2);
  const t = levelText(l);
  ok("A prop's kind is written and read back (the level's one writer)", levelText(JSON.parse(t)) === t && /"kit": "prop", "kind": "static"/.test(t));
  const { boxes, owner } = boxesOf(l, LEVEL_SPECIALS);
  const i = owner.indexOf("prop-1");
  const b = boxes[i];
  ok("A static prop adds one hidden box, refusing portals", i >= 0 && owner.filter((o) => o === "prop-1").length === 1 && b.kind === "hidden" && b.refuse === true, b ? `${b.min.toArray()} – ${b.max.toArray()}` : "none");
  const want = propBounds(l.pieces[l.pieces.length - 1].params as never, assetEntry("model:olmec").import)!;
  ok("…the box from the record, as placed", !!b && b.min.toArray().every((v, a) => Math.abs(v - want.min[a]) < 1e-9) && b.max.toArray().every((v, a) => Math.abs(v - want.max[a]) < 1e-9));
}
for (const [kind, file, why] of [[undefined, "model:olmec", "no kind (dressing, as before)"], ["pickup", "model:olmec", "a pick-up"], ["static", "model:ground-moss", "a model whose record says collision none"], ["hands", "model:knife", "the knife where it lies (kind hands)"]] as const) {
  const l = withProp(kind, file, at, 1.2);
  ok(`No box for ${why}`, !boxesOf(l, LEVEL_SPECIALS).owner.includes("prop-1") && propCollision(l.pieces[l.pieces.length - 1] as never) === null);
}
{
  // kind "hands": the hands draw it (the knife at a knife clip's pickup slot), so the props code doesn't load a mesh
  const l = withProp("hands", "model:knife", at, 0.03);
  const p = l.pieces[l.pieces.length - 1];
  const cistern = (JSON.parse(readFileSync("levels/cistern.level.json", "utf8")) as LevelFile).pieces.filter((x) => x.kit === "prop");
  ok("Kind hands: a kind the game has, not drawn as a prop; every cistern prop still is", isPropKind("hands") && !drawnAsProp(p as never) && cistern.every((x) => drawnAsProp(x as never)), `${cistern.length} cistern props`);
}
{
  // a hand box: the record's own box, in its frame at its record's size (here half the height, the lower half)
  const e = clone(assetEntry("model:olmec"));
  const s = e.import!.size!;
  const hand = { ...e.import!, collision: { min: [-s[0] / 2, 0, -s[2] / 2] as [number, number, number], max: [s[0] / 2, s[1] / 2, s[2] / 2] as [number, number, number] } };
  const full = propBounds({ file: "model:olmec", height: 1.2, at, yaw: 0 }, e.import)!;
  const half = propBounds({ file: "model:olmec", height: 1.2, at, yaw: 0 }, hand)!;
  ok("A hand box is used, scaled and placed with the model", Math.abs(half.max[1] - (full.min[1] + 0.6)) < 1e-6 && half.min[1] === full.min[1]);
}

// ---- the solver and the game's portals
function solidAndPortals(kind: "static" | "portals") {
  const l = withProp(kind, "model:olmec", at, 1.2);
  const R = roomFromLevel(l, LEVEL_SPECIALS);
  const r = solve({ level: l, room: R, probes: [{ name: "on it", at: [at[0], 1.2, at[2]] }, { name: "floor", at: [0, 0, 3] }] });
  const P = Object.fromEntries(r.probes.map((p) => [p.name, p]));
  const was = room.current;
  room.current = R;
  try {
    const eye = new THREE.Vector3(-2, 1.6, 0);
    const dir = new THREE.Vector3(at[0], 0.6, at[2]).sub(eye).normalize();
    const hit = raycast(eye, dir);
    const i = boxesOf(l, LEVEL_SPECIALS).owner.indexOf("prop-1");
    const lands = hit && hit.box === i ? landing(hit, dir, 0.5, []) : undefined;
    return { r, P, hitProp: !!hit && hit.box === i, lands };
  } finally {
    room.current = was;
  }
}
{
  const s = solidAndPortals("static");
  ok("Solver: a static prop is solid, a place to stand on its top", !!s.P["on it"]?.region && /prop-1/.test(s.P["on it"].region!), s.P["on it"]?.region ?? "nowhere");
  ok("Solver: its top is reached from the floor by a jump (1.2 m, under the 1.61 m jump-up)", (s.P.floor?.free ?? []).includes(s.P["on it"]?.region ?? "?"));
  ok("Game: a throw hits the static prop's box, and no portal lands on it", s.hitProp && s.lands === null);
  const p = solidAndPortals("portals");
  ok("Game: a portals prop takes a portal on its box", p.hitProp && !!p.lands);
  const faces = new Set(p.r.moves.map((m) => m.exitPiece));
  const sfaces = new Set(s.r.moves.map((m) => m.exitPiece));
  ok("Solver: it samples a portals prop's faces as portal-able, never a static one's", !sfaces.has("prop-1") && (faces.has("prop-1") || p.r.stats.spots > s.r.stats.spots), `spots ${s.r.stats.spots} → ${p.r.stats.spots}`);
}
{
  // without a kind, the same prop is no obstacle: nothing to stand on at its top
  const l = withProp(undefined, "model:olmec", at, 1.2);
  const r = solve({ level: l, room: roomFromLevel(l, LEVEL_SPECIALS), probes: [{ name: "on it", at: [at[0], 1.2, at[2]] }] });
  ok("Solver: a prop with no kind is not solid (as every prop before)", !/prop-1/.test(r.probes[0].region ?? ""), r.probes[0].region ?? "falls to the floor");
}
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
