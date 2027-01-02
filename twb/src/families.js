// The people in the next cable car: faces behind a wiped window, 31 of them coming out, and the sun that comes down to the ledge. Everything follows from the time alone.
//
//   const X=await families({r,scene,P,M,camera,sun});   // P = place, M = men. Nothing is built yet: that happens in small pieces while the player waits for Garrow (from X.sun(T,16) on), or when X.need() is called
//   X.window(T)        from T on a bare hand wipes a hole into the frost of one window, a woman looks out, then a boy
//   X.families(T)      from T on: lamp and faces behind the frozen windows, the door slides open, one looks out with his hands up, then all 31 come out, each at the second of his number (count.js)
//   X.view(t)          {x,y,z,fov}: where the scope looks while they come out (t = seconds of the game; null as long as nobody comes)
//   X.wave(T)          the moment at which they wave back ("Thirty-one. All alive."); without it they do it by themselves at about that time
//   X.build(ms)        goes on building for that many milliseconds, true when all is there (X.update does it by itself, 5 ms a picture)
//   X.sun(T,seconds)   the sunlight comes down the rock and reaches the ledge at T+seconds (0: it is up on the rock and creeps, as while the roof guard walks)
//   X.update(t,camera) before every picture;  X.clear() puts all of it back
// Where the models come from, how to build them again, what was measured: out/families/NOTES.md
import * as THREE from 'three/webgpu';
import {texture,textureLoad,uv,int,ivec2,vec2,vec3,vec4,float,uniform,varying,mix,mrt,positionLocal,positionGeometry,normalGeometry,normalLocal,normalView,positionWorld,sin,attribute,cameraPosition,normalWorld,normalize,fract,max,min,length,step,Fn,Loop,uniformArray} from 'three/tsl';import {smoothstep as rise} from './safe.js';
import {model} from './lean.js';import {clothOf} from './men-cloth.js';import {crowd,movers,viewAt,WHO,OUT,LAST,T,BONE,NB,ROW,YAW,PEEP,wrist,CRATE} from './families-crowd.js';
export {WHO,OUT,LAST,T,VIEW,viewAt} from './families-crowd.js';
// a smoothstep that falls (a>b) is an error in some WebGPU versions when both ends are plain numbers
const smoothstep=(a,b,x)=>typeof a==='number'&&typeof b==='number'&&a>b?rise(b,a,x).oneMinus():rise(a,b,x);
const here=f=>new URL('../'+f,import.meta.url).href,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{sin:S,cos:C,PI,hypot}=Math,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),soft=k=>{k=clamp(k);return k*k*(3-2*k)},lerp=(a,b,k)=>a+(b-a)*k,span=(t,a,b)=>clamp((t-a)/(b-a));
const wob=(t,s,f=1)=>S(t*f*1.7+s*12.9)*.5+S(t*f*2.9+s*4.7+1.3)*.3+S(t*f*5.3+s*7.1+.4)*.2,rnd=seed=>{let a=(seed*2654435761)>>>0||1;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
// soft noise that repeats, three different ones in r, g, b
const noiseTex=(n=256)=>{const d=new Uint8Array(n*n*4),R=rnd(5);for(let c=0;c<3;c++){const A=new Float32Array(n*n);for(const[m,w]of[[8,1],[16,.6],[32,.4],[64,.28],[128,.18]]){const g=Float32Array.from({length:m*m},R);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*m,v=y/n*m,i=u|0,j=v|0,a=soft(u-i),b=soft(v-j),q=(p,o)=>g[((j+o)%m)*m+(i+p)%m];A[y*n+x]+=w*lerp(lerp(q(0,0),q(1,0),a),lerp(q(0,1),q(1,1),a),b)}}let lo=1e9,hi=-1e9;for(const x of A){lo=Math.min(lo,x);hi=Math.max(hi,x)}for(let i=0;i<n*n;i++)d[i*4+c]=(A[i]-lo)/(hi-lo)*255}for(let i=0;i<n*n;i++)d[i*4+3]=255;const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t};

// ------------------------------------------------------------------ the window
// The car is built like this (out/place/build/cars.py): x along its long side, z up from the underside of its floor. The window stands at x .98 to 1.62, height 1.08 to 2.04.
const W0=.64,H0=.96,PANE={x:1.30,y:1.56},FLOOR=.12;
export const carFrame=P=>{const n=P.points.nextcar,a=4*PI/180;return{o:V(n.x,n.y-1.34,n.z),r:V(C(a),0,-S(a)),n:V(S(a),0,C(a)),yaw:a}};   // middle of the car at the underside of its floor, to the right, out of the door
const WIPE=2.3;
// at which second each spot of the glass is wiped, and how far it lies from the edge of the hole
function* wiped(){const w=128,h=192,d=new Float32Array(w*h*4),N=150,L=Array.from({length:N+1},(_,i)=>wrist(i/N));
  for(let y=0;y<h;y++){if(y%8===7)yield;for(let x=0;x<w;x++){const X=((x+.5)/w-.5)*W0,Y=((y+.5)/h-.5)*H0;let first=9,near=9;for(let i=0;i<=N;i++){const[a,b]=L[i],q=clamp(Y-b,.0,.155),e=hypot(X-a,Y-b-q)-.050;if(e<near)near=e;if(e<0&&first>8)first=i/N*WIPE}if(first>8)first=WIPE;const k=(y*w+x)*4;d[k]=first;d[k+1]=near;d[k+3]=1}}
  yield;return Uint16Array.from(d,x=>THREE.DataUtils.toHalfFloat(x))}
