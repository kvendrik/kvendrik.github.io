import {world,THREE} from '../hands/build/scene/world.mjs';const A=await world({});const C=A.C,S=A.S;
C.G.rifle.scene.traverse(o=>{if(['scope','rifle','stock','body'].includes(o.name))console.log(o.name,o.type,o.position.toArray(),o.parent.name)});
let m;C.G.rifle.scene.traverse(o=>{if(o.material?.name==='clothTape')m=o});const P=m.geometry.attributes.position;const h={};for(let i=0;i<P.count;i++){const z=P.getZ(i),r=Math.hypot(P.getX(i),P.getY(i)),k=Math.round(z*100);h[k]=Math.max(h[k]||0,r)}console.log(Object.entries(h).sort((a,b)=>a[0]-b[0]).map(([k,r])=>k+':'+(r*1000).toFixed(0)).join(' '));
for(const t of [6,44,46,50,56,62,66,69,80,100]){S.at(t);const M=C.node('rifle','scope');console.log(t,[[0,0,-.18],[0,0,0],[0,0,.18]].map(p=>new THREE.Vector3(...p).applyMatrix4(M).toArray().map(x=>x.toFixed(2)).join()).join(' | '),'eye',C.head(t).elements.slice(12,15).map(x=>x.toFixed(2)).join())}
console.log(C.ROLL.elements.slice(12,15),'exhale',JSON.stringify(C.exhale));
const J=C.J;for(const s of['R','L']){S.at(8);console.log(s,'hand',new THREE.Vector3(0,.08,0).applyMatrix4(S.w(s)).toArray().map(x=>x.toFixed(3)).join(),'cig',new THREE.Vector3(0,0,-.045).applyMatrix4(S.w('cigarette')).toArray().map(x=>x.toFixed(3)).join())}
console.time('S');for(let i=0;i<100;i++){S.at(4+i*.01);S.w('cigarette')}console.timeEnd('S');process.exit(0)
