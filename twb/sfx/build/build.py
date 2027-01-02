# All sounds of the playable part in one file: python3 build.py  ->  ../game.mp3 and ../../src/sfx.js (where each one begins, how long it is, how loud it is played)
# raw/ = generated recordings (ElevenLabs, 27 December), ../shot1.mp3 .. = the first ones, ../../voice/sfx = small sounds of the opening. The rest is worked out here. No other packages than numpy.
# python3 build.py look  writes every sound as wav to $W as well, for look.py and phone.py
import sys,os
from dsp import *
from shot import *
OPN='../../voice/sfx/';L=[]
def add(n,a,loud,pk=-1.5,loop=0,sq=0):
    """loud: how loud it is played in the game (loudest 400 ms, LUFS)"""
    a=np.asarray(a,float)
    if sq:a=sat(a/np.abs(a).max(),sq)          # hard metal close to the ear: the loudest half millisecond gives way, the rest comes nearer
    k=kweight(a);m=20*np.log10(np.abs(a).max());a=a*db(pk-m);L.append([n,a,loud-(k+pk-m),loop])
R=lambda n:load(RAW+n+'.mp3');G=lambda s:np.random.default_rng(s)
thunk=lambda g,u=1,d=.22:modes(d,[[168*u,0,.085],[247*u,-1,.08],[338*u,-2,.065],[452*u,-5,.05],[610*u,-9,.04]],g,.0007)
recv=lambda g,u=1,d=.4:modes(d,[[1176*u,0,.26],[1183*u,-3,.22],[1931*u,-3,.20],[2893*u,-4,.16],[4312*u,-7,.11],[6150*u,-12,.07]],g)
n1=lambda a:a/np.abs(a).max()
def slide(d,g,lo=900,hi=5200,up=True):  # oiled steel on steel: fine rough noise, faster in the middle
    t=tt(d);a=noise(d,g);am=.55+.45*filt(noise(d,g),bp(60,260))/.12*.35;e=np.sin(np.pi*np.clip(t/d,0,1)**(.8 if up else 1.2))**1.3;a=filt(a,mul(bp(lo,hi,1.5),bell(2700,6,.8),bell(1500,4,1.2)))*np.clip(am,.05,2)*e;return n1(a)
# ---- our shot
for v in range(3):add(f'shot{v}',dry(v),-14.2,sq=0)
for v in range(2):add(f'hiss{v}',hiss(v),-26)
for v in range(2):add(f'rip{v}',rip(v),-19.5)
# the rifle sinks back onto its bipod: two steel feet in packed snow, the joints take up their play, the strap slaps the stock
b1,b2,st1,st2=(load(OPN+n+'.mp3') for n in('bipod1','bipod2','stock1','stock2'))
for v in(0,1):
    g=G(620+v);add(f'settle{v}',fade(mix((n1(filt(res(cut([b1,b2][v],[.765,.785][v],.12,.006,.05),[.80,.74][v]),lp(3600,1.2))),0,0),(thunk(g,[.78,.71][v],.3),.013,-5),(n1(filt(res(cut([st1,st2][v],[.235,.50][v],.16,.004,.04),.9),lp(5200,1))),.052+.012*v,-9),(n1(filt(cut([st1,st2][v],[.315,.655][v],.07,.004,.03),lp(4200,1))),.118+.02*v,-13),d=.4),.001,.1),-32)
for v in range(2):add(f'left{v}',slap(200+v,126,.030,.6),-25);add(f'right{v}',slap(210+v,272,.050,.8),-23.5);add(f'stat{v}',slap(220+v,540,.105,1.2),-27)
for v in range(2):
    a,b=valley(v);add(f'val{v}L',a,-33);add(f'val{v}R',b,-33)
