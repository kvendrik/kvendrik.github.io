"""The pippala leaf, drawn from its venation: midrib, looping secondaries and three orders of
reticulate veins. One vein graph drives every stage (fresh, yellow, dry, bare lace).
usage: leaf.py OUT_DIR
"""
import sys, os, numpy as np, cv2
from scipy.spatial import Voronoi
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter as G
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
W, H, SS = 1024, 1536, 2
X0, X1, Y0, Y1 = -.505, .505, -.065, 1.485
w, h = W*SS, H*SS
rng = np.random.default_rng(17)
half = np.array([(0, 0), (.055, -.030), (.13, -.050), (.25, -.040), (.375, .035), (.455, .15), (.478, .28), (.450, .42), (.378, .56), (.272, .69), (.168, .80), (.092, .89), (.049, .97), (.030, 1.06), (.019, 1.18), (.011, 1.32), (0, 1.47)])
t = np.r_[0, np.cumsum(np.hypot(*np.diff(half, axis=0).T))]; cs = CubicSpline(t, half)
R = cs(np.linspace(0, t[-1], 700)); s = np.linspace(0, 1, 700)
wav = .006*np.sin(s*41+.6)*np.sin(np.pi*s)**.5; Rr = R.copy(); Rr[:, 0] += wav; Lf = R.copy(); Lf[:, 0] = -(Lf[:, 0]*.985 + .006*np.sin(s*37+2)*np.sin(np.pi*s)**.5)
def px(P): P = np.asarray(P, float); return np.stack([(P[..., 0]-X0)/(X1-X0)*w, (Y1-P[..., 1])/(Y1-Y0)*h], -1)
poly = np.vstack([Rr, Lf[::-1]]); mask = np.zeros((h, w), np.uint8); cv2.fillPoly(mask, [np.round(px(poly)*16).astype(np.int32)], 255, cv2.LINE_AA, 4)
def halfw(y, side):
    P = Rr if side > 0 else Lf; k = P[:, 1] > .1; return np.interp(y, P[k, 1], np.abs(P[k, 0]))
def draw(img, P, r0, r1):
    """polyline with tapering radius (leaf units)"""
    Q = px(P); n = len(Q); U = w/(X1-X0)
    for i in range(n-1):
        r = r0 + (r1-r0)*(i/(n-1)); cv2.line(img, tuple(np.round(Q[i]*16).astype(int)), tuple(np.round(Q[i+1]*16).astype(int)), 255, max(1, int(round(2*r*U))), cv2.LINE_AA, 4)
mid = lambda y: .008*np.sin(y*3.1) - .004*y
V1 = np.zeros((h, w), np.uint8); V2 = V1.copy(); V3 = V1.copy(); V4 = V1.copy(); V5 = V1.copy()
Y = np.linspace(0, 1.46, 200); draw(V1, np.stack([mid(Y), Y], 1), .0092, .0014)
secs = {1: [], -1: []}
for side in (1, -1):
    # basal pair follows the lobes
    a = np.linspace(0, 1, 60); C = CubicSpline([0, .25, .55, .8, 1], [(0, 0), (.13, .055), (.31, .17), (.405, .33), (.40, .43)])(a); C[:, 0] *= side; secs[side].append(C)
    C = CubicSpline([0, .3, .7, 1], [(0, 0), (.13, .005), (.30, .035), (.40, .13)])(a); C[:, 0] *= side; draw(V2, C, .0034, .0010)
    for k, s0 in enumerate([.105, .205, .30, .395, .485, .57, .65, .725, .795, .86]):
        s0 += rng.uniform(-.012, .012) + (.018 if side > 0 else 0); P = [(mid(s0), s0)]; ang = np.radians(62 - 2.2*k + rng.uniform(-2, 2)); x, y = P[0]
        for j in range(400):
            f = abs(x)/max(halfw(y, side), 1e-3)
            if f > .90: break
            a2 = ang - .85*max(0, f-.45)**1.5*1.9; x += side*np.sin(a2)*.004; y += np.cos(a2)*.004; P.append((x, y))
        secs[side].append(np.array(P))
    S = secs[side]
    for k, P in enumerate(S):
        draw(V1, P, .0046*(1-.05*k), .0014)
        if k+1 < len(S):                          # loop into the next vein, inside the margin
            q = S[k+1][int(len(S[k+1])*.84)]; p = P[-1]; d = P[-1]-P[-6]; d /= np.linalg.norm(d); L = np.linalg.norm(q-p); b = np.linspace(0, 1, 24)[:, None]
            c = p + d*L*.55; draw(V2, (1-b)**2*p + 2*b*(1-b)*c + b*b*q, .0017, .0014)
        m = len(P)                                 # weaker intersecondaries
        if k: 
            P2 = P[:int(m*.55)] + np.array([0, .045]); P2 = P2 + np.array([0, 1])*np.linspace(0, .012, len(P2))[:, None]; draw(V2, P2, .0018, .0008)
