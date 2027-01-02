// What a bullet does where it lands: powder snow, stone, frosted iron, cloth; also the thud of a body in the snow and the spent case of our own rifle.
//
//   const I=await impacts({scene,P,sun});           // P.wind(p,t) carries the dust, P.height(x,z) stops the chips; both may be missing
//   I.snow(point,normal,{dir});                      // point, normal, dir: THREE.Vector3 or [x,y,z], world; dir = the way the bullet flew
//   I.update(t);                                     // every frame, t = seconds on the same clock as P.update(t)
// Every particle is a pure function of its birth and of t, worked out by the graphics card: nothing to simulate, and any moment can be shown in any order. More in out/fall/NOTES.md
import * as THREE from 'three/webgpu';
import {attribute,uv,vec2,vec3,vec4,float,uniform,texture,mix,min,max,step,sin,cos,exp,sqrt,abs,floor,mod,dot,normalize,length,cross,varying,Fn,cameraViewMatrix,cameraProjectionMatrix,screenSize,positionGeometry,normalGeometry,positionWorld,select} from 'three/tsl';import {smoothstep} from './safe.js';import {SET} from './device.js';
const {Vector3:V}=THREE,vec=p=>p.isVector3?p.clone():Array.isArray(p)?new V(...p):new V(p.x,p.y,p.z),UP=new V(0,1,0);
const rnd=seed=>{let a=(seed*2654435761)>>>0||1;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const AIR=1.55; // powder in the air catches light from every side: it is brighter than the snow it came from, and that is how it shows on a white field
export const TINT={snow:[.90,.925,.96],concrete:[.56,.53,.48],rock:[.40,.40,.41],cloth:[.80,.80,.76],frost:[.90,.94,.99]};

export async function impacts({scene,P=null,sun=null,dust=1100,grains=6000,chips=320,marks=64,seed=1}={}){
  const root=new THREE.Group();root.name='impacts';scene.add(root);
  const sheet=await new THREE.TextureLoader().loadAsync(new URL('../out/fall/puffs.png',import.meta.url).href);sheet.colorSpace=THREE.NoColorSpace;sheet.anisotropy=4;sheet.generateMipmaps=true;sheet.minFilter=THREE.LinearMipmapLinearFilter;
  // fine powder in the cloud itself: small grains with smaller pictures of themselves, so that they melt together far away
  const fine=(()=>{const n=128,a=new Uint8Array(n*n*4),r=rnd(77),h=Float32Array.from({length:n*n},()=>r());for(let y=0;y<n;y++)for(let x=0;x<n;x++){let m=0;for(const [i,j,w]of [[0,0,.5],[1,0,.2],[0,1,.2],[1,1,.1]])m+=w*h[((y+j)%n)*n+(x+i)%n];const k=(y*n+x)*4,v=Math.max(0,Math.min(1,(m-.5)*2.2+.5));a[k]=a[k+1]=a[k+2]=v*255;a[k+3]=255}const t=new THREE.DataTexture(a,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t})();
  // light on something that lies open under the sky: the sky's part is added up once from its picture. On phones powder and crumbs use it instead of the whole light sum for every point
  const plain=SET.name!=='computer',sky=[.55,.62,.74];{const e=scene.environment,d=e?.image?.data,W=e?.image?.width,H=e?.image?.height;if(plain&&d instanceof Uint16Array&&d.length===W*H*4){let n=0;sky.fill(0);const f=THREE.DataUtils.fromHalfFloat;for(let y=0;y<H/2;y+=4){const a=(y+.5)/H*Math.PI,w=Math.cos(a)*Math.sin(a);for(let x=0;x<W;x+=8){const i=(y*W+x)*4;n+=w;for(let c=0;c<3;c++)sky[c]+=w*f(d[i+c])}}for(let c=0;c<3;c++)sky[c]*=(scene.environmentIntensity??1)/n}}
  const uOpen=uniform(new THREE.Color(...sky)),openLight=()=>{if(sun?.isLight)uOpen.value.setRGB(...sky.map((v,i)=>v+sun.color.toArray()[i]*sun.intensity*Math.max(0,uSun.value.y)/Math.PI))};
  const airy=name=>{const m=new(plain?THREE.MeshBasicNodeMaterial:THREE.MeshStandardNodeMaterial)({transparent:true,depthWrite:false});if(!plain){m.roughness=1;m.metalness=0}m.name=name;return m};
  const uT=uniform(-1e3),uSun=uniform(new V(.5,.72,-.48).normalize()),uGain=uniform(1);let now=0,count=0,warm=3;
  const right=vec3(cameraViewMatrix.element(0).x,cameraViewMatrix.element(1).x,cameraViewMatrix.element(2).x),up=vec3(cameraViewMatrix.element(0).y,cameraViewMatrix.element(1).y,cameraViewMatrix.element(2).y),back=vec3(cameraViewMatrix.element(0).z,cameraViewMatrix.element(1).z,cameraViewMatrix.element(2).z);
  const toView=n=>cameraViewMatrix.mul(vec4(n,0)).xyz;

  // ---- a ring of particles: one buffer of n x k numbers, written once at birth
  function ring(name,geo,n,k,parts){const g=new THREE.InstancedBufferGeometry();g.index=geo.index;for(const a in geo.attributes)g.setAttribute(a,geo.attributes[a]);g.instanceCount=1;const a=new Float32Array(n*k).fill(0);for(let i=0;i<n;i++)a[i*k+3]=-1e4;
    const b=new THREE.InstancedInterleavedBuffer(a,k,1);b.setUsage(THREE.DynamicDrawUsage);parts.forEach((p,i)=>g.setAttribute(p,new THREE.InterleavedBufferAttribute(b,4,i*4)));
    let at=0,last=-1e4;const o={g,put(...x){a.set(x,at*k);last=Math.max(last,x[3]+(o.lives?o.lives(x):4));at=(at+1)%n;g.instanceCount=at?Math.max(g.instanceCount,at):n;o.live=true;b.needsUpdate=true},get last(){return last},clear(){for(let i=0;i<n;i++)a[i*k+3]=-1e4;last=-1e4;at=0;g.instanceCount=1;b.needsUpdate=true},rest(){/* all of them are gone: the next ones start at the front again */at=0;g.instanceCount=1},mesh(m,order){const M=new THREE.Mesh(g,m);M.name='impact_'+name;M.frustumCulled=false;M.renderOrder=order;M.castShadow=M.receiveShadow=false;root.add(M);o.m=M;return M}};return o}
  const quad=new THREE.PlaneGeometry(1,1);
  // way of a light thing: thrown out, braked by the air, sinking, taken along by the wind the more the higher it is
  const way=(o,v,k,g,W,a)=>{const e=float(1).sub(exp(k.mul(a).negate())).div(k),f=a.sub(e),sh=float(.16).add(a.div(a.add(1.4)).mul(.46));return{p:o.add(v.mul(e)).add(vec3(0,g.div(k).negate(),0).mul(f)).add(W.mul(f).mul(sh)),v:v.mul(exp(k.mul(a).negate())).add(vec3(0,g.div(k).negate(),0).mul(k.mul(e))).add(W.mul(k.mul(e)).mul(sh))}};

  // ---- dust: soft clouds. a: place,birth  b: speed,life  c: brake,fall,size at birth,size later  d: turn,spin,tile,thickness  e: wind,stretch  f: normal,softness  h: colour,-
  const D=ring('dust',quad,dust,28,['a','b','c','d','e','f','h']);D.lives=x=>x[7];
  {const a=attribute('a','vec4'),b=attribute('b','vec4'),c=attribute('c','vec4'),d=attribute('d','vec4'),e=attribute('e','vec4'),f=attribute('f','vec4'),h=attribute('h','vec4');
    const age=uT.sub(a.w),k=age.div(b.w),on=step(0,age).mul(step(k,1)),A=max(age,0),w=way(a.xyz,b.xyz,c.x,c.y,e.xyz,A);
    const s=mix(c.z,c.w,float(1).sub(exp(A.mul(c.x).mul(-.55)))).mul(A.mul(.30).add(1));
    // a jet is drawn out along its way while it is fast
    const vx=dot(w.v,right),vy=dot(w.v,up),sp=sqrt(vx.mul(vx).add(vy.mul(vy))).add(1e-4),st=min(sp.mul(e.w),2.4),fast=smoothstep(.1,.6,st),turn=d.x.add(d.y.mul(A)),cx=mix(cos(turn),vx.div(sp),fast),cy=mix(sin(turn),vy.div(sp),fast),cl=max(length(vec2(cx,cy)),1e-3),ca=cx.div(cl),sa=cy.div(cl);
    const q=positionGeometry.xy.mul(vec2(s.mul(st.add(1)),s)).mul(on),qx=q.x.mul(ca).sub(q.y.mul(sa)),qy=q.x.mul(sa).add(q.y.mul(ca));
    // slow rolling of the air
    const ro=A.mul(.10).min(.22),wob=vec3(sin(A.mul(2.1).add(d.x.mul(3))),sin(A.mul(1.7).add(d.x.mul(5))).mul(.6),cos(A.mul(1.9).add(d.x.mul(4)))).mul(ro);
    const m=airy('powder');
    m.positionNode=w.p.add(wob).add(right.mul(qx)).add(up.mul(qy));
    const frame=varying(vec4(ca,sa,k,s)),tile=varying(vec4(mod(d.z,4),floor(d.z.div(4)),d.w,f.w)),nrm=varying(f.xyz),org=varying(a.xyz),col=varying(h.xyz);
    const U=uv(),t=texture(sheet,vec2(U.x.add(tile.x).div(4),U.y.add(tile.y).div(2))),t2=texture(sheet,vec2(U.y.mul(.55).add(tile.x).add(.2).div(4),U.x.mul(.55).add(tile.y).add(.2).div(2))).a;
    const lx=dot(uSun,right),ly=dot(uSun,up),lz=dot(uSun,back),X=lx.mul(frame.x).add(ly.mul(frame.y)),Y=ly.mul(frame.x).sub(lx.mul(frame.y)),ux=dot(vec3(0,1,0),right).mul(frame.x).add(dot(vec3(0,1,0),up).mul(frame.y)),uy=dot(vec3(0,1,0),up).mul(frame.x);
    const below=t.r.add(t.g).mul(.5).sub(t.b.mul(.35)).max(.12),from=(x,y)=>{const x2=x.mul(x),y2=y.mul(y),r=float(1).sub(x2).sub(y2).max(0);return select(x.greaterThan(0),t.r,t.g).mul(x2).add(select(y.greaterThan(0),t.b,below).mul(y2)).add(t.r.add(t.g).add(t.b).div(3).mul(r))};
    const direct=from(X,Y),sky=from(ux,uy).mul(.6).add(t.r.add(t.g).add(t.b).div(3).mul(.4)),thin=float(1).sub(t.a),glow=max(lz.negate(),0).pow(3).mul(thin).mul(.55); // towards the sun thin powder lights up
    m.colorNode=col.mul(sky.mul(.62).add(direct.mul(.50)).add(.40).add(glow)).mul(uGain).min(2.2);if(plain)m.colorNode=m.colorNode.mul(uOpen);else m.normalNode=normalize(toView(vec3(0,1,0)));
    const g0=texture(fine,U.mul(frame.w.mul(1.9)).add(tile.xy.mul(.37))).r,er=frame.z.mul(.30),dens=t.a.mul(t2.mul(.5).add(.55)).mul(g0.mul(.7).add(.65)),soft=dens.sub(er).max(0).div(float(1.02).sub(er)).pow(1.15),over=smoothstep(-.02,tile.w,dot(positionWorld.sub(org),nrm));
    m.opacityNode=soft.mul(tile.z).mul(over).mul(smoothstep(0,.02,frame.z)).mul(float(1).sub(frame.z).pow(1.35)).min(.88);D.mesh(m,32)} // .88: look.js lets everything above .9 write into the contact shadow

  // ---- grains: crumbs of snow, grit, fibres, flakes of frost, sparks. a: place,birth  b: speed,life  c: brake,fall,size,floor  d: wind x,z,kind,strength  e: colour,random. kind 0 crumb, 1 fibre, 2 flake, 3 spark
  const K=ring('grains',quad,grains,20,['a','b','c','d','e']);K.lives=x=>x[7];
  {const a=attribute('a','vec4'),b=attribute('b','vec4'),c=attribute('c','vec4'),d=attribute('d','vec4'),e=attribute('e','vec4');
    const age=uT.sub(a.w),k=age.div(b.w),on=step(0,age).mul(step(k,1)),A=max(age,0),w=way(a.xyz,b.xyz,c.x,c.y,vec3(d.x,0,d.y),A),fib=step(.5,d.z).mul(step(d.z,1.5)),fla=step(1.5,d.z).mul(step(d.z,2.5)),spk=step(2.5,d.z);
    const lie=step(w.p.y,c.w),p=vec3(w.p.x,max(w.p.y,c.w),w.p.z),dist=dot(p.sub(vec3(0)),vec3(0)).add(length(cameraViewMatrix.mul(vec4(p,1)).xyz)),px=cameraProjectionMatrix.element(1).y.abs().mul(screenSize.y).mul(.5).div(dist);
    // never thinner than a pixel and a bit: smaller ones get fainter instead, so nothing flickers from 290 m
    const size=c.z,real=size.mul(px),sz=max(real,1.35).div(px),faint=min(real.div(1.35),1).pow(1.5);
    const vx=dot(w.v,right),vy=dot(w.v,up),sp=sqrt(vx.mul(vx).add(vy.mul(vy))).add(1e-4),turn=e.w.mul(40).add(A.mul(e.w.sub(.5)).mul(26)),ax=mix(vx.div(sp),cos(turn),fib),ay=mix(vy.div(sp),sin(turn),fib);
    const long=mix(sz.add(sp.mul(mix(.009,.02,spk))),sz.mul(7),fib),wide=mix(sz,sz.mul(abs(sin(turn)).mul(.85).add(.15)),fla),q=positionGeometry.xy.mul(vec2(long,wide)).mul(on);
    const m=airy('crumbs');m.positionNode=p.add(right.mul(q.x.mul(ax).sub(q.y.mul(ay)))).add(up.mul(q.x.mul(ay).add(q.y.mul(ax))));
    const c1=varying(vec4(e.xyz,e.w)),al=varying(d.w.mul(faint).mul(sz.div(long).pow(.45)).mul(float(1).sub(smoothstep(.72,1,k))).mul(float(1).sub(lie.mul(.75)))),kind=varying(vec4(spk,fla,sz.div(long),k));
    const u=uv().sub(.5).mul(2),r=length(u),lump=sin(u.x.mul(5).add(c1.w.mul(60))).mul(sin(u.y.mul(4.3).add(c1.w.mul(90)))).mul(.16),edge=smoothstep(1,.62,r.add(lump));
    if(!plain)m.normalNode=normalize(toView(vec3(0,1,0)).add(vec3(u.x.mul(.6),u.y.mul(.6),.25)));m.colorNode=c1.xyz.mul(u.y.mul(.16).add(.95)).mul(uGain);
    {const hot=mix(vec3(1,.32,.06),vec3(1,.80,.45),float(1).sub(kind.w)).mul(kind.x).mul(float(1).sub(kind.w)).mul(16);if(plain)m.colorNode=m.colorNode.mul(uOpen).add(hot);else m.emissiveNode=hot}m.opacityNode=edge.mul(al).min(.88);K.mesh(m,31)}

  // ---- chips: real splinters. a: place,birth  b: speed,time of landing  c: speed after it,time until it lies  d: axis,spin  e: size,life  f: colour,random
  const shard=(()=>{const g=new THREE.IcosahedronGeometry(.5,0),p=g.attributes.position,R=rnd(4),m=new Map;for(let i=0;i<p.count;i++){const v=new V().fromBufferAttribute(p,i),k=v.toArray().map(x=>x.toFixed(3)).join();if(!m.has(k)){const s=.55+R()*.75;m.set(k,[v.x*s+(R()-.5)*.2,v.y*s,v.z*s+(R()-.5)*.2])}p.setXYZ(i,...m.get(k))}g.computeVertexNormals();return g})();
  const C=ring('chips',shard,chips,24,['a','b','c','d','e','f']);C.lives=x=>x[19];
  {const a=attribute('a','vec4'),b=attribute('b','vec4'),c=attribute('c','vec4'),d=attribute('d','vec4'),e=attribute('e','vec4'),f=attribute('f','vec4');
    const age=max(uT.sub(a.w),0),k=age.div(e.w),on=step(0,uT.sub(a.w)).mul(step(k,1)).mul(float(1).sub(smoothstep(.9,1,k))),G=vec3(0,-4.905,0),t1=min(age,b.w),t2=min(max(age.sub(b.w),0),c.w),p=a.xyz.add(b.xyz.mul(t1)).add(G.mul(t1).mul(t1)).add(c.xyz.mul(t2)).add(G.mul(t2).mul(t2));
    const an=d.w.mul(t1.add(t2.mul(.55))).add(f.w.mul(30)),turn=v=>v.mul(cos(an)).add(cross(d.xyz,v).mul(sin(an))).add(d.xyz.mul(dot(d.xyz,v)).mul(float(1).sub(cos(an))));
    const lg=positionGeometry.mul(e.xyz),n=turn(normalize(normalGeometry.div(e.xyz.div(max(e.x,1e-5)))));
    const m=new THREE.MeshStandardNodeMaterial({roughness:.95,metalness:0});m.name='chips';m.positionNode=p.add(turn(lg.mul(on)));
    const vn=varying(n),lp=varying(positionGeometry.add(f.w)),cc=varying(vec4(f.xyz,f.w)),g1=texture(sheet,vec2(lp.x.mul(.11).add(cc.w),lp.y.add(lp.z).mul(.21).add(cc.w.mul(3)))).b,g2=texture(sheet,vec2(lp.z.mul(.5).add(.3),lp.x.sub(lp.y).mul(.9))).r;
    m.normalNode=normalize(toView(normalize(vn).add(vec3(g1.sub(.5),g2.sub(.5),g1.sub(g2)).mul(.35))));m.colorNode=cc.xyz.mul(g1.mul(.55).add(g2.mul(.4)).add(.55)).mul(uGain);C.mesh(m,0)}

  // ---- marks: what stays behind. a: place,birth  b: normal,size  c: way,length  d: colour,kind (0 snow, 1 stone, 2 iron, 3 shade, 4 bare iron where the frost is gone)
  const M=ring('marks',quad,marks,20,['a','b','c','d','e']);M.lives=()=>1e9;
  {const a=attribute('a','vec4'),b=attribute('b','vec4'),c=attribute('c','vec4'),d=attribute('d','vec4'),e=attribute('e','vec4'),age=max(uT.sub(a.w),0),shd=step(2.5,d.w).mul(step(d.w,3.5)),kl=mix(float(0),age.div(max(e.y,.01)),shd),on=step(0,uT.sub(a.w)).mul(step(kl,1)),grow=mix(float(1),mix(e.z,float(1),float(1).sub(exp(age.mul(-5)))),shd),ny=b.xyz,tx=c.xyz,tz=cross(ny,tx),dist=length(cameraViewMatrix.mul(vec4(a.xyz,1)).xyz);
    const m=new THREE.MeshStandardNodeMaterial({transparent:true,depthWrite:false,roughness:1,metalness:0});m.name='marks';const q=positionGeometry.xy.mul(vec2(b.w.mul(c.w),b.w)).mul(on).mul(grow);m.positionNode=a.xyz.add(ny.mul(float(.003).add(dist.mul(1.2e-4)))).add(tx.mul(q.x)).add(tz.mul(q.y));
    const N=varying(ny),TX=varying(tx),TZ=varying(tz),cl=varying(vec4(d.xyz,d.w)),se=varying(e.x),sv=varying(vec4(shd,e.w.mul(smoothstep(0,.10,age)).mul(float(1).sub(kl).pow(1.4)),0,0)),u=uv().sub(.5).mul(2),an=u.x.atan(u.y),j=texture(sheet,vec2(u.x.mul(.09).add(se),u.y.mul(.18).add(se.mul(7.3)))).b,cut=k=>texture(fine,vec2(sin(an).mul(k).add(se.mul(3.7)),cos(an).mul(k).add(se.mul(9.1)))).r.sub(.5),saw=cut(.021).mul(.62).add(cut(.055).mul(.42)),grit=texture(fine,u.mul(.13).add(se)).r.sub(.5).add(texture(fine,u.mul(.31).add(se.mul(2))).r.sub(.5).mul(.6)),r=length(u).mul(saw.add(1.06)).add(j.sub(.5).mul(.22)).add(grit.mul(.16));
    const bare=step(3.5,cl.w),stone=step(.5,cl.w),bowl=smoothstep(.86,.30,r),hole=smoothstep(.26,.10,r),rim=smoothstep(.98,.72,r).mul(smoothstep(.5,.72,r));
    const dir=u.div(max(length(u),.05)),steep=mix(rim.mul(-.7).add(bowl.mul(.9)),bowl.mul(1.15),stone).mul(smoothstep(0,.25,length(u)));m.normalNode=normalize(toView(N.sub(TX.mul(dir.x.mul(steep.mul(bare.oneMinus())).add(grit.mul(stone)))).sub(TZ.mul(dir.y.mul(steep.mul(bare.oneMinus())).add(j.sub(.5).mul(stone))))));
    m.colorNode=select(bare.greaterThan(.5),cl.xyz.mul(j.mul(.9).add(.55)).mul(grit.mul(1.1).add(1)).mul(uGain),select(sv.x.greaterThan(.5),cl.xyz,cl.xyz.mul(mix(float(1).sub(bowl.mul(.30)).sub(hole.mul(.50)),j.mul(.55).add(.62).mul(float(1).sub(hole.mul(.80))).mul(float(1).sub(bowl.mul(.22))).mul(grit.mul(.8).add(1)),stone)).mul(uGain)));m.opacityNode=select(bare.greaterThan(.5),smoothstep(.84,.68,length(u).mul(saw.mul(.9).add(1.28)).add(j.sub(.5).mul(.34)).add(grit.mul(.30))).mul(smoothstep(1,.86,length(u))).mul(.90),mix(mix(smoothstep(1,.62,r).mul(.95),smoothstep(.80,.70,r),stone),smoothstep(1,0,length(u).add(j.sub(.5).mul(.3))).mul(sv.y),sv.x)).min(.95);M.mesh(m,1)}

  // ---- the spent case: a turned brass bottle, no writing on it
  const cases=[];{const pr=[[0,0],[.0058,0],[.0060,.0004],[.0060,.0013],[.0052,.0017],[.0052,.0026],[.0060,.0033],[.0058,.036],[.0055,.0415],[.0043,.0452],[.0043,.0512],[.0038,.0512],[.0038,.046],[0,.040]].map(([x,y])=>new THREE.Vector2(x,y-.024)),g=new THREE.LatheGeometry(pr,20),brass=new THREE.MeshStandardNodeMaterial({metalness:1,roughness:.27});brass.name='brass';const y=positionGeometry.y,n1=texture(sheet,vec2(positionGeometry.x.mul(30),y.mul(9).add(.2))).b;brass.colorNode=mix(vec3(.80,.56,.24),vec3(.36,.25,.16),smoothstep(.013,.027,y).mul(.65).add(n1.mul(.14)));brass.roughnessNode=n1.mul(.22).add(.20);
    for(let i=0;i<5;i++){const o=new THREE.Mesh(g,brass);o.name='impact_case'+i;o.castShadow=o.receiveShadow=true;o.visible=false;o.frustumCulled=false;root.add(o);cases.push({o,birth:-1e4})}}
  let nextCase=0;

  // ---- helpers for the bursts
  const w0=new V,windAt=(p,t)=>{const w=P?.wind?P.wind(p,t,w0):w0.set(2.4,0,.5);return[w.x,w.y||0,w.z]};
  const frameOf=n=>{const a=new V().crossVectors(Math.abs(n.y)<.9?UP:new V(1,0,0),n).normalize();return[a,new V().crossVectors(n,a)]};
  const cone=(R,n,F,deg,lean)=>{const c=1-R()*(1-Math.cos(deg*Math.PI/180)),s=Math.sqrt(1-c*c),f=R()*6.2832,v=n.clone().multiplyScalar(c).addScaledVector(F[0],s*Math.cos(f)).addScaledVector(F[1],s*Math.sin(f));if(lean)v.add(lean);return v.normalize()};
  const floorAt=(p,o)=>{if(o.floor!=null)return o.floor;const h=P?.height?.(p.x,p.z);return Number.isFinite(h)&&h<=p.y+.3&&h>p.y-4?h:p.y-(o.drop??1.4)};
  const start=(kind,point,normal,o)=>{const p=vec(point),n=normal?vec(normal).normalize():UP.clone(),R=rnd(o.seed??(seed*977+ ++count*131)),t=o.t??now,F=frameOf(n),dir=o.dir?vec(o.dir).normalize():null,w=windAt(p,t),r=(a,b)=>a+(b-a)*R();let lean=new V;if(dir){lean.copy(dir).addScaledVector(n,-dir.dot(n)).multiplyScalar(.45)}return{p,n,R,r,t,F,dir,w,lean,fl:floorAt(p,o),s:o.size??1}};
  const puff=(x,v,{k,sink=.25,s0,s1,life,al,st=0,tint,delay=0,soft=.14,at=null,wind=1})=>{const p=at||x.p,r=x.R;D.put(p.x,p.y,p.z,x.t+delay,v.x*x.s,v.y*x.s,v.z*x.s,life,k,sink*k,s0*x.s,s1*x.s,r()*6.28,(r()-.5)*.9,Math.floor(r()*8),al,x.w[0]*wind,x.w[1]*wind,x.w[2]*wind,st,x.n.x,x.n.y,x.n.z,soft*x.s,...tint,0)};
  const grain=(x,v,{k,g=9.81,size,life,al=1,kind=0,tint,delay=0,at=null,floor=x.fl})=>{const p=at||x.p;K.put(p.x,p.y,p.z,x.t+delay,v.x*x.s,v.y*x.s,v.z*x.s,life,k,g,size,floor,x.w[0],x.w[2],kind,al,...tint,x.R())};
  // a jet: puffs strung along one line, the front ones fast and small, so that it stays one streak
  const jet=(x,d,{n,v,k,s0,s1,life,al,tint,st=.14,soft,wind=1,sink})=>{for(let i=0;i<n;i++){const u=(i+x.R()*.8)/n,w=d.clone().multiplyScalar(v*(.10+.90*u)).add(new V(x.R()-.5,x.R()-.5,x.R()-.5).multiplyScalar(v*.07));puff(x,w,{k:k*(.9+.2*x.R()),s0:s0*(1.25-.6*u),s1:s1*(1.3-.75*u)*(.8+.4*x.R()),life:life*(.65+.6*x.R()),al:al*(1-.68*u),st,tint,soft,sink,wind:wind*(.35+1.1*Math.min(1,Math.max(0,w.y)/k))})}};
  const shade=(c,k)=>c.map(v=>v*k),off=(x,d)=>x.p.clone().addScaledVector(x.F[0],(x.R()-.5)*2*d).addScaledVector(x.F[1],(x.R()-.5)*2*d);
  const chip=(x,v,{big,tint,life,snow})=>{const s=x.s,R=x.R,fl=x.fl,h=x.p.y-fl,t1=(v.y+Math.sqrt(Math.max(0,v.y*v.y+2*9.81*Math.max(h,.0))))/9.81,vy=9.81*t1-v.y,hop=snow?0:.16+.2*R(),v2=[v.x*.38+(R()-.5)*.5,vy*hop,v.z*.38+(R()-.5)*.5],t2=snow?0:2*v2[1]/9.81,ax=new V(R()-.5,R()-.5,R()-.5).normalize();
    C.put(x.p.x,x.p.y,x.p.z,x.t,v.x,v.y,v.z,Math.max(t1,.02),...v2,t2,ax.x,ax.y,ax.z,(R()<.5?-1:1)*(8+R()*34),big*s,big*(.35+.5*R())*s,big*(.55+.45*R())*s,life,...tint,R())};
  const shadow=(x,{r0,r1,life,dark})=>{const d=uSun.value,h=.35*x.s,tx=x.F[0];M.put(x.p.x-d.x*h*.6,x.p.y,x.p.z-d.z*h*.6,x.t,x.n.x,x.n.y,x.n.z,2*r1*x.s,tx.x,tx.y,tx.z,1,.10,.15,.25,3,x.R(),life,r0/r1,dark)};
  const mark=(x,size,tint,kind,o)=>{if(o.mark===false)return;let tx=x.dir?x.dir.clone().addScaledVector(x.n,-x.dir.dot(x.n)):x.F[0].clone();const graze=x.dir?1-Math.abs(x.dir.dot(x.n)):0;if(tx.lengthSq()<1e-4)tx=x.F[0].clone();tx.normalize();M.put(x.p.x,x.p.y,x.p.z,x.t+.01,x.n.x,x.n.y,x.n.z,size*x.s,tx.x,tx.y,tx.z,1+graze*(kind?.25:.9),...tint,kind,x.R(),0,0,0)};

  const I={root,TINT,get time(){return now},
    // o: {dir, size:1, t, seed, floor: height where crumbs stop, mark:false}
    snow(point,normal,o={}){const x=start('snow',point,normal,{...o,size:(o.size??1)*1.12}),{r,n,F,lean}=x,T=o.tint||TINT.snow,L=lean.clone().multiplyScalar(.8);
      const Ta=shade(T,AIR);shadow(x,{r0:.16,r1:.75,life:1.5,dark:.75});
      // first the powder: a few fast jets and a low fan round their foot, then a veil that the wind takes. What flies higher is caught more by the wind
      const hi=(v,k)=>.35+1.1*Math.min(1,Math.max(0,v.y)/k);
      for(let i=0;i<10;i++)jet(x,cone(x.R,n,F,i<5?17:40,L),{n:5,v:r(6,15)*(i<5?1:.62),k:r(8.5,10.5),s0:.075,s1:r(.22,.36),life:1.5,al:r(.65,.95),tint:Ta});
      for(let i=0;i<20;i++){const v=cone(x.R,n,F,62,L).multiplyScalar(r(1.2,4.6)),k=r(6,8);puff(x,v,{k,s0:r(.07,.14),s1:r(.22,.55),life:r(1.2,2.6),al:r(.40,.72),st:.09,tint:Ta,wind:hi(v,k)*.8})}
      for(let i=0;i<14;i++){const v=cone(x.R,n,F,46,L).multiplyScalar(r(1.5,6.5)),k=r(5,7);puff(x,v,{k,s0:r(.16,.3),s1:r(.6,1.3),life:r(2.2,4.6),al:r(.16,.30),sink:.14,tint:Ta,delay:r(0,.06),wind:hi(v,k)})}
      for(let i=0;i<760;i++){const a=x.R(),b=x.R();grain(x,cone(x.R,n,F,18+34*b,L).multiplyScalar(r(1.5,12)*(1.15-.5*b)),{k:r(1.5,4.5),size:.0022+a*a*a*.0075,life:r(.6,1.7),al:.95,tint:shade(Ta,r(.92,1.1))})}
      // then, a moment later and slower, the heavier crumbs
      for(let i=0;i<130;i++){const a=x.R()**3;grain(x,cone(x.R,n,F,46,L).multiplyScalar(r(1.8,6.8)),{k:.35,size:.006+a*.024,life:r(1.1,2),tint:shade(T,r(1,1.4)),delay:r(.015,.07),at:off(x,.05)})}
      mark(x,.17,shade(T,.97),0,o)},
    // o.kind 'concrete' or 'rock'; o.snowy: the floor below is snow, chips stay where they fall (default true)
    stone(point,normal,o={}){const x=start('stone',point,normal,o),{r,n,F,lean}=x,rock=o.kind==='rock',T=o.tint||TINT[rock?'rock':'concrete'],Td=T.map(v=>Math.min(1,v*1.18+.06)),L=lean;
      for(let i=0;i<8;i++)jet(x,cone(x.R,n,F,i<3?16:50,L),{n:5,v:r(5,12)*(i<3?1:.6),k:r(9.5,12),s0:.045,s1:r(.16,.26),life:1.05,al:r(.55,.85),tint:Td,soft:.03});
      for(let i=0;i<14;i++)puff(x,cone(x.R,n,F,78,L).multiplyScalar(r(.5,2.8)),{k:r(6,9),s0:r(.05,.10),s1:r(.20,.42),life:r(.9,2),al:r(.30,.55),tint:Td,soft:.05,wind:.6});
      for(let i=0;i<7;i++)puff(x,cone(x.R,n,F,44,L).multiplyScalar(r(1,4)),{k:r(5,7),s0:r(.1,.2),s1:r(.4,.8),life:r(1.8,3.4),al:r(.10,.2),sink:.1,tint:Td,soft:.08,wind:.8});
      for(let i=0;i<260;i++){const f=x.R();grain(x,cone(x.R,n,F,56,L).multiplyScalar(r(2,14)*(1-.4*f)),{k:r(.8,2.4),size:.0010+f**2.5*.0062,life:r(.7,1.6),tint:shade(T,r(.55,1.45)),at:off(x,.012)})}
      for(let i=0;i<54;i++){const b=.004+x.R()**2.3*.036;chip(x,cone(x.R,n,F,60,L).multiplyScalar(r(1.4,7.5)*(b>.02?.55:1)),{big:b,tint:shade(T,r(.72,1.22)),life:o.life??14,snow:o.snowy!==false})}
      mark(x,rock?.13:.16,T.map(v=>Math.min(1,v*1.28+.05)),1,o)},
    // hoar frost bursts off an iron plate: along the plate in all directions, then it glitters down. o.reach: how far round the hit the frost lets go
    frost(point,normal,o={}){const x=start('frost',point,normal,o),{r,n,F}=x,T=o.tint||TINT.frost,reach=(o.reach??.42);
      const flat=()=>{const f=x.R()*6.2832;return F[0].clone().multiplyScalar(Math.cos(f)).addScaledVector(F[1],Math.sin(f)).addScaledVector(n,.25+x.R()*.9).normalize()};
      const Ta=shade(T,AIR);shadow(x,{r0:.10,r1:.42,life:.9,dark:.5});
      // a hard white puff at the hole, a disc of ice dust along the plate, then the flakes that come loose all round it and glitter down
      for(let i=0;i<8;i++)jet(x,cone(x.R,n,F,i<4?22:52,x.lean),{n:5,v:r(5,11)*(i<4?1:.6),k:r(8.5,11),s0:.06,s1:r(.18,.30),life:1.1,al:r(.6,.9),tint:Ta,soft:.04});
      for(let i=0;i<58;i++)puff(x,flat().multiplyScalar(r(.8,6.5)),{k:r(7,10),s0:r(.06,.12),s1:r(.24,.52),life:r(.8,1.7),al:r(.30,.62),st:.08,tint:Ta,soft:.05});
      for(let i=0;i<14;i++)puff(x,flat().multiplyScalar(r(.6,2)),{k:5,s0:r(.14,.24),s1:r(.5,.95),life:r(1.7,3.2),al:r(.18,.32),sink:.3,tint:Ta,soft:.08});
      for(let i=0;i<300;i++)grain(x,flat().multiplyScalar(r(1.5,8)),{k:r(2.2,4.6),g:r(3,6),size:r(.004,.015),life:r(.9,2),kind:2,tint:shade(Ta,r(.9,1.15))});
      for(let i=0;i<260;i++){const d=Math.sqrt(x.R())*reach,f=x.R()*6.2832,at=x.p.clone().addScaledVector(F[0],Math.cos(f)*d).addScaledVector(F[1],Math.sin(f)*d).addScaledVector(n,.01);grain(x,n.clone().multiplyScalar(r(.2,1.1)).add(new V(r(-.3,.3),r(-.2,.4),r(-.3,.3))),{k:r(3,6),g:r(4,9),size:r(.005,.020),life:r(1,2.2),kind:2,tint:shade(Ta,r(.88,1.1)),delay:.01+d*.10,at})}
      for(let i=0;i<9;i++)grain(x,cone(x.R,n,F,70,x.lean).multiplyScalar(r(5,14)),{k:2.5,size:.0022,life:r(.07,.2),kind:3,tint:[1,.6,.25]});
      // the bare iron round the hole. o.bare: how wide (metres, false = none), o.iron: its colour
      if(o.bare!==false&&o.mark!==false){const F0=x.F[0];M.put(x.p.x,x.p.y,x.p.z,x.t+.02,x.n.x,x.n.y,x.n.z,(o.bare??.44)*x.s,F0.x,F0.y,F0.z,1,...(o.iron??[.105,.100,.098]),4,x.R(),0,0,0)}
      mark(x,.030,[.02,.02,.02],2,o)},
    // cloth: a little snow dust shaken out of the jacket and a few white fibres. Nothing else
    cloth(point,dir,o={}){const d=dir?vec(dir).normalize():new V(0,0,-1),x=start('cloth',point,d.clone().negate().add(new V(0,.35,0)),{...o,dir:null}),{r,n,F}=x,T=o.tint||TINT.cloth;
      for(let i=0;i<7;i++)puff(x,cone(x.R,n,F,38).multiplyScalar(r(1,3.4)),{k:r(8,11),s0:r(.04,.08),s1:r(.14,.28),life:r(.45,.95),al:r(.4,.65),st:.08,tint:T,soft:.01});
      for(let i=0;i<4;i++)puff(x,cone(x.R,n,F,80).multiplyScalar(r(.4,1.2)),{k:6,s0:r(.08,.14),s1:r(.28,.45),life:r(.9,1.6),al:r(.10,.2),tint:T,soft:.01});
      for(let i=0;i<26;i++)grain(x,cone(x.R,n,F,55).multiplyScalar(r(.8,3.8)),{k:r(4,7),g:r(3,6),size:r(.0012,.003),life:r(.7,1.6),kind:1,tint:shade(T,r(.8,1.1)),al:.9});
      for(let i=0;i<20;i++)grain(x,cone(x.R,n,F,60).multiplyScalar(r(.8,3)),{k:3,size:r(.003,.008),life:r(.5,1),tint:TINT.snow})},
    // a body, or a part of it, comes down in the snow. fall.js calls this. o.speed in m/s
    thud(point,o={}){const hard=Math.min(1.4,(o.speed??2)/2.6),big=/pelvis|chest/.test(o.part||'')?1:/head|calf/.test(o.part||'')?.55:.3;if(hard<.25)return;const x=start('thud',point,UP,o),{r,n,F}=x,T=shade(TINT.snow,1.25),q=hard*big,v0=o.velocity?vec(o.velocity).setY(0).multiplyScalar(.5):new V;
      const ring=()=>{const f=x.R()*6.2832;return F[0].clone().multiplyScalar(Math.cos(f)).addScaledVector(F[1],Math.sin(f)).addScaledVector(n,r(.18,.65)).normalize()};
      for(let i=0;i<Math.round(4+10*q);i++)puff(x,ring().multiplyScalar(r(1.2,3.4)*(.5+.5*hard)).add(v0),{k:r(5,7.5),s0:r(.08,.14),s1:r(.22,.5)*(.55+.45*q),life:r(.7,1.6),al:r(.3,.6)*(.4+.6*q),tint:T,at:off(x,.16*big),soft:.12});
      // the light powder stays low, spreads, and goes off with the wind for one or two seconds
      if(big>.5)for(let i=0;i<Math.round(5+13*q);i++){const u=ring();u.addScaledVector(n,r(.15,.75));puff(x,u.multiplyScalar(r(.8,2.1)*(.5+.5*hard)).add(v0),{k:r(2.4,3.6),sink:.09,s0:r(.14,.24),s1:r(.55,1.05)*(.6+.4*q),life:r(1.4,2.6),al:r(.50,.80)*(.5+.5*q),tint:T,at:off(x,.30*big),soft:.16,wind:1.4})}
      for(let i=0;i<Math.round(12+46*q);i++)grain(x,ring().multiplyScalar(r(.8,3.2)*(.4+.6*hard)).add(v0),{k:.6,size:.004+x.R()**2*.018,life:r(.5,1.1),tint:shade(T,r(.8,1)),at:off(x,.2*big)})},
    // our own rifle throws a case out: velocity (or dir and speed) in the world; it turns, lands and stays. floor: height of the snow where it lands
    shell(point,o={}){const x=start('shell',point,UP,o),c=cases[nextCase++%cases.length],{r}=x,v=o.velocity?vec(o.velocity):(o.dir?vec(o.dir).normalize():new V(.86,.42,.12).normalize()).multiplyScalar(o.speed??r(2.6,3.4));
      const h=(a,b)=>o.floor??(Number.isFinite(P?.height?.(a,b))?P.height(a,b):x.p.y-.35),pos=(t,out)=>out.copy(x.p).addScaledVector(v,t).add(new V(0,-4.905*t*t,0));let t1=.05,q=new V;while(t1<3){pos(t1,q);if(q.y<=h(q.x,q.z)+.004)break;t1+=.004}
      Object.assign(c,{birth:x.t,t1,pos,end:q.clone(),ax:new V(r(-.4,.4),r(-.3,.3),1).normalize(),spin:r(24,38)*(x.R()<.5?-1:1),q0:o.quaternion?.clone()||new THREE.Quaternion().setFromUnitVectors(UP,(o.along?vec(o.along):new V(0,0,-1)).normalize())});
      // it cuts into the powder: a small dimple of dust where it lands, and a breath of steam as it leaves the rifle
      const y=start('case',q,UP,{...o,t:x.t+t1});for(let i=0;i<4;i++)puff(y,cone(y.R,UP,y.F,60).multiplyScalar(.6),{k:6,s0:.012,s1:.05,life:.5,al:.4,tint:TINT.snow,soft:.01});for(let i=0;i<9;i++)grain(y,cone(y.R,UP,y.F,60).multiplyScalar(r(.4,1)),{k:.5,size:r(.001,.003),life:.4,tint:TINT.snow,floor:q.y});
      for(let i=0;i<5;i++)puff(x,v.clone().multiplyScalar(.35).add(cone(x.R,UP,x.F,60).multiplyScalar(.3)),{k:5,s0:.010,s1:.055,life:r(.3,.6),al:.10,tint:[.62,.66,.72],soft:.001,sink:-.2,wind:.4});return{lands:x.t+t1,at:q.clone()}},
    // t = seconds on the clock of the scene
    update(t){now=t;uT.value=t;if(sun?.isLight)uSun.value.copy(sun.position).sub(sun.target.position).normalize();openLight();for(const r of [D,K,C])if(t>r.last&&r.live&&r.g.instanceCount>1)r.rest();
      // the first pictures draw every material once, so that the first shot does not stutter
      const w=warm>0;if(w)warm--;D.m.visible=w||t<D.last&&D.live;K.m.visible=w||t<K.last&&K.live;C.m.visible=w||t<C.last&&C.live;M.m.visible=w||!!M.live;
      for(const c of cases){const a=t-c.birth;c.o.visible=w||(c.pos!=null&&a>=0);if(!c.pos||a<0)continue;const b=Math.min(a,c.t1);c.pos(b,c.o.position);c.o.quaternion.setFromAxisAngle(c.ax,c.spin*b).multiply(c.q0);if(a>c.t1)c.o.position.y=c.end.y+.001}},
    // how bright all of it is against the snow of the place; 1 = the same light as every other thing
    set gain(v){uGain.value=v},get gain(){return uGain.value},clear(){for(const r of [D,K,C,M])r.clear();M.live=false;for(const c of cases){c.birth=-1e4;c.pos=null;c.o.visible=false}},
    get busy(){return{dust:now<D.last,grains:now<K.last,chips:now<C.last}}};
  return I}
