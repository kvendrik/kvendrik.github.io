"""Joint rules and solved hand poses -> assets/opening/rig.json. Run with the Blender Python (numpy)."""
import sys,json,os;O=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,O+'/out/hands/build')
import rig,numpy as np
P=json.load(open(O+'/out/hands/work/poses.json'))
json.dump(dict(bones=rig.BN,parent=rig.PAR,help=rig.HELP,push=rig.PUSH,rest=rig.RF,len=dict(zip(rig.BN,rig.LEN)),wrist=rig.WR.tolist(),up=rig.UP,fore=rig.FORE,poses={k:dict(pose=v['pose'],ref=v['ref'],sides=v['sides']) for k,v in P.items()}),open(O+'/assets/opening/rig.json','w'),default=float)
