// Studio data (DATA.md): the schema of a data file, written in TypeScript next to the code that reads the file. One field
// per value: its type, unit, range, default, label and help. The Workshop's panels are made from it (panel.tsx), the
// check validates every file against it (validate below; tools/check.mjs, test/data.ts), and change lists name its paths.
// Pure: no React, no DOM, no game (the Node tools import it).

// How a number is shown on a panel: `scale` from the stored unit to the shown one (100: a factor shown as a percentage,
// 1000: seconds as ms), `unit` the shown one. `step` is in the stored unit.
export type NumberField = {
  type: "number";
  label?: string;
  help?: string;
  unit?: string; // the stored unit: "s", "m", "rad", "×" …
  min?: number;
  max?: number;
  step?: number;
  default?: number; // the value when the file leaves it out (an optional field without one stays out)
  integer?: boolean;
  show?: { scale?: number; unit?: string }; // on a panel
  optional?: boolean; // may be absent (the game falls back to something else)
};
export type BooleanField = { type: "boolean"; label?: string; help?: string; default?: boolean; optional?: boolean };
export type StringField = { type: "string"; label?: string; help?: string; default?: string; optional?: boolean };
export type EnumField = { type: "enum"; label?: string; help?: string; options: { value: string; label: string; help?: string }[]; default?: string; optional?: boolean };
// A group of named fields (a gait, one of the opening's lines); `open`: other keys are allowed too (and kept as they are).
export type ObjectField = { type: "object"; label?: string; help?: string; fields: Record<string, Field>; open?: boolean; optional?: boolean };
// A list of items of one kind (the opening's look keys, a sound's samples).
export type ListField = { type: "list"; label?: string; help?: string; of: Field; minItems?: number; maxItems?: number; optional?: boolean };
// Any JSON (a pose key, a camera track): kept and compared as it is, checked only for being JSON.
export type JsonField = { type: "json"; label?: string; help?: string; optional?: boolean };
export type Field = NumberField | BooleanField | StringField | EnumField | ObjectField | ListField | JsonField;
export type Schema = Record<string, Field>;

// ---- checking a value against its field (the check, the apply tool, the pages before they write a file)
export function validate(schema: Schema, data: unknown, where = ""): string[] {
  return check({ type: "object", fields: schema }, data, where);
}
function check(f: Field, v: unknown, at: string): string[] {
  const here = at || "(the data)";
  switch (f.type) {
    case "number": {
      if (typeof v !== "number" || !isFinite(v)) return [`${here}: a number, not ${JSON.stringify(v)}`];
      const out: string[] = [];
      if (f.min !== undefined && v < f.min) out.push(`${here}: ${v} is under its minimum ${f.min}`);
      if (f.max !== undefined && v > f.max) out.push(`${here}: ${v} is over its maximum ${f.max}`);
      if (f.integer && !Number.isInteger(v)) out.push(`${here}: a whole number, not ${v}`);
      return out;
    }
    case "boolean":
      return typeof v === "boolean" ? [] : [`${here}: true or false, not ${JSON.stringify(v)}`];
    case "string":
      return typeof v === "string" ? [] : [`${here}: text, not ${JSON.stringify(v)}`];
    case "enum":
      return f.options.some((o) => o.value === v) ? [] : [`${here}: one of ${f.options.map((o) => o.value).join(", ")}, not ${JSON.stringify(v)}`];
    case "json":
      return v === undefined ? [`${here}: missing`] : [];
    case "list": {
      if (!Array.isArray(v)) return [`${here}: a list, not ${JSON.stringify(v)?.slice(0, 40)}`];
      const out: string[] = [];
      if (f.minItems !== undefined && v.length < f.minItems) out.push(`${here}: at least ${f.minItems} items, has ${v.length}`);
      if (f.maxItems !== undefined && v.length > f.maxItems) out.push(`${here}: at most ${f.maxItems} items, has ${v.length}`);
      v.forEach((x, i) => out.push(...check(f.of, x, join(at, i))));
      return out;
    }
    case "object": {
      if (!v || typeof v !== "object" || Array.isArray(v)) return [`${here}: a group of fields, not ${JSON.stringify(v)?.slice(0, 40)}`];
      const o = v as Record<string, unknown>, out: string[] = [];
      for (const [k, sub] of Object.entries(f.fields)) {
        if (o[k] === undefined) {
          if (!sub.optional && !("default" in sub && sub.default !== undefined)) out.push(`${join(at, k)}: missing`);
          continue;
        }
        out.push(...check(sub, o[k], join(at, k)));
      }
      if (!f.open) for (const k of Object.keys(o)) if (!(k in f.fields)) out.push(`${join(at, k)}: not in the schema`);
      return out;
    }
  }
}
export const join = (at: string, k: string | number) => (at ? `${at}.${k}` : String(k));

// The field at a path ("walk.v", "keys.2.t", "pickup.action.R.3"), or null past the schema (inside a json field: that field).
export function fieldAt(schema: Schema, path: string): Field | null {
  let f: Field = { type: "object", fields: schema };
  for (const s of path.split(".")) {
    if (f.type === "json") return f;
    if (f.type === "object") {
      const n: Field | undefined = f.fields[s];
      if (!n) return f.open ? { type: "json" } : null;
      f = n;
    } else if (f.type === "list") {
      if (!/^\d+$/.test(s)) return null;
      f = f.of;
    } else return null;
  }
  return f;
}

// The data with the schema's defaults put in where the file leaves a field out (a field added to the schema works before
// the file has it).
export function withDefaults(schema: Schema, data: Record<string, unknown>): Record<string, unknown> {
  const fill = (fields: Schema, o: Record<string, unknown>) => {
    for (const [k, f] of Object.entries(fields)) {
      if (o[k] === undefined && "default" in f && f.default !== undefined) o[k] = f.default;
      if (f.type === "object" && o[k] && typeof o[k] === "object") fill(f.fields, o[k] as Record<string, unknown>);
    }
    return o;
  };
  return fill(schema, data);
}
