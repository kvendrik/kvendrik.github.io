// The level's sounds, its style and the voice lines on the Levels page (Studio M5; LEVELS.md "Styles", "Sounds",
// "Voice lines"):
//   - the outline's Sounds: each placed sound (an emitter: drops, a trickle, a hum, at a point or under some of the roof's
//     holes; a zone: a box with its bed, its echo and a low-pass), solo and mute each (heard at once while you Play),
//     + Emitter, + Zone. A level with none of its own plays its style's: the first edit makes them its own.
//   - picked, the inspector edits it, a control for each field of soundPlan.ts SOUND_FIELDS;
//   - on the plan: an emitter's point (drag it) and how far it carries, the holes it falls under; a zone's box (drag it,
//     its corner sizes it). In the 3D view: the zones' boxes, the emitters' points;
//   - the Style panel: the level's style (data/styles/<style>.json), tuned live from its schema (the light at once, the
//     rest as the room is built again), Save as on the Workshop; the level's own `look` over it;
//   - the Voice lines panel: every line (data/voice.json), its caption, length, level, echo, duck and queue rules, Try.
// Play is the audition: the game plays the working copy's sounds (ours/levelSound.ts), solo and mute as set here.
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three/webgpu";
import "./soundUi.css";
import type { LevelFile, LevelSound, SoundEmitter, SoundZone, V3 } from "../ours/level";
import { applySoundMix, places, soundMix } from "../ours/levelSound";
import { HOLE_SPOTS } from "../ours/levelLive";
import { SOUND_FIELDS, type SoundField } from "../ours/soundPlan";
import { MIX_GROUPS } from "../ours/mix.data";
import { assetIds } from "../shared/assets";
import { STYLE_TABLES, styleTable } from "../ours/styles.data";
import { VOICE_TABLE, voiceLines } from "../ours/voice.data";
import { sayLine, voiceQueue } from "../ours/moments";
import { studio } from "../shared/data/studio";
import { DataControls, changedIn, useStudio } from "../shared/data/panel";
import { FolderLine, SaveShown, useSave } from "../shared/data/saveUi";
import * as L from "./store";
import { subscribeTools, T, toolsVersion, type Pick } from "./tools";
import { pick } from "./storyUi";
import { addPanel } from "./hooks";

// The page owns the styles and the voice lines (its tables: DATA.md); joined at once, before anything reads them.
if (!studio.joined) studio.join("levels", { owns: [...Object.values(STYLE_TABLES).map((t) => t.id), VOICE_TABLE.id] });

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const clone = <X,>(x: X): X => JSON.parse(JSON.stringify(x)) as X;
const useTools = () => useSyncExternalStore(subscribeTools, toolsVersion);
const useLevel = () => useSyncExternalStore(L.subscribe, L.version);
// solo and mute: a little store of their own
const mixSubs = new Set<() => void>();
let mixVer = 0;
const useMix = () => useSyncExternalStore((f) => (mixSubs.add(f), () => void mixSubs.delete(f)), () => mixVer);
function setMix(fn: () => void) {
  fn();
  mixVer++;
  applySoundMix();
  for (const f of mixSubs) f();
}

