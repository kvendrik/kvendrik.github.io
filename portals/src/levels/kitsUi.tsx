// The Levels page's kit pieces, side chamber, lamps and props (M4, M7, M8): the palette (add a kit piece where you last
// pointed), the inspector for a kit piece (its params, from the kit's own field list), the side chamber's and a lamp's,
// and on the plan: the lamps and props as markers you drag, the holes in the roof you drag (the shaft, its bounce lamp
// and the roof's cut follow), the handles of a picked kit piece with a box of its own (a wall, a slab), and the shipped
// place of a changed kit piece, dashed. One mount point each in the shared files (ui.tsx, plan.tsx, view.tsx).
import { useRef, useState, useSyncExternalStore } from "react";
import { CISTERN_ROOM, LEVEL_SPECIALS, type Kind } from "../29-portal/world";
import { boxesOf, type LevelFile, type Piece, type SpecialPiece, type V3 } from "../ours/level";
import { fieldValue, isKit, KITS, PALETTE, setField, type Field, type KitName, type KitPiece } from "../ours/kits";
import { SIDE_DEFAULT, sideParams } from "../ours/sideChamberKit";
import { moveAttached, moveOpening, nextKitId, refreshSideSpots } from "./kitOps";
import * as L from "./store";
import { pickItem, subscribeTools, T as Tools } from "./tools";
import "./kits.css";
import { levelLook } from "../ours/styles.data";
import { PropModel } from "./assetDrawer"; // (Studio M3: a prop's model, kind and import record)

const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
const fmt = (v: number) => String(Math.round(v * 1000) / 1000);
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const KINDS: Kind[] = ["floor", "wall", "block", "accent", "trim", "soil", "water", "glow", "hidden"];
type Lamp = LevelFile["room"]["lamps"][number] & { on?: string };

// ---- what is picked besides pieces: a lamp ("bounce" is the room's bounce light)
export const LT = { lamp: null as string | null, holes: true };
const subs = new Set<() => void>();
let ver = 0;
const emitLT = () => {
  ver++;
  for (const f of subs) f();
  L.emit();
};
export const useLT = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => ver);
export function pickLamp(id: string | null) {
  LT.lamp = id;
  if (id) {
    if (L.S.sel.length) L.select(null);
    if (Tools.pick) pickItem(null);
  }
  emitLT();
}
L.subscribe(() => {
  if (LT.lamp && L.S.sel.length) {
    LT.lamp = null;
    ver++;
    for (const f of subs) f();
  }
});
subscribeTools(() => {
  if (LT.lamp && Tools.pick) {
    LT.lamp = null;
    ver++;
    for (const f of subs) f();
  }
});

