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
- **Sending a level:** Copy level (the whole file as text, to paste into a chat), or Export (a `.level.json` file) when it
  is big. Back the other way: Paste (a text box) or Import (a file). An agent's level or change comes back as pasted text
  or a file, never as a commit the page reads (M2/M3: change lists, ghosts, accept per change).
- **To ship a level the owner sent:** a worker replaces `levels/<id>.level.json` with it, runs `test/level.ts` (it must
  still read and write back byte for byte), the routes, and the regression, and builds. Don't edit the cistern's geometry
  in `world.ts` any more: `cisternFromCode()` there is **frozen**, the reference the file was dumped from and is tested
  against. Two masters would drift; the file is the one.

## The file

```jsonc
{
  "format": "portals-level", "version": 1, "id": "cistern", "label": "Cistern", "note": "…",
  "grid": { "snap": 0.05, "major": 0.5, "coarse": 1 },        // the editor's snapping (5 cm, lines every 50 cm; 1 m)
  "room": { "name": "cistern", "inside": {…}, "start": {…}, "sun": { "dir": [0.22, 1, 0.34], … }, "fill": {…},
            "bounce": {…}, "lamps": [ { "id": "lamp-collapse", "pos": […], "colour": "#ffc890", "intensity": 12.8, "note": "…" }, … ],
            "sky": {…}, "shafts": {…}, "air": {…}, "wind": 0.03, "exposure": 1.28, "shadowReach": 24, "beds": [], "trees": [],
            "openings": [ { "id": "oculus", "axis": 1, "at": 10.5, "u": […], "v": […], "note": "…" }, … ] },
  "spots": { "walk": 0.7, "lure": […], "exit": {…}, "entry": {…}, … },  // CISTERN, read-only in M1
  "links": [ { "id": "door-loop", "kind": "seamless-pair", "top": "exit", "bottom": "entry", "slab": "entry-slab" } ],
  "pieces": [
    { "id": "floor", "group": "shell", "kit": "box", "kind": "floor", "min": [-11, -0.6, -9.8], "max": [11, 0.7, 9.8], "note": "…" },
    { "id": "block", "group": "floor", "kit": "box", "kind": "accent", "min": [-6.29, 0.7, -6.74], "max": [-4.39, 3.2, -5.34], "floorAt": 0.7, "note": "User: …" },
    { "id": "side-chamber", "group": "side-chamber", "kit": "special:side-chamber", "note": "…" },
    …
  ]
}
```

- Metres, y up, +z south, yaw 0 facing −z, as in the game.
- **`room`** is world.ts's `Room` as plain JSON: vectors as arrays, the sun's `dir` as written (normalised when built),
  lamps and openings with ids and notes (the ids and notes are dropped when built).
- **`pieces`**, one a line, in the order the room is built (the order matters: a box's index is how a portal remembers
  the face it is on, and it is the order the meshes are merged in). Keys in a fixed order: `id, group, kit, kind, min,
  max, refuse, floorAt, seeThrough, tag, params, note`. Flags left out are false / none.
  - `kit: "box"`: one raw box, world.ts's `Box`: `min`, `max`, `kind` (floor, wall, block, accent, trim, soil, water,
    glow, hidden), `refuse` (no portal on it), `floorAt` (the floor a portal low on it sits on), `seeThrough` (thrown
    portals pass it), `tag` (a name the game finds it by: `entryDoor`, the slab).
  - `kit: "special:<name>"`: bespoke code that adds its own boxes (`LEVEL_SPECIALS` in world.ts). M1 has one:
    `special:side-chamber`, world.ts's `sideChamber()` (58 boxes), drawn by `sideChamber.ts`. The page picks and shows
    it but doesn't move it (its look is drawn by its own code from `CISTERN.side`).
  - `group` is the outline's grouping only (`shell`, `walls`, `doorways`, `gallery`, `floor`, `arcades`, `shrine`,
    `side-chamber`; new boxes go in `added`).
  - **IDs are stable**: they never change when a piece moves, so a change list can always say what it touches. The
    cistern's came from the code that made each box (`wall-n-3`, `pilaster-e-2-cap`, `gallery-pier-5`, `exit-step-7`,
    `arcade-e-4-cap`, `skirt-s-2`…). New boxes get the next free `box-N`.