// ---- the level's sounds: its own, or its style's (shown, and made its own by the first edit)
const styleSounds = (l: LevelFile) => ((styleTable(l.style ?? l.room.name)?.live.sound.sounds ?? []) as LevelSound[]);
export const soundsOf = (l: LevelFile = L.S.level): LevelSound[] => l.sounds ?? styleSounds(l);
const own = (l: LevelFile) => (l.sounds ??= clone(styleSounds(l)));
function setSound(id: string, fn: (s: LevelSound) => void, g?: string) {
  L.edit((l) => {
    const s = own(l).find((x) => x.id === id);
    if (s) fn(s);
  }, g);
}
const freeId = (base: string, taken: string[]) => {
  for (let i = 1; ; i++) if (!taken.includes(`${base}-${i}`)) return `${base}-${i}`;
};
export function addSound(kind: "emitter" | "zone", at?: V3) {
  const l = L.S.level;
  const id = freeId(kind === "emitter" ? "sound" : "zone", soundsOf(l).map((s) => s.id));
  const c = at ?? (l.room.start.feet as V3);
  const s: LevelSound =
    kind === "emitter"
      ? { id, kind, label: "A new sound", at: [r3(c[0]), r3(c[1] + 1), r3(c[2] - 3)], files: ["sound:cistern-drips"], play: "random", interval: [2, 6], gain: [0.2, 0.3], pitch: [0.9, 1.1], distance: { ref: 1.5, rolloff: 1.1, max: 40 }, wet: 0.5, group: "drips", fade: 1 }
      : { id, kind, label: "A new zone", min: [r3(c[0] - 3), r3(c[1]), r3(c[2] - 7)], max: [r3(c[0] + 3), r3(c[1] + 4), r3(c[2] - 1)], reverb: "cistern", wet: 1, fade: 2, priority: 1 };
  L.edit((x) => void own(x).push(s));
  pick({ kind: "sound", id });
}
function removeSound(id: string) {
  L.edit((l) => void (l.sounds = own(l).filter((s) => s.id !== id)));
  pick(null);
}

// ---- the outline's Sounds section
export function SoundOutline() {
  useLevel();
  useTools();
  useMix();
  const l = L.S.level;
  const list = soundsOf(l);
  const on = (id: string) => T.pick?.kind === "sound" && T.pick.id === id;
  const p = (id: string): Pick => ({ kind: "sound", id });
  return (
    <>
      <h2>Sounds</h2>
      <div className="lv-tree lv-story" role="tree" aria-label="Sounds">
        {!l.sounds && list.length > 0 && <p className="lv-snd-help">Its style's sounds (none of its own): the first change makes them this level's.</p>}
        {list.map((s) => {
          const heard = soundMix.solo ? soundMix.solo === s.id : !soundMix.mute.includes(s.id);
          return (
            <div key={s.id} className={"lv-snd-row" + (heard ? "" : " lv-snd-off")}>
              <button role="treeitem" aria-selected={on(s.id)} className={"lv-item" + (on(s.id) ? " lv-item-sel" : "")} onClick={() => pick(on(s.id) ? null : p(s.id))}>
                {s.label || s.id}
                <span className="lv-story-kind">{s.kind === "zone" ? "zone" : s.play === "loop" ? "loop" : "now and then"}</span>
              </button>
              <button className="lv-snd-sm" aria-pressed={soundMix.solo === s.id} title="Solo: only this one while you Play" onClick={() => setMix(() => void (soundMix.solo = soundMix.solo === s.id ? null : s.id))}>S</button>
              <button className="lv-snd-sm lv-snd-mute" aria-pressed={soundMix.mute.includes(s.id)} title="Mute this one while you Play" onClick={() => setMix(() => void (soundMix.mute = soundMix.mute.includes(s.id) ? soundMix.mute.filter((x) => x !== s.id) : [...soundMix.mute, s.id]))}>M</button>
            </div>
          );
        })}
        <button className="lv-item lv-add" onClick={() => addSound("emitter")} title="A sound placed in the room: now and then (drops) or on a loop (a trickle, a hum)">+ Emitter</button>
        <button className="lv-item lv-add" onClick={() => addSound("zone")} title="A box: while you're in it, its bed, its echo and how muffled">+ Zone</button>
        {(soundMix.solo || soundMix.mute.length > 0) && <button className="lv-item lv-add" onClick={() => setMix(() => ((soundMix.solo = null), (soundMix.mute = [])))}>Hear them all</button>}
      </div>
    </>
  );
}