// ---- operations (each one edit: undone, kept, exported)
export function addKit(name: KitName, at: V3 = L.S.cursor) {
  const s = L.snap();
  const p = [L.snapTo(at[0], s), L.snapTo(at[1], s), L.snapTo(at[2], s)] as V3;
  let id = "";
  L.edit((l) => {
    id = nextKitId(l, name);
    const made = KITS[name].make(p);
    const piece: KitPiece = { id, group: name === "prop" ? "props" : "added", kit: name, ...clone(made) };
    l.pieces.push(piece);
  });
  L.S.sel = [id];
  L.emit();
}
export function setKit(id: string, fn: (p: KitPiece) => void, group?: string) {
  L.edit((l) => {
    const p = l.pieces.find((x) => x.id === id);
    if (!p || !isKit(p)) return;
    fn(p);
    if (p.min && p.max) for (let i = 0; i < 3; i++) if (p.max[i] - p.min[i] < 0.05) p.max[i] = r6(p.min[i] + 0.05);
  }, group);
}
export function setSide(fn: (q: Record<string, unknown>) => void, group?: string) {
  L.edit((l) => {
    const p = l.pieces.find((x) => x.kit === "special:side-chamber") as SpecialPiece | undefined;
    if (!p) return;
    const was = clone(l);
    const c0 = sideParams(p).centre;
    const q = clone(sideParams(p)) as unknown as Record<string, unknown>;
    fn(q);
    p.params = q;
    refreshSideSpots(l);
    // its middle moved: its lamps and oculus with it, the room's inside to its far wall
    const c1 = q.centre as number[];
    if (c1[0] !== c0[0] || c1[1] !== c0[1]) moveAttached(l, was, new Set([p.id]), [r6(c1[0] - c0[0]), 0, r6(c1[1] - c0[1])]);
  }, group);
}
const lampOf = (l: LevelFile, id: string): Lamp | null => (id === "bounce" ? null : ((l.room.lamps.find((x) => x.id === id) as Lamp) ?? null));
export function setLamp(id: string, fn: (x: Lamp) => void, group?: string) {
  L.edit((l) => {
    if (id === "bounce") {
      const b = l.room.bounce as unknown as Lamp;
      fn(b);
      return;
    }
    const x = lampOf(l, id);
    if (x) fn(x);
  }, group);
}
export function addLamp(at: V3 = L.S.cursor) {
  let id = "";
  L.edit((l) => {
    const ids = new Set(l.room.lamps.map((x) => x.id));
    let n = 1;
    while (ids.has(`lamp-${n}`)) n++;
    id = `lamp-${n}`;
    l.room.lamps.push({ id, pos: [L.snapTo(at[0]), r6(L.snapTo(at[1]) + 2.5), L.snapTo(at[2])], colour: levelLook(l)?.light.lamp.colour ?? "#ffc890", intensity: levelLook(l)?.light.lamp.intensity ?? 8 } as Lamp); // (Studio M5: the style's new lamp)
  });
  pickLamp(id);
}
export function removeLamp(id: string) {
  if (id === "bounce") return;
  L.edit((l) => {
    l.room.lamps = l.room.lamps.filter((x) => x.id !== id);
  });
  pickLamp(null);
}
// A hole in the roof (an opening to the sky) moved on the plan: the roof is cut round it again (its slab names it), the
// sun comes down through it, and the lamps hung over its patch (`on` it) move with it.
export function moveHole(id: string, d: [number, number], group: string, start: LevelFile) {
  L.edit((l) => {
    const op = l.room.openings.find((x) => x.id === id);
    const o = start.room.openings.find((x) => x.id === id);
    if (!op || !o) return;
    moveOpening(op, o, [d[0], 0, d[1]]);
    const was = new Map(start.room.lamps.map((x) => [x.id, x]));
    for (const lamp of l.room.lamps as Lamp[]) {
      const w = was.get(lamp.id);
      if (lamp.on === id && w) lamp.pos = [r6(w.pos[0] + d[0]), w.pos[1], r6(w.pos[2] + d[1])];
    }
  }, group);
}

// The puddles (`room.puddles`, M7: x, z, size): moved on the plan, added where you last pointed, removed with a
// double click.
type Puddles = { puddles?: number[][] };
export function movePuddle(i: number, to: [number, number], group: string) {
  L.edit((l) => {
    const p = (l.room as Puddles).puddles?.[i];
    if (p) (p[0] = r6(to[0])), (p[1] = r6(to[1]));
  }, group);
}
export function addPuddle(at: V3 = L.S.cursor) {
  L.edit((l) => {
    const r = l.room as Puddles;
    (r.puddles ??= []).push([L.snapTo(at[0]), L.snapTo(at[2]), 1]);
  });
}
export function removePuddle(i: number) {
  L.edit((l) => void (l.room as Puddles).puddles?.splice(i, 1));
}

// ---- the palette (the outline's Kit section)
export function KitPalette() {
  useLT();
  return (
    <div className="lv-kit lv-kits">
      <button onClick={() => L.addBox()} title="A 1 m box where you last pointed (B)">+ Box</button>
      {PALETTE.map((k) => (
        <button key={k} onClick={() => addKit(k)} title={KITS[k].about}>
          + {KITS[k].label}
        </button>
      ))}
      <button onClick={() => addLamp()} title="A lamp 2.5 m over where you last pointed">+ Lamp</button>
      <button onClick={() => addPuddle()} title="A puddle, 1 m, where you last pointed (drag it on the plan; double-click it to take it away)">+ Puddle</button>
      <span className="lv-note">Each goes where you last pointed (the plan or the view); its numbers are in the inspector.</span>
    </div>
  );
}