// the files as they come over the line; they are unpacked when they are needed
const files={},grab=n=>files[n]??=model(here('out/families/'+n+'.glb')).catch(e=>{delete files[n];throw e});
function* pane({r,P,noise}){
  const g=yield grab('window');delete files.window;const I=g.asset.extras,inside=new THREE.Scene,find=n=>g.scene.getObjectByName(n),F=carFrame(P);
  // ---- what the scope sees through the hole: a small room of its own, drawn into a picture just as large as the pane. Coordinates: middle of the pane, x right, y up, z out
  const tint={woman_scarf:[.40,.055,.040],woman_neck:[.30,.27,.22],boy_hat:[.15,.18,.20],boy_neck:[.25,.15,.065]};
  g.scene.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;const m=new THREE.MeshStandardNodeMaterial,s=o.material,n=(o.parent?.name&&find(o.parent.name)&&!/^(Scene|scene|AuxScene)$/.test(o.parent.name)&&o.parent!==g.scene?o.parent.name:o.name).replace(/_\d+$/,'');m.map=s.map;m.normalMap=s.normalMap;m.roughness=s.roughness;m.side=THREE.DoubleSide;if(s.alphaTest){m.alphaTest=.4}
    const T=tint[n];if(T){const q=uv(),a=texture(noise,q.mul(vec2(1.7,.9))),b=texture(noise,q.mul(vec2(7,5))),dots=smoothstep(.17,.09,length(fract(q.mul(vec2(13,11)).add(vec2(step(.5,fract(q.y.mul(5.5))).mul(.5),0))).sub(.5))),rib=sin(q.x.mul(220)).mul(.16).add(1);let c=vec3(...T).mul(a.r.mul(.7).add(.62)).mul(b.g.mul(.45).add(.78));if(n==='woman_scarf')c=mix(c,vec3(.62,.50,.34),dots.mul(.8));else c=c.mul(rib);m.colorNode=c;m.roughness=.95}
    else if(/body/.test(s.name)){const k=texture(s.map).rgb.dot(vec3(.3,.6,.1)),c=n==='boy'?vec3(.34,.20,.12):n==='hand'?null:vec3(.20,.22,.27);if(c)m.colorNode=c.mul(k.mul(1.3).add(.25)).mul(texture(noise,uv().mul(9)).g.mul(.5).add(.75))}
    o.material=m});
  const who=(list,I0)=>{const a=new THREE.Group,b=new THREE.Group;for(const n of list){const o=find(n);if(o)b.add(o)}b.position.set(0,-I0.neck[1],-I0.neck[2]);a.add(b);inside.add(a);const M=[];a.traverse(o=>{if(o.morphTargetDictionary)M.push(o)});a.userData.key=(k,v)=>{for(const o of M){const i=o.morphTargetDictionary[k];if(i!=null)o.morphTargetInfluences[i]=v}};a.userData.rest=I0.neck[1]+FLOOR-PANE.y;return a};
  const woman=who(['woman','woman_scarf','woman_neck'],I.woman),boy=who(['boy','boy_hat','boy_neck'],I.boy),hand=new THREE.Group;hand.add(find('hand'));inside.add(hand);
  // her sleeve, pushed back a little
  {const m=new THREE.MeshStandardNodeMaterial;m.colorNode=vec3(.10,.095,.11).mul(texture(noise,uv().mul(vec2(2,1.5))).g.mul(.8).add(.6));m.roughness=.95;m.side=THREE.DoubleSide;const G=new THREE.CylinderGeometry(.044,.066,.42,20,10,true),p=G.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),y=p.getY(i),k=1+.07*S(y*70+a*2)+.05*S(a*3+y*31);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k*.9)}G.computeVertexNormals();const s=new THREE.Mesh(G,m);s.position.set(0,-.315,-.02);s.frustumCulled=false;hand.add(s)}
  // the others behind them, hardly more than shapes; and the far wall with its frozen windows
  const dark=(c,k=.30)=>{const m=new THREE.MeshStandardNodeMaterial({roughness:1});m.color.setRGB(...c.map(x=>x*k));return m};
  {const mk=(x,y,z,s,c,turn,hat)=>{const a=new THREE.Group,m=dark(c),h=new THREE.Mesh(new THREE.SphereGeometry(.105,20,14),m),f=new THREE.Mesh(new THREE.SphereGeometry(.082,18,12),dark([.30,.20,.15])),b=new THREE.Mesh(new THREE.CapsuleGeometry(.20,.42,4,18),m);h.scale.set(.95,1.18,1.05);f.scale.set(.86,1.12,.7);f.position.set(0,-.018,.058);b.position.y=-.50;b.scale.set(1.12,1,.72);a.add(h,b);if(hat!==1)a.add(f);a.position.set(x,y,z);a.rotation.y=turn;a.scale.setScalar(s);a.traverse(o=>o.frustumCulled=false);inside.add(a);return a};
    inside.userData.crowd=[mk(.24,.13,-.95,1,[.16,.15,.19],-.5),mk(-.30,.02,-1.15,.96,[.20,.13,.10],.6),mk(.02,.22,-1.7,1.03,[.10,.12,.14],.1,1)]}
  {const m=new THREE.MeshBasicNodeMaterial,q=positionLocal,w=smoothstep(.36,.30,fract(q.x.mul(1.35)).sub(.5).abs()).mul(smoothstep(.40,.34,q.y.sub(.05).abs()));m.colorNode=mix(vec3(.0015,.0022,.004),vec3(.007,.014,.028),w.mul(texture(noise,q.xy.mul(.8)).r.mul(.8).add(.4)));const b=new THREE.Mesh(new THREE.PlaneGeometry(9,5),m);b.position.set(0,-.1,-2.9);b.frustumCulled=false;inside.add(b)}
  inside.add(new THREE.HemisphereLight(new THREE.Color(.55,.74,1.1),new THREE.Color(.30,.40,.62),.13));const day=new THREE.DirectionalLight(new THREE.Color(.78,.86,1.02),1.35);day.position.set(-1.9,1.25,1.7);inside.add(day);
  const lamp=new THREE.PointLight(new THREE.Color(1,.50,.17),2.3,4,1.6);lamp.position.set(.60,.40,-.50);inside.add(lamp);const lamp2=new THREE.PointLight(new THREE.Color(1,.45,.15),.8,4,1.6);lamp2.position.set(-.9,.1,-.9);inside.add(lamp2);
  // ---- the picture and its camera: his eye, looking exactly through the pane
  const RT=new THREE.RenderTarget(448,672,{type:THREE.HalfFloatType,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cam=new THREE.PerspectiveCamera(1,1,200,300),E=V(0,0,250);cam.updateProjectionMatrix=function(){const n=E.z-.001,f=E.z+3.2,k=n/E.z;this.near=n;this.far=f;if(!this.projectionMatrix)return;this.projectionMatrix.makePerspective((-W0/2-E.x)*k,(W0/2-E.x)*k,(H0/2-E.y)*k,(-H0/2-E.y)*k,n,f,this.coordinateSystem,this.reversedDepth);this.projectionMatrixInverse.copy(this.projectionMatrix).invert()};
  const wipe=new THREE.DataTexture(yield*wiped(),128,192,THREE.RGBAFormat,THREE.HalfFloatType);wipe.minFilter=wipe.magFilter=THREE.LinearFilter;wipe.needsUpdate=true;
  // ---- the glass itself: hole, streaks, pushed up frost, breath
  const uT=uniform(-1),uAge=uniform(0),fogA=uniform(new THREE.Vector4(0,0,0,0)),fogB=uniform(new THREE.Vector4(0,0,0,0)),m=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false}),q=uv(),p=q.sub(.5).mul(vec2(W0,H0)),W=texture(wipe,q),n1=texture(noise,q.mul(vec2(.9,1.35))),n2=texture(noise,q.mul(vec2(4.1,6.2))),ce=p.sub(vec2(.015,-.02)),rad=length(ce),st=texture(noise,vec2(rad.mul(3.1).add(n1.g.mul(.30)).add(ce.x.mul(.55)),ce.y.mul(.8).add(ce.x.mul(.35)).add(.12)));
  const edge=W.g.add(n1.r.sub(.5).mul(.075)).add(n2.g.sub(.5).mul(.022)).add(uAge),was=smoothstep(W.r,W.r.add(.10),uT),clear=smoothstep(.014,-.022,edge).mul(was),rim=smoothstep(.046,.004,edge.abs()).mul(was).mul(n2.b.mul(.9).add(.35)).clamp(0,1);
  const breath=f=>{const d=length(p.sub(f.xy).mul(vec2(1,1.25)));return smoothstep(f.w,f.w.mul(.15),d.add(n1.g.sub(.5).mul(.05))).mul(f.z)},fog=breath(fogA).add(breath(fogB)).add(smoothstep(.55,.90,st.r).mul(.20)).add(smoothstep(-.10,.0,edge).mul(.12)).add(.012).clamp(0,.85);
  const see=texture(RT.texture,vec2(q.x,q.y.oneMinus())).rgb,haze=vec3(.22,.29,.39),frost=vec3(.40,.46,.56).mul(n2.r.mul(.5).add(.65)),sky=vec3(.30,.38,.50).mul(smoothstep(-.35,.5,q.y.sub(.5).add(q.x.sub(.5).mul(.55)).add(n1.r.sub(.5).mul(.25)))).mul(.095).add(vec3(.009,.012,.017)),inner=mix(see.mul(.90),haze,fog).add(sky);
  m.colorNode=mix(frost,inner,clear).mul(.88).add(vec3(.0055,.010,.018));m.opacityNode=max(clear,rim.mul(.55).mul(smoothstep(.35,.7,n1.b))).mul(smoothstep(.5,.47,q.x.sub(.5).abs())).mul(smoothstep(.5,.48,q.y.sub(.5).abs()));m.userData.contact=float(0);
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(W0,H0),m);glass.name='nextcar_glass';glass.renderOrder=3;glass.visible=false;glass.frustumCulled=false;
  const at=F.o.clone().addScaledVector(F.r,PANE.x).addScaledVector(F.n,1.6-.014+.012);at.y+=PANE.y;P.points.peek=at.clone();const car=P.nextcar;glass.position.copy(at).sub(car.position);glass.rotation.set(-.018,F.yaw,0,'YXZ');car.add(glass);
  const e=V(),MW=new THREE.Matrix4;let drawn=false;
  // the picture card gets to know the small room before it is seen
  cam.updateMatrixWorld();cam.updateProjectionMatrix();yield*warm(r,cam,inside,inside,RT,null);
  return{free(){RT.dispose();drawn=false},glass,RT,inside,cam,
    // t: seconds since the hand touches the glass
    set(t,eye){const on=t>-.2;if(t<0)drawn=false;glass.visible=on&&t>0;if(!on)return;uT.value=t;uAge.value=.012*span(t,8,30);
      // the hand: rubs in growing rounds, then lies flat on the glass for a while, then goes
      {const u=clamp(t/WIPE),[x,y]=wrist(u),k=soft(span(t,WIPE,WIPE+.9)),off=soft(span(t,7.6,8.8)),X=lerp(x,-.150,k),Y=lerp(y,-.36,k)-.42*off,in_=soft(span(t,-.2,.15));hand.position.set(X,Y,-.021-.05*(1-in_)-.10*off);const v=t>0&&t<WIPE?C(-1.9-u*2*PI*2.7):0;hand.rotation.set(.02+.3*off,0,lerp(-.16-.20*v,.10,k)-.2*off+.01*wob(t,3))}
      // she comes out of the dark to the glass, he after her from below
      const place=(o,x,y,z,yaw,pitch,roll)=>{o.position.set(x,o.userData.rest+y,z);o.rotation.set(pitch,yaw,roll,'YXZ')},a=soft(span(t,1.2,3.0))*(1-soft(span(t,24,27))),b=soft(span(t,3.0,4.4))*(1-soft(span(t,23,25.5))),br=S(t*2*PI/3.4),br2=S(t*2*PI/2.6+1);
      place(woman,lerp(-.02,-.105,a)+.006*wob(t,2,.4),lerp(-.12,-.085,a)+.003*br,lerp(-.62,-.255,a)+.01*wob(t,5,.3),lerp(.35,.10,a)+.10*wob(t,1,.45)-.16*soft(span(t,6.2,7))*soft(span(t,8.6,7.8)),-.10+.035*wob(t,4,.4)-.02*br,-.05+.03*wob(t,6,.3));
      place(boy,lerp(.20,.125,b)+.006*wob(t,12,.5),lerp(-.38,-.030,b)+.004*br2,lerp(-.42,-.205,b),lerp(-.4,-.13,b)+.12*wob(t,11,.5),-.14+.05*wob(t,14,.45),.05+.04*wob(t,16,.35));
      const blink=(s,T)=>{let v=0;for(let i=0;i<20;i++){const c=1.9+i*2.7+1.1*S(i*7.3+s);v=Math.max(v,soft(1-Math.abs(T-c)/.10))}return v};
      for(const[o,s]of[[woman,1],[boy,4]]){const k=o.userData.key,g_=wob(Math.floor(t*1.1+s)*1.7,s+8,.9);k('blink',blink(s,t));k('left',Math.max(0,g_)*.55);k('right',Math.max(0,-g_)*.55);k('up',.30);k('jaw',.10+.10*Math.max(0,s>2?br2:br));k('brow',.35)}
      const puff=(T,per,ph)=>{const c=((T/per+ph)%1+1)%1;return c<.18?soft(c/.18):Math.exp(-(c-.18)*2.6)};
      fogA.value.set(woman.position.x-.005,woman.position.y+.085,.50*puff(t,3.4,.55)*soft(span(t,2.8,3.4)),.088);fogB.value.set(boy.position.x,boy.position.y+.062,.42*puff(t,2.6,.2)*soft(span(t,4.3,5)),.070);
      lamp.intensity=2.3*(1+.10*wob(t,20,3));
      inside.userData.crowd.forEach((o,i)=>{o.position.x+=(([.24,-.30,.02][i])+.03*wob(t,30+i,.25))-o.position.x;o.rotation.z=.04*wob(t,40+i,.3)});
      woman.visible=t<27;boy.visible=t<25.5;if(!glass.visible||!eye||t>30&&drawn)return;drawn=true;glass.updateWorldMatrix(true,false);MW.copy(glass.matrixWorld).invert();e.copy(eye).applyMatrix4(MW);if(e.z<20)return;E.copy(e);cam.position.copy(e);cam.updateMatrixWorld();cam.updateProjectionMatrix();
      const old=r.getRenderTarget(),bg=r.getClearColor(new THREE.Color),al=r.getClearAlpha();r.setClearColor(0x05070b,1);r.setRenderTarget(RT);r.render(inside,cam);r.setRenderTarget(old);r.setClearColor(bg,al)}}}

