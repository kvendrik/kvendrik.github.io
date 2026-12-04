---
name: portal-rooms
description: Everything an agent needs to build, extend or recreate "Portal Rooms", a hyper-real first-person portal game that runs in the browser (three.js WebGPU + TSL, React Three Fiber, esbuild). Start here, then follow SKILL.md.
---

# Portal Rooms

A man wakes in a buried Maya cistern, finds a small two-coloured portal on the floor, gains the power to throw portals, and uses them to reach a door high on the gallery, which leads him back into the same room.

- Play: https://kvendrik.com/portals/
- Workshop (play and tune every sound, the music and the feel; "Copy settings"): https://kvendrik.com/portals/workshop/
- Credits and licences: https://kvendrik.com/portals/credits.md

It is built on Adam Chernick's Codevember 2026 Day 29 "Portal" (MIT): https://github.com/acher249/codevember-2026/tree/main/29-portal

## Read in this order

| File | What it is |
| --- | --- |
| [SKILL.md](https://kvendrik.com/portals/llms/SKILL.md) | **The how-to.** Recreate the game from scratch in 12 steps, the loop for making a change, and the rules that save hours. Follow it top to bottom. |
| [RESEARCH.md](https://kvendrik.com/portals/llms/RESEARCH.md) | **The reference.** How the original works (renderer, portals, rooms, sound, post), every source and technique, then how our game is built: the beats, a source map, the techniques we added, hosting, assets, testing, lessons and open work. SKILL.md tells you which section to read when. |
| [MODELS-SKILL.md](https://kvendrik.com/portals/llms/MODELS-SKILL.md) | **Making 3D models and the hands that hold them.** Choosing a route (find, generate, build in code, restyle), Nano Banana reference images, image to 3D (TRELLIS.2), cleanup, TSL materials, the ceremonial knife's method, first-person hands and held objects, checks and licences. |
| [DECISIONS.md](https://kvendrik.com/portals/llms/DECISIONS.md) | **Every decision the user made, in their words, in order,** with what replaced what. Read it before changing anything the player sees or hears. |
| [LEVEL.md](https://kvendrik.com/portals/llms/LEVEL.md) | The cistern level: its layout, heights, routes, light and rounds of changes. |
| [CHARACTER-FEEL.md](https://kvendrik.com/portals/llms/CHARACTER-FEEL.md) | Camera bob, landing, crouch and breathing, with sources. |
| [KNIFE-NOTES.md](https://kvendrik.com/portals/llms/KNIFE-NOTES.md) | The knife pickup, inspect and put-away sequence. |

## Source

The full source is in the site's repository: https://github.com/kvendrik/kvendrik.github.io/tree/main/portals

- `src/` is the game and the workshop; `src/ours/` holds the systems we added; `src/29-portal/` and `shared/` hold the Codevember code (marked `// Port:` where changed).
- `tools/` holds the test harness (headless Playwright), the release script and the asset scripts.
- To build it: `npm ci` in `portals/`, then the two esbuild commands in SKILL.md step 2.

## Sending a performance trace

- In the game, add `?fps` to the address (or press I) for a small readout: frame rate, the 1% low, draw calls and the resolution step.
- In the workshop, the meter at the top of the sidebar shows the same numbers and a sparkline of recent frames. **Record**, play through the part that stutters, then **Stop**.
- **Download** saves `portals-trace-YYYYMMDD-HHMM.json.gz`: each frame's time, where you stood and looked, the room and story step, draw calls, the resolution step, open portals, and flags for portal casts, door crossings, shader builds, texture uploads, long main-thread tasks, a hidden tab and a free cursor. A header gives the browser, the GPU as the browser names it, the screen, the build and the workshop settings in use. **Copy summary** puts a short text version on the clipboard instead.
- Nothing is uploaded: the file and the summary only go where you send them.
- To read one: `python3 tools/trace.py <file>` prints per-room stats and the spikes, and plots frame time over time and a top-down map of where it was slow.

## Licences

- **Code:** MIT. Our code is © 2026 Koen Vendrik (`portals/LICENSE`). The Codevember parts it is built on are © 2026 Adam Chernick (`LICENSE-codevember.txt`).
- **Assets:** every asset is listed with its author and licence in `credits.md`. Most are CC0 (Poly Haven, ambientCG, Freesound); some models are CC BY and need the credit kept. Don't reuse an asset without its credit line.
- **Voice:** the voice lines were generated with ElevenLabs (voice "James", `eleven_v4`) on a paid plan. They are part of this game, not a voice pack: don't reuse them.
- **Valve:** the name and the central idea (two linked portals, orange and blue) come from Valve's Portal and Portal 2. This is a non-commercial, educational fan experiment, not affiliated with, sponsored or endorsed by Valve Corporation; Portal and Valve are trademarks of Valve Corporation. No Valve code, art, sound or text is used.
- Bring your own API keys for asset sources (Sketchfab, ElevenLabs). Never put a key in code or in a repository.
