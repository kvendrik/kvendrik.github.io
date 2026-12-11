// Kit pieces (levels M4, LEVELS.md "Kits"): the parts the cistern's code repeats, as pieces with parameters that expand
// into boxes, the only thing collision, portals and the room's meshes read. A wall with its bays and the band under its
// cornice, a row of pilasters, a slab pierced by holes (the roof), a cornice round a room, the sill and stair outside a
// doorway, a gallery on its piers, an arcade, a balcony on corbels, a row of beams, and a single pier (new). Each kit's
// arithmetic is the code's own (world.ts cisternFromCode(), frozen), step for step, so the shipped cistern's kit pieces
// expand to exactly the boxes it was built from (test/level.ts, Object.is on every number, in the same order).
//
// Each kit has: `expand` (its boxes, in order), `fields` (what the Levels page shows in its inspector, and which axis
// each number moves on, so one `move` serves every kit), `make` (a new one where you point, for the page's palette), and
// a label. No React, no renderer: the game, the page, the tests and the tools all use it.
import * as THREE from "three/webgpu";
import type { Box, Kind } from "../29-portal/world";
import type { LevelFile, V3 } from "./level";
import { propCollision } from "../shared/modelImport";

export type KitName = "wall" | "pilasters" | "slab" | "cornice" | "stair" | "gallery" | "arcade" | "balcony" | "beams" | "pier" | "prop";
// A kit piece: `kind`, `min` and `max` where the kit has a bounding box of its own (wall, slab, cornice: the page's
// handles size it), `refuse` to force every box's portal flag (left out: the kit's own rule, as the code had it),
// `floorAt` the floor its standing parts' portals sit on, and the rest of its parameters in `params`.
export type KitPiece = {
  id: string;
  group?: string;
  kit: KitName;
  kind?: Kind;
  min?: V3;
  max?: V3;
  refuse?: boolean;
  floorAt?: number;
  seeThrough?: boolean;
  params?: Record<string, unknown>;
  note?: string;
  // dressing (M7): false leaves this piece bare (no plants, moss or debris placed for it)
  dress?: boolean;
};

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, kind: Kind = "block"): Box => ({
  min: new THREE.Vector3(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)),
  max: new THREE.Vector3(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)),
  kind
});

// A slab from (x0, z0) to (x1, z1) between y0 and y1, pierced by rectangular holes (x0, x1, z0, z1 each): world.ts's
// pierced(), the same steps.
export function pierced(x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, holes: [number, number, number, number][], kind: Kind) {
  const list: Box[] = [];
  const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].filter((v) => v >= x0 && v <= x1).sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) {
    const [a, b] = [xs[i], xs[i + 1]];
    const crossing = holes.filter((h) => h[0] < b - 1e-6 && h[1] > a + 1e-6).sort((p, q) => p[2] - q[2]);
    let from = z0;
    for (const h of crossing) {
      if (h[2] > from) list.push(box(a, y0, from, b, y1, h[2], kind));
      from = Math.max(from, h[3]);
    }
    if (from < z1) list.push(box(a, y0, from, b, y1, z1, kind));
  }
  return list;
}

type P = Record<string, unknown>;
const num = (p: P, k: string, d: number) => (typeof p[k] === "number" ? (p[k] as number) : d);
const nums = (p: P, k: string): number[] => (Array.isArray(p[k]) ? (p[k] as number[]).filter((v) => typeof v === "number") : []);
const pair = (p: P, k: string, d: [number, number]): [number, number] => (Array.isArray(p[k]) && (p[k] as number[]).length === 2 ? (p[k] as [number, number]) : d);
const v3 = (p: P, k: string, d: V3): V3 => (Array.isArray(p[k]) && (p[k] as number[]).length === 3 ? (p[k] as V3) : d);

// What a kit's expansion can look up: the level (a wall's bays from its pilasters, a slab's holes from the openings).
export type KitCtx = { level: LevelFile };
const pieceById = (ctx: KitCtx, id: string) => ctx.level.pieces.find((p) => p.id === id) as KitPiece | undefined;

