#!/bin/sh
# sh make.sh [name] : builds name.glb (without a name: families.glb) in 8 seconds and tells the triangles of all 31
cd "$(dirname "$0")"; NAME=${1:-families} ../../../../models/venv/bin/python people.py 2>&1 | grep -i "error\|triangles" | cut -c1-120 | tee ../tmp/tri.txt
cd ../../..; node --import ./test/hook.mjs -e "const{WHO}=await import('./src/families-crowd.js');const t={};(await import('node:fs')).readFileSync('out/families/tmp/tri.txt','utf8').split('\n').forEach(l=>{const m=l.match(/ (\d) triangles (\d+)/);if(m)t['p'+(+m[1]+1)]=+m[2]});console.log('all 31:',WHO.reduce((a,w)=>a+t[w.k],0))"
