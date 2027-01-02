# puts windFar into a form of ledge.js in place of the old flag: python3 out/wind/hook.py file [file...]
import sys
for p in sys.argv[1:]:
    s=open(p).read()
    if 'windFar(' in s: print(p,'has it');continue
    a=s.index("    // ---- flag: red cloth, a net of points blown by wind()");b="p.needsUpdate=true;G.computeVertexNormals()})}\n";e=s.index(b,a)+len(b)
    assert s.count("    // ---- flag: red cloth")==1 and s[a:e].count('\n')<16,p
    s=s[:a]+"    // ---- flag, ropes, tarpaulins, aerials ... everything that moves in the wind there: wind-far.js\n    ticks.push(windFar({root:g,points,pt,view:E,dir:KD,noise,light,far,sign:sg}).update);\n"+s[e:]
    x="import {cloth} from './place-flag.js';";assert s.count(x)==1
    s=s.replace(x,"import {windFar} from './wind-far.js';")
    open(p,'w').write(s);print(p,'done')
