---
name: portal-rooms-models
description: Make hyper-real 3D models for Portal Rooms (or any three.js/WebGPU game), from props seen across a room to hero objects held in the hand like the ceremonial knife, plus the first-person hands that hold them. Covers choosing a route (find, generate, build in code, restyle), Nano Banana reference images, image-to-3D, cleanup, TSL materials, glTF delivery, licences, and the hand and held-object rules learned with the user. Read SKILL.md first.
---

# Models and hands

How we make 3D models that hold up close, and the hands that hold them. It comes from two things: building the ceremonial knife over four rounds of user feedback, and many rounds of work on the hands. It also draws on a survey of the published Nano Banana and image-to-3D skills (December 2026); the useful ones are linked at the end.

The bar is set by the user's eye, not by a checklist. The knife's first execution was "completely trash… you have the right idea but the execution is so bad." What fixed it was studying how shipped games present objects, using real dimensions, and making the geometry and the material agree down to the millimetre.

## 1. Pick the route

Decide this before you make anything. Most props should never be modelled by us. The user: "if you create everything yourself we'll be here in a week still."

| Route | Use it for | Time | Example |
| --- | --- | --- | --- |
| **A. Find** | Anything common: rocks, rubble, plants, moss, roots, jars, columns, statues, scanned stone. | Minutes | The Olmec head, columns, vases, the Sketchfab ferns and moss |
| **B. Generate** (Nano Banana → image-to-3D) | Unique props seen at 1–5 m, where nothing on Sketchfab fits: a particular broken jar, a carved fragment, an offering bowl. | An hour | (the pipeline below) |
| **C. Build in code** | Hero objects seen at 20–40 cm, held and turned in the hand, with designed ornament: things whose shape must be exact and whose detail must survive a close look. | Days | The ceremonial knife (`knifestyle/build.py`) |
| **D. Restyle** | A found or generated base that is right in size and pose but wrong in style. Keep its space and proportions, rebuild the parts that are seen. | Hours to days | The knife began as "Shabby Knife" by Hesoyam (CC BY 4.0) |

Rules of thumb:
- Start at A, every time. Search Sketchfab (downloadable, CC0 or CC BY), Poly Haven (CC0) and ambientCG (CC0).
- Go to B only for something unique at room distance.
- Go to C only when the object will fill a third of the screen.
- Never use a licence that is NC, ND, "Standard" or "Editorial", and avoid share-alike unless the user agrees. See §8.

## 2. Route A: find

- **Sketchfab:** use the API at `api.sketchfab.com` with your own token, which goes in the environment's credential store and never in code, docs, chat or a repository. Where the platform's proxy injects it for `api.sketchfab.com` (as in this project), call the API with no auth header: `curl -sS https://api.sketchfab.com/v3/models/<uid>` for the metadata and licence, `…/v3/models/<uid>/download` for the archive link. Filter for downloadable models with a licence you can use. Check the licence on each model page through the API (`/v3/models/<uid>`); don't trust a listing. Thumbnails can't be seen here (`media.sketchfab.com` is blocked): choose by metadata (licence, triangle count, tags, description), then render a close-up after download and judge that.
- **Convert Sketchfab materials:** many models use the old spec-gloss workflow and alpha *blend*; convert to metal-rough and switch blend to alpha-test (cutout) for leaves and fringes, or they sort wrongly and look washed out.
- **Poly Haven:** use its API, `api.polyhaven.com/files/<id>`, for 1K/2K textures and glTF models (`tools/fetch_ph.py`, `tools/ph_model.py`).
- **Convert** to one `.gltf.json` with its buffers and images embedded. Load it with `loadGltfJson()` (`src/ours/gltfLoad.ts`), which works under a strict content-security policy that blocks `data:` and `blob:` fetches.
- **Budgets:**
  - a background prop: ≤ 5k triangles, 512–1K textures;
  - a room-distance prop: ≤ 20k triangles, 1K;
  - a hero prop: ≤ 40k triangles, 1K–2K;
  - every file ≤ 5 MB.
  
  Decimate and resize before shipping.
- **Ground it in the room:**
  - Tint it toward the room's warm stone, so a scan from a sunny museum doesn't glow.
  - Add contact darkening where it meets the floor.
  - Add dust on its upward faces.
  - Give it a little wear. In TSL, multiply by an ambient-occlusion term and lerp toward the floor's colour near the ground.
