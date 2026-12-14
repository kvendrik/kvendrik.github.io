// The Levels page's state and its one edit path (the Animations page's engine.ts pattern): the working copy of the level,
// changed only through `edit()`, which records it for undo (a drag or a slider is one step), keeps it in this browser,
// and tells the page. The shipped level (levels/<id>.level.json, bundled) is what Reset goes back to and what the
// plan's ghosts compare against. No React and no renderer here.
import shippedCistern from "../../levels/cistern.level.json";
import { CISTERN_ROOM, LEVEL_SPECIALS } from "../29-portal/world";
import { boxesOf, isBox, levelProblem, levelText, lookMigrated, type BoxPiece, type LevelFile, type Piece, type V3 } from "../ours/level";
// M4/M7/M8: kit pieces move by their params; the side chamber, lamps and props follow the working copy (levelLive.ts).
import { isKit, moveKit, type KitPiece } from "../ours/kits";
import { fillRoom } from "../ours/levelLive";
import { moveAttached, movePieceFrom, nextKitId } from "./kitOps";
// The studio: every level of the registry (levels/index.json), and new ones made here; the open one is the page's.
import { bundledLevel, entryFor, LEVEL_INDEX, startLevelId, type LevelEntry } from "../ours/levels";
import { keptIds, mandatoryProblem } from "./templates";

const LS = "portals-levels";
// (the studio) the levels made on this page, not in the repo yet: { <id>: { base: <its text as made>, from, at } }; and
// the level open last
const LS_NEW = "portals-levels-new";
const LS_OPEN = "portals-levels-open";
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const read = <T>(k: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? "null") as T | null;
  } catch {
    return null;
  }
};
type Made = Record<string, { base: string; from: string; at: number }>;
export const madeHere = (): Made => read<Made>(LS_NEW) ?? {};
// The level the page opens: `#level=<id>` in the address (a proposal's link says it too), else the one open last, else
// the game's start level. A level made here and not in the repo yet opens from this browser.
function openId(): string {
  const h = typeof location === "undefined" ? null : new URLSearchParams(location.hash.slice(1)).get("level");
  let last: string | null = null;
  try {
    last = localStorage.getItem(LS_OPEN);
  } catch {
    /* none */
  }
  for (const id of [h, last]) if (id && (bundledLevel(id) || madeHere()[id])) return id;
  return startLevelId();
}
const OPEN = openId();
const baseOf = (id: string): LevelFile | null => {
  const b = bundledLevel(id);
  if (b) return clone(b);
  const m = madeHere()[id];
  try {
    return m ? (JSON.parse(m.base) as LevelFile) : null;
  } catch {
    return null;
  }
};
// The level as it is in the repo (what Reset goes back to and the ghosts and change lists compare against); for a level
// made here, the level as it was made.
export const SHIPPED = (baseOf(OPEN) ?? clone(shippedCistern)) as unknown as LevelFile;
// A level made here, not in the repo yet (Copy for Claude sends the whole level: an agent adds it).
export const isNewLevel = () => !bundledLevel(SHIPPED.id);

export type Mode = "look" | "blockout";
export const S = {
  level: clone(SHIPPED),
  sel: [] as string[],
  coarse: false, // the 1 m grid (else 5 cm)
  mode: "look" as Mode,
  // where a new box goes: the last spot pointed at, on the plan or in the 3D view (x, y, z)
  cursor: [0, 0.7, 0] as V3,
  // the level the Look view was last built from (changes since are drawn as grey proxies until it rebuilds)
  built: null as LevelFile | null,
  buildN: 0,
  building: false,
  message: "" as string,
  // a message that stops being true by itself (Copy for Claude's "Nothing to send yet" once there is): `when` says so,
  // for that text only, and the foot line drops it
  messageGone: null as { text: string; when: () => boolean } | null,
  saved: true
};
export const snap = () => (S.coarse ? 1 : SHIPPED.grid.snap);
export const major = () => (S.coarse ? 1 : SHIPPED.grid.major);

