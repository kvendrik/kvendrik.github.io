// Workshop timeline: the panel. Its bar (the workshop's pages, the clip, its variants, the transport, the time, the
// edits), then the clip's layers on one time axis, each drawn by its kind (layers/), and the inspector under them (the
// selected layer's or key's fields, a curve's graph, the clip's map). Drag on the ruler or a row's empty space to scrub.
// Keys: Alt+←/→ nudges the selected key or layer a frame (Shift: 10), ↑/↓ picks a layer, ⌘Z / ⇧⌘Z undo and redo.
// The panel's top edge is a handle: drag it (or focus it and use ↑/↓, Shift for bigger steps) to give the view or the
// panel more room; double-click it for the default. Shorter than its content, the panel scrolls under its bar, the
// ruler pinned at the top.
import { useCallback, useEffect, useRef, useState } from "react";
import { FPS, type Clip } from "./clip";
import * as E from "./engine";
import { Inspector, inspectorHeight } from "./fields";
import { ROWS } from "./layers";
import { editable, rowHeight, spansOf, summary } from "./layers/model";
import { moveKey, shift } from "./layers/ops";
import { ClipSwitch, CopyRow, ms, Panel, Readout, ResetLayer, Transport, useTimeline, useTimelineKeys, Variants, Where } from "./ui";
import { WsNav } from "../ours/wsNav";

