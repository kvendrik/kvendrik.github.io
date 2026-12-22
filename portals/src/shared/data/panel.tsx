// Studio data (DATA.md): panels made from a table's schema. Each field becomes the Workshop's own control for its type
// (ours/dial.tsx, DialKit's): a number a slider (its label, range, step and unit from the schema, shown through
// `show.scale`/`show.unit`, the hairline at what the file holds), true/false a toggle, a choice a segmented control
// under its label, a group its fields in order. A field added to the schema is a control on the page; nothing else to
// write. Edits go through the studio's override layer (studio.ts): into the game, kept, sent to the other open pages.
import { useSyncExternalStore, type ReactNode } from "react";
import { DialSegmented, DialSlider, DialToggle } from "../../ours/dial";
import { fieldAt, join, type Field } from "./schema";
import { getAt, tableById } from "./table";
import { studio } from "./studio";

export const useStudio = () => useSyncExternalStore(studio.subscribe, studio.version);
const r6 = (v: number) => Math.round(v * 1e6) / 1e6;

// One field of a table, by path ("master", "layers.drone"); `label` instead of the schema's.
export function DataControl({ table, path, label }: { table: string; path: string; label?: string }): ReactNode {
  useStudio();
  const t = tableById(table);
  const f = t && fieldAt(t.schema, path);
  if (!t || !f) return null;
  return control(table, path, f, label);
}
function control(table: string, path: string, f: Field, label?: string): ReactNode {
  const now = getAt(tableById(table)!.live, path), base = studio.baseAt(table, path);
  const name = label ?? f.label ?? path.split(".").pop()!;
  const changed = JSON.stringify(now) !== JSON.stringify(base);
  switch (f.type) {
    case "number": {
      const k = f.show?.scale ?? 1;
      const min = f.min ?? 0, max = f.max ?? Math.max(1, (base as number) * 2);
      return (
        <DialSlider
          key={path}
          label={name}
          value={r6((now as number) * k)}
          min={r6(min * k)}
          max={r6(max * k)}
          step={r6((f.step ?? (max - min) / 100) * k)}
          unit={f.show?.unit ?? f.unit}
          mark={typeof base === "number" ? r6(base * k) : undefined}
          changed={changed}
          onChange={(v) => studio.set(table, path, r6(v / k))}
        />
      );
    }
    case "boolean":
      return <DialToggle key={path} label={name} checked={!!now} changed={changed} onChange={(v) => studio.set(table, path, v)} />;
    case "enum":
      return (
        <div className="tw-row" key={path}>
          <div className="tw-label">{name}</div>
          <DialSegmented options={f.options.map((o) => ({ value: o.value, label: o.label }))} value={String(now)} onChange={(v) => studio.set(table, path, v)} />
        </div>
      );
    case "object":
      return Object.entries(f.fields).map(([k, sub]) => control(table, join(path, k), sub));
    case "string":
      // (Studio M5) a colour (#rrggbb: a style's light) is a colour well; other text isn't on a panel
      if (typeof now !== "string" || !/^#[0-9a-fA-F]{6}$/.test(now)) return null;
      return (
        <div className="tw-row tw-colour-row" key={path}>
          <div className="tw-label">{name}{changed ? " •" : ""}</div>
          <input type="color" className="tw-colour" aria-label={name} value={now} onChange={(e) => studio.set(table, path, e.target.value)} title={typeof base === "string" ? `The file: ${base}` : undefined} />
        </div>
      );
    default:
      return null; // lists and free JSON: not on a panel (the Animations page edits those)
  }
}
// Every field of a table (or of one group in it), in the schema's order.
export function DataControls({ table, path = "", skip = [] }: { table: string; path?: string; skip?: string[] }): ReactNode {
  useStudio();
  const t = tableById(table);
  if (!t) return null;
  const fields = path ? (fieldAt(t.schema, path) as Field | null) : ({ type: "object", fields: t.schema } as Field);
  if (!fields || fields.type !== "object") return null;
  return Object.entries(fields.fields)
    .filter(([k]) => !skip.includes(join(path, k)))
    .map(([k, sub]) => control(table, join(path, k), sub));
}
// How many of a table's values differ from its file (a section's "N changed").
export function changedIn(table: string, path = "") {
  return studio.pending().filter((d) => d.table === table && (!path || d.path === path || d.path.startsWith(path + "."))).length;
}
