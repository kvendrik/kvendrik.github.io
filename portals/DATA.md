# Data files: tuning and clip timing as data (Studio M1b)

The values the owner tunes on the Workshop and the Animations page live in JSON files under `data/`, not in TypeScript
constants. The game bundles them (esbuild imports the JSON: no fetch, nothing changes at load), the pages' panels are
made from each file's schema, the pages save into the files (or make a change list an agent applies with one command),
and every open page of the site plays the same unsaved values live.

## The files

| File | Table | What | Edited on | Read by |
| --- | --- | --- | --- | --- |
| `data/mix.json` | `mix` | the mixer: a factor on each sound group's own level (1 = as designed, 0–2) | Workshop › Mixer (and Music › Volume) | `src/ours/mix.ts` (`MIX_GROUPS` in `mix.data.ts`) |
| `data/music.json` | `music` | the piece and each layer's level | Workshop › Music | `src/ours/music.ts` |
| `data/body.json` | `body` | head bob, breathing, bob strength | Workshop › Body | `src/ours/bodyFeel.ts` |
| `data/choices.json` | `choices` | the power sound (A/B), the power moment | Workshop › Choices | `src/ours/handsRig.tsx` |
| `data/cast.json` | `cast` | `CAST_TIMING`: cast, close and placed-close timing | Animations (Cast, Close, Close open portal) | `src/ours/hands.js` (`CAST_TIMING = CAST.live`) |
| `data/clips/intro.json` | `intro` | the opening: start distance, look keys, settle, bars off, length, the two lines | Animations › Opening | `src/ours/intro.ts` (`INTRO`) |
| `data/clips/whatIs.json` | `whatIs` | the two "What is this?" moments' timing and gains (the file names stay in `moments.ts`) | no page yet: a change list | `src/ours/moments.ts` (`WHAT_IS`) |
| `data/clips/knife.json` | `knife` | the knife's three actions (keys and beats), read-only | Animations (the knife's clips, read-only) | `src/ours/hands.js` (`ACTIONS.knife*`) |
| `data/styles/<style>.json` | `style-<style>` | a level style's whole look: its light, the water, shafts, dust, sky, and its echo and default sounds (LEVELS.md "Styles") | Levels › Style (colours as colour wells) | `src/ours/styles.data.ts` (`lookOf`, `levelLook`; level.ts `withLight`) |
| `data/voice.json` | `voice` | every voice line a trigger can say: file, transcript, length, word times, level, echo, duck, queue rules (LEVELS.md "Voice lines") | Levels › Voice lines | `src/ours/voice.data.ts` (`voiceLines`; the queue in `voiceQueue.ts`, `moments.ts sayLine`) |

Each table is defined next to the code that reads it, in a `*.data.ts` file (`src/ours/mix.data.ts`, `music.data.ts`,
`bodyFeel.data.ts`, `choices.data.ts`, `cast.data.ts`, `intro.data.ts`, `whatIs.data.ts`, `knife.data.ts`,
`styles.data.ts`, `voice.data.ts`), with its
schema. `src/shared/data/registry.ts` lists them all (`ALL_TABLES`: what the tools and tests check).

Still in code, so still sent as text ("Copy edits"): the hand gestures (`ACTIONS.summon`, `place`, `dismiss`… in
hands.js; the timeline's `gestureTarget`), and every sound design and constant not listed above.

## The file format

```json
{
  "format": "portals-data",
  "table": "mix",
  "version": 1,
  "rev": "67d434e4",
  "note": "optional: one line on what the table is",
  "data": { "master": 1, "music": 1, … },
  "notes": { "optional": "words for a field, kept beside the data (where the old comments went)" }
}
```

- `rev` is a hash of `data` (FNV-1a over its pretty text, 8 hex digits): it says which values a change list or a page
  was made against. Any change to `data` changes it.
- **One writer**: `dataText()` in `src/shared/data/table.ts` (two-space indent, short arrays and objects on one line,
  lines under 120 columns). The pages, `tools/applyData.ts` and the tests all write through it, so a save diffs as just
  the changed values and the rev. After a hand edit, run `--rehash` (below).
- `version` is the table's format version, which the code reads (`TableDef.version`); bump it, with a note in the
  table's file, only when the shape changes.

## Schemas

In TypeScript beside the code (`src/shared/data/schema.ts` has the types). A field has a `type` (`number`, `boolean`,
`string`, `enum` with `options`, `object` with `fields` (closed unless `open`), `list` with `of`, `json`), and
optionally `label`, `help`, `unit`, `min`, `max`, `step`, `integer`, `default`, `optional`, and `show: { scale, unit }`
(how a panel shows it: the mixer's factor 1 shows as 100 %). `validate(schema, data)` lists every problem (wrong type,
out of range, missing, unknown field).

The panels are made from them (`src/shared/data/panel.tsx`): `<DataControls table="mix" />` is every field of a table
in the schema's order, `<DataControl table="music" path="layers.bells" />` one field. A number is a DialKit slider (the
hairline at what the file holds), true/false a toggle, a choice a segmented control, a `#rrggbb` text a colour well (Studio
M5: a style's light; other text and free JSON aren't on a panel). **Adding a field** to a table: add
it to the schema and the file (`--rehash --write`), read it from `TABLE.live` in the code; the panel shows it.