// ------------------------------------------------------------------ the 31 people. Who, when, where and how they move: families-crowd.js. Here is what one sees of it
// colours of cloth (linear, as painted; the pictures are grey folds): coat, legs, shoes, hat, scarf, blanket, gloves
const K={navy:[.034,.042,.065],brown:[.095,.063,.045],camel:[.238,.171,.115],grey:[.126,.130,.137],dark:[.028,.028,.031],wine:[.092,.033,.035],pine:[.036,.052,.045],blue:[.058,.076,.106],rust:[.140,.070,.047],ochre:[.215,.142,.060],cream:[.335,.305,.255],red:[.270,.058,.050],rose:[.225,.150,.145],slate:[.080,.094,.115],plum:[.064,.042,.056],moss:[.080,.080,.052],wool:[.260,.250,.230],teal:[.046,.082,.088],yolk:[.520,.245,.050]};
const TW=84,EXTRA=3,PAL=ROW*3; // the picture with all matrices: one line for each person, 24 bones of 3 points, then his colours. EXTRA lines: bundles that nobody carries
// the light, in the frame of the car (u right, y up, d out): sky, snow and a low sun outside; two lamps inside, the one at the door jamb can be seen
const LAMP=[-.625,1.70,1.36],LAMP2=[.25,2.22,-.25];
function lights({F,P}){
  const u={lamp:uniform(0),open:uniform(0),sun:uniform(.62)},O=vec3(F.o.x,F.o.y,F.o.z),R=vec3(F.r.x,0,F.r.z),N=vec3(F.n.x,0,F.n.z),kd=P.key?.dir||V(.949,.242,.202),SD=vec3(...V(kd.dot(F.r),kd.y,kd.dot(F.n)).normalize().toArray());
  const car=w=>{const q=w.sub(O);return vec3(q.dot(R),q.y,q.dot(N))},turn=n=>vec3(n.dot(R),n.y,n.dot(N));
  const lamp=(p,n,L,c,r0)=>{const v=vec3(...L).sub(p),d2=v.dot(v);return vec3(...c).mul(n.dot(v).div(d2.sqrt()).mul(.72).add(.28).max(0)).div(d2.add(r0))};
  const inside=(p,n)=>lamp(p,n,LAMP,[.80,.43,.165],.12).add(lamp(p,n,LAMP2,[2.0,1.14,.50],.40)).add(vec3(.120,.076,.044)).mul(u.lamp.mul(.95).add(.05))
    .add(vec3(.48,.58,.76).mul(n.z.mul(.6).add(n.y.mul(.25)).add(.15).max(0)).mul(p.z.sub(1.6).mul(1.15).exp()).mul(smoothstep(1.5,.55,p.x.abs())).mul(u.open));
  // outside: blue light from the sky above, the glow of the snow from below, darker low down between the others; the sun only where nobody stands in front of it
  const outside=(p,n,s=float(1),low=float(1))=>mix(vec3(.25,.285,.36),vec3(.40,.50,.72),n.y.mul(.5).add(.5)).mul(n.z.mul(.14).add(.86)).mul(low).add(vec3(2.75,1.62,.80).mul(n.dot(SD).mul(.92).add(.08).max(0)).mul(u.sun).mul(s));
  return{u,car,turn,light:(p,n,s,low)=>mix(inside(p,n),outside(p,n,s,low),smoothstep(1.42,1.95,p.z)),inside}}
const far=c=>c.mul(.88).add(vec3(.0055,.010,.018)),quiet=(m,k=0)=>{m.userData.contact=float(k);m.mrtNode=mrt({normal:vec4(normalView,float(k))});return m};

