# all clips into one glb: the bare skeleton, props as nodes under spine_03, what the planner needs in the extras of every animation
import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
from clips2 import *; import json,struct
OUT='/tmp/twb/out/men/work/clips_new.glb'
PROPS=('carbine','pot','glasses');rd=lambda x,n=4:json.loads(json.dumps(np.round(np.asarray(x,float),n).tolist()))
def closed(A):
    "a loop ends exactly where it starts"
    c=A.c
    if A.extra.get('gait'):
        for k in('rot','pel'): setattr(c,k,np.concatenate([getattr(c,k),getattr(c,k)[:1]]))
        c.root=np.concatenate([c.root,c.root[:1]+[0,0,A.extra['dist']]])
        for p in A.props.values(): p['P']=np.concatenate([p['P'],p['P'][:1]+[0,0,A.extra['dist']]]);p['Q']=np.concatenate([p['Q'],p['Q'][:1]])
    elif A.extra.get('loop'):
        m=int(.8*FPS);w=mj(np.linspace(0,1,m))
        for j in range(c.rot.shape[1]): c.rot[-m:,j]=slerp(c.rot[-m:,j],np.broadcast_to(c.rot[0,j],(m,4)),w)
        c.pel[-m:]+=(c.pel[0]-c.pel[-m:])*w[:,None]
        for p in A.props.values(): p['P'][-m:]+=(p['P'][0]-p['P'][-m:])*w[:,None];p['Q'][-m:]=slerp(p['Q'][-m:],np.broadcast_to(p['Q'][0],(m,4)),w)
def tables(c):
    "mean swing and stand of each foot, for the planner"
    o={};n=17;u=np.linspace(0,1,n);t=np.arange(c.n)/FPS;N=round(c.dur*FPS)
    for s in SIDES:
        F=c.feet[s];per=lambda v,x,add=0:np.interp(np.mod(x,c.dur),np.arange(N+1)/FPS,np.r_[v[:N],v[0]+add])+(np.floor(x/c.dur)*add);C=sorted(c.contacts[s]);sw={k:[] for k in('g','x','h','p','y')};po,pr=[],[]
        for i,e in enumerate(C):
            g=C[(i+1)%len(C)];w=0 if i+1<len(C) else 1;off,on=e[1],g[0]+w*c.dur;x=off+u*(on-off);ax=per(F['ankle'][:,0],x);az=per(F['ankle'][:,2],x,c.dist);h=per(F['ankle'][:,1],x)-AH;l=az-az[0];sw['g'].append(l/l[-1]);sw['x'].append(ax-(ax[0]+(ax[-1]-ax[0])*l/l[-1]));sw['h'].append(h);sw['p'].append(per(F['pitch'],x));yy=per(F['yaw'],x);sw['y'].append(yy-(yy[0]+(yy[-1]-yy[0])*mj(u)))
            po.append(per(F['pitch'],e[0]+np.linspace(0,.24,9)));pr.append(per(F['pitch'],e[1]-np.linspace(.36,0,13)))
        o[s]={k:rd(np.mean(v,0)) for k,v in sw.items()};o[s].update(post=rd(np.mean(po,0)),pre=rd(np.mean(pr,0)),stand=round(float(np.mean([e[1]-e[0] for e in C])),4))
    return o
def main(names=None):
    A0={};J=dict(asset=dict(version='2.0',generator='out/motion/build/export.py',copyright='see out/motion/credits.json'),scene=0,scenes=[dict(nodes=[0])],nodes=[],animations=[],accessors=[],bufferViews=[],buffers=[]);B=bytearray()
    def acc(a,ct,ty,norm=False,mm=False):
        nonlocal B
        while len(B)%4: B+=b'\0'
        J['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=a.nbytes));d=dict(bufferView=len(J['bufferViews'])-1,componentType=ct,count=len(a),type=ty)
        if norm: d['normalized']=True
        if mm: d['min']=[float(a.min())];d['max']=[float(a.max())]
        B+=a.tobytes();J['accessors'].append(d);return len(J['accessors'])-1
    sk=base_clip('m-idle-neutral-04')[0].sk;n=len(sk.names)
    for i,k in enumerate(sk.names): J['nodes'].append(dict(name=k,translation=rd(sk.t[i],6),rotation=rd(sk.q[i],7)))
    for i,p in enumerate(sk.par):
        if p>=0: J['nodes'][p].setdefault('children',[]).append(i)
    sp=sk.ix['spine_03'];pn={}
    for p in PROPS: pn[p]=len(J['nodes']);J['nodes'].append(dict(name=p));J['nodes'][sp].setdefault('children',[]).append(pn[p])
    info={}
    for name in names or CL:
        A=CL[name]();closed(A);c=A.c;T=(c.n-1)/FPS;fps=15 if A.extra.get('loop') and T>20 else 30;m=int(round(T*fps))+1;x=np.linspace(0,c.n-1,m);i=np.minimum(np.floor(x).astype(int),c.n-2);f=x-i;tt=acc((x/FPS).astype('<f4'),5126,'SCALAR',mm=True);ch,sa=[],[]
        def add(node,path,v):
            if np.abs(v-v[0]).max()<1e-4 and path=='rotation' and np.abs(np.abs((unit(v[0])*sk.q[node]).sum())-1)<1e-6 if node<n else False: return
            out=acc(np.round(np.clip(v,-1,1)*32767).astype('<i2'),5122,'VEC4',norm=True) if path=='rotation' else acc(v.astype('<f4'),5126,'VEC3');sa.append(dict(input=tt,output=out,interpolation='LINEAR'));ch.append(dict(sampler=len(sa)-1,target=dict(node=node,path=path)))
        for j in range(n): q=qcont(slerp(qcont(c.rot[:,j])[i],qcont(c.rot[:,j])[i+1],f));add(j,'rotation',q)
        L=lambda v:v[i]*(1-f)[:,None]+v[i+1]*f[:,None];add(1,'translation',L(c.pel));add(0,'translation',L(c.root)) if np.abs(c.root).max()>1e-5 else None
        P,Q=c.fk();iq=qinv(Q[:,sp])
        for p,v in A.props.items(): lp=qrot(iq,v['P']-P[:,sp]);lq=qcont(qmul(iq,v['Q']));add(pn[p],'rotation',qcont(slerp(lq[i],lq[i+1],f)));add(pn[p],'translation',L(lp))
        ex=dict(A.extra);ex.update(dur=round(T,4),contacts={s:[rd(e) for e in sorted(v)] for s,v in A.contacts.items()});ex['props']=list(A.props)
        if ex.get('gait'): ex.update(speed=round(float(ex['speed']),4),dist=round(float(ex['dist']),4),table=tables(c))
        if 'travel' in ex or name=='stepBackWarm': ex['travel']=round(float(c.root[-1,2]),4)
        for k in list(ex):
            if isinstance(ex[k],(np.floating,float)): ex[k]=round(float(ex[k]),4)
        J['animations'].append(dict(name=name,channels=ch,samplers=sa,extras=ex));info[name]=ex;A0[name]=A
    J['buffers']=[dict(byteLength=len(B))];js=json.dumps(J,separators=(',',':'),default=float).encode();js+=b' '*(-len(js)%4);B+=b'\0'*(-len(B)%4);open(OUT,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(B))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(B),b'BIN\0')+bytes(B));print(len(J['animations']),'clips',round((len(js)+len(B))/1e6,2),'MB, json',round(len(js)/1e6,2),'bones',n,sk.names);return info
if __name__=='__main__': main()
