// Workshop timeline: the edits the layer kinds make (seconds; whole frames unless `free`), each one undo step per drag
// or slider (its group), and the pointer drag they share.
import { FPS, type LayerDef, type LayerEdit } from "../clip";
import * as E from "../engine";

export const snapF = (s: number, free = false) => (free ? Math.round(s * 1000) / 1000 : Math.round(s * FPS) / FPS);
const edit = (d: LayerDef, fn: (l: LayerEdit) => void, group?: string) => E.setEdits((x) => { if (x[d.id]) fn(x[d.id]); }, group);

export const shift = (d: LayerDef, to: number, free: boolean, g?: string) => edit(d, (l) => { l.delay = Math.max(0, snapF(to, free)); }, g);
// a new length: keys scale together; a span with eased ends keeps them (and room for them)
export function stretch(d: LayerDef, len: number, free: boolean, g?: string) {
  edit(d, (l) => {
    const min = d.kind === "span" && d.ease ? (l.vals![d.ease.in] + l.vals![d.ease.out]) / 2 + 0.1 : (d as { minDur?: number }).minDur ?? 2 / FPS;
    const L = Math.max(min, snapF(len, free));
    if (l.keys) {
      const f = L / l.keys[l.keys.length - 1];
      l.keys = l.keys.map((t) => Math.round(t * f * 1e4) / 1e4);
      l.dur = l.keys[l.keys.length - 1];
    } else l.dur = L;
  }, g);
}
// the start moved, the end kept
export function trim(d: LayerDef, start: number, end: number, free: boolean, g?: string) {
  const s = snapF(Math.max(0, Math.min(end - 2 / FPS, start)), free);
  edit(d, (l) => { l.delay = s; }, g);
  stretch(d, end - s, free, g);
}
// one key, between its neighbours (a frame from each); the last is the layer's end
export function moveKey(d: LayerDef, i: number, to: number, free: boolean, g?: string) {
  edit(d, (l) => {
    const k = l.keys!;
    const lo = i === 0 ? 0 : k[i - 1] + 1 / FPS, hi = i === k.length - 1 ? Infinity : k[i + 1] - 1 / FPS;
    k[i] = Math.max(lo, Math.min(hi, snapF(to - l.delay, free)));
    l.dur = k[k.length - 1];
  }, g);
}
// an eased end's length: the full-pace part between them never below nothing
export function setEase(d: LayerDef, which: 0 | 1, s: number, g?: string) {
  if (d.kind !== "span" || !d.ease) return;
  const [a, b] = which === 0 ? [d.ease.in, d.ease.out] : [d.ease.out, d.ease.in];
  edit(d, (l) => {
    const v = l.vals!;
    v[a] = Math.max(0.05, Math.min(l.dur * 2 - v[b] - 0.2, s));
  }, g);
}
// a field by its path ("delay", "vals.m", "key.t", "key.yaw")
export function setPath(d: LayerDef, path: string, key: number | null, v: number, g?: string) {
  const [a, b] = path.split(".");
  if (a === "key") {
    if (key === null) return;
    if (b === "t") return moveKey(d, key, v, true, g);
    return edit(d, (l) => { l.kv![key][b] = v; }, g);
  }
  if (a === "dur") return stretch(d, v, true, g);
  edit(d, (l) => {
    if (b === undefined) (l as any)[a] = v;
    else ((l as any)[a] ??= {})[b] = v;
  }, g);
}
export function getPath(l: LayerEdit, path: string, key: number | null): number {
  const [a, b] = path.split(".");
  if (a === "key") return key === null ? 0 : b === "t" ? l.delay + l.keys![key] : l.kv![key][b] ?? 0;
  return b === undefined ? (l as any)[a] : (l as any)[a]?.[b] ?? 0;
}

// A pointer drag from an element: `move` gets the pointer's travel (px) and Shift; `done` at the end.
export function pointerDrag(e: { currentTarget: EventTarget; pointerId: number; clientX: number; clientY: number }, move: (dx: number, dy: number, ev: PointerEvent) => void, cls?: string, done?: () => void) {
  const el = e.currentTarget as HTMLElement | SVGElement;
  el.setPointerCapture(e.pointerId);
  const x0 = e.clientX, y0 = e.clientY;
  if (cls) document.body.classList.add(cls);
  const mv = (ev: PointerEvent) => move(ev.clientX - x0, ev.clientY - y0, ev);
  const up = () => {
    if (cls) document.body.classList.remove(cls);
    el.removeEventListener("pointermove", mv as EventListener);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
    done?.();
  };
  el.addEventListener("pointermove", mv as EventListener);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
}
