// Who comes out of the next cable car, when, on which way, where he stands in the end, and how all of them move. Only numbers in here: no scene, no page (out/families/build/crowd.mjs runs it in node).
// Places are written in the frame of the car: u = metres to the right of its middle, y = up from the underside of its floor, d = metres out of its door (the door lies at d 1.6).
import {solve,fk,qmul,qinv,qrot,qax,newPose,sample,Plan} from './men.js';
import {COUNT,FIRST,LONG} from './count.js';
const {sin:S,cos:C,PI,hypot,atan2,sqrt,min,max,abs}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x)),soft=k=>{k=clamp(k);return k*k*(3-2*k)},span=(t,a,b)=>clamp((t-a)/(b-a)),lerp=(a,b,k)=>a+(b-a)*k,wrap=a=>a-2*PI*Math.round(a/(2*PI));
const wob=(t,s,f=1)=>S(t*f*1.7+s*12.9)*.5+S(t*f*2.9+s*4.7+1.3)*.3+S(t*f*5.3+s*7.1+.4)*.2,rnd=seed=>{let a=(seed*2654435761)>>>0||1;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},mix=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];

// a box in the snow at the right end of the planks: the second way down
export const CRATE={u0:1.50,u1:1.96,d0:2.02,d1:2.92,y:-.35};
export const YAW=4*PI/180,FLOOR=.12,SILL=1.62;
export function frameOf(P){const n=P.points.nextcar,o=[n.x,n.y-1.34,n.z],c=C(YAW),s=S(YAW);return{o,yaw:YAW,W:(u,d)=>[o[0]+c*u+s*d,o[2]-s*u+c*d],loc:(x,z)=>{const a=x-o[0],b=z-o[2];return[a*c-b*s,a*s+b*c]}}}

// ---- the 31, in the order in which they are counted. k figure, s size, c colours (coat, legs, shoes, hat, scarf, blanket), l r what he carries, at = his place in the end [u,d], lane = where he passes the door, way = points between
// q: the unit in the queue. Units with an even number wait on the left of the door, the others on the right; a child belongs to the unit of its grown-up. lead/child: who leads whom by the hand (numbers in this list)
// hug: with whom; wave: lifts a hand in the end (seconds after the word)
export const WHO=[
  {k:'p1',s:1.00,c:['brown','dark','dark','grey','wine'],q:0,at:[1.62,4.02],hug:1,wave:.9},
  {k:'p2',s:.945,c:['slate','dark','brown','red','wool'],r:'loadCase',q:1,at:[2.06,4.02],right:1},
  {k:'p3',s:.735,c:['brown','slate','dark','slate','ochre'],q:2,at:[1.86,4.42],wave:.55},
  {k:'p8',s:.95,c:['wine','dark','dark','cream','cream'],q:3,at:[4.42,4.24],right:1,lead:4},{k:'p5',s:.66,c:['blue','brown','brown','rose','cream'],q:3,at:[4.05,3.86],right:1,child:3,wave:1.7},
  {k:'p7',s:.99,c:['grey','dark','brown','brown','slate'],l:'loadSack',q:4,right:1,at:[5.54,3.98]},{k:'p4',s:.90,c:['dark','plum','dark','plum','grey','rust'],q:5,at:[5.12,3.95],right:1,hug:5},
  {k:'p6',s:1.01,c:['navy','brown','brown','rust','grey'],l:'loadBag',q:6,at:[3.52,5.12],hug:8,wave:1.4},{k:'p2',s:.93,c:['camel','dark','dark','ochre','teal'],q:7,at:[3.95,5.12],right:1,lead:9},{k:'p3',s:.60,c:['red','navy','brown','cream','navy'],q:7,at:[3.22,5.42],right:1,child:8,wave:1.1},
  {k:'p1',s:.98,c:['dark','grey','dark','brown','ochre'],l:'loadCase',q:8,at:[4.90,5.20]},{k:'p8',s:.96,c:['pine','dark','brown','wine','wool'],l:'loadBag',q:9,at:[5.34,5.25],right:1,wave:2.2},
  {k:'p4',s:.88,c:['brown','dark','dark','cream','grey','blue'],q:10,at:[2.83,6.42]},{k:'p7',s:1.00,c:['camel','brown','dark','dark','pine'],q:11,at:[3.25,6.45],right:1,lead:14},{k:'p5',s:.74,c:['wine','dark','dark','teal','ochre'],q:11,at:[3.02,6.86],right:1,child:13},
  {k:'p6',s:1.02,c:['moss','navy','dark','grey','wine'],l:'loadSack',q:12,at:[4.34,6.42],hug:16},{k:'p2',s:.96,c:['plum','dark','brown','cream','rose'],r:'loadBag',q:13,at:[4.78,6.42],right:1},
  {k:'p3',s:.80,c:['navy','brown','dark','rust','red'],q:14,at:[3.98,6.80],wave:1.25},{k:'p8',s:.93,c:['slate','brown','dark','ochre','rust'],q:15,at:[2.96,3.92],right:1},
  {k:'p1',s:1.01,c:['navy','dark','brown','dark','wool'],r:'loadSack',q:16,at:[3.39,3.98],hug:18},{k:'p4',s:.91,c:['slate','brown','dark','teal','grey','wine'],q:17,at:[.55,6.00],lead:21},{k:'p5',s:.70,c:['camel','slate','brown','red','blue'],q:17,at:[.95,6.15],child:20,wave:1.9},
  {k:'p7',s:.97,c:['brown','navy','dark','grey','rust'],l:'loadCase',q:18,at:[2.32,5.08],hug:23},{k:'p2',s:.92,c:['pine','dark','dark','rust','cream'],q:19,at:[2.74,5.08],right:1,wave:1.6},
  {k:'p6',s:.99,c:['grey','dark','brown','navy','ochre'],r:'loadBag',q:20,at:[-.92,4.15],hug:25},{k:'p8',s:.95,c:['moss','brown','dark','brown','ochre'],q:21,at:[-.50,4.15],lead:26},{k:'p3',s:.67,c:['teal','dark','brown','wine','cream'],q:21,at:[-.14,4.36],child:25,wave:2.4},
  {k:'p4',s:.87,c:['dark','dark','dark','wool','grey','moss'],q:22,at:[-.50,5.05]},{k:'p6',s:1.0,c:['slate','brown','brown','dark','wine'],r:'loadRoll',q:23,at:[-.06,5.16]},
  // the old man who stood at the door all the time and sent the others out; and the last one, for whom he waits on the planks. The two stay up there, hand in hand before the empty lit car, over the heads of the others
  {k:'p7',s:.98,c:['navy','dark','dark','brown','wine'],q:-1,at:[.84,2.40],lead:30,wave:.7},{k:'p5',s:.60,c:['yolk','slate','brown','red','cream'],q:-1,at:[.40,2.50],child:29,wave:.15}];