// ---- listeners
const subs = new Set<() => void>();
let ver = 0;
export const version = () => ver;
export const subscribe = (f: () => void) => (subs.add(f), () => subs.delete(f));
export const emit = () => {
  ver++;
  for (const f of subs) f();
};

// ---- the working copy in this browser (a convenience: it can be missing or refused)
// (every level's working copy in one place: this one's written, the others kept)
function save() {
  try {
    const all = read<{ version: number; levels: Record<string, string> }>(LS);
    const levels = all?.version === 1 && all.levels ? all.levels : {};
    levels[S.level.id] = levelText(S.level);
    localStorage.setItem(LS, JSON.stringify({ version: 1, levels }));
    localStorage.setItem(LS_OPEN, S.level.id);
    S.saved = true;
  } catch {
    S.saved = false;
  }
}
function load(id = SHIPPED.id): LevelFile | null {
  try {
    const all = read<{ version: number; levels: Record<string, string> }>(LS);
    const t = all?.version === 1 ? all.levels?.[id] : null;
    if (typeof t !== "string") return null;
    // (Studio M5: a copy kept from before styles were data: its room light that is its style's own is left out)
    const l = lookMigrated(JSON.parse(t));
    if (l.id === SHIPPED.id && l.sounds === undefined && SHIPPED.sounds) l.sounds = clone(SHIPPED.sounds); // (and its sounds, now in its file)
    if (levelProblem(l)) return null;
    boxesOf(l, LEVEL_SPECIALS);
    // (the studio: a copy kept from before levels had a style takes the shipped one's, so it isn't a change)
    if (l.style === undefined && SHIPPED.style !== undefined && l.id === SHIPPED.id) {
      const { format, version, id: lid, label, ...rest } = l;
      return { format, version, id: lid, label, style: SHIPPED.style, ...rest } as LevelFile;
    }
    return l;
  } catch {
    return null;
  }
}

// ---- the game's room follows the working copy (the 3D view, raycasts and the dressing read CISTERN_ROOM)
// (the studio: the whole room, so a level that isn't the cistern is drawn as itself: levelLive.ts fillRoom)
export function syncRoom() {
  fillRoom(S.level);
}
// box i of the room -> its piece
let owners: string[] = [];
export const ownerOf = (i: number) => owners[i];
const reindex = () => (owners = boxesOf(S.level, LEVEL_SPECIALS).owner);

// ---- edits and undo
type Undo = { before: LevelFile; after: LevelFile; group?: string; at: number; sel: string[] };
const undos: Undo[] = [];
const redos: Undo[] = [];
function commit(next: LevelFile) {
  S.level = next;
  const ids = new Set(next.pieces.map((p) => p.id));
  S.sel = S.sel.filter((id) => ids.has(id));
  reindex();
  syncRoom();
  save();
  emit();
}
// "Try it" (review.ts): the level shown with a proposal applied, neither kept nor undone; any edit, undo or redo ends it.
// `working()` is the working copy itself, also while trying.
let tried: LevelFile | null = null;
export const trying = () => tried !== null;
export const working = () => tried ?? S.level;
export function preview(l: LevelFile | null) {
  if (l) {
    tried ??= S.level;
    S.level = l;
  } else if (tried) {
    S.level = tried;
    tried = null;
  } else return;
  reindex();
  syncRoom();
  emit();
}
// Change the working copy. `group` merges a run of changes (one drag, one slider) into one undo step.
export function edit(fn: (l: LevelFile) => void, group?: string) {
  preview(null);
  const before = S.level;
  const next = clone(before);
  fn(next);
  if (levelText(next) === levelText(before)) return;
  // (the studio) where you start, the way in and the way out (and a doorway's stair) never go
  const gone = mandatoryProblem(next);
  const lost = keptIds(before).filter((id) => !next.pieces.some((p) => p.id === id));
  if ((gone && !mandatoryProblem(before)) || lost.length) {
    S.message = gone ?? `${lost.join(", ")}: the way in and the way out stay (move them, don't delete them)`;
    emit();
    return;
  }
  const top = undos[undos.length - 1];
  const now = performance.now();
  if (group && top && top.group === group && now - top.at < 1500) {
    top.after = next;
    top.at = now;
  } else undos.push({ before, after: next, group, at: now, sel: [...S.sel] });
  if (undos.length > 200) undos.shift();
  redos.length = 0;
  commit(next);
}
let dragN = 0;
export const newGroup = (what: string) => `${what}#${++dragN}`;
export const canUndo = () => undos.length > 0;
export const canRedo = () => redos.length > 0;
export function undo() {
  preview(null);
  const u = undos.pop();
  if (!u) return;
  redos.push(u);
  commit(clone(u.before));
}
export function redo() {
  preview(null);
  const u = redos.pop();
  if (!u) return;
  undos.push(u);
  commit(clone(u.after));
}

