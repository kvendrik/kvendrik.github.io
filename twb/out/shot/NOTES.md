# The shot: numbers and reasons (src/marksman.js, src/play.js, src/scope-lines.js)
1 milliradian (mrad) = 27 cm at the station (268 m). A man's coat is 1.9 mrad wide and 6 mrad high, the ski sign 2.2 mrad, one wind mark 2.5 mrad. A bullet lands within about 1 mrad of a man's middle line.

## What moves the scope before the shot (mrad, half width of what one sees)
| cause | breathing | breath held | end of breath | why |
|---|---|---|---|---|
| breath, up and down | 0 to -1.3, 4.4 s, .30 s rest at the top | 0 | 2.1 x deeper, 1.9 x faster, calm again in 3 s | the chest lifts the stock, the muzzle dips; in the rest after breathing out it stands almost still |
| breath, sideways | -.2 to +.5 (slanting eight) | 0 | | |
| heart | tick of .10 upwards, two parts (.055 and .21 s) | .15 | .31 | 66 a minute, 92 when Garrow stands there |
| muscles, slow drift | .40 x .30 | .04 x .03 | + .3 | |
| tremor, 8 and 9 Hz | .028 | .014 | .17 | |
| gust at the ledge (the same gust() as all else) | up to -.55 to the right, trembling .2 to .4 | x .55 | | leans on rifle and shoulder |
Turning while the breath is held is 1.8 times finer (x .55). Zoom: one point of finger or mouse = the same way in the picture at every zoom.

## The shot (seconds after the click; the trigger reacts on touch / mouse DOWN, in that very event)
0 shot, sound, knock of the phone. .045 highest point (about 9.5 mrad up, +-.5 sideways, 1.2 degrees of roll), the ring of the eyepiece comes in from below. .15 down again, .18 a little too low (-.9), .35 within .5 mrad of where it was: the hit is seen. Between the shot and 1.9 s after it the red light of the wind mark is off: it lies exactly on the hit. Veil of snow before the muzzle: thickest at .03 to .15, blown off to the right in 1.5 to 2 s. Wake of the bullet: at most 1.2 mrad over the line of sight at a quarter of the way, 2.5 mrad to the right for each wind mark at the end.
.35 hit (FLY). 1.14 its sound. .55 bolt up, .72 back (case, steam), 1.34 forward, 1.60 down, 1.85 ready: he listens with the bolt open. Finger still on the trigger: he stays on the target, up to 1.5 s; then 1.50 up, 1.67 back, 1.98 forward, 2.24 down, 2.49 ready. Pressed up to .18 s too early: the next shot breaks by itself as soon as the bolt is closed.
Last round: bolt up, back, magazine out +.80, new one in +2.10, tap +2.43, forward +2.84, down +3.10, ready +3.45 (after the bolt began). By hand with rounds left: 2.15 s.
One shot at Garrow: game runs at .45 from the click to the hit (only if the bullet will pass within 1.3 m of him, he stands at the flag, beat 'out'), then back to 1 in .5 s. All that moves asks the clock of the game (G.took()).
After a shot the scope stays where it is for 1.75 s after the hit, also when the story wants to show something else: he sees and hears what he did.
## What is seen where
- src/scope-lines.js: one quad (tube, soft edge with a breath of brown, lines, marks, shadow of the eyepiece = eye off the axis `ex, ey` or too far `far`, darker edge while the breath is held), a veil quad, up to 44 soft bits in one net, the wake of the bullet (a ribbon in the world). The last three are only drawn while they are there.
- the brass case and its steam: view/play.html, `brass()`: a few page elements moved by the browser, because src/look.js draws only the round middle of the picture.
- a man who is hit: cloth dust in front of his coat (I.cloth, size 1.5), and the bullet goes on into the snow behind him (I.snow, size .5, at most 16 m behind). fall.js moves him from the same step on.
- what went wrong ("That was not Garrow") is told 1.1 s after it is seen.
