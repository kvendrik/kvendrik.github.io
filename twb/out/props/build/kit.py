from lib import *
from radio import n3
def build(g):
    Z=np.load(W+'kit.npz'); S=Z['mask'].shape[0]; M=Z['mask']>.5; p=Z['pos'][M].astype(F)*1e3; ao=np.clip(Z['ao'][M].astype(F),0,1); e=1-np.clip(Z['edge'][M].astype(F),0,1); i=np.round(Z['id'][M].astype(F)*64).astype(int); N=len(p); A=n3(p,9,1); B=n3(p,2.2,5); Cc=n3(p,28,9,2); fi=n3(p,.7,13,2); ii=lambda *k:np.isin(i,k)
    base=np.zeros((N,3),F); ro=np.zeros(N,F); me=np.ones(N,F); h=fi*2e-6
    def put(m,c): 
        nonlocal base; base=mix(base,np.tile(np.asarray(hexc(c)),(N,1)),np.clip(m,0,1)[:,None])
    # blued steel gone soft and brown where it was handled; warm greys, because the sky already makes them blue
    put(ii(1)*1.,'77726a'); put(ii(1)*sm(-1,1.6,Cc+.4*A)*.6,'625d56'); me=np.where(ii(1),.92,me); ro=np.where(ii(1),.40+.035*B+.045*A+.03*Cc,ro)
    put(ii(2)*1.,'6d6963'); put(ii(2)*sm(-1,1.6,Cc+.5*A)*.6,'57534d'); me=np.where(ii(2),.94,me); ro=np.where(ii(2),.40+.03*B+.05*A+.03*Cc,ro); put(ii(3)*1.,'2c2a27'); me=np.where(ii(3),0.,me); ro=np.where(ii(3),.6,ro)
    put(ii(4)*1.,'7d6f56'); put(ii(4)*sm(-1,1.4,A+.5*B),'54493a'); ro=np.where(ii(4),.42+.06*B,ro); put(ii(5)*1.,'87764f'); put(ii(5)*sm(-1,1.4,A+.4*B),'5d5138'); ro=np.where(ii(5),.46+.06*B,ro); me=np.where(ii(4,5),.92,me)
    pp=p; a=np.arctan2(p[:,2],p[:,0]); y=p[:,1]; kn=ii(1)&(y>66)&(y<136); u,v=a*22.4,y; k=np.maximum(np.abs(np.cos((u+v)*np.pi/2.0)),np.abs(np.cos((u-v)*np.pi/2.0))); h=h-kn*(k**4)*.30e-3; ao=ao*np.where(kn,1-.65*k**4,1); base=base*np.where(kn,1-.45*k**4,1)[:,None]
    w=sm(.06,.32,e*(1.6+.5*B+.3*A)); put(w*.85*ii(1),'a39f97'); put(np.clip(w*1.15*ii(2),0,1),'c3beb5'); put(w*.8*ii(4,5),'b8a67c'); ro=ro-.12*w; s=scratches(S,S,1500,60,3)[M]; s2=scratches(S,S,150,300,4)[M]; ss=np.maximum(s*.6,s2)*sm(-1.,1.,A+Cc*.6); put(ss*.6*ii(1,2),'a19d95'); put(ss*.5*ii(4,5),'c5b48a'); h-=ss*4e-6; ro+=.05*ss
    cav=sm(.25,.85,1-ao); put(cav*.5,'2a251d'); ro=ro+.15*cav; put(sm(.2,2.2,A*.7+Cc*.6)*.05,'77736a'); ro+=.08*sm(.2,2.2,A*.7+Cc*.6)
    def full(x,f): r=np.empty((S,S)+x.shape[1:],F); r[...]=f; r[M]=x; return r
    mat=g.material('kit',im8(full(base,.25)),nrm=im8(normal(full(h,0),0.8e-4)),mr=im8(np.stack([full(.3+.7*ao,1),full(np.clip(ro,.15,1),.5),full(me,1)],-1)),metal=1,q=(74,66,58),half=('mr','nrm'))
    v,n,uv,t=Z['v'],Z['n'],Z['uv'],Z['t']; k=np.round(v[t[:,0],0]/.3).astype(int); o={}
    for j,nm in enumerate(('suppressor','magazine','buckle','clip')): q=t[k==j]; a,b=np.unique(q,return_inverse=True); o[nm]=Mesh(v[a]-np.array([.3*j,0,0]),b.reshape(-1,3),uv[a],n[a])
    return o,mat
