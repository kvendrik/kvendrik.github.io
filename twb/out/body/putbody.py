# chest and elbows: the table of old/body-6-body.js with the newly solved stretches (out/body/b0..b2.json, .1 s) laid in, soft at both ends. python3 out/body/putbody.py <target 6-body.js>
import json,re,sys
O='/tmp/twb/'
s=open(O+'old/body-6-body.js').read();head,tab=s.split('export const BODY=');B=json.loads(re.sub(r'\[(-?)\.',r'[\g<1>0.',tab.strip().rstrip(';')))
N=[]
for f,a,b in (('b3',0,66.2),('b4',66.2,69.0),('b0',69.0,71.45),('b1',71.45,74.15),('b2',74.15,99)): N+=[r for r in json.load(open(O+f'out/body/{f}.json')) if a<=r[0]<b]
at=lambda R,t,j:next((p[j]+(q[j]-p[j])*(t-p[0])/(q[0]-p[0]) for p,q in zip(R,R[1:]) if p[0]<=t<=q[0]),R[0][j] if t<R[0][0] else R[-1][j])
t0,t1=N[0][0],N[-1][0];T=[r[0] for r in B if r[0]<t0-.01]+[round(t0+.1*i,2) for i in range(int((t1-t0)/.1+1.5))]+[r[0] for r in B if r[0]>t1+.01]
ss=lambda x:(lambda k:k*k*(3-2*k))(min(1,max(0,x)))
M=[]
for t in T:
    k=min(ss((t-t0)/.5),ss((t1-t)/.6)) if t0<=t<=t1 else 0
    M.append([at(B,t,j)*(1-k)+at(N,t,j)*k for j in range(1,8)])
# 63.5 to 64.6: the left arm goes over the knee, not through it (b5)
B5=json.load(open(O+'out/body/b5.json'))
for i,t in enumerate(T):
    if 63.45<t<64.65: k=min(ss((t-63.4)/.25),ss((64.7-t)/.25));M[i]=[x*(1-k)+at(B5,t,j)*k for j,x in zip(range(1,8),M[i])]
# smooth the new part, less round the blow at 72.86
out=[]
for i,t in enumerate(T):
    if t0<t<t1:
        w=[1,.45,.12] if 72.5<t<73.4 else [1,.18] if 63.6<t<64.5 else [1,.8,.45,.15];n=len(M);v=[sum(w[abs(d)]*M[min(n-1,max(0,i+d))][j] for d in range(1-len(w),len(w)))/(w[0]+2*sum(w[1:])) for j in range(7)]
    else: v=M[i]
    if t0<t<t1 and not 72.3<t<73.7 and not 63.5<t<64.6 and round((t-t0)*10)%2: continue
    out.append('[%g,%s]'%(t,','.join('%g'%round(x,3 if j<3 else 0) for j,x in enumerate(v))))
open(sys.argv[1],'w').write(head+'export const BODY=['+',\n'.join(','.join(out[i:i+6]) for i in range(0,len(out),6))+'];\n');print(len(out),'rows')
