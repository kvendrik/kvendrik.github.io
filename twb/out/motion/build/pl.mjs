// prints the plan of the studio act: node pl.mjs
import {m,C,map} from './scene.mjs';
const A={cover:[{stay:null,until:.5},{duck:.5},{stay:null,for:.4},{hold:'carbine',go:[[0,10]],gait:'runLow',quick:1,lead:75,into:{clip:'coverLow'},face:[9,10]},{stay:'coverLow',for:3},{stay:'coverShoot'},{stay:'coverLow',for:1.5},{go:[[0,30]],gait:'runLow',quick:1,lead:75}]};
const p=new m.Plan(C,{at:[0,0],face:[9,0],t0:-3,seed:4,scale:1,tempo:1,do:A.cover});p.until(20);for(const s of p.seg)console.log(s.type,s.clip?.name||'',s.t0.toFixed(2),s.t1.toFixed(2),s.L?.toFixed(2)||'',s.k?.toFixed(2)||'',s.a?(s.a*57.3).toFixed(0):'')
