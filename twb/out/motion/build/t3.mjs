import './hook.mjs';import fs from 'node:fs';
const m=await import('../../../src/men.js'),{run,rest,judge}=await import('./measure.mjs');
const b=fs.readFileSync(new URL('../clips.glb',import.meta.url)),M=m.readClips(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));rest(M,m.fk);
const p=new m.Plan(M,{seed:4,at:[0,0],yaw:1.5,t0:0,gait:'walkA',do:[{stay:null,for:1},{go:[[5,0]],enter:'slipHobble',gait:'walkA'},{stay:'slipHobble'},{go:[[12,0]]}]});p.until(20);const t=p.seg[2].t0;
const F=run(M,p,t-.05,t+.05,()=>0,1/60);const N=['pelvis','','','spine3','','head','','','','','','','','handR','hipL','kneeL','ankleL','ballL','hipR','kneeR','ankleR','ballR'];for(const f of F)console.log(f.t.toFixed(3),f.type,[0,3,5,13,14,15,16,17,18,19,20,21].map(i=>N[i]+' '+f.J[i].map(x=>(x*100).toFixed(1)).join(',')).join(' | '));
