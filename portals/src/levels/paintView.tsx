// M5 in the 3D view: the "would a portal fit here" ghost under the cursor (the game's own raycast and landing(), at the
// size picked: green where a portal of that size fits, amber where the face squeezes it smaller, red where the face
// refuses one or is too small), and the paint tool (a click paints the piece under the cursor, or with "one face" the
// face; Alt paints the other way). The tool strip over the view picks the tool, the brush and the ghost's size.
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import * as THREE from "three/webgpu";
import { HALF, landing, refusesFace } from "../29-portal/portal";
import { raycast, room } from "../29-portal/world";
import { isBox } from "../ours/level";
import * as L from "./store";
import { faceOf, paint } from "./paint";
import { setTool, subscribeTools, T, toolsVersion } from "./tools";

const COL = { fits: "#7fcf8f", squeezed: "#f3b46b", refused: "#e0766a", takes: "#d9d3c4", refuses: "#8a847c" };
export const useTools = () => {
  useSyncExternalStore(subscribeTools, toolsVersion);
  return T;
};

// An oval of radius 1 in its own x-y plane (the portal's frame: right, up, out), and a unit square, as line loops.
function ovalGeometry() {
  const pts: number[] = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    pts.push(Math.cos(a), Math.sin(a), 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

// Where the pointer is over the view, as a ray.
const ndc = new THREE.Vector2();
const ray = new THREE.Raycaster();
function rayAt(e: { clientX: number; clientY: number }, dom: HTMLElement, camera: THREE.Camera) {
  const r = dom.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray;
}

export function PaintAndGhost() {
  useTools();
  const camera = useThree((s) => s.camera);
  const dom = useThree((s) => s.gl.domElement) as HTMLCanvasElement;
  const scene = useThree((s) => s.scene);
  const parts = useMemo(() => {
    const oval = new THREE.Line(ovalGeometry(), new THREE.LineBasicMaterial({ color: COL.fits, depthTest: false, transparent: true }));
    const inner = new THREE.Line(oval.geometry, new THREE.LineBasicMaterial({ color: COL.fits, depthTest: false, transparent: true, opacity: 0.45 }));
    inner.scale.setScalar(0.62);
    oval.add(inner);
    const face = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COL.refused, depthTest: false, transparent: true, opacity: 0.85 }));
    face.geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(8 * 3), 3));
    oval.renderOrder = inner.renderOrder = face.renderOrder = 12;
    oval.visible = face.visible = false;
    oval.frustumCulled = inner.frustumCulled = face.frustumCulled = false;
    return { oval, inner, face };
  }, []);
  // the label beside the cursor
  const label = useMemo(() => {
    const d = document.createElement("div");
    d.className = "lv-ghost-label";
    d.setAttribute("aria-hidden", "true");
    return d;
  }, []);
  useEffect(() => {
    scene.add(parts.oval, parts.face);
    dom.parentElement?.appendChild(label);
    return () => {
      scene.remove(parts.oval, parts.face);
      label.remove();
    };
  }, [scene, dom, parts, label]);

  useEffect(() => {
    const hide = () => {
      parts.oval.visible = parts.face.visible = false;
      label.style.opacity = "0";
    };
    // a face's outline: the rectangle of the box's side the ray hit
    const outline = (box: number, n: THREE.Vector3, colour: string) => {
      const b = room.current.boxes[box];
      const a = Math.abs(n.x) > 0.5 ? 0 : Math.abs(n.y) > 0.5 ? 1 : 2;
      const u = (a + 1) % 3, v = (a + 2) % 3;
      const at = n.getComponent(a) > 0 ? b.max.getComponent(a) : b.min.getComponent(a);
      const c = (su: number, sv: number) => {
        const p = new THREE.Vector3();
        p.setComponent(a, at + n.getComponent(a) * 0.01);
        p.setComponent(u, su ? b.max.getComponent(u) : b.min.getComponent(u));
        p.setComponent(v, sv ? b.max.getComponent(v) : b.min.getComponent(v));
        return p;
      };
      const q = [c(0, 0), c(1, 0), c(1, 1), c(0, 1)];
      const pos = parts.face.geometry.getAttribute("position") as THREE.BufferAttribute;
      [0, 1, 1, 2, 2, 3, 3, 0].forEach((k, i) => pos.setXYZ(i, q[k].x, q[k].y, q[k].z));
      pos.needsUpdate = true;
      parts.face.geometry.computeBoundingSphere();
      (parts.face.material as THREE.LineBasicMaterial).color.set(colour);
      parts.face.visible = true;
    };
    const onMove = (e: PointerEvent) => {
      if (T.playing || (!T.ghost && T.tool !== "paint") || e.buttons) return hide();
      const r = rayAt(e, dom, camera);
      const hit = raycast(r.origin, r.direction, 200);
      if (!hit) return hide();
      const id = L.ownerOf(hit.box);
      const p = id ? L.piece(id) : undefined;
      const refused = refusesFace(room.current.boxes[hit.box], hit.normal);
      let text = "";
      let colour = COL.fits;
      parts.oval.visible = false;
      parts.face.visible = false;
      if (T.ghost) {
        const spot = landing(hit, r.direction, T.size, []);
        if (spot) {
          const squeezed = spot.size < T.size - 1e-3;
          colour = squeezed ? COL.squeezed : COL.fits;
          parts.oval.position.copy(spot.pos);
          parts.oval.quaternion.copy(spot.quat);
          parts.oval.scale.set(HALF.x * spot.size, HALF.y * spot.size, 1);
          text = squeezed ? `squeezed to ${(2 * HALF.y * spot.size).toFixed(1)} m (${spot.size.toFixed(2)})` : `a ${(2 * HALF.y * spot.size).toFixed(1)} m portal fits`;
        } else {
          colour = COL.refused;
          parts.oval.position.copy(hit.point).addScaledVector(hit.normal, 0.02);
          parts.oval.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), hit.normal);
          parts.oval.scale.set(HALF.x * T.size, HALF.y * T.size, 1);
          text = refused ? "refuses a portal" : "no room for one here";
          outline(hit.box, hit.normal, COL.refused);
        }
        (parts.oval.material as THREE.LineBasicMaterial).color.set(colour);
        (parts.inner.material as THREE.LineBasicMaterial).color.set(colour);
        parts.oval.visible = true;
      }
      if (T.tool === "paint") {
        const brush = e.altKey ? (T.brush === "takes" ? "refuses" : "takes") : T.brush;
        outline(hit.box, hit.normal, brush === "refuses" ? COL.refuses : COL.takes);
        const what = p && !isBox(p) ? `${id}: not paintable` : `${T.face ? `${id} ${faceOf(hit.normal)}` : id} → ${brush}`;
        text = text ? `${text} · ${what}` : what;
        if (!T.ghost) colour = brush === "refuses" ? COL.refuses : COL.takes;
      }
      const box = dom.getBoundingClientRect();
      label.textContent = text;
      label.style.color = colour;
      label.style.transform = `translate(${e.clientX - box.left + 14}px, ${e.clientY - box.top + 14}px)`;
      label.style.opacity = text ? "1" : "0";
    };
    // a click (not a drag) with the paint tool paints what is under it
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => (down = e.button === 0 ? { x: e.clientX, y: e.clientY } : null);
    const onUp = (e: PointerEvent) => {
      const d = down;
      down = null;
      if (!d || T.playing || T.tool !== "paint" || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) return;
      const r = rayAt(e, dom, camera);
      const hit = raycast(r.origin, r.direction, 200);
      if (!hit) return;
      const id = L.ownerOf(hit.box);
      if (!id) return;
      const brush = e.altKey ? (T.brush === "takes" ? "refuses" : "takes") : T.brush;
      const why = paint(id, T.face ? faceOf(hit.normal) : null, brush);
      L.S.message = why ?? `${id}${T.face ? " " + faceOf(hit.normal) : ""}: ${brush === "refuses" ? "refuses a portal" : "takes a portal"}`;
      L.emit();
      onMove(e);
    };
    dom.addEventListener("pointermove", onMove);
    dom.addEventListener("pointerleave", hide);
    dom.addEventListener("pointerdown", onDown);
    dom.addEventListener("pointerup", onUp);
    return () => {
      dom.removeEventListener("pointermove", onMove);
      dom.removeEventListener("pointerleave", hide);
      dom.removeEventListener("pointerdown", onDown);
      dom.removeEventListener("pointerup", onUp);
      hide();
    };
  }, [dom, camera, parts, label]);
  return null;
}

