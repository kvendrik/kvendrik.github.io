# Portal Rooms: the user's decisions, in order

Every decision the user made about the game, in their words, with what it became and whether it still stands. Read it before you change anything the player sees or hears: a later line can reverse an earlier one, and the reversals matter as much as the decisions. Builds are the local git tags in `port/` (`game-vN`, `workshop-vN`); the day is December 2026.

**Status:** **kept** = in force; **→** = replaced by a later decision (follow the arrow); **parked** = asked for, then put on hold by the user; **open** = asked for, not done yet.

## The reversals at a glance

| Topic | How it went | Where it ended |
| --- | --- | --- |
| Hands | procedural → scanned "Rigged hand" (Sketchfab) → tuned fists and holds on the scan → "dude the hand looks fucking worse wtf" | procedural hands, poses as of game-v11; the scan is not shipped |
| First-portal "Wow" | after the first placement → the first time he *holds* a portal → after the first step through → back to the first hold | first hold, about 2 s in, "Oh… oh", louder than at first |
| Power portal (the lure) | small orange on the floor (hall) → "very small" two-colour on an altar → on a platform in the water → "bigger and put it on the floor" → "normal portal size" → "75% the size" | two-colour, 75% of a normal portal, flat on the floor in the oculus light |
| The power's particles | swirl round you ("too much", "the particles swirling around you is too much") | a gentle drift 0.6–1.8 m toward you |
| Hints | top right, smaller → bottom centre | bottom centre, square key cap |
| Water | pool, channel, fountain heads, rain → "remove the fountain and water entirely" | water only in the side chamber |
| Altar | an altar → "remove the altar… a platform in the water" → in the side chamber, "a bit lower and just be a block" | a single plain block in the side chamber |
| The default room | "the only room i care about is the default" (the Hall) → "make cistern the default room pls" | the cistern; `#hall` keeps the old room |
| Music | compose two more options → "forget about the music design actually" | the generative pieces stay in the workshop; parked |
| Next level | Stair Hall greybox, then detail → "leave the Stair Hall fixes for now" | parked |
| Look | cooler paint-over ideas → "I also like the warm look we have today better" | warm only |

## Day 1: the port and the first story (Dec 1 to the morning of Dec 2, up to game v9)

