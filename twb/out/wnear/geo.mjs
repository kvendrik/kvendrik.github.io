import {world,THREE} from '../hands/build/scene/world.mjs';const A=await world({});const C=A.C,S=A.S;
const box=(o,pick)=>{const P=o.geometry.attributes.position,b=new THREE.Box3(),v=new THREE.Vector3();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);if(!pick||pick(v))b.expandByPoint(v)}return[b.min.toArray().map(x=>+x.toFixed(3)),b.max.toArray().map(x=>+x.toFixed(3))]};
for(const k of ['rifle','roll','radio','hands','legs'])C.G[k].scene.traverse(o=>{if(o.isMesh)console.log(k,o.parent.name,o.name,o.material.name,o.geometry.attributes.position.count,o.position.toArray().map(x=>+x.toFixed(3)).join(),'s',o.scale.x.toFixed(5),JSON.stringify(box(o)),o.material.type,o.isSkinnedMesh?'skin':'')});
for(const t of [10,45,50,60,68,76,90])console.log(t,'rifle',S.at(t)&&C.S.w('rifle').elements.map(x=>+x.toFixed(3)).join());
console.log('eye',C.EYE,'ground',[-.8,-.4,0,.4,.8].map(x=>[0,-.6,-1.2,-1.8,-2.4].map(z=>C.ground(x,z).toFixed(3)).join(' ')).join('\n'));process.exit(0)
