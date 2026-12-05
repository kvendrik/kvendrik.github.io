// Layer kind "curve": one or more channels over time (the opening's look: yaw and pitch), as keys with an ease each and
// tangents, evaluated by the game's own evalCurve (ours/curve.ts). On its row: the keys (drag one in time; ◆ smooth,
// ◇ at rest, ○ worked out by the game) over its channels, faint. In the inspector, the graph: each channel's curve
// against its value, the keys on it (drag across to move a key in time, up and down to change its value), and the
// selected key's tangents, a handle each side (drag one to shape the way in and out: it gets its own tangents).
import { useRef, useState } from "react";
import { EASES, tangent } from "../../ours/curve";
import { FPS, type Channel, type CurveLayer } from "../clip";
import * as E from "../engine";
import { CurveLine } from "./draw";
import { curveAt, curveKeysFor, keyName } from "./model";
import { moveKey, pointerDrag, setPath } from "./ops";
import { keyTitle, type RowProps } from "./row";

const disp = (c: Channel, v: number) => (c.angle ? (v * 180) / Math.PI : v);
const raw = (c: Channel, v: number) => (c.angle ? (v * Math.PI) / 180 : v);
const TANGENT = EASES.indexOf("tangent"), REST = EASES.indexOf("rest");
const keyClass = (d: CurveLayer, kv: Record<string, number>, i: number, n: number) => (d.end && i === n - 1 ? " tr-key-end" : kv.ease === REST ? " tr-key-rest" : kv.ease === TANGENT ? " tr-key-tan" : "");

// every channel, a value a frame, in shown units
function samples(d: CurveLayer, p: Pick<RowProps, "e" | "ctx" | "dur">) {
  const keys = curveKeysFor(d, p.e, p.ctx);
  const out = d.channels.map(() => [] as number[]);
  for (let f = 0; f <= Math.round((p.dur + 0.05) * FPS); f++) curveAt(d, keys, f / FPS).forEach((v, i) => out[i].push(disp(d.channels[i], v)));
  return { keys, out };
}

export function CurveRow(p: RowProps) {
  const d = p.d as CurveLayer, { x, secs } = p;
  const l = p.e[d.id], k = l.keys!, n = k.length;
  const { out } = samples(d, p);
  const big = Math.max(10, ...out.flat().map(Math.abs));
  const start = (ev: React.PointerEvent, i: number) => {
    ev.stopPropagation();
    p.setSel(d.id, i);
    if (!p.ready || i === 0) return;
    const g = E.newGroup(d.id + "key" + i), t0 = l.delay + k[i];
    pointerDrag(ev, (dx, _dy, pe) => moveKey(d, i, t0 + secs(dx), pe.shiftKey, g), "tl-dragging-move");
  };
  return (
    <>
      <div className="tr-bar tr-bar-curve" style={{ left: x(l.delay), width: Math.max(4, x(l.delay + l.dur) - x(l.delay)), ["--c" as string]: d.color }} onPointerDown={(ev) => { ev.stopPropagation(); p.setSel(d.id, null); }} title={`${d.name}: drag a key to move it in time; pick one to shape it in the graph below`} />
      <CurveLine c={out.map((v, i) => ({ values: v, range: [-big, big] as [number, number], color: d.channels[i].color, faint: true }))} x={x} h={p.h} />
      {k.map((t, i) => (
        <span
          key={i}
          className={"tr-key" + keyClass(d, l.kv![i], i, n) + (p.sel && p.selKey === i ? " tr-key-sel" : "") + (i === 0 ? " tr-key-locked" : "")}
          style={{ left: x(l.delay + t), ["--c" as string]: d.color }}
          title={keyTitle(keyName(d, i, n), l.delay + t)}
          onPointerDown={(ev) => start(ev, i)}
        />
      ))}
    </>
  );
}

