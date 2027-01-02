"""Poly Haven (CC0) fabric scans. usage: fetch_ph.py id:res:map ..."""
import sys,json,subprocess,os
O=__file__.rsplit('/',2)[0]+'/work/ph/';os.makedirs(O,exist_ok=True)
get=lambda u,o:subprocess.run(['curl','-sSf',u,'-o',o]).returncode
for a in sys.argv[1:]:
    i,res,mp=a.split(':');j=O+i+'.json'
    if not os.path.exists(j): get('https://api.polyhaven.com/files/'+i,j)
    d=json.load(open(j));k=next((x for x in d if x.lower()==mp.lower()),None)
    if not k: print(i,'has',[x for x in d if isinstance(d[x],dict)]);continue
    f=d[k][res].get('jpg') or d[k][res].get('png');u=f['url'];o=O+f'{i}_{mp}_{res}.'+u.rsplit('.',1)[1];print(o,get(u,o))
