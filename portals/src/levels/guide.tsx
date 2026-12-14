// The first room, a guided walk on the Levels page (Studio M7, LEVELS.md "The first-room guide"): six short steps,
// each a small card pointing at the real control, moving on by itself when the step is done (or with Next), skippable at
// any point: New level → Draw room → Doorway → Play here → Save as check → stage Played. Where it got to and that it is
// done are kept in this browser (localStorage, which may refuse: then it simply starts again). No video, nothing new
// loaded. The bar's "Guide" opens it; the first visit offers it once, beside that button in the bar (in the bar's own
// row, so it covers nothing), and not again on later loads.
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import * as L from "./store";
import { subscribeTools, T } from "./tools";
import { lastRun, onPlayEnded, setPanelOpen } from "./hooks";
import { checksOf } from "./checks";
import "./guide.css";

const KEY = "portals-levels-guide";
type Kept = { step: number; on: boolean; done: boolean; offered: boolean; base?: number; runs?: number };
function read(): Kept {
  try {
    const k = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (k && typeof k.step === "number") return { step: k.step, on: !!k.on, done: !!k.done, offered: !!k.offered, base: k.base, runs: k.runs };
  } catch {
    /* nothing kept */
  }
  return { step: 0, on: false, done: false, offered: false };
}
const G: Kept = read();
let ver = 0;
const subs = new Set<() => void>();
function save() {
  ver++;
  for (const f of subs) f();
  try {
    localStorage.setItem(KEY, JSON.stringify(G));
  } catch {
    /* not kept */
  }
}
const useGuide = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => ver);

// what each step counts, to see it done: drawn rooms, doorway parts, runs played
const rooms = () => new Set(L.S.level.pieces.map((p) => p.group).filter((g) => /^room-\d+$/.test(g ?? ""))).size;
const doorParts = () => L.S.level.pieces.filter((p) => /-(b|over|under)(-\d+)?$/.test(p.id)).length;
let runs = 0;
onPlayEnded(() => ((runs += 1), check()));
const played = () => checksOf(L.S.level).some((c) => c.kind === "run" && c.by === "play");

// `panel`: the right column's panel its control is in, opened (for the moment) while the step is on
type Step = { title: string; say: string; at: () => HTMLElement | null; count?: () => number; done: () => boolean; panel?: string };
// the real control: by a selector, or the button that says `text` (inside `within`)
const sel = (q: string) => () => document.querySelector(q) as HTMLElement | null;
const button = (text: string, within = ".lv-app") => () => (Array.from(document.querySelectorAll(`${within} button`)) as HTMLElement[]).find((b) => b.textContent?.trim() === text) ?? null;
const STEPS: Step[] = [
  { title: "New level", say: "Open the level menu (the level's name, top left) and choose New level…: Room gives you a closed room, Blank a floor under the sky. Name it and Make it: the page opens on it.", at: sel(".lv-picker-btn"), done: () => L.isNewLevel() },
  { title: "Draw a room", say: "Draw room (R), then drag a rectangle on the plan, beside the room you have: a floor, four walls and a roof from the style's kit.", at: button("Draw room", ".lv-studio"), count: rooms, done: () => rooms() > (G.base ?? 0) },
  { title: "Cut a doorway", say: "Doorway (C), then click the wall between the two rooms, in the 3D view or on the plan: a doorway is cut through it.", at: button("Doorway", ".lv-studio"), count: doorParts, done: () => doorParts() > (G.base ?? 0) },
  { title: "Play from here", say: "Point at a floor (click the plan), then Play here (H): you are in the game at the cursor. Walk through your doorway; Esc, and Esc again, brings you back.", at: button("Play here", ".lv-studio"), count: () => runs, done: () => runs > (G.base ?? 0) },
  { title: "Save it as a check", say: "Now Play (in the bar) from the start, through the way out. Then Save as check in the Checks and stage panel: the run is kept and replayed after every change.", at: button("Save as check"), done: played, panel: "checks" },
  { title: "Stage: Played", say: "The stage, in the same panel: saving a clear run lets the level stand at Played (set it here if it isn't). The blockout has been played through; from here the look can go on. Done ends the guide.", at: () => (Array.from(document.querySelectorAll('.lv-right select[aria-label="The level\'s stage"]')) as HTMLElement[]).pop() ?? null, done: () => false, panel: "checks" }
];

function go(step: number) {
  G.step = Math.max(0, Math.min(STEPS.length, step));
  G.base = STEPS[G.step]?.count?.() ?? 0;
  if (G.step >= STEPS.length) (G.on = false), (G.done = true);
  save();
}
export function startGuide() {
  G.on = true;
  G.offered = true;
  go(L.isNewLevel() && G.step === 0 ? 1 : G.step >= STEPS.length ? 0 : G.step);
}
export function stopGuide(done = true) {
  G.on = false;
  G.offered = true;
  if (done) G.done = true;
  save();
}
// move on by itself when the step's done
function check() {
  if (!G.on) return;
  const s = STEPS[G.step];
  if (s && s.done()) go(G.step + 1);
}
L.subscribe(check);
subscribeTools(check);

