# The shot, layer by layer. Everything is meant as it arrives at the ear of the man who lies behind the rifle; levels in dB below the loudest moment.
from dsp import *
RAW='raw/';SFX='../'
def dry(v):
    """striker, blast of the suppressor, blow through the stock and the ground, ringing of the action"""
    g=np.random.default_rng(40+v);d=.55;T0=.008;u=lambda a:1+a*g.uniform(-1,1)
    strike=modes(.05,[[2150*u(.03),0,.030],[3370*u(.03),-1,.026],[4930*u(.03),-3,.020],[7600*u(.03),-7,.012]],g)+.5*filt(noise(.05,g),bp(2500,9000))*decay(.05,.0001,.0015)
    # the first milliseconds: bullet leaves faster than sound; ground, rock and suppressor throw it back at once
    t0=[0,.0011*u(.1),.0019*u(.1),.0034*u(.1),.0052*u(.1),.0078*u(.1),.0121*u(.1)];crack=rain(.08,np.array(t0)+.0004,[1,-.55,.5,.42,-.3,.24,.17],g,nwave(.00026))
    crack=causal(crack,mul(lp(11500,1),bell(3200,3,.6)));crack/=np.abs(crack).max()
    s1=load(SFX+'shot1.mp3');sA=load(RAW+'shotA.mp3');grit=[cut(s1,0,.16),cut(sA,0,.16),cut(s1,.0285,.15)][v%3];grit=causal(grit,mul(hp(650,2),lp(9000,1)));grit*=decay(len(grit)/SR,.0002,.010*u(.08));grit/=np.abs(grit).max()
    # gas that leaves the suppressor: short hoarse breath in the middle
    puff=causal(noise(.2,g),mul(bp(420,2300,1),bell(900,4,.7)))*decay(.2,.0012,.016);puff/=np.abs(puff).max()
    # the thump: pressure on the cheek and through the ground, falls from 165 to 58 Hz; its overtones are what a small loudspeaker plays
    t=tt(d);f=66+112*np.exp(-t/.016);ph=2*np.pi*np.cumsum(f)/SR;th=np.sin(ph)*(1-np.exp(-t/.0012))*np.exp(-t/.036)+.60*np.sin(2*ph+.5)*np.exp(-t/.036)+.42*np.sin(3*ph)*np.exp(-t/.034)+.26*np.sin(4*ph+1)*np.exp(-t/.030)
    th=sat(th,2.2)*np.exp(-(t/.13)**3)
    knock=modes(.3,[[212*u(.04),0,.20],[305*u(.04),0,.17],[398*u(.04),-2,.13],[560*u(.04),-7,.08]],g,.0008)+1.8*causal(noise(.3,g),bp(190,520,2))*decay(.3,.0015,.026);knock/=np.abs(knock).max()
    low=causal(cut(sA,0,.2,.0002),bp(70,420,2))*decay(.2,.0004,.045);low/=np.abs(low).max()
    # the stock comes back into the shoulder a moment later: dull, wood and coat
    back=modes(.25,[[121*u(.05),0,.16],[196*u(.05),-1,.14],[287*u(.05),-2,.11],[410*u(.05),-6,.08]],g,.004)+.9*causal(noise(.25,g),bp(160,900,1))*decay(.25,.004,.016);back/=np.abs(back).max()
    ring=modes(.5,[[1128*u(.01),0,.30],[1874*u(.01),-2,.24],[2736*u(.01),-3,.20],[4175*u(.01),-6,.13],[5920*u(.01),-10,.09]],g)*(1+.25*np.sin(2*np.pi*31*tt(.5)))
    o=mix((strike,0,-31),(crack,T0,0),(grit,T0,-5),(puff,T0+.0006,-11),(th,T0+.0020,-14),(knock,T0+.0026,-13),(low,T0+.002,-16),(back,T0+.046*u(.12),-18),(ring,T0+.002,-30),d=d)
    o=sat(o/np.abs(o).max(),1.15);return fade(o,.0005,.08)
