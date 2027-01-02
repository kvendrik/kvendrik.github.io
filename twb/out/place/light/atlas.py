# one picture for everything that is seen through the scope: pages of 120x120 points (132x132 with 6 points of border, so that the blocks of ASTC 6x6 and BC 4x4 end where a page ends), each as fine as what is on it needs. A small table says where every page lies.
#   python atlas.py <columns> <rows> <name>      columns x rows pages -> assets/place/<name>.webp (colour); the table goes into station2.bin (st2.py)
from kit import *
import cv2,heapq,sys,time
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
NC,NR,OUT=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]; PG=120; t0=time.time(); rgb=lambda n:np.asarray(Image.open(SRC+n+'.webp').convert('RGB'))
M=np.load('tmp_mask.npy'); X0,Y0=-4200,-420
# ---- the three pictures at their finest: 0 the painting (twice as fine as it is, where a finer patch exists), 1 the wooded valley behind it, 2 the next cable car
def main():
    A=np.concatenate([rgb('matte_a'),rgb('matte_b')],1); B=cv2.resize(A,(2*W0,2*H0),interpolation=cv2.INTER_CUBIC); D=rgb('matte_d'); fine=np.zeros((2*H0,2*W0),np.uint8)
    for u0,v0,u1,v1,x0,y0,x1,y1 in E['patches']:
        h,w=D.shape[:2]; X=np.arange(int(np.ceil(u0*2*W0)),int(u1*2*W0)); Y=np.arange(int(np.ceil((1-v1)*2*H0)),int((1-v0)*2*H0)); a=((X+.5)/2/W0-u0)/(u1-u0); b=(1-(Y+.5)/2/H0-v0)/(v1-v0)
        p=cv2.remap(D,np.repeat(((x0+a*(x1-x0))*w-.5)[None].astype(np.float32),len(Y),0),np.repeat(((1-(y0+b*(y1-y0)))*h-.5)[:,None].astype(np.float32),len(X),1),cv2.INTER_CUBIC)
        e=np.minimum.outer(b*(1-b),a*(1-a)); k=np.clip((e-.002)/.018,0,1); k=(k*k*(3-2*k))[...,None]; s=B[Y[0]:Y[-1]+1,X[0]:X[-1]+1]; s[:]=(s*(1-k)+p*k+.5).astype(np.uint8); fine[Y[0]:Y[-1]+1,X[0]:X[-1]+1]|=(k[...,0]>.1)
    m=np.zeros((H0,W0),np.uint8); m[:]=M[-Y0:-Y0+H0,-X0:-X0+W0]; m=cv2.dilate(m,np.ones((17,17),np.uint8)); return B,cv2.resize(m,(2*W0,2*H0),interpolation=cv2.INTER_NEAREST),fine
def valley():
    V=rgb('valley'); h,w=V.shape[:2]; a0,a1,e0,e1=[np.radians(x) for x in json.load(open(SRC+'backdrop.json'))['valley']]; a=a0+(a1-a0)*(np.arange(w)+.5)/w; e=e1-(e1-e0)*(np.arange(h)+.5)/h; A,Q=np.meshgrid(a,e); d=np.stack([np.sin(A)*np.cos(Q),np.sin(Q),-np.cos(A)*np.cos(Q)],-1); z=d@Z3
    x=((d@X3)/z/TW*.5+.5)*W0-X0; y=(.5-(d@Y3)/z/TH*.5)*H0-Y0; s=cv2.remap(cv2.erode(M,np.ones((61,61),np.uint8)),x.astype(np.float32),y.astype(np.float32),cv2.INTER_NEAREST,borderValue=0); return V,(1-s).astype(np.uint8),np.ones((h,w),np.uint8)
def nextcar():
    D=rgb('matte_d'); h,w=D.shape[:2]; u0,v0,u1,v1,x0,y0,x1,y1=E['next']; c=D[round((1-y1)*h):round((1-y0)*h),round(x0*w):round(x1*w)]; Z=np.zeros(c.shape[:2],np.float32); I=np.full(c.shape[:2],-1,np.int32); q=parts()['next']; V=proj(q['P']); V[:,0]=(V[:,0]/W0-u0)/(u1-u0)*c.shape[1]; V[:,1]=(V[:,1]/H0-(1-v1))/(v1-v0)*c.shape[0]; ras(c.shape[1],c.shape[0],V,q['I'],Z,I); return c,cv2.dilate((I>=0).astype(np.uint8),np.ones((25,25),np.uint8)),np.ones(c.shape[:2],np.uint8)
LAY=[main(),valley(),nextcar()]; WE=[1.,1.,3.]; MAXL=[4,2,2]; print('read',round(time.time()-t0,1),[l[0].shape for l in LAY])
# ---- how much is lost when a page is stored coarser: worked out over whole pictures
def pad(a,l):
    n=PG<<l; h,w=a.shape[:2]; return cv2.copyMakeBorder(a,0,-h%n,0,-w%n,cv2.BORDER_REPLICATE if a.ndim==3 else cv2.BORDER_CONSTANT)
