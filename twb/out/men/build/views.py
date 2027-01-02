"""the pictures as views, with what hangs in front of the cloth cut away"""
from chart import *
def edges(v,y,side,y0=None):
    """outline of the figure in row y (pixels of the target sheet, X or Z)"""
    pass
def load(names):
    D=dict(tf=('t_front','front',265,['t_front_0','t_front_380','t_front_798']),tb=('t_back','back',264,['t_back_0','t_back_400','t_back_803']),tr=('t_side','right',125,['t_side_0','t_side_400','t_side_800']),
           gf=('g_front','front',208,['g_front_0','g_front_522'],True),gb=('g_back','back',198,['g_back_0','g_back_522'],True),gl=('g_side','left',194,['g_side_0','g_side_522'],True),
           gh=('g_head','front',0,['g_head'],True,(2.556,252,2.484,18-2.484*33.3)))
    return {k:View(*D[k]) for k in names}
def coatmask(v,ys=(260,1090),lo=.42):
    """bright cream cloth only: used to measure the studio light"""
    hsv=cv2.cvtColor((v.im*255).astype(np.uint8),cv2.COLOR_RGB2HSV);l=v.im@np.array([.3,.59,.11],np.float32);m=(l>lo)&(cv2.erode(v.a,np.ones((5,5)))>.9);m[:ys[0]]=0;m[ys[1]:]=0;return m
