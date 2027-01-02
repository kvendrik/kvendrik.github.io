import sys; sys.path.append("../../suit/build")
"""Version 7 (from version 5, knee constants moved to KY: with the knee bent this far the cloth rides up and the top of the knee lies at y .66): from the simulated drape (5 mm) to the final cloth (2.5 mm, tmp/state2.npz). The folds ARE the simulation of a stiff, heavy cotton: few, long, from the knee down. Nothing rounded is drawn on top any more.
This only adds what 5 mm cannot carry: sharper crests, puckers along the seams, pockets and the second layer on the knee, thin set-in creases, a stitched hem that stands off the boot, and the slight unevenness of large flat faces."""
import numpy as np,os
from pattern import *
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
import folds as F, sculpt as S
import cloth as CL
ss=F.ss; KY=.660; PO=.352      # top of the bent knee and top of the side pocket in the pattern
def hem(G,Y,nm):
    """the end of the leg lies on the laces in front, and stands off the boot at the sides and behind: one can see into the shadow between them"""
    t=cKDTree(np.load('../tmp/boot_%s.npz'%nm)['x']); r=np.flatnonzero(Y[:,0]>LEN-.075); C=G[r][:,:-1]; n=C.shape[1]; d,i=t.query(C.reshape(-1,3)); d=d.reshape(C.shape[:2]); to=(t.data[i].reshape(C.shape)-C)/(d[...,None]+1e-9); w=ss(LEN-.075,LEN-.004,Y[r]); th=np.arange(n)/n*2*np.pi; ph=dict(R=.4,L=2.1)[nm]
    gap=.0048+.0085*(.5+.5*np.sin(2*th+ph))**1.5+.0022*np.sin(5*th+ph*3)+.0012*np.sin(9*th+1)
    D=to*((d-(gap+.012*(1-w)))*w*np.where(d>gap,1,.9))[...,None]; D*=np.minimum(1,.03/(np.linalg.norm(D,axis=-1,keepdims=True)+1e-9)); D=np.stack([gaussian_filter(D[...,c],(2.5,4),mode=('nearest','wrap')) for c in range(3)],-1); C=C+D; G=G.copy(); G[r]=np.concatenate([C,C[:,:1]],1); print('hem',nm,'gap',t.query(C[-1])[0].min().round(4),t.query(C[-1])[0].mean().round(4),t.query(C[-1])[0].max().round(4)); return G
