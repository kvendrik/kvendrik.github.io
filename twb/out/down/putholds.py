import json
O='/tmp/twb/'
g=lambda a,k:'['+','.join(f'{round(v,k):g}' for v in a)+']'
pose=lambda j:'{'+','.join(k+':'+g(v,1) for k,v in j['pose'].items())+'}'
p=O+'src/shots/6-down.js';s=open(p).read()
L=json.load(open(O+'out/down/legs1.json'));F=json.load(open(O+'out/down/fore1.json'))
i=s.index("  const PULL=");j=s.index(",leg=()=>",i)
s=s[:i]+"  const PULL="+pose(L)+",hL=new THREE.Matrix4().fromArray("+g(L['H'],5)+")"+s[j:]
if 'const FORE=' in s:
    i=s.index("  const FORE=");s=s[:i]+s[s.index("\n",i)+1:]
i=s.index("  const inR=")
s=s[:i]+"  const FORE="+pose(F)+",hF=new THREE.Matrix4().makeTranslation(0,-.005,-.395).multiply(new THREE.Matrix4().fromArray("+g(F['H'],5)+")); /* the fore-end from below, the forearm up between the knees */\n"+s[i:]
s=s.replace("const A=inR([0,0,-.135],f2.at()),B=under()","const A=S.w('rifle').clone().multiply(hF),B=under()").replace(",f2=C.grasp('L','foreLift'),",",").replace("{t:66.2,stay:1.2,p:'foreLift',ease:'soft'}","{t:66.2,stay:1.2,p:FORE,ease:'soft'}")
open(p,'w').write(s)
