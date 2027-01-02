// Cloth solver for the sleeves: position based (XPBD, small steps), stiff weave, creases that stay (plastic bending), self collision, an arm of two bones inside.
// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC -o ../work/cloth.so cloth.c -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef struct{float x,y,z;}V;
#define I(r,c) ((r)*N+(((c)%N+N)%N))
static float PAD=0,SOFT=0,WIDE=.35f;
// the warm layer under the jacket: cloth nearer to the arm than PAD metres is pushed out softly, so the sleeve stays full and buckles into flat facets and sharp folds instead of lying on the arm like a wet sheet
void setsoft(float a,float b,float c){PAD=a;SOFT=b;WIDE=c;}
static inline V sub(V a,V b){V c={a.x-b.x,a.y-b.y,a.z-b.z};return c;}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline void dist(V*p,const float*w,int i,int j,float L,float k,int uni){ // uni 1: only against stretch, -1: only against squeeze
  float a=w[i]+w[j];if(a==0)return;V d=sub(p[j],p[i]);float l=sqrtf(dot(d,d))+1e-12f,c=l-L;if(uni>0&&c<0)return;if(uni<0&&c>0)return;c*=k/(l*a);float s=c*w[i],t=-c*w[j];
  p[i].x+=d.x*s;p[i].y+=d.y*s;p[i].z+=d.z*s;p[j].x+=d.x*t;p[j].y+=d.y*t;p[j].z+=d.z*t;}
