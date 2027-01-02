# writes the station for the browser: forms (station.bin + .json) and the painting (matte_a/b/d.webp) from the tiles of matte.py. python build/pack_station.py [geo] [paint]
import numpy as np,json,os,sys,cv2,gzip,glob,OpenEXR
sys.path.insert(0,'build'); from PIL import Image; OUT=os.environ.get('OUT','../../assets/place/'); what=sys.argv[1:] or ['geo','paint']
W,H=8192,3488; AZ0,EL0,TW=np.radians(-4.5),np.radians(-15.1),np.tan(np.radians(13.3)); TH=TW*H/W; EYE=[.03,.63,.22]; GAIN=3.2                         # equal to matte.py
FW=np.array([np.sin(AZ0)*np.cos(EL0),np.cos(AZ0)*np.cos(EL0),np.sin(EL0)]); RT=np.array([np.cos(AZ0),-np.sin(AZ0),0.]); UP=np.cross(RT,FW); t3=lambda v:[float(v[0]),float(v[2]),float(-v[1])]
E=float(os.environ.get('SUN_EL','14')); SUND=[np.cos(np.radians(12))*np.cos(np.radians(E)),-np.sin(np.radians(12))*np.cos(np.radians(E)),np.sin(np.radians(E))]
# where the finer pictures lie: region of the master picture (u0,v0,u1,v1 from the upper left) and their place in matte_d
FINE=json.load(open('build/fine.json')); DW,DH=FINE['size']; srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055)
def box(q): (u0,v0,u1,v1),(x,y)=q['at'],q['to']; w,h=round((u1-u0)*W*2),round((v1-v0)*H*2); i=1.5; return [u0+i/W/2,1-v1+i/H/2,u1-i/W/2,1-v0-i/H/2,(x+i)/DW,1-(y+h-i)/DH,(x+w-i)/DW,1-(y+i)/DH],(x,y,w,h)
if 'geo' in what:
    z=np.load('tmp/station.npz'); lb=np.load('tmp/leaf_light.npz') if os.path.exists('tmp/leaf_light.npz') else None; J=dict(points=json.load(open('tmp/station_points.json')),parts={}); buf=bytearray(); enc=lambda l:(np.sqrt(np.clip(l,0,1.2)/1.2)*255+.5).astype(np.uint8)
    def put(a):
        while len(buf)%4: buf.append(0)
        o=len(buf); buf.extend(a.tobytes()); return [o,int(a.size)]
    G=sorted({k.split('/')[0] for k in z.files}); part={}
    for g in G:
        if g in('Mice','stain'): continue
        k='paint' if g=='Lpaint' else 'lamp' if g=='Llamp' else g if g in('sign','signiron','ground','concrete') else 'next' if g[0]=='N' and 'Mice' not in g else 'snow' if g in('snow','Xsnow') else None if 'Mice' in g else 'things'
        if k: part.setdefault(k,[]).append(g)
    print(part)
    for k,L in part.items():
        full=k in('paint','lamp','sign','signiron'); P=np.concatenate([np.round(z[g+'/p']/.036)*.036 if g=='canvas' else z[g+'/p'] for g in L]); o=np.cumsum([0]+[len(z[g+'/p']) for g in L]); I=np.concatenate([z[g+'/i'].astype(np.int64)+b for g,b in zip(L,o)])
        if not full and k!='ground':                                          # what is turned away from him can never be seen: he stays where he is
            N=np.concatenate([z[g+'/n'] for g in L]).astype(np.float64); nn=N[I].mean(1); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9; c=np.array(EYE)-P[I].mean(1); c/=np.linalg.norm(c,axis=1,keepdims=True); I=I[(nn*c).sum(1)>-.22]
        if not full and k!='next': c=P[I].mean(1); I=I[~((np.degrees(np.arctan2(c[:,0],c[:,1]))>31.5))]   # the ridge right of the flag goes on until the crest of the ledge hides it
        if not full:                                                          # only the form counts: points that lie together become one
            q=np.unique((P*250).round().astype(np.int64),axis=0,return_index=True,return_inverse=True); P=P[q[1]]; I=q[2].ravel()[I]; I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])]
            if k=='ground':                                                   # keep what he can see: the valley side and the far left are cut
                c=P[I].mean(1); a=np.degrees(np.arctan2(c[:,0],c[:,1])); e_=np.degrees(np.arctan2(P[:,2]-EYE[2],np.hypot(P[:,0],P[:,1])))[I].max(1); I=I[(a>-31)&(a<31)&(c[:,1]>120)]
            use=np.unique(I); m=np.zeros(len(P),int); m[use]=np.arange(len(use)); P=P[use]; I=m[I]
        a,e=P.min(0),P.max(0); q=dict(n=len(P),min=a.tolist(),max=e.tolist(),p=put(np.concatenate([(P-a)/(e-a)*65535,np.zeros((len(P),1))],1).round().astype(np.uint16)),i=put(np.diff(I.astype(np.int32).ravel(),prepend=0).astype(np.int32)))
        if full:
            N,C=[np.concatenate([z[g+'/'+w] for g in L]) for w in 'nc']; q['nor']=put(np.concatenate([N*127,np.zeros((len(P),1))],1).round().clip(-127,127).astype(np.int8)); q['c']=put((np.clip(C,0,1)*255+.5).astype(np.uint8))
            if k!='lamp': q['light']=put(np.concatenate([enc(np.concatenate([lb[g] for g in L]) if lb is not None else np.full((len(P),3),.2)),np.zeros((len(P),1),np.uint8)],1))
        if k=='sign': u=z['sign/uv']; S=2048; r=(1290,640,700,700); q['uv']=put((np.stack([(u[:,0]*S-r[0])/r[2],1-((1-u[:,1])*S-r[1])/r[3]],1).clip(0,1)*65535).round().astype(np.uint16))
        J['parts'][k]=q; print(k,len(P),'points',len(I),'triangles')
    J['view']=dict(eye=t3(EYE),ahead=t3(FW),right=t3(RT),up=t3(UP),tw=float(TW),th=float(TH),gain=GAIN,wide=2.4,sun=t3(SUND),sunColor=[1.,.66,.38],sunPower=float(os.environ.get('KEY','2.7')),patches=[box(q)[0] for q in FINE['patches'] if q['n']!='next'],next=[box(q)[0] for q in FINE['patches'] if q['n']=='next'][0])
    open(OUT+'station.bin','wb').write(gzip.compress(bytes(buf),9,mtime=0)); json.dump(J,open(OUT+'station.json','w')); print('station.bin',os.path.getsize(OUT+'station.bin')//1024,'KB, triangles',sum(q['i'][1] for q in J['parts'].values())//3)
    im=Image.open('tmp/car_next.png').convert('RGB').crop((1290,640,1990,1340)).resize((512,512),3); im.save(OUT+'sign.webp',quality=88)
if 'paint' in what:
    def load(f):
        with OpenEXR.File(f) as x: a=x.channels()['RGBA'].pixels.astype(np.float32); return a
    def bleed(a):                                                            # outside every outline the colour of the edge goes on, so that no sky or black creeps in
        c,al=a[...,:3],a[...,3:4]; s=np.where(al>.02,c/np.maximum(al,.02),0); m=(al>.5).astype(np.float32); s=s*m; o=np.where(m>0,s,0); lev=[(s,m)]
        while min(lev[-1][0].shape[:2])>4: x,y=lev[-1]; k=(x.shape[1]//2,x.shape[0]//2); y2=cv2.resize(y,k,interpolation=cv2.INTER_AREA); x2=cv2.resize(x,k,interpolation=cv2.INTER_AREA); lev.append((x2,y2.reshape(k[1],k[0],1)))
        f=lev[-1][0]/np.maximum(lev[-1][1],1e-6)
        for x,y in lev[-2::-1]: u=cv2.resize(f,(x.shape[1],x.shape[0]),interpolation=cv2.INTER_LINEAR); f=np.where(y>0,x/np.maximum(y,1e-6),u); f=np.where(y>0,f*np.clip(y,0,1)+u*(1-np.clip(y,0,1)),u)
        return np.where(m>0,s,f)
    grade=lambda c:c*.88+np.array([.0055,.010,.018],np.float32)               # the haze of 265 m of air
    def mosaic(folder,w,h,b0,scale=1):
        out=np.zeros((h,w,4),np.float32); n=0
        ol=os.environ.get('OLDT'); g=sorted(glob.glob(folder+'/*.exr')); nm={os.path.basename(f) for f in g}; g+=[f for f in sorted(glob.glob(ol+'/'+os.path.basename(folder)+'/*.exr')) if os.path.basename(f) not in nm] if ol and os.path.basename(folder) in('tiles_main','tiles_door','tiles_stove') else []   # OLDT: folder with an earlier painting, for tiles that are not painted anew
        for f in g: b=json.load(open(f+'.json')); a=load(f); x,y=b[0]-b0[0],b[1]-b0[1]; y2,x2=max(y,0),max(x,0); a=a[y2-y:,x2-x:][:h-y2,:w-x2]; out[y2:y2+a.shape[0],x2:x2+a.shape[1]]=a; n+=1
        print(folder,n,'tiles'); return out
    def save(n,a,q): a=(srgb(np.clip(a/GAIN,0,1))*255+np.random.default_rng(1).random(a.shape)-.5).round().clip(0,255).astype(np.uint8); Image.fromarray(a).save(OUT+n+'.webp',quality=q,method=6); print(n,a.shape,os.path.getsize(OUT+n+'.webp')//1024,'KB')
    M=grade(bleed(mosaic('tmp/tiles_main',W,H,(0,0)))); save('matte_a',M[:,:W//2],int(os.environ.get('Q','94'))); save('matte_b',M[:,W//2:],int(os.environ.get('Q','94')))
    if os.path.isdir('tmp/tiles_wide'): w_=mosaic('tmp/tiles_wide',W//4,H//4,(0,0),.25); save('matte_w',grade(bleed(w_)),84)
    D=np.zeros((DH,DW,3),np.float32)+.05
    for q in FINE['patches']:
        _,(x,y,w,h)=box(q); f='tmp/tiles_'+q['n']
        if os.path.isdir(f): D[y:y+h,x:x+w]=grade(bleed(mosaic(f,w,h,(round(q['at'][0]*W*2),round(q['at'][1]*H*2)),2)))
    save('matte_d',D,int(os.environ.get('Q','94')))
