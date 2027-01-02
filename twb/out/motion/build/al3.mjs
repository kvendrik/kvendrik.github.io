// the alarm in words: the runs of the five, and who does what. node al3.mjs t
import {m,P,map,fake,C} from './scene.mjs';
const ta=+process.argv[2]||432,M=fake();m.terraceMorning(M,P);const G=m.garrowComesOut(M,P,331,{});for(const x of M.list)x.plan.until(ta);const A=m.alarm(M,P,ta);
console.log('caller',A.caller?.name,'drives',(A.drives-ta).toFixed(1),'away',(A.away-ta).toFixed(1));
for(const x of [...A.car,...A.truck]){const a=x.where(ta);console.log(x.name.padEnd(8),`from ${a.x.toFixed(1)},${a.z.toFixed(1)}`,x.plan.seg.filter(s=>s.t1>ta&&s.t0<ta+80).map(s=>`${(s.t0-ta).toFixed(1)} ${s.type==='stay'?s.clip.name:s.type==='go'?'GO'+s.L.toFixed(0)+'m>'+((q)=>q.x.toFixed(1)+','+q.z.toFixed(1))(x.where(s.t1)):'turn'}`).join(' | '))}
for(const a of process.argv.slice(3)){const[n1,n2,t]=a.split(',');for(let u=+t-1.5;u<+t+1.5;u+=.3){const f=n=>{const h=M.list.find(x=>x.name===n).where(ta+u);return h.x.toFixed(2)+','+h.z.toFixed(2)};console.log(u.toFixed(1),n1,f(n1),n2,f(n2))}}
