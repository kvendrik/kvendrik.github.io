// The Levels page's plan: the level from above (north, −z, up), every box's footprint (pale takes a portal, dark
// refuses), the holes to the sky, the doorways, the lure and the start, and the changes from the shipped level as
// ghosts (added green, removed red, moved: dashed where it was). Click to pick (shift adds), drag to move the picked
// boxes, the handles round one picked box to size it in x and z; all snapped to the grid. The wheel zooms, a
// double-click on empty floor fits it again. (The Animations page's map widget, timeline/map.tsx, drawn the same way:
// an SVG in the room's metres, dragged with pointer capture.)
import { useRef, useState } from "react";
import { CISTERN, CISTERN_ROOM } from "../29-portal/world";
import { isBox, type BoxPiece, type Piece } from "../ours/level";
import { KitsOnPlan } from "./kitsUi";
import * as L from "./store";
import { useStore } from "./ui";
import { PlanReview } from "./review";
import { ExtrasOnPlan, planTool } from "./extras";
import { levelHas } from "../ours/levelLive";
import { groupPickable, groupShown } from "./tools";
import { planPaint } from "./paint";

// The plan's extent: the shipped cistern's own; another level's, its boxes with 3 m round them (the studio).
const FIT = (() => {
  if (L.SHIPPED.id === "cistern") return { x: [-12.6, 23.2] as [number, number], z: [-11.4, 11.4] as [number, number] };
  const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
  for (const b of CISTERN_ROOM.boxes) {
    if (b.kind === "hidden" || Math.abs(b.min.x) > 1000) continue;
    lo[0] = Math.min(lo[0], b.min.x), lo[1] = Math.min(lo[1], b.min.z), hi[0] = Math.max(hi[0], b.max.x), hi[1] = Math.max(hi[1], b.max.z);
  }
  if (!Number.isFinite(lo[0])) return { x: [-15, 15] as [number, number], z: [-15, 15] as [number, number] };
  const pad = 3 + 0.25 * Math.max(hi[0] - lo[0], hi[1] - lo[1]);
  return { x: [lo[0] - pad, hi[0] + pad] as [number, number], z: [lo[1] - pad, hi[1] + pad] as [number, number] };
})();
const ROOF = CISTERN.roof - 0.1;

// Pointer drag with capture: `move(dx, dz, ev)` in metres from where it went down.
function drag(ev: React.PointerEvent, svg: SVGSVGElement, move: (dx: number, dz: number, e: PointerEvent) => void, done?: () => void) {
  ev.preventDefault();
  ev.stopPropagation();
  const m = svg.getScreenCTM()!.inverse();
  const at = (e: { clientX: number; clientY: number }) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return [p.x, p.y];
  };
  const [x0, z0] = at(ev);
  const el = ev.currentTarget as Element;
  el.setPointerCapture(ev.pointerId);
  document.body.classList.add("lv-dragging");
  const onMove = (e: PointerEvent) => {
    const [x, z] = at(e);
    move(x - x0, z - z0, e);
  };
  const onUp = () => {
    el.removeEventListener("pointermove", onMove as EventListener);
    el.removeEventListener("pointerup", onUp);
    el.removeEventListener("pointercancel", onUp);
    document.body.classList.remove("lv-dragging");
    done?.();
  };
  el.addEventListener("pointermove", onMove as EventListener);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);
}