// ---- the tool strip, over the 3D view's top right
const SIZES_SHOWN = [0.6, 1, 1.6, 2.4, 3.2];
export function ToolStrip() {
  const t = useTools();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (T.playing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      const k = e.key.toLowerCase();
      if (k === "p") setTool({ tool: T.tool === "paint" ? "select" : "paint" });
      else if (k === "v") setTool({ tool: "select" });
      else if (k === "f") setTool({ ghost: !T.ghost });
      else if (k === "[" || k === "]") {
        const i = SIZES_SHOWN.indexOf(T.size);
        setTool({ size: SIZES_SHOWN[Math.max(0, Math.min(SIZES_SHOWN.length - 1, (i < 0 ? 2 : i) + (k === "]" ? 1 : -1)))] });
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  if (t.playing) return null;
  return (
    <div className="lv-tools" role="toolbar" aria-label="Tools">
      <div className="lv-seg">
        <button className={t.tool === "select" ? "lv-on" : ""} aria-pressed={t.tool === "select"} onClick={() => setTool({ tool: "select" })} title="Pick and move pieces (V)">Select</button>
        <button className={t.tool === "paint" ? "lv-on" : ""} aria-pressed={t.tool === "paint"} onClick={() => setTool({ tool: "paint" })} title="Paint which surfaces take a portal: click a piece in the view or the plan (P; Alt paints the other way)">Paint</button>
      </div>
      {t.tool === "paint" && (
        <>
          <div className="lv-seg" role="group" aria-label="Brush">
            <button className={t.brush === "takes" ? "lv-on" : ""} aria-pressed={t.brush === "takes"} onClick={() => setTool({ brush: "takes" })} title="Paint: takes a portal (pale)"><i className="lv-swatch lv-swatch-pale" />takes</button>
            <button className={t.brush === "refuses" ? "lv-on" : ""} aria-pressed={t.brush === "refuses"} onClick={() => setTool({ brush: "refuses" })} title="Paint: refuses a portal (dark)"><i className="lv-swatch lv-swatch-dark" />refuses</button>
          </div>
          <div className="lv-seg" role="group" aria-label="What a click paints">
            <button className={!t.face ? "lv-on" : ""} aria-pressed={!t.face} onClick={() => setTool({ face: false })} title="A click paints the whole piece">piece</button>
            <button className={t.face ? "lv-on" : ""} aria-pressed={t.face} onClick={() => setTool({ face: true })} title="A click paints just the face clicked (the 3D view)">face</button>
          </div>
        </>
      )}
      <div className="lv-seg" role="group" aria-label="Fit ghost">
        <button className={t.ghost ? "lv-on" : ""} aria-pressed={t.ghost} onClick={() => setTool({ ghost: !t.ghost })} title="Show whether a portal fits where you point (F)">Fit</button>
        <select value={t.size} onChange={(e) => setTool({ size: +e.target.value })} aria-label="Ghost portal size" title="The ghost's size ([ and ])">
          {SIZES_SHOWN.map((s) => <option key={s} value={s}>{`${(2 * HALF.y * s).toFixed(1)} m${s === 1.6 ? " (new)" : ""}`}</option>)}
        </select>
      </div>
    </div>
  );
}
