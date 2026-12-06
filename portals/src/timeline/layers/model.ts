// Workshop timeline: the layer kinds, as data. For each kind: its edit's shape, where it sits on the ruler, its row's
// height, its summary beside the name and the inspector fields it brings. And, from a clip's layers and their bindings
// alone: its defaults, what an edit writes into the game, what changed and the Copy edits lines. No React, no engine (the
// rows are layers/*.tsx).
import { EASES, evalCurve, unwrapAngles, type CurveKey } from "../../ours/curve";
import { eq, FPS, sameLayer, type Binding, type Clip, type ClipCtx, type ClipEdit, type CurveLayer, type Field, type LayerDef, type LayerEdit, type Span, type Target } from "../clip";
import { changeWord, copyLines, same } from "../targets";

export const editable = (d: LayerDef) => !d.readOnly && d.kind !== "ticks" && !(d.kind === "span" && d.derive);

export function rowHeight(d: LayerDef) {
  if (!editable(d)) return d.kind === "ticks" ? 20 : d.kind === "span" && d.graph ? 40 : 24;
  switch (d.kind) {
    case "marker": return 26;
    case "audio": return 32;
    case "span": return d.ease || d.curve ? 40 : 32;
    default: return 40;
  }
}

const skeleton = (d: LayerDef): LayerEdit => {
  switch (d.kind) {
    case "keys": return { delay: 0, dur: 1, keys: [] };
    case "curve": return { delay: 0, dur: 1, keys: [], kv: [] };
    case "audio": return { delay: 0, dur: d.length, vals: { gain: 1 } };
    case "marker": return { delay: 0, dur: 0 };
    default: return { delay: 0, dur: 1 };
  }
};
const normalize = (d: LayerDef, l: LayerEdit) => {
  if ((d.kind === "keys" || d.kind === "curve") && l.keys?.length) l.dur = l.keys[l.keys.length - 1];
  if (d.kind === "audio") l.dur = d.length;
};

// ---- key names
export function keyName(d: LayerDef, i: number, n: number) {
  if (d.kind === "keys") return d.keyNames.length === n ? d.keyNames[i] : i === n - 1 ? "End" : `Key ${i + 1}`;
  if (d.kind === "curve") return d.end && i === n - 1 ? d.end.label : d.keyNames ? d.keyNames(i, n) : `Key ${i + 1}`;
  return `Key ${i + 1}`;
}

// ---- where each layer sits
const msW = (s: number) => `${Math.round(s * 1000)} ms`;
export function spanOf(d: LayerDef, e: ClipEdit, ctx: ClipCtx): Span {
  if (d.kind === "ticks") {
    const t = d.from(e), names = d.labels?.(e);
    return { start: t[0] ?? 0, end: Math.max(t[t.length - 1] ?? 0, (t[0] ?? 0) + 0.05), marks: t.map((x, i) => ({ t: x, label: names?.[i] ?? `${d.label} ${i + 1}` })) };
  }
  if (d.kind === "span" && d.derive) return d.derive(e, ctx);
  const l = e[d.id];
  switch (d.kind) {
    case "span": return { start: l.delay, end: Math.max(l.delay + l.dur, d.end?.(l, e) ?? 0), marks: d.marks?.(l, e) ?? [] };
    case "keys":
    case "curve": {
      const k = l.keys!;
      return { start: l.delay, end: l.delay + l.dur, marks: k.map((t, i) => ({ t: l.delay + t, label: keyName(d, i, k.length) })) };
    }
    case "audio": {
      const duck = d.duck ?? 0;
      return { start: l.delay, end: l.delay + Math.max(d.length, duck), marks: [{ t: l.delay, label: duck ? `${d.name} · the mix ducks` : d.name }, ...(duck ? [{ t: l.delay + duck, label: "The duck ends" }] : [])] };
    }
    case "marker": return { start: l.delay, end: l.delay, marks: [{ t: l.delay, label: d.label }] };
  }
}
export const spansOf = (c: Clip, e: ClipEdit, ctx: ClipCtx) => Object.fromEntries(c.layers.map((d) => [d.id, spanOf(d, e, ctx)])) as Record<string, Span>;
// Everything the clip's layers reach, plus a beat: the ruler's length (at least a second).
export function rangeOf(c: Clip, e: ClipEdit, ctx: ClipCtx) {
  const end = Math.max(...Object.values(spansOf(c, e, ctx)).map((s) => s.end));
  return Math.max(1, Math.ceil((end + 0.1) * 10) / 10);
}

// ---- the summary beside a layer's name
export function summary(d: LayerDef, l: LayerEdit | undefined) {
  if (!editable(d) || !l) return "read-only";
  switch (d.kind) {
    case "curve": return `${l.keys!.length} keys · ${msW(l.dur)}`;
    case "audio": return `${msW(l.delay)} · gain ${l.vals!.gain.toFixed(2)}`;
    case "marker": return msW(l.delay);
    default: return `${msW(l.delay)} · ${msW(l.dur)}`;
  }
}

