// Apply a data change list (DATA.md "Change lists": what a workshop page's Save makes where it can't write the files
// itself) to the data files, through the one writer (src/shared/data/table.ts dataText), so the result diffs cleanly.
// It refuses, writing nothing, when any change conflicts (its `from` is not what the file holds), names a table there is
// no file for, or leaves a file that doesn't pass its schema. It prints a summary, one line a change.
//   Build: npx esbuild tools/applyData.ts --bundle --platform=node --format=cjs --outfile=tools/applyData.cjs
//   Run:   node tools/applyData.cjs <changes.json | pasted.txt> [--write] [--root <folder holding data/>] [--only c1,c3] [--skip c2]
//          node tools/applyData.cjs --check              every data file against its schema, version and rev (exit 1 if not)
//          node tools/applyData.cjs --rehash [--write]   after a hand edit: each file rewritten by the writer, its rev worked out
// The root defaults to the first folder above this tool (or the current one) that holds data/mix.json: port/ in the
// working copy, portals/ in the repository. Without --write it only checks and prints (a dry run). The changes file may
// be the pasted text with words round the JSON. Exit code: 0 applied (or would apply), 1 refused, 2 bad input.
import * as fs from "fs";
import * as path from "path";
import { ALL_TABLES } from "../src/shared/data/registry";
import { dataRev, dataText, fileProblem, type DataFile, type Table } from "../src/shared/data/table";
import { applyToFile, describe, readList, type DataChange } from "../src/shared/data/changes";
import { validate } from "../src/shared/data/schema";

