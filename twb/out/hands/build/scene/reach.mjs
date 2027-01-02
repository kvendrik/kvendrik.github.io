// how far a hand is out of reach of its arm, and how much the wrist bends: node reach.mjs <src> <from> <to> [step]
import {world} from './world.mjs';const [src,a,b,st='.1']=process.argv.slice(2),A=await world({src});let w={R:[0],L:[0]},rows=[];
for(let t=+a;t<=+b+1e-6;t+=+st){A.set(t);for(const s of ['R','L']){const o=(A.arm[s].info.over||0)*100;if(o>w[s][0])w[s]=[+o.toFixed(1),+t.toFixed(2)];if(o>.5)rows.push(`${s}${t.toFixed(1)}:${o.toFixed(1)}`)}}
console.log('worst cm',JSON.stringify(w),rows.join(' '));
