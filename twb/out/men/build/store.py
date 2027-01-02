"""the finished clothes (charts: shape, colour, folds) small enough to keep with the scripts.  python store.py save  packs them out of the work folder into build/charts/ ; load(name) is what men.py uses when the work folder is empty
How they were made, from the picture sheets ref-guards.jpg and ref-target.jpg: coat.py, heads.py, feet.py, rigs.py, pack_.py (need the work folder with cut-outs and normal pictures)"""
import numpy as np,pickle,os,sys
H=os.path.dirname(os.path.abspath(__file__))+'/charts/';W=os.environ.get('MENWORK','/tmp/twb-extra/menwork')+'/';COAT=('torso','armR','armL','legR','legL','hood')
NAMES=('knit','gogd','gogu','face','fleece','cowl','gaitD','gaitW','boot','rigA','rigB','belt','strapA','strapB','yoke','sternum','radio','scarf','scarfend','pack');DROP={'Tu','Tv','Nt','wn','nm','Ns','P0','P1','B0','ao'}
def small(a,k):
    n=dict(C=1023,N=2000).get(k,0);a=np.asarray(a);lo=a.reshape(-1,a.shape[-1]).min(0) if a.ndim==3 else a.min();hi=a.reshape(-1,a.shape[-1]).max(0) if a.ndim==3 else a.max();r=np.maximum(np.max(hi-lo),1e-9);n=n or (60000 if k=='P' else 4000);q=np.round((a-lo)/r*n).astype(np.uint16)
    return np.diff(q,axis=0,prepend=np.zeros_like(q[:1])).astype(np.uint16),lo,r/n
def save():
    os.makedirs(H,exist_ok=True);co=dict(zip(COAT,pickle.load(open(W+'c_coat.pkl','rb'))));t=0
    for n in COAT+NAMES:
        c=co.get(n) or pickle.load(open(W+f'c_{n}.pkl','rb'));o={}
        for k,v in c.__dict__.items():
            if k in DROP:continue
            if isinstance(v,np.ndarray) and v.ndim>=2:
                q,lo,s=small(v,k);o['q_'+k]=np.moveaxis(q,-1,0) if q.ndim==3 else q;o['l_'+k]=lo;o['s_'+k]=s;o['t_'+k]=str(v.dtype)
            else:o['v_'+k]=np.array(v)
        import lzma;b=pickle.dumps(o,4);b=lzma.compress(b,preset=6);open(H+n+'.xz','wb').write(b);t+=len(b)
    g=np.load(W+'glovetex.npz');np.savez_compressed(H+'glovetex.npz',**{k:(np.clip(g[k],0,1)*255+.5).astype(np.uint8) for k in g.files});print('charts',t>>10,'KB, gloves',os.path.getsize(H+'glovetex.npz')>>10,'KB')
def load(n):
    import lzma;from chart import Chart;o=pickle.loads(lzma.decompress(open(H+n+'.xz','rb').read()));c=Chart.__new__(Chart)
    for k,v in o.items():
        if k[:2]=='q_':
            a=np.cumsum(v,axis=v.ndim-2,dtype=np.uint16);a=np.moveaxis(a,0,-1) if a.ndim==3 else a;setattr(c,k[2:],(a*o['s_'+k[2:]]+o['l_'+k[2:]]).astype(o['t_'+k[2:]]))
        elif k[:2]=='v_':setattr(c,k[2:],tuple(v.tolist()) if k in('v_shape','v_g0') else v if v.ndim else v.item())
    return c
if __name__=='__main__':save()
