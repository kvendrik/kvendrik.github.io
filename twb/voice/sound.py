# The whole sound of the opening: voices, wind and every small thing his hands do, each at its moment in the animation (src/shots/*.js). Stereo.   cd voice && python3 sound.py [look]
# The wind follows src/wind.js (the same gusts as in the picture) by the law of the game (src/play-sound.js); rifle and bolt are the very sounds of the game (sfx/build/build.py), so that he works the same rifle before and after.
# It is 120.2 s long: at 118 s the game begins with its own wind and this one goes away under it.
import sys,os,json,subprocess
HERE=os.path.dirname(os.path.abspath(__file__));B=HERE+'/../sfx/build';sys.path.insert(0,B);os.chdir(B)
from dsp import *
import build as game
os.chdir(HERE)
T=118;END=120.2;n=int(END*SR);rng=np.random.default_rng(3);tm=np.arange(n)/SR
GAME={a[0]:a[1]*db(a[2]) for a in game.L};from_=lambda p:load(f'sfx/{p}.mp3')
L=np.zeros(n);R=np.zeros(n);DO=[]
# ---- the place close to him: he sits before rock and packed snow; everything he touches comes back from it at once, very softly
g0=np.random.default_rng(77);IR=np.zeros((int(.07*SR),2));IR[0]=1
for k in range(22):
    q=.004+.05*g0.random()**1.4;IR[int(q*SR),g0.integers(0,2)]+=g0.choice([-1,1])*.085*np.exp(-q/.022)*g0.uniform(.6,1.4)
def put(a,t,loud,pan=0,at=None,rate=1.,top=0,bot=0,env_=None,to=None):
    """a = sound or name of a recording; t = its beginning, or the moment of second `at` inside the sound ('hit' = its loudest); loud = loudest 400 ms in LUFS (None: as in the game); top, bot = nothing above, below"""
    global L,R
    a=from_(a) if isinstance(a,str) else np.array(a)
    if rate!=1:a=res(a,rate);at=at/rate if isinstance(at,float) else at
    if top or bot:a=causal(a,mul(lp(top or 20000,1.5),hp(bot or 30,1.5)))
    if env_ is not None:a=a*np.interp(np.arange(len(a))/SR,*env_)
    if loud is not None:a=a*db(loud-kweight(a))
    i=int(t*SR)-(int(np.argmax(env(a,4))) if at=='hit' else int((at or 0)*SR))
    if i<0:a=a[-i:];i=0
    c=(pan+1)*np.pi/4
    for ch,k,e in((L,np.cos(c),0),(R,np.sin(c),1)):
        b=conv(a,IR[:,e]*.92+.08*IR[:,1-e]);b=b[:n-i];ch[i:i+len(b)]+=b*k*(1.41 if to is None else to)/1.0
    DO.append((t,loud))
def G_(name,t,pan=.1,off=0,at=None,**k):put(GAME[name]*db(off),t,None,pan,at,**k)
def piece(p,f,l,i=.01,o=.06):return cut(from_(p),f,l,i,o)
# cloth of the sleeves, the jacket and the trousers: pieces of four recordings, never twice the same
CL=[('lift2',.30,.46),('lift1',.34,.34),('lift2',.44,.33),('snow1',.78,.60),('lift1',.45,.24),('snow2',1.05,.62)]
def cloth(t,d,loud,pan=0,top=4200):
    k=len([0 for x in DO if x[1]=='c']);p,f,l=CL[k%len(CL)];a=piece(p,f,l,.05,.12);r=l/d*rng.uniform(.9,1.1);a=res(a,float(np.clip(r,.62,1.25)));e=int(len(a));w=np.sin(np.pi*np.linspace(0,1,e)**.8)**.7
    put(a*w,t,loud,pan,top=top,bot=140);DO[-1]=(t,'c')
def thud(f=95,d=.25,s=1,top=900):      # something soft meets something soft
    g=np.random.default_rng(int(s*991));return causal(modes(d,[[f,0,.12],[f*1.63,-3,.10],[f*2.7,-8,.07]],g,.004)+.8*noise(d,g)*decay(d,.003,.018),lp(top,1.5))
