# the skeleton of the men (out/men/men.glb): names, tree, rest places and turns -> tmp/skel.json
import json,struct,numpy as np,os
H=os.path.dirname(os.path.abspath(__file__)); f=open(H+'/../../men/men.glb','rb').read(); n=struct.unpack('<I',f[12:16])[0]; J=json.loads(f[20:20+n]); N=J['nodes']
def mat(q):
    if 'matrix' in q: return np.array(q['matrix']).reshape(4,4).T
    x,y,z,w=q.get('rotation',[0,0,0,1]); R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]); M=np.eye(4); M[:3,:3]=R*np.array(q.get('scale',[1,1,1])); M[:3,3]=q.get('translation',[0,0,0]); return M
tris={}
def count(i): 
    q=N[i]; t=sum(J['accessors'][p['indices']]['count']//3 for p in J['meshes'][q['mesh']]['primitives']) if 'mesh' in q else 0; return t+sum(count(c) for c in q.get('children',[]))
for i in J['scenes'][0]['nodes']: print(N[i]['name'],count(i))
src=[i for i in J['scenes'][0]['nodes'] if N[i]['name']=='guardHood'][0]; out=[]
def walk(i,M,up):
    q=N[i]; W=M@mat(q); 
    if 'mesh' not in q: out.append(dict(name=q['name'],up=up,t=q.get('translation',[0,0,0]),r=q.get('rotation',[0,0,0,1]),s=q.get('scale',[1,1,1]),p=W[:3,3].tolist(),W=W.tolist())); up=len(out)-1
    for c in q.get('children',[]): walk(c,W,up)
walk(src,np.eye(4),-1); json.dump(out,open(H+'/../tmp/skel.json','w'))
for o in out: print(o['name'],o['up'],np.round(o['p'],3).tolist())