// first a few lift a hand, then more and more of those who have one free (not who holds a blanket shut or leads a child)
WHO.forEach((w,i)=>{if(w.wave==null&&w.k!=='p4'&&w.lead==null&&!(w.l&&w.r))w.wave=4.2+(i*3.7)%7.5});
export const OUT=COUNT.map(c=>FIRST+c),LAST=OUT[OUT.length-1],OLD=29,TINY=30;
// what happens before the first number, counted back from it, so that it fits whatever FIRST is
const F0=FIRST;
export const T={lamp:[.1,1.0],wipe:max(.2,F0-5.6),wiped:max(.2,F0-5.6)+1.7,door:[F0-3.6,F0-2.3],peek:[F0-2.8,F0-2.4,F0-1.55,F0-1.15],hands:[F0-1.65,F0-1.0],drop:[F0+5.4,F0+6.4],wave:FIRST+LONG+2.3,turn:LAST+.5};
// the picture through the scope for the whole count: [second after families(T), u, y, d of its middle, picture angle]
export const VIEW={x:.02,y:.74,d:1.6,fov:.98,keys:[[0,-.02,.98,1.6,.98],[F0,.06,.86,1.6,1.00],[F0+4.5,.50,.56,1.7,1.24],[F0+12,1.20,.02,2.3,1.50],[F0+20,1.80,-.22,2.8,1.74],[LAST,2.05,-.36,3.0,1.86],[LAST+4,2.25,-.46,3.2,1.88],[LAST+6,2.2,-.42,3.2,1.84],[LAST+17,2.24,-.10,3.0,1.74]]};
export function viewAt(P,t){const K=VIEW.keys,F=frameOf(P);let i=0;while(i<K.length-2&&t>=K[i+1][0])i++;const a=K[i],b=K[i+1],n=a.length,tan=(j,k)=>{const p=K[max(0,j-1)],q=K[min(K.length-1,j+1)];return j<=0||j>=K.length-1?0:(q[k]-p[k])/(q[0]-p[0])},h=b[0]-a[0],x=span(t,a[0],b[0]),v=[];for(let k=1;k<n;k++){const x2=x*x,x3=x2*x;v.push((2*x3-3*x2+1)*a[k]+(x3-2*x2+x)*h*tan(i,k)+(-2*x3+3*x2)*b[k]+(x3-x2)*h*tan(i+1,k))}const w=F.W(v[0],v[2]);return{x:w[0],y:F.o[1]+v[1],z:w[1],fov:v[3]}}

// ---- the queue inside: places along the windows and back again, the first is the one at the door. Left and right are not quite the same, so that it does not look drilled
const LINE=[[[-.42,1.04],[-.80,.62],[-1.18,1.06],[-1.68,1.16],[-2.14,1.12],[-2.24,.50],[-1.70,.42],[-1.22,.12],[-.66,-.12],[-1.16,-.42],[-1.74,-.46],[-2.22,-.62],[-1.6,-1.0]],
  [[.06,1.00],[.30,.48],[.98,.50],[1.20,1.04],[1.74,1.14],[2.18,1.10],[2.26,.48],[1.70,.36],[1.18,.02],[.74,-.24],[1.22,-.52],[1.78,-.46],[2.22,-.70]]];
