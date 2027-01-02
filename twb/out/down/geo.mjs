// sizes of the parts, in the axes of their model; and where things stand at given times
import {world,THREE} from '../hands/build/scene/world.mjs';
const A=await world({}),C=A.C,S=C.S;const box=(o,inv)=>{const b=new THREE.Box3();const v=new THREE.Vector3();o.traverse(m=>{if(!m.isMesh)return;const P=m.geometry.attributes.position,M=inv.clone().multiply(m.matrixWorld);for(let i=0;i<P.count;i+=3){v.fromBufferAttribute(P,i).applyMatrix4(M);b.expandByPoint(v)}});return b};
const f=b=>[b.min,b.max].map(p=>p.toArray().map(x=>+x.toFixed(3)).join(' ')).join('  ..  ');
A.set(90);A.scene.updateMatrixWorld(true);
for(const g of ['rifle','radio','cartridge','roll']){const r=C.G[g].scene,inv=r.matrixWorld.clone().invert();console.log('==',g);const seen=[];r.traverse(o=>{if(o===r)return;if(o.isBone)return;const b=box(o,inv);if(!b.isEmpty())console.log('  ',o.name.padEnd(28),f(b))})}
console.log('ground',[[.03,-1.28],[.03,-.625],[-.36,-1.03],[-.33,-.80],[.2,-.6],[.03,-.45],[-.3,-.5],[.22,-.91]].map(([x,z])=>`${x},${z}: ${C.ground(x,z).toFixed(3)}`).join('  '),'dy',C.dy);
process.exit(0)
