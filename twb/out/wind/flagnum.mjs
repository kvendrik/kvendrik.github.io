// angle of the middle line of the flag over 60 s for both levels, and the cost: node out/wind/flagnum.mjs
import {AIR,aloft} from '../../src/wind.js';import {cloth} from '../../src/place-flag.js';
const O={x:-6,y:-73.28,z:-258.7};
for(const L of [2,1]){AIR.at=()=>L;const v={x:0,y:0,z:0},q={x:0,y:0,z:0};const F=cloth({w:2.3,h:1.55,nx:40,ny:26,rate:140,iterations:6,wind:(x,y,t)=>{q.x=O.x+x;q.y=O.y+y;q.z=O.z;aloft(q,t,v);return[v.x*1.05,v.y,v.z]}});
 const A=[];F.at(10);const a=performance.now();let n=0;for(let t=10;t<70;t+=1/60){const P=F.at(t);n++;const m=(13*41+40)*3,m0=13*41*3;A.push(Math.atan2(P[m0+1]-P[m+1],Math.hypot(P[m]-P[m0],P[m+2]-P[m0+2]))*180/Math.PI)}const ms=(performance.now()-a)/n;A.sort((a,b)=>a-b);const p=k=>A[Math.floor(k*(A.length-1))].toFixed(0);console.log('level',L,'droop deg min/5/50/95/max',p(0),p(.05),p(.5),p(.95),p(1),'ms/picture',ms.toFixed(2))}
