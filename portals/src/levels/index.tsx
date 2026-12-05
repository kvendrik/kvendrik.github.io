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
import { Bar, Foot, Inspector, Outline, PasteBox } from "./ui";
import { Stage, type View } from "./view";

// The camera: the level's own views (cistern.ts CISTERN_VIEWS), and one over the whole room.
// (Under the roof, high over the way in: the roof would hide the room from above.)
const OVER: View = { id: "over", label: "The hall from high up", position: [1.5, 9.3, 9.2], target: [1.5, 1.2, -3.5], fov: 70 };

const VIEWS: View[] = [OVER, ...CISTERN_VIEWS];

function Views({ view, setView }: { view: View; setView: (v: View) => void }) {
  return (
    <label className="lv-views">
      <span className="lv-dim">View</span>
      <select value={view.id} onChange={(e) => setView(VIEWS.find((v) => v.id === e.target.value) ?? OVER)} aria-label="Camera view">
        {VIEWS.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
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
      if ((k === "delete" || k === "backspace") && L.selectedBoxes().length) return stop(), L.remove();
      if (!L.selectedBoxes().length) return;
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
  const [view, setView] = useState<View>(OVER);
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
          </div>
          <Plan />
        </section>
        <Inspector />
      </main>
      <Foot />
      {paste && <PasteBox onClose={() => setPaste(false)} />}
    </div>
  );
}

// Handles for scripts (tests and screenshots).
Object.assign(window as unknown as Record<string, unknown>, { __levels: L });

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
