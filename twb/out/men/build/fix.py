"""repairs on the finished charts, before they become meshes"""
from pieces import *
lum=lambda c:(c.C@np.array([.3,.59,.11])).astype(np.float32)
def longer(c,n,src,push):
    """n more rows at the lower end of a strap: goes straight on (and forward by push), colour mirrored from the rows before row src"""
    d=(c.P[-1]-c.P[-25])/24;k=np.arange(1,n+1)[:,None,None];P=np.concatenate([c.P,c.P[-1][None]+d[None]*k+np.array([0,0,1.])*push*sm(k/n)]);e=Chart.grid(P,c.per);r=np.r_[np.arange(src),src-1-np.arange(len(P)-src)%(src-20)]
    # carry on with the webbing itself, not with its mirrored buckle
    for a in('C','D'):v=getattr(c,a);setattr(e,a,v[r].copy())
    e.wc=np.ones(e.shape);e.seen=np.ones(e.shape,np.float32);e.wn=np.ones(e.shape);return e
def scarf(c):
    """the back of the scarf takes the cloth of its front"""
    h,w=c.shape;top=np.array([np.where(c.phi[:,j]>0)[0][0] if (c.phi[:,j]>0).any() else 0 for j in range(w)]);bot=np.array([np.where(c.phi[:,j]>0)[0][-1] if (c.phi[:,j]>0).any() else h-1 for j in range(w)]);a,b=352,588;C,D=c.C.copy(),c.D.copy()
    for j in range(w):
        if a<=j<=b:continue
        u=((j-b)%w)/(w-(b-a))*3;q=int(round(b-(b-a)*u if u<1 else a+(b-a)*(u-1) if u<2 else b-(b-a)*(u-2)));t=np.clip((np.arange(h)-top[j])/max(1,bot[j]-top[j]),0,1);r=np.clip(top[q]+26+t*(bot[q]-top[q]-34),0,h-1).astype(int);C[:,j]=c.C[r,q];D[:,j]=c.D[r,q]*.8
    w0=np.zeros((h,w),np.float32);w0[:,a+6:b-6]=1;w0=cv2.GaussianBlur(w0,(0,0),5)[...,None];c.C=(c.C*w0+C*(1-w0)).astype(np.float32);c.D=(c.D*w0[...,0]+D*(1-w0[...,0])).astype(np.float32)
    l=lum(c);bad=cv2.GaussianBlur((l>.42).astype(np.float32),(0,0),2)[...,None];base=np.median(c.C[(c.phi>4)&(l<.4)],0);c.C=(c.C*(1-np.clip(bad*1.6,0,1))+base*np.clip(bad*1.6,0,1)).astype(np.float32);return c
