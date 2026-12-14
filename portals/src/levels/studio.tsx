// The studio on the Levels page (LEVELS.md "The studio"): the levels (the picker in the bar, New level), the blockout
// tools (Draw room on the plan, Push/pull a face and Cut a doorway in the 3D view, the ruler), Play from here, the
// movement overlays (jump arcs, step-up, the fling, from the game's own walking: simBody.ts), duplicate ×N, mirror,
// align, distribute and snap in the inspector, hiding, isolating and locking groups, and the budget bar. Every change is
// an edit of the level file through store.ts (undone, kept, exported, a change list). The operations themselves are
// plain functions on a level (blockout.ts, templates.ts), which the tests run.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three/webgpu";
import { CISTERN_ROOM, raycast } from "../29-portal/world";
import { playHooks } from "../29-portal/index";
import { orbitControls } from "../shared/engine/controls";
import { STYLES, type LevelFile, type Piece, type V3 } from "../ours/level";
import { isKit, KITS } from "../ours/kits";
import { STAGES, stageFor, type LevelStage } from "../ours/levels";
import { JUMP, RUN, STEP, WALK } from "./simBody";
import { arcFrom, BUDGET, budgetOf, flatJumps, flingSpeed, JUMP_UP, rulerText, type Arc } from "./metrics";
import { align, cutDoorway, distribute, drawRoom, duplicateN, faceFromNormal, mirrorCopy, pushFace, snapLamp, snapProp, boundsIn, type FaceName } from "./blockout";
import { idFrom, idProblem, makeLevel, TEMPLATES, type Template } from "./templates";
import * as L from "./store";
import { groupPickable, groupShown, setTool, subscribeTools, T, toolsVersion } from "./tools";
import { startPlay, stopPlay } from "./play";
import { dragging } from "./view";
import { LT, useLT } from "./kitsUi";
import { addPanel, lastRun, onPlayEnded, panels, panelShown, panelsVersion, runEnd, setPanelOpen, setStage, stageOf, subscribePanels } from "./hooks";
import "./studio.css";

const clone = <X,>(x: X): X => JSON.parse(JSON.stringify(x)) as X;
const r2 = (v: number) => Math.round(v * 100) / 100;
const useTools = () => useSyncExternalStore(subscribeTools, toolsVersion);
const useStore = () => (useSyncExternalStore(L.subscribe, L.version), L.S);
const say = (m: string) => ((L.S.message = m), L.emit());
// An edit by one of blockout.ts's operations, tried on a copy first: its complaint, if any, goes to the foot line and
// nothing changes. False when nothing changed (a complaint, or the store refused: where you start and the ways in and
// out stay).
function op(fn: (l: LevelFile) => string | null | void, group?: string): boolean {
  const next = clone(L.S.level);
  const err = fn(next);
  if (err) return say(err), false;
  const was = L.text();
  L.edit((l) => {
    for (const k of Object.keys(l)) delete (l as Record<string, unknown>)[k];
    Object.assign(l, next);
  }, group);
  return L.text() !== was;
}
// The same, from the level as it was when a drag began (each move of the drag starts again from there; one undo step).
function opFrom(start: LevelFile, fn: (l: LevelFile) => string | null | void, group: string): string | null {
  let err: string | null | void = null;
  L.edit((l) => {
    for (const k of Object.keys(l)) delete (l as Record<string, unknown>)[k];
    Object.assign(l, clone(start));
    err = fn(l);
    if (err) {
      for (const k of Object.keys(l)) delete (l as Record<string, unknown>)[k];
      Object.assign(l, clone(start));
    }
  }, group);
  return err || null;
}

// ======================================================================================================== the levels
// The bar's level name: a menu of the levels (the registry's, and those made here), and New level.
export function LevelPicker() {
  const s = useStore();
  const [menu, setMenu] = useState(false);
  const [making, setMaking] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!menu) return;
    const off = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("pointerdown", off);
    window.addEventListener("keydown", esc);
    return () => (window.removeEventListener("pointerdown", off), window.removeEventListener("keydown", esc));
  }, [menu]);
  const list = menu ? L.levelList() : [];
  return (
    <div className="lv-menu-wrap lv-picker" ref={box}>
      <button className="lv-picker-btn" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)} title="The levels: open another, or make a new one">
        <b title={s.level.label}>{s.level.label}</b> <span className="lv-dim">▾</span>
      </button>
      {menu && (
        <div className="lv-menu lv-levels-menu" role="menu">
          {list.map((e) => (
            <div key={e.id} className={"lv-level-row" + (e.id === s.level.id ? " lv-item-sel" : "")}>
              <button role="menuitem" className="lv-menu-item" onClick={() => (setMenu(false), e.id !== s.level.id && L.openLevel(e.id))}>
                <span className="lv-menu-title">
                  {e.label} <span className="lv-count">{e.id}</span>
                </span>
                <span className="lv-note">
                  {e.style} · {e.stage}
                  {e.hidden ? " · hidden (plays by ?level=" + e.id + ")" : ""}
                  {e.made ? " · made here, not in the repo yet" : ""}
                  {e.edited ? " · edited here" : ""}
                </span>
              </button>
              {e.made && e.id !== s.level.id && (
                <button className="lv-small" title="Forget this level in this browser (export it first to keep it)" onClick={() => (confirm(`Forget "${e.label}" in this browser?`) && (L.forgetLevel(e.id), setMenu(false)))}>
                  Forget
                </button>
              )}
            </div>
          ))}
          <div className="lv-menu-foot">
            <button className="lv-primary" onClick={() => (setMenu(false), setMaking(true))}>New level…</button>
          </div>
        </div>
      )}
      {making && <NewLevel onClose={() => setMaking(false)} />}
    </div>
  );
}

