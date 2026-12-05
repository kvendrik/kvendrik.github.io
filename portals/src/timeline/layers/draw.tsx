// Workshop timeline: a value over time drawn on a row (the portal's open-ness, a curve's channels, faint).
import { FPS, type Curve } from "../clip";

export function CurveLine({ c, x, h }: { c: Curve | Curve[]; x: (t: number) => number; h: number }) {
  const list = Array.isArray(c) ? c : [c];
  const pts = (c: Curve) => {
    const [lo, hi] = c.range ?? [0, 1];
    const y = (v: number) => (c.range ? h - 6 - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (h - 12) : h - 8 - Math.min(1.15, v) * (h - 16));
    return c.values.slice(0, c.until ?? c.values.length).map((v, f) => `${x(f / FPS).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  };
  return (
    <svg className="tr-curve" width="100%" height={h} aria-hidden="true">
      {list.map((c, i) => <polyline key={i} points={pts(c)} fill="none" stroke={c.color ?? "rgba(255,255,255,0.55)"} strokeOpacity={c.faint ? 0.5 : 1} strokeWidth={c.faint ? 1 : 1.25} />)}
    </svg>
  );
}