# ---- the bolt: four movements
RK=np.random.default_rng(78);RT=[(.0045+.05*RK.random()**1.4,RK.choice([-1,1])*RK.uniform(.6,1.4)) for _ in range(16)]   # rock and packed snow beside him throw it back at once, very softly
def by(a):b=filt(a,lp(5200,1));return fade(mix((a,0,0),*[(b*s,q,-20-26*q/.05) for q,s in RT],d=len(a)/SR+.05),0,.03)
bs1,bs2,bo2,lk,bt,rd,rl=load(OPN+'boltshut1.mp3'),load(OPN+'boltshut2.mp3'),load(OPN+'boltopen2.mp3'),R('lock'),R('bolt'),load(OPN+'round1.mp3'),load('../reload2.mp3')
for v in(0,1):
    g=G(300+v);u=1+(v-.5)*.03
    add(f'up{v}',by(mix((cut(bs2,.535,.022),.000,-13),(slide(.075,g,1200,4800),.004,-24),(n1(res(cut(bs2,.560,.10),.93*u)),.050,-1),(thunk(g,1.12*u),.0665,-13),(recv(g,.94*u),.066,-21),(n1(cut(rl,.70-.02,.05)) if v else n1(cut(bs1,.785,.03)),.082,-15),d=.30)),-27.5,sq=2.4)
    add(f'back{v}',by(mix((slide(.118,g),.0,-14),(n1(cut(bo2,.56,.075,.01,.01)),.02,-19),(n1(res(cut(bt,1.150,.30),.97*u)),.082,-3),(n1(res(cut(bo2,.622,.13),.9*u)),.098,-6),(thunk(g,.92*u),.1135,-9),(recv(g,.88*u),.113,-17),d=.45)),-24.5,sq=2.4)
    add(f'fwd{v}',by(mix((n1(cut(bs2,.196,.03)),.0,-15),(slide(.15,g,1000,6500,False),.015,-17),(n1(res(cut(rd,.445,.16),1.04*u)),.045,-5),(modes(.2,[[3350*u,0,.09],[5230*u,-4,.07],[7100*u,-9,.05]],g),.108,-24),(n1(res(cut(bs1,.785,.045),.95*u)),.183,-6),(thunk(g,1.05*u),.196,-11),(recv(g,1.0*u),.196,-22),d=.45)),-25,sq=2.4)
    add(f'down{v}',by(mix((n1(res(cut(lk,.155,.24),.96*u)),.0,-1),(thunk(g,.84*u,.3),.0395,-5.5),(n1(cut(bs1,.822,.12)),.026,-8),(recv(g,.90*u),.040,-15),(slide(.03,g,1500,7000),.004,-22),d=.45)),-22,sq=2.4)
def ting(v):
    g=G(330+v);u=[1,1.035,.97][v];m=[]
    for f,l,r in[[3180,-9,.20],[4460,0,.34],[6230,-3,.27],[8120,-5,.19],[10900,-10,.12]]:m+=[[f*u,l,r],[f*u*1.0065,l-4,r*.9]]
    a=modes(.5,m,g,.00015)*(1+.28*np.sin(2*np.pi*(47+6*v)*tt(.5)));b=mix((a,0,0),(modes(.35,m[2:],g,.00015),.043+.012*v,-9),(n1(cut(bs2,.545,.01,.0005,.004)),0,-10),d=.55);return fade(b,.0002,.1)
for v in range(3):add(f'ting{v}',ting(v),-31)
sn=R('snowhit')
def land(v):
    g=G(340+v);d=1.1;a=n1(filt(cut(sn,.245,.35),lp(1300,1.5)));p=n1(filt(noise(.12,g),bp(280,2400,1))*decay(.12,.002,.020));tk=modes(.05,[[4300,0,.018],[6100,-3,.014]],g);t=tt(d);h=filt(noise(d,g),mul(bp(3200,9500,1.5)))*np.clip(filt(noise(d,g),lp(28,1))*9+.6,0,2.5)*(1-np.exp(-t/.05))*np.exp(-t/.26)
    return fade(mix((a,0,-6),(p,.002,-3),(tk,.004,-17),(n1(h),.03,-21),d=d),.001,.3)