// ---- selection
export function select(id: string | null, add = false) {
  if (!id) S.sel = add ? S.sel : [];
  else if (add) S.sel = S.sel.includes(id) ? S.sel.filter((x) => x !== id) : [...S.sel, id];
  else S.sel = [id];
  emit();
}
export const piece = (id: string) => S.level.pieces.find((p) => p.id === id);
export const selected = () => S.sel.map(piece).filter((p): p is Piece => !!p);
export const selectedBoxes = () => selected().filter(isBox);
// what a drag, the arrows or the gizmo move: boxes, kit pieces and the side chamber
export const movable = (p: Piece) => isBox(p) || isKit(p) || p.kit === "special:side-chamber";
export const selectedMovable = () => selected().filter(movable);

// ---- what has changed from the shipped level (the plan's ghosts)
const sameBox = (a: Piece, b: Piece) => levelText({ ...SHIPPED, pieces: [a] }) === levelText({ ...SHIPPED, pieces: [b] });
const near = (a: V3, b: V3) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
export type Change = "added" | "moved" | "changed";
export function changes() {
  const was = new Map(SHIPPED.pieces.map((p) => [p.id, p]));
  const now = new Set(S.level.pieces.map((p) => p.id));
  const of = new Map<string, Change>();
  for (const p of S.level.pieces) {
    const o = was.get(p.id);
    if (!o) of.set(p.id, "added");
    else if (!sameBox(p, o)) of.set(p.id, isBox(p) && isBox(o) && (!near(p.min, o.min) || !near(p.max, o.max)) ? "moved" : "changed");
  }
  const removed = SHIPPED.pieces.filter((p) => !now.has(p.id));
  return { of, removed, was };
}

