// The Levels page's asset drawer (Studio M3, LEVELS.md "Models in levels"): the catalogue's models as thumbnails
// (tools/thumbs.js renders them with the Models page's own studio), in a panel on the right (hooks.ts addPanel). Drag one
// into the 3D view and it lands on the surface under the pointer (the game's own raycast against the level's boxes: on a
// floor or a top where it points, at the foot of a wall where it points at a wall), standing at its real height (its
// import record), facing the camera, as a prop piece of kind "static" (or dressing, when its record has no collision).
// One edit: undone, kept, exported, a change list. While dragging, a ghost box shows where it will stand.
// Click a thumbnail instead to place it at the cursor (the last point clicked in the view).
//
// The inspector of a picked prop (kitsUi.tsx shows <PropModel /> under a prop's fields): its model, its kind, its import
// record in words, its box, and Open in Models (the Models page at #model=<id>).
//
// Mount points: extras.tsx (<DrawerInCanvas /> in the 3D view's canvas: the camera and the ghost) and kitsUi.tsx
// (<PropModel />); the panel adds itself.
import "./assetDrawer.css";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three/webgpu";
import { CISTERN_ROOM, raycast } from "../29-portal/world";
import type { V3 } from "../ours/level";
import type { KitPiece } from "../ours/kits";
import { asset, assetEntry, type AssetEntry } from "../shared/assets";
import { importLines, isPropKind, modelOfProp, modelPageLink, placeableModels, PROP_KIND_LABEL, propBounds, propParams, PROP_KINDS, type PropKind } from "../shared/modelImport";
import { topAt } from "./blockout";
import { addPanel } from "./hooks";
import { R as Rv } from "./proposals";
import { nextKitId } from "./kitOps";
import * as L from "./store";
import { T as Tools } from "./tools";

const MIME = "application/x-portals-model";
const short = (id: string) => id.replace(/^model:/, "");
const thumbOf = (e: AssetEntry): string | null => {
  if (!e.import?.thumb) return null;
  try {
    return asset("image:model-thumbs", short(e.id)); // (tools/thumbs.js; the record's `thumb` says it is there)
  } catch {
    return null;
  }
};

// ---- the drawer's state: what is being dragged, and where it would land
const D = { dragging: null as string | null, ghost: null as { min: V3; max: V3 } | null, camera: null as THREE.Camera | null, dom: null as HTMLCanvasElement | null };
let ver = 0;
const subs = new Set<() => void>();
const emitD = () => {
  ver++;
  for (const f of subs) f();
};
const useD = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => ver);

// Where a model dropped at the pointer would stand: the hit under it (the game's raycast, the boxes the game collides
// with), on a top (a floor, a block, a ledge) where it points at one, else at the foot of the wall it points at, out
// from it by half the model's depth, on what is under there. x and z on the page's grid; y the surface's own.
export function landingAt(clientX: number, clientY: number, id: string): { at: V3; on?: string; yaw: number } | null {
  const cam = D.camera, dom = D.dom;
  if (!cam || !dom) return null;
  const r = dom.getBoundingClientRect();
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), cam);
  const hit = raycast(ray.ray.origin, ray.ray.direction, 200);
  if (!hit) return null;
  const e = assetEntry(id);
  const size = e.import?.size ?? [0.5, 0.5, 0.5];
  const s = L.snap();
  let at: V3;
  let on: string | undefined;
  if (hit.normal.y > 0.5) {
    at = [L.snapTo(hit.point.x, s), hit.point.y, L.snapTo(hit.point.z, s)];
    const owner = L.ownerOf(hit.box);
    const p = owner ? L.piece(owner) : undefined;
    // stands on a piece that isn't the floor: it moves with it (the cistern's jars on the gallery, the shrine)
    if (p && (p as { kind?: string }).kind !== "floor" && p.kit !== "prop") on = p.id;
  } else {
    const out = Math.max(size[0], size[2]) / 2 + 0.05;
    const x = hit.point.x + hit.normal.x * out, z = hit.point.z + hit.normal.z * out;
    const y = topAt(L.S.level, x, z, hit.point.y + 0.01) ?? CISTERN_ROOM.start.feet[1];
    at = [L.snapTo(x, s), y, L.snapTo(z, s)];
  }
  const yaw = Math.round(Math.atan2(cam.position.x - at[0], cam.position.z - at[2]) * 1000) / 1000;
  return { at, on, yaw };
}

