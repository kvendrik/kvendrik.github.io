// z-buffer of triangles: which triangle is seen at each pixel. V: x,y (pixels), w=1/depth. near = largest w
#include <math.h>
#include <stddef.h>
#include <stdint.h>
void ras(int W,int H,const double*V,const int32_t*I,int nt,int id0,float*Z,int32_t*D){
 for(int t=0;t<nt;t++){const double*a=V+3*I[3*t],*b=V+3*I[3*t+1],*c=V+3*I[3*t+2];if(a[2]<=0||b[2]<=0||c[2]<=0)continue;
  double ar=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(fabs(ar)<1e-12)continue;
  double x0=fmin(a[0],fmin(b[0],c[0])),x1=fmax(a[0],fmax(b[0],c[0])),y0=fmin(a[1],fmin(b[1],c[1])),y1=fmax(a[1],fmax(b[1],c[1]));
  int X0=x0<0?0:(int)ceil(x0-.5),X1=x1>=W?W-1:(int)floor(x1-.5),Y0=y0<0?0:(int)ceil(y0-.5),Y1=y1>=H?H-1:(int)floor(y1-.5);if(X0<0)X0=0;if(Y0<0)Y0=0;
  double i=1/ar;for(int y=Y0;y<=Y1;y++){double py=y+.5;double l0=((b[0]-X0-.5)*(c[1]-py)-(b[1]-py)*(c[0]-X0-.5))*i,l1=((c[0]-X0-.5)*(a[1]-py)-(c[1]-py)*(a[0]-X0-.5))*i,d0=((c[1]-py)*-1+(b[1]-py))*i,d1=((a[1]-py)*-1+(c[1]-py))*i;
   for(int x=X0;x<=X1;x++,l0+=d0,l1+=d1){double l2=1-l0-l1;if(l0<-1e-9||l1<-1e-9||l2<-1e-9)continue;float w=(float)(l0*a[2]+l1*b[2]+l2*c[2]);size_t k=(size_t)y*W+x;if(w>Z[k]){Z[k]=w;D[k]=id0+t;}}}}
}
