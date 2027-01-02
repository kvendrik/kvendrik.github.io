// Only the fingers: the hand stays where the scene puts it. node fit_fingers.mjs <name> rig.json out.json [seconds] [seed]
import fs from 'node:fs';import {world,THREE} from './world.mjs';import {Hand,V,flat,unflat,limits,natural,moment,go,say} from './hand.mjs';import {cma} from './cma.mjs';
const [,,name,rig,out,sec='45',seed='1']=process.argv,A=await world({rig}),C=A.C,TIP=[0,.012,-.008];
const JOBS={
  // left hand round a leg of the bipod (65 s) and on the end of the folded stock (45 s)
  hook:{nat:2.5,u:[['L',65.1,2],['L',65.6,2],['L',45.3,.12]],near:{index2:1,index3:1,middle2:1,middle3:1.2,ring2:.8,ring3:1,pinky3:.4,thumb3:1.6,thumb2:.4},only:t=>t>60?['bipodL','bipodR']:null},
  // left hand on the butt of the folded stock (45 s), its place comes from the scene
  stockHold:{start:'hook',nat:2.5,u:[['L',45.05,1],['L',45.4,1.5],['L',45.6,1]],near:{index2:1,index3:1.2,middle2:1,middle3:1.2,ring2:.8,ring3:1,pinky3:.6,thumb3:1.6,thumb2:.6,hand:0}},
  // the tip of the index finger is the point the timeline aims with; the other fingers fold away from the rifle
  touch:{nat:2,u:[['R',98.0,1],['R',98.2,2],['R',98.4,2],['R',81.1,1]],near:{},tip:[0,.16,-.03],curl:1},
  // between two turns: the same hand, a little open, clear of the tube
  ease:{start:'screwGrip',u:[['L',53.62,1],['L',53.8,2],['L',57.3,1]],near:{index3:1,middle3:1,ring3:1,pinky3:.5,thumb3:1,index2:.6,middle2:.6,ring2:.6,thumb2:.6},to:5},
  // the shared fore-end pose: the place stays, the fingers lie as well as they can in the uses that are seen most
  foreGrip:{nat:4,u:[['R',57.9,3],['L',67.3,1.4],['L',78,3.6]],near:{index3:.8,index2:.5,middle3:.8,middle2:.5,ring3:.7,ring2:.4,pinky3:.6,thumb3:2,thumb2:1.6,thumb1:.6}},
  screwGrip:{u:[['L',50.0,1],['L',53.1,2],['L',56.6,1],['L',57.9,1.5]],near:{index3:1,middle3:1,ring3:1,pinky3:.5,index2:1,middle2:1,ring2:1,thumb3:1.6,thumb2:.6,hand:0}},
},K=JOBS[name],hs={};for(const[s]of K.u)hs[s]??=new Hand(A,s,40,Object.values(hs)[0]?.R);const wrist=V();
const U=K.u.map(([s,t,w])=>{const h=hs[s],m=moment(h,t);if(K.only&&K.only(t))m.near=h.R.map(p=>K.only(t).includes(p.name));C.S.at(t);m.H=C.S.w(s).clone();m.w=w;m.h=h;return m});
const p0=flat(C.pose(K.start||name)),s0=[...[...Array(4)].flatMap(()=>[22,4,24,14]),12,12,16,14,18,3,5],sq=(v,s)=>(v/s)**2;
const f=(x,tell)=>{const p=unflat(x),L={lim:limits(x)*6,nat:natural(x)*(K.nat??1),pen:0,con:0,tip:0,self:0},info=[];for(const m of U){const h=m.h;go(h,m);h.put(m.H,p);const t=h.touch(),w=m.w/2;L.pen+=w*(Math.min(400,t.pen)*.2+sq(Math.max(0,-t.worst-1.8),1.2));for(const k in K.near)if(K.near[k])L.con+=w*K.near[k]*Math.min(20,sq(Math.max(0,Math.abs((t.near[k]??3)-(K.to||0))-.5),3));if(m===U[0])L.self=h.self()*.4;
    if(K.tip&&m===U[1]){const v=h.tip('index3',[0,.014,-.007]).applyMatrix4(m.H.clone().invert());L.tip=sq((v.x-K.tip[0])*1e3,2.5)+sq((v.y-K.tip[1])*1e3,2.5)+sq((v.z-K.tip[2])*1e3,2.5)}
    if(tell)info.push(`${m.t} worst ${t.worst.toFixed(1)} ${t.where} | ${say(t.near)}`)}
  if(K.curl)L.curl=[1,2,3].reduce((a,i)=>a+Math.max(0,(48-x[i*4+2])/20)**2+Math.max(0,(42-x[i*4])/20)**2,0);const s=Object.values(L).reduce((a,b)=>a+b,0);return tell?{L,info}:s};
let b={x:p0,f:f(p0)};const r0=f(p0,1);console.log('before',b.f.toFixed(1),say(r0.L));console.log(r0.info.map(s=>s.slice(0,60)).join('\n'));for(let k=0;k<3;k++){const r=cma(f,b.x,s0,{evals:1e6,ms:sec*333,seed:+seed*10+k,sigma:k?.15:.5});if(r.f<b.f)b=r;console.log(k,r.ev,b.f.toFixed(2))}
const r=f(b.x,1);console.log(say(r.L));console.log(r.info.join('\n'));console.log(JSON.stringify(unflat(b.x.map(v=>+v.toFixed(1)))));fs.writeFileSync(out,JSON.stringify({pose:unflat(b.x)}));
