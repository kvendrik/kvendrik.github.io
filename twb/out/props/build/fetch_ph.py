# Poly Haven gltf download (CC0): fetch_ph.py id res
import requests,sys,os
O='/tmp/twb/out/props/src_dl/'
for a in sys.argv[1:]:
    i,res=a.split(':');d=requests.get('https://api.polyhaven.com/files/'+i,headers={'User-Agent':'asset-fetch'}).json()['gltf'][res]['gltf']
    fs={os.path.basename(d['url']):d['url'],**{k:v['url'] for k,v in d['include'].items()}}
    for k,u in fs.items():
        p=O+i+'/'+k;os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(requests.get(u,headers={'User-Agent':'asset-fetch'}).content)
    print(i,list(fs))
