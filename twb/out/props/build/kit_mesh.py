"""Hard parts of the rifle roll, baked together on one sheet: suppressor, magazine, strap buckle, clip buckle. Each stands 0.3 m from the next so they can be cut apart again."""
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from bl import *; from lib import lathe,rounded,tube,smooth_path,Mesh,rot,W
reset(); P=[]
def A(o,i,dx=0): apply(o); o.data.transform(Matrix.Translation(Vector((dx*300*mm,0,0)))); P.append(tag(o,i))
# 1 suppressor along +y, 203 mm long, 44.8 mm thick, like the one of the rifle. origin at its rear face
def knurl(m,y0,y1,n,d,pitch):
    v=m.v; y=v[:,1]/mm; a=np.arctan2(v[:,2],v[:,0]); r=np.hypot(v[:,0],v[:,2]); return m
pr=[(0,0),(15,0),(15,1.5),(20.5,1.5,.4),(21.8,2.8,.6),(22.4,3.4),(22.4,93.5,.3),(21.7,94.2),(21.7,95.3),(22.3,96,.3),(22.3,154,.3),(21.7,154.7),(21.7,155.8),(22.4,156.5,.3),(22.4,206,.4),(20.4,210.5,1.2),(9,211.5,.4),(5.4,209,.4),(5.2,196),(0,196)]
pr=[(p[0],p[1]*203.2/211.5,*p[2:]) for p in pr]   # as long as the one on the rifle
m=lathe(rounded(pr,.25,2)*mm,40); A(frommesh('sup',m),1,0)
# 2 magazine lying flat: 98 wide (x), 150 long (y), 26 thick (z)
def flat(name,out,z0,z1):
    o=prism(name,out,z0,z1); o.data.transform(Matrix(((1,0,0,0),(0,0,1,0),(0,1,0,0),(0,0,0,1)))); fix(o); return o
A(bevel(flat('mag',[(-49,0),(47,0),(49,3),(49,128),(41,131),(41,149),(-46,149),(-49,146)],0,24.5),2.2,2),2,1)
for x,w in ((-27,8.5),(-13,8.5),(15,8.5),(29,8.5)): A(bevel(flat('rib',rrect(x,80,w,125,3.),22,26.),1.2,2),2,1)
A(bevel(flat('foot',rrect(0,-1,99,7,2),0.,25.2),1.4,2),2,1)
A(bevel(flat('lip',[(-44,140),(39,140),(37,154),(-42,154)],3,8),1.,2),2,1); A(bevel(flat('lip2',[(-44,140),(39,140),(37,154),(-42,154)],16.5,21.5),1.,2),2,1); A(bevel(flat('fol',rrect(-3,146,72,16,3),7.5,17),2,2),3,1)
# 4 strap buckle: bent wire frame with roller and prong; strap comes from +y, lies in the xy plane
def wire(pts,r,i,dx,seg=8,closed=False,n=20):
    p=np.array(pts,float); q=smooth_path(p*mm,n); t=tube(q,r*mm,seg,cap=not closed); o=frommesh('w',t); A(o,i,dx)
fr=[]; 
for x,z in rrect(0,0,33,27,5.5,4): fr.append((x,z,0))
fr=np.array(fr+[fr[0],fr[1]]); q=[]; 
for i in range(len(fr)-1): q+=[fr[i]*(1-t)+fr[i+1]*t for t in np.linspace(0,1,2 if np.linalg.norm(fr[i+1]-fr[i])>4 else 1,endpoint=False)]
t=tube(np.array(q)*mm,1.7*mm,9,cap=False); A(frommesh('frame',t),4,2)
r=lathe(rounded([(0,-12),(2.9,-12),(2.9,12),(0,12)],.6,2)*mm,16); r.v=r.v@rot('z',np.pi/2).T; r.v=r.v.astype(np.float32); r.v[:,1]-=13.5*mm; A(frommesh('roller',r),4,2)
wire([(0,15.6,1.6),(0,13.5,3.2),(0,10.5,2.4),(0,2,2.0),(0,-8,2.3),(0,-14.5,4.2),(0,-17.2,3.6)],1.45,4,2)
# 5 clip buckle (female half) in dull brass: a flat housing with two arms and a bar for the strap at its -y end
A(bevel(flat('h',rrect(0,9,31,13,2.5),-3.6,3.6),1.2,2),5,3)
for s in (-1,1): A(bevel(flat('arm',rrect(s*12,20.5,6.4,14,2.2),-2.9,2.9),1.1,2),5,3); A(bevel(flat('post',rrect(s*13.6,0,4.2,14,1.6),-2.4,2.4),.9,2),5,3)
A(bevel(flat('bar',rrect(0,-6,31.4,3.8,1.4),-2.0,2.0),.9,2),5,3); A(bevel(flat('mid',rrect(0,18,8,9,2),-1.7,1.7),.8,2),5,3)
o=merge(P,'kit'); unwrap(o,.006); bake(o,2048,W+'kit.npz',aodist=8,samples=12,edge=.55)
