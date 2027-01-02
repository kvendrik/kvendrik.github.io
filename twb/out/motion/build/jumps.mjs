// the hardest jolt of every joint inside each clip (no blending), metres per second squared, at 60 pictures a second
import {C,m} from './scene.mjs';const {fk,newPose,sample,BONES}=m;
for(const[k,c]of Object.entries(C.clips)){const T=[];let w=[];for(let t=0;t<c.dur-1e-6;t+=1/60){const o=newPose(),P=[],Q=[];sample(c,t,o);fk(C.body,o.q,o.pel,P,Q);T.push(P.map(p=>[...p]))}
  for(let i=1;i<T.length-1;i++)BONES.forEach((b,j)=>{const a=Math.hypot(...[0,1,2].map(x=>T[i+1][j][x]-2*T[i][j][x]+T[i-1][j][x]))*3600;w.push([a,b,i/60])});w.sort((a,b)=>b[0]-a[0]);const seen=new Set,o=[];for(const x of w){if(seen.has(x[1]))continue;seen.add(x[1]);o.push(`${x[0].toFixed(0)} ${x[1]} ${x[2].toFixed(2)}`);if(o.length>3)break}console.log(k.padEnd(13),o.join(' | '))}
