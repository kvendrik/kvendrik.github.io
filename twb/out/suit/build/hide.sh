#!/bin/sh
# how much of the canvas roll the legs hide, 28 to 36 s and 50 s: hide.sh <glb below open/> <tag>, then python3 hidden.py <tag>
cd /tmp/twb
for w in with without; do
X=""; [ $w = without ] && X="A.C.legsOff=0;"
sh tools/heavy.sh node tools/film.mjs "out/suit/build/opening.html?people=0&nofade=1&place=0&raw=1&legs=$1" out/legs/tmp/h.jpg --t 28,28.5,29,29.5,30,31,33,34.5,36,50 --size 640x360 --cols 3 --each out/legs/tmp/h_$2_$w --eval "(()=>{${X}let n=0;A.scene.traverse(o=>{if(!o.isMesh)return;let p=o,q=false;while(p){if(/roll/i.test(p.name))q=true;p=p.parent}if(q){for(const m of [].concat(o.material)){if(m.emissive){m.emissive.setRGB(.7,0,0);m.emissiveIntensity=1;m.emissiveMap=null;m.color.setRGB(0,0,0);m.needsUpdate=true;n++}}}});return n})()" | grep EVAL
done
