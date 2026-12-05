// Levels, M4: rewrites the cistern's level file (levels/cistern.level.json) from one raw box a piece (M1) to kit pieces
// (src/ours/kits.ts): the roof one slab with its holes, each wall run one wall with its bays, the pilasters four rows,
// the cornice, the two stairs outside the doorways, the gallery, the two arcades, the shrine's balcony, the nave's beams,
// and the side chamber's parameters. Every kit piece's parameters are the code's own numbers (world.ts
// cisternFromCode(), frozen), and before anything is written each one's expansion is checked against the run of boxes
// it replaces, number for number (Object.is), in order. The raw boxes the code made one at a time stay raw (the floor,
// the block, the slab, the ledge, the skirting). Notes from the replaced boxes go on the kit piece. Written through
// levelText, the one writer.
// Run once on the M1 file (it refuses a file that already has kit pieces):
// npx esbuild tools/levelKits.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/levelKits.cjs && node tools/levelKits.cjs
import * as fs from "fs";
import * as path from "path";
import { CISTERN, LEVEL_SPECIALS, type Box } from "../src/29-portal/world";
import { boxesOf, isBox, levelText, type LevelFile, type Piece } from "../src/ours/level";
import { expandKit, type KitPiece } from "../src/ours/kits";
import { SIDE_DEFAULT } from "../src/ours/sideChamberKit";

const file = path.resolve(__dirname, "../levels/cistern.level.json");
const level = JSON.parse(fs.readFileSync(file, "utf8")) as LevelFile;
if (level.pieces.some((p) => p.kit !== "box" && !p.kit.startsWith("special:"))) throw new Error("this file already has kit pieces: nothing to do");

const { boxes, owner } = boxesOf(level, LEVEL_SPECIALS);
const C = CISTERN;
// world.ts's own steps (cisternFromCode)
const K = 0.875;
const k = (v: number) => Math.round(v * K * 100) / 100;
const x = C.hall.x;
const z = C.hall.z;
const T = 0.6;
const h = C.roof;
const W = C.walk;
const [dx0, dx1] = C.door.x;
const [dy0, dy1] = C.door.y;
const E = C.entry;
const [ex0, ex1] = [E.pos[0] - E.width / 2, E.pos[0] + E.width / 2];
const ey1 = E.pos[1] + E.height;
const arch = SIDE_DEFAULT.arch.z;
const corniceAt = h - 0.5;

type Spec = { piece: KitPiece; from: string; to: string };
const specs: Spec[] = [];
const kit = (from: string, to: string, piece: KitPiece) => specs.push({ piece, from, to });
const wallBox = (id: string, from: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, o: Partial<KitPiece> & { bays?: string; band?: number } = {}, to = from) => {
  const { bays, band, ...rest } = o;
  const params: Record<string, unknown> = {};
  if (bays) params.bays = bays;
  if (band) params.band = band;
  kit(from, to, { id, group: "walls", kit: "wall", kind: "wall", min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], ...rest, params: Object.keys(params).length ? params : undefined });
};