// A field of a kit's parameters, for the page: where it lives (`at`: "min", "max", or a key of params, "a.b" one level
// down), how it is shown, and the axis its numbers move on when the piece moves (a number, a list, a pair: each moved on
// `axis`; a point: each on its own). `axis` can depend on the piece (a row of pilasters runs along x or z).
export type FieldType = "num" | "nums" | "pair" | "v3" | "kind" | "ref" | "holes" | "text" | "axis" | "bool";
export type Field = { at: string; label: string; type: FieldType; axis?: 0 | 1 | 2 | "xyz" | "xz" | ((p: KitPiece) => 0 | 1 | 2 | undefined); hint?: string; refKit?: KitName };
export type Kit = {
  label: string;
  // one line for the palette and the inspector
  about: string;
  expand: (p: KitPiece, ctx: KitCtx) => Box[];
  fields: Field[];
  // a new one standing at `at` (x, the floor's y, z), snapped by the page
  make: (at: V3) => Omit<KitPiece, "id" | "group" | "kit">;
  // the parts whose portals sit on `floorAt` (the standing ones); the kit's own default floor
  palette?: boolean;
};

// The code's refusal rule (cisternFromCode): small or special stone takes no portal: the block kind (corbels, plinths),
// trim (cornice, skirting), hidden, and floor under the room's floor.
const ruleRefuse = (b: Box) => b.kind === "block" || b.kind === "trim" || b.kind === "hidden" || (b.kind === "floor" && b.max.y <= 0.01);

// ---- the wall: one wall box cut into its bays at the pilasters' edges, and its top band under the cornice its own box
// (cisternFromCode's split() and band), so a portal on a wall stays inside its bay, clear of the stonework.
function bays(p: KitPiece, ctx: KitCtx): { at: number[]; half: number } {
  const q = p.params ?? {};
  const b = q.bays;
  if (typeof b === "string") {
    const src = pieceById(ctx, b);
    const sp = src?.params ?? {};
    return { at: nums(sp, "at"), half: num(q, "half", num(sp, "half", 0.45)) };
  }
  return { at: Array.isArray(b) ? (b as number[]) : [], half: num(q, "half", 0.45) };
}
const wall: Kit = {
  label: "Wall",
  about: "A wall with bays: cut at its pilasters' edges (its bays from a row of pilasters, or numbers), its top band under the cornice its own box.",
  expand(p, ctx) {
    const kind = p.kind ?? "wall";
    const [x0, y0, z0] = p.min!;
    const [x1, y1, z1] = p.max!;
    const src = box(x0, y0, z0, x1, y1, z1, kind);
    const q = p.params ?? {};
    const { at, half: P } = bays(p, ctx);
    // along: the wall's long horizontal axis
    const a = src.max.x - src.min.x > src.max.z - src.min.z ? 0 : 2;
    let parts = [src];
    if (at.length) {
      const lo = src.min.getComponent(a);
      const hi = src.max.getComponent(a);
      const cuts = at.flatMap((c) => [c - P, c + P]).filter((c) => c > lo + 0.01 && c < hi - 0.01).sort((s, t) => s - t);
      const edges = [lo, ...cuts, hi];
      parts = edges.slice(1).map((e, i) => {
        const nb = box(src.min.x, src.min.y, src.min.z, src.max.x, src.max.y, src.max.z, src.kind);
        nb.min.setComponent(a, edges[i]);
        nb.max.setComponent(a, e);
        return nb;
      });
    }
    const band = typeof q.band === "number" ? q.band : 0;
    const out: Box[] = [];
    for (const b of parts) {
      if (p.floorAt !== undefined) b.floorAt = p.floorAt;
      out.push(b);
      if (!band) continue;
      const corniceAt = y1 - band;
      if (b.min.y > corniceAt - 1 || b.max.y - b.min.y < 1) continue;
      const top = box(b.min.x, corniceAt, b.min.z, b.max.x, b.max.y, b.max.z, kind);
      b.max.y = corniceAt;
      out.push(top);
    }
    return out;
  },
  fields: [
    { at: "min", label: "min", type: "v3", axis: "xyz" },
    { at: "max", label: "max", type: "v3", axis: "xyz" },
    { at: "kind", label: "kind", type: "kind" },
    { at: "bays", label: "bays", type: "ref", refKit: "pilasters", axis: (p) => (typeof p.params?.bays === "string" ? undefined : p.max![0] - p.min![0] > p.max![2] - p.min![2] ? 0 : 2), hint: "the row of pilasters it is cut round (or none)" },
    { at: "band", label: "band", type: "num", hint: "the band under the cornice, its own box (m, 0 none)" },
    { at: "floorAt", label: "floorAt", type: "num", axis: 1, hint: "the floor a portal low on it sits on" }
  ],
  make: (at) => ({ kind: "wall", min: [at[0] - 2, at[1], at[2] - 0.3], max: [at[0] + 2, at[1] + 4, at[2] + 0.3], floorAt: at[1], params: { band: 0 } }),
  palette: true
};

