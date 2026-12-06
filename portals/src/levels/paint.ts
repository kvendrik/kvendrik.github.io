// Painting which surfaces take a portal (M5): the Puzzle Maker's white and black panels. A click with the paint tool sets
// a whole piece to take or refuse a portal (BoxPiece.refuse), or, with "one face", just the face clicked (BoxPiece.faces,
// by the face's outward normal; a face painted back to what the piece says loses its own paint). Every stroke is one
// edit through store.ts, so it is undone, kept and exported like any other. Boxes only: a special piece's boxes are made
// in code.
import * as THREE from "three/webgpu";
import { isBox, type BoxPiece, type Face, type Faces } from "../ours/level";
import { isKit, type KitPiece } from "../ours/kits";
import { CISTERN_ROOM, type Box } from "../29-portal/world";
import * as L from "./store";
import { T } from "./tools";

export const faceOf = (n: THREE.Vector3): Face => {
  const a = Math.abs(n.x) > 0.5 ? 0 : Math.abs(n.y) > 0.5 ? 1 : 2;
  return `${n.getComponent(a) > 0 ? "+" : "-"}${"xyz"[a]}` as Face;
};
// The order view.tsx's boxesGeometry draws a box's faces in.
export const FACE_ORDER: Face[] = ["+x", "-x", "+y", "-y", "+z", "-z"];

// Whether a piece's face refuses a portal (its own paint, else the piece's).
export const pieceRefuses = (p: BoxPiece, f?: Face) => (f && p.faces?.[f] ? p.faces[f] === "refuses" : !!p.refuse);
export const paintedFaces = (p: BoxPiece) => Object.keys(p.faces ?? {}).length;

// The boxes a piece made (in the room as now built), and whether their face `f` (or every face) refuses a portal.
function piecesBoxes(id: string) {
  return CISTERN_ROOM.boxes.filter((_, i) => L.ownerOf(i) === id);
}
const boxRefuses = (b: Box, f?: Face | null) => {
  const faces = (b as Box & { faces?: Faces }).faces;
  return f && faces?.[f] ? faces[f] === "refuses" : !!b.refuse;
};

// Paint one piece (as part of `group`: a run of clicks is one undo step only if the caller says so). Returns why not.
// A box piece: its `refuse` (and `faces`). A kit piece (kits.ts): its `refuse`, forcing every one of its boxes (painted
// back to its kit's own rule with the inspector), and `faces`, applied to each of its boxes (level.ts boxesOf). A special
// piece's boxes are its code's.
export function paint(id: string, face?: Face | null, brush = T.brush, group?: string): string | null {
  const p = L.piece(id);
  if (!p) return "No such piece";
  if (!isBox(p) && !isKit(p)) return `${id} is a ${p.kit} piece: its portal faces are set by its code, not painted`;
  const want = brush === "refuses";
  const mine = piecesBoxes(id);
  const has = (q: { faces?: Faces }) => Object.keys(q.faces ?? {}).length > 0;
  // already so: nothing to do (not an undo step)
  if (face ? mine.every((b) => boxRefuses(b, face) === want) : mine.every((b) => boxRefuses(b) === want) && !has(p as { faces?: Faces })) return null;
  L.edit((l) => {
    const q = l.pieces.find((x) => x.id === id) as (BoxPiece | KitPiece) & { faces?: Faces } | undefined;
    if (!q) return;
    if (face) {
      const faces: Faces = { ...(q.faces ?? {}) };
      // (a box piece's face painted back to the box's own flag loses its paint)
      if (isBox(q) && !!q.refuse === want) delete faces[face];
      else faces[face] = brush;
      q.faces = Object.keys(faces).length ? faces : undefined;
    } else {
      q.refuse = isBox(q) ? want || undefined : want;
      q.faces = undefined;
    }
  }, group);
  return null;
}

// Blockout's colours for a box with faces painted apart: one per face in FACE_ORDER, or undefined (all as the box).
export function faceColours(b: Box, pale: THREE.Color, dark: THREE.Color): THREE.Color[] | undefined {
  const faces = (b as Box & { faces?: Faces }).faces;
  if (!faces) return undefined;
  return FACE_ORDER.map((f) => ((faces[f] ? faces[f] === "refuses" : !!b.refuse) ? dark : pale));
}

// A press on a piece's footprint on the plan, with the paint tool: paints the whole piece (plan.tsx). True if it did.
export function planPaint(id: string, e: { altKey: boolean; button: number; stopPropagation: () => void; preventDefault: () => void }) {
  if (T.tool !== "paint" || e.button !== 0) return false;
  e.stopPropagation();
  e.preventDefault();
  const brush = e.altKey ? (T.brush === "takes" ? "refuses" : "takes") : T.brush;
  const why = paint(id, null, brush);
  L.S.message = why ?? `${id}: ${brush === "refuses" ? "refuses a portal" : "takes a portal"}`;
  L.emit();
  return true;
}
