# measure.py <dir>: colour of the black metal and the paint at fixed places of the 1920x1080 scene pictures (44.4, 67.3, 97.2), next to the same places of the storyboard
import sys; from PIL import Image; import numpy as np
P={'97.2':[(955,592,30,20,'receiver'),(955,680,30,20,'paint side'),(1520,830,60,30,'cheek'),(1105,575+230,40,16,'bolt')],'67.3':[(540,232,60,12,'barrel'),(230,140,90,26,'suppressor'),(1330,502,60,14,'receiver'),(1300,640,60,20,'pocket')],'44.4':[(1310,545,60,12,'receiver'),(1190,480,40,18,'handguard')]}
for t,L in P.items():
    try: q=np.asarray(Image.open(f'{sys.argv[1]}/{t}.png').convert('RGB')).astype(float)
    except Exception as e: continue
    for x,y,w,h,s in L: p=q[y:y+h,x:x+w].reshape(-1,3); print(t,s,'median',np.median(p,0).round(),'p5',np.percentile(p,5,0).round(),'p95',np.percentile(p,95,0).round(),'spread',p.mean(1).std().round(1))