const along=(L,k)=>{k=clamp(k,0,L.length-1);const i=min(Math.floor(k),L.length-2),f=k-i;return[lerp(L[i][0],L[i+1][0],f),lerp(L[i][1],L[i+1][1],f)]};
const DOORMAN=[.60,1.14],BENCH=[.04,-1.20],SEAT=.40;
// how each one goes: [a little to the side, pace, bend u, bend d], found by out/families/build/crowd.mjs so that nobody walks through another
export const WAY=[[0,1,0,0],[0,1,0,0],[0,0.94,-0.12,0.15],[0.08,0.88,-0.35,0.1],[0,1,0,0],[-0.08,1.22,0,0],[-0.08,1.03,0.17,-0.71],[-0.04,0.95,0,0.64],[0.08,0.88,-0.23,-0.12],[0,1,0,0],[0.04,0.88,-0.07,-0.99],[-0.08,0.95,-0.18,0.36],[0,0.88,-0.45,0.69],[0.08,1.24,0.21,1.2],[0,1,0,0],[0,1.06,0.01,0.11],[-0.08,0.88,0.89,0.32],[0,1,0.18,-0.14],[0,0.89,-0.05,-0.05],[-0.04,0.89,0.79,-0.94],[0,0.88,0.29,0.02],[0,1,0,0],[0,1,0,0],[-0.08,1.05,0,-0.04],[0,1,0,0],[0.04,1.22,0,0],[0,1,0,0],[0,1.08,0.93,-0.06],[-0.04,0.88,0.54,-0.14],[0,1,0,0],[0,1,0,0]];