export function Plan() {
  const s = useStore();
  const svg = useRef<SVGSVGElement | null>(null);
  const [vb, setVb] = useState({ x: FIT.x[0], z: FIT.z[0], w: FIT.x[1] - FIT.x[0], h: FIT.z[1] - FIT.z[0] });
  const ch = L.changes();
  const sel = new Set(s.sel);
  // every box's footprint, the biggest first (so a small one lies over the big one it stands on, and is the one picked)
  const rows = CISTERN_ROOM.boxes
    .map((b, i) => ({ b, i, id: L.ownerOf(i), area: (b.max.x - b.min.x) * (b.max.z - b.min.z) }))
    .filter((r) => r.b.min.y < ROOF && groupShown(L.piece(r.id)?.group))
    .sort((a, b) => b.area - a.area);
  const roofs = CISTERN_ROOM.boxes.filter((b) => b.min.y >= ROOF);
  // the top of what is under a point (where a new box stands)
  const topAt = (x: number, z: number) => {
    let y = CISTERN.walk;
    for (const b of CISTERN_ROOM.boxes) if (b.min.y < ROOF && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y < ROOF) y = Math.max(y, b.max.y);
    return y;
  };
  const pt = (e: { clientX: number; clientY: number }) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return [p.x, p.y];
  };
  const onHover = (e: React.PointerEvent) => {
    if (!svg.current) return;
    const [x, z] = pt(e);
    L.S.cursor = [x, topAt(x, z), z];
  };
  // a press on a piece: pick it (shift: add or take away), then drag the picked boxes
  const press = (id: string) => (e: React.PointerEvent) => {
    if (e.button !== 0 || !svg.current) return;
    if (planTool(e, svg.current)) return; // (the studio's tools: Draw room, Doorway, the ruler: studio.tsx)
    if (planPaint(id, e)) return; // (the paint tool: paint.ts)
    if (!groupPickable(L.piece(id)?.group)) return void (!e.shiftKey && L.select(null)); // (a locked group)
    if (e.shiftKey) L.select(id, true);
    else if (!sel.has(id)) L.select(id);
    if (!L.S.sel.includes(id)) return void e.stopPropagation();
    const from = new Map(L.selectedMovable().map((p) => [p.id, JSON.parse(JSON.stringify(p)) as Piece]));
    if (!from.size) return void e.stopPropagation();
    const g = L.newGroup("plan-move");
    drag(e, svg.current, (dx, dz) => L.moveBy([L.snapTo(dx), 0, L.snapTo(dz)], g, from), () => L.emit());
  };
  // a handle of the one picked box: its sides in x and z (sx, sz: -1 the min side, 1 the max side, 0 neither)
  const handle = (p: BoxPiece, sx: number, sz: number) => (e: React.PointerEvent) => {
    if (!svg.current) return;
    const o = JSON.parse(JSON.stringify(p)) as BoxPiece;
    const g = L.newGroup("plan-size");
    drag(e, svg.current, (dx, dz) =>
      L.setBox(p.id, (q) => {
        if (sx < 0) q.min[0] = Math.min(L.snapTo(o.min[0] + dx), o.max[0] - 0.05);
        if (sx > 0) q.max[0] = Math.max(L.snapTo(o.max[0] + dx), o.min[0] + 0.05);
        if (sz < 0) q.min[2] = Math.min(L.snapTo(o.min[2] + dz), o.max[2] - 0.05);
        if (sz > 0) q.max[2] = Math.max(L.snapTo(o.max[2] + dz), o.min[2] + 0.05);
      }, g)
    , () => L.emit());
  };
  const onWheel = (e: React.WheelEvent) => {
    if (!svg.current) return;
    const [x, z] = pt(e);
    const f = Math.exp(e.deltaY * 0.0015);
    const w = Math.min(FIT.x[1] - FIT.x[0], Math.max(3, vb.w * f));
    const k = w / vb.w;
    setVb({ x: x - (x - vb.x) * k, z: z - (z - vb.z) * k, w, h: vb.h * k });
  };
  const empty = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if (planTool(e, svg.current)) return;
    if (!e.shiftKey) L.select(null);
  };
  const one = s.sel.length === 1 ? L.piece(s.sel[0]) : undefined;
  const H = vb.w / 160; // a handle's half size, in metres
  const step = s.coarse ? 1 : SHIPPED_MAJOR;
  const lines: number[][] = [];
  for (let x = Math.ceil(FIT.x[0] / step) * step; x <= FIT.x[1]; x += step) lines.push([x, FIT.z[0], x, FIT.z[1]]);
  for (let z = Math.ceil(FIT.z[0] / step) * step; z <= FIT.z[1]; z += step) lines.push([FIT.x[0], z, FIT.x[1], z]);
  const lure = CISTERN.lure;
  const start = CISTERN_ROOM.start.feet;
  return (
    <div className="lv-plan">
      <svg
        ref={svg}
        className="lv-plan-svg"
        viewBox={`${vb.x} ${vb.z} ${vb.w} ${vb.h}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="The level from above"
        onPointerMove={onHover}
        onPointerDown={empty}
        onWheel={onWheel}
        onDoubleClick={(e) => e.target === e.currentTarget && setVb({ x: FIT.x[0], z: FIT.z[0], w: FIT.x[1] - FIT.x[0], h: FIT.z[1] - FIT.z[0] })}
        style={{ ["--px" as string]: `${vb.w / 900}` }}
      >
        <g className="lv-grid">{lines.map((l, i) => <line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} />)}</g>
        {roofs.map((b, i) => <rect key={"r" + i} className="lv-roof" x={b.min.x} y={b.min.z} width={b.max.x - b.min.x} height={b.max.z - b.min.z} />)}
        {rows.map(({ b, i, id }) => {
          const c = ch.of.get(id);
          const cls = ["lv-box", b.refuse ? "lv-dark" : "lv-pale", b.kind === "hidden" ? "lv-hidden" : "", c ? "lv-" + c : "", sel.has(id) ? "lv-sel" : ""].join(" ");
          return (
            <rect key={i} className={cls} x={b.min.x} y={b.min.z} width={b.max.x - b.min.x} height={b.max.z - b.min.z} onPointerDown={press(id)}>
              <title>{id}</title>
            </rect>
          );
        })}
        {CISTERN_ROOM.openings.filter((o) => o.axis === 1).map((o, i) => <rect key={"h" + i} className="lv-hole" x={o.u[0]} y={o.v[0]} width={o.u[1] - o.u[0]} height={o.v[1] - o.v[0]} />)}
        {[CISTERN.exit, CISTERN.entry].map((d, i) => {
          // (a doorway across x or across z: the studio's levels have them either way)
          const w = (d.width ?? 1) / 2, across = Math.abs(d.normal?.[0] ?? 0) > 0.5;
          return <line key={"d" + i} className="lv-door" x1={d.pos[0] - (across ? 0 : w)} y1={d.pos[2] - (across ? w : 0)} x2={d.pos[0] + (across ? 0 : w)} y2={d.pos[2] + (across ? w : 0)} />;
        })}
        {levelHas().lure && <circle className="lv-lure" cx={lure[0]} cy={lure[2]} r={0.45}><title>the lure</title></circle>}
        <path className="lv-start" d={`M${start[0]},${start[2] - 0.5} l0.35,0.7 l-0.7,0 z`}><title>the start</title></path>
        {/* ghosts: where moved pieces were, and removed ones */}
        {[...ch.of].filter(([, c]) => c === "moved").map(([id]) => {
          const o = ch.was.get(id);
          return o && isBox(o) ? <rect key={"m" + id} className="lv-ghost-moved" x={o.min[0]} y={o.min[2]} width={o.max[0] - o.min[0]} height={o.max[2] - o.min[2]} /> : null;
        })}
        {ch.removed.filter(isBox).map((o) => (
          <rect key={"x" + o.id} className="lv-ghost-removed" x={o.min[0]} y={o.min[2]} width={o.max[0] - o.min[0]} height={o.max[2] - o.min[2]}>
            <title>{o.id} (removed)</title>
          </rect>
        ))}
        {one && isBox(one) &&
          ([[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const).map(([sx, sz]) => {
            const x = sx < 0 ? one.min[0] : sx > 0 ? one.max[0] : (one.min[0] + one.max[0]) / 2;
            const z = sz < 0 ? one.min[2] : sz > 0 ? one.max[2] : (one.min[2] + one.max[2]) / 2;
            return <rect key={`${sx},${sz}`} className={"lv-handle lv-h" + (sx && sz ? "c" : sx ? "x" : "z")} x={x - H} y={z - H} width={2 * H} height={2 * H} onPointerDown={handle(one, sx, sz)} />;
          })}
        <PlanReview />
        <KitsOnPlan svg={svg} span={vb.w} />
        <ExtrasOnPlan svg={svg} span={vb.w} />
      </svg>
    </div>
  );
}
const SHIPPED_MAJOR = L.SHIPPED.grid.major;
