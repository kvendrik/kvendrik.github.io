// The level's story on the Levels page (M6, M9): the spots (where you start, where the lure lies), the named views, the
// door loop's link and the triggers. In the outline under "Story"; picked, the inspector edits them; on the plan they
// are drawn and dragged (a trigger's corner sizes it); in the 3D view they are drawn, and "Place in view" puts a spot
// (or a trigger) on the floor you click next. Every change is an edit through store.ts like any other (undo, kept,
// exported, a change list). The game reads them from the file (ours/levelStory.ts); Play walks them.
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three/webgpu";
import { CISTERN_VIEWS } from "../29-portal/cistern";
import { raycast } from "../29-portal/world";
import type { LevelFile, LevelLink, LevelTrigger, LevelView, TriggerAction } from "../ours/level";
import { applySpots, CLIPS, MOMENTS, playAction, SAY, SLAB_DEFAULT } from "../ours/levelStory";
import * as L from "./store";
import { pickItem, subscribeTools, T, toolsVersion, setTool, type Pick } from "./tools";
import { pickLamp } from "./kitsUi";
import { setView as setViewMenu, startPlay } from "./play";
import { animationsLink, clipId, CLIP_DEFS, clipUses, playsClip, TRIGGER_CLIPS } from "../ours/clipBind";
import { BindRow } from "./clipsUi"; // (Studio M4: clips in the level, their slots and events; its panel hangs on hooks.ts)

type V3 = [number, number, number];
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const useTools = () => useSyncExternalStore(subscribeTools, toolsVersion);
const useLevel = () => useSyncExternalStore(L.subscribe, L.version);
export const pick = (p: Pick) => {
  if (p) pickLamp(null);
  pickItem(p);
};
const views = (l: LevelFile = L.S.level): LevelView[] => l.views ?? (CISTERN_VIEWS as LevelView[]);
const doorLink = (l: LevelFile = L.S.level) => (l.links ?? []).find((k) => k.kind === "seamless-pair") as (LevelLink & { top?: string; bottom?: string; slab?: string; wait?: number; close?: number }) | undefined;
const spot = (name: string, l: LevelFile = L.S.level) => (l.spots as Record<string, unknown> | undefined)?.[name];
const doorwayAt = (name?: string) => {
  const s = name ? (spot(name) as { pos?: V3 } | undefined) : undefined;
  if (s?.pos) return s.pos;
  const p = L.S.level.pieces.find((x) => x.id === name) as { params?: { pos?: V3 } } | undefined;
  return p?.params?.pos;
};

// The game's spots follow the working copy as it is edited (CISTERN.lure: the plan's own lure, the room's floor round
// it when it is drawn again; room.start), as levelLive.ts does for the pieces' spots.
L.subscribe(() => applySpots(L.S.level));

// ---- edits
const setStart = (fn: (s: { feet: V3; yaw: number }) => void, g?: string) => L.edit((l) => fn(l.room.start as { feet: V3; yaw: number }), g);
function setLure(at: V3, g?: string) {
  L.edit((l) => {
    const s = (l.spots ??= {}) as Record<string, unknown>;
    s.lure = [r3(at[0]), r3(at[1]), r3(at[2])];
    // (the altar spot is the lure's, 0.2 m east: index.tsx's old fallback)
    s.altar = [r3(at[0] + 0.2), r3(at[1]), r3(at[2])];
  }, g);
}
function setView(id: string, fn: (v: LevelView) => void, g?: string) {
  L.edit((l) => {
    l.views ??= JSON.parse(JSON.stringify(CISTERN_VIEWS)) as LevelView[];
    const v = l.views.find((x) => x.id === id);
    if (v) fn(v);
  }, g);
}
function setLink(fn: (k: LevelLink & Record<string, unknown>) => void, g?: string) {
  L.edit((l) => {
    const k = (l.links ?? []).find((x) => x.kind === "seamless-pair");
    if (k) fn(k);
  }, g);
}
function setTrigger(id: string, fn: (t: LevelTrigger) => void, g?: string) {
  L.edit((l) => {
    const t = (l.triggers ?? []).find((x) => x.id === id);
    if (t) fn(t);
  }, g);
}
const freeId = (base: string, taken: string[]) => {
  for (let i = 1; ; i++) if (!taken.includes(`${base}-${i}`)) return `${base}-${i}`;
};
export function addTrigger(at?: V3) {
  const ids = (L.S.level.triggers ?? []).map((t) => t.id);
  const id = freeId("t", ids);
  const c = at ?? [L.S.level.room.start.feet[0], L.S.level.room.start.feet[1], L.S.level.room.start.feet[2] - 4];
  L.edit((l) => {
    (l.triggers ??= []).push({ id, label: "A new trigger", min: [r3(c[0] - 1), r3(c[1]), r3(c[2] - 1)], max: [r3(c[0] + 1), r3(c[1] + 2.5), r3(c[2] + 1)], once: true, do: [{ say: "marvel" }] });
  });
  pick({ kind: "trigger", id });
}
export function addView() {
  const ids = views().map((v) => v.id);
  const id = freeId("v", ids);
  const c = cam.camera;
  const pos: V3 = c ? [r3(c.position.x), r3(c.position.y), r3(c.position.z)] : [0, 2.3, 8];
  const f = c ? new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion).multiplyScalar(6).add(c.position) : new THREE.Vector3(0, 2, 0);
  L.edit((l) => {
    l.views ??= JSON.parse(JSON.stringify(CISTERN_VIEWS)) as LevelView[];
    l.views.push({ id, label: "A new view", position: pos, target: [r3(f.x), r3(f.y), r3(f.z)], fov: 60 });
  });
  pick({ kind: "view", id });
}
// The page's camera to a view (index.tsx's view select), even the one it's on (moved since).
export function lookFrom(id: string) {
  const sel = document.querySelector(".lv-views select") as HTMLSelectElement | null;
  if (!sel) return;
  setViewMenu(sel, sel.value === id ? [id === "over" ? sel.options[1]?.value ?? id : "over", id] : [id]);
}

