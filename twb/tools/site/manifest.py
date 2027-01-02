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
m('canvas','Canvas roll',T,(20,42),[('rollOpen','Roll open')],('cartridge',)); m('cartridge','Cartridge',T,(40,14),(),('rifle','canvas')); m('field-glasses','Field glasses',T,(150,22)); m('radio','Radio',T,(20,14)); m('cigarette','Cigarette',T,(35,18),(),('lighter','tin','stub')); m('stub','Cigarette stub',T,(35,20),(),('cigarette','tin')); m('tin','Cigarette tin',T,(25,28),(),('stub',)); m('lighter','Lighter',T,(25,14),(),('cigarette',),'Shape after Poly Haven’s “Vintage Lighter”, CC0')
L={'limp':'Limp','limpIdle':'Stand','limpStop':'Stop','limpRun':'Flee','unmask':'Take off the mask','limpWave':'Wave','lighter':'Play with the lighter','smoke':'Smoke','walkCarbine':'Patrol','idleCarbine':'Stand guard','runCarbine':'Run','standShoot':'Shoot standing','kneelShoot':'Shoot kneeling','runLow':'Run low','coverShoot':'Shoot from cover','point':'Point','idleA':'Stand','idleB':'Stand','idleC':'Stand','walkA':'Walk','walkB':'Walk','walkC':'Walk','walkPockets':'Walk, hands in pockets','warmHands':'Warm his hands','talkA':'Talk','talkB':'Talk','listenA':'Listen','listenB':'Listen','lookAround':'Look around','glasses':'Use field glasses','stampFeet':'Stamp his feet','shout':'Shout','handsUp':'Hands up','wave':'Wave','stepBackWarm':'Step back from the fire'}
MEN=GL+' · Movement: 100STYLE, CMU, Rocketbox'; X=lambda *c:[(k,L[k]) for k in c]
m('garrow','Garrow, masked',S,(28,8),X('limp','limpIdle','limpStop','limpRun','unmask','limpWave'),('garrow-face',),MEN); m('garrow-face','Garrow, face shown',S,(28,8),X('lighter','smoke','limpIdle','limp'),('garrow',),MEN)
for i,l,c in (('guard-hood','Guard with carbine',('walkCarbine','idleCarbine','runCarbine','standShoot','kneelShoot','runLow','coverShoot','point')),('guard-hat','Guard in a fur hat',('idleA','walkA','warmHands','talkA')),('guard-pack','Guard with a pack',('walkB','idleB','lookAround','glasses')),('guard-scarf','Guard with a scarf',('idleC','stampFeet','listenA','walkC')),('guard-hood-b','Guard in a hood 2',('walkPockets','idleA','shout')),('guard-hood-c','Guard in a hood 3',('talkB','walkA','handsUp')),('guard-hood-d','Guard in a hood 4',('listenB','walkB','lookAround')),('guard-hood-e','Guard in a hood 5',('idleB','walkC','wave')),('guard-hood-f','Guard in a hood 6',('idleC','walkPockets','stepBackWarm'))): m(i,l,S,(28,8),X(*c),('garrow',),MEN)
m('carbine','Carbine',S,(70,12),(),('guard-hood',)); m('guard-field-glasses','Guard’s field glasses',S,(150,20),(),('guard-pack',)); m('pot','Cooking pot',S,(25,22)); m('drum','Oil drum',S,(25,14))
RB='Figure: Microsoft Rocketbox, MIT · Movement: 100STYLE, Rocketbox'
m('window-family','Mother and boy at the window',F,(0,6),(),('next-cable-car',),'Figures: Microsoft Rocketbox, MIT')
for i in range(1,9): m('passenger-%d'%i,'Passenger %d'%i,F,(25,8),X(*(('walkB','idleB','handsUp','wave') if i%2 else ('walkA','idleA','handsUp','wave'))),('next-cable-car',),RB)
m('luggage','Luggage',F,(25,24))
m('next-cable-car','Next cable car',P,(20,8),(),('window-family','wrecked-cable-car')); m('wrecked-cable-car','Shot-up cable car',P,(20,18),(),('next-cable-car',)); m('ski-sign','Ski sign',P,(15,6)); m('snow-truck','Snow truck',P,(35,14)); m('sandbags','Sandbag wall',P,(20,24))
m('station','Station, painted from the ledge',P,(8,16),(),('ledge',),'Painted from where you lie, so it smears from the side and behind'); m('ledge','Snow where you sit',P,(25,35),(),('station',),'Rocks from Poly Haven scans, CC0')
info = dict(
    genre='First-person shooter',
    updated='2027-01-02',
    description='From a snowy ledge, watch the cable car station for a man with a limp.',
    cover=B+'og.jpg',
    devices='Computer with a mouse',
    desktopOnly=True,
)
json.dump(dict(id='twb',label='They Waved Back',game='/twb/',info=info,credits=B+'credits.txt',initial='model:rifle',assets=A),open('tools/site/site/twb.json','w'),indent=2,ensure_ascii=False); print(len(A),'models')
