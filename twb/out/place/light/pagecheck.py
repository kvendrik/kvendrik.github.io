# one layer of the scope sheet put together again, beside its source: python pagecheck.py <scope|scope_s> <layer 1|2> out.png az0 az1 el0 el1 (layer 1, degrees)
from kit import *
import sys
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
n,L,out=sys.argv[1],int(sys.argv[2]),sys.argv[3]; J=json.load(open(f'tmp_{n}.json')); T=np.load(f'tmp_{n}_t.npy'); S=np.asarray(Image.open(DST+n+'.webp').convert('RGB')); W,H=J['size'][L]; r=J['rows'][L]
V=np.asarray(Image.open(SRC+'valley.webp').convert('RGB')); a0,a1,e0,e1=json.load(open(SRC+'backdrop.json'))['valley']; q=[float(t) for t in sys.argv[4:8]]
x0,x1=[int((a-a0)/(a1-a0)*W) for a in q[:2]]; y0,y1=[int((e1-e)/(e1-e0)*H) for e in (q[3],q[2])]; X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1)); t=T[r+Y//120,X//120].astype(int); l=t[...,2]; bad=l>10; l=np.where(bad,0,l); k=1<<l
px=t[...,0]*132+6+((X-(X//120//k)*k*120)//k); py=t[...,1]*132+6+((Y-(Y//120//k)*k*120)//k); a=S[np.clip(py,0,S.shape[0]-1),np.clip(px,0,S.shape[1]-1)].copy(); a[bad]=(255,0,255); lv=np.stack([l*60,l*60,l*60],-1).astype(np.uint8)
print('levels',{int(i):int((l[~bad]==i).sum()) for i in np.unique(l)},a.shape); Image.fromarray(np.concatenate([V[y0:y1,x0:x1],a,lv])).save(out)