const args = process.argv.slice(2);
const flag = (k: string) => {
  const i = args.indexOf(k);
  if (i < 0) return undefined;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const has = (k: string) => {
  const i = args.indexOf(k);
  if (i >= 0) args.splice(i, 1);
  return i >= 0;
};
const write = has("--write"), checkOnly = has("--check"), rehash = has("--rehash");
const only = flag("--only")?.split(","), skip = new Set(flag("--skip")?.split(",") ?? []);
const rootArg = flag("--root");

function findRoot(): string | null {
  if (rootArg) return path.resolve(rootArg);
  for (const start of [__dirname, process.cwd()]) {
    let d = start;
    for (let i = 0; i < 6; i++) {
      for (const sub of ["", "port", "portals"]) if (fs.existsSync(path.join(d, sub, "data", "mix.json"))) return path.join(d, sub);
      d = path.dirname(d);
    }
  }
  return null;
}
const ROOT = findRoot();
if (!ROOT) {
  console.error("No data folder found (a folder holding data/mix.json): give one with --root");
  process.exit(2);
}
const rel = (f: string) => path.relative(process.cwd(), f) || f;
const fileOf = (t: Table) => path.join(ROOT, t.file);
const readFile = (t: Table): DataFile | string => {
  const f = fileOf(t);
  if (!fs.existsSync(f)) return `${rel(f)}: missing`;
  try {
    const x = JSON.parse(fs.readFileSync(f, "utf8"));
    return fileProblem(x) ?? (x as DataFile);
  } catch (e) {
    return `${rel(f)}: not JSON (${(e as Error).message})`;
  }
};
const textOf = (t: Table, f: DataFile, data = f.data) => dataText({ format: "portals-data", table: t.id, version: f.version, note: f.note, data, notes: f.notes });

// ---- --check: every file passes its schema (types, ranges, its table and version), and its rev is its data's
if (checkOnly) {
  let bad = 0;
  for (const t of ALL_TABLES) {
    const f = readFile(t);
    const problems: string[] = [];
    if (typeof f === "string") problems.push(f);
    else {
      if (f.table !== t.id) problems.push(`it is for "${f.table}"`);
      if (f.version !== t.version) problems.push(`version ${f.version}, the code reads ${t.version}`);
      problems.push(...validate(t.schema, f.data));
      if (f.rev !== dataRev(f.data)) problems.push(`its rev ${f.rev} is not its data's (${dataRev(f.data)}): --rehash`);
      if (textOf(t, f) !== fs.readFileSync(fileOf(t), "utf8")) problems.push("not as the writer writes it (--rehash rewrites it, values unchanged)");
    }
    bad += problems.length ? 1 : 0;
    console.log(`${problems.length ? "FAIL" : "ok  "}  ${t.file}${problems.length ? ": " + problems.join("; ") : ` (rev ${(f as DataFile).rev})`}`);
  }
  console.log(bad ? `\n${bad} data file${bad === 1 ? "" : "s"} failed` : `\nall ${ALL_TABLES.length} data files pass their schema`);
  process.exit(bad ? 1 : 0);
}

// ---- --rehash: each file as the writer writes it, its rev worked out (values untouched)
if (rehash) {
  let n = 0;
  for (const t of ALL_TABLES) {
    const f = readFile(t);
    if (typeof f === "string") {
      console.log(`skip  ${f}`);
      continue;
    }
    const next = textOf(t, f);
    if (next === fs.readFileSync(fileOf(t), "utf8")) continue;
    n++;
    console.log(`${write ? "wrote" : "would write"}  ${t.file}: rev ${f.rev} → ${dataRev(f.data)}`);
    if (write) fs.writeFileSync(fileOf(t), next);
  }
  console.log(n ? (write ? `${n} rewritten` : `${n} to rewrite (--write)`) : "every file is as the writer writes it");
  process.exit(0);
}

// ---- a change list
const [listFile] = args;
if (!listFile) {
  console.error("usage: node tools/applyData.cjs <changes.json> [--write] [--root <dir>] [--only c1,c2] [--skip c3] | --check | --rehash [--write]");
  process.exit(2);
}
const list = readList(fs.readFileSync(listFile, "utf8"));
if (typeof list === "string") {
  console.error(`${listFile}: ${list}`);
  process.exit(2);
}
const wanted = (ch: DataChange) => (!only || only.includes(ch.id)) && !skip.has(ch.id);
console.log(`${list.title ? `"${list.title}"` : "Data change list"}${list.by ? ` from ${list.by}` : ""}: ${list.changes.length} change${list.changes.length === 1 ? "" : "s"} (root ${rel(ROOT)})`);
let conflicts = 0, applied = 0, already = 0, left = 0, refused = 0;
const writes: [string, string][] = [];
for (const id of [...new Set(list.changes.map((c) => c.table))]) {
  const t = ALL_TABLES.find((x) => x.id === id);
  const mine = list.changes.filter((c) => c.table === id);
  if (!t) {
    console.log(`  ✗  no table "${id}" (${mine.length} change${mine.length === 1 ? "" : "s"})`);
    refused++;
    continue;
  }
  const f = readFile(t);
  if (typeof f === "string") {
    console.log(`  ✗  ${f}`);
    refused++;
    continue;
  }
  console.log(`  ${t.file} (rev ${f.rev}${list.base[id] && list.base[id] !== f.rev ? `; the list was made against ${list.base[id]}: each change is checked against what it expects` : ""})`);
  for (const ch of mine.filter((c) => !wanted(c))) {
    left++;
    console.log(`    -  ${ch.id}  ${describe(ch)}  (left out)`);
  }
  const r = applyToFile(t, f, mine.filter(wanted));
  for (const o of r.outcomes) {
    const ch = o.change;
    if (o.state === "conflict") conflicts++;
    else if (o.state === "already") already++;
    else applied++;
    console.log(`    ${o.state === "applied" ? "✓" : o.state === "already" ? "=" : "✗"}  ${ch.id}  ${describe(ch)}${o.state === "already" ? "  (already so)" : o.state === "conflict" ? `  CONFLICT: the file has ${JSON.stringify(o.now)}` : ""}`);
    if (ch.why) console.log(`          ${ch.why}`);
  }
  if (r.problems.length) {
    refused++;
    console.log(`    ✗  the result doesn't pass the schema: ${r.problems.slice(0, 3).join("; ")}`);
    continue;
  }
  if (r.outcomes.some((o) => o.state === "applied")) {
    writes.push([fileOf(t), textOf(t, f, r.file.data)]);
    console.log(`    rev ${f.rev} → ${r.file.rev}`);
  }
}
if (conflicts || refused) {
  console.log(`\nREFUSED: ${conflicts} conflict${conflicts === 1 ? "" : "s"}${refused ? `, ${refused} table${refused === 1 ? "" : "s"} refused` : ""}; nothing written. Ask for a list made against the files as they are now (or leave those out with --skip).`);
  process.exit(1);
}
console.log(`\n${applied} applied, ${already} already so${left ? `, ${left} left out` : ""}.`);
if (write) {
  for (const [f, text] of writes) {
    fs.writeFileSync(f, text);
    console.log(`Wrote ${rel(f)}`);
  }
  if (writes.length) console.log("Next: build the pages that read them (all five), test/data.ts, test/clips.ts (a clip's frames change on purpose: --write, and say so), routes, regress.");
} else console.log("Dry run: nothing written (--write to change the files).");