- **Credit it** the moment it lands: its entry in the asset registry (`assets/registry.json`, ASSETS.md) with title, author, link, SPDX licence, the date retrieved and the changes made; `node tools/credits.mjs` then writes `credits.md` (never edit it by hand).

## 3. Route B: generate (Nano Banana → image to 3D)

No published skill covers this whole chain; this section is ours. Each generation spends credits, so check the price first, make one call, never retry, and pick from the takes you get.

**3.1 The reference image.** Our ElevenLabs connector exposes Google's Nano Banana models: `gemini-3.1-flash-image` (Nano Banana 2), `gemini-nano-banana-2.1` and `gemini-2.5-flash-image`. Generate at 2K, 1:1.

Google's own formula is subject + action + location + composition + style. Name the materials exactly, and ask for even studio light (the Google Cloud prompting guide for Nano Banana). The template:

> A photorealistic product reference photo of a single [object, with exact materials, age and wear: e.g. "a squat unglazed terracotta water jar, 40 cm tall, with a chipped rim, dry salt bloom and a dark damp band at the foot"]. The whole object centred and fully in frame, [three-quarter / front / left side] view, at eye level. On a seamless plain light-grey backdrop. Even three-point softbox lighting, soft and shadowless, sharp focus, macro-lens detail. No other objects, no text, no cast shadows, no strong reflections.

**3.2 More views**, but only if the 3D model takes several views. Generate each view on its own, passing the chosen image as the reference; never generate a grid. Google's reference formula is: reference images + what to keep + the new view.

> Using the attached image as the exact object reference, show the same [jar] from [the left side / the back], straight on, at identical scale, with the same lighting and backdrop. Keep its shape, proportions, materials, chips and wear exactly the same.

**3.3 Reject before you convert.** Throw a reference away, and pick another take, if any of these is true:
- it has cast shadows or a floor contact shadow (these become a grey slab or dents in the mesh);
- it has strong reflections or specular highlights (they bake into the albedo);
- any part of the object is cropped;
- there is a second object, a hand or text;
- there is wide-angle perspective distortion;
- the backdrop has a gradient that touches the object.

Then remove the background and crop it square with a small margin.

**3.4 Image to 3D.**
- Use **TRELLIS.2** (Microsoft, MIT): https://huggingface.co/microsoft/TRELLIS.2-4B
  - It outputs PBR base colour, roughness, metallic and opacity.
  - It needs a large GPU, so run it as a Hugging Face Space through the Hugging Face connector.
  - In `to_glb`, set `decimation_target` to the budget in §2 (its default is 1,000,000) and `texture_size` to 1024–2048 (the default is 4096).
  - Its glTF is exported opaque, so wire alpha up by hand if the object needs it.
- If you need a second opinion, run **Pixal3D** side by side. Its licence is MIT, but its weights are blocked in the EU.
- **Don't use Hunyuan3D** for this site: its licence excludes the EU, the UK and South Korea, and forbids displaying its output there.
- No reliable ranking of these models exists. On a new kind of prop, run 2–3 inputs through each and compare them in our lighting.

**3.5 Clean up.**
1. Weld vertices, fill small holes, and delete floating bits.
2. Decimate to budget, keeping the silhouette and losing flat-area triangles first.
3. If it was decimated hard, bake the high-poly detail into a normal map. The `bake_maps.py` script of blender-image-to-3d does high-to-low bakes of normal, AO, base colour and roughness.
4. Check that the base colour has **no baked lighting**: no dark side, no highlight. Where it does, flatten it, or repaint it from the reference.
5. Set real-world scale in metres, with the pivot at the base or at the grip.
6. Write it out as `.gltf.json` and view it on the workshop's Models page (/portals/workshop/models/, `#model=<id>`), then in the cistern.

Don't use Draco, KTX2 or Meshopt compression unless their decoders are bundled locally. The site makes no third-party requests, and the decoders usually come from a CDN.

**What usually goes wrong:**
- shadows and reflections baked into the texture, or read as dents in the mesh;
- holes;
- an invented back that doesn't match the front;
- far too many triangles;
- a texture smeared where no view saw the surface;
- materials lost on export (bake them).

