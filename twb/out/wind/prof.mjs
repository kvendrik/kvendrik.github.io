import {AIR,aloft} from '../../src/wind.js';import * as PF from '../../src/place-flag.js';AIR.at=()=>2;const v={x:0,y:0,z:0},q={x:-5,y:-73,z:-258};const F=PF.flagCloth({wind:t=>{aloft(q,t,v);return[v.x,v.y,v.z]}});for(let t=10;t<120;t+=1/60)F.at(t);
let a=performance.now();for(let t=120;t<180;t+=1/60)F.step(t);console.log('step only',(performance.now()-a)/3600);
