// do the men walk through the cover drums before the alarm? (they should stand there from the start)
import {C,P,map,fake,m} from './scene.mjs';
for(const cut of[true,false]){const M=fake();m.terraceMorning(M,P);m.garrowComesOut(M,P,331,{cut});const D=m.coverDrums(M,P);for(const x of M.list){if(x.opt.roof)continue;let d=9,w='';for(let t=60;t<384;t+=.05){if(x.opt.show&&(t<x.opt.show[0]||t>x.opt.show[1]))continue;const h=x.where(t);D.forEach((q,i)=>{const e=Math.hypot(h.x-q.x,h.z-q.z);if(e<d){d=e;w=`drum ${i} at ${t.toFixed(0)} s`}})}if(d<1.2)console.log('cut',cut,x.name,d.toFixed(2),w)}}
