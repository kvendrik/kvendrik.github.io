// Layer kind "audio": a recorded line. Its bar is the line's own length (not the timeline's to stretch), at its own time
// (drag it); the shading after it is how long it ducks the rest of the mix; its gain is on the bar and in the inspector.
import type { AudioLayer } from "../clip";
import * as E from "../engine";
import { pointerDrag, shift } from "./ops";
import { keyTitle, type RowProps } from "./row";

export function AudioRow(p: RowProps) {
  const d = p.d as AudioLayer, { x, secs } = p;
  const l = p.e[d.id], duck = d.duck ?? 0;
  const down = (ev: React.PointerEvent) => {
    ev.stopPropagation();
    p.setSel(d.id);
    if (!p.ready) return;
    const g = E.newGroup(d.id + "move"), d0 = l.delay;
    pointerDrag(ev, (dx, _dy, pe) => shift(d, d0 + secs(dx), pe.shiftKey, g), "tl-dragging-move");
  };
  return (
    <>
      {duck > 0 && <div className="tr-duck" style={{ left: x(l.delay), width: x(l.delay + duck) - x(l.delay), ["--c" as string]: d.color }} title={keyTitle(`Ducks the mix for ${duck} s`, l.delay)} />}
      <div className="tr-bar" style={{ left: x(l.delay), width: Math.max(4, x(l.delay + d.length) - x(l.delay)), ["--c" as string]: d.color }} onPointerDown={down} title={`${d.name}: drag to move it (Shift: 1 ms steps)`}>
        <span className="tr-bar-label">{d.words ? d.words + " · " : ""}gain {l.vals!.gain.toFixed(2)}</span>
      </div>
    </>
  );
}
