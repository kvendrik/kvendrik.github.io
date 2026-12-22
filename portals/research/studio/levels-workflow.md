# From blank canvas to shipped level: workflow and editor tools

Research for growing the Portals **Levels** page from "edit the cistern" into a level studio where a new level can be
started from nothing, built from our kits, checked, dressed, and linked to other levels.

This builds on `research/levels/PROPOSAL.md` and `SOURCES.md` and doesn't repeat them. Those covered kits and grids,
the level file, change lists, Puzzle Maker surfaces, dressing rules, light probes and the cistern port. This file covers
**the workflow** (what order studios do things in, and what gates each step) and **the tools** that make each step fast.

**How this was researched, and what to trust.** This session's network let me fetch only Wikipedia. Most hosts were
refused (book.leveldesignbook.com, developer.valvesoftware.com, dev.epicgames.com, gamedeveloper.com/gamasutra.com,
gdcvault.com, arxiv.org, 80.lv, blog.radiator.debacle.us, gmtk.substack.com, create.roblox.com). So most citations below
come from **web search result summaries**, not from reading the page in full. Each claim is marked:

- **[read]**: fetched and read (Wikipedia only).
- **[summary]**: taken from a search result's summary or excerpt of that URL. The gist is reliable, but exact wording
  and numbers should be checked before quoting.
- **[memory]**: from my own knowledge, not checked in this session.

To check the [summary] items properly, allow the hosts above in the session's network settings.

---

## 0. The short version

1. **Every studio works in the same order:** brief, then layout on paper, then a playable blockout, then playtests and
   rework (many rounds), and only then art, lighting, sound and polish. An art pass done too early "locks in" mistakes,
   because changes get expensive. Bethesda names the passes *Layout, Gameplay, Complete, Polish*. Valve brought in artists
   "only once the map is playtesting well".
2. **New levels start from a template, not an empty void.** The Puzzle Maker's new chamber already has an entry door, an
   exit door and an observation room, which can't be deleted. UEFN offers blank, terrain-only and prefab-based starter
   islands. Studios also keep a **metrics gym**: a test map of the character's real jump, step and door sizes.
3. **The tools that matter most are about speed and measurement:** draw a room in one drag (CubeGrid, Hammer), snap onto
   surfaces, duplicate and mirror, a ruler, overlays that show the **real jump arc** computed by the game code
   (Psychonauts 2), hide or isolate groups, linked copies, and **play from here** (Unreal), with an instant switch back
   to editing (Mario Maker).
4. **Validation is a gate, not a report.** Mario Maker won't upload a course you haven't cleared. Trackmania sets the
   author medal from your own validated run. Puzzle designers (Baba Is You, Portal 2) hunt for *unintended* solutions as
   hard as they check the intended one. AI level generators that work (MarioGPT, Word2World, ScriptDoctor) all run a
   solver over every level and loop.
5. **Levels link through a shared landmark.** Source's `info_landmark` plus `trigger_changelevel`: both maps contain the
   same doorway or corridor, and the player keeps their position relative to the landmark. Portal 2 hides the load in
   elevators or short corridors between two security doors. For small levels in a browser, that's all we need: no World
   Partition.
6. **Accessible editors constrain hard and play instantly.** They offer few pieces, a grid with no visible units, mandatory
   parts placed for you, one button between edit and play, a guided first level, and a "clear check".
7. **Working with an AI:** plan first, then build, then let a playtest agent run (Roblox Studio, April 2026). Research
   shows designers want to *choose* the AI's role (Morai Maker: "friend, collaborator, student, manager"), and value it
   most for ideas and variants.

What Portals should take is in §8. What to skip is in §9.

---

## 1. The blank-to-shipped pipeline at studios

### 1.1 The stages, as studios name them

| Stage | What happens | Who says so |
|---|---|---|
| **Brief / concept** | A short document: what the player does here, the beats, the questions the player will ask. No editor yet. | Steve Lee (Dishonored 2, BioShock Infinite) lists a small level's contents and "a sequence of key player-flow milestones" before blockout. [summary, second-hand via a Chinese study note of his YouTube talks] https://www.gcores.com/articles/189784 · Doom Eternal: a *mission design document* comes before geometry. [summary] https://www.gamedeveloper.com/design/q-a-evolving-the-combat-design-of-id-software-s-i-doom-eternal-i- |
| **Paper / whiteboard layout** | A top-down or isometric sketch, reviewed by the team before anyone builds. | "All the test chambers in Portal 2 begin their life on a whiteboard"; a designer builds it in Hammer once the team has vetted the sketch. [summary] https://gameinformer.com/b/features/archive/2010/03/17/thinking-with-portals-making-a-test-chamber · Portal 2's chambers began as *isometric whiteboard drawings*. [read] https://en.wikipedia.org/wiki/Portal_2 · Bethesda warns against "detailed paper maps and fluff documentation" in the layout pass. [summary] https://www.slideshare.net/slideshow/3-10gdc2014-iterativeleveldesignprocess/34994256 |
| **Blockout (greybox, blockmesh)** | Simple shapes at true scale, with real collision, playable. | Unity's level design e-book: "creating and arranging simple 3D shapes to identify which layout best suits the level design". [summary] https://unity.com/blog/games/e-book-for-level-designers · David Shaver (Naughty Dog), GDC 2018, "Invisible Intuition": blockmesh with a consistent shape and colour language, shaped towards the goal. [summary] https://naughtydog.com/blog/naughty_dog_at_gdc_2018 · Respawn's **action blocks**: small, self-contained gameplay set pieces built fast, game-jam style, then strung into levels. Dionne stressed "this is not level design". [summary] https://80.lv/articles/gdc18-designing-titanfall-levels-with-action-blocks |
| **Playtest, iterate** | Watch people play the blockout, change it, repeat. Many rounds. | Portal's first rough room was playtested in the team's first week at Valve. [summary] https://www.gamedeveloper.com/design/thinking-with-portals-creating-valve-s-new-ip · Valve treats designs as hypotheses and playtests as experiments (Ambinder, GDC 2009). [summary] https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ValvesApproachToPlaytesting.pdf · Some The Last of Us Part II sequences "were redone like 25 times" (Evan Hill). [summary] https://huggingface.co/datasets/taesiri/GMTK-Transcripts · Portal 2 removed alternative solutions found in playtests when they were "too easy". [read] https://en.wikipedia.org/wiki/Portal_2 |
| **Art pass** | Replace grey with the kit's real look. | Portal 2: artists came in "only once the map is playtesting well", when the shape would stay put. [summary] Game Informer, above · A premature art pass "locks in early design mistakes because it becomes expensive to change the level". [summary] https://www.gamedeveloper.com/design/level-design-in-a-day-an-expert-roundtable-q-a · Robert Yang: start the art pass once a substantial part is figured out, and agree which dimensions are fixed and which are cosmetic. [summary] https://www.blog.radiator.debacle.us/2017/09/how-to-graybox-blockout-3d-video-game.html |
| **Lighting** | Lights for mood *and* for guiding the player. | Steve Gaynor: first pass is layout and flow, the second is lighting and visibility. [summary] roundtable, above · Matthias Worch (GDC 2010): lighting, effects and clutter come in a late pass once the project shifts to polish. [summary] https://es.slideshare.net/LevelDesigninaDay/gdc-2010-level-design-in-a-day-part-2-level-designers-core-space-creation-and-level-flow-matthias-worch-senior-level-designer-visceral-games |
| **Audio** | Ambience, then cues tied to the moments. | Portal 2 playtests: people like hearing GLaDOS, "but they really don't want to listen to her while they're actively thinking through a puzzle". [summary] Game Informer, above. That's a placement rule for our voice triggers. |
| **Polish and ship** | Clutter, bug fixes, performance, final checks. | Wikipedia's level design article: automated checks for falling out of bounds or getting stuck are run "as the last step before releasing a new version" (Bates 2004). [read] https://en.wikipedia.org/wiki/Level_design |

