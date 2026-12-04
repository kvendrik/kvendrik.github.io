// Workshop timeline: the panel. As After Effects' layer bars: a ruler with a playhead you drag; under it one bar per
// layer of the clip, on one time axis. Drag a bar (or one of its marks) to shift it, drag its right edge to stretch it
// (its left edge moves the start and keeps the end). Diamonds are each layer's moments; a layer with a curve (the
// portal's open-ness) carries it on its bar. Snaps to frames (Shift: 1 ms).
import { useEffect, useRef, useState } from "react";
import * as E from "./engine";
import { FPS, type Clip, type LayerDef } from "./clip";
import { ClipSwitch, CopyRow, layerSummary, lengthOf, ms, Panel, Readout, ResetLayer, setLength, shiftLayer, Transport, useTimeline, useTimelineKeys } from "./ui";

const NAMES = 248;
// a row: taller with keys or a curve to show, short when read-only
const rowHeight = (l: LayerDef) => (!l.editable ? 24 : l.keyNames || l.curve ? 40 : 32);
// the panel's height: its bar (56), the ruler (28), the rows, and room under them
export const panelHeight = (c: Clip) => 57 + 29 + c.layers.reduce((h, l) => h + rowHeight(l) + 1, 0) + 44;

export function Timeline() {
  const S = useTimeline();
  const track = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(600);
  const clip = E.current();
  const editable = clip.layers.filter((l) => l.editable);
  const [selId, setSel] = useState(editable[0]?.id ?? "");
  const sel = clip.layers.find((l) => l.id === selId) ?? editable[0];
  useEffect(() => {
    document.body.style.setProperty("--tl-panel", panelHeight(clip) + "px");
  }, [clip]);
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
    if (!sel) return false;
    if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      const by = (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 10 : 1);
      shiftLayer(sel, E.edit()[sel.id].delay + by / FPS);
      return true;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const i = editable.indexOf(sel);
      setSel(editable[(i + (e.key === "ArrowUp" ? -1 : 1) + editable.length) % editable.length].id);
      return true;
    }
    return false;
  });
  if (!E.edit()) return null; // (before the game is up)
  const dur = S.frames / FPS;
  const x = (t: number) => (t / dur) * w;
  const L = clip.spans(E.edit());
  const ready = S.status === "ready";

  // the playhead: drag on the ruler (or a track's empty space) to scrub
  const scrub = (e: React.PointerEvent) => {
    if (!ready || !track.current) return;
    const r = track.current.getBoundingClientRect();
    const at = (cx: number) => E.seek(((cx - r.left) / r.width) * S.frames);
    E.play(false);
    at(e.clientX);
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => at(ev.clientX);
    const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };
  // a bar: shift (body), stretch (right edge), trim the start keeping the end (left edge)
  const drag = (layer: LayerDef, mode: "move" | "end" | "start") => (e: React.PointerEvent) => {
    e.stopPropagation();
    setSel(layer.id);
    if (!ready || !layer.editable) return;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const x0 = e.clientX, d0 = E.edit()[layer.id].delay, len0 = lengthOf(layer), end0 = d0 + len0;
    const secs = (cx: number) => ((cx - x0) / w) * dur;
    document.body.classList.add("tl-dragging-" + mode);
    const move = (ev: PointerEvent) => {
      const dt = secs(ev.clientX), free = ev.shiftKey;
      if (mode === "move") shiftLayer(layer, d0 + dt, free);
      else if (mode === "end") setLength(layer, len0 + dt, free);
      else {
        const start = Math.max(0, Math.min(end0 - 2 / FPS, d0 + dt));
        const snapped = free ? start : Math.round(start * FPS) / FPS;
        E.setEdits((x) => { x[layer.id].delay = snapped; });
        setLength(layer, end0 - snapped, free);
      }
    };
    const up = () => {
      document.body.classList.remove("tl-dragging-" + mode);
      el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  // ruler ticks: frames (when there is room), every 50 ms, labels every 100 ms
  const ticks: JSX.Element[] = [];
  const fw = w / S.frames;
  if (fw >= 4) for (let f = 0; f <= S.frames; f++) ticks.push(<i key={"f" + f} className="tr-tick tr-tick-f" style={{ left: f * fw }} />);
  for (let m = 0; m <= dur * 1000 + 1; m += 50) {
    const big = m % 100 === 0;
    ticks.push(<i key={"m" + m} className={big ? "tr-tick tr-tick-big" : "tr-tick"} style={{ left: x(m / 1000) }} />);
    if (big) ticks.push(<span key={"l" + m} className="tr-tick-label" style={{ left: x(m / 1000) }}>{m}</span>);
  }
  const head = x(S.frame / FPS);
  const curvePts = (l: LayerDef, h: number) => {
    const c = l.curve!(E.edit(), dur + 0.05);
    return c.values.slice(0, c.until ?? c.values.length).map((v, f) => `${x(f / FPS).toFixed(1)},${(h - 8 - Math.min(1.15, v) * (h - 16)).toFixed(1)}`).join(" ");
  };
  // a gesture stretched as a whole says by how much
  const speedOf = (l: LayerDef) => {
    const f = E.baseEdit()[l.id].dur / lengthOf(l);
    return Math.abs(f - 1) > 0.002 ? ` · ${f.toFixed(2)}×` : "";
  };

  return (
    <Panel>
      <div className="tl-bar">
        <ClipSwitch />
        <Transport />
        <Readout />
        <span className="tl-bar-gap" />
        <CopyRow />
      </div>
      <div className="tr-body">
        <div className="tr-names" style={{ width: NAMES }}>
          <div className="tr-names-head tl-note">Layers · offset · length</div>
          {clip.layers.map((l) => (
            <div key={l.id} className={"tr-name" + (sel?.id === l.id ? " tr-sel" : "")} style={{ height: rowHeight(l) }} onPointerDown={() => l.editable && setSel(l.id)} title={l.note}>
              <span className="tl-swatch" style={{ background: l.color }} />
              <span className="tr-name-label">{l.name}</span>
              <span className={"tr-name-sum tl-tnum" + (l.editable && E.layerChanged(l.id) ? " tl-changed" : "")}>{layerSummary(l)}</span>
              <ResetLayer layer={l} />
            </div>
          ))}
        </div>
        <div className="tr-tracks" ref={trackRef}>
          <div className="tr-ruler" onPointerDown={scrub} title="Drag to scrub">
            {ticks}
            <div className="tr-head-flag tl-tnum" style={{ transform: `translateX(${head}px)` }}>{ms(S.frame / FPS)}</div>
          </div>
          {clip.layers.map((l) => {
            const s = L[l.id], h = rowHeight(l);
            const len = l.editable ? lengthOf(l) : s.end - s.start;
            const solidEnd = s.start + len;
            return (
              <div key={l.id} className={"tr-row" + (sel?.id === l.id ? " tr-sel" : "")} style={{ height: h }} onPointerDown={scrub}>
                {s.end > solidEnd + 0.001 && <div className="tr-tail" style={{ left: x(solidEnd), width: x(s.end) - x(solidEnd), background: l.color }} />}
                <div
                  className={"tr-bar" + (l.editable ? "" : " tr-bar-ro")}
                  style={{ left: x(s.start), width: Math.max(4, x(solidEnd) - x(s.start)), ["--c" as string]: l.color }}
                  onPointerDown={drag(l, "move")}
                  title={l.editable ? `${l.name}: drag to shift, drag an edge to stretch (Shift: 1 ms steps)` : `Read-only: ${l.note}`}
                >
                  {l.editable && <span className="tr-edge tr-edge-l" onPointerDown={drag(l, "start")} />}
                  {l.editable && <span className="tr-edge tr-edge-r" onPointerDown={drag(l, "end")} />}
                  {l.barLabel && <span className="tr-bar-label">{l.barLabel}{l.keyNames ? speedOf(l) : ""}</span>}
                </div>
                {l.curve && (
                  <svg className="tr-curve" width={w} height={h} aria-hidden="true">
                    <polyline points={curvePts(l, h)} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.25" />
                  </svg>
                )}
                {s.marks.map((m, i) => (
                  <span key={i} className={"tr-key" + (l.editable ? "" : " tr-key-ro")} style={{ left: x(m.t), ["--c" as string]: l.color }} title={`${m.label} · ${ms(m.t)} ms · f ${Math.round(m.t * FPS)}`} onPointerDown={l.editable ? drag(l, "move") : undefined} />
                ))}
              </div>
            );
          })}
          <div className="tr-playhead" style={{ transform: `translateX(${head}px)` }} />
        </div>
      </div>
    </Panel>
  );
}
