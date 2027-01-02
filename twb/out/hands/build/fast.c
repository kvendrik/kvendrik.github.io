// small helpers: uv rasteriser, distance to a polyline, box blur, fill of empty texels. gcc -O3 -march=native -shared -fPIC -o ../work/fast.so fast.c -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
#define MX(a,b) ((a)>(b)?(a):(b))
#define MN(a,b) ((a)<(b)?(a):(b))
void raster(int nt,const float*uv,int W,int H,int*tri,float*b1,float*b2){
 for(int t=0;t<nt;t++){const float*u=uv+6*t;double x0=u[0]*W-.5,y0=(1-u[1])*H-.5,x1=u[2]*W-.5,y1=(1-u[3])*H-.5,x2=u[4]*W-.5,y2=(1-u[5])*H-.5;
  double D=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(fabs(D)<1e-9)continue;
  int a=MX(0,floor(MN(x0,MN(x1,x2)))-1),b=MN(W-1,ceil(MX(x0,MX(x1,x2)))+1),c=MX(0,floor(MN(y0,MN(y1,y2)))-1),d=MN(H-1,ceil(MX(y0,MX(y1,y2)))+1);
  double L=sqrt(fabs(D)),e=1e-4;for(int y=c;y<=d;y++)for(int x=a;x<=b;x++){double l1=((x-x0)*(y2-y0)-(x2-x0)*(y-y0))/D,l2=((x1-x0)*(y-y0)-(x-x0)*(y1-y0))/D;
   if(l1>=-e&&l2>=-e&&l1+l2<=1+e){long i=(long)y*W+x;tri[i]=t;b1[i]=l1;b2[i]=l2;}}}}
void polydist(long n,const float*x,const float*y,int m,const float*px,const float*py,int closed,float*d,float*t){
 int k=closed?m:m-1;float*L=malloc(sizeof(float)*(k+1));L[0]=0;for(int i=0;i<k;i++){int j=(i+1)%m;L[i+1]=L[i]+hypotf(px[j]-px[i],py[j]-py[i]);}
 for(long q=0;q<n;q++){float bd=1e18,bt=0,bs=1;for(int i=0;i<k;i++){int j=(i+1)%m;float ax=px[i],ay=py[i],dx=px[j]-ax,dy=py[j]-ay,wx=x[q]-ax,wy=y[q]-ay,l=dx*dx+dy*dy+1e-20f,s=(wx*dx+wy*dy)/l;s=s<0?0:s>1?1:s;float ex=wx-s*dx,ey=wy-s*dy,e=ex*ex+ey*ey;
   if(e<bd){bd=e;bt=L[i]+s*(L[i+1]-L[i]);bs=(dx*wy-dy*wx)>=0?1:-1;}}
  if(closed){int c=0;for(int i=0,j=m-1;i<m;j=i++)if((py[i]>y[q])!=(py[j]>y[q])&&x[q]<(px[j]-px[i])*(y[q]-py[i])/(py[j]-py[i])+px[i])c=!c;bs=c?1:-1;}
  d[q]=sqrtf(bd)*bs;t[q]=bt;}free(L);}
// blur that only looks at valid texels (m), separable box, r texels, n times
void mblur(int W,int H,const unsigned char*m,float*a,int r,int n){float*s=malloc(sizeof(float)*MX(W,H)),*w=malloc(sizeof(float)*MX(W,H));float*mm=malloc(sizeof(float)*(long)W*H),*o=malloc(sizeof(float)*(long)W*H);
 for(long i=0;i<(long)W*H;i++){mm[i]=m?m[i]:1;o[i]=a[i]*mm[i];}
 for(int it=0;it<n;it++)for(int ax=0;ax<2;ax++){int A=ax?W:H,B=ax?H:W;long sa=ax?1:W,sb=ax?W:1;for(int u=0;u<A;u++){double v=0,g=0;for(int k=0;k<=r&&k<B;k++){v+=o[u*sb*0+u*(ax?1:W)+(long)k*(ax?W:1)];g+=mm[u*(long)(ax?1:W)+(long)k*(ax?W:1)];}
   long base=u*(long)(ax?1:W),st=ax?W:1;for(int k=0;k<B;k++){s[k]=v;w[k]=g;if(k+r+1<B){v+=o[base+(k+r+1)*st];g+=mm[base+(k+r+1)*st];}if(k-r>=0){v-=o[base+(k-r)*st];g-=mm[base+(k-r)*st];}}
   for(int k=0;k<B;k++){o[base+k*st]=s[k]/(2*r+1);mm[base+k*st]=w[k]/(2*r+1);}}}
 for(long i=0;i<(long)W*H;i++)a[i]=mm[i]>1e-5?o[i]/mm[i]:0;free(s);free(w);free(mm);free(o);}
