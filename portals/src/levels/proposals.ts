// The Levels page's review loop (LEVELS.md "Change lists"), no React: an agent's proposal opened as ghosts with a
// decision per change, "Try it", the owner's pins, "Copy for Claude", and the proposals published with the site
// (levels/proposals/<level>/<n>.changes.json, listed in levels/proposals/index.json by the release). Accepting goes through
// the store's one edit path, so it is undone like any edit; a change whose `from` no longer matches is a conflict and is
// never applied by itself.
import { LEVEL_SPECIALS } from "../29-portal/world";
import { boxesOf, isBox, levelProblem, levelText, type LevelFile, type V3 } from "../ours/level";
import {
  applyChange,
  CHANGES_FORMAT,
  CHANGES_VERSION,
  changesText,
  diffLevels,
  jsonIn,
  changesProblem,
  levelRev,
  walk,
  type Change,
  type ChangeList,
  type Pin,
  type Status
} from "./changes";
import * as L from "./store";
import { bundledLevel, entryFor, startLevelId } from "../ours/levels";
// (Studio M7: the agent's role, whole-level proposals, pins with their camera)
import { LEVEL_PROPOSAL_FORMAT, proposalProblem, ROLES, variantOf, type LevelProposal, type Role } from "./levelProposal";
import type { PinView } from "./changes";

const KEEP = "portals-level-review";
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

// ---- state
export type Source = { kind: "repo"; n: string } | { kind: "paste" } | { kind: "file"; name: string };
export type Listed = { level: string; n: string; file: string; kind?: "level"; title?: string; why?: string; by?: string; views?: unknown[]; count?: number; brief?: string[]; variants?: { id: string; label: string; pairs: number | null }[] };
// (Studio M7) a whole new level proposed by an agent, open on the page as the level itself (levelProposal.ts)
export type OpenLevelProposal = { n: string; file: string; p: LevelProposal; variant: string; state: "open" | "accepted" | "rejected" };
export const R = {
  open: null as null | { list: ChangeList; source: Source },
  rejected: new Set<string>(),
  variant: "" as string, // a variant's id ("" the proposal as written)
  pins: [] as Pin[],
  pinMode: false,
  editing: "" as string, // the pin whose text is being typed
  repo: { state: "idle" as "idle" | "loading" | "ok" | "none", list: [] as Listed[], levels: [] as Listed[] },
  // (Studio M7) the whole-level proposal this level is, its variant and what the owner did with it; the role asked of an
  // agent (kept in this browser); whether the proposal's recorded route is drawn on the plan
  levelProp: null as OpenLevelProposal | null,
  role: "propose" as Role,
  showRoute: true
};
const say = (m: string) => {
  L.S.message = m;
  L.emit();
};

// ---- kept in this browser (the open proposal, its decisions, the pins); a convenience: it can be missing or refused
function keep() {
  try {
    const all = JSON.parse(localStorage.getItem(KEEP) ?? "null");
    const levels = all?.version === 1 && all.levels && typeof all.levels === "object" ? all.levels : {};
    levels[L.SHIPPED.id] = { open: R.open, rejected: [...R.rejected], variant: R.variant, pins: R.pins, levelProp: R.levelProp };
    localStorage.setItem(KEEP, JSON.stringify({ version: 1, levels }));
  } catch {
    /* not kept */
  }
}
function restore() {
  try {
    const all = JSON.parse(localStorage.getItem(KEEP) ?? "null");
    const k = all?.version === 1 ? all.levels?.[L.SHIPPED.id] : null;
    if (!k) return;
    if (Array.isArray(k.pins)) R.pins = k.pins.filter((p: Pin) => p && typeof p.id === "string" && Array.isArray(p.at));
    if (k.levelProp && !proposalProblem(k.levelProp.p) && k.levelProp.p.level === L.SHIPPED.id) R.levelProp = k.levelProp;
    if (k.open && !changesProblem(k.open.list)) {
      R.open = k.open;
      R.rejected = new Set(Array.isArray(k.rejected) ? k.rejected : []);
      R.variant = typeof k.variant === "string" ? k.variant : "";
    }
  } catch {
    /* nothing kept */
  }
}
const changed = () => (keep(), L.emit());

