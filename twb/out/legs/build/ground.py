"""tmp/ground.json (from ground.mjs) -> data/ground.npy"""
import json,numpy as np
g=np.array(json.load(open('../tmp/ground.json')),np.float32); np.save('data/ground.npy',g); print(g.shape,g.min(),g.max())