// ---- inspector fields
function Num({ value, onSet, label, step = 0.05 }: { value: number | undefined; onSet: (v: number, group: string) => void; label: string; step?: number }) {
  const [draft, setDraft] = useState<string | null>(null);
  const group = useRef("");
  return (
    <input
      className="lv-num"
      type="number"
      step={step}
      aria-label={label}
      title={label}
      value={draft ?? (value === undefined ? "" : fmt(value))}
      placeholder="none"
      onFocus={() => (group.current = L.newGroup("kitfield"))}
      onChange={(e) => {
        setDraft(e.target.value);
        const v = parseFloat(e.target.value);
        if (Number.isFinite(v)) onSet(r6(v), group.current);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === "Escape") (e.target as HTMLInputElement).blur();
      }}
    />
  );
}
// A list of numbers as text ("-4.55, -1.22, 7.53"), set when it reads as one.
function Nums({ value, onSet, label }: { value: number[]; onSet: (v: number[]) => void; label: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = value.map(fmt).join(", ");
  const commit = () => {
    if (draft === null) return;
    const list = draft.split(/[,\s]+/).filter(Boolean).map(Number);
    if (list.every(Number.isFinite)) onSet(list.map(r6));
    setDraft(null);
  };
  return <input className="lv-text" aria-label={label} title={`${label} (comma separated)`} value={draft ?? shown} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />;
}
function Text({ value, onSet, label }: { value: string; onSet: (v: string) => void; label: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return <input className="lv-text" aria-label={label} value={draft ?? value} onChange={(e) => setDraft(e.target.value)} onBlur={() => (draft !== null && onSet(draft), setDraft(null))} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />;
}
function FieldRow({ p, f, level }: { p: KitPiece; f: Field; level: LevelFile }) {
  const v = fieldValue(p, f.at);
  const set = (x: unknown, g?: string) => setKit(p.id, (q) => setField(q, f.at, x), g);
  let input: React.ReactNode = null;
  if (f.type === "num") input = <Num label={f.label} value={typeof v === "number" ? v : undefined} onSet={(x, g) => set(x, g)} />;
  else if (f.type === "nums") input = <Nums label={f.label} value={Array.isArray(v) ? (v as number[]) : []} onSet={(x) => set(x)} />;
  else if (f.type === "pair" || f.type === "v3") {
    const a = Array.isArray(v) ? (v as number[]) : f.type === "pair" ? [0, 0] : [0, 0, 0];
    input = (
      <div className={"lv-xyz" + (a.length === 2 ? " lv-two" : "")}>
        {a.map((x, i) => (
          <Num key={i} label={`${f.label} ${i}`} value={x} onSet={(y, g) => set(a.map((z, j) => (j === i ? y : z)), g)} />
        ))}
      </div>
    );
  } else if (f.type === "kind")
    input = (
      <select value={(v as string) ?? "wall"} onChange={(e) => set(e.target.value)} aria-label="kind">
        {KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
      </select>
    );
  else if (f.type === "axis")
    input = (
      <select value={String(v ?? 0)} onChange={(e) => set(Number(e.target.value))} aria-label={f.label}>
        <option value="0">x</option>
        <option value="2">z</option>
      </select>
    );
  else if (f.type === "ref") {
    const list = level.pieces.filter((x) => x.kit === f.refKit);
    input = (
      <select value={typeof v === "string" ? v : ""} onChange={(e) => set(e.target.value || undefined)} aria-label={f.label}>
        <option value="">{Array.isArray(v) ? "numbers" : "none"}</option>
        {list.map((x) => <option key={x.id} value={x.id}>{x.id}</option>)}
      </select>
    );
  } else if (f.type === "holes") {
    const on = new Set((Array.isArray(v) ? v : []) as string[]);
    input = (
      <div className="lv-checks">
        {level.room.openings.filter((o) => o.axis === 1).map((o) => (
          <label key={o.id} className="lv-inl">
            <input type="checkbox" checked={on.has(o.id)} onChange={(e) => set(level.room.openings.filter((x) => (x.id === o.id ? e.target.checked : on.has(x.id))).map((x) => x.id))} /> {o.id}
          </label>
        ))}
      </div>
    );
  } else if (f.type === "text") input = <Text label={f.label} value={typeof v === "string" ? v : ""} onSet={(x) => set(x)} />;
  return (
    <div className="lv-field" title={f.hint}>
      <span>{f.label}</span>
      {input}
    </div>
  );
}

function PortalAndDress({ p }: { p: KitPiece }) {
  const rule = p.refuse === undefined;
  return (
    <>
      <div className="lv-field">
        <span>portal</span>
        <div className="lv-seg">
          <button className={rule ? "lv-on" : ""} onClick={() => setKit(p.id, (q) => void delete q.refuse)} title="As the kit has it (small and special parts refuse)">kit's rule</button>
          <button className={p.refuse === false ? "lv-on" : ""} onClick={() => setKit(p.id, (q) => void (q.refuse = false))}>takes</button>
          <button className={p.refuse === true ? "lv-on" : ""} onClick={() => setKit(p.id, (q) => void (q.refuse = true))}>refuses</button>
        </div>
      </div>
      <div className="lv-field" title="Plants, moss and debris placed for this piece (off: left bare)">
        <span>dressing</span>
        <div className="lv-seg">
          <button className={p.dress !== false ? "lv-on" : ""} onClick={() => setKit(p.id, (q) => void delete q.dress)}>grown over</button>
          <button className={p.dress === false ? "lv-on" : ""} onClick={() => setKit(p.id, (q) => void (q.dress = false))}>bare</button>
        </div>
      </div>
    </>
  );
}

// Any piece's dressing (a raw box's, the side chamber's): grown over, or bare (`dress: false`).
export function DressRow({ id }: { id: string }) {
  const p = L.piece(id) as KitPiece | undefined;
  if (!p) return null;
  const set = (bare: boolean) =>
    L.edit((l) => {
      const q = l.pieces.find((x) => x.id === id) as KitPiece | undefined;
      if (q) bare ? (q.dress = false) : delete q.dress;
    });
  return (
    <div className="lv-field" title="Plants, moss and debris placed for this piece (off: left bare)">
      <span>dressing</span>
      <div className="lv-seg">
        <button className={p.dress !== false ? "lv-on" : ""} onClick={() => set(false)}>grown over</button>
        <button className={p.dress === false ? "lv-on" : ""} onClick={() => set(true)}>bare</button>
      </div>
    </div>
  );
}

function KitBody({ p }: { p: KitPiece }) {
  const kit = KITS[p.kit];
  const ch = L.changes();
  const c = ch.of.get(p.id);
  const n = L.S.level ? boxCountOf(p.id) : 0;
  return (
    <>
      <div className="lv-title"><b>{p.id}</b> <span className="lv-dim">{kit.label.toLowerCase()} · {n} box{n === 1 ? "" : "es"}</span></div>
      <p className="lv-note">{kit.about}</p>
      {kit.fields.map((f) => <FieldRow key={f.at} p={p} f={f} level={L.S.level} />)}
      {p.kit !== "prop" ? <PortalAndDress p={p} /> : (<><PropOn p={p} /><PropModel p={p} /></>)}
      {p.note && <p className="lv-why">{p.note}</p>}
      {c === "added" && <p className="lv-was lv-was-add">Added: not in the shipped level.</p>}
      {c && c !== "added" && <p className="lv-was">Changed from the shipped level (its old place dashed on the plan).</p>}
      <div className="lv-row">
        <button onClick={L.duplicate} title="⌘D">Duplicate</button>
        <button onClick={L.remove} title="Delete">Delete</button>
      </div>
    </>
  );
}
function PropOn({ p }: { p: KitPiece }) {
  const on = (p.params?.on as string | undefined) ?? "";
  return (
    <div className="lv-field" title="The piece it stands on: it moves with it">
      <span>stands on</span>
      <select value={on} onChange={(e) => setKit(p.id, (q) => void ((q.params ??= {}).on = e.target.value || undefined))} aria-label="stands on">
        <option value="">the floor</option>
        {L.S.level.pieces.filter((x) => x.kit !== "prop").map((x) => <option key={x.id} value={x.id}>{x.id}</option>)}
      </select>
    </div>
  );
}
const boxCountOf = (id: string) => CISTERN_ROOM.boxes.filter((_, i) => L.ownerOf(i) === id).length;

function SideBody({ p }: { p: SpecialPiece }) {
  const q = sideParams(p);
  const num = (k: keyof typeof SIDE_DEFAULT, label: string, step = 0.05) => (
    <div className="lv-field" key={k}>
      <span>{label}</span>
      <Num label={label} step={step} value={q[k] as number} onSet={(v, g) => setSide((x) => void (x[k] = v), g)} />
    </div>
  );
  return (
    <>
      <div className="lv-title"><b>{p.id}</b> <span className="lv-dim">special · {boxCountOf(p.id)} boxes</span></div>
      <p className="lv-note">The altar room, its own code (world.ts, sideChamber.ts): move it on the plan or with the arrows (along the floor; its arch stays in the hall's wall and its passage grows or shrinks), or set its numbers. Its look, lamps and oculus follow.</p>
      <div className="lv-field">
        <span>middle (x, z)</span>
        <div className="lv-xyz lv-two">
          {[0, 1].map((i) => <Num key={i} label={`middle ${"xz"[i]}`} value={q.centre[i]} onSet={(v, g) => setSide((x) => void ((x.centre as number[])[i] = v), g)} />)}
        </div>
      </div>
      {num("inradius", "half across")}
      {num("wallTop", "walls to")}
      {num("courses", "vault courses", 1)}
      {num("course", "course height")}
      {num("altarTop", "altar top")}
      {num("hole", "oculus half")}
      <DressRow id={p.id} />
      {p.note && <p className="lv-why">{p.note}</p>}
    </>
  );
}

function LampBody({ id }: { id: string }) {
  const l = L.S.level;
  const x: Lamp | null = id === "bounce" ? (l.room.bounce as unknown as Lamp) : lampOf(l, id);
  if (!x) return <p className="lv-note">That lamp is gone.</p>;
  const ons = [...l.room.openings.map((o) => o.id), ...l.pieces.filter((p) => p.kit !== "prop").map((p) => p.id)];
  return (
    <>
      <div className="lv-title"><b>{id === "bounce" ? "bounce" : id}</b> <span className="lv-dim">{id === "bounce" ? "the room's bounce light" : "lamp"}</span></div>
      <p className="lv-note">A warm light where the sun's patches would throw it back (drag its dot on the plan; height here). The game sets it every frame, so it shows at once.</p>
      <div className="lv-field">
        <span>at</span>
        <div className="lv-xyz">
          {[0, 1, 2].map((i) => <Num key={i} label={`at ${"xyz"[i]}`} value={x.pos[i]} onSet={(v, g) => setLamp(id, (y) => void (y.pos = y.pos.map((z, j) => (j === i ? v : z)) as V3), g)} />)}
        </div>
      </div>
      <div className="lv-field">
        <span>colour</span>
        <input type="color" value={x.colour} aria-label="colour" onChange={(e) => setLamp(id, (y) => void (y.colour = e.target.value), "lampcolour:" + id)} />
      </div>
      <div className="lv-field">
        <span>strength</span>
        <Num label="strength" step={0.5} value={x.intensity} onSet={(v, g) => setLamp(id, (y) => void (y.intensity = Math.max(0, v)), g)} />
      </div>
      {id !== "bounce" && (
        <div className="lv-field" title="What it hangs over: it moves with it (a hole's patch, a piece)">
          <span>follows</span>
          <select value={x.on ?? ""} onChange={(e) => setLamp(id, (y) => void (y.on = e.target.value || undefined))} aria-label="follows">
            <option value="">nothing</option>
            {ons.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      )}
      {x.note && <p className="lv-why">{x.note}</p>}
      {id !== "bounce" && (
        <div className="lv-row">
          <button onClick={() => removeLamp(id)}>Delete</button>
        </div>
      )}
    </>
  );
}

// The inspector's body for a picked kit piece, the side chamber or a lamp (null: ui.tsx's own).
export function kitInspectorBody(): React.ReactNode | null {
  if (LT.lamp && !L.S.sel.length) return <LampBody id={LT.lamp} />;
  const sel = L.selected();
  if (sel.length !== 1) return null;
  const p = sel[0];
  if (isKit(p)) return <KitBody p={p} />;
  if (p.kit === "special:side-chamber") return <SideBody p={p as SpecialPiece} />;
  return null;
}

// ---- on the plan
function dragOn(ev: React.PointerEvent, svg: SVGSVGElement, move: (dx: number, dz: number) => void, done?: () => void) {
  ev.preventDefault();
  ev.stopPropagation();
  const m = svg.getScreenCTM()!.inverse();
  const at = (e: { clientX: number; clientY: number }) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return [p.x, p.y];
  };
  const [x0, z0] = at(ev);
  const el = ev.currentTarget as Element;
  el.setPointerCapture(ev.pointerId);
  const onMove = (e: PointerEvent) => {
    const [x, z] = at(e);
    move(x - x0, z - z0);
  };
  const onUp = () => {
    el.removeEventListener("pointermove", onMove as EventListener);
    el.removeEventListener("pointerup", onUp);
    el.removeEventListener("pointercancel", onUp);
    done?.();
  };
  el.addEventListener("pointermove", onMove as EventListener);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);
}
// the shipped level's boxes by piece (for the dashed old place of a changed kit piece)
let shippedOwners: { boxes: ReturnType<typeof boxesOf>["boxes"]; owner: string[] } | null = null;
const shippedBoxes = () => (shippedOwners ??= boxesOf(L.SHIPPED, LEVEL_SPECIALS));

export function KitsOnPlan({ svg, span }: { svg: React.RefObject<SVGSVGElement | null>; span: number }) {
  useLT();
  const l = L.S.level;
  const ch = L.changes();
  const sel = new Set(L.S.sel);
  const H = span / 160;
  const R = span / 110;
  const one = L.S.sel.length === 1 ? L.piece(L.S.sel[0]) : undefined;
  // a picked piece: press to pick (shift adds) and drag (props, which have no boxes to press)
  const press = (id: string) => (e: React.PointerEvent) => {
    if (e.button !== 0 || !svg.current) return;
    if (e.shiftKey) L.select(id, true);
    else if (!sel.has(id)) L.select(id);
    if (!L.S.sel.includes(id)) return void e.stopPropagation();
    const from = new Map(L.selectedMovable().map((p) => [p.id, clone(p) as Piece]));
    const g = L.newGroup("plan-move");
    dragOn(e, svg.current, (dx, dz) => L.moveBy([L.snapTo(dx), 0, L.snapTo(dz)], g, from), () => L.emit());
  };
  const lampPress = (id: string) => (e: React.PointerEvent) => {
    if (e.button !== 0 || !svg.current) return;
    pickLamp(id);
    const start = clone(L.S.level);
    const o = id === "bounce" ? start.room.bounce.pos : start.room.lamps.find((x) => x.id === id)?.pos;
    if (!o) return;
    const g = L.newGroup("lamp-move");
    dragOn(e, svg.current, (dx, dz) => setLamp(id, (y) => void (y.pos = [r6(o[0] + L.snapTo(dx)), o[1], r6(o[2] + L.snapTo(dz))]), g), () => L.emit());
  };
  const holePress = (id: string) => (e: React.PointerEvent) => {
    if (e.button !== 0 || !svg.current) return;
    const start = clone(L.S.level);
    const g = L.newGroup("hole-move");
    dragOn(e, svg.current, (dx, dz) => moveHole(id, [L.snapTo(dx), L.snapTo(dz)], g, start), () => L.emit());
  };
  // handles of a picked kit piece with a box of its own (min, max on x and z)
  const handle = (p: KitPiece, sx: number, sz: number) => (e: React.PointerEvent) => {
    if (!svg.current || !p.min || !p.max) return;
    const o = clone(p);
    const g = L.newGroup("kit-size");
    dragOn(e, svg.current, (dx, dz) =>
      setKit(p.id, (q) => {
        if (sx < 0) q.min![0] = Math.min(L.snapTo(o.min![0] + dx), o.max![0] - 0.05);
        if (sx > 0) q.max![0] = Math.max(L.snapTo(o.max![0] + dx), o.min![0] + 0.05);
        if (sz < 0) q.min![2] = Math.min(L.snapTo(o.min![2] + dz), o.max![2] - 0.05);
        if (sz > 0) q.max![2] = Math.max(L.snapTo(o.max![2] + dz), o.min![2] + 0.05);
      }, g)
    , () => L.emit());
  };
  const shipped = shippedBoxes();
  const changedKits = [...ch.of].filter(([id, c]) => c !== "added" && (isKit(L.piece(id) ?? ({ kit: "box" } as Piece)) || id === "side-chamber")).map(([id]) => id);
  const props = l.pieces.filter((p) => p.kit === "prop") as KitPiece[];
  return (
    <g className="lv-kits-plan">
      {/* the shipped place of changed kit pieces, dashed */}
      {changedKits.flatMap((id) =>
        shipped.boxes.map((b, i) => (shipped.owner[i] === id && b.min.y < 10.4 ? <rect key={id + i} className="lv-ghost-moved" x={b.min.x} y={b.min.z} width={b.max.x - b.min.x} height={b.max.z - b.min.z} /> : null))
      )}
      {/* holes to the sky: drag a hole's edge to move it (the roof is cut round it again; its lamps follow) */}
      {l.room.openings.filter((o) => o.axis === 1).map((o) => (
        <rect key={"hole" + o.id} className="lv-hole-drag" x={o.u[0]} y={o.v[0]} width={o.u[1] - o.u[0]} height={o.v[1] - o.v[0]} onPointerDown={holePress(o.id)}>
          <title>{o.id}: drag its edge to move the hole (its shaft and lamps follow)</title>
        </rect>
      ))}
      {/* puddles: drag to move, double-click to take away */}
      {((l.room as Puddles).puddles ?? []).map((p, i) => (
        <circle
          key={"puddle" + i}
          className="lv-puddle"
          cx={p[0]}
          cy={p[1]}
          r={p[2] * 0.8}
          onDoubleClick={() => removePuddle(i)}
          onPointerDown={(e) => {
            if (e.button !== 0 || !svg.current) return;
            const o = [p[0], p[1]];
            const g = L.newGroup("puddle-move");
            dragOn(e, svg.current, (dx, dz) => movePuddle(i, [o[0] + L.snapTo(dx), o[1] + L.snapTo(dz)], g), () => L.emit());
          }}
        >
          <title>a puddle, {fmt(p[2])} m: drag to move it, double-click to take it away</title>
        </circle>
      ))}
      {/* props */}
      {props.map((p) => {
        const at = (p.params?.at as number[]) ?? [0, 0, 0];
        const c = ch.of.get(p.id);
        return (
          <rect key={p.id} className={"lv-prop" + (sel.has(p.id) ? " lv-sel" : "") + (c ? " lv-" + c : "")} x={at[0] - R * 0.6} y={at[2] - R * 0.6} width={R * 1.2} height={R * 1.2} transform={`rotate(45 ${at[0]} ${at[2]})`} onPointerDown={press(p.id)}>
            <title>{p.id} ({String(p.params?.file ?? "prop")})</title>
          </rect>
        );
      })}
      {/* lamps and the bounce */}
      {[...l.room.lamps.map((x) => ({ id: x.id, pos: x.pos, colour: x.colour })), { id: "bounce", pos: l.room.bounce.pos, colour: l.room.bounce.colour }].map((x) => (
        <g key={"lamp" + x.id} className={"lv-lamp" + (LT.lamp === x.id ? " lv-lamp-on" : "")} onPointerDown={lampPress(x.id)}>
          <circle cx={x.pos[0]} cy={x.pos[2]} r={R} style={{ fill: x.colour }} />
          <circle cx={x.pos[0]} cy={x.pos[2]} r={R * 1.9} className="lv-lamp-ring" />
          <title>{x.id === "bounce" ? "bounce light" : x.id} · {fmt(x.pos[1])} m up</title>
        </g>
      ))}
      {one && isKit(one) && one.min && one.max &&
        ([[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const).map(([sx, sz]) => {
          const x = sx < 0 ? one.min![0] : sx > 0 ? one.max![0] : (one.min![0] + one.max![0]) / 2;
          const z = sz < 0 ? one.min![2] : sz > 0 ? one.max![2] : (one.min![2] + one.max![2]) / 2;
          return <rect key={`${sx},${sz}`} className={"lv-handle lv-h" + (sx && sz ? "c" : sx ? "x" : "z")} x={x - H} y={z - H} width={2 * H} height={2 * H} onPointerDown={handle(one, sx, sz)} />;
        })}
    </g>
  );
}

// Handles for scripts (tests and screenshots), beside index.tsx's __levels.
Object.assign(window as unknown as Record<string, unknown>, { __levelsKits: { LT, pickLamp, addKit, setKit, setSide, setLamp, addLamp, removeLamp, moveHole, addPuddle, movePuddle, removePuddle } });