### 1.2 Bethesda: passes, not milestones

Joel Burgess's GDC 2014 talk, "How We Used Iterative Level Design to Ship Skyrim and Fallout 3", describes passes over
every level. A secondary summary gives them as roughly **Concept → Layout → Gameplay → Complete → Polish**. "The first
early iterative passes tend to yield the most impressive results." [summary]
https://www.slideshare.net/slideshow/3-10gdc2014-iterativeleveldesignprocess/34994256 ·
https://gamedeveloper.com/design/video-using-iterative-level-design-to-ship-i-skyrim-i-and-i-fallout-i-

Bethesda's 2013 kit talk explains why designers build *with finished-looking kit pieces* rather than handing a grey
layout to an artist: the handoff makes "design depend heavily on art" and needs "a good art/design relationship".
[summary] https://www.slideshare.net/JoelBurgess/gdc2013-kit-buildingfinal

The 2010 "Level Design in a Day" sessions put it as **Layout pass → Gameplay pass → Content-complete pass → polish**
(Worch). An attendee noted that "framing the process into arbitrary milestones is not recommended, but you still have to
conduct frequent reviews". [summary] https://www.gdconf.com/news/level_design_in_a_day_an_exper ·
https://worldofleveldesign.com/categories/wold-members-tutorials/sylvain_douce/gdc-2010-level-design-part1-sylvain-douce.php

**For us:** our kits already look finished (the Bethesda way), and the dressing rules are automatic. So the "art pass" is
mostly free. That makes the opposite risk real: a level that looks done before it plays well. The studio should show
each level's **pass** and keep the Look mode honest about it (§8).

### 1.3 Other studios, briefly

- **id (Doom 2016 and Eternal):** arenas paced "like a piece of music", with the arena as the "guitar solo". The Lazarus
  Labs blockout came after the team "understood what a combat arena should feel like"; geometry "is not colored in until
  later". [summary] https://blog.playstation.com/archive/2017/05/12/classic-levels-deconstructed-the-beautiful-brutality-of-dooms-lazarus-labs ·
  https://www.gamedeveloper.com/design/q-a-evolving-the-combat-design-of-id-software-s-i-doom-eternal-i-
- **Arkane (Dishonored 2, the Clockwork Mansion):** Dana Nightingale (level designer) with David Di Giacomo (level
  architect). Two people per level: one owns play, the other owns the architecture. Christophe Carrier called a level
  that rearranges itself "two levels in one, basically". [summary]
  https://www.gamedeveloper.com/design/level-design-deep-dive-i-dishonored-2-s-i-clockwork-mansion ·
  https://bethesda.net/en-US/news/designing-an-arkane-game-level
  The designer-and-architect pair is a good model for the owner (play and story) with an agent (geometry and
  dressing).
- **Naughty Dog (The Last of Us Part II):** blockouts start from reference, such as Google Maps of real Seattle blocks.
  The museum flashback went "from outline to ship" with a "narrative first" approach (Evan Hill, GDC 2022). [summary]
  https://80.lv/articles/blocktober-level-design-of-a-flooded-level-in-the-last-of-us-part-ii ·
  https://gdcvault.com/play/1027683/Level-Design-Summit-Designing-the
- **Bungie (Halo):** the 2002 GDC talk "The Illusion of Intelligence" (Butcher and Griesemer) covers the level creation
  process, with spaces built for the AI: battle lines, strategic spaces, retreat conditions. [summary]
  https://www.jmeiners.com/shamans/papers/ai/the_illusion_of_intelligence.pdf
  This is less relevant to us; we have no enemies.
- **Valve (Portal):** the Portal postmortem found "cleaner, sterile environments were more compatible with Portal's
  gameplay". A grey, dirty early look made the key elements hard to see. [summary]
  https://cdn.fastly.steamstatic.com/apps/valve/2008/GDC2008_PortalPostMortem.pdf
  This is a warning for our moss and grime rules: dressing must never hide which surfaces take portals.

---

## 2. Starting points

### 2.1 Templates and mandatory parts

- **Portal 2 Puzzle Maker:** every new chamber already has an **entry door, an exit door, and a large observation room**.
  The room "can't be deleted or duplicated" and holds the chamber's main shadow-casting light. [summary]
  https://developer.valvesoftware.com/wiki/Portal_2_Puzzle_Maker/Observation_Room · https://theportalwiki.com/wiki/Editor
  [memory] A new chamber opens as a small ready-made box room, so a first-time user is never facing a void.
- **UEFN:** the Project Browser has Island Templates (blank, terrain-only, prefab-based), Feature Examples that each teach
  one system, and brand templates. "Whether you start from an empty island level or fully populated tutorial."
  [summary] https://dev.epicgames.com/documentation/en-us/uefn/unreal-editor-for-fortnite-starter-templates
- **Dreams:** you "stamp" pre-made Elements from the Dreamiverse into a Scene. [read]
  https://en.wikipedia.org/wiki/Dreams_(video_game)
- **Minecraft:** structure blocks save and load builds as templates. Jigsaw blocks are connectors that snap templates into
  larger structures, drawn from weighted pools. [summary]
  https://learn.microsoft.com/en-us/minecraft/creator/documents/introductiontostructureblocks ·
  https://learn.microsoft.com/en-us/minecraft/creator/documents/structures/introductiontojigsawstructures
  This is the clearest public example of "doorway connectors" between reusable rooms.