// ---- a row of pilasters up a wall's face: a shaft, a base and a capital each (cisternFromCode's pilaster()).
// `axis` the way the row runs (0 along x, on a north or south wall; 2 along z), `face` the wall's face, `inward` which way
// is into the room, `at` the pilasters' middles along the row, `y0` the floor they stand on, `top` where they stop (the
// cornice).
const pilasters: Kit = {
  label: "Pilasters",
  about: "A row of pilasters up a wall's face, each a shaft, a base and a capital; the walls that name it are cut into bays round them.",
  expand(p) {
    const q = p.params ?? {};
    const axis = num(q, "axis", 0) === 2 ? 2 : 0;
    const face = num(q, "face", 0);
    const inward = num(q, "inward", 1);
    const y0 = num(q, "y0", 0);
    const corniceAt = num(q, "top", 4);
    const P = num(q, "half", 0.45);
    const D = num(q, "depth", 0.3);
    const base = (q.base as { h?: number; grow?: number }) ?? {};
    const cap = (q.cap as { h?: number; grow?: number }) ?? {};
    const out: Box[] = [];
    for (const c of nums(q, "at")) {
      const o = face + inward * D;
      const shaft = axis === 0 ? box(c - P, y0, face, c + P, corniceAt, o, "accent") : box(face, y0, c - P, o, corniceAt, c + P, "accent");
      const wide = (lo: number, hi: number, grow: number, outw: number) =>
        axis === 0 ? box(c - P - grow, lo, face, c + P + grow, hi, face + inward * (D + outw), "accent") : box(face, lo, c - P - grow, face + inward * (D + outw), hi, c + P + grow, "accent");
      if (p.floorAt !== undefined) shaft.floorAt = p.floorAt;
      const bg = base.grow ?? 0.09;
      const cg = cap.grow ?? 0.07;
      out.push(shaft, wide(y0, y0 + (base.h ?? 0.42), bg, bg), wide(corniceAt - (cap.h ?? 0.36), corniceAt, cg, cg));
    }
    return out;
  },
  fields: [
    { at: "at", label: "middles", type: "nums", axis: (p) => (num(p.params ?? {}, "axis", 0) === 2 ? 2 : 0), hint: "each pilaster's middle along the wall" },
    { at: "axis", label: "runs along", type: "axis" },
    { at: "face", label: "wall face", type: "num", axis: (p) => (num(p.params ?? {}, "axis", 0) === 2 ? 0 : 2) },
    { at: "inward", label: "into room", type: "num", hint: "+1 or -1" },
    { at: "y0", label: "stands at", type: "num", axis: 1 },
    { at: "top", label: "top", type: "num", axis: 1 },
    { at: "half", label: "half width", type: "num" },
    { at: "depth", label: "stands out", type: "num" },
    { at: "floorAt", label: "floorAt", type: "num", axis: 1 }
  ],
  make: (at) => ({ floorAt: at[1], params: { axis: 0, face: at[2], inward: 1, at: [at[0] - 1.5, at[0], at[0] + 1.5], y0: at[1], top: at[1] + 4, half: 0.45, depth: 0.3 } }),
  palette: true
};

