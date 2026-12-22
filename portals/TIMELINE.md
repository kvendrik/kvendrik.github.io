# The workshop's animation timeline

The Animations page, `ws/animations/` (published at /portals/workshop/animations/, which /portals/workshop/timeline/
redirects to; linked from every workshop page's header nav, Workshop · Animations · Models · Levels: `src/ours/wsNav.tsx`). It
shows an animation's parts as layers on one time axis, plays it in the real game frame by frame, lets you retime and
reshape it, and saves the edits into the data files (Save: DATA.md), writes them up (Copy edits) or out as a file
(Export). Source: `src/timeline/`.

Build: `npx esbuild src/timeline/index.tsx --bundle --format=esm --outfile=ws/animations/animations.js --jsx=automatic --minify --target=es2022 --define:process.env.NODE_ENV='"production"'`

Every feature is generic. A clip is a declaration: what it is in the game, its layers (each one of the layer kinds
below, bound to targets in the game), how to reach its start and trigger it. The rows, the inspector, the graph, the
map, Reset, undo, Copy edits and Export all come from that declaration; no file outside `clips/` names a clip.

## The pieces

- `clock.ts`: imported before the game. Once frozen, `performance.now`, `requestAnimationFrame` and the page's timers run
  on a virtual clock (the tools/fixedstep.js principle), `Math.random` is seeded, every AudioContext sits behind one
  gain, and pointer lock is never taken.
- `engine.ts`: knows no clip. It brings the game to a clip's start, saves the state (`gameState.ts` savers, plus the
  clock, the timers and the seed) and plays frame f by restoring, triggering and stepping f frames undrawn, with a
  checkpoint every 12 frames. Each clip has its own track (its start, checkpoints, context and variants), its edits are
  plain JSON, and every change goes through one `setEdits`, which applies it, replays from where it changes, saves it in
  this browser and records it for undo (⌘Z, ⇧⌘Z; a drag or a slider is one step).
- `gameState.ts`: the savers, one per part of the game's state (the portals, the player, the hands and, where the page
  has it, the knife, the scene clock, the opening). A new target that keeps state between frames adds one.
- `clip.ts`: the declaration's types (clips, layers, fields, targets, the map, variants, wall-clock CSS).
- `targets.ts`: the adapter between a layer and the game. `num(obj, key, meta)` for a number on an object,
  `curveKeys(...)` for a list of curve keys, `value({...})` for anything else; `bind(path, target)` and
  `derived(target, read, write)` tie a layer's field to one. Defaults, apply, "changed" and Copy edits are worked out
  from these.
- `layers/`: the layer kinds. `model.ts` is each kind's data (its edit, where it sits, its row height, its summary, its
  inspector fields) and the clip-level functions (defaults, apply, changes, Copy edits, where an edit starts to matter);
  `span.tsx`, `keys.tsx`, `curve.tsx` (with the graph editor), `audio.tsx`, `marker.tsx`, `ticks.tsx` draw a row each;
  `ops.ts` are the edits a drag makes.
- `fields.tsx`: the inspector and its field kinds. `map.tsx`: the top-down map.
- `timeline.tsx`, `ui.tsx`, `app.tsx`: the panel, its bar (the clip switcher by group, variants, transport, Export,
  Import, Copy edits), and the page (the shield over the game, the hint, wall-clock CSS, keys). The panel's top edge
  resizes it (drag, ↑/↓ when focused, double-click for the default: what it needs, at most half the window); the
  height is kept in the viewer's browser, and a panel shorter than its content scrolls under its bar, the ruler pinned.
- `../ours/curve.ts`: `evalCurve()`, the keyed-curve evaluator the game itself plays the opening's look with. The
  timeline draws and edits with the same function, so the graph is what plays.
- `clips/`: the clips, and `clips/index.ts`, the registry.

## Layer kinds