function* people({scene,P,M,r,camera,noise,seen}){
  const[figs,load]=yield Promise.all([grab('families'),grab('loads')]);delete files.families;delete files.loads;yield;
  const Kd=yield*crowdSteps(P,M),mv=movers(Kd),F=carFrame(P),Li=lights({F,P}),{L}=mv;yield;
  const root=new THREE.Group;root.name='families';root.position.copy(F.o);root.rotation.y=F.yaw;root.visible=false;
  // ---- all matrices and colours in one small picture
  const ROWS=WHO.length+EXTRA,A=new Float32Array(TW*ROWS*4),bones=new THREE.DataTexture(A,TW,ROWS,THREE.RGBAFormat,THREE.FloatType);bones.minFilter=bones.magFilter=THREE.NearestFilter;bones.generateMipmaps=false;bones.name='people';
  const paint=(i,c)=>[null,c[0],c[1],c[2],c[3],c[4],c[5]||'rust','dark'].forEach((n,k)=>{const q=n?K[n]:[.40,.40,.40];A.set([q[0]*2,q[1]*2,q[2]*2,k?1:0],(i*TW+PAL+k)*4)});
  const ware=(i,n)=>A.set([...({loadCase:[.52,.27,.135],loadRoll:[.50,.40,.30],loadBag:[.36,.30,.24],loadSack:[.62,.56,.46]}[n]||[.5,.5,.5]),1],(i*TW+PAL+8)*4);
  WHO.forEach((w,i)=>{paint(i,w.c);ware(i,w.l||w.r);for(let j=0;j<ROW;j++)A.set([0,0,0,0,0,0,0,-50,0,0,0,0],(i*TW+j*3)*4)});for(let i=0;i<EXTRA;i++){paint(WHO.length+i,['wool','rust','grey','grey','grey']);ware(WHO.length+i,i<2?'loadRoll':'loadSack')}
  const kinds={};figs.scene.updateMatrixWorld(true);figs.scene.traverse(o=>{if(o.isSkinnedMesh){let n='';for(let q=o;q;q=q.parent)if(/^guard/.test(q.userData.name||q.name)){n=(q.userData.name||q.name).slice(5).replace(/_\d+$/,'');break}kinds[n]=o}});
  const map=kinds.p1.material.map;map.anisotropy=4;let map2=null;load.scene.traverse(o=>{if(o.isMesh)map2=o.material.map});yield;
  // ---- one material for bodies, bags and suitcases
  const mat=(map,bag)=>{const m=new THREE.MeshBasicNodeMaterial({fog:false,side:bag?THREE.DoubleSide:THREE.FrontSide}),who=attribute('who','vec2'),row=int(who.x),at=c=>textureLoad(bones,ivec2(c,row));
    m.positionNode=Fn(()=>{const j=attribute('skinIndex','uvec4'),w=attribute('skinWeight','vec4'),r0=vec4(0).toVar(),r1=vec4(0).toVar(),r2=vec4(0).toVar();for(const k of['x','y','z','w']){const b=int(j[k]).add(int(who.y)).mul(3).toVar();r0.addAssign(at(b).mul(w[k]));r1.addAssign(at(b.add(1)).mul(w[k]));r2.addAssign(at(b.add(2)).mul(w[k]))}
      const p=vec4(positionGeometry,1),n=normalGeometry;const N=normalize(vec3(r0.xyz.dot(n),r1.xyz.dot(n),r2.xyz.dot(n))).toVar(),Q=vec3(r0.dot(p),r1.dot(p),r2.dot(p)).toVar();
      // the wind in coat, blanket, scarf and hair (the same cloth as that of the men, men-cloth.js): at the back of the wind it is blown off and waves run down to the hem, in front of it it lies on the body. color.z = how loose, color.w = 1 skirt, 0 a free end
      if(!bag){const c=attribute('color','vec4'),W1=at(int(PAL+9)).toVar(),W2=at(int(PAL+10)).toVar(),L=c.z.mul(1.7).toVar(),D=vec3(W1.x,0,W1.y),up=vec3(0,1,0),X=vec3(D.z.negate(),0,D.x),y=positionGeometry.y,s=Q.dot(D),r=Q.dot(X),k=N.dot(D).toVar(),n0=k.min(0);
        const a=W2.x.sub(s.mul(13)).add(y.mul(9)).add(r.mul(4)).toVar(),b=W2.y.sub(s.mul(21)).add(y.mul(15)).sub(r.mul(7)).add(a.sin().mul(.8)).toVar(),wave=a.sin().mul(.62).add(b.sin().mul(.38)),out=k.mul(.46).add(.54).sub(n0.mul(n0).mul(.70));
        const amp=W1.w.mul(smoothstep(-.75,.35,k).mul(.8).add(.2)),h=L.mul(W1.z.mul(out).add(amp.mul(wave))).toVar(),skirt=N.mul(vec3(1,.25,1)).mul(h.max(-.012)).add(D.mul(W1.z.mul(L).mul(k.add(.35).max(0)).mul(.55))).add(up.mul(h.mul(h.abs()).mul(1.5))),tail=D.mul(W1.z.mul(1.9).add(W1.w.mul(wave).mul(.5))).add(up.mul(W1.z.mul(.75).add(W1.w.mul(b.sin()).mul(.6)))).add(X.mul(W1.w.mul(a.cos()).mul(1.3))).mul(L);
        Q.addAssign(mix(tail,skirt,c.w));const sl=L.mul(amp).mul(a.cos().mul(8).add(b.cos().mul(8)));N.assign(normalize(N.add(D.mul(sl).mul(.9)).sub(up.mul(sl).mul(.55))))}
      normalLocal.assign(N);return Q})();
    const c=attribute('color','vec4'),cloth=varying(bag?at(int(PAL+1)):at(int(c.x.mul(255/30).add(.5)).add(PAL))),ao=varying(c.y.max(.02).pow(.55)),t=texture(map).rgb,p=Li.car(positionWorld),n=Li.turn(normalize(normalWorld));
    let alb=bag?t.mul(varying(c.x)).mul(varying(at(int(PAL+8)).rgb)):mix(t.mul(ao).mul(.80),t.mul(cloth.rgb).mul(ao),cloth.a);
    // rubbed wool: a soft light rim towards the sky
    const y0=varying(bag?float(1):positionGeometry.y),out=smoothstep(1.4,2,p.z),S0=scene.userData.menShade,sh=S0?S0.shade(positionWorld.add(normalWorld.mul(.02))).mul(out).mul(.94).oneMinus():float(1),low=varying(bag?float(.8):smoothstep(-.1,1.25,positionGeometry.y).mul(.5).add(.5));
    // worn wool: lighter and darker spots as big as a hand, threads, and the grey of old snow at shoes and hems
    if(!bag){const n1=texture(noise,uv().mul(vec2(7,7))),n2=texture(noise,uv().mul(41));alb=alb.mul(mix(float(1),n1.r.mul(.52).add(n1.g.mul(.34)).add(.57).mul(n2.b.mul(.36).add(.82)),cloth.a));alb=mix(alb,vec3(.50,.52,.56),smoothstep(.30,-.02,y0.add(n1.b.sub(.5).mul(.24))).mul(n2.r.mul(.5).add(.35)).mul(out).mul(.55).mul(cloth.a))}
    const rim=float(1).sub(normalView.z.abs()).pow(3);m.colorNode=far(alb.mul(Li.light(p,n,sh,low)).add(alb.add(.02).mul(rim).mul(.30).mul(out).mul(sh.mul(.7).add(.3))));return m};
  const cloth=mat(map,false),bag=mat(map2,true);yield;
  // ---- the nets: every kind of person once, drawn as often as there are people of that kind
  const draws=[],draw=(g,m,rows,shift,name)=>{const G=new THREE.InstancedBufferGeometry;for(const k in g.attributes)G.setAttribute(k,g.attributes[k]);G.setIndex(g.index);const a=new THREE.InstancedBufferAttribute(new Float32Array(rows.length*2),2);a.setUsage(THREE.DynamicDrawUsage);rows.forEach((x,i)=>a.array.set([x,shift?shift(x):0],i*2));G.setAttribute('who',a);G.instanceCount=rows.length;const o=new THREE.Mesh(G,m);o.name='people_'+name;o.frustumCulled=false;o.castShadow=o.receiveShadow=false;o.renderOrder=2;o.layers.enable(6);root.add(o);draws.push({o,a,rows,shift});return o};
  for(const k of['p1','p2','p3','p4','p5','p6','p7','p8']){draw(yield*net(kinds[k]),cloth,WHO.flatMap((w,i)=>w.k===k?[i]:[]),null,k);yield}
  for(const n of['loadCase','loadBag','loadSack','loadRoll']){const o=load.scene.getObjectByName(n),g=plainNet(o);for(const[s,sh]of[['l',NB],['r',NB+1]]){}const rows=WHO.flatMap((w,i)=>w.l===n||w.r===n?[i]:[]);if(n==='loadRoll')rows.push(WHO.length,WHO.length+1);if(n==='loadSack')rows.push(WHO.length+2);draw(g,bag,rows,i=>i>=WHO.length||WHO[i].l===n?NB:NB+1,n);yield}
  // bundles that stay on the bench: the last thing one sees in there
  [[-1.0,.68,-1.28,1.2,.2],[1.15,.68,-1.25,-.9,1.35],[-1.62,.98,-1.2,.3,0]].forEach(([x,y,z,a,b],i)=>{const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,a,b)).setPosition(x,y,z).elements;for(let r=0;r<3;r++)A.set([m[r],m[4+r],m[8+r],m[12+r]],((WHO.length+i)*TW+NB*3+r)*4)});
  const crate=new THREE.Group;crate.position.copy(root.position);crate.rotation.copy(root.rotation);crate.add(crateOf({F,Li,noise}));crate.visible=false;scene.add(crate);const room=roomOf({P,F,Li,noise});yield;const glass=yield*glassOf({P,F,Li,noise});const car=yield*carCut(P,F);scene.add(root);
  // the shadows that they throw: men-shadow.js draws them with those of the men
  const spots=[];(scene.userData.casters??=[]).push({root,points:()=>spots});
  // ---- the picture card gets to know all of it before anybody looks
  if(r&&camera)for(const o of[root,crate,room,glass])yield*warm(r,camera,scene,o,seen.rt,seen.mrt);
  let last=-99,shown='';const mid=V(),air=WHO.map((w,i)=>{const man={opt:{seed:31+i*3},now:{x:0,y:0,z:0},root:{traverse(){}}};return{man,c:clothOf(man)}});
  return{root,crate,L,K:Kd,mv,draws,bones,car,room,glass,Li,
    set(t,wave,now=t){const on=t>=0;root.visible=room.visible=glass.visible=on;car.set(on,on?soft(span(t,...T.door)):0);if(!on){last=-99;spots.length=0;return}
      const u=Li.u;u.lamp.value=soft(span(t,...T.lamp))*(1+.05*wob(t,3,2.3));u.open.value=soft(span(t,...T.door));u.sun.value=.66+.78*soft(span(t,LAST-2,LAST+9));glass.set(t);
      const all=Math.abs(t-last)>.2,n=Math.round(t*60);last=t;let key='';spots.length=0;
      for(const m of L){const g=Kd.goes(m.i),inside=t<g,p=inside&&m.w.q>=0?Kd.place(m.i,t):null;
        // who stands far back in the queue can be seen neither through the door nor through a window
        m.on=!(p&&p.k>9.2);key+=m.on?1:0;if(!m.on)continue;const calm=inside?p&&p.k>1.6:t>Kd.there(m.i)+1&&!Kd.hugs.some(h=>(h.a===m.i||h.b===m.i)&&t<h.t1+.5)&&t<wave-1;
        if(all||!calm||m.at<0||(n+m.i)%3===0){mv.pose(m,t,wave);m.fresh=true}else m.fresh=false;m.at=t}
      mv.together(t,wave);for(const m of L)if(m.on){if(m.fresh||all)mv.write(m,A,m.i*TW*4);if(t>Kd.goes(m.i))spots.push(V(m.x,m.y+.9*m.S,m.z))}
      // the wind where each one stands; in the car there is hardly any
      for(const m of L)if(m.on){const{man,c}=air[m.i],o=(m.i*TW+PAL+9)*4,d=Kd.loc(m.x,m.z)[1],q=.10+.90*soft((d-1.5)/.7);man.now.x=m.x;man.now.y=m.y;man.now.z=m.z;c.step(now);A[o]=c.dx*F.r.x+c.dz*F.r.z;A[o+1]=c.dx*F.n.x+c.dz*F.n.z;A[o+2]=c.k.x*q*1.35;A[o+3]=c.k.y*q*1.35;A[o+4]=c.k.z;A[o+5]=c.k.w}
      glass.shapes(L,Kd,t);bones.needsUpdate=true;
      if(key!==shown){shown=key;for(const d of draws){let k=0;for(const x of d.rows)if(x>=WHO.length||L[x].on)d.a.array.set([x,d.shift?d.shift(x):0],k++*2);d.a.needsUpdate=true;d.o.geometry.instanceCount=k;d.o.visible=k>0}}}}}
