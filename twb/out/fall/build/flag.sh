#!/bin/sh
# Garrow is hit at the flag, in the real place. sh flag.sh out.jpg "bone[:way[:seed]]" times fov [WxH] [cols] [look x,y,z offset from him] [smoke x,z]
# Uses a copy of view/men.html in which the spot where he smokes, the way of the fall and the seed can be given.
O=/tmp/twb;cd $O
python3 - <<'P'
s=open('view/men.html').read().replace("'../src/","'../../../src/")
s=s.replace("if(q.has('alarm'))alarm(","if(q.has('smoke')&&G){const g=G.garrow,y=g.where(400).yaw,[x,z]=q.get('smoke').split(',').map(Number);M.remove(g);G.garrow=M.add({kind:'garrow',garrow:true,seed:5,tempo:1.06,name:'garrow',at:[x,z],face:[x+30*Math.sin(y),z+30*Math.cos(y)],t0:340,do:[{stay:null,for:3},{stay:'unmask',rate:1.08},{stay:'lighter',rate:1.04},{stay:'smoke',for:600}]})}if(q.has('alarm'))alarm(",1)
s=s.replace("speed:600,seed:7,t:X.t}","speed:600,seed:N('seed',7),how:q.get('how')||undefined,t:X.t}")
open('out/fall/build/flag.html','w').write(s)
P
IFS=: read B W S <<X
$2
X
exec timeout 170 sh tools/heavy.sh node tools/film.mjs "out/fall/build/flag.html?garrow=331&both=1&look=garrow&hit=422.5,$B,garrow&fov=$4&how=$W&seed=${S:-7}&${7:-y=.6}${8:+&smoke=$8}" "$1" --t "$3" --size ${5:-480x400} --cols ${6:-4}
