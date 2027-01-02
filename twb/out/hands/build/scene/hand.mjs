// One hand in the real scene, moved freely: gives the numbers a fit needs.
import {THREE} from './world.mjs';import {Skin,rifle,place,dist} from './solid.mjs';
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),D=Math.PI/180,F=['index','middle','ring','pinky'];
export const M4=(p,e=[0,0,0])=>new THREE.Matrix4().compose(V(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0]*D,e[1]*D,e[2]*D,'YXZ')),V(1,1,1));
export const NAMES=['index0','index1','index2','index3'];
// finger angles <-> flat list
export const flat=p=>[...F.flatMap(f=>p[f]),...p.thumb,...p.cup],unflat=(x,wrist=[0,0,0])=>({index:x.slice(0,4),middle:x.slice(4,8),ring:x.slice(8,12),pinky:x.slice(12,16),thumb:x.slice(16,21),cup:x.slice(21,23),wrist:[...wrist]});
const LIM=[...Array(4)].flatMap(()=>[[-15,90],[-13,13],[0,105],[0,72]]).concat([[-28,48],[-36,40],[-30,42],[-6,60],[-4,75]],[[0,8],[0,16]]);
export const limits=x=>x.reduce((a,v,i)=>a+(Math.max(0,LIM[i][0]-v,v-LIM[i][1])/4)**2,0);
// natural finger: end joint about .55 of the middle one, neighbours alike
export const natural=x=>{let s=0;for(let f=0;f<4;f++){const[a,b,c,d]=x.slice(f*4,f*4+4);s+=((d-.58*c)/14)**2;if(f<3){s+=.35*((a-x[f*4+4])/22)**2+.25*((c-x[f*4+6])/28)**2;const sp=b-x[f*4+5];s+=(Math.max(0,-1.5-sp)/2)**2+(Math.max(0,sp-10)/4)**2}}const[a,b,c,d,e]=x.slice(16,21);return s+(Math.max(0,e-42)/10)**2+(Math.max(0,d-38)/10)**2+(Math.max(0,-22-a)/6)**2+(c/40)**2+Math.max(0,-(e+3)/4)**2};
const SEG=['index','middle','ring','pinky','thumb'].flatMap(f=>[1,2,3].map(i=>[f+i,i<3?f+(i+1):null]));
export class Hand{
  constructor(A,side,step=60,R=null){this.A=A;this.side=side;this.arm=A.arm[side];this.root=A.C.G.hands.scene;this.sk=new Skin(A.C.G,side,step);this.R=R||rifle(A.C.G);
    // palm side points: in the rest pose their normal looks away from the back of the hand
    const S=this.sk,hb=this.arm.b.hand,inv=new THREE.Matrix4();hb.updateWorldMatrix(true,false);
    S.m.skeleton.pose?.();this.pads={};const boneZ={};const bones=S.m.skeleton.bones,bi={};bones.forEach((b,i)=>bi[b.name]=i);const rest=n=>S.m.skeleton.boneInverses[bi[n+side]].clone().invert();const v=V();
    const key=n=>n.replace(/\./g,'');for(let q=0;q<S.n;q++){const k=S.part[q],bn=bi[k+side]!=null?k:'hand';boneZ[bn]??=(()=>{const e=rest(bn).elements;return V(e[8],e[9],e[10])})();v.set(S.nr[q*3],S.nr[q*3+1],S.nr[q*3+2]);const dot=v.dot(boneZ[bn]);if(dot<-.55)(this.pads[k]??=[]).push(q)}}
  at(t){this.A.set(t);this.A.scene.updateMatrixWorld(true);place(this.R);this.t=t;this.sh=this.A.C.shoulders(t)[this.side];this.pole=V(...this.A.C.poles[this.side](t));return this}
  put(H,p){this.arm.pose(H,this.sh,this.pole,p,1);this.arm.b.upper.updateMatrixWorld(true);this.sk.move();return this}
  // penetration (sum of squares in mm², worst in mm) and nearest distance of each pad in mm
  touch(R=this.R,skip,tol=.8){const S=this.sk;let pen=0,worst=0,where='';const dd=this.dd??=new Float32Array(S.n);for(let q=0;q<S.n;q++){if(skip&&skip(S.part[q])){dd[q]=50;continue}const d=dist(R,S.out[q*3],S.out[q*3+1],S.out[q*3+2])*1000;dd[q]=d;if(d<-tol){pen+=(d+tol)**2;if(d<worst){worst=d;where=S.part[q]+' in '+dist.last}}}for(const[n,m]of SEG){if(skip&&skip(n))continue;const e=this.bone(n).elements,g=m?this.bone(m).elements:null,c=g?[g[12],g[13],g[14]]:[e[12]+e[4]*.014,e[13]+e[5]*.014,e[14]+e[6]*.014];for(let i=0;i<=4;i++){const u=i/4,d=dist(R,e[12]+(c[0]-e[12])*u,e[13]+(c[1]-e[13])*u,e[14]+(c[2]-e[14])*u)*1000;if(d<6){pen+=(6-d)**2*1.5;if(d-7<worst){worst=d-7;where='bone '+n+' in '+dist.last}}}}/* thin parts can pass through a finger without a skin point inside: so the middle line counts too */const near={};for(const k in this.pads){let m=50;for(const q of this.pads[k])if(dd[q]<m)m=dd[q];near[k]=m}return{pen,worst,where,near}}
  bone(n){return this.arm.b[n].matrixWorld}
  tip(n,off=[0,.012,-.008]){return V(...off).applyMatrix4(this.bone(n))}
  // fingers inside each other: capsules
  self(){const seg=n=>{const e=this.bone(n).elements;return[e[12],e[13],e[14]]},T=n=>{const p=this.tip(n,[0,.02,-.001]);return[p.x,p.y,p.z]},caps=[];for(const[f,r]of [['index',.0098],['middle',.0100],['ring',.0095],['pinky',.0085],['thumb',.0108]]){const a=seg(f+1),b=seg(f+2),c=seg(f+3),d=T(f+3);if(f!=='thumb')caps.push([f,0,a,b,r+.0006]);else caps.push([f,0,a,b,r+.002]);caps.push([f,1,b,c,r],[f,2,c,d,r-.001])}
    let s=0;for(let i=0;i<caps.length;i++)for(let j=i+1;j<caps.length;j++){const A=caps[i],B=caps[j];if(A[0]===B[0])continue;const adj=A[0]!=='thumb'&&B[0]!=='thumb'&&Math.abs(F.indexOf(A[0])-F.indexOf(B[0]))===1;if(adj&&A[1]===0&&B[1]===0)continue;if(B[0]==='thumb'&&B[1]===0&&A[1]===0)continue;const d=segseg(A[2],A[3],B[2],B[3])-(A[4]+B[4])+(adj?.0035:.0015);if(d<0)s+=(d*1000)**2}return s}
}
function segseg(p1,q1,p2,q2){const s=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],o=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],c01=x=>Math.min(1,Math.max(0,x)),d1=s(q1,p1),d2=s(q2,p2),r=s(p1,p2),a=o(d1,d1),e=o(d2,d2),f=o(d2,r),c=o(d1,r),b=o(d1,d2),dn=a*e-b*b;let u=dn>1e-12?c01((b*f-c*e)/dn):0,t=(b*u+f)/e;if(t<0){t=0;u=c01(-c/a)}else if(t>1){t=1;u=c01((b-c)/a)}return Math.hypot(...[0,1,2].map(k=>p1[k]+d1[k]*u-p2[k]-d2[k]*t))}
// a moment of the scene kept for later: where the rifle parts, shoulder and elbow are
export const moment=(h,t)=>{h.at(t);return{t,e:h.R.map(s=>Array.from(s.e)),on:h.R.map(s=>s.on),sh:h.sh.clone(),pole:h.pole.clone(),M:n=>h.A.C.S.at(t).w(n).clone()}};
export const go=(h,m)=>{h.R.forEach((s,i)=>{s.e=m.e[i];s.on=m.on[i]});h.sh=m.sh;h.pole=m.pole};
export const say=o=>Object.entries(o).map(([k,v])=>k+' '+(+v).toFixed(1)).join(' ');
