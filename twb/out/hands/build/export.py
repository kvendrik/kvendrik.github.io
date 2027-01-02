"""Step 5: puts everything into hands.glb"""
import sys,os;B=__file__.rsplit('/',1)[0];sys.path.insert(0,B)
import numpy as np,rig
from PIL import Image
from glbw import *
W=B.rsplit('/',1)[0]+'/work/'
def vnormals(P,F,pid):
    n=np.zeros_like(P);f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    for k in range(3): np.add.at(n,F[:,k],f)
    return n/(np.linalg.norm(n,axis=1)[:,None]+1e-15)

def load_glove(side):
    d=np.load(W+f'glove_{side}.npz');P,F,U,pid=d['P'],d['F'],d['U'],d['pid'];f=W+f'wglove_{side}.npz'
    if not os.path.exists(f) or os.path.getmtime(f)<max(os.path.getmtime(W+f'glove_{side}.npz'),os.path.getmtime(B+'/rig.py')): i,w=rig.top4(rig.glove_weights(P,F,pid,list(d['names'])));np.savez(f,i=i,w=w)
    w=np.load(f);return P,F,U,pid,vnormals(P,F,pid),w['i'],w['w']
def load_part(k,side):
    if k=='glove': P,F,U,pid,N,i,w=load_glove(side);return dict(P=P,F=F,U=U,N=N,i=i,w=w,tex='tex_glove')
    f=W+f'{k}_{side}.npz'
    if not os.path.exists(f): return None
    d=np.load(f);return dict(P=d['P'],F=d['F'],U=d['U'],N=d['N'],i=d['i'],w=d['w'],tex=(lambda t:t if os.path.exists(W+t+'_c.png') else (.5,.5,.48,.9))('tex_sleeve' if k=='sleeve' else 'tex_misc'))
def add_part(g,side,P,F,U,N,wi,ww,mat):
    """hand space of the right hand -> scene, split at uv seams"""
    src,uv,f=weld(F,U);R=rig.WORLD;p=P[src]@R[:3,:3].T+R[:3,3];n=N[src]@R[:3,:3].T
    if side=='L': p=p*[-1,1,1];n=n*[-1,1,1];f=f[:,::-1]
    return g.prim(p,n,uv,f,mat,wi[src],ww[src])
def trs(m): return dict(translation=[float(x) for x in m[:3,3]],rotation=[float(x) for x in quat(m)])
def armature(g,side):
    """one node tree per arm; returns node ids and the skin"""
    root=g.node(name='arm.'+side);ids=[];M=[side_mat_(i,side) for i in range(len(rig.BN))]
    for i,n in enumerate(rig.BN):
        p=rig.PAR[i];m=(C@M[i]) if p<0 else np.linalg.inv(M[p])@M[i];ids.append(g.node(root if p<0 else ids[p],name=n+'.'+side,**trs(m)))
    ib=np.array([np.linalg.inv(C@m).T for m in M],'f');g.j['skins'].append(dict(name='arm.'+side,joints=ids,skeleton=ids[0],inverseBindMatrices=g.acc(ib.reshape(-1,16),'MAT4')));return root,ids,len(g.j['skins'])-1
