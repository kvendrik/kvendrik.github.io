# The shot: feel and sound (27 December, evening)

The person who ordered the game: "review the sniping sounds and feel. Make it super realistic and satisfying. Review how Hitman and MW do sniping mechanics and sounds."

## What we learn from them (principles only; copy no sound, no picture, no number, no name)
- Modern Warfare (2019), from interviews with its sound team: a shot is not one sound but layers: the first hard transient, the mechanics of the weapon, low end, and the tail that depends on the place; layers are exchanged by surroundings and stance; the hammer or striker is its own small sound before the shot; reflections come back from real walls with their real delay; every weapon was recorded again with its suppressor; each weapon gets one trait of its own. Animation: weight and small active movements also when nothing happens, reload differs with a round left or none, parts move separately.
- Hitman: calm and control. Holding the breath is a resource of a few seconds (3 to 5 s) and is the ritual before the shot; time can slow while aiming; suppressed shots are quiet and people understand only seconds later what happened; the pleasure is one precise action with a clear result.
- Studies on what makes a hit satisfying: anticipation, impact, recovery, each clearly separate; sound and picture exactly together; the confirmation is seen, not told by a hit marker.

## Our shot, second by second (.308 with suppressor, lying, bipod, 268 m; bullet FLY .35 s, sound back from the station .79 s)
- BEFORE: sway made of real causes: breathing (4 to 5 s, a slanting eight), heartbeat (small upward ticks, about 66 a minute, faster after Garrow comes out), fine tremor, and pushes of the wind (the same gust as in WIND.md). Hold breath: he breathes out, the sway dies in .6 s, the wind gets muffled, the heart is heard, the edge of the picture darkens a little, the picture draws in by a few percent; up to 5 s, then tremor grows and he has to breathe (a gasp). Mouse and finger: fine aiming slower at high zoom, no acceleration, no lag.
- TRIGGER: a tiny metallic click of the striker, then at once the shot: no delay between tap and shot on any device.
- 0 to 60 ms: the picture jumps: hard kick back and up with a touch of roll, the dark ring of the eyepiece closes in as a crescent (his eye leaves the axis), very short blur. The gas lifts loose snow in front of the muzzle: soft grey veil in the lower part of the scope that the wind takes to the right. No flash.
- 60 to 320 ms: the rifle comes down again by its own weight on the bipod, slightly past, settles: BEFORE the bullet lands the scope is back near the aim, so that the player sees his own hit. The trace: for a moment one sees the shimmering wake of the bullet run up and curve down with the wind to the target (very faint, like heated air; stronger in the cold morning light).
- 350 ms, the hit: seen first and in silence: dust and cloth fibres off the coat, the cloth ripples, then the body follows (fall.js); in snow a spray, on rock dust and splinters, on the sign the plate jumps and turns and frost flies.
- 1.14 s: the sound of the hit arrives: dull thud of a hit body, clang of the sign, dry smack on stone, soft in snow.
- The rolling echo: crack of the bullet thrown back by the rock wall left (about .5 s), right (about .8 s), the station (1.6 s), far valley (2.5 to 5 s), wider and duller each time.
- BOLT: starts at .55 s, but as long as the fire button is still held he stays on the target and works the bolt only when it is let go (at most 1.5 s). Four separate movements with their sounds: up, back (the case flies out, a small bright "ting", steam, falls into the snow), forward (round slides in), down. The scope moves with them: rolls half a degree, drifts off a little, comes back. Ready 1.35 s after it began. Last round: bolt stays open, magazine change with its own rhythm.
- THE ONE SHOT at Garrow: time slows to about .45 from the click to the hit, sound goes deep and dull, then all comes back with the sound of the hit. Only there, never else.
- They shoot back: first the sharp crack of the bullet passing (snap), stone splinters and snow beside the scope, then .4 s later the duller report from the station.

## Rules
- No hit markers, no score, no red flashes. Everything can be explained by a real cause.
- Touch players: the fire button reacts on touch down; where the phone allows it, a short vibration.
- Owners: SHOT-FEEL: src/play.js, src/scope-lines.js (or a new src/scope.js), small hooks in view/play.html, src/opening.js, src/impact.js. SHOT-SOUND: src/play-sound.js, sfx/, voice/sfx, new `sfx/build/`.
- ElevenLabs sound effects cost credits: at most 1,500 credits in total for all sounds, one take each, never call again to retry; look at a generation with spectrum and loudness curve.
