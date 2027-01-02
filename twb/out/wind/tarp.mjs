// folds the tarpaulin over the upper crate beside the stove (as one ties it: skirts all round, the corners folded flat on the short sides, a rope below the lid) and writes src/wind-tarp.js: node out/wind/tarp.mjs
import fs from 'node:fs';
const pts=[[-14.74,-262.87],[-13.50,-263.68],[-13.82,-264.17],[-15.07,-263.39]],C=[-14.283,-77.945,-263.525],e=[pts[1][0]-pts[0][0],pts[1][1]-pts[0][1]],l=Math.hypot(...e),U=[e[0]/l,e[1]/l],V=[-U[1],U[0]],A=l/2+.012,B=Math.hypot(pts[3][0]-pts[0][0],pts[3][1]-pts[0][1])/2+.012;
const {sin,cos,abs,min,max,hypot,atan2,PI,sqrt}=Math,ss=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)},ROPE=.135;
const Hf=.505,Hb=.42,Hl=.43,Hr=.47; // how far it hangs: front, back, left, right
const line=(h0,a,h1,n0,n,n1)=>{const r=[];for(let i=0;i<n0;i++)r.push(-a-h0*(1-i/n0)**1.0*(1)-.0);for(const d of[.0])r.push(-a-.0+d);for(let i=1;i<n;i++)r.push(-a+2*a*i/n);r.push(a);for(let i=1;i<=n1;i++)r.push(a+h1*i/n1);return r};
const us=line(Hl,A,Hr,9,16,9),vs=line(Hb,B,Hf,7,6,10),nx=us.length,ny=vs.length,p=[],o=[],q=[],uv=[];
const fold=(k,d)=>{const g=ss(0,.06,d)*.010+ss(.06,ROPE,d)*-.002,f=max(0,d-ROPE);return g+.012+f*(.16+.15*sin(k*9.3+.7+sin(k*4.1))+.09*sin(k*21+1.9))+.006*sin(k*33+d*19)*ss(.02,.09,d)};
for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let s=us[i],t=vs[j];const ds=max(0,abs(s)-A),dt=max(0,abs(t)-B),S=s<0?-1:1,T=t<0?-1:1;let x,y,z,n,w;
  const sag=.012*(1-(s/A)**2)*(1-(t/B)**2);
  if(!ds&&!dt){x=s;z=t;y=.012-sag+.004*sin(s*17+t*9)*(1-(s/A)**4)-.006*(max(0,abs(s)/A-.9)+max(0,abs(t)/B-.85))*3;n=[0,0];w=0}
  else if(ds&&dt){const r=hypot(ds,dt),f=atan2(dt,ds)/(PI/2)/* 0 on the short side, 1 on the long one */,u=f<.5?f*2:2-f*2,h=.74*r*(u-.06*sin(u*PI*2)),d=r*sqrt(1-.5*u*u),lay=f<.5?.016+.014*u:.046-.012*u;/* under, over */const rim=ss(1,.80,f),out=fold(T*B-T*h,d);x=S*(A+out*(.5+.5*rim)+lay*rim*ss(.0,.10,d));z=T*(B-h+(1-rim)*fold(S*A,d)*.9);y=-d;n=f>.9?[S*.7,T*.7]:[S,0];w=max(0,d-ROPE)*(f>.9?.6:1)}
  else if(ds){x=S*(A+fold(t,ds));z=t;y=-ds;n=[S,0];w=max(0,ds-ROPE)}
  else{x=s;z=T*(B+fold(s,dt)*(1-.25*ss(A-.12,A,abs(s))));y=-dt;n=[0,T];w=max(0,dt-ROPE)*(1-.4*ss(A-.10,A,abs(s)))}
  p.push(...[C[0]+U[0]*x+V[0]*z-C[0],y,C[2]+U[1]*x+V[1]*z-C[2]].map(a=>Math.round(a*1000)));const m=hypot(...n)||1;o.push(Math.round((U[0]*n[0]+V[0]*n[1])/m*100),Math.round((U[1]*n[0]+V[1]*n[1])/m*100));q.push(Math.round(w*1000));uv.push(Math.round((s+A+Hl)*1000),Math.round((t+B+Hb)*1000))}
fs.writeFileSync('src/wind-tarp.js',`// The tarpaulin over the upper crate beside the stove, as it hangs without wind (made by out/wind/tarp.mjs): places in millimetres from "at", which way is out from the wood (x,z in hundredths), how far below the rope, place in the cloth (mm)\nexport const TARP={at:[${C}],cols:${nx},rows:${ny},w:${(2*A+Hl+Hr).toFixed(3)},h:${(2*B+Hb+Hf).toFixed(3)},a:${A.toFixed(3)},b:${B.toFixed(3)},p:[${p}],o:[${o}],q:[${q}],uv:[${uv}]};\n`);console.log(nx,ny,'triangles',(nx-1)*(ny-1)*2,'size',fs.statSync('src/wind-tarp.js').size,'A',A,'B',B,'top',C[1]);