for v in range(2):add(f'land{v}',land(v),-35)
mg=R('mag');g=G(350)
add('magout',by(mix((n1(cut(rl,.395,.06)),0,-6),(n1(cut(mg,1.055,.34)),.03,-1),(slide(.16,g,700,4200),.075,-16),(thunk(g,1.2),.047,-9),d=.55)),-25,sq=2.4)
add('magin',by(mix((slide(.12,g,700,4200,False),0,-16),(n1(cut(rl,2.075,.10)),.02,-9),(n1(cut(mg,2.815,.17,.002,.05)),.112,-1),(n1(cut(rl,2.27,.13)),.10,-6),(thunk(g,.98),.140,-3),(recv(g,.8),.140,-20),d=.55)),-21.5,sq=2.4)
add('tap',by(mix((n1(cut(bs1,.21,.08)),0,-7),(thunk(g,.86),.006,-1),(n1(filt(noise(.08,g),bp(300,1500,1))*decay(.08,.001,.012)),.004,-6),d=.35)),-26,sq=2.4)
add('empty',by(mix((n1(filt(cut(bs2,.188,.03),hp(500))),0,-3),(recv(g,1.25,.25),.011,-14),(thunk(g,1.5,.12),.008,-10),d=.28)),-28,sq=2.4)
# ---- his breath and heart
bo,ga=R('breathout'),R('gasp')
clean=lambda a:filt(a,mul(hp(170,2),lp(9500,1)))
add('out',clean(fade(res(cut(bo,.10,1.05,.02,.3),1.32),.05,.35)),-31);add('gasp',clean(cut(ga,.585,.62,.012,.28)),-26);add('in',clean(filt(res(cut(ga,.60,.50,.10,.25),.72),lp(3600,1.5))),-35)
t=tt(1.0);add('strain',clean(cut(bo,.20,1.0,.15,.35)*(1+.55*np.sin(2*np.pi*(8.5*t+.5*np.sin(5*t))))),-37)
hr=load('../heart1.mp3');b=n1(cut(hr,2.555,.62,.01,.15));q=filt(np.tanh(b*9),bp(190,520,3));add('beat',n1(b*.8+n1(q)*.9),-31.5)
# ---- what the bullet meets, 268 m away: air takes the top, the delay is made in the game
A=lambda m,f=9000:mul(far(m),lp(f,1.5))
bd=R('body')
for v in(0,1):
    g=G(400+v);u=[.94,1.02][v];w=n1(causal(noise(.1,g),bp(420,1900,1.5))*decay(.1,.0006,.009));a=mix((n1(res(cut(bd,.186,.34),u)),0,0),(w,.001,-6),(n1(filt(res(cut(bd,.205,.2),u*.8),lp(700))),.062+.012*v,-8),(n1(causal(noise(.3,g),bp(700,2600,1))*decay(.3,.01,.05)),.02,-24),d=.6);add(f'body{v}',causal(sat(n1(a),1.6),A(268,2600)),-22)
add('fall',causal(mix((n1(res(cut(bd,.186,.34),.66)),0,0),(n1(cut(load(OPN+'snow2.mp3'),2.2,.35,.03,.15)),.0,-7),(n1(res(cut(bd,.19,.2),.8)),.11,-9),d=.8),A(268,1500)),-31)
sg=R('sign');sg=sg[onset(sg,.05)-20:]
def ringing(a,d,k=14):               # the notes of the recording, held longer; the plate swings on its chains while it rings
    x=a[int(.12*SR):int(1.2*SR)]*np.hanning(int(1.2*SR)-int(.12*SR));X=np.abs(np.fft.rfft(x,1<<18));F=np.fft.rfftfreq(1<<18,1/SR);out=[];X[(F<240)|(F>5200)]=0
    for _ in range(k):i=int(np.argmax(X));out.append([F[i],20*np.log10(X[i]),0]);X[(F>F[i]*.985)&(F<F[i]*1.015)]=0
    m=max(o[1] for o in out);g=G(420);M=[]
    for f,l,_ in out:r=float(np.clip(3.6*(900/f)**.55,1.1,4.2));M+=[[f,l-m,r],[f*(1+.0011*g.uniform(.6,1.4)),l-m-5,r*.9]]
    for f,l in[[312,-9],[467,-7],[741,-8]]:M.append([f,l,3.6])
    t=tt(d);return n1(modes(d,M,g,.001))*(1+.20*np.sin(2*np.pi*1.7*t+1)+.10*np.sin(2*np.pi*3.1*t))
