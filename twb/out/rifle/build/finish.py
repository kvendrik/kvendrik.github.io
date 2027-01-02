# model.py result -> one object per node, checked and saved as work/rifle.blend
import sys,os; B=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,B)
import model; G1=model.G1; from lib import *
W=os.path.join(B,'..','work'); tot=0
keep={o.name for v in NODES.values() for o in v}
for o in list(bpy.data.objects):
    if o.name not in keep: drop(o)
for n,obs in NODES.items():
    # one skin for the painted parts: no hidden walls inside, wear and grime read the true shape
    pt=[o for o in obs if o.data.materials[0].name=='paint' and len(o.data.materials)==1]
    if len(pt)>1:
        big=pt[0]
        for q in pt[1:]: big=add(big,q)
        obs=[big]+[o for o in obs if o not in pt]
    if n=='body':
        # the handguard is blackened inside
        me=obs[0].data; bl=bpy.data.materials['inside']; me.materials.append(bl); k=len(me.materials)-1
        for q in me.polygons:
            c=q.center; r=(c.x**2+(c.z-ZB)**2)**.5
            if Y(334)<c.y<Y(G1(1166)) and abs(c.x)<23.3 and -24<c.z-ZB<22.6 and (q.normal.x*c.x+q.normal.z*(c.z-ZB))/max(r,1e-6)<-.5: q.material_index=k
    o=join([x for x in obs]); o.name=n
    o.data.calc_loop_triangles(); t=len(o.data.loop_triangles); tot+=t
    c=np.array([v.co[:] for v in o.data.vertices]); print(f'{n:12s} {t:6d}',c.min(0).round(1),c.max(0).round(1),[m.name for m in o.data.materials])
print('TOTAL',tot,'MUZ',getattr(model,'MUZ',0),'KNOB',getattr(model,'KNOB',0))
import json; json.dump(dict(KAX=getattr(model,'KAX',(1,0,0)),KO=getattr(model,'KO',(0,0,0)),MUZ=getattr(model,'MUZ',0),KNOB=getattr(model,'KNOB',(0,0,0))),open(W+'/consts.json','w'))
bpy.ops.wm.save_as_mainfile(filepath=W+'/rifle.blend')
