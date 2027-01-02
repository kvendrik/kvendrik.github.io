// What the other men do when one of them goes down: who is near ducks and looks, who comes running goes round him or steps over his legs.
// Works on the plans of src/men.js (a man's pose follows from the time alone, and still does afterwards): a stretch of his way is bent aside, with every footstep on it.
// Used by fall.js only.
const {sin,cos,atan,atan2,hypot,min,max,abs,PI,sqrt}=Math,clamp=(x,a,b)=>min(b,max(a,x)),ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},hash=n=>{const x=sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)};
export const ROOM=.95;  // from the middle line of the one who passes to the body on the ground: half a metre of snow between them
const STEP=.05;

// ---- a stretch of the way (one 'go' of men.js) is bent by o(d) metres to his left
function bend(s,O,tauNow){const n=O.length-1,at=d=>{const x=clamp(d/STEP,0,n-1e-6),i=x|0;return O[i]+(O[i+1]-O[i])*(x-i)},sl=d=>{const a=max(0,d-.12),b=min(n*STEP,d+.12);return b>a?(at(b)-at(a))/(b-a):0},w0=s.w,y0=s.yaw,F0=s.F;const was={w:w0,yaw:y0,F:F0};
  s.w={...w0,yaw:d=>w0.yaw(d)+atan(sl(d)),at:d=>{const p=w0.at(d),y=w0.yaw(clamp(d,0,w0.L)),o=at(d);return[p[0]+cos(y)*o,p[1]-sin(y)*o]}};s.yaw=d=>y0(d)+atan(sl(d));
  s.F=F0.map(L=>L.map((e,j)=>{if(!j||e.on<=tauNow)return e;const d=s.sOf((e.on+min(e.off,s.tauE))/2),o=at(d),a=atan(sl(d));if(abs(o)<1e-4&&abs(a)<1e-4)return e;const p=w0.at(d),y=w0.yaw(clamp(d,0,w0.L)),rx=e.x-p[0],rz=e.z-p[1];return{...e,x:p[0]+cos(y)*o+rx*cos(a)+rz*sin(a),z:p[1]-sin(y)*o-rx*sin(a)+rz*cos(a),yaw:e.yaw+a}}));
  return()=>Object.assign(s,was)}
const toBody=(x,z,B)=>{let m=9;for(let i=0;i<B.length;i++){const a=B[i],b=B[min(i+1,B.length-1)],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz,u=l?clamp(((x-a[0])*dx+(z-a[1])*dz)/l,0,1):0;m=min(m,hypot(x-a[0]-dx*u,z-a[1]-dz*u))}return m};

// body: [[x,z],...] the line through the one who lies there. now: the time of the story
export function goRound(man,body,now,{blocked=null,ahead=14,react=.16}={}){const plan=man.plan,undo=[];if(!plan?.seg||!plan.until||!body.length)return undo;plan.until(now+ahead);
  for(const s of plan.seg){if(s.type!=='go'||s.t1<now||s.t0>now+ahead||!s.w?.at||!s.F||!s.sOf||s.bent===body.id)continue;const tauNow=s.tau0+max(0,now+react-s.t0)*s.r,d0=clamp(s.sOf(min(tauNow,s.tauE)),0,s.w.L),L=min(s.L??s.w.L,s.w.L);if(L-d0<.4)continue;
    const n=Math.ceil(L/STEP)+1,need=[0,1].map(()=>new Float32Array(n+1));let first=-1,last=-1,least=9;
    for(let i=Math.ceil(d0/STEP);i<=n;i++){const d=min(i*STEP,L),p=s.w.at(d);const q=toBody(p[0],p[1],body);least=min(least,q);if(q>=ROOM)continue;if(first<0)first=i;last=i;const y=s.w.yaw(d);for(const k of[0,1]){const g=k?-1:1;let o=0;while(o<2.6&&toBody(p[0]+cos(y)*g*o,p[1]-sin(y)*g*o,body)<ROOM)o+=.04;need[k][i]=o}}
    if(first<0)continue;s.bent=body.id;
    // on which side: the shorter way round, but not through a wall
    const cost=k=>{const g=k?-1:1;let m=0,hit=0;for(let i=first;i<=last;i++){m=max(m,need[k][i]);if(blocked){const d=min(i*STEP,L),p=s.w.at(d),y=s.w.yaw(d),o=need[k][i]*g;if(blocked(p[0]+cos(y)*o,p[1]-sin(y)*o,.3))hit++}}return m+hit*.5},ca=cost(0),cb=cost(1),k=abs(ca-cb)<.12?(hash(man.opt?.seed||1)<.5?0:1):ca<cb?0:1,g=k?-1:1,N=need[k];
    // he starts to turn aside as early as he can, softly, and comes back afterwards. The end of his way stays where it was, unless the body lies on it
    const i0=Math.ceil(d0/STEP),pre=clamp((first-i0)*STEP,.35,3.0),post=2.6,O=new Float32Array(n+1),big=N.reduce((a,b)=>max(a,b),0),fast=min(1,(pre+.35)/(big*1.5));for(let i=i0;i<=n;i++){let m=0;for(let j=max(first,i-Math.ceil(post/STEP));j<=min(last,i+Math.ceil(pre/STEP));j++){const v=N[j];if(!v)continue;const x=j>=i?(j-i)*STEP/pre:(i-j)*STEP/post;if(x<1)m=max(m,v*(.5+.5*cos(PI*x)))}O[i]=m*g*fast}
    for(let r=0;r<2;r++){const c=O.slice(),R=5;for(let i=i0;i<=n;i++){let a=0,w=0;for(let j=-R;j<=R;j++){const q=clamp(i+j,0,n);a+=c[q];w++}O[i]=a/w}}
    // the end: a man who stops somewhere must stand where the next part of his plan begins
    const back=1.4/STEP;for(let i=max(i0,Math.floor(n-back));i<=n;i++)O[i]*=ease((n-1-i)/back);
    for(let i=i0;i<i0+6&&i<=n;i++)O[i]*=(i-i0)/6;
    undo.push(bend(s,O,tauNow));
    // where that is not enough (he was too close behind) he jumps over: feet high, hips up
    const over=[];
    for(let h=0;h<2;h++)for(let j=1;j<s.F[h].length;j++){const a=s.F[h][j-1],b=s.F[h][j];if(b.on<=tauNow+.05)continue;let m=9;for(let u=.1;u<=.9;u+=.1)m=min(m,toBody(a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u,body));if(m<.34){s.F[h][j]={...b,h:max(b.h||0,.36)};const at=x=>s.t0+(x-s.tau0)/s.r;over.push([at(a.off),at(b.on)])}}
    if(over.length){const e={hop:true,t:min(...over.map(x=>x[0])),end:max(...over.map(x=>x[1]))};own(man).push(e);undo.push(()=>{const i=man.startles.indexOf(e);if(i>=0)man.startles.splice(i,1)})}
    man.wentRound=(man.wentRound||0)+1}
  return undo}