// One edit: the model as a prop piece at `at` (kind static, or dressing when its record has no collision).
export function placeModel(id: string, at: V3, opts: { yaw?: number; on?: string; kind?: PropKind | null } = {}): string {
  const e = assetEntry(id);
  let made = "";
  L.edit((l) => {
    made = nextKitId(l, short(id));
    const params = propParams(e, at, opts.yaw ?? 0);
    if (opts.on) params.on = opts.on;
    const kind = opts.kind === undefined ? (e.import?.collision === "none" ? null : "static") : opts.kind;
    const piece = { id: made, group: "props", kit: "prop", ...(kind ? { kind } : {}), params } as unknown as KitPiece;
    l.pieces.push(piece);
  });
  if (made) {
    L.S.cursor = [...at] as V3;
    L.select(made);
  }
  return made;
}
// From the pointer (the drop), or at the cursor.
export function placeAtPointer(id: string, clientX: number, clientY: number): string | null {
  const w = landingAt(clientX, clientY, id);
  return w ? placeModel(id, w.at, { yaw: w.yaw, on: w.on }) : null;
}
export const placeAtCursor = (id: string) => placeModel(id, [...L.S.cursor] as V3);

// ---- the panel
function Drawer() {
  useD();
  const [q, setQ] = useState("");
  const all = placeableModels();
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = all.filter((e) => words.every((w) => [e.id, e.label, e.viewer?.group ?? "", ...(e.tags ?? [])].join(" ").toLowerCase().includes(w)));
  return (
    <div className="ad-drawer">
      <p className="lv-note">Drag a model into the 3D view: it stands on the surface under the pointer, at its real size, solid (a box from its import record). Or click one to put it at the cursor.</p>
      <input className="ad-search" type="search" placeholder="Search models" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search models" />
      <div className="ad-grid" role="list">
        {list.map((e) => {
          const t = thumbOf(e);
          return (
            <button
              key={e.id}
              role="listitem"
              className={"ad-tile" + (D.dragging === e.id ? " ad-tile-drag" : "")}
              draggable
              title={`${e.label} (${e.id}): ${e.import?.height ?? "?"} m high. Drag into the view, or click to put it at the cursor.`}
              onDragStart={(ev) => {
                ev.dataTransfer.setData(MIME, e.id);
                ev.dataTransfer.setData("text/plain", e.id);
                ev.dataTransfer.effectAllowed = "copy";
                D.dragging = e.id;
                emitD();
              }}
              onDragEnd={() => {
                D.dragging = null;
                D.ghost = null;
                emitD();
              }}
              onClick={() => placeAtCursor(e.id)}
            >
              {t ? <img src={t} alt="" loading="lazy" draggable={false} /> : <span className="ad-none">no picture</span>}
              <span className="ad-label">{e.label}</span>
            </button>
          );
        })}
        {!list.length && <p className="lv-note">No model matches.</p>}
      </div>
    </div>
  );
}
addPanel({ id: "models", label: "Models", render: () => <Drawer />, open: () => Rv.role === "finish" });

