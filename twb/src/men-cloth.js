// The clothes of the men in the wind: skirts of the jacket, trouser legs, sleeves, hood. Worked out on the graphics card, on top of bones and folds.
// On the side where the wind comes from the cloth lies on the body; at the flanks the air sucks it off; on the lee side it is blown away, and waves run down to its free edge.
//   weigh(mesh)  once for every net: how loose every point is (attribute `cloth`), from the standing pose          clothe(material)  the same for the material `body`
//   const c=clothOf(man); c.step(t)  before every picture: what air he feels where he is (his own steps count too), with the weight and the lag of wet cotton
import * as THREE from 'three/webgpu';
import {attribute,positionLocal,normalLocal,positionView,faceDirection,uniform,varyingProperty,Fn,vec3,float,sin,cross,dot,max,min,mix,sign,abs,dFdx,dFdy,length} from 'three/tsl';
import {smoothstep} from './safe.js';import {wind,eddy,base} from './wind.js';
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},PI2=Math.PI*2;
// pieces of a net that hang together (the same place = the same point), each with its box: jacket, hood, sleeves and trouser legs are pieces of their own
const done=new WeakSet;
export function weigh(mesh){const g=mesh.geometry;if(done.has(g))return;done.add(g);const p=g.attributes.position,n=p.count,I=g.index,id=new Int32Array(n),key=new Map,X=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)X[i*3+k]=p.getComponent(i,k);
  for(let i=0;i<n;i++){const k=(Math.round(X[i*3]*1500)+2048)*16777216+(Math.round(X[i*3+1]*1500)+512)*4096+Math.round(X[i*3+2]*1500)+2048;let q=key.get(k);if(q===undefined)key.set(k,q=key.size);id[i]=q}
  const P=Int32Array.from({length:key.size},(_,i)=>i),f=x=>{while(P[x]!==x)x=P[x]=P[P[x]];return x};for(let i=0;i<I.count;i+=3){const a=f(id[I.getX(i)]);P[f(id[I.getX(i+1)])]=a;P[f(id[I.getX(i+2)])]=a}
  const B=new Map;for(let i=0;i<n;i++){const r=f(id[i]);let b=B.get(r);if(!b)B.set(r,b=[9,9,9,-9,-9,-9]);for(let k=0;k<3;k++){b[k]=Math.min(b[k],X[i*3+k]);b[k+3]=Math.max(b[k+3],X[i*3+k])}}
  const A=new Float32Array(n*4),O=new Float32Array(n*4);for(let i=0;i<n;i++){const b=B.get(f(id[i])),x=X[i*3],y=X[i*3+1],z=X[i*3+2],w=b[3]-b[0],mid=(b[0]+b[3])/2,s=mid>0?1:-1;let L=0,ph=0,K=9,side=0;
    if(w>.38&&b[1]<.9&&b[4]>1.4){/* jacket: free from the belt down, at the hips the hands hang before it */const h=Math.min(1,Math.max(0,(1.035-y)/(1.035-b[1])));L=Math.pow(h,1.25)*(1-.42*sm(.15,.22,abs_(x)))+.045*sm(1.08,1.2,y)*sm(1.46,1.36,y);K=11;/* the hem is double: lining and outside go the same way, straight out from the body */const u=x/.0529,v=(z+.005)/.0289,l=Math.hypot(u,v)||1;O[i*4]=u/l;O[i*4+2]=v/l;O[i*4+3]=1}
    else if(b[4]<1.02&&b[1]>.2){/* trouser leg: tight at seat, knee and boot */L=.25*sm(.93,.78,y)*(1-.55*Math.exp(-(((y-.53)/.085)**2)))*sm(b[1]+.015,b[1]+.11,y);ph=s>0?2.1:4.4;K=23;side=s}
    else if(b[4]<1.52&&b[1]>.84&&w<.34){/* sleeve */L=.20*sm(1.45,1.32,y)*(1-.5*Math.exp(-(((y-1.19)/.06)**2)))*sm(b[1]+.02,b[1]+.09,y);ph=s>0?1.2:5.3;K=25;side=s}
    else if(b[1]>1.4&&b[4]>1.7){/* hood: the crown gives a little, its edge trembles */L=.11*sm(1.50,1.64,y)+.10*sm(.045,.115,z)*sm(1.50,1.58,y);ph=3.3;K=19}
    else if(b[4]<1.6&&b[1]>1.4&&w<.05){/* cord of the hood */L=.42*(b[4]-y)/(b[4]-b[1]);ph=s;K=30}
    A[i*4]=L;A[i*4+1]=ph;A[i*4+2]=K;A[i*4+3]=side}
  g.setAttribute('cloth',new THREE.BufferAttribute(A,4));g.setAttribute('clothOut',new THREE.BufferAttribute(O,4))}
