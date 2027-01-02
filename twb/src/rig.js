// His two arms. Finger angles, helper bones and the arm reach are worked out here on every frame, with the same rules as out/hands/build/rig.py.
// Bone axes: y along the bone, z towards the back of the hand, x = the axis the fingers bend about. "Hand space" is the space of the right hand; the left hand is its mirror picture.
import * as THREE from 'three/webgpu';
const D=Math.PI/180,X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1),Q=()=>new THREE.Quaternion(),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const rx=d=>Q().setFromAxisAngle(X,d*D),ry=d=>Q().setFromAxisAngle(Y,d*D),rz=d=>Q().setFromAxisAngle(Z,d*D);
const F=['index','middle','ring','pinky'];
export const frame=(o,y,z)=>{const a=y.clone().normalize(),x=a.clone().cross(z).normalize(),c=x.clone().cross(a);return new THREE.Matrix4().makeBasis(x,a,c).setPosition(o)};
export const mixPose=(a,b,k)=>{const o={};for(const n of new Set([...Object.keys(a),...Object.keys(b)])){const p=a[n]||b[n],q=b[n]||a[n];o[n]=p.map((v,i)=>v+(q[i]-v)*k)}return o};
export class Arm{
  constructor(root,side,J){
    this.J=J;this.side=side;this.m=side==='L'?-1:1;this.b={};this.rest={};const all={};root.traverse(o=>all[o.name]??=o);
    for(const n of J.bones){const o=all[(n+'.'+side).replace(/\./g,'')];if(!o)throw Error('no bone '+n+'.'+side);this.b[n]=o;this.rest[n]={p:o.position.clone(),q:o.quaternion.clone()}}
    this.children=J.bones.map((n,i)=>[n,J.parent[i]<0?null:J.bones[J.parent[i]]]);this.poses=J.poses;this.S=V(.2*this.m,.57,.05);this.info={};
  }
  // finger angles (degrees, see RIG.md) -> turn of every bone
  turns(p){const T={},m=this.m,r=this.J.rest;
    for(const f of F)if(p[f]){const[a,s,b,c]=p[f];T[f+1]=rz(-s*m).multiply(rx(-(a-r[f+1])));T[f+2]=rx(-(b-r[f+2]));T[f+3]=rx(-(c-r[f+3]))}
    if(p.thumb){const[f,ab,tw,a,b]=p.thumb;T.thumb1=rz(-ab*m).multiply(ry(tw*m)).multiply(rx(-f));T.thumb2=rx(-a);T.thumb3=rx(-b)}
    if(p.cup){T['palm.ring']=rx(-p.cup[0]);T['palm.pinky']=rz(p.cup[1]*.25*m).multiply(rx(-p.cup[1]))}
    return T}
  helper(n,q){const w=Math.min(1,Math.abs(q.w)),s=q.w<0?-1:1,a=2*Math.acos(w),h=Q().slerp(Q().set(q.x*s,q.y*s,q.z*s,q.w*s),.5),k=Math.sin(Math.min(a,Math.PI)/2)/Math.sin(Math.PI/4);
    // only closing pushes the knuckle out and draws the crease in
    const bend=-2*(q.y*q.z+q.w*q.x);return{h,off:bend>0?V(0,0,(this.J.push[n]||0)*k*k).applyQuaternion(h):V()}}
  put(n,q){const b=this.b[n],r=this.rest[n];b.quaternion.copy(r.q).multiply(q)}
  apply(T){for(const n of this.J.bones){const g=this.J.help[n];if(g){const q=T[g];if(!q)continue;const{h,off}=this.helper(n,q);this.put(n,h);this.b[n].position.copy(this.rest[n].p).add(off.applyQuaternion(this.rest[n].q))}else if(T[n])this.put(n,T[n])}}
  // matrices of the finger bones seen from the hand bone, for a pose (used to find where a thing sits between the fingers)
  fk(p){const T=this.turns(p),W={hand:new THREE.Matrix4()};for(const[n,q]of this.children){if(!W[q]||n==='hand')continue;const r=this.rest[n],t=T[n]||Q();W[n]=W[q].clone().multiply(new THREE.Matrix4().compose(r.p,r.q.clone().multiply(t),V(1,1,1)))}return W}
  // point and direction of hand space -> this hand's own bone space
  pt(a){const w=this.J.wrist;return V((a[0]-w[0])*this.m,a[1]-w[1],a[2]-w[2])}
  dir(a){return V(a[0]*this.m,a[1],a[2])}
  box(M){const c=i=>this.dir([M[0][i],M[1][i],M[2][i]]);const x=c(0),y=c(1),z=c(2);if(this.m<0)x.negate();return{x,y,z,o:this.pt([M[0][3],M[1][3],M[2][3]])}}
  // reach: hand bone matrix H in the world, shoulder S, the elbow wants to point to `pole` (a direction). The elbow turns by itself to spare the wrist.
  // how unnatural this place is for the arm: 0 = easy, above 3 = nobody does this
  cost(H,S,pole){const old={...this.info};const c=this.solve(H,S,pole).b.cost+(Math.max(0,this.info.over-.02)*9)**2;this.info=old;return c}
  solve(H,S,pole,free=1){
    const{up,fore}=this.J,W=V().setFromMatrixPosition(H),hq=Q().setFromRotationMatrix(H);S=S.clone();let d=W.clone().sub(S),L=d.length();const max=(up+fore)*.995;this.info.over=Math.max(0,L-max);
    if(L>max){S.addScaledVector(d,(L-max)/L);d=W.clone().sub(S);L=max}const min=Math.abs(up-fore)+.03;L=Math.max(L,min);
    const n=d.normalize(),p0=pole.clone().addScaledVector(n,-pole.dot(n)).normalize(),ca=(up*up+L*L-fore*fore)/(2*up*L),sa=Math.sqrt(Math.max(0,1-ca*ca));
    const at=s=>{const p=p0.clone().applyAxisAngle(n,s),E=S.clone().addScaledVector(n,up*ca).addScaledVector(p,up*sa),u=E.clone().sub(S).normalize(),f=W.clone().sub(E).normalize(),z=p.clone().cross(n).multiplyScalar(this.m);
      const U=Q().setFromRotationMatrix(frame(V(),u,z)),G=Q().setFromRotationMatrix(frame(V(),f,z)),R=G.clone().invert().multiply(hq),l=Math.hypot(R.y,R.w)||1,tw=Q().set(0,R.y/l,0,R.w/l);if(tw.w<0)tw.set(0,-tw.y,0,-tw.w);const sw=tw.clone().invert().multiply(R);if(sw.w<0)sw.set(-sw.x,-sw.y,-sw.z,-sw.w);
      const roll=2*Math.atan2(tw.y,tw.w)/D*this.m,flex=-2*Math.asin(THREE.MathUtils.clamp(sw.x,-1,1))/D,dev=-2*Math.asin(THREE.MathUtils.clamp(sw.z,-1,1))/D*this.m;
      const over=(v,a,b)=>Math.max(0,v-b,a-v);return{U,G,tw,sw,E,roll,flex,dev,cost:(roll/80)**2+(flex/50)**2+(dev/24)**2+(s/(50*D*free))**2+(over(roll,-88,88)/20)**2+(over(flex,-62,66)/12)**2+(over(dev,-18,32)/8)**2}};
    let b=null,bs=0;for(let i=-12;i<=12;i++){const s=i*7.5*D*free,c=at(s);if(!b||c.cost<b.cost){b=c;bs=s}}
    let h=3.75*D*free;for(let i=0;i<9;i++){for(const s of [bs-h,bs+h]){const c=at(s);if(c.cost<b.cost){b=c;bs=s}}h*=.55}
    return{b,S}}
  reach(H,S0,pole,free=1){const{b,S}=this.solve(H,S0,pole,free);
    const T={},R=this.rest,fl=b.U.clone().invert().multiply(b.G);this.b.upper.position.copy(S);this.b.upper.quaternion.copy(b.U);T.forearm=R.forearm.q.clone().invert().multiply(fl);T.twist=R.twist.q.clone().invert().multiply(b.tw).multiply(R.twist.q);T.hand=R.hand.q.clone().invert().multiply(b.sw);
    Object.assign(this.info,{roll:b.roll,flex:b.flex,dev:b.dev,elbow:b.E.toArray(),cost:b.cost});return T}
  pose(H,S,pole,fingers,free){const T={...this.turns(fingers),...this.reach(H,S,pole,free)};this.apply(T)}
}
