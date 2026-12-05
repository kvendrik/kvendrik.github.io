// Workshop timeline: a top-down map, for a clip whose layers place things in a room (the opening: where he starts and
// stops). The clip declares the room's outline, the points to drag and each one's constraint (along an axis, at a
// distance and direction from another point, or free), lines between them and look wedges; this draws and drags them.
// North (−z) is up; a yaw of 0 faces up.
import type { ClipCtx, ClipEdit, Constraint, MapDef, Pt } from "./clip";
import * as E from "./engine";
import { pointerDrag } from "./layers/ops";

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const round = (v: number) => Math.round(v * 100) / 100;

export function MapView({ map, e, ctx, h }: { map: MapDef; e: ClipEdit; ctx: ClipCtx; h: number }) {
  const { x: [x0, x1], z: [z0, z1] } = map.bounds;
  const w = Math.round((h * (x1 - x0)) / (z1 - z0));
  const mx = (x: number) => ((x - x0) / (x1 - x0)) * w;
  const mz = (z: number) => ((z - z0) / (z1 - z0)) * h;
  const drag = (c: Constraint, id: string) => (ev: React.PointerEvent<SVGCircleElement>) => {
    ev.stopPropagation();
    if (E.S.status !== "ready") return;
    const svg = ev.currentTarget.ownerSVGElement!;
    const g = E.newGroup("map:" + id);
    pointerDrag(ev, (_dx, _dy, pe) => {
      const r = svg.getBoundingClientRect();
      const at: Pt = [x0 + ((pe.clientX - r.left) / r.width) * (x1 - x0), z0 + ((pe.clientY - r.top) / r.height) * (z1 - z0)];
      E.setEdits((q) => {
        if (c.kind === "free") c.set(q, at);
        else if (c.kind === "axis") {
          const d = (at[0] - c.origin[0]) * c.dir[0] + (at[1] - c.origin[1]) * c.dir[1];
          c.set(q, round(Math.max(c.min, Math.min(c.max, d))));
        } else {
          const o = c.origin(q, ctx), dx = at[0] - o[0], dz = at[1] - o[1];
          c.set(q, round(Math.max(c.min, Math.min(c.max, Math.hypot(dx, dz)))), Math.round(wrap(Math.atan2(-dx, -dz)) * 1000) / 1000, ctx);
        }
      }, g);
    }, "tl-dragging-move");
  };
  const shape = (s: MapDef["shapes"][number], i: number) =>
    s.kind === "rect" ? <rect key={i} x={mx(s.x[0])} y={mz(s.z[0])} width={mx(s.x[1]) - mx(s.x[0])} height={mz(s.z[1]) - mz(s.z[0])} className={"tm-" + s.cls} />
    : s.kind === "line" ? <line key={i} x1={mx(s.a[0])} y1={mz(s.a[1])} x2={mx(s.b[0])} y2={mz(s.b[1])} className={"tm-" + s.cls} />
    : <circle key={i} cx={mx(s.at[0])} cy={mz(s.at[1])} r={3} className={"tm-" + s.cls} />;
  return (
    <div className="tm">
      <svg className="tm-svg" width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={map.caption ?? "The room from above"}>
        {map.shapes.map(shape)}
        {(map.wedges?.(ctx) ?? []).map((g, i) => {
          const L = 26, p = (a: number) => `${(mx(g.at[0]) - Math.sin(a) * L).toFixed(1)},${(mz(g.at[1]) - Math.cos(a) * L).toFixed(1)}`;
          return <path key={"w" + i} className="tm-wedge" d={`M${mx(g.at[0]).toFixed(1)},${mz(g.at[1]).toFixed(1)} L${p(g.yaw + g.half)} L${p(g.yaw - g.half)} Z`} />;
        })}
        {(map.lines?.(e, ctx) ?? []).map(([a, b], i) => <line key={"l" + i} className="tm-path" x1={mx(a[0])} y1={mz(a[1])} x2={mx(b[0])} y2={mz(b[1])} />)}
        {map.points.map((p) => {
          const [px, pz] = p.at(e, ctx);
          return (
            <circle key={p.id} cx={mx(px)} cy={mz(pz)} r={5.5} className={"tm-pt" + (p.cls ? " tm-" + p.cls : "")} onPointerDown={drag(p.drag, p.id)}>
              <title>{p.label(e)}</title>
            </circle>
          );
        })}
      </svg>
      {map.caption && <span className="tl-note tm-caption">{map.caption}</span>}
    </div>
  );
}