// ---- in the 3D view's canvas: the camera for the drop, and the ghost while dragging
export function DrawerInCanvas() {
  const camera = useThree((s) => s.camera);
  const dom = useThree((s) => s.gl.domElement) as HTMLCanvasElement;
  useD();
  D.camera = camera;
  D.dom = dom;
  useEffect(() => {
    // the drop lands on whatever is on top in the view (the canvas, or an overlay over it): listen on the view's box
    const view = dom.closest(".lv-3d") ?? dom.parentElement;
    if (!view) return;
    const idOf = (e: DragEvent) => D.dragging ?? e.dataTransfer?.getData(MIME) ?? "";
    const over = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes(MIME) || Tools.playing) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      const id = idOf(e);
      if (!id) return;
      const w = landingAt(e.clientX, e.clientY, id);
      const rec = assetEntry(id).import;
      const g = w ? propBounds({ ...propParams(assetEntry(id), w.at, w.yaw) } as never, rec, false) : null;
      const key = JSON.stringify(g);
      if (key !== JSON.stringify(D.ghost)) {
        D.ghost = g;
        emitD();
      }
    };
    const leave = (e: DragEvent) => {
      if (e.target === view && D.ghost) {
        D.ghost = null;
        emitD();
      }
    };
    const drop = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes(MIME) || Tools.playing) return;
      e.preventDefault();
      const id = e.dataTransfer.getData(MIME) || D.dragging;
      D.ghost = null;
      D.dragging = null;
      emitD();
      if (id) placeAtPointer(id, e.clientX, e.clientY);
    };
    view.addEventListener("dragover", over as EventListener);
    view.addEventListener("dragleave", leave as EventListener);
    view.addEventListener("drop", drop as EventListener);
    return () => {
      view.removeEventListener("dragover", over as EventListener);
      view.removeEventListener("dragleave", leave as EventListener);
      view.removeEventListener("drop", drop as EventListener);
    };
  }, [dom]);
  const g = D.ghost;
  if (!g) return null;
  const size: V3 = [g.max[0] - g.min[0], g.max[1] - g.min[1], g.max[2] - g.min[2]];
  return (
    <mesh position={[(g.min[0] + g.max[0]) / 2, (g.min[1] + g.max[1]) / 2, (g.min[2] + g.max[2]) / 2]} renderOrder={999}>
      <boxGeometry args={size} />
      <meshBasicMaterial color="#7fd8a8" wireframe transparent opacity={0.9} depthTest={false} />
    </mesh>
  );
}

// ---- in the inspector, under a prop's fields: its model, kind, import record, box, and Open in Models
export function PropModel({ p }: { p: KitPiece }) {
  const e = modelOfProp(p.params?.file);
  const kind = (p as { kind?: unknown }).kind;
  if (!e) return <p className="lv-note">Its model, “{String(p.params?.file ?? "")}”, isn&apos;t in the asset catalogue.</p>;
  const rec = e.import;
  const t = thumbOf(e);
  const solid = (kind === "static" || kind === "portals") && rec?.collision !== "none";
  const b = solid ? propBounds(p.params as never, rec) : null;
  const setKind = (k: string) =>
    L.edit((l) => {
      const q = l.pieces.find((x) => x.id === p.id) as (KitPiece & { kind?: string }) | undefined;
      if (!q) return;
      if (isPropKind(k)) q.kind = k as never;
      else delete q.kind;
    });
  return (
    <div className="ad-prop">
      <div className="ad-prop-head">
        {t && <img src={t} alt="" width={48} height={48} />}
        <div>
          <b>{e.label}</b>
          <div className="lv-dim lv-mono">{e.id}</div>
          <a className="ad-open" href={modelPageLink(e.id)} target="_blank" rel="noreferrer" title="The Models page on this model (its credit, numbers and where it is used)">
            Open in Models ↗
          </a>
        </div>
      </div>
      <div className="lv-field" title="What it does in the game: its behaviour is the level's, never the mesh's">
        <span>kind</span>
        <select value={isPropKind(kind) ? kind : ""} onChange={(ev) => setKind(ev.target.value)} aria-label="prop kind">
          <option value="">{PROP_KIND_LABEL.dressing}</option>
          {PROP_KINDS.map((k) => (
            <option key={k} value={k} disabled={k === "portals" && !rec?.portals && kind !== "portals"}>
              {PROP_KIND_LABEL[k]}
              {k === "portals" && !rec?.portals ? " (its record says no)" : ""}
            </option>
          ))}
        </select>
      </div>
      {(kind === "static" || kind === "portals") && rec?.collision === "none" && <p className="lv-was">Its import record has no collision: no box (set one in the registry).</p>}
      {b && (
        <p className="lv-note lv-mono">
          box {b.min.map((v) => v.toFixed(2)).join(", ")} → {b.max.map((v) => v.toFixed(2)).join(", ")}
        </p>
      )}
      <details className="ad-record">
        <summary>Import record</summary>
        <ul>
          {importLines(rec).map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

// Handles for scripts (tests and screenshots).
Object.assign(window as unknown as Record<string, unknown>, { __levelsDrawer: { D, landingAt, placeModel, placeAtPointer, placeAtCursor, models: () => placeableModels().map((e) => e.id) } });