// ---- the operations (each one edit, so each is undone, kept and exported)
const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
export const snapTo = (v: number, s = snap()) => r6(Math.round(v / s) * s);
// the next free "box-N"
function nextIds(l: LevelFile, n: number) {
  let k = 0;
  for (const p of l.pieces) {
    const m = /^box-(\d+)$/.exec(p.id);
    if (m) k = Math.max(k, +m[1]);
  }
  return Array.from({ length: n }, (_, i) => `box-${k + i + 1}`);
}
export function addBox(at: V3 = S.cursor) {
  const size = 1;
  const x = snapTo(at[0] - size / 2), z = snapTo(at[2] - size / 2), y = snapTo(at[1]);
  let id = "";
  edit((l) => {
    id = nextIds(l, 1)[0];
    const p: BoxPiece = { id, group: "added", kit: "box", kind: "accent", min: [x, y, z], max: [r6(x + size), r6(y + size), r6(z + size)] };
    l.pieces.push(p);
  });
  S.sel = [id];
  emit();
}
export function duplicate() {
  const src = selectedBoxes();
  const kits = selected().filter(isKit);
  if (!src.length && !kits.length) return;
  const d = major();
  let ids: string[] = [];
  edit((l) => {
    ids = nextIds(l, src.length);
    src.forEach((p, i) => {
      const c: BoxPiece = { ...clone(p), id: ids[i], tag: undefined, note: undefined };
      c.min = [r6(p.min[0] + d), p.min[1], r6(p.min[2] + d)];
      c.max = [r6(p.max[0] + d), p.max[1], r6(p.max[2] + d)];
      l.pieces.push(c);
    });
    // kit pieces: a copy half a metre over (its params moved), the next free "<kit>-N", added at the end
    for (const p of kits) {
      const c: KitPiece = { ...clone(p), id: nextKitId(l, p.kit), group: p.group === "props" ? "props" : "added", note: undefined };
      moveKit(c, [d, 0, d]);
      l.pieces.push(c);
      ids.push(c.id);
    }
  });
  S.sel = ids;
  emit();
}
export function remove() {
  const kept = new Set(keptIds(S.level));
  const ids = new Set(selected().filter((p) => (isBox(p) || isKit(p)) && !kept.has(p.id)).map((p) => p.id));
  if (selected().some((p) => kept.has(p.id))) {
    S.message = "The way in and the way out stay: move them, don't delete them";
    emit();
  }
  if (!ids.size) return;
  edit((l) => {
    l.pieces = l.pieces.filter((p) => !ids.has(p.id));
  });
}
// Move the selected boxes by d (each axis snapped to the grid), as one step of `group`.
// (Kit pieces move by their params, the side chamber by its middle; what is attached to a moved piece, its lamps and
// props (`on`), moves with it: kitOps.ts.)
const dragStart = new Map<string, LevelFile>();
export function moveBy(d: V3, group?: string, from?: Map<string, Piece>) {
  const ids = new Set(selectedMovable().map((p) => p.id));
  if (!ids.size) return;
  if (from && group && !dragStart.has(group)) {
    dragStart.clear();
    dragStart.set(group, clone(S.level));
  }
  const start = from && group ? dragStart.get(group) : undefined;
  edit((l) => {
    for (const p of l.pieces) {
      if (!ids.has(p.id)) continue;
      const o = (from?.get(p.id) ?? p) as Piece;
      if (isBox(p) && isBox(o)) {
        p.min = o.min.map((v, i) => (d[i] ? r6(v + d[i]) : v)) as V3;
        p.max = o.max.map((v, i) => (d[i] ? r6(v + d[i]) : v)) as V3;
      } else movePieceFrom(l, p, o, d);
    }
    moveAttached(l, start ?? clone(l), ids, d);
  }, group);
}
// One box's sides set (any of min/max per axis), never inside out, as one step of `group`.
export function setBox(id: string, fn: (p: BoxPiece) => void, group?: string) {
  edit((l) => {
    const p = l.pieces.find((x) => x.id === id);
    if (!p || !isBox(p)) return;
    fn(p);
    for (let i = 0; i < 3; i++) if (p.max[i] - p.min[i] < 0.05) p.max[i] = r6(p.min[i] + 0.05);
  }, group);
}
export function setRefuse(refuse: boolean) {
  const ids = new Set(selected().filter((p) => isBox(p) || isKit(p)).map((p) => p.id));
  edit((l) => {
    for (const p of l.pieces) if (isBox(p) && ids.has(p.id)) p.refuse = refuse || undefined;
    // a kit piece: every one of its boxes (left to the kit's own rule with the inspector's "kit's rule")
    for (const p of l.pieces) if (isKit(p) && ids.has(p.id)) p.refuse = refuse;
  });
}
export function reset() {
  edit((l) => {
    for (const k of Object.keys(l)) delete (l as Record<string, unknown>)[k];
    Object.assign(l, clone(SHIPPED));
  });
}

