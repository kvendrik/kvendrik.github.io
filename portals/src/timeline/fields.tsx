// Workshop timeline: the inspector under the layers. The selected layer's (and key's) fields, by kind: number (unit,
// range, step), angle (radians, shown in degrees), toggle, select, readout, and "Set from view" (a value read from the
// live view: aim it with the mouse on the key's frame). Beside them the layer's big view: a curve's graph, or the
// clip's map. Every field is declared (the kind's own, layers/model.ts fieldsOf, then the layer's), none is a clip's.
import { useEffect, useRef, useState } from "react";
import { FPS, type Clip, type ClipCtx, type Field, type LayerDef, type LayerEdit } from "./clip";
import * as E from "./engine";
import { CurveGraph } from "./layers";
import { editable, fieldsOf, keyName } from "./layers/model";
import { getPath, setPath } from "./layers/ops";
import { MapView } from "./map";
import { useTimeline } from "./ui";

const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;
// a curve's graph (and its key's fields: time, each channel, the ease, the slopes, Set from view) or a map: 232; else a row
export const inspectorHeight = (c: Clip) => (c.layers.some((d) => d.kind === "curve") ? 232 : c.map ? 212 : 64);

type Sel = { d: LayerDef | undefined; selKey: number | null; setSel: (id: string, key?: number | null) => void };
export function Inspector({ clip, d, selKey: k, setSel, x, secs, w, dur }: Sel & { clip: Clip; x: (t: number) => number; secs: (px: number) => number; w: number; dur: number }) {
  useTimeline();
  const e = E.edit(), ctx = E.ctx();
  const h = inspectorHeight(clip);
  if (!e) return null;
  const l = d ? e[d.id] : undefined;
  const graph = !!d && d.kind === "curve" && editable(d);
  const map = !graph && clip.map;
  const fields = d ? fieldsOf(d, l, k, dur) : [];
  return (
    <div className={"ti" + (graph ? " ti-graph" : map ? " ti-withmap" : h < 100 ? " ti-row" : "")} style={{ height: h }}>
      <div className="ti-fields">
        <Head d={d} l={l} k={k} setSel={setSel} />
        <div className="ti-grid">
          {d && l && fields.map((f, i) => <FieldView key={d.id + i + ("path" in f ? f.path : f.label)} f={f} d={d} l={l} k={k} ctx={ctx} />)}
          {d && !editable(d) && <span className="tl-note">{d.note}</span>}
        </div>
      </div>
      {graph && d && (
        <div className="ti-main">
          <CurveGraph d={d} e={e} ctx={ctx} x={x} secs={secs} dur={dur} w={w} h={h - 12} selKey={k} setSel={setSel} ready={E.S.status === "ready"} />
        </div>
      )}
      {map && <MapView map={map} e={e} ctx={ctx} h={h - 40} />}
    </div>
  );
}

function Head({ d, l, k, setSel }: { d: LayerDef | undefined; l: LayerEdit | undefined; k: number | null; setSel: Sel["setSel"] }) {
  if (!d) return <div className="ti-head tl-note">Pick a layer</div>;
  const n = l?.keys?.length ?? 0;
  return (
    <div className="ti-head">
      <span className="ti-title">{d.name}</span>
      {k !== null && n > 0 && <span className="ti-key">{keyName(d, k, n)}</span>}
      {n > 0 && (
        <span className="ti-nav">
          <button className="tl-btn tl-icon" disabled={k === null || k <= 0} onClick={() => setSel(d.id, (k ?? 1) - 1)} aria-label="The key before" title="The key before">‹</button>
          <button className="tl-btn tl-icon" disabled={k !== null && k >= n - 1} onClick={() => setSel(d.id, k === null ? 0 : k + 1)} aria-label="The next key" title="The next key">›</button>
        </span>
      )}
      <span className="tl-note ti-where" title={d.note}>{d.note}</span>
    </div>
  );
}

