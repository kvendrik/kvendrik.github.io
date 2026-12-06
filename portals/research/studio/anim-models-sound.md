# Animations, models and sound inside levels: how studios tie their tools together

Research for connecting the Portals workshop pages (Animations, Models, Levels, Workshop). It builds on
`research/levels/PROPOSAL.md` and `SOURCES.md` and does not repeat them: the level file, kits, change lists, prefabs and
Level Instances are covered there.

**How the sources were read.** In this session `dev.epicgames.com`, `developer.valvesoftware.com` and `docs.unity3d.com`
(as well as `gamedeveloper.com`, as before) could not be fetched directly. Every citation below comes from web-search
results, which quote the pages. They are cited by URL, but I did not read them in full. Lines marked **[memory]** are
things I know but could not confirm with a source in this session. Treat them as likely but unchecked.

**What Portals already has (read from the code, not changed).** These were checked so the advice fits the code:

- The level file (`levels/cistern.level.json`) has `triggers` with actions `{ say, moment, clip, delay, gain, wet,
  duckFor }` (`src/ours/level.ts`). It has one trigger, `t-weird`, which uses a `look` condition, an `after` condition and
  `once: "loop"`.
- Voice lines and moment timings are constants in code (`src/ours/moments.ts`: `VOICE`, `WHAT_IS` with `at`, `gain`,
  `wet`, `rampIn` and so on).
- Sound placed in the room is code (`src/ours/cisternSound.ts`: HRTF panners, drips, a bed). Mixer groups are in
  `src/ours/mix.ts`.
- Model "import settings" are spread over two places. One is the Models page's `MODELS` list
  (`src/ours/modelViewer.tsx`), with `scale`, `scaleNote` ("file in millimetres"), `rot`, `credit`, `licence`, `source`
  and `where`. The other is each prop piece in the level (`params.file`, `height`, `yaw`, `aged`).
- The Animations page's clips (`src/timeline/clips/`) bind layers to game targets by path. A clip has `marker`
  layers, but nothing outside the page listens to them.

---

## 1. Cinematics and scripted sequences bound to levels

### Unreal: Level Sequences in Sequencer

- **A sequence is an asset that refers to level actors through bindings.** Possessables reference an actor that already
  exists in the level. Spawnables are actors the sequence creates itself, shown with a lightning-bolt icon. "Convert to
  Spawnable" copies the level actor into the sequence and deletes it from the level. Dragging an asset from the Content
  Browser into the Sequencer outliner makes a spawnable.
  https://dev.epicgames.com/documentation/en-us/unreal-engine/spawn-temporary-actors-in-unreal-engine-cinematics ·
  https://docs.unrealengine.com/4.27/ko/AnimatingObjects/Sequencer/Overview/SpawnablesPossessables
