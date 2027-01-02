// 0:41 to 0:49. While he looks through the field glasses his right hand finds the grip of the rifle in the snow. He lifts it over the canvas, the forearm rests on the right knee, the left hand swings the stock round until it locks, then the rifle is laid on the right knee.
export default C=>{const{S,V,mat,look,frame,on,inHand,span,E,wob,clamp}=C,T=C.THREE;
  // --- helpers for the shots 4 and 5 ---
  // a way through several places that flows and does not stop in between: keys [t, matrix or function]; at rest at both ends (and at keys with {stop:1})
  C.glide=K=>()=>{const n=K.length,t=clamp(S.t,K[0][0],K[n-1][0]);let i=0;while(i<n-2&&t>K[i+1][0])i++;const P=[],Q=[];
    for(let j=i-1;j<=i+2;j++){if(j<0||j>=n){P.push(null);Q.push(null);continue}const p=V(),q=new T.Quaternion(),s=V(),m=K[j][1];(typeof m==='function'?m(S):m).decompose(p,q,s);const o=Q.findLast(x=>x);if(o&&o.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);P.push(p);Q.push(q)}
    const h=K[i+1][0]-K[i][0],u=(t-K[i][0])/h,u3=u*u*u,b=u3*(10-15*u+6*u*u),a=(u-6*u3+8*u3*u-3*u3*u*u)*h,c=(-4*u3+7*u3*u-3*u3*u*u)*h;
    let v0=null;if(i===0&&K[0][2]?.prev){/* it is already moving: [place a little earlier, how much earlier] */const[f,d]=K[0][2].prev,p=V(),q=new T.Quaternion(),s=V();f(S).decompose(p,q,s);if(q.dot(Q[1])<0)q.set(-q.x,-q.y,-q.z,-q.w);v0=[P[1].clone().sub(p).multiplyScalar(1/d),new T.Quaternion((Q[1].x-q.x)/d,(Q[1].y-q.y)/d,(Q[1].z-q.z)/d,(Q[1].w-q.w)/d)]}
    const mix=(A,k)=>{const v=j=>{const x=A[j-1],y=A[j+1],q=i+j-1;return x&&y&&!K[q][2]?.stop?(y[k]-x[k])/(K[q+1][0]-K[q-1][0]):q===0&&v0?v0[A===P?0:1][k]:0};return A[1][k]*(1-b)+A[2][k]*b+v(1)*a+v(2)*c};
    return new T.Matrix4().compose(V(mix(P,'x'),mix(P,'y'),mix(P,'z')),new T.Quaternion(mix(Q,'x'),mix(Q,'y'),mix(Q,'z'),mix(Q,'w')).normalize(),V(1,1,1))};
  // numbers through keys [t,[...]] without a stop and without swinging over; written as close keys into C.cam or C.body
  C.smooth=K=>{const n=K.length,m=K[0][1].length,h=[],M=[];for(let i=0;i<n-1;i++)h.push(K[i+1][0]-K[i][0]);for(let j=0;j<m;j++){const d=h.map((x,i)=>(K[i+1][1][j]-K[i][1][j])/x);M.push(K.map((_,i)=>i===0||i===n-1||d[i-1]*d[i]<=0?0:3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i])))}
    return t=>{t=clamp(t,K[0][0],K[n-1][0]);let i=0;while(i<n-2&&t>=K[i+1][0])i++;const x=h[i],u=(t-K[i][0])/x,u3=u*u*u,a=u3*(10-15*u+6*u*u),b=(u-6*u3+8*u3*u-3*u3*u*u)*x,c=(-4*u3+7*u3*u-3*u3*u*u)*x;return K[i][1].map((v,j)=>v*(1-a)+K[i+1][1][j]*a+M[j][i]*b+M[j][i+1]*c)}};
  C.bake=(to,K)=>{const f=C.smooth(K),a=K[0][0],b=K[K.length-1][0],n=Math.round((b-a)*20);for(let i=0;i<=n;i++){const t=a+(b-a)*i/n;to.push([t,f(t),'lin'])}};
  // where a hand was at the end of the shot before, so that this stretch begins without a jump
  C.before=(name,t)=>()=>{const K=S.defs[name].keys.filter(k=>k.t<t-1e-6).sort((a,b)=>a.t-b.t);return S.m(K[K.length-1])};
  C.poleR??=[[0,[.55,-1,.35]]];C.poleL??=[[0,[-.55,-1,.35]]];

  // --- eyes and body: he looks at a thing a quarter of a second before the hand is there ---
  C.bake(C.cam,[[42.45,[0,.80,-.02,-2,-16,0,48]],[43.05,[.02,.795,-.03,-13,-31,-1,49]],[43.7,[.01,.805,.015,-4,-20,0,50]],[44.3,[0,.81,.02,.5,-19.5,0,50]],[45.2,[0,.81,.02,.5,-20.5,0,50]],[46.25,[0,.81,.025,-1.5,-20.5,0,50]],[47.3,[0,.814,.02,-3,-20.5,0,50]],[48.0,[0,.816,.02,-3,-20,0,50]],[48.5,[0,.814,.01,-1,-19,0,50]]]);
  C.bake(C.body,[[40.7,[0,0,0,0]],[41.3,[-.02,.03,-7,0]],[42.35,[-.02,.03,-7,0]],[43.1,[-.05,-.01,-15,.01]],[44.2,[-.025,.02,-14.5,.01]],[44.9,[-.025,.02,-14.5,.01]],[45.55,[-.05,.03,-9,.015]],[46.5,[-.03,.02,-13,.01]],[46.95,[.02,-.03,-9,0]],[47.5,[-.022,-.057,2.8,.004]],[48.68,[-.022,-.057,2.8,.004]]]);
  C.poleR.push([40.6,[.55,-1,.35]],[41.3,[-.2,-.8,.7]],[42.4,[-.2,-.8,.7]],[43.4,[.43,-.66,.62]],[46.3,[.43,-.66,.62]],[47.5,[.595,-.54,.59]],[48.6,[.2,-.6,.6]]);
  C.poleL.push([42.6,[-.55,-1,.35]],[43.9,[-.3,-.9,0]],[46.3,[-.5,-.8,.2]],[47.4,[.2,-.6,.4]]);

  // small corrections of the places on the way (metres in the world, then degrees in the hand), found by out/anim4/ways4.mjs so that no finger goes through rifle, cloth or leg
  const W=C.W4={A:[[0,0,0,0,0,0],[0,0,0,0,0,0]],B:[[0.0132,-0.0128,0.0314,-3.2,-11.8,-10.8],[0.0126,0.0059,-0.0173,7.8,9.8,-5.7],[-0.0311,-0.052,0.0556,15.9,7.1,-33.5]],C:[[0.0064,-0.0248,0.0264,9.2,-6.5,-15.6],[-0.0655,0.0257,0.0487,22.3,-6.2,-5.8],[-0.0134,0.0669,0.002,20,-0.6,21.9],[0.0039,-0.0127,0.0148,8.1,-3.1,29],[0.009,-0.0249,0.0545,21.2,4.5,22.5]],D:[[-0.0557,-0.0045,-0.0788,15.4,-36.9,-21.6],[0.0535,0.0122,0.0253,7.8,12.8,-14.1],[0.009,-0.0001,0.0067,2.3,-9.8,-5.3]],E:[[-0.0093,-0.0047,0.0027,-17.7,-12.7,-2.4],[0.0011,-0.0199,-0.0192,-15.7,21.5,-25.4]]};
  C.via=(k,i,f)=>()=>{const w=W[k][i];return mat(w.slice(0,3)).multiply(f()).multiply(mat([0,.08,0],w.slice(3))).multiply(mat([0,-.08,0]))};const via=C.via;

  // --- the rifle ---
  const g=C.ground(.46,-.2);
  // folded, on its left side in the snow beside the right leg, the muzzle turned away from the canvas; x of the rifle points up
  const lie=look(V(.46,g+.088,-.14),V(.2,0,-.98),V(-.97,.05,-.198));
  const jol=M=>{const j=C.jolt(S.t);return j?M.multiply(mat([.0018*j,.0012*j,0],[.35*j,.5*j,.8*j])):M};
  C.LAP1=()=>jol(look(V(.199,.611+.0012*wob(S.t,31,.45),-.43),V(-.682,.043,-.73),V(-.124,.977,.173)));
  C.REST=()=>jol(look(V(.259,.555+.0009*wob(S.t,31,.45),-.363),V(-.826,.043,-.562),V(-.091,.974,.208)));
  S.thing('rifle',[{t:0,stay:42.25,at:lie},{t:42.25,stay:1.95-1e-4,at:C.glide([[42.25,lie],[42.95,look(V(.46,.41,-.17),V(.02,-.16,-1),V(-.70,.7,0))],[43.55,look(V(.352,.655,-.335),V(-.30,-.02,-.95),V(-.25,1,.1))],[44.2,C.LAP1]])},{t:44.2,stay:2.35,at:C.LAP1},{t:46.5501,stay:.95,at:C.glide([[46.55,C.LAP1],[47.0,look(V(.236,.612,-.405),V(-.755,.043,-.65),V(-.11,.975,.19))],[47.5,C.REST]])},{t:47.51,stay:1.49,at:C.REST}]);
  C.jolts.push([46.18,1]);
  // the stock: slow from the hinge, then the hand draws it round, the last part it swings on by itself until it locks
  {const t0=44.72,Tr=(46.18-t0)/2.015;C.foldAt=t=>t<t0?0:t<t0+Tr?.33*((t-t0)/Tr)**2:Math.min(1,.33+.66/Tr*(t-t0-Tr))}C.tick.push(t=>C.clip('rifle','stockFold',C.foldAt(t)));

  // --- the right hand: from the knee to the grip while he looks through the glasses, then it carries the rifle ---
  const grip=inHand('R','rifleGrip','grip'),hold=()=>on(S.w('rifle').clone().multiply(mat([0,-.040,.010])),grip);C.gripR=hold;
  // in the snow he takes it a little from above, with a straighter wrist; it settles in the hand while the rifle comes up (nobody sees that yet)
  const easyR=C.easy('R',42.2,hold,{max:22,pivot:[0,.075,-.02]});
  S.add('R',[{t:40.6,at:C.before('R',40.6)},{t:41.35,stay:.9,at:easyR,arc:[.08,.07,0]},{t:42.95,stay:4.55,at:hold,ease:'soft'}]);
  C.fingers.R.push({t:40.6,p:'loose'},{t:41.0,p:'ready'},{t:41.45,stay:6.05,p:'rifleGrip',ease:'soft'});
  // from the grip it goes down and back, up along the near side of the rifle and comes over the fore-end from above, while the left hand still carries it there
  const top=C.grasp('R','foreOver');C.topR=top;C.rif=(x,y,z)=>V(x,y,z).applyMatrix4(C.REST());C.off=(f,d)=>()=>{const M=f().clone(),q=V(...d).transformDirection(S.w('rifle')).multiplyScalar(Math.hypot(...d));return new T.Matrix4().makeTranslation(q.x,q.y,q.z).multiply(M)};
  S.add('R',[{t:47.5001,stay:1.0,at:()=>way()},{t:48.501,stay:17.3,at:()=>top.at()}]);const way=C.glide([[47.5,hold],[47.67,via('C',0,C.off(hold,[0,-.03,.075]))],[47.83,via('C',1,()=>C.mid(C.rif(-.04,-.09,.23),hold,top.at,.1)())],[48.00,via('C',2,()=>C.mid(C.rif(-.17,-.02,.06),hold,top.at,.35)())],[48.17,via('C',3,()=>C.mid(C.rif(-.145,.10,-.15),hold,top.at,.7)())],[48.33,via('C',4,C.off(top.at,[-.025,.05,.03]))],[48.5,top.at]]);
  C.fingers.R.push({t:47.5,p:'rifleGrip'},{t:47.64,p:'ready'},{t:48.31,p:'ready'},{t:48.52,stay:17.2,p:'foreOver',ease:'soft'});
  C.along=(z,y=.020)=>()=>S.w('rifle').clone().multiply(mat([0,y,z]));const box=mat([0,0,0],[0,90,0]),sq=[];for(const a of [0,90,180,270])for(const d of [-20,-10,0,10,20])sq.push(a+d);C.boxPre=box;C.sq=sq;
  const tilts=[-36,-24,-12,0,12,24,36];C.foreHold=(side,t,z,o={})=>C.hold({side,t,pose:'foreGrip',kind:'box',thing:C.along(z),pre:box,spins:sq,tilts,...o});
  C.over=k=>M=>-k*V(0,0,1).transformDirection(M).y;

  // --- the left hand: from the chest straight to the butt of the folded stock, draws it round, lets go when it runs, then under the fore-end to lay the rifle on the knee ---
  // near(fn,[x,y,z],[a,b,c]): a little beside a hold, in the axes of the hand (y = along the fingers, z = away from the palm)
  const near=C.near=(f,p,r)=>()=>f().clone().multiply(mat(p,r));
  // mid(place,a,b,k): a place on the way, turned k of the way from hold a to hold b
  C.mid=(p,a,b,k)=>()=>{const q=[a,b].map(f=>new T.Quaternion().setFromRotationMatrix(typeof f==='function'?f(S):f));return new T.Matrix4().compose(V(...p),q[0].slerp(q[1],k),V(1,1,1))};
  C.spread=(p,a)=>({...p,thumb:p.thumb.map((v,i)=>i===0?v-a*.3:i===1?v-a*.6:v)}); // the thumb a little further away
  const f1=C.grasp('L','foreLift'),st=C.grasp('L','stockHold',()=>C.node('rifle','stock'));C.foreL=()=>f1.at();
  const go=45.44,free=C.past(st.at,go),was=C.past(st.at,go-.02);
  S.add('L',[{t:42.6,stay:1.74,at:C.glide([[42.6,C.before('L',42.6)],[43.40,via('A',0,C.mid([-.14,.60,-.33],C.before('L',42.6),st.at,.75))],[44.02,via('A',1,near(st.at,[0,-.035,.050]))],[44.34,st.at]])},{t:44.35,stay:go-44.35,at:st.at},{t:go+.0001,stay:1.45,at:C.glide([[go,free,{prev:[was,.02]}],[45.72,via('B',0,near(free,[-.02,-.02,.045]))],[46.2,via('B',1,C.mid([-.07,.505,-.42],free,C.foreL,.5))],[46.72,via('B',2,near(C.foreL,[0,-.03,.055]))],[47.10,C.foreL]])},{t:47.11,stay:1.50,at:C.foreL}]);
  const LO=C.liftOpen=C.spread(C.mixPose(C.pose('foreLift'),C.pose('ready'),.5),16);
  C.fingers.L.push({t:42.6,p:'ready'},{t:43.95,p:'ready'},{t:44.36,stay:1.06,p:'stockHold',ease:'soft'},{t:45.66,p:'ready'},{t:46.3,p:'ready'},{t:46.7,p:LO},{t:46.92,p:LO},{t:47.14,stay:1.50,p:'foreLift',ease:'soft'});
};