function FieldView({ f, d, l, k, ctx }: { f: Field; d: LayerDef; l: LayerEdit; k: number | null; ctx: ClipCtx }) {
  const group = "path" in f ? `field:${d.id}:${f.path}:${k}` : undefined;
  const put = (path: string, v: number) => setPath(d, path, k, v, group);
  switch (f.kind) {
    case "number": {
      const sc = f.scale ?? 1, v = getPath(l, f.path, k) * sc;
      const dec = f.step >= 1 ? 0 : f.step >= 0.1 ? 1 : 2;
      return (
        <label className="ti-num" title={f.title}>
          <span className="ti-label">{f.label}</span>
          <input type="range" min={f.min} max={f.max} step={f.step} value={v} onChange={(ev) => put(f.path, +ev.target.value / sc)} />
          <input className="ti-input tl-tnum" type="number" min={f.min} max={f.max} step={f.step} value={+v.toFixed(dec)} onChange={(ev) => ev.target.value !== "" && put(f.path, +ev.target.value / sc)} />
          <span className="ti-unit">{f.unit ?? ""}</span>
        </label>
      );
    }
    case "angle": {
      const v = deg(getPath(l, f.path, k));
      const [neg, pos] = f.words ?? ["", ""];
      return (
        <label className="ti-num">
          <span className="ti-label">{f.label}</span>
          <input type="range" min={f.min} max={f.max} step={f.step} value={v} onChange={(ev) => put(f.path, rad(+ev.target.value))} />
          <input className="ti-input tl-tnum" type="number" min={f.min} max={f.max} step={f.step} value={+v.toFixed(1)} onChange={(ev) => ev.target.value !== "" && put(f.path, rad(+ev.target.value))} />
          <span className="ti-unit">°{v > 0.05 && pos ? " " + pos : v < -0.05 && neg ? " " + neg : ""}</span>
        </label>
      );
    }
    case "toggle":
      return (
        <label className="ti-num ti-check">
          <span className="ti-label">{f.label}</span>
          <input type="checkbox" checked={!!getPath(l, f.path, k)} onChange={(ev) => put(f.path, ev.target.checked ? 1 : 0)} />
          {f.note && <span className="tl-note">{f.note}</span>}
        </label>
      );
    case "select":
      return (
        <label className="ti-num">
          <span className="ti-label">{f.label}</span>
          <select className="ti-select" value={getPath(l, f.path, k)} onChange={(ev) => put(f.path, +ev.target.value)}>
            {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      );
    case "readout":
      return (
        <div className="ti-num ti-read">
          <span className="ti-label">{f.label}</span>
          <span className="ti-val tl-tnum">{f.text(l, E.edit())}</span>
        </div>
      );
    case "view":
      return <ViewField f={f} d={d} k={k} ctx={ctx} />;
  }
}

// "Set from view": on the key's frame, paused, a drag on the game's view aims it (the value held there); the button
// writes what the view shows into the key.
function ViewField({ f, d, k, ctx }: { f: Extract<Field, { kind: "view" }>; d: LayerDef; k: number | null; ctx: ClipCtx }) {
  const S = useTimeline();
  const held = useRef<number[] | null>(null);
  const [, bump] = useState(0);
  const l = E.edit()[d.id];
  const kt = k === null ? 0 : getPath(l, "key.t", k), kf = Math.round(kt * FPS);
  const onKey = k !== null && S.status === "ready" && !S.playing && S.frame === kf;
  const release = () => {
    if (!held.current) return;
    held.current = null;
    f.hold?.(null, ctx);
    E.invalidateFrom(kt);
    E.redraw();
  };
  useEffect(() => {
    if (!onKey) return;
    E.setViewDrag((dx, dy, phase) => {
      if (phase === "start" && !held.current) held.current = f.paths.map((p) => getPath(E.edit()[d.id], p, k));
      if (phase !== "move" || !held.current) return;
      const [sx, sy] = f.drag ?? [-0.004, -0.004];
      held.current = held.current.map((v, i) => {
        const nv = v + (i === 0 ? dx * sx : i === 1 ? dy * sy : 0);
        const lim = f.limits?.[i];
        return lim ? Math.max(lim[0], Math.min(lim[1], nv)) : nv;
      });
      f.hold?.(held.current, ctx);
      E.invalidateFrom(kt);
      E.redraw();
      bump((b) => b + 1);
    });
    return () => {
      E.setViewDrag(null);
      release();
    };
  }, [onKey, k, kt]);
  if (k === null) return null;
  const set = () => {
    const v = f.read(ctx);
    release();
    E.setEdits((x) => { f.paths.forEach((p, i) => { x[d.id].kv![k][p.replace(/^key\./, "")] = Math.round(v[i] * 1e4) / 1e4; }); }, undefined);
    bump((b) => b + 1);
  };
  return (
    <div className="ti-num ti-view">
      {onKey ? (
        <>
          <button className="tw-primary tl-primary" onClick={set} title="The key takes what the view shows">{f.label}</button>
          <span className="tl-note">{held.current ? "Aimed: set it, or pick another key to drop it" : "Drag on the view to aim"}</span>
        </>
      ) : (
        <button className="tl-btn" disabled={S.status !== "ready"} onClick={() => { E.play(false); E.seek(kf); }}>Go to this key to aim it</button>
      )}
    </div>
  );
}
