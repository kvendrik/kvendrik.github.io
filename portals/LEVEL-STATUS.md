# The Cistern: level status

The game's first level and default room: a cistern-sanctuary, first built 18 × 16 m and 8 m high (the hall's size),
25.2 × 22.4 m and 12 m high in round 4, now 22 × 19.6 m and 10.5 m high (playtest of 3 Dec: 1.5x), a three-height
portal puzzle. It is the default start, but still **not** in `ROOMS`. It is `CISTERN_ROOM` in `world.ts`, shown by passing it
as `extra` to `Rooms`, `SunShafts` and `Motes` (the workshop and `src/levelTest.tsx` do this).

## Playtest of 3 Dec 2026 (fb/2026-12-03-playtest.md, items 1-8)
- **Scale:** the hall from 2x down to 1.5x of the first build: 22 × 19.6 m, roof 10.5 (`HALL`, and `K = 0.875` maps every
  round-4 coordinate: holes, gallery, arcades, ledge, shrine, block, lure, props, puddles, plants, views). The altar room
  up to 1.5x: inradius 4.9 (9.8 m across), walls to 4.6, crown 7.6. Lure (−0.17, −2.1), block x −6.29…−4.39 z
  −6.74…−5.34 top 3.2, gallery deck z −7 to −9.8, exit x 5.53–8.13, start `[0, 0.7, 8.8]`. Route sim 56/56 (hand
  coordinates rescaled; route 2's fling now from mid-parapet, a west arcade pier hid the throw from its west end).
- **Entry slab:** reads as wall while shut: it laps 8 cm into the jambs and lintel and under the floor, its face 2 mm
  behind the wall's, the skirting runs on across it, and a shadow-only block stands behind it. It takes a portal while
  shut (doorLoop.ts refuses it while it moves or stands open); the sim walks through one on it. It is hidden only in the
  top door's own view now, so through your own portals it is wall too.
- **Top door's view:** none of your portals, their rims or their light are drawn in it, nor the lure; on arrival your
  portals go at once and silently (the door never showed them). The side chamber's painted bands, which read through the
  arch as an orange and blue band (the portals' colours), are now faint earth tones.
- **Crossing:** the overlay (shafts, dust) fades out over the last 1.5 m to the top door (the door's view has none), so
  nothing pops off as you cross; frame-by-frame check at an exact 1/60 s: tools/cplay.js (cross) + tools/cflick.py.
- **Cracks:** shadow-only stone (`shadowBlockers()`, cistern.ts, layer 8, drawn into the sun's map only): a lid over the
  side chamber and its arch's passage but for its oculus, bands inside the feet of the walls the sun stands behind, and
  the entry's doorway. Each only where stone already shades, so no light that should land is lost.
- **Hot spots:** the bounce (from 0.7 m over the lure to 3.5 m, 46 → 57) and the three hall lamps hung higher; the lure's
  own light 11 → 5 from 1.5 m up with a slow falloff (portals.tsx): peaks 5–15x lower, about the same reach.
- **The orb in f15:** most likely a puddle, not a light: the puddles' reflection drew one of the hall's fill lamps as a hot orange
  blob (a lamp that stands for light off sunlit stone, nothing to see), and a bright sky disc under each roof hole, so
  a puddle at the right angle showed a round hot spot. The cistern's puddles now reflect no lamps and a sky disc at
  0.4x its old strength with a softer edge (room.tsx). No helper of mine renders: the shadow-only blocks write no colour or depth, and the door pass hides every
  portal but the door pair.
- **Black arrival frames:** at an exact 1/60 s two frames after crossing were black: the entry (shut slab behind you)
  took its door's full-screen mode for a frame. A slabbed door never goes full-screen, and only when you face into it
  (portals.tsx `near`). The 60 fps crossing now has no black or stand-out frames.
- **Ivy:** the creeper's red flowers, read as specks on the dark stone, are dull ochre and rose now and fewer
  (plants.ts; climbs 16 → 10).
- **C3 (regress.js):** the lure still goes at 3.5 m (inside 3.8, a reach away); the test now starts 4.6 m off at the
  1.5x layout and allows a slow headless frame rate, so it fails only if the lure is still there.

## Round 4 (user: "make it awesome"): the door loop, twice the room, walls, moss
- **The hall is twice the size:** 25.2 × 22.4 m with a 12 m roof (`HALL` in world.ts, `CISTERN.hall`). Everything is set
  from it: the roof holes, the gallery (deck z −8 to the wall at −11.2, piers every 3 m), the arcades (x ±8.25–9.15), the
  shrine, the side chamber's arch, the plants, the props, the camera views and the routes. The flow is unchanged: the lure
  in the oculus's light (−0.2, −2.4), the block on the left (top 3.2), the exit on the right of the north wall (x 6.5–9.1,
  y 4.4–8) and the entry in the middle of the south wall. Start: `[0, 0.7, 10.2]`.
- **Walls with depth:** pilasters in bays round all four walls (each wall box cut at the pilasters' edges so a portal
  stays in its bay), a cornice under the roof, and a string course at the gallery's height. The stone is coursed ashlar
  (four courses to the 2.3 m tile, each course slid and shaded), with a drift along each course, an occasional darker or
  paler block, rising damp to a wavering tide line with salts, soot high up, and streaks run down from the holes and the
  cornice.
- **Moss:** scanned ground moss (Sketchfab, 3dhdscan) in tight clusters at every wall's and pier's foot, on the ledge,
  the deck, the block and the shrine, and in rings round the sunlit patches, with ferns near the light
  (`ours/cisternMoss.ts`). Its field (`mossField()`) drives the shader moss too: thick in the floor's joints round each
  clump, up the walls' first course or two behind it. The lure keeps a bare ring of paving.
- **Story on the floor:** stones fallen from the roof round the collapse's patch and by the block (a rock scan, Sketchfab),
  a column drum in the west nave, a jar toppled by the east arcade, a puddle under each hole but the oculus.
- **Light:** fill 0.74 (warmer off the floor), bounce 46, a lamp off each sunlit patch, exposure 1.28.
- **Door loop (`ours/doorLoop.ts`):** the doorway pair is drawn first, at full resolution, with its own fill; a hard
  rectangle the size of the opening; dark stone as its fallback; a full-screen mode at the threshold, so there is no
  near-plane gap. The overlay (shafts, dust) fades in after you arrive, as the views don't have it. The slab waits 3 s,
  then grinds shut over 3.8 s (slow start, steady, hard stop) with a rumble, dust off the lintel, a thud, a settle and a
  small camera shake. An unseen wall stands in the bottom doorway from the moment you arrive.
- **Fixed:** at a low frame rate you fell through the floor of either doorway, because a wall portal's mouth let you
  through anything standing above your sunk feet. `passing()` now compares with the feet before the move (index.tsx;
  the sim has a 20 fps check).

## Round 3 (user): dry, looped, portals everywhere. This supersedes the water, altar and puzzle notes below.
- **No water in the hall:** the floor is one level paving at 0.7, with nothing marking where the pool was. The channel,
  island, fountain masks, streams, foam, fallen slab and the hall's caustics are gone. `spoutArcs` is an empty array;
  `CISTERN.spouts` and `boss` are gone.
- **Gallery:** a deck (3.9–4.4) on six piers along its front (`CISTERN.gallery.piers`), open floor under it. No lip.
- **Portals:** every large face takes one: walls, roof, the deck from above and below, piers, floor and block (the pale
  panels and the court are gone: plain walls everywhere). Refusing: the shrine's corbels and plinth, skirting, the entry's door, and everything outside the doorways.
  `Box.floorAt` seats a low wall portal on its floor (walk or gallery), and the face is measured from that floor up
  (portal.ts `landing`). `landing` no longer counts the door loop's edgeless pair (portals 2 and 3, `seamless`) as
  covering a wall: at size about 3.5 they refused every wall portal within about 4.4 m of either door, which was the
  "back wall takes no portals" report (and the south wall round the entry). Checked in the sim with the pair in place,
  and by throwing in the game.
- **Gallery ceiling:** the deck's underside and the roof read as laid slabs (1.6 × 1.1 m, joints, per-slab shade, a
  slab texture mapped along each slab) with wallward soot, salts in the joints, moss round the five holes and a
  little bounce (room.tsx, the ceiling block in `cisternMaterials`). Stone lintels under the deck run from each pier to
  the north wall, and beams cross the roof over the gallery (world.ts).
- **Doorways:** the exit is on the north wall off the gallery, right of centre (x 4.3–6.9, y 4.4–8.0). The entry is in
  the south wall at floor level, behind the start. Both are 2.6 × 3.6 m with the same outside: a sill, a 12-step stair up
  2.4 m, cheek walls, ground (solid boxes), a sky and ridge backdrop, ivy and ferns, and near trees (mirrored).
  - `CISTERN.exit` / `CISTERN.entry` = `{ pos, normal, width, height }`, where `pos` is the middle of the threshold on
    the inner wall face and `normal` points out.
  - The entry's slab: `setEntryDoor(open)` in cistern.ts (0 shut and flush, 1 slid east into the wall). Its collision box
    is tagged `entryDoor` (kind `hidden`, refuses portals).
  - Start: `[0, 0.7, 7.0]`, facing north.
- **Lure:** `CISTERN.lure = [-0.15, 0.7, -1.7]`, where the oculus's light falls on the floor. It has room for a
  full-size (1.6) flat portal, which the sim checks. `CISTERN.altar` is the same spot for index.tsx's drop (it casts from
  0.2 m west).
- **More light:** a third roof hole (`CISTERN.lightHole`), its patch at the gallery's foot west of the middle; ivy and
  roots hang through it.
- **Fallen block:** `CISTERN.block`, a pale block on the floor before the gallery, on the left as you come in (west),
  in the third hole's light. Its top is 3.2
  (2.5 m over the floor), 0.53 m past the best jump and step-up. From its top the parapet is 0.33 m out of reach.
- **Brazier removed** (model, embers, flicker). Its lamp slot is now a steady daylight bounce on the gallery by the door.
- **Jars aged:** a TSL layer (`aged` in cistern.ts) with a matt greyed glaze, per-jar tint, grime, dust on whatever
  faces up, cracks, salts and lichen at the foot, a damp base, and jagged broken rims on five of them (one lies broken on
  its side).
- `wind` is 0.03 (the swaying leaves read as sparkle).
- **Side chamber** (`CISTERN.side`; solids in world.ts `sideChamber()`, drawing in `sideChamber.ts`, materials in
  room.tsx `chamberMaterials`):
  - Off the east wall through a clean Maya corbel arch (z −1.5..0.5): chamfered jamb linings, four corbel steps, a
    capstone at 3.4–3.7, pilasters and a lintel band with a line-cut fret frieze on the hall face.
  - An octagon 8 m across flats, walls to 4.2, then a six-course corbel vault to an oculus at 6.9. The vault leans
    up-sun so the shaft falls on the altar.
  - Dark smooth stone below; an old lime plaster band from 2.5 to 4.2 m (faded ochre and blue-green bands, sooted, lost in
    patches); the vault is bare sooted stone.
  - A line-cut procession round seven faces at eye height, and a stela across the water with relief glyphs
    (`carvedPanel`).
  - The altar is one plain worn block (1.3 × 0.8 m, 0.75 m high, top 1.45) with a faint line-cut glyph, a polished top and
    a damp foot. One clay bowl stands on it and two at its foot; no dagger.
  - Lighting: dim and cool (the gold shaft about 6–8× the walls), with a faint gold bounce off the altar, a cool glow off the water, and faint caustics low by
    the water only.
  - Water: a square pool (water 0.45, floor 0), the island, the altar, and steps down into the pool and up
    onto the island. `inPool`, `CISTERN.pool` and `CISTERN.water` describe this pool (wading, wakes, sound). Drops fall
    under its oculus.
  - Its oculus is a room opening given where its beam crosses y 10, so shafts, dust and the pool's sky see it.
  - Nothing in it takes a portal. `inside.max.x` is now 18.2.
- **Hall light:** bounce `#efd9c2`, fill sky `#8aa4b4` at 0.57. The lamp pool is sized by the rooms (the cistern has 5).
- **Routes:** `test/routes.ts`, 53/53 (with the door pair in place, the walls round both doors take portals) (`shots/lvl/routes.txt`), including wall to wall and floor to ceiling, each then
  out at the door; the tutorial; the block's reach checks; the lure's full-size spot; walking and wading into the side
  chamber.

## Design brief
- **Concept:** a buried cistern under a temple. Its roof is pierced by an oculus, and one gold shaft of late sun falls
  through it onto an altar on an island in dark water. A dagger lies on the altar.
  - Landmark: the shaft and the altar, framed by the arcades from where you come in.
  - Reveal: the gallery, with a doorway out to daylight and trees, which is the way on.
  - The rest of the room tells the story: a statue in a niche watching the altar, lion heads pouring into the pool, a
    brazier's embers still warm on the gallery, a rope hanging frayed from an unreachable ledge, and a torso set on a
    sunlit shrine high on the west wall.
  - Roots and ivy hang through the holes in the roof, and a fig grows over the collapse.
- **Light:**
  - The hero is the oculus shaft.
  - A thinner blade of sun through the collapse strikes the water and throws caustics on the stone round it.
  - A small shaft through a hole over the shrine.
  - The brazier's flickering orange; a teal glow off the water, lit from under its surface.
  - Everything else is cool and dim.
- **Palette:** dark wet ashlar against pale lichened limestone, black-green water, warm gold light.
- **Readability rule:** portals take only the pale smooth limestone (piers, lintels, beams, the island, the walk's paving
  and three framed panels). The dark wet ashlar and the drowned pool floor refuse them (`Box.refuse`, checked in
  `landing()`).

## Plan (top view, +z is south, where you come in)
```
 z=-8  ┌──────────── north wall: DOORWAY (x ±1.1, y 4.4–7) · pale GALLERY PANEL (x -6.2..-2.6, y 4.4–7.4) ───────────┐
       │ GALLERY 4.4 m, full width (brazier, jars) · parapet top 5.5                                               │
 z=-5.6│ niche │ lion │ [statue niche over channel] │ lion │ niche                                                 │
       │ walk  ├──────────── POOL (water at 0.45, floor 0) ─────────────┤ walk                                  │
  W    │ pier  │                                                         │ pier (full height)                    │  E
 aisle │ (full │            ISLAND 0.7 + ALTAR (dagger)                  │                                       │ aisle
 SHRINE│height)│        ^ oculus shaft         · fallen slab under       │ pier ─ lintel ─ EAST LEDGE 4.8 (z≥2.05)│
 5.9 m │       │                                  the collapse           │       rope hangs to 2.55 m            │
 (x≤-7.3,      ├───────────── steps ──────────────────────────────────────┤ pier                                  │
  z 1.4–5.2)   │ walk 0.7 · broken column                                │                                       │
 z=+8  └── south wall: pale ENTRY PANEL (x -6.4..-3.6, y 0.7–3.5) · start (0, 0.7, 6.6) facing north ────────────┘
```

## Heights and routes
- Every route below is verified by `test/routes.ts`, which runs the game's own walking, collision and portal crossing in
  the cistern. Result: 21/21 (`shots/lvl/routes.txt`).
- Jump reach is 1.61 m plus a 0.36 m step-up. Every height is clear of a running jump from every other: tested from the
  floor, the gallery, the parapet's top and the ledge.

| Height | Where | What's there |
|---|---|---|
| L0, 0.7 m | the walk; the pool, waded at 0–0.45 m | the altar and dagger in the shaft |
| L1a, 4.4 m | the gallery | brazier embers, the doorway out, the view down the shaft |
| L1b, 4.8 m | the east ledge | the climber's rope and coil, jars |
| L2, 5.9 m | the shrine | a torso on a plinth in its own shaft of light |

1. **Gallery:**
   - From the start, throw a portal at the pale panel over the gallery (visible over the parapet).
   - Throw its twin at the pale panel low on the south wall by the way in.
   - Walk into it; you come out on the gallery.
2. **East ledge (a fling):**
   - Climb onto the gallery's parapet at its west end (a jump).
   - Throw a portal down onto the west walk below it.
   - Shrink the twin twice (↓) and throw it onto the walk right under the hanging rope.
   - Step off the parapet, drop into the first portal and shoot up out of the second.
   - Lean east at the top and you land on the ledge (apex 5.6 m, 0.8 m over the ledge).
3. **Shrine:**
   - From the east walk, the shrine's pale panel shows across the pool between the west piers. Throw a portal at it; it
     squeezes to 0.92 and its twin in hand matches.
   - Throw the twin low on the panel by the way in.
   - Walk in; you come out standing in the shrine.

## Rounds
- **R1:** blockout, materials, water, props.
  - Fixed: a sunlit wedge in the top corners (the shadow map was too small for a near-overhead sun: `Room.shadowReach`).
  - Fixed: the walk looked like planks on its kerbs (world-projected UV).
  - Fixed: the solid white water streams (thinned).
  - Moved the teal lamp under the water so it lights the room, not the water.
- **R2:** fixed the camera views. Moved the far trees closer to the doorway.
- **R3:** the puzzle redesign (user request): three heights, the `refuse` hook, pale panels, the shrine, the fling.
  - The walk's boxes are now cut 0.6 m deep, so floor portals in them have depth.
  - The shrine's plinth was moved off the panel's line.
- **R4:**
  - Drips stir the pool (breaking up the oculus's reflection).
  - Toned down the sky glow.
  - Darkened the torso.
  - Workshop section, walking, ambience.

## Open
- The doorway's glimpse reads as bright haze with tree silhouettes, not a clear landscape.
- The lion-head streams are opaque tubes with broken streaks. Real translucency would need the overlay pass.
- A thin bright line shows on the east walk near the middle pier in one view. Possibly caustics on a worn arris;
  not traced yet.
- In the game itself the cistern needs a host hook (see the report). Wading sounds are being added by the
  coordinator.
- Real WebGPU is untested; everything is judged on the WebGL 2 fallback.
