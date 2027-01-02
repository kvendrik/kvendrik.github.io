from shot import *;from phone import PH
for v in range(3):
    a=dry(v);k=kweight(a);h=filt(a,hp(2000,2));b=filt(a,PH);P=lambda a,n=1:' '.join(f'{20*np.log10(np.abs(a[int(i*48):int((i+w)*48)]).max()+1e-9):.0f}' for i,w in [(0,2),(4,4),(8,1),(9,1),(10,1),(11,2),(13,3),(16,4),(20,5),(25,10),(35,10),(45,10),(55,10),(65,15),(80,20),(100,30),(130,40)])
    print(v,'all',P(a),'\n  >2k',P(h),'\n  phone',P(b),'| peak in game',round(20*np.log10(np.abs(a).max())-14.2-k,1),'phone loud',round(kweight(b)-14.2-k,1))
