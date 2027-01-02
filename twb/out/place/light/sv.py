import json,math
L=json.load(open('survey.json'));last=None
for l in L:
    t,x,y,z,f=l[:5];e=l[5:];dx,dy,dz=-e[8],-e[9],-e[10]
    yaw=math.degrees(math.atan2(dx,-dz));pit=math.degrees(math.asin(dy));r=math.degrees(math.atan2(e[1],e[5]))
    k=(round(x*5),round(y*5),round(z*5),round(yaw/10),round(pit/10),round(f/5),round(r/10))
    if k!=last: print(t,'eye',round(x,2),round(y,2),round(z,2),'yaw',round(yaw),'pitch',round(pit),'fov',round(f,1),'roll',round(r))
    last=k