## 4. Route C: build it in code (the knife method)

The ceremonial knife is one 4.4 MB glTF, drawn entirely from code by `knifestyle/build.py` (numpy, Pillow, scipy) and shaded by `src/ours/knifeStyle.ts`. Its parts are a pattern-welded clip-point blade, a silver bolster engraved with a sun disc, and an ebony handle carved with glyph cartouches, a step-fret band, feather scales and a head in a feathered headdress for the pommel. What made it work:

1. **Real dimensions, one object space.**
   - Author in millimetres.
   - Ship in metres.
   - Use one documented space for every file that touches the object. For the knife: the origin is mid-grip, +Y runs toward the tip, +Z toward the edge, and +X out of a flat.
   - The hands, the grips, the sounds and the camera all use that space.
   - If you're restyling a found model, keep its space, size and grip position, so the rest of the game doesn't move.
2. **The silhouette comes from a profile.**
   - Draw the side view as curves: a spline for the blade's back and belly, a forefinger groove and a neck on the handle.
   - Then loft or extrude it. A good silhouette is most of the realism.
3. **Relief as a height field, with the mesh and the normals made from the same field.**
   - Each carved part is a "slab": a side silhouette plus a half-thickness field `T(y, z)`, made from the distance inside the outline (a rounded rim) plus the carved relief.
   - Mesh it on a grid, and snap the rim vertices onto the outline.
   - Bake the fine detail into an object-space normal atlas from that **same** `T`.
   - Because the mesh and the map agree, light never contradicts shape.
4. **A material-data atlas ("hac").** Bake R = ambient occlusion, G = convexity (0.5 is flat) and B = recess depth. The TSL material reads it to put:
   - dust and dark grime in recesses;
   - polish on convex edges where fingers wear it;
   - tarnish in hollows.
   
   Wear that follows the geometry is what separates "old" from "dirty texture".
5. **Procedural materials from real references.** Make the Damascus layers, silver, ebony, wear and dust in TSL (`MeshStandardNodeMaterial` with `colorNode`, `roughnessNode`, `normalNode`). Use the real material's values: silver has metalness 1 and a slightly warm base colour, ebony is very dark with a fine sheen, and Damascus is contrasting layers that follow the forging.
   - A `found` parameter runs from 0 (cleaned) to 1 (as found), so one model serves both states.
6. **Reflections without an environment map.** The rooms have no environment map, so metal looks dead.
   - Feed the knife a small fake room reflection (`envNode`: a warm floor, a dark wall and a bright opening, prefiltered).
   - For studio shots, build a softbox cove in code and prefilter it with PMREM. Don't use an HDRI.
