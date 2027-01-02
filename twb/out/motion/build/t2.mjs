import './hook.mjs';import fs from 'node:fs';
const m=await import('../../../src/men.js'),{run,rest,judge}=await import('./measure.mjs');
const b=fs.readFileSync(new URL('../clips.glb',import.meta.url)),M=m.readClips(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));const R=rest(M,m.fk);
console.log('rest foot',R.P[16].map(x=>x.toFixed(4)),'ball',R.P[17].map(x=>x.toFixed(4)),'ankle->ball',R.P[17].map((x,i)=>(x-R.P[16][i]).toFixed(4)));
const p=new m.Plan(M,{seed:1,at:[0,0],yaw:Math.PI/2,t0:0,gait:'walkA',do:[{stay:null,for:1},{go:[[6,0]]},{stay:null,for:2}]});p.until(9);const s=p.seg[1];
console.log('L plants',s.F[0].map(e=>[e.on,e.off,e.x,e.z,e.yaw*57.3,e.amp].map(x=>+x.toFixed(2)).join(' ')));
const F=run(M,p,2.6,4.2,()=>0,.05);for(const f of F)console.log(f.t.toFixed(2),f.type,'L down',f.down[0],'heel',f.heel[0].map(x=>x.toFixed(3)).join(' '),'ballpt',f.sole[0].map(x=>x.toFixed(3)).join(' '),'joint',f.ball[0].map(x=>x.toFixed(3)).join(' '),'err',f.err.toFixed(4));
