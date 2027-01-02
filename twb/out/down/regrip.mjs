import fs from 'node:fs';import {world,THREE} from '../hands/build/scene/world.mjs';const log=console.error;console.error=()=>{};const A=await world({});console.error=log;const C=A.C,V=(...a)=>new THREE.Vector3(...a);
const q0=n=>C.find('rifle',n).quaternion.clone();C.clip('rifle','capsOpen',0);const c0=q0('capRear');console.log('cap',[...Array(15)].map((_,i)=>{const t=.05+i*.01;C.clip('rifle','capsOpen',t);return t.toFixed(2)+':'+(q0('capRear').angleTo(c0)*57.3).toFixed(0)}).join(' '));
A.set(94.6);const M=C.node('roll','round1_mesh'),e=M.elements;console.log('mesh origin',e.slice(12,15).map(v=>v.toFixed(4)),'z',e.slice(8,11).map(v=>v.toFixed(2)));
const j=JSON.parse(fs.readFileSync('out/down/pick1.json')),H=new THREE.Matrix4().fromArray(j.H);
const flat=C.look(V(e[12],e[13],e[14]),V(-e[8],-e[9],-e[10])),hand=M.clone().multiply(H),gP=hand.clone().invert().multiply(flat),gR=C.inHand('R','roundPinch','grip');
const pads=(p)=>{const W=A.arm.R.fk(p),f=b=>V(0,.011,-.0085).applyMatrix4(W[b]);return[f('thumb3'),f('index3').add(f('middle3')).multiplyScalar(.5)]};
const ax=(g)=>{const m=g.elements;return V(m[8],m[9],m[10]).normalize()};
for(const[n,g,p]of [['pick',gP,j.pose],['round',gR,C.pose('roundPinch')]]){const[a,b]=pads(p);const line=b.clone().sub(a);console.log(n,'pads apart',(line.length()*1000).toFixed(0),'line',line.normalize().toArray().map(v=>v.toFixed(2)),'axis',ax(g).toArray().map(v=>v.toFixed(2)),'mid along',(()=>{const I=g.clone().invert();return a.clone().add(b).multiplyScalar(.5).applyMatrix4(I).toArray().map(v=>(v*1000).toFixed(0))})())}
const r=ax(gP).cross(ax(gR));console.log('turn axis',r.normalize().toArray().map(v=>v.toFixed(2)));process.exit(0)
