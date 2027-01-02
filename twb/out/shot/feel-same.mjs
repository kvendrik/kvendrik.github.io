// the settings of the shooting feel at their normal values must change nothing: node out/shot/feel-same.mjs <old marksman.js> <new marksman.js>
import {pathToFileURL as u} from 'node:url';const[a,b]=await Promise.all(process.argv.slice(2).map(f=>import(u(f).href)));
const run=m=>{const A=m.marksman({seed:3}),L=[];for(let i=0;i<1800;i++){const t=i/60;if(i===200)A.shot();if(i>230&&i%40===0)A.bolt(['up','back','forward','down','end','out','in'][(i/40|0)%7]);if(i===900)A.near(1,1);A.step(1/60,{t,hold:i%700>300,stress:i>1000?1:.2,gust:Math.sin(t),turn:[Math.sin(t)*.1,0],e1:.3,e2:-.2});L.push(A.x,A.y,A.look.cant,A.look.far,A.air)}return L};
const x=run(a),y=run(b);let d=0;x.forEach((v,i)=>d=Math.max(d,Math.abs(v-y[i])));console.log('largest difference',d);
b.FEEL.kickUp=2;const z=run(b);console.log('with twice the kick',Math.max(...z.map((v,i)=>Math.abs(v-y[i]))).toFixed(5));
