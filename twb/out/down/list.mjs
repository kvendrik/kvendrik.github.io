import {world,THREE} from '../hands/build/scene/world.mjs';
const A=await world({}),C=A.C;A.set(90);for(const g in C.G){const r=C.G[g].scene;const m={};r.traverse(o=>{if(o.isMesh)m[(o.isSkinnedMesh?'S ':'')+o.name+' / '+o.material.name+(o.visible?'':' HIDDEN')+(o.morphTargetInfluences?' morph':'')]=(o.geometry.index?.count||0)/3});console.log(g,JSON.stringify(m,null,0))}
console.log(Object.keys(C.G),C.legsOff);process.exit(0)