// New level: Blank, Room or Copy of…, its name (the id follows), its style.
function NewLevel({ onClose }: { onClose: () => void }) {
  const levels = useMemo(() => L.levelList(), []);
  const taken = levels.map((l) => l.id);
  const [t, setT] = useState<Template>("blank");
  const [label, setLabel] = useState("");
  const [id, setId] = useState("");
  const [idSet, setIdSet] = useState(false);
  const [style, setStyle] = useState("cistern");
  const [from, setFrom] = useState(L.S.level.id);
  const theId = idSet ? id : idFrom(label || "new level");
  const problem = label.trim() ? idProblem(theId, taken) : "Give it a name";
  const make = () => {
    if (problem) return;
    const src = t === "copy" ? L.levelById(from) : undefined;
    const l = makeLevel(t, theId, label.trim(), style, src ?? undefined);
    L.keepLevel(l, t === "copy" ? `copy of ${from}` : t);
    L.openLevel(l.id);
  };
  return (
    <div className="lv-modal" role="dialog" aria-label="New level" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="lv-modal-box lv-new">
        <h2>New level</h2>
        <div className="lv-new-kinds" role="radiogroup" aria-label="Start from">
          {TEMPLATES.map((x) => (
            <button key={x.id} role="radio" aria-checked={t === x.id} className={"lv-new-kind" + (t === x.id ? " lv-on" : "")} onClick={() => setT(x.id)}>
              <b>{x.label}</b>
              <span className="lv-note">{x.about}</span>
            </button>
          ))}
        </div>
        {t === "copy" && (
          <label className="lv-field">
            <span>copy of</span>
            <select value={from} onChange={(e) => setFrom(e.target.value)} aria-label="The level to copy">
              {levels.map((l) => <option key={l.id} value={l.id}>{l.label} ({l.id})</option>)}
            </select>
          </label>
        )}
        <label className="lv-field">
          <span>name</span>
          <input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} placeholder="The stair hall" aria-label="The level's name" onKeyDown={(e) => e.key === "Enter" && make()} />
        </label>
        <label className="lv-field">
          <span>id</span>
          <input className="lv-mono" value={theId} onChange={(e) => (setId(e.target.value), setIdSet(true))} aria-label="The level's id (its file's name)" />
        </label>
        {t !== "copy" && (
          <label className="lv-field">
            <span>style</span>
            <select value={style} onChange={(e) => setStyle(e.target.value)} aria-label="Style">
              {Object.entries(STYLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
        )}
        <p className="lv-note">
          It is kept in this browser and opens here: levels/{theId}.level.json. Every level has where you start, a way in and
          a way out (they move, they don't go). It reaches the game as a hidden level: Copy for Claude (or Export) sends the
          whole file, and an agent adds it (tools/addLevel.ts); it plays at ?level={theId} until it is linked.
        </p>
        {problem && label.trim() && <p className="lv-err">{problem}</p>}
        <div className="lv-row">
          <button onClick={onClose}>Cancel</button>
          <button className="lv-primary" disabled={!!problem} onClick={make}>Make it</button>
        </div>
      </div>
    </div>
  );
}

// The stage the level is at (the index's `stage`; the solver's Ready gate reads it): in the inspector's empty state.
export function StageLine() {
  const s = useStore();
  return (
    <label className="lv-field" title="Where the level is: Plan → Blockout → Played → Look → Light → Sound → Polish → Ready (its line in levels/index.json says it too)">
      <span>stage</span>
      <select value={stageFor(s.level)} onChange={(e) => setStage(e.target.value as LevelStage)} aria-label="The level's stage">
        {STAGES.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
    </label>
  );
}

// ======================================================================================================== the tools
const TOOLS: { id: typeof T.tool; label: string; key: string; about: string }[] = [
  { id: "draw", label: "Draw room", key: "R", about: "Drag a rectangle on the plan: a room's floor, walls and roof from the style's kit (R)" },
  { id: "push", label: "Push/pull", key: "U", about: "Drag a face in the 3D view along its normal: a drawn room's wall takes its room with it (walls, roof, floor), any other box's face sizes it (U)" },
  { id: "cut", label: "Doorway", key: "C", about: "Click a wall in the 3D view (or the plan): a doorway cut in it (⇧-click: a window) (C)" },
  { id: "ruler", label: "Ruler", key: "T", about: "Drag on the plan: the distance in metres and in jumps (T)" }
];
// Over the 3D view, under the tool strip: the blockout tools, Play from here, the overlays.
export function StudioStrip() {
  useTools();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (T.playing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      const k = e.key.toLowerCase();
      const t = TOOLS.find((x) => x.key.toLowerCase() === k);
      if (t) setTool({ tool: T.tool === t.id ? "select" : t.id });
      else if (k === "m") setTool({ metrics: !T.metrics });
      else if (k === "h") playFromHere();
      else if (k === "escape" && T.tool !== "select" && T.tool !== "paint") setTool({ tool: "select" });
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  if (T.playing) return null;
  const m = T.metrics ? metricsNow() : null;
  return (
    <div className="lv-studio" role="toolbar" aria-label="Blockout">
      <div className="lv-seg">
        {TOOLS.map((x) => (
          <button key={x.id} className={T.tool === x.id ? "lv-on" : ""} aria-pressed={T.tool === x.id} onClick={() => setTool({ tool: T.tool === x.id ? "select" : x.id })} title={x.about}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="lv-seg">
        <button onClick={playFromHere} title="Play from the cursor (the last spot you pointed at), looking the way the camera looks (H). Esc comes back to this camera; a fall comes back to where you last stood.">Play here</button>
        <button className={T.metrics ? "lv-on" : ""} aria-pressed={T.metrics} onClick={() => setTool({ metrics: !T.metrics })} title="At the cursor: the jump arcs (walking, running), how high a step and a jump reach, the fling out of a portal from a drop (M)">
          Metrics
        </button>
      </div>
      {T.metrics && m && (
        <div className="lv-metrics-read" aria-live="polite">
          <span><i className="lv-sw lv-sw-walk" />walk-jump {m.walk} m</span>
          <span><i className="lv-sw lv-sw-run" />run-jump {m.run} m</span>
          <span>step {STEP} m · jump up {r2(JUMP_UP)} m</span>
          <label>
            <i className="lv-sw lv-sw-fling" />fling from a
            <input type="number" min={0.5} max={40} step={0.5} value={T.drop} onChange={(e) => setTool({ drop: Math.max(0.5, Math.min(40, +e.target.value || 4)) })} aria-label="Drop height (m)" /> m drop: {m.fling} m at {m.speed} m/s
          </label>
        </div>
      )}
      {T.tool !== "select" && T.tool !== "paint" && <div className="lv-studio-hint">{TOOLS.find((x) => x.id === T.tool)?.about} · Esc: back to Select</div>}
    </div>
  );
}

// ---- the movement overlays (metrics.ts): from the cursor, the way the camera looks
const CAM: { camera: THREE.Camera | null } = { camera: null };
const camYaw = () => {
  const c = CAM.camera;
  if (!c) return 0;
  const d = new THREE.Vector3();
  c.getWorldDirection(d);
  return Math.atan2(-d.x, -d.z);
};
let mm: { key: string; v: { walk: Arc; run: Arc; fling: Arc; speed: number } } | null = null;
function metricsArcs() {
  const c = L.S.cursor;
  const yaw = camYaw();
  const key = `${L.version()}|${c.join()}|${yaw.toFixed(2)}|${T.drop}`;
  if (mm?.key === key) return mm.v;
  const from: V3 = [c[0], c[1] + 0.001, c[2]];
  const speed = flingSpeed(T.drop);
  const v = {
    walk: arcFrom(from, yaw, WALK, JUMP, 1, false),
    run: arcFrom(from, yaw, RUN, JUMP, 1, true),
    fling: arcFrom([c[0], c[1] + 0.05, c[2]], yaw, speed, 0, 0, false),
    speed
  };
  mm = { key, v };
  return v;
}
function metricsNow() {
  const a = metricsArcs();
  return { walk: r2(a.walk.dist), run: r2(a.run.dist), fling: r2(a.fling.dist), speed: r2(a.speed) };
}

// ======================================================================================================== Play from here
const PH = { on: false, camera: null as null | { pos: THREE.Vector3; target: THREE.Vector3 } };
export function playFromHere() {
  if (T.playing) return;
  const c = L.S.cursor;
  const yaw = camYaw();
  const cam = CAM.camera;
  PH.camera = cam ? { pos: cam.position.clone(), target: orbitControls.current?.target.clone() ?? new THREE.Vector3() } : null;
  PH.on = true;
  startPlay(true);
  // (startPlay put the level in the game's slot: the start is moved to the cursor for this run only)
  CISTERN_ROOM.start = { feet: [c[0], c[1], c[2]], yaw };
  playHooks.fell = (at) => {
    runEnd.why = "fell";
    const where: V3 = [r2(at.x), r2(at.y), r2(at.z)];
    window.setTimeout(() => {
      stopPlay();
      L.S.cursor = where;
      say(`You fell: back to editing where you last stood (${where.join(", ")})`);
    }, 0);
    return true;
  };
}
// (when Play stops, however it stops)
let wasPlaying = false;
subscribeTools(() => {
  if (wasPlaying && !T.playing) afterPlay();
  wasPlaying = T.playing;
});
// When Play stops: the hook let go of, the camera put back where it was (once the view menu has set its own).
export function afterPlay() {
  playHooks.fell = null;
  if (!PH.on) return;
  PH.on = false;
  const was = PH.camera;
  if (!was) return;
  const oc0 = orbitControls.current;
  let n = 0;
  let seen: unknown = null;
  let still = 0;
  const t = window.setInterval(() => {
    n++;
    const oc = orbitControls.current;
    if (oc && oc !== oc0) {
      if (oc === seen) still++;
      else (seen = oc), (still = 0);
    }
    if ((still >= 2 && oc) || n > 40) {
      window.clearInterval(t);
      const c = CAM.camera;
      if (!c || !oc) return;
      c.position.copy(was.pos);
      oc.target.copy(was.target);
      oc.update();
    }
  }, 100);
}

// ======================================================================================================== in the 3D view
// The canvas's part: the camera's handle, the overlays, Push/pull and Doorway.
export function StudioInCanvas() {
  const camera = useThree((s) => s.camera);
  const dom = useThree((s) => s.gl.domElement) as HTMLCanvasElement;
  useTools();
  useStore();
  CAM.camera = camera;
  const [face, setFace] = useState<{ min: V3; max: V3; f: FaceName } | null>(null);
  useEffect(() => {
    const ray = new THREE.Raycaster();
    const hitAt = (e: { clientX: number; clientY: number }) => {
      const r = dom.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      return raycast(ray.ray.origin, ray.ray.direction, 200);
    };
    const ownerAt = (box: number) => {
      const id = L.ownerOf(box);
      const p = id ? L.piece(id) : undefined;
      return p && groupPickable(p.group) ? p : null;
    };
    const faceRect = (box: number, f: FaceName) => {
      const b = CISTERN_ROOM.boxes[box];
      const min: V3 = [b.min.x, b.min.y, b.min.z], max: V3 = [b.max.x, b.max.y, b.max.z];
      const a = { x: 0, y: 1, z: 2 }[f[1] as "x"];
      if (f[0] === "+") min[a] = max[a];
      else max[a] = min[a];
      return { min, max, f };
    };
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || T.playing) return;
      down = { x: e.clientX, y: e.clientY };
      if (T.tool !== "push") return;
      const hit = hitAt(e);
      const p = hit && ownerAt(hit.box);
      if (!hit || !p) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      const f = faceFromNormal(hit.normal);
      const n = new THREE.Vector3(...({ "+x": [1, 0, 0], "-x": [-1, 0, 0], "+y": [0, 1, 0], "-y": [0, -1, 0], "+z": [0, 0, 1], "-z": [0, 0, -1] } as Record<FaceName, V3>)[f]);
      const o = hit.point.clone();
      const start = clone(L.S.level);
      const g = L.newGroup("push");
      dragging.current = true;
      if (orbitControls.current) orbitControls.current.enabled = false;
      dom.setPointerCapture(e.pointerId);
      let last = 0;
      // along the face's normal: the point on that line nearest the pointer's ray
      const along = (ev: PointerEvent) => {
        const r = dom.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera);
        const w0 = o.clone().sub(ray.ray.origin);
        const b = n.dot(ray.ray.direction);
        const den = 1 - b * b;
        if (den < 1e-4) return last;
        return (b * ray.ray.direction.dot(w0) - n.dot(w0)) / den;
      };
      const move = (ev: PointerEvent) => {
        const d = L.snapTo(along(ev));
        if (d === last) return;
        last = d;
        const err = opFrom(start, (l) => (d ? pushFace(l, p.id, f, d) : null), g);
        L.S.message = err ?? `${p.id}: ${f} ${d > 0 ? "out" : "in"} ${Math.abs(d).toFixed(2)} m`;
        L.emit();
      };
      const up = () => {
        dom.removeEventListener("pointermove", move);
        dom.removeEventListener("pointerup", up);
        dom.removeEventListener("pointercancel", up);
        dragging.current = false;
        if (orbitControls.current) orbitControls.current.enabled = true;
        L.emit();
      };
      dom.addEventListener("pointermove", move);
      dom.addEventListener("pointerup", up);
      dom.addEventListener("pointercancel", up);
    };
    const onUp = (e: PointerEvent) => {
      if (!down || T.playing || e.button !== 0 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      down = null;
      const hit = hitAt(e);
      if (!hit) return;
      if (T.tool === "cut") {
        const p = ownerAt(hit.box);
        if (!p) return say("Nothing to cut there (or its group is locked)");
        if (Math.abs(hit.normal.y) > 0.5) return say("Cut a doorway in a wall: click its side");
        const at: V3 = [hit.point.x, hit.point.y, hit.point.z];
        if (op((l) => cutDoorway(l, p.id, at, e.shiftKey ? { sill: 1, height: 1.6 } : {}))) say(`${e.shiftKey ? "A window" : "A doorway"} cut in ${p.id}`);
      }
    };
    const onHover = (e: PointerEvent) => {
      if (T.tool !== "push" || e.buttons || T.playing) return setFace((f) => (f ? null : f));
      const hit = hitAt(e);
      const p = hit && ownerAt(hit.box);
      setFace(hit && p ? faceRect(hit.box, faceFromNormal(hit.normal)) : null);
    };
    dom.addEventListener("pointerdown", onDown, true);
    dom.addEventListener("pointerup", onUp);
    dom.addEventListener("pointermove", onHover);
    return () => {
      dom.removeEventListener("pointerdown", onDown, true);
      dom.removeEventListener("pointerup", onUp);
      dom.removeEventListener("pointermove", onHover);
    };
  }, [camera, dom]);
  return (
    <>
      {T.tool === "push" && face && <FaceMark {...face} />}
      {T.metrics && <Metrics3D />}
      <CursorMark />
    </>
  );
}
const lineObj = (pts: V3[], color: string, loop = false) => {
  // (a loop as a line back to its first point: the WebGPU renderer draws no LineLoop)
  const g = new THREE.BufferGeometry().setFromPoints((loop && pts.length ? [...pts, pts[0]] : pts).map((p) => new THREE.Vector3(...p)));
  const m = new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true });
  const o = new THREE.Line(g, m);
  o.renderOrder = 12;
  return o;
};
function Lines({ list }: { list: { pts: V3[]; color: string; loop?: boolean }[] }) {
  const objs = useMemo(() => list.map((x) => lineObj(x.pts, x.color, x.loop)), [JSON.stringify(list)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => objs.forEach((o) => (o.geometry.dispose(), (o.material as THREE.Material).dispose())), [objs]);
  return (
    <>
      {objs.map((o, i) => <primitive key={i} object={o} />)}
    </>
  );
}
function FaceMark({ min, max, f }: { min: V3; max: V3; f: FaceName }) {
  const a = { x: 0, y: 1, z: 2 }[f[1] as "x"];
  const [u, v] = [0, 1, 2].filter((k) => k !== a);
  const c = (i: number, j: number): V3 => {
    const p: V3 = [...min] as V3;
    p[u] = i ? max[u] : min[u];
    p[v] = j ? max[v] : min[v];
    return p;
  };
  return <Lines list={[{ pts: [c(0, 0), c(1, 0), c(1, 1), c(0, 1)], color: "#f3b46b", loop: true }]} />;
}
const ring = (c: V3, r: number, y: number, n = 48): V3[] => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * Math.PI * 2), y, c[2] + r * Math.sin((i / n) * Math.PI * 2)] as V3);
// The cursor (where a new box goes, where Play from here starts): a small cross on the floor.
function CursorMark() {
  useStore();
  const c = L.S.cursor;
  const y = c[1] + 0.02;
  return <Lines list={[{ pts: [[c[0] - 0.3, y, c[2]], [c[0] + 0.3, y, c[2]]], color: "#8fd3e8" }, { pts: [[c[0], y, c[2] - 0.3], [c[0], y, c[2] + 0.3]], color: "#8fd3e8" }]} />;
}
function Metrics3D() {
  useStore();
  useTools();
  const [, tick] = useState(0);
  const yaw = useRef(camYaw());
  useFrame(() => {
    const y = camYaw();
    if (Math.abs(y - yaw.current) > 0.03) {
      yaw.current = y;
      tick((k) => k + 1);
    }
  });
  const a = metricsArcs();
  const c = L.S.cursor;
  return (
    <Lines
      list={[
        { pts: a.walk.pts, color: "#7fcf8f" },
        { pts: a.run.pts, color: "#f39a4b" },
        { pts: a.fling.pts, color: "#b99cff" },
        { pts: ring(c, 0.45, c[1] + STEP), color: "#8fd3e8", loop: true },
        { pts: ring(c, 0.6, c[1] + JUMP_UP), color: "#6ab0ff", loop: true },
        { pts: [[c[0], c[1], c[2]], [c[0], c[1] + JUMP_UP, c[2]]], color: "#6ab0ff" }
      ]}
    />
  );
}

// ======================================================================================================== on the plan
const P = { rect: null as null | { x0: number; z0: number; x1: number; z1: number } };
// A press on the plan while a studio tool is on (plan.tsx calls this first): true when the tool took it.
export function planTool(e: React.PointerEvent, svg: SVGSVGElement | null): boolean {
  if (!svg || e.button !== 0 || !["draw", "ruler", "cut"].includes(T.tool)) return false;
  e.preventDefault();
  e.stopPropagation();
  const m = svg.getScreenCTM()!.inverse();
  const at = (ev: { clientX: number; clientY: number }) => {
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m);
    return [L.snapTo(p.x, L.S.coarse ? 1 : 0.5), L.snapTo(p.y, L.S.coarse ? 1 : 0.5)] as [number, number];
  };
  const raw = (ev: { clientX: number; clientY: number }) => {
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m);
    return [p.x, p.y] as [number, number];
  };
  if (T.tool === "cut") {
    // the plan: the wall under the press, cut at that point (at its foot)
    const [x, z] = raw(e);
    const hit = CISTERN_ROOM.boxes
      .map((b, i) => ({ b, i }))
      .filter(({ b }) => x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z && b.max.y - b.min.y > 2)
      .sort((p, q) => q.b.max.y - p.b.max.y)[0];
    const id = hit && L.ownerOf(hit.i);
    const p = id ? L.piece(id) : undefined;
    if (!hit || !p || !groupPickable(p.group)) return say("Click a wall to cut a doorway in it"), true;
    if (op((l) => cutDoorway(l, p.id, [x, hit.b.min.y, z], e.shiftKey ? { sill: 1, height: 1.6 } : {}))) say(`${e.shiftKey ? "A window" : "A doorway"} cut in ${p.id}`);
    return true;
  }
  const el = e.currentTarget as Element;
  el.setPointerCapture(e.pointerId);
  const a = T.tool === "ruler" ? raw(e) : at(e);
  const draw = T.tool === "draw";
  if (draw) P.rect = { x0: a[0], z0: a[1], x1: a[0], z1: a[1] };
  else setTool({ ruler: { a, b: a } });
  const move = (ev: PointerEvent) => {
    if (draw) {
      const b = at(ev);
      P.rect = { x0: a[0], z0: a[1], x1: b[0], z1: b[1] };
      L.emit();
    } else setTool({ ruler: { a, b: raw(ev) } });
  };
  const up = () => {
    el.removeEventListener("pointermove", move as EventListener);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
    const r = P.rect;
    P.rect = null;
    if (draw && r) {
      const w = Math.abs(r.x1 - r.x0), d = Math.abs(r.z1 - r.z0);
      if (w < 2 || d < 2) say("A room is at least 2 × 2 m: drag a bigger rectangle");
      else {
        let g = "";
        const rect = { x0: Math.min(r.x0, r.x1), z0: Math.min(r.z0, r.z1), x1: Math.max(r.x0, r.x1), z1: Math.max(r.z0, r.z1) };
        if (op((l) => void (g = drawRoom(l, rect)))) say(`${g}: a ${w} × ${d} m room (its walls and roof, and a floor where none lay under it). Doorway (C) cuts a way in; Push/pull (U) sizes it`);
      }
    }
    L.emit();
  };
  el.addEventListener("pointermove", move as EventListener);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  L.emit();
  return true;
}
export function StudioOnPlan({ span }: { span: number }) {
  useStore();
  useTools();
  const fs = span / 55;
  const c = L.S.cursor;
  const r = P.rect;
  const ru = T.ruler;
  const m = T.metrics ? metricsArcs() : null;
  return (
    <g className="lv-studio-plan" style={{ fontSize: fs }}>
      {r && (
        <g className="lv-draw">
          <rect x={Math.min(r.x0, r.x1)} y={Math.min(r.z0, r.z1)} width={Math.abs(r.x1 - r.x0)} height={Math.abs(r.z1 - r.z0)} />
          <text x={Math.min(r.x0, r.x1)} y={Math.min(r.z0, r.z1) - fs * 0.4}>{`${Math.abs(r.x1 - r.x0)} × ${Math.abs(r.z1 - r.z0)} m`}</text>
        </g>
      )}
      {ru && (
        <g className="lv-ruler">
          <line x1={ru.a[0]} y1={ru.a[1]} x2={ru.b[0]} y2={ru.b[1]} />
          <circle cx={ru.a[0]} cy={ru.a[1]} r={fs * 0.25} />
          <circle cx={ru.b[0]} cy={ru.b[1]} r={fs * 0.25} />
          <text x={(ru.a[0] + ru.b[0]) / 2} y={(ru.a[1] + ru.b[1]) / 2 - fs * 0.5}>{rulerText(ru)}</text>
        </g>
      )}
      {m && (
        <g className="lv-plan-metrics">
          <circle className="lv-m-walk" cx={c[0]} cy={c[2]} r={Math.max(0.05, m.walk.dist)} />
          <circle className="lv-m-run" cx={c[0]} cy={c[2]} r={Math.max(0.05, m.run.dist)} />
          <polyline className="lv-m-fling" points={m.fling.pts.map((p) => `${p[0]},${p[2]}`).join(" ")} />
          <polyline className="lv-m-run" points={m.run.pts.map((p) => `${p[0]},${p[2]}`).join(" ")} />
        </g>
      )}
    </g>
  );
}
// ======================================================================================================== the inspector
// Under the picked pieces: duplicate ×N, mirror, align, distribute, snap to the surface.
export function ArrangeRow() {
  const s = useStore();
  useLT();
  const [n, setN] = useState(3);
  const [axis, setAxis] = useState<0 | 1 | 2>(0);
  const [gap, setGap] = useState(0);
  const ids = s.sel;
  const lamp = LT.lamp && LT.lamp !== "bounce" ? LT.lamp : null;
  if (!ids.length && !lamp) return null;
  const pieces = ids.map(L.piece).filter((p): p is Piece => !!p);
  const props = pieces.filter((p) => p.kit === "prop");
  const ax = "xyz"[axis];
  const bounds = () => {
    const b = boundsIn(L.S.level);
    let min: V3 = [Infinity, Infinity, Infinity], max: V3 = [-Infinity, -Infinity, -Infinity];
    for (const id of ids) {
      const q = b.get(id);
      if (!q) continue;
      min = min.map((v, i) => Math.min(v, q.min[i])) as V3;
      max = max.map((v, i) => Math.max(v, q.max[i])) as V3;
    }
    return { min, max };
  };
  const dup = () => {
    const b = bounds();
    const size = Number.isFinite(b.max[axis] - b.min[axis]) ? b.max[axis] - b.min[axis] : 1;
    const step: V3 = [0, 0, 0];
    step[axis] = r2(size + gap);
    let made: string[] = [];
    if (op((l) => void (made = duplicateN(l, ids, n, step)))) {
      say(`${made.length} copies, ${step[axis]} m apart in ${ax}`);
      L.S.sel = made.slice(-ids.length);
      L.emit();
    }
  };
  const mirror = (a: 0 | 2) => {
    const c = L.S.cursor[a];
    let out = { made: [] as string[], skipped: [] as string[] };
    if (op((l) => void (out = mirrorCopy(l, ids, a, c)))) say(`Mirrored across ${"xyz"[a]} = ${r2(c)} (the cursor): ${out.made.length} made${out.skipped.length ? `, ${out.skipped.join(", ")} not (no mirror for its kit)` : ""}`);
  };
  return (
    <div className="lv-arrange">
      {ids.length > 0 && (
        <>
          <div className="lv-field">
            <span>×N</span>
            <div className="lv-row lv-tight">
              <input className="lv-num" type="number" min={1} max={50} value={n} onChange={(e) => setN(Math.max(1, Math.min(50, Math.round(+e.target.value || 1))))} aria-label="How many copies" />
              <select value={axis} onChange={(e) => setAxis(+e.target.value as 0 | 1 | 2)} aria-label="Along which axis">
                <option value={0}>along x</option>
                <option value={2}>along z</option>
                <option value={1}>up (y)</option>
              </select>
              <input className="lv-num" type="number" step={0.1} value={gap} onChange={(e) => setGap(+e.target.value || 0)} aria-label="Gap between copies (m)" title="The gap between copies (m)" />
              <button onClick={dup} title="Copies, each its size plus the gap on from the last">Duplicate</button>
            </div>
          </div>
          <div className="lv-field">
            <span>mirror</span>
            <div className="lv-row lv-tight">
              <button onClick={() => mirror(0)} title={`A mirrored copy across x = ${r2(L.S.cursor[0])} (the cursor)`}>across x</button>
              <button onClick={() => mirror(2)} title={`A mirrored copy across z = ${r2(L.S.cursor[2])} (the cursor)`}>across z</button>
            </div>
          </div>
        </>
      )}
      {ids.length > 1 && (
        <div className="lv-field">
          <span>align {ax}</span>
          <div className="lv-row lv-tight">
            {(["min", "mid", "max"] as const).map((to) => (
              <button key={to} onClick={() => op((l) => align(l, ids, axis, to)) && say(`Aligned in ${ax} (${to})`)} title={`Each piece's ${to === "mid" ? "middle" : to === "min" ? "low side" : "high side"} to the picked pieces' in ${ax}`}>
                {to}
              </button>
            ))}
            {ids.length > 2 && <button onClick={() => op((l) => distribute(l, ids, axis)) && say(`Spaced evenly in ${ax}`)} title={`Their middles evenly spaced in ${ax}, the first and last where they are`}>distribute</button>}
          </div>
        </div>
      )}
      {(props.length > 0 || lamp) && (
        <div className="lv-field">
          <span>snap</span>
          <div className="lv-row lv-tight">
            {props.length > 0 && <button onClick={() => op((l) => { for (const p of props) { const e = snapProp(l, p.id); if (e) return e; } }) && say("Down onto what is under it")}>props onto the floor</button>}
            {lamp && <button onClick={() => op((l) => snapLamp(l, lamp)) && say(`${lamp}: 0.4 m off the nearest surface`)}>lamp to the surface</button>}
          </div>
        </div>
      )}
    </div>
  );
}

