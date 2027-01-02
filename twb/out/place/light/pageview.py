# the picture pages against the full painting, worked out like the shader does it: python pageview.py out.jpg scope_s 1266x585 fov  x,y[,layer] ...   (x,y = points of the full picture, middle of the view)
from kit import *
import cv2,sys
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
out,name,wh,fov=sys.argv[1:5]; W,H=map(int,wh.split('x')); fov=float(fov); J=json.load(open(DST+'station2.json')); q=J['pages'][name]; b=gzip.decompress(open(DST+'station2.bin','rb').read()); T=np.frombuffer(b,np.uint8,q['t'][1],q['t'][0]).reshape(q['table'][1],q['table'][0],4); A=np.asarray(Image.open(DST+name+'.webp').convert('RGB'),np.float32); NC,NR=q['pages']
mip=[A]; [mip.append(cv2.resize(mip[-1],(mip[-1].shape[1]//2,mip[-1].shape[0]//2),interpolation=cv2.INTER_AREA)) for _ in range(2)]
rgb=lambda n:np.asarray(Image.open(SRC+n+'.webp').convert('RGB'))
def shader(k,x,y,step):
    w,h=q['size'][k]; x=np.clip(x,.5,w-.5); y=np.clip(y,.5,h-.5); cx=np.floor(x/120).astype(int); cy=np.floor(y/120).astype(int); e=T[cy+q['rows'][k],cx].astype(int); n=2.**e[...,2]; ax=e[...,0]*132+6+(x-np.floor(cx/n)*n*120)/n; ay=e[...,1]*132+6+(y-np.floor(cy/n)*n*120)/n; l=np.clip(np.log2(step)-e[...,2],0,2); l0=np.floor(l).astype(int); f=(l-l0)[...,None]; s=lambda L:np.stack([cv2.remap(mip[min(m,2)],(ax/2**m-.5).astype(np.float32),(ay/2**m-.5).astype(np.float32),cv2.INTER_LINEAR) for m in range(3)])[np.clip(L,0,2),np.arange(H)[:,None],np.arange(W)[None]]; return s(l0)*(1-f)+s(l0+1)*f
rows=[]
AB=np.concatenate([rgb('matte_a'),rgb('matte_b')],1); D=rgb('matte_d')
for v in sys.argv[5:]:
    a=[float(t) for t in v.split(',')]; k=int(a[2]) if len(a)>2 else 0; step=2*np.tan(np.radians(fov/2))/H/(2*TW)*16384 if k==0 else fov/H*(4896/28.4 if k==1 else 600); X,Y=np.meshgrid(a[0]+(np.arange(W)+.5-W/2)*step,a[1]+(np.arange(H)+.5-H/2)*step); n=shader(k,X,Y,step)
    if k==0:
        o=cv2.remap(cv2.GaussianBlur(AB[max(0,int(Y.min()/2)-8):int(Y.max()/2)+8,max(0,int(X.min()/2)-8):int(X.max()/2)+8],(0,0),max(.01,.45*step/2)) if step>2.4 else AB[max(0,int(Y.min()/2)-8):int(Y.max()/2)+8,max(0,int(X.min()/2)-8):int(X.max()/2)+8],(X/2-.5-max(0,int(X.min()/2)-8)).astype(np.float32),(Y/2-.5-max(0,int(Y.min()/2)-8)).astype(np.float32),cv2.INTER_LINEAR).astype(np.float32); u=X/16384; w=1-Y/6976
        for u0,v0,u1,v1,x0,y0,x1,y1 in E['patches']:
            s=(u-u0)/(u1-u0); t=(w-v0)/(v1-v0); e=np.minimum(s*(1-s),t*(1-t)); m=np.clip((e-.002)/.018,0,1)[...,None]; p=cv2.remap(D,((x0+s*(x1-x0))*D.shape[1]-.5).astype(np.float32),((1-(y0+t*(y1-y0)))*D.shape[0]-.5).astype(np.float32),cv2.INTER_LINEAR); o=o*(1-m)+p*m
    else: o=n
    rows.append(np.concatenate([o,n],1)); print(v,'difference',np.sqrt(((o-n)**2).mean()).round(2))
Image.fromarray(np.clip(np.concatenate(rows),0,255).astype(np.uint8)).save(out,quality=92)
