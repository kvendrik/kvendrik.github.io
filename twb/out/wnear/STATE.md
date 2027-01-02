# WINDNEAR, state
Done and installed (2 January, 13:35): src/smoke.js, src/wind-near.js, in src/opening.js `near` and a list of breaths (`exhale`) after C is filled. Pictures are built by out/wnear/build/cloth.py and wisps.py (python of /tmp/twb-extra/menvenv).
My camera: `sh out/wnear/go.sh name WxH columns "9..9.875:8,31p0" [js] [crop w:h:x:y, only with 2 or more columns] [&cam=x,y,z&to=x,y,z&fov=]` -> shots/wn/name.jpg; "31p0" = same moment without near wind (smoke, breath and snow off the rocks stay: they are src/smoke.js), "31p3" = three times as strong. WebGPU: `sh tools/heavy.sh node tools/gputest.mjs out.jpg "opening.html?dpr=1&tex=512&people=0&nofade=1&t=31.5" 3`.
Switches: A.near.power (0 off), A.near.scope (0..1.5).
Points of the nets: one attribute `windK` of 4 bytes (x how free, y edge); every net with a canvas material must have it.
Weak: trousers move very little; breath is hardly seen except when he speaks (59 to 61 s); scope streaks very faint; no powder that blows off the sleeve, cord of the radio does not tremble; script time above .5 ms while he smokes, a jump in time costs about 50 ms once; fronts 64.3, 78, 83.2, 89.6 and 101.6 not filmed in rows.