// the ways of all 31 take a while: a few at a time
function* crowdSteps(P,M){return yield* crowd(P,M)}
// how loose the cloth is at a point of the standing figure (1 = half a metre of free coat above it), and whether it is a skirt (1) or a free end (0): coat, legs, scarf, blanket, long hair
const looseOf=(part,x,y,z)=>part===1&&y<1.02?[Math.pow(clamp((1.02-y)/.5),1.25),1]:part===6&&y<1.25?[.75*clamp((1.25-y)/.5),1]:part===5&&y<1.44?[clamp((1.44-y)/.28)*.9,0]:part===0&&y<1.50&&z<-.045?[clamp((1.50-y)/.30)*.55,0]:part===2&&y>.12&&y<.75?[.10*soft((.75-y)/.3)*soft((y-.1)/.15),1]:[0,1];
// a figure of the file as a net in its standing pose; the bones get the numbers of families-crowd.js
function* net(o){const s=o.geometry.attributes,n=s.position.count,D=new THREE.Matrix4().multiplyMatrices(o.skeleton.bones[0].matrixWorld,o.skeleton.boneInverses[0]),N3=new THREE.Matrix3().getNormalMatrix(D),v=V(),ix=o.skeleton.bones.map(b=>Math.max(0,BONE.indexOf((b.userData.name||b.name).replace(/_\d+$/,x=>/spine_|neck_/.test(b.userData.name||b.name)?x:'')))),p=new Float32Array(n*3),q=new Int8Array(n*4),J=new Uint8Array(n*4),W=new Uint8Array(n*4);
  for(let i=0;i<n;i++){v.fromBufferAttribute(s.position,i).applyMatrix4(D);p.set([v.x,v.y,v.z],i*3);v.fromBufferAttribute(s.normal,i).applyMatrix3(N3).normalize();q.set([v.x*127,v.y*127,v.z*127,0],i*4);let sum=0;for(let k=0;k<4;k++){J[i*4+k]=ix[s.skinIndex.getComponent(i,k)];const w=k<3?Math.round(s.skinWeight.getComponent(i,k)*255):255-sum;W[i*4+k]=Math.max(0,w);sum+=w}}yield;
  const g=new THREE.BufferGeometry,uvs=new Float32Array(n*2),c=new Uint8Array(n*4);for(let i=0;i<n;i++){uvs[i*2]=s.uv.getX(i);uvs[i*2+1]=s.uv.getY(i);for(let k=0;k<2;k++)c[i*4+k]=s.color.getComponent(i,k)*255+.5;const[L,K_]=looseOf(Math.round(c[i*4]/30),p[i*3],p[i*3+1],p[i*3+2],s.normal&&o.userData.hair);c[i*4+2]=Math.min(255,L/1.7*255);c[i*4+3]=K_*255}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(q,4,true));g.setAttribute('uv',new THREE.BufferAttribute(uvs,2));g.setAttribute('skinIndex',new THREE.BufferAttribute(J,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4,true));g.setAttribute('color',new THREE.BufferAttribute(c,4,true));g.setIndex(new THREE.BufferAttribute(Uint16Array.from(o.geometry.index.array),1));return g}
