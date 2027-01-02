// Garrow's way: node gw.mjs [walk]
import {m,P,map,fake,C} from './scene.mjs';
const M=fake();if(!process.env.ALONE)m.terraceMorning(M,P);const G=m.garrowComesOut(M,P,331,{walk:+process.argv[2]||22});const g=G.garrow.plan.seg.filter(s=>s.type==='go').pop();
console.log('spot',G.spot.map(x=>x.toFixed(1)),'way',g.L.toFixed(1),'m in',(g.t1-g.t0).toFixed(1),'s, v',(g.L/(g.t1-g.t0)).toFixed(2),G.garrow.plan.items[1].go.map(p=>p.map(x=>x.toFixed(1)).join()).join(' > '));
for(let t=g.t0;t<g.t1;t+=.5){const h=G.garrow.where(t);if(map.blocked(h.x,h.z))console.log('blocked',t.toFixed(1),h.x.toFixed(1),h.z.toFixed(1),(map.top(h.x,h.z)-map.floor(h.x,h.z)).toFixed(2))}
let c={};for(const x of M.list){if(x===G.garrow||x.opt.roof)continue;let d=9,w=0;for(let t=340;t<430;t+=.2){const a=x.where(t),b=G.garrow.where(t),e=Math.hypot(a.x-b.x,a.z-b.z);if(e<d){d=e;w=t}}if(d<2.6)c[x.name]=d.toFixed(2)+'@'+w.toFixed(0)}console.log(JSON.stringify(c))