**For us:** "New level" should offer three starts: **Blank** (a floor, a start point and one exit doorway, the minimum
that can be played), **Room** (a closed kit room with an entry and an exit), and **Copy of an existing level**. The entry,
the exit and the start are mandatory and can't be deleted, the way the Puzzle Maker treats its doors.

### 2.2 Metrics maps ("gyms", "metrics zoos")

- The Level Design Book defines metrics as "the sense of scale, distance, and measurements across the entire level /
  game". It recommends building a **metrics zoo** test map, world-aligned grid textures, and stress tests for a kit:
  **Loopback, Stack and Gap tests**. Player metrics are "factual numbers measured in-engine like player size, movement
  speed, maximum jump height". [summary of a mirror; the canonical site couldn't be fetched]
  https://book.leveldesignbook.com/process/blockout/metrics · https://book.leveldesignbook.com/process/blockout/metrics/modular
- A gym is "a playground level where you place boxes and measure out these metrics": a row of gaps for jump length,
  steps for step height, falls for maximum fall. [summary]
  https://coreydelorenzo.squarespace.com/designblog/2019/6/22/level-design-metrics
- Valve's published dimensions (HL2/CS:S): eye height 64 units, collision height 72, "normal" door 108 tall, "normal"
  corridor 128. Doors are "frequently significantly larger in Source than they are in real life". [summary]
  https://developer.valvesoftware.com/wiki/Dimensions_(Half-Life_2_and_Counter-Strike:_Source)
- Robert Yang (January 2026) is more relaxed: he treats metrics maps as tests of the *player controller*, not rules.
  Precision games need strict metrics; forgiving ones can eyeball and playtest. [summary]
  https://www.blog.radiator.debacle.us/2026/01/notes-on-level-design-workflow-for-3d.html
- **Psychonauts 2's Jump Metrics Tool** is the best example of turning metrics into a tool. It is "placed into the level
  when the game is not running to visualize Raz's jump arc", and it runs the jump simulation code at edit time, so any
  change to the jump's tuning shows up in the preview. [summary] https://www.doublefine.com/news/devin-article-raz-jump

**For us:** a portal game has more metrics than a platformer. We need: eye height, capsule, step-up height, standing jump
height and length, the maximum fall without harm (if any), the smallest wall that takes a portal (the portal's size plus
margin), how far a fling carries at a given fall height, doorway sizes, and the reach of a throw. Two pieces:

