# the photographed weave: Poly Haven Rough Linen (CC0), colour and height at 2k -> src_dl/cloth/
import requests,os
O='/tmp/twb/out/props/src_dl/cloth/'; os.makedirs(O,exist_ok=True); d=requests.get('https://api.polyhaven.com/files/rough_linen',headers={'User-Agent':'asset-fetch'}).json()
for k in ('Diffuse','Displacement'): open(O+'rough_linen_'+k+'.jpg','wb').write(requests.get(d[k]['2k']['jpg']['url'],headers={'User-Agent':'asset-fetch'}).content)
