// Links between levels (the studio, M6; LEVELS.md "Links between levels"). A link joins a doorway of one level to a
// doorway of the next, the way Source joins two maps with an `info_landmark`: walk out through the one and you walk in
// through the other, your place and your look kept relative to the doorway. They live in the registry
// (levels/index.json), on the line of the level they lead out of:
//   { "id": "cistern", …, "links": [ { "from": "cistern:exit", "to": "stair-hall:entry", "oneWay": true } ] }
// `from` and `to` are "<level>:<doorway>", a doorway being one of the level's spots with a place, a normal, a width and
// a height (spots.exit, spots.entry). `oneWay` (true when left out): the way back is open only until the slab behind
// you starts to move, as in the cistern's own door loop. `flag`: the link is only followed when the game's address
// says `?links=<flag>` (a test link: the shipped game never follows it); `note`: for people.
//
// Both doorways must be the same: the same width and height and the same outside (the stair kit outside each, the
// "vestibule"): what Source asks of the space the two maps share, checked here instead of advised (`doorwayMismatch`),
// and copied across in one step (`copyVestibule`). Pure: no React, no renderer; the game (ours/linkCrossing.ts), the
// Levels page (src/levels/graph.tsx), the gate (src/levels/gate.ts linkProblem) and the checks (tools/links.ts) use it.
import type { LevelFile, V3 } from "./level";
import type { LevelEntry, LevelIndex, LevelLinkRef } from "./levels";

export type DoorRef = { level: string; door: string };
export type Doorway = { pos: V3; normal: V3; width: number; height: number };
export type LinkOf = LevelLinkRef & { flag?: string; note?: string };
// A link as the registry has it, with the level whose line holds it.
export type ListedLink = LinkOf & { owner: string; i: number };

export const REF_RE = /^([a-z][a-z0-9-]{1,39}):([A-Za-z][A-Za-z0-9_-]*)$/;
export function parseRef(s: unknown): DoorRef | null {
  const m = typeof s === "string" ? REF_RE.exec(s) : null;
  return m ? { level: m[1], door: m[2] } : null;
}
export const refText = (r: DoorRef) => `${r.level}:${r.door}`;

// Every link in the registry, in order.
export function allLinks(index: Pick<LevelIndex, "levels">): ListedLink[] {
  const out: ListedLink[] = [];
  for (const e of index.levels) (e.links ?? []).forEach((k, i) => out.push({ ...(k as LinkOf), owner: e.id, i }));
  return out;
}
// The address's link flags: `?links=test` (several: `?links=a,b`).
export function linkFlags(search = typeof location === "undefined" ? "" : location.search): string[] {
  const v = new URLSearchParams(search).get("links");
  return v ? v.split(",").map((s) => s.trim()).filter(Boolean) : [];
}
// Whether the game follows a link: one without a flag always, a flagged one only when the address names its flag.
export const linkLive = (k: LinkOf, flags: string[]) => !k.flag || flags.includes(k.flag);

// ---- doorways and what is outside them
const isV3 = (a: unknown): a is V3 => Array.isArray(a) && a.length === 3 && a.every((n) => typeof n === "number" && Number.isFinite(n));
// A level's doorway by its name: a spot with pos, normal, width and height.
export function doorwayIn(l: LevelFile | null | undefined, name: string): Doorway | null {
  const d = (l?.spots as Record<string, Partial<Doorway>> | undefined)?.[name];
  if (!d || !isV3(d.pos) || !isV3(d.normal) || typeof d.width !== "number" || typeof d.height !== "number") return null;
  return { pos: d.pos, normal: d.normal, width: d.width, height: d.height };
}
type StairParams = Record<string, unknown> & { pos?: number[]; normal?: number[] };
// The doorway's outside: the stair kit piece standing at its place (its sill, steps up to the ground, cheek walls).
export function outsideOf(l: LevelFile | null | undefined, name: string): { id: string; params: StairParams } | null {
  const d = doorwayIn(l, name);
  if (!l || !d) return null;
  for (const p of l.pieces) {
    const q = (p as { params?: StairParams }).params;
    if (p.kit !== "stair" || !q || !isV3(q.pos)) continue;
    if (q.pos.every((v, i) => Math.abs(v - d.pos[i]) < 1e-6)) return { id: p.id, params: q };
  }
  return null;
}
// What makes a doorway's outside: the stair's shape, not its place (pos, normal) nor its size (the doorway's own).
const OUTSIDE_KEYS = ["wall", "sill", "run", "rise", "steps", "ground"];
const near = (a: unknown, b: unknown) => (typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 1e-6 : JSON.stringify(a) === JSON.stringify(b));
// Why two doorways can't be joined (an empty list: they can): both there, the same width and height, the same outside.
export function doorwayMismatch(a: LevelFile | null, aName: string, b: LevelFile | null, bName: string): string[] {
  const out: string[] = [];
  const da = doorwayIn(a, aName), db = doorwayIn(b, bName);
  const an = `${a?.id ?? "?"}:${aName}`, bn = `${b?.id ?? "?"}:${bName}`;
  if (!a) out.push(`no level "${an.split(":")[0]}"`);
  else if (!da) out.push(`${an} is not a doorway (a spot with pos, normal, width and height)`);
  if (!b) out.push(`no level "${bn.split(":")[0]}"`);
  else if (!db) out.push(`${bn} is not a doorway (a spot with pos, normal, width and height)`);
  if (!da || !db) return out;
  if (!near(da.width, db.width) || !near(da.height, db.height)) out.push(`the doorways differ in size: ${an} ${da.width} × ${da.height} m, ${bn} ${db.width} × ${db.height} m`);
  const oa = outsideOf(a, aName), ob = outsideOf(b, bName);
  if (!oa || !ob) {
    if (!oa) out.push(`${an} has no stair outside it (its vestibule)`);
    if (!ob) out.push(`${bn} has no stair outside it (its vestibule)`);
    return out;
  }
  const diff = OUTSIDE_KEYS.filter((k) => !near(oa.params[k], ob.params[k]));
  if (diff.length) out.push(`the outsides differ (${diff.map((k) => `${k} ${String(oa.params[k] ?? "–")} / ${String(ob.params[k] ?? "–")}`).join(", ")})`);
  if (!near(oa.params.width, ob.params.width) || !near(oa.params.height, ob.params.height)) out.push("the stairs' openings differ from their doorways");
  return out;
}
// Copy the vestibule across: `to`'s doorway made the size of `from`'s and its stair the same shape (each kept where it
// stands, facing its own way). Returns the changed copy of `to` (or null when either doorway or stair is missing).
export function copyVestibule(from: LevelFile, fromName: string, to: LevelFile, toName: string): LevelFile | null {
  const df = doorwayIn(from, fromName), dt = doorwayIn(to, toName);
  const of = outsideOf(from, fromName), ot = outsideOf(to, toName);
  if (!df || !dt || !of || !ot) return null;
  const l = JSON.parse(JSON.stringify(to)) as LevelFile;
  const spot = (l.spots as Record<string, Doorway>)[toName];
  spot.width = df.width;
  spot.height = df.height;
  const piece = l.pieces.find((p) => p.id === ot.id) as { params: StairParams };
  for (const k of OUTSIDE_KEYS) if (of.params[k] !== undefined) piece.params[k] = JSON.parse(JSON.stringify(of.params[k]));
  piece.params.width = df.width;
  piece.params.height = df.height;
  return l;
}

