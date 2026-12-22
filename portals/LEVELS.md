# Levels: the level files and the Levels page

The game's levels are plain JSON files, `levels/<id>.level.json`, and the workshop's **Levels** page edits them in the
game's own renderer: `ws/levels/` (published at /portals/workshop/levels/, linked from every workshop page's nav,
Workshop · Animations · Models · Levels: `src/ours/wsNav.tsx`). The plan is `research/levels/PROPOSAL.md` (in the
working copy); this is milestone 1 (M1): the cistern hall built from its file, and a page to move, add, size and delete
its boxes.

Build: `npx esbuild src/levels/index.tsx --bundle --format=esm --outfile=ws/levels/levels.js --jsx=automatic --minify --target=es2022 --define:process.env.NODE_ENV='"production"'`
(esbuild writes `levels.css` beside it, which the page links; built to a temporary name, rename the CSS too.)

## Where the truth lives (the owner's decisions)

- **The shipped level is a file in the source**, `levels/cistern.level.json`. The game bundles it (esbuild imports JSON at
  build time: no fetch, no CSP change). `world.ts` builds `CISTERN_ROOM` from it (`roomFromLevel`).
- **The owner's work lives in the browser.** The page keeps a working copy in this browser (localStorage, key
  `portals-levels`, `{ version: 1, levels: { <id>: <the level's text> } }`). Reset goes back to the shipped file.
- **Sending changes (M2):** "Copy for Claude" copies the owner's changes since the shipped level, plus the open pins, as
  one short change list to paste into the chat; when it is big (over 8,000 characters) it saves it as a file instead
  (`<level>-<rev>.changes.json`, and ⤓ beside it always does). Copy level and Export (the bar's File menu) still send the whole level. Back
  the other way: an agent's change list opens as a **proposal** (Paste, Import, a link, or the Proposals menu), reviewed
  change by change; a whole level pasted or imported replaces the working copy, as before. See "Change lists, proposals
  and pins" below.
- **To ship a level the owner sent:** a worker replaces `levels/<id>.level.json` with it, runs `test/level.ts` (it must
  still read and write back byte for byte), the routes, and the regression, and builds. Don't edit the cistern's geometry
  in `world.ts` any more: `cisternFromCode()` there is **frozen**, the reference the file was dumped from and is tested
  against. Two masters would drift; the file is the one.

## The file

```jsonc
{
  "format": "portals-level", "version": 1, "id": "cistern", "label": "Cistern", "style": "cistern", "note": "…",
  // style: its look ("Styles" below: data/styles/<style>.json); stage (optional): Plan … Ready ("The level registry")
  "plan": { "brief": ["…", "…"], "beats": […], "intended": […], "intent": [ { "id": "needs-pair", "text": "…", "kind": "pairs", "min": 1 } ] },  // Studio M7, optional
  "look": { "light": { "sun": { "intensity": 12 } } },        // Studio M5, optional: this level's own values over its style
  "grid": { "snap": 0.05, "major": 0.5, "coarse": 1 },        // the editor's snapping (5 cm, lines every 50 cm; 1 m)
  "room": { "name": "cistern", "inside": {…}, "start": {…}, "sun": { "dir": [0.22, 1, 0.34] },   // the light: its style's
            "bounce": {…}, "lamps": [ { "id": "lamp-collapse", "pos": […], "colour": "#ffc890", "intensity": 12.8, "note": "…" }, … ],
            "shadowReach": 24, "beds": [], "trees": [],
            "openings": [ { "id": "oculus", "axis": 1, "at": 10.5, "u": […], "v": […], "note": "…" }, … ] },
  "spots": { "walk": 0.7, "lure": […], "altar": […], "exit": {…}, "entry": {…}, … },  // CISTERN; the game reads lure, altar
  "views": [ { "id": "c-start", "label": "Coming in", "note": "…", "position": […], "target": […], "fov": 70 }, … ],  // M6
  "opening": { "clip": "clip:intro", "bind": { "wall": "entry", "look": "lure" } },  // Studio M4: left out, play at once
  "links": [ { "id": "door-loop", "kind": "seamless-pair", "top": "exit", "bottom": "entry", "slab": "entry-slab" } ],
  "triggers": [ { "id": "t-weird", "label": "Huh. That's weird.", "after": "door-loop:closed", "within": 20,       // M9
                  "look": { "toward": "entry", "dot": 0.6 }, "once": "loop",
                  "do": [ { "say": "weird", "delay": 0.45, "gain": 0.6, "wet": 0.08, "duckFor": 3 } ] } ],
  "sounds": [ { "id": "bed", "kind": "zone", "bed": "sound:cistern-ambience", "gain": 0.4, "group": "cisternBed", … },   // Studio M5
              { "id": "drips", "kind": "emitter", "under": { "holes": ["collapse", "oculus"], … }, "files": ["sound:cistern-drips"], … } ],
  "pieces": [
    { "id": "floor", "group": "shell", "kit": "box", "kind": "floor", "min": [-11, -0.6, -9.8], "max": [11, 0.7, 9.8], "note": "…" },
    { "id": "block", "group": "floor", "kit": "box", "kind": "accent", "min": [-6.29, 0.7, -6.74], "max": [-4.39, 3.2, -5.34], "floorAt": 0.7, "note": "User: …" },
    { "id": "wall-w", "group": "walls", "kit": "wall", "kind": "wall", "min": […], "max": […], "floorAt": 0.7, "params": { "bays": "pilasters-w", "band": 0.5 } },
    { "id": "side-chamber", "group": "side-chamber", "kit": "special:side-chamber", "params": { "centre": [17.1, -0.5], "inradius": 4.9, … } },
    { "id": "jar-gallery", "group": "props", "kit": "prop", "params": { "file": "antique_ceramic_vase_01", "height": 0.66, "at": […], "on": "gallery", … } },
    …
  ]
}
```

- Metres, y up, +z south, yaw 0 facing −z, as in the game.
- **`room`** is world.ts's `Room` as plain JSON: vectors as arrays, the sun's `dir` as written (normalised when built),
  lamps and openings with ids and notes (the ids and notes are dropped when built).
- **`pieces`**, one a line, in the order the room is built (the order matters: a box's index is how a portal remembers
  the face it is on, and it is the order the meshes are merged in). Keys in a fixed order: `id, group, kit, kind, min,
  max, refuse, faces, floorAt, seeThrough, tag, params, dress, on, note`. Flags left out are false / none.
  - `kit: "box"`: one raw box, world.ts's `Box`: `min`, `max`, `kind` (floor, wall, block, accent, trim, soil, water,
    glow, hidden), `refuse` (no portal on it), `floorAt` (the floor a portal low on it sits on), `seeThrough` (thrown
    portals pass it), `tag` (a name the game finds it by: `entryDoor`, the slab).
  - `kit: "<kit>"` (M4): a **kit piece**, parameters that expand to boxes (`src/ours/kits.ts`): a wall with bays, a row
    of pilasters, the pierced roof, the gallery, an arcade, a stair… See "Kits" below. The cistern is 30 of them now and
    11 raw boxes, and still the same 308 boxes, bit for bit.
  - `kit: "special:<name>"`: bespoke code that adds its own boxes (`LEVEL_SPECIALS` in world.ts). The cistern has one:
    `special:side-chamber` (54 boxes), placed and sized by its `params` (M4, below); its look is still its own code
    (`sideChamber.ts`, from `CISTERN.side`, which world.ts makes from the piece).
  - `kit: "prop"` (M7): a prop, no boxes (see below).
  - `group` is the outline's grouping only (`shell`, `walls`, `doorways`, `gallery`, `floor`, `arcades`, `shrine`,
    `side-chamber`; new boxes go in `added`).
  - **IDs are stable**: they never change when a piece moves, so a change list can always say what it touches. The
    cistern's came from the code that made each box (`wall-n-3`, `pilaster-e-2-cap`, `gallery-pier-5`, `exit-step-7`,
    `arcade-e-4-cap`, `skirt-s-2`…). New boxes get the next free `box-N`.
- **`spots`** are `CISTERN` (world.ts), the named places the rest of the game reads (the lure, the doorways, the
  holes…); `test/level.ts` keeps the two equal. The game reads **`lure`** and **`altar`** (the lure's spot, 0.2 m east)
  and **`room.start`** from the file (M6, `ours/levelStory.ts` `applySpots`), and the doorways through `links`; the
  rest it still reads from code, or from the pieces that now say them (levelLive.ts).
- **`views`** (M6, optional): the named camera views (`id, label, note, position, target, fov`), the 3D view's View
  menu. The shipped ones are `CISTERN_VIEWS` (cistern.ts; `test/level.ts` keeps them equal); left out, the page uses those.
- **`links`** names the door loop, and the game reads it (M9, `ours/levelStory.ts` `loopDoors`): `kind:
  "seamless-pair"`, `top` (the way out) leads in through `bottom`, each a doorway spot (`spots.exit`: `pos, normal,
  width, height`) or a stair piece's id (its params); `slab` the piece that shuts the bottom one (its box tagged
  `entryDoor`); optional `wait` and `close` (s, the slab's timing; 3 and 3.8, doorLoop.ts's `SLAB`, when left out).
