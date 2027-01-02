"""make.py [names...] -> work/<name>.glb, or props.glb when no names are given"""
import sys,importlib; sys.path.insert(0,__file__.rsplit('/',1)[0])
from lib import *
ALL=['cigarette','stub','lighter','tin','radio','roll','cartridge','glasses']; a=sys.argv[1:] or ALL; g=Glb()
for n in a:
    if n=='cartridge': import cartridge; g.node('cartridge',cartridge.build(g))
    else: m=importlib.import_module('cigarette' if n=='stub' else n); getattr(m,'add_'+n)(g)
if 'radio' in a and 'roll' in a: import ground; ground.add(g)
g.save(W+('_'.join(a) if len(a)<len(ALL) else 'props_raw')+'.glb')

if len(a)==len(ALL): # the same things set out side by side, only for looking at
    pos=dict(cigarette=(-.16,-.33,.02),stub=(-.10,-.33,.02),lighter=(-.02,-.33,.03),tin=(.10,-.36,0),radio=(.26,-.36,.061),cartridge=(-.24,-.33,.02),glasses=(-.36,-.33,.03),roll=(0,0,0))
    for i in g.d['scenes'][0]['nodes']: n=g.d['nodes'][i]; p=pos[n['name']]; n['translation']=[p[0],p[2],-p[1]]
    g.save(W+'table_raw.glb')
