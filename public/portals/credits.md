# credits

A first-person portal game made in the browser. Everything here is credited: code, models, textures, sounds, voice and the work that inspired it.

Portal Rooms is a non-commercial, educational experiment: it is free, has no ads and is not sold or promoted. Its name, its two linked portals and their orange and blue come from Valve's **Portal**; see Valve below. It is offered as is, without any warranty: see the Disclaimer at the end.

Code: MIT, © 2026 Koen Vendrik; built on Codevember 2026 Day 29 'Portal' © 2026 Adam Chernick (MIT). Assets keep their own licences, listed below.

## Code
- **Codevember 2026, Day 29 "Portal"** by Adam Chernick — the original game this began as: its portal rendering, jelly rims, rooms, post-processing and engine. MIT License (see LICENSE-codevember.txt). https://adamwebsite.com/codevember/29-portal/ · https://github.com/acher249/codevember-2026
- **three.js** (MIT), **React** and **React DOM** (MIT), **React Three Fiber** (MIT), **esbuild** (MIT).
- Also bundled, all MIT: zustand, its-fine, suspend-react, react-use-measure, scheduler, use-sync-external-store.
- **DialKit** by Josh Puckett (MIT) — the workshop's control panels. https://github.com/joshpuckett/dialkit
- Fonts (the workshop): **Inter** by The Inter Project Authors and **JetBrains Mono** by The JetBrains Mono Project Authors — SIL Open Font License 1.1 (assets/fonts/LICENSE-inter.txt, assets/fonts/LICENSE-jetbrains-mono.txt).
- Everything added since (the hands and their animation, the story, the cistern and its rooms, the door loop, wading, sound design, music, carvings): written for this project with Claude.

## 3D models
- **Apollo Belvedere** (`assets/cistern/apollo.gltf.json`): "Apollo Belvedere" by Rigsters (sketchfab.com/rigsters), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — simplified to 60% of its triangles, textures re-encoded to 1k JPEG; converted to glTF JSON with embedded data-URI buffers. https://sketchfab.com/3d-models/apollo-belvedere-9b67614ab3f9422d9f6c88fb4fdd60cc
- **Torso of Dionysos** (`assets/cistern/torso.gltf.json`): "Marble torso from a statue of Dionysos" by Thomas Flynn (sketchfab.com/nebulousflynn), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — simplified to 60%, textures re-encoded to 1k JPEG; converted to glTF JSON with embedded data-URI buffers. https://sketchfab.com/3d-models/marble-torso-from-a-statue-of-dionysos-de078950bd474c73bb6cd7e1cf31de9b
- **Olmec head** (`assets/stairhall/olmec_head.gltf.json`): "Olmec Head" by rmark (sketchfab.com/rmark), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — simplified to 25% of its triangles (meshoptimizer), texture re-encoded to 1k JPEG, converted to glTF JSON with an embedded data-URI buffer, its colour greyed in the game. https://sketchfab.com/3d-models/olmec-head-ee3dbc67de9c44e59fe6be774510e8f7
- **Tláloc mask** (`assets/cistern/tlaloc_mask.gltf.json`): "tlaloc mask" by franchus, Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — converted to glTF JSON. https://sketchfab.com/3d-models/tlaloc-mask-997aed9787a5445dabfb6ca954cb0de8
- **Lion head** (`assets/cistern/lion_head.gltf.json`): "lion_head" by Tina, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — decimated to 40%; 1k textures, re-encoded to 512 px JPEG, embedded in .gltf.json. https://polyhaven.com/a/lion_head
- **Ceramic vase** (`assets/cistern/antique_ceramic_vase_01.gltf.json`): "antique_ceramic_vase_01" by James Ray Cock, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — 1k textures, re-encoded to 512 px JPEG, embedded in .gltf.json. https://polyhaven.com/a/antique_ceramic_vase_01
- **Broken column set** (`assets/cistern/columns.gltf.json`): "Broken Medieval column set" by Sousinho (sketchfab.com/sousinho), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — textures re-encoded to 512 px JPEG; converted to glTF JSON with embedded data-URI buffers. https://sketchfab.com/3d-models/broken-medieval-column-set-962ed874cf9a4db5bc5405584c29b664
- **Medieval brazier** (`assets/cistern/brazier.gltf.json`): "Medieval Brazier" by Sky_Hunter (sketchfab.com/Sky_Hunter), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — textures re-encoded to 512 px JPEG; converted to glTF JSON with embedded data-URI buffers. https://sketchfab.com/3d-models/medieval-brazier-cff29e533e3a4298a5d112cf7bb2558c
- "Shabby Knife" by Hesoyam (sketchfab.com/soup110), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — https://sketchfab.com/3d-models/shabby-knife-c057c08a4d3d4b6aa6f50b39eb1d81ec
  **Ceremonial knife** (`models/knife_ceremonial.gltf.json`): restyled (new blade, engraved silver bolster, carved handle); blade, bolster and carvings modelled from code (knifeStyle.ts)
  **Shabby knife (the scan)** (`models/knife.gltf.json`): converted to glTF JSON