// The graph editor, under the layers, on the same time axis.
export function CurveGraph(p: Omit<RowProps, "s" | "sel"> & { w: number }) {
  const d = p.d as CurveLayer, { x, secs, w, h } = p;
  const l = p.e[d.id], n = l.keys!.length, sel = p.selKey;
  const { keys, out } = samples(d, p);
  const frozen = useRef<[number, number] | null>(null);
  const [, bump] = useState(0);
  // the value axis: every channel's curve and keys, padded, at least 20 units
  let lo = Math.min(...out.flat()), hi = Math.max(...out.flat());
  const mid = (lo + hi) / 2, half = Math.max(10, (hi - lo) / 2 + 6);
  [lo, hi] = frozen.current ?? [mid - half, mid + half];
  const top = 10, bot = h - 16;
  const y = (v: number) => top + ((hi - v) / (hi - lo)) * (bot - top);
  const perPx = (hi - lo) / (bot - top);
  const step = [1, 2, 5, 10, 15, 30, 45, 90, 180].find((s) => (hi - lo) / s <= 6) ?? 180;
  const grid: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) grid.push(v);
  const unit = d.channels.every((c) => c.angle) ? "°" : "";
  const isEnd = (i: number) => !!d.end && i === n - 1;

  const keyDown = (c: Channel, i: number) => (ev: React.PointerEvent) => {
    ev.stopPropagation();
    p.setSel(d.id, i);
    if (!p.ready) return;
    const t0 = keys[i].t, v0 = disp(c, keys[i][c.id] as number);
    const g = E.newGroup(d.id + "graph" + i + c.id);
    frozen.current = [lo, hi];
    let mode: "t" | "v" | null = null;
    pointerDrag(ev, (dx, dy, pe) => {
      if (!mode) {
        if (Math.hypot(dx, dy) < 4) return;
        mode = Math.abs(dx) > Math.abs(dy) ? "t" : "v";
      }
      if (mode === "t" && i > 0) moveKey(d, i, t0 + secs(dx), pe.shiftKey, g);
      if (mode === "v" && !isEnd(i)) setPath(d, "key." + c.id, i, raw(c, Math.round((v0 - dy * perPx) * 10) / 10), g);
    }, "tl-dragging-move", () => { frozen.current = null; bump((b) => b + 1); });
  };
  // a tangent handle: the slope from the key to the pointer becomes the key's own, for that channel
  const handleDown = (c: Channel, i: number) => (ev: React.PointerEvent) => {
    ev.stopPropagation();
    if (!p.ready) return;
    const svg = (ev.currentTarget as SVGElement).ownerSVGElement!;
    const g = E.newGroup(d.id + "tan" + i + c.id);
    frozen.current = [lo, hi];
    const kt = keys[i].t, kv = disp(c, keys[i][c.id] as number);
    const others = d.channels.filter((o) => o !== c).map((o) => [o.id, (tangent(keys, i, o.id, "in", 1, d.tension) + tangent(keys, i, o.id, "out", 1, d.tension)) / 2] as const);
    pointerDrag(ev, (_dx, _dy, pe) => {
      const r = svg.getBoundingClientRect();
      const tp = ((pe.clientX - r.left) / r.width) * p.dur, vp = lo + ((bot - (pe.clientY - r.top)) / (bot - top)) * (hi - lo);
      if (Math.abs(tp - kt) < 0.03) return;
      const slope = raw(c, (vp - kv) / (tp - kt));
      E.setEdits((x) => {
        const row = x[d.id].kv![i];
        if (row.ease !== TANGENT) for (const [id, s] of others) row["tan_" + id] = s;
        row.ease = TANGENT;
        row["tan_" + c.id] = Math.round(slope * 1000) / 1000;
      }, g);
    }, "tl-dragging-move", () => { frozen.current = null; bump((b) => b + 1); });
  };

  const handles = sel !== null && sel > 0 && sel < n - 1 && !isEnd(sel)
    ? d.channels.map((c) => {
        const t = keys[sel].t, v = disp(c, keys[sel][c.id] as number);
        const L = Math.max(0.12, 0.35 * Math.min(t - keys[sel - 1].t, keys[sel + 1].t - t));
        const sIn = disp(c, tangent(keys, sel, c.id, "in", 1, d.tension)), sOut = disp(c, tangent(keys, sel, c.id, "out", 1, d.tension));
        const a = [x(t - L), y(v - sIn * L)], b = [x(t + L), y(v + sOut * L)];
        return (
          <g key={c.id} className="tg-handle" style={{ ["--c" as string]: c.color }}>
            <line x1={a[0]} y1={a[1]} x2={x(t)} y2={y(v)} />
            <line x1={x(t)} y1={y(v)} x2={b[0]} y2={b[1]} />
            <circle cx={a[0]} cy={a[1]} r={4.5} onPointerDown={handleDown(c, sel)}><title>{`${c.name}: the way in, ${sIn.toFixed(1)}${unit} a second (drag to shape)`}</title></circle>
            <circle cx={b[0]} cy={b[1]} r={4.5} onPointerDown={handleDown(c, sel)}><title>{`${c.name}: the way out, ${sOut.toFixed(1)}${unit} a second (drag to shape)`}</title></circle>
          </g>
        );
      })
    : null;
  return (
    <svg className="tg" width={w} height={h} role="img" aria-label={`${d.name}: ${d.channels.map((c) => c.name).join(" and ")} over time`}>
      {grid.map((v) => (
        <g key={v}>
          <line className={v === 0 ? "tg-zero" : "tg-grid"} x1={0} x2={w} y1={y(v)} y2={y(v)} />
          <text className="tg-label" x={4} y={y(v) - 3}>{v}{unit}</text>
        </g>
      ))}
      {l.keys!.map((t, i) => <line key={"k" + i} className={"tg-keyline" + (i === sel ? " tg-keyline-sel" : "")} x1={x(l.delay + t)} x2={x(l.delay + t)} y1={top - 4} y2={bot + 4} />)}
      <line className="tg-head" x1={x(E.S.frame / FPS)} x2={x(E.S.frame / FPS)} y1={0} y2={h} />
      {out.map((vals, ci) => (
        <polyline key={ci} fill="none" stroke={d.channels[ci].color} strokeWidth={1.5} points={vals.map((v, f) => `${x(f / FPS).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} />
      ))}
      {handles}
      {d.channels.map((c) =>
        keys.map((k, i) => {
          const cx = x(k.t), cy = y(disp(c, k[c.id] as number));
          const cls = "tg-key" + keyClass(d, l.kv![i], i, n) + (i === sel ? " tg-key-sel" : "");
          return (
            <path key={c.id + i} className={cls} style={{ ["--c" as string]: c.color }} d={isEnd(i) ? `M${cx - 5},${cy} a5,5 0 1,0 10,0 a5,5 0 1,0 -10,0` : `M${cx},${cy - 6} L${cx + 6},${cy} L${cx},${cy + 6} L${cx - 6},${cy} Z`} onPointerDown={keyDown(c, i)}>
              <title>{`${keyName(d, i, n)} · ${c.name} ${disp(c, k[c.id] as number).toFixed(1)}${unit} · ${Math.round(k.t * 1000)} ms${isEnd(i) ? " (worked out by the game)" : i === 0 ? " (drag up or down)" : " (drag across to move in time, up or down to change)"}`}</title>
            </path>
          );
        })
      )}
      <g className="tg-legend">
        {d.channels.map((c, i) => (
          <text key={c.id} x={w - 8} y={14 + i * 14} textAnchor="end" style={{ fill: c.color }}>{c.name}</text>
        ))}
      </g>
    </svg>
  );
}