// The roof, pierced by its holes (the room's openings to the sky, by id, in the code's order).
kit("roof-1", "roof-16", { id: "roof", group: "shell", kit: "slab", kind: "wall", min: [-x - T, h, -z - T], max: [x + T, h + T, z + T], params: { holes: ["oculus", "collapse", "shrine-hole", "gallery-hole", "light-hole"] } });
// The walls, one wall kit a run as the code laid them out, then cut into bays round the pilasters, a band under the cornice.
wallBox("wall-w", "wall-w-1", -x - T, 0, -z - T, -x, h, z + T, { bays: "pilasters-w", band: 0.5, floorAt: W, note: "The west wall, the whole height, cut into bays round its pilasters." }, "wall-w-14");
wallBox("wall-e-n", "wall-e-1", x, 0, -z - T, x + T, h, arch[0], { bays: "pilasters-e", band: 0.5, floorAt: W, note: "The east wall north of the side chamber's arch." }, "wall-e-6");
wallBox("wall-e-s", "wall-e-7", x, 0, arch[1], x + T, h, z + T, { bays: "pilasters-e", band: 0.5, floorAt: W, note: "The east wall south of the side chamber's arch." }, "wall-e-16");
wallBox("wall-e-under", "wall-e-17", x, 0, arch[0], x + T, -T + W, arch[1], { note: "Under the side chamber's arch floor (the special piece draws the rest round the arch)." });
wallBox("wall-s-foot-w", "wall-s-1", -x, 0, z, ex0, W, z + T);
kit("wall-s-2", "wall-s-2", { id: "threshold-entry", group: "walls", kit: "wall", kind: "accent", min: [ex0, 0, z], max: [ex1, W, z + T], note: "Threshold, user, image 9: 'incredibly sudden'. Under each doorway the course is the gallery deck's stone, so the floor runs on through the door as one." });
wallBox("wall-s-foot-e", "wall-s-3", ex1, 0, z, x, W, z + T);
wallBox("wall-s-w", "wall-s-4", -x, W, z, ex0, h, z + T, { bays: "pilasters-s", band: 0.5, floorAt: W }, "wall-s-13");
wallBox("wall-s-e", "wall-s-14", ex1, W, z, x, h, z + T, { bays: "pilasters-s", band: 0.5, floorAt: W }, "wall-s-23");
wallBox("wall-s-over-entry", "wall-s-24", ex0, ey1, z, ex1, h, z + T, { bays: "pilasters-s", band: 0.5, note: "Over the entry's doorway." }, "wall-s-25");
wallBox("wall-n-foot", "wall-n-1", -x, 0, -z - T, x, C.gallery.deck, -z, { floorAt: W });
wallBox("wall-n-deck-w", "wall-n-2", -x, C.gallery.deck, -z - T, dx0, dy0, -z);
kit("wall-n-3", "wall-n-3", { id: "threshold-exit", group: "walls", kit: "wall", kind: "accent", min: [dx0, C.gallery.deck, -z - T], max: [dx1, dy0, -z], note: "The exit's threshold: the gallery deck's stone, so the floor runs on through the door." });
wallBox("wall-n-deck-e", "wall-n-4", dx1, C.gallery.deck, -z - T, x, dy0, -z);
wallBox("wall-n-top", "wall-n-5", -x, dy1, -z - T, x, h, -z, { bays: "pilasters-n", band: 0.5, note: "The north wall over the exit's doorway, to the roof." }, "wall-n-18");
wallBox("wall-n-w", "wall-n-19", -x, dy0, -z - T, dx0, dy1, -z, { bays: "pilasters-n", floorAt: C.gallery.top }, "wall-n-25");
wallBox("wall-n-e", "wall-n-26", dx1, dy0, -z - T, x, dy1, -z, { bays: "pilasters-n", floorAt: C.gallery.top });
// The pilasters (user, round 4: the walls want depth), a shaft, base and capital each, and the cornice.
const westAt = [-5.2, -1.4, 8.6].map(k);
const eastAt = [-5.2, 3.6, 8.6].map(k);
const southAt = [-7.5, -2.4, 2.4, 7.5].map(k);
const northAt = [-10.2, -4.4, 1.2].map(k);
const pil = (id: string, from: string, to: string, axis: 0 | 2, face: number, inward: number, at: number[], y0: number, floorAt?: number) =>
  kit(from, to, { id, group: "walls", kit: "pilasters", floorAt, params: { axis, face, inward, at, y0, top: corniceAt, half: 0.45, depth: 0.3 } });
pil("pilasters-w", "pilaster-w-1", "pilaster-w-3-cap", 2, -x, 1, westAt, W, W);
pil("pilasters-e", "pilaster-e-1", "pilaster-e-3-cap", 2, x, -1, eastAt, W, W);
pil("pilasters-s", "pilaster-s-1", "pilaster-s-4-cap", 0, z, -1, southAt, W, W);
pil("pilasters-n", "pilaster-n-1", "pilaster-n-3-cap", 0, -z, 1, northAt, C.gallery.top);
kit("cornice-w", "cornice-n", { id: "cornice", group: "walls", kit: "cornice", kind: "trim", min: [-x, corniceAt, -z], max: [x, corniceAt + 0.26, z], params: { depth: 0.24 } });
// Outside each doorway: its sill, the stair up to the daylight, its cheek walls.
for (const [d, D] of [["exit", C.exit], ["entry", C.entry]] as const)
  kit(`${d}-sill`, `${d}-cheek-e-high`, {
    id: `${d}-stair`,
    group: "doorways",
    kit: "stair",
    params: { pos: [...D.pos], normal: [...D.normal], width: D.width, height: D.height, wall: T, sill: 1.3, run: 4.1, rise: 2.4, steps: 12, ground: 16 }
  });
// The gallery.
const G = C.gallery;
kit("gallery-deck", "gallery-parapet", { id: "gallery", group: "gallery", kit: "gallery", params: { x: [-x, x], wall: -z, front: G.front, deck: G.deck, top: G.top, walk: W, piers: [...G.piers], beams: [-10.5, -7.5, -4.5, -1.5, 1.5, 4.5].map(k), roof: h, parapet: C.parapet } });
// The arcades: west, three piers and one to the roof; east, two to the roof and two under the ledge's lintel.
const across = (s: number) => [s * k(8.25), s * k(9.15)].sort((p, q) => p - q);
kit("arcade-w-1", "arcade-w-4-base", { id: "arcade-w", group: "arcades", kit: "arcade", params: { x: across(-1), piers: [...C.piers], walk: W, top: h } });
kit("arcade-e-1", "arcade-e-4-cap", { id: "arcade-e", group: "arcades", kit: "arcade", params: { x: across(1), piers: [...C.piers], walk: W, top: h, low: { from: C.ledgeFrom, top: 3.85, cap: 4.1 } } });
// The shrine's balcony.
kit("shrine-balcony", "shrine-plinth", { id: "shrine", group: "shrine", kit: "balcony", params: { x: [...C.shrine.x], z: [...C.shrine.z], top: C.shrine.top, corbels: [2.6, 4.65, 6.7].map(k), plinth: k(4.65) } });
// The beams across the nave.
kit("beam-1", "beam-3", { id: "nave-beams", group: "arcades", kit: "beams", kind: "accent", params: { axis: 2, across: [k(-9.15) + 0.1, x], y: [h - 0.6, h], at: C.piers.slice(1), half: 0.26 } });

