// The rubbing thumb: finger angles and hand place for a few spots on the rear glass. Fingers stay on the tube, the hand rolls round it a little, the thumb does the rest.
import fs from 'node:fs';import {world,THREE} from '../hands/build/scene/world.mjs';import {cma} from '../hands/build/scene/cma.mjs';
const log=console.error;console.error=()=>{};const A=await world({});console.error=log;const C=A.C,V=(...a)=>new THREE.Vector3(...a),D=Math.PI/180;
const j=JSON.parse(fs.readFileSync('out/down/wipe2.json')),H=new THREE.Matrix4().fromArray(j.H),arm=A.arm.R;
const pt=(M,W,b,p)=>V(...p).applyMatrix4(W[b]).applyMatrix4(M),PAD=[0,.011,-.0085];const W0=arm.fk(j.pose),pad0=pt(H,W0,'thumb3',PAD),n0=V(0,0,-1).transformDirection(W0.thumb3).transformDirection(H);console.log('pad',pad0.toArray().map(v=>v.toFixed(4)),'normal',n0.toArray().map(v=>v.toFixed(2)));
const ix=['index3','middle3'].map(b=>[b,pt(H,W0,b,PAD)]);
const hand=(r,x,y)=>new THREE.Matrix4().makeTranslation(x,y,0).multiply(new THREE.Matrix4().makeRotationZ(r*D)).multiply(H),pose=th=>({...j.pose,thumb:j.pose.thumb.map((v,i)=>v+th[i])});
const res={};for(const[x,y]of [[-.012,.006],[.012,.006],[-.012,0],[.012,-.001],[-.010,-.006],[.011,-.007]].map(([a,o])=>[a*.65-o*.76,a*.76+o*.65])){
  const f=(v,tell)=>{const M=hand(v[5],v[6]/1000,v[7]/1000),p=pose(v),W=arm.fk(p),q=pt(M,W,'thumb3',PAD),n=V(0,0,-1).transformDirection(W.thumb3).transformDirection(M);let c=((q.x-x)*1000/.5)**2+((q.y-y)*1000/.5)**2+((q.z-pad0.z)*1000/.3)**2+(1-n.dot(n0))*60;for(const[b,p0]of ix){const d=pt(M,W,b,PAD);const r=Math.hypot(d.x,d.y)-Math.hypot(p0.x,p0.y);c+=(r*1000/1)**2+((d.z-p0.z)*1000/3)**2}c+=v.slice(0,5).reduce((s,a)=>s+(a/14)**2,0)+(v[5]/12)**2+(v[6]/4)**2+(v[7]/4)**2;return tell?{q:q.toArray().map(k=>+(k*1000).toFixed(1)),n:n.dot(n0).toFixed(2),c}:c};
  let b=null;for(const s of [1,2,3]){const r=cma(f,[0,0,0,0,0,0,0,0],[8,8,8,8,8,8,3,3],{evals:6000,ms:3000,seed:s,sigma:.5});if(!b||r.f<b.f)b=r}console.log(x.toFixed(4),y.toFixed(4),b.f.toFixed(1),JSON.stringify(f(b.x,1)),b.x.map(v=>+v.toFixed(1)).join(','))}
process.exit(0)
