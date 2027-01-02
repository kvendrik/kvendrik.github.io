# the list of models for the Studio page -> site/they-waved-back.json and credits.txt
import json
B='/twb/'; A=[]
def m(id,label,group,view=(25,12),actions=(),related=(),credit='Made for They Waved Back'):
    a=dict(id='model:'+id,kind='model',label=label,group=group,src=B+'models/'+id+'.glb',thumb=B+'models/'+id+'.webp',view=list(view),credit=credit)
    if actions: a['actions']=[dict(clip=c,label=l) for c,l in actions]
    if related: a['related']=['model:'+r for r in related]
    A.append(a)
U='First person'; T='On the canvas'; S='Men at the station'; F='Families in the cable car'; P='The place'
GL='Glove shape after “Military gloves” by Karnaval, CC BY 4.0'
m('hands','Gloves and sleeves',U,(180,25),[('open','Open hand'),('fist','Fist'),('rifleGrip','Hold the rifle grip'),('foreGrip','Hold the fore-end'),('boltKnob','Work the bolt'),('roundPinch','Pinch a round'),('screwGrip','Screw on the suppressor'),('wipe','Wipe the lens'),('cigHold','Hold the cigarette'),('cigPinch','Pinch the cigarette'),('lighterCup','Cup the lighter'),('tinHold','Hold the tin')],('rifle','legs','cigarette'),GL)
m('legs','Trousers and boots',U,(180,38),[('breathe','Breathe')],('hands',),'Boots after “Old Lowa Gore-Tex Boot” by inciprocal.com, CC BY 4.0')
m('rifle','Sniper rifle',U,(78,10),[('boltCycle','Cycle the bolt'),('stockFold','Unfold the stock'),('bipodOpen','Open the bipod'),('capsOpen','Open the lens caps'),('footSnow','Feet into the snow')],('cartridge','hands'))
m('canvas','Canvas roll',T,(20,42),[('rollOpen','Roll open')],('cartridge',)); m('cartridge','Cartridge',T,(40,14),(),('rifle','canvas')); m('field-glasses','Field glasses',T,(150,22)); m('radio','Radio',T,(20,14)); m('cigarette','Cigarette',T,(35,18),(),('tin','stub')); m('stub','Cigarette stub',T,(35,20),(),('cigarette','tin')); m('tin','Cigarette tin',T,(25,28),(),('stub',))
L={'limp':'Limp','limpIdle':'Stand','limpStop':'Stop','limpRun':'Flee','unmask':'Take off the mask','limpWave':'Wave','lighter':'Play with the lighter','smoke':'Smoke','walkCarbine':'Patrol','idleCarbine':'Stand guard','runCarbine':'Run','standShoot':'Shoot standing','kneelShoot':'Shoot kneeling','runLow':'Run low','coverShoot':'Shoot from cover','point':'Point','idleA':'Stand','idleB':'Stand','idleC':'Stand','walkA':'Walk','walkB':'Walk','walkC':'Walk','walkPockets':'Walk, hands in pockets','warmHands':'Warm his hands','talkA':'Talk','talkB':'Talk','listenA':'Listen','listenB':'Listen','lookAround':'Look around','glasses':'Use field glasses','stampFeet':'Stamp his feet','shout':'Shout','handsUp':'Hands up','wave':'Wave','stepBackWarm':'Step back from the fire'}
MEN=GL+' · Movement: 100STYLE, CMU, Rocketbox'
# label per movement: the same words as in view/moves.html
import re; L=dict(re.findall(r"(\w+):'([^']*)'",re.search(r"const MOVES=\{(.*?)\};",open('view/moves.html').read()).group(1)))
L.update(dict(walkA='Walk, calm')); DOES={k:re.findall(r"'(\w+)'",v) for k,v in re.findall(r"(\w+):\[((?:'\w+',?)+)\]",re.search(r"const DOES=\{(.*?)\};",open('view/moves.html').read()).group(1))}
def man(id,kind,label,move,*rel):
    m(id,label,S,(28,8),[(c,L[c]) for c in DOES[kind]],rel,MEN); A[-1]['frame']=B+'moves.html?man=%s&move=%s'%(kind,move)