export function* crowd(P,M,way=WAY){
  const F=frameOf(P),{W,loc}=F,Y=F.o[1],lib=M.M||M.lib,y0=Y-.66,eye=[0,0];
  // the floor under their feet: car, planks, step, snow
  const snow=(x,z)=>{const h=M?.map?.floor(x,z);return h==null||h<y0-.4||h>y0+.55?y0+.1:h},ground=(x,z)=>{const[u,d]=loc(x,z);if(d<1.6&&d>-2&&abs(u)<2.6)return Y+FLOOR;const s=snow(x,z);if(d>3.6||d<-2||abs(u)>2.2)return s;const e=(v,a,b)=>soft((v-a)/.05+.5)*(1-soft((v-b)/.05+.5));
    // planks, the step in front of them and the box at their right end
    let y=s;for(const[h,q]of[[Y-.44,e(u,-.66,.58)*e(d,2.9,3.36)],[CRATE.y+Y,e(u,1.4,CRATE.u1)*e(d,CRATE.d0,CRATE.d1)],[Y-.14,e(u,-1.47,1.47)*(d<2.9?soft((d-1.60)/.10):e(d,2,2.94))]])if(q>0)y=max(y,lerp(y,h,q));return d<1.72?lerp(Y+FLOOR,y,soft((d-1.6)/.12)):y};
  const units=[];WHO.forEach((w,i)=>{if(w.q>=0)(units[w.q]??=[]).push(i)});
  const start=i=>{const w=WHO[i],[dl]=way[i],L=w.q%2;if(i===OLD)return DOORMAN;if(i===TINY)return[.04,-.70];const p=LINE[L][0];return w.child!=null?[p[0]+(L?.20:-.18),p[1]-.40]:[p[0]+dl*.5,p[1]+(i===0?.14:0)]};
  const route=i=>{const w=WHO[i],[dl,,bu=0,bd=0]=way[i],L=w.q%2,kid=w.child!=null,s=w.at,x=i===OLD?.42:i===TINY?-.02:(L?.06:-.42)+dl+(kid?(L?.12:-.10):0);
    if(i===OLD)return{lane:x,go:[[x,1.75],[.62,2.05],[...w.at]]};if(i===TINY)return{lane:x,go:[[x,1.72],[.10,2.05],[...w.at]]};
    // a child goes the way of its grown-up, a little to the side of it
    if(kid){const g=route(w.child).go,e=s[0]>WHO[w.child].at[0]?.30:-.30;return{lane:x,go:[[x,1.72],...g.slice(1,-1).map(p=>[p[0]+e*.7,p[1]+.10]),s]}}
    const o=[[x,1.72]];if(w.right)o.push([x+.30,2.12],[1.22,2.36],[1.74,2.48],[2.22,2.74]);else o.push([x,3.0],[x*.5+.12+(s[0]<0?-.25:.10),3.72]);
    const a=o[o.length-1],far=hypot(s[0]-a[0],s[1]-a[1]);if(far>1.4||bu||bd)o.push([lerp(a[0],s[0],.5)+bu,lerp(a[1],s[1],.5)+bd]);o.push(s);return{lane:x,go:o}};
  // one plan: first he waits (`wait` seconds), then he goes. The times of what comes after his way are real ones
  const base=(i,wait)=>{const w=WHO[i],kid=w.child!=null&&i!==TINY,[,pf=1]=way[kid?w.child:i],at=start(i),{go}=route(i),old=w.k==='p4'||w.k==='p7'||kid&&WHO[w.child].k==='p4',gait=i===0||old?'walkC':['walkA','walkC','walkB'][i%3],scale=w.s*(1+.012*(rnd(300+i)()-.5)),v=(old?1.02:i===TINY?1.25:1.16)*pf*(kid?1.03:1);
    return{name:'f'+i,kind:'guard'+w.k,seed:400+i*7,scale,tempo:1,at:W(...at),face:W(...go[0]),gait,idles:['idleA','lookAround'],pace:v/(lib.clips[gait].ex.speed*scale),go:go.map(p=>W(...p)),wait,
      first:[{stay:i===OLD||i===TINY?'idleA':['idleA','idleC'],for:wait}]}};
  const walk=b=>({go:b.go,round:.55,pace:b.pace});
  // how long after the start of his way he passes the sill, and when he is there
  const timing=[],trial=i=>{const b=base(i,2),p=new Plan(lib,{...b,t0:0,do:[...b.first,walk(b)]});let t=2,x=null;for(;t<16;t+=.02){const q=p.where(t);if(loc(q[0],q[1])[1]>SILL){x=t-2;break}}p.until(30);const g=p.seg.find(s=>s.type==='go'),e=p.seg.filter(s=>s.type==='go').pop();timing[i]={cross:x??1.2,end:e.t1-2,p}};for(let i=0;i<WHO.length;i++){trial(i);if(i%4===3)yield}
  const goes=i=>OUT[i]-timing[i].cross,there=i=>goes(i)+timing[i].end;
  const mates=i=>{const g=new Set([i]);let n;do{n=g.size;WHO.forEach((w,j)=>{for(const k of['hug','lead','child'])if(w[k]!=null&&(g.has(j)||g.has(w[k]))){g.add(j);g.add(w[k])}})}while(g.size>n);if(i<3)[0,1,2].forEach(k=>g.add(k));return[...g]};
  const hugs=[];WHO.forEach((w,a)=>{if(w.hug!=null){const b=w.hug,t=max(there(a),there(b));hugs.push({a,b,t0:t-.15,t1:t+(a===0?4.2:3.4)})}});hugs.push({a:2,b:0,t0:max(there(2),there(1)+.4),t1:there(1)+4.6,kid:true});
  const look=[eye[0],eye[1]],plans=[];
  for(let i=0;i<WHO.length;i++){if(i%4===3)yield;const w=WHO[i],b=base(i,60),R=rnd(900+i),t0=goes(i)-60,me=there(i),L=[],h=hugs.filter(h=>h.a===i||h.b===i).sort((a,b)=>a.t0-b.t0),turn=T.turn+R()*1.7+(i<3?.3:0),fam=mates(i).filter(j=>j!==i&&there(j)>me+.8);
    const idle=()=>({stay:[['lookAround','idleA'],['idleC','lookAround'],['listenA','idleC'],['listenB','idleA']][Math.floor(R()*4)]}),away=[look[0]+(R()-.35)*200,look[1]];
    if(i===OLD){L.push({face:W(-.5,2.05)},{stay:'idleA',until:LAST+1.3},{face:[30,0]},{stay:'idleA'})}
    else if(i===TINY){L.push({face:[0,0]},{stay:'idleA'})}
    else{
      // the first one stands with his hands up, looks at the mountain, and only then turns round to his people. The others wait for theirs with the face to the door
      if(i===0)L.push({face:[0,0]},{stay:'idleA',until:T.drop[0]+.3});
      if(fam.length){const f=fam.reduce((a,b)=>there(a)>there(b)?a:b);if(i!==0||there(f)>T.drop[0]+1)L.push({face:W(.1,2.6)},{...idle(),until:max(me+.5,there(f)-.9)})}
      if(h.length){const o=h[0].a===i?h[0].b:h[0].a,p=WHO[o].at;L.push({face:W(...p),exact:true},{stay:'idleA',until:h[h.length-1].t1+.2})}
      else if(fam.length||w.lead!=null||w.child!=null||R()<.65){const m=mates(i).filter(j=>j!==i);if(m.length)L.push({face:W(...WHO[m[0]].at)},{stay:R()<.5?['talkB','listenA']:['listenB','idleA'],until:turn-(R()*4)})}
      L.push({face:W(.1,2.2),before:turn-3.2},{...idle(),until:turn},{face:R()<.75?look:away},{stay:R()<.6?'idleA':['idleA','lookAround']})}
    plans[i]=new Plan(lib,{...b,t0,do:[...b.first,walk(b),...L.map(q=>q.until!=null?pl=>pl.t<q.until-1.6?q:null:q.before!=null?pl=>pl.t<q.before?{face:q.face}:null:q)]})}
  // ---- how far he still is from the door, in places of the queue
  const ahead=i=>units.filter((u,q)=>q%2===WHO[i].q%2&&q<WHO[i].q).map(u=>goes(u[0])),wait=WHO.map((w,i)=>w.q<0?[]:ahead(i)),place=(i,t)=>{const w=WHO[i];let k=0;for(const g of wait[i])k+=1-soft((t-g+.15)/1.05);const L=w.q%2,p=along(LINE[L],k),s=start(i),s0=LINE[L][0],e=soft(k),off=[s[0]-s0[0],s[1]-s0[1]];
    // a child stands next to its grown-up, never in front of him
    if(w.l||w.r)p[1]-=.17*soft((p[1]-.6)/.35)*soft(k/.8);const o=w.child!=null?[lerp(off[0],(L?.10:-.10),e),lerp(off[1],-.36,e)]:[off[0]*(1-e),off[1]*(1-e)],R=rnd(50+i),j=[(R()-.5)*.14*e,(R()-.5)*.12*e];return{k,u:p[0]+o[0]+j[0],d:p[1]+o[1]+j[1]}};
  const before=(i,t)=>{if(i===OLD)return DOORMAN;if(i===TINY)return sitAt(t,goes(i));const p=place(i,t);return[p.u,p.d]};
  const bent=i=>{const g=[start(i),...route(i).go];let c=0;for(let k=1;k<g.length-1;k++){const a=atan2(g[k][0]-g[k-1][0],g[k][1]-g[k-1][1]),b=atan2(g[k+1][0]-g[k][0],g[k+1][1]-g[k][1]),e=abs(wrap(b-a));c+=max(0,e-.75)**2*.8+(hypot(g[k+1][0]-g[k][0],g[k+1][1]-g[k][1])<.35?.12:0)}return c};
  return{bent,F,W,loc,Y,lib,ground,start,route,plans,goes,there,place,timing,hugs,units,mates,trial,at:(i,t)=>{if(t<goes(i))return before(i,t);const q=plans[i].where(t);return loc(q[0],q[1])},rough:(i,t)=>{if(t<goes(i))return before(i,t);const q=timing[i].p.where(t-goes(i)+2);return loc(q[0],q[1])}}}
