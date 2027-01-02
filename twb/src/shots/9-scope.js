import {scopeLines} from '../scope-lines.js';
// 1:44 to 1:58. The cheek goes down, the view slides into the scope: the wreck with its bullet holes, up the cables, the terrace.
export default C=>{const{S,V,curve,lerp,P,wob}=C;
  const e=C.EYE;C.cam.push([104.2,[-.09,.40+C.dy,-.47,-8,-15,2,48]],[106.4,[e.x,e.y+.006,e.z+.03,0,-14.5,0,40],'heavy'],[118,[e.x,e.y+.006,e.z+.03,0,-14.5,0,40]]);C.scope.push([106.35,0],[106.5,1]);
  const Q=P.points,A=n=>Q[n]?Q[n].toArray():[0,-119,-400],st=A('station'),wr=Q.wreck?A('wreck'):[st[0]-60,st[1]-25,st[2]+60],nx=Q.nextcar?A('nextcar'):A('hall'),fl=A('flag').map((v,i)=>i===1?v-1.6:v),te=A('terrace');
  // the wreck, up along the cables past the next cable car, and when Ruth says 'on that terrace' he is on the men; at the end the flag
  const ma=(n,y=1.1)=>{const m=C.M?.list.find(m=>m.name===n);if(!m)return te;const h=m.where(111.5);return[h.x,C.M.ground(h.x,h.z)+y,h.z]},mid=(a,b,k=.5)=>a.map((v,i)=>lerp(v,b[i],k)),grp=mid(ma('stove'),ma('talk1'),.45);
  const to=curve([[106.4,wr],[108.3,wr],[109.7,nx,'soft'],[111.0,grp,'heavy'],[114.3,mid(grp,ma('talk1'),.7)],[116.4,fl,'heavy'],[118,fl]]),fov=curve([[106.4,2.6],[108.3,2.5],[109.8,4.6],[111.4,3.6],[114.3,3.1],[116.4,3.4],[118,3.2]]);
  C.aimAt=t=>{const v=V(...to(t)),d=v.length();v.x+=d*.00055*wob(t,40,.5);v.y+=d*.0008*wob(t,41,.42);return{p:e.clone(),to:v,fov:fov(t)}};
  const L=scopeLines(C.THREE,C.scene);C.scopePlane=(cam,on)=>L.show(cam,on,C.scopeShow||{});
};
