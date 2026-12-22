# Portal Rooms: research notes

How Adam Chernick's Codevember 2026 Day 29 "Portal" works, what it's built from, and every source it draws on; then (sections 9–20) how **our game, Portal Rooms,** is built on top of it: the cistern level, the story, the hands, the sound, the hosting and the way we work. Read with `SKILL.md` (the how-to) beside it.

- Live: https://adamwebsite.com/codevember/29-portal/
- Source: https://github.com/acher249/codevember-2026/tree/main/29-portal (MIT, © 2026 Adam Chernick)
- Credits: https://github.com/acher249/codevember-2026/blob/main/CREDITS.md
- Our game: https://kvendrik.com/portals/ (workshop: https://kvendrik.com/portals/workshop/, Animations: https://kvendrik.com/portals/workshop/animations/, Models: https://kvendrik.com/portals/workshop/models/, Levels: https://kvendrik.com/portals/workshop/levels/, entry for agents: https://kvendrik.com/portals/llms.md)

---

## 1. Stack

| Layer | What | Notes |
| --- | --- | --- |
| Renderer | three.js **0.187** `three/webgpu` `WebGPURenderer` | WebGPU first; on failure it retries with `forceWebGL: true` (WebGL 2 backend). Same TSL code runs on both. |
| Shaders | **TSL** (`three/tsl`) node materials | `MeshStandardNodeMaterial`, `MeshBasicNodeMaterial`; `colorNode`, `normalNode`, `roughnessNode`, `emissiveNode`, etc. No GLSL strings. |
| Scene graph | **React Three Fiber 9** | `<Canvas gl={async props => new WebGPURenderer(...)}>`, `useFrame`, `useThree`. `extend(THREE)` with the webgpu namespace. |
| App | Next.js 16 static export, React 19, TypeScript, Framer Motion | Only the site shell. The day itself is just `Scene` plus a `DayDefinition` object. |
| **Our port** | **esbuild** bundles of `src/main.tsx` (game), `src/workshop.tsx` (workshop), `src/timeline/index.tsx` (Animations) and `src/models/index.tsx` (Models), React 19, TypeScript | No Next.js: `shared/engine` and `29-portal` copied in, `src/main.tsx` replaces the site shell (Stage's job: canvas, renderer, warm-up, loader). Dependencies: three 0.187.0, @react-three/fiber 9.6.1, react/react-dom 19.2.6, suspend-react 0.1.3, dialkit 2.2.1 (the workshop's controls), esbuild 0.25.10. |
| Physics | Rapier (@react-three/rapier) on other days | **Portal does not use Rapier**: collision is its own axis-aligned box world (`world.ts`) with slab ray casts. |
| Audio | Web Audio API | A shared `SoundEngine` (`shared/engine/sound.ts`), plus `29-portal/sound.ts` for the portal's synth voices and a convolution reverb. |

### Engine pieces (shared/engine)
- `Stage.tsx`: the canvas, the renderer (WebGPU → WebGL fallback), providers, and a **shader warm-up**. It compiles everything behind the loader with `compileAsync`, hidden objects included, and builds pipelines "in the background" by patching `renderer._pipelines.updateForRender` to `getForRender(o, tracker)`. It waits for `device.queue.onSubmittedWorkDone()` and a few smooth frames, then probes FPS for 1.2 s and steps the quality tier down unseen if it's below 48 fps.
- `Post.tsx`: the shared post stack, built from TSL display nodes.
  - **high:** SSGI (bounce light + AO), haze, bloom, TRAA.
  - **medium:** GTAO, haze, bloom, TRAA.
  - **low:** bloom and FXAA.
  - Also: depth of field with "air" (distance haze), the "rush" lens for sprinting (radial smear + chromatic split), a **veil pass** (premultiplied overlay drawn over the finished frame: the portals live here), neutral tone mapping, and a display-space grade with grain and vignette.
  - Uniforms outlive the graph, so settings change without recompiles. Extra MRT buffers (normals, motion) are only created when a pass reads them (saves about 60 MB on Retina).
- `quality.tsx`: tiers low/medium/high, `AdaptiveQuality` (FPS-driven step-down), DPR steps 1.5 → 1.25 → 1.
- `settings.ts`: a tiny store (`useSetting`, `useSettingRef` for per-frame reads, `useSettingAction`).
- `controls.tsx`: an orbit/fly camera rig. Portal sets `cameraTaken.current = true` and drives the camera itself.

---

## 2. The portal (29-portal/portal.ts, look.ts, portals.tsx)

### Jelly outline
- **6 metaballs**, each on its own loose spring, wandering on a slow loop. They're left behind when the portal accelerates, so swinging it pulls out trailing lobes that slosh back. The middle ball holds the hole open; the outer ones are looser.
- Field: `f = 1/√(Σ r²/d²)`, which for one ball is `d/r`. Divided by the **jelly rim** radius at that angle, it's 1 on the outline, below 1 inside and above 1 outside. This is the distance field every edge style draws along.
- **Rim of 128 masses**, solved as a 1D PDE round the loop:
  `r'' = c²·r_θθ − β·r_θθθθ − k(r − rest) − γ·r' + ν·r'_θθ − inertia`.
  - Tension carries a knock round as a travelling wave; bending stiffness and viscosity smooth the fine ripples.
  - A weak pull to rest and light damping keep it loose; it "never quite stops moving".
  - Constants from the source: `_ = 2π/128`, `L = 7.5/_²`, `Q = 0.0016/_⁴`, `Z = 0.012/_²`.
  - Idle modes k = 3, 5, 7 with amplitudes 0.02, 0.012, 0.006 at rates −0.21, −0.33, 0.55.
- **Splat** on landing: the rim is flung out unevenly. **Poke**: a Gaussian impulse at one angle (`exp(−Δθ²/0.08)`). **Shiver**: mode 7, for a portal that couldn't land.
- The rim is uploaded every frame as one row per portal of a **rim texture**, with the row index as a uniform. So all 8 portals (and their stubs) share **one compiled shader**.
- **Carry:** a critically damped spring (`2√k·damping`) to a point in front of the eye; the trailing side stretches.
- **Fire:** flies to the hit point, slerps to the wall orientation, splats flat and is squeezed to fit the face.
- **Placement:**
  - square to the face;
  - up = world up on walls, the look direction on floors and ceilings;
  - slid wholly onto the face, and dropped to the floor if nearly there;
  - shrunk to fit narrow faces;
  - rejected if it would overlap another portal.
- Pairs: 0↔1, 2↔3… up to 8 portals. Each further pair is hue-shifted (`offsetHSL(0.11·pair)`).