X=lambda *c:[(k,L[k]) for k in c]
man('garrow','garrow','Garrow','limp','guard-field-glasses'); A[-1]['related']=['model:garrow-lighter','model:garrow-cigarette']
man('guard-roof','guardHood','Guard on the roof','glasses','guard-field-glasses','carbine')
man('guard-stove','guardHoodC','Guard at the stove','warmHands','drum','carbine')
man('guard-pot','guardHoodD','Guard with the pot','carryPot','pot','carbine')
man('guard-patrol','guardHoodB','Guard on patrol','walkCarbine','carbine')
man('guard-pack','guardPack','Guard with a pack','walkB','carbine')
man('guard-slips','guardHoodE','Guard who slips','slipHobble','carbine')
man('guard-pockets','guardHoodF','Guard, hands in pockets','walkPockets','carbine')
m('carbine','Carbine',S,(70,12),(),('guard-patrol',)); m('guard-field-glasses','Guard’s field glasses',S,(150,20),(),('guard-roof',)); m('pot','Cooking pot',S,(25,22)); m('drum','Oil drum',S,(25,14)); m('garrow-lighter','Garrow’s lighter',S,(25,14),(),('garrow',),'Shape after Poly Haven’s “Vintage Lighter”, CC0'); m('garrow-cigarette','Garrow’s cigarette',S,(35,18),(),('garrow',))
RB='Figure: Microsoft Rocketbox, MIT · Movement: 100STYLE, Rocketbox'
m('window-family','Mother and boy at the window (only what shows in it)',F,(0,6),(),('next-cable-car',),'Figures: Microsoft Rocketbox, MIT')
for i in range(1,9): m('passenger-%d'%i,'Passenger %d'%i,F,(25,8),X(('walkA','walkB','walkC')[i%3],'idleC' if i%2 else 'idleA','lookAround','listenA' if i%2 else 'talkB'),('next-cable-car',),RB)
m('luggage','Luggage',F,(25,24))
m('next-cable-car','Next cable car',P,(20,8),(),('window-family','wrecked-cable-car')); m('wrecked-cable-car','Shot-up cable car',P,(20,18),(),('next-cable-car',)); m('ski-sign','Ski sign',P,(15,6)); m('snow-truck','Snow truck',P,(35,14)); m('sandbags','Sandbag wall',P,(20,24))
m('station','Station, painted from the ledge',P,(8,16),(),('ledge',),'Painted from where you lie, so it smears from the side and behind'); m('ledge','Snow where you sit',P,(25,35),(),('station',),'Rocks from Poly Haven scans, CC0')
import os
for f in ('moments','sounds'):
    if os.path.exists('tools/site/parts/%s.json'%f): A+=json.load(open('tools/site/parts/%s.json'%f))
RENAMED={'model:lighter':'model:garrow-lighter'}; ids={a['id'] for a in A}
for a in A:
    r=[RENAMED.get(x,x) for x in a.get('related',[])]; bad=[x for x in r if x not in ids]; a['related']=[x for x in r if x in ids]
    if bad: print('unknown reference in',a['id'],bad)
MO={m['id']:m for m in json.load(open('tools/site/moments/moments.json'))}
for a in A: # the parts he plays himself: the recording on a phone offers it too
  k=a['id'].replace('clip:','');
  if k in MO and MO[k].get('kind')=='play' and k!='the-end':a['control']='Try it yourself'
for a in A: # a moment that was filmed: the film for phones, its picture for the list
    n=a['id'][5:]
    if a['kind']=='clip' and os.path.exists('tools/site/site/clips/%s.mp4'%n): a.update(film=B+'clips/%s.mp4'%n,thumb=B+'clips/%s.webp'%n)
info = dict(
    genre='First-person shooter',
    updated='2027-01-02', # the day of the last release of the game
    description='From a snowy ledge, watch the cable car station for a man with a limp.',
    cover=B+'og.jpg',
    devices='Computer with a mouse',
    desktopOnly=True,
)
json.dump(dict(id='twb',label='They Waved Back',game='/twb/',info=info,credits=B+'credits.txt',initial='model:rifle',assets=A),open('tools/site/site/twb.json','w'),indent=2,ensure_ascii=False); print(len(A),'pieces',len([a for a in A if a['kind']=='model']),'models')
