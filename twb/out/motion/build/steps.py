import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
# a straight piece of a captured walk: its direction, its even speed, and when which heel comes down and which toe leaves (farthest ahead / behind the hips)
from body import *
def straight_piece(name,t0,t1):
    c=load(name).cut(int(t0*FPS),int(t1*FPS));P,Q=c.fk();ix=c.sk.ix;p=P[:,ix['pelvis']];t=np.arange(c.n)/FPS;m=slice(int(.15*c.n),int(.85*c.n));kx=np.polyfit(t[m],p[m,0],1);kz=np.polyfit(t[m],p[m,2],1);hd=np.arctan2(kx[0],kz[0]);V=np.hypot(kx[0],kz[0]);R=yawq(np.full(c.n,-hd))
    W=qmul(R[:,None],Q);pr=qrot(R,p-np.stack([np.polyval(kx,t),0*t,np.polyval(kz,t)],1));ev={}
    for s in SIDES:
        rel=qrot(R,P[:,ix['foot_'+s]]-p)[:,2];rel=gf(rel,2.);d=np.diff(np.sign(np.diff(rel)));mx=[i+1 for i in np.where(d<0)[0] if rel[i+1]>.12];mn=[i+1 for i in np.where(d>0)[0] if rel[i+1]<-.12]
        def only(L,sg):
            o=[]
            for i in L:
                if o and i-o[-1]<30: o[-1]=max(o[-1],i,key=lambda q:sg*rel[q])
                else: o.append(i)
            return o
        ev['on_'+s]=np.array(only(mx,1))/FPS;ev['off_'+s]=np.array(only(mn,-1))/FPS
    return dict(c=c,W=W,pel=pr,V=V,ev=ev,P=P,n=c.n,name=name)
if __name__=='__main__':
    for nm,a,b in(('105_29-normalwalk',2.6,8.2),('105_29-normalwalk',10.6,16),('07_04-slow-walk',0,3.8),('104_35-slowwalk',1.4,7.6),('105_31-normalwalk',0,30),('82_08-stand-still-casual-walk-forward',7.9,14.2)):
        try: r=straight_piece(nm,a,b)
        except FileNotFoundError: continue
        print(nm,'V',round(r['V'],2),{k:v.round(2).tolist() for k,v in r['ev'].items()})
