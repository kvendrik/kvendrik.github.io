#!/bin/sh
# reads the heights of the snow and the places of roll and radio out of the running scene into build/snow.npz
cd /tmp/twb
sh tools/heavy.sh node tools/film.mjs "view/opening.html?nofade=1" out/props/work/heights.jpg --t 30 --size 160x90 --cols 1 --eval '(()=>{const P=window.A.P,C=window.A.C,o={ROLL:C.ROLL.elements,R1:C.RADIO1.elements,wide:[],roll:[],r1:[],r2:[]};o.R2=C.RADIO2.elements.slice();o.c1=[C.RADIO1.elements[12],C.RADIO1.elements[14]];o.c2=[C.RADIO2.elements[12],C.RADIO2.elements[14]];const r=v=>Math.round(v*1e5)/1e5;for(let j=0;j<=140;j++)for(let i=0;i<=130;i++)o.wide.push(r(P.height(-1.3+i*.02,-1.5+j*.02)));for(let j=0;j<=90;j++)for(let i=0;i<=130;i++){const v=C.V(-.70+i*.01,0,.45-j*.01).applyMatrix4(C.ROLL);o.roll.push(r(P.height(v.x,v.z)))}for(const[k,[x,z]]of [["r1",o.c1],["r2",o.c2]])for(let j=0;j<=80;j++)for(let i=0;i<=80;i++)o[k].push(r(P.height(x-.2+i*.005,z-.2+j*.005)));return o})()' > out/props/work/heights.txt 2>&1
P=/tmp/twb-extra/models/venv/bin/python
$P - <<'EOF'
import json,numpy as np
s=open('out/props/work/heights.txt').read(); d,_=json.JSONDecoder().raw_decode(s[s.index('EVAL')+5:]); m=lambda k:np.array(d[k]).reshape(4,4).T; R=m('ROLL')
np.savez('out/props/build/snow.npz',roll=np.array(d['roll']).reshape(91,131)-R[1,3],ROLL=R,R1=m('R1'),R2=m('R2'),c1=np.array(d['c1']),c2=np.array(d['c2']),wide=np.array(d['wide']).reshape(141,131),r1=np.array(d['r1']).reshape(81,81),r2=np.array(d['r2']).reshape(81,81))
EOF
