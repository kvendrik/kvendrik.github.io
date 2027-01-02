import {figures} from "./mesh.mjs";const F=figures();

// welded pieces
for(const f of F.filter(x=>x.name==="body").slice(3)){const n=f.pos.length/3,key=new Map,id=new Int32Array(n);for(let i=0;i<n;i++){const k=[0,1,2].map(c=>Math.round(f.pos[i*3+c]*(f.scale||1)*2e3)).join();if(!key.has(k))key.set(k,key.size);id[i]=key.get(k)}const p=Int32Array.from({length:key.size},(_,i)=>i),find=x=>{while(p[x]!==x)x=p[x]=p[p[x]];return x};for(let i=0;i<f.index.length;i+=3){const a=find(id[f.index[i]]);p[find(id[f.index[i+1]])]=a;p[find(id[f.index[i+2]])]=a}
 const g=new Map;for(let i=0;i<n;i++){const r=find(id[i]);if(!g.has(r))g.set(r,{n:0,lo:[9,9,9],hi:[-9,-9,-9]});const q=g.get(r);q.n++;for(let k=0;k<3;k++){q.lo[k]=Math.min(q.lo[k],f.pos[i*3+k]);q.hi[k]=Math.max(q.hi[k],f.pos[i*3+k])}}
 console.log(f.kind,f.name,g.size,[...g.values()].sort((a,b)=>b.n-a.n).slice(0,14).map(q=>q.n+'['+q.lo.map(x=>x.toFixed(2)).join(' ')+' | '+q.hi.map(x=>x.toFixed(2)).join(' ')+']').join('\n   '))}