function plainNet(o){o.updateWorldMatrix(true,true);let me=null;o.traverse(x=>{if(x.isMesh)me=x});const s=me.geometry.attributes,n=s.position.count,rel=new THREE.Matrix4().copy(o.matrixWorld).invert().multiply(me.matrixWorld),v=V(),g=new THREE.BufferGeometry,p=new Float32Array(n*3),q=new Int8Array(n*4),uvs=new Float32Array(n*2),c=new Uint8Array(n*4),W=new Uint8Array(n*4);for(let i=0;i<n;i++){v.fromBufferAttribute(s.position,i).applyMatrix4(rel);p.set([v.x,v.y,v.z],i*3);v.fromBufferAttribute(s.normal,i);q.set([v.x*127,v.y*127,v.z*127,0],i*4);uvs[i*2]=s.uv.getX(i);uvs[i*2+1]=s.uv.getY(i);c[i*4]=(s.color?s.color.getX(i):1)*255;c[i*4+1]=255;W[i*4]=255}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(q,4,true));g.setAttribute('uv',new THREE.BufferAttribute(uvs,2));g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(n*4),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4,true));g.setAttribute('color',new THREE.BufferAttribute(c,4,true));g.setIndex(new THREE.BufferAttribute(Uint16Array.from(me.geometry.index.array),1));return g}
// the picture card gets to know every net of `top` before anybody sees it: one after the other, each in a picture of its own
function* warm(r,camera,scene,top,rt,mr){const L=[];top.traverse(o=>{if(o.isMesh)L.push(o)});for(const o of L){const kids=o.children,vis=o.visible,r0=r.getRenderTarget(),m0=r.getMRT();let p=null;try{o.children=[];o.visible=true;if(rt){r.setRenderTarget(rt);r.setMRT(mr)}p=r.compileAsync(o,camera,scene)}catch(e){console.warn('families, compile: '+e.message)}o.children=kids;o.visible=vis;r.setRenderTarget(r0);r.setMRT(m0);if(p)yield p.catch(e=>console.warn('families, compile: '+e.message));yield}}
const inCar=(P,F,o)=>{o.position.copy(F.o).sub(P.nextcar.position);o.rotation.y=F.yaw;P.nextcar.add(o);return o};
// ---- the room of the car: boards, a bench along the back wall, painted walls, two poles, the lantern at the door jamb
function roomOf({P,F,Li,noise}){const p=[],n=[],c=[],I=[],quad=(a,b,d,e,N,col,k=0)=>{const o=p.length/3;for(const x of[a,b,d,e]){p.push(...x);n.push(...N);c.push(...col,k)}I.push(o,o+1,o+2,o,o+2,o+3)};
  const box=(x0,x1,y0,y1,z0,z1,col,k=0,s=1,lid=0)=>{const q=[[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]],[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1]],[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0]],[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0]],[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0]],[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0]]];for(const[a,b,d,e,N]of q)if(s>0)quad(a,b,d,e,N,col,k);else if(N[2]!==1&&(!N[1]||N[1]===lid))quad(b,a,e,d,N.map(x=>-x),col,k)};
  const wood=[.16,.095,.050],cream=[.50,.42,.29],red=[.20,.050,.036],iron=[.10,.10,.105];
  // walls from inside: lower half red, upper half cream; the floor is a sheet of its own
  box(-2.42,2.42,.125,1.02,-1.45,1.50,red,.1,-1);box(-2.42,2.42,1.02,2.36,-1.45,1.50,cream,.1,-1,1);quad([-2.42,.13,1.40],[2.42,.13,1.40],[2.42,.13,-1.45],[-2.42,.13,-1.45],[0,1,0],[.105,.075,.052],.2);quad([-.72,.13,1.58],[.72,.13,1.58],[.72,.13,1.40],[-.72,.13,1.40],[0,1,0],[.105,.075,.052],.2);
  box(-2.4,2.4,.50,.555,-1.44,-1.04,wood,.3);box(-2.4,2.4,.62,.98,-1.45,-1.41,wood,.3);for(const x of[-2.2,-.75,.75,2.2])box(x-.03,x+.03,.12,.50,-1.42,-1.10,iron);
  for(const x of[-.86,.86])box(x-.017,x+.017,.12,2.4,.86,.894,[.33,.33,.34]);
  // the frame of the door
  box(-.775,-.722,.13,2.13,1.42,1.535,iron);box(.722,.775,.13,2.13,1.42,1.535,iron);box(-.775,.775,2.10,2.15,1.42,1.535,iron);box(-.71,.71,.105,.136,1.50,1.565,[.22,.22,.23]);
  // the lantern
  const cyl=(x,y0,y1,z,r0,r1,col,k=0,m=10)=>{for(let i=0;i<m;i++){const a=i/m*2*PI,b=(i+1)/m*2*PI,q=(t,r,y)=>[x+S(t)*r,y,z+C(t)*r],w=(a+b)/2;quad(q(a,r0,y0),q(b,r0,y0),q(b,r1,y1),q(a,r1,y1),[S(w),0,C(w)],col,k)}},[lx,ly,lz]=LAMP;
  cyl(lx,ly-.115,ly-.07,lz,.062,.058,iron);cyl(lx,ly-.07,ly+.05,lz,.044,.040,[1,.56,.20],2);cyl(lx,ly+.05,ly+.10,lz,.056,.022,iron);cyl(lx,ly+.10,2.12,lz,.005,.005,iron,0,5);for(const s of[-1,1])cyl(lx+s*.056,ly-.07,ly+.05,lz,.005,.005,iron,0,5);
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(c),4));g.setIndex(I);
  const m=new THREE.MeshBasicNodeMaterial({fog:false}),a=attribute('color','vec4'),q=positionLocal,N=normalLocal,k=a.w,n1=texture(noise,q.xy.mul(.45).add(q.zz.mul(vec2(.31,.17)))),n2=texture(noise,vec2(q.x.mul(.7),q.z.mul(3.1)).add(q.yy.mul(vec2(.2,2.3)))),is=(x)=>smoothstep(.04,.02,k.sub(x).abs());
  // boards: joints, worn and wet, a little snow at the door
  const joint=smoothstep(.035,.0,fract(q.x.mul(7.1)).sub(.5).abs().sub(.465).negate()),snow=smoothstep(.62,1.08,n1.g.mul(.45).add(n2.g.mul(.25)).add(smoothstep(1.12,1.60,q.z).mul(.52)).sub(smoothstep(.75,1.3,q.x.abs()).mul(.4))),floor=a.rgb.mul(n2.r.mul(.9).add(.5)).mul(joint.mul(.6).oneMinus()),slat=smoothstep(.0,.06,fract(q.z.mul(9)).sub(.5).abs().sub(.40).negate().add(.02));
  let col=a.rgb.mul(n1.r.mul(.5).add(.72));col=mix(col,mix(floor,vec3(.52,.55,.60),snow.mul(.7)),is(.2));col=mix(col,a.rgb.mul(n2.g.mul(.8).add(.55)).mul(slat.mul(.5).add(.5)),is(.3));
  // darker in the corners and under the bench
  const oc=smoothstep(-1.5,-1.05,q.z).mul(.45).add(.55).mul(smoothstep(.0,.5,q.x.abs().sub(2.5).negate()).mul(.4).add(.6)).mul(mix(float(1),smoothstep(-1.0,-.75,q.z).mul(.75).add(.25),step(q.y,.49)));
  m.colorNode=far(mix(col.mul(Li.inside(q,N)).mul(oc),a.rgb.mul(Li.u.lamp.mul(7)),step(1.5,k)));quiet(m,.6);const o=inCar(P,F,new THREE.Mesh(g,m));o.name='nextcar_room';o.frustumCulled=false;o.visible=false;return o}
// ---- a wooden box in the snow at the right end of the planks: without it they would have to jump down there
function crateOf({F,Li,noise}){const g=new THREE.BoxGeometry(CRATE.u1-CRATE.u0,.46,CRATE.d1-CRATE.d0),m=new THREE.MeshBasicNodeMaterial({fog:false}),q=positionLocal,N=normalLocal,n1=texture(noise,vec2(q.x.mul(2.1).add(q.y.mul(.3)),q.z.mul(1.3).add(q.y.mul(.9)))),n2=texture(noise,vec2(q.z.mul(.6).add(q.x.mul(.55)),q.y.mul(4.3).add(q.x.mul(3)).mul(step(.5,N.y).oneMinus()).add(q.x.mul(5).mul(step(.5,N.y))))),top=step(.5,N.y);
  const gap=smoothstep(.012,.004,mix(fract(q.y.add(.02).div(.155)).sub(.5).abs().mul(.155),fract(q.x.div(.153)).sub(.5).abs().mul(.153),top).sub(.0775).abs()),wood=vec3(.20,.150,.105).mul(n2.r.mul(.9).add(.45)),snow=smoothstep(.10,.42,n1.r.mul(.6).add(n2.g.mul(.4))).mul(.94).mul(top).max(smoothstep(-.05,-.16,q.y.add(n1.g.sub(.5).mul(.12))).mul(.9));
  const p=Li.car(positionWorld),n=Li.turn(normalize(normalWorld));m.colorNode=far(mix(wood,vec3(.60,.63,.70),snow).mul(gap.mul(.75).oneMinus()).mul(Li.light(p,n)).mul(mix(smoothstep(-.23,.05,q.y).mul(.4).add(.6),float(1),top)));quiet(m,1);const o=new THREE.Mesh(g,m);o.name='people_box';o.position.set((CRATE.u0+CRATE.u1)/2,CRATE.y-.23,(CRATE.d0+CRATE.d1)/2);o.rotation.y=.02;o.layers.enable(6);return o}
