// Cloth of the terrace flag: a net of points pinned to the pole at four eyes, blown by the wind of the place. No three.js in here, so it can be tested alone (out/place/build/flagtest.mjs).
// const F=cloth({w,h,wind:(x,y,t)=>[vx,vy,vz]}); F.at(t) moves it to time t: a small step goes on from where it is, a jump starts again 3.5 s earlier, so every moment can be drawn in any order.
// Local axes: x along the ground to the right (free end), y up, z towards the player; 0,0,0 = upper corner at the pole.
export function cloth({w=4.2,h=2.8,nx=44,ny=28,wind,rate=150,iterations=7}={}){
  const N=(nx+1)*(ny+1),P=new Float32Array(N*3),Q=new Float32Array(N*3),F=new Float32Array(N*3),dx=w/nx,dy=h/ny,id=(i,j)=>j*(nx+1)+i,dt=1/rate,pins=[0,Math.round(ny*.36),Math.round(ny*.70),ny].map(j=>id(0,j));
  const C=[],add=(a,b,k)=>{const xa=a%(nx+1),ya=(a/(nx+1))|0,xb=b%(nx+1),yb=(b/(nx+1))|0;C.push(a,b,Math.hypot((xa-xb)*dx,(ya-yb)*dy),k)};
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){if(i<nx)add(id(i,j),id(i+1,j),1);if(j<ny)add(id(i,j),id(i,j+1),1);if(i<nx&&j<ny){add(id(i,j),id(i+1,j+1),.28);add(id(i+1,j),id(i,j+1),.28)}if(i<nx-1)add(id(i,j),id(i+2,j),.05);if(j<ny-1)add(id(i,j),id(i,j+2),.07)}
  const A=new Uint32Array(C.length/4),B=new Uint32Array(A.length),L=new Float32Array(A.length),K=new Float32Array(A.length);for(let i=0;i<A.length;i++){A[i]=C[i*4];B[i]=C[i*4+1];L[i]=C[i*4+2];K[i]=C[i*4+3]}
  const M=new Float32Array(N).fill(1);for(const p of pins)M[p]=0;const pinAt=new Map(pins.map((p,k)=>[p,[.05,-((p/(nx+1))|0)*dy,0]]));
  const hs=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)},ns=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return(hs(i,j)*(1-u)+hs(i+1,j)*u)*(1-v)+(hs(i,j+1)*(1-u)+hs(i+1,j+1)*u)*v-.5};
  let now=null;
  const begin=t=>{const v=wind(0,0,t),k=Math.min(1,Math.hypot(v[0],v[2])/9),l=Math.hypot(v[0],v[2])||1;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const p=id(i,j)*3,s=i/nx,q=j*dy;P[p]=Q[p]=.05+i*dx*(.72+.24*k)*v[0]/l;P[p+1]=Q[p+1]=-q-(1-k*.8)*s*s*w*.45;P[p+2]=Q[p+2]=i*dx*.8*v[2]/l+.16*s*Math.sin(s*9+q)}};
  const step=t=>{const air=wind(1.8,-1.3,t),vx=air[0],vy=air[1],vz=air[2],V=Math.hypot(vx,vy,vz)||1,ex=vx/V,ez=vz/V,sigma=.24,q=.5*1.0*V*V/sigma; // force of the wind per mass
    F.fill(0);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=id(i,j)*3,b=a+3,c=a+(nx+1)*3,d=c+3;let ax=P[d]-P[a],ay=P[d+1]-P[a+1],az=P[d+2]-P[a+2],bx=P[b]-P[c],by=P[b+1]-P[c+1],bz=P[b+2]-P[c+2],X=ay*bz-az*by,Y=az*bx-ax*bz,Z=ax*by-ay*bx;const l=Math.hypot(X,Y,Z)||1;X/=l;Y/=l;Z/=l;
      const mx=(P[a]+P[d]-Q[a]-Q[d])*.5*rate,my=(P[a+1]+P[d+1]-Q[a+1]-Q[d+1])*.5*rate,mz=(P[a+2]+P[d+2]-Q[a+2]-Q[d+2])*.5*rate,rx=vx-mx,ry=vy-my,rz=vz-mz,s=(i+.5)*dx,y=(j+.5)*dy;
      // eddies leave the pole and run along the cloth at two thirds of the wind: they push it to one side and to the other and make the folds
      const run=s-.64*V*t*1.0,ed=1.05*Math.sin(run*4.1+y*.75+1.4*ns(t*.7,y*.6))*(.55+.9*(ns(run*.33+7,y*.5)+.5))+1.7*ns(run*1.25,y*1.1+3)+.8*ns(run*2.9+9,y*2.4);
      const vn=rx*X+ry*Y+rz*Z,f=q*(1.25*vn*Math.abs(vn)/(V*V)+.50*vn/V+.44*ed*Math.min(1,s*1.3+.15)),tq=q*.040;let fx=f*X+tq*ex*(1+.8*s/w),fy=f*Y,fz=f*Z+tq*ez;for(const p of[a,b,c,d]){F[p]+=fx*.25;F[p+1]+=fy*.25;F[p+2]+=fz*.25}}
    for(let i=0;i<N;i++){const p=i*3,m=M[i];if(!m){const o=pinAt.get(i);P[p]=o[0];P[p+1]=o[1];P[p+2]=o[2];continue}const e=.9965,k=dt*dt;for(let c=0;c<3;c++){const x=P[p+c];P[p+c]=x+(x-Q[p+c])*e+(F[p+c]-(c===1?9.81:0))*k;Q[p+c]=x}}
    for(let r=0;r<iterations;r++){for(let i=0;i<A.length;i++){const a=A[i]*3,b=B[i]*3,x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],l=Math.sqrt(x*x+y*y+z*z)||1e-6,wa=M[A[i]],wb=M[B[i]],s=wa+wb;if(!s)continue;const g=(l-L[i])/l/s*K[i],u=x*g,v=y*g,o=z*g;P[a]+=u*wa;P[a+1]+=v*wa;P[a+2]+=o*wa;P[b]-=u*wb;P[b+1]-=v*wb;P[b+2]-=o*wb}}
    // round the pole, not through it
    for(let j=0;j<=ny;j++){const p=id(0,j)*3;if(P[p]<.03)P[p]=.03}};
  return{nx,ny,P,N,at(t){if(now===null||t<now-1e-6||t>now+.6){now=Math.floor((t-3.5)*rate)/rate;begin(now)}while(now+dt<=t+1e-6){now+=dt;step(now)}return P}};
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
// The flag as it is now (src/wind-far.js draws it): heavy worn cloth with a few rips in the free end. The air that runs along a curved cloth pushes its crests outwards (slender body theory: -m(d/dt+U d/dx)^2 z),
// that is what makes a real flag flutter: waves are born near the pole, run along it, grow and whip at the free end. Nothing here is a drawn wave.
//   const F=flagCloth({w,h,wind:(t)=>[vx,vy,vz],rips:[[row,cells],...]});  F.at(t) -> F.pos, F.nor (fine net F.cols x F.rows, for drawing), F.shade (0..1 = how much sun reaches the point past the other folds)
//   small steps go on from where the cloth is; after a jump of more than a second it starts again 3 s earlier; F.skip(t) = nobody looks
export function flagCloth({w=2.3,h=1.55,nx=27,ny=18,wind,rips=[[5,2],[12,3]],rate=160,passes=2,lift=[1,.34,.40,.42]/* pushed flat, lifted, unrest of the wind, air that has to go round the bends */,sun=[.949,.242,.202],sigma=.30,rho=1.03,pinned=[0,.36,.70,1],hoist=()=>[0,0,0]}={}){
  const dx=w/nx,dy=h/ny,W=nx+1,base=W*(ny+1),low=new Map;let N=base;for(const[j,k]of rips)for(let i=nx-k+1;i<=nx;i++)low.set(j*W+i,N++); // below a rip the row stands once more
  const top=(i,j)=>low.get(j*W+i)??j*W+i,bot=(i,j)=>j*W+i;    // corner of the cell under row j, corner of the cell above row j
  const P=new Float64Array(N*3),Q=new Float64Array(N*3),F=new Float64Array(N*3),M=new Float64Array(N).fill(1),S0=new Float64Array(N);
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){S0[j*W+i]=i;const l=low.get(j*W+i);if(l)S0[l]=i}
  // ---- threads: along, down, slanting (soft: cloth gives there), and two cells apart (stiffness against bending; double cloth at the seams is stiffer)
  const C=[],seen=new Set,add=(a,b,l,k)=>{const q=a<b?a*N+b:b*N+a;if(a===b||seen.has(q))return;seen.add(q);C.push([a,b,l,k])},D=Math.hypot(dx,dy),seam=j=>j===0||j===ny?3:1;
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){if(i<nx){add(bot(i,j),bot(i+1,j),dx,1);if(j<ny)add(top(i,j),top(i+1,j),dx,1)}if(j<ny)add(top(i,j),bot(i,j+1),dy,1);if(i<nx&&j<ny){add(top(i,j),bot(i+1,j+1),D,.22);add(top(i+1,j),bot(i,j+1),D,.22)}
    if(i<nx-1){add(bot(i,j),bot(i+2,j),2*dx,.030*seam(j));if(j<ny)add(top(i,j),top(i+2,j),2*dx,.030)}if(j<ny-1&&top(i,j+1)===bot(i,j+1))add(top(i,j),bot(i,j+2),2*dy,.045)}
  const n=C.length,A=Uint32Array.from(C,c=>c[0]*3),B=Uint32Array.from(C,c=>c[1]*3),L=Float64Array.from(C,c=>c[2]),K=Float64Array.from(C,c=>c[3]);
  const pins=pinned.map(k=>Math.round(k*ny)),pin=new Map(pins.map(j=>[j*W,-j*dy]));for(const p of pin.keys())M[p]=0;const WA=Float64Array.from(C,c=>{const s=M[c[0]]+M[c[1]];return s?M[c[0]]/s:0}),WB=Float64Array.from(C,c=>{const s=M[c[0]]+M[c[1]];return s?M[c[1]]/s:0});
  // cells: four corners, and the places 3 cells before and behind on the same row, for the bend of the cloth along the wind
  const cells=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const m=3,c=Math.min(Math.max(i,m),nx-1-m+1),mid=(i,j)=>[top(i,j)*3,bot(i,j+1)*3];cells.push([top(i,j)*3,top(i+1,j)*3,bot(i,j+1)*3,bot(i+1,j+1)*3,...mid(c-m,j),...mid(c,j),...mid(Math.min(nx,c+m),j),(i+.5)*dx,(j+.5)*dy])}
  const X=cells.length,I=Uint32Array.from(cells.flatMap(c=>c.slice(0,10))),U=Float64Array.from(cells.flatMap(c=>c.slice(10)));
  const NT=(()=>{const T=new Float32Array(256*16);for(let i=0;i<T.length;i++){const s=Math.sin(i*127.1+11.7)*43758.5453;T[i]=s-Math.floor(s)-.5}return T})(),ns=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=i&255,b=(i+1)&255,c=(j&15)<<8,d=((j+1)&15)<<8;return(NT[a+c]*(1-u)+NT[b+c]*u)*(1-v)+(NT[a+d]*(1-u)+NT[b+d]*u)*v};
  const dt=1/rate,e=.9992;let now=null,turn=0,run=0;
  const begin=t=>{const v=wind(t),V=Math.hypot(v[0],v[2])||1,k=Math.min(1,V/9),a=(1-k)*.85+.08;run=0;for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++)for(const q of[bot(i,j),top(i,j)]){const s=i*dx,p=q*3;P[p]=Q[p]=s*Math.cos(a)*v[0]/V;P[p+1]=Q[p+1]=-j*dy*(1-.12*i/nx)-s*Math.sin(a);P[p+2]=Q[p+2]=s*Math.cos(a)*v[2]/V+.10*(i/nx)*Math.sin(s*3.4+j*dy*.9)}};
  const step=t=>{const[vx,vy,vz]=wind(t),V=Math.hypot(vx,vy,vz)||1,q=.5*rho*V*V/sigma,ma=rho*lift[3]/sigma,mass=1/(1+.45*ma),tr=.030*q;run+=V*dt;F.fill(0);
    for(let c=0,o=0,u_=0;c<X;c++,o+=10,u_+=2){const a=I[o],b=I[o+1],d=I[o+2],f=I[o+3];let ax=P[f]-P[a],ay=P[f+1]-P[a+1],az=P[f+2]-P[a+2],bx=P[b]-P[d],by=P[b+1]-P[d+1],bz=P[b+2]-P[d+2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=1/(Math.sqrt(x*x+y*y+z*z)||1);x*=l;y*=l;z*=l;
      const rx=vx-(P[a]+P[f]-Q[a]-Q[f]+P[b]+P[d]-Q[b]-Q[d])*.25*rate,ry=vy-(P[a+1]+P[f+1]-Q[a+1]-Q[f+1]+P[b+1]+P[d+1]-Q[b+1]-Q[d+1])*.25*rate,rz=vz-(P[a+2]+P[f+2]-Q[a+2]-Q[f+2]+P[b+2]+P[d+2]-Q[b+2]-Q[d+2])*.25*rate,vn=rx*x+ry*y+rz*z;
      // along the cloth: tangent, bend and turning speed over six cells
      const p0=I[o+4],p1=I[o+5],m0=I[o+6],m1=I[o+7],s0=I[o+8],s1=I[o+9];let tx=P[s0]+P[s1]-P[p0]-P[p1],ty=P[s0+1]+P[s1+1]-P[p0+1]-P[p1+1],tz=P[s0+2]+P[s1+2]-P[p0+2]-P[p1+2];const tl=1/(Math.sqrt(tx*tx+ty*ty+tz*tz)||1);tx*=tl;ty*=tl;tz*=tl;
      const ut=Math.max(0,rx*tx+ry*ty+rz*tz),g=1/(18*dx*dx),bend=((P[s0]+P[s1]+P[p0]+P[p1]-2*(P[m0]+P[m1]))*x+(P[s0+1]+P[s1+1]+P[p0+1]+P[p1+1]-2*(P[m0+1]+P[m1+1]))*y+(P[s0+2]+P[s1+2]+P[p0+2]+P[p1+2]-2*(P[m0+2]+P[m1+2]))*z)*g;
      const spin=((P[s0]-Q[s0]+P[s1]-Q[s1]-P[p0]+Q[p0]-P[p1]+Q[p1])*x+(P[s0+1]-Q[s0+1]+P[s1+1]-Q[s1+1]-P[p0+1]+Q[p0+1]-P[p1+1]+Q[p1+1])*y+(P[s0+2]-Q[s0+2]+P[s1+2]-Q[s1+2]-P[p0+2]+Q[p0+2]-P[p1+2]+Q[p1+2])*z)*rate/(12*dx);
      const s=U[u_],yy=U[u_+1],ed=1.5*ns((s-.62*run)*.85,yy*.7+3)+.9*ns((s-.70*run)*2.1+9,yy*1.7); // unrest that the wind brings along
      const fn=(q*(lift[0]*vn*Math.abs(vn)/(V*V)+lift[1]*vn/V+lift[2]*ed*Math.min(1,.25+s))-ma*(ut*ut*bend+2*ut*spin))*mass;
      const fx=(fn*x+tr*(rx/V))*.25,fy=(fn*y+tr*(ry/V))*.25,fz=(fn*z+tr*(rz/V))*.25;F[a]+=fx;F[a+1]+=fy;F[a+2]+=fz;F[b]+=fx;F[b+1]+=fy;F[b+2]+=fz;F[d]+=fx;F[d+1]+=fy;F[d+2]+=fz;F[f]+=fx;F[f+1]+=fy;F[f+2]+=fz}
    const k=dt*dt,G=-9.81*k,H=hoist(t);for(let i=0,p=0;i<N;i++,p+=3){if(!M[i]){P[p]=Q[p]=H[0];P[p+1]=Q[p+1]=pin.get(i)+H[1];P[p+2]=Q[p+2]=H[2];continue}for(let c=0;c<3;c++){const x=P[p+c];P[p+c]=x+(x-Q[p+c])*e+F[p+c]*k+(c===1?G:0);Q[p+c]=x}}
    for(let r=0;r<passes;r++){turn^=1;for(let u=0;u<n;u++){const i=turn?u:n-1-u,a=A[i],b=B[i],x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],l=Math.sqrt(x*x+y*y+z*z)||1e-6,g=(l-L[i])/l*K[i],wa=g*WA[i],wb=g*WB[i];P[a]+=x*wa;P[a+1]+=y*wa;P[a+2]+=z*wa;P[b]-=x*wb;P[b+1]-=y*wb;P[b+2]-=z*wb}}
    for(let j=0;j<=ny;j++){const p=j*W*3;if(P[p]<H[0]-.02)P[p]=H[0]-.02}};
  // ---- the fine net that is drawn: every cell in four, on a smooth curve through the points; at a rip the row stands twice
  const cols=nx*2+1,R=[];for(let j=0;j<ny;j++){R.push([j,0],[j,.5]);if(j===ny-1||rips.some(r=>r[0]===j+1))R.push([j,1])}const rows=R.length,pos=new Float32Array(cols*rows*3),nor=new Float32Array(cols*rows*3),uv=new Float32Array(cols*rows*2),shade=new Float32Array(cols*rows),T=new Float64Array(rows*W*3),index=[];
  R.forEach(([j,f],r)=>{for(let i=0;i<cols;i++){uv[(r*cols+i)*2]=i/(cols-1);uv[(r*cols+i)*2+1]=1-(j+f)/ny}if(f<1)for(let i=0;i<cols-1;i++){const a=r*cols+i,b=a+cols;index.push(a,b,a+1,b,b+1,a+1)}});
  const RT=R.map(([j,f])=>{const o=[];for(let i=0;i<=nx;i++){const a=top(i,j),b=bot(i,j+1),cutA=a!==bot(i,j),cutB=b!==top(i,j+1);o.push(j&&!cutA?top(i,j-1):a,a,b,j<ny-1&&!cutB?bot(i,j+2):b)}return{f,o}}),cr=(f,k)=>k===0?((2-f)*f-1)*f/2:k===1?((3*f-5)*f*f+2)/2:k===2?((4-3*f)*f+1)*f/2:(f-1)*f*f/2;
  // sun: the net seen from it, as a small picture of depths; what lies clearly behind another fold is in its shade
  const sl=Math.hypot(...sun),sd=sun.map(v=>v/sl),su=(l=>[sd[2]/l,0,-sd[0]/l])(Math.hypot(sd[0],sd[2])),sv=[sd[1]*su[2],sd[2]*su[0]-sd[0]*su[2],-sd[1]*su[0]],DN=56,depth=new Float32Array(DN*DN),SP=new Float32Array(N*3),raw=new Float32Array(N),span=2*Math.hypot(w,h)*1.02;
  const shadow=()=>{depth.fill(-1e9);const cx=w*.35,cy=-h*.6,cu=su[0]*cx,cv=sv[0]*cx+sv[1]*cy,s=DN/span*1.35;for(let i=0,p=0;i<N;i++,p+=3){const x=P[p],y=P[p+1],z=P[p+2];SP[p]=(x*su[0]+z*su[2]-cu)*s+DN/2;SP[p+1]=(x*sv[0]+y*sv[1]+z*sv[2]-cv)*s+DN/2;SP[p+2]=x*sd[0]+y*sd[1]+z*sd[2]}
    for(let c=0,o=0;c<X;c++,o+=10)for(let k=0;k<2;k++){const a=I[o+(k?3:0)],b=I[o+1],d=I[o+2],ax=SP[a],ay=SP[a+1],bx=SP[b]-ax,by=SP[b+1]-ay,cx_=SP[d]-ax,cy_=SP[d+1]-ay,D_=bx*cy_-by*cx_;if(Math.abs(D_)<1e-6)continue;const x0=Math.max(0,Math.ceil(Math.min(ax,ax+bx,ax+cx_)-.5)),x1=Math.min(DN-1,Math.floor(Math.max(ax,ax+bx,ax+cx_)+.5)),y0=Math.max(0,Math.ceil(Math.min(ay,ay+by,ay+cy_)-.5)),y1=Math.min(DN-1,Math.floor(Math.max(ay,ay+by,ay+cy_)+.5));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x-ax,py=y-ay,u=(px*cy_-py*cx_)/D_,v=(bx*py-by*px)/D_;if(u<-.12||v<-.12||u+v>1.12)continue;const z=SP[a+2]+u*(SP[b+2]-SP[a+2])+v*(SP[d+2]-SP[a+2]);if(z>depth[y*DN+x])depth[y*DN+x]=z}}
    for(let i=0,p=0;i<N;i++,p+=3){const x=SP[p],y=SP[p+1],xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi;let r=0;for(let k=0;k<4;k++){const X_=xi+(k&1),Y_=yi+(k>>1),d=X_<0||Y_<0||X_>=DN||Y_>=DN?-1e9:depth[Y_*DN+X_],o=d-SP[p+2]-.08;r+=(k&1?fx:1-fx)*(k>>1?fy:1-fy)*(o<=0?1:o>.22?0:1-o/.22)}raw[i]+=(r-raw[i])*1}};
  const draw=()=>{shadow();for(let r=0;r<rows;r++){const{f,o}=RT[r],c0=cr(f,0),c1=cr(f,1),c2=cr(f,2),c3=cr(f,3);for(let i=0;i<=nx;i++){const a=o[i*4]*3,b=o[i*4+1]*3,c=o[i*4+2]*3,d=o[i*4+3]*3,q=(r*W+i)*3;for(let k=0;k<3;k++)T[q+k]=P[a+k]*c0+P[b+k]*c1+P[c+k]*c2+P[d+k]*c3;if(1){const s=raw[o[i*4+1]]*(1-f)+raw[o[i*4+2]]*f;shade[r*cols+i*2]=s}}
      for(let i=0;i<cols;i++){const m=i>>1,q=(r*cols+i)*3,t=r*W;if(!(i&1)){const a=(t+m)*3;pos[q]=T[a];pos[q+1]=T[a+1];pos[q+2]=T[a+2]}else{const a=(t+Math.max(0,m-1))*3,b=(t+m)*3,c=b+3,d=(t+Math.min(nx,m+2))*3;for(let k=0;k<3;k++)pos[q+k]=(9*(T[b+k]+T[c+k])-T[a+k]-T[d+k])/16;shade[r*cols+i]=(shade[r*cols+i-1]+shade[r*cols+m*2+2])*.5}}}
    for(let r=0;r<rows;r++){const f=R[r][1],up=f>0?r-1:r>0&&R[r-1][1]<1?r-1:r,dn=f<1?r+1:r<rows-1&&!1&&R[r+1][1]>0?r+1:r;for(let i=0;i<cols;i++){const q=(r*cols+i)*3,a=(r*cols+Math.max(0,i-1))*3,b=(r*cols+Math.min(cols-1,i+1))*3,c=(dn*cols+i)*3,d=(up*cols+i)*3,ax=pos[b]-pos[a],ay=pos[b+1]-pos[a+1],az=pos[b+2]-pos[a+2],bx=pos[d]-pos[c],by=pos[d+1]-pos[c+1],bz=pos[d+2]-pos[c+2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=1/(Math.sqrt(x*x+y*y+z*z)||1);nor[q]=x*l;nor[q+1]=y*l;nor[q+2]=z*l}}};
  let drawn=null;const go=t=>{if(now===null||t<now-1e-6||t>now+1){now=Math.floor((t-3)*rate)/rate;begin(now)}while(now+dt<=t+1e-6){now+=dt;step(now)}};
  return{cols,rows,pos,nor,uv,shade,index,P,N,W,nx,ny,end:()=>[P[(Math.round(ny/2)*W+nx)*3],P[(Math.round(ny/2)*W+nx)*3+1]-P[Math.round(ny/2)*W*3+1],P[(Math.round(ny/2)*W+nx)*3+2]],
    at(t){go(t);if(drawn!==now){draw();drawn=now}return pos},step:go,
    lazy(t,draws){if(now===null||t<now||t>now+1){go(t)}else if(t-now>=dt){now=Math.floor((t+1e-6)*rate)/rate;step(now)}if(draws){draw();drawn=now}return pos}/* ten points high, seen with the naked eye: one step for a picture, in slow motion; the wind itself is that of t */,
    skip(t){if(now!==null&&t>now+1)now=Math.floor((t-1)*rate)/rate}/* nobody looks: when he comes back only the last second is worked out, from the cloth as it was */}}