// ---- a slab pierced by holes (the roof): its holes the room's openings by id (so the sun comes down where the hole is),
// or rectangles [x0, x1, z0, z1].
const holeRects = (p: KitPiece, ctx: KitCtx): [number, number, number, number][] =>
  (Array.isArray(p.params?.holes) ? (p.params!.holes as unknown[]) : []).flatMap((h) => {
    if (typeof h === "string") {
      const o = ctx.level.room.openings.find((x) => x.id === h);
      return o && o.axis === 1 ? [[o.u[0], o.u[1], o.v[0], o.v[1]] as [number, number, number, number]] : [];
    }
    return Array.isArray(h) && h.length === 4 ? [h as [number, number, number, number]] : [];
  });
const slab: Kit = {
  label: "Slab with holes",
  about: "A slab (a roof, a floor) cut round its holes: the room's openings by name, so the sun comes down through each.",
  expand(p, ctx) {
    const [x0, y0, z0] = p.min!;
    const [x1, y1, z1] = p.max!;
    return pierced(x0, x1, z0, z1, y0, y1, holeRects(p, ctx), p.kind ?? "wall");
  },
  fields: [
    { at: "min", label: "min", type: "v3", axis: "xyz" },
    { at: "max", label: "max", type: "v3", axis: "xyz" },
    { at: "kind", label: "kind", type: "kind" },
    { at: "holes", label: "holes", type: "holes", hint: "the openings (to the sky) it is cut round" }
  ],
  make: (at) => ({ kind: "wall", min: [at[0] - 2, at[1] + 3, at[2] - 2], max: [at[0] + 2, at[1] + 3.6, at[2] + 2], params: { holes: [] } }),
  palette: true
};

// ---- a cornice round a room: four trim strips inside the walls' faces (min and max: the room's inner faces, its bottom
// and top), `depth` how far it stands out.
const cornice: Kit = {
  label: "Cornice",
  about: "A moulding round the four walls of a room, under its roof.",
  expand(p) {
    const [x0, y0, z0] = p.min!;
    const [x1, y1, z1] = p.max!;
    const d = num(p.params ?? {}, "depth", 0.24);
    const k = p.kind ?? "trim";
    return [box(x0, y0, z0, x0 + d, y1, z1, k), box(x1 - d, y0, z0, x1, y1, z1, k), box(x0, y0, z1 - d, x1, y1, z1, k), box(x0, y0, z0, x1, y1, z0 + d, k)];
  },
  fields: [
    { at: "min", label: "min", type: "v3", axis: "xyz" },
    { at: "max", label: "max", type: "v3", axis: "xyz" },
    { at: "depth", label: "stands out", type: "num" }
  ],
  make: (at) => ({ kind: "trim", min: [at[0] - 3, at[1] + 3, at[2] - 3], max: [at[0] + 3, at[1] + 3.26, at[2] + 3], params: { depth: 0.24 } }),
  palette: false
};