// ======================================================================================================== the outline
// What a search finds: the id, the kit (its name or label), the kind, the group, the tag, the note.
export function pieceMatches(p: Piece, q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  const k = p as Piece & { kind?: string; tag?: string; note?: string };
  const hay = [p.id, p.kit ?? "box", isKit(p) ? KITS[p.kit].label : "", k.kind ?? "", p.group ?? "", k.tag ?? "", k.note ?? ""].join(" ").toLowerCase();
  return s.split(/\s+/).every((w) => hay.includes(w));
}
// A group's eye, isolate and lock, beside its name.
export function GroupControls({ g }: { g: string }) {
  useTools();
  const hidden = T.hidden.includes(g);
  const locked = T.locked.includes(g);
  const iso = T.isolate === g;
  const tog = (list: string[]) => (list.includes(g) ? list.filter((x) => x !== g) : [...list, g]);
  return (
    <span className="lv-grp-ctl">
      <button className={hidden ? "lv-on" : ""} aria-pressed={hidden} title={hidden ? "Show this group" : "Hide this group (the plan and Blockout)"} onClick={() => setTool({ hidden: tog(T.hidden) })}>{hidden ? "hidden" : "hide"}</button>
      <button className={iso ? "lv-on" : ""} aria-pressed={iso} title="Only this group (the plan and Blockout)" onClick={() => setTool({ isolate: iso ? null : g })}>solo</button>
      <button className={locked ? "lv-on" : ""} aria-pressed={locked} title={locked ? "Unlock: its pieces can be picked again" : "Lock: shown, but not picked in the view or the plan"} onClick={() => setTool({ locked: tog(T.locked) })}>{locked ? "locked" : "lock"}</button>
    </span>
  );
}
export { groupShown, groupPickable };

