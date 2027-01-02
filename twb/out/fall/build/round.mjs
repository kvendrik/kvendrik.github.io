// do the others go round the one who lies there? node round.mjs [alarm time] : every man of the alarm is laid down on his way once, at three moments; how near do the others come before and after
import {m,P,map,fake} from '../../motion/build/scene.mjs';import {goRound,ROOM} from '../../../src/fall-others.js';
const T0=+(process.argv[2]||384),H=Math.hypot;let n=0,hit=0,better=0,worst=9,list=[];const seg=(x,z,B)=>{let d=9;for(let i=0;i<B.length-1;i++){const a=B[i],b=B[i+1],dx=b[0]-a[0],dz=b[1]-a[1],u=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));d=Math.min(d,H(x-a[0]-dx*u,z-a[1]-dz*u))}return d};
const setup=()=>{const M=fake();m.terraceMorning(M,P);m.garrowComesOut(M,P,331,{cut:true});m.alarm(M,P,T0);return M};const names=setup().list.map(x=>x.name);
let feet=9,slip=0,turn=0;
for(const nm of names)for(const dt of [6,9,13]){const now=T0+dt,M=setup(),A=M.list.find(x=>x.name===nm);if(A.opt.roof||A.opt.show&&now>(A.opt.show[1]??1e9))continue;const h=A.where(now),B=[[h.x-.3*Math.sin(h.yaw),h.z-.3*Math.cos(h.yaw)],[h.x+1.4*Math.sin(h.yaw+.4),h.z+1.4*Math.cos(h.yaw+.4)]];B.id=n+1;
 for(const o of M.list){if(o===A||o.opt.roof||o.opt.show&&now>(o.opt.show[1]??1e9))continue;const S=[];for(let t=now;t<now+14;t+=.1){const w=o.where(t);S.push(seg(w.x,w.z,B))}const near=Math.min(...S);if(near>ROOM)continue;const s0=S[0];hit++;goRound(o,B,now,{blocked:map.blocked});let after=9,at=0,last=null,v=0;for(let t=now;t<now+14;t+=.05){const w=o.where(t),d=seg(w.x,w.z,B);if(d<after){after=d;at=t}if(last){const q=H(w.x-last.x,w.z-last.z)/.05;v=Math.max(v,q)}last=w}
  // every foot on the ground: how near to the body
  let f=9;for(const s of o.plan.seg)if(s.F&&s.type==='go')for(const L of s.F)for(const e of L){const t=s.t0+(e.on-s.tau0)/s.r;if(t>now&&t<now+14)f=Math.min(f,seg(e.x,e.z,B))}
  list.push(`${nm}@${dt} ${o.name}: ${near.toFixed(2)} -> ${after.toFixed(2)} m (at start ${s0.toFixed(1)}), nearest step ${f.toFixed(2)}, fastest ${v.toFixed(1)} m/s`)}n++}
console.log(n,'bodies',hit,'men come nearer than',ROOM);console.log(list.join('\n'));