const NAMES = 248;
// the panel's height: its bar (57 on one row, measured: it wraps where it has to), the ruler (28), the rows, the
// inspector
export const panelHeight = (c: Clip, bar = 57) => bar + 29 + c.layers.reduce((h, l) => h + rowHeight(l) + 1, 0) + inspectorHeight(c) + 1;
// The height the viewer gave it, kept in this browser (the same for every clip). Without one it takes what it needs,
// at most half the window, so the view keeps real room on a laptop; the view always keeps MIN_VIEW.
const HEIGHT_KEY = "workshop-animations-panel";
const MIN_VIEW = 120;
const DEFAULT_SHARE = 0.5;
const savedHeight = () => {
  try {
    const v = Number(localStorage.getItem(HEIGHT_KEY));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
};
const saveHeight = (v: number | null) => {
  try {
    if (v === null) localStorage.removeItem(HEIGHT_KEY);
    else localStorage.setItem(HEIGHT_KEY, String(Math.round(v)));
  } catch {
    /* (private window, blocked storage: it just isn't remembered) */
  }
};

export function Timeline() {
  const S = useTimeline();
  const track = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(600);
  const clip = E.current();
  const pickable = clip.layers.filter((l) => editable(l));
  const [selId, setSelId] = useState(pickable[0]?.id ?? "");
  const [selKey, setSelKey] = useState<number | null>(null);
  const setSel = (id: string, key: number | null = null) => { setSelId(id); setSelKey(key); };
  const sel = clip.layers.find((l) => l.id === selId) ?? pickable[0];
  const [barH, setBarH] = useState(57);
  const barRo = useRef<ResizeObserver | null>(null);
  const barRef = useCallback((el: HTMLDivElement | null) => {
    barRo.current?.disconnect();
    if (!el) return;
    barRo.current = new ResizeObserver(() => setBarH(Math.max(57, el.offsetHeight)));
    barRo.current.observe(el);
  }, []);
  useEffect(() => () => barRo.current?.disconnect(), []);
  // the panel's height: what the viewer dragged it to, else the default; never more than its content, never so tall
  // the view has under MIN_VIEW, never shorter than its bar
  const [given, setGiven] = useState<number | null>(savedHeight);
  const [vh, setVh] = useState(() => window.innerHeight);
  useEffect(() => {
    const on = () => setVh(window.innerHeight);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const need = panelHeight(clip, barH);
  const least = barH + 1;
  const most = Math.max(least, Math.min(need, vh - MIN_VIEW));
  const fit = (v: number) => Math.round(Math.max(least, Math.min(most, v)));
  const height = fit(given ?? Math.min(need, Math.floor(vh * DEFAULT_SHARE)));
  useEffect(() => {
    document.body.style.setProperty("--tl-panel", height + "px");
  }, [height]);
  const handle = useRef<HTMLDivElement | null>(null);
  const resizeBy = (d: number) => {
    const v = fit(height + d);
    setGiven(v);
    saveHeight(v);
  };
  const dragEdge = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    const el = ev.currentTarget;
    el.setPointerCapture(ev.pointerId);
    const y0 = ev.clientY, h0 = height;
    let last = h0;
    document.body.classList.add("tl-dragging-panel");
    const move = (p: PointerEvent) => {
      last = fit(h0 + (y0 - p.clientY));
      setGiven(last);
    };
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      document.body.classList.remove("tl-dragging-panel");
      if (last !== h0) saveHeight(last);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };
  const resetEdge = () => {
    setGiven(null);
    saveHeight(null);
  };
  // the tracks' width, measured as soon as they mount (after the game is up) and whenever it changes
  const ro = useRef<ResizeObserver | null>(null);
  const trackRef = (el: HTMLDivElement | null) => {
    if (el === track.current) return;
    ro.current?.disconnect();
    track.current = el;
    if (!el) return;
    ro.current = new ResizeObserver(() => setW(el.clientWidth));
    ro.current.observe(el);
    setW(el.clientWidth);
  };
  useEffect(() => () => ro.current?.disconnect(), []);
  useTimelineKeys((e) => {
    if (handle.current && document.activeElement === handle.current && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const step = e.shiftKey ? 80 : 16;
      if (e.key === "ArrowUp" || e.key === "PageUp") return resizeBy(e.key === "PageUp" ? 80 : step), true;
      if (e.key === "ArrowDown" || e.key === "PageDown") return resizeBy(-(e.key === "PageDown" ? 80 : step)), true;
      if (e.key === "Home") return resizeBy(-1e5), true;
      if (e.key === "End") return resizeBy(1e5), true;
      if (e.key === "Enter") return resetEdge(), true;
    }
    if ((e.metaKey || e.ctrlKey) && e.code === "KeyZ") {
      if (e.shiftKey) E.redo();
      else E.undo();
      return true;
    }
    if ((e.metaKey || e.ctrlKey) && e.code === "KeyY") return E.redo(), true;
    if (!sel) return false;
    const l = E.edit()?.[sel.id];
    if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight") && l && editable(sel)) {
      const by = ((e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 10 : 1)) / FPS;
      if (selKey !== null && selKey > 0 && l.keys) moveKey(sel, selKey, l.delay + l.keys[selKey] + by, false, "nudge:" + sel.id + selKey);
      else shift(sel, l.delay + by, false, "nudge:" + sel.id);
      return true;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const i = pickable.indexOf(sel);
      setSel(pickable[(i + (e.key === "ArrowUp" ? -1 : 1) + pickable.length) % pickable.length].id);
      return true;
    }
    return false;
  });
  const e = E.edit();
  if (!e) return null; // (before the game is up)
  const ctx = E.ctx();
  const dur = S.frames / FPS;
  const x = (t: number) => (t / dur) * w;
  const secs = (px: number) => (px / w) * dur;
  const L = spansOf(clip, e, ctx);
  const ready = S.status === "ready";

  // the playhead: drag on the ruler (or a row's empty space) to scrub
  const scrub = (ev: React.PointerEvent) => {
    if (!ready || !track.current) return;
    const r = track.current.getBoundingClientRect();
    const at = (cx: number) => E.seek(((cx - r.left) / r.width) * S.frames);
    E.play(false);
    at(ev.clientX);
    const el = ev.currentTarget as HTMLElement;
    el.setPointerCapture(ev.pointerId);
    const move = (p: PointerEvent) => at(p.clientX);
    const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  // ruler ticks: frames (when there is room), every 50 ms (100 ms on a long clip), labels every 100 ms (or 1 s)
  const ticks: JSX.Element[] = [];
  const fw = w / S.frames;
  const long = dur > 6;
  const minor = long ? 100 : 50, major = long ? 1000 : 100;
  if (fw >= 4) for (let f = 0; f <= S.frames; f++) ticks.push(<i key={"f" + f} className="tr-tick tr-tick-f" style={{ left: f * fw }} />);
  for (let m = 0; m <= dur * 1000 + 1; m += minor) {
    const big = m % major === 0;
    ticks.push(<i key={"m" + m} className={big ? "tr-tick tr-tick-big" : "tr-tick"} style={{ left: x(m / 1000) }} />);
    if (big) ticks.push(<span key={"l" + m} className="tr-tick-label" style={{ left: x(m / 1000) }}>{long ? m / 1000 + " s" : m}</span>);
  }
  const head = x(S.frame / FPS);

  return (
    <Panel>
      <div
        ref={handle}
        className="tl-edge"
        role="separator"
        aria-orientation="horizontal"
        aria-label="Panel height"
        aria-valuemin={least}
        aria-valuemax={most}
        aria-valuenow={height}
        tabIndex={0}
        title="Drag to resize · double-click to reset"
        onPointerDown={dragEdge}
        onDoubleClick={resetEdge}
      />
      <div className="tl-bar" ref={barRef}>
        <WsNav here="animations" className="tl-nav" />
        <ClipSwitch />
        <Where />
        <Variants />
        <Transport />
        <Readout />
        <span className="tl-bar-gap" />
        <CopyRow />
      </div>
      {/* the ruler, over the scrolling part, laid out as the tracks under it */}
      <div className="tr-body tr-top">
        <div className="tr-names" style={{ width: NAMES }}>
          <div className="tr-names-head tl-note">Layers · start · length</div>
        </div>
        <div className="tr-tracks">
          <div className="tr-ruler" onPointerDown={scrub} title="Drag to scrub">
            {ticks}
            <div className="tr-head-flag tl-tnum" style={{ transform: `translateX(${head}px)` }}>{ms(S.frame / FPS)}</div>
          </div>
        </div>
      </div>
      <div className="tl-scroll">
      <div className="tr-body">
        <div className="tr-names" style={{ width: NAMES }}>
          {clip.layers.map((l) => (
            <div key={l.id} className={"tr-name" + (sel?.id === l.id ? " tr-sel" : "") + (editable(l) ? "" : " tr-name-ro")} style={{ height: rowHeight(l) }} onPointerDown={() => setSel(l.id)} title={l.note}>
              <span className="tl-swatch" style={{ background: l.color }} />
              <span className="tr-name-label">{l.name}</span>
              <span className={"tr-name-sum tl-tnum" + (editable(l) && E.layerChanged(l.id) ? " tl-changed" : "")}>{summary(l, e[l.id])}</span>
              <ResetLayer layer={l} />
            </div>
          ))}
        </div>
        <div className="tr-tracks" ref={trackRef}>
          {clip.layers.map((l) => {
            const Row = ROWS[l.kind], h = rowHeight(l);
            return (
              <div key={l.id} className={"tr-row tr-row-" + l.kind + (sel?.id === l.id ? " tr-sel" : "")} style={{ height: h }} onPointerDown={scrub}>
                <Row d={l} e={e} ctx={ctx} s={L[l.id]} x={x} secs={secs} dur={dur} h={h} sel={sel?.id === l.id} selKey={sel?.id === l.id ? selKey : null} setSel={setSel} ready={ready} />
              </div>
            );
          })}
          <div className="tr-playhead" style={{ transform: `translateX(${head}px)` }} />
        </div>
      </div>
      <Inspector clip={clip} d={sel} selKey={selKey} setSel={setSel} x={x} secs={secs} w={w} dur={dur} />
      </div>
    </Panel>
  );
}