// ---- the bar's button, and the first visit's offer beside it (shown on one load only: it is marked made at once)
const offerNow = !G.offered && !G.done;
let offerGone = false;
function GuideOffer() {
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...G, offered: true }));
    } catch {
      /* not kept: offered again next time */
    }
  }, []);
  return (
    <span className="lv-guide-offer" role="note">
      <span>New here? Six steps to a first room.</span>
      <button className="lv-small lv-primary" onClick={() => ((offerGone = true), startGuide())}>Show me</button>
      <button className="lv-small" onClick={() => ((offerGone = true), stopGuide(false))}>No thanks</button>
    </span>
  );
}
export function GuideButton() {
  useGuide();
  return (
    <>
      <button className={"lv-small lv-guide-btn" + (G.on ? " lv-on" : "")} aria-pressed={G.on} onClick={() => ((offerGone = true), G.on ? stopGuide(false) : startGuide())} title="A six-step guide to a first room: New level, Draw room, Doorway, Play here, Save as check, Played">
        Guide
      </button>
      {offerNow && !offerGone && !G.on && !G.done && !T.playing && <GuideOffer />}
      <GuideOverlay />
    </>
  );
}

// The control's box as you can see it: cut by the scrolling panes it sits in, null when none of it shows
function seen(el: HTMLElement | null): DOMRect | null {
  if (!el || el.offsetParent === null) return null;
  const r = el.getBoundingClientRect();
  let { left, top, right, bottom } = r;
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if (o === "visible") continue;
    const q = p.getBoundingClientRect();
    left = Math.max(left, q.left);
    top = Math.max(top, q.top);
    right = Math.min(right, q.right);
    bottom = Math.min(bottom, q.bottom);
  }
  right = Math.min(right, window.innerWidth);
  bottom = Math.min(bottom, window.innerHeight);
  if (right - left < 4 || bottom - top < 4) return null;
  return new DOMRect(left, top, right - left, bottom - top);
}

// ---- the card, by the control it points at (or low in the middle when that isn't on screen), and a ring round it
function GuideOverlay() {
  useGuide();
  useSyncExternalStore(L.subscribe, L.version);
  const [, tickN] = useState(0);
  // (follow the control as the page lays out: a light timer, only while the guide is on)
  useEffect(() => {
    if (!G.on) return;
    const t = window.setInterval(() => (check(), tickN((n) => n + 1)), 500);
    return () => window.clearInterval(t);
  }, [G.on]); // eslint-disable-line react-hooks/exhaustive-deps
  // the step's panel opened while it is on (not kept as your choice), its control brought into view once
  const step = G.on ? STEPS[G.step] : undefined;
  useEffect(() => {
    if (!step?.panel) return;
    const id = step.panel;
    setPanelOpen(id, true, false);
    // (a few tries: the panel's content may come a moment after it opens)
    const bring = () => {
      const el = step.at();
      if (el && !seen(el)) el.scrollIntoView({ block: "nearest" });
    };
    const ts = [80, 400, 1200].map((ms) => window.setTimeout(bring, ms));
    return () => (ts.forEach((t) => window.clearTimeout(t)), setPanelOpen(id, false, false));
  }, [step]);
  if (typeof document === "undefined" || !G.on) return null;
  const s = STEPS[G.step];
  if (!s) return null;
  const r = T.playing ? null : seen(s.at());
  const W = 300; // (the card's whole width: box-sizing border-box, guide.css)
  const H = 200; // (about the card's height: below the control when it fits, else above)
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const pos = r
    ? { left: Math.max(8, Math.min(vw - W - 8, r.left + r.width / 2 > vw / 2 ? r.right - W : r.left)), top: r.bottom + 10 > window.innerHeight - H ? Math.max(8, r.top - H) : r.bottom + 10 }
    : { left: Math.max(8, (vw - W) / 2), top: Math.max(8, window.innerHeight - H - 16) };
  return createPortal(
    <>
      {r && <div className="lv-guide-ring" style={{ left: r.left - 4, top: r.top - 4, width: r.width + 8, height: r.height + 8 }} aria-hidden />}
      <div className={"lv-guide-card" + (T.playing ? " lv-guide-dim" : "")} role="dialog" aria-label={`Guide, step ${G.step + 1} of ${STEPS.length}: ${s.title}`} style={{ left: pos.left, top: pos.top, width: W }}>
        <p className="lv-guide-step">
          {G.step + 1} / {STEPS.length} · <b>{s.title}</b>
        </p>
        <p className="lv-guide-say">{s.say}</p>
        {!r && !T.playing && <p className="lv-note">(Its control isn't on screen: open the panel or menu it's in.)</p>}
        <div className="lv-row">
          <button className="lv-small" disabled={G.step === 0} onClick={() => go(G.step - 1)}>Back</button>
          <button className="lv-small" onClick={() => go(G.step + 1)}>{G.step + 1 < STEPS.length ? "Next" : "Done"}</button>
          <button className="lv-small" onClick={() => stopGuide(true)}>Skip the guide</button>
        </div>
      </div>
    </>,
    document.body
  );
}
// script handle (screenshots, tests)
if (typeof window !== "undefined") Object.assign(window as unknown as Record<string, unknown>, { __levelsGuide: { G, startGuide, stopGuide, go, steps: STEPS.map((s) => s.title), lastRun } });
