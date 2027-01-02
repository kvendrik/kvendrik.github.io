# the woman, the boy and the bare hand behind the window of the next cable car -> ../window.glb
import sys; from lib import *; from heads import *
KEYS=['AK_09_EyeBlinkLeft+AK_10_EyeBlinkRight','AU_61_EyesTurnLeft','AU_62_EyesTurnRight','AU_63_EyesUp','AK_25_JawOpen','AK_03_BrowInnerUp']; SHORT=['blink','left','right','up','jaw','brow']
def pic(a,size,q=None): im=Image.fromarray((np.clip(a[...,:3],0,1)*255).astype(np.uint8)); return im.resize((size,size),Image.LANCZOS)
out=Glb(); wool=out.material('wool',rough=.95,color=(.5,.5,.5))
def person(name,n,arms,mood,cutY):
    f=Fig(name,arms=arms,keys=KEYS,mood=mood); f.keys={s:f.keys[k] for s,k in zip(SHORT,KEYS)}; im=f.img; M=[]
    print(name,{k:np.round(f.B[k],3).tolist() for k in('Head','Neck','LEye','REye','R Hand','R Forearm','R Finger2','R Finger0','R UpperArm')},'top',f.P[:,1].max().round(3),f.mats)
    y=f.P[f.T].min(1)[:,1]; fore=f.weight(lambda b:b.startswith('R Forearm') or b.startswith('R Hand') or b.startswith('R Finger'))[f.T].min(1)>.5; P=[]
    for k,mn in enumerate(f.mats):
        tri=np.nonzero((f.mat==k)&(y>cutY)&~(fore if n=='woman' else fore&False))[0]
        if not len(tri): continue
        base=mn; c=[x for x in im if x.startswith(base) and 'color' in x][0]; nn=[x for x in im if x.startswith(base) and 'normal' in x]; hd='head' in mn; op='opacity' in mn
        if op: a=im[c]; I=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8),'RGBA').resize((512,512),Image.LANCZOS); mt=out.material(n+'_hair',out.tex(I),rough=.8,alphaMode='MASK',alphaCutoff=.4,doubleSided=True)
        else: mt=out.material(n+('_skin' if hd else '_body'),out.tex(pic(im[c],1024 if hd else 512)),out.tex(pic(im[nn[0]],512),q=85) if nn else None,.55 if hd else .9)
        P.append((f.part(tri),mt))
    return f,P
f,P=person('female-adult-14' if 'b' in sys.argv else 'female-adult-09','woman',48,{'AK_03_BrowInnerUp':.55,'AK_30_MouthFrownLeft':.25,'AK_31_MouthFrownRight':.25,'AK_21_EyeWideLeft':.15,'AK_22_EyeWideRight':.15},.80)
c=(f.B['LEye']+f.B['REye'])/2+np.array([0,.022,-.075]); hs,ch=headscarf(f.P,f.T[f.mat!=9],c); hs=outward(hs,c); kn=knot(ch+np.array([0,-.012,.006])); ns=outward(neckscarf(f.B['Neck']+np.array([0,.035,.012])),f.B['Neck']); 
out.node('woman',mesh=out.mesh('woman',P)); out.node('woman_scarf',mesh=out.mesh('woman_scarf',[(join([hs,kn]),wool)])); out.node('woman_neck',mesh=out.mesh('woman_neck',[(ns,wool)])); out.J['nodes'][-1]['extras']={}
info=dict(woman=dict(eye=((f.B['LEye']+f.B['REye'])/2).tolist(),neck=f.B['Neck'].tolist(),top=float(f.P[:,1].max())))
# the bare hand: turned so that the fingers point up and the palm looks at the glass (+z)
W=f.weight(lambda b:b.startswith('R Forearm') or b.startswith('R Hand') or b.startswith('R Finger')); g=Fig('female-adult-09'); W=g.weight(lambda b:b.startswith('R Forearm') or b.startswith('R Hand') or b.startswith('R Finger')); tri=np.nonzero(W[g.T].min(1)>.5)[0]; h=g.B['R Hand']; up=unit(g.B['R Finger2']-h); th=g.B['R Finger1']-g.B['R Finger4']; th=unit(th-up*(th@up)); no=np.cross(up,th); R=np.stack([-th,up,np.cross(-th,up)]); print('hand turn',np.linalg.det(R),'thumb side',(R@(g.B['R Finger0']-h)).round(3))
for k,mn in enumerate(g.mats):
    t=tri[g.mat[tri]==k]
    if len(t): q=g.part(t); q['P']=(q['P']-h)@R.T; q['N']=q['N']@R.T; q['keys']={}; c_=[x for x in g.img if x.startswith(mn) and 'color' in x][0]; print('hand',mn,len(t),q['P'].min(0).round(3),q['P'].max(0).round(3)); out.node('hand',mesh=out.mesh('hand',[(q,out.material('hand_skin',out.tex(pic(g.img[c_],1024)),rough=.6))]))
f,P=person('male-child-01','boy',44,{'AK_03_BrowInnerUp':.4,'AK_21_EyeWideLeft':.3,'AK_22_EyeWideRight':.3,'AK_25_JawOpen':.10},.60)
c=(f.B['LEye']+f.B['REye'])/2+np.array([0,.022,-.075]); hat=outward(cap(f.P,f.T,c,front=.50,back=-.30,pom=.032),c); ns=outward(neckscarf(f.B['Neck']+np.array([0,.030,.008]),rx=.070,rz=.078,thick=.027,seed=8),f.B['Neck'])
out.node('boy',mesh=out.mesh('boy',P)); out.node('boy_hat',mesh=out.mesh('boy_hat',[(hat,wool)])); out.node('boy_neck',mesh=out.mesh('boy_neck',[(ns,wool)])); info['boy']=dict(eye=((f.B['LEye']+f.B['REye'])/2).tolist(),neck=f.B['Neck'].tolist(),top=float(f.P[:,1].max()))
out.J['asset']['extras']=info; print(info); out.save(OUT+'/window.glb')
