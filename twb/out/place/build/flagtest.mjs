// draws the flag at several moments without a browser: node flagtest.mjs > positions.json
import {cloth} from '../../../src/place-flag.js';
const w=k=>(x,y,t)=>{const g=.5+.5*Math.sin(t*.43+1),g2=.5+.5*Math.sin(t*1.31+2.1);const v=k||(4.2+4.6*g*g+1.5*g2*g);return[v,.12*v*(g2-.5),1.1*Math.sin(t*.37)]};
const out=[];for(const k of[0,8,3.6]){const F=cloth({wind:w(k)});for(const t of[1,2.2,4.1,5.5]){const a=performance.now();F.at(t);out.push({k,t,ms:performance.now()-a,nx:F.nx,ny:F.ny,p:Array.from(F.P,v=>+v.toFixed(3))})}const a=performance.now();for(let i=0;i<120;i++)F.at(5.5+i/60);out[out.length-1].frame=(performance.now()-a)/120}
console.error(out.map(o=>[o.k,o.t,o.ms.toFixed(0),o.frame?.toFixed(2)].join(' ')).join('\n'));process.stdout.write(JSON.stringify(out));