// ---- the frosted panes: four in the wall, two in the leaves of the door
const OUTWARD=.042; // the leaves of the door come this far out of the wall before they slide
const PANES=[[-2.36,-1.72,0,[.02,.10,.17]],[-1.62,-.98,0,[-.05,.05,.13]],[.98,1.62,0,[-.02,.0,.19]],[1.72,2.36,0,[.03,.12,.17]],[-.64,-.11,-1,[0,0,0]],[.11,.64,1,[.05,.14,.10]]],P0=1.08,P1=2.04,wallAt=y=>1.6-.035*clamp((y-1)/1.4);
function* glassOf({P,F,Li,noise}){const p=[],a=[],b=[],I=[];PANES.forEach(([x0,x1,leaf,h],i)=>{const o=p.length/3,off=leaf?.0235:-.012,cx=(x0+x1)/2;for(const[x,y]of[[x0,P0],[x1,P0],[x1,P1],[x0,P1]]){p.push(x,y,wallAt(y)+off+.004);a.push(x-cx,y-1.56,(x1-x0)/2,leaf);b.push(...h,i)}I.push(o,o+1,o+2,o,o+2,o+3)});
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(p.length).map((_,i)=>i%3===2?1:0),3));g.setAttribute('pane',new THREE.BufferAttribute(new Float32Array(a),4));g.setAttribute('hole',new THREE.BufferAttribute(new Float32Array(b),4));g.setIndex(I);
  const uSlide=uniform(0),uT=uniform(-1),MAN=Array.from({length:12},()=>new THREE.Vector4(0,-9,1,1)),uMan=uniformArray(MAN,'vec4'),w=new THREE.DataTexture(yield*wiped(),128,192,THREE.RGBAFormat,THREE.HalfFloatType);w.minFilter=w.magFilter=THREE.LinearFilter;w.needsUpdate=true;
  const m=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false}),A=attribute('pane','vec4'),B=attribute('hole','vec4'),q=A.xy,id=B.w,s=q.add(vec2(id.mul(1.37),id.mul(.61))),n1=texture(noise,s.mul(1.15)),n2=texture(noise,s.mul(6.3)),n3=texture(noise,vec2(s.x.mul(15),s.y.mul(11)));
  m.positionNode=positionGeometry.add(vec3(A.w.mul(uSlide).mul(.70),0,A.w.abs().mul(uSlide.mul(8).min(1)).mul(OUTWARD)));
  // who stands behind the ice: a dark soft shape against the lamp, the softer the further he stands from the pane (x, top of the head, distance, size)
  const at=positionLocal.xy,dark=Fn(()=>{const d=float(0).toVar();Loop(12,({i})=>{const M=uMan.element(i),e=at.sub(M.xy),z=M.w,so=M.z.mul(.16).add(.035),head=smoothstep(so.negate(),so,length(vec2(e.x,e.y.add(z.mul(.13))).div(vec2(.82,1))).sub(z.mul(.115))).oneMinus(),body=smoothstep(so.negate(),so,e.x.abs().sub(z.mul(.23)).max(e.y.add(z.mul(.30)).add(e.x.abs().mul(.35)))).oneMinus();d.assign(d.max(head.max(body).mul(float(1).sub(M.z.mul(.34)).max(0))))});return d})();
  const edge=A.z.sub(q.x.abs()).min(float(.48).sub(q.y.abs())),rag=n1.r.sub(.5).mul(.16).add(n2.g.sub(.5).mul(.05)),old=smoothstep(.02,-.05,length(q.sub(B.xy).mul(vec2(1,.8))).sub(B.z).add(rag)).mul(step(.01,B.z));
  // the fresh hole in the left leaf: when each spot was wiped is written in a picture
  const W=texture(w,q.sub(vec2(0,PEEP[1]-1.56)).div(vec2(.64*.8,.96*.8)).add(.5)),mine=step(3.5,id).mul(step(id,4.5)),fresh=smoothstep(.010,-.018,W.g.add(n2.r.sub(.5).mul(.03))).mul(smoothstep(W.r,W.r.add(.12),uT)).mul(mine);
  const thick=smoothstep(.0,.20,edge).oneMinus().mul(.45).add(smoothstep(.1,-.45,q.y).mul(.25)).add(n1.g.sub(.5).mul(.9)).add(n2.b.sub(.5).mul(.35)).add(.60).clamp(0,1),dens0=mix(mix(float(.46),float(.90),thick),float(.16),old).mul(fresh.mul(.93).oneMinus()).add(n3.r.sub(.5).mul(.10)).clamp(.02,1),over=A.w.abs().mul(smoothstep(.12,.45,uSlide)),dens=mix(dens0,float(1),over);
  const cold=vec3(.33,.385,.48).mul(n2.r.mul(.35).add(n1.b.mul(.60)).add(.36)),d0=attribute('position','vec3').sub(vec3(...LAMP2)),glow=vec3(1.1,.47,.13).mul(n1.r.mul(.55).add(n2.g.mul(.25)).add(.42)).mul(float(1).div(d0.dot(d0).mul(.20).add(1))),lit=cold.mul(.24).add(glow.mul(.86).mul(dark.mul(.90).oneMinus())),lay=mix(cold.mul(.26).add(glow.mul(.80).mul(dark.mul(.88).oneMinus())),cold.mul(.10).add(glow.mul(.34).mul(dark.mul(.8).oneMinus())),fresh.mul(.85));
  m.colorNode=far(mix(mix(mix(cold,vec3(.045,.065,.10),old.mul(.9)),lit,Li.u.lamp),lay,over));m.opacityNode=mix(float(1),dens,Li.u.lamp);quiet(m);const o=inCar(P,F,new THREE.Mesh(g,m));o.name='nextcar_panes';o.renderOrder=3;o.frustumCulled=false;o.visible=false;o.set=t=>{uT.value=(t-T.wipe)/(T.wiped-T.wipe)*WIPE;uSlide.value=soft(span(t,...T.door))};
  o.shapes=(L,Kd,t)=>{const E=Kd.loc(0,0),ey=.15-Kd.Y,q=[];for(const m of L){const[u,d]=Kd.loc(m.x,m.z);if(!m.on||d>1.5)continue;const y=m.y-Kd.Y+m.P[5][1]*m.S+.20*m.S,k=(1.6-d)/(E[1]-d);q.push([1.6-d,u+(E[0]-u)*k,y+(ey-y)*k,m.S])}q.sort((a,b)=>a[0]-b[0]);MAN.forEach((v,i)=>{const a=q[i];a?v.set(a[1],a[2],a[0],a[3]):v.set(0,-9,1,1)})};return o}
