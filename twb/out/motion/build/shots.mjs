import {m,P,map,fake,C} from './scene.mjs';
const M=fake();m.terraceMorning(M,P);const G=m.garrowComesOut(M,P,331),ta=+(process.argv[2]||G.times.flame+9);G.garrow.fallen=true;const A=m.alarm(M,P,ta,M.list.filter(x=>x.name!=='roof'));
for(const x of A.car){const L=[];for(const s of x.plan.seg){if(s.t1<ta||s.t0>ta+80)continue;if(s.clip?.ex.fire&&s.type==='stay'){const f=x.plan.fire(s);L.push(`${s.clip.name} ${s.t0.toFixed(1)}-${s.t1.toFixed(1)}: ${f.shots.map(t=>t.toFixed(2)).join(' ')} peek ${f.peek.length}`)}}console.log(x.name,x.opt.sling?'sling':'','|',L.join(' | ').slice(0,700))}
console.log('alarm',ta)
