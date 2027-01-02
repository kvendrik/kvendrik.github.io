// which man of the game does which movement. node tools/site/uses.mjs
import {m,fake,P} from '../../test/scene.mjs';
const by={};const take=(M,a,b,tag)=>{for(const x of M.list){x.plan.until(b);const S=by[x.opt.kind||'guardHood']??=new Map;for(const s of x.plan.seg)if(s.t1>a&&s.t0<b&&(s.clip||s.gait)){const n=s.clip?.name;if(n)S.set(n,(S.get(n)||0)+1)}}};
const M=fake();m.terraceMorning(M,P);const men1=M.list.map(x=>x.name+':'+x.opt.kind);const G=m.garrowComesOut(M,P,331,{cut:false});try{m.alarm(M,P,G.times.flame+9)}catch(e){console.log('alarm',e.message)}
take(M,0,470);console.log(M.list.map(x=>x.name+':'+x.opt.kind).join(' '));for(const k in by)console.log(k,[...by[k]].map(([a,n])=>a+'×'+n).join(' '));
