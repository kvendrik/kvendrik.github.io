import {world,THREE} from '../hands/build/scene/world.mjs';const V=(...x)=>new THREE.Vector3(...x);console.error=()=>{};
const dist=(p1,q1,p2,q2)=>{let m=9;for(let i=0;i<=8;i++){const p=p1.clone().lerp(q1,i/8),d=q2.clone().sub(p2),k=Math.min(1,Math.max(0,p.clone().sub(p2).dot(d)/d.lengthSq()));m=Math.min(m,p.distanceTo(p2.clone().addScaledVector(d,k)))}return m};
const A=await world({src:process.env.SRC}),{S,C,arm}=A,key=S.defs.L.keys.find(k=>k.t===37.35);
for(const x of [-.04,0,.04,.08])for(const y of [.10,.14,.18,.22])for(const z of [-.05,0,.05]){key.arc=[x,y,z];const P={};let hands=9,v=0,pw;for(let t=36.1;t<37.4;t+=.05){A.set(t);const M=S.w('L'),w=V().setFromMatrixPosition(M),e=V(...arm.L.info.elbow),h=arm.L.b.upper.position.clone(),k=V(0,.10,0).applyMatrix4(M);
 for(const[n,p1,q1,r1]of [['ua',h.clone().lerp(e,.35),e,.055],['fa',e,w,.045],['ha',w,k,.022]])for(const l of ['R','L'])C.SEAT[l].forEach((s,i)=>{const d=dist(p1,q1,V(...s[0]),V(...s[1])),q=(r1+s[2]-d)*100;if(q>1)P[n+l+i]=Math.max(P[n+l+i]||0,q)});
 const pt=k=>[0,.05,.1,.14].map(y=>V(0,y,-.01).applyMatrix4(S.w(k)));for(const p of pt('L'))for(const q of pt('R'))hands=Math.min(hands,p.distanceTo(q));if(pw)v=Math.max(v,w.distanceTo(pw)/.05);pw=w}
 console.log([x,y,z].join(' '),'hands',(hands*100).toFixed(1),'v',v.toFixed(2),Object.entries(P).map(([k,v])=>k+' '+v.toFixed(1)).join(', '))}process.exit(0)
