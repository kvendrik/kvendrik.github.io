// Layer kind "keys": named diamonds that move in time (a hand gesture's keys). Drag the bar to shift them all, an edge
// to stretch them together (the label says how much faster or slower), a key to move it alone between its neighbours.
// A key at rest (kv rest) is drawn hollow.
import type { KeysLayer } from "../clip";
import * as E from "../engine";
import { keyName } from "./model";
import { moveKey, pointerDrag, shift, stretch, trim } from "./ops";
import { keyTitle, type RowProps } from "./row";

export function KeysRow(p: RowProps) {
  const d = p.d as KeysLayer, { x, secs } = p;
  const l = p.e[d.id], k = l.keys!, end = l.delay + l.dur;
  const d0 = l.delay, len0 = l.dur;
  const start = (ev: React.PointerEvent, what: string, key: number | null, move: (dt: number, free: boolean, g: string) => void) => {
    ev.stopPropagation();
    p.setSel(d.id, key);
    if (!p.ready) return;
    const g = E.newGroup(d.id + what);
    pointerDrag(ev, (dx, _dy, pe) => move(secs(dx), pe.shiftKey, g), what === "move" || what.startsWith("key") ? "tl-dragging-move" : "tl-dragging-end");
  };
  const f = E.baseEdit()?.[d.id] ? E.baseEdit()[d.id].dur / l.dur : 1;
  return (
    <>
      <div
        className="tr-bar"
        style={{ left: x(l.delay), width: Math.max(4, x(end) - x(l.delay)), ["--c" as string]: d.color }}
        onPointerDown={(ev) => start(ev, "move", null, (dt, free, g) => shift(d, d0 + dt, free, g))}
        title={`${d.name}: drag to shift, an edge to stretch, a key to move it (Shift: 1 ms steps)`}
      >
        <span className="tr-edge tr-edge-l" onPointerDown={(ev) => start(ev, "start", null, (dt, free, g) => trim(d, d0 + dt, d0 + len0, free, g))} />
        <span className="tr-edge tr-edge-r" onPointerDown={(ev) => start(ev, "end", null, (dt, free, g) => stretch(d, len0 + dt, free, g))} />
        {d.label && <span className="tr-bar-label">{d.label}{Math.abs(f - 1) > 0.002 ? ` · ${f.toFixed(2)}×` : ""}</span>}
      </div>
      {k.map((t, i) => {
        const at = l.delay + t, rest = !!l.kv?.[i]?.rest;
        return (
          <span
            key={i}
            className={"tr-key" + (rest ? " tr-key-rest" : "") + (p.sel && p.selKey === i ? " tr-key-sel" : "")}
            style={{ left: x(at), ["--c" as string]: d.color }}
            title={keyTitle(keyName(d, i, k.length), at)}
            onPointerDown={(ev) => (i === 0 ? start(ev, "move", 0, (dt, free, g) => shift(d, d0 + dt, free, g)) : start(ev, "key" + i, i, (dt, free, g) => moveKey(d, i, at + dt, free, g)))}
          />
        );
      })}
    </>
  );
}
