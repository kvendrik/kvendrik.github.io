# the station for the naked eye (few triangles, `wide`) against the full one with the full picture: python farview.py out.jpg "x,y,z" fov
from kit import *
import cv2,sys
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
out,e,fov=sys.argv[1:4]; cam=np.array([float(t) for t in e.split(',')]); fov=float(fov); J=json.load(open(DST+'station2.json')); b=gzip.decompress(open(DST+'station2.bin','rb').read()); A=lambda t,r:np.frombuffer(b,t,r[1],r[0]); W,H=1688,780
def g(q): return A(np.uint16,q['p']).reshape(-1,4)[:,:3]/65535.*(np.array(q['max'])-q['min'])+q['min'],A(np.uint32 if q['big'] else np.uint16,q['i']).reshape(-1,3).astype(np.int32)
P=parts(); old=[(P[k]['P'],P[k]['I']) for k in('things','snow','concrete','ground')]; T=np.array(S['points']['station']); f=T-cam; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f); F=H/2/np.tan(np.radians(fov/2))
cut=lambda P,I:(P,I[~((np.linalg.norm(P[I].mean(1)-np.array(S['points']['cat']),axis=1)<6.4))])
def view(parts_,pic,scale,ss=3):
    Z=np.zeros((H*ss,W*ss),np.float32); D=np.full(Z.shape,-1,np.int32); 
    for p,i in parts_: d=p-cam; z=d@f; w=np.where(z>1,1/np.maximum(z,1),0); ras(W*ss,H*ss,np.stack([(W/2+d@r*w*F)*ss,(H/2-d@u*w*F)*ss,w],1),i,Z,D)
    yy,xx=np.mgrid[0:H*ss,0:W*ss]; ray=f+r*(((xx+.5)/ss-W/2)/F)[...,None]-u*(((yy+.5)/ss-H/2)/F)[...,None]; X=cam+ray/np.maximum(Z,1e-6)[...,None]; q=proj(X.reshape(-1,3)).reshape(H*ss,W*ss,3); h,w=pic.shape[:2]; x=((q[...,0]/W0-.5)/scale+.5)*w-.5; y=((q[...,1]/H0-.5)/scale+.5)*h-.5
    c=cv2.remap(pic,x.astype(np.float32),y.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); c[D<0]=(90,60,60); return cv2.resize(c,(W,H),interpolation=cv2.INTER_AREA),cv2.resize((D>=0).astype(np.float32),(W,H),interpolation=cv2.INTER_AREA)
rgb=lambda n:np.asarray(Image.open(n+'.webp').convert('RGB')); full=rgb(SRC+'matte_w')
a,ma=view([cut(*o) for o in old],full,2.4); L=[g(J['far'])]; b1,mb=view(L,rgb(DST+'wide'),2.4); c1,_=view(L,rgb(DST+'wide_s'),2.4); print('outline differs, points:',np.abs(ma-mb).sum().round(1),'of',ma.sum().round())
d=np.abs(ma-mb)>.5; yy,xx=np.nonzero(d); print('rows',np.percentile(yy,[0,5,50,95,100]),'columns',np.percentile(xx,[0,5,50,95,100])); y0,y1,x0,x1=250,560,560,1160; Image.fromarray(np.concatenate([cv2.resize(t[y0:y1,x0:x1],None,fx=2.4,fy=2.4,interpolation=cv2.INTER_CUBIC) for t in(a,b1,c1)])).save(out,quality=92)