// ---- outside a doorway: the sill-stone, a stair of `steps` up `rise` to the ground beyond, cheek walls either side
// (world.ts's outside()). `pos` the middle of the doorway's floor line on the room's inner wall face, `normal` out of the
// room (along z). None of it takes a portal.
const stair: Kit = {
  label: "Stair out",
  about: "Outside a doorway: its sill, a stair up to the ground beyond, cheek walls either side. Takes no portal.",
  expand(p) {
    const q = p.params ?? {};
    const pos = v3(q, "pos", [0, 0, 0]);
    const normal = v3(q, "normal", [0, 0, 1]);
    const width = num(q, "width", 2.6);
    const height = num(q, "height", 3.6);
    const T = num(q, "wall", 0.6);
    const sill = num(q, "sill", 1.3);
    const run = num(q, "run", 4.1);
    const rise = num(q, "rise", 2.4);
    const steps = num(q, "steps", 12);
    const ground = num(q, "ground", 16);
    const list: Box[] = [];
    const [cx, y0, face] = pos;
    const out = normal[2];
    const x0 = cx - width / 2;
    const x1 = cx + width / 2;
    const y1 = y0 + height;
    const at = (a: number, b: number): [number, number] => [face + out * a, face + out * b];
    const add = (xa: number, ya: number, da: number, xb: number, yb: number, db: number, kind: Kind) => {
      const [za, zb] = at(da, db);
      const b = box(xa, ya, za, xb, yb, zb, kind);
      b.refuse = true;
      list.push(b);
    };
    add(x0 - 0.2, y0 - 0.5, T, x1 + 0.2, y0, T + sill, "accent");
    for (let i = 0; i < steps; i++) add(x0 - 0.2, y0 - 0.5, T + sill + (run * i) / steps, x1 + 0.2, y0 + (rise * (i + 1)) / steps, T + sill + (run * (i + 1)) / steps, "accent");
    add(x0 - 3, y0 + rise - 0.6, T + sill + run, x1 + 3, y0 + rise, T + sill + run + ground, "accent");
    for (const [a, b] of [
      [x0 - 0.8, x0 - 0.2],
      [x1 + 0.2, x1 + 0.8]
    ]) {
      add(a, y0 - 0.5, T, b, y1 + 1.2, T + sill + run * 0.5, "wall");
      add(a, y0 - 0.5, T + sill + run * 0.5, b, y0 + rise + 1.4, T + sill + run + 0.4, "wall");
    }
    return list;
  },
  fields: [
    { at: "pos", label: "doorway", type: "v3", axis: "xyz", hint: "the middle of its floor line, on the wall's inner face" },
    { at: "normal", label: "out", type: "v3", hint: "out of the room: [0, 0, 1] south, [0, 0, -1] north" },
    { at: "width", label: "width", type: "num" },
    { at: "height", label: "height", type: "num" },
    { at: "steps", label: "steps", type: "num" },
    { at: "rise", label: "rise", type: "num" },
    { at: "run", label: "run", type: "num" }
  ],
  make: (at) => ({ params: { pos: [at[0], at[1], at[2]], normal: [0, 0, 1], width: 2.6, height: 3.6, sill: 1.3, run: 4.1, rise: 2.4, steps: 12, ground: 16 } }),
  palette: true
};

// ---- the gallery: a deck along a wall, its front on a beam carried by a row of piers (open floor under it); a lintel
// from each pier back to the wall under the deck; beams over it under the roof; a parapet along its edge.
const gallery: Kit = {
  label: "Gallery",
  about: "A deck along a wall on a row of piers, lintels under it, beams over it, a parapet along its edge.",
  expand(p) {
    const q = p.params ?? {};
    const [x0, x1] = pair(q, "x", [-5, 5]);
    const wallZ = num(q, "wall", -5);
    const G = num(q, "front", -3);
    const deck = num(q, "deck", 3.9);
    const top = num(q, "top", 4.4);
    const W = num(q, "walk", 0);
    const h = num(q, "roof", 8);
    const parapet = num(q, "parapet", 5.5);
    const out: Box[] = [box(x0, deck, wallZ, x1, top, G, "accent"), box(x0, deck - 0.4, G - 0.55, x1, deck, G, "accent")];
    const piers = nums(q, "piers");
    for (const px of piers) {
      const shaft = box(px - 0.3, W, G - 0.6, px + 0.3, deck - 0.4, G - 0.05, "accent");
      shaft.floorAt = p.floorAt ?? W;
      out.push(shaft, box(px - 0.4, W, G - 0.7, px + 0.4, W + 0.3, G + 0.05, "accent"));
    }
    for (const px of piers) out.push(box(px - 0.22, deck - 0.36, wallZ, px + 0.22, deck, G - 0.55, "accent"));
    for (const bx of nums(q, "beams")) out.push(box(bx - 0.24, h - 0.55, wallZ, bx + 0.24, h, G, "accent"));
    out.push(box(x0, top, G - 0.35, x1, parapet, G, "accent"));
    return out;
  },
  fields: [
    { at: "x", label: "from, to (x)", type: "pair", axis: 0 },
    { at: "wall", label: "wall (z)", type: "num", axis: 2 },
    { at: "front", label: "front (z)", type: "num", axis: 2 },
    { at: "piers", label: "piers (x)", type: "nums", axis: 0 },
    { at: "beams", label: "beams (x)", type: "nums", axis: 0 },
    { at: "walk", label: "floor", type: "num", axis: 1 },
    { at: "deck", label: "deck under", type: "num", axis: 1 },
    { at: "top", label: "deck top", type: "num", axis: 1 },
    { at: "parapet", label: "parapet top", type: "num", axis: 1 },
    { at: "roof", label: "roof", type: "num", axis: 1 }
  ],
  make: (at) => ({ params: { x: [at[0] - 4, at[0] + 4], wall: at[2] - 2.8, front: at[2], deck: at[1] + 3.2, top: at[1] + 3.7, walk: at[1], piers: [at[0] - 3, at[0], at[0] + 3], beams: [], roof: at[1] + 7, parapet: at[1] + 4.8 } }),
  palette: true
};