def down(a,k):
    for _ in range(k): a=cv2.resize(a,(a.shape[1]//2,a.shape[0]//2),interpolation=cv2.INTER_AREA)
    return a
LOW=[];ERRS=[];NEED=[]
for (A,m,f),we,ml in zip(LAY,WE,MAXL):
    P_=pad(A,ml); m_=pad(m,ml); f_=pad(f,ml); low=[P_]
    for l in range(1,ml+1): low.append(down(low[-1],1))
    err=[];need=[];n1=PG<<ml
    few=cv2.blur(cv2.resize(m_.astype(np.float32),(m_.shape[1]//8,m_.shape[0]//8),interpolation=cv2.INTER_AREA),(61,61)); few=1/np.clip(few,.2,1)      # a strip that looks out from behind a roof counts as much as if its whole surroundings were seen, or it would lie blurred beside sharp ones
    for l in range(ml+1): n=PG<<l; H_,Wd=P_.shape[0]//n,P_.shape[1]//n; need.append(m_.reshape(H_,n,Wd,n).max((1,3))>0); err.append(np.zeros((H_,Wd)))
    for j in range(P_.shape[0]//n1):                                            # strip by strip, or the memory is not enough
        q=P_[j*n1:j*n1+n1].astype(np.float32); q1=down(q,1); W_=m_[j*n1:j*n1+n1].astype(np.float32); F_=f_[j*n1:j*n1+n1]
        if len(LOW)==0: yy,xx=np.mgrid[j*n1:j*n1+n1,0:W_.shape[1]].astype(np.float32); W_*=1+2*np.exp(-((xx-8300)/4300)**4-((yy-4300)/1150)**4)    # where the men, the door, the truck and the cars are, he looks longest
        W_*=np.repeat(np.repeat(few[j*n1//8:(j*n1+n1)//8],8,0),8,1)
        for l in range(1,ml+1):
            n=PG<<l; k=n1>>l; y0,y1=max(0,j*k-2),min(low[l].shape[0],j*k+k+2); up=low[l][y0:y1].astype(np.float32)
            for _ in range(l-1): up=cv2.resize(up,(up.shape[1]*2,up.shape[0]*2),interpolation=cv2.INTER_LINEAR)
            o=(j*k-y0)<<(l-1); up1=up[o:o+n1//2]; d1=((up1-q1)**2).sum(-1)
            if len(LOW)==0 and not F_.any(): d=np.repeat(np.repeat(d1,2,0),2,1)*W_
            else:
                up0=cv2.resize(up,(up.shape[1]*2,up.shape[0]*2),interpolation=cv2.INTER_LINEAR)[2*o:2*o+n1]; d0=((up0-q)**2).sum(-1); D1=np.repeat(np.repeat(d1,2,0),2,1); d=(np.where(F_>0,.65*D1+.35*d0,D1) if len(LOW)==0 else .5*D1+.5*d0)*W_    # patches of twice the size only help in the last part of the zoom
            H_=n1//n; err[l][j*H_:j*H_+H_]=d.reshape(H_,n,-1,n).sum((1,3))*we
    LOW.append(low);ERRS.append(err);NEED.append(need)
print('losses',round(time.time()-t0,1))
# ---- begin with the coarsest pages, then cut the one in four that gains most for its place
use={}; Q=[]; n=0
def push(L,l,j,i):
    if l==0: return
    ch=[(L,l-1,j*2+b,i*2+a) for b in(0,1) for a in(0,1) if NEED[L][l-1][j*2+b,i*2+a]]; g=ERRS[L][l][j,i]-sum(ERRS[c[0]][c[1]][c[2],c[3]] for c in ch); heapq.heappush(Q,(-g/max(1,len(ch)-1),L,l,j,i,ch))
for L in range(3):
    l=MAXL[L]
    for j,i in np.argwhere(NEED[L][l]): use[(L,l,j,i)]=1; push(L,l,j,i)
while Q and len(use)<NC*NR:
    g,L,l,j,i,ch=heapq.heappop(Q)
    if len(use)-1+len(ch)>NC*NR: continue
    del use[(L,l,j,i)]
    for c in ch: use[c]=1; push(*c)
print('pages',len(use),'of',NC*NR,{(L,l):sum(1 for k in use if k[0]==L and k[1]==l) for L in range(3) for l in range(5)},'last gain',round(-g/14400,1))
for L in range(3): e=sum(ERRS[L][k[1]][k[2],k[3]] for k in use if k[0]==L); print('layer',L,'rms',round(float(np.sqrt(e/3/max(1,LAY[L][1].sum()))),2))
# ---- store
TW_=max(p.shape[1] for p in(np.zeros((1,-(-l[0].shape[1]//PG))) for l in LAY)); rows=[-(-l[0].shape[0]//PG) for l in LAY]; tab=np.zeros((sum(rows),TW_,4),np.uint8); tab[...,2]=255; at=np.cumsum([0]+rows); im=np.zeros((NR*132,NC*132,3),np.uint8)
order=sorted(use,key=lambda k:(k[0],k[2]<<k[1],k[3]<<k[1]))
def cutout(a,y,x):
    H_,Wd=a.shape[:2]; Y=np.clip(np.arange(y-6,y+PG+6),0,H_-1); X=np.clip(np.arange(x-6,x+PG+6),0,Wd-1); return a[Y[0]:Y[-1]+1,X[0]:X[-1]+1][np.ix_(Y-Y[0],X-X[0])]
for n,(L,l,j,i) in enumerate(order):
    x,y=n%NC,n//NC; im[y*132:y*132+132,x*132:x*132+132]=cutout(LOW[L][l],j*PG,i*PG); k=1<<l; tab[at[L]+j*k:min(at[L]+j*k+k,at[L+1]),i*k:i*k+k]=(x,y,l,255)
Image.fromarray(im).save(DST+OUT+'.webp',quality=int(os.environ.get('Q','93')),method=5); np.save(HERE+'tmp_'+OUT+'_t.npy',tab)
json.dump(dict(pages=[NC,NR],table=[TW_,int(sum(rows))],rows=[int(a) for a in at[:3]],size=[[l[0].shape[1],l[0].shape[0]] for l in LAY]),open(HERE+'tmp_'+OUT+'.json','w')); print(open(HERE+'tmp_'+OUT+'.json').read(),os.path.getsize(DST+OUT+'.webp')//1024,'KB',round(time.time()-t0,1))