1. A **Gym level**, built on the Levels page from the kits, with labelled steps, gaps, ledges, portal walls of
   decreasing size, and fling drops. The route checks run on it, so if anyone changes the movement code, the gym's
   checks show what broke. (The Level Design Book's Gap and Stack tests, applied to our kit.)
2. **Live overlays in the editor that call the game's own movement code**, the Psychonauts way: a jump arc and a reach
   ring from the selected point, the fling arc from a selected portal pair, and "a portal fits here" (that one exists).

### 2.3 Brush versus mesh blockout

- **Brushes** (Hammer, TrenchBroom): convex solids, clip tool, vertex editing "that will not create invalid brushes",
  groups, **linked groups**, layers, and smart entity editors. [summary] https://trenchbroom.github.io/manual/latest ·
  https://github.com/TrenchBroom/TrenchBroom
- **Unreal's modeling tools: CubeGrid.** It "builds blockout meshes on a grid you can reposition", with push and pull, and
  its speed comes from hotkeys. When you create geometry in Modeling Mode, it **snaps to the nearest surface**. [summary]
  https://dev.epicgames.com/documentation/en-us/unreal-engine/cubegrid-tool-in-unreal-engine ·
  https://www.kodeco.com/41534020-prototyping-unreal-engine-5-level-blockouts
  A beginner gotcha: you can walk through blockout meshes until collision is enabled. [summary]
  https://forums.unrealengine.com/t/bsps-or-modeling-mode-for-block-outs-how-do-professionals-handle-collision-during-level-blockouts/2763492
- **ProBuilder (Unity):** "design, grey-box, prototype, and playtest levels without 3D modelling software". A ProBuilder
  mesh is a separate type from an ordinary Unity mesh. [summary] https://unity.com/blog/games/e-book-for-level-designers
- **Source 2 Hammer:** mesh-based, with a guided "Creating Your First Room" tutorial (make a box, hollow it, clip a
  doorway). [summary] https://developer.valvesoftware.com/wiki/Source_2/Docs/Level_Design/Creating_Your_First_Room
- **Puzzle Maker** [memory]: the world is a voxel grid. You select a face and pull it out or push it in, a whole tile at a
  time, so walls and floors are never placed one by one. The grid's units are never shown (see `SOURCES.md`).

**For us:** our world is axis-aligned boxes, which is exactly the brush and CubeGrid model. The fastest room tools are:
(a) **draw a room** by dragging a rectangle on the plan, which makes a floor, four walls and a roof from the current
kits; (b) **push or pull a face** to grow or shrink a room or cut a bay; (c) **cut a doorway** by clicking a wall. Keep
`kit: box` as the escape hatch. Collision is always on, because every piece is boxes (no gotcha for us).

### 2.4 Modular kits and grid rules (beyond `SOURCES.md`)

The Level Design Book's kit tests [summary, URL above]:

- **Loopback:** pieces chained around a loop close back on themselves.
- **Stack:** pieces stack vertically without gaps.
- **Gap:** pieces leave no cracks at any snap.

**For us:** a kit page in the studio, or a script, should run these three tests on every kit piece (wall with bays, pier,
arcade, roof with holes, stair, gallery). A new kit piece is then known to fit before anyone builds a level with it.

---

## 3. Building tools that matter

| Tool | Best example | What it does | Worth it for us? |
|---|---|---|---|
| **Snap to surface** | Unreal surface snapping, with an option to rotate to the surface normal. The rotate option is buggy for Blueprints and in UEFN. [summary] https://dev.epicgames.com/documentation/en-us/unreal-engine/actor-snapping-in-unreal-engine · https://issues.unrealengine.com/issue/UE-78886 | Drop a prop or piece onto whatever is under the cursor. | **Yes.** Props, lamps and puddles land on the surface under the cursor. Boxes stay axis-aligned, so no normal rotation is needed except for props on walls. |
| **Grid snap, several grids** | Unreal: separate move, rotate and scale grids. (`SOURCES.md`) | | Already have 5 cm and 1 m. |
| **Draw room / push-pull** | CubeGrid; Puzzle Maker. | One drag makes a room. | **Yes**, the biggest win for "blank canvas". |
| **Duplicate, array, mirror** | [memory] Hammer and TrenchBroom duplicate with offset; Blender array; Unreal Alt-drag duplicate. | Rows of piers, symmetric halls. | **Yes:** "duplicate ×N along an axis at a spacing" and "mirror across a plane through the room's centre". Cheap with boxes. |
| **Align and distribute** | [memory] Common to every 2D design tool; in 3D editors via plugins. | Line up piers, even spacing. | **Yes, small:** align to the first selected, distribute evenly along an axis. |
| **Measure** | Unreal: drag the middle mouse in an orthographic view for a ruler; grid snap can hide short drags. [summary] https://forums.unrealengine.com/t/community-tutorial-how-to-measure-distances-in-unreal-engine/610923 | Read distances. | **Yes**, on the plan and in 3D. Show metres *and* game units ("2.4 m · 1.3 jumps · 0.9 portal heights"). |
| **Jump and reach overlays** | Psychonauts 2 Jump Metrics Tool (§2.2); GDevelop's platformer trajectory extension. [summary] https://wiki.gdevelop.io/gdevelop5/extensions/platformer-trajectory/ | The real arc, computed by the game code. | **Yes**, the portal-game version: jump arc, step-ups, fling arcs. |
| **Play from here** | Unreal: right-click → Play From Here; F10 ejects to Simulate, keeping your position; "Keep Simulation Changes". [summary] https://dev.epicgames.com/documentation/en-us/unreal-engine/ineditor-testing-play-and-simulate-in-unreal-engine | Test one spot without walking there. | **Yes.** Play from the cursor, Esc back to the same camera. |
| **Instant edit and play toggle** | Mario Maker: one button between test play and the Course Maker; dying in test play drops you straight back to editing; hold the button to play from the start. [summary] https://www.mariowiki.com/Super_Mario_Maker | The loop is seconds long. | **Yes.** Our Play exists; make it one key, and on a fall or a fail return to the editor at the spot. |
| **Prefabs, instances, linked copies** | Unreal Level Instances: edit one and every copy updates; Packed Level Actors are for rendering only. [summary] https://dev.epicgames.com/documentation/en-us/unreal-engine/level-instancing-in-unreal-engine · TrenchBroom linked groups. · Source `func_instance`, with parameters through `func_instance_parms`, and slow when there are many. [summary] https://developer.valvesoftware.com/wiki/Func_instance | Reuse an assembly ("pier with arch and lamp") across levels. | **Yes, later:** an *assembly* is a saved group of pieces with an id. Placed copies are linked by default, with "unlink" to edit one. Same JSON, so agents can write them. |
| **Nested components** | Unity nested prefabs and variants (`SOURCES.md`); TrenchBroom nested groups. | | Assemblies can contain assemblies. Keep the nesting to two levels. |
| **Layers, hide and isolate** | Hammer VisGroups: "hide selected" and "hide unselected"; a warning that hidden groups don't compile. TrenchBroom layers "reduce visual clutter by hiding them". [summary] https://developer.valvesoftware.com/wiki/VisGroup | Work on the roof without the walls in the way. | **Yes:** hide, isolate and lock per group. Show hidden things in Play, unlike Hammer. |
| **Search** | [memory] Every big editor has an outliner filter. | | Already in the proposal's outline. Add search by kit, by tag and by "failing check". |
| **Cost meter** | Puzzle Maker's "too many items" error; an entity cap of about 1750 (community-reported). Valve's tips: "Sometimes, less is more." [summary] https://developer.valvesoftware.com/wiki/Portal_2_Puzzle_Maker/Common_Issues · https://developer.valvesoftware.com/wiki/Portal_2_Puzzle_Maker/Editing_Tips | Keeps maps inside the engine's budget. | **Yes:** a budget bar (boxes, draw calls, lamps, scan props, texture memory) against the game's real limits, since large pages have crashed the browser before. |

---

## 4. Puzzle and route validation

### 4.1 What shipped editors do

- **Super Mario Maker:** "a course had to be played to completion before it could be published". [read]
  https://en.wikipedia.org/wiki/Super_Mario_Maker
  When an upload bug let people skip the clear check, Nintendo purged thousands of unbeatable courses. [summary]
  https://tbreak.com/nintendo-removes-super-mario-maker-2-levels-bug/
  Clear conditions (for example "finish without jumping") are set per course and must also be met in the clear check.
  [summary] https://shacknews.com/article/112654/how-to-set-clear-conditions-in-super-mario-maker-2
- **Trackmania:** a track is *validated* by driving it start to finish in the editor. That run's time becomes the
  **Author medal**, and Gold, Silver and Bronze derive from it (×1.06, ×1.2, ×1.5, rounded up). A track whose author time
  was set by a plugin rather than driven caused a public fuss. [summary] https://wiki.trackmania.io/content-creation/map-editor ·
  https://devtrackers.gg/trackmania/p/3cc94621-changing-midori-author-time-totd-23-07-2022
- **Portal 2 Puzzle Maker:** I found **no source saying publishing needs a solve**. [summary]
  https://developer.valvesoftware.com/wiki/Portal_2_Puzzle_Maker/FAQ
  [memory] It has "Build & Test", which compiles the map (vbsp, vvis, vrad), so a test takes tens of seconds. Its validation
  is mostly by *construction*: only legal items, items stick to surfaces, connections are drawn as antlines, and
  mandatory doors are always there.
- **Valve's own chambers:** iterative playtests kept solutions "neither too obvious nor too difficult". Alternative
  solutions were removed when "too easy". In co-op, if a playtester finished with one set of portals, "the level was sent
  back to the designers". [read] https://en.wikipedia.org/wiki/Portal_2

### 4.2 Puzzle designers' tools

- **Baba Is You (Arvi Teikari):** after building a level, "I go through the level a couple times more to catch what
  unintended solutions I can find and then block them (or leave them in if I feel they're interesting enough)". "Almost
  every single level I made had at least one alternative way to solve the level." Testers found many of them. Some found
  alternatives became new *variant* levels. [summary] https://www.redbull.com/ng-en/baba-is-you-interview ·
  https://mcvuk.com/development-news/when-we-made-baba-is-you/
  No public solver; the Keke AI competition's solvers couldn't solve levels humans found easy. [summary]
  https://ar5iv.labs.arxiv.org/html/2209.04911
- **PuzzleScript (Stephen Lavelle, who also made Stephen's Sausage Roll):** a **Solve** button (F9) runs a breadth-first
  solver from the level's *current* state. It works best on small levels; time grows exponentially with size. [summary]
  https://furieuxfrangins.neocities.org/psnext/src/Documentation/solver.html
  I found no evidence that Sausage Roll shipped with or used a public solver. [summary]
- **The Witness:** I found nothing public on its internal solver tooling. Blow's concurrent-editing write-up is in
  `SOURCES.md`. A Game Informer interview notes that some puzzle elements (shadows) are things "the computer [doesn't]
  know how to analyze". [summary] https://gameinformer.com/b/features/archive/2016/03/28/afterwords-160-the-elegant-challenge-of-jonthan-blow-39-s-the-witness.aspx
- **Refraction (Smith, Butler, Popović):** a solver can satisfy constraints in ways that bypass the puzzle's intent, so the
  designers had to *constrain undesirable solutions* explicitly. [summary]
  https://www.gamedeveloper.com/business/the-saturday-paper-goldilocks-and-the-three-puzzles

### 4.3 Automated playtesting and reachability

- **Go-Explore for reachability (Microsoft Research):** uses nav-mesh heuristics to cover a 1.5 km × 1.5 km world in 10
  hours. It warns that "the nav-mesh may not cover the entire map and there are often gaps between patches". [summary]
  https://arxiv.org/pdf/2209.00570.pdf
- **The Division:** bots caught levels whose navmesh broke after someone moved props. This is the case for re-running
  checks after every change. [summary] https://www.gamasutra.com/design/the-secret-ai-testers-inside-tom-clancy-s-the-division
- **EA SEED and DICE (Battlefield V bots, GDC 2019):** a scripted navmesh agent against an RL agent, in "stuck player" and
  "exploit" sandboxes. [summary] https://media.contentapi.ea.com/content/dam/ea/seed/presentations/seed-cog2020-augmenting-automated-game-testing.pdf
- **Solver in the loop for generated levels:** ScriptDoctor (PuzzleScript) tests every generated level with BFS and
  feeds the solver's result back to the LLM. Xu and Verbrugge (2025) generate 3D multi-floor levels from room templates
  with a "two-phase repair system for navigational integrity". MarioGPT runs A* on each level. [summary]
  https://arxiv.org/pdf/2506.06524 · https://arxiv.org/html/2508.18533v1 · https://arxiv.org/pdf/2302.05981
- **Roblox Studio (April 2026):** a **Playtesting Agent** (beta) "uses the player character as an automated QA tester". It
  reads logs, takes screenshots and sends keyboard and mouse input, checking the game "against the original plan". It runs
  as a sub-agent so the main agent's context stays clean. Early users reported reliability problems. [summary]
  https://about.roblox.com/newsroom/2026/04/roblox-studio-going-agentic ·
  https://devforum.roblox.com/t/studio-beta-studio-assistant-mcp-playtest-agent/4566767

### 4.4 What this means for a box-world portal game

Our world is boxes, and movement is known code, so we can do much better than navmesh guessing. That is the big
advantage of "kits expand to boxes".

1. **A reachability graph, computed, not hand-aimed.** The nodes are walkable box tops (cells on a fine grid). The edges
   are walk, step-up, drop and jump, each checked with the real movement code (the route sim already copies it). Portal
   edges: from any reachable cell, any portal-able face in line of sight within throw range can be a portal end, and a
   pair of such faces links their landing spots. Flings come from falls into floor portals. A breadth-first search gives:
   - **Can the exit be reached?** (a clear check by machine)
   - **Unreachable areas**, shown as a red overlay. These are dead space or a bug.
   - **The shortest solution**, in portal shots. Designers want to know when the exit is reachable with **zero portals**
     or by a much shorter route than intended (the Baba Is You and Portal 2 "too easy" problem).
   - **Soft-locks:** places you can reach but can't leave (MarioGPT's "tight space from which it can not escape").
2. **Recorded clear runs become checks.** Like Trackmania's author time, the owner's own successful playthrough (start
   point, portal shots, path) is recorded and saved into the level's `checks`. That replaces hand-written route throws for
   new levels: 56 routes were hand-written for one level, and that doesn't scale.
3. **Gates.** A level can't be marked *ready* or linked from another level until (a) the machine finds a route to the
   exit, and (b) a human clear run is recorded on the current revision. The Mario Maker rule, with the Trackmania detail
   that the run is tied to the version it was made on.
4. **Intent checks.** A level can declare "the exit must need ≥ 2 portals" or "the gallery must not be reachable without
   the fling". These are Mario Maker's clear conditions turned around, as constraints on the *design*, and the solver
   checks them (Refraction's lesson).

---

## 5. Linking levels

### 5.1 How engines join levels

- **Source (Half-Life 2, Portal): a landmark plus a changelevel trigger.** Both maps contain an `info_landmark` with the
  same name, at the same spot in the shared space. A `trigger_changelevel` names the landmark and the next map. The
  player's position and view carry over *relative to the landmark*. "Parts of one level are included inside the next";
  the shared area must be identical in both maps (copy and paste it). The two triggers must not overlap in the two maps.
  A one-way link uses a return trigger the player can't reach. `trigger_transition` volumes say which objects travel
  along. [summary] https://developer.valvesoftware.com/wiki/Level_Transitions ·
  https://developer.valvesoftware.com/wiki/Info_landmark · https://developer.valvesoftware.com/wiki/Trigger_changelevel ·
  https://twhl.info/wiki/page/Tutorial%3A_Changing_Levels/7836
- **Portal 2:** elevators move the player between chambers. Transitions sit "in short corridors between two heavy
  security doors". [summary] https://developer.valvesoftware.com/wiki/Level_Transition_(Portal_2) ·
  https://developer.valvesoftware.com/wiki/Elevator_(Portal_2)
  A fan note: Portal 1 and HL2 froze the view with a small "Loading" box, which kept the sense of a continuous place.
  [summary, opinion]
- **Unreal:** older projects stream sublevels with **Level Streaming Volumes** or from Blueprints. Since UE5, **World
  Partition** streams a grid automatically, and **Data Layers** filter what loads; designers can switch Data Layers at
  runtime from a sequence. Forum users find World Partition gives "less control" and handles vertical worlds poorly.
  [summary] https://dev.epicgames.com/documentation/unreal-engine/level-streaming-in-unreal-engine ·
  https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition-in-unreal-engine ·
  https://dev.epicgames.com/documentation/unreal-engine/world-partition-data-layers-in-unreal-engine
- **Manifold Garden:** each level is wrapped by copies of itself on a grid (falling resets you to the top). Built in Unity,
  with a GPU instancing pipeline rewritten so portals and wrapping work without flaws. A design rule: a level's thumbnail
  should be recognisable at a glance. [summary] https://blog.siggraph.org/2020/12/manifold-garden-takes-control-with-a-gpu-rendering-pipeline.html/ ·
  https://gdcvault.com/play/1023553/Level-Design-Workshop-Level-Design
- **Antichamber:** Unreal Engine 3 and UnrealScript, impossible spaces from bending the engine. One unverified forum claim
  says truly seamless portal doors needed native code. [summary]
  https://www.unrealengine.com/blog/antichamber · https://forums.unrealengine.com/t/building-paradox-levels-like-some-stanly-parable-aspects/73107/2

### 5.2 Hub or linear

- Hub and spoke: a safe central hub with paths out and back. Unlocking spokes one by one turns a hub back into a line.
  Frictional: linear is easier to build and script; hubs give freedom but are harder to control. A Game Developer series
  sorts paths into **linear**, **forked** (lines joined by a hub) and **spiderweb** (many forks and hubs). [summary]
  https://frictionalgames.com/?p=464 · https://www.gamedeveloper.com/design/trinity-part-8-paths
- [memory] Portal and Portal 2 are linear chains of chambers, with the story carried by the corridors between them.
  Metroid and Dark Souls are interconnected webs with shortcuts that unlock later.

### 5.3 How editors author connections

- **Source:** connections are *named entities in both maps* (the landmark name, and the target map name on the trigger).
  There's no global view; you find out a link is broken by playing it.
- **Unreal:** the persistent level lists its sublevels; streaming volumes are drawn in the world.
- **Puzzle Maker:** [memory] no linking; each chamber stands alone, with fixed entry and exit elevators.
- **Dreams:** a Dream links Scenes with "doorway" gadgets, and there's a graph view of the Scenes in a Dream. [read for
  Scenes; the doorway gadget and graph view are memory] https://en.wikipedia.org/wiki/Dreams_(video_game)
- **Minecraft jigsaw:** each connector names the pool it accepts and the name it matches. Validation is by the generator.
  [summary, URL above]

**For us (our levels are room-sized, and the door crossing already exists):**

- A **link** joins *doorway A in level X* to *doorway B in level Y*. The doorways are the landmarks: the game keeps the
  player's position and yaw relative to the doorway, which is what `info_landmark` does.
- **Same vestibule on both sides.** The studio checks that both doorways have the same width and height and the same
  "outside" kit (stair, sill), and can copy the vestibule from one side to the other. That's the Source "make the shared
  area identical" rule, enforced instead of advised.
- **Load during the crossing.** The slab, the stair or a short corridor between two doors hides the load, as Portal 2's
  corridors do. The game has a one-level memory budget, so: preload Y's file and shaders while in the vestibule, swap
  when the slab shuts.
- **A level graph on the Levels page**: one node per level (its thumbnail, per Manifold Garden), edges for links, and
  one-way or two-way marked. Clicking an edge opens both doorways side by side. A broken link (missing doorway, size
  mismatch, target not *ready*) is shown in red. That is the global view Source never had.
- **Start linear.** Cistern → level 2 → level 3, one-way. Add a hub later only if the story needs one.

---

## 6. Accessible editors: what makes them learnable

| Editor | What makes it learnable | Source |
|---|---|---|
| **Portal 2 Puzzle Maker** | Made so novices needn't learn Hammer. A small set of items ("fiction-appropriate constraints") and simple connections between them, so there's no scripting. Valve built prototypes and watched many people use it. The aim: anyone can pick it up and *enjoy* using it. 35,000 maps in a few days, more than 150,000 in a month. | [read] https://en.wikipedia.org/wiki/Portal_2 · [summary] https://gangles.ca/?p=258 · https://www.neowin.net/news/interview-valve-talks-about-portal-2s-new-puzzle-editor/ · "not intended as a replacement of Hammer" https://developer.valvesoftware.com/wiki/Portal_2_Puzzle_Maker |
| **Super Mario Maker** | Started as Nintendo's *internal* level tool. Tezuka: making courses is "not as difficult or out of reach as drawing". Elements **unlock gradually** (over nine days, then by how much you create). Elements combine (wings on anything, enemies in pipes). One button switches between edit and play. Clear check before upload. | [read] https://en.wikipedia.org/wiki/Super_Mario_Maker · Miyamoto: the tools team pitched it. [summary] https://time.com/4030885/super-mario-maker-nintendo-wii-u |
| **Super Mario Maker 2** | **Yamamura's Dojo**: 45 lessons (Beginner, Intermediate, Advanced) on building basics, guiding the player, atmosphere, and fairness ("don't use unfair or unexpected traps"). | [summary] https://www.mariowiki.com/Yamamura%27s_Dojo |
| **Dreams** | Reduced creation to something "as simple as sketching". Two guides teach it through in-game tutorials, and a story campaign shows what's possible. Stamp pre-made Elements; publish as remixable. The toolset is broad enough that reviewers found the tutorials couldn't be skipped. | [read] https://en.wikipedia.org/wiki/Dreams_(video_game) · [summary] https://gameinformer.com/2019/04/23/what-can-you-make-in-dreams-after-a-week-day-5 |
| **Roblox Studio** | Greybox tutorial curriculum; Team Create with drafts, commits with messages, comments, version history. | [summary] https://create.roblox.com/docs/tutorials/curriculums/core/building/greybox-a-playable-area · https://create.roblox.com/docs/projects/collaboration |
| **UEFN** | Starter islands and feature examples that each teach one system; a "build your first island" path; playtest in Fortnite. | [summary] https://dev.epicgames.com/documentation/en-us/uefn/unreal-editor-for-fortnite-starter-templates |
| **Halo Infinite Forge** | Visual node-graph scripting "combining elements in a simple visual flowchart"; a memory budget meter limits a map's size. | [summary] https://www.halowaypoint.com/news/halo-infinite-forge-fundamentals · https://www.purexbox.com/news/2022/09/video-halo-infinite-shows-off-forge-modes-scripting-and-bots |
| **Far Cry Arcade** | "Part map editor and part game design tool", with assets from other Ubisoft games. Criticised for weak sharing; dropped in Far Cry 6. | [summary] https://news.ubisoft.com/en-us/article/7B552V75U9oSkS7LaMilT4/far-cry-arcade-dramatically-expands-far-cry-5s-map-editor · https://www.gameinformer.com/2021/06/02/far-cry-6-wont-offer-map-editor-arcade-mode-not-returning-for-future-games |
| **Trackmania** | Snap-together blocks; validation run sets the medals. | [summary] https://wiki.trackmania.io/content-creation/map-editor |
| **Minecraft** | Everything is one grid; structure blocks save and reuse builds. | [summary] Microsoft Learn, above |

**What they share:**

1. **Few pieces, designed to combine.** Puzzle Maker items, Mario Maker parts. The constraint is the feature.
2. **A grid that hides units.** Puzzle Maker shows tiles, Mario Maker blocks, Minecraft blocks.
3. **Mandatory parts are placed for you** (entry, exit, observation room), so a new level is never empty and never
   unfinishable.
4. **Play is one button away**, and returns you to where you were.
5. **A guided first level.** Dreams' tutorials, Yamamura's lessons, UEFN's "first island".
6. **A gate at the end** (clear check, validation run). Publishing implies the level has been played.
7. **A budget you can see** (Forge memory, Puzzle Maker item count). Limits feel fair when they're visible.

---

## 7. A designer and an AI (or a second designer) on one level

### 7.1 Research on co-creative level editors

- **Morai Maker** (Guzdial and others): a human and an AI take turns editing a Mario level in one editor. In over 100
  participants, "level designers vary in their desired interactions with, and role of, the AI", and the AI changed how
  people designed. Hence the paper's title, "Friend, Collaborator, Student, Manager". [summary]
  https://arxiv.org/abs/1901.06417 · https://ar5iv.labs.arxiv.org/html/1809.09420
- **Sentient Sketchbook** (Liapis, Yannakakis, Togelius): live quality scores and visual aids on a map sketch, with
  suggestions offered while you edit. In a triple-blind study, designers with a mixed-initiative tool showed more
  engagement and said it "inspired new ideas and design directions". [summary] https://arxiv.org/pdf/2005.07478
- **Evolutionary Dungeon Designer:** found frustration when the AI's role was one-directional. [summary]
  https://ojs.aaai.org/index.php/AIIDE/article/download/21957/21726
- **SuSketch:** surrogate models predict how gameplay will go, as a design assistant. [summary]
  https://ar5iv.labs.arxiv.org/html/2103.11726

### 7.2 Shipped tools

- **Roblox Studio, April 2026: Planning Mode** (`/plan`) reads the game's code and data model, asks clarifying questions,
  and writes a plan for the user to refine *before* it builds. Then it builds, then the **Playtesting Agent** checks the
  result against the plan. Roblox calls this "agentic loops: cycles of planning, execution, testing, and refinement".
  They report that 44% of their top 1,000 creators use their Assistant or third-party AI through MCP. [summary]
  https://about.roblox.com/newsroom/2026/04/roblox-studio-going-agentic ·
  https://devforum.roblox.com/t/announcing-planning-mode-for-roblox-assistant/4580715 ·
  https://techcrunch.com/2026/04/16/robloxs-ai-assistant-gets-new-agentic-tools-to-plan-build-and-test-games/
- **Roblox Team Create:** *drafts* (your edits don't affect others until you commit, with a message), "Compare With
  Server" when someone else committed the same thing, comments, version history. [summary]
  https://create.roblox.com/docs/projects/collaboration
- **Unreal Multi-User Editing:** live sync. The person dragging holds exclusive control of those actors, and conflicting
  edits by others are reverted. Each user appears as an avatar you can jump to. The **Collab Viewer** template adds shared
  measurements, annotations, bookmarks and X-ray for design reviews. [summary]
  https://dev.epicgames.com/documentation/en-us/unreal-engine/multi-user-editing-overview-for-unreal-engine ·
  https://www.unrealengine.com/tech-blog/preparing-for-the-future-of-architecture-with-collab-viewer-template
- Change lists with accept or reject per change, pins, Figma, Google Docs, and GitHub suggestions are covered in
  `SOURCES.md`.

### 7.3 What this means for us

- **Let the owner pick the agent's role per request.** Four roles: *suggest* (pins and ideas only), *propose* (change list
  for review), *build* (a whole blockout as a proposal), and *finish* (dressing, light, sound on an approved blockout).
  This is Morai Maker's finding turned into a menu.
- **Plan before geometry.** For a new level the agent first sends a **plan**: beats, bubble diagram, metrics used, the
  portal idea, intended solution(s), and intent checks. The owner edits and approves it. Only then does the agent build.
  This is Roblox's Planning Mode and Bethesda's "no detailed paper maps": the plan is short, and the blockout is the real
  design.
- **The agent's proposal must pass the solver and include a recorded run** (§4.4) before it is shown. It also states its
  shortest route and any unintended shortcuts it found and kept, with reasons (Baba Is You).
- **Variants are cheap; use them.** For a layout question, send A and B as two proposals on the same base. Sentient
  Sketchbook and the mixed-initiative study show suggestions are valued most for ideas.
- **Pins in 3D, tied to pieces**, are already in the proposal. Add a *camera* to each pin (the Collab Viewer's bookmarks),
  so "look here" opens the exact view.
- **The designer and architect split** (Arkane): the owner owns the beats, the puzzle and the story moments; agents own
  geometry tidy-up, dressing, light and checks. The studio's role menu can make this the default.

---

## 8. What Portals should take

Sized for a static browser site, one owner and AI agents. In order. Each step can be built and used on its own. "S" is
about one worker session, "M" two to three, "L" more.

### P0: start a level from nothing (the owner's ask)

1. **Level registry and "New level"** (S–M). A `levels/index.json` lists levels with id, label, style, pass and links.
   "New level" offers **Blank** (floor, start, one exit doorway), **Room** (a closed kit room with an entry and an exit),
   and **Copy of…**. Start, entry and exit are mandatory and can't be deleted (Puzzle Maker). **The look comes from the
   level's `style` field, never from its name.** This removes the `r.name === "cistern"` branches, at least as far as a
   new level needs.
2. **Draw room, push and pull, cut doorway** (M). On the plan, drag a rectangle to make floor, walls and roof from the
   chosen kits. In 3D, drag a face to extend a room or sink a bay. Click a wall to cut a doorway (CubeGrid, Puzzle Maker,
   Hammer's "first room"). This turns a blank canvas into a playable room in under a minute.
3. **One-key play from here, and back** (S). Play from the cursor's spot. Esc returns to the same camera. A fall or a
   fail drops you back into editing at that spot (Unreal "Play From Here", the Mario Maker toggle). Play exists; this
   makes it the main loop.
4. **Metrics overlays from the real movement code** (M). Jump arc and step-up reach from the selected point; fling arc
   from a fall height; "a portal fits here" (exists); a ruler that reads metres and "jumps" (Psychonauts 2, Unreal
   measure). Shown in Blockout mode, toggled with one key.

### P1: know it plays before anyone dresses it

5. **Reachability solver over the box world** (M–L). Walk, step, drop, jump, and portal edges from line of sight to
   portal-able faces, using the route sim's movement code. Outputs: exit reachable yes or no, unreachable cells (red
   overlay), soft-lock cells, shortest route in portal shots, and "exit reachable with 0 portals" as a warning. Runs on
   every save (in a worker, so the page stays smooth). Agents run the same code from the command line.
6. **Recorded clear runs become checks** (S–M). Play records start, path and portal shots. "Save as check" adds it to the
   level's `checks` on the current revision. A new level needs no hand-written routes (Trackmania author time).
7. **Pass and gate** (S). Each level shows its pass: *Plan → Blockout → Played → Look → Light → Sound → Polish → Ready*.
   It can't become **Ready**, or be linked from another level, until the solver finds the exit and a human run on this
   revision is recorded (Mario Maker clear check; Bethesda passes). Look mode stays available at any pass, but shows a
   "blockout not played yet" banner, because a finished look too early locks in mistakes.
8. **The Gym level** (S, once the kits exist as kits). Built in the studio from the kits, with labelled gaps, steps,
   portal walls of shrinking size and fling drops. Its checks guard the movement code and the kit pieces (the Level
   Design Book's metrics zoo and kit tests).

### P2: link levels

9. **Links between doorways, landmark-style** (M). `links: [{ from: "cistern:exit", to: "stairhall:entry", oneWay: true }]`.
   The player's position and yaw carry over relative to the doorway (Source `info_landmark`). The studio checks that
   both doorways match in size and outside kit, and can copy the vestibule across. The next level's file and shaders
   load while the player is in the vestibule; swap when the slab shuts (Portal 2's corridors between doors).
10. **Level graph view** (S–M). Thumbnails as nodes, links as edges, broken or unready links in red. Click an edge to see
    both doorways side by side. Start with a linear chain.

### P3: build faster

11. **Snap to surface for props, lamps and puddles; duplicate ×N, mirror, align, distribute** (S–M).
12. **Hide, isolate and lock groups; search by kit, tag or failing check** (S).
13. **Assemblies (linked copies)** (M). A saved group of pieces with an id, placed as linked copies, with "unlink" to
    edit one. Two levels of nesting at most (Unreal Level Instances, TrenchBroom linked groups). Gives reuse across levels
    and a shared vestibule.
14. **Budget bar** (S). Boxes, draw calls, lamps, scan props and an estimate of texture memory, against the game's limits
    (Puzzle Maker's item limit, Forge's memory meter).

### P4: work with agents on whole levels

15. **Role menu for agent requests** (S): suggest, propose, build blockout, finish. The level's brief and plan live in
    the level file, as a short `plan` block: beats, intended solution, intent checks.
16. **New-level proposals** (M). An agent sends a whole level as a proposal: plan, blockout, solver report, recorded
    route (made by replaying the solver's route), and any shortcuts it found and kept. Variants A and B on the same
    base. The owner tries each with Play before accepting.
17. **Pins with camera views** (S). Each pin saves its view, so "look here" opens the exact shot (Collab Viewer
    bookmarks).

### A first new level, end to end, with all of the above

The owner writes a two-line brief. The agent sends a plan; the owner edits it. The agent sends a blockout proposal that
passes the solver. The owner plays it, moves walls, and records a clear run. The level reaches *Played*. Style rules give
it the look; the owner tunes lamps (*Light*) and sets voice triggers away from the puzzle's thinking moments (*Sound*,
the Portal 2 GLaDOS lesson). The agent polishes. The level becomes *Ready* and is linked from the cistern's exit.

---

## 9. What to skip, and why

| Skip | Why |
|---|---|
| **Free-form mesh modelling, CSG, vertex editing, slopes, rotated pieces** | Collision, portals and the solver all depend on axis-aligned boxes. Hammer, TrenchBroom and ProBuilder power isn't worth losing the solver. Special shapes stay `special:*` kits written in code. |
| **World Partition, streaming grids, HLODs** | Our levels are room-sized and one is loaded at a time. Loading during the door crossing covers it. |
| **Node-graph scripting** (Forge, Dreams gadgets, Blueprints) | Our story needs a short list of triggers and actions (already in the plan). A graph editor is a large build, and agents write the JSON directly anyway. Revisit only if triggers start needing logic. |
| **Real-time multi-user editing** (Unreal Multi-User, Roblox Team Create live) | One owner and asynchronous agents. Change lists with per-change review already work, and are easier to review than live edits. Borrow only the *ideas*: drafts, commit messages, camera bookmarks. |
| **RL or Go-Explore playtest bots, navmesh agents** | Our world is small and our movement rules are exact, so an exhaustive solver over boxes is more complete and far cheaper than learned agents. Keep the Roblox-style "agent plays the build and takes screenshots" idea for *looks* checks only. |
| **ML level generation** (MarioGPT-style models) | Agents writing the kit JSON with the solver in the loop is the same lesson, without training anything. |
| **A sharing community, a Workshop, ratings, remix credits** | One owner. Far Cry Arcade shows sharing is a whole product. Not needed. |
| **Gradual unlocks of kit pieces** (Mario Maker's nine days) | Built for strangers learning a toolbox. The owner wants everything now. A short guided "first room" walkthrough on the page is enough onboarding. |
| **Hiding all units** (Puzzle Maker) | The owner and the agents need to talk in exact numbers. Show metres *with* game-meaningful units (jumps, portal heights) instead of hiding them. |
| **A separate blockout tool or page** | Pain point 5 in the proposal: the Stair Hall blockout was built twice. Blockout is a *mode* of the Levels page, on the same file. |
| **Hand-placed light baking as a pipeline step** | Lighting is rules plus a few tuned lamps (proposal §6). A bake step adds a build pipeline that a static site doesn't need yet. |

---

## 10. Gaps and things to verify

- The Level Design Book (blockout, metrics, kit tests) was read only through search excerpts of a mirror. Check
  https://book.leveldesignbook.com/process/blockout and `/metrics` directly once the host is allowed.
- Whether the Portal 2 Puzzle Maker required a solve before publishing: I found no source either way.
- The exact names of Bethesda's passes ("Concept → Layout → Gameplay → Complete → Polish") come from a secondary summary
  of the slides.
- Steve Lee's pre-blockout method is second-hand (a Chinese study note of his videos).
- Robert Yang's January 2026 workflow post was seen only as a search excerpt.
- Roblox's Playtesting Agent is in beta (April 2026). Its reliability reports are from the forum.
- Dreams' doorway gadget and Scene graph, the Puzzle Maker's push-pull voxel editing and Build & Test compile, and Mario
  Maker's "die and return to the editor" are from memory or wiki summaries, not primary sources.
