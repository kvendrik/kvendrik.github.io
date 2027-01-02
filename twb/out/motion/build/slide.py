import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
# which standing clips move a boot along the snow without lifting it? every stretch where a boot moves more than 1.5 cm: when, how far, how high its lowest edge came
from clips2 import *
def low(c):
    P,Q=c.fk();ix=c.sk.ix;bP,bQ=bind(c.sk);o={}
    for s in 'lr':
        q=qmul(Q[:,ix['foot_'+s]],qinv(bQ[ix['foot_'+s]]));p=P[:,ix['foot_'+s]];n=c.n
        e=[p+qrot(q,np.broadcast_to(np.array(v,float),(n,3))) for v in((0,-.0865,-.075),(0,-.0865,.1422))];o[s]=(np.minimum(e[0][:,1],e[1][:,1]),(e[0]+e[1])/2)
    return o
for n in sys.argv[1:] or [k for k in CL if not CL[k]().extra.get('gait')]:
    A=CL[n]();o=low(A.c)
    for s in 'lr':
        h,p=o[s];v=np.r_[0,np.hypot(*np.diff(p[:,[0,2]],axis=0).T)]*FPS;m=v>.03;i=0;h0=np.percentile(h,5)
        while i<len(m):
            if m[i]:
                j=i
                while j<len(m) and m[max(0,j-3):j+4].any(): j+=1
                j=min(j,len(m)-1);d=np.hypot(*(p[j]-p[i])[[0,2]]);up=(h[i:j+1]-h0).max();drag=(v[i:j+1]*(h[i:j+1]-h0<.012)).sum()/FPS
                if drag>.015: print(f"{n:12s} {s} {i/FPS:5.2f}-{j/FPS:5.2f} s moves {d*100:4.1f} cm, lifted {up*100:4.1f} cm, of it on the ground {drag*100:4.1f} cm")
                i=j
            i+=1
