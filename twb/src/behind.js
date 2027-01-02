// What he sees of his own rifle while he works the bolt: after a shot the eye comes back a hand's width from the scope. The round picture gets smaller but goes on, so the man who was hit is seen falling, and round it stand the rifle, his hand on the bolt and the mountains. Then the eye goes in again.
//   const B=behind({A,root});   every picture, after A.set(t): B.pose(G.behind,G.view) -> scene.userData.behind, which post.render (look.js) draws into a small picture of its own and lays round the scope.  null = nothing to see, costs nothing
//   seen(now,w) = the same as numbers, a pure function of the time and of the work at the bolt (play.js): {b: how far the eye has come back 0..1, u: hand on the knob 0..1, p: place in the clip boltCycle, low: hand down at the magazine 0..1, tip: rifle moves}
// Hands, rifle and their holds are those of the opening: at 1:42.6 his hand is on the knob, at 1:43.85 it is at the grip again. Nothing is loaded for this.
import * as THREE from 'three/webgpu';import {FAR} from './few.js';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,ramp=(t,a,d)=>{const k=clamp((t-a)/d);return k*k*(3-2*k)},D=Math.PI/180;
// eye to glass (m) and picture angle when the eye is in the scope, and when it has come back. In the scope the rear glass fills exactly the round picture (.93 of half the height)
export const EYE={near:[.055,42],back:[.105,50],glass:[0,.1295,.024],r:.0198,out:.42,in:.36};
const holeOf=(d,f)=>EYE.r/(d*Math.tan(f*D/2));
// w: {t0 shot, begin: when the hand turns the bolt up (null = the finger is still on the trigger), steps, speed}
export function seen(now,w){if(!w)return null;const t=now-w.t0,B=w.begin,S=w.steps,k=w.speed||1,at=n=>{const s=S?.find(x=>x[1]===n);return s&&B!==null?B+s[0]/k:1e9};if(B===null)return null;
  const up=at('up'),back=at('back'),fwd=at('forward'),down=at('down'),end=at('end'),out=at('out'),tap=at('tap'),mag=out<1e8,bolt=up<1e8,go=bolt?Math.max(w.t0+.36,up-.22):B-.12;if(now<go||now>end+.25)return null;
  // the eye: back as soon as the bullet has struck, in again while the bolt goes home
  const home=bolt?fwd+.15:tap+.05,b=ramp(now,go,EYE.out/k)*(1-ramp(now,home,Math.max(.2,end-home)));
  let u=0,p=1.4,low=0;if(bolt){u=ramp(now,up-.20,.19)*(1-ramp(now,down+.13/k,.26));p=now<fwd?.0+.24*ramp(now,up,.13/k)+.36*ramp(now,back,.15/k):.70+.56*ramp(now,fwd,.20/k)+.14*ramp(now,down,.12/k);if(now<up)p=0}
  if(mag)low=ramp(now,bolt?out-.25:out-.12,.30)*(1-ramp(now,tap+.06,.30));
  // short pushes that the hand gives the rifle: turn up, pull back, push home, turn down, magazine in, tap
  let roll=0,pull=0,nod=0;const hit=(a,f)=>{const x=now-a;return x<0||x>.5?0:Math.exp(-x*f)*Math.sin(Math.min(x*f*1.6,9))};roll+=-1.1*hit(up,13)+1.2*hit(down,13);pull+=.0028*hit(back+.12,15)-.0030*hit(fwd+.15,15);nod+=.35*hit(back+.12,14)+.30*hit(fwd+.16,14);if(mag){nod+=.9*hit(at('in'),13)+.6*hit(tap,15)-.4*hit(out,12);roll+=.6*hit(at('in'),12)}
  return{b,u,p,low,roll,pull,nod}}

export function behind({A,root=null,belt=null}){const{S,C,scene}=A,{G,arm,V,mat}=C,cam=new THREE.PerspectiveCamera(50,1,.012,6000),rifle=G.rifle.scene,hands=G.hands.scene,T=new THREE.Matrix4,O=new THREE.Matrix4,I=new THREE.Matrix4,M=new THREE.Matrix4,e=new THREE.Euler,v=V();cam.layers.enable(FAR);
  const hide=()=>['scopeLines','scopeVeil','scopeBits','scopeWake','men','families','impacts'].map(n=>scene.getObjectByName(n)).filter(Boolean),off=[];let first=true;
  const st=scene.userData.behind={on:false,camera:cam,amount:0,hole:.93,blur:0,belt,
    before(){for(const o of hide())if(o.visible){off.push(o);o.visible=false}rifle.visible=hands.visible=true;A.few?.update();A.P.eye?.(50);belt?.update(cam)},
    after(){for(const o of off)o.visible=true;off.length=0;rifle.visible=hands.visible=false;A.few?.update();A.P.eye?.(3);belt?.update()}};
  st.pose=(s,view)=>{if(!s){st.on=false;st.amount=0;st.hole=.93;return null}
    const t=lerp(103.85,102.6,s.u);S.at(t);for(const f of C.tick)f(t,S);C.clip('rifle','boltCycle',s.p);
    // the rifle itself: a little roll, pull and nod under the hand. Then everything turns about the eye to where he aims
    const R=S.w('rifle').clone().multiply(mat([0,0,s.pull],[s.nod,0,s.roll]));S.memo.rifle=R;const E=C.EYE,yaw=Math.atan2(-(view.to.x-E.x),-(view.to.z-E.z)),pitch=Math.atan2(view.to.y-E.y,Math.hypot(view.to.x-E.x,view.to.z-E.z));
    // the way he aims now, and the way the rifle lay at the end of the opening
    O.makeRotationFromEuler(e.set(pitch,yaw,0,'YXZ'));I.makeRotationFromEuler(e.set(-14.5*D,0,0,'YXZ')).invert();T.makeTranslation(E.x,E.y,E.z).multiply(O).multiply(I).multiply(M.makeTranslation(-E.x,-E.y,-E.z));
    const sh=C.shoulders(t),turn=O.clone().multiply(I);for(const k of ['R','L']){const H=S.w(k).clone();if(k==='R'&&s.low){const q=s.low;H.premultiply(M.makeTranslation(.045*Math.sin(Math.PI*q)*(1-q)+.01*q,-.17*q,.03*q))}arm[k].pose(H.premultiply(T),sh[k].applyMatrix4(T),V(...C.poles[k](t)).transformDirection(turn),C.fing(k,t),C.free?C.free(k,t):1)}
    rifle.matrixAutoUpdate=false;rifle.matrix.copy(T).multiply(R);rifle.matrixWorldNeedsUpdate=true;
    // the eye on the line through the glass
    const d=lerp(EYE.near[0],EYE.back[0],s.b),f=lerp(EYE.near[1],EYE.back[1],s.b);S.at(t);const g0=S.w('rifle'); /* without the pushes of the hand: the head does not follow them */v.set(EYE.glass[0],EYE.glass[1],EYE.glass[2]+d).applyMatrix4(g0).applyMatrix4(T);cam.position.copy(v);cam.rotation.set(pitch,yaw,0,'YXZ');if(cam.fov!==f){cam.fov=f}
    st.hole=holeOf(d,f);st.amount=Math.min(1,s.b*3.2);st.blur=lerp(.016,.0022,s.b);st.on=s.b>.002;return st};
  return st}
