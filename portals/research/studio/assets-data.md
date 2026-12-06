# Assets, references and data: how studios tie content together

Research for turning the Portals workshop's four separate pages (Workshop, Animations, Models, Levels) into one connected
studio. This file covers **asset identity and references, data-driven tuning and live reload, build validation, licence
tracking, review, and the single tools shell**. The final two sections are the recommendations for Portals.

It builds on `../levels/PROPOSAL.md` and `../levels/SOURCES.md` and doesn't repeat them. Those files already cover level
files with stable IDs (LDtk IIDs), change lists with per-change accept, JSON Patch/Merge Patch, Unity Smart Merge,
Unreal One File Per Actor, Figma branching and comments, Dreams remix credits, Mario Maker's clear check and PlayCanvas
templates. They are referred to here only where a new point depends on them.

**How this was checked.** Direct page fetches were blocked in this session for every host tried: dev.epicgames.com,
nikon.bungie.org, jmeiners.com, c20.reclaimers.net, deplinenoise.wordpress.com and tools.engineer. Claims below come
from search-engine extracts of the cited pages, which quote them but may be partial. Anything marked **[memory]** comes
from prior knowledge and was not confirmed in this session. Anything marked **[secondary]** comes from a third-party
summary, not the studio's own material. To read the primary pages, allow those hosts in the session's network settings.

---

## 1. Asset identity and references

### Bungie: tags (Halo) and the Destiny asset pipeline

- **The tag is the unit of everything.** Matthew Noguchi's GDC 2005 paper "Content Management for Halo 2 and Beyond"
  calls a tag "the fundamental unit of our resource system". A tag corresponds to one file on disk. Its layout is
  defined by a **tag_group**, which he compares to XML data paired with a schema. Halo 2 had about 12 GB of assets in
  39,000 files. "None of our leaf game systems (e.g., physics, sound, rendering, AI) manage their respective assets;
  all resources are handled by the tag system."
  https://www.jmeiners.com/shamans/papers/engine/bungie_content_management.pdf ·
  slides: http://nikon.bungie.org/misc/gdc2005_mnoguchi/
- **References are typed.** "A tag_reference is essentially a typed persistent pointer that is maintained by the tag
  system when a tag is loaded" (same paper). A reference names the tag's group (type) as well as its path, so a
  "sound" field can only point at a sound tag.
- **The editor is generated from the schema.** "Guerilla iterates over the tag_group fields and generates the editing
  interface by compositing pre-defined dialogs together to create a form view" (same paper). There is one generic
  editor for every kind of data, with no hand-built window per type. Noguchi lists the costs: defining a new tag group
  was "cumbersome and error-prone" because a programmer had to define it by hand in code, and very large tags exhausted
  Guerilla's desktop heap.
- **Refactoring tools came later.** The 2021 Halo 2 Anniversary Editing Kit's Guerilla is described as a visual tag
  editor with "features for refactoring tag paths": finding the tags that refer to a tag, and moving or copying tags.
  https://c20.reclaimers.net/h2/tools/h2-ek/h2-guerilla/ (from the search extract). The community editor Mozzarilla
  adds a "broken dependency scanner" that finds broken references in a folder of tags.
  https://libraries.io/pypi/mozzarilla
- **Format changes are hard.** Microsoft's Halo MCC modding docs warn that "Halo: Combat Evolved, specifically, does
  not have a flexible tag system that can handle format changes gracefully"; later titles improved on this.
  https://learn.microsoft.com/en-us/halo-master-chief-collection/general/overview-tools
  *Lesson: version the schema from day one.*
- **Destiny: a dependency graph of assets.** Brandon Moro, "Bungie's Asset Pipeline: 'Destiny 2' and Beyond" (GDC
  2018 Tools Tutorial Day), describes "a highly scalable dependency graph based solution". It moved from one big graph
  to "many smaller per-Asset graphs", declares asset-level dependencies explicitly, resolves asset references at load
  time, and relies on caching ("asset caching reduces impact of overly connected task graphs").
  https://www.gdcvault.com/play/1025430/Tools-Tutorial-Day-Bungie-s ·
  https://media.gdcvault.com/gdc2018/presentations/Moro_Brandon_Bungies_Asset_Pipeline.pdf
- **Destiny: feature branches and semantic merge.** Pete Kugler, "Pipeline Support for Feature Branches in 'Destiny'"
  (GDC 2019), covers build and data caching for small-team branches and "the technology that they built to support
  semantic content merging", with interactive conflict resolution. Unofficial notes describe a pre-commit pipeline
  called "the Gauntlet". https://gdcvault.com/play/1025992/Pipeline-Support-for-Feature-Branches ·
  https://tools.engineer/gdc2019-pipeline-support-for-feature-branches-in-destiny [secondary]

### Unreal: the Asset Registry, hard and soft references, the Reference Viewer, redirectors

- **Hard and soft references.** A hard reference means that loading A also loads B. A soft reference points to B
  "indirectly, through a string path" (`FSoftObjectPath`, `TSoftObjectPtr`), and B is loaded only on request. Soft
  references are still included in the cook; they just aren't loaded along with the asset.
  https://dev.epicgames.com/documentation/en-us/unreal-engine/referencing-assets-in-unreal-engine ·
  https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Runtime/CoreUObject/FSoftObjectPath
- **The Asset Registry knows about assets without loading them.** It is "an editor subsystem which gathers information
  about unloaded assets asynchronously as the editor loads", kept in memory so that lists of assets can be built without
  loading them. Properties marked `AssetRegistrySearchable` become key/value tags on `FAssetData.TagsAndValues`, so
  they can be queried without loading the asset. Forum users warn against marking everything searchable.
  https://dev.epicgames.com/documentation/unreal-engine/asset-registry-in-unreal-engine ·
  https://forums.unrealengine.com/t/assetregistrysearchable-how-do-i-use-it-properly/101615