// ---- an arcade: a row of piers along z between x[0] and x[1], each on a base, standing to `top`; with `low`, those
// from `low.from` on stop at `low.top` under a cap (a lintel's height).
const arcade: Kit = {
  label: "Arcade",
  about: "A row of heavy piers on bases (to the roof, or some under a lintel's cap).",
  expand(p) {
    const q = p.params ?? {};
    const [a, b] = pair(q, "x", [-0.4, 0.4]);
    const W = num(q, "walk", 0);
    const top = num(q, "top", 4);
    const low = q.low as { from: number; top: number; cap: number } | undefined;
    const out: Box[] = [];
    for (const c of nums(q, "piers")) {
      const full = !low || c < low.from;
      const shaft = box(a, W, c - 0.45, b, full ? top : low!.top, c + 0.45, "accent");
      shaft.floorAt = p.floorAt ?? W;
      out.push(shaft);
      out.push(box(a - 0.1, W, c - 0.55, b + 0.1, W + 0.38, c + 0.55, "accent"));
      if (!full) out.push(box(a - 0.1, low!.top, c - 0.55, b + 0.1, low!.cap, c + 0.55, "accent"));
    }
    return out;
  },
  fields: [
    { at: "x", label: "across (x)", type: "pair", axis: 0 },
    { at: "piers", label: "piers (z)", type: "nums", axis: 2 },
    { at: "walk", label: "floor", type: "num", axis: 1 },
    { at: "top", label: "top", type: "num", axis: 1 },
    { at: "low.from", label: "low from (z)", type: "num", axis: 2, hint: "piers from here on stop under a cap" },
    { at: "low.top", label: "low top", type: "num", axis: 1 },
    { at: "low.cap", label: "cap top", type: "num", axis: 1 }
  ],
  make: (at) => ({ params: { x: [at[0] - 0.4, at[0] + 0.4], piers: [at[2] - 2, at[2] + 2], walk: at[1], top: at[1] + 4 } }),
  palette: true
};

// ---- a balcony high on a west wall (the shrine): a slab on corbels, a low parapet round it, a plinth on it.
const balcony: Kit = {
  label: "Balcony",
  about: "A balcony on corbels high on a wall, a low parapet round it, a plinth on it (corbels and plinth take no portal).",
  expand(p) {
    const q = p.params ?? {};
    const [x0, x1] = pair(q, "x", [0, 1.5]);
    const [z0, z1] = pair(q, "z", [0, 4]);
    const top = num(q, "top", 4);
    const out: Box[] = [box(x0, top - 0.4, z0, x1, top, z1, "accent")];
    for (const c of nums(q, "corbels")) out.push(box(x0, top - 1.0, c - 0.2, x0 + 0.7, top - 0.4, c + 0.2, "block"));
    out.push(box(x1 - 0.2, top, z0, x1, top + 0.5, z1, "accent"), box(x0, top, z0, x1 - 0.2, top + 0.5, z0 + 0.2, "accent"), box(x0, top, z1 - 0.2, x1 - 0.2, top + 0.5, z1, "accent"));
    if (typeof q.plinth === "number") out.push(box(x0 + 0.25, top, q.plinth - 0.3, x0 + 0.85, top + 0.55, q.plinth + 0.3, "block"));
    return out;
  },
  fields: [
    { at: "x", label: "x (wall, edge)", type: "pair", axis: 0 },
    { at: "z", label: "z", type: "pair", axis: 2 },
    { at: "top", label: "top", type: "num", axis: 1 },
    { at: "corbels", label: "corbels (z)", type: "nums", axis: 2 },
    { at: "plinth", label: "plinth (z)", type: "num", axis: 2 }
  ],
  make: (at) => ({ params: { x: [at[0] - 0.75, at[0] + 0.75], z: [at[2] - 2, at[2] + 2], top: at[1] + 4, corbels: [at[2] - 1.5, at[2], at[2] + 1.5] } }),
  palette: true
};