// ---- the inspector: a control for each field (soundPlan.ts SOUND_FIELDS)
const getP = (o: unknown, path: string): unknown => path.split(".").reduce<unknown>((x, k) => (x && typeof x === "object" ? (x as Record<string, unknown>)[k] : undefined), o);
function setP(o: Record<string, unknown>, path: string, v: unknown) {
  const ks = path.split(".");
  let x = o;
  for (const k of ks.slice(0, -1)) x = (x[k] ??= {}) as Record<string, unknown>;
  const last = ks[ks.length - 1];
  if (v === undefined) {
    delete x[last];
    // an empty group goes too (again: {}, distance: {} is never left)
    if (ks.length > 1 && !Object.keys(x).length) setP(o, ks.slice(0, -1).join("."), undefined);
  } else x[last] = v;
}
function Num({ value, f, onSet, label }: { value: number | undefined; f: SoundField; onSet: (v: number | undefined, g: string) => void; label?: string }) {
  const g = useMemo(() => L.newGroup("sound-num"), []);
  return (
    <input
      className="lv-text lv-num"
      type="number"
      aria-label={label ?? f.label}
      step={f.step}
      min={f.min}
      max={f.max}
      value={value === undefined ? "" : String(r3(value))}
      placeholder={f.optional ? "—" : ""}
      onChange={(e) => {
        const v = parseFloat(e.target.value);
        if (e.target.value === "" && f.optional) return onSet(undefined, g);
        if (!Number.isFinite(v)) return;
        onSet(Math.max(f.min ?? -Infinity, Math.min(f.max ?? Infinity, v)), g);
      }}
    />
  );
}
const holesOf = (l: LevelFile) => [...Object.keys(HOLE_SPOTS), ...l.room.openings.filter((o) => o.axis === 1 && !Object.keys(HOLE_SPOTS).includes(o.id)).map((o) => o.id)];
const SOUND_IDS = () => assetIds("sound");