// ---- files: Export, Import, Copy level, Paste
export const text = () => levelText(S.level);
export function readLevel(t: string): string | null {
  let l: LevelFile;
  try {
    l = JSON.parse(t);
  } catch {
    return "Not JSON";
  }
  const p = levelProblem(l);
  if (p) return p;
  try {
    boxesOf(l, LEVEL_SPECIALS);
  } catch (e) {
    return (e as Error).message;
  }
  // (the studio) another level: it becomes that level's working copy (one not in the repo yet: a new level here), and
  // the page opens it
  if (l.id !== SHIPPED.id) {
    const m = mandatoryProblem(l);
    if (m) return m;
    keepLevel(l);
    openLevel(l.id);
    return null;
  }
  edit((cur) => {
    for (const k of Object.keys(cur)) delete (cur as Record<string, unknown>)[k];
    Object.assign(cur, l);
  });
  return null;
}
// a short hash of the text: which version of the level this is
export function rev(t = text()) {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 6);
}

// ---- the studio: the levels, a new one, opening another
export type ListedLevel = LevelEntry & { made?: boolean; edited?: boolean };
export function levelList(): ListedLevel[] {
  const all = read<{ version: number; levels: Record<string, string> }>(LS)?.levels ?? {};
  const out: ListedLevel[] = LEVEL_INDEX.levels.map((e) => ({ ...e, edited: !!all[e.id] && all[e.id] !== levelText(bundledLevel(e.id) ?? SHIPPED) }));
  for (const [id, m] of Object.entries(madeHere())) {
    if (out.some((e) => e.id === id)) continue;
    let l: LevelFile | null = null;
    try {
      l = JSON.parse(all[id] ?? m.base) as LevelFile;
    } catch {
      continue;
    }
    out.push({ ...entryFor(l), made: true });
  }
  return out;
}
// A level kept in this browser (its working copy; one not in the repo is remembered as made here, its text as it came).
// (Studio M7: `fresh` makes it anew, its text as it comes now: a proposed level's other variant, opened in its place)
export function keepLevel(l: LevelFile, from = "imported", fresh = false) {
  try {
    const all = read<{ version: number; levels: Record<string, string> }>(LS);
    const levels = all?.version === 1 && all.levels ? all.levels : {};
    levels[l.id] = levelText(l);
    localStorage.setItem(LS, JSON.stringify({ version: 1, levels }));
    if (!bundledLevel(l.id)) {
      const made = madeHere();
      if (fresh || !made[l.id]) made[l.id] = { base: levelText(l), from, at: Date.now() };
      localStorage.setItem(LS_NEW, JSON.stringify(made));
    }
  } catch {
    S.message = "This browser keeps nothing (private window?): export the level to keep it";
    emit();
  }
}
// Open another level: this one is kept, and the page starts again on that one (`#level=<id>`).
export function openLevel(id: string) {
  save();
  try {
    localStorage.setItem(LS_OPEN, id);
  } catch {
    /* the address says it */
  }
  location.hash = `level=${id}`;
  location.reload();
}
// Forget a level made here (not one in the repo): its working copy and the record that it was made.
export function forgetLevel(id: string) {
  if (bundledLevel(id)) return;
  try {
    const made = madeHere();
    delete made[id];
    localStorage.setItem(LS_NEW, JSON.stringify(made));
    const all = read<{ version: number; levels: Record<string, string> }>(LS);
    if (all?.levels) {
      delete all.levels[id];
      localStorage.setItem(LS, JSON.stringify(all));
    }
  } catch {
    /* nothing kept anyway */
  }
}
// A level's text as kept here, or as shipped (for Copy of…)
export function levelById(id: string): LevelFile | null {
  if (id === S.level.id) return clone(S.level);
  const kept = load(id);
  return kept ?? baseOf(id);
}

export const boxCount = () => ({ all: CISTERN_ROOM.boxes.length, takes: CISTERN_ROOM.boxes.filter((b) => !b.refuse && b.kind !== "hidden").length });

// ---- start: the working copy kept in this browser, if any
{
  const kept = load();
  if (kept) S.level = kept;
  reindex();
  syncRoom();
  try {
    localStorage.setItem(LS_OPEN, S.level.id);
  } catch {
    /* fine */
  }
}