- **The Reference Viewer shows "used by" and "uses" as a graph.** "References are one-way, and the referenced Asset has
  no reference back to its referrer." The registry works out the reverse direction (referencers) for display. The
  viewer shows referencers on one side and dependencies on the other, with toggles for soft (S), hard (H) and
  editor-only (E) references, and adjustable search depth and breadth **[memory for depth/breadth]**. The Size Map
  sits next to it and shows the total size an asset pulls in. Several bug reports (e.g. UE-70165) say it sometimes
  shows soft references as hard.
  https://dev.epicgames.com/documentation/en-us/unreal-engine/reference-viewer-in-unreal-engine ·
  https://issues.unrealengine.com/issue/UE-70165 · https://raharuu.github.io/unreal/hard-references-reasons-avoid
- **Renames leave redirectors.** Moving or renaming an asset leaves a stub at the old path, so that "packages that are
  not currently loaded but that reference the asset" can still find it. "Fix Up" rewrites the referencers and removes
  the stub. Fix-up is known to fail on references from unloaded maps and inside renamed folders (UE-36360), and a
  commandlet exists for fixing up the whole project. CoreRedirects do the same for renamed classes and properties
  in config.
  https://dev.epicgames.com/documentation/en-us/unreal-engine/asset-redirectors-in-unreal-engine ·
  https://dev.epicgames.com/documentation/unreal-engine/core-redirects-in-unreal-engine ·
  https://issues.unrealengine.com/issue/UE-36360
- **Deletes are guarded.** Deleting an asset that is still referenced offers **Replace References**: point every
  referencer at another asset of the same type, then delete. It is limited to "Assets that share the same class or
  type" (Materials and Textures excepted) "to prevent accidental data corruption". The other choice, **Force Delete**,
  deletes "without any additional corrections being performed".
  https://dev.epicgames.com/documentation/en-us/unreal-engine/consolidating-assets-in-unreal-engine
- **Primary assets and audits.** The Asset Manager treats some assets as "primary" (maps by default) and assigns the
  secondary assets they use, such as textures and meshes, to the map's chunk. The **Asset Audit** window (Window >
  Developer Tools > Asset Audit) summarises chunks and assets with their sizes, and opens the Size Map and Reference
  Viewer from there.
  https://dev.epicgames.com/documentation/en-us/unreal-engine/cooking-content-and-creating-chunks-in-unreal-engine

### Unity: GUIDs in .meta files, Search references, Addressables

- **Identity lives in a sidecar file.** Every file and folder under Assets gets a `.meta` file holding "the unique ID
  assigned to the asset, and values for all the asset's import settings". Scenes and prefabs refer to assets by
  `{fileID, guid, type}`, not by path, so an asset can be moved or renamed safely. If the `.meta` file is lost,
  Unity issues a new GUID and "any reference to that asset will be broken".
  https://docs.unity3d.com/Manual/AssetMetadata.html · https://docs.unity3d.com/Manual/assets-direct-reference.html ·
  https://docs.unity3d.com/2018.3/Documentation/Manual/BehindtheScenes.html
- **Uses and used-by.** In the Project window, right-click > *Select Dependencies* selects everything an asset uses.
  *Find References in Project* opens Unity Search with a `ref:` query, e.g.
  `p: ref="Assets/.../Fence.prefab"`. It depends on the search index, and when dependencies aren't indexed it fails
  with "unknown filter ref". https://docs.unity3d.com/Manual/search-ref-prop.html ·
  https://discussions.unity.com/t/find-references-in-project-does-not-work/1539562
- **Addressables** give an asset an address (a string key) and labels. `AssetReference` fields hold a GUID-based link
  that loads on demand (a soft reference), and `AssetReferenceT<T>` restricts the type. The label restriction is only
  enforced in the Inspector, and a script can still assign an unlabelled asset. Dragging a non-addressable asset into
  the field makes it addressable automatically.
  https://docs.unity3d.com/Packages/com.unity.addressables@2.7/manual/asset-reference-intro.html ·
  https://docs.unity3d.com/Packages/com.unity.addressables@1.18/manual/AssetReferences.html

### Godot: resources, UIDs and .uid files

- Resources are referenced by `uid://` IDs as well as by path, so "the engine [can] keep references between resources
  intact, even if files are renamed or moved". Godot 4.4 added a `.uid` sidecar file for scripts and shaders, which
  can't hold the ID themselves. Move the `.uid` file along with its script outside the editor, and keep it in version
  control. https://godotengine.org/article/uid-changes-coming-to-godot-4-4/ ·
  https://docs.godotengine.org/en/stable/classes/class_resourceuid.html
- Deleting in the FileSystem dock opens a dialog that lists "any scenes that depend on those files". The docs say to do
  every move, delete and rename inside Godot. When files are moved outside, Godot detects the broken dependencies and
  helps repair them. https://docs.godotengine.org/en/stable/tutorials/scripting/filesystem.html

### PlayCanvas (browser editor)

- In the Asset panel, assets with no detected references get a small dot on their thumbnail, and a *References* menu
  item lists the entities that use an asset. The editor can't see references made in code, so the dot is only a hint.
  https://developer.playcanvas.com/user-manual/editor/assets/asset-panel/ · A forum request asks for a project-wide
  "which scenes use this asset" view: https://forum.playcanvas.com/t/editor-asset-reference-enhancements/18325

### What these have in common

1. **Identity is not the path.** Halo uses typed tag references, Unity GUIDs, Godot UIDs and Unreal object paths with
   redirectors. Either the ID is separate from the file name, or renames leave a forwarding entry.
2. **References are typed** (a tag_reference names its group, and `AssetReferenceT<T>` its type), so editors can offer
   only valid choices.