- **Ornate dagger** (`assets/cistern/ornate_medieval_dagger.gltf.json`): "ornate_medieval_dagger" by Sofia Pahaoja, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — 1k textures, re-encoded to 512 px JPEG, embedded in .gltf.json. https://polyhaven.com/a/ornate_medieval_dagger
- "Ground moss fores square 2k" by 3dhdscan (sketchfab.com/3dhdscan), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — https://sketchfab.com/3d-models/ground-moss-fores-square-2k-8b5699d30035485c9564035bb4458a91
  **Ground moss** (`assets/cistern/ground_moss.gltf.json`): simplified to ~1.5k triangles, textures re-encoded to 1k JPEG, its packed AO map dropped; geometry simplified (meshoptimizer), textures resized and re-encoded, converted to glTF JSON with embedded data-URI buffers
  **Ground moss (dressing)** (`assets/29-portal/dressing/groundmoss.gltf.json`): converted, textures resized (256-1024 px, metal/rough maps dropped)
- **Fallen stone** (`assets/cistern/fallen_stone.gltf.json`): "Rock Scan - 13" by Loic Norgeot (sketchfab.com/norgeotloic), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — textures re-encoded to 512 px JPEG, its packed AO map dropped; geometry simplified (meshoptimizer), textures resized and re-encoded, converted to glTF JSON with embedded data-URI buffers. https://sketchfab.com/3d-models/rock-scan-13-8ffb23ed14824fc29f53dde52398e22b
- **Beech fern** (`assets/cistern/beech_fern.gltf.json`): "Realistic Beech Fern Plant | Games | Film" by 3D Environment Artist Shop (sketchfab.com/3d-artist-shop), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — textures re-encoded to 512 px, colour kept as PNG for its cut-out; geometry simplified (meshoptimizer), textures resized and re-encoded, converted to glTF JSON with embedded data-URI buffers. https://sketchfab.com/3d-models/realistic-beech-fern-plant-games-film-adf1e8832cf74a8a94c98792fa1d9088
- **Fern (dressing)** (`assets/29-portal/dressing/fern.gltf.json`): "Realistic HD Common polypody fern (43/55)" by PlantCatalog (sketchfab.com/PlantCatalog), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — converted, textures resized (256-1024 px, metal/rough maps dropped). https://sketchfab.com/3d-models/realistic-hd-common-polypody-fern-4355-891b474098c54e8db9d5fb07b372e2c9
- **Fern grass (dressing)** (`assets/29-portal/dressing/ferngrass.gltf.json`): "fern grass 02" by POLYSCAN (sketchfab.com/POLYSCAN3D), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — converted, textures resized (256-1024 px, metal/rough maps dropped). https://sketchfab.com/3d-models/fern-grass-02-93d1f6a261e24b8394d0ea41cf985ef9
- **Ivy (dressing)** (`assets/29-portal/dressing/ivy.gltf.json`): "Ivy" by Daniel Gryningstjerna (sketchfab.com/dangry), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — converted, textures resized (256-1024 px, metal/rough maps dropped). https://sketchfab.com/3d-models/ivy-d8991bd2a8c84e96b15a721a833bd4c3
- **Moss rock (dressing)** (`assets/29-portal/dressing/mossrock.gltf.json`): "Moss Rock 14 (Free) Rock Pack Vol.2" by Kless (sketchfab.com/klessgyzen), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — converted, textures resized (256-1024 px, metal/rough maps dropped). https://sketchfab.com/3d-models/moss-rock-14-free-rock-pack-vol2-f612d3d436784570a19893e89c94019f
- **Rocks (dressing)** (`assets/29-portal/dressing/rocks.gltf.json`): "Lowpoly Rocks - Free Download" by Loïc Norgeot (sketchfab.com/norgeotloic), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — converted, textures resized (256-1024 px, metal/rough maps dropped). https://sketchfab.com/3d-models/lowpoly-rocks-free-download-c5da5675001f4bec9ecfbc8343453417
- **Sticks (dressing)** (`assets/29-portal/dressing/sticks.gltf.json`): "Lowpoly Sticks - Free Download" by Loïc Norgeot (sketchfab.com/norgeotloic), Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — converted, textures resized (256-1024 px, metal/rough maps dropped). https://sketchfab.com/3d-models/lowpoly-sticks-free-download-ca6179af591c417fb4a124f605b6e63d

