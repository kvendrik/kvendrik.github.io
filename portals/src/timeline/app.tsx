// Workshop timeline: the page. The game fills it above the panel; a clear shield over the game keeps the mouse and keys
// from it (the timeline drives it); the clip's hint is drawn on the timeline's clock; the keys are the page's own.
import "../ours/tuner.css";
import "./timeline.css";
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import * as E from "./engine";
import { realSetTimeout } from "./clock";
import { FPS, type Clip } from "./clip";
import { Timeline } from "./timeline";
import { panelKeys, useTimeline } from "./ui";

function Shield() {
  return <div className="tl-shield" onContextMenu={(e) => e.preventDefault()} onWheel={(e) => e.stopPropagation()} />;
}

// The hint, on the timeline's clock (the game's own runs on the wall clock, so it is hidden here).
function Hint() {
  const S = useTimeline();
  if (S.status !== "ready") return null;
  const h = E.current().hint?.(E.edit(), S.frame / FPS);
  if (!h) return null;
  return (
    <div className="tl-hint" style={{ opacity: Math.max(0, Math.min(1, h.opacity)) }} aria-hidden="true">
      {h.text.startsWith("Press Q") ? <>Press <kbd>Q</kbd></> : h.text}
    </div>
  );
}
function Status() {
  const S = useTimeline();
  if (S.status === "ready") return null;
  return (
    <div className="tl-status" role="status">
      <span className="tl-spinner" aria-hidden="true" />
      {S.status === "error" ? `Couldn't start: ${S.message}` : S.message}
    </div>
  );
}

function App() {
  // Keys: ours first (window, capture), and none of them reach the game.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
      if (typing) return; // (the game ignores typing too)
      e.stopImmediatePropagation();
      if (e.type !== "keydown") return;
      const own = panelKeys();
      if (own && own(e)) { e.preventDefault(); return; }
      if (e.metaKey || e.ctrlKey) return; // (copy, reload: the browser's)
      const big = e.shiftKey ? 10 : 1;
      if (e.code === "Space") { e.preventDefault(); E.play(); }
      else if (e.code === "Comma" || (e.shiftKey && e.key === "ArrowLeft")) { e.preventDefault(); E.stepBy(-big); }
      else if (e.code === "Period" || (e.shiftKey && e.key === "ArrowRight")) { e.preventDefault(); E.stepBy(big); }
      else if (e.code === "Home") { E.play(false); E.seek(0); }
      else if (e.code === "End") { E.play(false); E.seek(E.S.frames); }
      else if (e.code === "KeyL") E.setLoop(!E.S.loop);
      else if (e.code === "Tab" || e.code === "Enter" || e.code === "Escape") { /* the page's own */ }
      else e.preventDefault();
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onKey, true);
    };
  }, []);
  return (
    <>
      <Timeline />
      <Shield />
      <Hint />
      <Status />
    </>
  );
}

export function mountTimeline(clips: Clip[]) {
  const el = document.createElement("div");
  el.id = "timeline";
  document.body.appendChild(el);
  createRoot(el).render(<App />);
  // the game's view resized (the panel): size the scene to it and draw the frame again
  const watch = () => {
    const c = document.getElementById("root");
    if (!c) return void realSetTimeout(watch, 300);
    new ResizeObserver(() => realSetTimeout(E.fitView, 40)).observe(c);
  };
  watch();
  E.boot(clips);
}