// radius tables along a bone: rx,rz at n equal steps
static float tab(const float*t,int n,float u){u=u<0?0:u>1?1:u;u*=n-1;int i=(int)u;if(i>n-2)i=n-2;return t[i]+(t[i+1]-t[i])*(u-i);}
// N around, R rows. P positions (R*N*3), Q old positions. lw[r*N+c] length to next row, lc[r] length to next column, bend stiffness kb, w inverse mass
// arm: A[0..2]=wrist, E elbow, S shoulder; rf/ru tables for forearm and upper arm: [rx.. , rz..] with nt entries each
void run(int N,int R,V*p,V*v,const float*w,const float*lw,const float*lc,float*rb1,float*rb2,float kb,float yield,float creep,const float*wr,const float*el,const float*sh,const float*zax,
  const float*rf,const float*ru,int nt,int steps,float dt,const float*g,float thick,float fric,float damp,V*q,const float*seam){
 int M=N*R;int*cell=malloc(sizeof(int)*M),*nx=malloc(sizeof(int)*M);const int HB=1<<18;int*head=malloc(sizeof(int)*HB);
 V a={wr[0],wr[1],wr[2]},e={el[0],el[1],el[2]},s={sh[0],sh[1],sh[2]},Z={zax[0],zax[1],zax[2]};
 V f=sub(e,a);float Lf=sqrtf(dot(f,f));f.x/=Lf;f.y/=Lf;f.z/=Lf;V u=sub(s,e);float Lu=sqrtf(dot(u,u));u.x/=Lu;u.y/=Lu;u.z/=Lu;
 #define CR(A,B) (V){A.y*B.z-A.z*B.y,A.z*B.x-A.x*B.z,A.x*B.y-A.y*B.x}
 V Xf=CR(f,Z),Xu=CR(u,Z);
 int *nb=malloc(sizeof(int)*M*24),*nn=malloc(sizeof(int)*M);
 for(int st=0;st<steps;st++){
  for(int i=0;i<M;i++){q[i]=p[i];if(w[i]>0){v[i].x=(v[i].x+g[0]*dt)*damp;v[i].y=(v[i].y+g[1]*dt)*damp;v[i].z=(v[i].z+g[2]*dt)*damp;p[i].x+=v[i].x*dt;p[i].y+=v[i].y*dt;p[i].z+=v[i].z*dt;}}
  // weave
  for(int o=0;o<2;o++)for(int r=o;r<R-1;r+=2)for(int c=0;c<N;c++)dist(p,w,I(r,c),I(r+1,c),lw[r*N+c],.95f,0);
  for(int o=0;o<2;o++)for(int r=0;r<R;r++)for(int c=o;c<N;c+=2)dist(p,w,I(r,c),I(r,c+1),lc[r],.95f,0);
  for(int r=0;r<R-1;r++)for(int c=0;c<N;c++){float L=sqrtf(lw[r*N+c]*lw[r*N+c]+lc[r]*lc[r]);dist(p,w,I(r,c),I(r+1,c+1),L,.18f,0);dist(p,w,I(r,c+1),I(r+1,c),L,.18f,0);}
  // bending: keeps every second thread crossing apart; bends beyond the yield limit stay in the cloth
  for(int r=0;r<R-2;r++)for(int c=0;c<N;c++){int i=r*N+c,j=i+2*N;float k=kb*(1+seam[c]*3);dist(p,w,i,j,rb1[i],k,-1);}
  for(int r=0;r<R;r++)for(int c=0;c<N;c++){int i=I(r,c),j=I(r,c+2);dist(p,w,i,j,rb2[i],kb*(1+seam[c]*3),-1);}
  // wider stencil: broad flat panels between the folds
  for(int r=0;r<R-6;r+=1)for(int c=(r&1);c<N;c+=2){int i=r*N+c,j=i+6*N;float L=0;for(int k=0;k<6;k++)L+=lw[(r+k)*N+c];dist(p,w,i,j,L*.975f,kb*WIDE,-1);}
  for(int r=0;r<R;r+=1)for(int c=(r&1);c<N;c+=2)dist(p,w,I(r,c),I(r,c+6),lc[r]*6*.93f,kb*WIDE,-1);
  if(creep>0&&st%4==0){
   for(int r=0;r<R-2;r++)for(int c=0;c<N;c++){int i=r*N+c;V d=sub(p[i+2*N],p[i]);float l=sqrtf(dot(d,d)),L=rb1[i];if(l<L*yield){rb1[i]+=(l/yield-L)*creep;}}
   for(int r=0;r<R;r++)for(int c=0;c<N;c++){int i=I(r,c);V d=sub(p[I(r,c+2)],p[i]);float l=sqrtf(dot(d,d)),L=rb2[i];if(l<L*yield)rb2[i]+=(l/yield-L)*creep;}}
  // cloth against cloth
  if(st%6==0){float h=thick*2.f;memset(head,-1,sizeof(int)*HB);
   #define HK(a,b,c) ((unsigned)((a)*73856093^(b)*19349663^(c)*83492791)&(HB-1))
   for(int i=0;i<M;i++){int k=HK((int)floorf(p[i].x/h),(int)floorf(p[i].y/h),(int)floorf(p[i].z/h));nx[i]=head[k];head[k]=i;cell[i]=k;}
   #pragma omp parallel for num_threads(2)
   for(int i=0;i<M;i++){int n=0,ri=i/N,ci=i%N,X=(int)floorf(p[i].x/h),Y=(int)floorf(p[i].y/h),Zc=(int)floorf(p[i].z/h);int seen[27],ns=0;
    for(int a1=-1;a1<=1;a1++)for(int b1=-1;b1<=1;b1++)for(int c1=-1;c1<=1;c1++){int k=HK(X+a1,Y+b1,Zc+c1),d0=0;for(int z=0;z<ns;z++)if(seen[z]==k)d0=1;if(d0)continue;seen[ns++]=k;
     for(int j=head[k];j>=0&&n<24;j=nx[j])if(j>i){int dr=abs(j/N-ri),dc=abs(j%N-ci);if(dc>N/2)dc=N-dc;if(dr<=2&&dc<=2)continue;V d=sub(p[j],p[i]);if(dot(d,d)<h*h*.85f)nb[i*24+n++]=j;}}
    nn[i]=n;}}
  for(int i=0;i<M;i++)for(int k=0;k<nn[i];k++){int j=nb[i*24+k];V d=sub(p[j],p[i]);float l2=dot(d,d);if(l2<thick*thick){float W=w[i]+w[j];if(W==0)continue;float l=sqrtf(l2)+1e-9f,c=(l-thick)/(l*W)*.6f;
    p[i].x+=d.x*c*w[i];p[i].y+=d.y*c*w[i];p[i].z+=d.z*c*w[i];p[j].x-=d.x*c*w[j];p[j].y-=d.y*c*w[j];p[j].z-=d.z*c*w[j];
    V vi=sub(p[i],q[i]),vj=sub(p[j],q[j]),t=sub(vj,vi);float m=.22f/W;p[i].x+=t.x*m*w[i];p[i].y+=t.y*m*w[i];p[i].z+=t.z*m*w[i];p[j].x-=t.x*m*w[j];p[j].y-=t.y*m*w[j];p[j].z-=t.z*m*w[j];}}
  // the arm inside
  for(int i=0;i<M;i++)if(w[i]>0){
   V d=sub(p[i],a);float t1=dot(d,f);float x1=dot(d,Xf),z1=dot(d,Z),h1=t1/Lf;float rx=tab(rf,nt,h1),rz=tab(rf+nt,nt,h1);float e1=1e9f,e2=1e9f;V n1={0},n2={0};
   if(t1<Lf+.0f){float k=sqrtf(x1*x1/(rx*rx)+z1*z1/(rz*rz))+1e-9f;float m=k>0?(1-1/k)*sqrtf(x1*x1+z1*z1):-rx;V n={(Xf.x*x1/rx/rx+Z.x*z1/rz/rz),(Xf.y*x1/rx/rx+Z.y*z1/rz/rz),(Xf.z*x1/rx/rx+Z.z*z1/rz/rz)};float l=sqrtf(dot(n,n))+1e-9f;n.x/=l;n.y/=l;n.z/=l;e1=m;n1=n;}
   V d2=sub(p[i],e);float t2=dot(d2,u);float x2=dot(d2,Xu),z2=dot(d2,Z),h2=t2/Lu;rx=tab(ru,nt,h2);rz=tab(ru+nt,nt,h2);
   if(t2>0){float k=sqrtf(x2*x2/(rx*rx)+z2*z2/(rz*rz))+1e-9f;e2=(1-1/k)*sqrtf(x2*x2+z2*z2);V n={(Xu.x*x2/rx/rx+Z.x*z2/rz/rz),(Xu.y*x2/rx/rx+Z.y*z2/rz/rz),(Xu.z*x2/rx/rx+Z.z*z2/rz/rz)};float l=sqrtf(dot(n,n))+1e-9f;n.x/=l;n.y/=l;n.z/=l;n2=n;}
   float r0=tab(ru,nt,0);float l3=sqrtf(dot(d2,d2))+1e-9f,e3=l3-r0*1.0f;V n3={d2.x/l3,d2.y/l3,d2.z/l3};
   float m=e1;V n=n1;if(e2<m){m=e2;n=n2;}if(e3<m){m=e3;n=n3;}
   if(PAD>0&&m<PAD&&m>=0){float k=(PAD-m)*SOFT*(2.f-m/PAD);p[i].x+=n.x*k;p[i].y+=n.y*k;p[i].z+=n.z*k;}
   if(m<0){if(m<-.004f)m=-.004f;p[i].x-=n.x*m;p[i].y-=n.y*m;p[i].z-=n.z*m;V t=sub(p[i],q[i]);float dn=dot(t,n);t.x-=n.x*dn;t.y-=n.y*dn;t.z-=n.z*dn;p[i].x-=t.x*fric;p[i].y-=t.y*fric;p[i].z-=t.z*fric;}}
  for(int i=0;i<M;i++)if(w[i]>0){v[i].x=(p[i].x-q[i].x)/dt;v[i].y=(p[i].y-q[i].y)/dt;v[i].z=(p[i].z-q[i].z)/dt;float l=sqrtf(dot(v[i],v[i]));if(l>1.5f){float k=1.5f/l;v[i].x*=k;v[i].y*=k;v[i].z*=k;}}
 }
 free(cell);free(nx);free(head);free(nb);free(nn);}
