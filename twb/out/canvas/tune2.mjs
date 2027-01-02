import {world,THREE} from '../hands/build/scene/world.mjs';const V=(...x)=>new THREE.Vector3(...x);console.error=()=>{};const A=await world({src:process.env.SRC}),{S,C,arm}=A;
const dist=(p1,q1,p2,q2)=>{let m=9;for(let i=0;i<=8;i++){const p=p1.clone().lerp(q1,i/8),d=q2.clone().sub(p2),k=Math.min(1,Math.max(0,p.clone().sub(p2).dot(d)/d.lengthSq()));m=Math.min(m,p.distanceTo(p2.clone().addScaledVector(d,k)))}return m};
const key=S.defs.L.keys.find(k=>k.t===37.35),P0=C.poles.L;let pa=null;
const pole=C.curve([[36.0,[-1,-.55,.1]],[36.3,[0,0,0]],[36.6,[0,0,0]],[36.9,[0,0,0]],[37.1,[.1,-1,.4]]]);
const cost=(x,tell)=>{key.arc=x.slice(0,3);const K=C.curve([[36.0,[-1,-.55,.1]],[36.35,x.slice(3,6)],[36.7,x.slice(6,9)],[37.1,[.1,-1,.4]]]);let c=0,worst=0,hh=9,prev=null,rows=[];
 for(let t=36.05;t<37.3;t+=.05){S.at(t);const sh=C.shoulders(t).L,M=S.w('L'),W=V().setFromMatrixPosition(M),pl=V(...K(t)),s=arm.L.solve(M,sh,pl,C.free?C.free('L',t):1),e=s.b.E,k=V(0,.1,0).applyMatrix4(M);
  let d=0;for(const[p1,q1,r1]of [[s.S.clone().lerp(e,.35),e,.055],[e,W,.045],[W,k,.03]])for(const l of ['R','L'])for(const q of C.SEAT[l])d=Math.max(d,(r1+q[2]-dist(p1,q1,V(...q[0]),V(...q[1])))*100);
  const R=S.w('R'),rw=V().setFromMatrixPosition(R),rk=V(0,.13,0).applyMatrix4(R),h=dist(W,k,rw,rk);hh=Math.min(hh,h);worst=Math.max(worst,d);c+=Math.max(0,d-1)**2*.3+Math.max(0,.085-h)**2*3e4+s.b.cost*.25+Math.max(0,arm.L.info.over-.02)**2*2e4;if(prev){const v=e.distanceTo(prev)/.05;c+=Math.max(0,v-1.6)**2*4}prev=e.clone();if(tell)rows.push([t.toFixed(2),d.toFixed(1),(h*100).toFixed(1),s.b.cost.toFixed(1),e.toArray().map(x=>x.toFixed(2)).join(' ')].join('  '))}
 for(const v of x.slice(3))c+=v*v*.05;c+=(x[0]**2+x[1]**2+x[2]**2)*30;if(tell)console.log(rows.join('\n'));return[c,worst,hh*100]};
const f3=a=>a.map(v=>+v.toFixed(3));
let x=[0,.15,-.02,.1,-1,0,.4,-1,.3];console.log('start',f3(cost(x)));let b=[cost(x)[0],x];let st=[.06,.06,.06,.5,.5,.5,.5,.5,.5],r=1,seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},g=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.283*rnd());const T=Date.now();let n=0;
while(Date.now()-T<50e3){const y=b[1].map((v,i)=>v+g()*st[i]*r);const c=cost(y)[0];n++;if(c<b[0]){b=[c,y];r=Math.min(1.5,r*1.3)}else r=Math.max(.02,r*.985);if(r<=.021)r=.6}
console.log(n,JSON.stringify(f3(b[1])));console.log(f3(cost(b[1],1)));
