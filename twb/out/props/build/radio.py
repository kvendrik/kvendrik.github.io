"""Hand-held radio, painted on the baked maps of radio_mesh.py, plus coiled cable and earpiece. 59 x 40 x 122 mm + 107 mm antenna.
Origin = middle of the body, 61 mm above its underside (where a hand closes round it). Front faces -y (glTF +z, to the player). Nodes: led, cable, earpiece."""
from lib import *
from PIL import ImageFont
from cigarette import vnoise
SINK=5.      # mm that the whole radio stands deeper in the snow than its node says
O=np.array([0,0,.061+SINK*1e-3])
def n3(p,s,seed,o=3):
    r=0;a=1;t=0
    for i in range(o): r=r+a*vnoise(p*(2**i/s)+i*7.3,seed+i); t+=a*a*.12; a*=.55
    return r/np.sqrt(t)
def labels():
    k=24; im=Image.new('L',(60*k,125*k)); d=ImageDraw.Draw(im); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',int(3.7*k)); q=lambda x,z:((x+30)*k,(125-z)*k)
    KX=(-14.4,0,14.4); KZ=[41.5,33.6,25.7,17.8,9.9]; L=[['','',''],list('123'),list('456'),list('789'),['','0','']]
    for r,z in enumerate(KZ):
        for c,x in enumerate(KX):
            if L[r][c]: d.text(q(x,z),L[r][c],font=f,fill=255,anchor='mm')
    X,Y=q(0,41.4); d.polygon([(X-1.7*k,Y+1.0*k),(X+1.7*k,Y+1.0*k),(X,Y-1.4*k)],fill=255)
    X,Y=q(14.4,41.5); [d.rectangle((X-2.4*k,Y+j*k-.28*k,X+2.4*k,Y+j*k+.28*k),fill=255) for j in (-1.3,0,1.3)]
    X,Y=q(-14.4,41.5); d.ellipse((X-1.5*k,Y-1.5*k,X+1.5*k,Y+1.5*k),outline=255,width=int(.55*k)); d.rectangle((X-.3*k,Y-2.*k,X+.3*k,Y),fill=255)
    X,Y=q(-14.4,9.9); d.ellipse((X-.9*k,Y-.9*k,X+.9*k,Y+.9*k),fill=255); X,Y=q(14.4,9.9); d.rectangle((X-1.2*k,Y-1.2*k,X+1.2*k,Y+1.2*k),outline=255,width=int(.5*k))
    return np.asarray(im,F)/255,k
