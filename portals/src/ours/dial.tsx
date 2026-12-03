// DialKit's controls (dialkit.dev, Josh Puckett, MIT; its framework-free build) in React, for the workshop's sidebar
// (tuner.tsx). Each control is mounted once into its own host element and updated with new props on every render.
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { mountButtonGroup, mountSegmentedControl, mountSlider, mountToggle } from "dialkit/vanilla";

type Mounted<P> = { update(p: P): void; destroy(): void };
function useDial<P>(mount: (host: HTMLElement, p: P) => Mounted<P>, props: P, className?: string, style?: CSSProperties) {
  const host = useRef<HTMLDivElement>(null);
  const m = useRef<Mounted<P> | null>(null);
  const latest = useRef(props);
  latest.current = props;
  useLayoutEffect(() => {
    m.current = mount(host.current as HTMLElement, latest.current);
    return () => {
      m.current?.destroy();
      m.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    m.current?.update(props);
  });
  return <div ref={host} className={className ? `tw-dial ${className}` : "tw-dial"} style={style} />;
}

// A slider: the label and the value inside the bar, drag anywhere on it (or click the value to type one). The unit is
// drawn after the value (DialKit shows the bare number); `mark` puts a hairline at the default.
export function DialSlider(p: { label: string; value: number; min: number; max: number; step: number; unit?: string; mark?: number; changed?: boolean; onChange: (v: number) => void }) {
  const style = {
    ...(p.unit ? { "--tw-unit": JSON.stringify(p.unit) } : {}),
    ...(p.mark !== undefined ? { "--tw-mark": `${((p.mark - p.min) / (p.max - p.min)) * 100}%` } : {})
  } as CSSProperties;
  const cls = [p.changed ? "tw-changed" : "", p.mark !== undefined ? "tw-marked" : ""].filter(Boolean).join(" ") || undefined;
  return useDial(mountSlider as never, { label: p.label, value: p.value, min: p.min, max: p.max, step: p.step, unit: p.unit, onChange: p.onChange }, cls, style);
}
export function DialToggle(p: { label: string; checked: boolean; changed?: boolean; onChange: (v: boolean) => void }) {
  return useDial(mountToggle as never, { label: p.label, checked: p.checked, onChange: p.onChange }, p.changed ? "tw-changed" : undefined);
}
export function DialSegmented<T extends string>(p: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return useDial(mountSegmentedControl as never, { options: p.options, value: p.value, onChange: p.onChange }, "tw-seg");
}
export function DialButtons(p: { buttons: { label: string; onClick: () => void }[] }) {
  return useDial(mountButtonGroup as never, { buttons: p.buttons }, "tw-buttons");
}
