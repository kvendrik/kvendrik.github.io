// measures a man over time from his solved bones: sliding feet, knee angles, jumps, reach
import {solve,fk,qrot,qmul,qinv,qax,Plan} from '../../../src/men.js';
const V=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],L=a=>Math.hypot(...a),H=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
export function run(M,plan,t0,t1,ground=()=>0,dt=1/60){
  const S=plan.S,out={cal:false},F=[],k=[14,18];
  for(let t=t0;t<=t1;t+=dt){const o=plan.state(t);solve(M,plan.B,o,S,ground,out);out.P=[];out.Q=[];fk(plan.B,out.q,out.pel,out.P,out.Q);const y=qax(0,1,0,o.yaw),w=p=>{const r=qrot(y,[p[0]*S,p[1]*S,p[2]*S]);return[r[0]+o.x,r[1]+out.y,r[2]+o.z]};
    const kn=k.map(i=>{const a=V(out.P[i+1],out.P[i]),b=V(out.P[i+2],out.P[i+1]);return Math.acos(Math.min(1,(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/L(a)/L(b)))*180/Math.PI});
    F.push({t,type:o.seg.type,clip:o.clip,i:o.seg.i,x:o.x,z:o.z,yaw:o.yaw,kn,err:out.err,J:out.P.map(w),ball:[0,1].map(i=>w(out.P[k[i]+3])),heel:[0,1].map(i=>{const q=qmul(out.Q[k[i]+2],qinv(REST.Q[k[i]+2])),p=out.P[k[i]+2],r=qrot(q,[0,-.0865,-.075]);return w([p[0]+r[0],p[1]+r[1],p[2]+r[2]])}),
      sole:[0,1].map(i=>{const q=qmul(out.Q[k[i]+2],qinv(REST.Q[k[i]+2])),p=out.P[k[i]+2],r=qrot(q,[0,-.0865,.1422]);return w([p[0]+r[0],p[1]+r[1],p[2]+r[2]])}),down:o.foot.map(f=>f.sw!==undefined?!f.sw:null),q:Float64Array.from(o.q)})}
  return F}
let REST;export function rest(M,fkf){const P=[],Q=[],q=new Float64Array(88);M.sk.restQ.forEach((x,i)=>q.set(x,i*4));fkf(M.body,q,qrot([-Math.SQRT1_2,0,0,Math.SQRT1_2],M.sk.restT[0]),P,Q);REST={P,Q};return REST}
export function judge(F,ground=()=>0,scale=1){const r={slide:[],worst:0,where:null,v:0,a:0,av:null,err:0,under:0};
  // a foot stands while its lowest edge (heel or ball) is within 6 mm of the snow; it slides if that edge moves
  for(const s of[0,1]){let st=null;for(const f of F){const h=f.heel[s],b=f.sole[s],gh=h[1]-ground(h[0],h[2]),gb=b[1]-ground(b[0],b[2]);r.under=Math.min(r.under,gh,gb);const on=f.down[s]??(Math.min(gh,gb)<.006);if(on){if(!st)st={h0:null,b0:null,t:f.t,m:0};if(gh<.006){if(st.h0)st.m=Math.max(st.m,H(h,st.h0));else st.h0=h}else st.h0=null;if(gb<.006){if(st.b0)st.m=Math.max(st.m,H(b,st.b0));else st.b0=b}else st.b0=null;st.e=f.t;(st.H||=[]).push(st.m)}else if(st){r.slide.push(st);st=null}}if(st)r.slide.push(st)}
  for(const s of r.slide)if(s.m>r.worst){r.worst=s.m;r.where=[s.t.toFixed(2),s.e.toFixed(2)]}
  const N=['pelvis','spine_01','spine_02','spine_03','neck','head','clavL','upL','elbowL','handL','clavR','upR','elbowR','handR','hipL','kneeL','ankleL','ballL','hipR','kneeR','ankleR','ballR'],dt=F[1].t-F[0].t,top=[];
  for(let i=2;i<F.length;i++){for(let j=0;j<22;j++){const a=F[i-2].J[j],b=F[i-1].J[j],c=F[i].J[j],v=L(V(c,b))/dt,ac=L([c[0]-2*b[0]+a[0],c[1]-2*b[1]+a[1],c[2]-2*b[2]+a[2]])/dt/dt;if(v>r.v){r.v=v;r.vw=[N[j],F[i].t.toFixed(2),F[i].clip]}top.push([ac,N[j],F[i].t,F[i].clip])}r.err=Math.max(r.err,F[i].err)}
  top.sort((a,b)=>b[0]-a[0]);const seen=[];for(const x of top){if(seen.length>=5)break;if(!seen.some(y=>Math.abs(y[2]-x[2])<.3))seen.push(x)}r.jumps=seen.map(x=>`${x[0].toFixed(0)} m/s2 ${x[1]} ${x[2].toFixed(2)} ${x[3]}`);
  r.planted=0;for(const s of r.slide){const v=s.H[Math.max(0,s.H.length-3)]||0;if(v>r.planted){r.planted=v;r.pw=[s.t.toFixed(2),s.e.toFixed(2)]}}r.steps=r.slide.length;r.mean=r.slide.reduce((a,b)=>a+b.m,0)/r.slide.length;delete r.slide;r.knee=[0,1].map(i=>[Math.min(...F.map(f=>f.kn[i])).toFixed(1),Math.max(...F.map(f=>f.kn[i])).toFixed(1)]);return r}