### Seeing through
- Each linked portal in view gets a **render target** drawn from a virtual camera: `M = B · RotY(π) · A⁻¹`, scaled by size ratio.
- **Oblique near plane** (Lengyel), adapted to WebGPU's 0..1 depth range, so the wall the exit sits in doesn't block the view.
- **Recursion two levels deep:**
  - The main camera draws portals in the **veil pass** (over the finished frame, after AO and GI, premultiplied).
  - Views through portals draw with a **STUB_LAYER**, where portals show a view one level deeper (rendered first, from the view's eye carried through again).
  - Past that, only the swirl. A surface never shows the target being drawn into.
- **Budget per tier:** how many views a frame, at what fraction of resolution (about 0.6×), how many portals show a level deeper, and how many portals light the room. Views are drawn **only over the portal's screen rect** (scissor).
- **Depth-aware haze:** the view's depth texture is turned back into distance using the oblique projection's depth row and focal terms. The room's "air" (`amount 0.06, rate 0.014`) is laid over the view, so it's exactly as hazy as the room it shows.
- Views skip bounce light and AO, so the sky fill is raised during them to compensate.
- **Teleport:** crossing the face within the opening. Position goes through the pair transform; velocity and look direction are rotated by it (speed kept). A floor portal can throw you out of a wall.
- **Warm-up:** every portal and stub is drawn once behind the loader. One view per frame cycles through the targets so pipelines are built ahead of time.

### Edges (look.ts): five in one shader, picked by a uniform (no recompiles)

| Style | Description | Colours: a (deep, hot) / b (deep, hot) |
| --- | --- | --- |
| Ember | Burning paper: a white-hot line, a smouldering crust, flames licking upward, a broad warm halo. | `#ff4a0a, #ffd08a` / `#2e52ff, #b0dcff` |
| Plasma | Long flame tongues round the rim, a blazing core, crackling arcs, heat shimmer on the view. | `#0d8cff, #d0f6ff` / `#ff1f8c, #ffd0ec` |
| Pixels | Glowing blocks just outside the line, more scattered further out, flickering on a fast tick. | `#4dff66, #1a99ff` / `#d94dff, #ff4d66` |
| Mercury | A thick lip of liquid chrome with ripples, mirroring the view with a thin-film sheen, bending it just inside. | `#8cbfff, #e6f2ff` / `#ffbf59, #fff0b3` |
| Singularity | A black-hole shadow, a hot accretion ring spiralling in (Doppler-brighter on the approaching side), a black horizon inside. | `#ff7a1a, #fff0d0` / `#3a6bff, #e0ecff` |

- **Shared by all styles:** two bright threads braiding round the outline with beads of light running along them, and a shadowed inner lip, as if the hole had depth.
- Edges scale more slowly than the portal, so a small portal isn't all edge.
- **Premultiplied output**, so an edge can both glow (add light) and smoke (hide). It writes nothing where it draws nothing, so it doesn't overwrite normals and motion buffers.
- **Aim preview:** the carried portal's own living outline is traced as glowing dashes where it would land.
- **Particles (fx.tsx),** per style: rate, outward speed, life, lift or gravity, drag, size, round or square, swirl. Emission scales with `energy²`, with bursts on landing.
  - Ember: slow embers drift up.
  - Plasma: quick hot sparks.
  - Pixels: blocks that hop off and blink out.
  - Mercury: droplets that fall.
  - Singularity: motes spiralling in.
  - Colour fades from hot to deep over each particle's life; up to 2,400 instanced quads.
- The portals **light the room**: a few point lights go to the portals that matter most.

---

## 3. The rooms (world.ts, room.tsx, shapes.ts, grime.ts, plants.ts, pipes.ts, fx.tsx, birds.ts)

- **Four rooms:**
  - **Hall:** tall concrete, low evening sun through four slits, a mezzanine, pilasters, a coffered ceiling.
  - **Gallery:** a white loft with mullioned windows, oak floor and beams, an olive tree.
  - **Night:** a brick atrium, moonlight through a roof slot, granite, arcades, a still pool, two lanterns.
  - **Courtyard:** sandstone, hot sky, a terrace reachable only by portal, a pergola with vine, trees, birds.
- **Collision** is just axis-aligned boxes. Every portal goes on a box face. The ray cast uses slabs, and `openFace` finds the part of a face open to the room.
- **Drawn shapes ≠ collision boxes** (shapes.ts):
  - stone with **worn, chipped arrises**: an edge radius that wanders, with occasional deep bites;
  - brick piers laid course by course at 75 mm to match the scan's joints, each course a few mm off and its corners knocked off;
  - mortar raked back;
  - faces fully covered by other boxes are culled.
- **Materials:**
  - CC0 scans with **world-projected UVs** by face axis.
  - Low-frequency blotches come from a **small tiling noise baked once at load** rather than per-pixel noise: every surface is drawn up to 7× a frame, so per-pixel noise was most of the cost.
  - Every room is merged into one mesh per material.
- **Weathering** (`room.tsx` plus a **ground map baked at load**, grime.ts, 8 cm a texel):
  - **r** = how hemmed in a point is, like an occlusion term; **g** = ground height; **b** = trodden earth round roots; **a** = standing wet.
  - Grime drifts into angles and splashes up the foot of each face, thickest in inside corners.
  - Moss grows in the angles, up the feet of faces and on ledges.
  - Faint corner shadows; water stains run down every face from its top (`aTop` attribute).
  - Rust weeps from pipe joints: a streak down the wall and a stain on the floor.
- **Puddles:**
  - The wet map is a sum of blobs with wavering edges: the deep part is a puddle, the rest a darkened damp rim.
  - In puddles, the floor's normal gives way to the water's (flat, rippled).
  - Rain-drop rings spread and fade.
  - Reflection comes from a **cube captured at load, box-projected onto the room**, so walls and lamps sit where they should.
  - The reflected ray is traced analytically to the room's box: the wall scan, lit by a rough tint and brighter higher up; the sky where it leaves through an opening; every lamp it passes. It's free: no extra render.
  - Specular is clamped at roughness 0.1, since 0.015 let the sun glint overflow half-float and bloom across the whole screen.
- **Plants:**
  - Instanced shapes: a three-lobed ivy leaf over a heart base, cupped with a drooping tip; plain leaves; procedural ferns with the leaflet teeth cut in the shader; grass clumps of two-segment tapered blades with per-blade shade (green, yellowing, dead straw); terracotta pots.
  - Vine stems are one merged tube mesh.
  - Wind sway is driven by "how freely it hangs".
  - Back-lighting through leaves.
  - Fine detail sits on its own layer that **portal views skip**.
- **Pipes:**
  - runs of straight lengths with swept elbows, flanged joints, wall brackets and valve wheels;
  - `aPaint` per vertex picks rusty iron, copper, green, zinc, oxide red or white, so it's one mesh and one material;
  - drip points feed the rust stains.
- **Light shafts:** a raymarch through slanted boxes (each opening's beam), cut by scene depth, with drifting dust noise. Motes are visible only where lit; a few big soft discs float near the lens.
- **Birds:** two flocks, all animated in the vertex shader from time (flap bursts, glides, banking).

---

## 4. Sound (29-portal/sound.ts, shared/engine/sound.ts)

- **Mostly synthesised:**
  - a deep "whoomp" sub drop when a portal is called up;
  - a whoosh falling in pitch as it's thrown, longer the further it goes;
  - a sub drop and splat on landing;
  - a **chord when two link**;
  - a sucking pop when peeled; a rubbery "wub" pitched by size when resized;
  - footsteps on stone: heel, then the ball of the foot, alternating sides, varied; the landing has both feet a beat apart.
- **Everything goes through a big concrete hall's convolution reverb**, built once.
- **Per-portal hum** while open: louder close, plus a rush of air as it moves. The recording starts at a random offset so a pair never hums in phase.
- **Two recordings** (cinematic whoosh when walking through; the open-portal hum) were made with **ElevenLabs** by the owner and are **licensed to his site only**. They are *not* in the repo, and we must not use his files. Our analysis of them:
  - the whoosh is 4 s, 96% of its energy at 20–60 Hz, rising over 0.4 s and gone by 3 s;
  - the hum is a 10 s loop, 84% of its energy at 60–120 Hz, with beating tones at 70–93 Hz and slow pulsing.
  - Our port uses CC0 Freesound stand-ins (below).
- The hum is made seamless: the last 0.6 s is equal-power crossfaded into the start.
- The engine wakes audio on any press (desktop: pointerdown; phones: as a tap ends), builds noises in idle time, and fades everything on visibility change.
- Music on the live site: the owner's own track (`tech-glitch.mp3`, not in the repo). Our port plays our own generative ambience instead.

---

## 5. Every site and source used

### Assets (all CC0 unless stated)
| Site | Used for | Licence |
| --- | --- | --- |
| [Poly Haven](https://polyhaven.com) | Scanned textures for Portal: `dirty_concrete`, `concrete_pavement`, `oak_veneer_05`, `red_brick_03`, `granite_tile`, `coast_sand_rocks_02`, `sand`, `bark_brown_02` (2K + 1K). Elsewhere: rocks, plants, models, HDRIs. | CC0 |
| [ambientCG](https://ambientcg.com) | Moss 003 (`moss_diff_1k`), Marble 012 | CC0 |
| [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets) | Barramundi fish (Day 7) | CC0 |
| [Blender Studio: Human Base Meshes](https://studio.blender.org/projects/human-base-meshes/) | body under the cloth (Day 25) | CC0 |
| [Meshy](https://www.meshy.ai) | AI-generated models (rabbits, leaves, Day 13) | own |
| [Polycam](https://poly.cam) | the owner's own photogrammetry capture (Day 11) | own |
| [StockCake](https://stockcake.com) | a photograph rebuilt into 3D (Day 25) | free to use |
| [Wikimedia Commons](https://commons.wikimedia.org) / [Zenodo](https://zenodo.org) | butterfly wing photos (Day 20) | CC BY-SA / CC BY |
| [ElevenLabs](https://elevenlabs.io) | the two recorded portal SFX | owner only |
| [Google Fonts](https://fonts.google.com) / GitHub | Darker Grotesque, Karla | OFL 1.1 |

### Libraries and tools
three.js (MIT), React Three Fiber (MIT), @react-three/rapier (MIT), Rapier (Apache-2.0), Next.js (MIT), React (MIT), Framer Motion (MIT), MediaPipe Hand Landmarker (Apache-2.0), [meshoptimizer](https://github.com/zeux/meshoptimizer) (MIT), [SPZ](https://github.com/nianticlabs/spz) (MIT), [Ultra Water](https://github.com/Humpalumps/Ultra-Water) (MIT), [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD-3), [MoGe](https://github.com/microsoft/MoGe) (MIT).

### Technique references
- Smooth minimum: [Inigo Quilez](https://iquilez.org/articles/smin/)
- Marching cubes tables: [Paul Bourke](http://paulbourke.net/geometry/polygonise/)
- R2 quasirandom sequence: [Martin Roberts](https://extremelearning.com.au/unreasonable-effectiveness-of-quasirandom-sequences/)
- Hash without Sine, tileable water caustic: Dave Hoskins on [Shadertoy](https://www.shadertoy.com/view/4djSRW)
- Caustics as a mesh: [Evan Wallace, WebGL Water](https://medium.com/@evanwallace/rendering-realtime-caustics-in-webgl-2a99a29a0b2c) (demo: https://madebyevan.com/webgl-water/)
- Refraction: Chris Wyman, *An Approximate Image-Space Approach for Interactive Refraction* (2005)
- Ocean: Tessendorf, *Simulating Ocean Water* (2001); JONSWAP spectrum; Stockham FFT
- Clouds: Schneider and Vos, Horizon Zero Dawn cloudscapes (SIGGRAPH 2015): Perlin–Worley noise, Beer–Lambert, Henyey–Greenstein
- Bump mapping without tangents: Mikkelsen (2010)
- Position Based Dynamics: Müller et al. (2007). Boids: [Craig Reynolds](https://www.red3d.com/cwr/boids/)
- 3D Gaussian Splatting: Kerbl et al. (SIGGRAPH 2023)
- Oblique near-plane clipping: Eric Lengyel
- Random numbers: mulberry32; Lehmer / Park–Miller; `fract(sin(x)·43758.5453)`

### Sources we added (for our version)
- **Poly Haven** (CC0): `cracked_concrete_wall`, `concrete_wall_003`, `large_floor_tiles_02`, `brick_4`, `weathered_brown_planks`, `brown_mud_leaves_01`, `rocky_trail_02`, `rust_coarse_01`; HDRI `kloppenheim_06_puresky`.
- **Freesound** (CC0, filtered by `license:"Creative Commons 0"`):
  - Magic Portal Hum #880775
  - Forcefield Hum 2 #812392
  - Sliding Trailer Woosh #171255
  - Teleport #441225
  - Sub Drop #346316
  - Basic Fire Whoosh #260554
  - Footsteps on Concrete #459964
  - Room tone, big hall #509477
  - Shine Chime #879797

  Search pages are public: `https://freesound.org/search/?q=...&f=license:"Creative Commons 0"`. Previews are at `cdn.freesound.org/previews/.../*-hq.mp3`.
- **Sketchfab**: "Rigged hand" by Elena FF, **CC BY-SA 4.0** (credit required; share-alike). Downloading needs an account token. Not shipped (see 13).
- Reference for water: [Evan Wallace's WebGL Water](https://madebyevan.com/webgl-water/). It uses a heightfield ripple simulation in a float texture, refraction and reflection by ray–box intersection with the pool, and **caustics drawn as a mesh** (one ray per vertex, area ratio from screen-space derivatives).

---

## 6. Lessons to reuse

1. **Realism comes from layering cheap tricks over real scans:** CC0 PBR scans, world-space UVs, baked low-frequency noise to break tiling, procedural grime/moss/stains driven by a baked "hemmed-in" ground map, worn edges on geometry, and the right post stack (GTAO or SSGI, bloom, TRAA, grain, vignette, neutral tone mapping).
2. **One shader, many looks:** pick styles by a uniform, and put per-instance data (the rim) in a texture row, never in constants, to avoid recompiles.
3. **Premultiplied overlay pass** for glowing, see-through effects, drawn after AO and GI so they don't corrupt the normal and motion buffers.
4. **Analytic reflections** (a ray traced to the room box plus a box-projected cube) beat extra renders for puddles.
5. **Warm everything behind the loader:** `compileAsync`, background pipeline builds, a hidden-objects pass, one portal view per warm frame, and an FPS probe that steps quality down unseen.
6. **Sound weight lives in the sub-bass** (20–120 Hz) plus a big convolution reverb. Synthesise most of it; keep recordings for the few hero moments.
7. **Physics can be just boxes** when the world is architectural; make the drawn geometry richer than the collision.
8. **Licences:** MIT code needs the notice kept; CC0 needs nothing (credit anyway); CC BY-SA needs credit and share-alike; ElevenLabs-made SFX on someone's site are theirs: don't reuse.

---

## 7. Method notes: "Metroidvania prompt" (xikhar, gist)

Source: https://gist.githubusercontent.com/xikhar/4ebdb9a8e5d01f2ada942dedaefcf525/raw/e18c7a31c98493ad3a25400ff7026568c75ab176/metroidvania-prompt.md

The prompt asks an AI coding agent for a complete pixel-art metroidvania on raw WebGL, with no libraries. Its value for us is the **method**, not the genre:

1. **Research first:** study the genre's look, mechanics, camera and world design, and the rendering techniques.
2. **A reference and design phase before building:**
   - Design the theme, story, characters, enemies, locations and the whole world first.
   - Generate several reference images for each, select the ones that fit, and **lock them**.
   - Feed the locked references in as inputs to generate the next ones, so the theme stays consistent.
   - One image is the "source of truth".
3. **Animation from reference video:** "generate player animation using video models … then using those frames to code that animation procedurally into the engine's character."
4. **Build your own tools** to make assets match the references (physics, motion, colour, lights), and upgrade the tools when they fall short.
5. **Builder and critic agents:** fan the work out to builder subagents, with *specialist critic agents* that "verify exactness strictly against the references" on style, design, motion and performance.
6. **Repeated build → review rounds:** diagnose after each round, fix in the next, and "revert any changes which make things bad".
7. **A global status markdown file**, plus logs, tracking every change by every agent. Read and write it after each compaction or long round to keep context.
8. **Go back to research** when builders are stuck on bad references or missing information.

### What we can take for Portal Rooms
- **A story bible and a locked reference board.** Write the story (the man, the hall, the lure, the power, the knife) and generate reference stills with ElevenLabs' image models: the hall's light, the hands, the knife, the portal edge, the glow under the skin. Pick and lock a few, show them in the workshop as a "References" section, and generate every later image from the locked ones.
- **Reference video for every gesture.** For each animation (finding the power, the knife pickup and inspect, holding a portal), generate a short first-person reference clip with a video model and extract frames at the beats. The hands and knife workers then key the procedural animation against those frames. The workshop gets a "reference vs ours" side-by-side at each beat.
- **A critic agent after every builder round.** It scores the screenshots and audio renders against the locked references and against measurable checks: beat sync, voice-over-SFX headroom, clipping, near-plane clearance, frame time, console errors. It passes or fails each round, and regressions are reverted.
- **A STATUS.md tracking file**, committed with the project: what was changed, by which agent, why, the open issues and the decisions (for example "Ember only", "Hall only", "Oh is fine"). Every worker reads it first and appends to it last. Keep it somewhere durable (the repo), not the scratchpad.
- **The workshop is our "own tool"**, already in the spirit of the prompt. Keep growing it: per-beat sound boards, a gesture panel, and next a timeline scrubber for sequences.

---

## 8. Carved reliefs for the cistern (Maya and Mexica), for `src/ours/carvings.ts`

The user's references were the Mexica Sun Stone, a Maya bas-relief of kneeling lords, and a sheet of simple Mesoamerican-style stencil motifs. Our four designs are drawn from code (`port/tools/carvings.py`): inspired by the historical sculpture, with nothing traced from a photo or copied from a modern stencil.

### What the carving looks like
- **Sun Stone (Mexica, basalt, c. 1502–1520; Museo Nacional de Antropología).**
  - About 3.6 m across and 98 cm thick.
  - The rings, from the centre out:
    - the face (Tonatiuh or Tlaltecuhtli; its tongue is a flint knife, tecpatl), holding hearts in clawed hands;
    - the four earlier suns in square cartouches on the diagonals (the Ollin "movement" sign);
    - the 20 day signs;
    - a ring of five-dot squares, with eight pointed rays and feathered peaked arches;
    - two fire serpents (xiuhcoatl), tails at the top round a date and heads meeting at the bottom;
    - a dotted rim.
  - It was once painted (Sieck Flandes, 1939).
  - Deep relief: flat raised planes stepped at three or four levels, with near-vertical cut walls.
- **Yaxchilan Lintels 24 and 25 (Maya, limestone, 723–726; British Museum, Am1923,Maud.4 and Maud.5).**
  - The background is deeply recessed and the figures rise from it as soft rounded planes.
  - Detail is incised on the raised surfaces: the huipil's diamond weave, the feathers, beads and ear spools.
  - The text is in glyph blocks set in the field near the figures.
  - Traces of red, and of Maya blue on the background, survive.
  - Each lintel is signed, which suggests specialist carvers.
- **Maya glyph layout.**
  - Square glyph blocks in paired columns, read left to right and top to bottom: A1, B1, A2, B2, and so on.
  - Within a block, a main sign is flanked by smaller affixes (prefix, superfix, postfix), stacked rather than in a line.
  - A bar-and-dot coefficient often stands at the left (a bar is 5, a dot is 1).
  - Signs are swollen, rounded masses with an incised contour just inside their edge.
- **Xicalcoliuhqui (step fret).**
  - Three or more steps joined to a hook or square spiral (Nahuatl "twisted gourd").
  - It runs as a frieze at El Tajín and as stone mosaic at Mitla: small cut tuff stones fitted without mortar, with deep shadowed recesses between equal-width raised strips.
  - Its meanings (water, wind, lightning, serpents, cycles) are disputed.
- **Tools.**
  - Small, thin chert and obsidian flakes for fine relief, which was tested with replica tools (Schär 2014), plus hammerstones.
  - Abrasives for the final smoothing. This explains the soft fillets at the foot of a cut and the rounded arrises.
- **Weathering (Maya limestone and stucco).**
  - The stone is porous, in high humidity and heat.
  - It is colonised mostly by phototrophs (cyanobacteria) and then fungi, lichens and moss, which break the surface and leave dark crusts in the recesses.
  - High points are worn soft and paler; edges chip; surfaces spall in flakes; cracks follow the bedding.

### Line carving (the default, after the user's feedback)
- Incised work is old and everywhere in the region: Maya incised glyphs and graffiti scratched into stucco and stone (Tikal's graffiti, incised jades and bones), and petroglyphs. A line is a V- or U-section groove a centimetre or so wide and a few millimetres deep, its lips worn round, lengths of it worn shallow or broken, with dust and grime packed into it and sometimes traces of paint (red ochre, Maya blue).
- Ours: each design's drawing (the same masks as the relief) is cut as grooves along every form's outline and along its inner lines, about 9-12 mm wide and 3-7 mm deep; no frame, border, raised field or tablet. The face around them is the wall's own scan, so the ashlar and its joints run straight through. Baked: a hand-warp, depth wandering along each line, lengths broken off, whole areas faded, rounded lips, chipped edges, rough groove floors. In the shader: grime and pale dust in the grooves, old red and blue pigment in places, broad patches worn away in world space (so a repeated frieze wears differently along its length).

### What we took for the shaders and bakes
- **Height levels:**
  - field (the wall's face);
  - raised flat planes, with a steep-walled quarter-round bevel;
  - pillowed "Maya" modelling for figures and signs;
  - incised V-lines;
  - an incised contour inside every rounded form.
- **Ageing, baked into the maps:**
  - a hand-warp, so nothing is set out exactly;
  - fillets at the foot of every cut, and rounded tops modulated by a wear noise;
  - chips on the arrises, a few spalls, cracks, pits, and tool peck.
- **Ageing in the shader:**
  - grime and damp in the occluded and concave parts;
  - pale, smoother arrises and high points;
  - green-gold moss in sheltered and upward-facing recesses, in patches (reference 2).
- **Composition:**
  - a disc for a feature wall;
  - a framed register with a glyph column, for a long wall;
  - a fret band for wall tops and ledges;
  - a grid of blocks for big areas, dealt at random per block so it never visibly tiles.

### Sources (every URL), and what is public domain
- Sun Stone:
  - https://en.wikipedia.org/wiki/Aztec_sun_stone
  - https://www.worldhistory.org/Sun_Stone/
  - https://www.floridamuseum.ufl.edu/science/ominous-new-interpretation-of-aztec-sun-stone/
  - https://artsandculture.google.com/story/decoding-the-sun-stone/CwUBgE-UXSRhLw (INAH / Museo Nacional de Antropología)
  - https://smarthistory.org/?p=2022
- Yaxchilan:
  - https://en.wikipedia.org/wiki/Yaxchilan_Lintel_24
  - https://smarthistory.org/maya-the-yaxchilan-lintels
  - https://artsandculture.google.com/asset/yaxchilan-lintel-24/nwGUv6jWUJzDhQ (British Museum)
  - https://www.britishmuseum.org/collection/object/E_Am1923-Maud-3
  - https://peabody.harvard.edu/Yaxchilan
- Maudslay's plates (Biologia Centrali-Americana, Archaeology, 1889–1902, drawn by Annie Hunter):
  - https://biodiversitylibrary.org/bibliography/50141
  - https://library.si.edu/image-gallery/70454
  - https://exhibits.lib.unc.edu/exhibits/show/maya/archaeological/godman-salvin-archaeology
  - **Public domain** (BHL marks the volume public domain).
- Catherwood's *Views of Ancient Monuments* (1844):
  - https://library.si.edu/digital-library/book/viewsancientmon00cath
  - **CC0 at Smithsonian Libraries**.
  - Commercial reproductions (e.g. Bridgeman) carry their own licences: don't use those copies.
- Palenque tablet casts:
  - https://siarchives.si.edu/collections/siris_arc_389443 (**CC0**)
  - Cornell's A. D. White architectural photographs: https://digital.library.cornell.edu/catalog/ss:3873953 (**public domain**).
- Glyph layout:
  - https://en.wikipedia.org/wiki/Maya_script
  - https://www.worldhistory.org/article/655/maya-writing/
  - https://artsandculture.google.com/story/9AVhlqaqtBwwIw
  - https://www.unicode.org/L2/L2017/17110-mayan-layout.pdf
- Step fret and Mitla:
  - https://en.wikipedia.org/wiki/Xicalcoliuhqui
  - https://aztecglyphs.wired-humanities.org/content/xicalcoliuhqui-mdz64r
  - https://exhibits.tulane.edu/exhibit/fretwork-and-friezes/fantastic-friezes/
  - https://lugares.inah.gob.mx/en/node/4350 (INAH, Mitla)
- Serpents, Templo Mayor, Coatlicue:
  - https://en.wikipedia.org/wiki/Serpents_in_Aztec_art
  - https://en.wikipedia.org/wiki/Coatlicue_statue
  - https://templomayor.inah.gob.mx/images/home/tripticos/museo_eng.pdf
- Carving tools:
  - https://www.mesoweb.com/articles/schar/Schar2014.pdf
  - https://www.metmuseum.org/essays/ancient-maya-sculpture
  - https://www.metmuseum.org/en/essays/aztec-stone-sculpture (the Met was not reachable from this session; cited from search only)
- Biodeterioration:
  - https://heritagesciencejournal.springeropen.com/articles/10.1186/2050-7445-1-32
  - https://www.frontiersin.org/articles/10.3389/fmicb.2016.00201/full
  - https://pmc.ncbi.nlm.nih.gov/articles/PMC7680763
- The artefacts themselves are pre-Columbian (no copyright). Modern photographs and museum images are not ours to ship: we used none, only drew from what we learned.

---

# Part two: Portal Rooms, our game

## 9. What the game is now

A first-person, hyper-real browser game about a man who finds he can open portals, built on the Day 29 code (MIT). It is developed by a lead agent and worker agents in a working copy and released into the site's repository (§12; SKILL.md has the exact steps). Early on, the game and workshop were developed as private claude.ai artifacts; artifacts are now used only for drafts and prototypes the user asks to see.

- **Game:** https://kvendrik.com/portals/ (entry `src/main.tsx`, build `port/out/`). `#hall` plays the original Hall room, `#stairhall` the parked next-level greybox.
- **Workshop:** https://kvendrik.com/portals/workshop/ (entry `src/workshop.tsx`, build `port/ws/`): the game itself from the start with a tuning sidebar (frame meter and recorder, sound mixer, music, body feel, story jumps, gestures, A/B choices, "Copy settings").
- **Animations:** https://kvendrik.com/portals/workshop/animations/ (`src/timeline/`, build `port/ws/animations/`): the game's animations as layers on a timeline, played frame by frame in the real game (`TIMELINE.md`).
- **Models:** https://kvendrik.com/portals/workshop/models/ (`src/models/` + `src/ours/modelViewer.tsx`, build `port/ws/models/`): any model alone in a grey studio, `#model=<id>` links.
- **Levels:** https://kvendrik.com/portals/workshop/levels/ (`src/levels/` + `src/ours/level.ts`, build `port/ws/levels/`): the level files (`levels/<id>.level.json`, bundled by the game) edited in the game's own renderer; Copy level, Export/Import/Paste (`LEVELS.md`).
- Every workshop page has the same header nav: Workshop · Animations · Models · Levels (`src/ours/wsNav.tsx`). `/portals/workshop/timeline/` and `/portals/workshop/proto/anim/` redirect to Animations. How the owner's "Copy settings", "Copy edits", model links and levels reach the game, and how to send them something back: SKILL.md, "Working with the owner through the workshop pages".
- **Moodboard** (`envideas/`, ideas for realism; warm look only) and the **Stair Hall greybox** (parked) are private drafts.

### The first level, beat by beat (the cistern)
1. **Loader** (black from the first paint, a thin bar, one small label). The cistern's scans and props are waited for, textures uploaded a few at a time (`ours/upload.ts`), shaders compiled with `compileAsync`, then the camera turns all the way round behind the black (16 frames: 8 directions level, 8 looking up) so every pipeline and texture is built before play. Then the bar fades and **"Click to play"** fades in (white; "Click to" at 28%, "play" at 95%). The canvas stays hidden until the loader is ready, so nothing flashes white.
2. **Opening** (`src/ours/intro.ts`, first visit only; every number in the `INTRO` table, read each frame, tuned on the Animations page's "Opening" clip): the click lifts the black; letterbox bars are already there; controls locked; the render resolution is held still (§11 perf). He stands 0.62 m from the sealed entry doorway, his back to it, eyes low (yaw +0.22, pitch -0.26), still while the black lifts (to 2.0 s); looks up and left toward the light from the roof (4.9 s) and says softly *"What is this place?"* (5.5 s); across the high wall (7.4 s), the gallery with the door (9.6 s); settles on the lure (12.0 s); the bars slide away (12.2 s); the controls are his (12.9 s); after a long breath, *"…and what's that?"* (2.4 s later, 15.3 s). (5 Dec: the walk-in of 4–5 Dec, 16877f7 and its polish, was removed at the owner's word, "even what we had before we introduced the walking was better"; this is the 3 Dec opening, 23b8b40, frame for frame.) The look is a keyed yaw/pitch curve (`ours/curve.ts`, Catmull-Rom × 0.8 with rest keys, per-key eases and tangents), the last key worked out each frame from the lure's position, plus a faint breathing sway that eases down as he settles.
3. **The lure:** a small two-coloured portal (orange and blue turning, `twin`), 75% of normal size, flat on the floor in the oculus light (`CISTERN.lure`), its own light soft (not a white disc). Walking toward it slows you from 9 m; at about 3.5 m it vanishes and its sparks drift 0.6–1.8 m toward you (`src/ours/swarm.tsx`: 90 sparks, a gentle drift, not a swirl). **"Finding the power"** plays: the hands' gesture, grunts, a burst, *"Ugh… ugh… what was that?"*; sound A "Light" (synth only, the default the user liked) or B "Fire" (with recorded layers). The hands' glow stays warm here until the burst.
4. **Tutorial hints** (bottom centre, one at a time, a square 22×22 key cap), following the portals' real state: none out "Press Q", one in hand "Click a wall to place it", one down "Press Q again", both down "Step through". The first time you **hold** a portal, about 2 s in: *"Oh… oh"* under his breath with the marvel gesture. The portal's hum is **not** ducked under it (the user: "sounds unrealistic"); the line is shaped to sit over it (§11 voice).
5. **The room:** a dry Maya cistern, 22 × 19.6 m with the roof at 10.5 m (the user asked for twice the size, then "1.5x would have been enough": every round-4 coordinate is scaled by `K = 0.875` in world.ts); the gallery deck at 4.4 m on piers. The exit door is up on the gallery, right of centre on the north wall, reachable only with portals; a fallen block on the left looks almost climbable but is 0.53 m too high. Every large wall, floor and ceiling takes portals. A side chamber off the east wall (octagonal, 9.8 m across, corbel vault to 7.6 m, water, a plain block altar in a shaft of light) deliberately looks unlike the main room. The entry slab behind the start reads as wall while shut and takes a portal.
6. **The loop:** the exit door shows this same room as seen from the bottom (entry) doorway, through an **edgeless portal pair** (§11). Walk through and you come in at the bottom doorway, powers intact. Until the slab starts you can turn and walk back out through it, and through the top door again; the slab waits 3.0 s, counted from your last arrival and only once you stand clear, then closes over 3.8 s, easing heavily into its last 12% (a grind, a thud, a small shake, dust off the lintel). Once it moves the doorway no longer takes you. Turn round and the doorway is just wall: *"Huh. That's weird."* under his breath. Your portals are closed; the room plays again.

### User decisions to keep (they were asked for explicitly)
The full list, in the user's words and in order, with every reversal: `DECISIONS.md`. The short version:
- **Look:** warm (golden sun, ochre and cream stone). Never push the grade cooler. Realism comes from detail: plants that respond to light/water/wind, edge wear, stains, debris, contact shadows. No sparkle: dust only inside sun shafts, almost no wind.
- **Doorways and light:** crossing a doorway must feel like walking into another room: no flicker, no seams or gaps leaking light, no black frames, no light that jumps at a threshold or ends in a straight line.
- **Hands:** the built-in **procedural hands** (`src/ours/hands.js`), not the scanned rig. Poses as of game-v11. Never ship hand experiments without being asked.
- **UI:** none beyond the loader, the hints, a tiny bottom-right "credits" link (10px, white at 50%). Tuning lives in the workshop, not the game. Phones get a postcard screen, not the game.
- **Controls:** click captures the mouse (pointer lock); WASD; Shift runs; Space jumps; Control crouches; Q calls up a portal (a tap); **hold Q** (0.38 s) takes back the portals you've placed; click throws; right click drops; the wheel sizes the portal in hand (a readout under the view while it changes); C clears. The portal answers the key at once; the hand lines up with it, it doesn't make the game wait.
- **Portals:** one orange, one blue (Ember edge). Portal effects at about -4 dB, hum about -2.5 dB from the original.
- **Sound:** low, cinematic, never cartoonish; heavy boots on dusty stone; quiet generative ambience; voice soft and under the breath, but audible; nothing ducked in a way you would notice. The user tunes levels in the workshop's mixer (18 groups, 0–200%, "Copy settings").
- **Voice:** ElevenLabs, "James – Deep, Raspy and Grim" (`jtE6dbPUTt2kchN89Uej`), model `eleven_v4`, audio tags like `[softly, in wonder, to himself]`.
- **Animations:** tuned by the user on the Animations page; the page is to grow into an editing suite for every animation in the game ("don't close any doors"), so every clip is a declaration on shared parts (TIMELINE.md).

## 10. Source map (port/src)

| File | What it owns |
| --- | --- |
| `main.tsx` | Canvas + WebGPU→WebGL renderer, providers, **Warmup** (asset wait, gradual texture upload, compileAsync, background pipelines, the look-round spin), the perf meter and safety net hookup, the loader bar and "Click to play", ambience music + duck, the tutorial hints (`follow`: the hint follows the portals' state). |
| `29-portal/index.tsx` | The game: player state (feet, vel, yaw, pitch), input (pointer lock, keys, Q tap/hold from key timestamps, the wheel's sizing and `showSize`), movement and collision, the story (`story.phase` seek → power → free), lure placement and vanish, portal summon/fire/close/`dismiss()` (the timings from `CAST_TIMING`, through `WAITS` and `after()`), crossing (`through`, the door's two-way passing), the opening's input lock, body-feel hooks (`Port (body)`), CisternEars, per-frame camera. Exposes `__portalState`. |
| `29-portal/portal.ts` | Portal state (`Portal`: pos, quat, normal, size, state off/carried/flying/locked/closing, `twin`, `seamless`), the jelly rim and its metaballs (`stepBlobs`, `kickBlobs`, `STRAY`), `landing()` (fit to a face, `Box.refuse`, `Box.floorAt`, overlap check skipping `seamless`), `through()` transforms. |
| `29-portal/portals.tsx` | Drawing portals and their views: budget per tier, view order by weight, oblique clipping (two forms, §11), recursion and the stub layer (`STUB_LAYER` 13), lights per view and `relatch`, the door pair's own targets (`DOOR_RES`), `DOOR_FILL`, the slab hidden and the entry's daylight shown only in the door's view, `seamless` and `twin` uniforms. |
| `29-portal/look.ts` | The one portal shader (TSL): edges, `twin` two-colour, `seamless` (plain view, no rim), `depthToNdc` (the backend's depth convention), the view's 3 cm margin and a doorway's 2 mm slack. |
| `29-portal/world.ts` | Rooms as data: boxes (collision + portal faces), openings, lights, plants, start; the cistern built from `levels/cistern.level.json` (`roomFromLevel`; `cisternFromCode()` frozen as the reference). `CISTERN` (lure, exit, entry, gallery, block, side, pool…; `K = 0.875`), `CISTERN_ROOM`, `STAIRHALL_ROOM`, the entry skirting. |
| `29-portal/room.tsx` | Builds the meshes and materials from the data (scans, world UVs, weathering, ceilings as slabs, chamber materials), puddles, the cistern props hookup. |
| `29-portal/cistern.ts` / `sideChamber.ts` / `stairhall.ts` | Level-specific geometry, textures (`cisternTextures`, `cisternLoaded`), props (`cisternProps`, aged jars), shadow-only blockers, the entry slab (`setEntryDoor`, `slabMaterial`) and its daylight (`ENTRY_DOOR`, `entryGlow`). |
| `29-portal/shapes.ts`, `grime.ts`, `plants.ts`, `pipes.ts`, `birds.ts`, `fx.tsx` | Worn stone geometry (worn arrises only where both faces are seen); the baked ground map for grime and moss; instanced plants; pipes; birds; sparks, motes and sun shafts. |
| `29-portal/envprops.ts` | Environment prototypes: Sketchfab plants, moss, rocks and sticks placed by light and water (behind flags). |
| `29-portal/sound.ts` | Portal synth voices, footsteps, wading, the hum, reverb (`reverbRoom`), `stoneDoor`. |
| `29-portal/touch.tsx` | Touch controls (thumb stick, buttons); `touchActions` is also how the Animations page triggers the game's actions. |
| `shared/engine/*` | The Codevember engine: sound engine (`sound.custom/play/tone/hiss/sample`), Post stack, quality tiers, walk, settings. |
| `ours/intro.ts` | The opening (`INTRO`, `introPath`, `introLook`, `introSway`, `beginIntro`, `stepIntro`, `skipIntro`, `locked`). |
| `ours/curve.ts` | `evalCurve()`: keyed curves with eases and tangents; the game and the Animations page use the same function. |
| `ours/doorLoop.ts` | The door pair (portals 2/3, `DOOR_PAIR`), the slab (`SLAB`), arrival, going back (`canGoBack`), "Huh. That's weird." |
| `ours/doorAir.ts` | The sun's shafts drawn in the door's view, so the overlay doesn't fade out and in as you cross. |
| `ours/hands.js` / `handsRig.tsx` | Procedural first-person hands and arms: gestures (summon, place, peel, dismiss, shut, jump, land, marvel, discover, knife pickup/inspect/stow), **`CAST_TIMING`**, camera offsets, the glow following the held portal's colour; the React rig, moments (`playDiscover`, `playMarvel`, `firstHold`), knife loading. |
| `ours/moments.ts` | Voice lines (`voiceLine`, `VOICE`), sample playback, the discover and knife sound designs, `duck`, `momentsBusy`. |
| `ours/swarm.tsx` | The power's spark drift and its two sound designs. |
| `ours/bodyFeel.ts` / `bodySound.ts` | Head bob, landing spring, crouch, exertion and breathing. |
| `ours/perf.ts` / `perfMeter.tsx` / `perfMeter.css` | The frame meter, the resolution safety net (`quality`, `STEPS`), the `?fps` readout and the workshop's Record/Download/Copy summary. |
| `ours/upload.ts` | Textures uploaded a few at a time behind the loader. |
| `ours/mix.ts` / `music.ts` / `audio.js` | The mixer (one GainNode per group, saved in localStorage); the one shared music instance; the generative pieces ("hall", "cistern", "shrine"). |
| `ours/cisternSound.ts`, `wading.ts`, `wakes.ts`, `cisternMoss.ts` | Placed HRTF drips, wading sounds, water wake rings, the cistern's moss models. |
| `ours/carvings.ts` / `carvingsBench.tsx` | Line-carved and relief Maya/Mexica panels (baked masks from `port/tools/carvings.py`). |
| `ours/gltfLoad.ts` | `loadGltfJson(url)`: our only way to load models (see 12). |
| `ours/knife.js` / `knifeStyle.ts` | The ceremonial knife's look and lighting. |
| `ours/tuner.tsx` / `tuner.css` / `dial.tsx` / `wsSection.tsx` / `slot.ts` | The workshop's sidebar (DialKit controls, sections, search, Copy settings); a slot in the game's canvas another page can fill. |
| `ours/wsNav.tsx` | The workshop pages' header nav. |
| `ours/modelViewer.tsx`, `models/index.tsx` | The model viewer (`MODELS` list) and its page. |
| `timeline/*` | The Animations page: `clock.ts`, `engine.ts`, `gameState.ts`, `clip.ts`, `targets.ts`, `layers/`, `fields.tsx`, `map.tsx`, `timeline.tsx`, `ui.tsx`, `app.tsx`, `clips/` (cast, close, closeOpen, intro, knife, common, index). See TIMELINE.md. |
| `ours/level.ts`, `levels/*` | The level file format (`roomFromLevel`, the one writer `levelText`) and the Levels page (`index.tsx`, `store.ts`, `view.tsx`, `plan.tsx`, `ui.tsx`). See LEVELS.md. |
| `workshop.tsx`, `levelTest.tsx`, `knifelab*.ts` | The workshop's entry; a level test page; knife experiments. |

**Portal slots:** `MAX_PORTALS 8`, partner `i^1`. 0/1 are the player's (0 is also the lure before the power), 2/3 the door loop's seamless pair (`DOOR_PAIR`).
**useFrame priorities:** game 0, hands 0.5 (Warmup's spin also 0.5), swarm 0.6, slab hidden 0.89, portal views 0.9, slab shown 0.95, post 1, Warmup's bookkeeping 2.

## 11. Techniques we added (and why)

### The door and seamless doorways
- **An edgeless portal pair as a doorway** (`seamless`): portals placed 0.6 m beyond each threshold, facing in, sized as the smallest oval covering the opening (`sqrt(((w/2/HALF.x)²+(h/2/HALF.y)²)/0.55)`), no rim, light, hum or sparks. `landing()` must ignore seamless portals or they block every wall portal within ~4.4 m. The pair has its own render targets (`doorTargets`, sharper than other views: `DOOR_RES`), drawn every frame outside the weighted budget; the view is a still, hard-edged rectangle a little larger than the doorway; with no view it falls back to near-black (0.012); within 0.22 m of the threshold it fills the screen (near mode), but never for a slabbed door.
- **What the door's view leaves out:** your portals, their rims and light, the lure. The entry slab is hidden only in the door's view (useFrame 0.89 → 0.95), so the top door always shows the room; through your own portals it is wall.
- **Two ways until the slab moves** (`doorLoop.ts canGoBack`, index.tsx passing and crossing, the near quad in portals.tsx): the bottom doorway takes you back out while the slab waits; the 3 s counts from your last arrival and only once you stand clear; once it moves, the doorway no longer takes you, so a crossing can't strand you. Off-centre crossing: the body may enter the doorway only within its width less the body's radius, and the crossing clamps the sideways offset.
- **The slab** (`cistern.ts slabMaterial`): its own stone on its own UVs (one block with a tooled margin, worn darker arrises, damp at the foot), set 3 cm back so a reveal shows; it eases into its last 12%. A wall-projected texture made it read as "something moving with the wall texture masked on it".
- **The WebGL depth convention:** the WebGL backend stores depth as (z/w+1)/2; code that reads it as z/w (the air and the door view's shafts) went wrong with the eye on the bent near plane and drew the far doorway black. `depthToNdc` (look.ts) converts it on WebGL; WebGPU stores z/w.
- **Oblique clipping, two forms:** on WebGL the 0-to-1 form cut halfway between eye and portal, so from across the room the door's view drew the entry's unlit sill and stair in front of the room (a flat dark hole). Beyond 0.6 m from the portal the −1-to-1 form is used, nearer the old one (the −1-to-1 form alone faulted for one frame 0.14 m before the plane).
- **A view's margin:** a portal's view is drawn over anything up to 3 cm in front of it (a portal lies on a wall). At a grazing look that took the last 3 cm of a doorway's jambs and floor: a stripe up the jamb, a line across the floor. A doorway's own slack is 2 mm.
- **Lights per view:** three latches a light's colour × intensity once per animation frame, so a view's own fill or zeroed lights held for the main render whenever a view drew first. `relatch` (portals.tsx) sets them again round each view.
- **Matching light across the crossing** (the door's own view; since 6 Dec only with `__doorCopies.on = false`, see "The door crossing" below):
  - The views have no bounce light or AO, so the sky fill is raised in them (`VIEW_FILL` 1.8). For the door, only where the frame has bounce light to stand in for (WebGPU on High); elsewhere `DOOR_FILL.flat` is 1, or the room through the door was brighter than the room you step into. `window.__doorFill` tunes it live.
  - The door's view gets the sun's shafts (`ours/doorAir.ts`), so the overlay doesn't fade out as you approach and back in once through.
  - The entry's daylight (`ENTRY_DOOR`, cistern.ts): the top door's daylight lit its own reveal, and through the door you see the entry's last 0.6 m, so the entry has daylight too wherever it is seen open (in the door's view; once the slab opens, fading as it shuts), parked out of reach while shut. Strength 19, matched at the seam where the two passages meet; ×1.12 in the room, because the view lit the floor in front of it about 7% brighter (why is not pinned down). The floor seen through the door at the top still reads darker than at your feet (147 vs 183): raising 19 toward 26 would close it but brighten the entry (an open choice for the user).
- **Thresholds:** grime and moss come from the ground map; ground outside the walls read off the map as high ground, so the floor out through a doorway was hemmed in and the moss stopped dead at the wall ("incredibly sudden"). Ground outside the walls now reads the map's edge (grime.ts), and the floor under both doorways is the deck's stone.
- **Seams and light leaks:** worn arrises only where both faces are seen and never against a neighbour that covers the edge (shapes.ts); boxes lapped into the walls they meet; coplanar faces recessed 2 cm (z-fighting); shadow-only stone drawn only into the sun's shadow map where stone already shades (`shadowBlockers()`); `test/seams.ts` finds light through cracks from the geometry without a browser. Check flicker by counting blobs that change between still frames.
- **Known open (QA 17), now gone with the door copies (below):** the door's view was drawn one level deep, so inside it the top door (seen again across the room) had no view of its own and showed its unlit back: on the crossing frame that far doorway popped from dark to lit. The copies draw the next room and the one after it, and the chain ends in a dark card that looks the same on both sides of the jump.

### The door crossing: the room beyond drawn into the frame (door copies, 6 Dec, owner: "Do C")
- **Why the light jumped.** The High frame is `beauty × SSGI occlusion + diffuse × SSGI bounce` (Medium: GTAO). The door's view was drawn on its own into a texture and laid over the frame after that, in the veil pass, so the room through the door never got occlusion or bounce light. Walking through, walls and ceiling dropped to 60–74% of their brightness from one frame to the next. No fill value could fix it: the difference is per pixel (corners, under the gallery), not one number. The `VIEW_FILL` / `DOOR_FILL` tuning was guessing at it.
- **What replaced it** (`src/ours/doorCopies.ts`, Post's `scenePassHook`):
  - **Pass order.** Straight after the scene pass and before anything reads its buffers, the scene is drawn again into the same target (colour, depth and normals/MRT). The eye is carried through the doorway (`eye × M^k`; M = `through(top, bottom)` is a pure translation), and each copy is depth-tested against the room you stand in and scissored to the doorway's rectangle on screen. That makes it exactly a copy of the room set one door-pair on, with the same materials, lights, shadow map and sky: there is no second room, light set or shadow map to keep in step.
  - **Post runs over both.** Occlusion, bounce light, air, depth of field, bloom and grade then run over both rooms alike, so the frame after the jump is the same drawing the frame before showed beyond the door.
  - **Levels.** Forward through the top door are copies 1 and 2; back out through the open entry are copies −1 and −2. A copy is drawn only while its doorway is on screen, inside its parent's rectangle.
  - **Chain end.** A dark card shuts the last doorway. It fades by the doorway's distance from the eye (clear under 30 m, dark past 40 m), and distances are kept by the jump, so the far doorway looks the same either side.
- **Drawn as the room you arrive in:** the slab open (hidden), the entry's daylight on (`ENTRY_DOOR.glow × room`), none of your portals or their light, no hands.
- **What is beyond the doorway planes.** The sill, stair, cheek walls, ground, trees and backdrop outside both doorways would stand inside a copy. Each mesh is split once:
  - triangles by their middle (shared vertex buffers, a new index);
  - plants.ts's instanced batches by `iPos`.
  The outside parts are taken off the eye's layers only for the frame itself (useFrame 0.97 to 2). They stay on the shadow-only layer, so the sun's shadow map is unchanged and the views through your own portals still see them. They were never seen while the doorways were portals, because the portals covered them.
- **The sun's shafts and the dust.** The overlay is not part of the scene pass, so fx.tsx keeps a shaft mesh for each copy level (`copyShafts`: the room's own shafts, worked out from the eye moved back by the copy's offset). The dust (`Motes`) hangs in a 9 m lattice fixed in the world. Its anchor moves by the jump at each crossing (`copyMotes.anchor`), so the dust around you is the same dust the frame after, and dust in a copy is lit by that copy's beams.
- **The door's old view.** It is not drawn while the copies are on. `__doorCopies.on = false` in the console brings it back (A/B).
- **Pitfalls hit on the way:**
  - **Frame id.** three takes a light's colour × intensity once a frame, keyed on `nodeFrame.frameId`. Bumping it inside a pass (as `relatch` does round the portal views) made the veil pass's overlays, which read this pass's depth, run the scene pass again, recursively, until the stack overflowed. The copies get a frame id of their own (negative), and the frame's id is put back afterwards.
  - **Scene background.** A colour `scene.background` force-clears every render of the scene, whatever `autoClear` says, so it is nulled for the copy renders.
  - **Door planes.** The planes must wait for the pair to be placed, or a default portal pose hides half the room.
- **Measured** (fixed 1/60 s clock, 936 × 450, the owner's 2.08:1, centred and 0.75 m off-centre turned 0.4 rad, both ways; worst cell of an 8 × 5 luma grid, before vs after the jump, against two shots of the same frame):

  | Build | Worst cell, before vs after | Noise |
  | --- | --- | --- |
  | Forced-High | 0.28–0.80 | 0.19–0.55 |
  | Medium | 0.31–1.09 | 0.11–0.85 |
  | Normal WebGL (Low) | 0.21–0.57 | 0.11–0.46 |

  The shipped build at the same poses (forced High): worst cell 17.7–25.0 (noise 0.15–4.3), the whole frame 62 → 55 going forward and 78 → 66 going back. Sheets: `status/door-copy-{shipped-high,high,medium,low}.png`; the slab and both ways, `status/door-copy-twoway.png`; shipped vs copies with the door out of view, `status/door-copy-ab.png`.

### The linked crossing: from one level into the next (Studio M6, 6 Dec)
- **The owner:** levels join in a chain first (a hub later), one to three rooms a file; with no link, the cistern's door loop and door copies exactly as before. LEVELS.md "Links between levels" has the format, the graph and the checks.
- **One level at a time.** The game has one level slot (`levelSlot.ts putLevel`: `fillRoom`, the spots, the door loop), so a link swaps the level rather than holding two. Source's `info_landmark` is the model: the player keeps their place, look and speed relative to the doorway. The map is the door loop's own (`through()` between virtual portals 0.6 m out of each doorway), so a level-to-level crossing lands exactly as a loop crossing would (`test/links.ts`: worst error 9e-16 m).
- **What you see** (`src/ours/linkCrossing.ts`):
  - **The doorway.** The door copies draw only the level in the slot, so a linked doorway is shut by their dark card (alpha 1) and draws no view of its own. Drawing the next level in the copies would need two levels' meshes, lights and shadow maps resident at once; that is the work left.
  - **Within 10 m** the next level's boxes are built (0.4 ms here; the file is bundled).
  - **The dark.** Over the last metre (0.6 m inside the threshold to 0.56 m out) a DOM veil (#040302) comes over the view.
  - **The swap** happens on the crossing plane: the level goes into the slot and the Scene remounts by key (`index.tsx SceneSlot`). Two frames are held (`scenePhase` "hold"), then `compileAsync` runs (capped at 6 s) and the veil lifts over 0.6 s. Keys and speed come back only as it lifts.
  - **The way back.** The slab behind you waits, as in the door loop; until it moves, the doorway you came in by leads back.
- **Measured** (`?links=test`, fixed 1/60 s, 800 × 450, normal build; worst 8 × 5 luma cell, frame to frame; sheet `status/links-crossing.png`):
  - **On the swap frame:** 0.01–0.02 going in (both frames fully veiled, mean luma 3.1). Through the room, the dark lifts in 37–40 frames: 3.1 → 74 (vestibule-test), → 62 (the cistern's entry).
  - **Back out through the entry it came in by:** 6.7. You stand inside the veil's range when you arrive, so it is not armed for the way back and comes on in one frame; you are looking into the dark card then (mean 7.8 → 3.1).
  - **The shader warm-up** reads 0 ms here: the fixed clock stands still. Measure it on WebGPU.
- **With no link** (the shipped address) nothing in `linkCrossing.ts` runs: `LINKS.enabled` is false unless a link the address allows exists. Measured after the change, on the normal build: through the top door the worst cell is 0.36, against noise of 0.27, inside the door copies' 0.21–0.57. `tools/twoway.js` crosses on the same frames as the door copies' run (24, 9, 8), and the slab shuts and holds the same. Its worst cell from the frame before each crossing to the frame after is 3.08, 2.82 and 2.15, against 2.63, 2.86 and 2.03 for the door copies. Those are one frame of walking.

### Hands, cast and close timing, the portal's blobs
- **`CAST_TIMING`** (hands.js, re-exported through handsRig, read by index.tsx at each press): seconds from the key or click. Summon: the portal starts `summonWait` 0.06 after Q so the hand moves first, full as the fingers spread (`summonSpread` 0.11), clawed on at 0.45, the sound's swell peaking with it (0.24). Place: the portal leaves the hand at `placePeak` 0.22 as the arm thrusts. Close (Q while holding): the portal shrinks from the first frame and is gone at `closeDur` 0.22, the fist shut at 0.17, so the press answers at once ("it was a bit more responsive before"). The Animations page may also set `dismissWait`, `closeWait`, `closeSoundWait`, `closeSwell`, `summonHandWait`, `summonSoundWait`, `summonOpen`, and for portals already on a wall `dismissPlacedWait`, `dismissPlacedAction`, `closePlacedWait`, `closePlacedDur`, `closePlacedSoundWait`, `closePlacedSwell`; unset in the game, so each falls back to the held close's timing, except `closePlacedWait` and `closePlacedSoundWait`, which the owner set to 0.05 s (QA pass 3 suggests 0.10–0.12 s for the hand to read as the cause; theirs to change).
- **Q tap or hold** is decided from the key's own timestamps (down to up), not a timer: a 380 ms `setTimeout` raced the queued keyup after a stall and turned a tap into a take-back.
- **The glow** follows the held portal's colour (blue holds no longer show orange sparks), but stays warm in the power sequence until the burst. Dark purple patches on the fist were blue glow in shadow.
- **Skin:** a planar skin-weight split at each finger joint (hands.js `procAttributes`), or the knuckles read as loose skin.
- **The rim's metaballs** (portal.ts `stepBlobs`): each blob is kept within reach of the one it hangs from, so a lobe stretches but never floats off as a separate ring; a shrink after a grow no longer pinches into a "snowman" (the rim's inward wobble had landed during the shrink); the size readout fades in ~0.1 s as the portal leaves the hand.

### The opening, the perf safety net, loading
- **The opening's table:** `INTRO` (intro.ts) holds every number (where he stands, from the wall; the look keys; settle, bars off, length; each line's time and gain) and is read every frame, so the Animations page's "Opening" clip can retime anything and the default plays frame-identically. The lines have absolute times from the click.
- **Perf safety net** (`ours/perf.ts`): if the frame rate stays under 60 for 3 s, the drawing buffer's resolution steps down (`STEPS` 1, 0.9, 0.8, 0.7 of the pixel budget's ceiling, about 2.2 MP), tries the step above after a good spell, and backs off longer if that fails; only after that does the old quality-tier change happen. A step is applied with `flushSync` at the start of the next frame (set after a render, it resized and cleared the canvas between frames: a black frame). The resolution is held from the click until the controls are the player's (`quality.hold`), so the opening is never cut into. `?noadapt` turns the net off, `?noperf` every perf change.
- **Perf findings:** the views are the cost: each portal or door view is a full extra render, so two open portals plus the door view is five renders a frame (whether to skip or shrink the door view then is the user's open "rec 3"). Done: the velocity MRT dropped where nothing read it (7–13% GPU), the door's textures 2 → 0 uploads, the reverb built off the click (86.7 → 19.6 ms), the hands' per-frame uploads 29.9 → 1.1 KB, less per-frame allocation.
- **Memory budget** (after the workshop crashed a laptop browser): one room built at a time, a pixel cap, 1K normal and roughness maps, textures uploaded gradually.
- **Warm-up that really warms:** wait for level assets (`cisternLoaded.textures >= 6 && models`, 20 s cap), upload gradually, `compileAsync` with hidden objects shown, background pipeline builds, one portal view per warm frame, a 16-frame look-round, then smooth frames. A first-play freeze means something still compiles or uploads on first draw.
- **No white flash:** the page is black from the first paint (a `color-scheme` meta, `#root` hidden until the loader is ready); the cistern's puddles keep a twentieth of the lights' highlight, so the entry lamp's glint in a puddle ahead doesn't flash.

### Look, sound and the rest
- **Two-colour lure** (`twin`): `half = smoothstep(-0.3, 0.3, sin(θ + t·0.6))` blends the pair's colours round the rim; its light pulses between the two.
- **Motes only in shafts:** in the cistern, dust exists only where the sun shafts are, a sixth of the motes at about a third of the brightness, soft 4 px blobs, only inside a beam above where it lands; no lens discs, no glints; wind 0.03 (swaying leaves read as sparkle). The shafts' maths is clamped (a near-zero divisor made a black NaN line along rays seen along the sun).
- **Floors and walls by the user's notes:** the leaf gobo cuts only the sun, not the stone's colour; moss-free sun patches are lobed, not boxes; the altar room is bare dark ashlar with offset courses, streaks from the ledges and rising damp (no tiled plaster "continents"); the fallen roof stones drawn in the cistern's limestone (no pink granite).
- **Aged props in TSL** (`aged` in cistern.ts): matt greyed glaze, per-object tint, grime in dents, dust on up-faces, cracks, salts and lichen low, damp foot, jagged broken rims.
- **Line carvings** cut into the wall scan (no frame), grime in the grooves, worn in world space.
- **Wading:** speed and stride changes in water, plunge, ripple wakes (`uniformArray` of 12 vec4) and stirring sound.
- **Placed sound:** HRTF panners with the listener on the camera; drips only under the roof holes; per-room convolution reverb (cistern ~4.6 s, dark). The cistern's bed is wind and far birds only (a leftover water stream was removed).
- **Voice lines:** `voiceLine(url, onStart, {gain, wet, duckFor, presence})`; the music ducks to 40% under a line; breaths wait (`momentsBusy`). The first-hold "Oh… oh" sits over the portal's hum with `presence: 6` (high-pass 150 Hz, +6 dB wide peak at 3 kHz, where the low-passed hum is all but silent) and gain 1.35, instead of ducking the hum.
- **Body feel:** bob driven by the real footfalls (vertical at step rate, lateral at half), landing spring by fall speed, Control crouch (eye 1.62 → 1.04 m), breathing locked to the stride when running with exertion rising over 10–30 s. Held keys are let go on pointer-lock change, blur and a hidden tab (Esc then click no longer leaves you running). Details and sources: `port/CHARACTER-FEEL.md`.
- **Knife sequence** (workshop): crouch, brace the left hand on the floor, pick up, inspect, pocket. Rules from the user: the left hand never enters the floor; carry it **palm toward you**; turn it at the wrist to see the other face; putting away just lowers the arm. Details: `port/KNIFE-NOTES.md`.
- **The Animations page** (`src/timeline/`, TIMELINE.md): a virtual clock (`clock.ts`: `performance.now`, `requestAnimationFrame`, timers and `Math.random` frozen and stepped), savers for every part of the game's state, checkpoints every 12 frames, so any frame can be shown exactly; clips declared as layers bound to the game's tables (`CAST_TIMING`, `INTRO`, hands.js `ACTIONS`).

## 12. Hosting

**Public (kvendrik.com/portals, GitHub Pages from the repository's `main`):** one static folder, `public/portals/`. `index.html` + `app.js` (the game), `workshop/` (`<base href="../">` so it shares the assets) with `workshop/animations/`, `workshop/models/` and `workshop/levels/` (`<base href="../../">`), the redirect pages `workshop/timeline/` and `workshop/proto/anim/`, `assets/` (textures, models, sounds, fonts: everything every page loads), `credits.md` and `credits/` (a plain page rebuilt from it), `v.js`, `llms.md` (this project's entry point for agents) and `llms/` (these notes). No third-party requests at runtime: fonts are self-hosted, three.js is bundled. The source goes to `portals/` (MIT, not served).

**How a release is made** (SKILL.md, "Release", has the exact steps): `tools/release.mjs <repo>` rebuilds both folders from `port/out` and `port/ws`; `git add -f` the HTML (the repo ignores `public/**/*.html` but for a few pages); check with `sitecheck.js` and `clickcheck.js`; commit on the development branch; merge `origin/main` in if other sessions pushed; fast-forward `main`; `.github/workflows/pages.yml` deploys on push to `main`. Only when the user says so.

**Cache busting** (the user: "make sure assets have a ? search argument to bust the cache"): `cachebust.mjs` tags every reference in HTML and CSS with `?v=<content hash>`; URLs the game builds at run time are tagged by `v.js`, which every page loads first. Docs (`.md`, `llms/`) are not tagged.

**Safe to publish** (the user: "make sure all of this is safe to release onto the internet"):
- `release.mjs` refuses to finish if anything it wrote holds a local path (the temp, home or root folders), a Gmail address, a claude.ai artifact or code link, or a session ID (it checks patterns, so keep other private details out by hand); claude.ai artifact links in the docs become "(a private draft)". It skips everything in `release/exclude.json` (the scanned hand, unused knife and cistern sounds). Ship only `port/out` and `port/ws`, never the working folder.
- Licence audit (before the first release): all 70 Freesound sounds are CC0 (the hum is #880775, the whoosh #346316, not the original site's own recordings, which are not shipped); the Sketchfab models are CC BY 4.0 and credited with links; Poly Haven CC0; every bundled package MIT; fonts OFL. The scanned hand (CC BY-SA) is left out. Code: MIT, with the Codevember notice beside both builds.
- credits.md carries a "not affiliated with Valve" line and a disclaimer (as is, health, hardware, licences, AI, takedown): Valve holds the PORTAL trademark for games, so keep the title and marketing from leading on it.
- The voice lines were made on a paid ElevenLabs plan (commercial use); whether `eleven_v4` counts as a "Beta service" is unconfirmed (17).
- Phones: devices with no mouse get a postcard screen ("Portals", "A first-person portal game concept. Open it on a big screen to play.") and never load the game; `?play` forces it. The user chose it from three prototypes (Quiet, Postcard, Peek).

**The artifact host (drafts and prototypes; the game was developed there at first), hard rules that still shape the code:**
- Its content-security policy **blocks fetching `data:` and `blob:` URLs**. GLTFLoader's embedded buffers fail ("Failed to load buffer data:…"). Use `loadGltfJson`: it fetches the JSON, decodes the base64 buffers into an in-memory GLB, and decodes images with `createImageBitmap(new Blob(...))`. The test harness serves pages with `Content-Security-Policy: connect-src 'self' https://cdn.jsdelivr.net` so this is caught locally.
- Artifacts can't serve `.glb`: models ship as `.gltf.json` with embedded buffers (on the site too).
- Every file the page requests must be uploaded (one missing file hung the workshop on "Loading the knife…"); `tools/regress.js` writes every requested path to `tools/last-requested.txt` to compare. Limits: 255 files and 64 MB per publish; 16 MB per text file.
- The viewer drops the query string: use `#hash` flags there.
- WebGPU: at most 8 vertex buffers per mesh (interleave extra attributes). `localStorage` may throw; wrap it.

## 13. Assets and how we got them
- **Textures:** Poly Haven (CC0) 2K + 1K (`large_sandstone_blocks`, `large_sandstone_blocks_01`, the hall's scans), ambientCG moss. 1K normal and roughness maps; 1K on touch devices.
- **Models:** Poly Haven CC0 (vases, etc.; `tools/ph_model.py`). Sketchfab through its API: the platform's network proxy adds the account's token for `api.sketchfab.com`, so call it with no token in the command (`curl -sS https://api.sketchfab.com/v3/models/<uid>` for metadata and the licence, `…/download` for the archive link); the token must never appear in code, docs, chat or the repository; `media.sketchfab.com` (thumbnails) is blocked. Shipped: tlaloc mask (franchus, CC BY), Olmec head (rmark, CC BY), columns (Sousinho), Apollo/torso/brazier (CC BY), "Shabby Knife" by Hesoyam (CC BY 4.0, restyled as the ceremonial knife), the environment prototypes' plants, moss and rocks (CC BY, credited). "Rigged hand" by Elena FF (CC BY-SA 4.0) is not shipped (`release/exclude.json`). Convert to `.gltf.json` with embedded buffers; keep each under ~5 MB. MODELS-SKILL.md has the full method.
- **For later: Tripo Studio** (https://studio.tripo3d.ai/), noted by the owner on 6 Dec. A browser studio that turns a text prompt or an image into a textured 3D model, with retopology and texturing. It is one of the stronger commercial image-to-3D services, often cleaner than TRELLIS.2 for close-up props, and the owner could generate and adjust a model there and send the file. MODELS-SKILL.md's route B uses TRELLIS.2 (MIT) and borrows the `tripo-3d` skill's staged pipeline as a template. **Before using it:** check Tripo's current terms for the plan in use (whether its output may be published on this site, and whether it needs credit) and add a row to MODELS-SKILL.md's licence table; not checked yet. It is a paid service, so don't spend the owner's credits without asking.
- **Sounds:** Freesound CC0 only. `python3 tools/fs_search.py "<query>"` lists id | title | duration | hq preview mp3 (CC0 filter, most downloaded first). Cut with ffmpeg, normalise to the set's level, write a `CREDITS-*.txt` beside each set.
- **Voice:** ElevenLabs through its connector (`creative_generate_speech`, poll `creative_get_flow_run_status`, download `content_url` with curl). Generations cost the owner's credits: **never repeat a call to retry**; check the cost first. Two takes come back by default; pick by length, pacing and loudness (`ffmpeg -af volumedetect`), and say which. The lines in the game: `sounds/voice-place.mp3` ("What is this place?"), `voice-that.mp3` ("…and what's that?"), `voice-discover.mp3` ("Ugh… ugh… what was that?"), `voice-marvel.mp3` ("Oh… oh"), `voice-weird.mp3` ("Huh. That's weird."). Word timings: faster-whisper `small.en` (§19).
- **Credits:** `out/credits.md` and `ws/credits.md` list every asset, licence and inspiration; the in-game "credits" link opens `/portals/credits/`. Credit an asset the moment it lands.

## 14. Testing (headless, slow, memory-tight)
- Chromium + Playwright are preinstalled; no real GPU: pages render as **WebGL 2 on SwiftShader at 1–2 fps** (0.4 fps under load). Headless WebGPU draws only black frames, so the WebGPU path is never verified here: name what the user should check on their machine. TRAA smears fast things; wait ~8 s after moving the camera before a screenshot. The workshop takes 100–300 s to reach ready.
- **The browser queue:** every run goes through `tools/bslot.sh <command>`: first come, first served, two slots, a job starts only with ≥ 4 GB free and the second slot only with ≥ 9 GB (a renderer reaches 4.7–6.7 GB; the container kills it: "Target crashed", `dmesg` "Killed process … chrome-headless"). One job at a time per worker, under ~20 min, close the browser after each.
- `node tools/regress.js [all|game|cistern|workshop]` — flows G (`#hall`: lure, hints, Q, throw, link, cross, take back), C (cistern: start, opening, lure, power), W (workshop: hands, sounds, knife, Copy settings, no missing files, no console errors). Must pass before a release. It clicks "Click to play" and calls `__skipIntro()`.
- `node tools/sitecheck.js <repo>/public [OUTDIR]` (`READY_MS=600000` on a busy machine) and `node tools/clickcheck.js <repo>/public`: the release as the site serves it.
- `node tools/cg.js <script.js> <outdir> [hash]` (or `tools/rungame.js`) runs any `module.exports = async (page, OUT) => {}` against a build (`ROOT=`), three served locally for jsDelivr, the CSP header. `INIT=tools/fixedstep.js` steps exact 1/60 s frames (`__fixed.start({ timers: true, css: true })`, `__fixed.step()`), which is how every crossing, cast and close was checked frame by frame. `tools/twoway.js` walks the top door both ways; `tools/ccross.js` compares crossing frames.
- Debug globals: `__portalState` (state, portals, feel), `__portalReady`, `__intro`, `__INTRO`, `__skipIntro`, `__cisternLoaded`, `__doorLoop`, `__doorFill`, `__entryDoor`, `__handsCtl`, `__swarm`, `__soundTap`, `__knifeStatus`, `__portalGL`, `__postTune`, `__wind`.
- Logic sims in Node (no browser): `test/routes.ts` (56 portal routes through the cistern), `test/seams.ts` (light through cracks), `test/boxes.ts`, `test/stairhall.ts`, `tools/bodyfeel/sim.ts`. Each file's first lines give its build line.
- Audio checks: render through `__soundTap`, measure dBFS; voice lines must sit above SFX.
- **QA passes:** a full playthrough frame by frame (`qa/PASS-<n>.md`, findings numbered across passes, evidence frames in `qa/pass<n>/`), run on a named bundle: a finding seen on an older bundle may already be fixed.

## 15. How we work (process that worked)
- **Lead + workers:** the lead talks to the user, writes briefs, routes findings, reviews evidence, builds and releases; workers own one area each (level and door, hands and blobs, Animations page, performance, environment, QA, sound, body feel, knife, models). Each brief quotes the user verbatim, lists files owned and files shared (edit shared files with small exact replacements, re-read first, never rewrite from a stale copy), and says: don't commit or deploy, no `rm` with globs, no personal details, browsers only through `bslot.sh`, add a DECISIONS.md row.
- **Builder, then critic:** every round ends with before/after images from the same pose (`status/<name>-before.png`, `-after.png`), contact sheets or frame strips for motion, numbers where they exist (luma at a seam, dBFS, frame times), and the regression check; the lead looks before the user does; regressions are reverted.
- **QA after a batch:** a QA worker plays the whole game frame by frame, logs numbered findings, and the lead sends each to the area's owner; the release waits for a clean regression, and the user may choose to ship before a long QA pass ends.
- **Status files:** `port/STATUS.md` (decisions, build, log), `DECISIONS.md` (a row per user request), `port/LEVEL-STATUS.md`, `port/TIMELINE.md`, `port/LEVELS.md`, `port/KNIFE-NOTES.md`, `port/CHARACTER-FEEL.md`, `ENVIRONMENT-IDEAS.md`. Read first, append last.
- **Releasing:** only the lead, only when the user says so, after a check; tell the user what is and isn't in it, and the commit. Early on the builds were also tagged `game-vN` / `workshop-vN` in a local git in `port/`.
- **Find before you build:** for models, plants, moss, props and textures, search Sketchfab (downloadable, CC0/CC-BY) and Poly Haven first; hand-built or procedural is the fallback. The user: "make sure to try to use Sketchfab for things like this… if you create everything yourself we'll be here in a week still." Every worker brief that touches art says so.
- **Show, don't tell:** the user decides by looking. Offer A/B options (sound designs, voice takes) in the workshop, and prototype variants with a picker for UI (the aiforui.dev prototype skill), rather than guessing.
- **Say how you know:** tell the user whether something was measured (levels, screenshots, sims) or heard and seen, and on which renderer; headless runs can't hear, barely move, and never run WebGPU.
- **Touching another worker's area:** tell the owner what you changed. When the user asks to publish mid-work, publish and say what isn't tested.
- **Status on request:** one line per area; workers send images of where they are; the lead critiques before the user sees anything and sends weak rounds back.

## 16. Lessons from this build
1. The user's eye is the test: hands, particles, light and sound were all judged by feel. Ship small, look, adjust. "Too much" particles → a gentle drift; scanned hands looked worse than the procedural ones.
2. Hidden helpers break visible things: the door's hidden pair blocked wall portals; unuploaded files hung the page; a missing loader wait caused first-play lag.
3. The host is part of the platform: test under its CSP and file rules.
4. Never stack headless browsers; never `rm` with globs from a shell (it is blocked; write to a new folder instead).
5. Voice over SFX needs headroom, but not by ducking what the player would notice: shape the line to sit over the sound.
6. Timing reads slower than you think: the user asked for +2 s before the look-round and +2 s before "…and what's that?".
7. Procedural art costs days and reads as fake (clip-art ferns, "gold coin" dapple). Real scanned assets from Sketchfab or Poly Haven get to realism faster.
8. A seamless crossing is judged frame by frame: step exact 1/60 s frames and compare the frame before and after; a walking frame is the bar.
9. Two renderers, two conventions: something right on WebGPU can be wrong on WebGL (depth, the near plane). Check which one a capture came from.
10. A slow test machine is not a bug, and not a pass either: give the check more time, then decide (the workshop reached ready in 301 s with a 10-minute limit).
11. Timers race stalls: decide input from event timestamps, apply resolution changes at a frame boundary.
12. Make anything the user will tune a table the game reads at use time, with today's values as defaults, before building the tool for it.

## 17. Open work (December 2026)
The live list, with the decisions waiting on the user, is SKILL.md "Current state". In short:
- **In progress:** the Animations panel resize; the door copies (6 Dec, the crossing without a light jump; QA finding 17 goes with it); QA pass 3; research and a proposal for building new levels from reusable pieces (a level file, an editor page, a greybox that gets the final look by rule).
- **Waiting on the user:** perf "rec 3" (skip or shrink the door view when both portals are open); the entry's daylight (19, or higher); `closePlacedWait` (the owner set 0.05 s; QA suggests 0.10–0.12 s); checks only their machine can make (the door view's brightness on WebGPU, the first-play freeze, the white flash).
- **Walls and moss** in the room: masonry variation, wear, stains, depth, "more moss" (Sketchfab first).
- **Environment realism round 2:** real in-engine prototypes behind URL flags (`envproto/`, `envprops.ts`), not paint-overs, warm only, plants that respond to light, water and wind (see 19).
- **Hands:** a claw for large portals and a pinch for small ones (the user's ask); every attempt so far was rejected, so the game-v11 poses stay until a new pose clearly beats them in the workshop.
- **Knife round 4** (palm toward you, wrist turn, lower to stow, the left hand above the floor): `port/KNIFE-NOTES.md`.
- **Real WebGPU** is untested here (headless WebGPU draws only black frames; everything is checked on the WebGL 2 fallback).
- **Licence question:** whether `eleven_v4` counts as an ElevenLabs "Beta service" (whose output terms differ) is unconfirmed; the voice was made on a paid plan.
- A second crouch key? (Ctrl+W closes the tab; C currently clears portals.)
- **Parked by the user:** the Stair Hall (next level) and the music. Don't restart them unasked.

## 18. Decisions and taste by area
Every decision in order, in the user's words: `DECISIONS.md`. This is the same taste sorted by area, with what was turned down, so a new idea can be checked against it.

| Area | What the user wants | Turned down (their words) |
| --- | --- | --- |
| Overall | Hyper-real, "as realistic as the game I referenced"; "Selling the realism is all in the details" | anything that reads as procedural or clip-art |
| Light and grade | Warm: golden sun, ochre and cream stone | the cooler paint-overs ("I also like the warm look we have today better") |
| Air | Dust only inside sun shafts; still leaves | "a lot of sparkling", "weird specks in the air" |
| Theme | One Maya building; each room "the same building but a completely different room" | pipes ("doesn't fit the maya temple theme"), the fire pit ("looks out of place"), new-looking jars ("make them look old"), fountain water "out of nowhere" |
| Carvings | Line carvings cut into the wall, unframed | "3D drawings into the wall", frames |
| Level | Heights reachable only "by good use of the portals"; every large face takes portals; a block that "almost" lets you jump up; greybox first ("very low detail so I can give my OK") | a hidden exit, walls that refuse portals, the outline of old water |
| Power moment | Slow approach, the lure vanishes early, pause, pain grunts, burst, a quiet "what was that"; "ample time in between" | particles that swirl round you ("too much") |
| Hands | Realistic; out of view at rest; little left hand; claw for big portals, pinch for small | the scanned rig's fists and holds ("worse than before"); a hands animation on crossing |
| Portals | One orange, one blue, Ember edge; low, weighty sound | "cartoon-ish" pitch sweeps, the dotted aim line, sinking into surfaces |
| Sound | Low, cinematic, quiet; heavy boots on dusty stone; the voice under the breath, but audible | footsteps "too loud", a stride that scurries; a "wow" you "can barely hear" |
| UI | Nothing but the loader, "Click to play", one hint at a time (bottom centre, square key) and a tiny "credits" | crosshair, labels, a dev panel over the view (it became a sidebar) |
| Opening | Slow: +2 s before the look-round, +2 s before "…and what's that?"; "Click to" very faint; each line at its own time. A walk-in from the back wall (4–5 Dec) was tried and removed: "even what we had before we introduced the walking was better" (back to the 3 Dec opening; to be discussed) | anything rushed or sequenced step by step; a white flash; a credit line on the loader (tried, reverted: "the way we had it was good") |
| The door loop | It should feel "like you're walking into another room"; the slab closes "slowly and dramatically" about 3 s after, and looks like a heavy stone door moving, not a texture; you can go back through "until the door starts closing" | flicker, a light jump at the crossing or the threshold ("incredibly sudden"), light ending in a straight line at a doorway, panel gaps, a portal-looking rim, your portals seen through it, closing at once, walking out through the sealed entry at the start, being unable to go back ("dumb") |
| Assets | "use Sketchfab for things like this… if you create everything yourself we'll be here in a week still" | days of hand-built plants and props |
| Controls | The press answers at once; the hand lines up with the portal ("it was a bit more responsive before"); scroll to size a portal | waiting for a gesture to finish; the portal leading or lagging the hand |
| Tools | The workshop for tuning, Animations for timing ("think how After effects would do it"), Models for a grey studio; everything reusable for an editing suite later; panels that don't hide the preview (resizable, at most half the height by default) | one-off tools that close doors |
| Process | Options to compare (A/B in the workshop, prototype variants with a picker), before/after images and frame strips, plain short updates that say what is live and what isn't, publish when asked even if partial | being told it's fine without seeing it |

## 19. Pitfalls and fixes
Each cost real time once. Symptom first, so you can match it.

| Symptom | Cause | Fix |
| --- | --- | --- |
| Workshop dead at runtime: "Group is not defined" | esbuild doesn't type-check; a missing import only fails when run | load both builds (regress) after every change; `npx tsc --noEmit` when in doubt |
| A shell edit corrupts a script | `sed` treats `&` in the replacement as the match | edit with Python or the Edit tool |
| Regress flaky on a slow machine | timers instead of state; Playwright clicks time out in 0.4 fps frames; a level throw lands at eye height | wait on game state (`__portalState`, `__portalReady`); click via JS; throw low; walk in from 0.9 m |
| "Skip the intro" left a moment playing, Q blocked | an async decode resolved after the skip | a run token (`momentToken`) checked after every await; `handsCtl.stopMoment()`, `hands.stop()` |
| The first portal after the power was blue | the lure's slot (0) was still closing | `free()` counts `closing` as free |
| A `?flag` did nothing in the artifact viewer | the viewer drops the query string | use `#hash` combos (`#hall-dev`) |
| The game hung on the loader | a worker's new room was in `ROOMS` | new rooms stay out of the default path (`extra`) until reviewed |
| The discover sound effects never played | `bufferFor` fetched only the voice URLs | fetch any sample URL on first use |
| Hands jitter while walking | hands updated before the camera moved | hands at useFrame 0.5, after the game (0) |
| Hands tinted blue in the workshop | the portal pair's light | hand views close the pair |
| Sparks one pixel wide on WebGPU | WebGPU points are always 1 px | instanced quads |
| Sparkle all over the level | thin alpha-tested leaves swaying sub-pixel; motes drawn after TAA | wind 0.22 → 0.03; motes only in shafts, no lens discs, no glints, size floor ~1.5 px. Diagnose by counting flickering blobs from a still camera with dust off, then wind 0 (start 846 → 790 → 254) |
| Sleeve renders pale grey at grazing angles | sheen 0.6 with a pale `sheenColor` | sheen 0.3, `sheenColor` (0.12, 0.11, 0.095) |
| The back wall refuses portals | the door loop's hidden seamless pair "covered" every wall within ~4.4 m | `landing()` skips `seamless` portals |
| The top door shows a yellow patch, flickers, light jumps on crossing | the view lost the weighted budget some frames; flat fallback colour; overlay missing in views | see 11: `doorTargets`, hard rectangle, 0.012 fallback, near mode, the door's own sun shafts (doorAir.ts) |
| Bar full, then ~10 s frozen | shaders and uploads built on first draw | warm-up waits for the level's assets (20 s cap), `compileAsync`, then a 16-frame look-round |
| The loader never finishes after adding the asset wait | the wait never saw the textures | cap the wait and go on once models are in; never block `__portalReady` |
| A "Wow" couldn't be cut from the take | the take says "Oh" | the user accepted "Oh… oh"; otherwise generate a new line |
| Whisper won't download or decode | the xet host is blocked; `av` mismatch | `HF_HUB_DISABLE_XET=1`; pass a numpy array (faster-whisper `small.en`, word timestamps) |
| Bass you designed isn't heard | laptop speakers stop at ~60 Hz | put weight in 70–250 Hz, throw energy in 60–400 Hz |
| Footsteps "scurrying" | 5.8 steps/s | stride 1.4 m walking, 1.7 m running (about 3 and 4 steps/s) |
| A mixer slider stops getting louder at ~220–250% | room beds are audio elements (gain ≤ 1 with master) | route them through Web Audio if more is needed |
| Carving grooves have no shadow | shadow maps can't resolve millimetre grooves | cast shadows from the front face only; fill grooves linearly in depth (survives mips); moss reads a blurred mip |
| A worker stops on a usage limit | account limit | resume it with SendMessage after the reset; if it can't resume, start a fresh one with its state and report |
| Paint-overs read as stickers ("gold coins" dapple, clip-art ferns) | 2D paint on a 3D view | prototype for real in the engine behind URL flags (`envproto/`) |
| Env prototypes made it worse | plants as a carpet, warm fill too orange, pool lights too low (a hot disc on the floor), rocks too pale, the stone's detail lost, the lure blown to white | plants in clumps; keep a bare, lit ring round the lure; change one thing at a time and compare |
| Can't see Sketchfab thumbnails | `media.sketchfab.com` is blocked | pick by metadata (licence, polycount, tags), review a close-up after download |
| A Sketchfab model looks wrong in three | spec-gloss materials, alpha blend | convert to metal-rough; blend → alpha-test |
| A lip doesn't stop you | within ~0.9 m of a wall portal's face, collision gives way | keep lips more than 1.2 m from portal faces |
| A "near miss" gap is easy to cross | a running jump covers 6–7 m | make near misses by height (reach 1.61 m + 0.36 m step-up) |
| A player below a ledge can't see what's up there | partial view | only what stands well above the edge is seen: raise it or light it |
| The far doorway black in the door's view (WebGL only) | the backend stores depth as (z/w+1)/2; the air and the door's shafts read it as z/w | `depthToNdc` (look.ts, doorAir.ts) |
| From across the room the top door is a flat dark hole (WebGL) | the 0-to-1 oblique form cut halfway between eye and portal, drawing the entry's unlit sill in front of the room | the −1-to-1 form beyond 0.6 m from the portal (portals.tsx `oblique`) |
| A dark stripe up a door jamb, a line across the floor at a grazing look | a portal's view is drawn over anything 3 cm in front of it | a doorway's own slack is 2 mm (look.ts) |
| One black frame as the slab starts (or any time the resolution steps) | the perf net's step set after a frame's render resized and cleared the canvas | apply it with `flushSync` at the start of the next frame (perf.ts) |
| The room through the door lit differently from the room you step into | three latches light colour × intensity once a frame, so a view's own fill held for the main render | `relatch` round each view; `DOOR_FILL.flat` where the frame has no bounce light; the entry's daylight ×1.12 in the room |
| Light "stops abruptly" at a doorway | the top door's daylight lit its own reveal; the entry's last 0.6 m seen through it was unlit | the entry gets daylight wherever it is seen open (`ENTRY_DOOR`, strength 19) |
| A sudden bright/dark band at a threshold | the ground map read the ground outside the walls as high ground: grime and moss hemmed the doorway in | read the map's edge outside the walls (grime.ts); the deck's stone under both doorways |
| The door slab looks like "the wall texture masked on" something moving | world-projected UVs on a moving block | its own UVs and stone, set back 3 cm, eased in (cistern.ts `slabMaterial`) |
| The arrival pops: the far doorway dark in the door's view, lit once through (QA 17, open) | the door's view is one level deep: the top door inside it has no view | a stub view or a stand-in inside the door's view |
| A held portal pinches into a "snowman" while it shrinks; small blobs float off as rings | the rim's inward wobble after a grow landed in the shrink; loose blobs could drift past where their field still joins | keep each blob within reach of the one it hangs from (portal.ts `stepBlobs`) |
| A Q tap takes a portal back after a stall | a 380 ms timer raced the queued keyup | decide tap or hold from the key events' timestamps |
| The light drops 60–74% on walls and ceiling the frame after the top door (High) | the door's view was drawn apart and laid on after the frame's occlusion and bounce light; no fill value matches per pixel | the door copies: the room beyond drawn into the frame's own buffers (ours/doorCopies.ts) |
| "Maximum call stack size exceeded" in `project()` after adding a pass hook | `nodeFrame.frameId++` inside a pass made later passes' nodes (the veil's overlays read the scene pass's depth) run the scene pass again, recursively | a frame id of the copies' own, the frame's own put back after; a re-entry guard |
| A second render of the scene into a pass's target wipes it | a colour `scene.background` forces a clear on every render, whatever `autoClear` says | `scene.background = null` round the extra render (Post does the same for the veil pass) |
| A black line through the sun shafts | NaN: a near-zero divisor along rays seen along the sun, then an overflowing `exp()` | clamp (fx.tsx `shaftsFor`, doorAir.ts) |
| The screen flashes white at the start | the page white before the first paint; a lamp's pin-point glint in a puddle | `color-scheme` meta, `#root` hidden until the loader is ready; puddles keep a twentieth of the lights' highlight |
| Placed portals vanish before the hand rises | the press acts at once by design; at rest the hand is below the frame | `closePlacedWait` (the owner set 0.05 s on the Animations page; 0.10–0.12 s makes the hand read as the cause) |
| A headless check dies with "Target crashed" | two renderers at 4.7–6.7 GB each; the container kills over its limit | `tools/bslot.sh`: the second slot only with ≥ 9 GB free |
| The workshop "not ready in 240 s" headless | software rendering is that slow (101–301 s seen) | `READY_MS=600000`; only then call it a bug |
| A new page 404s on the site after a deploy | the repo's `.gitignore` ignores `public/**/*.html` | `git add -f` the portals HTML every release |
| `release.mjs` fails copying the build | stray self-referencing symlinks inside `port/out` or `port/ws` (the copy follows links) | delete those links (by name) and run it again |
| A fix "didn't work" in QA | QA ran an older bundle | name the bundle (its time) in every finding; rebuild before a pass |
| Regress W6 ("Copy settings") fails now and then | a click times out on a slow frame | give the step more time; re-run once before calling it real |
| Out of a portal the body sinks into the floor (or comes out with its head in the roof, or its legs in a ledge across the portal), then jumps metres in one frame: out through the wall, back through the portal, or up onto a pilaster's top (the solver's "possible movement glitch", 18 times in the cistern) | the body's middle comes out at the opening, so out of a small portal low on a wall the feet come out under the floor's top (and out of one high on a wall the head in the roof); the opening lets the body through what is at its mouth, so it went on into that floor; once out of the opening's reach the collision put it out along whichever axis it moved, across the whole box. Beside a floor portal (its floor is passed all round the rim) a body that sank in and drifted off the rim went the same way | 13 Dec: `clearAtExit` (`src/29-portal/movement.ts`), called where index.tsx, simBody.ts and the solver put the body out of a wall portal: on a box wholly under the opening, or one reaching out past its mouth under its middle (under one over it); and in `moveAxis` a step that takes a body sunk deeper than a step beside a floor or roof portal out of its reach is not taken. Checks: test/solver.ts (no glitch in the cistern; drop into a floor portal, out of small pilaster portals low and high) |

## 20. Numbers that matter
**Movement:** eye 1.62 m (crouch 1.04), jump reach 1.61 m plus a 0.36 m step-up, running jump 6–7 m. Stride 1.4 m walking, 1.7 m running.

**Portals and the door:** `MAX_PORTALS 8`; lure 75% of a normal portal; slow from 9 m, vanish at 3.5 m; drift 0.6–1.8 m, 90 sparks. Door pair `BEYOND 0.6` m past each threshold; slab `SLAB = { wait: 3.0, close: 3.8 }` (the wait from the last arrival, once clear; eased into its last 12%), set 3 cm back; near mode 0.22 m; fallback 0.012; oblique −1-to-1 form beyond 0.6 m; a view's margin 3 cm, a doorway's slack 2 mm; `VIEW_FILL` 1.8, `DOOR_FILL = { value: 1.8, flat: 1, gain: 1 }`; `DOOR_RES` high 1 / medium 0.85 / low 0.7; the entry's daylight 19, ×1.12 in the room. Door copies (`DOOR_COPIES`): 2 each way on every tier, the card clear under 30 m and dark past 40 m, colour (0.012, 0.0105, 0.009) linear; outside parts split at 2 mm beyond either door portal's plane; with them on, the door's own view and `DOOR_FILL` are unused.

**The cistern:** 22 × 19.6 m, roof 10.5 m (`HALL = { x: 11.0, z: 9.8, roof: 10.5 }`; round-4 coordinates scaled by `K = 0.875`). Floor 0.7, gallery top 4.4, deck z −7 to −9.8. Exit at x ≈ 6.8 on the north wall (x 5.53–8.13, y 4.4), entry `[0, 0.7, 9.8]`, each 2.6 × 3.6 m. Lure ≈ `[−0.17, 0.7, −2.1]`. Block x −6.29…−4.39, top 3.2. Start 0.36 m from the entry. Side chamber: an octagon off the east wall, inradius 4.9 (9.8 m across), walls to 4.6, crown 7.6, altar top 1.45. Routes sim: 56/56. Light measured very orange (saturation 0.84–0.86, R/B 4.6–5.3); the grade stays warm.

**Hands:** `HANDS_LAYER 15`, useFrame 0.5, fov 70, near 0.05; every vertex ≥ 0.066 m from the eye (knife sequence ≥ 0.14 m); sleeve 0.28 m.

**Cast and close (`CAST_TIMING`, s from the press):** summonWait 0.06, summonSpread 0.11, summonSwell 0.24, summonClaw 0.45, summonDur 0.8; placePeak 0.22, placeDur 0.92; closeFist 0.17, closeDur 0.22, dismissDur 0.62; Q hold 0.38. Marvel 3.2 s ("Oh… oh" 2.35 s).

**The opening (`INTRO`, s from the click):** start 0.62 m from the wall, no walk; look keys 0 / 2.0 (rest) / 4.9 / 7.4 / 9.6; "What is this place?" 5.5 (gain 0.62); settle on the lure 12.0; bars off 12.2; controls 12.9; "…and what's that?" 15.3 (gain 0.6).

**Perf:** resolution steps 1, 0.9, 0.8, 0.7 of a ~2.2 MP ceiling after 3 s under 60 fps; held during the opening. View budget per tier: high 4 views at 0.6 resolution, 2 deep; medium 3 at 0.55, 2 deep; low 2 at 0.5, 1 deep. Both portals open plus the door in view: 5 scene renders a frame.

**Sound levels** (polish bench, dBFS, 300 ms RMS):

| Source | Level | Source | Level |
| --- | --- | --- | --- |
| Grunts | −18 | Hum | −31 |
| Throw / land | −22 | Wading | −33 |
| Summon | −25 | Music | −40 |
| "What was that", "Oh" | −28 | Footsteps | −39 (was −43) |
| Hint | −42 | Cistern bed | about −36 LUFS |

Gains: `PORTAL_LEVEL 0.63` (−4 dB), hum 0.75 (−2.5 dB), `STEP_LEVEL 0.48` (+3.5 dB from 0.32). Reverb per band (low/mid/high): hall 3.6/3.2/1.6 s, cistern (`reverbRoom`) 5.2/4.6/2.0 s. Music ducks to 40% under a voice line.

**Footsteps:** three CC0 layers plus a synth weight tone (92 → 52 Hz): boot `dry-01..12`, `grit-01..08`, `wet-01..12`; ±3% pitch, ±10% gain, the left foot 1.2% lower, never the same sample twice running; a landing is two footfalls 20–35 ms apart.

**"Finding the power"** (seconds into the moment, which starts 0.15 s after the vanish): grunt 2.0, grunt 3.6, hold ends 5.6, burst 5.8, calm 6.4, "what" 9.4, "was" 10.4, "that" 10.8, fade 11.6, end 13.0. Camera pitch to −0.36 rad. Effects: grip 2.1, heartbeat 3.35, crackle 3.65, knuckles 3.7, blast 5.05, sparkle 5.74, orb hum 5.9, fireflies 6.0, cloth 9.3 and 10.15, power-down 11.5. Each hint: a two-note glint in D and A; stepping through adds an air rush and muffles the music (low-pass).

**Cutting Freesound samples:** 4 ms fade-in, cosine fade-out, loudest 100 ms at −22 dBFS RMS, peaks ≤ −1 dBFS; place each sound's own peak on its beat, not its start.

**Mixer:** 18 groups, 0–200% in steps of 5, each a factor on the game's own level; "Copy settings" lists only what moved, as text (`Mixer: Footsteps 80%, …`; SKILL.md, "Working with the owner through the workshop pages"); the music's echo follows the Music slider.

**Cost:** about 70 draw calls, 620k triangles, 36 render calls a frame (portal views included). Headless: 1–2 fps on SwiftShader, 0.4 fps under load; a carving bake about 4 min.

**Stair Hall (parked):** L-shaped greybox 18 × 14 × 8 m with a colossal head; the door shuts 5 s after you step off the disc; the portal route arrives with 2.9–3.6 s to spare.