## Voice
- AI-generated speech, made with ElevenLabs (https://elevenlabs.io), voice "James – Deep, Raspy and Grim", model eleven_v4, on a paid plan, which includes a commercial licence.
  **“What is this place?”** (`sounds/voice-place.mp3`)
  **“…and what's that?”** (`sounds/voice-that.mp3`)
  **“Ugh… ugh… what was that?”** (`sounds/voice-discover.mp3`)
  **“Oh… oh.”** (`sounds/voice-marvel.mp3`)
  **“Huh. … That's weird.”** (`sounds/voice-weird.mp3`)
  **“What… is this…?”** (`sounds/voice-whatis-a.mp3`)
  **“What is this?”** (`sounds/voice-whatis-b.mp3`)

## Textures
- **Dirty Concrete** (`assets/29-portal/dirty_concrete_*, assets/29-portal/1k/dirty_concrete_*`): "Dirty Concrete" by Rob Tuytel, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — 1k copies made offline (portal/1k).
- **Concrete Pavement** (`assets/29-portal/concrete_pavement_*, assets/29-portal/1k/concrete_pavement_*`): "Concrete Pavement" by Charlotte Baglioni, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — 1k copies made offline (portal/1k).
- **Oak Veneer 05** (`assets/29-portal/oak_veneer_05_*, assets/29-portal/1k/oak_veneer_05_*`): "Oak Veneer 05" by Jenelle van Heerden, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — 1k copies made offline (portal/1k).
- **Red Brick 03** (`assets/29-portal/red_brick_03_*, assets/29-portal/1k/red_brick_03_*`): "Red Brick 03" by Rob Tuytel, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — 1k copies made offline (portal/1k).
- **Granite Tile** (`assets/29-portal/granite_tile_*, assets/29-portal/1k/granite_tile_*`): "Granite Tile" by Charlotte Baglioni, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — 1k copies made offline (portal/1k).
- **Coast Sand Rocks 02** (`assets/29-portal/coast_sand_rocks_02_*, assets/29-portal/1k/coast_sand_rocks_02_*`): "Coast Sand Rocks 02" by Rob Tuytel, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — 1k copies made offline (portal/1k).
- **Sand 01** (`assets/29-portal/sand_*, assets/29-portal/1k/sand_*`): "Sand 01" by Rob Tuytel, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — 1k copies made offline (portal/1k).
- **Bark Brown 02** (`assets/29-portal/bark_brown_02_diff_1k.jpg, bark_brown_02_nor_gl_1k.jpg`): "Bark Brown 02" by Rob Tuytel, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — 1k copies made offline (portal/1k).
- **Moss003** (`assets/29-portal/moss_diff_1k.jpg`): "Moss003", ambientCG (https://ambientcg.com), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/).
- **large_sandstone_blocks** (`assets/cistern/large_sandstone_blocks_*, assets/cistern/1k/large_sandstone_blocks_*`): "large_sandstone_blocks" by Rob Tuytel, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — re-encoded (JPEG q82/q88) and downsized for the 1k set. https://polyhaven.com/a/large_sandstone_blocks
- **large_sandstone_blocks_01** (`assets/cistern/large_sandstone_blocks_01_*, assets/cistern/1k/large_sandstone_blocks_01_*`): "large_sandstone_blocks_01" by Rob Tuytel, Poly Haven (https://polyhaven.com/license), CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — re-encoded (JPEG q82/q88) and downsized for the 1k set. https://polyhaven.com/a/large_sandstone_blocks_01
- **Carvings (sun, procession, fret, glyphs)** (`assets/carvings/ (17 files)`): "Carvings" by Portals, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — our own designs, drawn procedurally by port/tools/carvings.py and carvelib.py (no image traced or copied). Inspired by pre-Columbian sculpture (the Mexica Sun Stone, Yaxchilan's lintels, Mitla's step frets). The glyphs are invented and say nothing. Maps: _nor_gl = OpenGL normal; _hac = R height, G ambient occlusion, B convexity (0.5 flat).

## Sound
- **Portal hum** (`sounds/hum.mp3`): "Magic Portal Hum" by Qvantor, Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — loudness-normalised with ffmpeg. https://freesound.org/s/880775/
- **Portal whoosh** (`sounds/whoosh.mp3`): "Ramon's Sexy Sub Drop 6000" by IV_Studios_666, Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — loudness-normalised with ffmpeg. https://freesound.org/s/346316/
- **Footsteps** (`sounds/steps/dry-01..12.mp3, grit-01..08.mp3, wet-01..12.mp3`): Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — the HQ MP3 previews were downloaded, single steps cut out, cleaned (high-pass, fades, tone matched across the set, loudness matched, slightly pitched down for weight) and re-encoded as mono MP3. dry: boot heel-and-toe on concrete and stone; grit: leather on gritty concrete, high-passed at 1.4 kHz, with a fast decay; wet: splashes in shallow water, high-passed at 110 Hz. Each file's cut: sounds/steps/CREDITS-steps.txt.
  "Footsteps over water puddle." by felix.blume — https://freesound.org/people/felix.blume/sounds/413933/ (wet-*)
  "footsteps on surfaced road in boots" by Frigus_XIII — https://freesound.org/people/Frigus_XIII/sounds/456428/ (dry-03.mp3)
  "Footsteps Leather Concrete (male, leather sole on gritty concrete)" by Kinoton — https://freesound.org/people/Kinoton/sounds/546827/ (grit-01..08.mp3)
  "Walking through puddle" by NachtmahrTV — https://freesound.org/people/NachtmahrTV/sounds/553238/ (wet-*)
  "Footsteps_Mountain_Boots_Rock_Walk_Sequence_Mono.wav" by Nox_Sound — https://freesound.org/people/Nox_Sound/sounds/558472/ (dry-*)
  "Footsteps - Stone, Rock, Concrete, Cement" by SecureSubset — https://freesound.org/people/SecureSubset/sounds/813622/ (dry-*)
  "Splashing Footsteps Shallow Water" by ChristopherJngs — https://freesound.org/people/ChristopherJngs/sounds/861369/ (wet-02.mp3)
  "Splashing Stomps Impacts Shallow Water" by ChristopherJngs — https://freesound.org/people/ChristopherJngs/sounds/861370/ (wet-01.mp3)
  "Footsteps on Old Concrete Slabs" by SiriusS19YT — https://freesound.org/people/SiriusS19YT/sounds/868548/ (dry-04.mp3, dry-07.mp3, dry-10.mp3)
- **Breath and body** (`sounds/breath/ (41 files)`): Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — single breaths, rustles and pops cut out with ffmpeg, high-passed, faded, levelled and re-encoded as mono MP3.
  "Man breathing regularly then faster" by exe2be — https://freesound.org/s/512741/ (soft-*)
  "Male_Breath_Fast_Loop_Stereo.wav" by Nox_Sound — https://freesound.org/s/554907/ (heavy-*)
  "Male Breathing Exhale Grunts.wav" by gtrempe — https://freesound.org/s/444726/ (deep-in-01..03.mp3, deep-out-01..03.mp3, grunt-01..04.mp3)
  "Clothes movements (walking foley)" by xkeril — https://freesound.org/s/788342/ (cloth-01..08.mp3)
  "Cracking joints.wav" by lucantunes — https://freesound.org/s/390962/ (knee-01..03.mp3)
- **Wading** (`sounds/wade/wade-01..15.mp3, stir.mp3`): Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — wade-01..15 cut, filtered and levelled; stir a loop cut from its recording.
  "Wading in Shallow Water.wav" — https://freesound.org/s/342932/ (wade-01..15.mp3)
  "Walking through water" — https://freesound.org/s/627004/ (stir.mp3)
- **Cistern drips** (`sounds/cistern/drip-01..12.mp3`): "Water Dripping in Cave.wav", Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — cut, filtered and levelled. https://freesound.org/s/177958/
- **Lion heads pouring** (not published) (`sounds/cistern/spout.mp3`): "small fountain", Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — cut, filtered, levelled and looped. https://freesound.org/s/415027/
- **Brazier fire** (not published) (`sounds/cistern/fire.mp3`): "Fire Crackling 01.wav", Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — cut, filtered, levelled and looped. https://freesound.org/s/181563/
- **Cistern ambience** (`assets/cistern/cistern_ambience.mp3`): Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — a 48 s loop: cut, filtered, levelled, crossfaded into a seamless loop and normalised to -27 LUFS (tools/cistern_amb.py).
  "Wind, window moan howl soft, very slow tonal shifts" by TRP — https://freesound.org/s/713996/
  "Water Dripping in Cave.wav" — https://freesound.org/s/177958/
  "Fountain or water tap in monastery.wav" — https://freesound.org/s/442539/
  "forest_ambience_steady_breeze_summer_sweden_leaves_light_wind" — https://freesound.org/s/460178/
- **Stair Hall ambience** (`assets/stairhall/stairhall_ambience.mp3`): Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — a 48 s loop (from CC0-only searches): cut, filtered, levelled, crossfaded into a seamless loop and normalised to -27 LUFS (tools/stairhall_amb.py).
  "RoomTone2.wav" — https://freesound.org/s/482878/
  "AMBLM wind interior howling stronger.wav" — https://freesound.org/s/202519/
  "Droplets in a cave" — https://freesound.org/s/177031/
  "Spring Birds 2019 (processed loop)" — https://freesound.org/s/471891/
- **Finding the power** (`sounds/discover/ (21 files)`): Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/).
  Gripping fist — https://freesound.org/s/704921/ (clench_grip_704921.mp3)
  Heartbeat — https://freesound.org/s/21409/ (pulse_heartbeat_21409.mp3)
  Knuckles cracking — https://freesound.org/s/449608/ (clench_knuckles_449608.mp3)
  Light electric crackle — https://freesound.org/s/238597/ (tremor_crackle_238597.mp3)
  Magical mirror blast — https://freesound.org/s/814051/ (burst_mirror_blast_814051.mp3)
  Sparkle burst — https://freesound.org/s/880771/ (burst_sparkle_880771.mp3)
  Humming magical orb — https://freesound.org/s/670641/ (glow_orb_hum_670641.mp3)
  Magic fireflies — https://freesound.org/s/875330/ (glow_fireflies_875330.mp3)
  Cloth rustle — https://freesound.org/s/19291/ (turn_cloth_19291.mp3)
  Power down — https://freesound.org/s/169994/ (fade_power_down_169994.mp3)
  Options board: burst cinematic — https://freesound.org/s/177242/ (burst_cinematic_177242.mp3)
  Options board: burst spell — https://freesound.org/s/814946/ (burst_spell_814946.mp3)
  Options board: clench bone — https://freesound.org/s/147993/ (clench_bone_147993.mp3)
  Options board: clench leather — https://freesound.org/s/704770/ (clench_leather_704770.mp3)
  Options board: fade apparition — https://freesound.org/s/532213/ (fade_apparition_532213.mp3)
  Options board: fade power down — https://freesound.org/s/159399/ (fade_power_down_159399.mp3)
  Options board: glow gleam chime — https://freesound.org/s/351408/ (glow_gleam_chime_351408.mp3)
  Options board: pulse focus energy — https://freesound.org/s/519415/ (pulse_focus_energy_519415.mp3)
  Options board: pulse slomo heart — https://freesound.org/s/250965/ (pulse_slomo_heart_250965.mp3)
  Options board: tremor electric — https://freesound.org/s/187363/ (tremor_electric_187363.mp3)
  Options board: tremor electricity — https://freesound.org/s/398274/ (tremor_electricity_398274.mp3)
- **Stone doors** (`sounds/door/grind-open.mp3, grind-shut.mp3, slab-close.mp3`): "Stone Slab Door Grinding - Heavy Rock Scrape (Mono)", Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — grind-open.mp3: 5.55-7.05 s; grind-shut.mp3: 6.05-6.75 s; both high-passed at 45 Hz, low-passed, faded and loudness-matched (-20 LUFS). slab-close.mp3 (the cistern's entry slab sliding shut, slowly): 4.95-8.80 s of the same recording, high-passed at 40 Hz, low-passed at 6.5 kHz, faded and loudness-normalised (-19 LUFS). The thud and the settling after it are synthesised. https://freesound.org/s/844329/
- **The found knife** (`sounds/knife/ (15 files)`): Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — the HQ MP3 previews were cut, high- and low-passed, faded, levelled (each cut's loudest 100 ms at -22 dBFS RMS, peaks under -3 dBFS) and re-encoded as mono MP3. Each file's cut and use: sounds/knife/CREDITS-knife.txt.
  "Clothing rustles" by trettfilms — https://freesound.org/s/128233/ (crouch-cloth.mp3, sleeve-turn.mp3)
  "Rubbing against clothing.ogg" by qubodup — https://freesound.org/s/172586/ (stow-rub.mp3)
  "knife cling" by sgarrison2127 — https://freesound.org/s/178079/ (edge-ring.mp3)
  "Scraping Stone" by dslrguide — https://freesound.org/s/321488/ (grab-scrape.mp3)
  "sfx_pukajuci klb_cracking joints-02.wav" by bajko — https://freesound.org/s/387897/ (knee-crack.mp3)
  "pulling out a sword or knife and putting it back" by JoeDoe22 — https://freesound.org/s/462579/ (blade-in.mp3)
  "Clothing: Rustling 2 (Phone out of Pocket)" by Sheyvan — https://freesound.org/s/476804/ (pocket-slide.mp3)
  "knife_pick_up 01.wav" by ShadowSilhouette — https://freesound.org/s/489756/ (lift-off.mp3)
  "searching through pockets and patting self down.wav" by sidequesting — https://freesound.org/s/540849/ (pat.mp3, pat-soft.mp3)
  "Sigh - man - voice - breath in nose - breath out mouth" by ValentinPetiteau — https://freesound.org/s/569568/ (breath-in.mp3, breath-out.mp3)
  "metal_polyhedron_scrape.wav" by nellylongarms — https://freesound.org/s/627523/ (thumb-rust.mp3)
  "Small Metal or Stone Item" by qubodup — https://freesound.org/s/743260/ (rust-tick.mp3)
- **The old knife's grip** (not published) (`sounds/knife/ (4 files)`): Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — the HQ MP3 previews were cut, high- and low-passed, faded, levelled (each cut's loudest 100 ms at -22 dBFS RMS, peaks under -3 dBFS) and re-encoded as mono MP3. Each file's cut and use: sounds/knife/CREDITS-knife.txt.
  "Rubber_squeaks.aif" by kbnevel — https://freesound.org/s/119852/ (grip-squeak.mp3, grip-creak.mp3, grip-settle.mp3)
  "patting metal.wav" by vestibule-door — https://freesound.org/s/669712/ (weigh-catch.mp3)
- **Candidate sounds (the workshop)** (`sounds/cand/ (6 files)`): Freesound, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) — loudness-normalised with ffmpeg.
  "Forcefield Hum 2" by Zeraora — https://freesound.org/s/812392/ (hum_b.mp3)
  "Sliding Trailer Woosh" by qubodup — https://freesound.org/s/171255/ (whoosh_a.mp3)
  "Teleport" by LilMati — https://freesound.org/s/441225/ (teleport.mp3)
  "Basic Fire whoosh" by LookIMadeAThing — https://freesound.org/s/260554/ (fire_whoosh.mp3)
  "Shine Chime" by Qvantor — https://freesound.org/s/879797/ (chime.mp3)
  "room tone, big hall, heavy ventilation hum, extremely sparse people.wav" by be_a_hero_not_a_patriot — https://freesound.org/s/509477/ (roomtone.mp3)

## Inspiration
- **Codevember 2026, Day 29 "Portal"** by Adam Chernick — the look, the portals and the start of it all.
- **Portal** and **Portal 2** by **Valve** (2007, 2011) — the source of this game's name and its central idea: two linked portals you place on walls and walk through, coloured orange and blue, and the puzzle of using them to reach what you can't. https://www.valvesoftware.com · https://store.steampowered.com/app/400/Portal/
  Portal Rooms is a non-commercial, educational fan experiment in homage to that work. It is not affiliated with, sponsored or endorsed by Valve Corporation. Portal and Valve are trademarks of Valve Corporation. No Valve code, art, sound or text is used.
- **Prince of Persia** and **Tomb Raider** — ancient rooms, light and reaching high places.
- **Pre-Columbian art and architecture** — the Mexica Sun Stone, the Yaxchilán lintels, Mitla's step frets, Maya corbel vaults; drawings by Alfred Maudslay and Frederick Catherwood (public domain).
- **Real places** — cenotes of the Yucatán, the Basilica Cistern in Istanbul, Palenque.
- **Evan Wallace's WebGL Water** — a reference for the water. https://madebyevan.com/webgl-water/
- Asset libraries that make this possible: **Poly Haven**, **ambientCG**, **Freesound**, **Sketchfab**.

## Disclaimer
- **As is.** Portals is a free, non-commercial, educational experiment. It is offered as is, without warranty of any kind, express or implied. You play it, use its code and follow its docs at your own risk. To the fullest extent the law allows, its author is not liable for any loss or damage that comes from using it, including to your computer, browser or data.
- **Health.** It is a first-person 3D game with camera motion, bright flashes and sudden loud sounds. If you get motion sickness or have photosensitive epilepsy, don't play it; stop if you feel unwell.
- **Hardware.** It renders a full 3D scene in your browser and can use a lot of graphics memory. On some computers it may run slowly or make the browser stop responding.
- **Other people's work.** Every third-party asset belongs to its author and is used under the licence named on this page. Those licences, not this page, decide how you may reuse it: check them before you reuse anything. Names and trademarks belong to their owners; mentioning them doesn't imply any affiliation or endorsement.
- **Made with AI.** Much of the code, the voice and some assets were made with AI tools (Claude, ElevenLabs). They may contain mistakes.
- **Not advice.** The docs for agents (llms.md and the files it links to) describe how this game was made. They are not professional advice and come with no guarantee that they will work for you. Use your own API keys and follow each service's terms.
- **Takedown.** If you think something here uses your work without the right permission or credit, open an issue at https://github.com/kvendrik/kvendrik.github.io/issues and it will be fixed or removed.
