# metal.py <67.3.png> <97.2.png>: median colour of the dark parts at fixed places (1920x1080)
import sys,numpy as np; from PIL import Image
P=[('receiver side',0,1375,511),('magazine',0,1325,640),('turret cap',0,1433,453),('suppressor',0,210,130),('suppressor low',0,276,164),('barrel',0,526,239),('receiver top',1,925,600),('bolt body',1,1130,670),('bolt shroud',1,1330,770),('bolt handle',1,1390,690),('eyepiece rim',1,1163,515)]
A=[np.asarray(Image.open(f).convert('RGB')) for f in sys.argv[1:3]]
for n,i,x,y in P: print(f'{n:15}',*np.median(A[i][y-6:y+6,x-6:x+6].reshape(-1,3),0).astype(int))
