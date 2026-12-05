// The Levels page's panels: the bar (the workshop's pages, the level and its rev, the view's mode, the grid, undo and
// redo, Reset, Export, Import, Copy level, Paste), the outline (the pieces by group, with search), the inspector (the
// picked piece's numbers and portal flag, or the picked pieces together) and the foot line (counts and changes).
import { useRef, useState, useSyncExternalStore } from "react";
import { WsNav } from "../ours/wsNav";
import type { Kind } from "../29-portal/world";
import { isBox, type BoxPiece, type Piece } from "../ours/level";
import * as L from "./store";

export function useStore() {
  useSyncExternalStore(L.subscribe, L.version);
  return L.S;
}

const GROUPS: Record<string, string> = {
  shell: "Floor and roof",
  walls: "Walls",
  doorways: "Doorways",
  gallery: "Gallery",
  floor: "On the floor",
  arcades: "Arcades",
  shrine: "Shrine",
  "side-chamber": "Side chamber",
  added: "Added"
};
const KINDS: Kind[] = ["floor", "wall", "block", "accent", "trim", "soil", "water", "glow", "hidden"];
const fmt = (v: number) => String(Math.round(v * 1000) / 1000);

// ---- the bar
function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function Bar({ onPaste }: { onPaste: () => void }) {
  const s = useStore();
  const ch = L.changes();
  const n = ch.of.size + ch.removed.length;
  const file = useRef<HTMLInputElement | null>(null);
  const [copied, setCopied] = useState(false);
  const say = (m: string) => {
    L.S.message = m;
    L.emit();
  };
  const copy = () => {
    const t = L.text();
    const done = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).then(done, () => say("The browser kept the clipboard closed: use Export instead"));
    else say("No clipboard here: use Export instead");
  };
  const importFile = (f: File | undefined) => {
    if (!f) return;
    f.text().then((t) => {
      const err = L.readLevel(t);
      say(err ? `Couldn't import ${f.name}: ${err}` : `Imported ${f.name}`);
    });
  };
  return (
    <header className="lv-bar">
      <WsNav here="levels" />
      <div className="lv-level">
        <b>{s.level.label}</b>
        <span className="lv-rev" title="rev: a short hash of the level's text, which version this is; changes: pieces added, moved, changed or removed since the shipped level">
          rev {L.rev()} · {n ? `${n} change${n > 1 ? "s" : ""}` : "as shipped"}
          {!s.saved && " · not kept in this browser"}
        </span>
      </div>
      <div className="lv-seg" role="group" aria-label="View">
        <button className={s.mode === "look" ? "lv-on" : ""} aria-pressed={s.mode === "look"} onClick={() => ((L.S.mode = "look"), L.emit())} title="The room as the game draws it (built again when you stop editing)">Look</button>
        <button className={s.mode === "blockout" ? "lv-on" : ""} aria-pressed={s.mode === "blockout"} onClick={() => ((L.S.mode = "blockout"), L.emit())} title="Every box flat: pale takes a portal, dark refuses">Blockout</button>
        <button disabled title="Walking the level here comes later (M6)">Play</button>
      </div>
      <div className="lv-seg" role="group" aria-label="Grid">
        <button className={!s.coarse ? "lv-on" : ""} aria-pressed={!s.coarse} onClick={() => ((L.S.coarse = false), L.emit())} title="Snap to 5 cm, lines every 50 cm">5 cm</button>
        <button className={s.coarse ? "lv-on" : ""} aria-pressed={s.coarse} onClick={() => ((L.S.coarse = true), L.emit())} title="Snap to 1 m (G)">1 m</button>
      </div>
      <div className="lv-seg">
        <button disabled={!L.canUndo()} onClick={L.undo} title="Undo (⌘Z)" aria-label="Undo">↶</button>
        <button disabled={!L.canRedo()} onClick={L.redo} title="Redo (⇧⌘Z)" aria-label="Redo">↷</button>
      </div>
      <button disabled={!n} onClick={() => L.reset()} title="Back to the shipped level (undo brings yours back)">Reset</button>
      <button onClick={() => download(`${s.level.id}.level.json`, L.text())} title="The level as a file">Export</button>
      <button onClick={() => file.current?.click()} title="A level file exported here">Import</button>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = ""; }} />
      <button onClick={onPaste} title="A level pasted as text">Paste</button>
      <button className="lv-primary" onClick={copy} title="The whole level as text, to paste into a chat">{copied ? "Copied" : "Copy level"}</button>
    </header>
  );
}