// grow colours outwards into empty texels, c channels
void grow(int W,int H,unsigned char*m,float*a,int c,int n){int*q=malloc(sizeof(int)*(long)W*H);long qn=0;unsigned char*k=malloc((long)W*H);
 for(int it=0;it<n;it++){memcpy(k,m,(long)W*H);qn=0;for(int y=0;y<H;y++)for(int x=0;x<W;x++){long i=(long)y*W+x;if(k[i])continue;float s[8]={0};int g=0;for(int e=-1;e<=1;e++)for(int f=-1;f<=1;f++){int X=x+f,Y=y+e;if(X<0||Y<0||X>=W||Y>=H)continue;long j=(long)Y*W+X;if(k[j]){g++;for(int h=0;h<c;h++)s[h]+=a[j*c+h];}}
   if(g){for(int h=0;h<c;h++)a[i*c+h]=s[h]/g;m[i]=1;qn++;}}if(!qn)break;}free(q);free(k);}
// screen rasteriser with depth, perspective-correct barycentrics. v: x,y in pixels, w = distance along the view
void zraster(int nt,const int*F,const float*v,int W,int H,int*tri,float*b1,float*b2,float*z){
 for(int t=0;t<nt;t++){const float*A=v+3*F[3*t],*B=v+3*F[3*t+1],*C=v+3*F[3*t+2];if(A[2]<.01||B[2]<.01||C[2]<.01)continue;double x0=A[0],y0=A[1],x1=B[0],y1=B[1],x2=C[0],y2=C[1];
  double D=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(fabs(D)<1e-9)continue;int a=MX(0,floor(MN(x0,MN(x1,x2)))),b=MN(W-1,ceil(MX(x0,MX(x1,x2)))),c=MX(0,floor(MN(y0,MN(y1,y2)))),d=MN(H-1,ceil(MX(y0,MX(y1,y2))));
  for(int y=c;y<=d;y++)for(int x=a;x<=b;x++){double l1=((x-x0)*(y2-y0)-(x2-x0)*(y-y0))/D,l2=((x1-x0)*(y-y0)-(x-x0)*(y1-y0))/D,l0=1-l1-l2;if(l1<0||l2<0||l0<0)continue;double iw=l0/A[2]+l1/B[2]+l2/C[2],w=1/iw;long i=(long)y*W+x;if(w<z[i]){z[i]=w;tri[i]=t;b1[i]=l1/B[2]*w;b2[i]=l2/C[2]*w;}}}}
// signed distance to a closed triangle mesh, brute force; the sign is the winding number. T: 9 doubles per triangle
void trisdf(int nt,const double*T,int n,const double*P,double*o){
 for(int q=0;q<n;q++){double px=P[3*q],py=P[3*q+1],pz=P[3*q+2],bd=1e18,wn=0;
  for(int t=0;t<nt;t++){const double*A=T+9*t;double a[3]={A[0]-px,A[1]-py,A[2]-pz},b[3]={A[3]-px,A[4]-py,A[5]-pz},c[3]={A[6]-px,A[7]-py,A[8]-pz};
   double la=sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]),lb=sqrt(b[0]*b[0]+b[1]*b[1]+b[2]*b[2]),lc=sqrt(c[0]*c[0]+c[1]*c[1]+c[2]*c[2]);
   double cr[3]={b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0]},ab=a[0]*b[0]+a[1]*b[1]+a[2]*b[2],bc=b[0]*c[0]+b[1]*c[1]+b[2]*c[2],ca=a[0]*c[0]+a[1]*c[1]+a[2]*c[2];
   wn+=2*atan2(a[0]*cr[0]+a[1]*cr[1]+a[2]*cr[2],la*lb*lc+ab*lc+bc*la+ca*lb);
   double e0[3],e1[3];for(int k=0;k<3;k++){e0[k]=b[k]-a[k];e1[k]=c[k]-a[k];}
   double A0=e0[0]*e0[0]+e0[1]*e0[1]+e0[2]*e0[2],B0=e0[0]*e1[0]+e0[1]*e1[1]+e0[2]*e1[2],C0=e1[0]*e1[0]+e1[1]*e1[1]+e1[2]*e1[2],D0=e0[0]*a[0]+e0[1]*a[1]+e0[2]*a[2],E0=e1[0]*a[0]+e1[1]*a[1]+e1[2]*a[2],de=A0*C0-B0*B0,d;
   double s=(B0*E0-C0*D0),u=(B0*D0-A0*E0);
   if(de>1e-24&&s>=0&&u>=0&&s+u<=de){s/=de;u/=de;d=0;for(int k=0;k<3;k++){double v=a[k]+s*e0[k]+u*e1[k];d+=v*v;}}
   else{const double*V[3]={a,b,c};d=1e18;for(int k=0;k<3;k++){const double*p=V[k],*r=V[(k+1)%3];double x=r[0]-p[0],y=r[1]-p[1],z=r[2]-p[2],h=-(p[0]*x+p[1]*y+p[2]*z)/(x*x+y*y+z*z+1e-30);h=h<0?0:h>1?1:h;double X=p[0]+h*x,Y=p[1]+h*y,Z=p[2]+h*z,m=X*X+Y*Y+Z*Z;if(m<d)d=m;}}
   if(d<bd)bd=d;}
  o[q]=sqrt(bd)*(fabs(wn)>6.283185307?-1:1);}}
