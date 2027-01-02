// The right hand on the bolt knob, from the right and above. node fit_bolt.mjs out.json [seconds] [seed]
import fs from 'node:fs';import {world,THREE} from './world.mjs';import {Hand,V,M4,D,unflat,limits,natural,moment,go,say} from './hand.mjs';import {cma} from './cma.mjs';
const [,,out='bolt.json',sec='45',seed='1',from='']=process.argv,A=await world(),h=new Hand(A,'R',50),C=A.C,look=C.look,T=()=>C.node('rifle','boltHandle',[.061,-.040,.014]).multiply(look(V(),V(.84,-.55,0),V(0,0,1)));
const ctx=[92.45,92.9,93.15,93.4,93.65].map(t=>{const m=moment(h,t);m.T=T();m.r=m.M('rifle');return m}),mid=moment(h,93);mid.T=T();
const up=M=>V(0,0,1).transformDirection(M),fw=M=>V(0,1,0).transformDirection(M);const sq=(v,s)=>(v/s)**2;
// hand in rifle axes at the first moment -> relative to the knob
const F0=ctx[1],H=x=>{const Y=V(x[3],x[4],x[5]).normalize(),Z=V(x[6],x[7],x[8]);Z.addScaledVector(Y,-Z.dot(Y)).normalize();const X=Y.clone().cross(Z);return F0.T.clone().invert().multiply(F0.r).multiply(new THREE.Matrix4().makeBasis(X,Y,Z).setPosition(x[0],x[1],x[2]))};
const p0=[36,3,48,24, 40,0,56,30, 44,-3,60,33, 46,-6,62,34, 14,8,14,12,16, 3,8],x0=[.125,.055,.095,-.6,-.15,-.75,.55,.8,-.1,...p0],s0=[.03,.03,.03,.4,.4,.4,.4,.4,.4,...[...Array(4)].flatMap(()=>[25,4,25,14]),16,16,16,14,18,3,5];
const spins=[];for(const f of[0,1])for(let s=-180;s<180;s+=20)spins.push(M4([0,0,0],[0,0,s]).multiply(M4([0,0,0],[0,f*180,0])));
const f=(x,tell)=>{const p=unflat(x.slice(9)),Hr=H(x),L={};L.lim=limits(x.slice(9))*2;L.nat=natural(x.slice(9))*.7;L.pen=0;L.con=0;L.arm=0;let info=[];
  for(const c of ctx){go(h,c);const M=c.T.clone().multiply(Hr);h.put(M,p);const t=h.touch(),n=t.near;L.arm+=h.arm.info.cost*.5;L.pen+=t.pen*.12+Math.max(0,-t.worst-1.5)**2;if(tell)info.push(`${c.t} worst ${t.worst.toFixed(1)} ${t.where} roll ${h.arm.info.roll.toFixed(0)} flex ${h.arm.info.flex.toFixed(0)} dev ${h.arm.info.dev.toFixed(0)} over ${(h.arm.info.over*100).toFixed(0)}cm back up ${up(M).y.toFixed(2)} `);
    if(c===ctx[1]){L.self=h.self()*.4;const k=V(0,0,0).applyMatrix4(c.T);for(const[a,w,off]of [['thumb3',1.6,[0,.012,-.009]],['index3',1.6,[0,.012,-.009]],['middle3',1.2,[0,.012,-.009]]]){const d=k.distanceTo(h.tip(a,off))*1e3;L.con+=w*sq(d-12.5,1.6)}
      // thumb and fingers on opposite sides of the knob
      const a=h.tip('thumb3',[0,.012,-.009]).sub(k).normalize(),b=h.tip('index3',[0,.012,-.009]).sub(k).normalize().add(h.tip('middle3',[0,.012,-.009]).sub(k).normalize()).normalize();L.opp=(1+a.dot(b))*5;const u=up(M);L.dir=Math.max(0,.45-u.y)**2*30;if(tell)info.push(say(n))}}
  go(h,mid);const M=mid.T.clone().multiply(Hr),c0=h.arm.cost(M,h.sh,h.pole);let best=1e9;if(L.pen+L.con<60||tell)for(const s of spins)best=Math.min(best,h.arm.cost(mid.T.clone().multiply(s).multiply(Hr),h.sh,h.pole));else best=c0-2;L.sel=Math.max(0,c0-best)*12;
  const s=Object.values(L).reduce((a,b)=>a+b,0);return tell?{L,info}:s};
const st=from&&fs.existsSync(from)?JSON.parse(fs.readFileSync(from)).x:null;let b=st?{x:st,f:f(st)}:null;for(let k=0;k<3;k++){const r=cma(f,b?b.x:x0,s0,{evals:1e6,ms:sec*1000/3,seed:+seed+k,sigma:from?.2:b?.12:.4});if(!b||r.f<b.f)b=r;console.log(k,r.ev,b.f.toFixed(2))}
const r=f(b.x,1);console.log(say(r.L));console.log(r.info.join('\n'));fs.writeFileSync(out,JSON.stringify({f:b.f,H:H(b.x).toArray(),pose:unflat(b.x.slice(9)),x:b.x}));console.log(JSON.stringify(unflat(b.x.slice(9).map(v=>+v.toFixed(1)))));
