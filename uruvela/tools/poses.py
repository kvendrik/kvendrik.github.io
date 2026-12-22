"""Solve hand poses on the packed arm: pads that really meet, joints inside their limits. Writes src/actors/poses.json.
usage: poses.py WORKDIR OUT.json [preview.png]"""
import sys, json, numpy as np, cv2
from scipy.spatial.transform import Rotation as Ro; from scipy.optimize import least_squares
D, OUT = sys.argv[1:3]; z = np.load(D+'/rest.npz', allow_pickle=True); V, T, N, w4, o4, R, par = z['V'], z['T'], z['n'], z['w4'], z['o4'], z['Rj'], z['par']; names = [str(x) for x in z['names']]; ix = names.index
L = np.array([np.linalg.inv(R[p])@R[i] if p >= 0 else R[i] for i, p in enumerate(par)]); IB = np.linalg.inv(R); HAND = ix('Hand.R')
KN = {k: [ix(f'Finger_{k}.{i}.R') for i in ((2, 3, 4) if k < 5 else (1, 2, 3))] for k in (1, 2, 3, 4, 5)}
def fk(rot):
    W = R.copy()
    for i in range(HAND+1, len(par)):
        if names[i].startswith('Twist'): continue
        W[i] = W[par[i]]@L[i]
        if i in rot: W[i][:3, :3] = W[i][:3, :3]@rot[i]
    return W
def rots(x):        # per finger 1..4: spread, flex, pip, dip ; thumb: cmc rotvec, mcp flex, mcp spread, ip flex   (radians, + = curl)
    r = {}
    for a, k in enumerate((1, 2, 3, 4)):
        s, f, p, d = x[a*4:a*4+4]; j = KN[k]; r[j[0]] = Ro.from_euler('xz', [s, -f]).as_matrix(); r[j[1]] = Ro.from_euler('z', -p).as_matrix(); r[j[2]] = Ro.from_euler('z', -d).as_matrix()
    c = x[16:]; j = KN[5]; r[j[0]] = Ro.from_rotvec(c[:3]).as_matrix(); r[j[1]] = Ro.from_euler('xz', [c[4], -c[3]]).as_matrix(); r[j[2]] = Ro.from_euler('z', -c[5]).as_matrix(); return r
def skin(W):
    M = np.einsum('nij,njk->nik', W, IB)[o4]; M = (M*w4[..., None, None]).sum(1); v = np.einsum('nij,nj->ni', M[:, :3, :3], V)+M[:, :3, 3]; n = np.einsum('nij,nj->ni', M[:, :3, :3], N); return v, n/np.linalg.norm(n, axis=1, keepdims=True)
# pads: on the last joint, palm side, a little short of the tip
PAD = {}
for k, js in KN.items():
    j = js[-1]; q = (V-R[j][:3, 3])@R[j][:3, :3]; m = (o4[:, 0] == j) & (w4[:, 0] > .8); L_ = q[m, 1].max(); s = m & (np.abs(q[:, 1]-L_*.62) < .003) & (np.abs(q[:, 2]) < .003) & ((N@R[j][:3, 0]) > .5); PAD[k] = (q[s].mean(0), (N[s]@R[j][:3, :3]).mean(0), L_); print('pad', k, np.round(PAD[k][0]*1000, 1), 'len', round(L_*1000, 1))
def pad(W, k): j = KN[k][-1]; n = W[j][:3, :3]@PAD[k][1]; return W[j][:3, :3]@PAD[k][0]+W[j][:3, 3], n/np.linalg.norm(n)
Hx, Hy, Hz = R[HAND][:3, 0], R[HAND][:3, 1], R[HAND][:3, 2]           # palm side, toward the fingers, away from the thumb
def solve(target, prior, w=.25, extra=None):
    prior = np.array(prior, float); wt = np.full(22, w); wt[[0, 4, 8, 12]] *= 1.6; wt[16:22] *= .45
    lo = np.tile([-.35, -.7, -.25, -.25], 4).tolist()+[-1.2]*3+[-.5, -.4, -.5]; hi = np.tile([.35, 1.5, 1.75, 1.15], 4).tolist()+[1.2]*3+[1.0, .4, 1.1]
    if extra: [hi.__setitem__(i, v) for i, v in extra.items()]
    s = least_squares(lambda x: np.concatenate([target(fk(rots(x))), (x-prior)*wt]), np.clip(prior, np.array(lo)+.01, np.array(hi)-.01), bounds=(lo, hi), max_nfev=200); return s.x