// ======================================================================================================== the budget
export function BudgetBar() {
  const s = useStore();
  const b = budgetOf(s.level, CISTERN_ROOM.boxes.length);
  const items: { k: keyof typeof BUDGET; label: string; about: string }[] = [
    { k: "boxes", label: "boxes", about: "Collision boxes: every one is tested by the walking and the throw" },
    { k: "draws", label: "draws ≈", about: "Draw calls a frame, estimated (the cistern measures about 70)" },
    { k: "lamps", label: "lamps", about: "Lamps and sconces: each a light in the room" },
    { k: "props", label: "props", about: "Props: models placed in the room" }
  ];
  return (
    <span className="lv-budget" aria-label="Budget">
      {items.map(({ k, label, about }) => {
        const f = b[k] / BUDGET[k];
        return (
          <span key={k} className={"lv-budget-item" + (f > 1 ? " lv-over" : f > 0.8 ? " lv-near" : "")} title={`${about}. ${b[k]} of ${BUDGET[k]}`}>
            {label} {b[k]}/{BUDGET[k]}
            <i style={{ ["--f" as string]: `${Math.min(1, f)}` }} />
          </span>
        );
      })}
    </span>
  );
}

// ======================================================================================================== hook points
// The panel slot (hooks.ts addPanel): the panels added by other parts (the solver, the recorded runs, the Ready gate), in
// the right-hand column under the review.
export function HookPanels() {
  useSyncExternalStore(subscribePanels, panelsVersion);
  useSyncExternalStore(L.subscribe, L.version); // (an `open` that asks the level or the role)
  if (!panels.length) return null;
  return (
    <>
      {panels.map((p) => {
        const on = panelShown(p);
        return (
          <section key={p.id} className={"lv-side lv-hook-panel" + (on ? " lv-hook-open" : "")} aria-label={p.label}>
            <button className="lv-grp" aria-expanded={on} onClick={() => setPanelOpen(p.id, !on)}>
              <span className="lv-caret">{on ? "▾" : "▸"}</span> {p.label}
            </button>
            {on && p.render()}
          </section>
        );
      })}
    </>
  );
}
Object.assign(window as unknown as Record<string, unknown>, { __levelsHooks: { addPanel, lastRun, onPlayEnded, stageOf, setStage } });
