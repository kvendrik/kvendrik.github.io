// The kits' part of the Levels page's 3D view (levels M4, M8): a changed kit piece or the side chamber drawn as grey
// stand-ins until the room is built again (its boxes as they are now; a box piece's are view.tsx's own), and the lamps:
// a dot for each (and the bounce), click one to pick it, then drag the gizmo to move it (the light follows at once).
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three/webgpu";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { orbitControls } from "../shared/engine/controls";
import { CISTERN_ROOM, LEVEL_SPECIALS } from "../29-portal/world";
import { boxesOf, isBox, type LevelFile, type Piece, type V3 } from "../ours/level";
import type { KitPiece } from "../ours/kits";
import * as L from "./store";
import { useStore } from "./ui";
import { LT, pickLamp, setLamp, useLT } from "./kitsUi";
import { dragging } from "./view";

const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
const v3 = (b: { min: THREE.Vector3; max: THREE.Vector3 }) => ({ min: [b.min.x, b.min.y, b.min.z] as V3, max: [b.max.x, b.max.y, b.max.z] as V3 });

// The boxes, as they are now, of the pieces that are not plain boxes and changed since `built`.
export function changedKitBoxes(built: LevelFile): { min: V3; max: V3 }[] {
  const was = new Map(built.pieces.map((p) => [p.id, JSON.stringify(p)]));
  const changed = new Set(L.S.level.pieces.filter((p) => !isBox(p) && JSON.stringify(p) !== was.get(p.id)).map((p) => p.id));
  if (!changed.size) return [];
  return CISTERN_ROOM.boxes.filter((_, i) => changed.has(L.ownerOf(i))).map(v3);
}
// The boxes of the pieces (not plain boxes) that were in `built` and are gone now.
export function goneKitBoxes(built: LevelFile): { min: V3; max: V3 }[] {
  const now = new Set(L.S.level.pieces.map((p) => p.id));
  const gone = new Set(built.pieces.filter((p) => !isBox(p) && !now.has(p.id)).map((p) => p.id));
  if (!gone.size) return [];
  const b = boxesOf(built, LEVEL_SPECIALS);
  return b.boxes.filter((_, i) => gone.has(b.owner[i])).map(v3);
}

// Where a piece with no boxes is (a prop: where it stands), for the gizmo.
export function placeOf(p: Piece): { min: V3; max: V3 } {
  const at = ((p as KitPiece).params?.at as V3 | undefined) ?? ([0, 0, 0] as V3);
  return { min: [at[0], at[1], at[2]], max: [at[0], at[1] + 0.5, at[2]] };
}

type Dot = { id: string; pos: V3; colour: string };
const dotsOf = (l: LevelFile): Dot[] => [
  ...l.room.lamps.map((x) => ({ id: x.id, pos: x.pos as V3, colour: x.colour })),
  ...(l.room.bounce ? [{ id: "bounce", pos: l.room.bounce.pos as V3, colour: l.room.bounce.colour }] : [])
];

export function KitsInCanvas() {
  useStore();
  useLT();
  const dots = dotsOf(L.S.level);
  const geo = useMemo(() => new THREE.SphereGeometry(0.14, 12, 8), []);
  const ring = useMemo(() => new THREE.SphereGeometry(0.24, 12, 8), []);
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#f3b46b", wireframe: true, depthTest: false, transparent: true }), []);
  return (
    <>
      {dots.map((d) => (
        <group key={d.id} position={d.pos}>
          <mesh
            geometry={geo}
            renderOrder={12}
            onClick={(e) => {
              e.stopPropagation();
              pickLamp(d.id);
            }}
          >
            <meshBasicMaterial color={d.colour} depthTest={false} transparent opacity={d.id === "bounce" ? 0.55 : 0.9} />
          </mesh>
          {LT.lamp === d.id && <mesh geometry={ring} material={ringMat} renderOrder={12} />}
        </group>
      ))}
      <PropMarks />
      <LampGizmo />
    </>
  );
}

// The props (they have no boxes to click): a small mark over each, click it to pick the prop (shift adds).
function PropMarks() {
  useStore();
  const geo = useMemo(() => new THREE.OctahedronGeometry(0.09), []);
  const sel = new Set(L.S.sel);
  const props = L.S.level.pieces.filter((p) => p.kit === "prop") as KitPiece[];
  return (
    <>
      {props.map((p) => {
        const at = (p.params?.at as V3 | undefined) ?? ([0, 0, 0] as V3);
        return (
          <mesh
            key={p.id}
            geometry={geo}
            position={[at[0], at[1] + 0.9, at[2]]}
            renderOrder={12}
            onClick={(e) => {
              e.stopPropagation();
              L.select(p.id, e.nativeEvent.shiftKey);
            }}
          >
            <meshBasicMaterial color={sel.has(p.id) ? "#f3b46b" : "#c9d3d8"} depthTest={false} transparent opacity={0.85} />
          </mesh>
        );
      })}
    </>
  );
}

// The picked lamp's gizmo: a drag moves it (one undo step), snapped like the pieces.
function LampGizmo() {
  useStore();
  useLT();
  const camera = useThree((s) => s.camera);
  const dom = useThree((s) => s.gl.domElement) as HTMLCanvasElement;
  const scene = useThree((s) => s.scene);
  const anchor = useMemo(() => new THREE.Object3D(), []);
  const tc = useMemo(() => {
    const t = new TransformControls(camera, dom);
    t.setSize(0.7);
    return t;
  }, [camera, dom]);
  const start = useRef<{ at: THREE.Vector3; pos: V3; id: string; group: string } | null>(null);
  useEffect(() => {
    scene.add(anchor);
    const helper = tc.getHelper();
    scene.add(helper);
    const onDrag = (e: { value: unknown }) => {
      dragging.current = !!e.value;
      if (orbitControls.current) orbitControls.current.enabled = !e.value;
      const id = LT.lamp;
      const d = id ? dotsOf(L.S.level).find((x) => x.id === id) : null;
      if (e.value && id && d) start.current = { at: anchor.position.clone(), pos: [...d.pos] as V3, id, group: L.newGroup("lamp") };
      else start.current = null;
    };
    const onChange = () => {
      const s = start.current;
      if (!s) return;
      const d = anchor.position.clone().sub(s.at);
      const to: V3 = [r6(s.pos[0] + L.snapTo(d.x)), r6(s.pos[1] + L.snapTo(d.y)), r6(s.pos[2] + L.snapTo(d.z))];
      setLamp(s.id, (x) => (x.pos = to), s.group);
    };
    tc.addEventListener("dragging-changed", onDrag as never);
    tc.addEventListener("objectChange", onChange);
    return () => {
      tc.removeEventListener("dragging-changed", onDrag as never);
      tc.removeEventListener("objectChange", onChange);
      tc.detach();
      scene.remove(helper, anchor);
      tc.dispose();
    };
  }, [tc, anchor, scene]);
  useEffect(() => {
    if (start.current) return;
    const d = LT.lamp ? dotsOf(L.S.level).find((x) => x.id === LT.lamp) : null;
    if (!d) {
      tc.detach();
      return;
    }
    anchor.position.set(...d.pos);
    anchor.updateMatrixWorld();
    if (tc.object !== anchor) tc.attach(anchor);
  });
  return null;
}
