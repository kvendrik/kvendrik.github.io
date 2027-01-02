"""Large rifle round, 94 mm: turned profile + one painted 2048x1024 sheet. Axis +y (tip forward), origin in the middle of the case where the fingers pinch."""
from lib import *
MID=.034
def profile(k=4,nb=26):
    m=1e-3; P=[(0,0.55),(2.75,.55,.0),(2.85,.55),(2.95,.12),(3.12,.12),(3.3,.0),(6.95,0,.30),(7.45,.0,.38),(7.45,1.60,.18),(6.15,1.72,.10),(6.15,2.95,.12),(7.42,4.35,.22),(6.95,54.2,.45),(4.86,59.6,.40),(4.72,69.2,.12),(4.46,69.2,.1),(4.44,68.8,.0)]
    c=rounded(P,.2,k)*m
    L=24.8+.4; o=[]   # bullet with a long curved nose, starts just inside the neck
    for t in np.linspace(0,1,nb):
        x=t*L; y=68.8+x; bear=3.2; s=max(0,(x-bear)/(L-bear)); r=4.34*(1-s**1.8) if s<1 else 0; o.append((max(r,.36*np.sqrt(max(0,1-((s-.955)/.045)**2)) if s>.955 else r),y))
    o[-1]=(0,o[-1][1]+.02); return c,np.array(o)*m
def net(k,nb,seg,split):
    c,b=profile(k,nb); m=join([lathe(c,seg,v=(0,split)),lathe(b,seg,v=(split,1))]); m.v[:,1]-=MID; return m
