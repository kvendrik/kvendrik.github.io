// how near do the others come to Garrow: node near.mjs [door=331] [alarm]
import{m,P,fake}from'./scene.mjs';const[d=331,a]=process.argv.slice(2).map(Number),M=fake();m.terraceMorning(M,P);const G=m.garrowComesOut(M,P,d,{});if(a)m.alarm(M,P,a);const g=G.garrow;
for(const o of M.list){if(o===g||o.opt.roof)continue;let b=9,at=0;for(let t=d;t<(a||d+100)+(a?70:0);t+=.1){if(o.opt.show&&(t<o.opt.show[0]||t>(o.opt.show[1]??1e9)))continue;const x=o.where(t),y=g.where(t),l=Math.hypot(x.x-y.x,x.z-y.z);if(l<b){b=l;at=t}}if(b<2.5)console.log(o.name,b.toFixed(2),'m at',at.toFixed(1))}process.exit(0)