- **`spots`** are `CISTERN` (world.ts), the named places the rest of the game reads (the lure, the doorways, the
  holes…). In M1 the game still reads them from code; `test/level.ts` keeps the two equal. They move into the level's
  own parts as the code is unhooked (M7, M9).
- **`links`** names the door loop (the exit leads in through the entry, the slab shuts it). Read from code until M9.
- **Numbers are stored exactly**, in JSON's shortest form, so a file reads back to the same doubles. About 120 of the
  cistern's lines carry the code's float tails (`16.900000000000002`, from `k()` and sums); they are kept so the boxes
  are identical. Boxes moved on the page get clean numbers (to the micrometre).
- **One writer** (`levelText` in `src/ours/level.ts`): the page, the dump tool and the test all write the text through
  it, so Export then Import then Export is the same bytes, and a diff of two files shows only what changed.
- Not in the file yet (still code): materials and styles, plants, props (`cistern.ts`), sounds, the story, views,
  route checks. The proposal's later milestones bring them in.

## The page (`src/levels/`)

| File | What |
| --- | --- |
| `index.tsx` | the page: the bar, outline, 3D view over the plan, inspector, foot line; the keys |
| `store.ts` | the working copy and its **one edit path**, `edit(fn, group)`: applied, kept in this browser, recorded for undo (a drag or a typed field is one step, `newGroup`); the operations (add, duplicate, remove, move, size, portal flag, reset, read a level); the changes from the shipped level |
| `view.tsx` | the 3D view: the game's `Rooms`, sun shafts, motes and post stack (the level-test page's stage), the picked pieces outlined, three's `TransformControls` gizmo, click to pick |
| `plan.tsx` | the plan from above: footprints (pale takes a portal, dark refuses), holes, doorways, the lure, the start, the ghosts, the handles |
| `ui.tsx` | the bar, outline, inspector, foot line and the Paste box |
| `levels.css` | the workshop's tokens (`ours/tuner.css`) in the agreed mock's layout |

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
- **Rev**: a short hash of the level's text, shown in the bar (it will be a change list's base in M2).
- Script handle: `window.__levels` (the store).
- Not yet: Play (M6), kit pieces (M4), paint portal faces and route checks on the page (M5), change lists and
  proposals (M2, M3), props, lights and spots on the plan as editable things.

## Checks

| Check | Command (from `port/`) |
| --- | --- |
| The file builds the code's cistern exactly, and writes back byte for byte | `npx esbuild test/level.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/level.cjs && node test/level.cjs` |
| Routes | `test/routes.ts`, must be 56/56 |
| Regression | `tools/bslot.sh node tools/regress.js game` and `cistern` |

`tools/levelDump.ts` made the file from `cisternFromCode()` once; it is kept as the record of where the ids came from.
Don't run it again over an edited file.

## How to add a piece kind

1. **Decide if it is a box or code.** A piece the editor should handle as data (a wall with bays, a pier, a pierced
   slab, a stair) is a **kit**: its parameters in the file, its boxes made from them. Something bespoke with its own
   drawing (the side chamber) is a **special**.
2. **Its type** in `src/ours/level.ts`: add it to `Piece` (`{ id, group, kit: "<name>", …its parameters }`) and to
   `levelProblem` (what makes one valid), and its keys to `ORDER.piece` if it has new ones (a fixed key order keeps files
   diffable).
3. **Its boxes**: in `boxesOf`, expand it into `Box`es in order (a special goes in `LEVEL_SPECIALS` in world.ts, as
   `"<name>": (list, piece) => …`). Every kit must expand to boxes: they are all collision, portals and the room's meshes
   read. Seed anything random from the piece's id, so moving one piece changes only its own boxes.
4. **On the page**: how the plan draws it (its boxes' footprints come for free), how it moves (`store.ts moveBy`: a kit
   moves its parameters, not its boxes) and sizes, and its inspector fields (`ui.tsx`). Add it to the outline's kit
   palette.
5. **Prove it**: when it replaces existing boxes (factoring the cistern, M4), its expansion must be deep-equal to the
   boxes it replaces: extend `test/level.ts`, run it, the routes and the regression, and compare screenshots.
