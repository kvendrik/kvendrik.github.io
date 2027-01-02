// The opening scene: loads the models, runs the timeline (src/shots/*.js) and sets everything for a time t.
import * as THREE from 'three/webgpu';
import {gltf} from './look.js'; import {ledge} from './ledge.js'; import {Arm,frame,mixPose} from './rig.js';
import {Stage,V,D,E,curve,clamp,lerp,span,wob,look,mat,mixM} from './stage.js'; import {Smoke} from './smoke.js'; import {windNear,wispPic} from './wind-near.js'; import {men,terraceMorning} from './men.js'; import {SET} from './device.js';
import s0 from './shots/0-places.js'; import s1 from './shots/1-smoke.js'; import s2 from './shots/2-tin.js'; import s3 from './shots/3-roll.js'; import s4 from './shots/4-rifle.js'; import s5 from './shots/5-suppressor.js'; import s6 from './shots/6-down.js'; import s7 from './shots/7-frost.js'; import s8 from './shots/8-round.js'; import s9 from './shots/9-scope.js'; import s10 from './shots/10-ways.js'; import s11 from './shots/11-glasses.js';
export const LENGTH=118, SHOTS=[s0,s1,s2,s3,s4,s5,s6,s7,s8,s9,s10,s11];
const url=f=>new URL('../assets/opening/'+f,import.meta.url).href;
export async function opening({r,scene,sun,camera},{place=true,people=true,file={},skip=false}={}){
  // skip: the opening is not shown (the game goes on at a kept place): only hands and rifle are loaded, everything else is an empty stand-in
  const L=gltf(),names=skip?['hands','rifle']:['hands','rifle','props','legs'],G={},J=await(await fetch(url('rig.json'))).json();
  await Promise.all(names.map(async n=>{const g=await L.loadAsync(file[n]||url(n+'.glb'));G[n]=g;g.scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;for(const k of ['map','normalMap','roughnessMap'])if(o.material[k])o.material[k].anisotropy=8}});scene.add(g.scene)}));
  // the props file holds all small things side by side: give each its own group
  const none=()=>({scene:new THREE.Group,animations:[],gone:true}),nothing=new THREE.Mesh(new THREE.BufferGeometry,new THREE.MeshStandardMaterial),SMALL=['cigarette','stub','tin','radio','roll','cartridge','lighter','glasses'];
  if(skip){G.props=none();G.legs=none();for(const n of SMALL)G[n]=none()}
  for(const o of [...G.props.scene.children]){const g=new THREE.Group();g.name='g_'+o.name;g.add(o);scene.add(g);G[o.name]={scene:g,animations:G.props.animations}}
  const P=place?await ledge(scene,{r}):{height:()=>0,wind:()=>V(5,0,0),update(){},points:{}};
  if(!place){const f=new THREE.Mesh(new THREE.PlaneGeometry(6,6),new THREE.MeshStandardMaterial({color:0xdfe6ee,roughness:.95}));f.rotation.x=-Math.PI/2;f.receiveShadow=true;scene.add(f)}
  const S=new Stage(),R=new Arm(G.hands.scene,'R',J),Lh=new Arm(G.hands.scene,'L',J),arm={R,L:Lh},find=(n,k)=>{let o=null,o2=null;const re=new RegExp('^'+k+'_\\d+$');G[n].scene.traverse(x=>{if(x.name===k)o=o||x;else if(re.test(x.name))o2=o2||x});return o||o2||(G[n].gone?nothing:null)};
  const pose=p=>typeof p==='string'?(J.poses[p]||POSES[p]||{}).pose||POSES[p]:p;
  // where a thing sits in the hand, as a matrix in the hand bone's space, in the axes of the model of that thing
  const inHand=(side,p,kind)=>{const a=arm[side],o=typeof p==='string'?(J.poses[p]?.ref||{}):{};
    if(kind==='cig'){const W=a.fk(pose(p)),c=n=>new THREE.Matrix4().copy(W[n]).elements,i=c('index3'),m=c('middle3'),i2=c('index2'),col=(e,k)=>V(e[k*4],e[k*4+1],e[k*4+2]),at=e=>col(e,3);
      const ctr=at(i).add(col(i,1).multiplyScalar(-.004)).add(at(m).add(col(m,1).multiplyScalar(-.008))).multiplyScalar(.5),gap=at(m).sub(at(i)).normalize(),dz=col(i,2).add(col(m,2)).add(col(i2,2)).normalize();dz.addScaledVector(gap,-dz.dot(gap)*.85).normalize();const fy=col(i,1).add(col(m,1)).normalize();return look(ctr,dz,fy)}
    if(kind==='line'){const k=Object.keys(o).find(k=>Array.isArray(o[k][1])&&o[k].length===2),[c,d]=o[k];return look(a.pt(c),a.dir(d),V(0,1,0))}
    const k=Object.keys(o).find(k=>o[k].length===4),b=a.box(o[k]);if(kind==='grip')return new THREE.Matrix4().makeBasis(b.z.clone().negate().multiplyScalar(side==='L'?-1:1),b.x.clone().multiplyScalar(side==='L'?-1:1),b.y.clone().negate()).setPosition(b.o);return new THREE.Matrix4().makeBasis(b.x,b.y,b.z).setPosition(b.o)};
  const C={scene,S,V,D,E,curve,clamp,lerp,span,wob,look,mat,mixM,frame,mixPose,inHand,arm,pose,P,THREE,POSES,G,find,
    ground:(x,z)=>Math.abs(P.height(0,0))<.08?P.height(x,z):0,
    // hand place so that a thing with world matrix M sits in it / thing place when the hand holds it
    on:(M,H)=>M.clone().multiply(H.clone().invert()), part:{}, scope:[[0,0]], glass:[[0,0]], aim:[], fingers:{R:[],L:[]}, cam:[], body:[], tick:[], fade:[], ember:[], burn:[], exhale:[]};
  // a hold that finds the easiest way round a thing by itself: spin (degrees about the axis of the thing, its z) and end for end, chosen once for the moment t
  const autos=[];C.hold=({side,pose:p,kind='line',thing,t,spins,flips=[0,1],tilts=[0],want,pre})=>{const inv=inHand(side,p,kind).invert(),h={spin:0,flip:0,tilt:0,side,t,spins:spins||[...Array(72)].map((_,i)=>i*5),flips,tilts,want};
    // tilt: a hand never lies exactly square on a handguard; it may turn a little about the line through the palm
    h.at=(a=0)=>{const M=thing(S).clone().multiply(mat([0,0,0],[0,0,h.spin+a]));if(h.flip)M.multiply(mat([0,0,0],[0,180,0]));if(pre)M.multiply(pre);if(h.tilt)M.multiply(mat([0,0,0],[0,0,h.tilt]));return M.multiply(inv)};h.inv=inv;autos.push(h);return h};
  // the same idea for a place made by hand: turn the hand a little about a point in it (pivot, in hand bone space) until the wrist is at ease
  C.easy=(side,t,fn,{max=25,pivot=[0,.075,-.01],axes='xyz'}={})=>{const h={kind:'easy',side,t,e:[0,0,0],max,axes,fn};const A=mat(pivot),B=A.clone().invert();h.at=()=>(typeof fn==='function'?fn(S):fn).clone().multiply(A).multiply(mat([0,0,0],h.e)).multiply(B);autos.push(h);const f=()=>h.at();f.h=h;return f};
  // where a moving hold was at one moment, for a hand that lets go of a thing that moves on
  const pasts=[];C.past=(fn,t)=>{const o={fn,t,M:null};pasts.push(o);return()=>o.M||fn(S)};
  C.settle=()=>{const set=t=>{S.at(t);for(const f of C.tick)f(t,S)};for(const h of autos){const T=[].concat(h.t),pl=t=>[C.shoulders(t)[h.side],V(...C.poles[h.side](t))];
      if(h.kind==='easy'){set(T[0]);const[sh,pole]=pl(T[0]),cost=()=>arm[h.side].cost(h.at(),sh,pole);const all=()=>cost()+h.e.reduce((a,v)=>a+(v/h.max)**2,0);let b=all(),st=12;h.was=cost();while(st>1){let hit=0;for(let a=0;a<3;a++){if(!h.axes.includes('xyz'[a]))continue;for(const d of [st,-st]){h.e[a]+=d;const c=all();if(c<b-1e-6){b=c;hit=1}else h.e[a]-=d}}if(!hit)st*=.6}h.cost=cost();continue}
      const list=[];for(const f of h.flips)for(const q of h.spins)for(const w of h.tilts)list.push({f,q,w,c:(w/40)**2*.8});
      for(const t of T){set(t);const[sh,pole]=pl(t);for(const o of list){h.flip=o.f;h.spin=o.q;h.tilt=o.w;const M=h.at();o.c+=arm[h.side].cost(M,sh,pole)+(h.want?h.want(M,S):0)}}
      const o=list.reduce((a,b)=>b.c<a.c?b:a);h.flip=o.f;h.spin=o.q;h.tilt=o.w;h.cost=o.c}
    for(const o of pasts){set(o.t);o.M=o.fn(S).clone()}
    return autos.map(h=>h.kind==='easy'?`${h.side} ${h.t} easy ${h.e.map(Math.round)} cost ${h.was.toFixed(1)} > ${h.cost.toFixed(1)}`:`${h.side} ${h.t} hold spin ${h.spin} flip ${h.flip} tilt ${h.tilt} cost ${h.cost.toFixed(1)}`)};
  C.autos=autos;
  const tracks={};C.clip=(model,clip,t,only)=>{if(G[model].gone)return;const key=model+'/'+clip;if(!tracks[key]){const a=G[model].animations.find(x=>x.name===clip);if(!a)throw Error('no clip '+key);tracks[key]=a.tracks.map(k=>{const i=k.name.lastIndexOf('.');return{o:find(model,k.name.slice(0,i)),p:k.name.slice(i+1),f:k.createInterpolant(new k.ValueBufferType(k.getValueSize())),end:a.duration,n:k.getValueSize()}})}
    for(const k of tracks[key]){if(!k.o||only&&!only.includes(k.o.name))continue;const v=k.f.evaluate(clamp(t,0,k.end));if(k.p==='morphTargetInfluences')k.o.traverse(m=>{const w=m.morphTargetInfluences;if(w)for(let i=0;i<k.n;i++)w[i]=v[i]});else if(k.n===4)k.o.quaternion.fromArray(v);else k.o[k.p].fromArray(v)}};
  // where a part of a model is in the world now: C.node('rifle','bolt',[x,y,z offset])
  C.node=(thing,name,off)=>{const root=G[thing].scene;let o=find(thing,name),M=new THREE.Matrix4();const list=[];for(;o&&o!==root;o=o.parent)list.unshift(o);for(const x of list){x.updateMatrix();M.multiply(x.matrix)}M.premultiply(S.w(thing));if(off)M.multiply(mat(off));return M};
  C.jolts=[];C.jolt=t=>{let v=0;for(const[a,p]of C.jolts)if(t>a&&t<a+.6)v+=p*Math.exp(-(t-a)*10)*Math.sin((t-a)*44);return v};
  // the men on the terrace: they are there from the moment he turns to the canvas roll
  if(place&&people)try{C.M=await men({scene,P,camera,sun});C.men=terraceMorning(C.M,P);C.menFrom=36}catch(e){C.M=null;console.error('men: '+e.message)}
  for(const f of SHOTS)f(C);
  for(const d of Object.values(S.defs))d.keys.sort((a,b)=>a.t-b.t);for(const k of ['R','L'])C.fingers[k].sort((a,b)=>a.t-b.t);for(const k of ['cam','body','fade','ember','burn','scope','glass','aim'])C[k].sort((a,b)=>a[0]-b[0]);
  // finger angles over time: keys {t, p, ease}; a small life on top so nothing ever freezes
  const fing=(side,t)=>{const K=C.fingers[side];let i=0;while(i<K.length-1&&t>=K[i+1].t)i++;const a=K[i],b=K[i+1];let p=pose(a.p);if(b){const from=a.t+(a.stay||0),k=E[b.ease||'mj'](span(t,from,b.t));p=mixPose(p,pose(b.p),k)}
    const q={};for(const n in p){const j='index middle ring pinky thumb'.indexOf(n);q[n]=n==='wrist'?p[n]:p[n].map((v,i)=>v+(j<0?0:.55*wob(N(t),j+i*.37+(side==='L'?9:0),.55)*(a.live??1)))}return q};
  // his body may have a clock of its own: C.warp=t=>second of the opening his body is in, while wind, smoke, snow, breath and the small life in his hands go on with t (tools/site/waiting/film.mjs: he rests for a long time between two draws)
  let now=0;const B=t=>C.warp?C.warp(t):t,N=t=>C.warp?now:t;
  C.fing=fing;const cam=curve(C.cam),body=curve(C.body),fade=curve(C.fade),ember=curve(C.ember),burn=curve(C.burn);
  const breath=t=>Math.sin(t*2*Math.PI/4.3)*.5+.5*Math.sin(t*2*Math.PI/4.3+.7*Math.sin(t*.31));
  const head=t=>{const[x,y,z,yaw,pitch,roll,fov]=C.camTry||cam(t),w=N(t),b=breath(w),q=C.calm?C.calm(w):1;return{p:[x+.0025*wob(w,3,.35)*q,y+.0035*b*q+.0015*wob(w,5,.6)*q,z+.002*wob(w,7,.4)*q],e:[pitch+.22*b*q+.25*wob(w,1,.5)*q,yaw+.35*wob(w,2,.38)*q,roll+.2*wob(w,4,.3)*q],fov}};
  C.head=t=>{const h=head(t);return mat(h.p,h.e)};
  const tipLight=C.M?.flameLight||new THREE.PointLight(0xff5a1c,0,.34,2);scene.add(tipLight); /* one light for both flames of the game, his cigarette here and Garrow's lighter later (men-fx.js): a light that comes or goes makes three.js build every material again, in the middle of the game */
  const obj={cigarette:G.cigarette.scene,stub:G.stub.scene,tin:G.tin.scene,radio:G.radio.scene,roll:G.roll.scene,rifle:G.rifle.scene,cartridge:G.cartridge.scene,lighter:G.lighter.scene};if(G.glasses)obj.glasses=G.glasses.scene; // the field glasses, once props.glb has them
  for(const o of Object.values(obj))o.matrixAutoUpdate=false;
  // the hole the ember melts into the snow (from the moment he presses it in), and the cord of the radio: its morph `second` lays it over the canvas while the radio goes to its second place
  const burnt=find('roll','snow_burn'),cordM=[],cordN=find('radio','cord');if(cordN)cordN.traverse(o=>{if(o.morphTargetInfluences)cordM.push(o)});const at0=new THREE.Vector3(),r1=new THREE.Vector3().setFromMatrixPosition(C.RADIO1),r12=new THREE.Vector3().setFromMatrixPosition(C.RADIO2).sub(r1);
  const morph=[];G.cigarette.scene.traverse(o=>{if(o.isMesh&&o.morphTargetInfluences)morph.push(o)});const emb=find('cigarette','ember');for(const n of ['earpiece','cable']){const o=find('radio',n);if(o)o.visible=false}let mixer=G.legs.animations.length?new THREE.AnimationMixer(G.legs.scene):null;if(mixer)mixer.clipAction(G.legs.animations[0]).play();
  C.bodyAt=body;const shoulders=(t)=>{const q=C.torso?.(t);/* a shot may place both shoulders itself (turning over on the ground) */if(q)return q;const[lean,side,twist,up]=body(t),b=breath(N(t))*.004;return{R:V(.2+side,.57+up+b,.05-lean).applyAxisAngle(V(0,1,0),twist*D),L:V(-.2+side,.57+up+b,.05-lean).applyAxisAngle(V(0,1,0),twist*D)}};
  for(const k of ['poleR','poleL'])C[k]?.sort((a,b)=>a[0]-b[0]);const poles={R:curve(C.poleR||[[0,[.55,-1,.35]]]),L:curve(C.poleL||[[0,[-.55,-1,.35]]])};
  C.shoulders=shoulders;C.poles=poles;const settled=C.settle();
  const tipAt=t=>{const old=S.t,was=now;now=t;S.at(B(t));const m=S.w('cigarette'),k=burn(B(t));const v=V(0,0,lerp(-.058,-.030,k)).applyMatrix4(m);v.hand=V(0,.075,-.012).applyMatrix4(S.w('R'));now=was;S.at(old);return v};
  // wind within reach of his hands (wind-near.js): cloth, loose ends, snow on the crust, grass; the fine pictures of smoke and blown snow are shared with the smoke
  const wisps=place?await wispPic():null,near=place?await windNear({scene,C,S,G,obj,wisps}):null;
  // his breath in the cold: a thin veil each time the view sinks with the breathing (same beat as breath()), and with the words he says himself; the wind takes it away at once
  {const own=[[58.95,.7],[60.15,1.1],[64.65,2.3],[67.75,1.5]],busy=C.exhale.map(x=>[x.t-2.6,x.t+x.len+1.8]);for(const[t,len]of own)C.exhale.push({t,len,n:6+Math.round(len*3),power:1,reach:1.0,slow:2.2,dir:[.0,-.02,-1],life:1.0,size:[.03,.30],alpha:.19});for(let t=1.15;t<103.5;t+=4.3)if(t>19.5&&!(t>37&&t<42.5)&&!(t>57.5&&t<70.5)&&!busy.some(b=>t>b[0]&&t<b[1]))C.exhale.push({t,len:1.1,n:8,power:1,reach:.85,slow:2.3,dir:[.0,-.05,-1],life:1.0,size:[.03,.28],alpha:.15})}
  const smoke=new Smoke(scene,{tipAt,ember:t=>ember(B(t)),wind:P.wind,until:18.7,exhale:C.exhale,THREE,wisps});
  const scope=curve(C.scope),glass=curve(C.glass);
  const set=t_=>{now=t_;const t=B(t_);S.at(t);const through=(C.scopeNow?C.scopeNow(t):scope(t))>0; /* through the scope nothing near is seen: it is not drawn, and in the game not even worked out */if(!through||!C.scopeNow)for(const f of C.tick)f(t,S);
    const h=head(t),fov=h.fov;camera.position.set(...h.p);camera.rotation.set(h.e[0]*D,h.e[1]*D,h.e[2]*D,'YXZ');if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    const sh=through?null:shoulders(t);if(sh)for(const s of ['R','L']){const a=arm[s];a.pose(S.w(s),sh[s],V(...poles[s](t)),fing(s,t),C.free?C.free(s,t):1)}
    for(const[n,o]of Object.entries(obj)){const d=S.defs[n];o.visible=!through&&!!d&&S.shown(n);if(o.visible){o.matrix.copy(S.w(n));o.matrixWorldNeedsUpdate=true}}
    if(burnt)burnt.visible=t>=18.3;if(cordM.length){const k=E.soft(clamp(at0.setFromMatrixPosition(obj.radio.matrix).sub(r1).dot(r12)/r12.lengthSq(),0,1));for(const m of cordM)m.morphTargetInfluences[0]=k}
    const dark=1/Math.max(.05,fade(t)),e=ember(t)*Math.min(dark,9)*(1+.75*(near?.gust(t_)??0)),k=burn(t);for(const m of morph)m.morphTargetInfluences[0]=k;if(emb)emb.material.emissiveIntensity=lerp(.25,8,e)*(1+2.2*clamp((dark-1)/6))*(1+.12*wob(t_,11,4));
    if(obj.cigarette.visible){const p=V(0,.017,lerp(-.059,-.031,k)).applyMatrix4(S.w('cigarette'));/* a little above the ember, so that it lights the paper first and then the glove */tipLight.position.copy(p);tipLight.color.setHex(0xff5a1c);tipLight.distance=.34;tipLight.intensity=e*lerp(.0014,.015,clamp((dark-1)/6,0,1))*(1+.15*wob(t_,11,4))}else if(t<120)tipLight.intensity=0;
    if(mixer&&t<(C.legsOff??1e9))mixer.setTime(t%4);G.legs.scene.visible=t<(C.legsOff??1e9);const z=C.scopeNow?C.scopeNow(t):scope(t);if(z>0&&C.aimAt){const a=C.aimAt(t);camera.position.copy(a.p);camera.lookAt(a.to);camera.fov=a.fov;camera.updateProjectionMatrix();for(const n of ['rifle','cartridge'])obj[n].visible=false;G.hands.scene.visible=false}else G.hands.scene.visible=true;const gl=C.scopeNow?0:glass(t);if(gl>0&&C.glassAt){const a=C.glassAt(t);camera.position.copy(a.p);camera.lookAt(a.to);if(a.roll)camera.rotateZ(a.roll);camera.fov=a.fov;camera.updateProjectionMatrix();for(const o of Object.values(obj))o.visible=false;G.hands.scene.visible=false;G.legs.scene.visible=false}C.glassPlane?.(camera,gl>0);C.scopePlane?.(camera,z>0);if(C.M){const on=t>=C.menFrom;C.M.root.visible=on;if(on){camera.updateMatrixWorld();C.M.update(t_,1/60)}}P.update(t_,camera);near?.update(t_,camera,{through:z>0||gl>0});if(!G.props.gone)smoke.update(t_,camera);few?.update();
    return{fade:fade(t),scope:z}};
  // the same things in fewer draws, and plain shapes for their shadows (few.js). Last, when everybody has put his things and materials in place
  let few=null;if(place&&SET.few){const K=await import('./few.js');few=await K.gather({scene,keep:[G.hands.scene,G.rifle.scene],open:skip?[]:[G.legs.scene,...SMALL.filter(n=>G[n]&&!G[n].gone).map(n=>G[n].scene)],pose:skip?null:set});globalThis.FEW=few.made}
  // every quarter second: where does an arm reach too far or bend the wrist too much?
  const check=(a=0,b=LENGTH,step=.25)=>{const out=[];for(let t=a;t<=b;t+=step){S.at(t);for(const f of C.tick)f(t,S);const sh=shoulders(t);for(const s of ['R','L']){const A=arm[s];A.solve(S.w(s),sh[s],V(...poles[s](t)));const{b:q}=A.solve(S.w(s),sh[s],V(...poles[s](t))),o=A.info.over*100,bad=[];if(o>13)bad.push('reach '+o.toFixed(0)+'cm');if(Math.abs(q.roll)>98)bad.push('roll '+q.roll.toFixed(0));if(q.flex>72||q.flex<-68)bad.push('flex '+q.flex.toFixed(0));if(q.dev>36||q.dev<-27)bad.push('dev '+q.dev.toFixed(0));if(bad.length)out.push([t,s,bad.join(' ')])}}
    const m=[];for(const[t,s,x]of out){const l=m.filter(q=>q.s===s).pop();const k=x.replace(/-?\d+/g,'');if(l&&l.k===k&&t-l.b<=step*1.01){l.b=t;l.x=x}else m.push({s,a:t,b:t,k,x})}return m.map(q=>`${q.s} ${q.a}-${q.b}: ${q.x}`)};
  // the opening is over: everything that is only used in it leaves the scene and the memory. Hands and rifle stay: he looks up once more
  const drop=()=>{if(G.props.gone)return 0;few?.drop();const keep=new Set,mats=o=>[].concat(o.material||[]),pics=m=>Object.values(m).filter(v=>v?.isTexture);for(const n of ['hands','rifle'])G[n].scene.traverse(o=>{for(const m of mats(o)){keep.add(m);for(const t of pics(m)){keep.add(t);keep.add(t.source)}}if(o.geometry)keep.add(o.geometry)});
    let n=0;const L=[G.legs,G.props,...SMALL.filter(k=>G[k]).map(k=>G[k])],roots=[...L.map(g=>g.scene),smoke.mesh,smoke.B].filter(Boolean);near?.drop();for(const root of roots){scene.remove(root);root.traverse(o=>{if(!o.isMesh)return;n++;for(const m of mats(o)){if(keep.has(m))continue;for(const t of pics(m)){if(keep.has(t)||keep.has(t.source))continue;t.dispose();t.source.data?.close?.();t.source.data=null}m.dispose()}const g=o.geometry;if(!keep.has(g)){g.dispose();g.attributes={};g.index=null;g.morphAttributes={}}o.skeleton?.dispose?.();o.visible=false})}
    G.props=none();G.legs=none();for(const k of SMALL)if(G[k]){G[k]=none();if(obj[k]){obj[k]=G[k].scene;obj[k].matrixAutoUpdate=false}}C.tick=C.tick.map(f=>{let bad=false;return(t,S)=>{if(!bad)try{f(t,S)}catch{bad=true}}}); /* what moved those things finds nothing now */ mixer=null;morph.length=0;for(const k in tracks)if(!/^(hands|rifle)\//.test(k))delete tracks[k];tipLight.intensity=0;return n};
  if(skip)for(const o of [smoke.mesh,smoke.B])if(o){scene.remove(o);o.geometry.dispose()}
  return{check,settled,set,S,C,arm,camera,P,smoke,scene,drop,near,get few(){return few}};
}
// poses made here, in degrees: finger = [knuckle, spread, middle joint, end joint], thumb = [bend, away, twist, knuckle, end joint]
export const POSES={
  smoke:{index:[30,4,16,8],middle:[38,-3,19,10],ring:[48,-4,34,20],pinky:[52,-8,42,26],thumb:[3,-6,4,10,16],cup:[2,6],wrist:[0,0,0]},
  smokeLips:{index:[9,5,13,6],middle:[14,-3,16,8],ring:[34,-3,40,24],pinky:[42,-7,48,30],thumb:[6,-2,6,14,20],cup:[3,8],wrist:[0,0,0]},
  // on the way to a thing: a little open, never a stiff star
  ready:{index:[13,5,22,11],middle:[17,0,26,13],ring:[21,-4,30,16],pinky:[22,-9,32,18],thumb:[-6,-12,4,6,12],cup:[1,4],wrist:[0,0,0]},
  flat:{index:[10,5,12,6],middle:[12,0,14,7],ring:[14,-4,16,9],pinky:[14,-9,18,10],thumb:[-6,-14,-4,2,8],cup:[1,3],wrist:[0,0,0]},
  push:{index:[24,4,22,10],middle:[27,0,25,12],ring:[30,-4,28,14],pinky:[30,-8,30,16],thumb:[2,-12,4,8,14],cup:[2,6],wrist:[0,0,0]},
  touch:{index:[24,2,22,8],middle:[36,-1,40,22],ring:[46,-3,54,30],pinky:[50,-6,58,34],thumb:[8,-4,8,12,18],cup:[3,8],wrist:[0,0,0]},
  hook:{index:[38,3,46,24],middle:[40,0,50,27],ring:[43,-3,53,30],pinky:[45,-6,56,32],thumb:[8,2,18,14,24],cup:[3,8],wrist:[0,0,0]},
  ease:{index:[48,3,30,18],middle:[48,3,34,20],ring:[45,-2,38,24],pinky:[26,0,46,18],thumb:[-14,6,30,2,30],cup:[2,6],wrist:[0,0,0]},
  loose:{index:[18,3,28,14],middle:[25,0,34,18],ring:[31,-3,40,22],pinky:[34,-7,44,26],thumb:[4,-4,4,9,14],cup:[2,5],wrist:[0,0,0]},
};
