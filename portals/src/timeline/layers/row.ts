// Workshop timeline: what every layer row is given (layers/*.tsx draw one kind each).
import type { ClipCtx, ClipEdit, LayerDef, Span } from "../clip";

export type RowProps = {
  d: LayerDef;
  e: ClipEdit;
  ctx: ClipCtx;
  s: Span; // where it sits (layers/model.ts spanOf)
  x: (t: number) => number; // seconds to px on the tracks
  secs: (px: number) => number; // px of travel to seconds
  dur: number; // the ruler's length (s)
  h: number; // the row's height
  sel: boolean;
  selKey: number | null;
  setSel: (id: string, key?: number | null) => void;
  ready: boolean; // the game is at the clip (edits play)
};
// a key's title: its name, time and frame
export const keyTitle = (label: string, t: number) => `${label} · ${Math.round(t * 1000)} ms · f ${Math.round(t * 60)}`;