| The user said | What it became | Status |
| --- | --- | --- |
| "can you reverse engineer and copy this into a claude artifact please. i wanna play around with this idea" (Codevember Day 29 "Portal") | A port of the MIT source; game and workshop as private drafts | kept |
| "make sure it looks as realistic as the game I referenced"; "i need you do work hard on this and make sure its hyper realistic" | The quality bar for everything | kept |
| "lets start by removing all UI from the screen and making the music low volume and mysterious and calm" | No UI, quiet generative music | kept |
| "clicking on the screen should take my cursor so i can look around when i move it" | Pointer lock | kept |
| "during loading only show the bar and the small text below it. no "Portals" or "day x"" | Bare loader | kept (later black, with "Click to play") |
| "the only room i care about is the default"; "the only portal style i care about is the one you show me" | Hall only; Ember edge only | room → the cistern (Dec 2); Ember kept |
| "you should also only be able to place 1 blue and 1 orange portal. if you've placed both you can only take both back by pressing Q again"; "if im spawning a portal and press Q again it goes away" | One orange, one blue; Q dismisses the carried one; Q with both down takes both back | kept |
| "when i spawn a portal and look down it goes into the ground. it should warp to the surface it touches"; "can we remove the dotted line around the portal?" | The carried portal snaps to the surface; no aim line | kept |
| "remove the crosshair in the middle"; "in rest his hands shouldn't be visible" | No crosshair; hands out of view at rest and walking | kept |
| "design hands for the person… do lots of research and design a hyper realistic model" | Hands worker; procedural hands, then the scan was tried | → procedural (Dec 2 night) |
| "please create a seperate artifact where we can work on each 3D model… the portals there, the hands, and all 3D models"; "the page with the 3D models should also include all sound" | The workshop | kept |
| "for now only show the hands in the workshop with the animations and the right lighting" | Hands workshop-first | done; now in the game |
| ""Call one up" is great for any time we take away portals"; "we need a gesture for holding a portal"; "you don't need to see the left hand this much, just a bit" | Take-back uses the summon gesture; a hold gesture; less left hand | kept |
| "we don't need the animation from going through a portal. lets turn that off for now" | No hands on crossing | kept |
| "the footstep sounds are too loud and don't make sense for the ground we walk on"; "it doesn't sound like the walking of a larger male on dusty stone" | Three-layer boots on dusty stone, slower stride | kept (later +3.5 dB) |
| "when the game loads you don't have the portals ability yet. there's a small orange portal on the ground… when you get closer you start walking more slowly… the portal suddenly disappears and the "Finding the power" sequence plays" | The lure and the slow-down | kept |
| "use this for the finding the power sequence. make sure it matches up with the animation well" (an ElevenLabs take) | Voice slices on a timeline | kept |
| "the slowing down of the walking should happen more gradually, the portal should disappear sooner, and there should be a pause, and then the character grunts, and then he gains the power, and then wow what was that. but ample time in between" | Slow from 9 m, vanish at 3.5 m, the beat timeline | kept |
| "the grunts are because its painful. "what was that" is towards himself so lower volume" | Grunts loud and wet; the line quiet and dry | kept |
| "the "Finding the power" is missing sound effects… give me options from Freesound"; "do whatever options you think are best… make sure it feels polished" | Ten CC0 layers on the beats | kept |
| "can we also get a lower sound for placing a portal. this one sounds too cartoon-ish" | No pitch sweeps; weight in 70–250 Hz | kept |
| "after he places a portal for the first time… make him say "Wow""; "The sound I sent is good if you hear "Oh", thats fine" | "Oh… oh" (a "Wow" couldn't be cut from the take) | timing changed, see below |
| "i think the "Wow" should happen the first time he sees himself hold a portal" | Marvel on the first hold | → after the first step through → back to the first hold |
| "After you gain the power a small hint should tell you to press Q"; "after you place the first portal there should be a hint to press Q again"; "a hint after you press Q to place it on a wall by clicking. then to press Q again. and then to step through" | Five hints, one at a time | kept |
| "the hint text could be a bit smaller and be in the top right instead of bottom center" | Top right | → bottom centre (Dec 2 night) |
| "in the game can you add a dev mode please?… ?dev… a small control panel where I can click to see different gestures" | Dev panel | → the workshop sidebar |
| "also when i walk during a hand animation the 3D model jitters" | Hands update after the camera (useFrame 0.5) | fixed |
| "he could look at his hands and say "What is this" under his breath… Give 2 options in the workshop" | Options A "Quiet wonder", B "The pull" in the workshop | not adopted; the game keeps "Finding the power" |
| "make it super solid"; "all of it" | Regression check before every publish | kept |
| "take note of all sites he uses for everything also please. i will later ask you to write a skill"; "deeply research how we did this" | RESEARCH.md, later SKILL.md | kept |

## Day 2: the cistern, the knife, carvings (Dec 2, game v11 at 19:50, game v12 at 20:44)

| The user said | What it became | Status |
| --- | --- | --- |
| Uploaded a knife: "it needs to look old and rusty… one animation is them just holding it… inspecting it… crouching down to pick it up. all need to have amazing sounds" | Knife worker | → restyled ceremonial knife (below) |
| "please put a worker on researching games like Price of Persia and Tomb Raider… to design a new level… It shouldn't be bigger than the one we have now but it needs to look just as mysterious and beautiful and detailed" | The cistern | kept (later enlarged at the user's word) |
| "make sure the rooms the designer is making have multiple levels that you can only get to by good use of the portals" | Floor, block, gallery: heights only portals reach | kept |
| "can you also please compose new music… i like the elements of music but want 2 more options"; "have the music be inspired by the level"; "make it polished and beautiful to listen to" | Three generative pieces | parked: "forget about the music design actually. take what you have and put it in the workshop" |
| "please finish all tasks. don't worry about the knife stuff for now… the level and music design is the highest priority" | Priorities | superseded by later asks |
| "research maya/azteca illustrations… design what a wall could look like with these engraved in it" | Carved panels | kept |
| "make a version of the drawings that look like line carvings into the wall, not 3D drawings into the wall. they also shouldn't look framed" | Line carving is the default | kept |
| "the new level is good! but i need you to figure out how to make the walking in the water sound good and how to show ripples" | Wading sound and wakes | kept (side chamber) |
| "the general flow will be that you find your powers, then find a large stone disc you can stand on which opens a door, then you discover it closes after 5 seconds when you move off the stone, and then you use portals to get to the door in time" | The Stair Hall plan | parked |
| "its the exit yes. when its open a bright light shines through as if its the outside. when you walk through we fade to black and restart the game. the disc works every time. putting something on it is a later thing" | Stair Hall rules | parked |
| "i wanna understand what we're going to do in 3D with very low detail so I can give my OK before committing to the full detail" | Greybox before detail | kept (a rule) |
| "put a worker on building out the Stair Hall Blockout with detail" → "leave the Stair Hall fixes for now" | Built behind `#stairhall` | parked |
| "order the workshop controls a bit better… make the sections collapsible… and a search at the top" | Grouped, collapsible, searchable panel | kept |
| "the new level… should look like its the same building but a completely different room" | Same stone, different space | kept |
| "the rain in the water is great but it should only be below the opening in the roof" | Rain under the holes | → water removed |
| "on the altar is what you walk towards to get your powers. maybe a small portal thats both orange and blue"; "the portal can be very small… it just needs to represent something magical that lights up strongly" | The two-colour lure (`twin`) | kept; size changed |
| "make cistern the default room pls" | The cistern is the start; `#hall` for the old room | kept |
| "When you get close and gain the power the portal particles should move towards you and surround you… give 2 options for the sound design" | Swarm; sound A "Light", B "Fire" | A kept (the default the user liked) |
| "okay its not bad but the particles are too much. remove the altar and just make it a platform in the water… when the portal disappears the particles move towards you slightly" | The drift | drift kept; platform → floor |
| "the fountain water comes out of nowhere? I expect fountain heads that fit the theme"; "you used pipes as decoration which doesn't fit the maya temple theme… you now can't cast portals onto that wall" | No pipes; every wall portal-able | kept; fountain → removed |
| "the exit is also very hidden away… the room should feel a bit more spacious and the upper floor ceiling higher" | Higher roof, clearer gallery | kept |
| "the Q key in the hint looks too rectangular also, a key is square" | 22 × 22 key cap | kept |
| "take the knife model… and see if you can make it fit the style of the game… show me a sprite" (a Damascus reference) | The ceremonial knife | kept |
| "make sure that in Cistern you can place portals on all the large walls… also the ceilings etc so you can get to the door. the door shouldn't be centered but on the right" | Portals on every large face; exit right of centre | kept |
| "the wow when you go through the portal shouldn't be there. i want the wow when you hold the portal for the first time like we had" | Marvel back on the first hold | kept |
| "the particles swirling around you is too much" | Drift only | kept |

## Day 2 night: the dry, looped cistern (to game v15, Dec 3 08:15)

| The user said | What it became | Status |
| --- | --- | --- |
| "tell the polish worker the hands look weird when they're fists… and they look odd when you hold a portal. both of these were much better before" | Pose rollback | kept |
| "the hands you're showing me still look bad. the fists look fake and the pose for holding a portal looks like he's pinching instead of clawing. the pinching makes sense if the portal is small but if the portal is large then not so much" | Claw for large portals, pinch for small | open (attempts rejected) |
| "dude the hand looks fucking worse wtf"; "holding the hand in a fist looks bad and holding a portal looks worse than before" | Procedural hands, game-v11 poses; the scan off | kept |
| "the level also has a lot of sparkling going on?"; "there's these weird specks in the air and it looks broken" | Wind 0.22 → 0.03; motes only in shafts | kept |
| "remove the fountain and water entirely and the wall that the heads sit on" | Dry hall | kept |
| "make the portal that gives powers bigger and put it on the floor" | Lure on the floor | size → 75% |
| "the door at the top should enter into the exact same room. when you walk through it you hear stone moving. when you turn around the door is gone. the character says "Huh. That's weird." under his breath. You can then play the room again" | The door loop | kept |
| "give the room a bit more light by introducing another hole in the roof" | Third roof hole | kept |
| "now that we don't have the water make sure to add a stone block or something. it should almost look like you can jump on it to go towards the door but its too high" | Fallen block, 0.53 m out of reach | kept |
| "put the stone… on the left and level the floor so you don't have the outline of where the water was" | Block on the west; level floor | kept |
| "the upper level has a fire pit model, remove that"; "you added vase models but they look too new, make them look old" | No brazier; aged jars | kept |
| "to the side create a room that has the water and altar we had with the light shining on the altar through the ceiling"; "make sure the 2 rooms don't look alike" | Octagonal side chamber | kept |
| "make the portal that's on the floor that gives you powers normal portal size also" → "could be a bit smaller. like 75% the size it is now" | 75% | kept |
| "move the keyboard hint to the bottom center of the screen" | Bottom centre | kept |
| "the door at the top should look into the same room as the one you're in"; "when you start right now you can look back and walk through the door. that shouldn't be the case. the door at the top looks like a portal… it should just show you the room you're in" | Edgeless, one-way pair; the entry sealed | kept |
| "that altar could look a lot better. could be a bit lower and just be a block" | Block altar, top 1.45 | kept |
| "put a worker on the knife… the player should crouch down to pick up the knife, reach for it, and then inspect it, and then put it away in his pants" | The knife sequence | kept (round 4 open) |
| "okay so the gallery ceiling looks like shit? why does it look like that?" | Laid slabs, lintels, beams | kept |
| "when the game first loads its very laggy… if the loading screen needs to take longer"; "make the loading screen background black" | Loader waits for assets; black | kept |
| "the back wall doesn't seem to accept portals. fix that too" | `landing()` skips seamless portals | kept |
| "I'm wondering if the camera needs to wobble a bit more when you walk and if we can use breathing sounds… I also want to crouch when you hold control" | Head bob, breathing, Control crouch | kept |
| "when you hold Q you should take back portals" | Hold Q takes back | kept |
| "small text (maybe 10px) that's white at like 50% opacity… "Credits""; "actually make it say "credits" in lowercase" | Bottom-right "credits" link | kept |
| "put a worker on coming up with ideas for better environment design… more plants, or better lighting… Make it look realistic" | Env research and paint-overs | kept, as research |
| "make sure to try to use Sketchfab for things like this… if you create everything yourself we'll be here in a week still" | Find before you build | kept (a rule) |

## Day 3: the opening, the door, the release (Dec 3, game v16 and after)

| The user said | What it became | Status |
| --- | --- | --- |
| "When the loading is done the loading bar should slowly fade out. and small "Click to play" text… "Click to" is like 60% opacity and "play" is 95%… black bars top and bottom… softly and in wonder says "What is this place?"… looking in the direction of the portal on the floor… "and what's that?"… This only plays the first time" | The opening cinematic | kept |
| "the "Click to" should be way lower opacity still" | 28% | kept |
| "give it maybe 2 seconds more before" the look-round; "the "and what's that" is too quick. it could use 2 seconds more" | +2 s each | kept |
| "the published version seems to show a portal still. it should just show the room you're in but not with you in it" | No rim; you aren't drawn in the view | kept |
| "the music and sound effects… could be a bit lower volume… give controls… make the dev menu a sidebar" | Workshop sidebar with an 18-group mixer | kept |
| "I like the Cistern Paint-overs but want more screenshots… I also like the warm look we have today better than the colder general vibe" | Warm only | kept |
| "loading v16 shows the loading bar as done and the page crashes for a good 10 seconds" | Warm-up look-round | open: not checked on a real GPU |
| Knife notes: "the left hand disappears in the floor"; "you usually hold it with the open part of the hand towards you"; "you rotate your hand at the wrist to see the other side"; "putting it away doesn't need to show the entire arm" | Round 4 rules (KNIFE-NOTES.md) | open |
| "the final door… flickering in the doorway and when you walk through the light suddenly changes notably. it should feel like you're walking into another room. the door should close more slowly and dramatically… only like 3 seconds our so after" | Slab waits 3.0 s, closes over 3.8 s; light matched | kept |
| "the "wow" when you cast your first portal could be a bit louder" | Louder; the hum ducks under it | kept |
| "the gallery room needs work also. the walls still look like shit"; "the gallery room should be bigger. like twice the size" | 25 × 22 m, 12 m high; wall detail | kept |
| "The Cistern paint-over ideas need more work… More plants… better responsiveness to the environment. Selling the realism is all in the details… keeping the warm look" | Real in-engine prototypes, not paint-overs | open |
| "the workshop should allow me to see 3D models in a environment that's just grey… like a model viewer" | Model viewer | kept |
| "tell the level worker the space could also use more moss" | Moss, Sketchfab first | open |
| "please update the RESEARCH.md file and create a SKILL.md… an agent should be able to recreate the game entirely using the SKILL" | SKILL.md + RESEARCH.md | kept |
| "put this live on kvendrik.com/portals… /workshop… /credits.md… /llms.md the entry point for llms… assets in /assets. make sure all of this is safe to release" | The release layout and audit | kept |
| "if someone is on their mobile phone they can't play the game and we should tell them. prototype that" | Three versions; the user picked "Postcard" | kept |
| "can you write a skill for creating amazing 3D models like the knife… point to it in the llms.md" | MODELS-SKILL.md | kept |
| "go through our entire conversation… make sure everything you've learned is stored"; "no PPI in there of course" | This file; no personal data in any doc | kept |
| "make sure the loading screen is also black. it also crashed my browser when it was done" (the workshop; MacBook Pro M4, Chrome); "no need to take the workshop down" | Memory budget: one room built at a time, pixel cap, 1k normal/rough maps, gradual uploads | kept |
| "make /portals/credits a reflection of /portals/credits.md… a simple blog post with a black bg and white text (like 90% opacity)"; asked for lower opacity, then "actually its fine" | /portals/credits/ built from credits.md at every release; text stays at 90% | kept |
| "credits should come with a disclaimer so im not legally on the hook for anything" | Disclaimer section at the end of credits.md (as is, health, hardware, licences, AI, takedown) | kept |
| "make sure assets have a ? search argument to bust the cache" | ?v=<content hash> on every file (cachebust.mjs + v.js) | kept |
| "when I said the room needs to be 2x the size I meant the room with the altar… leave this because its kind of nice… 1.5x would have been enough" | Hall back to 1.5×; the altar room up to about 1.5× | open |
| The start door "should just look like part of the wall and you should be able to place a portal on it"; no light through its bottom | Plain wall until it opens; portal-placeable | open |
| "when you look through the door on the top floor you see portals you've placed… you shouldn't. the idea is that it looks like you're going to enter the next room but then discover its the same room"; "when you walk through that door there's a flicker… it should feel like you're just entering another room" | Door view hides player portals; seamless crossing | open |
| "make sure its super polished. no light shining through cracks or flicking anywhere"; "the door has these gaps in the 3D models that shine light through" | Seams closed everywhere | open |
| "the dust still has these weird specks" | Real dust: only lit in sun shafts, tiny, soft, desaturated | open |
| "when i press Esc and then click into the game again all of the sudden I'm running" | Clear held keys on pointer-lock change | open |
| "there's a water streaming sound but its unclear where its coming from" | Audit; leftovers removed, the rest positional | open |
| "the hint says 'click to place' even when have pressed Q to remove the portal"; Q then Q: "the portal first disappears and then the hand makes a gesture… frame by frame" | Hint follows state; gesture leads, portal collapses on its beat | open |
| "The light that shines on the portal at the start is so strong that it almost looks like a white circle" | Softer lure light | open |
| "It would be cool if you could scroll to make the portal smaller or bigger while you're casting it" | Scroll to size while casting | open |
| "when he casts a portal for the first time you dim the portal sound so we can hear him speak. don't do that because it sounds unrealistic" | No ducking of the portal sound | open |
| "the game kind of lags sometimes. ensure good FPS throughout" (MacBook Pro M4, Chrome); "in the workshop add a FPS meter"; "record FPS as I play through plus player X,Y,Z positions so i can record and send it to you" | Resolution safety net (steps of 0.9/0.8/0.7 under the 2.2 MP ceiling, back up after a good spell; the tier change only after that); hidden readout `?fps` or I; workshop meter with Record, Download and Copy summary, nothing uploaded; `tools/trace.py` reads a trace | kept; not checked on a real GPU |
| "this looks a bit odd… its too square. i would assume its less shaped and more a free shape" (the floor under the oculus); "this pattern in the room with the altar is weird. it repeats and im not sure what im looking at… it should look like stone"; "and the dust still causes issues" (orange star specks; pink and purple rocks) | Floor: the leaf gobo cuts only the sun (its shadow), not the stone's colour, so the dark square with pale blotches is gone; the moss-free sun patches are lobed, not boxes. Altar room: the plaster and its tiled 1.8 m "continents" removed; bare dark ashlar, each face and vault course offset, streaks running down from the ledges, rising damp. Dust: a sixth of the motes, about a third as bright, soft 4 px blobs, only inside a beam above where it lands; the lure's rim sparks cut further. Rocks: the pink granite scans (fallen roof stones, Lowpoly Rocks chips) drawn in the cistern's limestone; dressing glTFs made valid. Follow-up: the vault's blue bands were the chamber's sky-blue lamp hung inside the vault (world.ts), now a warm bounce off the altar from below the first course; the fallen stones keep the scan's grain and broad light and dark (a coarse mip as the blur), a stronger normal map and a little roughness variation, still no pink. "what is that weird black line in the light?": not a vine or root but NaN pixels from the sun shafts' maths (fx.tsx, and the door view's copy in ours/doorAir.ts): a near-zero divisor along every ray seen along the sun, then an overflowing exp(); clamped, so no line in any room or opening. The start's white flash (coordinator's lead): the entry lamp's pin-point glint in the puddle 2-3 m ahead; the cistern's puddles now keep a twentieth of the lights' highlight (a physical floor, specular intensity in the water only) at roughness 0.16, their traced mirror unchanged (spreading it alone, at 0.3, made a bigger hot blob) | open |
| "i also noticed my screen flashing white somewhere at the start briefly"; "make him look straight ahead and walk a few steps starting all the way at the back wall… looking ahead, walks a few steps slowly and starts looking around and says his line"; on the strip: "looking around should start while he's walking so it doesn't feel to sequenced" | The opening (ours/intro.ts): he starts against the sealed doorway (0.36 m from it, was 0.62), level and straight ahead; still while the black lifts (2.4 s); walks 3.2 m in at an unhurried 1.25 m/s, easing in over 1 s and out over 1.6 s, with the walk's own bob and footsteps (0.72 m steps, 4 footfalls); the look starts lifting up and left after the third step (4.9 s) while he still walks, he stops halfway up it (6.3 s) and says "What is this place?" as he stops (6.2 s); then the same look round (a little wider and higher), settled on the lure at 15 s, controls his at 15.9 s (+3 s on the old 12.9). Skipping stops the walk where it is. White flash: the page is black from the first paint (color-scheme meta) and the canvas is hidden until the loader is ready (out/ and ws/ index.html) | open: the flash not seen on SwiftShader; not checked on a real GPU |
| "walking through the door on the top floor must feel like walking through a normal door"; "in the gallery the doorway flickers weirdly"; "still some panel gaps" (a bright line across the floor at the side chamber's arch); "why does the light stop so abruptly at a doorway" | Door crossing: the door's view gets the sun's shafts (ours/doorAir.ts) so the overlay no longer fades out and back in; its fill raised only where the frame has bounce light (portals.tsx DOOR_FILL.flat); measured at fixed 1/60 s steps, the crossing frame changes no more than a walking frame (status/door-light-*.png). Seams: worn arrises only where both faces are seen, and none against a neighbour or hidden box that covers the edge (shapes.ts), arch boxes lapped into the chamber wall (world.ts, sideChamber.ts); the floor line was the arch floor's worn edge over the lit pool (status/seam2-after.png). Flicker: coplanar faces at the chamber's west wall (x=12.2: arch returns, lintel, beams, trims) recessed 2 cm or lapped in; jitter scan 18605 px / 50 blobs to 0 (status/zfight-*.png). Doorway: the top door's daylight lit its own 0.6 m of reveal, and through the door you see the entry's last 0.6 m, unlit: the light ended in a straight line at the portal. The entry's daylight (cistern.ts) is now on wherever that doorway is seen open (in the door's view; once the slab opens, fading as it shuts), parked out of reach while the slab is shut, strength 19 matched at the seam (status/door-reveal-*.png). Off-centre through the top door (QA 8): the body was let into the wall over the whole portal's width and carried that offset through, into the south wall by the entry; now only within the doorway less the body's radius, and the crossing clamps the offset (index.tsx). Far doorway black in the door's view just before the top door (QA 9): not the near quad (black with it off too) but the WebGL backend's depth, (z/w+1)/2, read as z/w by the air and the door view's shafts, wrong sign with the eye on the bent near plane; now converted (look.ts, ours/doorAir.ts) | done on SwiftShader low tier; High (WebGPU bounce light in the frame, not in the view) not checked |
| "in the workshop please give me UI to an animation like the portal opening or closing and buttons to view it in 0.5x speed and a scrubber so i can slowly scrub through it. the hand and the portal should be seperate layers (think how After effects would do it)"; of three prototypes: "timeline is great!!"; for other animations later, "no need to make that work now" | The animation timeline at workshop/timeline/ (src/timeline, port/TIMELINE.md): the close and the cast as Hand, Portal, Sound and Hint layers in the real game, played at 1x, 0.5x or 0.25x, scrubbed frame by frame, retimed by dragging, copied as edits; one clip file per animation | kept |
| "go through the portal casting animation like we did for the closing animation and ensure it lines up in terms of timing"; Q then Q must answer at once; blue-hold hand particles were orange; "the knuckles look like the skin is loose"; dark purple patches on the left fist | Cast: the hand opens first, the portal specks at f5 and is full at f15, the swell peaks with the claw. Close: shrinks from the first frame, gone in 233 ms, the fist lands just after; Q-Q-Q-Q clean. All values in `CAST_TIMING` (ours/hands.js). Hand glow follows the held portal's colour, but stays warm in the power sequence until the burst (the purple was blue glow in shadow). Knuckles: planar skin-weight split at each finger joint (hands.js procAttributes) | done (hands worker, Dec 4) |