def build(g,far=False):
    """far: the lighter net for the five in the loops; both use the same picture"""
    if far: build(g); return g.mesh('round_far',[(net(2,9,24,g.split),g.mats['round'])])
    if 'cartridge' in g.mc: return g.mc['cartridge']
    c,b=profile(); H,Wd=2048,1024
    dc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; db=np.r_[0,np.cumsum(np.linalg.norm(np.diff(b,axis=0),axis=1))]; tot=dc[-1]+db[-1]; split=dc[-1]/tot
    g.split=split; m=net(3,16,44,split)
    y=np.interp((np.arange(H)+.5)/H*tot,np.r_[dc,dc[-1]+db],np.r_[c[:,1],b[:,1]])[:,None]*1e3; r=np.interp((np.arange(H)+.5)/H*tot,np.r_[dc,dc[-1]+db],np.r_[c[:,0],b[:,0]])[:,None]*1e3
    v=((np.arange(H)+.5)/H)[:,None]; bul=(v>split); head=(v<np.interp(7.2e-3,np.arange(1),[0]) ) if 0 else (y<.6)&(r<7.3)&~bul; ones=np.ones((H,Wd),F)
    n1=fbm(H,Wd,300,1.5,1); n2=fbm(H,Wd,60,1.2,2); n3=fbm(H,Wd,900,2,3); draw=fbm(H,Wd,60,1.0,4,ax=1,ay=.04); turn=fbm(H,Wd,40,.8,5,ax=.02,ay=1.4)
    long_=fbm(H,Wd,70,1.3,41,ax=1.,ay=60.); fine=fbm(H,Wd,9,.6,42,ax=1.,ay=50.); nb=blur(n1,30); long_=long_*np.where(head,.12,1.); fine=fine*np.where(head,.2,1.)
    brass=mix(hexc('eac67f'),hexc('d9ac5e'),sm(-1.6,1.8,.15*long_+.55*n3)); brass=brass*(1+(.012*long_+.016*fine)*np.where(head,.12,1))[...,None]
    # neck and shoulder were heated when they were made: brown, with a violet-blue line where the heat ended
    yn=y+n1*.9+.5*n2; ann=sm(49.,56.5,yn)*ones*(~bul); brass=mix(brass,hexc('c39a5f'),.45*ann); brass=mix(brass,hexc('a58a7c'),.30*np.exp(-((yn-50.8)/1.9)**2)*(~bul)); brass=mix(brass,hexc('c98f5e'),.35*sm(63,69,yn)*(~bul))
    # tarnish: brown clouds with a darker rim, more towards the base, where it lay in cloth and was held
    tq=.75*n1+.45*n2+.55*n3+.7*sm(30,2,y)-.35*sm(40,52,y); tar=.30*sm(.35,1.25,tq)*(~bul)*(~head)*1.; brass=mix(brass,hexc('8a6334'),.60*tar); brass=mix(brass,hexc('6c4a28'),.05*np.exp(-((tq-.62)/.10)**2)*(~bul)*(~head))
    band_=np.exp(-((y-30-1.2*n1)/8.5)**2)*(~bul); brass=mix(brass,hexc('a57d46'),.12*band_*sm(-1,1,n2))       # a duller belt where the loop of the roll rubs it
    cop=mix(hexc('d8a283'),hexc('bb8468'),sm(-1.6,2,.15*long_+.5*n3)); cop=cop*(1+.012*long_+.02*fine)[...,None]; cop=mix(cop,hexc('e6b090'),.35*sm(90.5,94,y)*ones)
    cop=mix(cop,hexc('8d5a43'),.16*sm(.2,1.4,n1*.7+n2*.5+.3*n3)); base=np.where(bul[...,None],cop,brass); ro=.175+.018*n1+.010*n2+.022*long_+.012*fine; ro=np.where(bul,ro+.05,ro)+.10*tar+.05*ann+.05*band_
    hh=fine*.22e-6*(~head)+turn*.12e-6*(~bul)*(~head)+turn*.12e-6*bul
    # head face: concentric turning marks, primer slightly darker, soot in the ring
    base=np.where(head[...,None],base*np.array([.93,.92,.90],F),base); pr=(r<2.8)&(y<.7)&~bul; base=np.where(pr[...,None],mix(hexc('b9a07a'),hexc('8d7552'),sm(-1,1.5,turn[:,:1]*.6+n3*.3)),base); ring=np.exp(-((r-3.02)/.16)**2)*((y<.7)&~bul); base=mix(base,hexc('1f150d'),.9*ring*ones); ro=ro+.25*ring
    # dirt caught in the extractor groove and at the case mouth
    gr=np.exp(-((y-2.35)/.75)**2)*(r<7.3)*(~bul)*ones; base=mix(base,hexc('4a3218'),np.clip(gr*(.62+.10*n1),0,.85)); step_=np.exp(-((y-54.4)/.7)**2)*(~bul)+np.exp(-((y-59.8)/.6)**2)*(~bul); base=mix(base,hexc('5a3d22'),.38*step_*sm(-1.2,.8,n1+n2)); ro+=.14*gr
    mo=np.exp(-((v-split)*tot*1e3/.32)**2)*ones; base=mix(base,hexc('2a1a10'),.85*mo); ro+=.2*mo
    # scratches: many hairlines, a few loading marks along the axis
    s1=scratches(H,Wd,900,90,11); s2=scratches(H,Wd,130,420,12,ang=np.pi/2,spread=.10); s3=scratches(H,Wd,60,260,13,ang=0,spread=.25); s=np.maximum(np.maximum(s1*.35,s2*.5),s3*.35); s=np.where(head,s*.5,s)
    s4=scratches(H,Wd,26,520,14,ang=np.pi/2,spread=.05,width=(1,3)); s=np.maximum(s,s4*(~head)*.5); sb=blur(s,.6); base=mix(base,np.minimum(base*1.45+.14,1),np.clip(sb*1.35,0,.9)); ro+=.14*sb; hh=hh-sb*1.6e-6
    pit=specks(H,Wd,260,1.3,21); pit=pit*sm(.9,2.2,n3+n1*.6); base=mix(base,hexc('5b3c1c'),.65*pit); ro+=.2*pit; hh-=pit*3e-6
    # small dents and wobble so the reflection is not a perfect ruler line
    hh+=fbm(H,Wd,170,2.6,31)*.9e-6*(~head)
    # fingerprints: duller skin grease with ridges
    R=np.random.default_rng(5); fp=np.zeros((H,Wd),F); yy,xx=np.mgrid[0:H,0:Wd].astype(F)
    for (cx,cy,a) in ((260,620,.4),(700,900,-.5),(500,1350,.2),(860,480,.9),(180,1120,-1.)):
        ca,sa=np.cos(a),np.sin(a); X=((xx-cx+Wd/2)%Wd-Wd/2)*.0454; Y=(yy-cy)*.052; p=X*ca+Y*sa; q=-X*sa+Y*ca; e=np.exp(-((p/5.2)**4+(q/7.2)**4)); d=np.sqrt(p*p*1.3+(q+2.5)**2*.6)+.35*n1[...]*.5; rd=.5+.5*np.sin(d*2*np.pi/.48); fp=np.maximum(fp,e*(.35+.65*rd)*sm(-1.1,.7,n2+n1*.6))
    fp=blur(fp,9)*(~head); base=mix(base,base*np.array([.86,.80,.70],F),.16*fp); ro+=.10*fp      # skin grease as soft dull patches, no ridges
    # polished brass shows what stands round it: the dark glove and rifle as long bands, the sky as bright ones. In open snow the real reflections are all bright, so the bands are painted
    pz=(xx/Wd*3+.006*n1+.010*np.sin(y/13.)+.05)%1.; gs=lambda c,w:np.exp(-(((pz-c+.5)%1.-.5)/w)**2); side=(~head)*1.; tone=np.where(bul[...,None],np.array([.56,.33,.23],F),np.array([.54,.36,.13],F)); lite=np.where(bul[...,None],np.array([1.,.86,.78],F),np.array([1.,.91,.68],F))
    dk=np.clip(.80*np.where(bul,sm(.34,.55,pz)*sm(.76,.57,pz),sm(.30,.56,pz)*sm(.80,.58,pz))+.18*gs(.07,.06)+.16*sm(.82,.90,pz)*sm(1.,.92,pz),0,1)*side; base=mix(base,base*tone/np.array([.86,.70,.45],F),.86*dk*(1-.25*tar)); hl=np.clip(gs(.22,.075)+.35*gs(.78,.035),0,1)*side; base=mix(base,lite*np.ones_like(base),.66*hl*(1-.35*tar)*(1-.35*ann)*(.80+.20*sm(-1,1,n2))); ro=ro-.04*hl+.05*dk
    ao=1-.45*gr-.5*mo-.5*ring
    mat=g.material('round',im8(np.clip(base,0,1)),nrm=im8(normal(hh,.0454e-3,tot/H)),mr=orm(ao,np.clip(ro+.05,.12,.8),.80-.2*gr-.3*pit),metal=1,q=(76,80,72),half=('mr',))
    return g.mesh('cartridge',[(m,mat)])