def tick(f=2600,d=.06,s=1):g=np.random.default_rng(int(s*977));return modes(d,[[f,0,.035],[f*1.57,-3,.028],[f*2.31,-7,.02]],g,.0002)+.4*filt(noise(d,g),bp(1500,9000))*decay(d,.0002,.002)
if __name__=='__main__':
    # ---- wind
    js="import {press,eddy,gust,AIR} from '../src/wind.js';AIR.at=t=>1.407+.593*Math.min(1,Math.max(0,(t-112)/5.5));const H={x:0,y:.4,z:0},S={x:8,y:4,z:-268},o=[];for(let i=0;i<=121*20;i++){const t=i/20;o.push([Math.sqrt(press(H,t)),eddy(H,t,1),eddy(H,t,2),gust(H,t),gust(S,t)])}console.log(JSON.stringify(o))"
    W=np.array(json.loads(subprocess.run(['node','--input-type=module','-e',js],capture_output=True,check=True,text=True,cwd=HERE).stdout));q=np.arange(len(W))/20;v,e1,e2,gu,gs=(np.interp(tm,q,W[:,i]) for i in range(5))
    lv=np.maximum(-8.5,27*np.log10(np.maximum(.2,v)))+np.interp(tm,[0,2.2,104,112,118],[7.5,6,6.5,4,0])*np.clip((1.15-v)/.5,0,1);f=520+2300*v**1.7
    def run(name,off=0):a=GAME[name];i=(np.arange(n)+int(off*SR))%len(a);return a[i]
    for ch,off,e,s,p in((0,0,e1,1,-.8),(1,5.4,e2,-1.5,.8)):
        a=run('wind',off);fc=np.clip(f*(1+.3*e),350,9000);a=tv(a,lambda F,x:lp(fc[min(n-1,int(x*SR))],1)(F)**2)*db(-15.5+lv+s+2.6*e);c=(p+1)*np.pi/4;L+=a*np.cos(c);R+=a*np.sin(c)
    a=run('rumble')*db(-16+30*np.log10(np.maximum(.2,v))+3);L+=a*.8;R+=a*.6
    w=np.clip((v-.92)/.3,0,1)**2*np.interp(tm,[61,64,118],[0,1,1]);x=np.cumsum(.72+.34*v);a=GAME['whistle'];a=np.interp(x%(len(a)-1),np.arange(len(a)),a)*w*db(-21);L+=a*.6;R+=a*.8      # over the suppressor, from the time it is on the barrel
    m=np.ones(n);m[int(T*SR):]=np.cos(np.linspace(0,np.pi/2,n-int(T*SR)));m[:int(.9*SR)]*=np.linspace(0,1,int(.9*SR))**1.5;L*=m;R*=m
    wl,wr=L.copy(),R.copy();L[:]=0;R[:]=0
    # cloth in the wind: sleeves and hood first, from 31.4 s on the free edge of the canvas; never while he speaks
    t=2.0
    while t<117:
        i=int(t*SR);k=max(0,gu[i]*1.25-.35)
        if rng.random()<k*.9:
            far_=t>31.4 and rng.random()<.7;G_(f'flap{rng.integers(0,5)}',t,(-.55 if t<72 else -.35) if far_ else rng.choice([-.8,.75]),-5.5+7*k+rng.uniform(-3,2)+(2 if far_ else -3),rate=rng.uniform(.85,1.15) if far_ else rng.uniform(.7,.85),top=7000 if far_ else 2600)
        t+=rng.uniform(.16,.42)
    # the station answers .8 s later: rope, loose sheet of the wreck, ice on the cables
    last=-9
    for t in np.arange(1,117,.25):
        if gs[int(t*SR)]>.62 and t-last>1.1 and rng.random()<.55:last=t;G_(f'rope{rng.integers(0,3)}',t+.8,.15,rng.uniform(-3,2)+(4 if t>105 else 0),rate=rng.uniform(.94,1.06))
    G_('sheet0',42.15,-.2,4);G_('squeak0',43.35,-.2,2);G_('sheet1',107.5,-.15,3);G_('squeak1',109.3,-.3,2);G_('tarp1',115.35,.2,3)
    for t,i,p in((7.15,1,.4),(37.9,0,-.5),(63.35,2,.5),(80.25,1,-.3),(91.0,0,.35)):G_(f'ice{i}',t,p,2)
    # ---- 0 to 25.5: the cigarette, the tin
    P=put
    P(piece('draw1',.42,1.20,.15,.15),1.35,-36,.02,bot=150);P(piece('draw2',.1,1.6,.2,.3),10.0,-36,.02,bot=150)
    for t0,t1,l in((.6,2.9,-43),(9.9,11.6,-39)):            # paper and tobacco crackle while the ember glows
        c=rain(t1-t0,rng.random(70)*(t1-t0),np.exp(rng.normal(0,.9,70)),rng,nwave(.0001));P(filt(c,bp(1500,9000,1)),t0,l,.05,env_=([0,.5,t1-t0-.4,t1-t0],[0,1,1,0]))
    P('exhale1',3.95,-33.5,bot=180);P('exhale2',12.5,-34,bot=180)
    cloth(3.2,1.1,-40,.3);P(thud(120,s=2),4.95,-43,.3);cloth(8.85,.8,-41,.25);cloth(13.05,1.1,-41,.3);cloth(16.75,1.1,-36,0);cloth(17.5,.8,-39,-.35)
    P('stub1',18.12,-32,.08,at=.20);st=causal(noise(.9,rng),bp(2600,9000,1))*decay(.9,.02,.16);P(st,18.18,-37,.08);P('stub2',18.5,-37,.08,at=.2)
    cloth(19.0,.9,-39,-.2);P(piece('tinopen1',.70,.28,.004,.1),20.21,-34,-.18,at='hit');P(tick(3300,s=3),20.09,-41,-.18);P(tick(1900,.05,4),22.2,-45,-.1,top=3000)
    P('tinshut1',22.86,-27,-.12,at='hit');cloth(23.5,.9,-39,-.3);P(thud(115,s=5),24.15,-42,.3);P(thud(120,s=6),25.45,-43,-.3);cloth(24.5,.8,-42,-.3)
    # ---- 25.5 to 42.6: canvas, field glasses
    cloth(26.1,1.5,-37,0);P(thud(88,s=7),27.8,-40,0)
    P(piece('canvas1',.55,.62,.05,.12),28.3,-33,-.42);P(tick(2450,.09,8),28.53,-37,-.42);P(tick(2100,.07,9),28.93,-40,-.45)
    a=piece('canvas2',.62,1.92,.03,.05);P(a,29.33,-23.5,-.2,bot=70,env_=([0,.25,.55,.95,1.35,1.92],[.15,.7,1,.85,.45,0]));P(piece('canvas1',1.5,1.1,.05,.3),30.25,-32,.15,env_=([0,.3,1.1],[.3,1,0]))
    for t,l,p in((29.78,-38,-.3),(30.22,-36,-.1),(30.62,-37,.1),(31.02,-38,.25)):P(piece('round1',.35,.25,.002,.1),t,l,p,top=2600,rate=.8)
    P(thud(70,.35,10),31.38,-36,.3);P(piece('canvas1',.1,1.3,.2,.3),30.8,-37,-.1,top=3000)
    for k,t in enumerate((33.08,33.16,33.29)):G_(f'ting{k}',t,.2,-16,top=5500)
    P(piece('lift1',.34,.34,.05,.1),35.0,-41,.15,rate=.55,top=1800);P(piece('lift2',.40,.35,.05,.1),35.55,-40,.15,rate=.6,top=2000)
    cloth(36.05,1.0,-36,-.1);P(tick(1500,.05,11),37.38,-39,-.1,top=3500);cloth(37.9,1.1,-40,-.2);P(thud(210,.12,12,1800),39.12,-42,0);cloth(41.85,.5,-41,-.2);P(thud(150,.2,13,1500),42.46,-37,-.05);P(tick(1700,.05,14),42.5,-43,-.05,top=3500)
    # ---- 41.3 to 49: the rifle
    P(thud(240,.1,15,2200),41.36,-40,.4);P(piece('snow1',.80,.56,.03,.12),42.3,-32,.35);cloth(42.5,1.0,-37,.3);P(piece('bipod2',.72,.2,.02,.08),42.75,-40,.3,top=2500);P(thud(105,s=16),44.2,-37,.1)
    P(piece('stock1',.18,.24,.01,.06),44.7,-33,.15);P(tick(2900,.07,17),44.74,-36,.15);a=from_('stock1');P(cut(a,.42,.20,.05,.02),45.98,-38,.1);P(cut(a,.60,.16,.01,.06),46.18,-21,.05,at='hit');P(thud(128,.3,18),46.185,-30,.05)
    cloth(46.7,.8,-39,0);P(thud(92,.3,19),47.45,-35,.05);P(piece('bipod1',.76,.14,.01,.08),47.46,-39,-.2,top=3200);cloth(48.0,.7,-41,.2)
    # ---- 49 to 63: the suppressor
    cloth(49.0,.9,-38,0);P(piece('canvas1',.9,.5,.04,.12),49.98,-35,-.4);P(piece('lift2',.30,.46,.03,.1),50.05,-37,-.4,rate=.8);cloth(50.7,.8,-40,-.1)
    tube=lambda s,u=1:modes(.5,[[690*u,0,.22],[1480*u,-2,.18],[2390*u,-5,.14],[3720*u,-9,.10]],np.random.default_rng(s),.0008)
    P(game.slide(.25,np.random.default_rng(31),600,4200),51.93,-34,-.35);P(n1:=game.n1(tube(32))*.5+game.n1(game.thunk(np.random.default_rng(33),.95,.5)),52.17,-29,-.35);P(cut(from_('boltshut2'),.535,.03,.001,.01),52.165,-37,-.35)
    for i,(t,d) in enumerate([(52.95,.62),(54.1,.62),(55.25,.62),(56.35,.65),(61.55,.80)]):
        k=i==4;u=np.random.default_rng(40+i);e=([0,.12,d*.75,d],[0,1,.8,0]);P(piece(f'thread{1+i%2}',[.14,.28][i%2],[.38,.46][i%2],.03,.08),t+.02,-33+3*k,-.35,rate=[.62,.74,.6,.72,.5][i],bot=150);P(game.slide(d,u,500,3400)*(1+.35*np.sin(2*np.pi*(6-2*k)*tt(d)**1.2)),t,-38+2*k,-.35,env_=e)
        P(thud(260,.08,50+i,2400),t+d+.10,-45,-.35)
    P(game.n1(tube(39,1.02))*.3+game.n1(game.thunk(np.random.default_rng(38),1.1,.5)),62.33,-33,-.35)
    # ---- 63 to 80: down behind the rifle
    cloth(63.5,1.0,-39,-.1);P(tick(2300,.06,60),64.66,-41,-.1,top=4000);P(piece('bipod1',.53,.05,.005,.02),65.3,-34,-.08);P(modes(.35,[[410,0,.3],[820,-4,.22],[1310,-9,.15]],rng,.002),65.32,-40,-.08);P('bipod1',65.72,-23,-.08,at='hit');P(thud(150,.2,61),65.722,-32,-.08)
    cloth(66.0,.6,-41,0);P('lift1',67.25,-36,.05);cloth(67.9,.9,-37,0);P(piece('snow1',1.9,.52,.03,.06),69.0,-31,.02,at='hit');G_('settle0',69.0,0,-2);P(thud(74,.3,62),69.0,-32,0)
    P(tick(1300,.06,63),69.9,-38,-.1,top=3000);cloth(70.0,.8,-40,-.2);P(thud(165,.2,64,1600),70.88,-31,-.3);P(tick(1800,.07,65),70.885,-38,-.3,top=4000)
    P(thud(140,.2,660,1800),71.35,-34,-.35);P(piece('canvas1',.5,1.3,.08,.35),71.33,-33,-.35);cloth(71.5,1.1,-32,-.1);P(piece('snow2',1.05,.63,.15,.1),71.7,-32,0);P(thud(66,.3,66),72.35,-35,.1)
    # the chest hits the ground: body, canvas, snow, the rifle on its feet rattles, and the breath is knocked out of him
    P(thud(58,.45,67),72.855,-22.5,0);P(piece('snow2',2.18,.45,.004,.12),72.85,-25,0,at=.10);P(piece('canvas2',2.1,.38,.004,.2),72.86,-28,0,top=3800);G_('settle1',72.90,.05,1);P(res(cut(GAME['out'],.0,.34,.006,.16),1.45),72.885,-27,0);cloth(72.95,.6,-35,0)
    P(GAME['gasp'],73.72,-33,0,top=5200);P(GAME['out'],74.72,-33.5,0,rate=1.05);P(GAME['in'],75.85,-37.5,0);P(GAME['out'],76.8,-38,0);P(GAME['in'],78.0,-39,0);P(GAME['out'],79.1,-39,0,rate=.95);P(GAME['out'],81.9,-43,0,rate=.9)
    cloth(74.1,1.2,-36,.1);P(piece('snow1',.8,1.0,.1,.2),74.9,-37,.1,top=3500);cloth(76.3,.8,-37,.1);P(thud(112,.25,68),76.95,-37,.1)
    # ---- 80 to 92: the cap and the frost
    cloth(80.3,.6,-41,.2);P(tick(2700,.06,70),81.29,-36,.08);P('cap2',81.68,-29,.14,at='hit');P(thud(300,.1,71,3000),81.682,-36,.14)
    for i,(a,b) in enumerate([(82.62,83.5),(83.58,84.36),(84.45,85.25),(85.35,86.15),(86.25,86.95)]):P(piece(f'wipe{1+i%2}',.05,.8,.06,.2),a,-37+[0,1,0,-1,-2][i],.06,rate=[.95,1.05,1,1.06,1.12][i],env_=([0,.15,b-a-.15,b-a],[0,1,.8,0]))
    cloth(87.3,.9,-41,.2)
    # ---- 92 to 104: the round. The bolt makes the sounds of the game
    cloth(91.6,.7,-41,.25);P(thud(300,.08,72,3000),92.42,-42,.2);G_('up0',92.70,.15,-1,at=.05);P(game.slide(.34,np.random.default_rng(73)),93.0,-37,.15);G_('back0',93.39,.15,-2,at=.113)
    cloth(93.9,.7,-39,.3);P(piece('canvas1',.7,.3,.02,.1),94.66,-37,.35,top=5000);P(piece('round2',.30,.25,.004,.08),94.74,-36,.35);G_('ting1',94.76,.35,-13,top=7000);cloth(95.1,.8,-41,.2)
    P('round1',97.9,-28,.12,at='hit');G_('ting0',97.9,.12,-12);P('round2',98.30,-32,.12,at='hit');G_('ting2',98.80,.12,-10);P(tick(1500,.08,74),98.83,-34,.12)
    P(thud(300,.08,75,3000),99.5,-43,.2);G_('fwd0',102.24,.15,-1,at=.190);P(game.slide(.5,np.random.default_rng(76),900,4200),101.4,-38,.15);G_('down0',102.56,.15,0,at=.040)
    cloth(103.3,1.0,-39,.1);P(piece('snow1',.8,.9,.1,.2),104.5,-39,0,top=2500);P('exhale2',104.9,-35,bot=200);P(thud(230,.15,77,1600),106.3,-38,.1)
    G_('in',107.35,.02,1);G_('out',114.3,.02,0,rate=.93);G_('in',116.55,.02,-1)
    # ---- voices
    ff=lambda k:np.pad(load(f'opening/{k}.wav'),(0,n))[:n]
    for k in 'ry':wav(f'opening/{k}.wav',np.load(f'opening/{k}.npy')/2,44100)
    r,y=ff('r')*2,ff('y')*2
    for k in 'ry':os.remove(f'opening/{k}.wav')
    for c in json.load(open('opening/clicks.json')):put(filt(cut(from_('squelch1'),0,.18,.001,.05),bp(420,3800,2)),c,-32,0 if c<70.4 else -.25,to=1)
    # wind and hands step back a little while somebody speaks, slowly, so that nobody hears it happen
    vo=np.clip(env(r+y,180)/.05,0,1);vo=smooth(vo,int(.35*SR));d=1-.33*vo;dw=1-.38*vo;L=L*d+wl*dw;R=R*d+wr*dw
    p=np.interp(tm,[69.93,70.88],[0,-.22]);c=(p+1)*np.pi/4;L+=(r*np.cos(c)+y*.7071)*1.414*.985;R+=(r*np.sin(c)+y*.7071)*1.414*.985
    s=np.stack([L,R],1);a=np.abs(s);s=np.sign(s)*np.where(a<.62,a,.62+.27*np.tanh((a-.62)/.27))
    wav('opening/sound.wav',s);subprocess.run(['ffmpeg','-v','error','-y','-i','opening/sound.wav','-b:a','160k','../assets/opening/sound.new.mp3'],check=True);os.replace('../assets/opening/sound.new.mp3','../assets/opening/sound.mp3')
    k=sum(filt(s[:,c],lambda F:hp(38,2)(F)*(1+(db(4)-1)*(F**2/(F**2+1500**2))))**2 for c in(0,1));m=-.691+10*np.log10(smooth(k,.4*SR)[::int(.5*SR)]+1e-12);g=m[m>-70];g=g[g>-.691+10*np.log10((10**((g+.691)/10)).mean())-10]
    print('loud (LUFS) every half second:',' '.join(f'{x:.0f}' for x in m));print('whole',round(-.691+10*np.log10((10**((g+.691)/10)).mean()),1),'peak',round(20*np.log10(np.abs(s).max()),1),'dB')