- **Bindings can be overridden at runtime** ("Dynamic Binding"). This is how one sequence targets an actor that only
  exists while the game runs, such as the player pawn. https://dev.epicgames.com/documentation/unreal-engine/dynamic-binding-in-sequencer
  **[memory]** Bindings are stored by GUID inside the sequence, with the actor reference resolved per level. That is why
  converting between possessable and spawnable can break references (a bug report on this: https://issues.unrealengine.com/issue/UE-149297).
- **The level holds an actor that plays the sequence.** The Level Sequence Actor has *Auto Play* and *Disable Camera
  Cuts* ("causing the sequence to not take control of the camera").
  https://dev.epicgames.com/documentation/en-us/unreal-engine/play-cinematics-from-blueprints-in-unreal-engine
- **Gameplay starts it.** Epic's how-to puts a Box Trigger in the level. On Actor Begin Overlap, the Level Blueprint calls
  Play on the sequence player. To replay, call Set Playback Position 0 first. To keep a sequence's end state, set the
  track's *When Finished* to *Keep State* (the other choice restores the state from before).
  https://docs.unrealengine.com/4.27/AnimatingObjects/Sequencer/HowTo/TriggeringSequences
- **Camera cuts can blend into and out of gameplay.** The Camera Cut track has *Can Blend*: drag a section's corner to
  ease from the player's camera into the shot and back.
  https://dev.epicgames.com/documentation/unreal-engine/cinematic-camera-cut-track-in-unreal-engine
- **The sequence talks back to gameplay through the Event Track.** A Trigger event fires on its keyframe. A Repeater
  event fires every frame of its section. Both run in the sequence's own *Director Blueprint*, can carry parameters, and
  reach the Level Blueprint through an interface.
  https://dev.epicgames.com/documentation/unreal-engine/cinematic-event-track-in-unreal-engine ·
  https://dev.epicgames.com/documentation/unreal-engine/trigger-level-blueprint-events-from-sequencer-in-unreal-engine
- **Preview happens in the level.** **[memory]** Opening a Level Sequence scrubs the actual level in the editor viewport,
  and spawnables appear only while the sequence is open. That is the point of a *level* sequence: you author it in place.
  UEFN (Fortnite) replaces the Blueprint step with a *Cinematic Sequence device*, wired to triggers like any other
  device: https://dev.epicgames.com/documentation/en-us/uefn/sequencer-and-control-rig-in-unreal-editor-for-fortnite

### Unity: Timeline and the PlayableDirector

- **The asset and the scene are separate.** The Timeline asset holds tracks. The PlayableDirector component in the scene
  holds the *bindings*: a table of each track against the scene object it drives. The same timeline can therefore drive
  different objects in different scenes.
  https://docs.unity3d.com/Packages/com.unity.timeline@1.8/manual/playable-director.html
- **Signals go back to gameplay.** A Signal Track emits SignalAssets to a bound SignalReceiver, which maps each signal to
  a reaction. The receiver must be bound to the track, or sit on the director itself.
  https://docs.unity3d.com/Packages/com.unity.timeline@1.8/api/UnityEngine.Timeline.html ·
  https://forum.unity.com/threads/signal-receiver-trigger-problem.872293/
- **Other tracks:** Activation tracks switch objects on and off. Control tracks run sub-timelines, particles or
  prefabs. The Timeline window previews without entering Play mode (older versions had no audio in that preview).
  https://docs.unity3d.com/Packages/com.unity.timeline@1.8/api/UnityEngine.Timeline.ActivationTrack.html ·
  https://docs.unity3d.com/2018.4/Documentation/Manual/TimelinePlaybackControls.html

### Godot: the same ideas in a small engine

- One AnimationPlayer can sequence others through *Animation Playback tracks* ("animate several characters in a
  cut-scene"). *Audio Playback tracks* place sound files on the timeline. *Call Method tracks* call functions at set
  times, but "are not executed when the animation is previewed in the editor for safety".
  https://docs.godotengine.org/en/stable/tutorials/animation/animation_track_types.html
  The Animations page already makes the better choice here: it runs the real game, so the events do happen.

### Valve: Faceposer scenes, `logic_choreographed_scene` and I/O

- **The scene and the map are separate files.** A scene (`.vcd`, Valve Choreography Data, a plain-text format) is made
  in Faceposer. It holds the actors' speech, gestures, look-ats and moves on a timeline. The map places a
  `logic_choreographed_scene` entity that names the file (`SceneFile`).
  https://developer.valvesoftware.com/wiki/Logic_choreographed_scene · https://developer.valvesoftware.com/wiki/VCD
- **Binding by slot names.** The scene refers to `!target1`…`!target8`, and the entity's `target1`…`target8`
  keyvalues name the map entities that fill those slots. Inputs: `Start`, `Pause`, `Resume`, `Cancel`, `Trigger`.
  Outputs: `OnStart`, `OnCompletion`, `OnCanceled`, and `OnTrigger1`…`OnTrigger16`. The numbered outputs are fired by
  trigger events placed on the scene's timeline. https://developer.valvesoftware.com/wiki/Scripted_scene ·
  https://developer.valvesoftware.com/wiki/Scene_Triggers
- **Gameplay starts it with plain entity I/O.** A trigger brush's `OnTrigger` sends `Start` to the scene, and the
  scene's `OnTriggerN` drives doors, lights and NPCs. `logic_scene_list_manager` cleans up a list of scenes.
  https://developer.valvesoftware.com/wiki/Logic_scene_list_manager
- **Look triggers for first person.** `trigger_look` fires when the player, standing in its volume, has looked at a
  target for `LookTime` seconds within `FieldOfView` (a dot product). `Timeout` and `OnTimeout` handle a player who never
  looks. https://developer.valvesoftware.com/wiki/Trigger_look
- **Portal 2's lines are a table with queueing.** GLaDOS's lines are entries in a Squirrel *scene table*. The map calls
  `RunScriptCode GladosPlayVcd(index)` on `@glados`. Each entry can say `queue` (wait if another line is playing),
  `queuetimeout` (drop the line if it waits too long), `queueforcesecs` (interrupt the current line after waiting that
  long) and `skipifbusy` (play only if nothing else is).
  https://developer.valvesoftware.com/wiki/Making_GLaDOS_speak · https://developer.valvesoftware.com/wiki/Portal_2_VCDs ·
  https://www.theportalwiki.com/wiki/Template:PatchDiff/October_4,_2011_Patch/update/scripts/vscripts/choreo/glados_scenetable_include_manual_act3.nut
- **Captions are keyed to sound names.** Closed captions attach to soundscript entries, not file paths, and are compiled
  per language. A caption with no sound has no length, so it vanishes at once.
  https://developer.valvesoftware.com/wiki/Closed_Captions

### Source 2 and Half-Life: Alyx

- The public Alyx tools keep entity I/O and `logic_choreographed_scene`. Lua VScript there is limited because "the main
  game doesn't use VScript". There is also a `point_player_speak` for the player's own voice.
  https://developer.valvesoftware.com/wiki/Half-Life:_Alyx_Workshop_Tools/Lua_Scripting ·
  https://developer.valvesoftware.com/wiki/Point_player_speak
- **Design lessons for first person.**
  - "Moving the player without their input in VR didn't work very well."
    https://venturebeat.com/business/half-life-alyx-ama-everything-we-learned
  - Playtesters fidgeted (throwing cups, opening doors) during the long intro, so Valve cut it down a lot.
    https://pcgamer.com/how-fidgeting-playtesters-convinced-valve-to-drastically-shorten-half-life-alyxs-intro
  - Valve thinks of its single-player games as a "track": many choices, one direction.
    https://uploadvr.com/valve-interview-half-life-alyx/

### Half-Life 2, Portal 2 and other first-person games

- **Half-Life 2** kept the player in control and drew the eye with staged events. Birds scripted to take flight are the
  usual example: https://gamedeveloper.com/design/how-designers-turn-heads. The claim that HL2 "never" takes control is
  disputed. Valve's designers said "we're really taking a lot of that control" in scripted moments, and a summary of a
  Bill Van Buren talk says the FOV went from 90 to 75 in play and about 50 for the final Breen scene.
  https://www.pcgamer.com/meet-the-minds-behind-half-life-2/3 · https://www.bfi.org.uk/features/half-life-2-20-years-valve-shooter ·
  https://games.slashdot.org/story/05/07/10/2328200/bill-van-buren-talks-half-life-2
- **Firewatch.** The dialogue system ("Do You Copy?", GDC 2017, Patrick Ewing of Campo Santo with William Armstrong of
  Unity) began as "an interrupt-heavy bark system" and grew into long conversations that the player can interrupt at
  any time. https://gdcvault.com/play/1024000/Do-You-Copy-Dialog-System ·
  https://gdconf.com/news/come-gdc-2017-hear-firewatchs-unique-dialog-system-works
  The animator wanted Henry to have a full body whenever the player looks down: walking, climbing, picking things up.
  https://gameinformer.com/b/news/archive/2016/02/12/how-first-person-games-trick-our-brains-by-creating-monstrosities-firewatch-edition
  For its next game the studio moved from Firewatch's one large state machine to small local state machines, single
  animations and Playables timelines. https://activation.unity3d.com/madewith/in-the-valley-of-gods
- **What Remains of Edith Finch** is 13 vignettes, each with its own mechanic and look, made from more than 13
  prototypes (Ian Dallas, GDC 2018).
  https://www.gamedeveloper.com/design/video-weaving-13-prototypes-into-1-game-for-i-what-remains-of-edith-finch-i-
  The lesson for Portals: each scripted moment can be its own small authored piece, like a clip, rather than one big
  system.

### Naughty Dog, Bungie/Halo, Respawn

- **Naughty Dog's IGCs** (in-game cinematics) run in real time in the engine and sit between gameplay and full
  cutscenes. In Uncharted 2, most moves from play into a cinematic happen during a forced player action, which hides the
  seam. https://80.lv/articles/a-talk-on-interactive-cinematics-in-uncharted-4/ ·
  https://gdcvault.com/play/1012783/Creating-the-Active-Cinematic-Experience ·
  https://www.destructoid.com/?p=63130
- **Halo** missions are scripted in HaloScript, a Lisp-like language. Scripts can be dormant until another `wake`s them.
  `sleep_until <condition> [timeout]` waits on things like a trigger-volume test, and the timeout lets a script carry on
  if the player never does the thing.
  https://learn.microsoft.com/en-us/halo-master-chief-collection/h3/individual/haloscriptoverview
- **Respawn** (Titanfall) scripts in a modified Squirrel with a static type checker. Its designers "create and script
  everything from systems and gameplay to 'wow' cinematic moments", working with animation, sound and FX. The Titanfall 2
  campaign was built in short "action block" prototyping sprints.
  https://developer.valvesoftware.com/wiki/Titanfall/Scripting · https://gameranx.com/?p=15979 ·
  https://gamedeveloper.com/design/understanding-i-titanfall-2-i-s-action-block-level-prototyping-process
  I found nothing public on Respawn's sequence tools.

### The pattern across all of them

1. The **sequence is its own asset** (Level Sequence, Timeline, VCD, clip), edited in its own tool.
2. The **level holds a small player object** that names the sequence and supplies its **bindings**: slot names mapped to
   level objects (target1..8, the director's binding table, possessables). One sequence can therefore play in several
   places.
3. **Gameplay starts it** through the level's trigger system (a trigger volume, look trigger or condition), and the
   sequence **sends named events back** (OnTriggerN, signals, the event track, OnCompletion) that other level logic
   reacts to.
4. In **first person**, the good games rarely take the camera. They steer attention (look triggers, staged events,
   queued lines that wait for the player), and they hide transitions inside a forced action. The opening is the one
   place where taking the camera is accepted.

---

## 2. Gameplay animation data that designers tune

- **Notifies.** Unreal *Animation Notifies* are named events at a point in an animation. *Notify States* span a range
  and have begin, tick and end. https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-notifies-in-unreal-engine
  A caution from the forums: notifies can be skipped at low frame rates or at the end of a montage section, so "if you
  need timing to be right, then you need time as the underlying function".
  https://forums.unrealengine.com/t/animnotifies-not-reliable-in-certain-circumstances/2657832
- **Unity Animation Events.** These are a time plus a function name, with at most one argument (an int, float, string or
  object). https://docs.unity.com/en-us/engine/current/script-reference/unityengine/animationevent
- **Tables of numbers.** Unreal DataTables and CurveTables are imported from CSV or Excel, so designers tune numbers and
  curves in one place. A programmer defines the row type once.
  https://dev.epicgames.com/documentation/en-us/unreal-engine/data-driven-gameplay-elements-in-unreal-engine ·
  https://www.unrealengine.com/blog/driving-gameplay-with-data-from-excel
  Console variables give live tuning while the game is playing in the editor.
  https://answers.unrealengine.com/questions/309858/view.html
  **[memory]** Animation curves (float curves stored in the animation) commonly drive material parameters, morphs or
  gameplay values such as "can cancel now".
- **First-person animation.** The view-model's job is feedback: what you hold, whether it is ready, how it feels
  physically (Ryan Duffin, GDC 2013 Animation Bootcamp). https://gdcvault.com/play/1017633/Animation-Bootcamp-Giving-Purpose-to ·
  https://wolfire-blog.appspot.com/2013/04/GDC13-Summary-Animation-Bootcamp-Part-5-6
  Destiny keeps the action in a "combat corridor" down the middle of the screen.
  https://gdcvault.com/play/1022297/The-Art-of-First-Person
- **The web equivalent: Theatre.js.** Its Studio edits R3F objects (`editable`, each backed by a "sheet object") on a
  timeline, then exports `state.json`. Production loads that file with `getProject(id, { state })`, and the studio is
  left out of the build. https://theatrejs.com/docs/0.5/getting-started/with-react-three-fiber ·
  https://www.npmjs.com/package/@theatre/r3f

**The pattern.** The tuned data (timings, event times, curves) is a **file the runtime reads**, next to the animation,
and the tool edits that same file. Nobody copies numbers from a tool into code by hand. Events have **names** that code
listens for. Code does not use frame numbers.

---

## 3. Model import pipelines

### Import settings live with the asset

- **Unreal FBX.** Collision is authored in the DCC and found by name: `UBX_` (box), `USP_` (sphere), `UCX_` (convex)
  followed by the render mesh's name, with `_00`, `_01` for several pieces. LODs come from an LOD group. Simple collision
  belongs to LOD0 only.
  https://dev.epicgames.com/documentation/en-us/unreal-engine/fbx-static-mesh-pipeline-in-unreal-engine ·
  https://dev.epicgames.com/documentation/unreal-engine/fbx-import-options-reference-in-unreal-engine ·
  https://timeless-tower.github.io/blender-interchange-docs/Collision%20Import
- **Unreal Interchange** (the newer importer, which handles glTF):
  - It has Offset Translation, Rotation and Uniform Scale, and it remembers each asset's pipeline settings for reimport.
    https://dev.epicgames.com/documentation/en-us/unreal-engine/interchange-import-reference-in-unreal-engine
  - glTF metres become Unreal centimetres, a factor of 100.
    https://dev.epicgames.com/documentation/en-us/unreal-engine/importing-gltf-files-into-unreal-engine
  - Users complain that pivots and "Force Front X Axis" are lost.
    https://forums.unrealengine.com/t/interchange-framework-unusable-due-to-lack-of-pivot-handling-settings/1262778
- **Unity Model tab.** *Convert Units*, *Scale Factor* ("1 m in the game world to be 1 unit" for physics),
  *Preserve Hierarchy* (a real root, needed for a Mesh Collider) and *Generate Colliders* (avoid for anything that
  moves). https://docs.unity3d.com/Manual/FBXImporter-Model.html
  **[memory]** These settings are saved in the asset's `.meta` file, beside the model.
- **Godot.** Name suffixes act as import hints: `-col` (triangle collision, "usually what you want for level
  geometry"), `-convcol`, `-colonly` (collision only, no mesh), `-noimp` (skip the node) and `-loop`.
  https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_3d_scenes/node_type_customization.html ·
  https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_3d_scenes/import_configuration.html
  **[memory]** Godot writes the settings to a `<file>.import` text file beside the asset.
- **PlayCanvas** (a browser editor). *Import Hierarchy* turns an imported model into a **template** (a prefab) with its
  full node tree, so you can edit its parts. *Convert to GLB* is another option. The settings are per user and per
  project. https://developer.playcanvas.com/user-manual/editor/assets/import-pipeline/import-hierarchy/ ·
  https://developer.playcanvas.com/user-manual/editor/interface/settings/asset-import/
- **three.js editor.** It imports glTF and saves the three.js JSON format. It has no import settings and cannot be
  opened inside another app. https://discourse.threejs.org/t/enable-editor-in-custom-project/38218

### Validation and budgets

- **Khronos glTF-Validator** runs in the browser without uploading anything, and writes a JSON report of issues and
  statistics. https://github.khronos.org/glTF-Validator
  Babylon's Sandbox and Inspector run it on a dropped file.
  https://forum.babylonjs.com/t/sandbox-gltf-validation-has-less-info-than-khronos-validator/2893
- **glTF Transform `inspect`** shows whether a model is "geometry-heavy, texture-heavy, has too many draw calls": its
  meshes, vertices, texture sizes and memory. It has no budget thresholds of its own, so you compare against your own.
  https://gltf-transform.dev/cli · https://gltf-transform.dev/modules/functions/interfaces/InspectReport
- **Khronos 3D Commerce asset guidelines and validator.** The validator defaults to at most 100k triangles. It checks
  power-of-two textures, texel density, a clean root origin, and dimensions against the real product within a
  tolerance. https://github.com/KhronosGroup/3DC-Asset-Creation ·
  https://cdn.jsdelivr.net/npm/@mikefesta/3dc-validator@1.0.0/README.md

### Thumbnails

- **Unreal** captures an asset's thumbnail from the active viewport, or lets you rotate and zoom it in a thumbnail edit
  mode. Exporting thumbnails to PNG needs a plugin or a script.
  https://forums.unrealengine.com/t/exporting-thumbnails-to-pngs/501891 ·
  https://forums.unrealengine.com/t/asset-thumbnail-usage/807881
- **Unity** renders previews asynchronously and on demand (`AssetPreview.GetAssetPreview`, which may return null until
  ready), with a mini-icon fallback. https://docs.unity3d.com/ScriptReference/AssetPreview.GetAssetPreview.html

### Prefabs: a model wrapped with behaviour

- **Source 2 ModelDoc** is where a model gets its physics, collision and so on. You compile it by hand to preview it,
  then use it in Hammer. It opens from the shared Asset Browser.
  https://developer.valvesoftware.com/wiki/Half-Life:_Alyx_Workshop_Tools/ModelDoc_Editor
- **Unreal** wraps a mesh in a Blueprint, and **Unity** in a prefab. Nested prefabs and variants are covered in the
  earlier `SOURCES.md`. The import stays "just geometry". Behaviour (physics, pickup, "takes portals") lives in the
  wrapper, so a new mesh can be swapped in without redoing it.

### LOD at scale (briefly)

- **World Partition HLOD** merges many actors into proxy meshes for distant cells, set per HLOD Layer. It can generate
  Nanite meshes. https://dev.epicgames.com/documentation/unreal-engine/world-partition-hierarchical-level-of-detail-in-unreal-engine
  Nanite's own cluster LOD makes hand-made LOD chains mostly unnecessary in UE5. Neither applies to a browser game made
  of a few rooms.

### AI-generated 3D in production

- **TRELLIS** (Microsoft, CVPR 2025) produces GLB by baking appearance from 3D Gaussians onto a mesh, with options to
  simplify the mesh and set the texture size. **TRELLIS.2** (4B parameters) makes a mesh with PBR materials from one
  image. https://github.com/microsoft/TRELLIS · https://microsoft.github.io/TRELLIS/ · https://huggingface.co/microsoft/trellis.2-4b
- **Meshy** export has Resize (to a real-world height), Auto Size, and Origin set to Bottom or Center.
  https://www.meshy.ai/tutorials/meshy-export-formats-glb-fbx-obj-stl-guide ·
  https://help.meshy.ai/en/articles/10523176-resizing-and-repositioning-models-in-meshy
  **Tripo**'s exporter has a bottom-centre pivot option.
  https://www.tripo3d.ai/blog/use-ai-generated-3d-assets-in-unreal-engine-with
  Output scaled to a unit cube (TRELLIS, Hunyuan3D) needs its real size set by a person.
  https://www.strayspark.studio/blog/meshy-tripo-to-godot-4-gltf-lod-normal-maps
- **Cleanup.** The usual sequence is inspect, decimate, repair topology, smooth. Automatic retopology is fine for props;
  hero assets are treated as a sculpt and retopologised by hand. These are vendor blogs, so discount the claims.
  https://www.tripo3d.ai/blog/explore/ai-3d-model-generator-mesh-cleanup-as-a-postprocess-model
  Practitioners are sceptical ("garbage in, garbage out"): https://polycount.com/discussion/comment/2808399
  A community tutorial covers the path from Tripo or Meshy through Blender or Maya into UE5:
  https://forums.unrealengine.com/t/community-tutorial-fixing-ai-generated-3d-meshes-for-ue5-integration-tripo-meshy-hunyuan-hitem-midjourney-nanobanana-maya-blender-ue5/2702035

**The pattern.** Each asset has an **import record** saved beside it: units and scale, axis fix, pivot, collision,
LODs, material slots. Reimport is repeatable because of it. Collision is **simple primitives, authored on purpose**.
Behaviour lives in a **wrapper** (prefab or Blueprint), not in the mesh. **Budgets are checked by a tool**, not by eye.

---

## 4. Sound placed in levels

### Ambience: zones, volumes and emitters

- **Valve soundscapes.** A soundscape script (global, or `soundscapes_<map>.txt` for one map) names loops
  (`playlooping`), random one-shots (`playrandom` with time, volume and pitch *ranges* and a list of waves) and a `dsp`
  preset. The map places `env_soundscape` points with a radius, or `trigger_soundscape` volumes, which switch the active
  soundscape and supply positions for the positioned sounds. https://developer.valvesoftware.com/wiki/Soundscape ·
  https://developer.valvesoftware.com/wiki/Env_soundscape · https://developer.valvesoftware.com/wiki/Soundscape_(Source_2)
- **Unreal Audio Volumes.**
  - Each volume sets reverb (a preset, its level and a fade time) and *Ambient Zone* settings (exterior volume and
    low-pass for sounds inside versus outside).
  - Priority decides between overlapping volumes. Submix overrides and sends are also set per volume.
    https://dev.epicgames.com/documentation/en-us/unreal-engine/audio-volumes-in-unreal-engine
  - The newer **Audio Gameplay Volumes** are built from components (a Reverb component, and others). Sounds opt in
    through their Sound Class ("Apply Ambient Volumes").
    https://dev.epicgames.com/documentation/en-us/unreal-engine/audio-gameplay-volumes-overview ·
    https://dev.epicgames.com/documentation/en-us/unreal-engine/audio-gameplay-volumes-quick-start
- **Wwise in Unreal.**
  - An `AkAmbientSound` actor is placed in the level with an Event and *Auto Post*.
  - Events dragged from the Wwise Browser into the viewport create the asset and the component in one step.
    https://audiokinetic.com/en/blog/how-to-play-sounds-from-wwise-in-unreal-engine
  - *Spatial Audio Rooms and Portals* is a simple geometry for spaces and their openings. Sound from another room
    reaches you through the portal, with that room's reverb.
    https://audiokinetic.com/en/blog/rooms-and-portals-with-wwise-spatial-audio
  - A case study of the workflow on one game: https://blog.audiokinetic.com/wwise-spatial-audio-implementation-workflow-in-scars-above

### Occlusion

- A single raycast is "fast to compute, but too abrupt for audio".
  https://www.microsoft.com/en-us/research/publication/fast-acoustic-obstruction-with-pcd/
  CryEngine casts several rays and adds a per-surface obstruction value.
  https://www.cryengine.com/docs/static/engines/cryengine-3/categories/1114113/pages/18384659
- **Hitman** (GDC Europe 2015) used one ray with a fade in and out, mapped through global volume and low-pass curves in
  Wwise. Occlusion between rooms came from portal-based room geometry.
  https://twvideo01.ubm-us.net/o1/vault/gdceurope2015/Boev_Stepan_Sound%20Propagation%20in.pdf

### Middleware and live tuning

- **FMOD Live Update.** FMOD Studio's *File → Connect to Game* (port 9264) lets you adjust, mix and profile while the
  game runs. Meters show what the game is playing. Changes are lost unless you save and rebuild the banks.
  https://fmod.com/docs/2.03/studio/editing-during-live-update.html · https://fmod.com/docs/2.03/unity/user-guide.html
- **Wwise.** The Profiler's *Capture Log* shows each event the game posts, live. *Soundcaster* auditions sounds before
  they are in the game. https://www.audiokinetic.com/ko/blog/profiling-troubleshooting-and-debugging-using-wwise
- **Mixer snapshots.** Unity's `AudioMixerSnapshot.TransitionTo(t)` moves to a snapshot over time.
  `TransitionToSnapshots(snapshots, weights, t)` blends several, "the game state as a continuum between states".
  https://docs.unity3d.com/ScriptReference/Audio.AudioMixer.TransitionToSnapshots.html
  **[memory]** FMOD has snapshots with an intensity value, and Wwise uses States and RTPCs for the same job.

### How audio designers work on a level

**[memory, consistent with the sources above]** They place their own emitters, volumes and soundscapes in the level
editor, as their own layer or sublevel, after the geometry has settled. They audition by walking the level with the
middleware connected live. The level points at sound *events* by name, and the sound designer changes what an event
does without touching the level. Valve's soundscapes are the same split in plain text: the map has a point or a
volume, and the script decides what it sounds like.

### Voice lines

- **Valve's response rules.** A character speaks a *concept* (for example "help" or "greeting"). Rules match the
  concept against *criteria* on the world state, and every criterion must match. The best rule picks a *response*
  (lines, a scene, cooldowns).
  https://developer.valvesoftware.com/wiki/Left_4_Dead_2/Scripting/Response_System ·
  Elan Ruskin, "AI-driven Dynamic Dialog through Fuzzy Pattern Matching", GDC 2012:
  https://gdcvault.com/play/1015317/AI-driven-Dynamic-Dialog-through ·
  https://cdn.fastly.steamstatic.com/apps/valve/2012/GDC2012_Ruskin_Elan_DynamicDialog.pdf
  Writers add lines without code. The system was built for many characters and much chatter.
- **Portal 2's scene table**, with its queue rules, is covered in section 1. **Firewatch**'s interruptible dialogue is
  covered there too.

### On the web

The Web Audio `PannerNode` places sounds in 3D. A `ConvolverNode`, with gain nodes for the wet and dry mix, gives a
room's reverb. https://web.dev/articles/webaudio-positional-audio ·
https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Web_audio_spatialization_basics
three.js `PositionalAudio` exposes its context, so nodes can be added to its chain.
https://discourse.threejs.org/t/is-there-a-way-i-can-combine-positionalaudio-and-the-convolvernode-from-the-web-audio-api/20795
Crossfading the wet gain or the impulse response as the player moves between zones is my inference. I found no
tested example of it.

---

## 5. How studios connect their editors

- **One asset browser serves every editor.** In Unreal, the Content Browser feeds Sequencer: dragging an asset in makes
  a spawnable (section 1). The Wwise Browser sits inside Unreal and drags events into the level (section 4).
  **[memory]** Every asset reference in a details panel has "Browse to asset" (find it in the Content Browser) and
  "Edit". The *Reference Viewer* shows what uses an asset and what it uses, and *Find in Content Browser* goes from a
  level actor to its asset.
  Source 2's Asset Browser launches ModelDoc and the other tools.
  https://developer.valvesoftware.com/wiki/Half-Life:_Alyx_Workshop_Tools/ModelDoc_Editor
- **Previewing an animation in its level.** Level Sequences and Unity Timeline both preview in the scene itself
  (section 1). **Unreal Live Link** streams animation from Maya into the Unreal editor as you edit, with the timelines
  kept in sync ("Enable Anim Sequence Editor Time Sync").
  https://help.autodesk.com/cloudhelp/2025/ENU/UnrealLiveLink/files/UnrealLiveLink_streaming_animation_html.html ·
  https://dev.epicgames.com/documentation/en-us/unreal-engine/live-link-in-unreal-engine
- **Live connections into the running game** are the audio world's hot reload: FMOD Live Update and the Wwise profiler
  (section 4).
- **Insomniac moved its tools into the browser**, then partly back out.
  - Around 2012–2014 it built a suite of browser-based tools for AAA console games ("Bring Your Tools to Browsers", Game
    Developer, Jan 2013).
    https://media.gdcvault.com/GD_Mag_Archives/GDM_January_2013.pdf · https://gdcvault.com/play/1015459/It-Stinks-and-I-Don ·
    https://es.slideshare.net/cellperformance/making-console-games-in-the-browser
  - For Marvel's Spider-Man it rewrote the production tools in C++ "to handle a larger data load", and built editing on
    immutable data. https://gdcvault.com/play/1026080/Tools-for-Marvel-s-Spider
  - The lesson: browser tools work well until the data gets large. Portals' data is small.
- **Bungie** processes assets through a dependency graph, and builds and caches per branch.
  https://gdcvault.com/play/1025285/Tools-Tutorial-Day-Bungie-s · https://gdcvault.com/play/1025992/Pipeline-Support-for-Feature-Branches
  Its level editor, Grognok, is not documented in public.

**The pattern.** There is **one catalog of assets with stable ids**, and every editor reads it. A reference in one
editor is a **link** that opens the other editor on that asset. Usage is **indexed both ways**: what does this level
use, and where is this model used. **Previews happen in context**: the sequence plays in its level, and the sound plays
in the running game.

---

## What Portals should take

Ordered by value for the effort, sized for a static site, one owner and AI agents. Each step builds on what is already
in the code.

1. **One asset catalog for all four pages (small).**
   - **What:** one module, or JSON file, listing every asset with a stable id, kind (model, sound, voice line, clip,
     music), file, credit, licence and source.
   - **Where from:** this takes over from `MODELS` in `modelViewer.tsx`, `VOICE` in `moments.ts`, the sound files named
     in `cisternSound.ts` and the clip registry.
   - **What it gives:** every page reads it. Each page takes a deep link (`#model=` exists; add `#clip=`, `#sound=`,
     `#voice=`). A small "Used in" list on each asset comes from scanning the level files (Unreal's Reference Viewer,
     cut down). The Levels page's pickers (the prop `file`, the trigger's `say` and `clip`) choose from the catalog and
     offer **Open in Models / Animations / Workshop**.
2. **The game reads the Animations page's edits as data (medium; this ends the hand-copying).**
   - **Change:** each clip's edits become a file in the repo, such as `clips/<id>.json`. The game imports it the way
     Theatre.js loads `state.json`, or the way a Timeline asset is read. Today they are copied into constants in code.
   - **Copy edits:** what the owner sends becomes a change to that file, applied by the agent with a test showing the
     clip still plays frame for frame.
   - **First case:** `moments.ts`'s `WHAT_IS` timings are this case exactly.
3. **Clips get slots and events, and the level binds and listens (medium).**
   - **Slots:** a clip declares named slots, such as `{ pickup: "a prop" }` for the knife clip. A trigger's `clip`
     action fills them with level piece ids: `{ clip: "knife", bind: { pickup: "knife-1" } }`. This is the
     possessable, or `target1..8`, or the director's binding table.
   - **Events:** a clip's `marker` layers become named events, and the clip has `end`. Triggers can wait on them
     (`after: "clip:knife:stowed"`), the way `OnTriggerN`, signals and the Event Track work.
   - **In place:** the Levels page's Play runs it in the level. "Open in Animations" opens the clip *in this level at
     this piece* (`?level=cistern&bind=knife-1`).
4. **Voice lines become a table with queue rules (small).**
   - **The table:** one entry per line, with id, file, transcript (a caption), its duration and word times (the
     `audio` layer already has `words`), and default `gain`, `wet` and `duckFor`.
   - **Queue rules from Portal 2:** `queue`, `queueTimeout`, `skipIfBusy`, and `interruptAfter` (queueforcesecs). They
     stop two lines from colliding once there are more triggers.
   - **Halo's pattern:** a trigger can have a timeout and fallback (sleep_until with a timeout, `trigger_look`'s
     `OnTimeout`), for a player who never looks.
5. **Sound moves into the level file (medium).**
   - **What to add:** `sounds` pieces with ids. An *emitter* (a point, its files, loop or random with interval, gain
     and pitch ranges, distance, mix group) and a *zone* (a box with a bed, reverb wet, low-pass, fade and priority).
     These are Valve's soundscape fields and Unreal's Audio Volume fields.
   - **The page:** the Levels page draws them and solos or mutes them. Its Play is the audition, the way FMOD's live
     connect is.
   - **The code:** `cisternSound.ts`'s drips and bed become data. Mixer groups stay as they are in `mix.ts`, and a
     piece names its group.
   - **Occlusion:** at most one ray, faded, and only if a level needs it.
6. **Each model gets an import record and a check (small to medium).**
   - **The record:** the catalog entry *is* the import record: units (`scale`, which exists), an axis fix (`rot`,
     which exists), a pivot (computed bottom-centre), real height, collision (`box` from bounds, or none), whether it
     takes portals, and a budget.
   - **The check:** a node script (glTF Transform `inspect`, plus the Khronos validator) checks triangles, texture
     sizes, file size, origin and dimensions, and fails the test run.
   - **Thumbnails:** the Models page's own studio renderer (Playwright) writes a PNG per model for the pickers.
   - **AI-generated models:** a short checklist for image-to-3D output: set the real size, pivot at the bottom,
     decimate, 1–2k textures, KTX2, and mark the source "generated".
   - **Behaviour:** goes in a wrapper (a prop *kind*: static, takes portals, can be picked up, physics), never in the
     mesh.
7. **Open pages stay in sync (small, inference).**
   - **How:** workshop pages on the same origin can share a `BroadcastChannel`. An edit saved on Animations, Models or
     Workshop is announced, and an open Levels tab reloads that asset and replays.
   - **Why:** this is the static-site version of Live Link and live update. It needs no server.

## What to skip, and why

- **Wwise or FMOD.** Licensing, bank builds, and a second authoring app for one owner. Web Audio plus the existing
  mixer covers the game's few dozen sounds. Take their *ideas* (events by name, snapshots, live audition), not the
  products. **[memory]** Both have web builds of some kind; this was not checked.
- **Valve's full response-rules engine.** It is built for many talkers and lots of chatter. Portals has one
  protagonist and a handful of authored lines. Queue rules and `after` and `look` conditions are enough. Revisit only
  for idle barks.
- **Spawnables, dynamic-binding machinery and a sequence actor in the level.** A trigger action with `bind` does the
  same job. Clips that create their own objects (spawnables) can wait until a clip needs one.
- **A visual scripting graph** (Blueprint, Hammer I/O wiring). The trigger list is readable, diffable and easy for
  agents to write. Halo and Respawn script in text too.
- **Camera-taking cinematics beyond the opening.** The first-person lessons (HL2, Alyx, Firewatch) argue for keeping
  control. Use look triggers and staged events. If a cut is ever needed, ease the camera in and out the way Camera Cut
  blending does.
- **LOD chains, Nanite and HLOD.** A few rooms with tens of props do not need them. One `simplify` pass on a heavy scan
  at import is enough.
- **Convex decomposition and UCX-style collision meshes.** Portals' collision and portals are boxes by decision (the
  earlier proposal, decision 6). Generate a box from bounds, with a hand override.
- **Physical acoustics** (diffraction, Steam Audio, multi-ray occlusion). Too costly to tune for small enclosed rooms.
  Reverb per zone covers most of what the player hears.
- **Live Link to a DCC.** There is no Blender in the loop, and the agents cannot drive it.
- **Facial choreography (Faceposer-style).** The protagonist is never seen. Hands and voice carry the performance, and
  those are already clips.