def wear(Xs,Y,wf,wb,nm,amt=1.):
    """thin straight creases that wear has set in: short families in the hollow of the knee, over the hem, and a few long ones along the leg. nothing on the knee itself"""
    r=np.random.default_rng(dict(R=71,L=93)[nm]); U=r.uniform; L_=[]; W=lambda y:np.interp(y,Y[:,0],wf); B=lambda y:np.interp(y,Y[:,0],wb)
    def add(pts,A,a,b,wob=.0014):
        q,s=CL.line(pts,int(r.integers(1e6)),wob,.0012); t=s/s[-1]; e=np.sin(np.pi*np.clip(.05+.9*t,0,1))**.55*(1+.2*np.sin(t*9+U(0,6))); L_.append(dict(q=q,A=A*amt*e,a=a*(.7+.3*e),b=b*(.7+.3*e),side=r.choice([-1,1]),lean=0))
    for sd in(-1,1):                      # hollow of the knee, seen from the outside and the inside
        for i in range(3):
            y=KY+.005+U(-.045,.045); L=U(.035,.075); x0=-.03+U(-.01,.02) if sd<0 else W(y)-U(.0,.025); a=(y-KY-.005)*9+r.normal(0,.18); add([(x0,y),(x0+(1 if sd<0 else -1)*L*np.cos(a),y+L*np.sin(a))],U(.0006,.0015),U(.0032,.0046),U(.0065,.011))
    x=-B(LEN)+.012                        # over the hem
    while x<W(LEN)-.01: L=U(.018,.060); a=r.normal(0,.35); add([(x,LEN-.024),(x+.5*L*np.sin(a),LEN-.024-.5*L),(x+L*np.sin(a*1.3),LEN-.024-L)],U(.0006,.0019)*(.5+L/.07),U(.0028,.0042),U(.006,.010),.0009); x+=U(.012,.034)
    for i in range(16):                   # long, low, slanting: thigh and shin
        y=U(.30,.53) if i%2 else U(.78,1.0); x=U(-.10,W(y)-.03); L=U(.045,.12); a=r.choice([-1,1])*U(.25,.9); add([(x,y),(x+.5*L*np.sin(a)+U(-.004,.004),y+.5*L*np.cos(a)),(x+L*np.sin(a*1.1),y+L*np.cos(a*1.1))],U(.0004,.0011),U(.0030,.0045),U(.007,.012))
    for i in range(9):                    # pulled from the corners of the knee up the thigh and across it: the cloth is tight there when he sits
        sd=1 if i%2 else -1; x0=.012 if sd>0 else W(KY-.08)-.012; L=U(.07,.17); a=U(.25,1.0); y0=KY-.075-U(0,.05); add([(x0,y0),(x0+sd*.5*L*np.sin(a),y0-.5*L*np.cos(a)+U(-.004,.004)),(x0+sd*L*np.sin(a*1.15),y0-L*np.cos(a*1.15))],U(.0009,.0022),U(.0036,.0052),U(.010,.018),.0010)
    for i in range(8):                    # and from the same corners down the shin
        sd=1 if i%2 else -1; x0=.012 if sd>0 else W(KY+.06)-.012; L=U(.05,.12); a=U(.35,1.15); y0=KY+.060+U(0,.05); add([(x0,y0),(x0+sd*.5*L*np.sin(a),y0+.5*L*np.cos(a)+U(-.004,.004)),(x0+sd*L*np.sin(a*1.15),y0+L*np.cos(a*1.15))],U(.0009,.0021),U(.0034,.0048),U(.009,.015),.0010)
    for i in range(18):                   # version 7: the part he looks at all the time, from the knee seam over the top of the knee: short shallow creases across the leg, denser towards the two sides, as cotton keeps them after hours of sitting
        y=KY+U(-.105,.030); w_=W(y); x=(U(.02,.09) if i%3==0 else w_-U(.02,.10) if i%3==1 else U(.05,w_-.05)); L=U(.028,.085); a=np.pi/2+r.normal(0,.30)+(.35 if x<w_*.4 else -.35 if x>w_*.6 else 0); b_=U(-.010,.010); add([(x-.5*L*np.sin(a),y-.5*L*np.cos(a)),(x,y+b_),(x+.5*L*np.sin(a),y+.5*L*np.cos(a))],U(.0005,.0013),U(.0036,.0060),U(.008,.016),.0012)
    import cv2; d=.00125; X_,Y_=np.meshgrid(np.arange(-.43,.43,d).astype(np.float32),np.arange(.2,LEN+.01,d).astype(np.float32)); H,_,_=CL.folds(X_,Y_,L_,None,1.8); H=cv2.GaussianBlur(H.astype(np.float32),(0,0),2.0); return cv2.remap(H,((Xs+.43)/d).astype(np.float32),((Y-.2)/d).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
def layers(kind,X,Y):
    """cloth on cloth: the side pocket, and the second layer on the knee between its seams (metres)"""
    import cv2; H=np.zeros(X.shape); u=np.arange(-.05,.45,.001); v=np.arange(0,LEN,.001)
    def poly(P,t,e): m=np.zeros((len(v),len(u)),np.uint8); cv2.fillPoly(m,[((np.array(P)-[u[0],0])/.001).astype(np.int32)],1); d=(cv2.distanceTransform(m,cv2.DIST_L2,5)-.5*(m>0))*.001; return cv2.remap((t*ss(0,e,d)).astype(np.float32),((X-u[0])/.001).astype(np.float32),(Y/.001).astype(np.float32),cv2.INTER_LINEAR)
    if kind=='F':
        H+=poly([(-.03,PO),(.092,PO+.002),(.098,PO+.010),(.101,PO+.150),(.098,PO+.163),(.088,PO+.171),(-.03,PO+.174)],.0030,.0045); sm=seams('F'); H+=poly([tuple(q) for q in sm[0] if q[0]<np.interp(q[1],sm[2][:,1],sm[2][:,0])+.001]+[tuple(q) for q in sm[2]]+[tuple(q) for q in sm[1][::-1] if q[0]<np.interp(q[1],sm[2][:,1],sm[2][:,0])+.001],.0014,.003)
    else: H+=poly([(-.03,PO-.006),(.092,PO),(.096,PO+.174),(-.03,PO+.174)],.0030,.0045)
    return H
def planes(Xs,Y,nm):
    """a flat piece of cotton is never a perfect cylinder: large faces of 4 to 6 cm that lean by a degree or two, soft between them"""
    import cv2; x=np.arange(-.43,.43,.0025);y=np.arange(.2,LEN+.02,.0025); a=CL.facets(x,y,.046,dict(R=5,L=8)[nm],None,1.9,30,.0026)*.0021+CL.facets(x,y,.024,dict(R=15,L=18)[nm],None,1.8,-35,.0018)*.00075; return cv2.remap(a.astype(np.float32),((Xs+.43)/.0025).astype(np.float32),((Y-.2)/.0025).astype(np.float32),cv2.INTER_LINEAR)
def sharp(G,out,mask,q=8.,pw=2.1,cap=.0045):
    """round 7: a fold of stiff cotton has a narrow edge and hollow flanks, not the round back of a sausage. The height of every fold over its surroundings is redrawn: the crest stays, its shoulders sink"""
    from scipy.ndimage import maximum_filter
    n=F.nrm(G); n=n*np.sign((n*out).sum(-1).mean()); W_=F.wide(G,q); r=((G-W_)*n).sum(-1); M=gaussian_filter(maximum_filter(np.maximum(r,0),(11,11)),3)+1e-5; t=np.clip(np.maximum(r,0)/M,0,1.05); e=M*t**pw-np.maximum(r,0); v=np.minimum(r,0); e=e-.25*np.abs(v)*0; e=-cap*np.tanh(-e/cap); return G+n*(e*mask)[...,None]
from wrinkle import wrinkle; WR=int(os.environ.get('WR',1)); import tension as TN; TA=float(os.environ.get('TA',1.)); KW=float(os.environ.get('KW',4.));KA=float(os.environ.get('KA',.6));PL=float(os.environ.get('PL',.8))      # how much the kneecap is smoothed, how strong the large faces are
def apply(src='../tmp/state2_drape.npz',dst='../tmp/state2.npz',CR=float(os.environ.get('CRISP',.62))):
    z=np.load(src); x=z['x'].copy(); I=z['I'];JI=z['JI'];nT=int(z['nT']); nr,nc=I.shape[1:]; y=np.linspace(0,LEN,nr)
    from body import bones; R,O=bones(1.)
    for a,b,nm,leg in((0,1,'R',1),(2,3,'L',4)):
        G=F.sheet(x,I,a,b); Y=y[:,None]; G=F.ease(G,(Y>.12)&(Y<LEN),nm,5,.45,8); n,out=S.side(G,y,O,R,leg); p=panel('F',nr,nc); W=np.repeat(p[:,-1:,0],nc,1); s=np.broadcast_to(np.linspace(0,1,nc),(nr,nc)); pb=panel('B',nr,nc)
        q=np.abs(np.arange(G.shape[1])-(nc-1)); w=(ss(24,8,q)[None]*ss(.25,.35,Y)*ss(1.0,.9,Y))[...,None]*.8; G=G+(F.wide(G,3.0)-G)*w
        E=ss(0,.012,np.minimum(np.arange(G.shape[1]),G.shape[1]-1-np.arange(G.shape[1]))*.0025)[None]
        G=G+(F.wide(G,1.2)-G)*(E*ss(.2,.3,Y))[...,None]                 # the shiver of the net
        ks=(np.arange(G.shape[1])-(nc-1))/(nc-1); kn=(ss(KY-.095,KY-.045,Y)*ss(KY+.075,KY+.025,Y))*ss(.08,.24,ks)[None]*ss(.95,.80,ks)[None]; G=G+(F.wide(G,KW)-G)*(KA*kn)[...,None]      # one round kneecap under tight cloth
        G=F.crisp(G,CR,4.5,.0042,(ss(.15,.28,Y)*E,out)); G=sharp(G,out,ss(.24,.34,Y)*E*(1-.95*kn)*ss(LEN-.015,LEN-.05,Y)); G=sharp(G,out,ss(.24,.34,Y)*E*(1-.95*kn)*ss(LEN-.015,LEN-.05,Y)*.35,4.,1.9,.0025); G=G+(F.wide(G,1.25)-G)*(E*ss(.15,.28,Y))[...,None]; n,out=S.side(G,y,O,R,leg); G=F.crisp(G,.25,2.6,.0016,(ss(.15,.28,Y)*E,out)); G=G+(F.wide(G,1.0)-G)*(E*ss(.15,.28,Y))[...,None]; G=hem(G,Y,nm); n,_=S.side(G,y,O,R,leg)
        if WR:      # version 9: the folds of the front are grown (wrinkle.py); what is drawn by hand on top is only a whisper
            XS=np.concatenate([-np.array(pb[...,0])[:,::-1],(s*W)[:,1:]],1); G=G+(F.wide(G,2.4)-G)*(E*ss(.24,.30,Y)*ss(1.08,1.0,Y)*ss(-.04,.03,XS))[...,None]; n,out=S.side(G,y,O,R,leg); G=wrinkle(G,n,XS,Y.repeat(XS.shape[1],1),p[:,-1,0],nm); n,out=S.side(G,y,O,R,leg); mk=ss(.25,.32,Y)*E*ss(LEN-.06,LEN-.12,Y); G=sharp(G,out,mk*.9,5.,1.8,.0030); G=G+(F.wide(G,.9)-G)*mk[...,None]; n,out=S.side(G,y,O,R,leg); G=F.crisp(G,.35,2.4,.0012,(mk,out)); n,out=S.side(G,y,O,R,leg)
        H=np.zeros(G.shape[:2]); YY=np.broadcast_to(Y,(nr,nc)).astype(np.float32); H[:,nc-1:]=S.pucker('F',s,YY,W,nm)+layers('F',s*W,YY); H[:,:nc-1]+=layers('B',np.array(pb[...,0]),YY)[:,::-1][:,:-1]
        XS=np.concatenate([-np.array(pb[...,0])[:,::-1],(s*W)[:,1:]],1); Y2=YY[:,:1].repeat(XS.shape[1],1); H+=wear(XS,Y2,p[:,-1,0],pb[:,-1,0],nm)+planes(XS,Y2,nm)*ss(LEN-.02,LEN-.06,Y)*(1-.30*kn)*PL*(.45 if WR else 1)
        H+=TN.tension(XS,Y2,p[:,-1,0],nm,TA*(.28 if WR else 1))*ss(LEN-.03,LEN-.09,Y)*(1-.20*kn); t=np.arange(XS.shape[1]); r=np.random.default_rng(ord(nm)); wv=gaussian_filter(r.normal(0,1,len(t)),3.2,mode='wrap'); wv/=wv.std(); H+=.0011*ss(LEN-.0265,LEN-.0245,Y)-.0009*np.exp(-((Y-(LEN-.0262))/.0022)**2)+.0010*wv[None]*np.exp(-((Y-(LEN-.030))/.012)**2)   # the hem: a double layer, drawn in a little by its stitching
        H*=E; H=H+(gaussian_filter(H,.7)-H)*ss(LEN-.05,LEN-.08,Y); G=G+n*H[...,None]; x[I[a]]=G[:,nc-1:]; x[I[b]]=G[:,:nc][:,::-1]
    cr=int(z['crow'])+1
    for a,b in((0,2),(1,3)):              # the centre seam: both legs meet there without a step
        G=np.concatenate([x[I[a]][:cr],x[I[b]][:cr,::-1][:,1:]],1); q=np.abs(np.arange(G.shape[1])-(nc-1))
        for sg,wd,up in(((4,24),34.,22),((3,5),11.,14)): s0=np.stack([gaussian_filter(G[...,c],sg,mode='nearest') for c in range(3)],-1); w=(np.exp(-(q/wd)**2)[None]*ss(cr-1,cr-up,np.arange(cr))[:,None])[...,None]; G=G+(s0-G)*w
        x[I[a][:cr]]=G[:,:nc]; x[I[b][:cr]]=G[:,nc-1:][:,::-1]
    G=x[nT+JI]; c=G.mean((0,1)); yj=np.linspace(0,JLEN,len(G))[:,None]; m=(ss(.03,.10,yj)*ss(.47,.36,yj))[...,None]
    for sg,m_ in(((26,20),m*.5),((9,12),(.9*ss(.40,.45,yj))[...,None])): s0=np.stack([gaussian_filter(G[...,a],sg,mode=('nearest','wrap')) for a in range(3)],-1); G=G+(s0-G)*m_
    G=F.crisp(G,.3,5,.0030,(ss(.02,.12,np.linspace(0,JLEN,len(G)))[:,None],G-c),True); x[nT+JI]=G; J_=x[nT:]; J_[:,1]-=.05*np.maximum(J_[:,2]-.27,0); x[nT:]=J_
    np.savez(dst,x=x,I=I,JI=JI,nT=nT,crow=z['crow'])
if __name__=='__main__': apply(); print('sculpted 5')
