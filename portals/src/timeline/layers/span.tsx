// Layer kind "span": a bar. Drag it to shift it, its right edge to stretch it, its left edge to trim the start (the end
// kept). Optional: eased ends, shaded, each with a handle for its length (a move's start and stop); a label of readouts;
// a value drawn on it; marks; a tail past its length (a release). Read-only (`derive`): shown for timing only, with a
// value drawn on it (`graph`) if it has one.
import type { SpanLayer } from "../clip";
import * as E from "../engine";
import { editable } from "./model";
import { pointerDrag, setEase, shift, snapF, stretch, trim } from "./ops";
import { keyTitle, type RowProps } from "./row";
import { CurveLine } from "./draw";

export function SpanRow(p: RowProps) {
  const d = p.d as SpanLayer, { s, x, secs } = p;
  const marks = s.marks.map((m, i) => <span key={i} className="tr-key tr-key-ro" style={{ left: x(m.t), ["--c" as string]: d.color }} title={keyTitle(m.label, m.t)} />);
  if (!editable(d))
    return (
      <>
        <div className="tr-bar tr-bar-ro" style={{ left: x(s.start), width: Math.max(4, x(s.end) - x(s.start)), ["--c" as string]: d.color }} title={`Read-only: ${d.note}`} />
        {d.graph && <CurveLine c={d.graph(p.e, p.ctx, p.dur + 0.05)} x={x} h={p.h} />}
        {marks}
      </>
    );
  const l = p.e[d.id], end = l.delay + l.dur;
  const ease = d.ease ? [l.vals![d.ease.in], l.vals![d.ease.out]] : null;
  const start = (ev: React.PointerEvent, what: string, move: (dt: number, free: boolean, g: string) => void) => {
    ev.stopPropagation();
    p.setSel(d.id);
    if (!p.ready) return;
    const g = E.newGroup(d.id + what);
    pointerDrag(ev, (dx, _dy, pe) => move(secs(dx), pe.shiftKey, g), what === "move" ? "tl-dragging-move" : "tl-dragging-end");
  };
  const d0 = l.delay, len0 = l.dur;
  return (
    <>
      {s.end > end + 0.001 && <div className="tr-tail" style={{ left: x(end), width: x(s.end) - x(end), background: d.color }} />}
      <div
        className="tr-bar"
        style={{ left: x(l.delay), width: Math.max(4, x(end) - x(l.delay)), ["--c" as string]: d.color }}
        onPointerDown={(ev) => start(ev, "move", (dt, free, g) => shift(d, d0 + dt, free, g))}
        title={`${d.name}: drag to shift, drag an edge to stretch${ease ? ", the shaded ends' handles to ease" : ""} (Shift: 1 ms steps)`}
      >
        {ease && (
          <>
            <span className="tr-ease tr-ease-in" style={{ width: x(ease[0]) }} />
            <span className="tr-ease tr-ease-out" style={{ width: x(ease[1]) }} />
            {[0, 1].map((w) => (
              <span
                key={w}
                className="tr-ease-handle"
                style={{ left: w === 0 ? x(ease[0]) : x(l.dur - ease[1]) }}
                title={`Ease ${w === 0 ? "in" : "out"} ${Math.round(ease[w] * 1000)} ms: drag to change`}
                onPointerDown={(ev) => start(ev, "ease" + w, (dt, free, g) => setEase(d, w as 0 | 1, snapF(ease[w] + (w === 0 ? dt : -dt), free), g))}
              />
            ))}
          </>
        )}
        <span className="tr-edge tr-edge-l" onPointerDown={(ev) => start(ev, "start", (dt, free, g) => trim(d, d0 + dt, d0 + len0, free, g))} />
        <span className="tr-edge tr-edge-r" onPointerDown={(ev) => start(ev, "end", (dt, free, g) => stretch(d, len0 + dt, free, g))} />
        {d.label && <span className="tr-bar-label">{d.label(l, p.e)}</span>}
      </div>
      {d.curve && <CurveLine c={d.curve(l, p.e, p.dur + 0.05)} x={x} h={p.h} />}
      {s.marks.map((m, i) => (
        <span key={i} className="tr-key" style={{ left: x(m.t), ["--c" as string]: d.color }} title={keyTitle(m.label, m.t)} onPointerDown={(ev) => start(ev, "move", (dt, free, g) => shift(d, d0 + dt, free, g))} />
      ))}
    </>
  );
}