- **`triggers`** (M9, optional): the story's moments, each played when all it says holds, checked every frame in the
  cistern straight after the door loop's step (`ours/levelStory.ts` `stepTriggers`):
  - `min`, `max`: a volume your feet are in (left out: anywhere);
  - `after`: `"door-loop:<phase>"` (arrived, back, closing, closed) or `"story:<phase>"` (seek, discover, free), or
    (Studio M4) `"clip:<clip>:<event>"`, an event of a clip that played in this visit ("Clips in a level" below), with
    `within` its seconds at most;
  - `look`: `{ toward, dot }`, looking (flat) out through a doorway (`"entry"`, `"exit"`: the link's) or toward a spot
    (`"lure"`), the look against it over `dot` (0.6 when left out);
  - `once`: `true` (once a visit), `"loop"` (once each time round the door loop), left out (every frame it holds);
  - `do`: actions, each `say` (a voice line by id: weird, place, that, discover, marvel) with `delay` (s), `gain`, `wet`,
    `duckFor`, or `moment` (the hands: marvel, what-is-a, what-is-b, knife, knife-pickup, knife-inspect, knife-stow,
    power), and optionally `clip` (its clip on the Animations page; the page links to it), or (Studio M4) a `clip` alone,
    which plays that clip with its slots filled by `bind` (`{ "clip": "knifeAll", "bind": { "pickup": "knife-1" } }`:
    below). `label`, `note`: for people.
  The shipped cistern has one, `t-weird`: the line that was in doorLoop.ts's code, the same test in the same frame
  (`test/level.ts` checks the numbers; the equivalence check frame by frame, old code against the trigger, is in
  "Checks").
- **`faces`** (M5, optional, on a box or kit piece): `{ "+x" | "-x" | "+y" | "-y" | "+z" | "-z": "takes" | "refuses" }`,
  a face's own portal flag by its outward normal, over the piece's `refuse` (portal.ts `refusesFace`; on a kit piece it
  applies to the same face of each of its boxes). Left out: as before, every face as the piece.
- **Numbers are stored exactly**, in JSON's shortest form, so a file reads back to the same doubles. About 120 of the
  cistern's lines carry the code's float tails (`16.900000000000002`, from `k()` and sums); they are kept so the boxes
  are identical. Boxes moved on the page get clean numbers (to the micrometre).
- **One writer** (`levelText` in `src/ours/level.ts`): the page, the dump tool and the test all write the text through
  it, so Export then Import then Export is the same bytes, and a diff of two files shows only what changed.
- **`room.puddles`** (M7): the standing water, `[x, z, size]` each (the wet map's blobs; a puddle under each drip and the
  side chamber's pool, wet through, are still the code's). **Lamps and openings** may say `on`: the piece or hole they
  belong to (they move with it on the page).
- Not in the file (still code, and why: "What stays in code" below): the materials and styles (by `kind`), how the
  plants, moss and debris grow (but per piece, and they follow it: below), sounds, the side chamber's look.

## Clips in a level: slots, events and the opening (Studio M4)

A clip is an asset the level uses (research/studio/anim-models-sound.md §1, "What Portals should take" 2–3). Declared in
`src/ours/clipBind.ts` (`CLIP_DEFS`: slots, events, how a level may use it); played in the game by
`src/ours/levelClips.ts` (from `levelStory.ts`); shown on the Animations page (TIMELINE.md, "Clips in levels").

- **`opening`**: the clip the level opens with, `"clip:intro"` or `{ "clip": "clip:intro", "bind": { … } }`; its slots
  default where left out. The game plays it on the first visit of a page load, wherever the level is (`?level=<id>`
  too); a level without one starts in play (New level's Blank and Room have none; Copy of… keeps its source's). The
  cistern's is written out in full and plays exactly what it played before (test/clips.ts: the 895-frame look, and that
  its `wall` is the doorway the code used, the door loop's `bottom`, and its `look` the lure portal).
- **A trigger plays a clip**: an action with `clip` and no `say` or `moment`, its slots in `bind` (slot → piece or spot
  id). With a `moment` beside it, `clip` is only that moment's link, as before.
- **Waiting on one**: `"after": "clip:<clip>:<event>"` holds from that event on (for `within` s), in this visit.
  `clip:knife:…` is `knifeAll`'s (the aliases: knife, knife-pickup, knife-inspect, knife-stow, opening).
- **The knife in a level**: a level whose triggers play a knife clip gets the found knife in its hands (the cistern plays
  none: its hands are as before). It lies at the bound prop from the start of the visit (its `at`, turned by its `yaw`)
  and is picked up from there when the trigger plays: give the trigger a small volume round it, so he is standing over
  it. The hands draw the knife: give the prop piece `"kind": "hands"` and `"file": "model:knife"` (Studio M3), and the
  props code (cistern.ts) doesn't load a mesh for it (no warning, nothing drawn twice, no box); the check warns on a
  `hands` prop no clip in its level binds.

| Clip | Use | Slots (kind: what) | Events (`clip:<clip>:<event>`) |
| --- | --- | --- | --- |
| `intro` | opening | `wall` (doorway: the one at his back; default the door loop's `bottom`), `look` (place: where his look settles; default `lure`) | `place` "What is this place?" starts (sayPlace), `bars` the bars go (barsOff), `handoff` the controls are his (length), `that` "…and what's that?" starts (sayThat), `end` that line is over (sayThat + 1.8 s) |
| `knifeAll` | trigger | `pickup` (prop: where the knife lies) | `grabbed` his fingers close on it (1.76 s), `up` standing with it, the look-over starts (3.0), `looked` the put-away starts (10.3), `stowed` pushed home (11.6), `end` hands at rest (13.0) |
| `knifePickup` | trigger | `pickup` (prop) | `grabbed` (1.76), `end` (3.6) |
| `knifeInspect` | trigger | none (in his hand) | `end` (7.6) |
| `knifeStow` | trigger | none | `stowed` (1.3), `end` (2.7) |
| `cast`, `close`, `closeOpen` | the player's | none | `end` (not played by a level) |

Times are as the tables hold them today and move with them. **On the page**: the trigger inspector's actions have
"Play a clip (on pieces)" with a picker per slot (a red note when what it names doesn't fit), and "When" lists the
events of the clips the level plays; the **Clips in this level** panel (right-hand column, hooks.ts) has the opening
(which clip, its slots), each trigger's clip with its binds and events, and, for the picked piece, the clips bound to
it. Each has **Open in Animations**: `animations/?clip=<clip>&level=<id>&bind=<piece>` beside the Levels page (made
from the page's own address, not its `<base>`: `animationsLink`), the clip in this level at this piece, tuned where it plays; its edits go back through the data files and the live link as any (DATA.md).

## The page (`src/levels/`)

| File | What |
| --- | --- |
| `index.tsx` | the page: the bar, outline, 3D view over the plan, inspector, foot line; the keys |
| `store.ts` | the working copy and its **one edit path**, `edit(fn, group)`: applied, kept in this browser, recorded for undo (a drag or a typed field is one step, `newGroup`); the operations (add, duplicate, remove, move, size, portal flag, reset, read a level); the changes from the shipped level |
| `view.tsx` | the 3D view: the game's `Rooms`, sun shafts, motes and post stack (the level-test page's stage), the picked pieces outlined, three's `TransformControls` gizmo, click to pick |
| `plan.tsx` | the plan from above: footprints (pale takes a portal, dark refuses), holes, doorways, the lure, the start, the ghosts, the handles |
| `ui.tsx` | the bar, outline, inspector, foot line and the Paste box |
| `changes.ts` | change lists (M2): the format's types, `diffLevels`, `statusOf` / `applyChange` / `walk` (conflicts), the text writer `changesText`, `readChanges` (prose round it is fine), `revOf`. Pure data: the page, the apply tool and the test share it |
| `proposals.ts` | the review loop's state: the open proposal and the owner's ✗s and variant, accept / Accept all through `edit()`, Try it (`store.preview`), pins, Copy for Claude (`ownerChanges`, `claudeText`), the published proposals (`levels/proposals/index.json`) and the `#level=…&proposal=n` link; kept in this browser (`portals-level-review`) |
| `review.tsx`, `review.css` | on screen: the bar's Pin, Proposals (n) and Copy for Claude; the review panel under the inspector; the ghosts and pins on the plan (`PlanReview`) and in the 3D view (`ViewReview`) |
| `levels.css` | the workshop's tokens (`ours/tuner.css`) in the agreed mock's layout |
| `kitsUi.tsx`, `kits.css` | (M4, M7, M8) the outline's kit palette, the inspector of a kit piece (its kit's own fields), of the side chamber and of a lamp; on the plan the lamps, props, puddles and the holes in the roof to drag, the size handles of a kit piece with a box, a changed kit piece's shipped place dashed |
| `kitsView.tsx` | (M4, M8) in the 3D view: a dot per lamp (click to pick, a gizmo to move it), a mark over each prop (click to pick), changed kit pieces as grey stand-ins |
| `kitOps.ts` | (M4) moving a kit piece or the side chamber by its parameters, and what is `on` it with it (lamps, props, the side oculus); the next free id |
| `extras.tsx`, `extras.css` | (M5, M6, M9) where the parts below hang in the shared layout: one mount point each in index, view, plan, ui; `window.__levelsExtras` |
| `tools.ts` | (M5) the page's tool state: select or paint, the brush, the fit ghost's size, the picked spot/view/link/trigger, placing, playing |
| `paint.ts`, `paintView.tsx` | (M5) painting (whole piece or one face; box and kit pieces), the tool strip, the fit ghost under the cursor |
| `routeSim.ts`, `routes.tsx` | (M5) the route checks (test/routes.ts's sim, as a generator run in slices) on the page: the panel, the foot badge, a route drawn on the plan and in 3D |
| `play.tsx` | (M6) Play: the game's own Scene in the page's canvas, Esc back |
| `storyUi.tsx` | (M6, M9) the outline's Story section, the inspector of a spot, view, link or trigger, them on the plan (drag) and in 3D, Place in view |
| `studio.tsx`, `studio.css` | (the studio) the level picker and New level; the blockout strip (Draw room, Push/pull, Doorway, Ruler, Play here, Metrics) and its parts on the plan and in 3D; duplicate ×N, mirror, align, distribute, snap in the inspector; a group's hide, solo, lock; the budget bar; the hook panels |
| `templates.ts` | (the studio) New level's templates (Blank, Room, Copy of…), ids, and what can't go (`mandatoryProblem`, `keptIds`). Pure data |
| `blockout.ts` | (the studio) the blockout operations on a level: `drawRoom`, `pushFace`, `cutDoorway`, `duplicateN`, `mirrorCopy`, `align`, `distribute`, `snapProp`, `snapLamp`; the style's kit (`STYLE_KIT`). Pure data |
| `simBody.ts` | the game's walking as one body in a room of boxes (moves by `29-portal/movement.ts`, throws by the game's `raycast` and `landing()`): the route checks, the recorded checks and the solver all move by it |
| `solver.ts`, `solver.worker.ts` | the reachability solver and its Web Worker (built to `ws/levels/solver.worker.js`); "The solver" below |
| `checks.ts` | recorded checks: their format, the play revision (`playRev`), replaying them. Pure |
| `gate.ts` | the stages' gate: Played, Ready, linkable. Pure |
| `checksUi.tsx`, `checks.css` | on the page: the Solver and Checks-and-stage panels (hook panels), the overlays and route on the plan, recording Play, Save as check, the "not played yet" banner; `window.__levelsSolver` |
| `metrics.ts` | (the studio) the movement overlays from the game's walking (`arcFrom`, `flingSpeed`, `JUMP_UP`, `flatJumps`), the ruler's words, the budget (`BUDGET`, `budgetOf`) |
| `hooks.ts` | (the studio) the hook points for parts built apart: the panel slot, Play's recorded path, the stage ("Hook points" below) |
| `intent.ts` | (Studio M7) the plan's intent checks evaluated on a solve (`evalIntent`, `intentProbes`, `withoutPortals`), the solver's route as a run that replays (`routeRun`, `recordedRoute`), the moves off it (`shortcutsOf`). Pure |
| `levelProposal.ts` | (Studio M7) whole-level proposals: the format (`portals-level-proposal`), the roles, `packageProposal` (refuses what doesn't pass), `proposalText`. Pure |
| `planUi.tsx` | (Studio M7) the Plan panel (a hook panel): brief, beats, intended route, the intent checks passing or not |
| `reviewLevel.tsx` | (Studio M7) the role menu beside Copy for Claude, a whole-level proposal in the review panel and its route on the plan, the camera a pin keeps |
| `guide.tsx`, `guide.css` | (Studio M7) the first-room guide: six small cards on the real controls, skippable, remembered in this browser |

- **Look** draws the room as the game does. It is built again about a second after you stop editing (never mid-drag);
  until then the pieces changed since it was drawn show as grey stand-ins, and removed ones as red lines. On this
  machine (SwiftShader) a rebuild takes minutes; on a real GPU, seconds. **Blockout** draws every box flat at once:
  pale takes a portal, dark refuses, the picked ones in the accent, added ones green.
- **Pick**: click a piece in the view, the plan or the outline; shift adds or takes away. **Move**: drag on the plan
  (x, z) or the gizmo (x, y, z); arrows nudge one grid step (shift: ten), PageUp/PageDown move up and down. **Size**:
  the plan's handles (x, z), bottom and height in the inspector, or any of min/max. **Add**: B or "+ Box" puts a 1 m box
  where you last pointed (on the plan: on top of what is there; in the view: where you clicked). **Duplicate**: ⌘D/Ctrl+D
  (half a metre over, or a metre on the 1 m grid). **Delete**: Delete/Backspace. **Portal**: takes or refuses.
  **Grid**: 5 cm (lines every 50 cm) or 1 m (G). Moves snap the step, not the corner, so a piece off the grid keeps its
  offset. **Undo/redo**: ⌘Z, ⇧⌘Z.
- **Ghosts** on the plan, against the shipped level (a preview of how proposals will look): added green, removed red at
  its old place, moved in the accent with its old place dashed; the outline marks the same with a dot and lists the
  removed; the inspector says "moved from …".
- **Rev**: a short hash of the level's text, shown in the bar; a change list's `base`. Beside it "N changes" (or "as
  shipped"): the count Copy for Claude would send. The bar's **File** menu: Export, Import…, Paste…, Copy level.
- Script handles: `window.__levels` (the store), `window.__review` (proposals.ts).
- **Kits (M4)**: "+ Wall", "+ Pier", "+ Arcade"… in the outline's Kit section add one where you last pointed; its
  numbers are in the inspector (the kit's own fields); it moves (plan drag, gizmo, arrows) by its parameters, sizes by
  the plan's handles when it has a box of its own, and duplicates and deletes like a box. **The side chamber** moves on
  the floor as a whole (its lamps and oculus with it) and its inspector has its size, vault, altar, arch. **Lamps (M8)**:
  "+ Lamp", click one on the plan or in the view, drag it (plan: x, z; gizmo: x, y, z), its colour, strength and height
  in the inspector; the light changes at once. **Props (M7)**: click the mark (plan: a diamond; view: a small mark over
  it), drag it; "stands on" says what it moves with. **Puddles**: drag, "+ Puddle", double-click to take one away.
  **Dressing**: a kit piece's "grown over / bare". Script handles: `window.__levelsKits`.
- **Paint (M5)**: P (or Paint in the strip over the 3D view), then click a piece in the view or the plan: it takes
  (pale) or refuses (dark) a portal, as the brush says (Alt: the other). "face" paints only the face clicked (`faces`).
  A kit piece's paint is its `refuse`, forcing all its boxes; the side chamber is its code's. Each click is one undo step.
- **Fit (M5)**: F; under the cursor in the 3D view, the oval a portal of the chosen size ([ and ]) would land as:
  green fits, amber squeezed smaller, red refused (the face outlined); the label says which.
- **Routes (M5)**: the foot's badge (`Routes 56/56`) opens the panel: every check of `test/routes.ts` on the level as
  edited, green or red, in its groups, run again a second after you stop editing (not mid-drag, not while playing).
  They are the cistern's routes (`ROUTES_LEVEL`): on any other level they don't run and the badge says "No route
  checks" (that level's own checks are its intent checks and recorded runs). Play stops a run under way (the last
  results stay) and hides the badge; back from Play it runs again if the level changed.
  Click one: its walk, throws and portals on the plan and in 3D; its detail under the list. "red only", "auto", Run.
  On a real GPU a run takes seconds; under SwiftShader, minutes (it shares the CPU with the renderer).
- **Play (M6)**: Play in the bar (⇧-click: with the power already yours). The game itself in the 3D view (the panels go):
  from the level's start, the opening skipped, the lure where the level has it, hands, Q, the throw, the door loop,
  the triggers (a line said shows at the top). Click the view to capture the cursor; Esc lets it go, Esc again (or
  "Back to editing") and you are editing again, the level, the view and undo as they were. The game reads the working
  copy, so an edit plays at once. While the game builds its room a "Building the room to play" card covers the view
  (a minute under SwiftShader); Play draws at the game's own pixel budget (about 2.2 million pixels), and Play in the
  bar reads Stop meanwhile. Triggers arm once the visit is set up (none fires from the Scene's first frames).
- **The story (M6, M9)**, the outline's Story section: **Where you start** (drag the arrow on the plan; facing in the
  inspector), **The lure** (drag the ring), **Views** (drag a camera dot, its target when picked; "Look from it", "Set
  from the camera", "+ View from here"), **The door loop** (its doorways, slab and timing), **Triggers** ("+ Trigger";
  drag the volume on the plan, its corner to size it; in the inspector its height, when, looking where, how often, and
  its actions: a line, a moment, or (Studio M4) a clip played on the level's pieces, with Try to hear it now and "Open in
  Animations" for a clip, in this level at its pieces: "Clips in a level" above). "Place in view" puts
  the picked spot or trigger on the next floor you click in the 3D view.
- **The studio**: the level picker, New level, the blockout tools, Play from here, Metrics, the budget: "The studio" below.
- **Agents and onboarding (Studio M7)**: the Plan panel, the role menu, whole-level proposals, pins with their camera,
  the first-room guide: "Agents and onboarding" below.
- Not yet: Before/after on a held key (Try it does the job);
  a pin's text in the 3D view (its number shows there, the text in the panel).

## The level registry

`levels/index.json` lists every level of the game, one a line (so a diff shows the level that changed), written by
`indexText` (`src/ours/levels.ts`):

```jsonc
{ "format": "portals-levels", "version": 1, "start": "cistern", "note": "…",
  "levels": [
    { "id": "cistern", "label": "Cistern", "style": "cistern", "stage": "Polish", "hidden": false, "links": [] },
    { "id": "stair-hall", "label": "The stair hall", "style": "cistern", "stage": "Blockout", "hidden": true, "links": [] } ] }
```

- **A level is 1 to 3 rooms in one file**; a longer journey is several levels, linked: a chain first (a hub later), each
  level's line naming where its doorways lead (`links`, below: "Links between levels").
- **The game bundles every level file** (`bundledLevel(id)`: esbuild takes `levels/*.level.json` by a pattern), so a new
  level is one file and one line, no fetch, no CSP change. It opens in `start` (the cistern), which plays exactly as
  before. **Any level plays by its id in the address: `?level=<id>`** (main.tsx: `levelFromAddress`, then
  `levelSlot.ts putLevel` before anything is built). An unknown id, or none, is the cistern.
- **`hidden: true`**: the level ships but the game never leads to it; only `?level=<id>` plays it. Every new level is
  hidden until the owner says it is ready. (Its file is in the public bundle all the same: hidden is not secret.)
- **One level slot.** The game has one level in play at a time, in world.ts's `CISTERN_ROOM` and `CISTERN` (named for
  the first level; they hold whichever is in play). `levelLive.ts fillRoom(level)` fills them in place (the room's name
  becomes the level's id, its style, boxes, light, air, start), `applyLevelLive` the spots (a level without the
  cistern's spots gets ones derived from it: `spotsFor`; the code's cistern spots it lacks are put far away, so the
  cistern's own content never shows up there), `levelStory.ts` the spots, door loop and triggers. The Levels page edits
  the level in the same slot. Switching levels on the page saves, sets `#level=<id>` and reloads (fresh module state).
- `stage`: Plan → Blockout → Played → Look → Light → Sound → Polish → Ready (`STAGES`), in the file and in its index
  line; the inspector's empty state sets it. The Ready gate (the solver's) reads it. A file without one (the cistern's)
  stands at its index line's stage (`stageFor`: the file's, else `levels/index.json`'s, else Blockout); past Played
  with no run recorded on this revision, the page only says so, quietly ("No run recorded in Play on this revision
  yet"), and Save as check never lowers the stage.

## Links between levels (Studio M6)

The owner: levels join in a chain first (a hub later), one to three rooms a file; a level not finished ships hidden; with
no link, the cistern's door loop and its door copies look and behave exactly as before.

**In the registry.** Each level's line in `levels/index.json` lists the links out of its doorways:

```jsonc
{ "id": "cistern", …, "links": [{ "from": "cistern:exit", "to": "vestibule-test:entry", "oneWay": true,
                                  "flag": "test", "note": "The proof of links: only with ?links=test; …" }] }
```

- `from`, `to`: `"<level>:<doorway>"`, a doorway being a spot with `pos`, `normal`, `width` and `height` (the door loop's
  `exit` and `entry`). `oneWay`: the game treats every link as one way for now (`false` is read the same); the way back is
  the doorway you came in by, while its slab stands open (below). `note`: free text.
- `flag`: the game follows the link only with `?links=<flag>` in the address (several: `?links=a,b`). The shipped game
  has none, so it follows no link. The proof is flagged `test`.
- `src/ours/levelLinks.ts` reads them (pure: the registry, the flags, the doorways, the match, the landmark, the gate's
  findings); `src/ours/linkCrossing.ts` crosses them in the game.

**Crossing (the game, `linkCrossing.ts`).** The game holds one level at a time (`levelSlot.ts`); a link swaps it:

- Through a linked doorway you see a dark vestibule: the door copies shut it with a dark card where the room beyond would
  be, the doorway draws no view of its own, and the lens doesn't focus through it. (Drawing the next level in the copies
  needs two levels' meshes, lights and shadows held at once: not done.)
- Within 10 m (`LINKS.prepare`) the next level is made ready: its file is bundled (no fetch) and its boxes are built.
- Walking in, the view goes dark over the last metre (a DOM veil, `#link-veil`, from 0.6 m inside the threshold to just
  short of the crossing plane).
- Over the plane where the door loop's portal hangs (0.6 m out), the swap: your place, look and speed are carried through
  the two doorways as through the door loop's pair (the landmark: the same place relative to the doorway), the next level
  is put in the slot and the scene built again for it (`index.tsx SceneSlot`, by a key). Its first frames are held, its
  shaders compiled behind the dark (`compileAsync`, at most 6 s), then the dark lifts over 0.6 s and the keys you hold and
  your speed come back: only the keys still held then (a keyup or the page losing focus in the dark is watched from the
  crossing), so a key let go in the dark doesn't come back stuck.
- Arrived, the slab behind you waits and shuts as in the door loop; until it moves, walking back out through it takes you
  back to the doorway you came from.
- `window.__links`: the state, the log (prepared, through, back, warm in ms, clear) and the level in the slot.
- Only in the game (`main.tsx enableLinks`), never in the Levels page's Play. With no link followed, nothing in
  `linkCrossing.ts` runs.

**Doorways must match.** Both ends exactly the same size (width and height) with the same outside: the stair kit
piece standing at the doorway (`wall`, `sill`, `run`, `rise`, `steps`, `ground`, and its width and height). The crossing is
seamless only where the two vestibules are the same. On the Levels page's graph, **Copy X's vestibule here** copies the
other end's doorway size and stair onto the open level's doorway, leaving it where it stands (`copyVestibule`).

**Who may link to whom** (`gate.ts linkProblem`, `levelLinks.ts linkFindings`): both levels and doorways must exist, the
doorways match, a level can't link to itself (its own loop is its `door-loop` link), and a shown level may link only to a
level at Ready (with the solver's facts, Ready's own gate must pass too). Hidden to hidden is allowed, for testing, and so
is a flagged link (an info, not an error). The check (`levels-links`) runs the same.

**The Level graph** (`src/levels/graph.tsx`): the **Level graph** panel on the Levels page counts the levels and links, the broken ones in red, and **Show the level graph** opens it in a dialog: every level as a node (its plan: the boxes'
footprints, its doorways marked; its stage, hidden, and its budget bars), in chain order from `start`, the links as
edges in the gutter (a test link dashed amber; a broken one, or one to a level not at Ready, red). Click an edge: both
doorways side by side (sketch and facts, the differences in red), the findings, and the copy-the-vestibule buttons when
either end is the open level. **Open** on a node opens that level.

**The proof, `vestibule-test`** (hidden, Blockout; a 12 × 10 m room from the New level template, the cistern's stair
outside at both doorways, its own door loop). With `?links=test`: out through the cistern's exit into its entry, and out
through its exit into the cistern's entry.

## Budgets (Studio M6)

Each level is held to what it may cost (`src/levels/budget.ts`): triangles, texture memory on the GPU, draw calls, and
the download. Left out, the defaults, which are the cistern's own estimates with about a quarter more room:

| Key | Default | Cistern now | Gym | vestibule-test (its own budget) |
| --- | --- | --- | --- | --- |
| `tris` | 400,000 | 308,374 | 131,888 | 131,396 / 200,000 |
| `textureMB` | 520 | 418.3 (155 of it the side chamber's carvings) | 189.3 | 189.3 / 360 |
| `draws` | 90 | 71 | 29 | 32 / 45 |
| `downloadMB` | 62 | 48.2 | 27.3 | 27.3 / 45 |

- A level sets its own in its file: `"budget": { "tris": 200000, "textureMB": 360, "draws": 45, "downloadMB": 45, "note": "…" }`
  (after `look`). Going over one is accepted only with a note for that key: `"over": { "tris": "<why>" }`.
- What a level uses: what its file names (refs.json's `level:<id>`: props, lines, clips), its style's code and textures,
  what the game carries in every level (the hands, the sounds, the voice), what code places in that level by its id (the
  cistern's dressing), and a special piece's code (the side chamber's carvings). A prop's model counts once per piece.
- The numbers are estimates made the same way for every level: boxes at 12 triangles; models from their glTF accessors;
  textures at the High tier's size (2k), 4 bytes a pixel plus a third for mips; draw calls as the studio's foot line
  estimates them. In the browser the cistern measures about 620k triangles and 190 MB of textures (RESEARCH.md §20): use
  them to compare levels, not as the GPU's own count.
- The check (`levels-links`, `tools/checks/60-links.mjs`, which builds and runs `tools/links.ts` with the fresh refs) gives
  each level's numbers (notes), an accepted exception as a note, and going over without one as an **error**, which stops
  a release. It writes `levels/budgets.json` (don't edit), which the Levels page bundles: the graph's bars show the
  numbers of the last check before the page was built. Rebuild the page after a check.
- `node tools/links.cjs [--json]` (from `port/`, after `npx esbuild tools/links.ts --bundle --platform=node --format=cjs
  --alias:three/webgpu=three --outfile=tools/links.cjs`) prints the links and the budgets.

## Styles

A level's `style` (`"cistern"`, the one style so far) is its **look**, and since Studio M5 the look is **data**: a style
table, `data/styles/<style>.json` (table `style-<style>`, schema and reader in `src/ours/styles.data.ts`; DATA.md). It
holds, by group:

| Group | What | Read by |
| --- | --- | --- |
| `light` | the sun's colour, strength and softness; the sky's fill (above, below, strength); the sky seen in the holes (low, high, glow); the shafts' colour and strength; the air (tint, haze); the draught in the plants; the exposure; a new lamp's colour and strength | `roomFromLevel` (level.ts `withLight`) fills the level's room light from it; `+ Lamp` on the page |
| `water` | puddle roughness, the holes' soft edge and disc in the water, the holes' sky in a puddle (r, g, b), the drops' ripples under the holes, lamps seen in the puddles | room.tsx |
| `shafts` | a shaft ends on what it lands on, clear near the eye, soft sides | fx.tsx |
| `dust` | real dust only in the beams, discs at the lens, their brightness, glints, glow in shade | fx.tsx |
| `sky` | clouds, the sun through the leaves | room.tsx |
| `sound` | the echo its sounds go into (`cistern`, `hall`), and the sounds of a level in the style that has none of its own | levelSound.ts |

A level gets all of it by naming its style; its file keeps only what is its own (the sun's **direction**, where its
holes are; the bounce, lamps, shadow reach and the rest). It may override a few values with **`look`**, the same paths as
the style (`"look": { "water": { "ripples": 0.5 } }`), deep-merged over it; a path the style doesn't have is a problem
(`levelProblem`, the check). A file from before (its room light written out, `fill`, `sky`, …) still works: those count
as its own look. `tools/levelStyle.ts` moved the cistern's and the gym's (each identical to the style, so both files lost
them; the light they build is the same, number for number) and the Levels page does the same to a copy kept in the
browser (store.ts).

The game asks `lookOf(room)` (styles.data.ts: the style's live values with the level's `look` over them; `null` for the
game's own rooms, the hall, gallery, court, night and stair hall, whose looks stay in code). `styleOf(room)` still picks
the code branches no table holds (the stone and its wear, the door copies, the doorway air in doorAir.ts, wading, the
plants). Tuned live (the Levels page's Style panel, or an open page through the studio link), the light follows at once
(`styleLive.ts`: the room's light again, room.tsx's lights set again); what is built into the shaders follows when the
room is next built (the Levels page builds it again a second after; the game on its next room build).

What is **content**, not look, follows what the level holds (`levelHas(level)` in `levelLive.ts`): the side chamber
(a `special:side-chamber` piece), the door loop and its door copies (a seamless-pair link), the entry slab (an
`entryDoor` tagged piece), the lure (`spots.lure`). The opening plays only in the start level (`isStartLevel`). The
dressing by code (moss, the cistern's own plants and pipes, its env props) stays the cistern's by its id; a copy of the
cistern keeps its pieces, lamps and props but not that code-placed dressing.

A second style is: its file (a copy of `data/styles/cistern.json`, its values changed), a line in `STYLE_TABLES`
(styles.data.ts), its kit in `blockout.ts STYLE_KIT` (wall and slab thickness, a room's height, a doorway's size), and
its branches where the look is still code (search `styleOf(`).

## Sounds (Studio M5)

A level's placed sounds are its file's **`sounds`**, a list of pieces with ids (`LevelSound` in level.ts), played by
`src/ours/levelSound.ts` (its plans, pure and tested, in `soundPlan.ts`). Two kinds:

- **emitter**: a sound in the room. `at` (a point) or `under` (`holes`: ids of roof holes, the cistern's `collapse`,
  `oculus`, … or a level's own axis-1 openings; `weights`, a share each; each sound lands on the floor there or in the
  pool's water); `files` (`sound:` ids; a set is each of its files, one picked each time); `play`: `"random"` (the
  first after `first` s, then every `interval` [from, to] s; `again`: a `chance` of a second right after, `after`
  [from, to] s) or `"loop"` (one file, from a random point in it); `gain` and `pitch` ranges (drawn each time);
  `distance` (`ref` m at full level, `rolloff`, `max` m; an HRTF panner, inverse distance); `wet` (its send into the
  echo); `group` (its mixer group: `MIX_GROUPS` in mix.data.ts, which stay as they are); `fade` (s, fading in as it
  starts).
- **zone**: a box (`min`, `max`; none: everywhere) and what it brings while your feet are in it: a `bed` (a `sound:` id,
  looping, at `gain`, in its mixer `group`, fading over `fade` s as you come and go), the echo (`reverb`: `cistern` or
  `hall`, `wet` a factor on its level), a `lowpass` (Hz: the bed through a filter, as from the next room). Where boxes
  overlap the highest `priority` wins.

The cistern's drips and its bed were code (ours/cisternSound.ts, index.tsx's CisternEars); they are its file's `bed`
(a zone without a box) and `drips` (an emitter under the collapse and the oculus) now, and sound the same: `test/sound.ts`
runs the old code and the new on one clock with the same random numbers into an audio graph that writes everything
down, and every drop (time, file, place, pitch, level, panner, echo send, group), the fades, the echo and the bed come
out equal. A level with no `sounds` of its own plays its style's (`sound.sounds` in the style file: the same two); New
level copies them into the new file. A level that plays them: the game mounts them (index.tsx `LevelEars`) in the level's
slot, on the first key or click, as before.

On the Levels page (`src/levels/soundUi.tsx`): the outline's **Sounds** lists them (S solos one, M mutes it, heard at
once while you Play), with **+ Emitter** and **+ Zone**; picked, the inspector has a control for each field
(`SOUND_FIELDS` in soundPlan.ts: a field added there is a control); on the plan an emitter's point is a dot you drag
(its full-level ring when picked), the holes it falls under are outlined, a zone's box drags and its corner sizes it; in
the 3D view the zones' boxes and the emitters' points. **Play is the audition**: the game plays the working copy's
sounds. A level showing its style's sounds makes them its own with its first edit.

## Voice lines (Studio M5)

Every line a trigger can say is in **`data/voice.json`** (table `voice`, `src/ours/voice.data.ts`; DATA.md), by the id
its `say` names: `file` (a `voice:` id), `transcript` (the caption), `duration` (s), `words` ([word, from, to] s, from a
local speech recogniser: check by ear before relying on them), the `gain`, `wet` and `duckFor` it is said with when the
trigger doesn't say, and its queue rules, Portal 2's:

- `queue` (true): over a line that is sounding it waits for it to end, at most `queueTimeout` s, then is dropped;
- `skipIfBusy`: over another line it isn't said at all;
- `interruptAfter` (s, optional): queued this long, it stops the sounding line and is said;
- neither `queue` nor `skipIfBusy`: said over it.

A trigger's `say` goes through the queue (`moments.ts` `sayLine`, `voiceQueue.ts`), so two lines never collide; the lines
the game's own code says (the opening's two, the marvel, the finding) still play when that code says them, and the queue
hears them (they count as sounding). The cistern's `t-weird` plays at the same moment with the same numbers
(`test/sound.ts`). A look trigger may give up: `"look": { "toward": "entry", "dot": 0.6, "timeout": 12, "fallback": [ { "say":
"weird" } ] }` plays its `fallback` instead after `timeout` s of everything else holding without the look (once, as
`once` says). A line whose `file` the asset catalogue doesn't have (an edit, a table sent live) is skipped with one
console warning when it is said, not thrown in the frame loop (`moments.ts voiceUrl`, `test/voiceFile.ts`); the trigger
menu and the queue's lookup of the game's own lines are made again when the voice table changes. Captions: off unless asked for (`?captions` on the game's address): each line's transcript, low in the
middle, while it sounds (`src/ours/captions.ts`). On the Levels page the **Voice lines** panel lists every line (Try says
it through the queue; each line's level, echo, duck and queue rules from the table's schema), and Play shows what a
trigger said (its transcript).

## The studio: New level, the blockout tools, Play from here

**The level picker** (the level's name in the bar): every level of the registry and those made in this browser, with
their style, stage, hidden, "made here" and "edited here"; click one to open it (the page saves and reloads on it).
**New level…** opens the dialog:

- **Blank**: a 20 × 20 m floor under the sky, where you start (south, facing north) and one doorway out (a short wall
  with a doorway and its stair, on the north). Draw your rooms on it.
- **Room**: a closed 12 × 10 m room, 5 m high, of the style's kit pieces (floor, four walls, a roof slab with a hole for
  the sun), a doorway in on the south and one out on the north, each with its stair outside.
- **Copy of…**: any level as it stands, under a new id (its room renamed).

Its name gives its id (lower case, a letter first, letters, digits and dashes; not a room's name, not taken); the
style (one so far). **Where you start (`room.start`), the way in (`spots.entry`) and the way out (`spots.exit`) are in
every level and can't go**: an edit that loses one, or deletes a doorway's stair (`keptIds`), is refused and the foot
line says why. They move like anything else.

A level made here lives in this browser (`portals-levels-new` remembers it was made here and how it was made;
`portals-levels` its working copy; `portals-levels-open` the level open last). **To send it:** Copy for Claude sends the
**whole level** and how to add it (over 8,000 characters it saves `<id>.level.json` instead); File → Export saves the
file. **To add it (an agent):** `node tools/addLevel.cjs <the file or the pasted text> --write` from `port/` (build:
`npx esbuild tools/addLevel.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/addLevel.cjs`).
It checks the level (it builds, has its start and ways in and out, a free id), writes `levels/<id>.level.json` through
the one writer and adds its line to `levels/index.json`, hidden; without `--write` it is a dry run. With `--replace`
(a level already there) its index line keeps its `stage` (unless the file sets one), its `links` and whether it is
hidden; `--shown` shows it (`test/intent.ts`: the cistern replaced stays Polish and shown). Then build the game
and the Levels page and check it at `?level=<id>` and on the page. After that the owner's edits to it travel as change
lists like the cistern's.

**The blockout strip** (over the 3D view, under the paint strip). Axis-aligned boxes only; every tool is an edit of the
level file (one undo step, kept, exported, a change list).

| Tool | Key | What |
| --- | --- | --- |
| Draw room | R | drag a rectangle on the plan (0.5 m snap, 1 m on the coarse grid): the room's floor (left out where a floor already lies under it at that height), four walls of the style's wall kit, the roof of its slab kit; its group `room-N`; the level's `inside` grows to hold it |
| Push/pull | U | drag a face in the 3D view along its normal (the face under the pointer is outlined): a drawn room's wall moves out or in and takes its room with it (the walls either side, the roof, the floor, and the stairs, openings and spots along that wall); any other box or wall/slab/cornice kit face sizes that piece |
| Doorway | C | click a wall in the 3D view or on the plan: a doorway of the style's size cut in it (the wall split either side and over it; the first part keeps the wall's id); ⇧-click: a window (a sill 1 m up) |
| Ruler | T | drag on the plan: the distance in metres, run-jumps and walk-jumps |
| Play here | H | Play from the cursor (the last spot you pointed at, the cross on the floor), facing the way the camera faces, the power already yours. Esc comes back to editing **with the camera where it was** (kept when Play starts, put back once the editor's room is built again: `viewBack` in play.tsx; the view menu shows it as "Where you were"); a fall (under −8 m) drops back to editing with the cursor where you last stood |
| Metrics | M | at the cursor, facing the camera's way, by the game's own walking (`simBody.ts`, the numbers in `movement.ts`): the walk-jump and run-jump arcs (green, orange: where they land against the real boxes), the step-up (0.36 m) and jump-up (1.61 m) rings, the fling out of a wall portal from a drop of N m (violet; √(2gh), at least 2.2 m/s); on the plan, the two jumps' reach and the arcs. "A portal fits here" is the Fit ghost (F) |

Esc goes back to Select. **In the inspector**, under the picked pieces: duplicate ×N (along x, z or up, each its own size
plus a gap on from the last), mirror (a mirrored copy across the cursor's x or z; box, wall, slab, cornice, pier and prop
pieces), align (min, middle, max on the axis chosen) and distribute (three or more), snap (props down onto the floor
under them; a picked lamp 0.4 m off the nearest surface). **In the outline**: search by id, kit, kind, group, tag or
note (words all match); beside each group **hide**, **solo** (only it) and **lock** (shown, not picked): on the plan
and in Blockout; Look draws the whole level. **The budget** (the foot line): boxes, draw calls (estimated), lamps and
props against limits set from the cistern's own numbers with room to spare (700 boxes, 90 draw calls (the cistern
measures about 70; the estimate gives it 71), 8 lamps, 40 props); amber past 80 %, red past the limit.

## Hook points (for parts built apart from the page)

`src/levels/hooks.ts`; on the page `window.__levelsHooks`.

- **A panel slot**: `addPanel({ id, label, render, open? })` puts a collapsible panel in the right-hand column under the
  review, in the order added (`render` is React; it may use the store). Adding the same id again replaces it. Panels
  start closed unless `open` says otherwise (`true`, or a function asked each time, such as Plan and Solver open when
  the role is Build, Models when it is Finish); opening or closing one is remembered in this browser
  (`portals-levels-panels`). The column scrolls rather than squeezing: the inspector keeps a readable height, an open
  panel its own up to most of the window (then it scrolls inside).
- **Play's recorded path**: every Play (Play, ⇧Play, Play from here) is recorded: `{ level, rev, from, path, t, ended,
  power }`, the feet every 0.1 s while the game is live, `ended` "stopped" or "fell". `onPlayEnded(f)` hears each run;
  `lastRun()` is the last.
- **The level's stage**: `stageOf()`, `setStage(s)` (an edit of the file's `stage`, undone and exported like any other;
  the inspector's stage select goes through it). `setStageGate(f)`: the Ready gate (`checksUi.tsx`) may refuse a stage,
  `f(stage)` returning why (the foot line says it, the stage stays).

## Kits, the side chamber, props, lamps and dressing (M4, M7, M8)

**Kits** (`src/ours/kits.ts`). A kit piece is `{ id, group, kit, kind?, min?, max?, refuse?, floorAt?, seeThrough?,
params, dress?, note }`; `expandKit` makes its boxes from them, in order. Its portal flags: the kit's own rule (blocks,
trim, hidden and paper-thin floors refuse; a stair refuses all over) unless the piece says `refuse: true` or `false`.
The kits and their parameters (each field's meaning is in `kits.ts`, and on the page as the inspector's labels):

| Kit | What | Parameters | In the cistern |
| --- | --- | --- | --- |
| `wall` | A wall with bays: cut at its pilasters' edges (its bays from a row of pilasters, or numbers), its top band under the cornice its own box. | `min`, `max`, `kind`, `bays`, `band`, `floorAt` | wall-w, wall-e-n, wall-e-s, wall-n-top … (17) |
| `pilasters` | A row of pilasters up a wall's face, each a shaft, a base and a capital; the walls that name it are cut into bays round them. | `at`, `axis`, `face`, `inward`, `y0`, `top`, `half`, `depth`, `floorAt` | pilasters-w, -e, -s, -n |
| `slab` | A slab (a roof, a floor) cut round its holes: the room's openings by name, so the sun comes down through each. | `min`, `max`, `kind`, `holes` | roof |
| `cornice` | A moulding round the four walls of a room, under its roof. | `min`, `max`, `depth` | cornice |
| `stair` | Outside a doorway: its sill, a stair up to the ground beyond, cheek walls either side. Takes no portal. | `pos`, `normal`, `width`, `height`, `steps`, `rise`, `run` | exit-stair, entry-stair |
| `gallery` | A deck along a wall on a row of piers, lintels under it, beams over it, a parapet along its edge. | `x`, `wall`, `front`, `piers`, `beams`, `walk`, `deck`, `top`, `parapet`, `roof` | gallery |
| `arcade` | A row of heavy piers on bases (to the roof, or some under a lintel's cap). | `x`, `piers`, `walk`, `top`, `low.from`, `low.top`, `low.cap` | arcade-w, arcade-e |
| `balcony` | A balcony on corbels high on a wall, a low parapet round it, a plinth on it. | `x`, `z`, `top`, `corbels`, `plinth` | shrine |
| `beams` | Beams side by side under a ceiling. | `at`, `axis`, `across`, `y`, `half` | nave-beams |
| `pier` | One pier on a base, standing on the floor. | `at`, `size`, `y`, `base`, `kind` | (new ones) |
| `prop` | A scanned thing (a jar, a drum, a fallen stone). With no `kind`: no boxes, no collision (every cistern prop). With a `kind` (below): its model's box. | `file`, `part`, `height`, `across`, `at`, `yaw`, `tip`, `sink`, `wet`, `flush`, `stone`, `aged`, `on` | jar-1 … stone-8 (22) |

A wall's `bays` may name a `pilasters` piece: move the pilasters and the wall is cut round them again. The roof's
`holes` name openings: move a hole on the plan and the roof is cut round it again, its shaft and the lamps `on` it
follow. The kit pieces' numbers are the code's own (float tails kept), and `test/level.ts` proves the file still makes
`cisternFromCode()`'s 308 boxes, `Object.is` for every number, in order; the cistern was converted once by
`tools/levelKits.ts` (it checks every kit against the run of raw boxes it replaces before writing; it refuses a file
that already has kits). Raw boxes still work everywhere: the floor, the block, the slab, the ledge, the skirting stayed
raw (the code made them one at a time).

**How to add a kit**: in `kits.ts`, write `expand(p, ctx)` (its boxes from `p.params`, `p.min`/`p.max`, in a fixed
order; `ctx.level` to read another piece, as a wall reads its pilasters), `fields` (each `{ at, label, type, axis }`:
`at` is `min`, `max`, `kind`, `floorAt` or a params key, `a.b` for nested; `axis` is what moving the piece shifts:
0, 1, 2, `"xz"`, `"xyz"`), `make(at)` (a new one where you pointed), `label`, `about`, `palette: true`; add it to `KITS`,
`KitName` and `PALETTE`. Nothing else: the page, moves, duplicates, the plan and the file's key order come from the
fields. To replace existing boxes with it, extend a conversion tool like `levelKits.ts` that checks the expansion
against the boxes first, and `test/level.ts`.

**The side chamber** is a special piece: its boxes and look are its own code (`src/ours/sideChamberKit.ts`, a copy of
world.ts's frozen `SIDE` and `sideChamber()` made from parameters; `sideChamber.ts` draws it from `CISTERN.side`, which
world.ts makes from the piece). Its `params`: `centre` [x, z], `inradius`, `wallTop`, `courses`, `course`, `altarTop`,
`hole` (the oculus's half width), `walk`, `roof`, `arch` { `from`, `z`, `y`, `spring`, `lintel` }, `stela`. Moving it on
the page moves its centre (on the floor; the arch stays in the hall's wall, its passage longer or shorter), its three
lamps and its oculus (`on: "side-chamber"`), and the room's inside out to its far wall.

**Props** (M7) are prop pieces (`kit: "prop"`, group `props`), placed by `cistern.ts` from the level in the file's order
(`levelLive.ts liveProps`). `on` names the piece one stands on (the gallery's jar, the shrine's, the ledge's two): it
moves with it. A new model needs its `assets/cistern/<file>.gltf.json`. The code's list, frozen, is
`src/ours/propsFromCode.ts`; `tools/levelProps.ts` wrote them in once and `test/level.ts` checks them number for number.

**Prop kinds** (Studio M3). `file` is a cistern file's stem (`jar`, as before) or any catalogue model by id
(`"model:vase"`: loaded from its registry file, `src/shared/modelImport.ts propUrl`). A prop piece's `kind` says what
the game does with it; the behaviour is in the level, not the mesh:

| `kind` | Collision | Portals |
| --- | --- | --- |
| (none) | none (all 22 cistern props: unchanged) | no |
| `static` | one box: the model's bounds as placed (height or across, tip, yaw, sink, flush), or the hand box in its import record | refused |
| `portals` | the same box | land on it (only for a model whose record says `portals: true`) |
| `pickup` | none (the game has no general pickup yet: the knife's is a scripted moment; this marks it for one) | no |
| `hands` | none, and not drawn by the props code: the hands draw it (the knife where it lies, at the prop a knife clip's `pickup` slot binds; `"file": "model:knife"`) | no |

`drawnAsProp` (modelImport.ts) is the one test cistern.ts makes. There is no `physics`: the game's collision is boxes and it has no physics engine; the check refuses it. A model whose
record says `collision: "none"` (dressing, things in the hand) gives no box whatever its kind. The box is one `hidden`
box (it collides and takes portals by its flag, nothing draws it), made by the `prop` kit in `kits.ts` from
`modelImport.ts propCollision`, so the game, the solver and the routes see it like any other box; the solver needed no
change. `test/props.ts` proves the box is where the cistern draws the model (24 placings, under 1 µm), that the cistern
still makes its 308 boxes, that the solver stands on a static prop and jumps up to it, and that a `portals` prop adds
portal spots (259 → 261 in its test room).

**The asset drawer** (`src/levels/assetDrawer.tsx`, a panel, "Models"): every placeable catalogue model (shipped,
viewable, with an import record) with its thumbnail (`assets/thumbs/`, MODELS-SKILL.md §10) and real height; search by
name or id. Drag one into the 3D view and it lands on the surface under the cursor (the game's own raycast: on a floor
or a top it stands there and is `on` that piece; against a wall it stands out from it by half its size), as a prop
piece with `kind: "static"` (or none for a model without collision), one edit (undo takes it back). A click places it at
the plan cursor. The prop's inspector shows its thumbnail, kind, box, the import record and **Open in Models ↗**
(`models/#model=<id>`). The Models page's **Used in** lists it once `node tools/refs.mjs` has run (the release runs it).
Shared files it touches, each a small change: `extras.tsx` (mounts `DrawerInCanvas`), `kitsUi.tsx` (the prop inspector
shows `PropModel`), `kits.ts` (the prop's box; props skip the kit's refuse rule), `cistern.ts` (loads `model:` files,
applies a record's `rot`).

**Lamps** (M8) are `room.lamps` (and `room.bounce`), as before, now with `on` (the hole whose light it is, or the side
chamber). The game sets its lights from them every frame, so a lamp's edit shows at once; adding or removing one
rebuilds the room. **Puddles**: `room.puddles` (`tools/levelPuddles.ts`).

**Dressing** (M7): the code still grows the plants, ivy, moss, debris (plants.ts `cistern()`, `cisternMoss.ts`,
`envprops.ts`), but each run of it names the pieces it grows on (`g.piece([...], axes, …)`, `dressRun`, from
`levelLive.ts dressOf`). For the shipped level nothing changes (the same calls, the same random numbers). A piece that
says `dress: false` (the inspector's "bare"), or is gone, loses what grew on it, and the random numbers it drew stay drawn
so everything else grows the same. A moved wall or arcade takes its growth with it (across the wall's face); runs that
read a spot the level says (the gallery's front, the piers, the block, the shrine, the ledge, the holes, the side
chamber) follow by themselves, since `levelLive.ts applyLevelLive` puts the page's level into `CISTERN` and
`CISTERN_ROOM` in place.

**What stays in code, and why**: the materials and styles (the stone, the floor's puddles, the walls' wear are TSL
shaders chosen by a box's `kind`; `kind` is per piece and editable, but the look per kind is code; making it data needs a
material system, and the look must not change); how dressing grows (its density, kinds and random seeds are tuned by
eye; only where it grows moved to pieces); the side chamber's look and its geometry's steps; the far trees beyond the
doorways; the room-name branches in room.tsx for the sky, wind and leaf light (one number each per room, the look). No
auto bounce lamps (they would change the look).

## Change lists, proposals and pins (M2, M3)

### The format: `portals-level-changes`, version 1

```jsonc
{
  "format": "portals-level-changes", "version": 1, "level": "cistern",
  "base": "0ad5e7",                    // the rev of the level it was made against (the bar shows it)
  "by": "agent", "title": "A way up onto the block", "why": "…",
  "views": [ { "id": "p1-block", "label": "The block and the drum", "position": [-1.6, 2.3, -2.2], "target": [-5.2, 1.5, -6], "fov": 60 }, "c-whole" ],
  "changes": [
    { "id": "ch1", "op": "set", "piece": "block", "path": "max.1", "from": 3.2, "to": 2.95, "why": "…" },
    { "id": "ch2", "op": "add", "piece": { "id": "drum-1", "group": "floor", "kit": "box", "kind": "accent", "min": [-4.3, 0.7, -6.35], "max": [-3.7, 1.15, -5.75] } },
    { "id": "ch3", "op": "remove", "piece": "box-4", "was": { "id": "box-4", "…": "the whole piece as it was" } },
    { "id": "ch4", "op": "comment", "reply": "pin-1", "text": "Lowered 25 cm; see ch1." }
  ],
  "variants": [ { "id": "B", "label": "Without the drum", "drop": ["ch2"] } ],   // optional
  "pins": [ { "id": "pin-1", "on": "block", "at": [-5.3, 3.2, -6], "text": "a bit lower?" } ],   // the owner's, in Copy for Claude
  "review": { "proposal": "#1 \"A way up onto the block\"", "accepted": ["ch1"], "rejected": ["ch2"] }  // Copy for Claude, when one is open
}
```

- Keyed by ids, never by list positions. Change ids are the list's own (`ch1`…).
- **`set`**: one value. With `piece`, `path` is into that piece (`max.1` its top, `min.0` its west side, `refuse`,
  `floorAt`, `params.at.2`); without, into the level (`room.exposure`; a word on a list finds the item of that id:
  `room.lamps.lamp-collapse.intensity`). `from` is the value it expects (left out: the key wasn't there); `to` the new
  one (left out: the key is taken away).
- **`add`**: a whole piece, at the end of the pieces, or right after `after` (a box's index matters to the game, so add
  at the end unless the order means something).
- **`remove`**: by id, with `was`, the piece as it was.
- **`comment`**: changes nothing in the level: a `reply` to a pin, or a note `on` a piece / `at` a spot, optionally with
  the camera to see it from (`view`, Studio M7). Accepted, it goes into the page's pins.
- **Conflicts.** Every change says what it expects (`from`, `was`, no piece of that id for an `add`). Where the level
  holds something else, the change is a **conflict**: shown with both values, never applied by ✓, Accept all or the
  apply tool. A change already true reads as "already so". Changes are checked in order, so a `set` on a piece an
  earlier `add` makes is fine. `base` differing from the level's rev is only a note: each change is checked on its own.
- Written one change a line (`changesText`), so a list reads well in a chat and diffs cleanly.

### How the owner sends (Copy for Claude)

Copy for Claude = `diffLevels(shipped, working copy)`: every piece added, removed, or changed value by value, against
the shipped file's rev, plus the **open pins** and, when a proposal is open, which of its changes were kept and dropped.
A short line of words goes on top. The bar's "N changes / as shipped" counts the same list (story, spots, views,
links and lamps included), so the two always agree. Over 8,000 characters it is saved as a file instead (⤓ always saves one). Pins:
**Pin** in the bar, then click the plan or the 3D view; type the note, Enter. A pin on a piece moves with it. Resolve or
delete it in the panel. Pins live in this browser with the open proposal (`portals-level-review`), not in the level.

### How an agent proposes

1. **Read what the owner sent** (the pasted text or the file): `readChanges` takes it with the words round it.
2. **Either apply it to the repo**, when the owner asked for their changes to ship:
   `npx esbuild tools/applyChanges.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/applyChanges.cjs`,
   then `node tools/applyChanges.cjs <their.changes.json> --write` (from `port/`; without `--write` it is a dry run;
   `--out <file>` writes elsewhere; `--only ch1,ch3`, `--skip ch2`, `--variant B`). It refuses, writing nothing, on any
   conflict or if the result doesn't build, and prints one line a change. Then the checks below.
3. **Or propose**: write `levels/proposals/<level>/<n>.changes.json` (the next free `n`), with a `title`, a `why` the
   owner can read in one go, `views` to look from (an id from `CISTERN_VIEWS` or a camera of its own), and a `why` on
   any change that needs one. Make it against the shipped file and set `base` to its rev (the apply tool's first line
   prints it; so does the page's bar). Answer the owner's pins with `comment` changes (`reply: "pin-n"`).
   **Before offering it:** `node tools/applyChanges.cjs levels/proposals/<level>/<n>.changes.json` must apply it with no
   conflict (dry run), and `test/changes.ts` must pass (it applies and builds every proposal). When it touches a route,
   run the routes on the applied level too (in a scratch copy of the source with `--write`, never in the working
   copy). Never edit the shipped level to make a proposal fit.
4. **Publish**: the release copies `levels/proposals/` to `/portals/levels/proposals/` with an `index.json`
   (`tools/release.mjs`; a file that isn't a change list for its folder's level is left out with a warning). The page
   lists them under **Proposals (n)**, and `/portals/workshop/levels/#level=cistern&proposal=<n>` opens one. A small one
   can also just be pasted in the chat for the owner to Paste.
5. **When the owner accepts it**, their next Copy for Claude carries the accepted changes (they are in the working
   copy) with `review` saying which were kept: apply that to ship it. Keep a proposal file after it ships, or delete it
   by name in the same change: it is the record.

### How the owner reviews

- Open one: **Proposals (n)** in the bar (the published ones: number, title, why), **Paste** or **Import** in the File menu (a change list
  opens as a proposal; a whole level still replaces the working copy), or a link with `#level=cistern&proposal=<n>`.
- The panel under the inspector: the title and why, **Look** buttons for its views (the first is taken on opening),
  variants if it has them, and **one row per change** with ✓ (accept: applied through the edit path, so ⌘Z takes it
  back) and ✗ (drop; ✗ again takes the drop back). A row's text picks its piece. Conflicts are red, with both values,
  and have no ✓.
- **Ghosts** for the changes still open: on the plan, added green, removed red, changed in the accent at its new place
  (a line from the old) with its numbers ("block: top 3.2→2.95"); in the 3D view the same as outlines over everything.
- **Try it**: the level shown with the open changes applied (Look rebuilds it; Blockout at once), not kept and not
  undone; any edit, undo or redo ends it. **Accept all**: every open change, one undo step; conflicts stay.
- **Close** leaves what was accepted in the working copy. Copy for Claude then sends it, with what was kept.

## Agents and onboarding (Studio M7)

The research behind it: research/studio/levels-workflow.md §7 ("A designer and an AI on one level") and §8 P4 (items
15–17), and its "A first new level, end to end". The owner owns the brief, the beats and the puzzle; an agent takes the
role the owner gives it.

### The plan and intent checks (`plan` in the level file; `src/levels/intent.ts`)

```jsonc
"plan": {
  "brief": ["A small room with its way out up on a ledge, too high to climb.", "One portal pair gets you up: see the wall over the ledge, and walk through."],
  "beats": ["Come in from the south: the doorway out is ahead, 2.8 m up, out of reach.", "…"],
  "intended": ["Shoot a portal on the north wall over the ledge (from the floor).", "Shoot the other on a wall at floor height.", "…"],
  "intent": [
    { "id": "needs-pair", "text": "The way out needs a portal pair: no climbing up to it", "kind": "pairs", "min": 1 },
    { "id": "one-pair", "text": "One pair is enough", "kind": "pairs", "max": 1 },
    { "id": "ledge-portal", "text": "The ledge is reached only through a portal", "kind": "portalOnly", "at": [0, 2.8, -3.5] },
    { "id": "no-softlock", "text": "Nowhere to get stuck", "kind": "noSoftlock" }
  ]
}
```

- After `note` in the file (`ORDER.top`), one key a line (`levelText`); optional (the cistern, the gym and the
  vestibule have none, and write back byte for byte). `levelProblem` checks its shape (`planProblem` in level.ts).
- **`brief`**: the owner's two lines. **`beats`**: what happens, in order. **`intended`**: the intended solution as steps
  and portal shots, in words. **`intent`**: what the level means to ask, each `{ id, text, kind, … }`:

| `kind` | Passes when | Fields |
| --- | --- | --- |
| `pairs` | the exit's fewest portal pairs is within `min`..`max` | `min`, `max` (either) |
| `portalOnly` | the place at `at` is reached, and not without a portal (a second solve with every face refusing one: `withoutPortals`) | `at` [x, y, z]: a standing place |
| `reach` | the place at `at` is reached (`expect` true, the default) or never (false) | `at`, `expect` |
| `noSoftlock` | no place you can get to and then not on to the exit | |
| `route` | the solver's shortest route goes into a portal by `by` (words of its way in: `walk`, `run`, `step`, `fall`, `jump`, `wall portal`, `floor portal`) | `by` |

- **The solver evaluates them**: the page's worker solves with the places they name as probes (`intentProbes`) and posts
  `intent` beside the solve (`solver.worker.ts`, kept in checksUi's state); `tools/proposeLevel.ts` and `test/intent.ts`
  do the same. A place is "reached" when the solver has a cell there that isn't among the unreachable ones.
- **On the page**: the **Plan** panel (right-hand column) has the brief, the beats and the intended route as a line each
  (edits like any other: undone, kept, in the change lists: `diffLevels` sends them as `set` changes on `plan…` paths), and each intent check
  with ✓ or ✗ and why, on the level as it stands, a moment after each change (× takes a check out).

### Roles: what the owner asks of an agent

A small select beside **Copy for Claude**, "ask to": **Suggest** (comments only: `comment` changes, pins with a camera,
nothing changed), **Propose** (a change list for review), **Build blockout** (a whole blockout as a level proposal, below;
the plan first when there is none), **Finish** (dress, light and sound the approved blockout as a change list; the boxes,
the route and the intent checks stay). Kept in this browser (`portals-levels-role`). Copy for Claude writes it under its
first line, `What I want from you: <role>: <what that means>.`, then `The brief (the level's plan.brief): …` and, when the
owner rejected a level proposal here, which. With a brief written, Copy for Claude sends even with no changes (a request
about the plan). **An agent reads that line and goes no further than the role**: Suggest never edits the level; Propose
never applies; Build sends a proposal, never writes `levels/<id>.level.json`; Finish leaves the boxes alone.

### Whole-level proposals (`src/levels/levelProposal.ts`, `tools/proposeLevel.ts`)

An agent sends a whole new level for review as `levels/proposals/<id>/<n>.level-proposal.json` (format
`portals-level-proposal`, version 1): `level` (the id it gets), `by`, `role` ("build"), `title`, `why`, `brief`, and
`variants`, one or more on the same brief (A, B…), each `{ id, label, why?, solver, intent, route, shortcuts, found, level }`:

- `level`: the whole level file (its `plan` in it; `stage` Blockout; the recorded route in its `checks`);
- `solver`: its report (version, play rev, reachable, pairs, shots, zero-portal, unreachable and soft-lock counts, the
  route's legs, warnings);
- `intent`: each intent check's result;
- `route`: the recorded route, `{ check, detail }`: the id of a check in the level's `checks` (`route-solver`, `by:
  "agent"`) made by replaying the solver's shortest route in the game's walking (`intent.ts routeRun`: walks, the run-up
  and take-off of a jump, each portal pair's two shots from where the solver saw them, into the way in square on, out,
  and on to where it lands; tried walking, then running), and how its replay went. A real check: the page's worker,
  `tools/solve` and `check.mjs` replay it like a played run. It is an agent's run: it never counts for Played;
- `shortcuts`: the portal moves off the shortest route the agent keeps, `{ move, why }`; `found`: every one the solver
  found off that route (a found one not kept is a warning: change the level or keep it with a why).

**The tool.** `node tools/proposeLevel.cjs <level.json | input.json> [--write] [--out <file>]` from `port/` (build:
`npx esbuild tools/proposeLevel.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/proposeLevel.cjs`).
A level file alone is one variant, A. An input names its variants: `{ "title", "why", "variants": [ { "id": "A", "label",
"file": "a.level.json", "keep": [ { "move": "<part of a move's words, as the dry run prints them>", "why": "…" } ] } ] }`.
It **refuses, writing nothing**, when a variant doesn't read or build, lacks its start, way in or way out, has no brief or
no intent checks, answers another brief than the first, has an id already in `levels/index.json`, when the solver can't
find or reach the exit, when an intent check fails, when the solver's route doesn't replay, or when a kept shortcut is none
the solver found. `--write` writes the next free `<n>` in the level's folder (the file through `proposalText`: each
variant's level as the level writer writes it). The release publishes it with the change lists (`release.mjs`: an
index line with `kind: "level"`, the brief and the variants), and the page opens it at
`/portals/workshop/levels/#proposal=<id>/<n>`.

**The owner reviews it** (`reviewLevel.tsx`): **Proposals** in the bar lists it under **New levels** (rejected or added
ones say so). Opening one puts its variant A in this browser as a level made here (`store.keepLevel(…, fresh)`) and the
page starts again on it (`#level=<id>`): the review panel has the brief, the why, the variants (**B** opens B in A's
place; edits to A go, after a confirm), **Play A** (the page's Play, from the level's start), its views, the solver's
report as sent, the recorded route (drawn on the plan in the pin colour with each shot's aim; "on the plan" turns it off),
the intent checks twice (✓/✗ as sent, then as solved here on the level as it stands), and the shortcuts kept with their
whys. The live solver, the Plan panel and Checks and stage work as on any level. **Accept A** keeps it here as a hidden
level (the level menu lists it, "made here") and Copy for Claude then says `I accepted proposal <id> #<n>, variant A, as
sent: add it with node tools/addLevel.cjs levels/proposals/<id>/<n>.level-proposal.json --variant A --write` (or, edited
since, sends the level as it stands, to add as any new level). **Reject** forgets it in this browser and goes back to the
start level; the next Copy for Claude says it was rejected. A proposal opened while its level is already in the repo
opens that level with the proposal beside it as the record. **Opened again** (the menu, a `#proposal=<id>/<n>` link)
when this browser already keeps that level, it reopens as it was left: the owner's edits and Accept stay. Only another
variant on the page (B in A's place) replaces it without asking; another proposal, or another version of the same one,
for that level asks first and replaces it only on yes (`openLevelProposalFrom`, `test/intent.ts`). Accepted as sent,
Copy for Claude is just that line (the proposal's file is in the repo already): short enough to paste, no file.

**Adding the accepted one**: `node tools/addLevel.cjs levels/proposals/<id>/<n>.level-proposal.json --variant A --write`
(`--variant` is needed when there are several): the variant's level as sent, hidden, stage Blockout. Then build the game
and the Levels page, `test/studio.ts`, `test/level.ts`, `test/intent.ts`, the routes. Keep the proposal file: it is the
record (or delete it by name in the same change).

### Pins with camera views

A pin keeps the camera it was dropped from (`view: { position, target, fov }` on the pin): dropped in the 3D view, the
view's camera as it is; dropped on the plan, the 3D view's camera turned to look at the pin. **Look** beside a pin in the
review panel opens that exact shot. Pins travel in Copy for Claude with their `view`, and an agent's `comment` change may
carry one (`{ "op": "comment", "on": "ledge", "at": […], "view": { "position": […], "target": […], "fov": 60 }, "text": "…" }`),
which becomes the pin's.

### The first-room guide (`src/levels/guide.tsx`)

**Guide** in the bar: six small cards, each beside the real control with a ring round it, moving on by itself when the
step is done (Next and Back too; **Skip the guide** ends it): **New level** (the level menu: done when a level made here is
open; the page restarts on it and the guide goes on), **Draw a room** (Draw room: done when a new `room-N` appears),
**Cut a doorway** (Doorway: done when a wall is cut), **Play from here** (Play here: done when that play ends), **Save it
as a check** (Play from the start through the way out, then Save as check), **Stage: Played** (the stage in Checks and
stage; Done ends it; while either of these two is on, the Checks and stage panel is opened for it and its control
scrolled into view, and the ring is drawn only round what shows). The first visit offers it once, in the bar beside
Guide, covering nothing; it is marked made as soon as it shows, so a reload doesn't bring it back. Where it got to and that it is done
are kept in this browser (`portals-levels-guide`; localStorage may refuse: then it starts afresh). No video, nothing new
loaded. `window.__levelsGuide` for scripts.

### How an agent drafts and proposes a whole level, step by step

1. **Read the request.** Copy for Claude says the role (`Build blockout`) and the brief. No brief: ask the owner for two
   lines; don't invent one.
2. **Write the plan** in a new level file: `plan.brief` (the owner's lines as given), `beats`, `intended` (steps and
   shots), and `intent` checks that say the puzzle in the solver's terms (`pairs` with `min`, a place `portalOnly`,
   `noSoftlock`). With a question of layout, two variants answer the same brief.
3. **Block it out from the kit**: start from `templates.ts` (`roomLevel`, `blankLevel`) and the blockout operations
   (`roomPieces`, `drawRoom`, `cutDoorway`, `pushFace`, `blockout.ts`), in a scratch script, not by hand-placing boxes. An
   id starting `draft-` while it is a draft; `stage` Blockout; `room.start`, `spots.entry`, `spots.exit` and each
   doorway's stair kept. Small: one to three rooms.
4. **Solve it**: `node tools/solve.cjs <file> --moves`. The exit reachable in the pairs the plan means; read every move
   against the plan: a move nobody meant is a shortcut. Change the level, or keep it with a why.
5. **Package it**: `node tools/proposeLevel.cjs <input.json>` (dry run). It prints each intent check and the route's replay;
   fix what it refuses (never loosen an intent check to make it pass). Then `--write`.
6. **Test**: `test/intent.ts` (every published level proposal still solves, passes its intent checks and replays its
   route), `test/changes.ts`, `node ../tools/check.mjs`.
7. **Offer it**: the link `…/workshop/levels/#proposal=<id>/<n>` (live after the next release), with the brief, what A and
   B differ in, the solver's answer and the shortcuts kept, in a few lines. The owner plays each and accepts one or
   rejects; then step "Adding the accepted one" above.

## The solver, recorded checks, stages and the gate

What proves a level plays, without anyone playing it, and what proves it was played.

### The solver (`src/levels/solver.ts`)

A reachability solver over the level's boxes. It answers: can the exit be reached from the start, by how few portal
shots, by which route, and which places can't be reached or are soft-locks (reached, but with no way on to the exit).
The Levels page runs it in a Web Worker (`solver.worker.ts`, built beside `levels.js`) a moment after every change that
touches play. `tools/solve.ts` runs the same code on the command line.

- **It moves by the game's own code.** `src/levels/simBody.ts` is the game's walking as one body in a room of boxes
  (it was the inside of `routeSim.ts`): the same axis-by-axis collision with step-up, the same air control, the same
  crossing of a portal (speed kept and turned, at least 2.2 m/s out). Its numbers are `src/29-portal/movement.ts`,
  which the game imports too. The portals are thrown with the game's `raycast` and `landing()`. Nothing is copied.
- **Cells.** Walkable tops on a 0.25 m grid: where the body's footprint (radius 0.3) stands with its height clear above.
  Neighbours within the step-up (0.36 m) are walked between. Connected cells make a *place* (a region).
- **Free moves** (cost 0): walks; drops (one way); jumps. A jump is tried only where the running jump's envelope could
  reach (measured once by simulation), and is kept only if a simulated jump lands there.
- **Portal moves** (cost 1 pair, 2 shots). Portal spots are sampled every metre on every face that takes one. A place
  sees a spot if a ray from an eye in it (a 1.5 m lattice) hits that face there. The ways in are the place's own faces
  you can walk, run or fall into, with the speed each gives: walked into a wall at 2.2, 4.2 or 7 m/s, stepped onto a
  floor portal, or fallen into one from a height (√(2gh), with or without a jump). Coming out of each spot at each of
  those speeds is simulated and lands somewhere. A cheap ballistic guess first skips the outcomes that can't be new.
- **The search** is a 0-1 breadth-first search over places: the fewest portal pairs to every place, the exit's among
  them. A place the exit can't be reached from has all its moves worked out before it is called a soft-lock.
- **What it doesn't model** (the game has them; a route that needs one is not found): crouching under things, wading,
  the funnel that steers you to a wall portal's middle, the door loop's seamless pair, and re-using a portal already
  placed (each move is a fresh pair). Corners of plinths under 0.25 m² of standing room are *specks*: counted, not
  claimed either way. A sim that teleports the body more than a metre in one frame is thrown out and reported as a
  possible movement glitch (the warning names the place). The cistern had 18, from coming out of small pilaster
  portals into the floor or roof and from sinking beside a floor portal; fixed in the game's movement on 13 Dec (none
  since; RESEARCH §19), and test/solver.ts fails if one comes back.
- **Speed:** about 0.7 s for the cistern on this machine with nothing else running (1.1-2 s with the other workers
  building: about 1 ms a simulation, 1.3k simulations); the Gym, which is open, about 1.5 s.

The result (`SolveResult`): `exit` (`found`, `reachable`, `pairs`, `shots`, `zeroPortal`), `route` (walk, jump, drop and
portal legs, each portal leg with where the exit portal is seen from, the way in and where you land), `unreachable` and
`softlock` (cells, for the overlays) and `regions` (named by what they stand on: "gallery 4.4 m"), `moves` (every portal
move found from the places the player reaches), `warnings`. `probes: [{ name, at }]` asks for every free and portal move
from the place at each point (the tests use it).

On the page, the **Solver** panel (a hook panel) says whether the exit is reachable and in how many shots, warns when it
is reachable with no portal at all, lists the unreachable places and soft-locks; the plan shows them red and amber and
draws the route (walks, the aim at the exit portal dashed, the way in blue, the way out orange).

**For agents:** after changing a level, from `port/`:

```sh
npx esbuild tools/solve.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/solve.cjs
node tools/solve.cjs levels/<id>.level.json [--moves] [--json] [--no-checks] [--cell 0.25]
```

It prints the answer, the route, the unreachable places and soft-locks, the recorded checks replayed and the gate, and
exits 1 when the exit can't be reached or a check fails. `--moves` lists every portal move found: read them against the
routes the level means to have; a move nobody meant is a possible unintended solution. Say so to the owner; don't
"fix" the level unasked.

### Recorded checks (`src/levels/checks.ts`)

A level's `checks` are runs that must still play, stored in its file (after `pieces`), each against the level's **play
revision**: `playRev(level)`, a hash of only what play depends on (the boxes with their kind, which faces take a portal,
the start, the room's inside, the exit). A change of light, look or sound keeps it; a moved box, or a box's `kind` or
`refuse` changed, makes a new revision (a box's kind says where portals go and what is solid: a `hidden` box refuses
them). The kind joined the hash on 13 Dec: the Gym's 15 checks and the draft-ledge proposal's routes were re-keyed to
the new revisions, unchanged otherwise; a run saved in a browser before then shows as "older revision" until saved again.

- `kind: "run"`: `start` { feet, yaw }; `path` flat [t, x, y, z, flags, …] with flags `JUMPED` 1 (pressed here),
  `THROUGH` 2 (the first point after a portal), `RAN` 4, `AIR` 8, `COAST` 16 (no keys on the way here: agents' flings);
  `shots` [{ t, index, eye, at, size, pos }]; `through` [{ t, index }]; `gone` [{ t, index }]; `goal` "exit" or
  { min, max }; `expect` "reach" (default) or "miss"; `secs`.
- `kind: "throw"`: from `eye` at `at`: `expect` "lands" (with `minSize`, `maxSize`) or "refused".
- `by`: "play" (recorded on the page) or "agent".

**Replayed** in the game's walking (`replay`, `replayAll`): the body follows the path point to point (a take-off point
within a frame), jumps where it jumped, steers into the portal it went through, and throws each shot from where it is
toward where the portal landed (it must land within 60 cm of it). A run with `expect: "miss"` passes when its goal is
not reached. The page's worker, `tools/solve`, `test/routes.ts` (every level's checks after the 56 routes) and
`tools/check.mjs` replay them.

**Recording:** every Play on the page is recorded from the game's state and its events (`portal:thrown`,
`portal:through`, `portal:closed`): the start, the feet each frame thinned to every 0.15 s plus each event, how it moved.
A run from the level's start that gets through the exit can be saved from the **Checks and stage** panel with
**Save as check**: it goes into `checks` with the current revision, `by: "play"`. A run from Play from here can't be
saved. A Play run that ends short of the exit is kept until the next Play but can't be saved.

### Stages and the gate (`src/levels/gate.ts`)

`stage`: Plan → Blockout → Played → Look → Light → Sound → Polish → Ready (in the file and its line in
`levels/index.json`).

- **Played** is reached by saving a clear run recorded in Play on the current revision (Save as check sets it). Every
  stage from Played on is refused without one.
- **Ready** is refused unless the solver finds the exit **and** a run recorded in Play on the current revision passes
  when replayed. A shown level may link only to a level at Ready (`linkProblem`, "Links between levels").
- Going back down is always allowed. The page asks the gate through `hooks.ts setStage` (the inspector's stage line and
  the panel's both); a refusal says why in the foot line.
- In Look mode, a level not played on its current revision shows the banner **"Blockout not played yet"** over the view.
- `tools/check.mjs` (check `levels-play`, `tools/checks/40-levels.mjs`): every level's exit reachable and every
  recorded check passing (errors), a level at Ready without what Ready needs (error), unreachable places, soft-locks, a
  stage past Played with no run on this revision, an exit reachable with no portal (warnings; a hidden level: a note).

### The Gym (`levels/gym.level.json`)

A hidden level (`?level=gym`, `#level=gym` on the page), style cistern, of the movement's limits, each a pair just
either side of it, in lanes walled apart. Made by `tools/gym.ts`, which measures each limit with the checks' own replay
(take-off points every 1 cm, the best of them), sets the pair by a margin and writes the file with its checks:

| Pair | Possible | Impossible | Limit measured |
| --- | --- | --- | --- |
| Step, walked onto | 0.34 m | 0.40 m | the step-up, 0.36 m (`movement.ts`) |
| Ledge, running jump | 1.83 m | 1.99 m | 1.91 m (jumped right at the face) |
| Gap between platforms 2.5 m up, running jump | 7.37 m | 7.87 m | 7.62 m |
| Wall for a portal (throws) | 2.53 m wide (whole, 1.6), 1.44 (1.0), 0.91 (0.6), 0.67 (0.42) | 0.61 m (refused) | portal.ts `HALF`, `SIZES.min`, a 6 cm margin |
| Fling: off a 3 m tower into a floor portal, out of a wall over a pit | 5.61 m | 7.72 m | 5.91 m holding forward, 7.42 m coasting |

`test/gym.ts` replays every one (and the solver must agree on the ledges and the gaps), so a movement change that moves
a limit fails a test. After a deliberate movement change: `node tools/gym.cjs --write` (it remeasures and rewrites the
file and its checks), then `node tools/addLevel.cjs levels/gym.level.json --replace --write`, and say which limits moved.
The limits are at the simulation's fixed 60 steps a second; the game's frame time varies, so a real jump at the edge of
a limit can go either way.

## Checks

| Check | Command (from `port/`) |
| --- | --- |
| The file builds the code's cistern exactly, and writes back byte for byte; the kits (M4: one piece moved moves only its boxes); the props and puddles are the code's; dressing by piece (M7) | `npx esbuild test/level.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/level.cjs && node test/level.cjs` |
| Routes | `test/routes.ts`, must be 56/56 (it drives `src/levels/routeSim.ts`, the same sim the page runs), then every level's recorded checks |
| The weird line, the trigger against the code it replaced (M9: every line, frame, delay and mix the same over scripted frames) | run once when it moved; the harness (old doorLoop.ts against `ours/levelStory.ts`) is kept with the worker's notes, not in the repo |
| Regression | `tools/bslot.sh node tools/regress.js game` and `cistern` |
| The studio: the registry and the index's form, the style, each New level template (loads, has its start and ways in and out, builds, plays: stands at its start and walks out of its exit doorway), the blockout tools, the store's guard, the movement overlays, the budget; the cistern unchanged after another level was in the slot | `npx esbuild test/studio.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/studio.cjs && node test/studio.cjs` |
| Change lists: the round trip, conflicts, the review loop on the store, every proposal applies and builds, the apply tool | `npx esbuild test/changes.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/changes.cjs && node test/changes.cjs` |
| The solver against the cistern's known routes (each route found as a move, every "out of reach" agreed), the moves the routes don't have listed, the play revision | `npx esbuild test/solver.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/solver.cjs && node test/solver.cjs` |
| Links and budgets: the registry's links write back, the flags (none followed without one), the doorway match and copying the vestibule, the gate's `linkProblem`, the landmark against the door loop's map, the budgets and their exceptions | `npx esbuild test/links.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/links.cjs && node test/links.cjs` |
| The Gym: every limit's pair replayed, the solver agreeing | `npx esbuild test/gym.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/gym.cjs && node test/gym.cjs` |
| Sounds and voice lines (Studio M5): the cistern's drips and bed against the code they replaced (every drop, fade, echo and the bed, three seeds), the style's sounds, every voice line against the code's numbers, `t-weird` at the same moment, the queue's rules | `npx esbuild test/sound.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/sound.cjs && node test/sound.cjs` |
| Every sound and voice line a level names exists (files are `sound:` ids, groups the mixer's, a `say` a line of `data/voice.json`, each line's file a `voice:` id), its `look` paths are its style's | `node ../tools/check.mjs --only level-sound` (`tools/checks/45-level-sound.mjs`) |
| Every level solves and its recorded checks pass; the Ready gate | `node tools/solve.cjs levels/<id>.level.json` (one level), `node ../tools/check.mjs --only levels-play` (all) |
| (Studio M7) The plan and intent checks (each kind passing and failing), the recorded route, whole-level proposals (every published one still reads, solves, passes its intent checks, replays its route; what packaging refuses), `proposeLevel` and `addLevel --variant`, the role and brief in Copy for Claude, a pin's camera | `npx esbuild test/intent.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/intent.cjs && node test/intent.cjs` |

`tools/levelDump.ts` made the file from `cisternFromCode()` once; `tools/levelKits.ts` (M4), `tools/levelProps.ts` and
`tools/levelPuddles.ts` (M7) changed it once each. They are kept as the record of where the ids came from; each refuses
a file it has already done, and none should be run over an edited file. (`levelDump.ts` no longer builds as is: the
specials now take the level.)

## How to add a piece kind

1. **Decide if it is a box or code.** A piece the editor should handle as data (a wall with bays, a pier, a pierced
   slab, a stair) is a **kit**: its parameters in the file, its boxes made from them. Something bespoke with its own
   drawing (the side chamber) is a **special**.
   A kit needs only `src/ours/kits.ts` ("How to add a kit" above); steps 2-4 are for anything else.
2. **Its type** in `src/ours/level.ts`: add it to `Piece` (`{ id, group, kit: "<name>", …its parameters }`) and to
   `levelProblem` (what makes one valid), and its keys to `ORDER.piece` if it has new ones (a fixed key order keeps files
   diffable).
3. **Its boxes**: in `boxesOf`, expand it into `Box`es in order (a special goes in `LEVEL_SPECIALS` in world.ts, as
   `"<name>": (list, piece, level) => …`). Every piece that stands must expand to boxes (a prop has none): they are all collision, portals and the room's meshes
   read. Seed anything random from the piece's id, so moving one piece changes only its own boxes.
4. **On the page**: how the plan draws it (its boxes' footprints come for free), how it moves (`store.ts moveBy`: a kit
   moves its parameters, not its boxes) and sizes, and its inspector fields (`ui.tsx`). Add it to the outline's kit
   palette.
5. **Prove it**: when it replaces existing boxes (factoring the cistern, M4), its expansion must be deep-equal to the
   boxes it replaces: extend `test/level.ts`, run it, the routes and the regression, and compare screenshots.