def add_radio(g):
    Z=np.load(W+'radio.npz'); S=Z['mask'].shape[0]; M=Z['mask']>.5; p=Z['pos'][M].astype(F)*1e3; nr=Z['nrm'][M].astype(F); ao=np.clip(Z['ao'][M].astype(F),0,1); e=np.clip(Z['edge'][M].astype(F),0,1); i=np.round(Z['id'][M].astype(F)*64).astype(int); N=len(p); ii=lambda *k:np.isin(i,k)
    A=n3(p,9,1); B=n3(p,2.2,5); Cc=n3(p,28,9,2); fine=n3(p,.55,13,2); wear=1-e # 0 flat .. big on edges
    col=lambda h:np.tile(hexc(h),(N,1)); base=col('474d3f'); 
    def put(m,c): 
        nonlocal base; base=mix(base,c if np.ndim(c)==2 else np.tile(np.asarray(c,F),(N,1)),np.clip(m,0,1)[:,None])
    put(sm(-1.6,1.8,A*.5+Cc),hexc('525748')); put(ii(2),mix(col('363b31'),col('41463a'),sm(-1,1.5,Cc)[:,None])); ro=.43+.05*B+.05*A; me=np.zeros(N,F); h=fine*3.2e-6
    put(ii(3),hexc('26292a')); ro=np.where(ii(3),.42,ro); put(ii(4),hexc('0b0c0b')); holes=((np.sin(p[:,0]*2*np.pi/1.25)*np.sin(p[:,2]*2*np.pi/1.25))>.1)&ii(4); put(holes*1.,hexc('1c1d1b'))
    lcd=ii(5)&(nr[:,1]<-.6); g1=mix(col('a9b0a4'),col('8f978c'),sm(-1,1.4,Cc+p[:,2:].ravel()*.02)[:,None]); put(ii(5),hexc('22261f')); base=np.where(lcd[:,None],g1,base); ro=np.where(lcd,.20+.05*sm(.2,1.5,A),ro); h=np.where(lcd,0,h)
    ed=np.minimum(18.6-np.abs(p[:,0]),6.6-np.abs(p[:,2]-57.3)); put(lcd*np.exp(-np.maximum(ed,0)/.9),hexc('30362d'))
    # a blank display still shows ghost segments
    sg=((np.abs((p[:,0]+13)%5.2-2.6)<1.55)&(np.abs(p[:,2]-57)<3.0)&~((np.abs((p[:,0]+13)%5.2-2.6)<1.0)&(np.abs(np.abs(p[:,2]-57)-1.4)<.95)))&lcd&(np.abs(p[:,0])<13); put(lcd*sm(.6,2.2,A+.6*Cc)*.12,hexc('dfe5e0'))
    put(ii(6),hexc('343833')); put(ii(7),hexc('24805a')); ro=np.where(ii(6,7),.60+.05*B,ro)
    put(ii(8),mix(col('363937'),col('484b47'),sm(-1,1.5,A)[:,None])); ro=np.where(ii(8),.50+.06*B+.04*A,ro); put(ii(9),hexc('363939')); ro=np.where(ii(9),.42+.05*B,ro); put(ii(10),hexc('1d201d')); put(ii(11,12),hexc('363938')); ro=np.where(ii(11,12),.66+.04*B,ro); put(ii(13),hexc('74757a')); me=np.where(ii(13),1.,me); ro=np.where(ii(13),.36,ro); put(ii(14),hexc('7a3322'))
    # white print
    T,k=labels(); u=np.clip(((p[:,0]+30)*k).astype(int),0,T.shape[1]-1); v=np.clip(((125-p[:,2])*k).astype(int),0,T.shape[0]-1); t=T[v,u]*ii(6,7)*(nr[:,1]<-.7)*(.62+.38*sm(-1.3,.2,B+.5*A)); put(t,hexc('d6d8d0'))
    ptr=ii(9)&(np.abs(p[:,0]-4.5)<.55)&(p[:,1]<1)&(p[:,2]>127)&(p[:,0]<12); put(ptr*.9,hexc('d9dad4'))
    bars=ii(2)&(np.abs(p[:,2]-68.6)<.55)&(nr[:,1]<-.7)&(p[:,0]>12.2)&(p[:,0]<18.6)&((p[:,0]*1.0)%2.2<1.5); put(bars*.95,hexc('b9c840'))
    # wear: paint rubbed down to dark grey plastic, then bright on the sharpest edges; hands polish the sides
    w=sm(.07,.36,wear*1.6+.12*B+.09*A)*ii(1,2,10); put(w*.55,hexc('6f7362')); w2=sm(.19,.42,wear*1.6+.15*B+.08*fine)*ii(1,2,10); put(w2*.70,hexc('a3a596')); chip=sm(.55,.75,sm(.03,.22,wear)*1.1+.45*B+.35*A-.35)*ii(1,2); put(chip*sm(.05,.22,wear)*.45,hexc('85887a')); ro=ro-.10*w; w3=sm(.08,.32,wear*1.5+.08*B)*ii(6,7,9,11,12,8); put(w3*.75,hexc('8f918c')); ro=ro-.06*w3
    scf=sm(.45,1.25,.7*A+.45*B+.35*fine+1.6*wear+.25*Cc-.15)*ii(1,2,10)*sm(-1.2,.8,Cc+.4*A); put(scf*.42,hexc('23261f')); ro=ro+.10*scf; s3=scratches(S,S,int(170*(S/1024)**2),70*S/1024,31,ang=.9,spread=.5)[M]*ii(1,2,6); put(s3*.38,hexc('8d9082'))
    pol=sm(.2,1.6,Cc+.3*A)*ii(1); ro=ro-.10*pol
    # dust and dried snow water in the corners
    cav=sm(.30,.85,1-ao); d=cav*sm(-1.2,1.,B*.6+A*.6)*(~ii(4,5)); put(d*.38,hexc('7b796b')); ro=ro+.14*d; dust=sm(.2,2.4,A*.35+Cc*1.)*.07; put(dust*(~lcd),hexc('8d8b7f')); put(sm(1.1,2.5,B*.6+fine*.5+A*.7)*.02*(~lcd),hexc('8b8a80'))
    put(sm(1.6,2.5,A+.4*B)*.15*ii(1,2),hexc('2a2d27')); base=base*(1-.35*cav[:,None])
    s=scratches(S,S,int(900*(S/1024)**2),30*S/1024,3)[M]; s2=scratches(S,S,int(60*(S/1024)**2),130*S/1024,4)[M]; ss=np.maximum(s*.6,s2)*(~ii(4))*sm(-.8,1.2,A+Cc*.5); put(ss*.42,hexc('9a9c8e')); h=h-ss*6e-6; top_=sm(.45,.85,nr[:,2])*(~lcd); base=base*(1+.38*top_[:,None])
    # snow blown into the grille, between the keys and round the knobs; it melts to a wet edge
    # frost: in the slots of the speaker, on edges that face up, and creeping up from the snow it stands in; the rest of the front stays clean
    gl=ii(1,2,3,4,6,7,9)&(p[:,1]<4); slot=ii(3,4)|((np.abs(p[:,0])<25)&(p[:,2]>67)&(p[:,2]<101)); low=sm(33,13,p[:,2]); crn=sm(.36,.80,1-ao); X_,Z_=p[:,0],p[:,2]; drift=1.5*np.exp(-((X_+21)/9.)**2-((Z_-73)/8.)**2)+1.1*np.exp(-((X_-22)/7.)**2-((Z_-99)/5.)**2)+.9*np.exp(-((X_+2)/11.)**2-((Z_-84.)/3.2)**2)-.75     # blown in from one side: the lower left corner of the grille is full, one slot half, the others almost clean
    sn=crn*sm(.30,1.1,drift+A*.45+Cc*.35+.35*B)*gl*(nr[:,2]>-.3)*np.where(slot,.95,0); pan=(np.abs(X_)<27)&(Z_>58)&(Z_<112); sn=np.maximum(sn,.9*sm(.55,1.1,drift*.8+.5*A+.35*B+.3*fine-.35*np.abs(nr[:,2]))*ii(1,2)*pan*sm(.25,.6,crn+.35*sm(.2,1.2,drift)))
    sn=np.maximum(sn,.95*sm(.40,1.35,1.1*low+.55*B+.35*A+.25*fine-.62+.6*crn)*sm(0,.25,low)*ii(1,2,6,7)); sn=np.maximum(sn,.95*sm(.45,1.15,B*.6+A*.5+.7*Cc+.3*fine)*gl*(nr[:,2]>.55)); sn=np.where(lcd,0,sn); wet=sm(.05,.4,sn)*(1-sm(.4,.7,sn)); base=base*(1-.25*wet[:,None]); ro=ro-.12*wet; put(sm(.35,.62,sn+.10*fine),hexc('e6ecf2')); ro=np.where(sn>.5,.78,ro); h=h+sm(.35,.7,sn)*(22e-6+9e-6*fine+8e-6*B)
    gw=np.exp(-(np.hypot(p[:,0]+5.3,p[:,1]+10.6)/3.6)**2)*(np.abs(p[:,2]-122)<3)*ii(1); put(gw*.45,hexc('4fae3a'))
    from numpy import where
    def full(a,f): 
        r=np.empty((S,S)+a.shape[1:],F); r[...]=f; r[M]=a; return r
    # fill the empty texels between the islands so mip levels do not bleed black
    b=full(base,np.array([.16,.18,.14])); H=full(h,0); px=7e-5*2048/S
    mat=g.material('radio',im8(b),nrm=im8(normal(H,px)),mr=im8(np.stack([full(.25+.75*ao,1),full(np.clip(ro,.12,1),.6),full(me,0)],-1)),metal=1,q=(54,42,54),half=('mr',),emis=im8(np.clip(full((lcd*(.75+.25*sm(-1,1,Cc))*np.exp(-.5/np.maximum(ed,.05))*1.)[:,None]*np.array([.80,1.,.62],F),0.),0,1)).resize((512,512),Image.BOX),ecol=(.030,.030,.030))
    m=Mesh(Z['v']-O,Z['t'],Z['uv'],Z['n']); n=g.node('radio'); g.node('radio_body',g.mesh('radio_body',[(m,mat)]),parent=n)
    # light
    led=lathe([(1.75*mm,0),(1.65*mm,.5*mm),(1.2*mm,1.0*mm),(.6*mm,1.25*mm),(0,1.32*mm)],20); led.v=led.v[:,[0,2,1]]*np.array([1,-1,1],F); led.normals(1e-7); lm=g.material('led',None,(.02,.35,.02),rough=.22,ecol=(.045,1,.02),estr=1.7); g.node('led',g.mesh('led',[(led,lm)]),T=np.array([-5.3,-10.6,121.9])*mm-O,parent=n)