const abs_=Math.abs,HIP=new THREE.Matrix4,BM=new THREE.Matrix4,still={m:new THREE.Matrix3,d:new THREE.Vector3(1,0,0),k:new THREE.Vector4(0,0,0,0)},T=new THREE.Vector3;
export function clothe(m){const C=attribute('cloth','vec4'),O=attribute('clothOut','vec4'),
    M=uniform(new THREE.Matrix3).onObjectUpdate(({object})=>{const c=object.userData.cloth,k=object.skeleton;if(!c||!k)return still.m;c.hip??=Math.max(0,k.bones.findIndex(b=>/pelvis/.test(b.name)));HIP.multiplyMatrices(k.bones[c.hip].matrixWorld,k.boneInverses[c.hip]);return(c.mat??=new THREE.Matrix3).setFromMatrix4(BM.copy(object.bindMatrixInverse).multiply(HIP).multiply(object.bindMatrix))}), // how the hips have turned since the standing pose
   H=varyingProperty('float','clothH'),
    D=uniform(new THREE.Vector3(1,0,0)).onObjectUpdate(({object})=>{const c=object.userData.cloth;if(!c)return still.d;const e=object.matrixWorld.elements,x=c.dx,z=c.dz;return(c.local??=new THREE.Vector3).set(e[0]*x+e[2]*z,e[4]*x+e[6]*z,e[8]*x+e[10]*z).normalize()}),
    Q=uniform(new THREE.Vector4).onObjectUpdate(({object})=>object.userData.cloth?.k||still.k); // blown off (m at the hem), flutter (m), two phases
  m.positionNode=Fn(()=>{const P=positionLocal.toVar(),N=mix(normalLocal,M.mul(O.xyz),O.w).normalize().toVar(),c=dot(N,D).toVar(),L=C.x.mul(smoothstep(.1,.85,N.x.mul(C.w).negate()).mul(-.8).add(1)).toVar(),up=vec3(0,1,0),
      s=dot(P,D),r=dot(P,cross(up,D)),n=min(c,0),lift=c.mul(.46).add(.54).sub(n.mul(n).mul(.62)), // flanks are sucked off, lee is blown off, windward lies on
      a=Q.z.sub(s.mul(15)).add(P.y.mul(C.z)).add(r.mul(4)).add(C.y),w1=sin(a),b=Q.w.sub(s.mul(23)).add(P.y.mul(C.z.mul(1.7))).sub(r.mul(7)).add(C.y.mul(2.3)).add(w1.mul(.8)),w2=sin(b),wave=w1.mul(.62).add(w2.mul(.38)).add(sin(a.mul(2).add(.6)).mul(.14)),
      h=L.mul(Q.x.mul(lift).add(Q.y.mul(wave).mul(smoothstep(-.75,.35,c).mul(.8).add(.2)))).toVar();
    h.assign(max(h,min(L.mul(.03).add(.002),.013).negate()));H.assign(h);
    return P.add(N.mul(h)).add(D.mul(Q.x.mul(L).mul(c.add(.35).max(0)).mul(.22))).add(up.mul(h.mul(abs(h)).mul(2.4)))})();
  // the light on the waves: the normal leans with the slope of what was added
  const n0=m.normalNode;m.normalNode=Fn(()=>{const n=vec3(n0).toVar(),p=positionView,x=dFdx(p),y=dFdy(p),r1=cross(y,n),r2=cross(n,x),d=dot(x,r1).mul(faceDirection),g=sign(d).mul(r1.mul(dFdx(H)).add(r2.mul(dFdy(H)))).div(abs(d).max(1e-9)).toVar();g.mulAssign(float(1).div(max(1,length(g).div(1.1))));return n.sub(g).normalize()})();
  return m}
let N_=0;
export function clothOf(man){const seed=(man.opt?.seed??N_)*1.37+(N_++)*.71,v={x:0,y:0,z:0},c={dx:1,dz:0,k:new THREE.Vector4,t:null,fx:0,fz:0,vx:0,vz:0,ux:0,uz:0,px:0,pz:0,a:seed*3,b:seed*5,
  step(t){const at=man.now||man.root.position,x=at.x,z=at.z,p={x,y:(at.y||0)+1,z};let d=c.t===null?-1:t-c.t;const jump=d<0||d>.5;wind(p,t,v);
    if(!jump&&d>0){const k=1-Math.exp(-d*9),sx=(x-c.px)/d,sz=(z-c.pz)/d;if(Math.hypot(sx,sz)<8){c.ux+=(sx-c.ux)*k;c.uz+=(sz-c.uz)*k}}else if(jump)c.ux=c.uz=0;c.px=x;c.pz=z;
    const rx=v.x-c.ux,rz=v.z-c.uz,V=Math.hypot(rx,rz)||1e-3,q=V/84.6,Fx=rx*q,Fz=rz*q; // pressure of the air, 1 = strong wind
    if(jump){c.fx=Fx;c.fz=Fz;c.vx=c.vz=0;c.a=seed*3+t*25;c.b=seed*5+t*41}else{const w=PI2*1.9,n=Math.max(1,Math.ceil(d/.012)),h=d/n;for(let i=0;i<n;i++){c.vx+=(w*w*(Fx-c.fx)-.62*w*c.vx)*h;c.vz+=(w*w*(Fz-c.fz)-.62*w*c.vz)*h;c.fx+=c.vx*h;c.fz+=c.vz*h}const f=PI2*(1.5+.34*Math.min(V,15))*(1+.16*eddy(p,t,3));c.a=(c.a+f*d)%(PI2*50);c.b=(c.b+f*1.618*d)%(PI2*50)}
    c.t=t;const F=Math.hypot(c.fx,c.fz)||1e-4,burst=Math.max(.12,.72+.95*eddy(p,t*1.3+seed,4)),down=man.fallen?.35:1;c.dx=c.fx/F;c.dz=c.fz/F;c.k.set(.112*F/(.70+F)*down,(.006+.046*F/(.6+F))*burst*Math.min(1,F*6)*down,c.a,c.b)}};
  man.root.traverse(o=>{if(o.isSkinnedMesh&&o.geometry.attributes.cloth)o.userData.cloth=c});return c}
