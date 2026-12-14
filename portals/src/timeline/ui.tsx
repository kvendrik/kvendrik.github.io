// Workshop timeline: the panel's pieces. The engine's state as a hook, the time readout, the transport, the clip
// switcher (by group), the clip's variants, "N changed" with Reset all, Export, Import and Copy edits, and a layer's
// reset. Styled with the workshop's tokens (ours/tuner.css).
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import * as E from "./engine";
import { FPS, type LayerDef } from "./clip";
import { realSetTimeout } from "./clock";
import { editable } from "./layers/model";
import { FolderLine, SaveShown, useSave } from "../shared/data/saveUi";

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
// The clips, by group (Portals, Opening, …): a menu, so it holds any number.
export function ClipSwitch() {
  const S = useTimeline();
  const groups = new Map<string, ReturnType<typeof E.clipList>>();
  for (const c of E.clipList()) groups.set(c.group, [...(groups.get(c.group) ?? []), c]);
  return (
    <label className="tl-clip">
      <span className="tl-sr">Animation</span>
      <select className="tl-select" value={S.clip} onChange={(e) => E.setClip(e.target.value)} disabled={S.status === "preparing"}>
        {[...groups].map(([g, list]) => (
          <optgroup key={g} label={g}>
            {list.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

// Where the clip plays when it is in a level (Studio M4): the level, and the pieces its slots are bound to.
export function Where() {
  const S = useTimeline();
  const w = E.where;
  if (!w.level || S.status === "booting") return null;
  const b = Object.entries(w.bind);
  return (
    <span className="tl-where" title={`Played in the level "${w.level}"${b.length ? ", " + b.map(([k, v]) => `${k} bound to ${v}`).join(", ") : ""} (Studio M4: the level's own pieces)`}>
      in {w.level}{b.length ? " at " + b.map(([, v]) => v).join(", ") : ""}
    </span>
  );
}

// The clip's variants (one portal or two, still or walking), if it has any: each a small segmented switch.
export function Variants() {
  const S = useTimeline();
  const c = E.current();
  if (!c?.variants?.length) return null;
  const ctx = E.ctx();
  return (
    <>
      {c.variants.map((o) => (
        <div key={o.id} className="tl-seg" role="radiogroup" aria-label={o.label} title={o.label}>
          {o.choices.map((ch) => (
            <button key={ch.value} role="radio" aria-checked={ctx.variant(o.id) === ch.value} className={ctx.variant(o.id) === ch.value ? "tl-seg-on" : ""} disabled={S.status !== "ready"} onClick={() => E.setVariant(o.id, ch.value)}>
              {ch.label}
            </button>
          ))}
        </div>
      ))}
    </>
  );
}

// "N changed", Reset all, Export, Import, Copy edits and Save (the workshop sidebar's header row), and the block once
// copied. Save (shared/data/saveUi.tsx) writes the edits that live in data files (the opening, the cast timing) into the
// repo folder, or makes a change list; Copy edits still covers everything, the gestures' key times too.
export function CopyRow() {
  useTimeline();
  const n = E.count();
  const saver = useSave(E.dataWhy);
  const [shown, setShown] = useState<string | null>(null);
  const [label, setLabel] = useState("Copy edits");
  // the block shows at once (a browser can hold the clipboard's promise unanswered); "Copied" once it is on it
  const copy = () => {
    setShown(E.text());
    E.copy().then(() => {
      setLabel("Copied");
      realSetTimeout(() => setLabel("Copy edits"), 1600);
    });
  };
  // the clip's edits as a file ({clip, version, edits}), and one read back
  const file = useRef<HTMLInputElement | null>(null);
  const exportFile = () => {
    const blob = new Blob([JSON.stringify(E.exportEdits(), null, 2) + "\n"], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${E.S.clip}-edits.json`;
    a.click();
    realSetTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const importFile = (f: File | undefined) => {
    if (!f) return;
    f.text().then((t) => {
      let err: string | null;
      try { err = E.importEdits(JSON.parse(t)); } catch { err = "Not JSON"; }
      setShown(err ? `Couldn't import ${f.name}: ${err}` : null);
    });
  };
  return (
    <div className="tl-copy">
      <div className="tl-copy-row">
        <span className={n ? "tw-count tw-count-on" : "tw-count"} aria-live="polite">{n ? `${n} changed` : "Nothing changed"}{saver.n ? ` · ${saver.n} unsaved` : ""}</span>
        <button className="tl-btn tl-quiet" disabled={!n} onClick={() => { E.resetAll(); setShown(null); }}>Reset all</button>
        <button className="tl-btn tl-quiet" onClick={exportFile} title="This animation's edits as a file">Export</button>
        <button className="tl-btn tl-quiet" onClick={() => file.current?.click()} title="Edits from a file exported here">Import</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = ""; }} />
        <button className="tl-btn tl-quiet" onClick={copy} title="Every change in words, the gestures' key times too">{label}</button>
        <button className="tw-primary tl-primary" disabled={!saver.n} onClick={() => void saver.save()} title={saver.n ? "Into the repo folder, or a change list to send" : "Nothing unsaved"}>{saver.label ?? "Save"}</button>
      </div>
      <FolderLine onExport={saver.exportList} exportLabel="Change list" />
      {shown && <pre className="tw-copied tl-block" onClick={() => setShown(null)} title="Click to hide">{shown}</pre>}
      <SaveShown shown={saver.shown} hide={saver.hide} name="animations" />
    </div>
  );
}

export function ResetLayer({ layer }: { layer: LayerDef }) {
  useTimeline();
  if (!editable(layer)) return <span className="tl-reset-gap" />;
  return (
    <button className="tl-btn tl-icon tl-reset" disabled={!E.layerChanged(layer.id)} onClick={() => E.resetLayer(layer.id)} title={`Reset ${layer.name}`} aria-label={`Reset ${layer.name}`}>
      {I.reset}
    </button>
  );
}

export function Panel({ children }: { children: ReactNode }) {
  return <section className="tl-panel" aria-label="Animation timeline">{children}</section>;
}