g=G(421);d=4.2;add('sign0',fade(causal(sat(mix((n1(sg[:int(3.5*SR)]),0,0),(ringing(sg,d),.0015,-7.5),(n1(cut(sheet:=R('sheet'),3.02,.5,.002,.3)),.0,-12),(thunk(g,.7,.3),0,-8),d=d),1.25),A(268,7000)),0,1.2),-21)
for v in(0,1):add(f'snow{v}',causal(res(cut(sn,.252,.55,.002,.3),[.95,1.1][v]),A(268,2100)),-34)
rk,rc=R('rock'),R('ricochet')
for v in(0,1):add(f'rock{v}',causal(mix((n1(res(cut(rk,.415,.75,.001,.3),[1,1.12][v])),0,0),(n1(nwave(.0005)),0,-6),d=.8),A(268,5200)),-26)
def whine(v):                        # a torn bullet that tumbles away: the note falls and flutters
    g=G(440+v);d=1.15;t=tt(d);f=[2350,1720][v]*(.52+.48*np.exp(-t/[.42,.60][v]))*(1+.012*np.sin(2*np.pi*(38-14*t)*t));p=2*np.pi*np.cumsum(f)/SR;e=(1-np.exp(-t/.012))*np.exp(-t/[.30,.36][v]);a=(np.sin(p)+.15*np.sin(2.01*p))*e*(1+.45*np.sin(2*np.pi*(38-14*t)*t));b=n1(tv(noise(d,g),lambda F,q:np.exp(-.5*((F-f[min(len(f)-1,int(q*SR))])/160)**2)))*e
    return fade(causal(n1(a)*.16+b*.55+np.pad(n1(res(cut(rc,.0,1.0,.01,.4),[1.1,.9][v])),(0,len(a)))[:len(a)],A(200,5200)),.004,.3)
for v in(0,1):add(f'rico{v}',whine(v),-32)
add('wood',causal(cut(R('wood'),.0,.6,.001,.2),A(268,4200)),-26);add('drum',causal(cut(R('drum'),.0,1.6,.0005,.5),A(268,5200)),-24);add('glass',causal(cut(R('glass'),.0,1.0,.0005,.3),A(268,8000)),-28)
# ---- a bullet that passes him, and the rifle it came from
sp,fs=R('snap'),R('farshot')
for v in(0,1):
    g=G(500+v);c=rain(.06,[.001,.00185+.0003*v,.0031,.0062],[1,.55,-.35,.22],g,nwave(.00030));w=n1(causal(noise(.25,g),bp(1800,9000,1))*decay(.25,.0008,.016));lo=n1(modes(.1,[[240,0,.05],[330,-2,.045],[470,-5,.04]],g,.0005))
    a=mix((n1(c),0,0),(w,.0012,-7),(n1(sp[onset(sp):onset(sp)+int(.25*SR)]),.0008,-6),(lo,.0012,-10),d=.32);add(f'snap{v}',fade(sat(n1(a),1.5),.0002,.1),-17.5)
    add(f'chips{v}',mix((n1(res(cut(rk,.418,.10,.0005,.05),[1.05,.9][v])),0,0),(n1(res(cut(rk,.60,.80,.02,.25),[1,1.15][v])),.06,-7),(lo,.001,-7),d=1.0),-20.5)
    x=cut(fs,0,2.6,.0005,.8);x=res(x,[1,.93][v]);add(f'rep{v}',causal(mix((x,0,0),(n1(modes(.3,[[118,0,.16],[196,-2,.13],[290,-4,.10]],g,.003))*np.abs(x).max(),.0,-4),d=2.6),A(285,2600)),-25)
