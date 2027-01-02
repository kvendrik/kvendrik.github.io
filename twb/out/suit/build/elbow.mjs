import {world,THREE} from '/tmp/twb/out/hands/build/scene/world.mjs';
const A=await world();const v=()=>new THREE.Vector3();
for(let t=0;t<106;t+=3){A.set(t);A.scene.updateMatrixWorld(true);const o=[];for(const s of 'RL'){const g=n=>{const x=A.scene.getObjectByName(n+s);return x?x.getWorldPosition(v()):null};const u=g('upper'),f=g('forearm'),h=g('hand');const a=f.clone().sub(u).normalize(),b=h.clone().sub(f).normalize();
const hand=A.scene.getObjectByName('twist'+s);const zz=new THREE.Vector3(0,0,1).transformDirection(hand.matrixWorld);const fb=A.scene.getObjectByName('forearm'+s);const zf=new THREE.Vector3(0,0,1).transformDirection(fb.matrixWorld),xf=new THREE.Vector3(1,0,0).transformDirection(fb.matrixWorld);
o.push(s+' elbow '+(Math.acos(a.dot(b))*57.3).toFixed(0).padStart(4)+' down in twist z '+(-zz.y).toFixed(2)+' in forearm z '+(-zf.y).toFixed(2)+' x '+(-xf.y).toFixed(2))}console.log(t,o.join('   |   '))}
