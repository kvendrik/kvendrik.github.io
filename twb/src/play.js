// The part you play: the eye behind the scope, the wind, the bullets and what they hit. The rules are in mission.js, the men in men.js, their falls in fall.js.
//
//   const G=play({P,M,F,I,eye,t:118,from:'sign',view:{yaw,pitch,fov}});   P = place, M = men, F = falls, I = impacts (F and I may be missing: then it runs without pictures, tools/play-test.mjs)
//   every picture: G.update(dt,{dx,dy,zoom,hold}); then draw with G.view = {p,to,fov,scoped}; then F.update(G.took()), I.update(G.t)   (G.took(): the seconds that went by in the game since it was asked last: during the one shot time runs slower than the seconds of the page)
//   G.trigger(true|false) finger on and off the trigger (he works the bolt only when it is let go), G.fire() = both at once, G.reload(), G.again() after something went wrong.   G.scope = what scope-lines.js shows of eye, breath, kick and shot   G.state (mission.js) and G.gun, G.breath, G.glare are for the screen
// dx, dy: radians. One mark in the scope = UNIT radians, 0.7 m at the station. Mark 1 is right for half the wind, mark 2 for the full wind.
import * as THREE from 'three/webgpu';
import {mission} from './mission.js';
import {LEAD,FIRST} from './count.js';
import {seen} from './behind.js'; import {marksman,FEEL} from './marksman.js'; import {gust,eddy} from './wind.js';
import {terraceMorning,garrowComesOut,garrowFlees,alarm,places} from './men.js';

export const UNIT=.0025,FLY=.35,ROUNDS=5,SLOW=.45;
// the work after the shot, seconds after it begins: .55 s after the shot, or when the trigger is let go, at the latest after 1.5 s. Up, back, then he listens: the sound of the hit comes back after 1.14 s, and only then he closes (1.34 s after the shot at the earliest). 'end' = he can shoot again
export const REACH=.18,WATCH=1.9,STAY=.55,STAYMAX=1.5,bolt=(late=FEEL.boltPause)=>{const f=Math.max(.48,1.34-late);return[[0,'up'],[.17,'back'],[f,'forward'],[f+.26,'down'],[f+.51,'end']]},LAST=[[0,'up'],[.17,'back'],[.80,'out'],[1.30,'grab'],[2.10,'in'],[2.43,'tap'],[2.84,'forward'],[3.10,'down'],[3.45,'end']],CHANGE=[[.05,'out'],[.55,'grab'],[1.40,'in'],[1.72,'tap'],[2.15,'end']];
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,soft=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},UP=V(0,1,0);
const wob=(t,s,f=1)=>Math.sin(t*f*1.7+s*12.9)*.5+Math.sin(t*f*2.9+s*4.7+1.3)*.3+Math.sin(t*f*5.3+s*7.1+.4)*.2;
export const dirOf=(yaw,pitch,o=V())=>o.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
export const anglesTo=(eye,p)=>{const x=p.x-eye.x,y=p.y-eye.y,z=p.z-eye.z;return[Math.atan2(-x,-z),Math.atan2(y,Math.hypot(x,z))]};
// the body as a bullet sees it: from bone, to bone, thickness (with the coat), and the bone that is told to fall.js
const BODY=[['Head',null,.15,'Head'],['spine_03','neck_01',.22,'spine_03'],['pelvis','spine_03',.22,'spine_01'],...['l','r'].flatMap(s=>[['thigh_'+s,'calf_'+s,.12],['calf_'+s,'foot_'+s,.10],['upperarm_'+s,'lowerarm_'+s,.09],['lowerarm_'+s,'hand_'+s,.08]].map(b=>[...b,b[0]]))];