// ---- the inspector fields each kind brings (then the layer's own); `key` the selected key, if any
const time = (label: string, path: string, max = 20): Field => ({ kind: "number", label, path, unit: "ms", min: 0, max: max * 1000, step: 1000 / FPS, scale: 1000 });
export const EASE_OPTIONS = EASES.map((x, i) => ({ value: i, label: { smooth: "Smooth", rest: "Rest (ease in and out)", in: "Ease in", out: "Ease out", linear: "Linear", tangent: "Own tangents" }[x] }));
export function fieldsOf(d: LayerDef, l: LayerEdit | undefined, key: number | null, ruler: number): Field[] {
  if (!editable(d) || !l) return d.fields ?? [];
  const k = key !== null && l.keys && key < l.keys.length ? key : null;
  let own: Field[] = [];
  switch (d.kind) {
    case "span":
      own = [time("Start", "delay", ruler), time("Length", "dur", ruler)];
      if (d.ease) own.push(time("Ease in", "vals." + d.ease.in, 4), time("Ease out", "vals." + d.ease.out, 4));
      break;
    case "keys":
      own = [time("Start", "delay", ruler), time("Length", "dur", ruler)];
      if (k !== null && k > 0) own.push(time(keyName(d, k, l.keys!.length), "key.t", ruler));
      break;
    case "audio":
      own = [time("Start", "delay", ruler), { kind: "number", label: "Gain", path: "vals.gain", min: 0, max: 1.5, step: 0.01 }];
      break;
    case "marker":
      own = [time("At", "delay", ruler)];
      break;
    case "curve": {
      if (k === null) break;
      const n = l.keys!.length, end = !!d.end && k === n - 1;
      own = [time("Time", "key.t", ruler)];
      if (!end) {
        for (const c of d.channels) own.push(c.angle ? { kind: "angle", label: c.name, path: "key." + c.id, min: -180, max: 180, step: 0.5, words: c.words } : { kind: "number", label: c.name, path: "key." + c.id, unit: c.unit, min: -10, max: 10, step: 0.01 });
        if (k > 0) {
          own.push({ kind: "select", label: "Through it", path: "key.ease", options: EASE_OPTIONS });
          if (l.kv![k].ease === EASES.indexOf("tangent"))
            for (const c of d.channels) own.push(c.angle ? { kind: "angle", label: c.name + " slope", path: "key.tan_" + c.id, min: -120, max: 120, step: 0.5 } : { kind: "number", label: c.name + " slope", path: "key.tan_" + c.id, min: -10, max: 10, step: 0.01 });
        }
      }
      break;
    }
  }
  // the layer's own: those of a key only with one picked (and a view's not for a key the game works out)
  const n = l.keys?.length ?? 0, endKey = d.kind === "curve" && !!d.end && k === n - 1;
  return [...own, ...(d.fields ?? []).filter((f) => (f.kind === "view" ? k !== null && !endKey : !("path" in f && f.path.startsWith("key.")) || k !== null))];
}

// ---- curve keys: the edit's (times and kv rows) to the game's (ours/curve.ts) and back
const easeCode = (k: CurveKey) => (k.rest ? EASES.indexOf("rest") : EASES.indexOf(k.ease ?? "smooth"));
export function toCurveKeys(d: CurveLayer, l: LayerEdit, withEnd = false): CurveKey[] {
  const n = l.keys!.length - (d.end && !withEnd ? 1 : 0);
  const out: CurveKey[] = [];
  for (let i = 0; i < n; i++) {
    const r = l.kv![i], ease = EASES[r.ease ?? 0] ?? "smooth";
    const k: CurveKey = { t: l.delay + l.keys![i] };
    for (const c of d.channels) k[c.id] = r[c.id];
    if (ease === "rest") k.rest = true;
    else if (ease !== "smooth") k.ease = ease;
    if (ease === "tangent") k.tan = Object.fromEntries(d.channels.map((c) => [c.id, r["tan_" + c.id] ?? 0]));
    out.push(k);
  }
  return out;
}
// The keys as the game plays them (the last worked out, if the game does; angles unwrapped), and the channels' values
// at time t: the game's own evaluator (ours/curve.ts).
export function curveKeysFor(d: CurveLayer, e: ClipEdit, ctx: ClipCtx): CurveKey[] {
  const keys = toCurveKeys(d, e[d.id], true);
  if (d.end) {
    const v = d.end.value(e, ctx), k = keys[keys.length - 1];
    d.channels.forEach((c, i) => { k[c.id] = v[i]; });
    k.rest = true;
    delete k.ease;
  }
  for (const c of d.channels) if (c.angle) unwrapAngles(keys, c.id);
  return keys;
}
export const curveAt = (d: CurveLayer, keys: CurveKey[], t: number) => evalCurve(keys, d.channels.map((c) => c.id), t, d.tension ?? 0.8);