// ---- the leaves of the door and the painted panes are cut out of the car; as long as nobody comes, they lie where they were
function* carCut(P,F){let next=null;P.nextcar?.traverse(o=>{if(o.name==='st_next')next=o});if(!next)return{set(){}};P.nextcar.updateWorldMatrix(true,true);
  const G=next.geometry,A=G.attributes.position,I=G.index.array,n=A.count,L=new Float32Array(n*3),v=V();for(let i=0;i<n;i++){v.fromBufferAttribute(A,i).add(next.position).add(P.nextcar.position).sub(F.o);L.set([v.x*F.r.x+v.z*F.r.z,v.y,v.x*F.n.x+v.z*F.n.z],i*3)}yield;
  const wall=y=>1.6-.035*clamp((y-1)/1.4)-.26*(1-Math.sqrt(Math.max(0,1-clamp((.30-y)/.30)**2))),cut=[[],[],[]];
  for(let i=0;i<I.length;i+=3){const t=[I[i],I[i+1],I[i+2]];if(t[0]===t[1])continue;let ok=true,far=-9,x=0,pane=-1;for(const k of t){const a=L[k*3],y=L[k*3+1],d=L[k*3+2],e=d-wall(y);x+=a;far=Math.max(far,e);if(Math.abs(a)>.775||y<.10||y>2.17||d<1.35)ok=false;const j=PANES.findIndex(q=>a>q[0]-.006&&a<q[1]+.006&&y>P0-.006&&y<P1+.006&&Math.abs(e-(q[2]?.0235:-.012))<.006);pane=pane===-1?j:pane===j?j:-2}
    const J=pane>=0?2:ok&&far>=.012?(x>0?1:0):-1;if(J<0)continue;cut[J].push(...t);I[i+1]=I[i+2]=I[i]}
  G.index.needsUpdate=true;yield;const part=(J,name)=>{const g=new THREE.BufferGeometry;for(const k in G.attributes)g.setAttribute(k,G.attributes[k]);g.setIndex(J);const m=new THREE.Mesh(g,next.material);m.name=name;m.position.copy(next.position);m.frustumCulled=false;m.castShadow=false;P.nextcar.add(m);return m},out=[part(cut[0],'st_nextdoor0'),part(cut[1],'st_nextdoor1')],panes=part(cut[2],'st_nextpanes');
  return{parts:out,panes,counts:cut.map(c=>c.length/3),set(on,k){panes.visible=!on;out.forEach((o,s)=>{const d=(s?1:-1)*.70*k;o.position.copy(next.position).addScaledVector(F.r,d).addScaledVector(F.n,OUTWARD*soft(k*8))})}}}

// ------------------------------------------------------------------ the first sun on the ledge
// One lamp more, as wide as the sky, whose colour is nothing below a border: a slanting plane (the shadow of the ridge on the right) that sinks. Hands, rifle, snow and rock all follow, no material is touched
function sunrise({scene,P,noise}){const own=new WeakMap,mine=o=>{let v=own.get(o);if(v===undefined){v=false;for(let q=o;q;q=q.parent)if(q===P.root)v=!/^st_|flag|men/.test(o.name);own.set(o,v)}return v},l= /* snow and rock of the ledge carry their own painted shade, which takes most of a lamp away: they get more of it */new THREE.DirectionalLight(0xffffff,1),uE=uniform(99),W=positionWorld,n=texture(noise,W.xz.mul(.23).add(W.yy.mul(vec2(.31,.17)))).rgb,f=texture(noise,W.xz.mul(1.9).add(W.yy.mul(1.3))).g,h=W.y.mul(.45).sub(W.x.mul(.40)).sub(W.z.mul(.05)).add(n.r.sub(.5).mul(.55)).add(f.sub(.5).mul(.10)),lit=smoothstep(uE.sub(.06),uE.add(.16),h),near=smoothstep(60,25,W.sub(cameraPosition).length());
  l.colorNode=mix(vec3(1.0,.34,.11),vec3(1.0,.55,.25),smoothstep(uE,uE.add(1.1),h)).mul(lit).mul(near).mul(uniform(4.6).onObjectUpdate(({object:o})=>mine(o)?6.6:5));l.position.set(8,4.4,-1.2);l.castShadow=false;l.name='sunrise';scene.add(l,l.target);
  let L=[];const me={},at=t=>{if(me.force!=null)return me.force;let v=99;for(const s of L)if(t>=s.T)v=lerp(s.a,s.b,s.e(clamp((t-s.T)/s.D)));return v};
  return Object.assign(me,{l,at,go(T,s){L=L.filter(x=>x.T<T);const a=at(T);if(!s)L.push({T,D:80,a:.95,b:.20,e:k=>.60*soft(k*14)+.40*k});else L.push({T,D:s,a:a>50?.3:a,b:-2.1,e:k=>.55*k*k+.45*k*k*k})},
    jump(now,to){L=/sign|search/.test(to)?[]:to==='roof'?[]:to==='wait'?[{T:now-1,D:1,a:.3,b:.3,e:k=>k}]:[{T:now-1,D:1,a:-3.2,b:-3.2,e:k=>k}]},set(t){uE.value=at(t)}})}

// ------------------------------------------------------------------ all of it
export async function families({r,scene,P,M=null,camera=null,sun=null,only='',now=false}={}){
  {const F=carFrame(P),at=F.o.clone().addScaledVector(F.r,PANE.x).addScaledVector(F.n,1.6-.014+.012);at.y+=PANE.y;P.points.peek=at} // what the scope looks at in the part 'window', known from the start
  const noise=noiseTex(),seen={rt:null,mrt:null},q=new URLSearchParams(globalThis.location?.search||'');let Tw=null,Tf=null,Tv=null,G=null,H=null,Q=null,t_=0,first=null;try{Q=sunrise({scene,P,noise})}catch(e){console.error('families, sun: '+e.message)}
  // ---- building in small pieces: a list of jobs, each stops at every `yield` and goes on in the next picture
  const jobs=[];let busy=false,cur=null,give;const need=()=>{if(jobs.asked)return;jobs.asked=true;if(!only||only==='window')jobs.push(['window',pane({r,P,noise}),x=>{G=me.G=x}]);if(!only||only==='people')jobs.push(['people',people({scene,P,M,r,camera,noise,seen}),x=>{H=me.H=x}])};
  // which picture target the scene is drawn into: the programs have to be made for just that one
  const was=scene.onBeforeRender;scene.onBeforeRender=(R,s,c,rt)=>{was?.call(scene,R,s,c,rt);if(c===camera&&!seen.rt){seen.rt=rt||R.getRenderTarget();seen.mrt=R.getMRT()}};
  const cost=[];function build(ms=5){const t0=performance.now();while(!busy&&(cur||jobs.length)){cur??=jobs.shift();const a=performance.now();let x;try{x=cur[1].next(give)}catch(e){console.error(`families, ${cur[0]}: ${e.message} ${(e.stack||'').split('\n')[1]}`);cur=null;give=undefined;continue}give=undefined;const b=performance.now();cost.push([cur[0],+(b-a).toFixed(1)]);if(x.done){cur[2](x.value);cur=null}else if(x.value?.then){busy=true;x.value.then(v=>{give=v;busy=false},e=>{console.error('families: '+e.message);cur=null;busy=false})}if(b-t0>ms)break}return!!jobs.asked&&!busy&&!cur&&!jobs.length}
  const whole=async()=>{need();while(!build(1e9))await new Promise(f=>setTimeout(f,0))};
  // the crate they step down on is put there while he looks somewhere else
  const dir=V(),car_=carFrame(P).o,away=c=>!!c&&c.getWorldDirection(dir).dot(V().copy(car_).sub(c.position).normalize())<C(.07);
  const me={G,H,Q,cost,need,build,whole,get ready(){return!!jobs.asked&&!busy&&!cur&&!jobs.length},window(T){need();Tw=T},families(T){need();Tf=T;Tv=null},wave(T){Tv=T},sun(T,s=0){Q?.go(T,s);if(s)need()},
    view(t){return Tf===null?null:viewAt(P,t-Tf)},
    clear(now,to){Tf=Tv=null;Q?.jump(now,to||'sign');Tw=/out|alarm|families/.test(to||'')?now-40:null;if(G)G.glass.visible=false;if(/wait|out|alarm|families/.test(to||''))need()},
    update(t,cam){t_=t;first??=t;if(t<first)first=t;if(t-first>12&&!jobs.asked)for(const f of['window','families','loads'])grab(f).catch(()=>{});if(jobs.asked&&!me.ready)build();
      if(G){if(Tw===null||Tf!==null&&H){if(G.glass.visible&&Tf!==null)G.free();G.glass.visible=false}else G.set(t-Tw,cam?.position)}Q?.set(t);if(H&&!H.crate.visible&&(Tf!==null||away(cam)))H.crate.visible=true;if(H)H.set(Tf===null?-1:t-Tf,(Tv===null?T.wave:Tv-(Tf??0)),t)}};
  // whoever starts in the middle of the story, and the player of the tests, gets everything at once
  if(now||only||q.has('bot')&&!q.has('lazy')||/wait|out|alarm|families/.test(q.get('from')||''))await whole();return me}