// ---- the outline
export function Outline() {
  const s = useStore();
  const [q, setQ] = useState("");
  const [shut, setShut] = useState<Record<string, boolean>>({});
  const ch = L.changes();
  const groups = new Map<string, Piece[]>();
  for (const p of s.level.pieces) {
    if (q && !p.id.includes(q.trim())) continue;
    const g = p.group ?? "other";
    groups.set(g, [...(groups.get(g) ?? []), p]);
  }
  const removed = ch.removed.filter((p) => !q || p.id.includes(q.trim()));
  return (
    <aside className="lv-side lv-outline" aria-label="Outline">
      <h2>Outline</h2>
      <input className="lv-search" type="search" placeholder="Search pieces" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search pieces" />
      <div className="lv-tree" role="tree">
        {[...groups].map(([g, list]) => {
          const closed = shut[g] ?? (!q && list.length > 24 && !list.some((p) => s.sel.includes(p.id)));
          return (
            <div key={g} role="group">
              <button className="lv-grp" aria-expanded={!closed} onClick={() => setShut({ ...shut, [g]: !closed })}>
                <span className="lv-caret">{closed ? "▸" : "▾"}</span> {GROUPS[g] ?? g} <span className="lv-count">{list.length}</span>
              </button>
              {!closed &&
                list.map((p) => {
                  const c = ch.of.get(p.id);
                  return (
                    <button key={p.id} role="treeitem" aria-selected={s.sel.includes(p.id)} className={"lv-item" + (s.sel.includes(p.id) ? " lv-item-sel" : "")} onClick={(e) => L.select(p.id, e.shiftKey)}>
                      {p.id}
                      {c && <i className={"lv-dot lv-dot-" + c} title={c} />}
                      {!isBox(p) && <span className="lv-count">special</span>}
                    </button>
                  );
                })}
            </div>
          );
        })}
        {removed.length > 0 && (
          <div role="group">
            <div className="lv-grp lv-grp-static">Removed <span className="lv-count">{removed.length}</span></div>
            {removed.map((p) => (
              <div key={p.id} className="lv-item lv-item-removed" title="Removed from the shipped level (undo or Reset brings it back)">
                {p.id}
              </div>
            ))}
          </div>
        )}
      </div>
      <h2>Kit</h2>
      <div className="lv-kit">
        <button onClick={() => L.addBox()} title="A 1 m box where you last pointed (B)">+ Box</button>
        <span className="lv-note">More pieces (wall, pier, slab, hole, doorway, stair) come with M4.</span>
      </div>
    </aside>
  );
}

