"""Cross-section of the closed bundle and its unrolling, in the x-z plane (mm).
A loose core is wound first (tight string round the rounds), then the last turn runs along one soft, slightly flattened outline Q that also holds the magazine and the suppressor.
World frame of the closed bundle: it rests at (0,0); s grows counter-clockwise from the contact point S0; from S0 to the free edge (-LX) the canvas goes up on the left, then the tie runs on over the top."""
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from lib import *
from cloth import LX,SUP,MAG,ROUNDS
TH=6.; TIE=300.; DS=1.5; S0=-LX+122.; SB=-LX+413.; S_=(-LX-TIE,LX)
def hull(P):
    P=P[np.lexsort((P[:,1],P[:,0]))]; cr=lambda o,a,b:(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]); o=[]
    for Q in (P,P[::-1]):
        h=[]
        for p in Q:
            while len(h)>1 and cr(h[-2],h[-1],p)<=1e-9: h.pop()
            h.append(p)
        o+=h[:-1]
    return np.array(o)
def smooth1(a,sig):
    n=int(sig*4); k=np.exp(-.5*(np.arange(-n,n+1)/sig)**2); k/=k.sum(); return np.stack([np.convolve(np.pad(a[...,i],n,'edge'),k,'valid') for i in range(a.shape[-1])],-1)
def outline():
    """closed outline of the last turn, counter-clockwise from the contact point, 0.25 mm steps"""
    t=np.linspace(0,2*np.pi,2881)[:-1]-np.pi/2; a,b,n=65.,56.,2.10; c,s=np.cos(t),np.sin(t); r=(np.abs(c/a)**n+np.abs(s/b)**n)**(-1/n)
    g=lambda deg,w,h:h*np.exp(-(((np.degrees(t)-deg+180)%360-180)/w)**2); r=r+g(38,26,3.4)+g(-38,24,1.6)-g(82,24,1.2)+g(150,30,2.0)-g(200,22,1.4)     # corners of the gear press through, the cloth sinks between them
    q=np.stack([r*c,r*s],1); q[:,1]=np.where(q[:,1]<-b+4,-b+4-(4*(1-np.exp(-(-b+4-q[:,1])/4)))*.55,q[:,1]); k=30; q=np.stack([np.real(np.fft.ifft(np.fft.fft(q[:,i])*np.exp(-2*(np.pi*np.fft.fftfreq(len(q))*k)**2))) for i in (0,1)],1)
    i=np.argmin(q[:,1]); q=np.roll(q,-i,0); q=np.r_[q,q[:1]]; L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; u=np.arange(0,L[-1],.25); q=np.stack([np.interp(u,L,q[:,j]) for j in (0,1)],1); q-=q[0]; return q,L[-1]
def core():
    """the loose core from SB to LX: a spiral that opens where the rounds lie. returns points, tangent angles for s = SB..LX"""
    th=np.linspace(0,2*np.pi*12,60000); r=8.+4.4*th/(2*np.pi); L=np.r_[0,np.cumsum((r[1:]+r[:-1])/2*np.diff(th))]; r=r+10.*sm(LX-ROUNDS['x0']-4.6*ROUNDS['dx']-10,LX-ROUNDS['x0']-1.5*ROUNDS['dx'],L); L=np.r_[0,np.cumsum(np.hypot((r[1:]+r[:-1])/2*np.diff(th),np.diff(r)))]
    s=np.arange(SB,LX+1e-6,DS); t=np.interp(LX-s,L,th); R=np.interp(LX-s,L,r); return np.stack([R*np.cos(-t),R*np.sin(-t)],1)
