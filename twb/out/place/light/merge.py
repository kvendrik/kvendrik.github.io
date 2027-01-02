# carries the wind lines of src/ledge.js over to ledge_new.js
import re
p='out/place/light/ledge_new.js';s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
i=s.index('// ---- wind: one function for flag');j=s.index('// baked surfaces: only the real-time glow')
s=s[:i]+"export {AIR,wind} from './wind.js';import {AIR,wind,aloft,gust} from './wind.js';import {tickWind} from './wind-tsl.js'; // the wind has its own file now\n"+s[j:]
r("wind:(x,y,t)=>{wind(q.set(O.x+x,O.y+y,O.z),t,v);return","wind:(x,y,t)=>{aloft(q.set(O.x+x,O.y+y,O.z),t,v);return")
r("height,wind,air:AIR,front,update(t,cam){uT.value=t;const fk","height,wind,gust,air:AIR,front,update(t,cam){uT.value=t;tickWind(t);const fk")
open('out/place/light/ledge_wind.js','w').write(s)
