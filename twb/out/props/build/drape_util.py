from lib import *
from cloth import SUP,MAG,ROUNDS
def flat(x,y,s=26):
    """1 where something is sewn on or lies on the canvas: there it stays flat"""
    b=lambda cx,cy,hx,hy:sm(hx+s,hx,np.abs(x-cx))*sm(hy+s,hy,np.abs(y-cy)); R=ROUNDS; top=lambda P:P['y0']+P['e']+P.get('ml',P['len' if 'len' in P else 'ml'])
    return np.clip(b(SUP['x'],SUP['y0']+SUP['l']/2,SUP['w']/2+8,SUP['l']/2+8)+b(MAG['x'],MAG['y0']+MAG['l']/2,MAG['w']/2+8,MAG['l']/2+8)+b(R['x0']+2*R['dx'],R['y']+12,2*R["dx"]+12,34)+.8*b(SUP['x'],(SUP['y0']+top(SUP))/2+30,18,60)+.8*b(MAG['x'],0,44,30),0,1)
