"""How thick the clothed leg really is round the lines of C.SEAT: radii.py  -> per piece the distance of the cloth from the line on the upper side (where hands and things rest), median / 90 % / largest, and tapered along the line"""
import numpy as np; a=np.load('../tmp/all7.npz'); S={'R':[[[.10,.11,-.12],[.18,.48,-.35]],[[.18,.48,-.35],[.16,.09,-.53]],[[.16,.05,-.50],[.175,.045,-.71]]],'L':[[[-.10,.11,-.12],[-.21,.46,-.34]],[[-.21,.46,-.34],[-.18,.09,-.52]],[[-.18,.05,-.49],[-.20,.045,-.70]]]}
G=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1)
for s in 'RL':
    x=G(a['trousers_x']);n=G(a['trousers_n']); k=(x[:,0]>0)==(s=='R'); x,n=x[k],n[k]
    for i,(p,q) in enumerate(S[s]):
        p,q=np.array(p),np.array(q); X,N=(x,n) if i<2 else (G(a['boot'+s+'_x']),G(a['boot'+s+'_n'])); d=q-p; t=(X-p)@d/(d@d); r=np.linalg.norm(X-p-np.clip(t,0,1)[:,None]*d,axis=1); up=N[:,1]>.15; other=np.min([np.linalg.norm(X-np.array(u)-np.clip((X-np.array(u))@(np.array(v)-u)/((np.array(v)-u)@(np.array(v)-u)),0,1)[:,None]*(np.array(v)-u),axis=1) for j,(u,v) in enumerate(S[s]) if j!=i],0) if i<2 else r+1
        near=r<=other
        print(s,['thigh','shin','boot'][i],' '.join(f't{lo:.2f}-{lo+.25:.2f} up {np.median(r[m]):.3f}/{np.percentile(r[m],90):.3f}/{r[m].max():.3f} all {np.percentile(r[m2],90):.3f} |' for lo in(0,.25,.5,.75) for m,m2 in [((t>=lo)&(t<lo+.25)&up&near,(t>=lo)&(t<lo+.25)&near)] if m.sum()>5),'end cap',(lambda m:f'{np.median(r[m]):.3f} max {r[m].max():.3f}' if m.sum()>5 else '-')((t>1)&up&near))
