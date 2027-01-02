// does the sliced search find the same wall as three.js? node --import ./out/motion/build/hook.mjs [--import ./out/shot/devhook.mjs] out/shot/walls.mjs
import {P,fake} from '../../../test/scene.mjs';import * as THREE from 'three/webgpu';import {play} from '../../../src/play.js';
P.root.updateWorldMatrix(true,true);const S=[];P.root.traverse(o=>{if(o.isMesh&&/^st_(?!paint|lamp)/.test(o.name))S.push(o)});const eye=new THREE.Vector3(.03,.22,-.63),G=play({P,M:fake(),eye});console.log('new play:',!!G.mind);
const R=new THREE.Raycaster;R.near=20;let a=0,b=0,bad=0,s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;G.M.list.length=0;
for(let i=0;i<60;i++){const t=P.points.terrace.clone().add(new THREE.Vector3((rnd()-.5)*110,(rnd()-.4)*30,(rnd()-.5)*30)),d=t.sub(eye).normalize();let q=performance.now();R.set(eye,d);const w=R.intersectObjects(S,false)[0];a+=performance.now()-q;q=performance.now();const h=G.trace(eye,d);b+=performance.now()-q;if(!w!==!h||w&&(Math.abs(w.distance-h.D)>.01||w.object.name!=='st_'+h.name)){bad++;console.log(w?.distance,w?.object.name,h?.D,h?.name)}}
console.log('three',(a/60).toFixed(1),'ms, ours',(b/60).toFixed(1),'ms, different',bad);process.exit(0)
