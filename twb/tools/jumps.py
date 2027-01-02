import json,numpy as np
R=json.load(open('shots/track.json'));T=np.array([r['t'] for r in R]);D=1/30
def seg(m):
    out=[];i=0
    while i<len(m):
        if m[i]:
            j=i
            while j+1<len(m) and m[j+1]: j+=1
            out.append((i,j));i=j+1
        else: i+=1
    return out
for n in ['R','L','cigarette','stub','tin','radio','rifle','cartridge','roll']:
    A=np.nan_to_num(np.array([[np.nan if x is None else x for x in r[n]] for r in R],float));p=A[:,:3];v=np.linalg.norm(np.diff(p,axis=0),axis=1)/D;vis=(A[1:,3]>0)&(A[:-1,3]>0);a=np.abs(np.diff(v,prepend=v[0]))/D
    z=A[:,8:11];zl=z/np.linalg.norm(z,axis=1,keepdims=True);w=np.degrees(np.arccos(np.clip((zl[1:]*zl[:-1]).sum(1),-1,1)))/D
    print('==',n,'fastest',[(round(T[i],2),round(v[i],2)) for i in np.argsort(-(v*vis))[:1]],'turn',[(round(T[i],2),round(w[i])) for i in np.argsort(-(w*vis))[:1]])
    for i,j in seg((v>1.3)&vis): print('   quick %.2f-%.2f up to %.2f m/s'%(T[i],T[j+1],v[i:j+1].max()),'SEEN' if A[i:j+2,4].any() else 'unseen')
    for i,j in seg((a>45)&vis&(v>.15)): print('   jerk %.2f-%.2f a %.0f m/s2 v %.2f'%(T[i],T[j+1],a[i:j+1].max(),v[i:j+1].max()),'SEEN' if A[i:j+2,4].any() else 'unseen')
    for i,j in seg((w>420)&vis): print('   spins %.2f-%.2f %.0f deg/s'%(T[i],T[j+1],w[i:j+1].max()),'SEEN' if A[i:j+2,4].any() else 'unseen')
    s=A[:,3]
    for i in np.nonzero(np.diff(s))[0]: print('   ','appears' if s[i+1] else 'goes','%.2f'%T[i+1],'IN THE PICTURE' if (A[i+1,4] or A[i,4]) else 'out of the picture')
C=np.array([r['cam'] for r in R]);cv=np.linalg.norm(np.diff(C[:,:3],axis=0),axis=1)/D;cw=np.degrees(np.linalg.norm(np.diff(C[:,3:6],axis=0),axis=1))/D;cw=np.where(cw>5000,0,cw)
print('camera quick',[(round(T[i],2),round(T[j+1],2),round(cv[i:j+1].max(),2)) for i,j in seg(cv>.7)]);print('camera turns',[(round(T[i],2),round(T[j+1],2),round(cw[i:j+1].max())) for i,j in seg(cw>60)])