def make():
    q,per=outline(); a=np.gradient(q,axis=0); nrm=np.stack([-a[:,1],a[:,0]],1); nrm/=np.linalg.norm(nrm,axis=1,keepdims=True)      # nrm points inwards
    s=np.arange(-LX-TIE,LX+1e-6,DS); P=np.zeros((len(s),2)); on=s<=SB; u=(s[on]-S0); ov=lambda x:np.interp(x,[SB-per-60,SB-per+45],[1.,0.]) ; off=TH*sm(0,1,ov(s[on])); tie=s[on]<-LX; ut=-LX-s[on]; off=np.where(tie,-.7*sm(0,10,ut)+2.2*sm(50,58,ut)*sm(118,104,ut),off)     # the tie lies in the groove it presses, and over the tab of its buckle
    k=((u%per)/.25); i=np.floor(k).astype(int)%len(q); j=(i+1)%len(q); f=(k%1)[:,None]; P[on]=q[i]*(1-f)+q[j]*f-(nrm[i]*(1-f)+nrm[j]*f)*off[:,None]
    # outside the outline a step in s covers a little more than its length; negligible over one turn (2 mm)
    c=core(); n0=np.flatnonzero(on)[-1]; d=P[n0]-P[n0-1]; ph0=np.arctan2(d[1],d[0]); d=np.gradient(c,axis=0); ph=np.unwrap(np.arctan2(d[:,1],d[:,0])); ks=np.gradient(ph); z=np.arange(len(ks))*DS; ks=DS/60.*(1-sm(0,40,z))+ks*sm(0,40,z); ph=ph0+np.cumsum(ks); m=(~on).sum(); P[~on]=P[n0]+np.cumsum(np.stack([np.cos(ph),np.sin(ph)],1)*DS,0)[-m:]
    T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); phi=np.unwrap(np.arctan2(T[:,1],T[:,0])); phi=smooth1(phi[:,None],3/DS)[:,0]; phi-=phi[np.argmin(np.abs(s-S0))]; T=np.stack([np.cos(phi),np.sin(phi)],1); N=np.stack([-T[:,1],T[:,0]],1)
    # the open ends: an even spiral of thick cloth that shares the outer turn with the middle and closes to a small core. Same arc length, so it unrolls without slipping
    O=q.mean(0); s1=SB-95.; n=len(q); r=np.random.default_rng(3); kn=np.r_[0,r.normal(0,1,40)*1.]
    def spiral(dp):
        k=np.arange(0,n*7); x=k/n; f=1-dp*np.maximum(x-.10,0)-.10*dp*sm(0,.2,x); f=f+.020*np.interp(x*3.1,np.arange(41),kn)*sm(.2,.6,x)*f; f=np.maximum(f,.06); i=(int(round(((s1-S0)%per)/.25))+k)%n; o_=TH*np.interp(s1,[SB-per-60,SB-per+45],[1.,0.]); w=O+(q[i]-O)*f[:,None]; w[:,1]-=7*(1-f)**1.2; return w,np.r_[0,np.cumsum(np.linalg.norm(np.diff(w,axis=0),axis=1))],f
    lo,hi=.02,1.2
    for _ in range(40):
        dp=(lo+hi)/2; w,L,f=spiral(dp); fe=np.interp(LX-s1,L,f)
        if fe>.17: lo=dp
        else: hi=dp
    E=P.copy(); j=s>=s1; E[j]=np.stack([np.interp(s[j]-s1,L,w[:,a_]) for a_ in (0,1)],1); T2=np.gradient(E,axis=0); T2/=np.linalg.norm(T2,axis=1,keepdims=True); phE=np.unwrap(np.arctan2(T2[:,1],T2[:,0])); phE=smooth1(phE[:,None],3/DS)[:,0]; phE-=phE[np.argmin(np.abs(s-S0))]
    return dict(s=s,P=P,E=E,phi=phi,phiE=phE,per=per,Q=q,N=N,T=T,pitch=dp)
def lifts(m):
    """how far the gear lies inside the canvas while it is rolled up (mm): the flat magazine is a chord of the round outline"""
    s,P=m['s'],m['P']; o={}
    for k,x,w in (('roll_magazine',MAG['x'],MAG['mw']/2+1),('roll_suppressor',SUP['x'],12.)): i=np.argmin(np.abs(s-x)); j=np.abs(s-x)<w+3; o[k]=float(((P[j]-P[i])@m['N'][i]).max())
    return o
if __name__=='__main__':
    m=make(); P,E,s=m['P'],m['E'],m['s']; c=s>-LX; print('perimeter',m['per'],'size',np.ptp(P[c],0),'turns',m['phiE'].max()/6.283,'pitch',m['pitch'],lifts(m)); I=Image.new('RGB',(1700,850),'white'); d=ImageDraw.Draw(I); Z=5.6; lf=lifts(m)
    for q,ox in ((P,430),(E,1270)):
        f=lambda a:[(ox+x*Z,760-y*Z) for x,y in a]; k=s>=-LX; d.line(f(q[k]),fill=(170,140,95),width=int(5.5*Z)); d.line(f(q[~k]),fill=(80,80,60),width=int(2.*Z)); d.line(f(q),fill='black')
        if ox==430:
            fr=lambda x,h:(P[np.argmin(np.abs(s-x))]+m['N'][np.argmin(np.abs(s-x))]*h,m['T'][np.argmin(np.abs(s-x))],m['N'][np.argmin(np.abs(s-x))])
            o,t,n=fr(MAG['x'],lf['roll_magazine']+3.6); w=MAG['mw']/2; d.polygon(f([o-t*w,o+t*w,o+t*w+n*MAG['d'],o-t*w+n*MAG['d']]),outline='red'); o,t,n=fr(SUP['x'],lf['roll_suppressor']+SUP['d']/2+2); A=np.linspace(0,6.28,40); d.polygon(f(o+np.stack([np.cos(A),np.sin(A)],1)*22.5),outline='red')
            for i in range(5): o,t,n=fr(ROUNDS['x0']+i*ROUNDS['dx'],8.6); d.polygon(f(o+np.stack([np.cos(A),np.sin(A)],1)*7.45),outline='red')
    I.save(W+'form.png')
