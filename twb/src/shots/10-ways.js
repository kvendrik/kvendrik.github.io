// The way of a hand from one hold to the next, so that glove and fingers go round the rifle and never through it.
// Numbers from out/hands/build/scene/ways.mjs, in the axes of the rifle (metres): off = how the hand leaves, near = from where it arrives; open / close = part of the way at which the fingers are open / begin to close, mid = how far the way swings out halfway, rot = part of the way in which the hand turns.
export const path=(C,A,B,k,kr,off,near,turn,mid=[0,0,0])=>{const V=C.V,p=[V(),V()],q=[0,1].map(()=>new C.THREE.Quaternion()),s=V();A.decompose(p[0],q[0],s);B.decompose(p[1],q[1],s);const r=(o)=>V(...o).applyQuaternion(turn),a=p[0],d=p[1],b=a.clone().add(r(off)),c=d.clone().add(r(near)),i=1-k;
  return new C.THREE.Matrix4().compose(a.clone().multiplyScalar(i*i*i).addScaledVector(b,3*i*i*k).addScaledVector(c,3*i*k*k).addScaledVector(d,k*k*k).addScaledVector(r(mid),16*k*k*i*i),q[0].slerp(q[1],kr),V(1,1,1))};
export const ease=(C,u,rot=[.12,.88])=>[C.E.mj(u),C.E.mj(C.clamp((u-rot[0])/(rot[1]-rot[0])))];
export const WAYS={
  'R41.35':{f:[36.2,41.5],off:[0.081,0.029,0.065],near:[-0.025,-0.124,0.141],open:0.262,close:0.576},
  'L43.2':{f:[36.2,43.25],off:[0.025,-0.066,0.188],near:[-0.102,-0.227,-0.009],open:0.263,close:0.464,mid:[-0.101,0.071,-0.047],rot:[0.215,0.998]},
  'L44.3':{f:[43.25,44.35],off:[-0.073,-0.242,-0.08],near:[-0.115,0.089,-0.1],open:0.499,close:0.496},
  'L46.5':{f:[44.35,47.1],off:[-0.005,-0.01,-0.032],near:[0.003,-0.012,0.003],open:0.281,close:0.656,lead:0.05},
  'L47.6':{f:[47.1,47.7],off:[-0.02,-0.083,0.089],near:[-0.052,-0.261,-0.05],open:0.188,close:0.451},
  'L49.7':{f:[47.7,49.85],off:[-0.19,-0.309,0.045],near:[-0.023,-0.079,0.075],open:0.533,close:0.609,mid:[-0.005,0.014,0.003],rot:[0.19,0.795],lead:0.15},
  'R51.6':{f:[41.5,51.65],off:[0.037,-0.181,0.261],near:[0.041,0.215,-0.21],open:0.491,close:0.802,mid:[0.166,0.009,-0.022],rot:[0.483,1.003],lead:0.45},
  'L64.6':{f:[63,64.65],off:[-0.042,0.128,0.111],near:[-0.162,0.126,0.027],open:0.328,close:0.654,lead:0.2},
  'L66.6':{f:[64.65,66.8],off:[0.007,-0.012,-0.041],near:[-0.063,-0.229,-0.211],open:0.168,close:0.474},
  'R67.2':{f:[51.65,67.1],off:[-0.044,0.171,-0.057],near:[0.086,-0.163,0.281],open:0.199,close:0.648,mid:[0.109,0.121,-0.095],rot:[0.056,0.579],lead:0.25},
  'L69.5':{f:[66.8,69.6],off:[-0.288,-0.287,-0.001],near:[-0.114,0.087,0.044],open:0.533,close:0.74,mid:[0.001,0.048,0.136],rot:[0.003,0.616],lead:0.2},
  'L76.3':{f:[72.7,76.4],off:[0.015,0.022,0.013],near:[-0.152,-0.167,-0.067],open:0.35,close:0.636},
  'R81':{f:[67.1,80.9],off:[0.059,-0.154,0.219],near:[0.148,-0.084,0.114],open:0.314,close:0.54,lead:0.2},
  'R82.55':{f:[80.9,82.4],off:[0.163,0.042,0.145],near:[0.019,0.067,0.109],open:0.493,close:0.511},
  'R90':{f:[82.4,90.1],off:[0.155,0.051,0.086],near:[-0.015,-0.132,0.135],open:0.266,close:0.584},
  'R92.4':{f:[90.1,92.45],off:[0.003,-0.076,0.078],near:[0.047,0.003,0.056],open:0.336,close:0.632,lead:0.2},
  'R94.6':{f:[92.45,94.4],off:[0.022,0.016,0.03],near:[0.012,0.033,0.028],open:0.387,close:0.571},
  'R99.4':{f:[98.85,99.7],off:[-0.021,-0.01,0.016],near:[0.234,0.094,-0.031],open:0.366,close:0.774,lead:0.05},
  'R100.4':{f:[99.7,100.45],off:[0.19,0.103,-0.033],near:[0.001,-0.013,0.014],open:0.276,close:0.739},
  'R103.8':{f:[100.45,103.9],off:[0.095,0.012,0.03],near:[-0.013,-0.052,0.08],open:0.429,close:0.696,lead:0.2}
};
export default C=>{const{S}=C;if(C.free4){const f=C.free||(()=>1),g=C.free4;C.free=(s,t)=>Math.min(f(s,t),g(s,t))} /* anim4, 42.6 to 63 s: shot 5 gives the elbows themselves */C.WAYS=WAYS;C.wayOf=(side,t)=>{const K=[...S.defs[side].keys].sort((a,b)=>a.t-b.t),i=K.findIndex(k=>k.t===t);return i>0?[K[i-1],K[i]]:[null,null]};
  const list=Object.entries(C.waysTest||WAYS).map(([id,w])=>{const side=id[0],[x,y]=C.wayOf(side,+id.slice(1));return{side,x,y,w,a:w.f&&C.fingers[side].find(k=>k.t===w.f[0]),b:w.f&&C.fingers[side].find(k=>k.t===w.f[1])}}).filter(l=>l.x&&(!l.w.f||l.a&&l.b)); /* a way whose hold or finger keys are gone or moved in time is left out */   // look up all keys first, then add
  for(const l of list)if(l.w.f){l.ta=l.a.t;l.tb=l.b.t}
  for(const{side,x,y,w,a,b,ta,tb}of list){const t0=x.t+(x.stay||0),T=y.t-t0;
    S.add(side,[{t:t0,stay:T-1e-4,at:()=>{const[k,kr]=ease(C,C.span(S.t,t0,y.t),w.rot),turn=new C.THREE.Quaternion().setFromRotationMatrix(new C.THREE.Matrix4().extractRotation(S.w('rifle')));return path(C,S.m(x),S.m(y),k,kr,w.off,w.near,turn,w.mid)}}]);
    // fingers: open on the way out, closed when the hand arrives
    if(w.f){const t1=t0+w.open*T,t2=t0+w.close*T;C.fingers[side]=C.fingers[side].filter(k=>k===a||k===b||k.way||k.t<=ta||k.t>=tb);const lead=w.lead||0;if(t0-lead>a.t)a.stay=t0-lead-a.t;/* lead: the fingers let go before the hand moves */C.fingers[side].push({t:t1,stay:Math.max(0,t2-t1),p:w.via||'ready',ease:'soft',way:1});const e=b.t+(b.stay||0);b.t=y.t;b.ease='soft';if(b.stay)b.stay=Math.max(0,e-y.t)}}
};
