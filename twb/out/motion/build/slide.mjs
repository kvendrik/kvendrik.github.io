// which standing clips move a boot along the ground without lifting it? node slide.mjs
import {C,m} from './scene.mjs';
const o={};for(const c of Object.values(C.clips)){if(c.extra?.gait||c.gait)continue;
 const n=c.n,fps=c.fps,res=[];for(const s of['l','r']){const F=[];for(let i=0;i<n;i++){const p=m.clipFoot?.(c,i,s);if(p)F.push(p)}res.push(F.length)}o[c.name]=res}
console.log(Object.keys(C.clips).length,Object.keys(C.clips.talkA??C.clips.get?.('talkA')??{}));