3. **"Used by" is computed, never stored.** Every engine stores only forward references and builds the reverse index
   (Asset Registry, Unity Search index, Godot's dependency scan). Stored back-references would drift.
4. **A destructive action shows "used by" first,** and offers a replacement (Unreal Replace References, Godot's delete
   dialog).
5. **References made in code are a known blind spot** (PlayCanvas says so). Engines either forbid them or route them
   through one helper that tools can scan for.

---

## 2. Data-driven tuning and live reload

### Bungie (Halo 2): tags reloaded into the running game

- The PC tools watch for changed tags, copy them over and update a path-mapping file. The Xbox build watches that index
  during an "xsync" and reloads only the affected tags. Reloading a tag also reloads the tags that depend on it, "in the
  appropriate order". Map or BSP reloads restart the level, and the game validates internal references after each
  reload. Sources: the Noguchi paper above, and a Bungie technical presentation, "The Tech of Halo 2":
  https://archive.thedatadungeon.com/halo_2_2004/documents/the_tech_of_halo_2.pdf (from the search extract).

### Naughty Dog: DC, data written in Scheme

- On PS3, Naughty Dog wrote game data in **DC** ("data compiler"), a Scheme-based language whose compiler is written in
  Racket. It compiles to binary data files that the C++ engine loads. Dan Liebgold's GDC 2008 talk "Adventures in Data
  Compilation and Scripting for UNCHARTED: DRAKE'S FORTUNE" says Scheme was chosen "to enable rapid live updates of
  data". In a companion deck, animation states are defined in DC so that transitions can be added without code
  changes, and "rebuild and reload scripts" takes about 30 s.
  https://www.gdcvault.com/play/211/Adventures-in-Data-Compilation-and ·
  https://media.gdcvault.com/gdc08/slides/S6636i1.pdf · https://archive.org/details/GDC2008Liebgold ·
  https://en.wikipedia.org/wiki/Game_Oriented_Assembly_Lisp ·
  RacketCon 2013 talk by Liebgold (via https://news.ycombinator.com/item?id=9813280) [secondary]
- *Lesson:* the data language had **types, defaults and macros**, which makes data hard to get wrong. Its benefit is
  that data is checked at compile time, not that it is Lisp.

### Insomniac: browser tools (2010–2016), then desktop tools

- Insomniac built its tools in JavaScript, running in Chrome, from 2010 and shipped six games with them. A local server,
  **LunaServer**, handled file I/O, Perforce operations and syncing asset changes between tools, and kept its state in
  MongoDB. They left the web in 2016. Andreas Fredriksson's GDC 2017 postmortem lists the reasons:
  "LunaServer became a dumping ground"; performance was "the hardest part"; they had to freeze the Chrome version
  they used; and (from a 2016 write-up) the browser was "too restrictive for the heavy lifting needed in game
  development". On the plus side: fast iteration, Chrome's dev tools, and JavaScript libraries.
  https://gdcvault.com/play/1024465/Insomniac-s-Web-Tools-A ·
  https://deplinenoise.wordpress.com/2017/03/03/slides-insomniacs-web-tools-postmortem/ ·
  https://deplinenoise.wordpress.com/wp-content/uploads/2017/03/webtoolspostmortem.pdf ·
  https://gorlak.dev/conferences/2016/08/06/insomniac-core-dump · https://github.com/wrongu/Stella (a JSON document
  protocol modelled on LunaServer)
- For *Marvel's Spider-Man*, Ronald Pieket's GDC 2019 talk "Editing with Immutable Data" describes the C++
  rewrite done mid-production. Objects are never changed in place; each edit makes a new version, which gives undo and
  Perforce handling almost for free. "Immutable is not const." The new tools were "100% data compatible" with the
  JavaScript tools. **The data format outlived the tools.**
  https://gdcvault.com/play/1026080/Tools-for-Marvel-s-Spider ·
  https://tools.engineer/gdc2019-tools-for-marvels-spider-man-editing-with-immutable-data [secondary]

### Guerrilla: Decima's tools for Horizon Zero Dawn

- Dan Sumaili and Sander van der Steen, "Creating a Tools Pipeline for Horizon Zero Dawn" (GDC 2017). The old tools
  (C#, WinForms, a Maya plugin) were fragmented and slow to iterate, so Guerrilla rebuilt them during production on
  shared engine libraries ("Data Serialization & Deserialization, Runtime Type Introspection (RTTI), File I/O,
  Networking, Threads"). The 3D editor runs the full game in-process, designed so it could later run out-of-process.
  The slides list "Editing content in a running game". A summary notes that the editor keeps **authority over the
  data** while the game reflects it. An interview describes "little to no file management" and playing directly in the
  editor.
  https://www.guerrilla-games.com/read/creating-a-tools-pipeline-for-horizon-zero-dawn ·
  https://d3d3g8mu99pzk9.cloudfront.net/DanSumaili/GDC2017_Sumaili_VanDerSteen_CreatingAToolsPipelineForHorizonZeroDawn.pdf ·
  https://www.youtube.com/watch?v=KRJkBxKv1VM · https://80.lv/articles/horizon-zero-dawn-interview-with-the-team

### Remedy: Northlight and OmniTool

- Sebastian Eriksson, "Real-Time World Editing Technology in Northlight" (GDC 2024). The tools process (OmniTool, C#)
  and the C++ runtime are separate. An editor-layer DLL is loaded into the running game, and gRPC keeps the scene in
  sync, so changes are "live-edited into the running game". The editor's data format and the runtime's in-memory format
  are separated on purpose, with a "factory" step converting between them. Remedy's Northlight page says a custom
  **DDL (data definition language)** defines the data, with "rich annotations" that set how data editors and debuggers
  look. Their Alan Wake 2 art write-up says "anything that changes on disk will be updated in-engine while the game is
  running".
  https://gdcvault.com/play/1034236/Real-Time-World-Editing-Technology ·
  https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Eriksson_Sebastian_Real-Time+World+Editing.pdf ·
  https://www.remedygames.com/northlight ·
  https://blog.adobe.com/en/publish/2024/08/07/remedy-entertainment-environment-art-technology-workflow-alan-wake-2

### The engines' built-in versions

- **Unity ScriptableObjects** are data assets that live outside scenes. Inspector edits are saved to disk; code edits
  need `SetDirty`. A known trap: edits made in play mode change the asset in memory, and those edits can persist (the
  opposite of scene objects). https://docs.unity3d.com/Manual/class-ScriptableObject.html ·
  https://issuetracker.unity3d.com/issues/scriptableobject-data-not-persistent-across-scenes-when-scriptableobject-asset-is-not-selected
- **Unreal Data Tables and Curve Tables.** A programmer defines a row struct, and designers fill rows by importing
  CSV or JSON. The table remembers its source file and can be *Reimported*, and Python can fill and export it
  (`fill_from_json_file`, `import_key_field`). Curve Tables import the same way. **Data Assets / Primary Data Assets**
  are single typed records; Primary ones get an ID the Asset Manager can find and load **[memory for Data Asset
  details]**. https://dev.epicgames.com/documentation/unreal-engine/data-driven-gameplay-elements-in-unreal-engine ·
  https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/DataTable
- **Godot custom Resources** are typed data classes whose `@export` fields show in the Inspector. They are saved as
  text `.tres` ("version-control-friendly") and converted to binary `.res` on export.
  https://docs.godotengine.org/en/stable/tutorials/scripting/resources.html
- **CastleDB** (Nicolas Cannasse, the author of Haxe) is a spreadsheet-like editor for static game data. Each sheet has
  a typed schema with columns for references to other sheets, enums, colours, files and images. Schema and rows are
  stored in readable JSON "so version control tools can diff/merge" it.
  https://awesome.ecosyste.ms/projects/github.com%2Fncannasse%2Fcastle ·
  https://gamedeveloper.com/programming/beyond-scriptable-objects-unity-data-management-with-castledb
- **Theatre.js** is the closest web analogue to the Animations page. Its Studio edits keyframes in the browser and
  exports the project state as JSON (`studio.createContentOfSaveFile`). The production build loads that file with
  `getProject(id, { state })` and ships only `@theatre/core`, without the Studio.
  https://www.theatrejs.com/docs/0.5/api/studio · https://theatrejs.com/docs/0.5/getting-started/with-react-three-fiber

### The browser plumbing that makes this possible without a server

- **File System Access API** (Chrome and Edge 86+; not Firefox or Safari). `showDirectoryPicker()` with `readwrite`
  lets a page create, write and delete files in a folder the user chose, such as the repo checkout. Handles can be
  stored in IndexedDB, but permission usually has to be granted again after a browser restart.
  https://developer.chrome.com/docs/capabilities/web-apis/file-system-access
- **BroadcastChannel** is a named message bus between same-origin tabs, windows and iframes, with no server. It has
  been widely available since 2024. https://developer.mozilla.org/docs/Web/API/Broadcast_Channel_API
- **esbuild serve live reload** (0.17+): a `/esbuild` server-sent events endpoint sends `change` events with
  `{added, removed, updated}`, so a page can reload, or swap CSS in place.
  https://github.com/evanw/esbuild/releases/v0.17.0 · https://til.jakelazaroff.com/esbuild/run-a-development-server-with-live-reload
- (Vite's `import.meta.hot.accept` does the same for modules; noted only for comparison. https://vite.dev/guide/api-hmr)

### What these have in common

1. **Schema in code, values in data, editor generated from the schema** (Bungie tag_groups and Guerilla, Remedy's DDL
   annotations, Unreal row structs, Godot `@export`, CastleDB column types). Each field has a type, range, default and
   label in one place, and the UI is built from that.
2. **The game reads the same file the tool writes.** Nobody copies values into code by hand. The pipeline either loads
   the data file directly or compiles it (Naughty Dog's DC, Unreal's cook).
3. **There is a live link.** The tool pushes changes into the running game (Bungie xsync, Remedy gRPC, Guerrilla
   in-process, Naughty Dog's 30 s reload). Dependents reload in order, and references are checked after the reload.
4. **The data format outlives the tools** (Insomniac's "100% data compatible" rewrite). A plain, documented,
   versioned format matters more than the editor.

---

## 3. Build ("cook") validation

- **Unreal Data Validation plugin.** Assets can override `IsDataValid`, and project rules subclass
  `UEditorValidatorBase` (`CanValidate`, `ValidateLoadedAsset`, `AssetPasses`/`AssetFails`). These are registered with
  `UEditorValidatorSubsystem`. Validation runs on demand, on save, and on a changelist before submit (for example
  `UDirtyFilesChangelistValidator` refuses unsaved files), and a commandlet runs it in CI.
  https://dev.epicgames.com/documentation/en-us/unreal-engine/data-validation-in-unreal-engine ·
  https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/DataValidation/UEditorValidatorBase ·
  https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/DataValidation/UEditorValidatorSubsystem
- **Unreal cook.** It follows references from the primary assets, so unreferenced content isn't shipped, and soft
  references are cooked too. Chunk rules and the Asset Audit window show where each byte goes. Missing references
  appear as cook warnings **[memory]**. (Sources as in §1.)
- **Unity Project Auditor** (built in from Unity 6.4). It has asset rules such as PAA0000 "Texture: Mipmaps not
  enabled", PAA0002 Read/Write enabled, PAA1000 mesh Read/Write and PAA1001 32-bit index buffers, plus a "maximum
  non-streaming texture size" threshold and per-mesh vertex and triangle counts. Custom analyzers can be added, and
  issues can be logged as errors after a build so that the build fails.
  https://docs.unity3d.com/Manual/project-auditor/assets-view-reference.html ·
  https://docs.unity3d.com/6000.6/Documentation/Manual/project-auditor/project-auditor-settings-reference.html ·
  https://docs.unity3d.com/Manual/project-auditor/custom-analyzers.html
- **Unity AssetPostprocessor** enforces rules **at import**, not at ship: `OnPreprocessTexture` can set
  `TextureImporter.maxTextureSize` or other settings based on the path or naming convention.
  https://docs.unity3d.com/2017.1/Documentation/ScriptReference/AssetPostprocessor.OnPreprocessTexture.html ·
  https://docs.unity3d.com/ScriptReference/TextureImporter.html
- **Bungie.** References are validated after each reload (§2), and community tools scan for broken dependencies (§1).
  Destiny's "Gauntlet" is a pre-commit build that must pass before content lands (§1, secondary).
- **Budgets.** Studio budgets are usually per platform and per level for **triangles, draw calls, texture memory and
  fill rate/overdraw**. Draw calls and texture memory usually run out first. These figures come from vendor guides,
  not studio talks, so they are starting points only: https://vi3w.in/guides/low-poly-assets-for-mobile-games ·
  https://docs.idafaber3d.com/features/performance (example per-platform asset budgets: triangles, texture size,
  texture MB, materials, joints, draw calls, file MB). Roblox enforces a hard triangle limit at upload:
  https://hyperdevs.app/guides/roblox-polygon-limits/ [secondary]. *No primary studio source on per-level budget
  enforcement was found in this session.* **[memory]:** AAA studios commonly keep per-level memory budgets in a
  spreadsheet or tool and fail a nightly build or report when a level goes over, rather than blocking each check-in.
- **Tools for glTF and the web, which fit Portals directly.**
  - `gltf-transform inspect` reports, per file, meshes (vertex counts, attributes), materials, and textures with encoded
    size and `gpuSize` (VRAM). `--format csv` makes it easy to sum.
    https://gltf-transform.dev/cli · https://gltf-transform.dev/modules/functions/interfaces/InspectReport ·
    https://forum.babylonjs.com/t/inspecting-glb-files-to-understand-contribution-of-textures-vertex-data-to-size/36639
  - The Khronos **glTF-Validator** (npm `gltf-validator`, `validateBytes`) gives errors, warnings, infos and hints.
    Any error means the file shouldn't be used.
    https://www.npmjs.com/package/gltf-validator · https://github.com/KhronosGroup/glTF-Validator

**Checks studios run before shipping**, collected from the above: broken or missing references; unreferenced (orphan)
content; type mismatches; schema and range checks on data; unsaved or dirty files; import-setting rules (mipmaps,
maximum texture size, index size); per-asset and per-level size budgets; and a playable or "can be completed" check
(Mario Maker, in the prior research). Licence checks are not part of any engine's built-in validation; see §4.

---

## 4. Licence and credit tracking

- **What attribution must contain.** Creative Commons recommends **TASL: Title, Author, Source, Licence**, plus a note
  of any changes. The licence must be named exactly ("CC BY 4.0", not "Creative Commons"), with links when shown
  digitally. https://wiki.creativecommons.org/Best_practices_for_attribution
- **Sketchfab.** An app using its Download API "must clearly display the Creative Commons license … [and] provide
  attribution to the original creator", usually the username and a link to the model. The author can change a model's
  licence later, "but the license you received the model under will always prevail", so **record the licence when you
  download**. An unofficial example shows the model's `license` object in the API with a slug like `cc-by-4.0` (not
  verified against the official schema).
  https://sketchfab.com/developers/download-api/guidelines · https://sketchfab.com/developers/terms ·
  https://help.sketchfab.com/en/articles/16152215-crediting-users-for-3d-model-downloads
- **Freesound API** returns `license` and `username` by default on search results (`fields=id,name,tags,username,license`).
  Attribution goes to the Freesound username. https://freesound.org/docs/api/resources_apiv2.html
- **Poly Haven API.** `/info/{id}` returns an `authors` object mapping each author to their credit (who made what).
  Assets are CC0. The API terms conflict between pages (non-commercial vs. free for commercial use with a "Powered by
  Poly Haven" credit), so check them before relying on the live API. https://api.polyhaven.com/api-docs/swagger.json ·
  https://polyhaven.com/our-api · https://github.com/Poly-Haven/Public-API · https://polyhaven.com/license
- **REUSE / SPDX** (FSFE) is a machine-checkable way to attach copyright and licence to every file, including binaries
  that can't hold a comment. Use a `<file>.license` sidecar or a `REUSE.toml` that covers files by path glob, with
  SPDX licence IDs (`CC-BY-4.0`, `CC0-1.0`). `reuse lint` fails when a file has no licence information. It is built for
  code, but it works for assets. https://reuse.software/spec-3.3/ ·
  https://fedoramagazine.org/beginners-guide-for-open-source-developers-for-software-licensing-with-fsfe-reuse/
- **In engines.** **[memory]** Neither Unity nor Unreal has a built-in per-asset licence field. Studios track
  licences in middleware or legal spreadsheets and put credits together by hand for the credits roll. Unreal's
  `AssetRegistrySearchable` tags and Unity's `.meta` userData are sometimes used for it. Dreams (prior research) is the
  counter-example, with credits tracked automatically through remixes.
- **Indie advice** agrees: record source, author and licence for every asset the moment it comes in, and generate the
  credits screen or file from that record.
  https://assethoard.com/blog/game-asset-licences-explained · https://app.cinevva.com/guides/game-asset-licenses
  [secondary]
- **Portals today (read, not changed).** `public/portals/credits.md` is written by hand. It already lists models "used
  in earlier versions of the cistern", and some entries ("Olmec Head by rmark") have no URL. Both show credits drifting
  away from the files actually shipped.

---

## 5. Review and collaboration on content

- **Perforce shelves and Helix Swarm.** A review is "one or more shelved changelists". Re-shelving updates the review,
  and Swarm keeps each version as an archive changelist. Adding `#review` to the description starts a review only when
  the files are shelved. Swarm reviews "code and other assets", but binary assets get no meaningful diff.
  https://perforce.com/manuals/p4guide/Content/P4Guide/shelve-changelists.html ·
  https://www.perforce.com/manuals/v21.1/swarm/Content/Swarm/code_reviews.model.html
- **Unreal Multi-User Editing (Concert).** Edits in a live session are transactions. They are "not yet reflected in the
  actual files" until someone **persists** them through source control. Sessions can be archived and restored from
  disk. Level edits sync instantly, while most other asset types sync on save.
  https://dev.epicgames.com/documentation/en-us/unreal-engine/getting-started-with-multi-user-editing-in-unreal-engine ·
  https://dev.epicgames.com/documentation/en-us/unreal-engine/multi-user-editing-overview-for-unreal-engine ·
  https://dev.epicgames.com/documentation/unreal-engine/saving-and-restoring-session-archives-in-unreal-engine
  *Lesson: live edits are a scratch layer, and saving them to files is a deliberate step.*
- **Unreal Diff.** *Diff Against Depot* and revision history in the Content Browser. The Blueprint diff lists every
  change, colour-coded (red removed, green added, cyan changed), with next/previous navigation. The current docs say
  only Blueprints are supported, while a 2014 Epic blog says other assets fall back to export-to-text and a text diff.
  https://dev.epicgames.com/documentation/en-us/unreal-engine/ue-diff-tool-in-unreal-engine ·
  https://www.unrealengine.com/blog/diffing-unreal-assets
- **Unreal text assets** (`.utxt`, `UTextAssetCommandlet`) exist in the engine source but were never made a supported
  workflow. An Epic staff reply says text assets aren't supported in 5.6 either. Binary `.uasset` is why Unreal needs
  custom diff tools and file locking.
  https://dev.epicgames.com/documentation/unreal-engine/API/Editor/UnrealEd/UTextAssetCommandlet ·
  https://forums.unrealengine.com/t/how-get-text-based-asset-feature/2525684
- **Text formats that can be diffed** are what Godot (`.tres`/`.tscn`), Unity (YAML plus Smart Merge, in the prior
  research), CastleDB (JSON) and Insomniac (JSON documents, judging by the LunaServer/Stella protocol) chose.
  Bungie went further and built **semantic content merging** for Destiny's branches (§1). Merging by meaning beats a
  line diff, but a stable text format comes first.
- **Roblox Studio.** Script edits are private **drafts** until committed with a message. Commits appear in Script
  Version History and Activity History, and whole places have a separate Version History with notes and restore.
  https://create.roblox.com/docs/projects/version-history ·
  https://devforum.roblox.com/t/script-draft-commits-logged-in-studio-activity-history/3571609
- **Figma multiplayer.** A central server orders edits and resolves conflicts **per property, last writer wins**. It is
  "CRDT-inspired" but not a CRDT, and runs over WebSockets. This only works with a server.
  https://madebyevan.com/figma/how-figmas-multiplayer-technology-works/ ·
  https://www.liveblocks.io/blog/understanding-sync-engines-how-figma-linear-and-google-docs-work
- **Insomniac's immutable edits** (§2) make undo and "what changed since X" cheap: keep the old versions and compare.

**The pattern:** edit in a private layer (shelf, draft, session), review a **bundle of changes against a known base**,
then commit. The review is readable because the data is text and the diff works by field and ID, not by line. The
Levels page's change lists already work this way; the studio should use the same format for every kind of data.

---

## 6. One tools shell

- **Unreal Editor.** It is one application with a dockable tab layout. The **Content Browser** is central: Filters
  (by type or source-control state) and Collections (hand-picked groups that store only references), with up to four
  browsers open. Every asset opens in its own editor as a tab **[memory for tab behaviour]**, and "Find in Content
  Browser" jumps back. Teams add their own tools as **Editor Utility Widgets**, which become dockable tabs listed in
  the Tools menu.
  https://dev.epicgames.com/documentation/en-us/unreal-engine/filters-and-collections-in-unreal-engine ·
  https://dev.epicgames.com/documentation/en-us/unreal-engine/content-browser-interface-in-unreal-engine ·
  https://dev.epicgames.com/documentation/en-us/unreal-engine/editor-utility-widgets-in-unreal-engine
- **Unity Editor** **[memory]**. A Project window (assets), a Hierarchy, and an Inspector that edits whatever is
  selected, of any type. Custom tools are `EditorWindow`s docked into the same layout. The Inspector shared across all
  types plays the same role as Bungie's generated Guerilla forms.
- **Bungie.** Guerilla is one generic form editor for every tag type, generated from tag_group definitions; the level
  editor (Sapien in the Halo kits **[memory]**) is separate but reads the same tags.
- **Guerrilla.** An "integrated game development environment" on one framework, replacing fragmented tools (§2).
- **Remedy.** OmniTool is a "plugin-based tools framework", with editors produced from DDL annotations (§2).
- **Ubisoft.** Snowdrop (Massive) is described as one where the game and the editor are unified and everything runs in
  real time. Ubisoft's tools UX work (David Lightbown, *Designing the User Experience of Game Development Tools*, 2015)
  and the "Pylon" internal-tool redesign talk are about consistency across tools, not technology.
  https://mcvuk.com/?p=77365 ·
  https://www.gamedeveloper.com/design/tips-for-building-game-dev-tools-and-ux-from-ubisoft-s-david-lightbown ·
  https://gdcvault.com/play/1027943/Tools-Summit-Ubisoft-Connect-Building
  *No source for a Ubisoft browser-based editor was found.*
- **Browser and cloud editors.** Insomniac's Chrome suite (§2) is the main AAA case, and the lesson is in why it
  ended: performance, browser churn, and a local server that grew into everything. PlayCanvas is a full browser
  editor (prior research). Roblox Studio is a desktop app with cloud storage, drafts and version history (§5).

**What every shell does:** one asset browser that every editor uses, one selection that the inspector follows, one place
to see what changed, links between editors ("open in", "find in browser"), and room for project-specific panels.

---

## What Portals should take

Sized for a static site on GitHub Pages, no server, one owner working with agents in git. Ordered by value for the
effort.

### P0. One asset registry, with credits generated from it

**What:** `portals/assets/registry.json` (or one small JSON file per kind, so that diffs stay short). One entry per
shipped asset:

```jsonc
{ "id": "model:shabby-knife", "kind": "model", "files": ["models/knife.glb"],
  "source": { "site": "sketchfab", "url": "https://sketchfab.com/3d-models/shabby-knife-c057…",
              "title": "Shabby Knife", "author": "Hesoyam", "authorUrl": "https://sketchfab.com/soup110",
              "licence": "CC-BY-4.0", "retrieved": "2026-10-02" },
  "changes": "new blade, engraved silver bolster, carved handle",
  "tags": ["hands", "knife"], "note": "…" }
```

- The `id` is permanent, and the path is just a field. That is Bungie, Unity and Godot's rule: identity is not the
  path. The prefix makes references typed (`model:`, `tex:`, `sound:`, `clip:`, `table:`, `level:`), like Halo's
  tag_reference.
- The licence is an **SPDX ID**, and `source` is CC's **TASL** plus the date it was retrieved. Sketchfab's licence
  "at download prevails", so it is stored at download and never looked up again. The importer fills it in from the
  Sketchfab, Freesound or Poly Haven API; `tools/fetch_ph.py` already exists as a start.
- `credits.md` and the credits page are **generated** from the registry. Hand-written prose (the Valve note, the
  disclaimer, the code credits) stays in a template.
- **Why first:** it is small (one JSON file and one script), it fixes the credits drift that already exists, and §§2–3
  depend on it.

### P0. A derived reference index ("used by" and "uses")

- A Node script, also run by the release, scans level files (`portals/levels/*.level.json`), tuning data files, clips
  and code for references. In code, references must go through one helper (`asset("model:shabby-knife")`), so a
  regex can find them; this is the PlayCanvas blind spot fixed by convention. The script writes `refs.json`:
  `{ "model:shabby-knife": { "usedBy": ["code:src/ours/handsRig.tsx", "level:cistern#jar-1"], "uses": [...] } }`.
- **Never store back-references by hand**; compute them, as the Asset Registry does.
- In the studio, every asset, table and clip shows **Used by / Uses** as a simple list, which is enough (a graph like
  the Reference Viewer is a later nicety). Clicking an entry opens the right page at that item.
- **Renames:** change `files`, keep `id`. If an id must change, add an alias `{ "from": "...", "to": "..." }` to the
  registry, like a redirector. The check reports aliases that are still used, and the agent fixes them up.
- **Deletes:** the studio refuses while "used by" isn't empty and offers "Replace with…" (same kind only, like Unreal's
  Replace References). Nothing like Force Delete.

### P1. Tuning data in files the game reads (no more hand-copied constants)

- Move Workshop's feel and sound settings and the Animations page's tuning tables out of TypeScript constants into
  **JSON data files** (`portals/data/<table>.json`). Their **schema stays in TypeScript** next to the code that uses
  them: field, type, unit, min/max, default, label and help text. This is the Guerilla, DDL, row-struct and `@export`
  pattern.
- esbuild bundles JSON imports, so the game reads the file at build time, with no runtime fetch and no CSP change.
  This is the same approach as the level files.
- **The panels are generated from the schema** (DialKit controls built from field metadata), so adding a field to the
  schema adds the control. This is how Bungie, Remedy and Godot avoid hand-built tool UI.
- Each file has `"format"`, `"version"` and a content hash `rev`, as the level files do. The schema version is
  checked; Halo CE shows the cost of skipping this.
- **Saving, two ways:**
  1. **Local, in Chrome:** "Connect to repo folder" uses the File System Access API with `readwrite` on the checkout.
     After that, Save writes `data/<table>.json` directly. The handle is kept in IndexedDB, and permission is asked
     again per session. The owner commits, or tells the agent to.
  2. **Anywhere else, including the published site:** Save produces a **change list** in the Levels page's format
     (`{format, base: rev, changes:[{op:"set", table, path, from, to, why}]}`) to copy or export for the agent. It
     replaces "Copy settings" and "Copy edits" with one format the agent applies by script, without retyping values.
- **Why:** this removes the hand-copying step, which is the problem that started this plan. It is what DC, Data Tables,
  ScriptableObjects and Theatre.js's exported state all do.

### P1. A live link between studio and game (dev only)

- Studio panels publish changes on a `BroadcastChannel("portals-studio")`. Any open game tab or iframe applies them to
  an **override layer** on top of the bundled data: `table → path → value`. That makes it live without reloading,
  like Bungie's xsync and Remedy's live edit. The game sends back what it is showing (level, clip, selection) for
  "open in studio" links.
- The override layer is a **scratch layer, like a Multi-User session or a Roblox draft**. It shows as "3 unsaved
  changes" and becomes a file only on Save (FSA write) or Export (change list). Keep it in `localStorage` so a reload
  doesn't lose it.
- When code or JSON changes on disk, esbuild serve's `/esbuild` change events reload the game tab, which is enough.
  Dependents (a clip that uses a table) re-read on reload; no in-place partial reloading is needed.

### P1. One `check` script, run before every release and shown in the studio

A Node script (in `portals/tools/`, called from `release.mjs`) that writes `check-report.json`, which the studio shows
as an **Audit** view (like Asset Audit and Project Auditor):

- **References:** every `id` referenced exists and has the right kind; no aliases still used; no file under
  `public/portals/assets/` missing from the registry; registry entries nothing uses are reported as orphans (a warning,
  so CC BY credits aren't kept for unused files).
- **Licences:** every entry has an SPDX licence. CC BY needs title, author, URL and licence URL. A note of changes is
  needed when a derived file differs (warning). The generated credits must match the registry.
- **Data:** every data file passes its schema (types, ranges, unique ids, `version` known).
- **Models:** glTF-Validator has zero errors. `gltf-transform inspect` totals per model: vertices, triangles,
  primitives (≈ draw calls), texture count, `gpuSize`.
- **Per-level budget:** add up the assets a level uses (from `refs.json`): triangles, texture GPU MB, primitives, and
  download MB. Compare with a budget in the level file, e.g. `"budget": { "gpuMB": 256, "tris": 1.5e6, "drawCalls": 400,
  "downloadMB": 40 }` (illustrative numbers; set them from today's cistern plus headroom). Over budget is a warning in
  the studio and an error at release, unless the level file records an accepted exception with a `note`.
- **Import rules, like AssetPostprocessor:** textures are powers of two, within the maximum size per slot, and named
  by convention; KTX2 later.
- Levels: the route sim's `checks` (already in the levels proposal).

Heavy work (validation, inspection, texture compression) stays in **Node scripts the agent runs**, not in the browser.
That is Insomniac's lesson about performance in browser tools.

### P2. One shell for the four pages

- **One page with a left rail** (Assets, Levels, Feel/Sound, Animations, Audit) and a shared game viewport. Hash
  routes (`#/asset/model:shabby-knife`, `#/level/cistern/piece/block`, `#/table/feel/jump.height`) make every item
  linkable, which "used by" lists and agent messages need.
- **One asset browser drawer** that every page uses (filters by kind and tag; saved "collections" are just a list of
  ids in the registry), with "Find in assets" from any page. The Models page becomes the asset browser's preview
  pane.
- **One inspector** generated from the schema for whatever is selected: an asset's registry entry, a table field, a
  level piece, a clip key.
- **One changes tray:** unsaved overrides, plus proposals from agents (all data kinds, in the Levels change-list
  format), each accepted or rejected per change. The diff is shown per field and id, like Unreal's coloured Blueprint
  diff list: removed, added, changed.
- Undo: keep the previous snapshots of each data object (Insomniac's immutable approach, simplified). A history of
  snapshots is cheap at this data size.

### P3. Later, if useful

- A dependency graph view and a size map (treemap of a level's GPU MB by asset).
- An import wizard: paste a Sketchfab, Poly Haven or Freesound URL. The agent's script downloads the asset, converts
  it (gltf-transform), writes the registry entry with the licence, and opens it in the studio.
- A `REUSE.toml` produced from the registry, if the repo ever wants to pass `reuse lint`.

---

## What to skip and why

- **Real-time multi-user editing (Figma, Unreal Multi-User, PlayCanvas live collaboration).** It needs a server to
  order edits, and the team is one owner plus agents taking turns. Git and change lists already serve as the review
  and merge layer. Take only the idea of a scratch layer that is saved deliberately.
- **A local server like LunaServer.** It is the part Insomniac regretted ("a dumping ground"), and the site has no
  server. The File System Access API covers writing to the repo, BroadcastChannel covers tab-to-tab messages, and Node
  scripts the agent runs cover heavy work.
- **A `.meta`/`.uid` sidecar file per asset.** It doubles the file count, and a lost sidecar breaks references (the
  Unity warning). One registry file gives the same stable IDs, is easier for an agent to edit, and fails the check
  loudly if it is out of step. (Trade-off: two people adding assets at once would conflict in one file, which doesn't
  happen here; split by kind if it does.)
- **Binary data and a cook step.** JSON bundled by esbuild is already the shipped format. Unreal's need for text-asset
  workarounds and special diff tools comes from binary assets. Don't create that problem.
- **A custom data language (Naughty Dog's DC, Remedy's DDL).** TypeScript types plus field metadata give the schema,
  and agents write JSON reliably. Take the idea (typed, defaulted, checked data), not the language.
- **Addressables, chunking and Asset Manager rules.** One small game with room-sized levels needs no bundles or
  streaming groups. The prior research already picked the door crossing as the place to load the next level. Revisit
  only if the download size forces it.
- **Perforce, Swarm, file locking and semantic three-way merge (Destiny).** Git with text files and per-change review
  of change lists is enough for one owner. Destiny's merge tooling solved parallel branches of hundreds of people.
- **Hot-patching the running game in place** (Guerrilla running the game inside the editor, partial tag reloads).
  Value overrides over BroadcastChannel plus a full reload when code changes cover it. Partial reload of meshes and
  materials adds complexity for little benefit at this size.
- **Engine-style generic editors for everything at once.** Generate the inspector from schemas, but build only the
  views the owner uses: the 3D level view, the timeline, the asset preview. Lightbown's and Ubisoft's tools UX point is
  consistency across tools, not more panels.

---

## Sources (by section)

All URLs are given inline above. The main primary sources:

- Noguchi, Content Management for Halo 2 and Beyond (GDC 2005):
  https://www.jmeiners.com/shamans/papers/engine/bungie_content_management.pdf · http://nikon.bungie.org/misc/gdc2005_mnoguchi/
- Moro, Bungie's Asset Pipeline (GDC 2018): https://media.gdcvault.com/gdc2018/presentations/Moro_Brandon_Bungies_Asset_Pipeline.pdf
- Kugler, Pipeline Support for Feature Branches in Destiny (GDC 2019): https://gdcvault.com/play/1025992/Pipeline-Support-for-Feature-Branches
- Liebgold, Adventures in Data Compilation (GDC 2008): https://www.gdcvault.com/play/211/Adventures-in-Data-Compilation-and
- Fredriksson, Insomniac's Web Tools: A Postmortem (GDC 2017): https://deplinenoise.wordpress.com/2017/03/03/slides-insomniacs-web-tools-postmortem/
- Pieket, Tools for Marvel's Spider-Man: Editing with Immutable Data (GDC 2019): https://gdcvault.com/play/1026080/Tools-for-Marvel-s-Spider
- Sumaili and van der Steen, Creating a Tools Pipeline for Horizon Zero Dawn (GDC 2017):
  https://www.guerrilla-games.com/read/creating-a-tools-pipeline-for-horizon-zero-dawn
- Eriksson, Real-Time World Editing Technology in Northlight (GDC 2024): https://gdcvault.com/play/1034236/Real-Time-World-Editing-Technology
- Epic docs: referencing assets, asset registry, reference viewer, redirectors, consolidating assets, data validation,
  data-driven gameplay, cooking and chunks, multi-user editing, diff tool, filters and collections, editor utility
  widgets (dev.epicgames.com, URLs inline).
- Unity docs: asset metadata, direct references, Search `ref:`, Addressables AssetReference, ScriptableObject, Project
  Auditor, AssetPostprocessor (URLs inline).
- Godot: UID changes in 4.4, ResourceUID, file system, resources (URLs inline).
- Licensing: CC attribution practices, Sketchfab Download API guidelines and terms, Freesound API, Poly Haven API,
  REUSE 3.3 (URLs inline).
- Web platform: File System Access API, BroadcastChannel, esbuild 0.17 live reload, Theatre.js (URLs inline).

Hosts blocked from direct fetching in this session (claims taken from search extracts instead): dev.epicgames.com,
nikon.bungie.org, www.jmeiners.com, c20.reclaimers.net, deplinenoise.wordpress.com, tools.engineer.