// ---- the open proposal: each change's standing, against the working copy (not the tried one)
// A change is "in" unless the owner dropped it (✗) or the chosen variant drops it.
export const dropped = (id: string) => R.rejected.has(id) || !!R.open?.list.variants?.find((v) => v.id === R.variant)?.drop.includes(id);
export type Row = { ch: Change; st: Status; out: "rejected" | "variant" | null };
export function rows(): Row[] {
  if (!R.open) return [];
  const { status } = walk(L.working(), R.open.list.changes, (ch) => !dropped(ch.id));
  return R.open.list.changes.map((ch) => ({ ch, st: status.get(ch.id)!, out: R.rejected.has(ch.id) ? "rejected" : dropped(ch.id) ? "variant" : null }));
}
// the working copy with every change still in applied (what Try it shows, and the ghosts' "after")
export function proposed(): LevelFile | null {
  if (!R.open) return null;
  return walk(L.working(), R.open.list.changes, (ch) => !dropped(ch.id) && ch.op !== "comment").level;
}
export const baseMatches = () => !R.open || R.open.list.base === levelRev(L.SHIPPED) || R.open.list.base === levelRev(L.working());

export function openProposal(list: ChangeList, source: Source) {
  if (list.level !== L.SHIPPED.id) return `It is for the level "${list.level}"; this page edits "${L.SHIPPED.id}"`;
  L.preview(null);
  R.open = { list: clone(list), source };
  R.rejected = new Set();
  R.variant = "";
  if (typeof history !== "undefined" && source.kind === "repo") history.replaceState(null, "", `#level=${list.level}&proposal=${source.n}`);
  changed();
  return null;
}
export function closeProposal() {
  L.preview(null);
  R.open = null;
  R.rejected = new Set();
  R.variant = "";
  if (typeof history !== "undefined" && /proposal=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
  changed();
}
// After a decision while trying: show the new "after" (any edit ends the try first).
function retry(was: boolean) {
  if (was) {
    const p = proposed();
    if (p) L.preview(p);
  }
}
// ✓ one change: through the one edit path (undoable). Comments go to the pins.
export function accept(id: string) {
  const ch = R.open?.list.changes.find((c) => c.id === id);
  if (!ch) return;
  const was = L.trying();
  R.rejected.delete(id);
  if (ch.op === "comment") {
    takeComment(ch);
  } else {
    let ok = true;
    L.edit((l) => void (ok = applyChange(l, ch)), "accept:" + id);
    if (!ok) say(`${id} doesn't apply to the level as it is now: accept the change it builds on first, or see its conflict`);
  }
  changed();
  retry(was);
}
// ✗ one change (nothing in the level changes; ✗ again takes it back)
export function reject(id: string) {
  const was = L.trying();
  if (R.rejected.has(id)) R.rejected.delete(id);
  else R.rejected.add(id);
  changed();
  if (was) {
    L.preview(null);
    retry(true);
  }
}
// Accept all: every change still in that applies, as one edit (one undo step). Conflicts stay for the owner.
export function acceptAll() {
  if (!R.open) return;
  const was = L.trying();
  const list = R.open.list.changes.filter((c) => !dropped(c.id));
  let applied = 0, conflicts = 0;
  L.edit((l) => {
    for (const ch of list) {
      if (ch.op === "comment") continue;
      if (applyChange(l, ch)) applied++;
      else conflicts++;
    }
  }, "accept-all");
  for (const ch of list) if (ch.op === "comment" && !commentState(ch)) takeComment(ch);
  say(`Accepted ${applied} change${applied === 1 ? "" : "s"}${conflicts ? `; ${conflicts} conflict${conflicts === 1 ? "" : "s"} left to look at` : ""}`);
  changed();
  retry(was);
}
export function tryIt(on: boolean) {
  if (!on) return L.preview(null);
  const p = proposed();
  if (p) L.preview(p);
}
export function setVariant(id: string) {
  const was = L.trying();
  R.variant = id;
  changed();
  if (was) {
    L.preview(null);
    retry(true);
  }
}

// ---- pins
const nextPin = () => `pin-${1 + R.pins.reduce((k, p) => Math.max(k, +(/^pin-(\d+)$/.exec(p.id)?.[1] ?? 0)), 0)}`;
// where a piece is: its box's corner (a special piece: its boxes' lowest corner)
function cornerOf(id: string, l = L.S.level): V3 | null {
  const p = l.pieces.find((x) => x.id === id);
  if (!p) return null;
  if (isBox(p)) return p.min;
  try {
    const { boxes, owner } = boxesOf(l, LEVEL_SPECIALS);
    let c: V3 | null = null;
    boxes.forEach((b, i) => {
      if (owner[i] !== id) return;
      c = c ? [Math.min(c[0], b.min.x), Math.min(c[1], b.min.y), Math.min(c[2], b.min.z)] : [b.min.x, b.min.y, b.min.z];
    });
    return c;
  } catch {
    return null;
  }
}
// Pins on a piece move with it: kept as an offset from its corner when dropped (`off`), shown from where it is now.
type KeptPin = Pin & { off?: V3 };
const r3 = (v: number) => Math.round(v * 1000) / 1000;
export function pinAt(p: Pin, l = L.S.level): V3 {
  const k = p as KeptPin;
  if (k.on && k.off) {
    const c = cornerOf(k.on, l);
    if (c) return [r3(c[0] + k.off[0]), r3(c[1] + k.off[1]), r3(c[2] + k.off[2])];
  }
  return p.at;
}
export function dropPin(at: V3, on?: string, view?: PinView) {
  const p: KeptPin = { id: nextPin(), at: at.map(r3) as V3, text: "", by: "owner" };
  if (view) p.view = { position: view.position.map(r3) as V3, target: view.target.map(r3) as V3, ...(view.fov ? { fov: Math.round(view.fov) } : {}) };
  if (on) {
    const c = cornerOf(on, L.working());
    if (c) {
      p.on = on;
      p.off = [r3(at[0] - c[0]), r3(at[1] - c[1]), r3(at[2] - c[2])];
    }
  }
  R.pins.push(p);
  R.pinMode = false;
  R.editing = p.id;
  changed();
  return p.id;
}
export function setPin(id: string, f: (p: Pin) => void) {
  const p = R.pins.find((x) => x.id === id);
  if (!p) return;
  f(p);
  changed();
}
export function removePin(id: string) {
  R.pins = R.pins.filter((p) => p.id !== id);
  if (R.editing === id) R.editing = "";
  changed();
}
export const openPins = () => R.pins.filter((p) => !p.resolved && p.text.trim());
// an agent's comment: a reply on its pin, or a pin of its own
const replyOf = (ch: Extract<Change, { op: "comment" }>) => ({ by: R.open?.list.by ?? "agent", text: ch.text });
function takeComment(ch: Extract<Change, { op: "comment" }>) {
  const pin = ch.reply ? R.pins.find((p) => p.id === ch.reply) : undefined;
  if (pin) {
    if (!pin.replies?.some((r) => r.text === ch.text)) pin.replies = [...(pin.replies ?? []), replyOf(ch)];
    return;
  }
  const at = ch.at ?? (ch.on ? cornerOf(ch.on, L.working()) : null);
  if (!at) return;
  const p: KeptPin = { id: nextPin(), at, text: ch.text, by: R.open?.list.by ?? "agent" };
  if (ch.view) p.view = ch.view;
  if (ch.on) {
    const c = cornerOf(ch.on, L.working());
    if (c) (p.on = ch.on), (p.off = [r3(at[0] - c[0]), r3(at[1] - c[1]), r3(at[2] - c[2])]);
  }
  R.pins.push(p);
}
export const commentState = (ch: Change) => (ch.op === "comment" ? (ch.reply ? R.pins.find((p) => p.id === ch.reply)?.replies?.some((r) => r.text === ch.text) : R.pins.some((p) => p.text === ch.text && p.by !== "owner")) : false);

// ---- Copy for Claude: the owner's changes since the shipped level (the repo's file, its rev the base), the open pins,
// and what was done with an open proposal; one short block to paste. Big ones go as a file (Export).
export function ownerChanges(): ChangeList {
  const c: ChangeList = { format: CHANGES_FORMAT, version: CHANGES_VERSION, level: L.SHIPPED.id, base: levelRev(L.SHIPPED), by: "owner", changes: diffLevels(L.SHIPPED, L.working()) };
  const pins = openPins().map((p) => {
    const o: Pin = { id: p.id, at: pinAt(p, L.working()), text: p.text };
    if (p.on) o.on = p.on;
    if (p.view) o.view = p.view;
    if (p.replies?.length) o.replies = p.replies;
    return o;
  });
  if (pins.length) c.pins = pins;
  if (R.open) {
    const rs = rows();
    c.review = {
      proposal: R.open.source.kind === "repo" ? `#${R.open.source.n}${R.open.list.title ? ` "${R.open.list.title}"` : ""}` : R.open.list.title ?? "pasted",
      accepted: rs.filter((r) => r.st.state === "applied" || (r.ch.op === "comment" && commentState(r.ch))).map((r) => r.ch.id),
      rejected: rs.filter((r) => r.out).map((r) => r.ch.id)
    };
  }
  return c;
}
export const BIG = 8000; // characters: past this, Copy for Claude saves a file instead
export function claudeText(c = ownerChanges()) {
  const n = c.changes.length, k = c.pins?.length ?? 0;
  const what = [n ? `${n} change${n === 1 ? "" : "s"}` : "no changes", k ? `${k} open pin${k === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ");
  return (
    `Portals Levels page, level "${c.level}": my changes since rev ${c.base} (the shipped levels/${c.level}.level.json): ${what}.` +
    `${c.review ? ` Reviewed proposal ${c.review.proposal}: kept ${c.review.accepted.join(", ") || "none"}, dropped ${c.review.rejected.join(", ") || "none"}.` : ""}\n` +
    roleText() +
    `A change list (LEVELS.md "Change lists"): apply it with port/tools/applyChanges.ts; answer pins with "comment" changes.\n` +
    changesText(c)
  );
}

// ---- (Studio M7) the role the owner asks the agent to take, and the level's brief, at the top of what Copy for Claude sends
export const ROLE_INFO: Record<Role, { label: string; about: string; line: string }> = {
  suggest: { label: "Suggest", about: "Comments only: pins and ideas, nothing changed", line: 'comments only: answer with "comment" changes (on pieces, with a camera view), change nothing in the level' },
  propose: { label: "Propose", about: "A change list for me to review", line: "a change list for review (levels/proposals/<level>/<n>.changes.json, or pasted): nothing applied until I accept it" },
  build: { label: "Build blockout", about: "A whole blockout as a level proposal", line: 'a whole blockout as a level proposal (tools/proposeLevel.ts): it passes the solver and the plan\'s intent checks, with its recorded route; variants A and B when the layout is a question. No plan yet: write it first (brief, beats, intended route, intent checks)' },
  finish: { label: "Finish", about: "Dress, light and sound the approved blockout", line: "dress, light and sound the approved blockout (props, lamps, look, sounds) as a change list: the boxes, the route and the intent checks stay as they are" }
};
const ROLE_KEY = "portals-levels-role";
try {
  const r = typeof localStorage === "undefined" ? null : localStorage.getItem(ROLE_KEY);
  if (r && (ROLES as readonly string[]).includes(r)) R.role = r as Role;
} catch {
  /* the default */
}
export function setRole(r: Role) {
  R.role = r;
  try {
    localStorage.setItem(ROLE_KEY, r);
  } catch {
    /* not kept */
  }
  L.emit();
}
export const briefOf = (l = L.working()) => (l.plan?.brief ?? []).filter((s) => s.trim());
export function roleText(l = L.working()) {
  const b = briefOf(l);
  return `What I want from you: ${ROLE_INFO[R.role].label}: ${ROLE_INFO[R.role].line}.\n` + (b.length ? `The brief (the level's plan.brief): ${b.join(" / ")}\n` : "") + rejectedText();
}
// (the studio) A level made on the page, not in the repo yet: Copy for Claude sends the whole level and how to add it
// (port/tools/addLevel.ts writes the file and its hidden line in levels/index.json).
export function newLevelText(l = L.working()) {
  const lp = R.levelProp;
  const v = lp ? variantOf(lp.p, lp.variant) : undefined;
  const asSent = !!v && levelText(v.level) === levelText(l);
  const accepted =
    lp && lp.state === "accepted" && v
      ? `I accepted proposal ${lp.p.level} #${lp.n}, variant ${v.id} ("${v.label}")${asSent ? `, as sent: add it with node tools/addLevel.cjs levels/proposals/${lp.p.level}/${lp.n}.level-proposal.json --variant ${v.id} --write` : `, with my edits: add the level below`}.\n`
      : lp && lp.state === "open" && v
        ? `This is proposal ${lp.p.level} #${lp.n}, variant ${v.id}, still under review${asSent ? "" : " (with my edits)"}.\n`
        : "";
  // accepted as sent: the proposal's file is in the repo already, so the command is all there is to send (short enough
  // to paste, not a file of the whole level)
  if (lp?.state === "accepted" && asSent)
    return (
      `Portals Levels page: a new level "${l.id}" ("${l.label}", style ${l.style ?? l.room.name}), not in the game yet.\n` +
      accepted +
      `(It writes levels/${l.id}.level.json and its hidden line in levels/index.json: ${JSON.stringify(entryFor(l))}. It plays at ?level=${l.id}.)\n`
    );
  return (
    `Portals Levels page: a new level "${l.id}" ("${l.label}", style ${l.style ?? l.room.name}), made here, not in the repo yet.\n` +
    accepted +
    roleText(l) +
    `Add it (LEVELS.md "New level"): save the level below as a file and run node tools/addLevel.cjs <file> --write from port/ ` +
    `(it writes levels/${l.id}.level.json and its hidden line in levels/index.json: ${JSON.stringify(entryFor(l))}). It plays at ?level=${l.id}.\n` +
    levelText(l)
  );
}
export const fileName = (c = ownerChanges()) => `${c.level}-${levelRev(L.working())}.changes.json`;

// ---- opening one: pasted text or a file, a change list or a whole level
export function readAny(text: string, source: Source): string | null {
  let x: unknown;
  try {
    x = jsonIn(text);
  } catch {
    return "Not JSON";
  }
  const f = (x as { format?: unknown })?.format;
  if (f === CHANGES_FORMAT) {
    const p = changesProblem(x);
    return p ?? openProposal(x as ChangeList, source);
  }
  if (f === LEVEL_PROPOSAL_FORMAT) {
    const p = proposalProblem(x);
    return p ?? (openLevelProposalFrom(x as LevelProposal, "0", source.kind === "file" ? source.name : "pasted"), null);
  }
  return L.readLevel(text.trim()[0] === "{" ? text : JSON.stringify(x));
}

// ---- proposals published with the site: levels/proposals/index.json (written by the release), each file beside it.
// Same-origin, relative to the page's <base>; the site's v.js adds ?v=<hash> to each.
const url = (p: string) => {
  const u = new URL(p, document.baseURI).href;
  const bust = (window as unknown as { __bust?: (u: string) => string }).__bust;
  return bust ? bust(u) : u;
};
export async function loadRepo() {
  R.repo.state = "loading";
  L.emit();
  try {
    const r = await fetch(url("levels/proposals/index.json"));
    if (!r.ok) throw new Error(String(r.status));
    const idx = await r.json();
    const list = (Array.isArray(idx?.proposals) ? idx.proposals : []) as Listed[];
    R.repo.list = list.filter((p) => p && p.level === L.SHIPPED.id && typeof p.file === "string" && p.kind !== "level");
    R.repo.levels = list.filter((p) => p && p.kind === "level" && typeof p.file === "string");
    R.repo.state = "ok";
  } catch {
    R.repo.list = [];
    R.repo.levels = [];
    R.repo.state = "none";
  }
  L.emit();
}
export async function openRepo(n: string) {
  const hit = R.repo.list.find((p) => p.n === n);
  const file = hit?.file ?? `levels/proposals/${L.SHIPPED.id}/${n}.changes.json`;
  try {
    const r = await fetch(url(file));
    if (!r.ok) throw new Error(`${r.status}`);
    const err = readAny(await r.text(), { kind: "repo", n });
    if (err) say(`Proposal ${n}: ${err}`);
  } catch (e) {
    say(`Couldn't load proposal ${n} (${(e as Error).message})`);
  }
}
// #level=cistern&proposal=1
async function fromHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  const n = h.get("proposal");
  if (n && /^[a-z][a-z0-9-]*\/\d+$/.test(n)) {
    const [lv, k] = n.split("/");
    if (R.levelProp && R.levelProp.p.level === lv && R.levelProp.n === k) return;
    return void openLevelProposal(lv, k);
  }
  if (!n || (h.get("level") && h.get("level") !== L.SHIPPED.id)) return;
  if (R.open?.source.kind === "repo" && R.open.source.n === n) return;
  await openRepo(n);
}

// ---- (Studio M7) whole new levels proposed by an agent (levels/proposals/<level>/<n>.level-proposal.json). Opening one
// puts its variant (A first) in this browser as a level made here, and the page opens on it: its plan, solver report,
// recorded route and shortcuts in the review panel, Play as for any level. Another variant opens in its place. Accept
// keeps it here as a hidden level and Copy for Claude says to add it (tools/addLevel.ts); Reject forgets it.
const REJECTED = "portals-levels-rejected";
const rejectedList = (): string[] => {
  try {
    const x = JSON.parse(localStorage.getItem(REJECTED) ?? "[]");
    return Array.isArray(x) ? x.filter((s) => typeof s === "string") : [];
  } catch {
    return [];
  }
};
export const isRejected = (level: string, n: string) => rejectedList().includes(`${level}/${n}`);
function rejectedText() {
  const r = rejectedList();
  return r.length ? `Level proposals I rejected: ${r.map((s) => s.replace("/", " #")).join(", ")}.\n` : "";
}
// (leave for another level without writing this one back: the page starts again there)
function reopen(id: string) {
  try {
    localStorage.setItem("portals-levels-open", id);
  } catch {
    /* the address says it */
  }
  if (typeof location !== "undefined") {
    location.hash = `level=${id}`;
    location.reload();
  }
}
// Keep the proposal for its level (its own entry in this browser's review store), then open that level.
function keepFor(id: string, lp: OpenLevelProposal) {
  try {
    const all = JSON.parse(localStorage.getItem(KEEP) ?? "null");
    const levels = all?.version === 1 && all.levels && typeof all.levels === "object" ? all.levels : {};
    levels[id] = { ...(levels[id] ?? {}), levelProp: lp };
    localStorage.setItem(KEEP, JSON.stringify({ version: 1, levels }));
  } catch {
    /* not kept: the panel won't show it */
  }
}
export async function openLevelProposal(level: string, n: string, variant?: string) {
  const hit = R.repo.levels.find((p) => p.level === level && p.n === n);
  const file = hit?.file ?? `levels/proposals/${level}/${n}.level-proposal.json`;
  let p: LevelProposal;
  try {
    const r = await fetch(url(file));
    if (!r.ok) throw new Error(`${r.status}`);
    p = JSON.parse(await r.text());
  } catch (e) {
    return say(`Couldn't load level proposal ${level} #${n} (${(e as Error).message})`);
  }
  const bad = p?.format === LEVEL_PROPOSAL_FORMAT ? proposalProblem(p) : "Not a level proposal";
  if (bad) return say(`Level proposal ${level} #${n}: ${bad}`);
  openLevelProposalFrom(p, n, file, variant);
}
// The proposal kept for a level in this browser, if any.
function keptFor(id: string): OpenLevelProposal | null {
  try {
    const lp = JSON.parse(localStorage.getItem(KEEP) ?? "null")?.levels?.[id]?.levelProp;
    return lp && !proposalProblem(lp.p) ? (lp as OpenLevelProposal) : null;
  } catch {
    return null;
  }
}
// (asked before a working copy made here is replaced; a hook for the tests)
export const ask = { confirm: (m: string) => typeof confirm === "function" && confirm(m) };
// (also for one pasted or imported: `file` is where it came from). Opened again (the menu, a `#proposal=` link) it
// reopens as it was left, its edits and Accept kept; it replaces the working copy only when `switching` (another variant,
// asked on the page) or once the owner says yes (another proposal, or another version of it, for the same level).
export function openLevelProposalFrom(p: LevelProposal, n: string, file: string, variant?: string, switching = false) {
  const v = variantOf(p, variant) ?? p.variants[0];
  const lp: OpenLevelProposal = { n, file, p, variant: v.id, state: "open" };
  if (bundledLevel(p.level)) {
    // added already: open the level as it is in the repo, the proposal beside it as the record
    keepFor(p.level, { ...lp, state: "accepted" });
    if (p.level === L.SHIPPED.id) return void ((R.levelProp = { ...lp, state: "accepted" }), changed());
    return reopen(p.level);
  }
  if (!switching && L.madeHere()[p.level]) {
    const kp = keptFor(p.level);
    const same = !!kp && kp.n === n && JSON.stringify(kp.p) === JSON.stringify(p);
    if (same && (!variant || variant === kp!.variant)) return reopen(p.level);
    const was = kp ? `${kp.p.level} #${kp.n} ${kp.variant}${kp.state === "accepted" ? ", accepted" : ""}` : `"${p.level}"`;
    const now = same ? `variant ${v.id}` : `${p.level} #${n} ${v.id}${kp?.n === n ? " (another version of it)" : ""}`;
    if (!ask.confirm(`The level ${was} is kept in this browser. Replace it with ${now}? Your edits to it${kp?.state === "accepted" ? " and your Accept" : ""} go.`)) return;
  }
  L.keepLevel(v.level, `proposal ${p.level} #${n} ${v.id}`, true);
  keepFor(p.level, lp);
  reopen(p.level);
}
// Another variant in this one's place (edits made to this one go: the foot line says so before)
export function openVariant(id: string) {
  const lp = R.levelProp;
  if (!lp || id === lp.variant) return;
  openLevelProposalFrom(lp.p, lp.n, lp.file, id, true);
}
export function acceptLevel() {
  const lp = R.levelProp;
  if (!lp) return;
  lp.state = "accepted";
  changed();
  say(`Accepted variant ${lp.variant}: "${L.S.level.label}" is a hidden level here now (the level menu has it). Copy for Claude asks an agent to add it to the game (tools/addLevel.ts).`);
}
export function rejectLevel() {
  const lp = R.levelProp;
  if (!lp) return;
  try {
    const r = rejectedList();
    if (!r.includes(`${lp.p.level}/${lp.n}`)) localStorage.setItem(REJECTED, JSON.stringify([...r, `${lp.p.level}/${lp.n}`]));
  } catch {
    /* fine */
  }
  const id = lp.p.level;
  R.levelProp = null;
  keep();
  if (bundledLevel(id)) return changed();
  L.forgetLevel(id);
  reopen(startLevelId());
}
export const levelPropVariant = () => (R.levelProp ? variantOf(R.levelProp.p, R.levelProp.variant) ?? null : null);
// whether the working copy is the variant as it was sent
export const levelPropEdited = () => {
  const v = levelPropVariant();
  return !!v && levelText(v.level) !== levelText(L.working());
};

// ---- checks an agent's list must pass before it is offered (also the apply tool's): it builds and is a level
export function builds(l: LevelFile): string | null {
  const p = levelProblem(JSON.parse(levelText(l)));
  if (p) return p;
  try {
    boxesOf(l, LEVEL_SPECIALS);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

// ---- start
restore();
if (typeof window !== "undefined" && typeof document !== "undefined") {
  loadRepo().then(fromHash);
  window.addEventListener("hashchange", () => void fromHash());
}