def pinch(gap, others=(), wn=.16):
    def f(W):
        a, na = pad(W, 5); b, nb = pad(W, 4); d = b-a; o = [(d-na*gap*.5+nb*gap*.5)*400, (na+nb)*wn]
        for k in others: c, nc = pad(W, k); o.append([((c-b)@Hz-.013)*150, ((c-a)@na-gap)*250])
        return np.concatenate([np.ravel(q) for q in o])
    return f
P = {}
#                 little                  ring                   middle                 index                 thumb
P['loose'] = np.array([.10, .10, .22, .10,   .03, .08, .22, .10,   -.02, .02, .18, .08,   -.08, -.06, .14, .05,   0, 0, 0, 0, 0, 0.])
LIM = {13: 1.1, 14: 1.12, 15: .52}
P['pinch'] = solve(pinch(.0016), [.14, .22, .42, .20,   .07, .34, .52, .24,   0, .50, .62, .28,   -.03, .80, .90, .34,   0, 0, 0, .2, 0, .3], extra=LIM)
P['grip'] = solve(pinch(.013), [.08, .80, 1.05, .50,   .04, .82, 1.02, .48,   0, .82, .95, .42,   -.02, .74, .80, .30,   0, 0, 0, .2, 0, .3], extra=LIM)
P['flat'] = np.array([.02, .02, .06, .02,   0, .0, .05, .02,   -.02, -.02, .04, .02,   -.04, -.04, .03, .02,   .10, 0, .12, -.05, 0, -.05])
P['drape'] = np.array([.06, .22, .30, .15,   .02, .18, .28, .14,   -.02, .14, .26, .12,   -.06, .10, .24, .10,   0, 0, 0, .05, 0, .05])
P['cup'] = np.array([.05, .42, .45, .22,   .02, .38, .42, .20,   -.01, .33, .38, .18,   -.05, .28, .34, .15,   0, 0, 0, .1, 0, .1])
P['fist'] = np.array([.03, 1.0, 1.3, .7,   .0, 1.0, 1.35, .7,   0, .98, 1.35, .7,   .0, .92, 1.3, .65,   0, 0, 0, .3, 0, .4])
out = {}; J = [n for n in names if n.startswith('Finger')]
for n, x in P.items():
    r = rots(x); W = fk(r); a, na = pad(W, 5); b, nb = pad(W, 4); H = np.linalg.inv(R[HAND]); c = (H@np.r_[(a+b)/2, 1])[:3]; ax = H[:3, :3]@((nb-na)/np.linalg.norm(nb-na)); print(n, 'gap mm', round(np.linalg.norm(a-b)*1000, 1), 'opposed', round(float(-(na@nb)), 2), 'contact', np.round(c*1000), 'axis', np.round(ax, 2), np.round(x, 2).tolist() if n in ('pinch', 'grip') else '')
    out[n] = dict(q=[np.round(Ro.from_matrix(r[i]).as_quat() if i in r else [0, 0, 0, 1], 4).tolist() for i in range(HAND+1, len(names)-3)], c=np.round(c, 5).tolist(), a=np.round(ax, 4).tolist())
json.dump(out, open(OUT, 'w'), separators=(',', ':'))
if len(sys.argv) > 3:
    Rh = R[HAND][:3, :3]; rows = []
    for n, x in P.items():
        v, m = skin(fk(rots(x))); v = v@Rh; m = m@Rh; cells = []
        for view in ('back', 'palm', 'thumb'):          # columns: screen x, y, depth toward the viewer
            A = dict(back=np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]]), palm=np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]]), thumb=np.array([[-1, 0, 0], [0, 1, 0], [0, 0, -1]]))[view]; p = v@A.T; q = m@A.T; S = 300; s = 1350; im = np.full((S, S), 40, np.uint8); xy = np.stack([p[:, 0]*s+S/2, S-60-p[:, 1]*s], -1); o = np.argsort(p[T].mean(1)[:, 2])
            for t in T[o]:
                if q[t].mean(0)[2] <= 0 or xy[t][:, 1].min() > S+20: continue
                l = np.clip(q[t].mean(0)@[-.45, .5, .74]*.8+.2, 0, 1)*255; cv2.fillConvexPoly(im, np.round(xy[t]*8).astype(np.int32), int(l), cv2.LINE_AA, 3)
            cells.append(im)
        cv2.putText(cells[0], n, (6, 16), 0, .5, 255, 1); rows.append(np.vstack(cells))
    cv2.imwrite(sys.argv[3], np.hstack(rows))