// what a man does on top of his plan: starts and jumps, all from the time alone
function own(man){const plan=man.plan,list=man.startles??=[];if(!Object.hasOwn(plan,'state')){const was=Object.getPrototypeOf(plan).state;plan.state=function(t){const o=was.call(this,t);for(const e of man.startles){if(e.hop){const u=(t-e.t)/(e.end-e.t);if(u>0&&u<1){const w=sin(PI*u)**1.2;o.pel=[o.pel[0],o.pel[1]+.13*w,o.pel[2]];o.lean=(o.lean||0)+9*w}continue}
      const u=t-e.t;if(u<=0||u>2.6)continue;const w=e.p*ease(u/.13)*(1-ease((u-.42)/.75)),l=e.p*ease((u-.12)/.22)*(1-ease((u-1.25)/.7));if(w>.001){o.lean=(o.lean||0)+27*w;o.twist=(o.twist||0)+e.side*.35*w;o.pel=[o.pel[0],o.pel[1]-.105*w,o.pel[2]-(e.back?.20:.03)*w];if(e.back)o.lean-=44*w}
      if(l>.02&&!(o.lookAt?.w>l))o.lookAt={x:e.at[0],y:e.at[1]+.3,z:e.at[2],w:.75*l}}return o}}return list}
// he starts, ducks, and looks at the one who fell. power 0..1
export function startle(man,at,now,power,back=false){const plan=man.plan;if(!plan?.state)return()=>{};const list=own(man),e={back,t:now+(back?.12:.10)+(back?.06:.22)*hash((man.opt?.seed||1)*3.1+now),at,p:power,side:hash((man.opt?.seed||1)+now*7)-.5};list.push(e);if(list.length>6)list.shift();
  return()=>{const i=list.indexOf(e);if(i>=0)list.splice(i,1)}}

// He stood right beside the one who fell: he recoils, stares at him for a moment, then runs bent low to the next drum, down behind it, and looks for the one who shot. He does not go back to his talk.
// M: the men (drums, map); eye: [x,z] where the shot came from. Returns what puts his old plan back
const FIELDS=['seg','items','k','loopAt','hold','x','z','yaw','t','end','potDrop'];
export function takeCover(man,M,at,now,eye){const pl=man.plan;if(!man.then||!pl?.until||!M?.drums?.length||M.alarmed||man.opt?.garrow||man.hiding)return null;const h=man.where(now),d2=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),R=hash((man.opt?.seed||1)*7.3+now);
  const spots=M.drums.map(d=>{const x=d.x-eye[0],z=d.z-eye[1],l=hypot(x,z);return[d.x+x/l*.74,d.z+z/l*.74]}).filter(q=>!(M.list||[]).some(o=>o!==man&&(o.hiding&&d2(o.hiding,q)<1||!o.fallen&&o.where&&(w=>d2([w.x,w.z],q)<1)(o.where(now))))).sort((a,b)=>d2(a,[h.x,h.z])-d2(b,[h.x,h.z])),q=spots[0];if(!q||d2(q,[h.x,h.z])>22)return null;
  pl.until(now);const was=Object.fromEntries(FIELDS.map(k=>[k,k==='seg'?pl.seg.slice():pl[k]])),look=man.opt.look,t0=now+.14+.12*R;man.opt.look=null;man.hiding=q;
  // first a step away from the body, then the way there, round the body and the drums
  const o=[[at[0],at[1],1.0],...M.drums.map(d=>[d.x,d.z,.8])];
  man.then(t0,[{drop:1},{stay:null,for:.55+.35*R},{duck:.45},pl=>({hold:'carbine',go:(()=>{const w=(M.map?.route?.([pl.x,pl.z],q,o)||M.map?.route?.([pl.x,pl.z],q)||[q]).slice();w[w.length-1]=q;return w})(),gait:'runLow',round:.9,pace:1.02,quick:true,lead:pl.lowPose?.(pl.end)?130:98,into:{clip:'coverLow'},face:eye}),{stay:'coverLow',for:2.2+2*R},{stay:'coverShoot'},{stay:'coverLow',for:3+3*R},{stay:'coverShoot',runs:1},{stay:'coverLow',for:900}],true);
  return()=>{if(M.alarmed)return;Object.assign(pl,was);man.opt.look=look;man.hiding=null}}