// ---- the inspector
function Num({ value, onSet, label, step }: { value: number; onSet: (v: number, group: string) => void; label: string; step: number }) {
  const [draft, setDraft] = useState<string | null>(null);
  const group = useRef("");
  return (
    <input
      className="lv-num"
      type="number"
      step={step}
      aria-label={label}
      title={label}
      value={draft ?? fmt(value)}
      onFocus={() => (group.current = L.newGroup("field"))}
      onChange={(e) => {
        setDraft(e.target.value);
        const v = parseFloat(e.target.value);
        if (Number.isFinite(v)) onSet(v, group.current);
      }}
      onBlur={() => {
        if (draft !== null) {
          const v = parseFloat(draft);
          if (Number.isFinite(v)) onSet(v, group.current);
        }
        setDraft(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") {
          setDraft(null);
          (e.target as HTMLInputElement).blur();
        }
      }}
    />
  );
}
function Portal({ boxes }: { boxes: BoxPiece[] }) {
  const all = boxes.every((p) => p.refuse);
  const none = boxes.every((p) => !p.refuse);
  return (
    <div className="lv-field">
      <span>portal</span>
      <div className="lv-seg">
        <button className={none ? "lv-on" : ""} aria-pressed={none} onClick={() => L.setRefuse(false)}>takes</button>
        <button className={all ? "lv-on" : ""} aria-pressed={all} onClick={() => L.setRefuse(true)}>refuses</button>
      </div>
    </div>
  );
}
export function Inspector() {
  const s = useStore();
  const ch = L.changes();
  const sel = L.selected();
  const step = L.snap();
  let body: React.ReactNode;
  if (!sel.length)
    body = (
      <p className="lv-note">
        Pick a piece: click it in the view, the plan or the outline (shift adds). Drag on the plan or the gizmo to move,
        the plan's handles to size. B adds a box, ⌘D duplicates, Delete removes, arrows nudge (PageUp/PageDown up and down),
        G the 1 m grid.
      </p>
    );
  else if (sel.length > 1) {
    const boxes = sel.filter(isBox);
    body = (
      <>
        <div className="lv-title"><b>{sel.length} pieces</b> <span className="lv-dim">{boxes.length < sel.length ? `${sel.length - boxes.length} special, not moved` : "boxes"}</span></div>
        <p className="lv-note lv-mono">{sel.map((p) => p.id).join(", ")}</p>
        {boxes.length > 0 && <Portal boxes={boxes} />}
        <div className="lv-row">
          <button onClick={L.duplicate}>Duplicate</button>
          <button onClick={L.remove}>Delete</button>
        </div>
      </>
    );
  } else {
    const p = sel[0];
    const was = ch.was.get(p.id);
    const c = ch.of.get(p.id);
    if (!isBox(p))
      body = (
        <>
          <div className="lv-title"><b>{p.id}</b> <span className="lv-dim">{p.kit}</span></div>
          <p className="lv-note">A special piece: its boxes are made in code (world.ts, sideChamber()) and it is drawn by its own code, so it is picked and shown here but not moved or sized yet.</p>
          {p.note && <p className="lv-why">{p.note}</p>}
        </>
      );
    else {
      const axes = ["x", "y", "z"];
      body = (
        <>
          <div className="lv-title"><b>{p.id}</b> <span className="lv-dim">box · {p.group ? GROUPS[p.group] ?? p.group : "no group"}</span></div>
          {(["min", "max"] as const).map((k) => (
            <div className="lv-field" key={k}>
              <span>{k}</span>
              <div className="lv-xyz">
                {axes.map((a, i) => (
                  <Num key={a} label={`${k} ${a}`} step={step} value={p[k][i]} onSet={(v, g) => L.setBox(p.id, (q) => void (q[k][i] = Math.round(v * 1e6) / 1e6), g)} />
                ))}
              </div>
            </div>
          ))}
          <div className="lv-field">
            <span>bottom</span>
            <div className="lv-xyz lv-two">
              <Num label="bottom" step={step} value={p.min[1]} onSet={(v, g) => L.setBox(p.id, (q) => { const h = q.max[1] - q.min[1]; q.min[1] = v; q.max[1] = Math.round((v + h) * 1e6) / 1e6; }, g)} />
              <label className="lv-inl">height <Num label="height" step={step} value={p.max[1] - p.min[1]} onSet={(v, g) => L.setBox(p.id, (q) => void (q.max[1] = Math.round((q.min[1] + Math.max(0.05, v)) * 1e6) / 1e6), g)} /></label>
            </div>
          </div>
          <div className="lv-field">
            <span>kind</span>
            <select value={p.kind} onChange={(e) => L.setBox(p.id, (q) => void (q.kind = e.target.value as Kind))} aria-label="kind">
              {KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <Portal boxes={[p]} />
          <div className="lv-field">
            <span>floorAt</span>
            <div className="lv-xyz lv-two">
              <Num label="the floor a portal low on it sits on" step={step} value={p.floorAt ?? 0} onSet={(v, g) => L.setBox(p.id, (q) => void (q.floorAt = v), g)} />
              <button className="lv-small" disabled={p.floorAt === undefined} onClick={() => L.setBox(p.id, (q) => void (q.floorAt = undefined))} title="No floor of its own">none</button>
            </div>
          </div>
          {p.tag && <div className="lv-field"><span>tag</span><code className="lv-mono">{p.tag}</code></div>}
          {p.note && <p className="lv-why">{p.note}</p>}
          {c && was && isBox(was) && (
            <p className="lv-was">
              {c === "moved" ? "Moved" : "Changed"} from the shipped level: min {was.min.map(fmt).join(", ")} · max {was.max.map(fmt).join(", ")}
              {!!was.refuse !== !!p.refuse && ` · ${was.refuse ? "refused" : "took"} a portal`}
            </p>
          )}
          {c === "added" && <p className="lv-was lv-was-add">Added: not in the shipped level.</p>}
          <div className="lv-row">
            <button onClick={L.duplicate} title="⌘D">Duplicate</button>
            <button onClick={L.remove} title="Delete">Delete</button>
          </div>
        </>
      );
    }
  }
  void s;
  return (
    <aside className="lv-side lv-inspector" aria-label="Inspector">
      <h2>Inspector</h2>
      {body}
    </aside>
  );
}

// ---- the foot line
export function Foot() {
  const s = useStore();
  const ch = L.changes();
  const boxes = L.boxCount();
  const added = [...ch.of.values()].filter((c) => c === "added").length;
  const moved = [...ch.of.values()].filter((c) => c === "moved").length;
  const changed = [...ch.of.values()].filter((c) => c === "changed").length;
  return (
    <footer className="lv-foot">
      <span>{s.level.pieces.length} pieces · {boxes.all} boxes · {boxes.takes} take a portal</span>
      <span>
        <i className="lv-dot lv-dot-added" /> {added} added · <i className="lv-dot lv-dot-moved" /> {moved} moved · <i className="lv-dot lv-dot-changed" /> {changed} changed · <i className="lv-dot lv-dot-removed" /> {ch.removed.length} removed
      </span>
      <span className="lv-dim">{s.building ? "Drawing the room again…" : s.mode === "look" ? "Look: as the game draws it" : "Blockout: pale takes a portal, dark refuses"}</span>
      {s.message && <span className="lv-msg" role="status" onClick={() => ((L.S.message = ""), L.emit())}>{s.message}</span>}
    </footer>
  );
}

// ---- Paste: a level as text
export function PasteBox({ onClose }: { onClose: () => void }) {
  const [t, setT] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="lv-modal" role="dialog" aria-label="Paste a level" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="lv-modal-box">
        <h2>Paste a level</h2>
        <p className="lv-note">A whole level file as text (from Copy level, or from an agent). It replaces the working copy; undo brings it back.</p>
        <textarea autoFocus value={t} onChange={(e) => setT(e.target.value)} spellCheck={false} placeholder='{ "format": "portals-level", … }' />
        {err && <p className="lv-err">{err}</p>}
        <div className="lv-row">
          <button onClick={onClose}>Cancel</button>
          <button className="lv-primary" disabled={!t.trim()} onClick={() => { const e = L.readLevel(t); if (e) setErr(e); else { L.S.message = "Pasted level loaded"; L.emit(); onClose(); } }}>Load</button>
        </div>
      </div>
    </div>
  );
}