// ---- a row of beams under a ceiling: each across from x[0] to x[1] (or z, with axis 0), at its middle along the row.
const beams: Kit = {
  label: "Beam row",
  about: "Beams side by side under a ceiling, each a set width.",
  expand(p) {
    const q = p.params ?? {};
    const along = num(q, "axis", 2);
    const [a0, a1] = pair(q, "across", [-2, 2]);
    const [y0, y1] = pair(q, "y", [3.4, 4]);
    const hw = num(q, "half", 0.26);
    return nums(q, "at").map((c) => (along === 2 ? box(a0, y0, c - hw, a1, y1, c + hw, p.kind ?? "accent") : box(c - hw, y0, a0, c + hw, y1, a1, p.kind ?? "accent")));
  },
  fields: [
    { at: "at", label: "middles", type: "nums", axis: (p) => (num(p.params ?? {}, "axis", 2) === 2 ? 2 : 0) },
    { at: "axis", label: "row runs along", type: "axis" },
    { at: "across", label: "span", type: "pair", axis: (p) => (num(p.params ?? {}, "axis", 2) === 2 ? 0 : 2) },
    { at: "y", label: "bottom, top", type: "pair", axis: 1 },
    { at: "half", label: "half width", type: "num" }
  ],
  make: (at) => ({ kind: "accent", params: { axis: 2, across: [at[0] - 3, at[0] + 3], y: [at[1] + 3.4, at[1] + 4], at: [at[2] - 1.5, at[2], at[2] + 1.5], half: 0.26 } }),
  palette: true
};

// ---- one pier (new): a shaft on a base, standing on the floor.
const pier: Kit = {
  label: "Pier",
  about: "One pier on a base, standing on the floor.",
  expand(p) {
    const q = p.params ?? {};
    const [x, z] = pair(q, "at", [0, 0]);
    const [w, d] = pair(q, "size", [0.8, 0.8]);
    const [y0, y1] = pair(q, "y", [0, 4]);
    const shaft = box(x - w / 2, y0, z - d / 2, x + w / 2, y1, z + d / 2, p.kind ?? "accent");
    if (y1 - y0 > 2) shaft.floorAt = p.floorAt ?? y0;
    const out = [shaft];
    const g = num(q, "base", 0.1);
    if (g > 0) out.push(box(x - w / 2 - g, y0, z - d / 2 - g, x + w / 2 + g, y0 + 0.38, z + d / 2 + g, p.kind ?? "accent"));
    return out;
  },
  fields: [
    { at: "at", label: "middle (x, z)", type: "pair", axis: "xz" },
    { at: "size", label: "size (x, z)", type: "pair" },
    { at: "y", label: "bottom, top", type: "pair", axis: 1 },
    { at: "base", label: "base grows", type: "num" },
    { at: "kind", label: "kind", type: "kind" }
  ],
  make: (at) => ({ kind: "accent", params: { at: [at[0], at[2]], size: [0.8, 0.8], y: [at[1], at[1] + 4], base: 0.1 } }),
  palette: true
};

