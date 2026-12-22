"""Hand poses: joint angles measured from a straight finger, thumb and forefinger solved so their pads really meet.
usage: poses.py WORKDIR OUT.json [preview.glb]   (after hand.py)"""

import sys, json, numpy as np
from scipy.spatial.transform import Rotation as Ro
from scipy.optimize import least_squares

D, OUT = sys.argv[1:3]
z = np.load(D + '/rest.npz', allow_pickle=True)
V, T, N, w4, o4, R, par, NB = [z[k] for k in ('V', 'T', 'n', 'w4', 'o4', 'Rj', 'par', 'NB')]
names = [str(x) for x in z['names']]
ix = names.index
NB = int(NB)
L = np.array([np.linalg.inv(R[p]) @ R[i] if p >= 0 else R[i] for i, p in enumerate(par)])
IB = np.linalg.inv(R)
HAND = ix('Hand')
FIN = [f'F{k}{i}' for k in (1, 2, 3, 4) for i in (1, 2, 3, 4)] + ['F51', 'F52', 'F53']
HALF = [(i, *map(ix, n.split('|'))) for i, n in enumerate(names) if '|' in n]
rad = np.radians


def fk(q):  # q: bone index -> rotation in the bone's own frame
    W = R.copy()
    for n in FIN:
        i = ix(n)
        W[i] = W[par[i]] @ L[i]
        if i in q:
            W[i][:3, :3] = W[i][:3, :3] @ q[i]
    for h, a, b in HALF:
        A, B = W[a][:3, :3] @ R[a][:3, :3].T @ R[b][:3, :3], W[b][:3, :3]
        W[h][:3, :3] = A @ Ro.from_rotvec(Ro.from_matrix(A.T @ B).as_rotvec() / 2).as_matrix()
        W[h][:3, 3] = W[b][:3, 3]
    return W


def skin(W, sel=slice(None)):
    M = (np.einsum('nij,njk->nik', W, IB)[o4[sel]] * w4[sel][..., None, None]).sum(1)
    v = np.einsum('nij,nj->ni', M[:, :3, :3], V[sel]) + M[:, :3, 3]
    n = np.einsum('nij,nj->ni', M[:, :3, :3], N[sel])
    return v, n / np.linalg.norm(n, axis=1, keepdims=True)


# the scanned pose itself, as angles
flexof = lambda a, b: np.degrees(np.arctan2(*(R[a][:3, :3].T @ R[b][:3, 1])[:2]))
REST = {}
for k in (1, 2, 3, 4):
    u = R[HAND][:3, :3].T @ R[ix(f'F{k}2')][:3, 1]
    REST[k] = [np.degrees(np.arcsin(u[2])), np.degrees(np.arctan2(u[0], u[1])), flexof(ix(f'F{k}2'), ix(f'F{k}3')), flexof(ix(f'F{k}3'), ix(f'F{k}4'))]
REST[5] = [flexof(ix('F51'), ix('F52')), flexof(ix('F52'), ix('F53'))]
print('scanned at', {k: np.round(v, 1).tolist() for k, v in REST.items()})


def rots(x):
    """degrees. fingers 1..4 (little..index): spread away from the thumb, bend at the knuckle, middle joint, end joint;
    then the thumb: root (turn vector), knuckle bend, knuckle side, end joint; then how far the palm is hollowed"""
    q = {}
    for a, k in enumerate((1, 2, 3, 4)):
        s, f, p, d = np.array(x[a * 4 : a * 4 + 4]) - REST[k]
        q[ix(f'F{k}2')] = Ro.from_euler('XZ', [s, -f], degrees=True).as_matrix()
        q[ix(f'F{k}3')] = Ro.from_euler('Z', -p, degrees=True).as_matrix()
        q[ix(f'F{k}4')] = Ro.from_euler('Z', -d, degrees=True).as_matrix()
    c = x[16:]
    q[ix('F51')] = Ro.from_rotvec(rad(c[:3])).as_matrix()
    q[ix('F52')] = Ro.from_euler('XZ', [c[4], -(c[3] - REST[5][0])], degrees=True).as_matrix()
    q[ix('F53')] = Ro.from_euler('Z', -(c[5] - REST[5][1]), degrees=True).as_matrix()
    h = c[6]
    q[ix('F11')] = Ro.from_euler('ZY', [-h, -h * 0.5], degrees=True).as_matrix()
    q[ix('F21')] = Ro.from_euler('ZY', [-h * 0.5, -h * 0.25], degrees=True).as_matrix()
    return q


# pads: palm side of the end bones, a little short of the tip
PAD = {}
for k in (1, 2, 3, 4, 5):
    j = ix(f'F{k}4' if k < 5 else 'F53')
    q = (V - R[j][:3, 3]) @ R[j][:3, :3]
    m = (o4[:, 0] == j) & (w4[:, 0] > 0.8)
    l = q[m, 1].max()
    s = m & (np.abs(q[:, 1] - l * 0.60) < 0.0032) & (np.abs(q[:, 2]) < 0.0035) & ((N @ R[j][:3, 0]) > 0.5)
    PAD[k] = (q[s].mean(0), (N[s] @ R[j][:3, :3]).mean(0), l, j)


def pad(W, k):
    p, n, _, j = PAD[k]
    n = W[j][:3, :3] @ n
    return W[j][:3, :3] @ p + W[j][:3, 3], n / np.linalg.norm(n)


LO = [-20, -30, -4, -6] * 4 + [-65, -65, -70, 4, -12, 5, 0]
HI = [22, 88, 108, 72] * 4 + [45, 30, 30, 48, 12, 62, 22]


