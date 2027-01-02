import json
O='/tmp/twb/'
rows=[]
for f,a,b in (('body1',0,71.3),('body2',71.3,87.5),('body3',88.3,200)):
    rows+=[r for r in json.load(open(O+f'out/down/{f}.json')) if a<=r[0]<=b]
# resample to .2 s
T=[round(63.2+.2*i,2) for i in range(int((104.4-63.2)/.2+1.5))]
def at(t,j):
    for p,q in zip(rows,rows[1:]):
        if p[0]<=t<=q[0]:return p[j]+(q[j]-p[j])*(t-p[0])/(q[0]-p[0])
    return rows[0][j] if t<rows[0][0] else rows[-1][j]
M=[[at(t,j) for j in range(1,8)] for t in T]
lay=[-.088,.300,-.452,-2,1]
for i,t in enumerate(T):
    if t>76.2: M[i][6]=-12+(M[i][6]+12)*max(0,1-(t-76.2)/.6)          # the left elbow lies still while he lies behind the rifle
    for a,b in ((76.4,79.5),(88.6,91.4)):
        if a<=t<=b:
            k=min(1,(t-a)/.5,(b-t)/.5)
            for j in range(5):M[i][j]+= (lay[j]-M[i][j])*k
            M[i][5]+=(-56-M[i][5])*k
    if 82.6<=t<=87:
        for j,v in enumerate([-.090,.274,-.460,0,0]):M[i][j]=v
        M[i][5]=38+(M[i][5]-38)*.35
def smooth(M,w):
    n=len(M);return [[sum(w[abs(d)]*M[min(n-1,max(0,i+d))][j] for d in range(-len(w)+1,len(w)))/(w[0]+2*sum(w[1:])) for j in range(7)] for i in range(n)]
M=smooth(M,[1,.75,.3])
out=[];last=0
for i,t in enumerate(T):
    if t<=74 or i%2==0 or i==len(T)-1: out.append('[%g,%s]'%(t,','.join('%g'%round(v,3 if j<3 else 0) for j,v in enumerate(M[i]))))
s='// Where his chest is and where the elbows point from 63 to 104.5 s: [time, x,y,z of the middle between the shoulders, yaw, tilt (left side down +), elbow right, elbow left]. Elbow: angle round the line shoulder to wrist, 0 = under it, 90 = out to the side.\n// Solved by out/down/body.mjs so that no arm goes through a knee, the rifle, the radio or the snow and no wrist bends further than a wrist can. Written by out/down/putbody.py; do not change by hand.\nexport const BODY=['+',\n'.join(','.join(out[i:i+6]) for i in range(0,len(out),6))+'];\n'
open(O+'src/shots/6-body.js','w').write(s);print(len(out),'rows',len(s),'bytes')
