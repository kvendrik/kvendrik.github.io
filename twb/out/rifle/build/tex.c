// texel work for paint.py: raster, noise, blur, normal encoding
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#define FR(i,n) for(int64_t i=0;i<(n);i++)
static inline uint32_t h3(int x,int y,int z,uint32_t s){uint32_t h=s*374761393u+(uint32_t)x*668265263u+(uint32_t)y*2147483647u*3u+(uint32_t)z*1274126177u;h^=h>>15;h*=2246822519u;h^=h>>13;h*=3266489917u;h^=h>>16;return h;}
static inline float r01(uint32_t h){return (h&0xffffff)/16777216.f;}
static inline float gr(uint32_t h,float x,float y,float z){h&=15;float u=h<8?x:y,v=h<4?y:(h==12||h==14)?x:z;return((h&1)?-u:u)+((h&2)?-v:v);}
static float perlin(float x,float y,float z,uint32_t s){int X=floorf(x),Y=floorf(y),Z=floorf(z);x-=X;y-=Y;z-=Z;float u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),w=z*z*z*(z*(z*6-15)+10);
#define L(a,b,t) ((a)+(t)*((b)-(a)))
#define C(i,j,k) gr(h3(X+i,Y+j,Z+k,s),x-i,y-j,z-k)
return L(L(L(C(0,0,0),C(1,0,0),u),L(C(0,1,0),C(1,1,0),u),v),L(L(C(0,0,1),C(1,0,1),u),L(C(0,1,1),C(1,1,1),u),v),w);}
void fbm(int64_t n,const float*P,float fx,float fy,float fz,int oct,float gain,uint32_t seed,float*o){
#pragma omp parallel for schedule(static,4096)
FR(i,n){float a=1,s=0,t=0,x=P[3*i]*fx,y=P[3*i+1]*fy,z=P[3*i+2]*fz;for(int k=0;k<oct;k++){s+=a*perlin(x+k*17.3f,y+k*5.7f,z-k*9.1f,seed+k);t+=a*a;a*=gain;x*=2.03f;y*=2.03f;z*=2.03f;}o[i]=s/sqrtf(t)*1.9f;}} // about unit spread
void worley(int64_t n,const float*P,float f,uint32_t seed,float*d1,float*d2,float*id){
#pragma omp parallel for schedule(static,4096)
FR(i,n){float x=P[3*i]*f,y=P[3*i+1]*f,z=P[3*i+2]*f;int X=floorf(x),Y=floorf(y),Z=floorf(z);float a=9,b=9,c=0;for(int p=-1;p<2;p++)for(int q=-1;q<2;q++)for(int r=-1;r<2;r++){uint32_t h=h3(X+p,Y+q,Z+r,seed);float dx=X+p+r01(h)-x,dy=Y+q+r01(h*2654435761u)-y,dz=Z+r+r01(h*40503u+12345u)-z;float d=dx*dx+dy*dy+dz*dz;if(d<a){b=a;a=d;c=r01(h*69069u+1);}else if(d<b)b=d;}d1[i]=sqrtf(a);d2[i]=sqrtf(b);id[i]=c;}}
// which triangle covers each texel (row 0 = v 0); then grown by `grow` texels
void raster(int N,int64_t nt,const float*uv,int32_t*T,int grow){FR(i,(int64_t)N*N)T[i]=-1;
FR(t,nt){const float*q=uv+6*t;float ax=q[0]*N-.5f,ay=q[1]*N-.5f,bx=q[2]*N-.5f,by=q[3]*N-.5f,cx=q[4]*N-.5f,cy=q[5]*N-.5f;float d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(fabsf(d)<1e-9f)continue;
int x0=ceilf(fminf(ax,fminf(bx,cx))),x1=floorf(fmaxf(ax,fmaxf(bx,cx))),y0=ceilf(fminf(ay,fminf(by,cy))),y1=floorf(fmaxf(ay,fmaxf(by,cy)));if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=N)x1=N-1;if(y1>=N)y1=N-1;
for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float u=((x-ax)*(cy-ay)-(cx-ax)*(y-ay))/d,v=((bx-ax)*(y-ay)-(x-ax)*(by-ay))/d;if(u>=-1e-4f&&v>=-1e-4f&&u+v<=1.0001f)T[(int64_t)y*N+x]=t;}}
int32_t*S=malloc(4l*N*N);for(int g=0;g<grow;g++){memcpy(S,T,4l*N*N);
#pragma omp parallel for
for(int y=0;y<N;y++)for(int x=0;x<N;x++){int64_t i=(int64_t)y*N+x;if(S[i]>=0)continue;static const int o[8][2]={{1,0},{-1,0},{0,1},{0,-1},{1,1},{-1,1},{1,-1},{-1,-1}};for(int k=0;k<8;k++){int a=x+o[k][0],b=y+o[k][1];if(a<0||b<0||a>=N||b>=N)continue;int32_t t=S[(int64_t)b*N+a];if(t>=0){T[i]=t;break;}}}}free(S);}
// attributes for the listed texels: position, normal, frame rows
void attrs(int N,int64_t n,const int64_t*ix,const int32_t*T,const float*uv,const float*pos,const float*nrm,float*P,float*Nn,float*Tt,float*Bb,float*out){
#pragma omp parallel for schedule(static,4096)
FR(i,n){int64_t c=ix[i];int32_t t=T[c];float px=c%N,py=c/N;const float*q=uv+6l*t,*p=pos+9l*t,*m=nrm+9l*t;float ax=q[0]*N-.5f,ay=q[1]*N-.5f,bx=q[2]*N-.5f,by=q[3]*N-.5f,cx=q[4]*N-.5f,cy=q[5]*N-.5f,d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
float u=((px-ax)*(cy-ay)-(cx-ax)*(py-ay))/d,v=((bx-ax)*(py-ay)-(px-ax)*(by-ay))/d,w=1-u-v;float nn[3],e1[3],e2[3];for(int k=0;k<3;k++){P[3*i+k]=w*p[k]+u*p[3+k]+v*p[6+k];e1[k]=p[3+k]-p[k];e2[k]=p[6+k]-p[k];}
float uu=fminf(1,fmaxf(0,u)),vv=fminf(1,fmaxf(0,v));if(uu+vv>1){float s=uu+vv;uu/=s;vv/=s;}w=1-uu-vv;for(int k=0;k<3;k++)nn[k]=w*m[k]+uu*m[3+k]+vv*m[6+k];float l=1/sqrtf(nn[0]*nn[0]+nn[1]*nn[1]+nn[2]*nn[2]+1e-20f);for(int k=0;k<3;k++)Nn[3*i+k]=nn[k]*=l;
#define X(a,b,r) r[0]=a[1]*b[2]-a[2]*b[1];r[1]=a[2]*b[0]-a[0]*b[2];r[2]=a[0]*b[1]-a[1]*b[0]
float q1p[3],q0p[3];X(e2,nn,q1p);X(nn,e1,q0p);float s0x=q[2]-q[0],s0y=q[3]-q[1],s1x=q[4]-q[0],s1y=q[5]-q[1],TT=0,BB=0;for(int k=0;k<3;k++){Tt[3*i+k]=q1p[k]*s0x+q0p[k]*s1x;Bb[3*i+k]=q1p[k]*s0y+q0p[k]*s1y;TT+=Tt[3*i+k]*Tt[3*i+k];BB+=Bb[3*i+k]*Bb[3*i+k];}float s=1/sqrtf(fmaxf(TT,BB)+1e-30f);for(int k=0;k<3;k++){Tt[3*i+k]*=s;Bb[3*i+k]*=s;}
if(out){float A3[3];X(e1,e2,A3);out[i]=fabsf(d)/ (sqrtf(A3[0]*A3[0]+A3[1]*A3[1]+A3[2]*A3[2])+1e-9f);}}} // texels^2 per mm^2
// want: world normals. result: tangent space code -1..1
void encode(int64_t n,const float*Nn,const float*T,const float*B,const float*want,float*o){
#pragma omp parallel for schedule(static,4096)
FR(i,n){const float*a=T+3*i,*b=B+3*i,*c=Nn+3*i,*w=want+3*i;float bc[3],ca[3],ab[3];X(b,c,bc);X(c,a,ca);X(a,b,ab);float d=a[0]*bc[0]+a[1]*bc[1]+a[2]*bc[2];if(fabsf(d)<1e-6f){o[3*i]=o[3*i+1]=0;o[3*i+2]=1;continue;}
float x=(w[0]*bc[0]+w[1]*bc[1]+w[2]*bc[2])/d,y=(w[0]*ca[0]+w[1]*ca[1]+w[2]*ca[2])/d,z=(w[0]*ab[0]+w[1]*ab[1]+w[2]*ab[2])/d;if(z<.08f)z=.08f;float l=1/sqrtf(x*x+y*y+z*z);o[3*i]=x*l;o[3*i+1]=y*l;o[3*i+2]=z*l;}}
// bump: tilt the wanted normals by the slope of height h (mm). full-size images, texels only look at neighbours whose surface point is close by
void bump(int N,int64_t n,const int64_t*ix,const int32_t*slot,const float*P,const float*h,float k,float*want){
#pragma omp parallel for schedule(static,4096)
FR(i,n){int64_t c=ix[i];int x=c%N,y=c/N;float g[3]={0,0,0};int ok=0;const float*nn=want+3*i;float M[2][3],H[2];int have=0;
for(int a=0;a<2;a++){int32_t p=-1,q=-1;if(a==0){if(x+1<N)p=slot[c+1];if(x)q=slot[c-1];}else{if(y+1<N)p=slot[c+N];if(y)q=slot[c-N];}if(p<0)p=i;if(q<0)q=i;if(p==q)continue;float d[3],L2=0;for(int j=0;j<3;j++){d[j]=P[3l*p+j]-P[3l*q+j];L2+=d[j]*d[j];}if(L2<1e-10f||L2>4.f)continue;for(int j=0;j<3;j++)M[have][j]=d[j]/L2;H[have]=(h[p]-h[q]);if(fabsf(H[have])>.6f)H[have]=0;for(int j=0;j<3;j++)g[j]+=M[have][j]*H[have];have++;}
if(have){float dn=g[0]*nn[0]+g[1]*nn[1]+g[2]*nn[2],r[3],l=0;for(int j=0;j<3;j++){r[j]=nn[j]-k*(g[j]-dn*nn[j]);l+=r[j]*r[j];}l=1/sqrtf(l);for(int j=0;j<3;j++)want[3*i+j]=r[j]*l;}}}
// blur inside islands only: separable box, a few rounds
void blur(int N,float*im,const uint8_t*ok,int r,int rounds){float*t=malloc(4l*N*N);for(int k=0;k<rounds;k++)for(int dir=0;dir<2;dir++){
#pragma omp parallel for
for(int y=0;y<N;y++){for(int x=0;x<N;x++){int64_t i=dir?(int64_t)x*N+y:(int64_t)y*N+x;t[i]=0;if(!ok[i])continue;float s=0;int c=0;for(int d=0;d<=r;d++){int a=x+d;if(a>=N)break;int64_t j=dir?(int64_t)a*N+y:(int64_t)y*N+a;if(!ok[j])break;s+=im[j];c++;}for(int d=1;d<=r;d++){int a=x-d;if(a<0)break;int64_t j=dir?(int64_t)a*N+y:(int64_t)y*N+a;if(!ok[j])break;s+=im[j];c++;}t[i]=s/c;}}memcpy(im,t,4l*N*N);}free(t);}
/* distance in mm from every texel to the nearest edge point whose faces look roughly the same way; grid search, capped */
void edist(int64_t n,const float*P,const float*Nn,int64_t m,const float*Q,const float*Na,const float*Nb,float cap,float*out){
  float cell=2.0f,lo[3]={1e9f,1e9f,1e9f},hi[3]={-1e9f,-1e9f,-1e9f};
  for(int64_t i=0;i<m;i++)for(int k=0;k<3;k++){float q=Q[3*i+k]; if(q<lo[k])lo[k]=q; if(q>hi[k])hi[k]=q;}
  int D[3]; for(int k=0;k<3;k++)D[k]=(int)((hi[k]-lo[k])/cell)+1; int64_t nc=(int64_t)D[0]*D[1]*D[2];
  int*head=malloc(nc*sizeof(int)),*nxt=malloc(m*sizeof(int)); for(int64_t i=0;i<nc;i++)head[i]=-1;
  for(int64_t i=0;i<m;i++){int c[3]; for(int k=0;k<3;k++){c[k]=(int)((Q[3*i+k]-lo[k])/cell); if(c[k]>=D[k])c[k]=D[k]-1;} int64_t j=((int64_t)c[2]*D[1]+c[1])*D[0]+c[0]; nxt[i]=head[j]; head[j]=(int)i;}
  int R=(int)(cap/cell)+1;
#pragma omp parallel for schedule(dynamic,4096)
  for(int64_t i=0;i<n;i++){ const float*p=P+3*i,*v=Nn+3*i; float best=cap*cap; int c[3]; for(int k=0;k<3;k++)c[k]=(int)floorf((p[k]-lo[k])/cell);
    for(int r=0;r<=R;r++){ if(r>0&&best<=(r-1)*(r-1)*cell*cell)break;
      for(int z=c[2]-r;z<=c[2]+r;z++){ if(z<0||z>=D[2])continue; for(int y=c[1]-r;y<=c[1]+r;y++){ if(y<0||y>=D[1])continue; int full=(abs(z-c[2])==r||abs(y-c[1])==r); for(int x=c[0]-r;x<=c[0]+r;x+=(full||r==0)?1:2*r){ if(x<0||x>=D[0])continue;
        for(int j=head[((int64_t)z*D[1]+y)*D[0]+x];j>=0;j=nxt[j]){ const float*q=Q+3*j; float a=q[0]-p[0],b=q[1]-p[1],e=q[2]-p[2],d=a*a+b*b+e*e; if(d<best){ const float*s=Na+3*j,*t=Nb+3*j; if(s[0]*v[0]+s[1]*v[1]+s[2]*v[2]>.35f||t[0]*v[0]+t[1]*v[1]+t[2]*v[2]>.35f)best=d; } } } } } }
    out[i]=sqrtf(best); }
  free(head);free(nxt); }