// ---- check each against the boxes it replaces, then splice it in
const index = new Map(level.pieces.map((p, i) => [p.id, i]));
const boxesOfPiece = (id: string) => boxes.filter((_, i) => owner[i] === id);
const same = (a: number, b: number) => Object.is(a, b);
function diff(a: Box, b: Box): string | null {
  const ka = Object.keys(a).sort().join(), kb = Object.keys(b).sort().join();
  if (ka !== kb) return `keys ${ka} vs ${kb}`;
  for (const key of ["min", "max"] as const) for (const c of ["x", "y", "z"] as const) if (!same(a[key][c], b[key][c])) return `${key}.${c} ${a[key][c]} vs ${b[key][c]}`;
  for (const key of ["kind", "refuse", "floorAt", "seeThrough", "tag"] as const) if (a[key] !== b[key]) return `${key} ${a[key]} vs ${b[key]}`;
  return null;
}
const out: Piece[] = [];
let at = 0;
let replaced = 0;
const checks: { s: Spec; run: Piece[]; want: Box[] }[] = [];
for (const s of specs.sort((a, b) => index.get(a.from)! - index.get(b.from)!)) {
  const i0 = index.get(s.from);
  const i1 = index.get(s.to);
  if (i0 === undefined || i1 === undefined || i1 < i0) throw new Error(`no run ${s.from}..${s.to}`);
  if (i0 < at) throw new Error(`runs overlap at ${s.from}`);
  out.push(...level.pieces.slice(at, i0));
  const run = level.pieces.slice(i0, i1 + 1);
  if (!run.every(isBox)) throw new Error(`run ${s.from}..${s.to} isn't all raw boxes`);
  checks.push({ s, run, want: run.flatMap((p) => boxesOfPiece(p.id)) });
  const notes = [...new Set([s.piece.note, ...run.map((p) => p.note)].filter(Boolean))];
  if (notes.length) s.piece.note = notes.join(" ");
  out.push(s.piece);
  replaced += run.length;
  at = i1 + 1;
}
out.push(...level.pieces.slice(at));
// each kit piece against the run it replaces (in the new level: a wall finds its pilasters there)
{
  const next = { ...level, pieces: out };
  for (const { s, run, want } of checks) {
    const got = expandKit(s.piece, { level: next });
    if (got.length !== want.length) throw new Error(`${s.piece.id}: ${got.length} boxes, the run has ${want.length}`);
    got.forEach((b, j) => {
      const d = diff(b, want[j]);
      if (d) throw new Error(`${s.piece.id} box ${j}: ${d}`);
    });
    console.log(`${s.piece.id.padEnd(18)} ${s.piece.kit.padEnd(9)} ${String(got.length).padStart(3)} boxes, identical  (was ${s.from} .. ${s.to}, ${run.length} pieces)`);
  }
}
// The side chamber's parameters, on its piece.
const side = out.find((p) => p.kit === "special:side-chamber")!;
(side as { params?: unknown }).params = JSON.parse(JSON.stringify(SIDE_DEFAULT));
level.pieces = out;
level.note =
  "The cistern hall, dumped from world.ts (cisternFromCode) by tools/levelDump.ts, then factored into kit pieces (walls with bays, pilasters, the pierced roof, the gallery, the arcades…) by tools/levelKits.ts: each expands to exactly the boxes it was built from. The game builds it from this file (world.ts CISTERN_ROOM). Metres, y up, +z south, yaw 0 facing -z.";

// the whole level again: every box the same, in order
const again = boxesOf(level, LEVEL_SPECIALS).boxes;
if (again.length !== boxes.length) throw new Error(`${again.length} boxes after, ${boxes.length} before`);
again.forEach((b, i) => {
  const d = diff(b, boxes[i]);
  if (d) throw new Error(`box ${i} differs after: ${d}`);
});
const text = levelText(level);
fs.writeFileSync(file, text);
console.log(`\n${replaced} raw pieces became ${specs.length} kit pieces: ${level.pieces.length} pieces, ${again.length} boxes, all identical. Wrote ${file} (${text.length} bytes).`);
