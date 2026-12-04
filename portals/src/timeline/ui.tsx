// Workshop timeline: the panel's pieces. The engine's state as a hook, the time readout, the transport, the clip
// switch, "N changed" with Reset all and Copy edits, a layer's reset, and the edits a drag makes. Styled with the
// workshop's tokens (ours/tuner.css).
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import * as E from "./engine";
import { FPS, type LayerDef } from "./clip";
import { realSetTimeout } from "./clock";

export const useTimeline = () => {
  useSyncExternalStore(E.subscribe, E.getVersion);
  return E.S;
};
export const ms = (s: number) => Math.round(s * 1000);

// The panel's own keys, asked before the page's (app.tsx): return true if handled.
type KeyHandler = (e: KeyboardEvent) => boolean;
let keys: KeyHandler | null = null;
export const panelKeys = () => keys;
export const useTimelineKeys = (fn: KeyHandler) => {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    const h: KeyHandler = (e) => ref.current(e);
    keys = h;
    return () => { if (keys === h) keys = null; };
  }, []);
};

export function Readout() {
  const S = useTimeline();
  const t = S.frame / FPS;
  return (
    <div className="tl-readout" aria-live="off">
      <span className="tl-ms">{String(ms(t)).padStart(4, " ")}<small> ms</small></span>
      <span className="tl-f">f {String(S.frame).padStart(2, " ")}<small>/{S.frames}</small></span>
    </div>
  );
}

const I = {
  play: <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.5v9l7.5-4.5z" fill="currentColor" /></svg>,
  pause: <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 2.5h2.5v9H3.5zM8 2.5h2.5v9H8z" fill="currentColor" /></svg>,
  back: <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 2.5h1.6v9H3zM11.5 2.5v9L5.5 7z" fill="currentColor" /></svg>,
  fwd: <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M9.4 2.5H11v9H9.4zM2.5 2.5v9L8.5 7z" fill="currentColor" /></svg>,
  start: <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 2.5h1.6v9H2.5zM8 2.5v9L4.5 7zM12 2.5v9L8.5 7z" fill="currentColor" /></svg>,
  loop: <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 6.5V5.8C3 4.8 3.8 4 4.8 4H10M8.5 2.3 10.2 4 8.5 5.7M11 7.5v.7c0 1-.8 1.8-1.8 1.8H4M5.5 11.7 3.8 10l1.7-1.7" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  reset: <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.2 7a3.8 3.8 0 1 0 1.1-2.7M3.2 2.6v2.2h2.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
};

export function Transport() {
  const S = useTimeline();
  const off = S.status !== "ready";
  return (
    <div className="tl-transport" role="group" aria-label="Transport">
      <button className="tl-btn tl-icon tl-hide-narrow" disabled={off} onClick={() => { E.play(false); E.seek(0); }} title="To the trigger (Home)" aria-label="To the trigger">{I.start}</button>
      <button className="tl-btn tl-icon" disabled={off} onClick={() => E.stepBy(-1)} title="One frame back (,)" aria-label="One frame back">{I.back}</button>
      <button className="tl-btn tl-icon tl-play" disabled={off} onClick={() => E.play()} title="Play or pause (Space)" aria-label={S.playing ? "Pause" : "Play"}>{S.playing ? I.pause : I.play}</button>
      <button className="tl-btn tl-icon" disabled={off} onClick={() => E.stepBy(1)} title="One frame forward (.)" aria-label="One frame forward">{I.fwd}</button>
      <Speeds />
      <button className={S.loop ? "tl-btn tl-icon tl-on" : "tl-btn tl-icon"} aria-pressed={S.loop} onClick={() => E.setLoop(!S.loop)} title="Loop (L)" aria-label="Loop">{I.loop}</button>
    </div>
  );
}
function Speeds() {
  const S = useTimeline();
  return (
    <div className="tl-seg" role="radiogroup" aria-label="Speed">
      {[1, 0.5, 0.25].map((v) => (
        <button key={v} role="radio" aria-checked={S.speed === v} className={S.speed === v ? "tl-seg-on" : ""} onClick={() => E.setSpeed(v)} title={v === 1 ? "Real speed, with sound" : `${v}× speed, silent`}>
          {v === 1 ? "1×" : `${v}×`}
        </button>
      ))}
    </div>
  );
}
export function ClipSwitch() {
  const S = useTimeline();
  return (
    <div className="tl-seg" role="radiogroup" aria-label="Animation">
      {E.clipList().map((c) => (
        <button key={c.id} role="radio" aria-checked={S.clip === c.id} className={S.clip === c.id ? "tl-seg-on" : ""} onClick={() => E.setClip(c.id)}>
          <span className="tl-long">{c.label}</span><span className="tl-short">{c.short}</span>
        </button>
      ))}
    </div>
  );
}

