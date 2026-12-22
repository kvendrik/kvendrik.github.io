"""Read the hand scan: centre it, weld it, and keep a height map seen from the back of the hand (5 px per mm) for hand_fit.py.
usage: hand_scan.py HAND.glb WORKDIR"""

import sys, numpy as np, trimesh, cv2

SRC, D = sys.argv[1:3]
S = 5
m = trimesh.load(SRC, force='mesh', process=False)
v = np.asarray(m.vertices)
v = v - (v.min(0) + v.max(0)) / 2
m = trimesh.Trimesh(v, np.asarray(m.faces), process=False)
m.merge_vertices()
V, n = np.asarray(m.vertices), m.vertex_normals
np.savez(
    D + '/scan.npz',
    v=np.asarray(V, np.float32),
    f=np.asarray(m.faces, np.int32),
    n=np.asarray(n, np.float32),
)
W = int((v[:, 0].max() - v[:, 0].min()) * S) + 40
H = int((v[:, 1].max() - v[:, 1].min()) * S) + 40
x = ((V[:, 0] - V[:, 0].min()) * S + 20).astype(int)
y = ((V[:, 1].max() - V[:, 1]) * S + 20).astype(int)
o = np.argsort(V[:, 2])
z = np.full((H, W), np.nan, np.float32)
z[y[o], x[o]] = V[o, 2]
np.savez(D + '/z.npz', z=z, ox=V[:, 0].min(), oy=V[:, 1].max(), S=S)
a = np.zeros((H, W), np.float32)
a[y[o], x[o]] = np.clip((n @ np.array([0.5, 0.45, 0.74]))[o] * 0.8 + 0.15, 0, 1)
cv2.imwrite(
    D + '/scan.png',
    cv2.cvtColor((cv2.dilate(a, np.ones((3, 3))) * 255).astype(np.uint8), cv2.COLOR_GRAY2BGR),
)
print('scan', V.shape, z.shape)