def reticulate(img, cell, r, jit, aniso=1.0):
    nx, ny = int((X1-X0)/cell)+4, int((Y1-Y0)/(cell*aniso))+4
    gx, gy = np.meshgrid(np.arange(nx), np.arange(ny)); P = np.stack([X0 + (gx + .5*(gy % 2) + rng.uniform(-jit, jit, gx.shape) - 1)*cell, Y0 + (gy + rng.uniform(-jit, jit, gx.shape) - 1)*cell*aniso], -1).reshape(-1, 2)
    v = Voronoi(P); q = np.round(px(v.vertices)*16).astype(int); th = max(1, int(round(2*r*w/(X1-X0))))
    for a, b in v.ridge_vertices:
        if a >= 0 and b >= 0 and np.abs(q[a]-q[b]).max() < 16*w*.2: cv2.line(img, tuple(map(int, q[a])), tuple(map(int, q[b])), 255, th, cv2.LINE_AA, 4)
reticulate(V3, .040, .00105, .40, .8); reticulate(V4, .0165, .00072, .42); reticulate(V5, .0072, .00045, .44)
def warp(img, amp, sc, seed):
    r = np.random.default_rng(seed); n = lambda: G(r.normal(size=(h//8, w//8)), sc/8)*sc/8*3.5; a, b = cv2.resize(n(), (w, h), interpolation=3), cv2.resize(n(), (w, h), interpolation=3)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); return cv2.remap(img, xx + (a*amp).astype(np.float32), yy + (b*amp).astype(np.float32), cv2.INTER_LINEAR)
V3 = warp(V3, 9, 44, 1); V4 = warp(V4, 5, 26, 2); V5 = warp(V5, 3, 14, 3); V2 = warp(V2, 4, 60, 4)
dn = lambda i: cv2.resize(i, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)/255
M, v1, v2, v3, v4, v5 = map(dn, (mask, V1, V2, V3, V4, V5)); edge = np.clip(M - dn(cv2.erode(mask, np.ones((3, 3), np.uint8), iterations=5)), 0, 1)
def fbm(cells, seed, oct=4):
    r = np.random.default_rng(seed); o = np.zeros((H, W), np.float32); a = 1
    for k in range(oct):
        n = r.normal(size=(int(cells*1.5*2**k)+4, int(cells*2**k)+4)).astype(np.float32); o += a*cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC); a *= .55
    return (o - o.mean())/o.std()
n1, n2, n3, fine = fbm(3, 1), fbm(9, 2), fbm(30, 3), fbm(180, 4, 2)
order = np.maximum.reduce([v1, v2*.80, v3*.62, v4*.42, v5*.24])                       # vein rank: which threads survive
near1 = np.clip(G(v1, 9)*2.4, 0, 1); near2 = np.clip(G(v1+v2*.6, 22)*2.6, 0, 1); lin = lambda *c: (np.array(c, np.float32)/255)**2.2
yy = np.linspace(1, 0, H)[:, None]*np.ones((1, W))
def comp(base, layers):
    o = np.ones((H, W, 3), np.float32)*base
    for m, c, k in layers: m = np.clip(m*k, 0, 1)[..., None]; o = o*(1-m) + m*np.asarray(c, np.float32)
    return o
# fresh, reflected light
fresh = comp(lin(82, 112, 40), [(np.clip(.5+.22*n1, 0, 1), lin(98, 126, 46), .8), (np.clip(n2*.25+.1, 0, 1), lin(66, 98, 34), .8), (near2, lin(118, 140, 60), .45), (v5, lin(108, 134, 56), .30), (v4, lin(120, 144, 66), .42), (v3, lin(138, 158, 82), .55), (v2, lin(164, 178, 104), .75), (v1, lin(196, 202, 138), .95), (edge, lin(170, 172, 96), .55)])
fresh *= (1 + .05*fine + .04*n3)[..., None]
# light through the living blade
trans = comp((.30, .52, .035), [(np.clip(.5+.25*n1, 0, 1), (.40, .60, .05), .8), (np.clip(n2*.25+.1, 0, 1), (.22, .42, .025), .7), (v5, (.44, .66, .09), .40), (v4, (.52, .72, .13), .50), (v3, (.60, .74, .18), .60), (v2, (.62, .66, .20), .70), (v1, (.34, .30, .08), .92)])
trans *= (1 + .07*fine + .05*n3)[..., None]
# dry
dry = comp(lin(142, 96, 54), [(np.clip(.5+.3*n1, 0, 1), lin(168, 122, 74), .85), (np.clip(n2*.45, 0, 1), lin(104, 64, 36), .85), (np.clip(n3*.6-.75, 0, 1), lin(62, 38, 24), 1), (near2, lin(120, 78, 44), .4), (v5, lin(120, 80, 46), .35), (v4, lin(126, 86, 50), .4), (v3, lin(158, 116, 72), .5), (v2, lin(176, 136, 90), .7), (v1, lin(190, 150, 102), .9), (edge, lin(90, 56, 34), .7)])
dry *= (1 + .10*fine + .05*n3)[..., None]
height = .5 + .10*G(n3, 1.5)*.5 - .22*v1 - .16*v2 - .11*v3 - .06*v4 - .03*v5 + .20*np.clip(1-G(np.clip(v1+v2+v3, 0, 1), 7)*2.2, 0, 1); height = G(height, .7)
decay = np.clip(.5 + .16*n1 + .17*n2 + .10*n3 + .18*(edge > .3) - .25*near1 + .10*(np.abs(yy-.35) > .3), 0, 1)
sr = lambda a: (np.clip(a, 0, 1)**(1/2.2)*255 + .5).astype(np.uint8)
def dil(rgb):                                        # bleed colour past the outline
    m = (M > .5).astype(np.uint8); o = rgb.copy(); k = np.ones((3, 3), np.uint8)
    for _ in range(14):
        b = cv2.blur((o*m[..., None]).astype(np.float32), (3, 3)); c = cv2.blur(m.astype(np.float32), (3, 3)); new = (m == 0) & (c > 0); o[new] = b[new]/c[new][:, None]; m[new] = 1
    o[m == 0] = o[m == 1].mean(0); return o
np.savez(f'{OUT}/leaf.npz', fresh=dil(fresh), trans=dil(trans), dry=dil(dry), height=height, order=order, decay=decay, mask=M, n1=n1, n2=n2, n3=n3, v1=v1, edge=edge)
bgr = lambda a: a[..., ::-1]
sheet = np.hstack([bgr(sr(x*M[..., None] + .03*(1-M[..., None]))) for x in (fresh, trans, dry)] + [np.repeat((np.clip((order-.30)*4, 0, 1)*M*255).astype(np.uint8)[..., None], 3, 2)])
cv2.imwrite(f'{OUT}/leaf_sheet.jpg', cv2.resize(sheet, None, fx=.42, fy=.42, interpolation=cv2.INTER_AREA), [1, 90])
cv2.imwrite(f'{OUT}/leaf_zoom.jpg', np.hstack([bgr(sr(fresh))[560:1060, 420:920], bgr(sr(trans))[560:1060, 420:920]]), [1, 90])