// "N changed", Reset all, Copy edits (the workshop sidebar's header row), and the block once copied.
export function CopyRow() {
  useTimeline();
  const n = E.count();
  const [shown, setShown] = useState<string | null>(null);
  const [label, setLabel] = useState("Copy edits");
  const copy = () => {
    E.copy().then((t) => {
      setShown(t);
      setLabel("Copied");
      realSetTimeout(() => setLabel("Copy edits"), 1600);
    });
  };
  return (
    <div className="tl-copy">
      <div className="tl-copy-row">
        <span className={n ? "tw-count tw-count-on" : "tw-count"} aria-live="polite">{n ? `${n} changed` : "Nothing changed"}</span>
        <button className="tl-btn tl-quiet" disabled={!n} onClick={() => { E.resetAll(); setShown(null); }}>Reset all</button>
        <button className="tw-primary tl-primary" onClick={copy}>{label}</button>
      </div>
      {shown && <pre className="tw-copied tl-block" onClick={() => setShown(null)} title="Click to hide">{shown}</pre>}
    </div>
  );
}

export function ResetLayer({ layer }: { layer: LayerDef }) {
  useTimeline();
  if (!layer.editable) return <span className="tl-reset-gap" />;
  return (
    <button className="tl-btn tl-icon tl-reset" disabled={!E.layerChanged(layer.id)} onClick={() => E.resetLayer(layer.id)} title={`Reset ${layer.name}`} aria-label={`Reset ${layer.name}`}>
      {I.reset}
    </button>
  );
}

// a layer's offset and length, in words, beside its name
export function layerSummary(layer: LayerDef) {
  if (!layer.editable) return "read-only";
  const e = E.edit()[layer.id];
  return layer.summary ? layer.summary(e) : `${ms(e.delay)} ms · ${ms(e.dur)} ms`;
}

// ---- the edits a drag makes (seconds; whole frames unless `free`)
const snapF = (s: number, free = false) => (free ? Math.round(s * 1000) / 1000 : Math.round(s * FPS) / FPS);
export function shiftLayer(layer: LayerDef, to: number, free = false) {
  if (!layer.editable) return;
  E.setEdits((x) => { x[layer.id].delay = Math.max(0, snapF(to, free)); });
}
export const lengthOf = (layer: LayerDef) => (layer.editable ? E.edit()[layer.id].dur : 0);
// a layer with keys stretches as a whole (its keys scaled together)
export function setLength(layer: LayerDef, len: number, free = false) {
  if (!layer.editable) return;
  const L = Math.max(layer.minDur ?? 2 / FPS, snapF(len, free));
  E.setEdits((x) => {
    const e = x[layer.id];
    if (e.keys) {
      const f = L / e.keys[e.keys.length - 1];
      e.keys = e.keys.map((t) => Math.round(t * f * 1e4) / 1e4);
      e.dur = e.keys[e.keys.length - 1];
    } else e.dur = L;
  });
}

export function Panel({ children }: { children: ReactNode }) {
  return <section className="tl-panel" aria-label="Animation timeline">{children}</section>;
}
