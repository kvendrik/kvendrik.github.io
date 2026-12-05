// Keyed curves, for anything the game animates along a few numbers over time (the opening's look: yaw and pitch). One
// evaluator, shared: the game plays a curve with it every frame, and the workshop's Animations page draws and edits the
// same keys with it, so what you shape there is exactly what plays.
//
// A key is a time `t` (seconds), a value per channel (`key[channel]`), and how the curve passes through it:
//   smooth (default) Catmull-Rom through its neighbours (times `tension`)
//   rest             no speed through it: it eases in and out (also `rest: true`, as older tables have it)
//   in               eases into it (no speed arriving), smooth leaving
//   out              smooth arriving, eases out of it (no speed leaving)
//   linear           straight to and from its neighbours
//   tangent          its own slope per channel, `tan[channel]` in units a second (a quick glance or a slow drift)
// The first and the last key are always at rest. Between keys: a cubic Hermite on the two keys' tangents.
export type Ease = "smooth" | "rest" | "in" | "out" | "linear" | "tangent";
export type CurveKey = { t: number; rest?: boolean; ease?: Ease; tan?: Record<string, number> } & Record<string, unknown>;
export const EASES: Ease[] = ["smooth", "rest", "in", "out", "linear", "tangent"];

const val = (k: CurveKey, ch: string) => k[ch] as number;

function hermite(p0: number, p1: number, m0: number, m1: number, u: number) {
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1;
}

// Key j's tangent on one side ("in": the segment arriving at it, "out": the one leaving it), for a segment `span` seconds
// long (1: in units a second).
export function tangent(keys: CurveKey[], j: number, ch: string, side: "in" | "out", span: number, tension = 0.8) {
  const k = keys[j];
  if (j <= 0 || j >= keys.length - 1 || k.rest || k.ease === "rest") return 0;
  switch (k.ease) {
    case "in":
      if (side === "in") return 0;
      break;
    case "out":
      if (side === "out") return 0;
      break;
    case "linear": {
      const o = side === "in" ? keys[j - 1] : keys[j + 1];
      return ((val(k, ch) - val(o, ch)) / (k.t - o.t)) * span;
    }
    case "tangent":
      return (k.tan?.[ch] ?? 0) * span;
  }
  return ((val(keys[j + 1], ch) - val(keys[j - 1], ch)) / (keys[j + 1].t - keys[j - 1].t)) * span * tension;
}

// The channels' values at time t (held at the first key before it and at the last after it).
export function evalCurve(keys: CurveKey[], channels: string[], t: number, tension = 0.8): number[] {
  const n = keys.length;
  if (t >= keys[n - 1].t) return channels.map((ch) => val(keys[n - 1], ch));
  let i = 0;
  while (i < n - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1];
  const span = b.t - a.t;
  const u = Math.max(0, Math.min(1, (t - a.t) / span));
  return channels.map((ch) => hermite(val(a, ch), val(b, ch), tangent(keys, i, ch, "out", span, tension), tangent(keys, i + 1, ch, "in", span, tension), u));
}

// An angle channel, so the path never swings the long way round: each key's value moved by whole turns to within half
// a turn of the one before (in place).
export function unwrapAngles(keys: CurveKey[], ch: string) {
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  for (let i = 1; i < keys.length; i++) (keys[i] as Record<string, unknown>)[ch] = val(keys[i - 1], ch) + wrap(val(keys[i], ch) - val(keys[i - 1], ch));
  return keys;
}