# ---- the wind: loops without a seam, even in level; the game makes them swell with the gusts
def even(a,s=.5):return a/np.sqrt(smooth(a*a,s*SR))
def loop(a,x):x=int(x*SR);b=a[:-x].copy();f=np.linspace(0,1,x);b[:x]=b[:x]*np.sqrt(f)+a[-x:]*np.sqrt(1-f);return b
g=G(600);wa=cut(R('windA'),2.5,13.2,.0,.0);w1=cut(load('../wind1.mp3'),6,13.2,0,0);n=len(wa)
air=filt(g.standard_normal(n),lambda F:np.where(F>0,(np.maximum(F,60)/400)**-.85,0)*lp(9000,1)(F)*hp(120,1)(F));air=even(air)*np.sqrt(smooth(np.exp(.35*even(filt(g.standard_normal(n),lp(3)))),.01*SR))
add('wind',loop(even(wa)*.6+even(w1)*.45+even(air)*.55,1.2),-24,loop=1)
t=n;rb=filt(g.standard_normal(int(8.2*SR)),mul(bp(38,150,1.5)));m=filt(g.standard_normal(len(rb)),lp(5,1));m=np.exp(.75*m/m.std());md=filt(g.standard_normal(len(rb)),bp(180,380,2));add('rumble',loop(even(even(rb)*m+even(md)*m*.35,1.5),1.2),-27,loop=1)
d=7.2;x=g.standard_normal(int(d*SR));f0=lambda q:1040*(1+.035*np.sin(2*np.pi*q/2.9)+.02*np.sin(2*np.pi*q/1.07+1));x=tv(x,lambda F,q:np.exp(-.5*((F-f0(q))/26)**2)+.16*np.exp(-.5*((F-1.51*f0(q))/40)**2)+.05*np.exp(-.5*((F-f0(q))/260)**2),4096);add('whistle',loop(even(x,.6),1.2),-30,loop=1)
fl=R('flutter')
for i,(a,b) in enumerate([(5.62,.50),(6.33,.48),(7.38,.50),(3.52,.42),(8.98,.55)]):add(f'flap{i}',filt(cut(fl,a,b,.02,.12),mul(hp(130,2),bell(2500,4,.6))),-32)
# ---- small sounds of the station, 270 to 300 m away
rp,sq,tp=R('rope'),R('squeak'),R('tarp')
for i,a in enumerate([1.165,2.36,3.47]):add(f'rope{i}',causal(cut(rp,a,.6,.002,.3),A(290,3800)),-38)
for i,(a,b) in enumerate([(.42,.50),(4.08,.34)]):add(f'squeak{i}',filt(cut(sq,a,b,.02,.1),A(270,4200)),-40)
for i,(a,b) in enumerate([(3.0,1.5),(1.17,.8)]):add(f'sheet{i}',causal(cut(sheet,a,b,.004,.5),A(280,2600)),-37)
for i,(a,b) in enumerate([(.55,.7),(2.85,.40),(4.72,.45)]):add(f'tarp{i}',causal(cut(tp,a,b,.02,.2),A(280,2400)),-37)
# ice on the steel cables cracks all morning (Ruth says it): a snap, and behind it the note that runs along the cable, high tones first (bending waves)
def ice(v):
    g=G(640+v);d=1.3;t=tt(d);k=[.62,.95,.45][v];o=np.zeros(len(t));w=filt(noise(d,g),lp(180,2));w/=w.std()
    for q,l in[(0,1),(.17*k,.3)]:
        x=np.maximum(t-q,0);f=130+(k*4.2/(x+.021*k))**2*(1+.02*w);w2=np.minimum(1,(3800/f)**2);o+=l*np.sin(2*np.pi*np.cumsum(f)/SR)*(t>=q)*w2*np.exp(-x/(.045+.03*k))*(1-np.exp(-x/.0006))*(1+.5*w)
    c=rain(d,g.gamma(1.2,.006,40),np.exp(g.normal(0,.7,40))*g.choice([-1,1],40),g,nwave(.0002));return fade(causal(n1(o)*.30+n1(c)+np.pad(n1(cut(R('rock'),.418,.25,.0003,.15)),(0,len(t)))[:len(t)]*.35,A(260,6500)),.0003,.4)
