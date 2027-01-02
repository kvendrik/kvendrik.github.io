import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
from walk import *
for a in sys.argv[1:]:
    n,L=(a.split('@')+['9'])[:2];L=float(L);c=load(n);P,Q,yaw,pel,_=info(c);ctr=gf(pel*[1,0,1],36);d=np.gradient(ctr,axis=0);sp=np.linalg.norm(d,axis=1)*60;hd=np.unwrap(np.arctan2(d[:,0],d[:,2]));w=np.gradient(gf(hd,30))*60*57.3;by=np.gradient(gf(yaw,30))*60*57.3;W=int(L*60);R=[]
    for i in range(30,c.n-W-30,15): s=slice(i,i+W);R.append((sp[s].std()/sp[s].mean()+by[s].std()/60+np.abs(by[s]).mean()/200,i/60,sp[s].mean(),by[s].mean()))
    R.sort();out=[]
    for r in R:
        if all(abs(r[1]-o[1])>L for o in out): out.append(r)
        if len(out)==4: break
    print(n,[f'{o[1]:.1f}-{o[1]+L:.1f}: v{o[2]:.2f} turn{o[3]:.0f} q{o[0]:.2f}' for o in out])