EASE = np.array([0.06, 0.012, 0.012, 0.030] * 4 + [0.018, 0.018, 0.018, 0.016, 0.05, 0.016, 0.02])  # how much each joint minds leaving its natural place


def solve(target, prior, free=(12, 13, 14, 15, 16, 17, 18, 19, 20, 21)):
    prior = np.array(prior, float)
    lo, hi = np.array(LO, float), np.array(HI, float)
    f = np.array(free)
    wt = EASE[f]

    def x_of(y):
        x = prior.copy()
        x[f] = y
        return x

    s = least_squares(
        lambda y: np.concatenate([target(fk(rots(x_of(y))), x_of(y)), (y - prior[f]) * wt]),
        np.clip(prior[f], lo[f] + 0.1, hi[f] - 0.1), bounds=(lo[f], hi[f]), x_scale=20, max_nfev=120,
    )
    return x_of(s.x)


def pinch(gap, face=0.8):
    """thumb and forefinger pads gap metres apart, facing each other"""

    def f(W, x):
        a, na = pad(W, 5)
        b, nb = pad(W, 4)
        d = b - a
        return np.concatenate([(d - na * gap * 0.5 + nb * gap * 0.5) * 600, (na + nb) * face])

    return f


# ---------------------------------------------------------------- the poses. little, ring, middle, index, thumb, hollow of the palm
P = {}
P['loose'] = [7, 26, 30, 14, 3, 22, 28, 13, 0, 17, 25, 12, -4, 12, 20, 10, -6, -10, -14, 10, 0, 14, 5]
P['pinch'] = solve(pinch(0.0006), [9, 27, 40, 18, 4, 37, 47, 22, 0, 45, 52, 24, -2, 52, 50, 20, -16, -20, -30, 14, 0, 20, 6])
P['grip'] = solve(pinch(0.0125), [5, 62, 74, 36, 2, 60, 72, 35, 0, 56, 68, 32, -2, 48, 55, 24, -16, -20, -26, 14, 0, 22, 10])
P['flat'] = [10, -10, 12, 6, 4, -13, 12, 6, 0, -14, 13, 6, -5, -13, 11, 5, 3, 2, 3, 6, 0, 6, 0]  # laid on the ground, wrist raised
P['drape'] = [7, 16, 22, 11, 3, 14, 21, 11, 0, 11, 20, 10, -4, 8, 17, 9, -4, -8, -10, 8, 0, 10, 3]
# in the lap the right hand rests in the left and the thumbs meet above them (both hands solved together)
P['cup'] = [6, 24.4, 13.5, 7.4, 3, 22.1, 11.2, 6.1, 0, 19.8, 8.8, 4.9, -3, 17.4, 6.5, 3.6, 3, -50, -43.8, 0, 5.1, -4, 2.8]
P['under'] = [6, 8.2, 19.8, 10.9, 3, 7.2, 18.7, 10.3, 0, 6.2, 17.7, 9.8, -3, 5.2, 16.7, 9.2, -17.9, 12, -32.4, 2.1, 2.1, -4, 2.8]
out = {}
for n, x in P.items():
    q = rots(x)
    W = fk(q)
    a, na = pad(W, 5)
    b, nb = pad(W, 4)
    H = np.linalg.inv(R[HAND])
    c = (H @ np.r_[(a + b) / 2, 1])[:3]
    ax = H[:3, :3] @ ((nb - na) / np.linalg.norm(nb - na))
    hx = lambda v: np.round(v @ R[HAND][:3, :3], 2)
    print('       thumb points', hx(W[ix('F53')][:3, 1]), 'its pad faces', hx(na), ' index points', hx(W[ix('F44')][:3, 1]), 'its pad', hx(nb)) if n in ('pinch', 'grip') else 0
    print('%-6s pads %5.1f mm apart, facing %5.2f  contact' % (n, np.linalg.norm(a - b) * 1000, -(na @ nb)), np.round(c * 1000).astype(int), 'axis', np.round(ax, 2), 'index', np.round(x[12:16]).astype(int), 'thumb', np.round(x[16:22]).astype(int))
    out[n] = dict(
        q=[np.round(Ro.from_matrix(q[ix(i)]).as_quat() if ix(i) in q else [0, 0, 0, 1], 4).tolist() for i in FIN],
        c=np.round(c, 5).tolist(),
        a=np.round(ax, 4).tolist(),
    )
json.dump(out, open(OUT, 'w'), separators=(',', ':'))
if len(sys.argv) > 3:
    import trimesh

    show = sys.argv[4].split(',') if len(sys.argv) > 4 else list(P)
    if len(show) == 1:
        show = show * 4
    turn_ = [Ro.from_euler('y', a, degrees=True).as_matrix() for a in ((0, 90, 180, 50) if len(set(show)) == 1 else [0] * len(show))]
    Rh = R[HAND][:3, :3]
    m = (V @ Rh)[:, 1] > -0.09
    keep = T[m[T].all(1)]
    u, inv = np.unique(keep, return_inverse=True)
    S = trimesh.Scene()
    M = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float) @ Rh.T  # back of the hand toward the viewer
    for i, n in enumerate(show):
        v, k = skin(fk(rots(P[n])), u)
        S.add_geometry(trimesh.Trimesh(v @ M.T @ turn_[i].T + [i * 0.19, 0, 0], inv.reshape(-1, 3), vertex_normals=k @ M.T @ turn_[i].T, process=False), node_name=f'{n}{i}')
    S.export(sys.argv[3])
