// Falls that are played, not left to chance: for the first second a man follows a short list of poses made by hand (hips, back, both feet), while his arms and head hang on him and fall by themselves.
// Then the physics of fall.js has him alone. Used by fall.js only.
//
// A list is written for a man whose RIGHT leg gives way first and who goes down to his right; mirror:true turns it round. Everything is measured in the axes of the man at the moment of the hit: x to his left, y up, z forward.
//   free  from .. to: seconds in which the list lets go of his back
//   at    seconds after the hit
//   x y z the hips: way from where they were (x, z), height over the snow as a part of their height at the hit (y: 1 = standing)
//   p r w turn of the hips in degrees: p forward, r over to his right, w round to his left.  bp br bw the belly on the hips, cp cr cw the chest on the belly, in the same way
//   Rx Rz Ry Rp Rw  the right foot: way over the snow (x outward), lift, heel up, turned out; Lx .. the left one.  Rk Lk: where the knee points, 0 forward, + outward
//   face (an option, degrees): so much further he turns while he goes down
//   Rs    1 = the foot hangs on the shin (lying), 0 = Rp Rw say how it stands on the snow
//   Rc Lc the part of the way of his own speed that a foot goes along with (0 = it stays behind until the leg pulls it)
//   Lout  only for a leg that cannot bend: the way in which it slides out, 0 forward, + to his left
// What a pose does not name goes on evenly to the next pose that does.
import * as THREE from 'three/webgpu';
const {Quaternion:Q,Vector3:V}=THREE,DEG=Math.PI/180,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;

