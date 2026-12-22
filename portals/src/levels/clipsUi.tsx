// The Levels page's clips (Studio M4; ours/clipBind.ts): a panel, "Clips in this level", on hooks.ts's panel slot: the
// level's opening (which clip, its slots), every trigger that plays a clip with what its slots are bound to, and, for the
// piece picked, the clips bound to it. Each has "Open in Animations": the clip on the Animations page in this level at
// this piece (`?clip=…&level=…&bind=…`), so it is tuned where it plays; its edits go back through the data files
// (DATA.md), as any. And BindRow, a clip's slots as pickers (the trigger inspector's clip action uses it too). Every
// change is an edit through store.ts (undo, kept, exported, a change list).
import { useSyncExternalStore } from "react";
import type { LevelFile } from "../ours/level";
import { animationsLink, CLIP_DEFS, clipUses, openingOf, OPENING_CLIPS, slotProblem, type Slot } from "../ours/clipBind";
import { addPanel } from "./hooks";
import * as L from "./store";
import { pickItem } from "./tools";

const useLevel = () => useSyncExternalStore(L.subscribe, L.version);

// What can fill a slot of that kind in this level.
function choices(l: LevelFile, s: Slot): { id: string; label: string }[] {
  const spots = Object.entries((l.spots ?? {}) as Record<string, unknown>);
  const doorway = (v: unknown) => !!v && typeof v === "object" && Array.isArray((v as { pos?: unknown }).pos) && Array.isArray((v as { normal?: unknown }).normal);
  const props = l.pieces.filter((p) => p.kit === "prop").map((p) => ({ id: p.id, label: `${p.id} (${String((p as { params?: { file?: string } }).params?.file ?? "prop")})` }));
  if (s.kind === "prop") return props;
  if (s.kind === "doorway")
    return [
      ...spots.filter(([, v]) => doorway(v)).map(([k]) => ({ id: k, label: `${k} (doorway)` })),
      ...l.pieces.filter((p) => p.kit === "stair" && doorway((p as { params?: unknown }).params)).map((p) => ({ id: p.id, label: `${p.id} (stair)` }))
    ];
  return [{ id: "lure", label: "the lure (where it lies)" }, ...props, ...spots.filter(([k, v]) => k !== "lure" && (Array.isArray(v) || doorway(v))).map(([k]) => ({ id: k, label: `${k} (spot)` }))];
}

