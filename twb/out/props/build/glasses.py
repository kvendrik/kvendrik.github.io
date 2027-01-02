"""Small military field glasses, painted on the baked maps of glasses_mesh.py. Origin in the middle between the two tubes, eyepieces to glTF +z (Blender -y), up = +y.
11 cm wide, 4.5 cm high, 10.7 cm long; middles of the eyepieces x +-.032 at z +.052; strap lugs at x +-.050, y .009, z .035."""
from lib import *
from PIL import ImageFont
from radio import n3
X0=32.
def add_glasses(g):
    Z=np.load(W+'glasses.npz'); S=Z['mask'].shape[0]; M=Z['mask']>.5; p=Z['pos'][M].astype(F)*1e3; nr=Z['nrm'][M].astype(F); ao=np.clip(Z['ao'][M].astype(F),0,1); wear=1-np.clip(Z['edge'][M].astype(F),0,1); i=np.round(Z['id'][M].astype(F)*64).astype(int); N=len(p); ii=lambda *k:np.isin(i,k); X,Y,H_=p[:,0],p[:,1],p[:,2]; sx=np.sign(X); xl=X-sx*X0; ra=np.hypot(xl,H_)
    A=n3(p,9,1); B=n3(p,2.2,5); Cc=n3(p,30,9,2); fine=n3(p,.42,13,2); D_=n3(p,.9,17,2); col=lambda h:np.tile(hexc(h),(N,1)); base=col('30312f')
    def put(m,c):
        nonlocal base; base=mix(base,c if np.ndim(c)==2 else np.tile(np.asarray(c if not isinstance(c,str) else hexc(c),F),(N,1)),np.clip(m,0,1)[:,None])
    ro=.66+.04*B+.03*A; me=np.zeros(N,F); h=np.zeros(N,F); arm=ii(1); black=ii(2,7,8,9,10)
    # ---- rubber armour: fine leathery grain, ribs where the hands hold, a groove before the bumper in front, the seam of the mould
    grain=np.clip(fine*.6+D_*.5,-1.5,1.5); h+=arm*grain*11e-6
    side=np.abs(xl)/np.maximum(ra,1e-3)*(sx*xl>0); pad=arm*sm(.62,.70,side)*sm(-22.5,-21.5,Y)*sm(7.5,6.5,Y); rib=sm(-.15,.45,np.cos(Y*2*np.pi/3.4)); h+=pad*rib*430e-6
    top=arm*sm(.80,.86,H_/np.maximum(ra,1e-3))*(np.abs(X)>22); botm=arm*sm(.80,.86,-H_/np.maximum(ra,1e-3)); chk=top*sm(-3.,-2.2,Y)*sm(24.,23.2,Y); q=np.maximum(sm(.45,.95,np.abs(np.sin((X+Y)*np.pi/3.))),0)*np.maximum(sm(.45,.95,np.abs(np.sin((X-Y)*np.pi/3.))),0); h+=chk*q*260e-6
    bot=botm*sm(-20,-19,Y)*sm(8,7,Y); h-=bot*sm(1.,.6,((xl)/7.5)**2+((Y+6)/13)**2)*300e-6
    gv=lambda y0,w:np.exp(-((Y-y0)/w)**2)*arm; groove=gv(37.4,.55)+gv(-26.6,.5)*(ra>17); h-=groove*420e-6; seam=arm*np.exp(-(H_/.22)**2)*(ra>17)*(np.abs(X)>40); h+=seam*90e-6
    put(arm*sm(-1.4,1.6,Cc*.7+A*.4)*.6,'3a3b38'); put(arm*np.clip(pad*(1-rib)+chk*(1-q)+groove,0,1)*.55,'161716'); rub=arm*sm(.03,.22,wear*1.3+.05*B+.10*pad*rib+.10*chk*q); put(rub*.55,'5a5b56'); ro=ro-.13*rub; pol=arm*sm(.3,1.5,Cc+.4*A); ro=ro-.07*pol
    # ---- metal: black anodised aluminium, bright where it has been knocked and rubbed
    put(black,'2a2b2c'); me=np.where(black,.55,me); ro=np.where(black,.40+.04*B+.03*A,ro); w=sm(.07,.30,wear*1.5+.09*B+.07*A)*black; put(w*.5,'66665f'); w2=sm(.40,.85,wear*1.5+.10*B+.05*fine)*black; put(w2*.6,'9b9a92'); me=np.where(black,me+.4*w2,me); ro=ro-.08*w
    a=np.arctan2(H_-4.5,X); kn=ii(7)*sm(-34.6,-34.0,Y)*sm(-24.8,-25.4,Y); k=sm(.0,.7,np.cos(a*44)); h+=kn*k*420e-6; put(kn*(1-k)*.7,'121313'); put(kn*k*sm(-.2,1.4,B*.6+A*.6)*.55,'5f605b'); put(ii(7)*1.*(1-kn)*.0,'000000')
    ro=np.where(ii(7),.55+.05*B,ro); me=np.where(ii(7),.12,me); a2=np.arctan2(H_,xl); kr=ii(4)*sm(-39.0,-38.6,Y)*sm(-32.2,-32.6,Y); k2=sm(.0,.7,np.cos(a2*48)); h+=kr*k2*300e-6; put(ii(4)*1.,'2b2c2b'); put(kr*(1-k2)*.6,'111211'); put(kr*k2*sm(-.3,1.3,B+.4*A)*.5,'5c5d58'); ro=np.where(ii(4),.6,ro); me=np.where(ii(4),0,me)
    # ---- eyecups: softer rubber, greasy and a little grey from skin and cold; ribs round the grip
    cup=ii(3); put(cup,'272827'); ro=np.where(cup,.56+.05*B,ro); kc=cup*(ra>16.2)*sm(-49.6,-49.2,Y)*sm(-42.2,-42.6,Y); k3=sm(-.2,.6,np.cos(Y*2*np.pi/1.75)); h+=kc*k3*260e-6; put(kc*(1-k3)*.6,'101110'); lip=cup*sm(-50.6,-52.,Y); put(lip*sm(-1.,1.2,A+.5*B)*.55,'4e4e4a'); ro=ro-.10*lip; put(cup*(ra<15)*.55,'0e0f0f'); h+=cup*grain*6e-6
    # ---- glass: coated, dark; in the middle of the eyepiece the bright spot of the picture
    lens=ii(5,6); r5=ra/11.4; eye=ii(5); put(eye,mix(col('0d0f16'),col('241a33'),sm(.2,1.,r5)[:,None])); put(eye*sm(.80,.98,r5),'050506'); fr=ii(6); r6=ra/16.4; put(fr,mix(col('0a1512'),col('1d2a3a'),sm(.1,1.,r6)[:,None])); put(fr*sm(.90,1.,r6),'050506'); ro=np.where(lens,.07+.03*sm(.4,1.6,A+.4*B),ro); me=np.where(lens,0,me); h=np.where(lens,0,h); sm_=lens*sm(.8,1.9,A*.7+Cc*.6)*.10; put(sm_,'7f858c')
    emi=eye*(np.exp(-(np.hypot(xl+.35*sx,H_-.3)/2.5)**3)*.30+.07*sm(9.8,2.,ra)); put(ii(11),'0a0a0a')
    # ---- print: size of the glass on the right tube, a dot on the ring, arrows on the wheel
    K=26; im=Image.new('L',(30*K,12*K)); d=ImageDraw.Draw(im); d.text((15*K,6*K),'8x30',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',int(4.6*K)),fill=255,anchor='mm'); T=np.asarray(im,F)/255; u=np.clip(((X-X0+15)*K).astype(int),0,T.shape[1]-1); v=np.clip(((6-(Y+14))*K).astype(int),0,T.shape[0]-1); t=T[v,u]*arm*(H_>12)*(X>0)*(np.abs(X-X0)<14)*(np.abs(Y+14)<5.8); put(t*(.45+.5*sm(-1.2,.4,B+.6*A)),'c9cbc4'); h+=t*60e-6
    dot=ii(4)*np.exp(-(np.hypot(xl,Y+30.9-4.6)/.75)**4)*(H_>0); put(dot*.9,'d8d9d2'); ar=arm*(H_>8)*(np.abs(X)<3)*0; put(ar,'d8d9d2')
    # ---- use: scratches, dust in the corners, dried water, then the frost of this morning
    s=scratches(S,S,int(700*(S/1024)**2),34*S/1024,3)[M]; s2=scratches(S,S,int(46*(S/1024)**2),150*S/1024,4)[M]; ss=np.maximum(s*.5,s2)*sm(-.8,1.2,A+.5*Cc)*(~lens); put(ss*np.where(black,.55,.28),'8b8b85'); h-=ss*np.where(black,4e-6,9e-6); cav=sm(.25,.85,1-ao)*(~lens); du=cav*sm(-1.2,1.,B*.6+A*.6); put(du*.40,'77756a'); ro=ro+.12*du; put(sm(.3,2.2,A*.4+Cc)*.12*(~lens),'83827a')
    up=nr[:,2]; big=.75*Cc+.55*A; veil=sm(.15,.95,up)*sm(.2,1.7,big+.25*B)*(~lens)*sm(-51.8,-44.,Y); put(veil*.20,'aeb6bf'); ro=ro+.10*veil      # a breath of rime on top
    rec=np.clip(pad*(1-rib)+chk*(1-q)+groove+kn*(1-k)+kr*(1-k2)+kc*(1-k3),0,1)+1.1*sm(.45,.9,1-ao); sn=sm(.95,1.45,.80*rec*sm(-.1,.5,up)+.26*big+.18*B+.16*fine+.10*D_+.12*up-.05)*(~lens)*sm(-.1,.3,up)*sm(-52.,-47.,Y); sn=np.maximum(sn,sm(2.75,3.3,.55*fine+.72*D_+.75*big+.5*up)*(~lens)*sm(.3,.7,up)*sm(-52.,-47.,Y)*.6); sn=sn*sm(-8.,12.,Y+3.*A); wet=sm(.05,.4,sn)*(1-sm(.4,.7,sn)); base=base*(1-.25*wet[:,None]); ro=ro-.12*wet; f_=sm(.28,.80,sn+.08*fine); put(f_*.74,'d3dae2'); print('frost covers',round(float(f_[~lens].mean()),4)); ro=np.where(f_>.5,.80,ro); me=me*(1-f_); h=h+f_*(26e-6+16e-6*fine+10e-6*B)
    base=base*(1-.30*cav[:,None])
    def full(a,f): r=np.empty((S,S)+a.shape[1:],F); r[...]=f; r[M]=a; return r
    v,uv,t_=Z['v'].astype(float),Z['uv'].astype(float),Z['t']; ar3=np.linalg.norm(np.cross(v[t_[:,1]]-v[t_[:,0]],v[t_[:,2]]-v[t_[:,0]]),axis=1).sum(); e1,e2=uv[t_[:,1]]-uv[t_[:,0]],uv[t_[:,2]]-uv[t_[:,0]]; px=np.sqrt(ar3/np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]).sum())/S; print('mm per picture point',round(px*1e3,3),'triangles',len(t_))
    n=normal(full(h,0),px)*2-1; tn=Z['tn'].astype(F); w_=(tn[...,3:4]>.5)&full(arm.astype(F),0)[...,None].astype(bool); tn=np.where(w_,tn[...,:3]*2-1,np.array([0,0,1.],F)); tn[...,:2]=np.clip(tn[...,:2],-.75,.75); n=np.stack([n[...,0]+tn[...,0],n[...,1]+tn[...,1],n[...,2]*np.maximum(tn[...,2],.2)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
    mat=g.material('glasses_body',im8(np.clip(full(base,.12),0,1)),nrm=im8(n*.5+.5),mr=im8(np.stack([full(.25+.75*ao,1),full(np.clip(ro,.05,1),.6),full(np.clip(me,0,1),0)],-1)),metal=1,q=(72,74,66),half=('mr',),emis=im8(np.clip(full(emi[:,None]*np.array([.86,.93,1.],F),0.),0,1)).resize((512,512),Image.BOX),ecol=(.10,.10,.10))
    m=Mesh(Z['v'],Z['t'],Z['uv'],Z['n']); r=g.node('glasses'); g.node('glasses_body',g.mesh('glasses_body',[(m,mat)]),parent=r)
