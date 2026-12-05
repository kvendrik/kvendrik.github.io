// Layer kind "marker": one moment (the bars sliding away, the controls handed over). Drag it.
import type { MarkerLayer } from "../clip";
import * as E from "../engine";
import { pointerDrag, shift } from "./ops";
import { keyTitle, type RowProps } from "./row";

export function MarkerRow(p: RowProps) {
  const d = p.d as MarkerLayer, { x, secs } = p;
  const l = p.e[d.id];
  const down = (ev: React.PointerEvent) => {
    ev.stopPropagation();
    p.setSel(d.id);
    if (!p.ready) return;
    const g = E.newGroup(d.id + "move"), d0 = l.delay;
    pointerDrag(ev, (dx, _dy, pe) => shift(d, d0 + secs(dx), pe.shiftKey, g), "tl-dragging-move");
  };
  return (
    <>
      <i className="tr-marker-line" style={{ left: x(l.delay), ["--c" as string]: d.color }} />
      <span className={"tr-key tr-marker" + (p.sel ? " tr-key-sel" : "")} style={{ left: x(l.delay), ["--c" as string]: d.color }} title={keyTitle(d.label, l.delay) + " (drag)"} onPointerDown={down} />
      <span className="tr-marker-label" style={{ left: x(l.delay) + 10 }}>{d.label}</span>
    </>
  );
}