// A curve's keys bound to a target holding them as the game does (a list of CurveKey); `end`: a target for the time
// of the last key, which the game works out itself (where the portal is).
export function bindCurve(d: { channels: { id: string }[] }, keysTarget: Target<CurveKey[]>, endTarget?: Target<number>): Binding[] {
  const row = (k: CurveKey) => {
    const r: Record<string, number> = { ease: easeCode(k) };
    for (const c of d.channels) {
      r[c.id] = k[c.id] as number;
      r["tan_" + c.id] = k.tan?.[c.id] ?? 0;
    }
    return r;
  };
  const out: Binding[] = [{
    target: keysTarget,
    read: (l) => toCurveKeys({ ...(d as CurveLayer), end: endTarget ? ({} as CurveLayer["end"]) : undefined }, l),
    write: (l, keys: CurveKey[]) => { l.keys = keys.map((k) => k.t - l.delay); l.kv = keys.map(row); }
  }];
  if (endTarget)
    out.push({
      target: endTarget,
      read: (l) => l.delay + l.keys![l.keys!.length - 1],
      write: (l, t: number) => {
        l.keys!.push(t - l.delay);
        l.kv!.push({ ease: EASES.indexOf("rest"), ...Object.fromEntries(d.channels.flatMap((c) => [[c.id, 0], ["tan_" + c.id, 0]])) });
      }
    });
  return out;
}

// ---- a clip's defaults, its edits into the game, what changed, Copy edits: all from its bindings
const originals = new WeakMap<Binding, unknown>();
export function defaultsOf(c: Clip): ClipEdit {
  c.setup?.();
  const e: ClipEdit = {};
  for (const d of c.layers) {
    if (!editable(d)) continue;
    const l = skeleton(d);
    for (const b of d.bind ?? []) {
      const v = b.target.get();
      originals.set(b, v);
      b.write(l, v);
    }
    normalize(d, l);
    e[d.id] = l;
  }
  return e;
}
// An untouched layer writes back exactly the game's own values (not ones worked out again from the edit: a speed from a
// length is off in the last digit), so the game plays as it does without the timeline.
export function applyOf(c: Clip, e: ClipEdit, base: ClipEdit, ctx: ClipCtx) {
  c.setup?.();
  for (const d of c.layers) {
    const l = e[d.id];
    if (!l || !d.bind) continue;
    const untouched = sameLayer(l, base[d.id]);
    for (const b of d.bind) b.target.set(untouched && originals.has(b) ? originals.get(b) : b.read(l, e));
  }
  c.apply?.(e, ctx);
}
export type Change = { target: Target<any>; value: unknown; was: unknown };
export function changesOf(c: Clip, e: ClipEdit, base: ClipEdit): Change[] {
  const out: Change[] = [];
  for (const d of c.layers) {
    const l = e[d.id], b0 = base[d.id];
    if (!l || !b0 || !d.bind || sameLayer(l, b0)) continue;
    for (const b of d.bind) {
      const value = b.read(l, e), was = b.read(b0, base);
      if (!same(b.target, value, was)) out.push({ target: b.target, value, was });
    }
  }
  return out;
}
export const changeWords = (ch: Change[]) => ch.map((x) => changeWord(x.target, x.value));
export const copyOf = (ch: Change[]) => ch.flatMap((x) => copyLines(x.target, x.value, x.was));

// Where an edit from `a` to `b` first changes anything (seconds): the frames before it can be kept. Only for a clip whose
// game reads its targets as it plays (`readsLive`; one that reads them at the trigger plays again from there). Each
// changed layer from its start (a curve key: from two keys before it, which its tangents reach; a val the trigger reads:
// from the trigger).
export function changedFrom(c: Clip, a: ClipEdit, b: ClipEdit, ctx: ClipCtx) {
  if (!c.readsLive) return 0;
  let t = Infinity;
  for (const d of c.layers) {
    const x = a[d.id], y = b[d.id];
    if (!x || !y || sameLayer(x, y)) continue;
    if ((d.triggerVals ?? []).some((v) => !eq(x.vals?.[v] ?? 0, y.vals?.[v] ?? 0))) return 0; // (a curve's too: the opening's start)
    if (d.kind === "curve") {
      const kx = x.keys!, ky = y.keys!;
      if (kx.length !== ky.length || !eq(x.delay, y.delay)) return 0;
      for (let i = 0; i < kx.length; i++)
        if (!eq(kx[i], ky[i]) || JSON.stringify(x.kv![i]) !== JSON.stringify(y.kv![i])) t = Math.min(t, x.delay + Math.min(kx[Math.max(0, i - 2)], ky[Math.max(0, i - 2)]));
      continue;
    }
    const sx = spanOf(d, a, ctx).start, sy = spanOf(d, b, ctx).start;
    t = Math.min(t, sx, sy);
  }
  return t === Infinity ? 1e6 : Math.max(0, t - 2 / FPS);
}