// A clip's slots, each a picker of what in the level can fill it (a red note when what it names doesn't fit).
export function BindRow({ clip, bind, onSet }: { clip: string; bind: Record<string, string>; onSet: (slot: string, v: string | undefined) => void }) {
  const l = L.S.level;
  const def = CLIP_DEFS[clip];
  if (!def || !Object.keys(def.slots).length) return null;
  return (
    <>
      {Object.entries(def.slots).map(([k, s]) => {
        const v = bind[k] ?? "";
        const dflt = s.default?.(l);
        const bad = (v || dflt) && slotProblem(l, s, v || dflt);
        const list = choices(l, s);
        return (
          <label className="lv-field" key={k} title={s.label}>
            <span>{k}</span>
            <select className="lv-wide" value={v} aria-label={s.label} onChange={(e) => onSet(k, e.target.value || undefined)}>
              <option value="">{dflt ? `default (${dflt})` : "— pick one —"}</option>
              {list.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              {v && !list.some((c) => c.id === v) && <option value={v}>{v}</option>}
            </select>
            {bad && <span className="lv-why" role="note">{bad}</span>}
          </label>
        );
      })}
    </>
  );
}

const setOpening = (fn: (l: LevelFile) => void) => L.edit(fn, "clips-opening");
function Opening() {
  const l = L.S.level;
  const raw = l.opening;
  const op = openingOf(l);
  const id = op?.clip ?? "";
  const bind = typeof raw === "object" && raw ? raw.bind ?? {} : {};
  return (
    <div className="lv-act">
      <label className="lv-field" title="The clip the level opens with (a level without one starts in play)">
        <span>Opening</span>
        <select className="lv-wide" value={id} onChange={(e) => setOpening((x) => void (e.target.value ? (x.opening = { clip: "clip:" + e.target.value, bind: {} }) : delete x.opening))}>
          <option value="">none: play starts at once</option>
          {OPENING_CLIPS.map((c) => <option key={c} value={c}>{CLIP_DEFS[c].label} (clip:{c})</option>)}
        </select>
      </label>
      {op && (
        <>
          <BindRow
            clip={op.clip}
            bind={bind}
            onSet={(slot, v) =>
              setOpening((x) => {
                const o = typeof x.opening === "string" || !x.opening ? { clip: String(x.opening ?? "clip:" + op.clip), bind: {} as Record<string, string> } : x.opening;
                o.bind ??= {};
                if (v) o.bind[slot] = v;
                else delete o.bind[slot];
                x.opening = o;
              })
            }
          />
          <div className="lv-row">
            <a className="lv-btnlink" href={animationsLink(op.clip, l.id)} target="_blank" rel="noopener" title="The opening on the Animations page, in this level">Open in Animations</a>
          </div>
        </>
      )}
    </div>
  );
}

function ClipsPanel() {
  useLevel();
  const l = L.S.level;
  const uses = clipUses(l).filter((u) => u.where !== "opening");
  const sel = L.selected();
  const picked = sel.length === 1 ? sel[0].id : null;
  const onPiece = picked ? clipUses(l).filter((u) => Object.values(u.bind).includes(picked)) : [];
  const binds = (b: Record<string, string>) => Object.entries(b).map(([k, v]) => `${k}: ${v}`).join(", ") || "nothing bound";
  return (
    <div className="lv-clips">
      {picked && onPiece.length > 0 && (
        <>
          <p className="lv-note"><b>{picked}</b> is in {onPiece.length === 1 ? "a clip" : `${onPiece.length} clips`}:</p>
          {onPiece.map((u, i) => (
            <div className="lv-row" key={"p" + i}>
              <span className="lv-dim">{u.label}: {CLIP_DEFS[u.clip]?.label ?? u.clip}</span>
              <a className="lv-btnlink" href={animationsLink(u.clip, l.id, picked)} target="_blank" rel="noopener" title={`clip:${u.clip} on the Animations page, in this level at ${picked}`}>Open in Animations</a>
            </div>
          ))}
        </>
      )}
      <Opening />
      <h3 className="lv-sub">Played by triggers</h3>
      {!uses.length && <p className="lv-note">None. A trigger plays one with “Play a clip (on pieces)”, its slots bound to pieces here; another trigger can wait on its events (“When”).</p>}
      {uses.map((u, i) => {
        const w = u.where as { trigger: string; action: number };
        return (
          <div className="lv-act" key={i}>
            <div className="lv-row">
              <button onClick={() => pickItem({ kind: "trigger", id: w.trigger })} title="Pick the trigger">{u.label}</button>
              <span className="lv-dim">{CLIP_DEFS[u.clip]?.label ?? u.clip}{u.plays ? "" : " (its link only)"}</span>
            </div>
            <p className="lv-note lv-mono">{binds(u.bind)} · events: {Object.keys(CLIP_DEFS[u.clip]?.events ?? {}).map((e) => `clip:${u.clip}:${e}`).join(", ")}</p>
            <div className="lv-row">
              <a className="lv-btnlink" href={u.plays ? animationsLink(u.clip, l.id, u.bind) : animationsLink(u.clip)} target="_blank" rel="noopener" title="On the Animations page, in this level at its pieces">Open in Animations</a>
            </div>
          </div>
        );
      })}
    </div>
  );
}

addPanel({ id: "clips", label: "Clips in this level", render: () => <ClipsPanel /> });
export { ClipsPanel };
