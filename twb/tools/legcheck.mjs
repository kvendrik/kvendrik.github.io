// Arms against his own legs, the canvas and the snow while he sits, 20 times a second, from the numbers of src/shots/0-places.js: node tools/legcheck.mjs [from] [to]
// Prints how many cm a sleeve, wrist or hand goes INTO a leg (up to 1.5 cm is a hand that rests on cloth), and hands under the snow.
import {createRequire} from 'node:module';import {serve} from './serve.mjs';const {chromium}=createRequire(import.meta.url)('playwright');const [a=0,b=71.5]=process.argv.slice(2).map(Number);
const s=await serve(),br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await br.newPage({viewport:{width:64,height:36}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:${s.port}/view/opening.html?gl=1&dpr=1&t=0&people=0&tex=512&fx=none&aa=0`);await p.waitForFunction('window.READY===true',null,{timeout:200e3});
const r=await p.evaluate(([a,b])=>{const{S,C,arm}=A,V=(...x)=>new C.THREE.Vector3(...x),T=C.THREE,out=[];
  const dist=(p1,q1,p2,q2)=>{let m=9;for(let i=0;i<=8;i++){const p=p1.clone().lerp(q1,i/8),d=q2.clone().sub(p2),k=Math.min(1,Math.max(0,p.clone().sub(p2).dot(d)/d.lengthSq()));m=Math.min(m,p.distanceTo(p2.clone().addScaledVector(d,k)))}return m};
  for(let t=a;t<=b+1e-6;t+=.05){A.set(t);for(const s of ['R','L']){const M=S.w(s),w=V().setFromMatrixPosition(M),e=V(...arm[s].info.elbow),h=arm[s].b.upper.position.clone(),k=V(0,.10,0).applyMatrix4(M);
    const parts=[['upper arm',h.clone().lerp(e,.35),e,.055],['forearm',e,w,.045],['hand',w,k,.022]];
    for(const[n,p1,q1,r1]of parts)for(const l of ['R','L'])C.SEAT[l].forEach((c,i)=>{const d=dist(p1,q1,V(...c[0]),V(...c[1])),x=(r1+c[2]-d)*100;if(x>1.5)out.push([t,`${s} ${n} in ${l==='R'?'right':'left'} ${['thigh','shin','boot'][i]}`,x])});
    const y=k.y-C.ground(k.x,k.z);if(y<.004)out.push([t,s+' fingers under the snow',-y*100])}}
  return out},[a,b]);
const m=[];for(const[t,k,x]of r){const l=m.findLast(q=>q.k===k);if(l&&t-l.b<.11){l.b=t;l.x=Math.max(l.x,x)}else m.push({k,a:t,b:t,x})}
for(const q of m)console.log(`${q.a.toFixed(2)}-${q.b.toFixed(2)}  ${q.k}: ${q.x.toFixed(1)} cm`);if(!m.length)console.log('clear');await br.close();s.close();process.exit(0);
