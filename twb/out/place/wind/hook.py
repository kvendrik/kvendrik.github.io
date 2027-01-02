# makes out/place/wind/ledge_try.js from today's src/ledge.js with windSnow in it; with "install" it writes src/ledge.js itself
import sys
p='src/ledge.js';s=open(p).read()
def r(a,b):
    global s;assert s.count(a)==1,(s.count(a),a[:60]);s=s.replace(a,b)
if 'wind-snow.js' not in s:
    r("import {contactShade} from './contact.js';","import {windSnow} from './wind-snow.js'; import {contactShade} from './contact.js';")
    r("  // ---- spindrift: veils that lift off","  // ---- loose snow on the wind: streaks over the ground, sheets off the edges, banners, flakes (wind-snow.js)\n  {const [WJ,WV,dt]=await Promise.all([json('wind.json'),bin('wind.bin'),tex('drift',0,1,'')]),w=await windSnow({root,J:WJ,V:WV,drift:dt,pt:points});ticks.push(w.update)}\n  // ---- spindrift: veils that lift off")
import re
# the old round puffs: smoke of the chimney, ridge, crest
i=s.index("    // ---- smoke of the generator, carried by wind()");j=s.index("\n  }\n  // ---- loose snow on the wind") if "\n  }\n  // ---- loose snow on the wind" in s else None
if j: s=s[:i].rstrip()+s[j:]
k=[l for l in s.split('\n') if "name:'veil_crest'" in l];assert len(k)==1;s=s.replace(k[0]+'\n','')
L=s.split('\n');i=[k for k,l in enumerate(L) if "{const n=700,I=new THREE.InstancedBufferGeometry()" in l];assert len(i)==1;i=i[0];j=next(k for k in range(i,i+5) if "M.name='flakes'" in L[k]);L[i:j+1]=[];s='\n'.join(L)
# the faint pattern on the ground itself is gone: the blown snow has its own skins now
r("const dr=drift(P,uT,.42,1).mul(smoothstep(1.4,3,length(P.xz)));asLight(m,mix(L,vec3(.46,.52,.62),dr.mul(.20)).toVar(),","asLight(m,L.toVar(),")
r("P=positionWorld,D=drift(P,uT,.055,.9),k=shaded(paint(positionLocal,0),P,.79);m.colorNode=k.mul(D.mul(.16).add(1)).add(vec3(.010,.013,.018).mul(D));","P=positionWorld;m.colorNode=shaded(paint(positionLocal,0),P,.79);")
L=s.split('\n');i=[k for k,l in enumerate(L) if 'const drift=(P,t,f,amt)' in l];assert len(i)==1;L[i[0]-1:i[0]+1]=[];s='\n'.join(L)
if len(sys.argv)>1: open('old/place-ledge-0102.js','w').write(open(p).read()); open(p,'w').write(s)
else: open('out/place/wind/ledge_try.js','w').write(s.replace("'./","'../../../src/").replace("'../assets/place/'","'../../../assets/place/'"))
