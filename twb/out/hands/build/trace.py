"""centre lines of the fingers from connected slices"""
import sys;sys.path.insert(0,__file__.rsplit('/',1)[0])
import numpy as np
from src_glove import load
def edges(F):
    e={};L=[]
    ef=[]
    for f in F:
        q=[]
        for a,b in ((0,1),(1,2),(2,0)):
            k=(min(f[a],f[b]),max(f[a],f[b]))
            if k not in e: e[k]=len(L);L.append(k)
            q.append(e[k])
        ef.append(q)
    return np.array(L),np.array(ef)
def slice_(P,E,EF,p,d):
    a=(P[E[:,0]]-p)@d;b=(P[E[:,1]]-p)@d;m=(a*b<0);pt=P[E[:,0]]+(P[E[:,1]]-P[E[:,0]])*(a/(a-b+1e-30))[:,None]
    adj={}
    for q in EF:
        k=[x for x in q if m[x]]
        if len(k)==2: adj.setdefault(k[0],[]).append(k[1]);adj.setdefault(k[1],[]).append(k[0])
    best=None;seen=set()
    for s in adj:
        if s in seen: continue
        st=[s];seen.add(s);c=[]
        while st:
            x=st.pop();c.append(x)
            for y in adj[x]:
                if y not in seen: seen.add(y);st.append(y)
        q=pt[c];dd=np.linalg.norm(q.mean(0)-p)
        if best is None or dd<best[0]: best=(dd,q)
    return best[1] if best else None
START=dict(index=([-3.7,13.3,-1],[-.05,.9,-.4]),middle=([-1,13.8,-.8],[0,.9,-.4]),ring=([1.8,13.5,-.8],[.02,.9,-.4]),pinky=([4.1,13.2,-1.3],[0,.85,-.5]),thumb=([-5.8,9.2,-3.9],[-.15,.9,-.4]))
def run(P,F,show=False):
    E,EF=edges(F);out={}
    for n,(p,d) in START.items():
        p=np.array(p)*.01;d=np.array(d);d/=np.linalg.norm(d);rows=[];last=None
        for i in range(40):
            q=slice_(P,E,EF,p,d)
            if q is None or len(q)<5: break
            up=np.array([0,0,1.])-d*d[2];up/=np.linalg.norm(up);sd=np.cross(d,up);z=(q-p)@up;x=(q-p)@sd
            c=p+up*(z.min()+z.max())/2+sd*(x.min()+x.max())/2
            if np.ptp(x)<.009 and last is not None: break
            if last is not None: d2=c-last;d2/=np.linalg.norm(d2);d=.6*d+.4*d2;d/=np.linalg.norm(d)
            rows.append((c,d.copy(),np.ptp(z),np.ptp(x)));last=c;p=c+d*.003
        # tip
        m=np.linalg.norm(P-last,axis=1)<.014;tip=last+d*((P[m]-last)@d).max();out[n]=(np.array([r[0] for r in rows]+[tip]),np.array([r[1] for r in rows]))
        if show:
            print(n);s=0
            for i,r in enumerate(rows): print('%4.1f'%(i*.3),(r[0]*100).round(2),'pitch %.0f yaw %.0f'%(np.degrees(np.arctan2(-r[1][2],r[1][1])),np.degrees(np.arctan2(r[1][0],r[1][1]))),'th %.2f w %.2f'%(r[2]*100,r[3]*100))
            print('tip',(tip*100).round(2))
    return out
if __name__=='__main__':
    g=load()['R']['glove'];run(g['P'],g['F'],True)
