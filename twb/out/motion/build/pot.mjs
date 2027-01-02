import {m,P,map,fake,C} from './scene.mjs';const M=fake();const R=m.terraceMorning(M,P);const x=R.men.pot;x.plan.until(700);
for(const s of x.plan.seg)if(s.t1>90&&s.t0<600)console.log(s.t0.toFixed(1),s.type==='stay'?s.clip.name:s.type+(s.L?s.L.toFixed(0)+'m':(s.a*57.3).toFixed(0)),s.hold||'',s.x0.toFixed(2),s.z0.toFixed(2),(s.yaw0*57.3).toFixed(0));