// ---- a link's problems, for the gate, the graph and the checks
export type LinkFinding = { level: "error" | "warn" | "info"; code: string; message: string };
export type LinkWorld = { level: (id: string) => LevelFile | null; entry: (id: string) => LevelEntry | undefined };
// Everything wrong with a link (none: it plays). `ready(id)`: why that level isn't Ready (null: it is), when known.
export function linkFindings(k: LinkOf, w: LinkWorld, ready?: (id: string) => string | null): LinkFinding[] {
  const out: LinkFinding[] = [];
  const f = parseRef(k.from), t = parseRef(k.to);
  const name = `${k.from} → ${k.to}`;
  if (!f || !t) return [{ level: "error", code: "link-ref", message: `${name}: "from" and "to" are "<level>:<doorway>"` }];
  if (f.level === t.level) out.push({ level: "error", code: "link-self", message: `${name}: a link joins two levels (a level's own loop is its door-loop link)` });
  const a = w.level(f.level), b = w.level(t.level);
  for (const m of doorwayMismatch(a, f.door, b, t.door)) out.push({ level: "error", code: "doorway-mismatch", message: `${name}: ${m}` });
  const ea = w.entry(f.level), eb = w.entry(t.level);
  if (!eb) out.push({ level: "error", code: "link-unlisted", message: `${name}: ${t.level} is not in levels/index.json` });
  const shownFrom = !!ea && !ea.hidden;
  const stage = b?.stage ?? eb?.stage ?? "Blockout";
  const why = ready ? ready(t.level) : stage === "Ready" ? null : `${t.level} is at ${stage}`;
  if (why && shownFrom && !k.flag) out.push({ level: "error", code: "link-not-ready", message: `${name}: a shown level links only to a level at Ready (${why})` });
  else if (why) out.push({ level: "info", code: "link-test", message: `${name}: ${t.level} isn't Ready (${why}); allowed, ${k.flag ? `followed only with ?links=${k.flag}` : "both levels are hidden"}` });
  if (eb?.hidden && shownFrom && !k.flag && !why) out.push({ level: "warn", code: "link-hidden", message: `${name}: leads from a shown level into a hidden one` });
  return out;
}

// ---- the landmark: where a place by one doorway lands by the other (Source's info_landmark)
// A doorway's frame: its middle on the threshold, x along it, y up, z out of the room. The landmark is the upright line
// `beyond` metres out of each threshold (the door loop's portals hang 0.6 m out, doorLoop.ts BEYOND): a point by the one
// lands by the other turned round it (you walk out of the one and in through the other), so a point on that plane stays
// on it, one a hand's breadth past it comes in a hand's breadth short of it; the height over the threshold is kept.
export function landmarkPoint(from: Doorway, to: Doorway, p: V3, beyond = 0): V3 {
  const fa = Math.atan2(from.normal[0], from.normal[2]);
  const ta = Math.atan2(to.normal[0], to.normal[2]);
  // the point in from's frame (z out, x right looking out)
  const dx = p[0] - from.pos[0], dy = p[1] - from.pos[1], dz = p[2] - from.pos[2];
  const c = Math.cos(fa), s = Math.sin(fa);
  const lz = dx * s + dz * c, lx = dx * c - dz * s;
  // into to's frame, turned round (out of the one is in through the other)
  const c2 = Math.cos(ta), s2 = Math.sin(ta);
  const z2 = 2 * beyond - lz, x2 = -lx;
  return [to.pos[0] + x2 * c2 + z2 * s2, to.pos[1] + dy, to.pos[2] - x2 * s2 + z2 * c2];
}
// The turn a look takes through the link (radians, added to the yaw).
export function landmarkTurn(from: Doorway, to: Doorway) {
  return Math.atan2(to.normal[0], to.normal[2]) - Math.atan2(from.normal[0], from.normal[2]) + Math.PI;
}