export const PLAYS={
  // Garrow at the flag. The shot goes into his chest: a jolt, his hands drop, for a moment he still stands. Then the good knee gives way, he goes down on it, the stiff leg slides out in front of him,
  // his back folds over the hit, and he tips over to the side of the knee and lies there
  fold:{free:[1.12,1.52],poses:[
    {at:.09,x:0,z:-.055,y:.985,p:-3,r:0,bp:12,cp:20,br:2,cr:2,Rk:8,Lk:4},
    {at:.24,x:-.02,z:-.075,y:.955,p:0,r:2,bp:14,cp:21,cw:5},
    {at:.40,x:-.055,z:-.065,y:.87,p:4,r:4,w:-2,bp:17,cp:22,Rp:12,Ry:.01},
    {at:.56,x:-.095,z:-.05,y:.70,p:6,r:5,w:-4,Rp:34,Ry:.04,Rz:-.04},
    {at:.70,x:-.125,z:-.02,y:.525,p:8,r:7,w:-6,bp:20,cp:25,br:6,Rp:58,Ry:.075,Rz:-.17,Lout:14,Lz:.03,Lk:12},
    {at:.82,x:-.15,z:.0,y:.485,p:10,r:14,w:-8,bp:22,cp:27,br:10,cr:6,cw:2,Rp:66,Rz:-.22},
    {at:.97,x:-.21,z:.03,y:.44,p:11,r:33,w:-11,bp:22,cp:26,br:16,cr:10},
    {at:1.13,x:-.30,z:.06,y:.32,p:10,r:60,w:-15,bp:20,cp:23,br:14,cr:9,Rs:0,Rp:70,Rz:-.27,Rx:-.02,Ry:.06},
    {at:1.27,x:-.37,z:.08,y:.21,p:17,r:82,w:-18,bp:15,cp:17,br:6,cr:4,Lout:32,Rp:66,Rz:-.27,Rx:-.10,Ry:.0,Lx:.05,Lz:.06,Ls:0,Lk:24},
    {at:1.50,x:-.39,y:.155,p:52,r:86,bp:4,cp:5,br:2,cr:0,Lout:56,Rs:1,Rx:-.30,Rz:-.20,Lx:.24,Lz:.10,Ls:1},{at:1.70,Lx:.38,Lz:.10,Lout:66,Rx:-.40,Rz:-.15,Rk:30,Rp:58},{at:1.9,Lx:.42,Lz:.10,Lout:68,Rx:-.42,Rz:-.13}]},
  // hit in the head: everything is gone in the same moment. Both knees fold, he drops straight down almost as fast as a stone, his seat hits his heels, and what is left tips over in a heap
  drop:{free:[.62,.95],poses:[
    {at:.05,x:0,z:-.01,y:.985,p:1,r:0,bp:9,cp:13,Rk:8,Lk:4},
    {at:.12,x:-.01,z:-.02,y:.935,p:4,r:3,bp:13,cp:20,Rp:16,Lp:5,Ry:.012,Ly:.0},
    {at:.20,x:-.03,z:-.03,y:.82,p:8,r:7,w:-3,bp:18,cp:26,br:3,Rp:36,Lp:15,Ry:.04,Ly:.01},
    {at:.28,x:-.055,z:-.055,y:.655,p:12,r:11,w:-7,bp:23,cp:31,br:5,Rk:14,Lk:12,Rp:56,Lp:30,Ry:.07,Ly:.035,Rz:-.04},
    {at:.36,x:-.085,z:-.08,y:.44,p:16,r:17,w:-12,bp:28,cp:35,br:7,cr:3,Rk:22,Lk:22,Rp:68,Lp:46,Ry:.08,Ly:.06,Rz:-.10},
    {at:.43,x:-.12,z:-.09,y:.285,p:20,r:29,w:-16,bp:31,cp:36,br:9,cr:5,Rp:70,Lp:54,Ry:.07,Ly:.06,Lz:.03},
    {at:.51,x:-.18,z:-.085,y:.225,p:25,r:50,w:-20,bp:29,cp:33,br:9,cr:6,Rs:0,Ls:0,Rz:-.12,Lz:.07,Lx:.05},
    {at:.60,x:-.25,z:-.075,y:.185,p:32,r:72,w:-23,bp:24,cp:27,br:6,cr:4,Rk:26,Lk:20,Rs:.4,Ls:.3,Ry:.03,Ly:.02,Lz:.12,Lx:.12},
    {at:.74,x:-.30,z:-.07,y:.155,p:46,r:84,w:-25,bp:17,cp:18,br:3,cr:2,Rs:1,Ls:1,Ry:0,Ly:0,Rz:-.10,Rx:-.10,Lz:.16,Lx:.24},
    {at:.95,x:-.32,z:-.07,y:.138,p:60,r:87,bp:9,cp:9,br:0,cr:0,Rz:-.02,Rx:-.18,Lz:.14,Lx:.36,Lout:58},{at:1.2,Lz:.12,Lx:.40,Rx:-.20,Rz:.0,Lout:68}]},
  // the same, but his head goes back: he ends half on his back, one knee fallen outward
  slump:{free:[.66,.98],poses:[
    {at:.05,x:0,z:-.02,y:.985,p:-3,r:0,bp:5,cp:4,Rk:8,Lk:6},
    {at:.12,x:-.01,z:-.045,y:.935,p:-4,r:2,bp:8,cp:8,Rp:14,Lp:5,Ry:.01},
    {at:.20,x:-.025,z:-.08,y:.82,p:-5,r:5,bp:13,cp:14,br:2,Rp:32,Lp:14,Ry:.035,Ly:.01},
    {at:.28,x:-.05,z:-.13,y:.655,p:-6,r:9,w:3,bp:19,cp:20,br:4,Rk:16,Lk:18,Rp:46,Lp:26,Ry:.055,Ly:.025},
    {at:.36,x:-.08,z:-.19,y:.44,p:-8,r:15,w:5,bp:25,cp:25,br:6,Rk:26,Lk:28,Rp:52,Lp:36,Ry:.06,Ly:.04},
    {at:.43,x:-.115,z:-.23,y:.28,p:-11,r:26,w:7,bp:27,cp:26,br:7,cr:4,Rp:52,Lp:40,Lz:.02},
    {at:.52,x:-.17,z:-.255,y:.21,p:-18,r:46,w:9,bp:24,cp:22,br:7,cr:4,Rs:0,Ls:0,Lz:.08},
    {at:.62,x:-.23,z:-.27,y:.178,p:-32,r:68,w:12,bp:17,cp:15,br:4,cr:2,Rk:40,Lk:30,Rs:.4,Ls:.3,Ry:.02,Ly:.02,Lz:.17,Lx:.08},
    {at:.76,x:-.27,z:-.28,y:.15,p:-50,r:80,w:14,bp:9,cp:8,br:1,cr:0,Rs:1,Ls:1,Ry:0,Ly:0,Rz:.08,Rx:-.05,Lz:.25,Lx:.18},
    {at:.98,x:-.28,z:-.28,y:.132,p:-66,r:85,bp:4,cp:3,Rz:.12,Rx:-.12,Lz:.25,Lx:.30,Lout:56},{at:1.2,Lz:.24,Lx:.34,Rx:-.14,Lout:66}]},
  // the shot pushes him back: his heels stay, he sits down hard behind them and lies back
  back:{free:[.84,1.12],poses:[
    {at:.08,x:0,z:-.055,y:.985,p:-5,r:0,bp:10,cp:15,Rk:8,Lk:6},
    {at:.20,x:.01,z:-.15,y:.955,p:-8,r:1,bp:13,cp:19,cw:5},
    {at:.34,x:.01,z:-.27,y:.83,p:-10,r:3,w:4,bp:17,cp:22,Rk:16,Lk:12,Rp:6,Lp:-4},
    {at:.47,x:.0,z:-.39,y:.59,p:-13,r:5,w:7,bp:22,cp:25,br:3,Rk:24,Lk:18,Rs:0,Ls:0},
    {at:.57,x:-.01,z:-.47,y:.34,p:-17,r:8,w:9,bp:26,cp:27,Rz:.02,Lz:.04},
    {at:.64,x:-.02,z:-.51,y:.195,p:-22,r:10,w:10,bp:27,cp:27,br:5,cr:3,Rs:.5,Ls:.5,Rz:.05,Lz:.10,Rk:38,Lk:28},
    {at:.80,x:-.04,z:-.55,y:.150,p:-46,r:17,w:13,bp:21,cp:22,br:5,cr:3,Rs:1,Ls:1,Rz:.13,Lz:.22,Rx:.03,Lx:.04},
    {at:.97,x:-.05,z:-.57,y:.132,p:-72,r:22,w:15,bp:11,cp:13,br:3,cr:2,Rz:.18,Lz:.27,Rk:52,Lk:36},
    {at:1.14,x:-.05,z:-.58,y:.126,p:-84,r:24,bp:4,cp:5,br:1,cr:0,Rz:.20,Lz:.29,Rx:.08,Lx:.07},{at:1.4,Rz:.22,Lz:.29,Rx:.10,Lx:.08}]},
  // beside a low wall, as in ref/hit.jpg: the shot throws him sideways against it, his hand catches the top, his feet slide away from under him; for a moment he hangs there, then he goes down along the wall
  reel:{hand:{on:[.05,.30],off:[.88,1.08]},head:[-6,-8,-20,.62],free:[1.18,1.45],poses:[
    {at:.06,x:-.07,z:.0,y:.99,p:-1,r:6,bp:6,cp:7,br:5,cr:4,Rk:4,Lk:8},
    {at:.16,x:-.21,z:.01,y:.965,p:1,r:14,w:-4,bp:8,cp:8,br:8,cr:7,Rx:-.02,Lx:.0},
    {at:.29,x:-.36,z:.02,y:.90,p:3,r:22,w:-8,bp:10,cp:9,br:9,cr:8,Rx:-.13,Lx:.05,Lp:12,Rout:-20},
    {at:.43,x:-.44,z:.02,y:.81,p:5,r:28,w:-10,bp:12,cp:11,br:9,cr:8,Rx:-.26,Lx:.16,Lp:16,Lk:18,Rout:-34},
    {at:.60,x:-.47,z:.02,y:.735,p:7,r:30,w:-10,bp:15,cp:14,br:8,cr:7,Rx:-.33,Lx:.20,Rp:20,Lp:22,Lk:24,Rout:-40},
    {at:.76,x:-.47,z:.03,y:.61,p:10,r:28,w:-6,bp:20,cp:20,br:6,cr:5,Rx:-.36,Lx:.18,Rp:34,Lp:38,Ly:.03,Lz:-.05,Rk:10},
    {at:.92,x:-.45,z:.05,y:.41,p:17,r:22,w:2,bp:26,cp:26,br:4,cr:2,Rx:-.34,Lx:.12,Rp:48,Lp:54,Ly:.05,Lz:-.14,Lk:20,Rs:0,Ls:0},
    {at:1.05,x:-.42,z:.08,y:.29,p:30,r:12,w:12,bp:27,cp:27,br:2,cr:0,Rp:56,Lp:64,Ry:.02,Ly:.04,Lz:-.20},
    {at:1.22,x:-.36,z:.13,y:.205,p:52,r:-4,w:22,bp:20,cp:19,Rs:.5,Ls:.5,Rz:-.14,Lz:-.22,Ry:.0,Ly:.0,Rout:-90},
    {at:1.42,x:-.33,z:.17,y:.155,p:72,r:-12,w:28,bp:9,cp:8,Rs:1,Ls:1,Rz:-.42,Lz:-.30,Rx:-.30,Lx:.27,Lk:40,Rout:-112},
    {at:1.70,x:-.32,z:.18,y:.140,p:80,r:-14,w:30,bp:3,cp:2,Rz:-.55,Lz:-.32,Lx:.33,Lk:50,Rout:-122}]},
  // hit while he runs: the legs stay behind, his own speed carries him on, he goes down on his knees and his chest and slides
  trip:{free:[.58,.84],poses:[
    {at:.06,y:.975,p:9,r:1,bp:13,cp:16,Rk:4,Lk:4},
    {at:.16,x:-.01,y:.885,p:17,r:3,bp:18,cp:22,Rp:40,Lp:30,Ry:.02,Ly:.01},
    {at:.26,x:-.03,y:.725,p:28,r:6,w:-4,bp:21,cp:24,Rp:58,Lp:50,Ry:.05,Ly:.04,Rc:0,Lc:0},
    {at:.36,x:-.05,y:.53,p:42,r:10,w:-8,bp:21,cp:22,br:3,Rp:70,Lp:62,Ry:.06,Ly:.05,Rk:10,Lk:8},
    {at:.46,x:-.07,y:.36,p:57,r:15,w:-12,bp:17,cp:17,br:4,cr:2,Rs:0,Ls:0,Rc:.05,Lc:0},
    {at:.56,x:-.09,y:.235,p:70,r:19,w:-15,bp:11,cp:11,Rk:30,Lk:12,Rs:.5,Ls:.5,Ry:.03,Ly:.02,Rc:.13},
    {at:.68,x:-.10,y:.165,p:80,r:21,w:-18,bp:5,cp:5,br:2,cr:0,Rs:1,Ls:1,Ry:0,Ly:0,Rk:52,Lk:16,Rc:.24,Rx:.08,Lc:.03},
    {at:.88,x:-.11,y:.138,p:85,r:22,w:-20,bp:1,cp:1,br:0,Rk:62,Lk:20,Rc:.30,Rx:.13,Lx:.03},{at:1.2,Rc:.32,Rx:.15,Lx:.05}]},
};

