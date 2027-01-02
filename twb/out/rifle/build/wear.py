# ref-gear side view + our own outline -> work/wear.npz : where the paint in the picture is chipped, cracked and dirty, as a map over the side of the rifle (1 = clean paint)
# Only the wear is taken (brightness against its surroundings); shapes, colours and everything finer than 0.7 mm are made in paint.py.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from texlib import *
K=.3523; O=os.path.join(W,'..','..','..')
g=Image.open(O+'/ref/ref-gear.jpg').convert('RGB').crop((120,230,1940,660)); a=np.asarray(g).astype(F); L=a@np.array([.3,.59,.11],F); H_,W_=L.shape
D=np.load(W+'/dump.npz'); names=sorted({k.split('|')[0] for k in D.files}); names=[n for n in names if not n.startswith(('glass','lensIn','cap'))]
# what is in front, seen from the left: points strewn over all triangles, nearest one wins
P=[];M=[]; r=np.random.default_rng(0)
for n in names:
    p=D[n+'|p'].reshape(-1,3,3); m=D[n+'|m']; nx=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]); ar=np.linalg.norm(nx,axis=1)/2; nx=nx/np.maximum(2*ar,1e-9)[:,None]; k=np.maximum(3,(ar*14).astype(int)); i=np.repeat(np.arange(len(p)),k); q=r.random((len(i),2)); f=q.sum(1)>1; q[f]=1-q[f]
    pt=p[i,0]+(p[i,1]-p[i,0])*q[:,:1]+(p[i,2]-p[i,0])*q[:,1:]; code=np.where(m=='paint',1,np.where(np.isin(m,['polymer','rubber']),2,3)); code=np.where((code==1)&(nx[:,0]>-.30),4,code); P.append(pt); M.append(code[i])
P=np.concatenate(P); M=np.concatenate(M); px=((1045-P[:,1]/K+1680)/2); py=((545-P[:,2]/K)/2); ix,iy=np.floor(px).astype(int),np.floor(py).astype(int); ok=(ix>=0)&(iy>=0)&(ix<W_)&(iy<H_); ix,iy,P,M=ix[ok],iy[ok],P[ok],M[ok]
o=np.argsort(-P[:,0],kind='stable'); front=np.zeros((H_,W_),np.int8); front[iy[o],ix[o]]=M[o]       # smallest x is written last
def grow(b,n):
    for _ in range(n): b=b|np.roll(b,1,0)|np.roll(b,-1,0)|np.roll(b,1,1)|np.roll(b,-1,1)
    return b
def fill(v,ok):
    pyr=[(np.where(ok,v,0).astype(F),ok.astype(F))]
    h,w=v.shape; H2,W2=512,2048; A=np.zeros((H2,W2),F); B=np.zeros((H2,W2),F); A[:h,:w]=pyr[0][0]; B[:h,:w]=pyr[0][1]; pyr=[(A,B)]
    while pyr[-1][0].shape[0]>4: x,y=(q.reshape(q.shape[0]//2,2,q.shape[1]//2,2).sum((1,3)) for q in pyr[-1]); pyr.append((x,y))
    cur=pyr[-1][0]/np.maximum(pyr[-1][1],1e-6)
    for x,y in pyr[-2::-1]: c=cur.repeat(2,0).repeat(2,1); t=np.clip(y,0,1); cur=np.where(y>0,x/np.maximum(y,1e-6),0)*t+c*(1-t)
    return cur[:h,:w]
def level(L,ok,rad,pc):
    "brightness of clean surface nearby: a high percentile over the valid pixels of a window"
    from numpy.lib.stride_tricks import sliding_window_view as sw
    q=np.where(ok,L,np.nan); q=np.pad(q,rad,constant_values=np.nan); w=sw(q,(2*rad+1,)*2)[...,::3,::3]; o=np.empty_like(L)
    import warnings; warnings.simplefilter('ignore')
    for y in range(L.shape[0]): o[y]=np.nanpercentile(w[y].reshape(L.shape[1],-1),pc,axis=1)
    return np.where(np.isnan(o),200,o).astype(F)
out={}
for key,c,rad,pc in(('paint',1,12,80),('soft',2,14,50)):
    ok=(front==c)&~grow((front!=c),1); lv=np.maximum(level(L,ok,rad,pc),60); rat=np.clip(L/lv,0,1.25)
    if c==1: yy,xx=np.mgrid[0:H_,0:W_]; ok&=np.hypot(xx-(909+1680)/2,yy-464/2)>14.5       # the emblem of the picture stays out: ours is another one
    out[key]=np.where(ok,rat,fill(rat,ok&(rat>.80))).astype(F); out[key+'_ok']=ok.astype(F)
    print(key,'pixels',ok.sum(),'colour of clean surface',np.median(a[ok&(rat>.95)],0),'chip share',(rat[ok]<.66).mean())
np.savez(W+'/wear.npz',**out); s=np.vstack([out['paint'],out['soft']]); Image.fromarray(np.clip(s*200,0,255).astype(np.uint8)).save(W+'/wear.png')