for v in range(3):add(f'ice{v}',ice(v),-37)
# the story at the station (2 January): the steel door, the snow vehicle, the doors of the cable car, the people who come out. Times inside the sounds follow the picture
sd=R('steeldoor');gq=res(cut(sq,.42,.50,.08,.15),.34);gt=tt(1.35);add('door',fade(causal(mix((n1(cut(sd,.55,.42,.004,.1)),0,-3),(n1(tv(gq[:len(gt)]*np.hanning(len(gt[:len(gq)])),lambda F,t:lp(1500,1.5)(F)*hp(160,1)(F))),.30,-15),(n1(filt(cut(sd,2.86,.9,.003,.4),lp(900,1))),1.88,0),d=2.9),A(268,2400)),.001,.3),-31)
sc=R('snowcat');sc=sc[:int(13.6*SR)];add('snowcat',fade(causal(sc/np.sqrt(smooth(sc*sc,.9*SR)+1e-7)**.55,mul(A(235,2600),hp(55,1))),.05,2.2),-32.5)
cd=R('cardoor');add('cardoor',fade(causal(mix((n1(cut(cd,.44,.12,.004,.05)),0,0),(n1(res(cut(cd,.58,1.85,.08,.2),1.42)),.12,-8),(thunk(G(660),.8,.3),1.34,-2),d=1.8),A(262,3200)),.002,.2),-33)
pp=R('people');add('people',loop(causal(pp/np.sqrt(smooth(pp*pp,1.5*SR)+1e-8)**.6,mul(A(262,3400),hp(170,1.5))),1.3),-33,loop=1)
add('siren',load('../siren2.mp3'),-22);add('wipe',filt(load('../wipe1.mp3'),hp(140)),-36)
# ---- the answer of the place: snow swallows, a few walls speak
def room(s):
    g=G(s);d=1.9;t=tt(d);a=g.standard_normal(len(t))*np.exp(-t/.23)*(1-np.exp(-t/.03))*.16
    for q,k in[(.021,.5),(.047,.42),(.083,.5),(.128,.36),(.19,.42),(.27,.30),(.39,.26),(.52,.17)]:i=int(q*(1+.16*g.uniform(-1,1))*SR);w=int(g.uniform(.002,.012)*SR);a[i:i+w]+=g.standard_normal(w)*np.exp(-np.arange(w)/(w/3))*k
    return fade(tv(a,lambda F,q:lp(300+3600*np.exp(-q/.28),1.5)(F)*hp(140,1.5)(F),512),0,.5)
irs=[room(700),room(701)]
for n_,a in zip('LR',irs):add('room'+n_,a/np.sqrt((a*a).sum())*.1,-20)
# ---- one file: a sharp click at the start tells the game how many samples the phone put in front
if __name__=='__main__':
    gap=int(.05*SR);o=[np.zeros(int(.02*SR))];mark=np.zeros(int(.13*SR));mark[0:3]=[.9,-.9,.5];o.append(mark);p=sum(map(len,o));T={}
    for n_,a,gain,lo in L:
        T[n_]=[round(p/SR,4),round(len(a)/SR,4),round(gain,1)]+([1] if lo else []);o+=[a,np.zeros(gap)];p+=len(a)+gap
    a=np.concatenate(o);mp3('../game.mp3',a,'160k')
    open('../../src/sfx.js','w').write("// Written by sfx/build/build.py, do not change by hand. sfx/game.mp3 holds all sounds of the game one after the other, after a click at MARK that tells where the file really begins on this device.\n// name: [begins at second, length, dB in the mix, 1 = a loop]\nexport const MARK=.02,LONG="+f"{len(a)/SR:.2f}"+";\nexport const SFX="+"{"+",\n".join(f"{k}:[{','.join(map(str,v))}]" for k,v in T.items()).replace("'",'')+"};\n")
    print(f'{len(L)} sounds, {len(a)/SR:.1f} s, {os.path.getsize("../game.mp3")/1e6:.2f} MB')
    if 'look' in sys.argv:
        W='/tmp/twb-extra/work/snd/';os.makedirs(W,exist_ok=True)
        for n_,a,gain,lo in L:wav(W+n_+'.wav',a)
        for n_,a,gain,lo in L:b=filt(a,mul(hp(230,3),lp(12000,1)));print(f'{n_:8s} {len(a)/SR:5.2f}s gain {gain:6.1f}  peak in the game {gain-1.5:6.1f}  loud {kweight(a)+gain:6.1f}  phone {kweight(b)+gain:6.1f}')