export const crowdNow=(...a)=>{const g=crowd(...a);let x;do x=g.next();while(!x.done);return x.value};
const sitAt=(t,g)=>{const k=soft(span(t,g-.75,g-.05));return[lerp(BENCH[0],.04,k),lerp(BENCH[1],-.70,k)]};

// ------------------------------------------------------------------ from the plan to the bones
export const BONE=['pelvis','spine_01','spine_02','spine_03','neck_01','Head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r'],NB=22,ROW=NB+2;
const turnTo=(a,b)=>{const c=cross(a,b),w=len(a)*len(b)+dot(a,b),l=hypot(c[0],c[1],c[2],w);return l<1e-6?[1,0,0,0]:[c[0]/l,c[1]/l,c[2]/l,w/l]},slerp=(a,b,k)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-k:k,j=1-k,o=[0,1,2,3].map(i=>a[i]*j+b[i]*s),l=hypot(...o)||1;return o.map(x=>x/l)};
const ARM={l:7,r:11};
export function movers(K){
  const lib=K.lib,B=lib.body,RP=[],RQ=[];{const q=new Float64Array(NB*4);lib.sk.restQ.forEach((x,i)=>q.set(x,i*4));fk(B,q,qrot([-Math.SQRT1_2,0,0,Math.SQRT1_2],lib.sk.restT[0]),RP,RQ)}const IQ=RQ.map(qinv),clipOf=(n,t)=>{const c=lib.clips[n];return sample(c,clamp(t,0,c.dur),newPose())};
  const L=WHO.map((w,i)=>({i,w,P:[],Q:[],x:0,y:0,z:0,yaw:0,S:K.plans[i].S,on:false,at:-99,step:[{},{}],t:-99,off:0,hold:{}}));
  // a hand goes to a point in the space of the man; the elbow stays on the side where it is, or goes where `pole` says
  const reach=(m,s,to,k=1,pole=null,point=null)=>{if(k<=.001)return;const{P,Q}=m,a=ARM[s],A=P[a],E=P[a+1],H=P[a+2],l1=len(sub(E,A)),l2=len(sub(H,E)),X=mix(H,to,k),v=sub(X,A),D=clamp(len(v),abs(l1-l2)+.02,(l1+l2)*.995),u=unit(v),own=sub(E,mul(add(A,H),.5)),pl=pole?mix(own,pole,k):own,n=unit(sub(pl,mul(u,dot(pl,u)))),x=(l1*l1-l2*l2+D*D)/(2*D),h=sqrt(max(l1*l1-x*x,0)),N=add(A,add(mul(u,x),mul(n,h))),G=add(A,mul(u,D)),q1=turnTo(sub(E,A),sub(N,A)),q2=turnTo(qrot(q1,sub(H,E)),sub(G,N)),q=qmul(q2,q1);Q[a]=qmul(q1,Q[a]);Q[a+1]=qmul(q,Q[a+1]);Q[a+2]=qmul(q,Q[a+2]);P[a+1]=N;P[a+2]=G;
    if(point){const r=turnTo(qrot(Q[a+2],[0,1,0]),point);Q[a+2]=slerp(Q[a+2],qmul(r,Q[a+2]),k)}};
  const local=(m,p)=>{const v=qrot(qax(0,1,0,-m.yaw),[p[0]-m.x,p[1]-m.y,p[2]-m.z]);return mul(v,1/m.S)},world=(m,p)=>{const v=qrot(qax(0,1,0,m.yaw),mul(p,m.S));return[v[0]+m.x,v[1]+m.y,v[2]+m.z]},carP=(u,y,d)=>{const w=K.W(u,d);return[w[0],K.Y+y,w[1]]},ldir=(m,v)=>qrot(qax(0,1,0,-m.yaw),v);
  const out={q:null,pel:null},EYE=[0,.3,0];
  function pose(m,t,wave){const{i,w,S:Sz}=m,pl=K.plans[i],g=K.goes(i),s=pl.state(t),inside=t<g;
    let dx=0,dz=0,dy=0,sit=0;
    if(inside&&w.q>=0){const p=K.place(i,t),a=K.start(i),q=K.W(p.u,p.d),q0=K.W(...a),near=soft((1.6-p.k)/1.2),front=soft((p.d-.70)/.30),R=rnd(70+i),open=soft(span(t,T.door[0]-.4,T.door[1])),goal=lerp(lerp(clamp(-p.u*2.2,-1,1)*(1.1+.5*R()),(R()-.5)*.8,front*(1-open*.65)),(R()-.5)*.35-p.u*.15,near);dx=q[0]-q0[0];dz=q[1]-q0[1];const k=soft((g-t)/.55);dy=wrap(YAW+goal-s.yaw)*k;m.k=p.k}
    else if(i===OLD&&inside)dy=wrap(YAW-PI/2+.62-s.yaw)*soft((g-t)/.7);
    else if(i===TINY&&inside){const p=sitAt(t,g),q=K.W(...p),q0=K.W(.04,-.70);dx=q[0]-q0[0];dz=q[1]-q0[1];sit=1-soft(span(t,g-.75,g-.05))}
    // ---- on top of the walk: leaning out, hands up, waving
    if(i===0&&t<T.door[1]){const k=soft(span(t,T.wipe+.5,T.wipe+1.5))*(1-soft(span(t,T.door[0]+.1,T.door[1])));s.lean=(s.lean||0)+17*k;s.lookAt={x:EYE[0]+70*S(t*1.9),y:EYE[1]-15,z:EYE[2],w:.9*k};s.pel=[s.pel[0],s.pel[1]-.035*k,s.pel[2]-.05*k]}
    if(i===0){const k=soft(span(t,T.peek[0],T.peek[1]))*(1-soft(span(t,T.peek[2],T.peek[3])));if(k>0){s.lean=(s.lean||0)+19*k;const a=span(t,T.peek[0],T.peek[3]);s.lookAt={x:EYE[0]+250*S(a*2*PI*1.05-.5),y:EYE[1]-20,z:EYE[2],w:.9*k}}if(t>T.hands[0]&&t<T.drop[1])s.lookAt={x:EYE[0],y:EYE[1],z:EYE[2],w:.8*soft(span(t,T.hands[0],T.hands[1]))}}
    // who stands next in the door looks out, up to the mountain, before he goes
    if(inside&&i>0&&w.q>=0&&m.k<1.6&&t>T.door[0])s.lookAt={x:EYE[0]+110*wob(t,i,.22),y:EYE[1]-40,z:EYE[2],w:.75*soft((1.6-m.k)/.7)*soft(span(t,T.door[0],T.door[1]))};
    const see=wave<1e8?soft(span(t,wave-1.2+w.wave||0,wave)):0;if(see>0||t>T.turn+2&&i%4!==1)s.lookAt={x:EYE[0]+(i%5-2)*9,y:EYE[1],z:EYE[2],w:.75*max(see,soft(span(t,T.turn+2,T.turn+3)))};
    if(sit){const f=s.foot;s.pel=[lerp(s.pel[0],0,sit),lerp(s.pel[1],(SEAT+.055)/Sz,sit),lerp(s.pel[2],-.05,sit)];const c=C(s.yaw),n=S(s.yaw);f.forEach((q,j)=>{const x=(j?-1:1)*.085*Sz,z=.40*Sz+.06*Sz*S(t*2.1+j*2.4);q.x=lerp(q.x,s.x+c*x+n*z,sit);q.z=lerp(q.z,s.z-n*x+c*z,sit);q.h=lerp(q.h,.115,sit);q.kd=[n,.25,c];q.over=null})}
    const gy=[0,0];s.foot.forEach((f,j)=>{const c=m.step[j],on=(x,z)=>c.bx!=null&&hypot(x-c.bx,z-c.bz)<.36&&t>c.t&&t-c.t<20?c.gb:K.ground(x,z);if(!f.over){gy[j]=on(f.x,f.z);return}const[a,b,q]=f.over,ln=k=>lerp(c.ga,c.gb,soft(k));if(c.ax!==a.x||c.az!==a.z||c.bx!==b.x||c.bz!==b.z){Object.assign(c,{ga:on(a.x,a.z),t,ax:a.x,az:a.z,bx:b.x,bz:b.z,gb:K.ground(b.x,b.z),up:0});for(let k=1;k<10;k++)c.up=max(c.up,(K.ground(lerp(a.x,b.x,k/10),lerp(a.z,b.z,k/10))-ln(k/10))/Math.pow(S(PI*k/10),.6))}gy[j]=ln(q);f.h+=min(c.up,.34)*Math.pow(max(0,S(PI*clamp(q))),.6);f.over=null});
    let nf=0;solve(lib,B,s,Sz,()=>gy[nf++],out);fk(B,out.q,out.pel,m.P,m.Q);m.x=s.x+dx;m.z=s.z+dz;m.yaw=s.yaw+dy;
    // a body does not fall faster than one goes down a step
    {const dt=t-m.t,hip=out.y+m.P[0][1]*Sz;if(dt>0&&dt<.2){const v=hip+m.off*Math.exp(-6*dt)-m.hip,l=1.05*dt;m.off=m.off*Math.exp(-6*dt)-(v-clamp(v,-l,l))}else if(dt)m.off=0;m.hip=hip+m.off;m.y=out.y+m.off;m.t=t}

    const P=m.P,Q=m.Q,sd=s=>s==='l'?1:-1;
    if(sit){for(const s of['l','r'])reach(m,s,[sd(s)*.17,P[0][1]+.05,.20],sit,[sd(s)*.4,0,-.4])}
    // small ones are wide in their coats: their arms hang down
    if(w.s<.85&&!sit){for(const s of['l','r']){const A=P[ARM[s]],H=P[ARM[s]+2];reach(m,s,[A[0]+sd(s)*.115,lerp(H[1],A[1]-.50,.6),lerp(H[2],.05,.35)],.75,[sd(s)*.5,0,-.5])}}
    // who has a blanket round the shoulders holds it shut from inside
    if(w.k==='p4'&&!sit)for(const s of['l','r'])if(!w[s]){const A=P[ARM[s]];reach(m,s,[sd(s)*.045,A[1]-(s==='l'?.17:.23),A[2]+.20],1,[sd(s)*.45,-1,.05])}
    // what is heavy hangs straight down
    for(const s of['l','r'])if(w[s]&&w[s]!=='loadRoll'){const A=P[ARM[s]],sw=.05*S(t*5.2+i)*(s==='l'?1:-1);reach(m,s,[A[0]+sd(s)*(w[s]==='loadCase'?.135:.11),A[1]-.560,A[2]+.03+sw],1,[sd(s)*.3,0,-.5],[0,-1,.05])}else if(w[s]){const A=P[ARM[s]];reach(m,s,[A[0]+sd(s)*.05,A[1]-.34,A[2]+.17],1,[sd(s)*.5,0,-.6],[-sd(s)*.6,0,.6])}
    if(i===0){const up=soft(span(t,...T.hands))*(1-soft(span(t,...T.drop)));for(const s of['l','r']){const A=P[ARM[s]],j=.02*wob(t,s==='l'?3:5,.8);reach(m,s,[A[0]+sd(s)*(.20+j),A[1]+.36+j,A[2]+.13],up,[sd(s)*.9,-.15,-.05],[sd(s)*.10,1,.05])}
      // his hand wipes a hole into the frost of the door's window
      const k=soft(span(t,T.wipe-.35,T.wipe))*(1-soft(span(t,T.wiped+.25,T.wiped+.8)));if(k>0){const[x,y]=wrist(clamp((t-T.wipe)/(T.wiped-T.wipe)));reach(m,'r',local(m,carP(PEEP[0]+x*.8,PEEP[1]+y*.8,1.56)),k,[-.5,-.6,0],[0,1,.1])}}
    // hands on the frozen glass while the door is still shut
    if(inside&&t<T.door[1]&&m.k>1.9&&K.place(i,t).d>.98){const s=w.l?'r':w.r?'l':i%2?'l':'r',k=soft(span(t,.2+(i%5)*.35,1.0+(i%5)*.35))*(1-soft(span(t,T.door[0]+.2,T.door[1])));if(i%3!==1){const q=K.place(i,t);reach(m,s,local(m,carP(q.u+(s==='l'?.15:-.15)+.03*wob(t,i,1.3),1.38+.10*(i%3)+.05*wob(t,i+3,1.6),1.55)),k,[sd(s)*.5,-.8,0],[0,1,.1])}}
    // waving: the arm goes up, the forearm swings
    if(w.wave!=null&&t>wave+w.wave){const a=t-wave-w.wave,s=w.r?'l':w.l?'r':i%3===2?'l':'r',tiny=w.s<.85,p=8+(i*3.7)%4,x=i===TINY||i===OLD?a:a%p,dur=i===TINY||i===OLD?99:p*(tiny?.86:.62),k=soft(x/.7)*(1-soft((x-dur)/.9)),f=tiny?1.75:1.25,b=S(a*2*PI*f+i),A=P[ARM[s]];reach(m,s,[A[0]+sd(s)*(.17+.15*b),A[1]+(tiny?.53:.49)-.04*b*b,A[2]+.09],k,[sd(s)*.9,-.2,0],[sd(s)*(.12+.45*b),1,.08])}
    return m}
  // ---- what two do together
  const S3=[0,0,0];
  function together(t,wave){const has=(i,s)=>!!WHO[i][s];
    // led by the hand
    WHO.forEach((w,i)=>{if(w.child==null)return;const m=L[i],g=L[w.child];if(!m.on||!g.on)return;const far=hypot(m.x-g.x,m.z-g.z),y=g.yaw,sg=(m.x-g.x)*C(y)-(m.z-g.z)*S(y),sm=(g.x-m.x)*C(m.yaw)-(g.z-m.z)*S(m.yaw),s1=sg>0?'l':'r',q1=sm>0?'l':'r',H=m.hold,dt=t-(H.t??-99);H.t=t;
      const o=i===TINY?soft(span(t,OUT[TINY]-.1,OUT[TINY]+.6)):1,wv=w.wave!=null&&i!==TINY?1-soft(span(t,wave-.2,wave+.2)):1;let k=has(w.child,s1)||has(i,q1)?0:o*wv*(1-soft((far-1.02)/.22))*(K.goes(i)-t<1.2?1:.0+soft((1.6-(K.goes(i)-t))/.4));
      // the hand is changed only after the other one has let go
      const same=H.s===s1&&H.q===q1,cont=dt>0&&dt<.2;if(!cont){H.s=s1;H.q=q1;H.k=k}else{H.k=(same?k:0)+(H.k-(same?k:0))*Math.exp(-5.5*dt);if(!same&&H.k<.06){H.s=s1;H.q=q1}}k=H.k;const{s,q}=H;if(k<=.01||has(w.child,s)||has(i,q))return;const a=world(g,g.P[ARM[s]]),b=world(m,m.P[ARM[q]]),X=mix(a,b,.52);X[1]=lerp(b[1]-.02,a[1]-.52*g.S,.45);reach(g,s,local(g,X),k,null,ldir(g,unit(sub(b,a))));reach(m,q,local(m,X),k,null,ldir(m,unit(sub(a,b))))});
    // embraces: both arms round the other one
    for(const h of K.hugs){const a=L[h.a],b=L[h.b];if(!a.on||!b.on)continue;const k=soft((t-h.t0)/.75)*(1-soft((t-h.t1+.9)/.9));if(k<=0)continue;const f=(m,o,up)=>{for(const s of['l','r']){if(has(m.i,s)&&s==='l')continue;const e=s==='l'?1:-1,small=m.w.s<.85,b3=world(o,o.P[small?1:3]),v=unit([o.x-m.x,0,o.z-m.z]),p=add(b3,[v[0]*.13-v[2]*.10*-e,small?.02:(up?.10:-.10)*(s==='l'?1:-1)+(o.w.s<.85?.05:0),v[2]*.13+v[0]*.10*-e]);reach(m,s,local(m,p),k,[e*.9,-.5,.1])}};f(a,b,1);f(b,a,0)}
    // the old man at the door: a hand on the shoulder of everyone who passes
    {const o=L[OLD],g=K.goes(OLD);if(o.on&&t<g-.2){let best=[0,0,0],bk=0,sum=0;for(const m of L){if(m.i>=OLD||!m.on)continue;const dt=t-OUT[m.i],k=soft((dt+.62)/.34)*(1-soft((dt-.02)/.34)),q=world(m,m.P[ARM.l]);const kk=k*(1-soft((hypot(q[0]-o.x,q[2]-o.z)-.75)/.3));bk=1-(1-bk)*(1-kk);sum+=kk*kk;best=add(best,mul(q,kk*kk))}if(sum>1e-4)reach(o,'l',local(o,add(mul(best,1/sum),[.03,.06,.0])),bk*.95,[.6,-.7,.1])}
      // and at the end he turns round and holds out his hand to the last one
      const k=soft(span(t,g+1.15,g+1.75))*(1-soft(span(t,OUT[TINY]+.1,OUT[TINY]+.7)));if(o.on&&k>0){const m=L[TINY],p=world(m,m.P[3]);reach(o,'l',[.14,.92,.44],k,[.5,-.8,0],[0,0,1])}}}
  // the matrices for the picture card: three rows of four numbers for every bone, in the frame of the car
  const cy=C(-YAW),sy=S(-YAW);
  function write(m,A,o){const q0=qax(0,1,0,m.yaw-YAW),[u,d]=K.loc(m.x,m.z),y=m.y-K.Y,Sz=m.S,put=(j,q,p,s)=>{const[x,y_,z,w]=q,k=o+j*12;A[k]=(1-2*(y_*y_+z*z))*s;A[k+1]=2*(x*y_-z*w)*s;A[k+2]=2*(x*z+y_*w)*s;A[k+3]=p[0];A[k+4]=2*(x*y_+z*w)*s;A[k+5]=(1-2*(x*x+z*z))*s;A[k+6]=2*(y_*z-x*w)*s;A[k+7]=p[1];A[k+8]=2*(x*z-y_*w)*s;A[k+9]=2*(y_*z+x*w)*s;A[k+10]=(1-2*(x*x+y_*y_))*s;A[k+11]=p[2]};
    for(let j=0;j<NB;j++){const q=qmul(m.Q[j],IQ[j]),p=qrot(q0,mul(sub(m.P[j],qrot(q,RP[j])),Sz));put(j,qmul(q0,q),[p[0]+u,p[1]+y,p[2]+d],Sz)}
    ['l','r'].forEach((s,j)=>{const n=m.w[s];if(!n)return;const h=ARM[s]+2,g=qrot(q0,mul(add(m.P[h],qrot(m.Q[h],[0,.085,0])),Sz)),t=m.t,i=m.i,q=n==='loadRoll'?qmul(qax(0,1,0,m.yaw-YAW+PI/2),qax(0,0,1,1.45)):qmul(qax(0,1,0,m.yaw-YAW+PI/2+.1*S(t*1.3+i*2)),qax(1,0,0,.05*S(t*2.1+i)));put(NB+j,q,[g[0]+u,g[1]+y,g[2]+d],Sz)})}
  return{L,pose,together,write,world,reach}}
// ---- the hand that wipes: the way of the wrist over the glass, u 0..1; and where the hole is (middle of the window of the left door leaf)
export const wrist=u=>{const a=-1.9-u*2*PI*2.7,k=.25+.75*Math.pow(u,.7);return[.008+.185*k*C(a)*(1+.10*S(a*3+u*7)),-.070+.240*k*S(a)*(1+.08*S(u*17))]},PEEP=[-.375,1.77];
