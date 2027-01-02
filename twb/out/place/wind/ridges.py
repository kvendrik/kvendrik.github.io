import sys;sys.path.insert(0,'/tmp/twb/out/place/wind')
from skyline import *
from scipy.signal import medfilt
o=[]
# from, to (degrees right), step, length of the plume, degrees a second, share, colour
for a0,a1,st,L_,w,k,c in((-40.5,-24.5,.5,5.,.42,.85,[.86,.68,.64]),(-27.6,-20.,.4,3.2,.42,.7,[.72,.60,.60]),(10.2,18.6,.3,2.2,.09,1.,[1.,.76,.58]),(33.,41.,.4,3.4,.40,.6,[.44,.50,.62])):
    a=np.arange(a0,a1+1e-6,st);s=medfilt(np.array([sky(q) for q in a]),5);o.append([a0,st,L_,w,k,c,[round(float(v),2) for v in s]])
print(json.dumps(o,separators=(',',':')))