def hiss(v):
    g=np.random.default_rng(60+v);a=causal(noise(.4,g),mul(bp(2400,9500,1),bell(5200,5,.5)));t=tt(.4);e=(1-np.exp(-t/.003))*(np.exp(-t/.030)+.10*np.exp(-t/.10));return fade(a*e,.0005,.05)
def rip(v,d=1.5):
    """the crack of the bullet comes back from every bump along its way: a tearing sound that runs away and gets duller"""
    g=np.random.default_rng(80+v);n=9000;t=.012+(d-.012)*g.random(n)**1.3;amp=(1+t/.06)**-1.05*np.exp(-t/.75)*np.exp(g.normal(0,.75,n))*g.choice([-1,1],n)*np.clip(t/.02,0,1)
    for k in range(9):q=g.uniform(.04,.75);s=(np.abs(t-q)<.012);amp[s]*=g.uniform(1.3,2.4)   # bigger rocks
    dens=np.sqrt(np.maximum((1-t/d),.02));a=rain(d,t,amp*dens,g,nwave(.0003));a=tv(a,lambda F,t:lp(700+7800*np.exp(-t/.21),1.5)(F)*hp(260,2)(F));return fade(a/np.abs(a).max(),.001,.3)
def slap(v,m,spread,d,rough=900):
    """a rock wall answers: first the nearest faces, then the rest of the wall; m = metres the sound has gone"""
    g=np.random.default_rng(v);x=-np.log(g.random(rough))*spread*np.where(g.random(rough)<.72,1,3.2);t=np.concatenate([[.004],.004+x]);amp=np.concatenate([[2.4],np.exp(-(t[1:]-.004)/spread*.28)*np.exp(g.normal(0,.6,rough))*g.choice([-1,1],rough,p=[.35,.65])*.55])
    for k in range(4):i=g.integers(1,rough);amp[i]*=3
    a=rain(d,t,amp,g,nwave(.00034));boom=rain(d,t[:90],amp[:90],g,fade(np.exp(-tt(.03)/.004)*np.sin(2*np.pi*150*tt(.03)),.0005,.01))   # what is left of the muzzle
    w=noise(d,g)*(1-np.exp(-tt(d)/.006))*np.exp(-tt(d)/(spread*1.9));a+=w*np.abs(a).max()*.05
    a=causal(a/np.abs(a).max()+.34*boom/np.abs(boom).max(),mul(far(m),lp(6500*(110/m)**.75,1.5),hp(120,2)));return fade(a/np.abs(a).max(),.001,min(.25,d*.4))
def valley(v,d=4.2):
    """the far side of the valley: soft swells that roll on, two ears. The body is a generated recording, the swells are made here"""
    raw=load(RAW+'valley.mp3',2);g=np.random.default_rng(100+v);out=[]
    sw=[[.30,.09,1.],[.92,.15,.66],[1.75,.24,.40],[2.70,.34,.19]]
    for c in(0,1):
        t=tt(d);e=np.zeros(len(t))
        for a,w,k in sw:
            a=a*(1+.05*g.uniform(-1,1))+c*g.uniform(-.05,.05);x=t-a;e+=k*np.where(x<0,np.exp(-.5*(x/(w*.55))**2),np.exp(-x/(w*1.9)))
        n=noise(d,g);cl=rain(d,g.random(2600)*d,g.normal(0,1,2600),g,nwave(.0006));n=n/np.sqrt((n*n).mean())+cl/np.sqrt((cl*cl).mean());r=raw[int((.42+.05*v)*SR):,1-c if v%2 else c];r=np.pad(r,(0,max(0,len(t)-len(r))))[:len(t)];r=r/np.sqrt((r[:SR]**2).mean())*(1-np.exp(-t/.25))
        a=n*e+r*.55;a=tv(a,lambda F,t:lp(1700*np.exp(-t/1.6)+240,1.6)(F)*hp(110,2)(F));out.append(a)
    m=max(np.abs(x).max() for x in out);return[fade(x/m,.05,.9) for x in out]