def fix(C):
    c=C['rigB'];l=lum(c);cream=cv2.GaussianBlur((l>.665).astype(np.float32),(0,0),1.4);rw=np.arange(c.shape[0])[:,None]*np.ones(c.shape);t=np.clip(cream*2,0,1)*(rw<150);c.C=(c.C*(1-t[...,None])+np.array([.10,.10,.098])*t[...,None]).astype(np.float32);low=(rw>205)&(l>.63);t=cv2.GaussianBlur(low.astype(np.float32),(0,0),1.5)[...,None];c.C=(c.C*(1-np.clip(t*2,0,1))+np.array([.17,.17,.165])*np.clip(t*2,0,1)).astype(np.float32)
    # the dark outer edge of the side pouches gets cloth
    d=cv2.GaussianBlur((l<.13).astype(np.float32),(0,0),3);col=np.arange(c.shape[1])[None]*np.ones(c.shape);t=np.clip(d*1.8,0,1)*((abs(col-c.shape[1]/2)>255)&(rw>80));c.C=(c.C*(1-t[...,None])+np.array([.27,.265,.25])*t[...,None]).astype(np.float32);c.wall=.022
    c=C['belt'];l=lum(c);bad=cv2.GaussianBlur((l>.60).astype(np.float32),(0,0),1.6);t=np.clip(bad*2.2,0,1)[...,None];c.C=(c.C*(1-t)+np.array([.21,.205,.195])*t).astype(np.float32);d=np.clip(cv2.GaussianBlur((l<.07).astype(np.float32),(0,0),2)*1.4,0,1)[...,None];c.C=(c.C*(1-d*.75)+np.array([.17,.165,.155])*d*.75).astype(np.float32)
    # panel A: the side straps reach the pouches
    c=C['rigA'];h,w=c.shape;web=c.C[112:130,520:600].mean(0,keepdims=True);tilew=c.C[112:131,500:616]
    for r0,r1 in((92,111),(160,179)):
        for a,b in((170,322),(888,1048)):
            n=b-a;k=np.arange(n)%(2*tilew.shape[1]);k=np.where(k<tilew.shape[1],k,2*tilew.shape[1]-1-k);c.C[r0:r1,a:b]=cv2.resize(tilew[:,k],(n,r1-r0))*.9;c.D[r0:r1,a:b]=0;yy=np.arange(h)[:,None]*np.ones((h,w));p=np.minimum(yy-r0,r1-yy).astype(np.float32);q=np.full((h,w),-50,np.float32);q[:,a:b]=p[:,a:b];c.phi=np.maximum(c.phi*8 if abs(c.phi).max()<2 else c.phi,q)
    if abs(c.phi).max()<2:c.phi=c.phi*8
    C['strapA']=longer(C['strapA'],44,374,10);C['strapB']=longer(C['strapB'],62,350,26)
    C['scarf']=scarf(C['scarf']);c=C['scarfend'];h,w=c.shape;y=np.arange(h);b=np.interp(y,[0,50,130,190,250,330],[178,177,160,151,146,141]);c.phi=np.minimum(c.phi,(b[:,None]-np.arange(w)[None])).astype(np.float32)
    # radio: the antenna becomes a rod (men.py), the marks on the front go
    c=C['radio'];ax=c.P[[126,8],[84,106]]+[0,0,14];c.antenna=ax;rr=np.arange(c.shape[0])[:,None]*np.ones(c.shape);c.phi=np.minimum(c.phi,rr-124).astype(np.float32);c.C[182:202,44:98]=cv2.GaussianBlur(c.C[206:226,44:98],(0,0),2);l=lum(c);xx=np.arange(c.shape[1])[None]*np.ones(c.shape);t=np.clip(cv2.GaussianBlur(((xx>np.interp(rr,[124,150,250],[126,122,104]))).astype(np.float32),(0,0),1.2)*2,0,1)[...,None]*(rr>120)[...,None];c.C=(c.C*(1-t)+np.array([.10,.10,.10])*t).astype(np.float32)
    # hood: the seam over the forehead is clean on both sides
    c=C['hood'];h,w=c.shape;k=np.abs(np.arange(w)-0.);e=np.minimum(np.arange(w),w-1-np.arange(w));t=sm((20-e)/14)[None,:,None]*sm((262-np.arange(h))/40)[:,None,None];s=c.C.copy();s[:,:20]=c.C[:,20:40][:,::-1];s[:,-20:]=c.C[:,-40:-20][:,::-1];g=cv2.GaussianBlur(s,(0,0),3);m=(s+s[:,::-1])/2;c.C=(c.C*(1-t)+m*t).astype(np.float32);c.D=(c.D*(1-t[...,0])+(c.D[:,30:31]+c.D[:,-31:-30])/2*t[...,0]).astype(np.float32)
    r=np.arange(h)[:,None]*np.ones((h,w));E=e[None]*np.ones((h,w));g=sm((34-E)/10)*sm((r-168)/8)*sm((232-r)/14);keep=(g<.02).astype(np.float32);f=pyrfill(c.C*keep[...,None],keep,False);c.C=(c.C*(1-g[...,None])+f*g[...,None]).astype(np.float32);c.D=(c.D*(1-g)).astype(np.float32)
    # stitching line of the seam
    f=(e[None]<1.5)&(np.arange(h)[:,None]<205);c.C[np.broadcast_to(f,(h,w))]*=.80
    # face: the nose stands out as in the side picture, brows and chin a little, eyes lie deeper
    c=C['face'];X=np.abs(c.P[...,0]);Y=-c.P[...,1];fr=c.P[...,2]>60;ridge=np.interp(Y,[116,122,132,144,154,159,163,168],[0,1.2,3.6,6.4,9.2,9.4,6.,0]);sg=np.interp(Y,[116,130,150,158,168],[4.2,4.6,6.2,8.6,8.5]);D=ridge*np.exp(-(X/sg)**2.6/1.3);D+=2.0*np.exp(-((X-9.5)/3.2)**2-((Y-158.5)/4.2)**2);D+=1.8*np.exp(-((Y-113)/6)**2-((X-19)/17)**4);D-=2.4*np.exp(-((X-21)/9)**2-((Y-126)/5.5)**2);D+=1.6*np.exp(-((Y-184)/9)**2-(X/15)**2);D+=2.6*np.exp(-((Y-205)/9)**2-(X/17)**2);D+=2.2*np.exp(-((X-33)/10)**2-((Y-146)/11)**2);c.D=(c.D+D*fr).astype(np.float32)
    c=C['rigB'];l=c.C@np.array([.3,.59,.11]);c.C=(c.C*(.55+.45*sm((l-.13)/.22))[...,None]).astype(np.float32)
    # knee patches grey like the elbows
    for n,x0,x1 in(('legL',.565,1.02),('legR',-.02,.475)):
        c=C[n];h,w=c.shape;y=np.arange(h)[:,None]/h;x=np.arange(w)[None]/w;m=sm((y-.592)/.008)*sm((.905-y)/.008)*sm((x-x0)/.01)*sm((x1-x)/.01);g=(c.C@np.array([.3,.59,.11]))[...,None]*np.array([.965,.965,.97])*.86;m=m[...,None]*.85;c.C=(c.C*(1-m)+g*m).astype(np.float32)
    for n in('gogd','gogu'):
        c=C[n];l=c.lens[...,None];c.C=(c.C*l+c.C*(1-l)*(.62 if n=='gogd' else .8)).astype(np.float32)
    return C