// ---- the outline's Story section
export function StoryOutline() {
  useLevel();
  useTools();
  const l = L.S.level;
  const on = (p: Pick) => !!T.pick && !!p && T.pick.kind === p.kind && T.pick.id === p.id;
  const item = (p: NonNullable<Pick>, label: string, kind: string) => (
    <button key={p.kind + p.id} role="treeitem" aria-selected={on(p)} className={"lv-item" + (on(p) ? " lv-item-sel" : "")} onClick={() => pick(on(p) ? null : p)}>
      {label}
      <span className="lv-story-kind">{kind}</span>
    </button>
  );
  return (
    <>
      <h2>Story</h2>
      <div className="lv-tree lv-story" role="tree" aria-label="Story">
        <div className="lv-grp lv-grp-static">Spots</div>
        {item({ kind: "start", id: "start" }, "Where you start", "start")}
        {item({ kind: "lure", id: "lure" }, "The lure (the power)", "lure")}
        <div className="lv-grp lv-grp-static">Views <span className="lv-count">{views(l).length}</span></div>
        {views(l).map((v) => item({ kind: "view", id: v.id }, v.label, v.id))}
        <button className="lv-item lv-add" onClick={addView} title="A view from where the 3D view's camera is now">+ View from here</button>
        <div className="lv-grp lv-grp-static">Links</div>
        {(l.links ?? []).map((k) => item({ kind: "link", id: k.id }, k.id === "door-loop" ? "The door loop" : k.id, k.kind))}
        <div className="lv-grp lv-grp-static">Triggers <span className="lv-count">{(l.triggers ?? []).length}</span></div>
        {(l.triggers ?? []).map((t) => item({ kind: "trigger", id: t.id }, t.label || t.id, t.id))}
        <button className="lv-item lv-add" onClick={() => addTrigger()} title="A volume that plays a line or a moment when you walk into it">+ Trigger</button>
      </div>
    </>
  );
}

// ---- the inspector
function N({ label, value, step = 0.05, onSet, min, max }: { label: string; value: number | undefined; step?: number; onSet: (v: number, g: string) => void; min?: number; max?: number }) {
  const g = useMemo(() => L.newGroup("story-num"), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <label className="lv-field">
      <span>{label}</span>
      <input
        type="number"
        step={step}
        min={min}
        max={max}
        value={value === undefined ? "" : String(Math.round(value * 1000) / 1000)}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (Number.isFinite(v)) onSet(v, g);
        }}
      />
    </label>
  );
}
function Vec({ label, v, onSet }: { label: string; v: V3; onSet: (v: V3, g: string) => void }) {
  return (
    <div className="lv-row lv-vec">
      <span className="lv-dim">{label}</span>
      {[0, 1, 2].map((k) => (
        <N key={k} label={"xyz"[k]} value={v[k]} onSet={(x, g) => onSet(v.map((y, i) => (i === k ? x : y)) as V3, g)} />
      ))}
    </div>
  );
}
function Place({ what }: { what: string }) {
  useTools();
  return (
    <button className={T.placing ? "lv-on lv-placing" : ""} aria-pressed={T.placing} onClick={() => setTool({ placing: !T.placing })} title={`Click a floor in the 3D view to put ${what} there (Esc: don't)`}>
      {T.placing ? "Click a floor in the view…" : "Place in view"}
    </button>
  );
}
const AFTER = ["", "door-loop:arrived", "door-loop:back", "door-loop:closing", "door-loop:closed", "story:seek", "story:discover", "story:free"];
const AFTER_LABEL: Record<string, string> = {
  "": "any time",
  "door-loop:arrived": "you came in through the door loop",
  "door-loop:back": "you went back out through it",
  "door-loop:closing": "the slab is closing",
  "door-loop:closed": "the slab has shut",
  "story:seek": "before the power (seeking the lure)",
  "story:discover": "while finding the power",
  "story:free": "the power is yours"
};

