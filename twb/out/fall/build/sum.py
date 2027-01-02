# one table from: SHOW=1 node --import ./hook.mjs dead.mjs 1 20 > x.txt ; python3 sum.py x.txt
import re,sys
R=[];O=[]
for l in open(sys.argv[1]):
    m=re.match(r'\s+(\d+) (\S+) (\S+) seed (\d+) (.+?) rise (\S+) at \S+ hand (\S+) lies (\S+) upright squat (\S+) highest limb (\S+) (\S+) knee (\S+)',l)
    if m: R.append((int(m[1]),int(m[4]),float(m[6]),float(m[7]),float(m[8]),float(m[9]),m[10],float(m[11]),float(m[12])))
    elif ' | rise after' in l:
        q=re.search(r'chest up again (\S+) (\S+)',l);O.append((int(l.split()[0]),float(q[2])))
P=[r for r in R if r[0]<16];K=[r for r in R if r[0]>=16]
for n,s in (('no pack',P),('pack',K),('kneel head',[r for r in R if r[0]==0]),('crouch head',[r for r in R if r[0]==1]),('garrow',[r for r in R if 10<=r[0]<=13])):
    if not s: continue
    L=sorted(r[4] for r in s);print(n,len(s),'| rise worst',max(r[2] for r in s),'| hand',max(r[3] for r in s),'| lies mid',L[len(L)//2],'<=1.5 s',sum(x<=1.5 for x in L),'later',sum(1.5<x<9 for x in L),'latest',max([x for x in L if x<9]),'never',sum(x>=9 for x in L),'| limbs up',sum(r[7]>24 for r in s),'| knee',max(r[8] for r in s))
print('chest up again, worst',max(x for k,x in O))
