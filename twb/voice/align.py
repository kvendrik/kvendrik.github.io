import wave,numpy as np,sys,json
BEATS=[["You always smoke one before you shoot.","Martin Garrow smokes one before he waves.","He's the man you're here for."],
["Two winters ago, the war cut this town off.","Garrow told the families his cable car was the safe way out."],
["When Garrow waves, the cable car starts.","So he waved.","Some of the families waved back."],
["Halfway down, he stopped it.","His men were waiting in the rocks.","They shot everyone."],
["You were in that car.","Thirty-four people.","In the hospital I asked you how many were still alive."],
["I knew that leg.","For eleven years we got families out of wars together.","He broke it saving my life."],
["You and I warned the town.","But Garrow told them enemy soldiers shot that car.","They believe him."],
["On Friday, in two days, he fills the next cable car with families.","Nobody else will stop him.","So I taught you to shoot."],
["Somewhere on that terrace is a man whose left leg doesn't bend.","That's him."]]
S=[(i,s) for i,b in enumerate(BEATS) for s in b]
def load(p):
    w=wave.open(p); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768; return a,w.getframerate()
def islands(a,sr):
    h=sr//100; n=len(a)//h; e=np.sqrt((a[:n*h].reshape(n,h)**2).mean(1)); th=max(e.max()*0.02,0.002); on=e>th; out=[];st=None;q=0
    for i,o in enumerate(on):
        if o:
            if st is None: st=i
            q=0
        elif st is not None:
            q+=1
            if q>=9: out.append((st,i-q+1)); st=None
    if st is not None: out.append((st,n))
    return [(s/100,e/100) for s,e in out if e-s>=5]
def align(p):
    a,sr=load(p); I=islands(a,sr); n,m=len(I),len(S); ch=np.array([len(s) for _,s in S],float); talk=sum(e-s for s,e in I); rate=talk/ch.sum()
    INF=1e9; D=np.full((n+1,m+1),INF); K=np.zeros((n+1,m+1),int); D[0,0]=0
    for j in range(1,m+1):
        for i in range(1,n+1):
            for k in range(j-1,i):
                if D[k,j-1]>=INF: continue
                L=sum(e-s for s,e in I[k:i]); ex=ch[j-1]*rate
                gap=(I[k][0]-I[k-1][1]) if k else 1; inner=max([I[x+1][0]-I[x][1] for x in range(k,i-1)] or [0])
                c=D[k,j-1]+((L-ex)/(0.25+0.25*ex))**2-1.2*min(gap,1.2)*(1.6 if S[j-1][0]!=S[j-2][0] else 1)+1.5*inner
                if c<D[i,j]: D[i,j]=c; K[i,j]=k
    seg=[];i=n
    for j in range(m,0,-1): k=K[i,j]; seg.append((round(I[k][0],2),round(I[i-1][1],2))); i=k
    return seg[::-1],I
if __name__=='__main__':
    for p in sys.argv[1:]:
        seg,I=align(p); print(p,len(I),'pieces'); prev=0
        for (b,s),(x,y) in zip(S,seg): print(b,f'{x:6.2f}-{y:6.2f} len {y-x:4.2f} gap {x-prev:4.2f} {len(s)/(y-x):4.1f} c/s',s); prev=y
        json.dump([[b,s,x,y] for (b,s),(x,y) in zip(S,seg)],open(p.replace('.wav','.json'),'w'))
