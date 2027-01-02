# the shape of the ledge, from the storyboard. Build axes: x right, y forward, z up, metres; he sits at 0,0 with his eye at 0.8
import numpy as np
EYE=.8; F=1709.; PITCH=np.radians(18)
def ray(px,py):
    "pixel in the 2576x1449 reading of open1-smoke.jpg -> azimuth (rad, right +), slope (dz per metre along the ground)"
    x=(np.asarray(px,float)-1288)/F; y=(724.5-np.asarray(py,float))/F; f=np.cos(PITCH)+y*np.sin(PITCH); u=y*np.cos(PITCH)-np.sin(PITCH); return np.arctan2(x,f),u/np.hypot(x,f)
_cx=np.array([-60,150,400,650,780,900,1000,1150,1320,1480,1600,1700,1850,2050,2250,2420,2600]); _cy=np.array([738,728,735,716,745,800,846,862,846,795,712,650,612,585,555,520,478])
_a,_s=ray(_cx,_cy); _d=np.array([6.5,6.4,6.2,5.8,5.4,5.0,4.7,4.6,4.7,5.0,5.4,5.8,6.4,7.2,8.,8.8,9.5])
AZ=np.concatenate([np.radians([-180,-140,-110,-80,-55]),_a,np.radians([55,80,110,140,180])]); SL=np.concatenate([[.35,.30,.02,-.12,-.20],_s,[-.02,.10,.22,.33,.35]]); DL=np.concatenate([[5,5,5.5,6.2,6.5],_d,[10,9,7,5.5,5]])
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def lip(az):
    # smoothed tables
    o=np.radians(np.linspace(-3,3,7)); return np.mean([np.interp(az+k,AZ,DL) for k in o],0),np.mean([np.interp(az+k,AZ,SL) for k in o],0)
def base(x,y):
    r=np.hypot(x,y)+1e-6; az=np.arctan2(x,y); d,s=lip(az); hl=EYE+d*s; t=r/d
    # flat seat (0.95 m round him at height 0: legs, tin and rifle bag are made for that), then an even slope to the lip, then the fall
    u=np.clip((r-.95)/(d-.95),0,1); inner=hl*u**1.2
    over=np.maximum(r-d,0); front=1-sm((np.abs(az)-np.radians(75))/np.radians(35)); fall=(over*.25+over**2*.45); fall=np.where(over>1.2,1.2*.25+1.2**2*.45+(over-1.2)*1.33,fall)
    return inner-fall*front+(1-front)*over*.45
def hit(px,py):
    a,s=ray(px,py); r=np.linspace(.4,14,6000); h=EYE+r*s-base(r*np.sin(a),r*np.cos(a)); i=int(np.argmax(h<0)) if (h<0).any() else len(r)-1; return r[i]*np.sin(a),r[i]*np.cos(a),r[i]
if __name__=='__main__':
    for n,p in dict(A=(560,1400),B=(255,1025),C1=(800,935),C2=(730,1065),D=(1030,888),G=(2190,925),H=(2440,800),I=(2290,600),J=(2415,1095)).items(): x,y,r=hit(*p); print(n,round(x,2),round(y,2),'r',round(r,2),'m per 100px',round(100/F*np.hypot(r,EYE),3))
    for a in range(-180,181,30): print(a,lip(np.radians(a)),[round(float(base(r*np.sin(np.radians(a)),r*np.cos(np.radians(a)))),2) for r in(1,2,4,6,8,12)])