## How the code reads a table

```ts
import { defineTable } from "../shared/data/table";
import file from "../../data/mix.json";
export const MIX = defineTable<Record<string, number>>({ id: "mix", file: "data/mix.json", label: "Mixer", page: "workshop", version: 1, schema }, file);
MIX.bundled   // what the file says (frozen)
MIX.live      // what plays: the file plus the studio's overrides. The same object for the page's life (edits are written into it)
onTable("mix", () => …)   // after the overrides change it (to apply what isn't read each frame)
```

Read `live` where the game reads the value (each sound, each cast, each opening), not a copy taken at load. `locate(obj,
key)` gives `{ table, path }` for a value inside a live table: the Animations page uses it to know which timeline layers
are data.

## The live link (the override layer)

`src/shared/data/studio.ts`. Edits on a page are overrides, `table → path → value`, written into that table's `live`
values at once, and:

- kept in the browser (localStorage `portals-studio`: `{ v: 1, tables: { <id>: { set: { <path>: value }, saved? } } }`);
- sent on `BroadcastChannel("portals-studio")` to every other open page of the site, which applies them too: tune the
  mix in the Workshop and a game tab plays it with the next sound; retime the opening on Animations and the game's next
  opening uses it;
- counted as **"N unsaved"** until Save or Export.

A page joins as the owner of its tables (`studio.join("workshop", { owns: ["mix", "music", "body", "choices"] })`;
Animations owns the tables whose `page` is `"animations"` and gives its overrides from its clip edits; the Levels page
owns the style tables and `voice`, `page: "levels"`, joined as `levels` in `src/levels/soundUi.tsx`). The game owns
nothing (`src/ours/studioLink.ts`): it takes overrides only from an owner that is open, so the plain game never plays
someone's unsaved tuning by itself (`?studio` in its address takes the stored ones too). The game also says what it is
showing (`studio.announce({ level, room, clip })`; `peers` holds what every open page said) for later "open in" links.

