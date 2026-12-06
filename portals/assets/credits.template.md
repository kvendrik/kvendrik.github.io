<!-- The template of credits.md. tools/credits.mjs fills each "assets:" line below with the asset catalogue's entries
     for that section (port/assets/registry.json, the entry's "credits" field) and writes out/credits.md and ws/credits.md.
     Edit the prose here, and an asset's credit in the registry; never edit credits.md by hand (the release refuses a
     credits.md that differs from what this makes). This comment is not copied. -->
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
<!-- assets: models -->

## Voice
<!-- assets: voice -->

## Textures
<!-- assets: textures -->

## Sound
<!-- assets: sounds -->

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
