// Is any part of a glove, or a finger bone, inside the rifle, at any frame?  node check.mjs [--src dir] [--rig rig.json] [--hands hands.glb] [--from 41] [--to 106] [--step .04] [--limit 3]
import {world,THREE} from './world.mjs';import {rifle,Skin,place,dist} from './solid.mjs';
const a=process.argv.slice(2),opt=(k,d)=>{const i=a.indexOf('--'+k);return i<0?d:a[i+1]};
const A=await world({...(opt('src')?{src:opt('src')}:{}),...(opt('rig')?{rig:opt('rig')}:{}),...(opt('hands')?{hands:opt('hands')}:{})}),G=A.C.G,R=rifle(G),sk={R:new Skin(G,'R',7),L:new Skin(G,'L',7)},lim=+opt('limit','5')/1000,step=+opt('step','.04'),rows=[],bones=[];
// bones: points along the middle of every finger part and through the palm; none of them may be inside
const V3=(o,m)=>new THREE.Vector3(...o).applyMatrix4(m),SEG=[];for(const f of ['index','middle','ring','pinky','thumb'])for(const i of [1,2,3])SEG.push([f+i,i<3?f+(i+1):null]);for(const f of ['index1','middle1','palm.ring','palm.pinky'])SEG.push(['hand',f]);
const boneIn=s=>{const b=A.arm[s].b;let w=null;for(const[n,m]of SEG){const a=V3([0,0,0],b[n].matrixWorld),c=m?V3([0,0,0],b[m].matrixWorld):V3([0,.016,0],b[n].matrixWorld);for(let k=0;k<=6;k++){const p=a.clone().lerp(c,k/6),d=dist(R,p.x,p.y,p.z);if(d<-.0005&&(!w||d<w.d))w={d,n,p:dist.last}}}return w};
let frames=0;
for(let t=+opt('from','41');t<=+opt('to','106');t+=step){frames++;A.set(t);A.scene.updateMatrixWorld(true);place(R);if(!G.hands.scene.visible)continue;for(const s of ['R','L']){const w=boneIn(s);if(w)bones.push({t,s,...w});const S=sk[s].move(),bad={};for(let q=0;q<S.n;q++){const d=dist(R,S.out[q*3],S.out[q*3+1],S.out[q*3+2]);if(d<-lim){const k=S.part[q];if(!bad[k]||d<bad[k].d)bad[k]={d,p:dist.last,n:(bad[k]?.n||0)+1};else bad[k].n++}}const n=Object.keys(bad);if(n.length)rows.push({t,s,bad})}}
// runs of time
const runs=[];for(const r of rows){let l=runs.filter(x=>x.s===r.s).pop();if(!l||r.t-l.b>step*2.5){l={s:r.s,a:r.t,b:r.t,m:{}};runs.push(l)}l.b=r.t;for(const k in r.bad){const o=l.m[k];if(!o||r.bad[k].d<o.d)l.m[k]={...r.bad[k],t:r.t}}}
console.log(`${frames} frames, a glove is more than ${lim*1000} mm inside the rifle in ${new Set(rows.map(r=>r.t)).size} of them`);
for(const r of runs)console.log(`${r.s} ${r.a.toFixed(2)}-${r.b.toFixed(2)}  `+Object.entries(r.m).sort((a,b)=>a[1].d-b[1].d).slice(0,7).map(([k,v])=>`${k} ${(v.d*1000).toFixed(0)}mm in ${v.p} @${v.t.toFixed(2)}`).join(', '));
// the same for the bones
console.log(`a finger bone or the palm is inside the rifle in ${new Set(bones.map(r=>r.t)).size} of ${frames} frames`);{const run=[];for(const r of bones){let l=run.filter(x=>x.s===r.s).pop();if(!l||r.t-l.b>step*2.5){l={s:r.s,a:r.t,d:0};run.push(l)}l.b=r.t;if(r.d<l.d)Object.assign(l,{d:r.d,n:r.n,p:r.p,t:r.t})}for(const r of run)console.log(`${r.s} ${r.a.toFixed(2)}-${r.b.toFixed(2)}  ${r.n} ${(r.d*1000).toFixed(0)}mm in ${r.p} @${r.t.toFixed(2)}`)}