def side_mat_(i,side): return rig.side_mat(rig.WORLD@rig.REST[i],side)
def tex(g,name,q=90,size=None):
    i=Image.open(W+name+'.png').convert('RGB')
    if size: i=i.resize((size,size),3)
    i.save(W+name+'.webp',quality=q,method=4,use_sharp_yuv=True);print(name,i.size,os.path.getsize(W+name+'.webp')//1024,'KB');return dict(index=g.image(W+name+'.webp'))
def pbr(g,name,base,q=(88,80,90),size=None,**k):
    o=tex(g,base+'_o',q[1],size);return g.material(name,pbrMetallicRoughness=dict(baseColorTexture=tex(g,base+'_c',q[0],size),metallicRoughnessTexture=o,metallicFactor=1.,roughnessFactor=1.),occlusionTexture=o,normalTexture=tex(g,base+'_n',q[2],size),**k)
OUT=B.rsplit('/',1)[0]+'/hands.glb'
def anim(g,name,node,times,states):
    """states: list of dict side -> state (pose.py). node: name -> node number"""
    import pose as K
    t=g.acc(np.array(times,'f'),'SCALAR',mm=True);sa=[];ch=[];n=len(times)
    def key(nd,path,v,ty):
        v=np.array(v,'f')
        if path=='rotation':
            for i in range(1,len(v)):
                if v[i]@v[i-1]<0: v[i]*=-1
        sa.append(dict(input=t,output=g.acc(v,ty),interpolation='LINEAR'));ch.append(dict(sampler=len(sa)-1,target=dict(node=nd,path=path)))
    for s in 'RL':
        W=[K.world(s,x[s]) for x in states]
        for i,b in enumerate(rig.BN):
            p=rig.PAR[i];m=[C@w[i] if p<0 else np.linalg.inv(w[p])@w[i] for w in W];key(node[b+'.'+s],'rotation',[quat(x) for x in m],'VEC4')
            if b in rig.HELP or p<0: key(node[b+'.'+s],'translation',[x[:3,3] for x in m],'VEC3')
        for e in ('pinch',)+(('cig',) if s=='R' else ()):
            m=[x[e] if e in x else K.empty(s,x['pose'],e) for x in [q[s] for q in states]];key(node[e+'.'+s],'translation',[x[:3,3] for x in m],'VEC3');key(node[e+'.'+s],'rotation',[quat(x) for x in m],'VEC4')
    g.j['animations'].append(dict(name=name,samplers=sa,channels=ch))
def clips_into(src,out,clips):
    """copy of a hands.glb with other clips: old animation data is dropped"""
    import json,struct
    d=open(src,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[28+n:];g=G();g.j=j;keep=min([j['accessors'][x[k]]['bufferView'] for a in j['animations'] for x in a['samplers'] for k in('input','output')] or [len(j['bufferViews'])]);ka=min([x[k] for a in j['animations'] for x in a['samplers'] for k in('input','output')] or [len(j['accessors'])])
    g.b=bytearray(b[:j['bufferViews'][keep]['byteOffset']] if keep<len(j['bufferViews']) else b);j['bufferViews']=j['bufferViews'][:keep];j['accessors']=j['accessors'][:ka];j['animations']=[];node={x['name']:i for i,x in enumerate(j['nodes']) if 'name' in x}
    for k,(t,st) in clips.items(): anim(g,k,node,t,st)
    bufs=j['buffers'][1:];g.save(out,bufs)
SIZE=dict(glove=(4096,83,77,74),sleeve=(4096,80,60,54),misc=(2048,90,85,88))
if __name__=='__main__':
    out=sys.argv[1] if len(sys.argv)>1 else OUT;small=len(sys.argv)>2;import clips
    g=G();ids={};mat={}
    for k in('glove','sleeve','misc'):
        s,*q=SIZE[k];mat['tex_'+k]=pbr(g,k,'tex_'+k,q,size=min(s,2048) if small else None)
    mat['glass']=g.material('watchglass',pbrMetallicRoughness=dict(baseColorFactor=[.05,.06,.07,.10],metallicFactor=0.,roughnessFactor=.06),alphaMode='BLEND')
    tris={}
    for s in 'RL':
        root,ids[s],sk=armature(g,s)
        for k in('glove','sleeve','skin','watch','glass'):
            m=load_part(k,s)
            if m is None: continue
            g.node(name=k+'.'+s,mesh=g.mesh(k+'.'+s,[add_part(g,s,m['P'],m['F'],m['U'],m['N'],m['i'],m['w'],mat['glass'] if k=='glass' else mat[m['tex']])]),skin=sk);tris[k+'.'+s]=len(m['F'])
        import pose as K
        h=ids[s][rig.BI['hand']]
        for e in ('grip','pinch')+(('cig',) if s=='R' else ()): g.node(h,name=e+'.'+s,**trs(K.empty(s,K.named('relaxed'),e)))
    node={x['name']:i for i,x in enumerate(g.j['nodes'])};S,info=clips.scene_states()
    for k,st in S.items(): anim(g,k,node,[0,1.],[st,st])
    for m in g.j['materials']: m['extras']=dict(contact=dict(glove=.7,sleeve=.5).get(m['name'],.85))      # look.js: how much of the contact shadow of the picture a material takes; without it the sleeve got broken black dots along its outline
    [m.update(doubleSided=True) for m in g.j['materials'] if m['name'] in('glove','sleeve')];g.save(W+'plain.glb');import subprocess;subprocess.check_call(['node',B+'/pack.mjs',W+'plain.glb',out]);print(out,os.path.getsize(out)//1024,'KB',tris,'sum',sum(tris.values()))