// one value over the seconds: runs through all its keys without shooting past any of them
function track(k){const n=k.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((k[i+1][1]-k[i][1])/(k[i+1][0]-k[i][0]));for(let i=0;i<n;i++){const a=d[i-1],b=d[i];m.push(i===0?k.v0??0:i===n-1?(k.end??a):a*b<=0?0:2*a*b/(a+b))}
  return t=>{if(n===1||t<=0)return k[0][1];if(t>=k[n-1][0])return k[n-1][1]+m[n-1]*Math.min(t-k[n-1][0],.1);let i=0;while(t>k[i+1][0])i++;const h=k[i+1][0]-k[i][0],u=(t-k[i][0])/h,u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*k[i][1]+(u3-2*u2+u)*h*m[i]+(3*u2-2*u3)*k[i+1][1]+(u3-u2)*h*m[i+1]}}
const eul=(p,w,r)=>new Q().setFromEuler(new THREE.Euler(p*DEG,w*DEG,r*DEG,'YXZ')),angles=q=>{const e=new THREE.Euler().setFromQuaternion(q,'YXZ');return[e.x/DEG,e.y/DEG,e.z/DEG]};

// m: the falling man of fall.js; now: place and turn of his 16 pieces at the hit; list: a name of PLAYS or a list; o: mirror, quick (1 = as written), stiff 'L'|'R'
export function play(m,now,list,{mirror=false,quick=1,stiff=null,face=0,R=null,vary=0,v0=null,slide=.42,wide=1,rest=null}={}){const L=typeof list==='string'?PLAYS[list]:list,sg=mirror?-1:1,yaw=Math.atan2(m.fwd.x,m.fwd.z),F0=new Q().setFromAxisAngle(new V(0,1,0),yaw),Fi=F0.clone().invert(),S=now.pelvis.s,P0=now.pelvis.p.clone(),ground=(x,z)=>m.pad.f(x,z);
  const local=q=>Fi.clone().multiply(q),at={};for(const n in now)at[n]=now[n];const g0=ground(P0.x,P0.z),H0=P0.y-g0;
  const rel=(a,b)=>at[a].q.clone().invert().multiply(at[b].q),anchor=(a,b)=>at[b].p.clone().sub(at[a].p).applyQuaternion(at[a].q.clone().invert());
  // how he stands at the hit: the first pose of every list
  const pel=angles(local(at.pelvis.q)),bel=angles(rel('pelvis','belly')),che=angles(rel('belly','chest')),Z={x:0,y:1,z:0,p:pel[0],w:pel[1]*sg,r:pel[2]*sg,bp:bel[0],bw:bel[1]*sg,br:bel[2]*sg,cp:che[0],cw:che[1]*sg,cr:che[2]*sg};
  const side=mirror?{R:'L',L:'R'}:{R:'R',L:'L'},leg={};for(const s of 'RL'){const k=side[s],f=at['foot'+k],c=at['calf'+k],h=at['thigh'+k],l1=c.p.distanceTo(h.p),l2=f.p.distanceTo(c.p),e=local(f.q),a=angles(e),out=s==='L'?1:-1;const kneeW=local(h.q),kd=new V(0,0,1).applyQuaternion(kneeW);leg[s]={k,l1,l2,foot:f.p.clone(),lift:f.p.y-ground(f.p.x,f.p.z),hip:anchor('pelvis','thigh'+k),ta:anchor('thigh'+k,'calf'+k).normalize(),ca:anchor('calf'+k,'foot'+k).normalize(),out};
    const s0=side[s];Object.assign(Z,{[s+'x']:0,[s+'z']:0,[s+'y']:0,[s+'p']:a[0],[s+'w']:a[1]*sg,[s+'r']:a[2]*sg,[s+'k']:Math.atan2(kd.x*sg*out,Math.max(.2,kd.z))/DEG,[s+'s']:0,[s+'c']:0,[s+'out']:Math.atan2((f.p.clone().sub(h.p).applyQuaternion(Fi)).x*sg*out,.35)/DEG})}
  /* a foot that was in the air comes down first */const low=Math.min(leg.R.lift,leg.L.lift,.105*S);for(const s of 'RL'){const l=leg[s],a=l.lift;l.lift=t=>mix(a,low,ease(t/.30))}
  const loose=/^(x|z|w|bp|cp|br|[RL][xzk]|Lout)$/,T={},keys=new Set(L.poses.flatMap(p=>Object.keys(p)));keys.delete('at');for(const k in Z){const a=[[0,Z[k]]],e=vary&&loose.test(k)?1+(R()-.5)*2*vary:1;if(keys.has(k))for(const p of L.poses)if(p[k]!=null)a.push([p.at/quick,p[k]*e*(k==='x'?wide:1)]);T[k]=track(a)}
  const last=L.poses[L.poses.length-1].at/quick,free={trunk:L.free.map(a=>a/quick),legs:[last,last+.35]}; // the legs are led until he lies, his back is free earlier
  for(const s of 'RL'){const l=leg[s],o=l.foot.clone().sub(P0).setY(0);l.to=new V(.11*l.out*sg*S,0,0).applyQuaternion(F0).sub(o);if(l.to.length()<.10)l.to.set(0,0,0);else l.to.setLength(l.to.length()-.10)}
  const v1=new V,v2=new V,v3=new V,q1=new Q,q2=new Q,mt=new THREE.Matrix4;
  // the 9 guided pieces at second t
  const pose=(t,body,k=1)=>{const F=F0.clone().multiply(new Q().setFromAxisAngle(new V(0,1,0),face*sg*DEG*ease((t-.25)/.80))),o={},w=(p,y,r)=>eul(p,y*sg,r*sg),X=T.x(t)*sg,z=T.z(t);const go=v0?slide*(1-Math.exp(-t/slide)):0,pp=new V(X,0,z).multiplyScalar(S).applyQuaternion(F).add(P0);if(v0)pp.addScaledVector(v0,go);pp.y=mix(g0,ground(pp.x,pp.z),1)+H0*T.y(t);const pq=F.clone().multiply(w(T.p(t),T.w(t),T.r(t)));if(k<1){/* the hips are already free: the legs follow where they really are */pp.lerp(body.translation(),1-k);pq.slerp(q1.copy(body.rotation()),1-k)}o.pelvis={p:pp,q:pq};
    const bq=pq.clone().multiply(w(T.bp(t),T.bw(t),T.br(t)));o.belly={p:anchor('pelvis','belly').applyQuaternion(pq).add(pp),q:bq};const cq=bq.clone().multiply(w(T.cp(t),T.cw(t),T.cr(t)));o.chest={p:anchor('belly','chest').applyQuaternion(bq).add(o.belly.p),q:cq};
    for(const s of 'RL'){const l=leg[s],H=l.hip.clone().applyQuaternion(pq).add(pp),A=l.foot.clone().add(v1.set(T[s+'x'](t)*sg*l.out*(1),0,T[s+'z'](t)).multiplyScalar(S).applyQuaternion(F));if(!keys.has('Rc')){/* he was walking: his feet come together under him while he goes down, and slide along */const e=ease((t-.45)/.65);A.addScaledVector(l.to,e);if(v0)A.addScaledVector(v0,go*ease((t-.30)/.6))}else if(v0)A.addScaledVector(v0,go*T[s+'c'](t));const turn=T.w(t)*.5;let fq=F.clone().multiply(w(T[s+'p'](t),T[s+'w'](t),T[s+'r'](t)));
      const st=stiff===l.k,reach=(l.l1+l.l2)*(st?.9995:.997);A.y=ground(A.x,A.z)+l.lift(t)+T[s+'y'](t)*S;
      if(st||A.distanceTo(H)>reach){/* a leg that is stretched: the foot slides over the snow, as far from the hip as the leg is long */const d=v2.copy(A).sub(H),y=Math.min(H.y-A.y,reach*.9995);const flat=Math.sqrt(Math.max(0,reach*reach-y*y));let h=v3.set(d.x,0,d.z);if(st){const a=T[s+'out'](t)*DEG*l.out*sg,dir=v1.set(Math.sin(a),0,Math.cos(a)).applyQuaternion(F),k=ease((flat-.12)/.25);if(h.lengthSq()<1e-6)h.copy(dir);h.normalize().lerp(dir,k)}if(h.lengthSq()<1e-6)h.set(0,0,1).applyQuaternion(F);h.normalize().multiplyScalar(flat);A.set(H.x+h.x,H.y-y,H.z+h.z);if(st){A.y=ground(A.x,A.z)+l.lift(t)+T[s+'y'](t)*S}}
      // knee: two lengths and the way it points
      const D=v2.copy(A).sub(H),dl=Math.min(D.length(),reach),dn=D.normalize().clone(),ka=T[s+'k'](t)*DEG*l.out*sg,pole=new V(Math.sin(ka),0,Math.cos(ka)).applyQuaternion(F.clone().multiply(q1.setFromAxisAngle(v1.set(0,1,0),T.w(t)*DEG*sg*.6)));pole.addScaledVector(dn,-pole.dot(dn));if(pole.lengthSq()<1e-4)pole.set(0,1,0).addScaledVector(dn,-dn.y);pole.normalize();
      const a=(l.l1*l.l1-l.l2*l.l2+dl*dl)/(2*dl),h=Math.sqrt(Math.max(0,l.l1*l.l1-a*a)),K=H.clone().addScaledVector(dn,a).addScaledVector(pole,h);
      const ax=new V().crossVectors(dn,pole).negate().normalize();const turnTo=(from,dir)=>{/* the piece whose own direction `from` (about straight down) shall point along dir, with its left axis along ax */const y=dir.clone().negate(),zz=new V().crossVectors(ax,y).normalize(),x=new V().crossVectors(y,zz);mt.makeBasis(x,y,zz);return new Q().setFromRotationMatrix(mt).multiply(q2.setFromUnitVectors(from,v1.set(0,-1,0)))};
      const tq=turnTo(l.ta,K.clone().sub(H).normalize()),cq2=turnTo(l.ca,A.clone().sub(K).normalize());o['thigh'+l.k]={p:H,q:tq};o['calf'+l.k]={p:K,q:cq2};
      const hang=st?1:T[s+'s'](t);if(hang>0){/* the foot of the stiff leg, and later the other one, hangs on the shin a little stretched */const f2=cq2.clone().multiply(q2.identity().slerp(at['calf'+l.k].q.clone().invert().multiply(at['foot'+l.k].q),st?1:.4)).multiply(q1.setFromAxisAngle(v1.set(1,0,0),(st?18*ease(t/.6):34)*DEG));fq.slerp(f2,ease(hang))}
      o['foot'+l.k]={p:A,q:fq}}return o};
  const start=pose(0),off={};for(const n in start)off[n]=at[n].q.clone().premultiply(start[n].q.clone().invert()); // what the list cannot say (twist of a thigh, turn of a foot) fades away in the first quarter of a second
  const weight=(n,t)=>{const f=/thigh|calf|foot/.test(n)?free.legs:free.trunk;return 1-ease((t-f[0])/Math.max(.01,f[1]-f[0]))};
  // a hand that catches hold of something: shoulder, elbow and hand towards the place `rest`, the elbow outward and back
  const H=L.hand&&rest?(()=>{const k=side.R,l1=at['fore'+k].p.distanceTo(at['arm'+k].p),l2=at['hand'+k].p.distanceTo(at['fore'+k].p);return{k,l1,l2,on:L.hand.on.map(a=>a/quick),off:L.hand.off.map(a=>a/quick),ua:anchor('arm'+k,'fore'+k).normalize(),fa:anchor('fore'+k,'hand'+k).normalize(),sh:anchor('chest','arm'+k)}})():null;
  const reach=(t,out)=>{if(!H)return;const c=ease((t-H.on[0])/(H.on[1]-H.on[0]))*(1-ease((t-H.off[0])/(H.off[1]-H.off[0])));if(c<=.01)return;const cb=m.parts.chest.body,cq=new Q().copy(cb.rotation()),S0=H.sh.clone().applyQuaternion(cq).add(cb.translation()),A=new V().copy(rest),d=A.clone().sub(S0),dl=clamp(d.length(),.12,(H.l1+H.l2)*.985),dn=d.normalize();const pole=new V(k_(H.k)*.7,.25,-.75).applyQuaternion(cq);pole.addScaledVector(dn,-pole.dot(dn)).normalize();const a=(H.l1*H.l1-H.l2*H.l2+dl*dl)/(2*dl),h=Math.sqrt(Math.max(0,H.l1*H.l1-a*a)),K=S0.clone().addScaledVector(dn,a).addScaledVector(pole,h),E=S0.clone().addScaledVector(dn,dl);
    // the turn that brings the arm from where it is now to there, by the shortest way
    const go=(n,from,dir)=>{const q=new Q().copy(m.parts[n].body.rotation()),now=from.clone().applyQuaternion(q);return new Q().setFromUnitVectors(now,dir).multiply(q)};out['arm'+H.k]={p:S0,q:go('arm'+H.k,H.ua,K.clone().sub(S0).normalize()),w:c};out['fore'+H.k]={p:K,q:go('fore'+H.k,H.fa,E.clone().sub(K).normalize()),w:c}};
  const k_=k=>k==='L'?1:-1;
  const dv=new V,w0=new V,qd=new Q,qc=new Q;
  return{head:L.head,hold:H,name:typeof list==='string'?list:'own',mirror,until:Math.max(free.legs[1],free.trunk[1]),free,last,pose,weight,
    // leads the pieces for one step of dt seconds
    lead(t,dt){if(t>=this.until)return false;const o=pose(t+dt,m.parts.pelvis.body,weight('pelvis',t)),e=1-ease((t+dt)/.26);reach(t,o);for(const n in o){const w=o[n].w??weight(n,t);if(w<=0)continue;const b=m.parts[n].body,tr=b.translation(),r=b.rotation(),q=o[n].q;if(e>0&&off[n]){qd.identity().slerp(off[n],e);q.multiply(qd)}
        qc.set(r.x,r.y,r.z,r.w).invert().premultiply(q);if(qc.w<0)qc.set(-qc.x,-qc.y,-qc.z,-qc.w);w0.set(qc.x,qc.y,qc.z).multiplyScalar(2/dt);if(w0.length()>26)w0.setLength(26);dv.copy(o[n].p).sub(tr).divideScalar(dt);if(dv.length()>7)dv.setLength(7);
        const c=b.worldCom(),rx=c.x-tr.x,ry=c.y-tr.y,rz=c.z-tr.z;dv.x+=w0.y*rz-w0.z*ry;dv.y+=w0.z*rx-w0.x*rz;dv.z+=w0.x*ry-w0.y*rx;const v=b.linvel(),a=b.angvel();b.setLinvel({x:mix(v.x,dv.x,w),y:mix(v.y,dv.y,w),z:mix(v.z,dv.z,w)},true);b.setAngvel({x:mix(a.x,w0.x,w),y:mix(a.y,w0.y,w),z:mix(a.z,w0.z,w)},true)}return true}}}
