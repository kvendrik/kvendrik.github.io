"""Brushed steel petrol lighter. Shape: Poly Haven 'vintage_lighter' (CC0); its pattern and lettering are removed and all surfaces repainted.
38 x 13 x 57 mm closed. Origin = middle of the body. Nodes: lid (identity = closed, stands open), wheel (axis y), hammer, flame (empty, at the wick)."""
from lib import *
from gltfin import load
def add_lighter(g):
    D=SRC+'vintage_lighter/'; o=load(D,'vintage_lighter_2k.gltf'); T=lambda n:np.asarray(Image.open(D+'textures/vintage_lighter_%s_2k.jpg'%n).convert('RGB'),F)/255
    d,a,n=T('diff'),T('arm'),T('nor_gl').copy(); h=2048; k=h/1000; steel0=np.array([147,126,112],F)/255
    def fill(x0,y0,x1,y1): # paint out pattern and lettering in all three sheets
        s=(slice(int(y0*k),int(y1*k)),slice(int(x0*k),int(x1*k))); d[s]=steel0; a[s]=[1,np.median(a[int(700*k):int(980*k),int(320*k):int(580*k),1]),1]; n[s]=[.5,.5,1]
    d=d.copy(); a=a.copy(); fill(16,684,294,982); fill(50,432,300,522)
    n[...,:2]=.5+(n[...,:2]-.5)
    c=np.linalg.norm(d-steel0,axis=-1); rb=d[...,0]/np.maximum(d[...,2],.02); ext=blur(sm(1.12,1.2,rb)*(1-sm(1.5,1.7,rb))*(d[...,0]>.25),.8); lum=d@np.array([.3,.59,.11],F); sat=d.max(-1)-d.min(-1); rust=sm(.16,.34,sat)*(d[...,0]>d[...,2]); brassy=(np.abs(d[...,0]-.66)<.12)&(np.abs(d[...,2]-.33)<.12)&(d[...,1]>.42)
    n1=fbm(h,h,220,1.6,1); n2=fbm(h,h,40,1.1,2); n3=fbm(h,h,700,2.,3); bv=fbm(h,h,240,.75,4,ax=1.,ay=.016); bh=fbm(h,h,240,.75,4,ax=.016,ay=1.)
    # brushing runs up and down on every part: look up how each triangle lies in the sheet
    mk=Image.new('L',(h,h)); dr=ImageDraw.Draw(mk)
    for nm,(Q,_,_) in o.items():
        for q_,_x in Q:
            uvq=q_.uv[q_.t]; vq=q_.v[q_.t]; e1,e2=uvq[:,1]-uvq[:,0],uvq[:,2]-uvq[:,0]; D=e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]; z1,z2=vq[:,1,2]-vq[:,0,2],vq[:,2,2]-vq[:,0,2]; D=np.where(np.abs(D)<1e-12,1e-12,D); gu=(z1*e2[:,1]-z2*e1[:,1])/D; gv=(z2*e1[:,0]-z1*e2[:,0])/D
            for tr,hz in zip(uvq,np.abs(gu)>np.abs(gv)):
                if hz: dr.polygon([(float(x)*h,float(y)*h) for x,y in tr],fill=255,outline=255)
    bv=np.where(np.asarray(mk)>127,bv,bh)
    st=mix(hexc('cfccc6'),hexc('a6a39d'),sm(-1.3,1.5,n1*.12+n3*.3+.8*bv)); st=st*(1+.07*bv[...,None]); st=mix(st,hexc('6f675c'),.38*sm(.3,1.9,n3+.5*n1))
    ins=np.repeat(lum[...,None],3,-1)*np.array([.97,.96,.93],F); ins=mix(ins,mix(hexc('3a332c'),hexc('6a5f55'),sm(.15,.5,lum)),.85*rust*(~brassy)); ins=np.where(brassy[...,None],d,ins)
    base=mix(ins,st,ext); ro=mix(np.clip(a[...,1]*.8+.12,0,1),.185+.015*n1+.040*bv+.16*sm(.1,1.6,n3+.5*n1),ext); me=mix(a[...,2],1.,ext); ao=a[...,0]
    s1=scratches(h,h,2600,80,11); s2=scratches(h,h,420,420,12,curve=.35); s3=scratches(h,h,26,160,13,width=(1,2)); s=np.clip(blur(np.maximum(np.maximum(s1*.35,s2*.75),s3*.8),.55),0,1)*mix(.35,1,ext); L=.62+.10*np.clip(n1,-1,1); base=mix(base,np.minimum(1,base*1.22+.03),s*.75*L); sc=np.clip(blur(np.maximum(s2*.8,s3),.6),0,1)*ext; base=mix(base,np.minimum(1,base*1.12+.02),.6*sc); base=base*(1+.05*bv*ext)[...,None]; ro=ro+.10*s+.12*sc
    pit=specks(h,h,1500,1.6,14)*sm(.2,1.5,n1+.5*n3); base=mix(base,hexc('4a4038'),.7*pit); ro+=.2*pit
    # rubbed corners: bright steel where the baked bevels are
    edge=sm(.06,.25,np.hypot(n[...,0]-.5,n[...,1]-.5)*2)*ext; eg=blur(edge,3.)*1.2; base=mix(base,hexc('efece6'),np.clip(.75*edge+.45*eg,0,.9)); ro-=.09*np.clip(edge+eg,0,1); base=mix(base,hexc('3b332b'),(.55*(1-sm(.35,.9,ao)))[...]*.8)
    hh=bv*.55e-6-s*2.6e-6-pit*3e-6+fbm(h,h,520,2.8,15)*34e-6+fbm(h,h,130,2.4,16)*3e-6; m=normal(hh,.0000195)*2-1; q=n*2-1; q[...,:2]+=m[...,:2]; q/=np.linalg.norm(q,axis=-1,keepdims=True)
    mat=g.material('lighter',im8(base),nrm=im8(q*.5+.5),mr=orm(ao,np.clip(ro,.14,1),me),metal=1,q=(60,60,60),half=('mr','nrm','base')); wick=g.material('wick',None,(.40,.35,.27),rough=.97)
    N=g.node('lighter'); P,_,_=o['vintage_lighter_body']
    # the wick: a short frayed cord with a burnt top instead of the flat card of the source
    w=lathe([(0,18.),(1.25,18.),(1.3,20),(1.25,22.2),(1.05,23.1),(.5,23.4),(0,23.3)],20); w.v=(w.v[:,[0,2,1]]*np.array([1,-1,1])*1e-3); w.v=w.v+np.random.default_rng(1).normal(0,.00007,w.v.shape)*(w.v[:,2:]>.0005); w.v=w.v.astype(F)-np.array([.0014,0,0],F); w.normals(1e-5); w.c=mix(np.array([.95,.9,.8]),np.array([.03,.03,.03]),sm(.0205,.0224,w.v[:,2])[:,None]).astype(F)
    if (w.n[:,2]*(w.v[:,2]-.021)).sum()<0: w.t=w.t[:,::-1].copy(); w.normals(1e-5)
    g.node('lighter_body',g.mesh('lighter_body',[(m,mat) for m,x in P if 'alpha' not in x]+[(w,wick)]),parent=N)
    R=np.eye(3); 
    for src,name,R in (('vintage_lighter_hinge','lid',rot('y',-np.radians(128))),('vintage_lighter_flintstone','wheel',None),('vintage_lighter_hammer','hammer',None)):
        P,t,_=o[src]; g.node(name,g.mesh('lighter_'+name,[(m,mat) for m,_ in P]),T=t,R=R,parent=N)
    g.node('flame',T=(-.0014,0,.0235),parent=N)
