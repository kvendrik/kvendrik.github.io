// One hold, fitted to the real thing in the real scene.  node fit.mjs <name from holds.mjs> out.json [seconds] [seed] [start.json]
// Finds where the hand sits on the thing and how the fingers bend: skin touches, nothing goes in, fingers do not cross, the arm stays at ease.
import fs from 'node:fs';import {world,THREE} from './world.mjs';import {Hand,V,M4,D,unflat,limits,natural,moment,go,say} from './hand.mjs';import {solids,rifle,place} from './solid.mjs';import {cma} from './cma.mjs';import HOLDS from './holds.mjs';
const [,,name,out,sec='45',seed='1',from='']=process.argv,A=await world({...(process.env.SRC?{src:process.env.SRC}:{}),...(process.env.RIG?{rig:process.env.RIG}:{})}),C=A.C,_=C.A=A,G=C.G,K=HOLDS[name](C),h=new Hand(A,K.side,+(process.env.STEP||K.step||50),K.solids?K.solids(C,solids):rifle(G)),sq=(v,s)=>(v/s)**2,skip=K.skip&&(p=>K.skip.includes(p));
const ctx=K.t.map(t=>{const m=moment(h,t);K.pre?.(C,t);m.T=K.thing(C,t).clone();m.Ti=m.T.clone().invert();return m});
// the scene chooses the turn about the axis of the thing by itself, by the ease of the arm: the fit must already be at the easiest turn
const SEL=K.sel?(()=>{const m=moment(h,K.sel.t);K.pre?.(C,K.sel.t);m.T=K.thing(C,K.sel.t).clone();return m})():null,SP=[];if(SEL)for(const f of K.sel.flips||[0,1])for(let s=-180;s<180;s+=15)SP.push(M4([0,0,0],[0,0,s]).multiply(M4([0,0,0],[0,f*180,0])));
// place: position (3), finger direction (3), back of the hand (3), all in the axes of the thing
const H=x=>{const Y=V(x[3],x[4],x[5]).normalize(),Z=V(x[6],x[7],x[8]);Z.addScaledVector(Y,-Z.dot(Y)).normalize();return new THREE.Matrix4().makeBasis(Y.clone().cross(Z),Y,Z).setPosition(x[0],x[1],x[2])};
if(K.start){C.S.at(K.start);const M=ctx[K.t.indexOf(K.start)].Ti.clone().multiply(C.S.w(K.side)),e=M.elements;K.at=[e[12],e[13],e[14]];K.dir=[e[4],e[5],e[6]];K.back=[e[8],e[9],e[10]]}
const x0=[...K.at,...K.dir,...K.back,...K.pose],s0=[.025,.025,.025,.35,.35,.35,.35,.35,.35,...[...Array(4)].flatMap(()=>[22,4,24,14]),14,14,16,14,18,3,5].map((v,i)=>v*(K.free?.[i]??1));
const f=(x,tell)=>{const q=x.slice(9),p=unflat(q),Hr=H(x),L={lim:limits(q)*2,nat:natural(q)*(K.nat??1),pen:0,con:0,pos:0,arm:0,dir:0,self:0},info=[];
  ctx.forEach((c,i)=>{go(h,c);const M=c.T.clone().multiply(Hr);h.put(M,p);const w=(K.w?.[i]??1)/ctx.length,I=h.arm.info,t=h.touch(h.R,skip,K.tol??.8),n=t.near;
    L.arm+=w*(I.cost*1.6+sq(Math.max(0,I.over*100-(K.reach??1)),1.5)+sq(Math.max(0,Math.abs(I.dev)-14),6)+sq(Math.max(0,Math.abs(I.flex)-(K.flex??40)),10)+sq(Math.max(0,Math.abs(I.roll)-(K.roll??80)),6));
    L.pen+=w*(t.pen*.25+sq(Math.max(0,-t.worst-2*(K.tol??.8)),.7));
    if(K.near)for(const k in K.near){const[a,to=0,tol=.4]=[].concat(K.near[k]);L.con+=w*a*sq(Math.max(0,Math.abs(n[k]-to)-tol),2.2)}
    if(K.tips)for(const[b,off,g,s,a=1]of K.tips){const v=h.tip(b,off||undefined).applyMatrix4(c.Ti);[v.x,v.y,v.z].forEach((u,j)=>{if(g[j]!=null)L.pos+=w*a*sq((u-g[j])*1e3,s[j]??s)})}
    if(K.also)L.dir+=w*K.also({M,Hr,h,V,C,c,sq,x});if(i===0)L.self=h.self()*.4;
    if(tell)info.push(`${c.t} worst ${t.worst.toFixed(1)} ${t.where} | roll ${I.roll.toFixed(0)} flex ${I.flex.toFixed(0)} dev ${I.dev.toFixed(0)} over ${(I.over*100).toFixed(1)} | ${say(n)}`)});
   if(SEL&&(tell||L.pen+L.con+L.pos<K.sel.gate)){go(h,SEL);const c0=h.arm.cost(SEL.T.clone().multiply(Hr),h.sh,h.pole);let m=1e9;for(const s of SP)m=Math.min(m,h.arm.cost(SEL.T.clone().multiply(s).multiply(Hr),h.sh,h.pole));L.sel=Math.max(0,c0-m)*60}else if(SEL)L.sel=20;
  const s=Object.values(L).reduce((a,b)=>a+b,0);return tell?{L,info}:s};
const st=from&&fs.existsSync(from)?JSON.parse(fs.readFileSync(from)).x:null;let b=st?{x:st,f:f(st)}:null;const n=3;for(let k=0;k<n;k++){const r=cma(f,b?b.x:x0,s0,{evals:1e6,ms:sec*1000/n,seed:+seed*10+k,sigma:st?.15:b?.12:.4});if(!b||r.f<b.f)b=r;console.log(k,r.ev,b.f.toFixed(2))}
const r=f(b.x,1);console.log(say(r.L));console.log(r.info.join('\n'));const R3=v=>+v.toFixed(1);console.log('place',b.x.slice(0,9).map(v=>v.toFixed(3)).join(' '),JSON.stringify(unflat(b.x.slice(9).map(R3))));
fs.writeFileSync(out,JSON.stringify({name,f:b.f,H:H(b.x).toArray(),pose:unflat(b.x.slice(9)),x:b.x}));