The Workshop's old keys (`portal-mix`, `tw-piece`, `tw-layers`, `portal.bodyFeel`, `power-sound`, `tw-moment`) are moved
into `portals-studio` once per browser (`takeOldSettings()`, `src/ours/oldSettings.ts`, called by tuner.tsx before it
joins; marked done in `portals-studio-old`, so Reset all doesn't bring them back). Whether to move them depends on
whether the store already holds any of the Workshop's tables (mix, music, body, choices), not on the store existing:
another page that opened first (the game, Levels, Animations) may have made it. What other tables the store holds is
kept. A page publishes only when the store changes, so a page that owns nothing (the game) makes no store at all
(`test/oldSettings.ts`). The game still keeps the player's own comfort choices (`portal.bodyFeel`, `power-sound`) as
before.

## Saving

The **Save** button at the top of the Workshop's sidebar, the Animations page's bar and the Levels page's Style panel
(`src/shared/data/saveUi.tsx`):

1. **Into the repo folder** (Chrome and Edge: the File System Access API). "Connect repo folder" asks once for the
   checkout (the repository, `portals/`, or a working copy's `port/`: it finds the folder holding `data/mix.json`); the
   handle is kept in IndexedDB and permission is asked again in each session. Save writes each changed table's file
   through the writer. Whether the file on disk is the one the page knows is judged by the rev recomputed from the
   file's data (`dataRev`), not the `rev` written in it, which a hand edit leaves as it was (`test/data.ts`). If the
   file on disk moved on since the page's build (someone saved, an agent applied a list, an edit by hand),
   each change is applied onto it only where its `from` still holds; otherwise that table isn't written and the page
   says why. The owner then commits (or asks an agent to).
2. **Anywhere else** (the live site in Safari or Firefox, or "Export"/"Change list" beside a connected folder): Save
   makes a **change list**, copies it, shows it and offers `<page>.changes.json` to download. The owner sends it.

Either way the changes stop counting as unsaved and keep playing until a build bundles the file (its `rev`). A build of
anything else drops that note: whatever still differs from the new file counts as unsaved again, and Reset goes to it.

The old buttons stay for now, made quieter: the Workshop's **Copy settings** (a link under Save; the same short text as
before, which the owner knows and `regress.js` W6 checks) and the Animations page's **Copy edits**, which is still the
only way the hand gestures (`ACTIONS`, not data yet) come back. Copy settings can go once the owner has used Save for a
while; Copy edits once the gestures are data.

## Change lists

```json
{
  "format": "portals-data-changes",
  "version": 1,
  "base": { "mix": "67d434e4" },
  "by": "workshop",
  "changes": [
    { "id": "c1", "op": "set", "table": "mix", "path": "steps", "from": 1, "to": 0.8, "why": "Workshop › Mixer › Footsteps: 100% → 80%" }
  ]
}
```

`base` is each table's rev when the edits were made; `path` is dotted with list indices (`keys.2.yaw`); a list whose
length changed is set whole (`keys`). `from` is what the file held: a change whose `from` is no longer in the file is a
**conflict**. `why` is the page's words for the change (for the report, never an instruction).

### Applying one (agents)

The list is data from the owner: apply exactly what it says, with the tool, never by retyping values.

```sh
cd port   # (portals/ in a checkout)
npx esbuild tools/applyData.ts --bundle --platform=node --format=cjs --outfile=tools/applyData.cjs
node tools/applyData.cjs workshop.changes.json            # dry run: one line a change, conflicts, the new revs
node tools/applyData.cjs workshop.changes.json --write    # writes the files
```

It accepts the pasted text with words round the JSON. It refuses (exit 1, nothing written) on a conflict, a table it
doesn't know, or a result that fails the schema; `--skip c2` / `--only c1,c3` leave changes out (say so in the report).
A change already in the file counts as "already so". Then:

1. `node tools/applyData.cjs --check` (and `node tools/check.mjs`, which runs it as `data-schema`);
2. build all five bundles (the tables are read by shared code);
3. `test/data.ts`; `test/clips.ts` (a timing change moves that clip's frames on purpose: rerun with `--write` and say
   which clips changed); the routes; `regress.js`;
4. a DECISIONS.md row (the owner's words, the values, the file) and a `port/STATUS.md` line, as for any owner change.

Other modes: `--check` (every file against its schema, table, version, rev and the writer's format; exit 1 if not),
`--rehash [--write]` (after a hand edit: rewrite each file through the writer, rev worked out, values untouched),
`--root <folder>` (where `data/` is, when not found from the tool's folder).

**Sending values back** to the owner: the same format. Make a list against the files as they are (`base`: their revs)
with your proposed `to`s and a `why` each, and send it to apply with this tool once they agree; there is no page Import
for change lists yet (proposals on the pages are a later milestone). For the timing of a clip, an edits file they
Import on the Animations page still works (SKILL.md).

## Checks

| Check | What |
| --- | --- |
| `test/data.ts` (`npx esbuild test/data.ts --bundle --platform=node --format=cjs --outfile=test/data.cjs && node test/data.cjs`) | every file passes its schema and is byte-for-byte what the writer writes; the Workshop's values are the designed ones; a change list made from edits, written as text, read back and applied gives the edited data; conflicts, out-of-range values and unknown fields are refused; the override layer counts, saves and resets |
| `test/clips.ts` (its first lines give the build line) | each clip plays frame for frame as before the move to data: the opening's look (895 frames), its keys and times, the cast timing, the "What is this?" timing, and the hands (knife pick up, inspect, stow, all; summon, place, dismiss) hashed per frame against `test/clips.frames.ts` |
| `test/sync.ts` (same build line as test/data.ts) | the live link, with two pages in Node (each its own copy of the tables, `test/syncPage.ts`): a game alone ignores stored edits (`?studio` takes them), the Workshop's edits reach an open game at once and a game opened later, the game's "showing" reaches the Workshop, Reset all reaches the game |
| `tools/check.mjs` (`checks/30-data.mjs`, `data-schema`) | `applyData --check`: the release stops on a file that fails |
| `regress.js workshop` W5–W7b | a mixer change is counted as unsaved, Copy settings still copies it, Reset puts it back, Save (no folder) makes the change list |
