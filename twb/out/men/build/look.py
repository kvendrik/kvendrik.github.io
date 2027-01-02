"""quick contact sheets of the assembled men (software pictures): python look.py kind[,kind] az[,az] [at_y height w h] [clay|nor] [out] [hide=part,part]"""
import sys,pickle,ras,numpy as np,cv2
W='/tmp/twb-extra/menwork/'
def load():return pickle.load(open(W+'men.pkl','rb'))
def group(O,T,hide=(),pose=None):
    M=[]
    for p,d in O:
        if p in hide:continue
        c,n,o=T[d['at']];m=dict(P=d['P'],N=d['N'],F=d['F'],U=d['UA'],vc=d['vc'],col=c,nor=n)
        if pose is not None:
            from rig import skin;import drape;P,N=bent(d,pose[0]);m['P'],m['N']=skin(P,N,d['W'],*pose)
        M.append(m)
    return M
def bent(d,q):
    """morphs that belong to this pose"""
    import drape;P,N=d['P'].copy(),d['N'].copy();z=np.load(drape.F_)
    for n,ch,a,b in(('elbowR','armR','upperarm_r','lowerarm_r'),('elbowL','armL','upperarm_l','lowerarm_l'),('kneeR','legR','thigh_r','calf_r'),('kneeL','legL','thigh_l','calf_l'),('sit','torso','pelvis','thigh_l')):
        if 'MP_'+n in d:f0,f1=z[ch+'_flex'];k=np.clip((drape.flex(q,a,b)-f0)/(f1-f0),0,1.25);P+=d['MP_'+n]*k;N+=d['MN_'+n]*k
    return P,N
if __name__=='__main__':
    a=dict(x.split('=') for x in sys.argv[1:]);K=a.get('k','guardHood,guardHat,guardPack,guardScarf,garrow').split(',');A=[float(x) for x in a.get('az','0').split(',')];O,T=load();hide=a.get('hide','gogglesUp,face').split(',')
    at=[float(x) for x in a.get('at','0,.93,0').split(',')];pose=None
    if 'clip' in a:
        import poses;f,t=a['clip'].split('@');pose=poses.get(f,float(t));at=[pose[1][1][0]*0,at[1],0]
    I=[]
    for k in K:
        for z in A:
            M=group(O[k],T,hide,pose);aa=list(at)
            if pose is not None:q=np.concatenate([m['P'] for m in M]);c=(q.max(0)+q.min(0))/2;aa=[c[0],at[1],c[2]]
            I.append(ras.render(M,az=z,el=float(a.get('el',0)),at=aa,height=float(a.get('h',1.95)),size=tuple(int(v) for v in a.get('size','420,880').split(',')),mode=a.get('mode','full')))
    n=int(a.get('row',len(I)));H=[]
    for i in range(0,len(I),n):H.append(np.hstack(I[i:i+n]+[np.zeros_like(I[0])]*(n-len(I[i:i+n]))))
    cv2.imwrite(a.get('o',W+'look.jpg'),np.vstack(H)[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,92])