// Studio M4: a trigger may wait on an event of a clip the level plays ("clip:<clip>:<event>", ours/clipBind.ts).
function clipAfters(now?: string) {
  const out: { value: string; label: string }[] = [];
  const seen = new Set<string>();
  for (const u of clipUses(L.S.level)) {
    if (!u.plays || seen.has(u.clip)) continue;
    seen.add(u.clip);
    for (const [ev, what] of Object.entries(CLIP_DEFS[u.clip]?.events ?? {})) out.push({ value: `clip:${u.clip}:${ev}`, label: `${CLIP_DEFS[u.clip].label}: ${what}` });
  }
  if (now && !AFTER.includes(now) && !out.some((o) => o.value === now)) out.push({ value: now, label: now });
  return out;
}

function ActionRow({ t, a, i }: { t: LevelTrigger; a: TriggerAction; i: number }) {
  const g = useMemo(() => L.newGroup("story-act"), []); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (fn: (x: TriggerAction) => void) => setTrigger(t.id, (q) => fn(q.do[i]), g);
  const kind = a.moment !== undefined ? "moment" : a.say === undefined && a.clip !== undefined ? "clip" : "say";
  const clip = a.clip ?? (a.moment ? MOMENTS[a.moment]?.clip : undefined);
  // (Studio M4: a clip it plays opens in this level at its bound pieces; a moment's clip, where the page plays it)
  const link = clip && (kind === "clip" ? animationsLink(clip, L.S.level.id, playsClip(a) ? a.bind ?? {} : undefined) : animationsLink(clip));
  return (
    <div className="lv-act">
      <div className="lv-row">
        <select
          value={kind}
          aria-label="What it does"
          onChange={(e) =>
            set((x) => {
              if (e.target.value === "say") {
                delete x.moment;
                delete x.clip;
                delete x.bind;
                x.say = "weird";
              } else if (e.target.value === "clip") {
                delete x.say;
                delete x.moment;
                x.clip = TRIGGER_CLIPS[0];
                x.bind = {};
              } else {
                delete x.say;
                delete x.bind;
                x.moment = "marvel";
              }
            })
          }
        >
          <option value="say">Say a line</option>
          <option value="moment">Play a moment</option>
          <option value="clip">Play a clip (on pieces)</option>
        </select>
        {kind === "clip" ? (
          <select className="lv-wide" value={clipId(a.clip)} aria-label="The clip" onChange={(e) => set((x) => void ((x.clip = e.target.value), (x.bind = {})))}>
            {TRIGGER_CLIPS.map((id) => <option key={id} value={id}>{CLIP_DEFS[id].label}</option>)}
          </select>
        ) : kind === "say" ? (
          <select className="lv-wide" value={a.say} aria-label="The line" onChange={(e) => set((x) => void (x.say = e.target.value))}>
            {Object.entries(SAY).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}
          </select>
        ) : (
          <select className="lv-wide" value={a.moment} aria-label="The moment" onChange={(e) => set((x) => void (x.moment = e.target.value))}>
            {Object.entries(MOMENTS).map(([id, m]) => <option key={id} value={id}>{m.label}</option>)}
          </select>
        )}
      </div>
      {kind === "clip" && <BindRow clip={clipId(a.clip)} bind={a.bind ?? {}} onSet={(slot, v) => set((x) => void (v ? ((x.bind ??= {})[slot] = v) : delete x.bind?.[slot]))} />}
      <div className="lv-row">
        <N label="after (s)" value={a.delay ?? 0} step={0.05} min={0} onSet={(v) => set((x) => void (v ? (x.delay = v) : delete x.delay))} />
        {kind === "say" && <N label="gain" value={a.gain ?? 1} step={0.05} min={0} max={2} onSet={(v) => set((x) => void (x.gain = v))} />}
      </div>
      <div className="lv-row">
        <button onClick={() => playAction(a)} title="Play it now, here">Try</button>
        {link && (
          <a className="lv-btnlink" href={link} target="_blank" rel="noopener" title={kind === "clip" ? `The clip "${clip}" on the Animations page, in this level at its pieces (a piece not in the repo yet is found in this browser's working copy)` : `The clip "${clip}" on the Animations page`}>
            Open in Animations
          </a>
        )}
        {kind !== "clip" && (
          <select value={clip ?? ""} aria-label="Its clip on the Animations page" onChange={(e) => set((x) => void (e.target.value ? (x.clip = e.target.value) : delete x.clip))} title="The clip it goes with on the Animations page (for Open in Animations)">
            <option value="">no clip</option>
            {CLIPS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
        <button onClick={() => setTrigger(t.id, (q) => void q.do.splice(i, 1))} disabled={t.do.length < 2} title="Take this action out">Remove</button>
      </div>
    </div>
  );
}

function TriggerBody({ t }: { t: LevelTrigger }) {
  const g = useMemo(() => L.newGroup("story-trig"), [t.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (fn: (x: LevelTrigger) => void, gg = g) => setTrigger(t.id, fn, gg);
  return (
    <>
      <div className="lv-title"><b>{t.id}</b> <span className="lv-dim">trigger</span></div>
      <label className="lv-field">
        <span>Name</span>
        <input className="lv-text" value={t.label ?? ""} onChange={(e) => set((x) => void (x.label = e.target.value))} />
      </label>
      <p className="lv-note">When all of these hold, it plays its actions.</p>
      <div className="lv-row">
        <label className="lv-check">
          <input type="checkbox" checked={!!t.min} onChange={(e) => set((x) => {
            if (e.target.checked) {
              const f = L.S.level.room.start.feet;
              x.min = [r3(f[0] - 1), r3(f[1]), r3(f[2] - 5)];
              x.max = [r3(f[0] + 1), r3(f[1] + 2.5), r3(f[2] - 3)];
            } else {
              delete x.min;
              delete x.max;
            }
          })} /> You're in its volume
        </label>
        {t.min && <Place what="the trigger" />}
      </div>
      {t.min && t.max && (
        <>
          <Vec label="from" v={t.min} onSet={(v) => set((x) => void (x.min = v.map((k, i) => Math.min(k, x.max![i] - 0.05)) as V3))} />
          <Vec label="to" v={t.max} onSet={(v) => set((x) => void (x.max = v.map((k, i) => Math.max(k, x.min![i] + 0.05)) as V3))} />
        </>
      )}
      <label className="lv-field">
        <span>When</span>
        <select className="lv-wide" value={t.after ?? ""} onChange={(e) => set((x) => void (e.target.value ? (x.after = e.target.value) : delete x.after))}>
          {AFTER.map((a) => <option key={a} value={a}>{AFTER_LABEL[a]}</option>)}
          {clipAfters(t.after).map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
        </select>
      </label>
      {t.after && <N label="for at most (s)" value={t.within} step={1} min={0} onSet={(v) => set((x) => void (v > 0 ? (x.within = v) : delete x.within))} />}
      <label className="lv-field">
        <span>Looking</span>
        <select className="lv-wide" value={t.look?.toward ?? ""} onChange={(e) => set((x) => void (e.target.value ? (x.look = { ...x.look, toward: e.target.value, dot: x.look?.dot ?? 0.6 }) : delete x.look))}>
          <option value="">anywhere</option>
          <option value="entry">out through the bottom doorway (the entry)</option>
          <option value="exit">out through the top doorway (the exit)</option>
          <option value="lure">at the lure</option>
        </select>
      </label>
      {t.look && <N label="how squarely (0–1)" value={t.look.dot ?? 0.6} step={0.05} min={-1} max={1} onSet={(v) => set((x) => void (x.look = { ...x.look!, dot: v }))} />}
      {t.look && (
        // (Studio M5) for a player who never looks: after this long of the rest holding, the fallback instead
        <N label="never looks: give up after (s)" value={t.look.timeout} step={1} min={0} onSet={(v) => set((x) => void (v > 0 ? (x.look!.timeout = v) : (delete x.look!.timeout, delete x.look!.fallback)))} />
      )}
      {t.look?.timeout !== undefined && (
        <label className="lv-field">
          <span>then say</span>
          <select className="lv-wide" value={t.look.fallback?.[0]?.say ?? ""} onChange={(e) => set((x) => void (e.target.value ? (x.look!.fallback = [{ say: e.target.value }]) : delete x.look!.fallback))}>
            <option value="">nothing (it just doesn't play)</option>
            {Object.entries(SAY).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}
          </select>
        </label>
      )}
      <label className="lv-field">
        <span>How often</span>
        <select className="lv-wide" value={t.once === "loop" ? "loop" : t.once ? "once" : "every"} onChange={(e) => set((x) => void (e.target.value === "every" ? delete x.once : (x.once = e.target.value === "loop" ? "loop" : true)))}>
          <option value="once">once a visit</option>
          <option value="loop">once each time round the door loop</option>
          <option value="every">every frame it holds (rarely wanted)</option>
        </select>
      </label>
      <h3 className="lv-sub">Actions</h3>
      {t.do.map((a, i) => <ActionRow key={i} t={t} a={a} i={i} />)}
      <div className="lv-row">
        <button onClick={() => set((x) => void x.do.push({ say: "marvel" }), L.newGroup("story-add"))}>+ Action</button>
        <button onClick={() => (L.edit((l) => void (l.triggers = (l.triggers ?? []).filter((x) => x.id !== t.id))), pick(null))}>Delete trigger</button>
      </div>
      {t.note && <p className="lv-note">{t.note}</p>}
    </>
  );
}

function ViewBody({ v }: { v: LevelView }) {
  const g = useMemo(() => L.newGroup("story-view"), [v.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (fn: (x: LevelView) => void, gg = g) => setView(v.id, fn, gg);
  return (
    <>
      <div className="lv-title"><b>{v.id}</b> <span className="lv-dim">view</span></div>
      <label className="lv-field">
        <span>Name</span>
        <input className="lv-text" value={v.label} onChange={(e) => set((x) => void (x.label = e.target.value))} />
      </label>
      <Vec label="eye" v={v.position} onSet={(p) => set((x) => void (x.position = p))} />
      <Vec label="at" v={v.target} onSet={(p) => set((x) => void (x.target = p))} />
      <N label="fov" value={v.fov ?? 60} step={1} min={20} max={110} onSet={(f) => set((x) => void (x.fov = f))} />
      <div className="lv-row">
        <button onClick={() => lookFrom(v.id)}>Look from it</button>
        <button
          onClick={() => {
            const c = cam.camera;
            if (!c) return;
            const f = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion).multiplyScalar(6).add(c.position);
            set((x) => {
              x.position = [r3(c.position.x), r3(c.position.y), r3(c.position.z)];
              x.target = [r3(f.x), r3(f.y), r3(f.z)];
            }, L.newGroup("story-view-cam"));
          }}
          title="This view from where the 3D view's camera is now"
        >
          Set from the camera
        </button>
        <button onClick={() => (L.edit((l) => void (l.views = views(l).filter((x) => x.id !== v.id))), pick(null))}>Delete</button>
      </div>
      {v.note && <p className="lv-note">{v.note}</p>}
    </>
  );
}

function LinkBody({ k }: { k: LevelLink & { top?: string; bottom?: string; slab?: string; wait?: number; close?: number } }) {
  const g = useMemo(() => L.newGroup("story-link"), []); // eslint-disable-line react-hooks/exhaustive-deps
  const doorways = [
    ...Object.entries((L.S.level.spots ?? {}) as Record<string, { pos?: unknown; normal?: unknown }>).filter(([, s]) => s && s.pos && s.normal).map(([n]) => n),
    ...L.S.level.pieces.filter((p) => p.kit === "stair").map((p) => p.id)
  ];
  const slabs = L.S.level.pieces.filter((p) => p.kit === "box" && (p as { tag?: string }).tag === "entryDoor").map((p) => p.id);
  return (
    <>
      <div className="lv-title"><b>{k.id}</b> <span className="lv-dim">{k.kind}</span></div>
      <p className="lv-note">Walk out through the top doorway and you walk in through the bottom one; the slab shuts it behind you.</p>
      <label className="lv-field">
        <span>Top (the way out)</span>
        <select className="lv-wide" value={k.top} onChange={(e) => setLink((x) => void (x.top = e.target.value), g)}>
          {doorways.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </label>
      <label className="lv-field">
        <span>Bottom (in again)</span>
        <select className="lv-wide" value={k.bottom} onChange={(e) => setLink((x) => void (x.bottom = e.target.value), g)}>
          {doorways.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </label>
      <label className="lv-field">
        <span>Slab</span>
        <select className="lv-wide" value={k.slab} onChange={(e) => setLink((x) => void (x.slab = e.target.value), g)}>
          {slabs.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </label>
      <N label="slab waits (s)" value={k.wait ?? SLAB_DEFAULT.wait} step={0.1} min={0} onSet={(v) => setLink((x) => void (v === SLAB_DEFAULT.wait ? delete x.wait : (x.wait = v)), g)} />
      <N label="slab closes over (s)" value={k.close ?? SLAB_DEFAULT.close} step={0.1} min={0.2} onSet={(v) => setLink((x) => void (v === SLAB_DEFAULT.close ? delete x.close : (x.close = v)), g)} />
      {k.note && <p className="lv-note">{k.note}</p>}
    </>
  );
}

function SpotBody({ kind }: { kind: "start" | "lure" }) {
  const g = useMemo(() => L.newGroup("story-spot"), [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  if (kind === "start") {
    const s = L.S.level.room.start;
    return (
      <>
        <div className="lv-title"><b>Where you start</b> <span className="lv-dim">room.start</span></div>
        <p className="lv-note">Where Play (and the game, after the opening) puts you, and which way you face.</p>
        <Vec label="feet" v={s.feet as V3} onSet={(v) => setStart((x) => void (x.feet = v), g)} />
        <N label="facing (°)" value={(s.yaw * 180) / Math.PI} step={5} onSet={(d) => setStart((x) => void (x.yaw = r3((d * Math.PI) / 180)), g)} />
        <div className="lv-row">
          <Place what="where you start" />
          <button onClick={() => startPlay()}>Play from here</button>
        </div>
      </>
    );
  }
  const lure = (spot("lure") as V3 | undefined) ?? [0, 0.7, 0];
  return (
    <>
      <div className="lv-title"><b>The lure</b> <span className="lv-dim">spots.lure</span></div>
      <p className="lv-note">The small portal on the floor that you walk up to, where the power finds you. It lies where a portal fits (Play says if it doesn't: then the power is yours from the start).</p>
      <Vec label="at" v={lure} onSet={(v) => setLure(v, g)} />
      <div className="lv-row">
        <Place what="the lure" />
        <button onClick={() => startPlay()}>Play</button>
      </div>
    </>
  );
}

export function storyInspectorBody(): React.ReactNode | null {
  const p = T.pick;
  if (!p || L.S.sel.length) return null;
  if (p.kind === "start" || p.kind === "lure") return <SpotBody kind={p.kind} />;
  if (p.kind === "view") {
    const v = views().find((x) => x.id === p.id);
    return v ? <ViewBody key={v.id} v={v} /> : null;
  }
  if (p.kind === "link") {
    const k = (L.S.level.links ?? []).find((x) => x.id === p.id);
    return k ? <LinkBody k={k} /> : null;
  }
  const t = (L.S.level.triggers ?? []).find((x) => x.id === p.id);
  return t ? <TriggerBody key={t.id} t={t} /> : null;
}

// ---- on the plan (SVG in the room's metres, x across and z down)
function dragOn(ev: React.PointerEvent, svg: SVGSVGElement, move: (dx: number, dz: number) => void) {
  ev.preventDefault();
  ev.stopPropagation();
  const m = svg.getScreenCTM()!.inverse();
  const at = (e: { clientX: number; clientY: number }) => {
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return [q.x, q.y];
  };
  const [x0, z0] = at(ev);
  const el = ev.currentTarget as Element;
  el.setPointerCapture(ev.pointerId);
  document.body.classList.add("lv-dragging");
  const onMove = (e: PointerEvent) => {
    const [x, z] = at(e);
    move(x - x0, z - z0);
  };
  const onUp = () => {
    el.removeEventListener("pointermove", onMove as EventListener);
    el.removeEventListener("pointerup", onUp);
    el.removeEventListener("pointercancel", onUp);
    document.body.classList.remove("lv-dragging");
    L.emit();
  };
  el.addEventListener("pointermove", onMove as EventListener);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);
}
export function StoryOnPlan({ svg, span }: { svg: React.RefObject<SVGSVGElement | null>; span: number }) {
  useLevel();
  useTools();
  const l = L.S.level;
  const R = span / 120;
  const on = (kind: string, id: string) => T.pick?.kind === kind && T.pick.id === id;
  const grab = (p: NonNullable<Pick>, move: (dx: number, dz: number, g: string) => void) => (e: React.PointerEvent) => {
    if (e.button !== 0 || !svg.current || T.tool === "paint") return;
    if (!on(p.kind, p.id)) pick(p);
    const g = L.newGroup("story-drag");
    dragOn(e, svg.current, (dx, dz) => move(L.snapTo(dx), L.snapTo(dz), g));
  };
  const st = l.room.start;
  const sf = st.feet as V3;
  const lure = spot("lure") as V3 | undefined;
  const k = doorLink();
  const top = doorwayAt(k?.top), bottom = doorwayAt(k?.bottom);
  return (
    <g className="lv-story-plan">
      {k && top && bottom && <path className="lv-link" d={`M ${top[0]} ${top[2]} C ${top[0]} ${top[2] + 6}, ${bottom[0]} ${bottom[2] - 6}, ${bottom[0]} ${bottom[2]}`} />}
      {(l.triggers ?? []).map((t) => {
        if (!t.min || !t.max) return null;
        const sel = on("trigger", t.id);
        const o = { min: [...t.min] as V3, max: [...t.max] as V3 };
        return (
          <g key={t.id}>
            <rect
              className={"lv-trig" + (sel ? " lv-trig-on" : "")}
              x={t.min[0]}
              y={t.min[2]}
              width={t.max[0] - t.min[0]}
              height={t.max[2] - t.min[2]}
              onPointerDown={grab({ kind: "trigger", id: t.id }, (dx, dz, g) => setTrigger(t.id, (x) => {
                x.min = [r3(o.min[0] + dx), o.min[1], r3(o.min[2] + dz)];
                x.max = [r3(o.max[0] + dx), o.max[1], r3(o.max[2] + dz)];
              }, g))}
            >
              <title>{`${t.label ?? t.id}: drag to move, the corner to size`}</title>
            </rect>
            <text className="lv-trig-label" x={t.min[0] + 0.12} y={t.min[2] + 0.5} style={{ fontSize: span / 70 }}>{t.label ?? t.id}</text>
            {sel && (
              <rect
                className="lv-handle-t"
                x={t.max[0] - R}
                y={t.max[2] - R}
                width={2 * R}
                height={2 * R}
                onPointerDown={grab({ kind: "trigger", id: t.id }, (dx, dz, g) => setTrigger(t.id, (x) => {
                  x.max = [r3(Math.max(o.max[0] + dx, o.min[0] + 0.2)), o.max[1], r3(Math.max(o.max[2] + dz, o.min[2] + 0.2))];
                }, g))}
              />
            )}
          </g>
        );
      })}
      {views(l).map((v) => {
        const sel = on("view", v.id);
        return (
          <g key={v.id} className={sel ? "" : "lv-views-dim"}>
            {sel && <line className="lv-view-line" x1={v.position[0]} y1={v.position[2]} x2={v.target[0]} y2={v.target[2]} />}
            {sel && (
              <circle className="lv-view-target lv-spot" cx={v.target[0]} cy={v.target[2]} r={R * 0.8}
                onPointerDown={grab({ kind: "view", id: v.id }, ((o) => (dx: number, dz: number, g: string) => setView(v.id, (x) => void (x.target = [r3(o[0] + dx), o[1], r3(o[2] + dz)]), g))([...v.target] as V3))} />
            )}
            <circle className={"lv-view-cam lv-spot" + (sel ? " lv-spot-on" : "")} cx={v.position[0]} cy={v.position[2]} r={R * 0.7}
              onPointerDown={grab({ kind: "view", id: v.id }, ((o) => (dx: number, dz: number, g: string) => setView(v.id, (x) => void (x.position = [r3(o[0] + dx), o[1], r3(o[2] + dz)]), g))([...v.position] as V3))}>
              <title>{`${v.label} (view): drag to move`}</title>
            </circle>
          </g>
        );
      })}
      {lure && (
        <circle className={"lv-spot lv-spot-lure" + (on("lure", "lure") ? " lv-spot-on" : "")} cx={lure[0]} cy={lure[2]} r={R * 1.3}
          onPointerDown={grab({ kind: "lure", id: "lure" }, ((o) => (dx: number, dz: number, g: string) => setLure([o[0] + dx, o[1], o[2] + dz], g))([...lure] as V3))}>
          <title>The lure: drag to move</title>
        </circle>
      )}
      <g
        className={"lv-spot" + (on("start", "start") ? " lv-spot-on-g" : "")}
        transform={`translate(${sf[0]} ${sf[2]}) rotate(${(-st.yaw * 180) / Math.PI})`}
        onPointerDown={grab({ kind: "start", id: "start" }, ((o) => (dx: number, dz: number, g: string) => setStart((x) => void (x.feet = [r3(o[0] + dx), o[1], r3(o[2] + dz)]), g))([...sf] as V3))}
      >
        <path className={"lv-spot-start" + (on("start", "start") ? " lv-spot-on" : "")} d={`M 0 ${-R * 2.2} L ${R * 1.2} ${R} L 0 ${R * 0.4} L ${-R * 1.2} ${R} Z`} />
        <title>Where you start: drag to move</title>
      </g>
    </g>
  );
}

// ---- in the 3D view: the trigger volumes, the start and the lure; "Place in view" clicks
export const cam = { camera: null as THREE.Camera | null };
function boxLines(list: { min: V3; max: V3 }[]) {
  const p: number[] = [];
  for (const { min: a, max: b } of list) {
    const c = [
      [a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], a[1], b[2]], [a[0], a[1], b[2]],
      [a[0], b[1], a[2]], [b[0], b[1], a[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]
    ];
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) p.push(...c[i], ...c[j]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  return g;
}
export function StoryIn3D() {
  useLevel();
  useTools();
  const camera = useThree((s) => s.camera);
  const dom = useThree((s) => s.gl.domElement) as HTMLCanvasElement;
  useFrame(() => void (cam.camera = camera));
  const mats = useMemo(
    () => ({
      trig: new THREE.LineBasicMaterial({ color: "#b99cff", depthTest: false, transparent: true, opacity: 0.55 }),
      on: new THREE.LineBasicMaterial({ color: "#d9c8ff", depthTest: false, transparent: true, opacity: 0.95 }),
      spot: new THREE.LineBasicMaterial({ color: "#f39a4b", depthTest: false, transparent: true, opacity: 0.9 }),
      start: new THREE.LineBasicMaterial({ color: "#ffffff", depthTest: false, transparent: true, opacity: 0.9 })
    }),
    []
  );
  const l = L.S.level;
  const trig = (l.triggers ?? []).filter((t) => t.min && t.max) as (LevelTrigger & { min: V3; max: V3 })[];
  const picked = T.pick?.kind === "trigger" ? trig.filter((t) => t.id === T.pick!.id) : [];
  const rest = trig.filter((t) => !picked.includes(t));
  const geo = useMemo(() => {
    const lure = spot("lure") as V3 | undefined;
    const f = l.room.start.feet as V3, y = l.room.start.yaw;
    const ring: number[] = [];
    if (lure) for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2, b = ((i + 1) / 32) * Math.PI * 2;
      ring.push(lure[0] + Math.cos(a) * 0.45, lure[1] + 0.02, lure[2] + Math.sin(a) * 0.3, lure[0] + Math.cos(b) * 0.45, lure[1] + 0.02, lure[2] + Math.sin(b) * 0.3);
    }
    const fw = [-Math.sin(y), -Math.cos(y)], rt = [Math.cos(y), -Math.sin(y)];
    const tip = [f[0] + fw[0] * 0.7, f[2] + fw[1] * 0.7];
    const arrow = [
      f[0] - rt[0] * 0.3, f[1] + 0.02, f[2] - rt[1] * 0.3, tip[0], f[1] + 0.02, tip[1],
      tip[0], f[1] + 0.02, tip[1], f[0] + rt[0] * 0.3, f[1] + 0.02, f[2] + rt[1] * 0.3,
      f[0], f[1] + 0.02, f[2], f[0], f[1] + 1.62, f[2]
    ];
    const mk = (p: number[]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      return g;
    };
    return { rest: boxLines(rest), on: boxLines(picked), lure: mk(ring), start: mk(arrow) };
  }, [L.version(), T.pick]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => void Object.values(geo).forEach((g) => g.dispose()), [geo]);
  // "Place in view": the next click on a floor (a face looking up) puts the picked spot or trigger there
  useEffect(() => {
    if (!T.placing) return;
    const ndc = new THREE.Vector2();
    const ray = new THREE.Raycaster();
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const r = dom.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = raycast(ray.ray.origin, ray.ray.direction);
      e.stopPropagation();
      if (!hit || hit.normal.y < 0.5) return void ((L.S.message = "Click a floor (somewhere you can stand)"), L.emit());
      const p: V3 = [L.snapTo(hit.point.x), r3(hit.point.y), L.snapTo(hit.point.z)];
      const k = T.pick;
      if (k?.kind === "start") setStart((x) => void (x.feet = p));
      else if (k?.kind === "lure") setLure(p);
      else if (k?.kind === "trigger")
        setTrigger(k.id, (x) => {
          if (!x.min || !x.max) return;
          const hx = (x.max[0] - x.min[0]) / 2, hz = (x.max[2] - x.min[2]) / 2, h = x.max[1] - x.min[1];
          x.min = [r3(p[0] - hx), p[1], r3(p[2] - hz)];
          x.max = [r3(p[0] + hx), r3(p[1] + h), r3(p[2] + hz)];
        });
      setTool({ placing: false });
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setTool({ placing: false });
    dom.addEventListener("pointerdown", down, true);
    window.addEventListener("keydown", key);
    document.querySelector(".lv-3d")?.classList.add("lv-placing-on");
    return () => {
      dom.removeEventListener("pointerdown", down, true);
      window.removeEventListener("keydown", key);
      document.querySelector(".lv-3d")?.classList.remove("lv-placing-on");
    };
  }, [T.placing, camera, dom]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <lineSegments geometry={geo.rest} material={mats.trig} renderOrder={11} frustumCulled={false} />
      <lineSegments geometry={geo.on} material={mats.on} renderOrder={11} frustumCulled={false} />
      <lineSegments geometry={geo.lure} material={mats.spot} renderOrder={11} frustumCulled={false} />
      <lineSegments geometry={geo.start} material={mats.start} renderOrder={11} frustumCulled={false} />
    </>
  );
}