export function play({P,M,F=null,I=null,X=null,eye,t=118,from='sign',view=null,touch=false,say=null,sound=()=>{},solids=null,seed=1}={}){
  const pt=P.points;let now=t,rs=seed;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647;
  // ---- wind: 2 = flag straight out, 1 = half down. A list of changes, because smoke and snow also ask what it was a while ago
  let airs=[{t:-1e9,a:2,b:2,d:0}];const level=(T=now)=>{let e=airs[0];for(const x of airs)if(x.t<=T)e=x;return e.d?lerp(e.a,e.b,soft((T-e.t)/e.d)):e.b};
  if(P.air)P.air.at=level;
  // ---- where the view is and where it goes by itself
  const eyeP=eye.clone(),v0=view||{},look={yaw:v0.yaw??0,pitch:v0.pitch??0,fov:v0.fov??3.2};if(!view){const a=anglesTo(eyeP,pt.flag);[look.yaw,look.pitch]=a}
  let landed=-1e9,pend=null,held=false,move=null,up=null,sunUp=null,seenFor=new Map,roof={back:0,mid:false},R=null,A=null;
  const man=n=>M.list.find(m=>m.name===n),stand=(m,y=1.15)=>{const h=m.where(now);return V(h.x,(m.opt.roof?roofY():M.ground(h.x,h.z))+y,h.z)},roofY=()=>M.map?.top?M.map.top(...places(M,P).hall(12,4)):pt.hall.y+4;
  const target=n=>{if((n==='runners'||n==='truck')&&A){const l=n==='truck'?A.truck:A.car;if(!l.length)return pt.cat.clone().add(V(0,1,0));const c=V();for(const m of l){const h=m.where(now+2.2);c.x+=h.x/l.length;c.z+=h.z/l.length}c.y=M.ground(c.x,c.z)+1;return n==='truck'?c.lerp(pt.cat.clone().add(V(0,1,0)),.55):c} /* the five and the truck they run to, both in the circle */if(n==='terrace'){const a=man('stove'),b=man('talk1');return a&&b?stand(a).lerp(stand(b),.6):pt.terrace.clone()}if(n==='roof'&&man('roof'))return stand(man('roof'));if(n==='door')return pt.door.clone().add(V(0,-.1,0));if(n==='window'&&pt.peek)return pt.peek.clone().add(V(.24,-.27,0)); /* the wiped window (families.js) stands left of and above the lines */if(n==='window')return(pt.nextcarWindows||pt.nextcar.clone().add(V(0,2.2,0))).clone();if(n==='nextcar')return pt.nextcar.clone().add(V(1.9,-.35,0));if(n==='sign')return pt.sign.clone();if(n==='flag')return pt.flag.clone().add(V(1.5,-1.9,0)); /* the point is the upper corner at the pole: the lines stand under the cloth, so that they do not hide it */const m=man(n);return m?stand(m):(pt[n]||pt.station).clone()};
  const FOV={sign:2.3,flag:2.4,terrace:3.0,door:2.7,roof:2.0,window:.56,nextcar:2.6,runners:4.2,truck:4.4};
  // ---- the men: put together anew for a part of the story
  const L=()=>places(M,P);let hits=[];
  const wipe=()=>{for(const h of hits)F?.remove(h);hits=[];for(const m of M.list.slice())M.remove(m);M.alarmed=null;if(M.door)M.door.t0=null;R=A=null;I?.clear?.()};
  const morning=(search)=>terraceMorning(M,P,{open:search-60,search});
  const down=(m,o)=>{m.fallen=true;hits.push(m);return F?.hit(m,{speed:600,seed:1+Math.floor(rnd()*1e5),t:now,...o})};
  const W={level:()=>level(),sound(n,...a){if(n==='heart')stress=1;if(n==='quiet'||n==='siren')stress=0;sound(n,...a)},say,
    wind(to,s){const a=level();airs=airs.slice(-6);airs.push({t:now,a,b:to,d:s})},
    look(n,s=2,hold=false){const w=landed+(n==='sun'?0:1.75);if(now<w){pend={at:w,n,s,hold};return}pend=null;held=hold;if(n==='sun'){up={a:now,b:now+s};return}const q=target(n),[yaw,pitch]=anglesTo(eyeP,q),far=Math.hypot(yaw-look.yaw,pitch-look.pitch)*180/Math.PI;move={n,a:now,d:Math.max(s,.8+far*.075),wide:Math.min(4.5,far*.34), /* a long way: the scope opens on the way, so that one sees where it goes */y0:look.yaw,p0:look.pitch,f0:look.fov,yaw,pitch,fov:FOV[n]??look.fov}},
    men(k){if(k==='wait')M.potHold=now+100;if(k==='search'){wipe();morning(now+1.5)}if(k==='roof'){roof={back:0,mid:false};const m=man('roof');if(m&&!m.fallen){const o={...m.opt,t0:now-1};M.remove(m);M.add(o)}}},
    garrow(T){R=garrowComesOut(M,P,T);F?.ready?.([R.garrow,R.a,R.b].filter(Boolean)); /* the nets that fall.js needs are on the card before he can be hit */sound('door',268,Math.max(0,T-now));return R.times},
    flee(T){return garrowFlees(M,P,R.garrow,T+.3)},
    alarm(T){A=alarm(M,P,T);F?.ready?.(A.car);if(A.truck?.length)sound('snowcat',235,Math.max(0,A.drives-4.75-now));return{car:A.car.map(m=>m.name),reach:A.reach}},
    roofBack:()=>roof.back,roofSafe:()=>{const m=man('roof');return!!m&&!m.fallen&&depth(m)>=3.9},
    // the people in the next cable car and the sun on the ledge (families.js)
    window(T){X?.window(T)},families(T){X?.families(T);sound('people',262,Math.max(.01,T+FIRST-3.6-now))},count(T){sound('count',0,Math.max(0,T-LEAD-now))},sun(T,s){X?.sun(T,s);sunUp=s?{a:T+s*.33,b:T+s*.33+5}:null}, /* when it arrives he looks up once more: the snow on his gloves lights up */
    // back to the last place that was kept: the men as they were there
    clear(T,to){held=false;landed=-1e9;pend=null;wipe();M.potHold=0;X?.clear(now,to);up=sunUp=null;api.glare=0;morning(to==='search'||to==='sign'?now+1.5:now-40);if(!/sign|search|roof/.test(to)){const m=man('roof');if(m)M.remove(m)}
      if(to==='alarm'){R=garrowComesOut(M,P,now-70);M.update?.(now,1/60);const g=R.garrow,h=down(g,{bone:'spine_03',point:stand(g,1.3).toArray(),dir:[.1,-.25,-1]});if(h)F.seek?.(h,4)}
      seenFor=new Map;gun.rounds=ROUNDS;gun.ready=now+.5;gun.work=null;gun.seen=null;gun.reloading=0;stress=0;mind.calm();slow.on=false;slow.k=1;slow.t=9;scope.fx=[];scope.trace=null;bullets.length=0;incoming.length=0;W.wind(to==='alarm'?1:2,0)}};
  const G=mission(W,{touch});

  // ---- rifle, breath and hand: the scope never stands quite still
  const gun={rounds:ROUNDS,ready:0,shots:0,reloading:0,finger:false,work:null,seen:null},bullets=[],incoming=[],HERE={x:0,y:0,z:0};const own={x:0,y:0,z:1,q:0};let shake=0,stress=0,quick=0,want=-1,gone=0;
  const mind=marksman({seed,tell:(n,k=1)=>{if(n!=='in'&&n!=='out')sound(n,0,0,k)}}),lungs={get air(){return mind.air},get out(){return mind.out},get hold(){return mind.hold}},scope={fx:[],trace:null,look:mind.look,t:0,wind:1};
  const aimDir=(o=V())=>dirOf(look.yaw+mind.x,look.pitch+mind.y,o);
  // ---- a bullet flies: first thing on the line, men or walls
  const ray=new THREE.Raycaster;ray.near=20;const S=solids||(()=>{const l=[];P.root?.traverse?.(o=>{if(o.isMesh&&/^st_(?!paint|lamp)/.test(o.name))l.push(o)});return l})(),a=V(),b=V(),on=V(),of=V();
  // The walls (800,000 triangles) are looked through bit by bit while the bullet flies, so that no picture has to wait for it: begin(o,d) at the shot, go(share), end() = nearest wall
  function walls(o,d){const L=[],R1=new THREE.Ray,M4=new THREE.Matrix4,p=[V(),V(),V()],q=V(),sp=new THREE.Sphere;let total=0,i=0,k=0,best=null;for(const m of S){const g=m.geometry;g.boundingSphere??g.computeBoundingSphere();sp.copy(g.boundingSphere).applyMatrix4(m.matrixWorld);R1.set(o,d);if(!R1.intersectsSphere(sp))continue;M4.copy(m.matrixWorld).invert();const l=R1.clone().applyMatrix4(M4),P=g.attributes.position,n=(g.index?g.index.count:P.count)/3|0;L.push({m,n,P,A:!P.isInterleavedBufferAttribute&&!P.normalized&&P.array instanceof Float32Array&&P.itemSize===3?P.array:null,I:g.index?.array,o:l.origin,d:l.direction});total+=n}
    const run=N=>{while(N>0&&i<L.length){const{m,n,P,A,I,o:O,d:D}=L[i],e=Math.min(n,k+N);for(let j=k;j<e;j++){const a=I?I[j*3]:j*3,b=I?I[j*3+1]:j*3+1,c=I?I[j*3+2]:j*3+2;let ax,ay,az,bx,by,bz,cx,cy,cz;if(A){ax=A[a*3];ay=A[a*3+1];az=A[a*3+2];bx=A[b*3];by=A[b*3+1];bz=A[b*3+2];cx=A[c*3];cy=A[c*3+1];cz=A[c*3+2]}else{ax=P.getX(a);ay=P.getY(a);az=P.getZ(a);bx=P.getX(b);by=P.getY(b);bz=P.getZ(b);cx=P.getX(c);cy=P.getY(c);cz=P.getZ(c)}
          bx-=ax;by-=ay;bz-=az;cx-=ax;cy-=ay;cz-=az;const hx=D.y*cz-D.z*cy,hy=D.z*cx-D.x*cz,hz=D.x*cy-D.y*cx,det=bx*hx+by*hy+bz*hz;if(det>-1e-12&&det<1e-12)continue;const f=1/det,sx=O.x-ax,sy=O.y-ay,sz=O.z-az,u=f*(sx*hx+sy*hy+sz*hz);if(u<0||u>1)continue;const qx=sy*bz-sz*by,qy=sz*bx-sx*bz,qz=sx*by-sy*bx,v=f*(D.x*qx+D.y*qy+D.z*qz);if(v<0||u+v>1)continue;const t=f*(cx*qx+cy*qy+cz*qz);if(t<20)continue;const side=[].concat(m.material||[])[0]?.side;if(side===THREE.FrontSide&&det<0)continue; /* seen from behind: not there, as in the picture */if(best&&t>=best.distance)continue;
          best={distance:t,object:m,point:V(O.x+D.x*t,O.y+D.y*t,O.z+D.z*t).applyMatrix4(m.matrixWorld),face:{normal:V(by*cz-bz*cy,bz*cx-bx*cz,bx*cy-by*cx).normalize()}}}
        N-=e-k;k=e;if(k>=n){i++;k=0}}};
    return{total,go:share=>run(Math.ceil(total*share)),end(){run(1e12);return best}}}
  function trace(o,d,W=null){let best=null;ray.set(o,d);for(const m of M.list){const h0=m.opt.show;if(h0&&(now<h0[0]||now>(h0[1]??1e9)))continue;if(m.bones){m.root?.updateWorldMatrix?.(true,true);for(const[f,e,r,bone]of BODY){const x=m.bones[f],y=e&&m.bones[e];if(!x)continue;x.getWorldPosition(a);if(y)y.getWorldPosition(b);else b.copy(a).add(V(0,.13,0).applyQuaternion(x.getWorldQuaternion(new THREE.Quaternion)));if(ray.ray.distanceSqToSegment(a,b,on,of)<r*r){const D=on.distanceTo(o);if(!best||D<best.D-.02)best={D,man:m,bone,point:on.clone().addScaledVector(d,-r*.7)}}}}
      else if(!m.fallen){stand(m,.15).clone();a.copy(stand(m,.2));b.copy(stand(m,1.62));if(ray.ray.distanceSqToSegment(a,b,on,of)<.24*.24){const D=on.distanceTo(o);if(!best||D<best.D)best={D,man:m,bone:'spine_03',point:on.clone()}}}}
    const w=W?W.end():S.length?walls(o,d).end():null;if(w&&(!best||w.distance<best.D-.25)){const n=w.object.name.replace(/^st_/,'');let N=w.face?w.face.normal.clone().transformDirection(w.object.matrixWorld):UP.clone();if(N.dot(d)>0)N.negate();return{D:w.distance,name:n,point:w.point.clone(),normal:N}}
    if(best){if(w&&w.distance>best.D)best.beyond={D:w.distance,name:w.object.name.replace(/^st_/,''),point:w.point.clone(),normal:w.face?w.face.normal.clone().transformDirection(w.object.matrixWorld):UP.clone()};return best}return null}
  // the wind takes it to the right: one mark for half the wind, two for all of it
  const drift=(dir,l)=>dir.clone().addScaledVector(V().crossVectors(dir,UP).normalize(),Math.tan(l*UNIT)).normalize();
  const told=x=>api.range?null:G.shot(x);
  function land(q){const o=eyeP,l=level(),d=drift(q.dir,l),h=trace(o,d,Math.abs(l-q.level)<1e-3?q.walls:null);G.last=h&&{what:h.man?h.man.name:h.name,point:h.point};const side=clamp((-look.yaw-Math.atan2(d.x,-d.z))*-30,-1,1);if(q.slow&&slow.on){slow.on=false;slow.t=0;sound('slowoff')}
    if(!h)return told({what:'snow',near:false});
    if(h.man){const m=h.man,b=h.beyond;I?.cloth?.(h.point.clone().addScaledVector(d,-.17),d,{t:now,size:1.5});if(b&&/snow|ground/.test(b.name)&&b.D-h.D<16){if(b.normal.dot(d)>0)b.normal.negate();I?.snow?.(b.point,b.normal,{dir:d,t:now+.01,size:.5})}if(m.fallen)return;const hl=!!m.opt.roof,edge=hl&&depth(m)<3.6;down(m,{bone:h.bone,point:h.point.clone(),dir:d.clone()});sound('hit',h.D,0,1,{pan:side,man:m.name});sound('fall',h.D,.75,1,{pan:side});return told({what:'man',man:{name:m.name,roof:hl,garrow:!!m.opt.garrow},edge})}
    const n=h.name;if(n==='sign'||n==='signiron'){P.sign?.userData?.hit?.(1);I?.frost?.(h.point,h.normal,{dir:d,t:now});sound('ring',h.D,0,1,{pan:side});return told({what:'sign'})}
    if(n==='next'){I?.frost?.(h.point,h.normal,{dir:d,t:now});sound('metal',h.D,0,1,{pan:side});return told({what:'car'})}
    const drum=/things/.test(n)&&pt.drums?.some?.(p=>Math.hypot(p.x-h.point.x,p.z-h.point.z)<.55&&h.point.y<p.y+1.3);
    if(/snow|ground/.test(n)){I?.snow?.(h.point,h.normal,{dir:d,t:now});sound('snow',h.D,0,1,{pan:side})}else if(drum){I?.frost?.(h.point,h.normal,{dir:d,t:now,bare:false});sound('metal',h.D,0,1,{pan:side})}else{I?.stone?.(h.point,h.normal,{dir:d,t:now,kind:/things/.test(n)?'rock':'concrete'});sound('rock',h.D,0,1,{pan:side})}
    const g=R?.garrow,gh=g&&!g.fallen?g.where(now):null;told({what:'snow',near:!!gh&&Math.hypot(gh.x-h.point.x,gh.z-h.point.z)<7})}
  // how far a man on the roof stands behind its front edge
  const depth=m=>{const o=pt.origin,h=m.where(now),c=Math.cos(42*Math.PI/180),s=Math.sin(42*Math.PI/180);return-(s*(h.x-o.x)+c*(h.z-o.z))};

  // ---- the work at the bolt, step by step
  const start=(steps,at)=>{gun.work={steps,at,i:0};gun.seen={t0:gun.seen?.begin===at?gun.seen.t0:at,begin:at,steps,speed:FEEL.boltSpeed};gun.ready=at+steps.at(-1)[0]/FEEL.boltSpeed},SOUND={up:'bolt1',back:'bolt2',forward:'bolt3',down:'bolt4',out:'magout',in:'magin',tap:'tap'};
  const slow={on:false,k:1,t:9};
  function works(){const w=gun.work;if(!w)return;if(w.at===null){if(w.off===null&&(!gun.finger||now>=w.t0+STAYMAX)){w.off=now;w.begin=Math.max(w.t0+w.wait,now+REACH);gun.seen={t0:w.t0,begin:w.begin,steps:w.steps||bolt(w.begin-w.t0),speed:FEEL.boltSpeed}}if(w.off!==null&&now>=w.begin)start(gun.seen.steps,w.begin);else return}
    while(gun.work){const g=gun.work;if(g.i>=g.steps.length||now<g.at+g.steps[g.i][0]/FEEL.boltSpeed)break;const n=g.steps[g.i++][1];mind.bolt(n);if(SOUND[n])sound(SOUND[n]);if(n==='in')gun.rounds=ROUNDS;if(n==='end'){gun.reloading=0;gun.rounds=gun.rounds||ROUNDS;gun.work=null;break}}}
  // the shot at Garrow: from the click to the hit time runs slower, for everything
  const his=dir=>{const g=R?.garrow;if(!g||g.fallen||G.state.beat!=='out')return false;const h=g.where(now+FLY),p=V(h.x,M.ground(h.x,h.z)+1.1,h.z).sub(eyeP),d=drift(dir,level()),D=p.length();return p.divideScalar(D).angleTo(d)*D<1.3};

  const api={M,get roofY(){return roofY()},state:G.state,mission:G,stand,man,gun,lungs,mind,scope,dt:0,took(){const d=gone;gone=0;return d},look,trace,aimDir,target,level,depth,W,FOV,get t(){return now},get garrow(){return R},get behind(){return api.view.scoped&&!api.still?seen(now,gun.seen):null},get alarm(){return A},view:{p:eyeP,to:V(),fov:look.fov,scoped:true},glare:0,last:null,
    get locked(){return!!move||held||!!up||!!G.state.fail||G.state.done},
    trigger(on){if(on&&!gun.finger){gun.finger=true;if(!api.pull()&&!api.locked)want=now+.18}else if(!on)gun.finger=false}, // pressed a moment too early (up to .18 s): the shot breaks as soon as the bolt is closed
    fire(){return api.pull()},
    pull(){if(api.locked||pend||G.state.locked||now<gun.ready||gun.work)return false;if(!gun.rounds){sound('click');return false}want=-1;gun.rounds--;gun.shots++;const dir=aimDir(),l=level(),d=drift(dir,l),his_=his(dir);bullets.push({t:now+FLY,dir,level:l,slow:his_,walls:S.length?walls(eyeP,d):null,done:0});mind.shot();
      sound('shot',0,0,1,{wind:l,rounds:gun.rounds,last:!gun.rounds,garrow:his_});if(his_){slow.on=true;sound('slowon')}scope.fx=scope.fx.filter(f=>now-f.t<4);scope.fx.push({k:'shot',t:now,seed:gun.shots});scope.trace={t:now,dir,level:l,n:gun.shots};
      gun.seen=null;{const wait=his_?WATCH:FEEL.boltPause;gun.work={steps:gun.rounds?null:LAST,at:null,t0:now,i:0,off:null,wait};gun.ready=now+wait+(gun.rounds?bolt():LAST).at(-1)[0]/FEEL.boltSpeed;if(!gun.rounds)gun.reloading=gun.ready}return true},
    // a new magazine: by itself when the last round is gone (the bolt stays open), or by hand with rounds left (then the bolt stays shut and it goes quicker)
    reload(){if(gun.reloading||gun.work||gun.rounds===ROUNDS||now<gun.ready)return;start(CHANGE,now);gun.reloading=gun.ready},
    again(){if(!G.state.fail)return;G.again()},
    update(dt,i={}){slow.k=slow.on?SLOW:slow.k<1?SLOW+(1-SLOW)*soft((slow.t+=dt)/.5):1;if(!slow.on&&slow.t>=.5)slow.k=1;const real=dt;dt*=slow.k;api.dt=dt;gone+=dt;now+=dt;const st=G.state;
      works();if(want>now&&!gun.work&&now>=gun.ready)api.pull();
      // breath, heart, tremor, the gust at the ledge, kick and bolt: marksman.js. While he holds his breath he turns the rifle more finely
      {const l=level(),y0=look.yaw,p0=look.pitch;quick=real>0?[(i.dx||0)/real,(i.dy||0)/real]:[0,0];HERE.x=eyeP.x;HERE.y=eyeP.y;HERE.z=eyeP.z;mind.step(dt,{t:now,hold:!!i.hold&&!api.locked,stress,gust:gust(HERE,now),level:l,e1:eddy(HERE,now,1),e2:eddy(HERE,now,2),turn:api.locked?[0,0]:quick,fov:look.fov})}
      if(pend&&now>=pend.at)W.look(pend.n,pend.s,pend.hold);if(sunUp&&now>=sunUp.a&&!move&&st.beat==='wait'){up=sunUp;sunUp=null}if(up&&now>=up.b)up=null;
      // he waits too long for the roof guard: the sun comes over the ledge and floods the scope
      {const late=st.beat==='roof'?(st.fail?(/before the sun/.test(st.fail.text)?1:0):roof.back>=2?.26:0):st.beat==='wait'&&!up&&X?.Q?.at(now)<.28&&X.Q.at(now)>-1.4?.07:0;api.glare+=(late-api.glare)*(1-Math.exp(-dt*(st.fail?2.6:.22)))}
      // the count of the people: the scope goes with them (X.view of families.js: close on the door, then slowly wider); mouse and wheel still move it a little
      const people=/^(families|end)$/.test(st.beat)&&X?.view?.(now)||null;if(people){[people.yaw,people.pitch]=anglesTo(eyeP,people);if(move){move.yaw=people.yaw;move.pitch=people.pitch;move.fov=people.fov}}else own.x=own.y=own.q=0,own.z=1;
      if(move){const k=(now-move.a)/move.d,e=k<=0?0:k>=1?1:k*k*k*(k*(k*6-15)+10);look.yaw=lerp(move.y0,move.yaw,e);look.pitch=lerp(move.p0,move.pitch,e);look.fov=lerp(move.f0,move.fov,soft(k))+move.wide*Math.sin(Math.PI*clamp(k,0,1))**2;if(k>=1)move=null}
      else if(people){own.q=i.dx||i.dy?0:own.q+dt;const b=Math.exp(-dt*.9*soft((own.q-1.2)/1.5)),R=people.fov*.0060;own.x=clamp((own.x+(i.dx||0)*.6)*b,-R,R);own.y=clamp((own.y+(i.dy||0)*.6)*b,-R*.7,R*.7);if(i.zoom)own.z=clamp(own.z*i.zoom,.72,1.3);look.yaw=people.yaw+own.x;look.pitch=people.pitch+own.y;look.fov=people.fov*own.z}
      else if(!st.fail&&!up&&!st.done&&!held){const fine=1-.45*mind.still;look.yaw=clamp(look.yaw+(i.dx||0)*fine,-.6,.6);look.pitch=clamp(look.pitch+(i.dy||0)*fine,-.6,.1);if(i.zoom)look.fov=clamp(look.fov*i.zoom,st.beat==='window'?.5:1.3,5.2)}
      for(const q of bullets)if(q.walls&&dt>0)q.walls.go(Math.min(1,dt/FLY*1.25)); // done before it lands
      for(let k=bullets.length-1;k>=0;k--)if(now>=bullets[k].t){const q=bullets.splice(k,1)[0];landed=now;land(q)}
      // what the men shoot back: the bullet hits the rock beside him and the scope jumps
      if(A&&!st.fail&&st.beat==='alarm'&&M.shots)for(const m of A.car)if(!m.fallen)for(const q of M.shots(m,now-dt,now)){incoming.push({t:now+.38,k:.35+.65*rnd()})}
      for(let k=incoming.length-1;k>=0;k--)if(now>=incoming[k].t){const q=incoming.splice(k,1)[0],side=rnd()<.5?-1:1;mind.near(q.k,side);shake=q.k;scope.fx=scope.fx.filter(f=>now-f.t<4);const snow=rnd()<.5;scope.fx.push({k:'near',t:now,p:q.k,side,seed:Math.floor(rnd()*1e4),snow});sound('near',0,0,q.k,{pan:side*.6,kind:snow?'snow':'stone'})}shake*=Math.exp(-dt*6);
      const rm=man('roof');if(rm&&!rm.fallen){const d=depth(rm);if(d>4.4)roof.mid=true;else if(roof.mid&&d<2){roof.mid=false;roof.back++}}
      const d=aimDir(),seen=[],all=[];if(st.beat==='search'&&!move){for(const m of M.list){if(m.opt.roof||m.fallen)continue;all.push(m.name);const q=stand(m,1).sub(eyeP).normalize(),in_=Math.acos(clamp(q.dot(d),-1,1))<look.fov*Math.PI/360*.45;const s=(seenFor.get(m.name)||0)+(in_?dt:0);seenFor.set(m.name,s);if(s>.5)seen.push(m.name)}}
      if(api.range){const v=level(),m=Math.abs(v-Math.round(v))<.2?Math.round(v):0;st.lit=st.mark=m}else G.update(dt,{seen,all});api.last=G.last;
      const v=api.view;v.scoped=!up;v.fov=look.fov*mind.look.zoom;v.to.copy(eyeP).addScaledVector(aimDir(),280);v.shake=shake;scope.t=now;scope.wind=level();return st}};
  // the shooting range (for the Studio): the story stands still, he can aim and shoot as often as he likes, everything that is hit still answers
  api.free=on=>{api.range=on;if(!on)return;const st=G.state;move=null;held=false;pend=null;up=sunUp=null;st.fail=null;st.locked=false;st.who=st.text='';st.tag=st.ticks=st.find=null;st.task=''};
  api.start=(id=from)=>{api.range=false;if(!M.list.length)morning(now-40);G.start(id,now)};
  return api;
}