// a zone's corner stays on its side of the other (min below max)
function boxClamp(s: LevelSound, path: string, k: number, x: number) {
  if (s.kind !== "zone" || !s.min || !s.max) return x;
  return path === "min" ? Math.min(x, s.max[k] - 0.05) : path === "max" ? Math.max(x, s.min[k] + 0.05) : x;
}
function FieldRow({ s, f }: { s: LevelSound; f: SoundField }) {
  const g = useMemo(() => L.newGroup("sound-field"), [s.id, f.path]); // eslint-disable-line react-hooks/exhaustive-deps
  const v = getP(s, f.path);
  const set = (x: unknown, gg = g) => setSound(s.id, (q) => setP(q as unknown as Record<string, unknown>, f.path, x), gg);
  let control: React.ReactNode = null;
  switch (f.type) {
    case "text":
      control = <input className="lv-text lv-wide" value={(v as string) ?? ""} onChange={(e) => set(e.target.value || (f.optional ? undefined : ""))} />;
      break;
    case "number":
      control = <Num value={v as number | undefined} f={f} onSet={(x, gg) => set(x, gg)} />;
      break;
    case "range": {
      const r = (v as [number, number] | undefined) ?? undefined;
      control = (
        <span className="lv-row">
          <Num value={r?.[0]} f={{ ...f, optional: false }} label={`${f.label}: from`} onSet={(x, gg) => x !== undefined && set([x, Math.max(x, r?.[1] ?? x)], gg)} />
          <span className="lv-dim">to</span>
          <Num value={r?.[1]} f={{ ...f, optional: false }} label={`${f.label}: to`} onSet={(x, gg) => x !== undefined && set([Math.min(x, r?.[0] ?? x), x], gg)} />
          {f.optional && r && <button onClick={() => set(undefined)} title="Leave it out">×</button>}
        </span>
      );
      break;
    }
    case "enum":
      control = (
        <select className="lv-wide" value={(v as string) ?? ""} onChange={(e) => set(e.target.value || undefined)}>
          {f.optional && <option value="">—</option>}
          {f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
      break;
    case "group":
      control = (
        <select className="lv-wide" value={(v as string) ?? ""} onChange={(e) => set(e.target.value || undefined)}>
          {f.optional && <option value="">master</option>}
          {MIX_GROUPS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      );
      break;
    case "point": {
      const p = v as V3 | undefined;
      if (!p) {
        // (a box is both corners: given round the cursor, 4 × 3 × 4 m)
        const c = L.S.cursor;
        control = f.optional && f.path === "min" ? <button onClick={() => setSound(s.id, (q) => (setP(q as never, "min", [r3(c[0] - 2), r3(c[1]), r3(c[2] - 2)]), setP(q as never, "max", [r3(c[0] + 2), r3(c[1] + 3), r3(c[2] + 2)])), g)}>Give it a box</button> : null;
        break;
      }
      control = (
        <span className="lv-row lv-vec">
          {[0, 1, 2].map((k) => <Num key={k} value={p[k]} f={{ ...f, step: 0.05, min: -200, max: 200, optional: false }} label={`${f.label} ${"xyz"[k]}`} onSet={(x, gg) => x !== undefined && set(p.map((y, i) => (i === k ? boxClamp(s, f.path, k, x) : y)), gg)} />)}
          {f.optional && <button onClick={() => setSound(s.id, (q) => (setP(q as never, "min", undefined), setP(q as never, "max", undefined)))} title="No box: everywhere">×</button>}
        </span>
      );
      break;
    }
    case "sounds": {
      const ids = (v as string[]) ?? [];
      control = (
        <span className="lv-snd-ids">
          {ids.map((id) => (
            <span key={id} className="lv-snd-id">
              {id.replace(/^sound:/, "")}
              <button onClick={() => set(ids.filter((x) => x !== id))} disabled={ids.length < 2} aria-label={`Take ${id} out`}>×</button>
            </span>
          ))}
          <select value="" aria-label="Add a file" onChange={(e) => e.target.value && set([...ids, e.target.value])}>
            <option value="">+ file…</option>
            {SOUND_IDS().filter((id) => !ids.includes(id)).map((id) => <option key={id} value={id}>{id.replace(/^sound:/, "")}</option>)}
          </select>
        </span>
      );
      break;
    }
    case "sound":
      control = (
        <select className="lv-wide" value={(v as string) ?? ""} onChange={(e) => set(e.target.value || undefined)}>
          <option value="">none</option>
          {SOUND_IDS().map((id) => <option key={id} value={id}>{id.replace(/^sound:/, "")}</option>)}
        </select>
      );
      break;
    case "holes": {
      const e = s as SoundEmitter;
      const hs = (v as string[]) ?? [];
      const w = e.under?.weights;
      control = (
        <span className="lv-snd-ids">
          {holesOf(L.S.level).map((h) => {
            const i = hs.indexOf(h);
            return (
              <label key={h} className="lv-snd-id">
                <input
                  type="checkbox"
                  checked={i >= 0}
                  onChange={(ev) =>
                    setSound(s.id, (q) => {
                      const u = (q as SoundEmitter).under!;
                      const next = ev.target.checked ? [...u.holes, h] : u.holes.filter((x) => x !== h);
                      if (!next.length) return;
                      u.holes = next;
                      delete u.weights; // (an even share each, until weighted again)
                    })
                  }
                />
                {h}
                {i >= 0 && w && <Num value={w[i]} f={{ ...f, min: 0, max: 1, step: 0.05 }} label={`${h}: its share`} onSet={(x, gg) => x !== undefined && setSound(s.id, (q) => void ((q as SoundEmitter).under!.weights![i] = x), gg)} />}
              </label>
            );
          })}
          {!w && hs.length > 1 && <button onClick={() => setSound(s.id, (q) => void ((q as SoundEmitter).under!.weights = hs.map(() => r3(1 / hs.length))))}>Weight them</button>}
        </span>
      );
      break;
    }
    case "bool":
      control = <input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} />;
      break;
  }
  return (
    <label className="lv-field" title={f.help}>
      <span>{f.label}{f.unit ? ` (${f.unit})` : ""}</span>
      {control}
    </label>
  );
}

function SoundBody({ s }: { s: LevelSound }) {
  const g = useMemo(() => L.newGroup("sound-id"), [s.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const fields = SOUND_FIELDS[s.kind].filter((f) => (!f.when || f.when(s)) && (s.kind !== "emitter" || (f.path !== "at" || !!s.at) && (f.path !== "under.holes" || !!s.under)));
  const e = s.kind === "emitter" ? s : null;
  return (
    <>
      <div className="lv-title"><b>{s.id}</b> <span className="lv-dim">{s.kind === "zone" ? "sound zone" : "sound"}</span></div>
      <label className="lv-field">
        <span>Id</span>
        <input
          className="lv-text"
          defaultValue={s.id}
          key={s.id}
          onBlur={(ev) => {
            const id = ev.target.value.trim();
            if (!id || id === s.id) return;
            if (soundsOf().some((x) => x.id === id)) return void (ev.target.value = s.id);
            setSound(s.id, (q) => void (q.id = id), g);
            pick({ kind: "sound", id });
          }}
        />
      </label>
      {e && (
        <div className="lv-row">
          <span className="lv-dim">Where</span>
          <button aria-pressed={!!e.at} className={e.at ? "lv-on" : ""} onClick={() => setSound(s.id, (q) => {
            const x = q as SoundEmitter;
            if (x.at) return;
            const f = L.S.level.room.start.feet;
            x.at = [r3(f[0]), r3(f[1] + 1), r3(f[2] - 3)];
            delete x.under;
          })}>At a point</button>
          <button aria-pressed={!!e.under} className={e.under ? "lv-on" : ""} onClick={() => setSound(s.id, (q) => {
            const x = q as SoundEmitter;
            if (x.under) return;
            x.under = { holes: [holesOf(L.S.level)[0]], land: "floor" };
            delete x.at;
          })}>Under holes</button>
        </div>
      )}
      {fields.map((f) => <FieldRow key={f.path} s={s} f={f} />)}
      <p className="lv-note">{s.kind === "zone" ? (s.min ? "While your feet are in its box (the highest priority where boxes overlap)." : "No box: everywhere in the level.") : "Heard from where it is (its panner), into the echo of the zone you're in."} Press Play to hear it; S and M in the list solo or mute it.</p>
      <div className="lv-row">
        <button onClick={() => removeSound(s.id)}>Delete</button>
      </div>
    </>
  );
}
export function soundInspectorBody(): React.ReactNode | null {
  const p = T.pick;
  if (!p || p.kind !== "sound" || L.S.sel.length) return null;
  const s = soundsOf().find((x) => x.id === p.id);
  return s ? <SoundBody key={s.id} s={s} /> : null;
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
export function SoundsOnPlan({ svg, span }: { svg: React.RefObject<SVGSVGElement | null>; span: number }) {
  useLevel();
  useTools();
  useMix();
  const l = L.S.level;
  const R = span / 120;
  const on = (id: string) => T.pick?.kind === "sound" && T.pick.id === id;
  const grab = (id: string, move: (dx: number, dz: number, g: string) => void) => (e: React.PointerEvent) => {
    if (e.button !== 0 || !svg.current || T.tool === "paint") return;
    if (!on(id)) pick({ kind: "sound", id });
    const g = L.newGroup("sound-drag");
    dragOn(e, svg.current, (dx, dz) => move(L.snapTo(dx), L.snapTo(dz), g));
  };
  const P = places(l);
  return (
    <g className="lv-snd-plan">
      {soundsOf(l).map((s) => {
        const sel = on(s.id);
        const off = soundMix.solo ? soundMix.solo !== s.id : soundMix.mute.includes(s.id);
        if (s.kind === "zone") {
          if (!s.min || !s.max) return null;
          const o = { min: [...s.min] as V3, max: [...s.max] as V3 };
          return (
            <g key={s.id} className={off ? "lv-snd-off" : ""}>
              <rect
                className={"lv-snd-zone" + (sel ? " lv-snd-zone-on" : "")}
                x={s.min[0]}
                y={s.min[2]}
                width={s.max[0] - s.min[0]}
                height={s.max[2] - s.min[2]}
                onPointerDown={grab(s.id, (dx, dz, g) => setSound(s.id, (x) => {
                  const z = x as SoundZone;
                  z.min = [r3(o.min[0] + dx), o.min[1], r3(o.min[2] + dz)];
                  z.max = [r3(o.max[0] + dx), o.max[1], r3(o.max[2] + dz)];
                }, g))}
              >
                <title>{`${s.label ?? s.id} (sound zone): drag to move, the corner to size`}</title>
              </rect>
              <text className="lv-snd-label" x={s.min[0] + 0.12} y={s.max[2] - 0.2} style={{ fontSize: span / 70 }}>{s.label ?? s.id}</text>
              {sel && (
                <rect
                  className="lv-snd-handle"
                  x={s.max[0] - R}
                  y={s.max[2] - R}
                  width={2 * R}
                  height={2 * R}
                  onPointerDown={grab(s.id, (dx, dz, g) => setSound(s.id, (x) => {
                    const z = x as SoundZone;
                    z.max = [r3(Math.max(o.max[0] + dx, o.min[0] + 0.2)), o.max[1], r3(Math.max(o.max[2] + dz, o.min[2] + 0.2))];
                  }, g))}
                />
              )}
            </g>
          );
        }
        if (s.at) {
          const o = [...s.at] as V3;
          return (
            <g key={s.id} className={off ? "lv-snd-off" : ""}>
              {sel && <circle className="lv-snd-reach" cx={s.at[0]} cy={s.at[2]} r={s.distance.ref} />}
              <circle className={"lv-snd-dot" + (sel ? " lv-snd-dot-on" : "")} cx={s.at[0]} cy={s.at[2]} r={R * 0.9}
                onPointerDown={grab(s.id, (dx, dz, g) => setSound(s.id, (x) => void ((x as SoundEmitter).at = [r3(o[0] + dx), o[1], r3(o[2] + dz)]), g))}>
                <title>{`${s.label ?? s.id} (sound): drag to move; the ring is where it is at full level`}</title>
              </circle>
            </g>
          );
        }
        // under holes: each hole it falls under (they move with the holes)
        return (
          <g key={s.id} className={off ? "lv-snd-off" : ""}>
            {(s.under?.holes ?? []).map((h) => {
              const b = P.hole(h);
              if (!b || Math.abs(b[0]) > 1000) return null;
              return (
                <rect key={h} className={"lv-snd-hole" + (sel ? " lv-snd-zone-on" : "")} x={b[0]} y={b[2]} width={b[1] - b[0]} height={b[3] - b[2]} onPointerDown={(e) => (e.stopPropagation(), pick({ kind: "sound", id: s.id }))}>
                  <title>{`${s.label ?? s.id}: falls under ${h}`}</title>
                </rect>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

// ---- in the 3D view: the zones' boxes, the emitters' points
function lines(p: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  return g;
}
function boxPts(a: V3, b: V3, p: number[]) {
  const c = [[a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], a[1], b[2]], [a[0], a[1], b[2]], [a[0], b[1], a[2]], [b[0], b[1], a[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]];
  for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) p.push(...c[i], ...c[j]);
}
export function SoundsIn3D() {
  useLevel();
  useTools();
  useThree();
  const mats = useMemo(
    () => ({
      rest: new THREE.LineBasicMaterial({ color: "#5fd0b8", depthTest: false, transparent: true, opacity: 0.45 }),
      on: new THREE.LineBasicMaterial({ color: "#a8f0df", depthTest: false, transparent: true, opacity: 0.95 })
    }),
    []
  );
  const geo = useMemo(() => {
    const rest: number[] = [], on: number[] = [];
    for (const s of soundsOf(L.S.level)) {
      const p = T.pick?.kind === "sound" && T.pick.id === s.id ? on : rest;
      if (s.kind === "zone" && s.min && s.max) boxPts(s.min, s.max, p);
      else if (s.kind === "emitter" && s.at) {
        const [x, y, z] = s.at, k = 0.25;
        p.push(x - k, y, z, x + k, y, z, x, y - k, z, x, y + k, z, x, y, z - k, x, y, z + k);
        const fy = L.S.level.room.start.feet[1];
        if (y > fy + 0.3) p.push(x, y, z, x, fy, z);
      }
    }
    return { rest: lines(rest), on: lines(on) };
  }, [L.version(), T.pick]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => void (geo.rest.dispose(), geo.on.dispose()), [geo]);
  return (
    <>
      <lineSegments geometry={geo.rest} material={mats.rest} renderOrder={998} />
      <lineSegments geometry={geo.on} material={mats.on} renderOrder={999} />
    </>
  );
}

// ---- the Style panel: the level's style, tuned live; its own look over it
function StylePanel() {
  useLevel();
  useStudio();
  const l = L.S.level;
  const name = l.style ?? l.room.name;
  const t = styleTable(name);
  const save = useSave();
  const [open, setOpen] = useState(false);
  if (!t) return <div className="lv-snd-panel"><p className="lv-snd-help">Its style "{name}" has no file (data/styles/{name}.json): its look is the code's.</p></div>;
  const look = l.look;
  const n = changedIn(t.id);
  return (
    <div className="lv-snd-panel">
      <p className="lv-snd-help">
        <b>{t.live.label}</b>: {t.live.about} Every level in this style looks like this. Changes show at once (the light) or as the room is built again (the water, shafts, dust, sky).
      </p>
      {look && (
        <p className="lv-snd-help">
          This level's own look over it: {lookPaths(look).join(", ")}.{" "}
          <button className="tw-link" onClick={() => L.edit((x) => void delete x.look)} title="Take the level's own values out: the style's throughout">Use the style's</button>
        </p>
      )}
      <button className="tw-link" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "▾" : "▸"} Tune the style{n ? ` (${n} changed)` : ""}</button>
      {open && (
        <div className="tw-section-body">
          <DataControls table={t.id} skip={["label", "about", "sound.sounds"]} />
          <button className="tw-link" onClick={() => studio.reset(t.id)} disabled={!n}>Back to the file</button>
        </div>
      )}
      <div className="lv-row">
        <button onClick={save.save} title="Write the changed data files (a connected repo folder), or make a change list to send">{save.label ?? (save.n ? `Save (${save.n})` : "Save")}</button>
      </div>
      <FolderLine onExport={save.exportList} />
      <SaveShown shown={save.shown} hide={save.hide} name="levels-style" />
    </div>
  );
}
function lookPaths(o: Record<string, unknown>, at = ""): string[] {
  return Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? lookPaths(v as Record<string, unknown>, at + k + ".") : [at + k]));
}

// ---- the Voice lines panel
function VoicePanel() {
  useStudio();
  const lines = voiceLines();
  const [sel, setSel] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const n = changedIn(VOICE_TABLE.id);
  return (
    <div className="lv-snd-panel">
      <p className="lv-snd-help">Every line a trigger can say (data/voice.json). One sounds at a time: a line asked for over another waits for it (at most its wait), is dropped, or cuts it off, as its rules say.{n ? ` ${n} changed: Save in the Style panel.` : ""}</p>
      {Object.entries(lines).map(([id, l]) => (
        <div key={id} className="lv-snd-line">
          <div className="lv-row">
            <button className="tw-link" aria-expanded={sel === id} onClick={() => setSel(sel === id ? null : id)}>{sel === id ? "▾" : "▸"} {id}</button>
            <q>{l.transcript}</q>
            <span className="lv-dim">{l.duration.toFixed(1)} s</span>
            <button onClick={() => setSaid(`${id}: ${sayLine(id)}`)} title="Say it now, through the queue">Try</button>
          </div>
          {sel === id && (
            <div className="tw-section-body">
              {l.note && <p className="lv-snd-help">{l.note}</p>}
              <DataControls table={VOICE_TABLE.id} path={`lines.${id}`} />
            </div>
          )}
        </div>
      ))}
      {said && <p className="lv-snd-help">{said} · {voiceQueue.waiting.length} waiting</p>}
    </div>
  );
}

addPanel({ id: "style", label: "Style", render: () => <StylePanel />, open: false });
addPanel({ id: "voice", label: "Voice lines", render: () => <VoicePanel />, open: false });
