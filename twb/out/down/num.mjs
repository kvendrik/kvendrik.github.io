// prints a fitted hold as JS: node out/down/num.mjs wipe2 cap2 pick1
import fs from 'node:fs';import {THREE} from '../hands/build/scene/world.mjs';
for(const n of process.argv.slice(2)){const j=JSON.parse(fs.readFileSync(`out/down/${n}.json`)),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();new THREE.Matrix4().fromArray(j.H).decompose(p,q,s);const r=(a,k)=>'['+a.map(v=>+v.toFixed(k)).join(',')+']';console.log(`${j.name}:{p:${r(p.toArray(),4)},q:${r(q.toArray(),4)},f:{${Object.entries(j.pose).map(([k,v])=>k+':'+r(v,1)).join(',')}}},`)}
process.exit(0)