7. **Contact shadows.** A held or lying object casts no shadow-map shadow here (the sun's shadow is drawn once), so draw a soft contact shadow under it on the floor.
8. **Ornament is drawn, never traced.** The carvings are inspired by historical sculpture and drawn from code (`port/tools/carvelib.py`). Nothing is traced from a photo or copied from a modern design. Say so in the credits.
9. **Lean vertex data.** WebGPU allows at most 8 vertex buffers per mesh. The knife uses 4: position, normal, uv and one packed `_aux` vec4 holding part-specific data and the part ID.
10. **Previews while authoring.** `build.py --preview` writes contact sheets of the atlases. `knifestyle/sprite.js` shoots the object in the studio cove.

## 5. Check it like the user will

1. **In the grey studio** (the workshop's Models page, `ws/models/`): turn it round, zoom to 20 cm and look at the silhouette, the seams, the texture stretch and the scale against the reference.
2. **In the room, at three distances:** 5 m, 1.5 m and in the hand. Use the room's own warm light. A model that looks great in the studio often glows or goes flat in the cistern.
3. **Before and after,** from the same camera. Compare against the reference image side by side.
4. **Close-up honesty:** look for pixel stretch, normal-map seams, mirrored text, and specular highlights painted into the texture.
5. **Cost:** check the triangles, the texture memory and the file size against §2. Load it from a cold page, and make sure the loader (Warmup) waits for it.

## 6. Hands, and objects in the hand

What we learned building first-person hands with the user, over many rounds.

**What the user decided:**
- **Procedural hands, not scans.** We tried a scanned rigged hand (CC BY-SA). It looked worse in the game than our procedural hands (`src/ours/hands.js`), and two rounds of tuning on it were thrown away at the user's word. The procedural hands, at their game-v11 poses, are the default. Don't swap in a scan or ship hand experiments unless asked.
- **Out of view at rest.** The hands are hidden while you stand and walk. They appear only for a gesture.
  - The left hand shows only a little in most gestures.
  - There's no hand animation when walking through a portal.
- **Hold things the way people do.**
  - A knife is carried **palm toward you**, with the open hand facing the eye, never the back of the hand.
  - To see the other side, **turn the wrist**; don't move the arm.
  - To put something away, **just lower the arm**: no lift or wind-up first, and don't show the whole arm.
- **Nothing passes through the world.** The left hand once went into the floor on the pickup. Solve every contact against where the thing actually is, every frame (§6, "Presentation").
- **Claw for a large portal, pinch for a small one.** The user: "the pose for holding a portal looks like he's pinching instead of clawing. the pinching makes sense if the portal is small but if the portal is large then not so much." Still open: every attempt so far looked worse than game-v11, so a new pose must clearly beat the old one side by side in the workshop before it ships.

**Why the scanned rig failed** (don't repeat it): its bind pose isn't its node default pose, so poses must be keyed from the bind pose; poses tuned on one rig don't transfer to another; and its skinning limits how tight a fist can close before the mesh collapses.

**Presentation (from studying Firewatch, The Last of Us, Tarkov, Hunt and Half-Life: Alyx; see `KNIFE-NOTES.md`):**
1. **Weight in the camera.** The head moves with the body: a breath in before a crouch, a dip and settle on landing, a roll onto the stepping leg, a dip as an object's weight is felt.
2. **Frame the action.** The object sits in the lower half of the view and the shoulder below the frame, so only a forearm's length of arm shows. The head looks a little above the object.
3. **Anticipation and overlap.** The fingers open before the hand arrives and close one after another. The arm leads, the wrist and fingers follow, and the camera eases after the body.
4. **The off-hand steadies.** The left fingertips touch the floor on a crouch. The left hand comes up under the blade for one beat during an inspect.
5. **Contact that holds.** Grips are fitted by a vertex-inside-the-handle search. Every contact (grip, fingertips on the floor, the off-hand on the object) is solved from the thing's real position every frame.
6. **Show the object off.** Show one face, roll to the spine, show the other face, then tip the edge to the light. Hold each view 0.4–0.8 s, with the best detail (the carved pommel) held longest.
7. **Motion curves.** Key the motion with monotone cubic curves, so it stops only where a hold is meant. Then put it through lightly underdamped springs (the arm at damping ratio 0.6), with stiffer springs on the camera so the authored path lands.
8. **Sleeves.** The sleeve is 0.28 m long and dark, with a sheen. Its cut end must never show, so arms approach along the forearm's own line, and the sleeve extends when the arm reaches far. Keep the sheen low and dark (sheen 0.3, `sheenColor` 0.12, 0.11, 0.095): at 0.6 with a pale sheen colour it rendered pale grey at grazing angles.

**Numbers and plumbing:**
- The hands draw on their own layer (`HANDS_LAYER 15`) with fov 70 and near 0.05, and update at useFrame 0.5, after the game moves the camera (earlier, they jittered while walking).
- Every vertex stays at least 0.066 m from the eye (0.14 m in the knife sequence), or it clips the near plane.
- Sparks on the hands are instanced quads: WebGPU points are always one pixel.
- Workshop hand views close the portal pair, or its light tints the hands blue.
- At most 8 vertex buffers per mesh on WebGPU: interleave extra attributes (`packVec4s`).

**Timing:** it reads faster than you think. When the user says a moment is too quick, they usually mean 1–2 s more.

## 7. Deliver

- **Files:**
  - the model, as `.gltf.json` with its buffers embedded, in `out/` or `ws/` under `models/` or `assets/<room>/`;
  - the builder script, if any;
  - the material code in `src/ours/`;
  - a `CREDITS.txt` beside the model, plus its entry in the asset registry (credits.md is generated from it: ASSETS.md).
- **The workshop:** give its registry entry a `viewer` block (group, kind, `view`; ASSETS.md) and an import record (scale, scale note, `rot`, collision, budget: §10; `node tools/modelRecords.mjs --write` measures it, `tools/thumbs.js` makes its thumbnail): the Models page's list (`MODELS` in `src/ours/modelViewer.tsx`) is made from those entries, and the page (`src/models/index.tsx`, built to `ws/models/models.js`, linked as `#model=<id>`, the id without `model:`) shows its credit, licence, changes and where it is used (refs.json).
- **Checks:**
  - `node tools/check.mjs` with no errors (the model check: validator, budget, origin, size; §10);
  - the game, workshop and Models page builds green;
  - `tools/bslot.sh node tools/regress.js` passing;
  - screenshots: studio, room at three distances, before and after;
  - every requested file present in the publish.
- **Report** to the user with the screenshots, and say what is still rough. Once it is released, send the link to it on the Models page, `https://kvendrik.com/portals/workshop/models/#model=<id>` (SKILL.md, "Working with the owner through the workshop pages").

## 8. Licences: which ones are allowed

| Source | Licence | OK for the public site? |
| --- | --- | --- |
| Poly Haven, ambientCG | CC0 | Yes. Credit them anyway. |
| Sketchfab CC BY | CC BY 4.0 | Yes, with the author, link and licence in `credits.md`. State the changes for a restyle. |
| Sketchfab CC BY-SA | share-alike | Only if the user agrees. The model and its changes must stay BY-SA. We left the scanned hand out. |
| Sketchfab NC / ND / Standard / Editorial | — | No. |
| Nano Banana images | Google claims no ownership; SynthID and C2PA marks | Yes. Say they were AI-generated. |
| TRELLIS.2 output | MIT | Yes. |
| Hunyuan3D output | Tencent community licence, which excludes the EU, the UK and South Korea | No, for this site. |
| Pixal3D | MIT code; the weights are blocked in the EU | Check the user's region first. |
| SAM 3D Objects | SAM License; bans weapon uses | Not for weapons such as the knife. |

## 9. Skills worth borrowing from

These were read in full in December 2026:
- **blender-image-to-3d** (majidmanzarpour, MIT): the bake scripts (normal, AO, base colour, roughness and metallic, from high to low poly), the export and re-import check, and the rule against baked lighting in base colour. https://github.com/majidmanzarpour/blender-game-skills/tree/main/skills/blender-image-to-3d
- **tripo-3d** (mordor-forge, Apache-2.0): the staged image → views → mesh → retopology pipeline, with a check after each stage. Use it as a template; its service is paid. https://github.com/mordor-forge/trident-mcp/tree/main/skills/tripo-3d
- **blender-mcp** (vladmdgolam, MIT): glTF export pitfalls; procedural materials must be baked. https://github.com/vladmdgolam/agent-skills/tree/main/skills/blender-mcp
- **scenario-3d** (scenario-labs, MIT): input advice; a glossy subject keeps the scene's reflections even with the background removed. https://github.com/scenario-labs/skills
- **nano-banana** (jakubcurik, MIT) and **banana** (AgriciDaniel, MIT): consistency, by passing the chosen image back as the reference on every later call. https://github.com/jakubcurik/nano-banana · https://github.com/AgriciDaniel/banana-claude
- **Google's Nano Banana prompting guide:** https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana

## 10. Import records, the model check, thumbnails and adding a model from a link

Every model's registry entry (ASSETS.md) carries an **import record**, `import`: how the model is placed and what it
measures, filled from the file itself. Placing reads it; nothing guesses a model's size again.

```jsonc
"import": { "scale": 1.36, "scaleNote": "0.60 m, like the game's jars",  // the Models page's scale (was in `viewer`)
            "rot": [0, 0, 1.5708],          // only when the file lies wrong: applied in the Models page and the cistern's prop loader
            "set": true,                    // a file of several separate things (the dressing): each part is placed on its own
            "collision": "box",             // "box" (from the bounds), "none" (dressing, things in the hand) or a hand box {min, max} in the model's own metres
            "portals": false,               // portals may land on it (a prop of kind "portals")
            "class": "room",                // background | room | hero: its budget (§2)
            "budget": { "tris": 20000, "tex": 1024, "bytes": 5000000 },
            "accept": { "budget-tris": "why" },   // the owner's waiver: that problem is a warning, not an error
            "height": 0.5978, "size": [x, y, z], "pivot": [x, y, z], "origin": 0,   // real metres after scale and rot; pivot = the bottom centre in the file's frame
            "parts": [[x, y, z], …],        // a set: each part's size, tallest first
            "stats": { "tris", "verts", "meshes", "tex", "bytes" },
            "thumb": "assets/thumbs/vase.png" }
```

- `node tools/modelRecords.mjs` prints every record against its file; `--write` refreshes the measured numbers
  (height, size, pivot, origin, parts, stats, thumb), keeps the choices (scale, rot, set, collision, portals, class,
  budget, accept, note), `--only <id,…>`.
- **The check** (`tools/checks/50-models.mjs`, part of `node tools/check.mjs`) measures each file with glTF Transform and
  runs the Khronos glTF validator. Errors: no record; validator errors; over budget (triangles, the largest texture, the
  file); a bad origin (more than 10 × the model's size or 20 m from it; sets are exempt); a wild size (under 1 cm or over
  40 m: wrong units); a bad collision box; a level prop whose model isn't in the catalogue, or whose `kind` the game
  doesn't have (static, portals, pickup, hands; LEVELS.md "Prop kinds"). Warnings: an accepted problem, a record out of step with its file, no thumbnail.
- **Packages** (devDependencies in `port/package.json`, exact): `@gltf-transform/core`, `/extensions` and `/functions`
  4.5.1, `gltf-validator` 2.0.0-dev.3.10 (the Khronos validator), `meshoptimizer` 1.0.1 (simplify), `sharp` 0.35.6
  (textures and thumbnails). `tools/modellib.mjs` loads them from `port/node_modules`.
- **Thumbnails**: `tools/bslot.sh node tools/thumbs.js [id,…]` renders each placeable model with the Models page's own
  renderer (its grey studio, the first view, the grid and bounds off) to `out/assets/thumbs/<id>.png`, 256 px, about a
  minute each; then sets each record's `thumb` and the files of `image:model-thumbs`. They ship with the assets. Run it
  after adding or changing a model, then `node tools/check.mjs`. `--registry-only` just rewrites the registry.
- **Adding a model from a link** (an agent's tool): `node tools/importModel.mjs <sketchfab or polyhaven url>
  [--id] [--label] [--height <m>] [--class] [--collision box|none] [--portals] [--group] [--res 1k|2k] [--dry]`.
  It takes the licence, title, author and link from the source's API at download (Sketchfab NC, ND, Standard and
  Editorial are refused; share-alike only with `--allow-sa` after the owner agrees; Poly Haven is CC0), downloads into
  an empty folder of its own, converts (dedup, prune, weld; simplified with meshoptimizer when over its class's
  triangles; textures to its class's size, never over 2k), validates and measures, then writes
  `out/assets/props/<id>.gltf.json`, the registry entry with its record and `retrieved` date, the Models page, the
  thumbnail, credits.md and refs.json. `--dry` stops before anything in the project changes. A file you already have:
  `--file <path> --id --title --author --url --licence <SPDX>`. The Sketchfab token is put on requests to
  `api.sketchfab.com` by the network proxy: the tool sends no token and never prints or stores one. Paid generation
  services are never called without the owner's OK.
- Tried on Poly Haven's `food_apple_01` (CC0) in a scratch copy: 7,012 → 4,750 triangles, 1k textures, 0.56 MB,
  8.5 cm tall, validator clean; not added to the game.

**A generated model (image to 3D, §3), before it goes in:**
1. **Real size**: it comes out in a unit cube. Measure the real object and pass `--height <m>` (or set `scale`); the
   check flags anything under 1 cm or over 40 m.
2. **Pivot at the bottom**: the bottom centre at the origin, or at the grip for a held thing. The record's `pivot` and
   `origin` show where it is; the check stops an origin far from the model.
3. **Decimate** to its class (§2): background 5k, room 20k, hero 40k triangles. The tool simplifies past that.
4. **Textures 1–2k**: 1k for background and room, 2k only for a hero. Never the generator's 4k.
5. **Source "generated"**: `source.site` `"generated"`, with the generator and its licence in `source.note`, and the
   reference image's credit; a `changes` note for the clean-up.
