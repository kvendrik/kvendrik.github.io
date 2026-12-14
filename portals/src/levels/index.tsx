// The workshop's Levels page (workshop/levels/, LEVELS.md): a level file edited in the game's own renderer. The outline
// on the left, the 3D view and the plan in the middle, the inspector on the right; every change goes through one edit
// path (store.ts), so it is undone, kept in this browser and exported. Its own page, built on its own
// (ws/levels/levels.js). Built on the port of Codevember Day 29 "Portal" by Adam Chernick (MIT, see LICENSE-codevember.txt).
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../ours/tuner.css";
import "./levels.css";
import { CISTERN_VIEWS } from "../29-portal/cistern";
import * as L from "./store";
import { Plan } from "./plan";
import { Bar, Foot, Inspector, Outline, PasteBox, useStore } from "./ui";
import { ReviewPanel } from "./review";
import { ExtrasIn3D, ExtrasInStage, HookPanels } from "./extras";
import "./graph"; // the level graph: levels, their links and budgets (a hook panel: LEVELS.md "Links between levels")
import { playing } from "./tools";
import { Stage, type View } from "./view";
import { viewBack } from "./play";

// The camera: the level's own views (cistern.ts CISTERN_VIEWS), and one over the whole room.
// (Under the roof, high over the way in: the roof would hide the room from above.)
const OVER: View = { id: "over", label: "The hall from high up", position: [1.5, 9.3, 9.2], target: [1.5, 1.2, -3.5], fov: 70 };

// (M6: the level's own views when it has them, `views` in the file, edited on the page: storyUi.tsx)
// (the studio: another level without views of its own has only the one from high up, over its start)
const VIEWS = (): View[] => [L.S.level.id === "cistern" ? OVER : overOf(), ...((L.S.level.views as View[] | undefined) ?? (L.S.level.id === "cistern" ? CISTERN_VIEWS : []))];
function overOf(): View {
  const s = L.S.level.room.start.feet;
  return { id: "over", label: "From high up, over the start", position: [s[0] + 6, s[1] + 9, s[2] + 9], target: [s[0], s[1], s[2] - 4], fov: 60 };
}

function Views({ view, setView }: { view: View; setView: (v: View) => void }) {
  useStore();
  return (
    <label className="lv-views">
      <span className="lv-dim">View</span>
      <select value={view.id} onChange={(e) => setView(VIEWS().find((v) => v.id === e.target.value) ?? VIEWS()[0])} aria-label="Camera view">
        {!VIEWS().some((v) => v.id === view.id) && <option value={view.id}>{view.label}</option>}
        {VIEWS().map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
      </select>
    </label>
  );
}

// Keys: undo and redo, B a box, ⌘D duplicate, Delete, arrows nudge (PageUp/PageDown up and down), G the grid, Esc lets go.
// Taken before the camera's fly keys (capture), and not while typing.
function useKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (playing()) return; // (Play has the keys: play.tsx)
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      const stop = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      if (mod && k === "z") return stop(), e.shiftKey ? L.redo() : L.undo();
      if (mod && k === "y") return stop(), L.redo();
      if (mod && k === "d") return stop(), L.duplicate();
      if (mod || e.altKey) return;
      if (k === "b") return stop(), L.addBox();
      if (k === "g") return stop(), ((L.S.coarse = !L.S.coarse), L.emit());
      if (k === "escape") return L.select(null);
      if ((k === "delete" || k === "backspace") && L.selected().length) return stop(), L.remove();
      if (!L.selectedMovable().length) return;
      const s = L.snap() * (e.shiftKey ? 10 : 1);
      const d: Record<string, [number, number, number]> = { arrowleft: [-s, 0, 0], arrowright: [s, 0, 0], arrowup: [0, 0, -s], arrowdown: [0, 0, s], pageup: [0, s, 0], pagedown: [0, -s, 0] };
      if (d[k]) {
        stop();
        L.moveBy(d[k], "nudge:" + L.S.sel.join());
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
}

// The loader covers only the 3D view: the panels work while the room is built.
function useLoaderInView() {
  useEffect(() => {
    const load = document.getElementById("load");
    const view = document.querySelector(".lv-3d");
    if (load && view) view.appendChild(load);
  }, []);
}

function App() {
  useKeys();
  useLoaderInView();
  const [view, setView] = useState<View>(VIEWS()[0]);
  useEffect(() => ((viewBack.set = setView), () => void (viewBack.set = null)), []); // (back from Play: play.tsx)
  const [paste, setPaste] = useState(false);
  return (
    <div className="lv-app">
      <Bar onPaste={() => setPaste(true)} />
      <main className="lv-main">
        <Outline />
        <section className="lv-stage">
          <div className="lv-3d">
            <Stage view={view} />
            <Views view={view} setView={setView} />
            <ExtrasIn3D />
          </div>
          <Plan />
          <ExtrasInStage />
        </section>
        <div className="lv-right">
          <Inspector />
          <ReviewPanel onView={(v) => setView(typeof v === "string" ? VIEWS().find((x) => x.id === v) ?? view : v)} />
          <HookPanels />
        </div>
      </main>
      <Foot />
      {paste && <PasteBox onClose={() => setPaste(false)} />}
    </div>
  );
}

// Handles for scripts (tests and screenshots).
Object.assign(window as unknown as Record<string, unknown>, { __levels: L });

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
