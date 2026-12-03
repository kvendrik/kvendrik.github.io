# Portal Rooms: research notes

How Adam Chernick's Codevember 2026 Day 29 "Portal" works, what it's built from, and every source it draws on; then (sections 9–17) how **our game, Portal Rooms,** is built on top of it: the cistern level, the story, the hands, the sound, the hosting and the way we work. Read with `SKILL.md` (the how-to) beside it.

- Live: https://adamwebsite.com/codevember/29-portal/
- Source: https://github.com/acher249/codevember-2026/tree/main/29-portal (MIT, © 2026 Adam Chernick)
- Credits: https://github.com/acher249/codevember-2026/blob/main/CREDITS.md
- Our game: https://kvendrik.com/portals/ (workshop: https://kvendrik.com/portals/workshop/, entry for agents: https://kvendrik.com/portals/llms.md)

---

## 1. Stack

| Layer | What | Notes |
| --- | --- | --- |
| Renderer | three.js **0.187** `three/webgpu` `WebGPURenderer` | WebGPU first; on failure it retries with `forceWebGL: true` (WebGL 2 backend). Same TSL code runs on both. |
| Shaders | **TSL** (`three/tsl`) node materials | `MeshStandardNodeMaterial`, `MeshBasicNodeMaterial`; `colorNode`, `normalNode`, `roughnessNode`, `emissiveNode`, etc. No GLSL strings. |
| Scene graph | **React Three Fiber 9** | `<Canvas gl={async props => new WebGPURenderer(...)}>`, `useFrame`, `useThree`. `extend(THREE)` with the webgpu namespace. |
| App | Next.js 16 static export, React 19, TypeScript, Framer Motion | Only the site shell. The day itself is just `Scene` plus a `DayDefinition` object. |
| **Our port** | **esbuild** bundle of `src/main.tsx` (game) and `src/workshop.tsx` (workshop), React 19, TypeScript | No Next.js: `shared/engine` and `29-portal` copied in, `src/main.tsx` replaces the site shell (Stage's job: canvas, renderer, warm-up, loader). Dependencies: three 0.187.0, @react-three/fiber 9.6.1, react/react-dom 19.2.6, suspend-react 0.1.3, esbuild 0.25.10. |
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

A first-person, hyper-real browser game about a man who finds he can open portals. Built on the Day 29 code (MIT). Live at kvendrik.com, and developed as private claude.ai artifacts:
- **Game:** https://kvendrik.com/portals/ (entry `src/main.tsx`, output `port/out/`). `#hall` plays the original Hall room, `#stairhall` the next-level greybox.
- **Workshop:** https://kvendrik.com/portals/workshop/ (entry `src/workshop.tsx`, output `port/ws/`): the game itself from the start with a tuning sidebar (sound mixer, music, body feel, story jumps, gestures, A/B choices, "Copy settings"), plus a grey-studio model viewer.
- **Moodboard** (`envideas/`, ideas for realism; warm look only) and the **Stair Hall greybox** (on hold) are private drafts.

### The first level, beat by beat (the cistern)
1. **Loader** (black, a thin bar, one small label). The cistern's scans and props are waited for, shaders compiled with `compileAsync`, then the camera turns all the way round behind the black (16 frames: 8 directions level, 8 looking up) so every pipeline and texture is built before play. Then the bar fades and **"Click to play"** fades in (white; "Click to" at 28%, "play" at 95%).
2. **Opening** (`src/ours/intro.ts`, first visit only): the click lifts the black over 2.8 s; letterbox bars (11.5vh) are already there; controls locked. He stands with his back to the sealed entry doorway (0.62 m in), holds still 2 s, looks up-left to the roof light, says softly *"What is this place?"* (5.5 s), looks across the high wall and the gallery with the door, settles on the lure (12 s); the bars slide away, the controls unlock (12.9 s) and 2.4 s later: *"…and what's that?"*. Look keys are yaw/pitch relative to `start.yaw`, joined by Hermite curves, the last key computed each frame from the lure's position, plus a faint breathing sway.
3. **The lure:** a small two-coloured portal (orange and blue turning, `twin`), 75% of normal size, flat on the floor in the oculus light (`CISTERN.lure`). Walking toward it slows you from 9 m; at about 3.5 m it vanishes and its sparks drift 0.6–1.8 m toward you (`src/ours/swarm.tsx`: 90 sparks, a gentle drift, not a swirl). The **"Finding the power"** moment plays: grunts, a burst, *"Ugh… ugh… what was that?"*; sound A "Light" (synth only, the default the user liked) or B "Fire" (with recorded layers).
4. **Tutorial hints** (bottom centre, one at a time, a square 22×22 key cap): "Press Q", "Click a wall to place it", "Press Q again", "Click a wall to place it", "Step through". The first time you **hold** a portal, about 2 s in: *"Oh… oh"* under his breath with the holding gesture (the hum ducks to 40% under it).
5. **The room:** a dry Maya cistern, 25 × 22 m and 12 m high (enlarged from 18 × 16 × 10 m after "the gallery room should be bigger. like twice the size"); the gallery deck at 4.4 m on eight piers. The exit door is up on the gallery, right of centre on the north wall, reachable only with portals; a fallen block on the left looks almost climbable but is 0.53 m too high. Every large wall, floor and ceiling takes portals. A side chamber off the east wall (octagonal, corbel vault, water, a plain block altar in a shaft of light) deliberately looks unlike the main room.
6. **The loop:** the exit door shows this same room as seen from the bottom (entry) doorway, through an **edgeless one-way portal pair**. Walk through and you come in at the bottom doorway, powers intact; the stone slab waits 3.0 s, then grinds shut over 3.8 s (a thud, a small shake, dust off the lintel); turn round and the doorway is just wall: *"Huh. That's weird."* under his breath. Your portals are closed; the room plays again.

### User decisions to keep (they were asked for explicitly)
The full list, in the user's words and in order, with every reversal: `DECISIONS.md`. The short version:
- **Look:** warm (golden sun, ochre and cream stone). Never push the grade cooler. Realism comes from detail: plants that respond to light/water/wind, edge wear, stains, debris, contact shadows. No sparkle: dust only inside sun shafts, almost no wind.
- **Hands:** the built-in **procedural hands** (`src/ours/hands.js`), not the scanned rig. Poses as of game-v11. Never ship hand experiments without being asked.
- **UI:** none beyond the loader, the hints, a tiny bottom-right "credits" link (10px, white at 50%, opens `credits.md` in a new tab). Tuning lives in the workshop, not the game.
- **Controls:** click captures the mouse (pointer lock); WASD; Shift runs; Space jumps; Control crouches; Q calls up a portal (a tap); **hold Q** takes back the portals you've placed; click throws; right click drops; wheel/arrows resize; C clears.
- **Portals:** one orange, one blue (Ember edge). Portal effects at about -4 dB, hum about -2.5 dB from the original.
- **Sound:** low, cinematic, never cartoonish; heavy boots on dusty stone; quiet generative ambience; voice soft and under the breath. The user tunes levels in the workshop's mixer (18 groups, 0–200%, "Copy settings").
- **Voice:** ElevenLabs, "James – Deep, Raspy and Grim" (`jtE6dbPUTt2kchN89Uej`), model `eleven_v4`, audio tags like `[softly, in wonder, to himself]`.

## 10. Source map (port/src)

| File | What it owns |
| --- | --- |
| `main.tsx` | Canvas + WebGPU→WebGL renderer, providers, **Warmup** (asset wait, compileAsync, background pipelines, the look-round spin, FPS probe), the loader bar and "Click to play", ambience music + duck, the tutorial hints. |
| `29-portal/index.tsx` | The game: player state (feet, vel, yaw, pitch), input (pointer lock, keys, Q tap/hold), movement and collision, the story (`story.phase` seek → power → free), lure placement and vanish, portal summon/fire/close, crossing (`through`), the door loop hooks, wading hooks, the opening's look and input lock, body-feel hooks (`Port (body)`), CisternEars, per-frame camera. Exposes `__portalState`. |
| `29-portal/portal.ts` | Portal state (`Portal`: pos, quat, normal, size, state off/carried/flying/locked, `twin`, `seamless`), jelly rim physics, `landing()` (fit to a face, `Box.refuse`, `Box.floorAt`, overlap check skipping `seamless`), `through()` transforms. |
| `29-portal/portals.tsx` | Drawing portals and their views: budget per tier, view order by weight, oblique clipping, recursion, the stub layer, lights, `seamless` (no edge, no light) and `twin` uniforms. |
| `29-portal/look.ts` | The one portal shader (TSL): edges, `twin` two-colour, `seamless` (plain view, no rim). |
| `29-portal/world.ts` | Rooms as data: boxes (collision + portal faces), openings, lights, plants, start. `CISTERN` (lure, exit, entry, gallery, block, side, pool…), `CISTERN_ROOM`, `STAIRHALL_ROOM`. |
| `29-portal/room.tsx` | Builds the meshes and materials from the data (scans, world UVs, weathering, ceilings as slabs, chamber materials), puddles, the cistern props hookup. |
| `29-portal/cistern.ts` / `sideChamber.ts` / `stairhall.ts` | Level-specific geometry, textures (`cisternTextures`, `cisternLoaded`), props (`cisternProps`, aged jars), the entry slab (`setEntryDoor`). |
| `29-portal/shapes.ts`, `grime.ts`, `plants.ts`, `pipes.ts`, `birds.ts`, `fx.tsx` | Worn stone geometry; baked ground map; instanced plants; pipes; birds; sparks, motes and sun shafts. |
| `29-portal/sound.ts` | Portal synth voices, footsteps, wading, the hum (`humDuck`), reverb (`reverbRoom`), `stoneDoor`. |
| `shared/engine/*` | The Codevember engine: sound engine (`sound.custom/play/tone/hiss/sample`), Post stack, quality tiers, walk, settings. |
| `ours/intro.ts` | The opening cinematic (`intro`, `beginIntro`, `stepIntro`, `skipIntro`, `locked`). |
| `ours/doorLoop.ts` | The seamless door pair (portals 2/3), the slab, the arrival, "Huh. That's weird." |
| `ours/hands.js` / `handsRig.tsx` | Procedural first-person hands and arms: gestures (summon, place, peel, jump, land, through, marvel, discover, knife pickup/inspect/stow), camera offsets; the React rig, moments (`playDiscover`, `playMarvel`, `firstHold`), knife loading. |
| `ours/moments.ts` | Voice lines (`voiceLine`, `VOICE`), sample playback, the discover and knife sound designs, `duck`, `momentsBusy`. |
| `ours/swarm.tsx` | The power's spark drift and its two sound designs. |
| `ours/bodyFeel.ts` / `bodySound.ts` | Head bob, landing spring, crouch, exertion and breathing. |
| `ours/mix.ts` | The mixer: one GainNode per sound group, saved in localStorage. |
| `ours/cisternSound.ts`, `wading.ts`, `wakes.ts` | Placed HRTF drips, wading sounds, water wake rings. |
| `ours/carvings.ts` / `carvingsBench.tsx` | Line-carved and relief Maya/Mexica panels (baked masks from `port/tools/carvings.py`). |
| `ours/gltfLoad.ts` | `loadGltfJson(url)`: our only way to load models (see 12). |
| `ours/knife.js` / `knifeStyle.ts` | The ceremonial knife's look and lighting. |
| `ours/audio.js` | Generative ambience music (pieces "hall", "cistern", "shrine"). |
| `ours/wsSection.tsx`, `workshop.tsx`, `levelTest.tsx` | The workshop's panel and benches; a level test page. |

**Portal slots:** `MAX_PORTALS 8`, partner `i^1`. 0/1 are the player's (0 is also the lure before the power), 2/3 the door loop's seamless pair (`DOOR_PAIR`).
**useFrame priorities:** game 0, hands 0.5 (Warmup's spin also 0.5), swarm 0.6, slab hidden 0.89, portal views 0.9, slab shown 0.95, post 1, Warmup's bookkeeping 2.

## 11. Techniques we added (and why)
- **Edgeless one-way portal pair as a doorway** (`seamless`): portals placed 0.6 m beyond each threshold, facing in, sized as the smallest oval covering the opening (`sqrt(((w/2/HALF.x)²+(h/2/HALF.y)²)/0.55)`), no rim, light, hum or sparks; the crossing loop skips the bottom one, so it's one-way. The entry slab is hidden only during the portal views (useFrame 0.89 → 0.95), so the top door always shows the room. `landing()` must ignore seamless portals or they block every wall portal within ~4.4 m. The fixes for the user's "flickering in the doorway" and "the light suddenly changes": the pair has its own render targets (`doorTargets`), drawn every frame, not in the weighted budget; the view is a still, hard-edged rectangle a little larger than the doorway (no wobble); with no view drawn it falls back to near-black (0.012), which reads as a dark doorway; within 0.22 m of the threshold the view fills the screen (near mode) so the bent near plane never opens a gap; the views don't draw the overlay (shafts and dust), so after arrival it fades back in over 1.8 s instead of popping. The slab (`SLAB = { wait: 3.0, close: 3.8 }` in doorLoop.ts) starts slow and hits home; a guard collider follows you in so you can't step back out while it waits.
- **Two-colour lure** (`twin`): `half = smoothstep(-0.3, 0.3, sin(θ + t·0.6))` blends the pair's colours round the rim; its light pulses between the two.
- **Warm-up that really warms:** wait for level assets (`cisternLoaded.textures >= 6 && models`, 20 s cap), `compileAsync` with hidden objects shown, background pipeline builds, one portal view per warm frame, then a 16-frame look-round, then smooth frames. A first-play freeze means something still compiles on first draw.
- **Motes only in shafts:** in the cistern, dust exists only where the sun shafts are; no lens discs, no glints; wind 0.03 (swaying leaves read as sparkle).
- **Aged props in TSL** (`aged` in cistern.ts): matt greyed glaze, per-object tint, grime in dents, dust on up-faces, cracks, salts and lichen low, damp foot, jagged broken rims.
- **Line carvings** cut into the wall scan (no frame), grime in the grooves, worn in world space.
- **Wading:** speed and stride changes in water, plunge, ripple wakes (`uniformArray` of 12 vec4) and stirring sound.
- **Placed sound:** HRTF panners with the listener on the camera; drips only under the roof holes; per-room convolution reverb (cistern ~4.6 s, dark).
- **Voice lines:** `voiceLine(url, onStart, {gain, wet, duckFor})`; the music ducks to 40% under a line; breaths wait (`momentsBusy`). The hum ducks under the first-portal line (`humDuck`).
- **Body feel:** bob driven by the real footfalls (vertical at step rate, lateral at half), landing spring by fall speed, Control crouch (eye 1.62 → 1.04 m), breathing locked to the stride when running with exertion rising over 10–30 s. Details and sources: `port/CHARACTER-FEEL.md`.
- **Knife sequence** (workshop): crouch, brace the left hand on the floor, pick up, inspect (faces, spine, edge, carved pommel), pocket. Rules from the user: the left hand never enters the floor; carry it **palm toward you**; turn it at the wrist to see the other face; putting away just lowers the arm, no wind-up. Details: `port/KNIFE-NOTES.md`.

## 12. Hosting

**Public (kvendrik.com/portals, GitHub Pages):** one static folder. `index.html` + `app.js` (the game), `workshop/` (the workshop, `<base href="../">` so it shares the assets), `assets/` (textures, models, sounds, fonts: everything both load), `credits.md`, `llms.md` (this project's entry point for agents) and `llms/` (these notes). No third-party requests at runtime: fonts are self-hosted, three.js is bundled. The release is built by `tools/release.mjs` from `port/out` and `port/ws`.

**Safe to publish** (the user: "make sure all of this is safe to release onto the internet"):
- `release.mjs` refuses to finish if anything it wrote holds a local path (the temp, home or root folders), a Gmail address, a claude.ai artifact or code link, or a session ID (it checks patterns, so keep other private details out by hand); claude.ai artifact links in the docs become "(a private draft)". Ship only `port/out` and `port/ws`, never the scratchpad.
- Licence audit (before the first release): all 70 Freesound sounds are CC0 (the hum is #880775, the whoosh #346316, not the original site's own recordings, which are not shipped); the Sketchfab models are CC BY 4.0 and credited with links; Poly Haven CC0; every bundled package MIT; fonts OFL. The scanned hand (CC BY-SA) is left out. Code: MIT, with the Codevember notice beside both builds.
- credits.md carries a "not affiliated with Valve" line: Valve holds the PORTAL trademark for games, so keep the title and marketing from leading on it.
- The voice lines were made on a paid ElevenLabs plan (commercial use); whether `eleven_v4` counts as a "Beta service" is unconfirmed (17).
- Phones: devices with no mouse get a postcard screen ("Portals", "A first-person portal game concept. Open it on a big screen to play.") and never load the game; `?play` forces it. The user chose it from three prototypes (Quiet, Postcard, Peek).

**Development (claude.ai artifacts), hard rules:**
- The page's content-security policy **blocks fetching `data:` and `blob:` URLs**. GLTFLoader's embedded buffers fail ("Failed to load buffer data:…"). Use `loadGltfJson`: it fetches the JSON, decodes the base64 buffers into an in-memory GLB, and decodes images with `createImageBitmap(new Blob(...))`. Test pages are served with `Content-Security-Policy: connect-src 'self' https://cdn.jsdelivr.net` so this is caught locally.
- Artifacts can't serve `.glb`: ship models as `.gltf.json` with embedded buffers.
- **Every file the page requests must be uploaded.** One missing file made the workshop hang on "Loading the knife…". `tools/regress.js` writes every requested path to `tools/last-requested.txt`; compare with the artifact's file listing (`Artifact list scope:"files"`). Updates only add/replace the files you pass; others are kept.
- Limits: 255 files and 64 MB per publish; 16 MB per text file. Publish the changed files only.
- WebGPU: at most 8 vertex buffers per mesh (interleave extra attributes).
- `localStorage` may throw; wrap it.

## 13. Assets and how we got them
- **Textures:** Poly Haven (CC0) 2K + 1K (`large_sandstone_blocks`, `large_sandstone_blocks_01`, the hall's scans), ambientCG moss. 1K on touch devices.
- **Models:** Poly Haven CC0 (vases, etc.); Sketchfab (API at api.sketchfab.com with your own API token, kept out of the code and the repo; `media.sketchfab.com` is blocked): tlaloc mask (franchus, CC BY), Olmec head (rmark, CC BY), columns (Sousinho), Apollo/torso/brazier (CC BY), "Shabby Knife" by Hesoyam (CC BY 4.0, restyled as the ceremonial knife), "Rigged hand" by Elena FF (CC BY-SA 4.0; not shipped: the release leaves it out and `#scanned` is gone, so nothing share-alike is published). Convert to `.gltf.json` with embedded buffers; keep each under ~5 MB.
- **Sounds:** Freesound CC0 only. `python3 tools/fs_search.py "<query>"` lists id | title | duration | hq preview mp3 (CC0 filter, most downloaded first). Cut with ffmpeg, normalise to the set's level, write a `CREDITS-*.txt` beside each set.
- **Voice:** ElevenLabs MCP (`creative_generate_speech`, poll `creative_get_flow_run_status`, download `content_url` with curl). Generations cost credits: never repeat a call to retry. Two takes come back by default; pick by length, pacing and loudness (`ffmpeg -af volumedetect`), and say which.
- **Credits:** `out/credits.md` and `ws/credits.md` list every asset, licence and inspiration; the in-game "credits" link opens it.

## 14. Testing (headless, slow, memory-tight)
- Chromium + Playwright are preinstalled; no real GPU: WebGPU falls back to **WebGL 2 on SwiftShader at 1–2 fps**. TRAA smears fast things; wait ~8 s after moving the camera before a screenshot.
- **One browser at a time:** several at once get OOM-killed (`dmesg`: "Killed process … chrome-headless"). Every run goes through `flock browser.lock node …`.
- `node tools/regress.js [all|game|cistern|workshop]` — flows G1–G15 (`#hall`: lure, hints, Q, throw, link, cross, take back), C1–C5 (cistern: start, opening, lure, power), W1–W8 (workshop: hands, sounds, knife). Must pass before a publish. It clicks "Click to play" and calls `__skipIntro()`.
- `node tools/rungame.js port/out ./script.js OUTDIR` runs any `module.exports = async (page, OUT) => {}` against the game with the right routing (three from local node_modules for jsdelivr, CSP header). `HASH=dev` etc. selects modes.
- Debug globals: `__portalState` (state, portals, feel), `__portalReady`, `__intro`, `__skipIntro`, `__cisternLoaded`, `__doorLoop`, `__handsCtl`, `__swarm`, `__soundTap`, `__knifeStatus`, `__portalGL`, `__postTune`, `__wind`.
- Logic sims in Node (no browser): `test/routes.ts` (53 portal routes through the cistern), `test/stairhall.ts`, `tools/bodyfeel/sim.ts`.
- Audio checks: render through `__soundTap`, measure dBFS; voice lines must sit above SFX.

## 15. How we work (process that worked)
- **Lead + workers:** the lead talks to the user, writes briefs, reviews screenshots, builds and publishes; workers own one area each (level, hands/knife, sound/mixer, body feel, environment research, model viewer). Each brief quotes the user verbatim, lists files owned and files shared (edit shared files with small exact replacements, re-read first, never rewrite from a stale copy).
- **Builder, then critic:** every round ends with screenshots or contact sheets (before/after, several spots) and the regression check; the lead looks before shipping; regressions are reverted.
- **Status files:** `port/STATUS.md` (decisions, build/publish, log), `port/LEVEL-STATUS.md`, `port/KNIFE-NOTES.md`, `port/CHARACTER-FEEL.md`, `ENVIRONMENT-IDEAS.md`. Read first, append last.
- **Publishing:** only the lead; after a check; small, frequent; tell the user what is and isn't in it. Local git tags `game-vN` / `workshop-vN` in `port/`; never push to GitHub unless asked.
- **Find before you build:** for models, plants, moss, props and textures, search Sketchfab (downloadable, CC0/CC-BY) and Poly Haven first; hand-built or procedural is the fallback. The user: "make sure to try to use Sketchfab for things like this… if you create everything yourself we'll be here in a week still." Every worker brief that touches art says so.
- **Show, don't tell:** the user decides by looking. Offer A/B options (sound designs, voice takes) in the workshop or dev panel rather than guessing.
- **Say how you know:** tell the user whether something was measured (levels, screenshots, sims) or heard and seen; headless runs can't hear and barely move.
- **Touching another worker's area:** tell the owner what you changed. When the user asks to publish mid-work, publish and say what isn't tested.
- **Status on request:** workers send screenshots of where they are; the lead critiques before the user sees anything and sends weak rounds back.

## 16. Lessons from this build
1. The user's eye is the test: hands, particles, light and sound were all judged by feel. Ship small, look, adjust. "Too much" particles → a gentle drift; scanned hands looked worse than the procedural ones.
2. Hidden helpers break visible things: the door's hidden pair blocked wall portals; unuploaded files hung the page; a missing loader wait caused first-play lag.
3. The host is part of the platform: test under its CSP and file rules.
4. Never stack headless browsers; never `rm` with globs from a shell (it is blocked; write to a new folder instead).
5. Voice over SFX needs headroom: duck the music and the hum under lines.
6. Timing reads slower than you think: the user asked for +2 s before the look-round and +2 s before "…and what's that?".
7. Procedural art costs days and reads as fake (clip-art ferns, "gold coin" dapple). Real scanned assets from Sketchfab or Poly Haven get to realism faster.

## 17. Open work (December 2026)
Done since the first draft of this list: the top door (own targets, hard edge, dark fallback, slow close 3 s after arrival), the main room at twice the size (25 × 22 × 12 m), the model viewer and the mixer sidebar in the workshop, the phone notice.
- **Walls and moss** in the enlarged room: masonry variation, wear, stains, depth, "more moss" (Sketchfab first).
- **Environment realism round 2:** real in-engine prototypes behind URL flags in `envproto/` (not paint-overs), warm only, plants that respond to light, water and wind (see 19).
- **Hands:** a claw for large portals and a pinch for small ones (the user's ask); every attempt so far was rejected, so the game-v11 poses stay until a new pose clearly beats them in the workshop.
- **Knife round 4** (palm toward you, wrist turn, lower to stow, the left hand above the floor): `port/KNIFE-NOTES.md`.
- **The 10 s freeze after loading** (v16): the warm-up look-round should fix it; not yet checked on a real GPU. Real WebGPU is untested here (headless WebGPU draws only black frames; everything is checked on the WebGL 2 fallback).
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
| Opening | Slow: +2 s before the look-round, +2 s before "…and what's that?"; "Click to" very faint | anything rushed |
| The door loop | It should feel "like you're walking into another room"; the slab closes "slowly and dramatically" about 3 s after | flicker, a light jump, a portal-looking rim, closing at once, walking back out at the start |
| Assets | "use Sketchfab for things like this… if you create everything yourself we'll be here in a week still" | days of hand-built plants and props |
| Process | Options to compare (A/B in the workshop), screenshots of progress, publish when asked even if partial | being told it's fine without seeing it |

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
| The top door shows a yellow patch, flickers, light jumps on crossing | the view lost the weighted budget some frames; flat fallback colour; overlay missing in views | see 11: `doorTargets`, hard rectangle, 0.012 fallback, near mode, overlay fade |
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

## 20. Numbers that matter
**Movement:** eye 1.62 m (crouch 1.04), jump reach 1.61 m plus a 0.36 m step-up, running jump 6–7 m. Stride 1.4 m walking, 1.7 m running.

**Portals and the door:** `MAX_PORTALS 8`; lure 75% of a normal portal; slow from 9 m, vanish at 3.5 m; drift 0.6–1.8 m, 90 sparks. Door pair `BEYOND 0.6` m past each threshold, slab wait 3.0 s / close 3.8 s, near mode 0.22 m, overlay fade 1.8 s, fallback 0.012.

**The cistern:** 25 × 22 m, 12 m high (`HALL` x 12.6, z 11.2). Floor 0.7, gallery top 4.4, deck 3.9, piers at x ±1.5, ±4.5, ±7.5, ±10.5. Exit `[7.8, 4.4, −11.2]`, entry `[0, 0.7, 11.2]`, each 2.6 × 3.6 m. Lure `[−0.2, 0.7, −2.4]`. Block top 3.2 (2.5 m over the floor). Side chamber: octagon off the east wall, altar top 1.45. Light measured very orange (saturation 0.84–0.86, R/B 4.6–5.3); the polish worker suggested bounce `#efd9c2` and a sky fill `#8aa4b4` at 0.57, but the grade stays warm.

**Hands:** `HANDS_LAYER 15`, useFrame 0.5, fov 70, near 0.05; every vertex ≥ 0.066 m from the eye (knife sequence ≥ 0.14 m); sleeve 0.28 m.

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

**Mixer:** 18 groups, 0–200% in steps of 5; "Copy settings" gives `{"mix":{...}}`; the music's echo follows the Music slider.

**Cost:** about 70 draw calls, 620k triangles, 36 render calls a frame (portal views included). Headless: 1–2 fps on SwiftShader, 0.4 fps under load; a carving bake about 4 min.

**Stair Hall (parked):** L-shaped greybox 18 × 14 × 8 m with a colossal head; the door shuts 5 s after you step off the disc; the portal route arrives with 2.9–3.6 s to spare.