// ---- a prop (M7): a scanned thing standing in the room (a jar, a column's drum, a fallen stone), drawn by the room's
// props code (cistern.ts). Its params are the props' own placing: the model file (and which of its meshes), its size,
// where it stands, how it is turned, tipped and sunk, its wear. Left without a `kind` (every prop before Studio M3, the
// cistern's 22) it has no boxes: nothing to walk into or throw a portal at. M3: `kind` "static" or "portals" gives it one
// hidden box (drawn by nothing, solid to walk into, as the game's other collision), from its model's import record
// (src/shared/modelImport.ts propCollision); "portals" lets that box take portals.
const prop: Kit = {
  label: "Prop",
  about: "A scanned thing in the room (a jar, a drum, a fallen stone): dressing unless its kind makes it solid.",
  expand: (p) => {
    const c = propCollision(p);
    if (!c) return [];
    const b = box(c.min[0], c.min[1], c.min[2], c.max[0], c.max[1], c.max[2], "hidden");
    if (c.refuse) b.refuse = true;
    return [b];
  },
  fields: [
    { at: "at", label: "stands at", type: "v3", axis: "xyz" },
    { at: "file", label: "model", type: "text" },
    { at: "height", label: "height", type: "num" },
    { at: "across", label: "across", type: "num" },
    { at: "yaw", label: "turned", type: "num" },
    { at: "sink", label: "sunk", type: "num" },
    { at: "wet", label: "wet", type: "num" }
  ],
  make: (at) => ({ params: { file: "antique_ceramic_vase_01", height: 0.6, at: [at[0], at[1], at[2]], yaw: 0, aged: { seed: 11 } } }),
  palette: true
};

export const KITS: Record<KitName, Kit> = { wall, pilasters, slab, cornice, stair, gallery, arcade, balcony, beams, pier, prop };
export const isKitName = (k: string): k is KitName => Object.prototype.hasOwnProperty.call(KITS, k);
export const isKit = (p: { kit: string }): p is KitPiece => isKitName(p.kit);

// A kit piece's boxes, in order, with its portal flags: the kit's own rule unless the piece forces one.
export function expandKit(p: KitPiece, ctx: KitCtx): Box[] {
  const kit = KITS[p.kit];
  const list = kit.expand(p, ctx);
  for (const b of list) {
    if (p.kit !== "stair" && p.kit !== "prop" && ruleRefuse(b)) b.refuse = true; // (M3: a prop's box says its own)
    if (p.refuse === true) b.refuse = true;
    else if (p.refuse === false) delete b.refuse;
    if (p.seeThrough) b.seeThrough = true;
  }
  return list;
}

// ---- moving a kit piece: every number of every field moved on its axis (the page's drag, arrows and gizmo)
const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
function get(p: KitPiece, at: string): unknown {
  if (at === "min" || at === "max" || at === "kind" || at === "floorAt") return p[at];
  const [a, b] = at.split(".");
  const v = p.params?.[a];
  return b ? (v as P | undefined)?.[b] : v;
}
function set(p: KitPiece, at: string, v: unknown) {
  if (at === "min" || at === "max" || at === "kind" || at === "floorAt") return void ((p as Record<string, unknown>)[at] = v);
  p.params ??= {};
  const [a, b] = at.split(".");
  if (!b) p.params[a] = v;
  else if (p.params[a] && typeof p.params[a] === "object") (p.params[a] as P)[b] = v;
}
export const fieldValue = get;
export const setField = set;
export function moveKit(p: KitPiece, d: V3) {
  const kit = KITS[p.kit];
  for (const f of kit.fields) {
    const v = get(p, f.at);
    if (v === undefined) continue;
    const ax = typeof f.axis === "function" ? f.axis(p) : f.axis;
    if (ax === undefined) continue;
    if (ax === "xz") {
      const a = v as [number, number];
      set(p, f.at, [d[0] ? r6(a[0] + d[0]) : a[0], d[2] ? r6(a[1] + d[2]) : a[1]]);
      continue;
    }
    if (ax === "xyz") set(p, f.at, (v as number[]).map((x, i) => (d[i] ? r6(x + d[i]) : x)));
    else if (typeof ax === "number" && d[ax]) {
      const m = (x: number) => r6(x + d[ax]);
      if (typeof v === "number") set(p, f.at, m(v));
      else if (Array.isArray(v)) set(p, f.at, (v as unknown[]).map((x) => (typeof x === "number" ? m(x) : x)));
    }
  }
}

// The kits the page's palette offers, in its order.
export const PALETTE: KitName[] = ["wall", "pier", "arcade", "pilasters", "slab", "beams", "gallery", "balcony", "stair", "prop"];
