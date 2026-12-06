// Layer kind "ticks": read-only moments worked out from other layers (the knife's sounds; footsteps from a walk would
// move and stretch with it).
import type { TicksLayer } from "../clip";
import { keyTitle, type RowProps } from "./row";

export function TicksRow(p: RowProps) {
  const d = p.d as TicksLayer;
  return <>{p.s.marks.map((m, i) => <i key={i} className="tr-foot" style={{ left: p.x(m.t), ["--c" as string]: d.color }} title={keyTitle(m.label, m.t)} />)}</>;
}
