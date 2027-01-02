"""lie.py file.glb : height of the cord over the real canvas net at the second place of the radio"""
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from soft import *
Z=np.load(__file__.rsplit('/',1)[0]+'/snow.npz'); pl=dict(roll=Z['ROLL'],radio=Z['R2']); I=Scene(sys.argv[1]).at(2.2,pl,{'cord':1.}); C=[q for q in I if 'cord' in q[6] and q[4]['name']=='cable'][0][0]; top=np.concatenate([q[0] for q in I if q[4]['name'] in('canvas','canvas_parts','canvas_back')]); c=np.load(W+'cord.npz')
print('LA    x      z      wanted y  canvas y  cord bottom')
for i in range(0,len(c['LA']),14):
    p=c['p2'][i]; D=np.hypot(top[:,0]-p[0],top[:,2]-p[2]); j=np.argsort(D)[:6]; d=D[j]; k=np.hypot(C[:,0]-p[0],C[:,2]-p[2])<.006; print(round(float(c['LA'][i]),3),p[[0,2]].round(3),round(p[1],4),top[j,1].max().round(4) if d[0]<.02 else '-',C[k,1].min().round(4) if k.any() else None,C[k,1].max().round(4) if k.any() else None)
    if c['LA'][i]>.75: break