Every layer has `id`, `name`, `color`, `note` (where it lives in the game), optional `bind` (its targets), `fields`
(inspector fields beyond the kind's own) and `readOnly`.

| Kind | Edit | On its row | Its own fields |
| --- | --- | --- | --- |
| `span` | `delay`, `dur`, `vals` | A bar: drag to shift, right edge to stretch, left edge to trim. Optional `ease: { in, out }` (the `vals` holding the eased ends' lengths: shaded, each with a handle), `label` (readouts on the bar), `curve` (a value drawn on it), `marks`, `end` (a tail past its length). `derive(e)` makes it read-only, shown for timing (the hint, the black lift), with `graph` a value drawn on it (the knife's camera tracks). | Start, Length (Ease in, Ease out) |
| `keys` | `delay`, `keys` (from its start; the last is its end) | Named diamonds (`keyNames`): the bar shifts them, an edge stretches them together, a key moves alone between its neighbours. A key whose `kv` has `rest` is hollow. | Start, Length, the picked key's time |
| `curve` | `keys` (times), `kv` (per key: each channel's value, `ease`, `tan_<channel>`) | Its keys (drag in time) over its channels, faint. Picked, the inspector shows the graph: every channel against its value, the keys on it (across: time; up and down: value), and the picked key's tangent handles. `end`: a last key the game works out (where the portal is). | The picked key's time, each channel (`angle` channels in degrees), its ease (smooth, rest, ease in, ease out, linear, own tangents) and, with own tangents, each channel's slope |
| `audio` | `delay`, `vals.gain` | A recorded line: its own `length` (not stretched), its `words`, and the `duck` after it, shaded. | Start, Gain |
| `marker` | `delay` | One moment, dragged. | At |
| `ticks` | none | Read-only moments worked out from other layers (`from(e)`; footsteps worked out from a walk would move and stretch with it). `labels(e)` names each (the knife's sounds). | none |

Curve eases (`ours/curve.ts`): **smooth** is Catmull-Rom through the neighbours (×`tension`, 0.8); **rest** has no
speed through the key; **ease in** arrives with none; **ease out** leaves with none; **linear** goes straight to and from
its neighbours; **own tangents** (`tan`) are a slope per channel, units a second: drag a handle in the graph to set one
(a quick glance is a steep slope, a slow drift a shallow one). The first and last key are always at rest.

## Field kinds (the inspector)

A field's `path` is in the layer's edit: `delay`, `dur`, `vals.<name>`, or for the picked key `key.t` and `key.<name>`.

- `number`: `label`, `path`, `min`, `max`, `step`, `unit`, `scale` (1000 shows seconds as ms). A slider and a box.
- `angle`: radians stored, degrees shown; `words` for − and + ("right", "left").
- `toggle`: 1 or 0.
- `select`: `options` of `{ value, label }`.
- `readout`: `text(l, e)`, read-only (a speed worked out from a length, a count).
- `view` ("Set from view"): `paths` to fill, `read(ctx)` what the live view shows for them (the camera's yaw and
  pitch), `hold(v, ctx)` to show a held value while you aim (a drag on the game's view, `drag` per pixel, within
  `limits`). On the picked key's frame, paused: drag the view to aim, then the button writes it into the key.

## The rest of a declaration

- `variants`: choices that change the start (`{ id, label, choices, default }`), shown beside the switcher, remembered
  in this browser, read in `prepare` and `trigger` as `ctx.variant(id)`. A change prepares the clip again.
- `map`: a top-down map for a clip that places things in a room. `bounds`, `shapes` (rects, lines, dots), `points` to
  drag, each with a constraint (`axis`: along a line from an origin; `polar`: a distance and direction from another
  point; `free`), `lines` and look `wedges`. Yaw 0 faces −z, as in the game.
- `wallClock`: what runs on the wall clock in the game (CSS transitions), drawn for the frame shown: a selector, a CSS
  property, its start, length and cubic-bezier, and its value at u.
- `hint(e, t, ctx)`: the on-screen hint, if the clip changes it.
- `readsLive`: the game reads the targets every frame (the opening), so an edit replays only from where it changes;
  otherwise (the portal's clips read their timings at the press) it replays from the trigger. A layer's `triggerVals`
  are values the trigger itself reads (where he starts: the Opening's Look layer holds it, so a curve layer may
  have them too).
- `setup()`: make what the targets write to before the defaults are read (a copy of a gesture).
- `apply(e, ctx)`: anything beyond the bindings (rarely needed).
- `room` ("cistern": its own page load; Studio M4: an opening plays in the level that names it, and a clip with slots in
  the level `?level=` names: "Clips in levels" above) and `keepOpening` (the loader and the opening left alone, for the opening's own
  clip). `knife`: the page builds the hands with the found knife (`handsOptions.knife`, ours/handsRig.tsx, set from
  `?clip=` before the game first draws them), so the knife's clips are a page of their own too.

## Clips in levels: slots, events, the opening (Studio M4)

A clip is an asset a level uses, the way a Level Sequence or a Valve scene is (research/studio/anim-models-sound.md §1).
The declarations the game and the Levels page need live in `src/ours/clipBind.ts` (`CLIP_DEFS`), not in `clips/`: the
game and the Levels page never import the timeline.

- **Slots**: the things in a level a clip acts on, by name and kind (`doorway`, `prop`, `place`). The level fills them
  with its own piece or spot ids where it uses the clip (`bind`). The knife's pick-up has `pickup` (a prop: the knife
  lies at its `params.at`, turned by its `params.yaw`); the opening has `wall` (the doorway at his back, default the door
  loop's way in) and `look` (where his look settles, default `lure`, the lure portal). Every other clip has none.
- **Events**: named moments a level's trigger can wait on (`"after": "clip:<clip>:<event>"`, LEVELS.md). They are the
  clip's marker layers and lines and the beats that matter, plus `end`, worked out from what plays (the edit on screen,
  the live tables, the hands), so a retimed clip's events move with it. Each clip with events has a read-only **Events**
  row (`ticks`) naming them as a trigger writes them. The list per clip is in LEVELS.md, "Clips in a level".
- **Where a clip plays** (`engine.ts` `placeFor`): an opening in the level that names it (the cistern for `intro`, so a
  hand-typed `?clip=intro` now goes there: QA finding 19); a clip with slots in the level the address names when
  something there is bound to them (`?clip=knifeAll&level=<id>&bind=knife-1`: the Levels page's **Open in Animations**);
  every other clip in its own `room` (the hall). A clip asked for in the wrong place loads the page again where it plays
  (boot), and the switcher does the same. The bar says "in <level> at <piece>" when it is in a level.
- **Bound on this page**: `engine.ts` reads `?bind=` against the level the game has (a bare piece id takes the level's
  use of the clip that binds it; `slot:piece,…` names them); a piece only in the Levels page's working copy in this
  browser (`portals-levels`) is found there. `boundPlace(slot)` is where a slot's piece is; the knife's clips lay the knife
  there and stand him to it as in the hall, turned with it (unbound: the hall's spot, frame for frame as before). The
  opening takes the level's own `opening` binds (what the game plays).
- **Edits** go where they always went: the tables (`data/clips/*.json`, DATA.md) through Save and the live link. Opening
  a clip in a level changes where it is previewed, not where its values live.

## How to add an animation

1. **Find what plays it.** The game must read its timings when it plays (each frame, or at the trigger), from a table
   the timeline can write: a mutable object (`CAST_TIMING`, `INTRO`) or a table rewritten in place (hands.js
   `ACTIONS`, through `gestureTarget`). If they are module constants, gather them into one exported object first, read
   where they are used, with the same values, so the game plays exactly as before (check it frame by frame).
2. **Write `clips/<name>.ts`.** Declare the layers and bind each field to its target. Write `prepare(r)` (from wherever
   the game is to the moment before the trigger, with `r.run`, `r.wait`, `r.calm`: it runs on the frozen clock, so it
   never waits on wall time) and `trigger(ctx, e)` (the one call that starts it).
3. **Add it to `CLIPS`** in `clips/index.ts`, with its `group`. The switcher, rows, inspector, Copy edits, Export, Reset
   and undo follow.
4. **Check the replay.** Seek 7, seek 30, seek 7 again: the same frame. If not, the state that differs needs a saver
   in `gameState.ts`. Then switch to another clip and back: the same frames again, so `prepare` must put everything it
   depends on where it wants it (the portals' clips start with `homePose()`), not take it as the last clip left it.
   (Across page loads the hands' clock starts wherever the wall clock had it at the freeze, so compare frames within one
   load.)
5. **Check the default.** With nothing changed, the game must play exactly as it does without the timeline. Bindings
   write the game's own values back for an untouched layer, so a value worked out from the edit (a speed from a length)
   never drifts by a digit.

A short example, a hand gesture with its start delay, a sound and a marker:

```ts
import type { Clip } from "../clip";
import { bind, num } from "../targets";
import { gestureTarget, timing } from "./common";
import { touchActions } from "../../29-portal/touch";
// (BEATS, ACTIONS.wave and handBusy stand in for what the game would have)

export const wave: Clip = {
  id: "wave", label: "Wave", short: "Wave", group: "Hands", preparing: "Lowering the hand",
  layers: [
    { kind: "keys", id: "hand", name: "Hand", color: "var(--tl-hand)", note: "hands.js ACTIONS.wave",
      keyNames: ["Up", "Left", "Right", "End"], label: "ACTIONS.wave",
      bind: [bind("delay", timing("waveWait", "index.tsx: the gesture this long after the press")),
             bind("keys", gestureTarget("wave", [0, 0.2, 0.4, 0.7]))] },
    { kind: "span", id: "sound", name: "Sound", color: "var(--tl-sound)", note: "sound.ts WAVE",
      bind: [bind("delay", timing("waveSoundWait", "the sound this long after the press")),
             bind("dur", timing("waveSwell", "its swell"))] },
    { kind: "marker", id: "beat", name: "Beat", color: "var(--tl-hint)", note: "a moment", label: "The beat",
      bind: [bind("delay", num(BEATS, "wave", { name: "BEATS.wave", file: "story.ts", unit: "s" }))] }
  ],
  async prepare(r) { await r.run(() => !handBusy(), 4, "the hand"); await r.wait(1); },
  trigger: () => touchActions.wave()
};
```

The clips now: `close.ts` (50 lines), `cast.ts` (71), `closeOpen.ts` (108), `intro.ts` (143, the Opening: the black lift, the look with where he stands, the two lines, bars off and the
hand-off; with its map and its view field; the walk and footsteps rows went with the walk-in on 5 Dec; its Events row) and `knife.ts` (191, the Knife group's four clips: `knifeAll` "Whole sequence", `knifePickup` "Pick it up", `knifeInspect` "Look it over", `knifeStow` "Put it away"; read-only, so Copy edits never lists them: the beats (hands.js `PICKUP_BEATS`, `INSPECT_BEATS`, `STOW_BEATS`),
the sounds and the camera tracks, played through the hands' trigger with the KNIFE_SFX samples timed on the timeline's
clock; its Events row; laid at the bound prop when opened in a level), with what the portals' clips share in `common.ts` (143, with `homePose()`, where each of them starts); the
registry, `index.ts`, is 10.

## Edits as files

Export writes the clip's edits as `{ clip, version, edits }` (`EDITS_VERSION`, now 1), plain JSON: per layer its
`delay`, `dur`, and `keys`, `vals`, `kv` as its kind has them. Import reads one back if it fits the clip as it is now (the
same layers, the same number of keys) and the page is on that clip. The page keeps every clip's edits in this browser in the same format.
Copy edits is the other way out: text for every clip with changes, in the game's own names (file, table, old → new,
unit). Script handle: `window.__timeline` (`setClip`, `setEdits`, `text`, `count`, `exportEdits`, `importEdits`).

**Save** (the button beside Copy edits; `src/shared/data/saveUi.tsx`): the edits to values that live in data files
(`CAST_TIMING` in `data/cast.json`, the opening in `data/clips/intro.json`; DATA.md) go into the owner's repo folder when
one is connected, or into a change list ("Change list" beside the folder, or Save without one) that an agent applies
with `tools/applyData.ts`. Which targets are data: `targets.ts` `num()` and `curveKeys()` give a target `data: { table,
path }` when the value sits in a live data table (`locate()`, table.ts); `engine.ts` `dataOverrides()` turns the clips'
changes into `table → path → value` and `dataWhy()` writes each one's words. Those overrides also go live to every open
page (an open game plays the next cast or opening with them) and are what "N unsaved" counts. Gestures (`gestureTarget`,
`ACTIONS`) aren't data yet: Copy edits still carries them. `test/clips.ts` checks each clip plays frame for frame.

How the owner's Copy edits and Export reach the game's tables, the "Nothing changed" check after a rebuild, and how an agent proposes timing back as a file the owner Imports: SKILL.md, "Working with the owner through the workshop pages".

## Next steps, and where they plug in

- **Tuning files the game loads**: done for `CAST_TIMING` and the opening (Studio M1b, DATA.md: the game bundles
  `data/*.json`, Save writes them). Next: the gestures (`ACTIONS.summon`, `place`, `dismiss`… in hands.js) into a data
  table, so `gestureTarget` gets `data` like `num()` and Copy edits can go.
- **Sequencing several clips** (the opening into the find into the first cast): each clip already has its own track and
  context in the engine (`track(id)`), so a sequence is a list of clips with offsets, prepared once and triggered in
  turn on the one clock. The game state is one world, so clips in a sequence share it rather than each preparing its
  own.
- **New target kinds** (lights, objects, particles, post, the slab): an adapter in `targets.ts` (`get`/`set` on the
  thing, with its `name`, `file` and `unit` for Copy edits), a saver in `gameState.ts` if it keeps state between frames,
  and a layer kind only if none of the six fits (a colour channel is a `curve`; a light's on and off is a `span`).
