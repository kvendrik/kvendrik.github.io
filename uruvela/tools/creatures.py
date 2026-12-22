"""Animals and distant people: join, weld, decimate, colour per vertex, and squeeze a whole animation into a mean shape
plus K moving parts (PCA), with matching parts for the normals.
usage: creatures.py deer|buffalo|woman|boy IN.glb OUT.bin"""

import sys, time

sys.path.insert(0, __file__.rsplit('/', 1)[0])
import bpy, numpy as np, fast_simplification as fs, scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
from pack import pack, quant, reorder
from mathutils import Vector

SPEC = dict(
    deer=(1.52, '+x', 9000, 40, 9),
    buffalo=(1.66, '+z', 10000, 48, 13),
    woman=(1.55, '+z', 9000, 1, 0),
    boy=(1.24, '+z', 7000, 1, 0),
)
KIND, IN, OUT = sys.argv[1:4]
HGT, FWD, TRI, NF, K = SPEC[KIND]
t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=IN)
sc = bpy.context.scene
skip = ('Icosphere',) + (
    ('Object_7', 'Object_9', 'Object_10', 'Object_11', 'Object_12', 'Object_13', 'Object_14')
    if KIND == 'boy'
    else ()
)
obs = [
    o
    for o in sc.objects
    if o.type == 'MESH'
    and len(o.data.polygons) > 40
    and not any(o.name == s or (s == 'Icosphere' and o.name.startswith(s)) for s in skip)
]
fr = [a.frame_range for a in bpy.data.actions]
f0, f1 = (min(r[0] for r in fr), max(r[1] for r in fr)) if fr else (0, 0)

if KIND == 'boy':  # arms to a side-blown bamboo flute, weight on one leg, head turned a little
    arm = next(o for o in sc.objects if o.type == 'ARMATURE')
    pb = arm.pose.bones
    W = arm.matrix_world
    bpy.context.view_layer.update()
    head = W @ pb['Head_08'].matrix.to_translation()
    hip = W @ pb['Hips_01'].matrix.to_translation()
    up = Vector((0, 0, 1))
    sr = W @ pb['RightArm_039'].matrix.to_translation()
    sl = W @ pb['LeftArm_013'].matrix.to_translation()
    side = (sr - sl).normalized()
    fwd = up.cross(side).normalized()
    fwd = (
        fwd
        if (
            W @ pb['LeftHandMiddle1_026'].matrix.to_translation()
            - W @ pb['LeftHand_017'].matrix.to_translation()
        ).length
        > 0
        else fwd
    )
    toe = [b for b in pb if 'Toe' in b.name]
    foot = [b for b in pb if b.name.startswith('LeftFoot')]
    if toe and foot:
        d = W @ toe[0].matrix.to_translation() - W @ foot[0].matrix.to_translation()
        fwd = fwd if fwd.dot(d) > 0 else -fwd
    S = (head.z - hip.z) / 0.42
    mouth = head + fwd * 0.095 * S + up * 0.035 * S
    print(
        'S',
        round(S, 2),
        'head',
        [round(x, 2) for x in head],
        'fwd',
        [round(x, 2) for x in fwd],
        'side',
        [round(x, 2) for x in side],
    )
    AM = arm.matrix_world.inverted()

    def turn(
        bone, frm, to, extra=None
    ):  # swing a bone about its head so that direction frm becomes to
        b = pb[bone]
        q = (AM.to_3x3() @ frm).rotation_difference(AM.to_3x3() @ to)
        h = b.matrix.to_translation()
        from mathutils import Matrix as Mx

        M = Mx.Translation(h) @ q.to_matrix().to_4x4() @ Mx.Translation(-h) @ b.matrix
        b.matrix = M
        bpy.context.view_layer.update()

    at = lambda n: W @ pb[n].matrix.to_translation()

    def reach(up_, fore, hand, tgt, pole):
        S0, E0, H0 = at(up_), at(fore), at(hand)
        a_, b_ = (E0 - S0).length, (H0 - E0).length
        d = tgt - S0
        L = min(d.length, (a_ + b_) * 0.995)
        d.normalize()
        c = (a_ * a_ + L * L - b_ * b_) / (2 * a_ * L)
        p_ = pole - S0
        p_ -= d * p_.dot(d)
        p_.normalize()
        E = S0 + d * (a_ * c) + p_ * (a_ * max(1 - c * c, 0) ** 0.5)
        turn(up_, E0 - S0, E - S0)
        turn(fore, at(hand) - at(fore), S0 + d * L - at(fore))

    def curl(side_, k):
        for f in ('Index', 'Middle', 'Ring', 'Pinky'):
            for j in (1, 2, 3):
                n = [b.name for b in pb if b.name.startswith(f'{side_}Hand{f}{j}')][0]
                tip = [b.name for b in pb if b.name.startswith(f'{side_}Hand{f}4')][0]
                palm = at([b.name for b in pb if b.name.startswith(f'{side_}HandThumb1')][0])
                best = None
                for ax in 'XZ':
                    for sg in (1, -1):
                        b = pb[n]
                        m0 = b.matrix_basis.copy()
                        from mathutils import Matrix as Mx

                        b.matrix_basis = m0 @ Mx.Rotation(sg * k, 4, ax)
                        bpy.context.view_layer.update()
                        dd = (at(tip) - palm).length
                        best = min(best or (9, 0), (dd, (ax, sg)))
                        b.matrix_basis = m0
                ax, sg = best[1]
                pb[n].matrix_basis = pb[n].matrix_basis @ Mx.Rotation(sg * k, 4, ax)
                bpy.context.view_layer.update()

    fl0, fl1 = (
        mouth - side * 0.05 * S + fwd * 0.012 * S,
        mouth + side * 0.40 * S - up * 0.07 * S + fwd * 0.05 * S,
    )
    ax = (fl1 - fl0).normalized()
    reach(
        'RightArm_039',
        'RightForeArm_040',
        'RightHand_043',
        fl0 + ax * 0.30 * S + fwd * 0.035 * S - up * 0.085 * S,
        sr + side * 0.5 - up * 1.0 + fwd * 0.25,
    )
    reach(
        'LeftArm_013',
        'LeftForeArm_014',
        'LeftHand_017',
        fl0 + ax * 0.14 * S + fwd * 0.085 * S - up * 0.075 * S,
        sl - side * 0.35 - up * 1.0 + fwd * 0.5,
    )
    turn(
        'RightHand_043',
        at(
            'RightHandMiddle1_049'
            if 'RightHandMiddle1_049' in pb
            else [b.name for b in pb if b.name.startswith('RightHandMiddle1')][0]
        )
        - at('RightHand_043'),
        up * 0.8 - side * 0.45 - fwd * 0.1,
    )
    turn(
        'LeftHand_017',
        at('LeftHandMiddle1_026') - at('LeftHand_017'),
        up * 0.75 + side * 0.55 - fwd * 0.25,
    )
    curl('Right', 0.55)
    curl('Left', 0.55)
    hb = pb['Head_08']
    from mathutils import Matrix as Mx

    h = hb.matrix.to_translation()
    hb.matrix = (
        Mx.Translation(h) @ Mx.Rotation(0.10, 4, AM.to_3x3() @ fwd) @ Mx.Translation(-h) @ hb.matrix
    )
    bpy.context.view_layer.update()


def grab():
    dg = bpy.context.evaluated_depsgraph_get()
    P = []
    for o in obs:
        e = o.evaluated_get(dg)
        m = e.to_mesh()
        a = np.empty(len(m.vertices) * 3)
        m.vertices.foreach_get('co', a)
        a = a.reshape(-1, 3)
        M = np.array(e.matrix_world)
        P.append(a @ M[:3, :3].T + M[:3, 3])
        e.to_mesh_clear()
    P = np.concatenate(P)
    return np.c_[P[:, 0], P[:, 2], -P[:, 1]]  # y up


def colour(o):
    m = o.data
    n = len(m.vertices)
    col = np.full((n, 3), 0.5)
    li = np.empty(len(m.loops), int)
    m.loops.foreach_get('vertex_index', li)
    uv = np.zeros(len(m.loops) * 2)
    if m.uv_layers.active:
        m.uv_layers.active.data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    pm = np.empty(len(m.polygons), int)
    m.polygons.foreach_get('material_index', pm)
    ls = np.empty(len(m.polygons), int)
    m.polygons.foreach_get('loop_total', ls)
    lm = np.repeat(pm, ls)
    for k, mat in enumerate(m.materials):
        img, base = None, (0.5, 0.5, 0.5)
        for nd in mat.node_tree.nodes if mat and mat.node_tree else []:
            if nd.type == 'BSDF_PRINCIPLED':
                s = nd.inputs['Base Color']
                base = tuple(s.default_value)[:3]
                q = [s.links[0].from_node] if s.links else []
                while q:
                    x = q.pop()
                    if x.type == 'TEX_IMAGE':
                        img = x.image
                    else:
                        q += [l.from_node for i in x.inputs for l in i.links]
        s = lm == k
        if img is not None and img.size[0]:
            w, h = img.size
            px = np.empty(w * h * 4, np.float32)
            img.pixels.foreach_get(px)
            px = px.reshape(h, w, 4)
            u = uv[s] % 1
            c = px[
                np.minimum((u[:, 1] * h).astype(int), h - 1),
                np.minimum((u[:, 0] * w).astype(int), w - 1),
                :3,
            ]
        else:
            c = np.broadcast_to(np.array(base), (s.sum(), 3))
        cn = np.bincount(li[s], minlength=n)
        for a in range(3):
            col[cn > 0, a] = (np.bincount(li[s], c[:, a], minlength=n) / np.maximum(cn, 1))[cn > 0]
    return col


T, C, G, off = [], [], [], 0
for j, o in enumerate(obs):
    o.data.calc_loop_triangles()
    t = np.empty(len(o.data.loop_triangles) * 3, int)
    o.data.loop_triangles.foreach_get('vertices', t)
    T.append(t.reshape(-1, 3) + off)
    C.append(colour(o))
    G.append(np.full(len(o.data.vertices), j))
    off += len(o.data.vertices)
T, C, G, F = np.concatenate(T), np.concatenate(C), np.concatenate(G), []
for i in range(NF):
    x = f0 + (f1 - f0) * i / NF
    NF > 1 and sc.frame_set(int(x), subframe=x - int(x))
    F.append(grab())
F = np.array(F)
print(KIND, 'read', F.shape, len(T), round(time.time() - t0, 1))
rot = {
    '+z': np.eye(3),
    '+x': np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]]),
    '-x': np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]]),
    '-z': np.diag([-1, 1, -1]),
}[FWD]
F = F @ rot.T
lo, hi = F[0].min(0), F[0].max(0)
s = HGT / (hi[1] - lo[1])
org = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])
F = (F - org) * s


def tube(a, b, r0, r1, n=10, rings=2):
    a, b = np.array(a, float), np.array(b, float)
    d = (b - a) / np.linalg.norm(b - a)
    u = np.cross(d, [0, 1, 0.01])
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    th = np.arange(n) / n * 2 * np.pi
    P = np.concatenate(
        [
            a
            + (b - a) * k / (rings - 1)
            + (
                (r0 + (r1 - r0) * k / (rings - 1))
                * (np.outer(np.cos(th), u) + np.outer(np.sin(th), v))
            )
            for k in range(rings)
        ]
    )
    I = [
        [k * n + i, k * n + (i + 1) % n, (k + 1) * n + i]
        for k in range(rings - 1)
        for i in range(n)
    ] + [
        [k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i]
        for k in range(rings - 1)
        for i in range(n)
    ]
    return P, np.array(I)


def lathe(c, prof, n=22):
    c = np.array(c, float)
    th = np.arange(n) / n * 2 * np.pi
    P = np.concatenate([c + np.c_[r * np.cos(th), np.full(n, y), r * np.sin(th)] for r, y in prof])
    m = len(prof)
    I = [
        [k * n + i, (k + 1) * n + i, k * n + (i + 1) % n] for k in range(m - 1) for i in range(n)
    ] + [
        [k * n + (i + 1) % n, (k + 1) * n + i, (k + 1) * n + (i + 1) % n]
        for k in range(m - 1)
        for i in range(n)
    ]
    return P, np.array(I)


def add(P, I, c):
    global F, T, C
    T = np.r_[T, I + F.shape[1]]
    F = np.concatenate([F, np.broadcast_to(P, (NF,) + P.shape)], 1)
    C = np.r_[C, np.broadcast_to(np.array(c, float), P.shape)]


SKIN = np.array([0.30, 0.150, 0.080]) ** (1 / 2.2)  # sRGB
name = lambda j: obs[j].name
if KIND == 'boy':
    y = F[0][:, 1] / HGT
    L = C.mean(1, keepdims=True)
    new = SKIN * (0.78 + 0.32 * L)
    for j in range(len(obs)):
        g = G == j
        nm = name(j)
        if nm == 'Object_15':
            new[g] = [0.10, 0.075, 0.06]
        if nm == 'Object_18':
            cloth = y < 0.50 + 0.02 * np.sin(F[0][:, 0] * 40)
            new[g & cloth] = [0.74, 0.66, 0.52]
            new[g & (y < 0.36)] = [0.60, 0.50, 0.37]
        if nm == 'Object_16':
            new[g & (y > 0.40)] = [0.72, 0.64, 0.50]
    C = new
    tr = lambda p: ((np.array([p.x, p.z, -p.y]) @ rot.T) - org) * s
    P, I = tube(tr(fl0), tr(fl1), 0.0095, 0.0085, 8)
    add(P, I, [0.66, 0.52, 0.30])


def swamp_deer(C, p):  # the model has a pale face; a swamp deer's is brown, darker at the muzzle
    st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    y, z = p[:, 1], p[:, 2]
    L = C.mean(1)
    coat = np.median(C[(z < 0.2) & (y > 0.75)], 0)
    k = st(0.24, 0.46, z) * st(1.0, 0.93, y) * 0.85 * (L > 0.16)
    return (
        C * (1 - k[:, None])
        + k[:, None]
        * coat
        * np.clip(L / coat.mean(), 0.55, 1.12)[:, None]
        * (1 - 0.42 * st(0.60, 0.72, z))[:, None]
    )


if KIND == 'deer':
    C = swamp_deer(C, F[0])
if KIND == 'woman':
    y = F[0][:, 1]
    L = C.mean(1, keepdims=True)
    new = np.array([0.62, 0.27, 0.17]) * (0.70 + 0.75 * L)  # madder-dyed cotton
    for j in range(len(obs)):
        g = G == j
        nm = obs[j].data.materials[0].name
        if 'Material' in nm or 'Kushalaka' in nm:
            new[g] = SKIN * (0.72 + 0.30 * L[g])
        if 'Antarvasa' in nm:
            new[g] = np.array([0.78, 0.69, 0.53]) * (0.72 + 0.45 * L[g])  # undyed below
    hd = y > HGT * 0.865
    hc = F[0][hd].mean(0)
    top = F[0][:, 1].max()
    q = F[0] - hc
    hair = (
        hd
        & (
            (q[:, 2] < 0.012 + 0.55 * np.maximum(q[:, 1] - 0.03, 0) * 0)
            | (F[0][:, 1] > top - 0.052)
        )
        & (C.std(1) < 9)
    )
    new[hair] = [0.09, 0.07, 0.06]
    C = new
    print(
        'head centre',
        hc.round(3),
        'hands',
        [
            (nm, F[0][G == j].min(0).round(2).tolist(), F[0][G == j].max(0).round(2).tolist())
            for j in range(len(obs))
            for nm in [obs[j].data.materials[0].name]
            if 'Material' in nm
        ],
    )
    # narrower than the model, hair knotted, a length of cloth over head and shoulders, a clay bowl held in front
    k = np.interp(F[0][:, 1], [0, 0.55, 0.95, 1.22, 1.32], [0.96, 0.90, 0.82, 0.80, 0.92])
    F = (
        F
        * np.stack(
            [
                k,
                np.ones_like(k),
                np.interp(F[0][:, 1], [0, 0.9, 1.25, 1.33], [0.96, 0.88, 0.86, 1.0]),
            ],
            1,
        )[None]
    )
    ah, av = 40, 26
    TH, V = np.meshgrid(np.linspace(-2.05, 2.05, ah), np.linspace(0, 1, av))
    yy = np.interp(
        V,
        [0, 0.1, 0.22, 0.36, 0.5, 0.7, 1],
        [hc[1] + 0.128, hc[1] + 0.118, hc[1] + 0.03, hc[1] - 0.10, 1.215, 0.98, 0.66],
    )
    rx = np.interp(
        V, [0, 0.1, 0.22, 0.36, 0.5, 0.7, 1], [0.012, 0.070, 0.098, 0.105, 0.208, 0.232, 0.235]
    )
    rz = np.interp(
        V, [0, 0.1, 0.22, 0.36, 0.5, 0.7, 1], [0.012, 0.078, 0.118, 0.118, 0.128, 0.165, 0.178]
    )
    fold = 1 + 0.055 * V * np.sin(TH * 11 + V * 3) + 0.03 * V * np.sin(TH * 23 + 1.3)
    X = np.stack(
        [
            hc[0] + rx * np.sin(TH) * fold,
            yy - 0.03 * V * np.cos(TH * 3),
            hc[2] + 0.012 * (1 - V) - 0.018 * V - rz * np.cos(TH) * fold,
        ],
        -1,
    ).reshape(-1, 3)
    I = np.array(
        [
            [j * ah + i, (j + 1) * ah + i, j * ah + i + 1]
            for j in range(av - 1)
            for i in range(ah - 1)
        ]
        + [
            [j * ah + i + 1, (j + 1) * ah + i, (j + 1) * ah + i + 1]
            for j in range(av - 1)
            for i in range(ah - 1)
        ]
    )
    n0 = F.shape[1]
    add(X, I, [0.80, 0.71, 0.55])
    C[n0:][((np.abs(TH) > 1.93) | (V > 0.95)).ravel()] = [0.52, 0.20, 0.13]
    hd2 = (
        (np.abs(F[0][:n0, 1] - 0.80) < 0.16)
        & (F[0][:n0, 2] > 0.10)
        & (C[:n0, 0] < 0.60)
        & (
            G[:n0]
            == [obs[j].data.materials[0].name for j in range(len(obs))].index('Material6588.003')
        )
    )
    hand = F[0][:n0][hd2].mean(0) if hd2.any() else np.array([0.2, 0.85, 0.25])
    print('hand', hand.round(3), int(hd2.sum()))
    P, I = lathe(
        [hand[0] - 0.01, hand[1] + 0.012, hand[2] + 0.035],
        [
            (0.001, 0.0),
            (0.045, 0.003),
            (0.082, 0.030),
            (0.098, 0.066),
            (0.094, 0.082),
            (0.088, 0.078),
            (0.085, 0.055),
            (0.001, 0.05),
        ],
        24,
    )
    add(P, I, [0.20, 0.16, 0.14])

key = np.round(F[0] * 5e3).astype(np.int64)
_, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
inv = inv.ravel()
T = inv[T]
T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0])]
F = F[:, first]
C = C[first]
if len(T) > TRI:
    col = fs.simplify(
        F[0].astype(np.float32), T.astype(np.int64), target_count=TRI, return_collapses=True
    )[2]
    Q = []
    for f in F:
        p, t, im = fs.replay_simplification(f.astype(np.float32), T.astype(np.int64), col)
        Q.append(p)
    w = np.bincount(im, minlength=len(p))
    C = np.stack(
        [np.bincount(im, C[:, a], minlength=len(p)) / np.maximum(w, 1) for a in range(3)], 1
    )
    F, T = np.array(Q), t
T, od = reorder(np.asarray(T), F[0])
F = F[:, od]
C = C[od]
n = F.shape[1]
part = connected_components(
    sp.coo_matrix(
        (np.ones(len(T) * 3), (np.r_[T[:, 0], T[:, 1], T[:, 2]], np.r_[T[:, 1], T[:, 2], T[:, 0]])),
        shape=(n, n),
    )
)[1]
print(
    'parts',
    [
        (
            int((part == k).sum()),
            F[0][part == k].min(0).round(2).tolist(),
            F[0][part == k].max(0).round(2).tolist(),
        )
        for k in np.argsort(-np.bincount(part))[:6]
    ],
)


def normals(P):
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    N = np.zeros_like(P)
    [np.add.at(N, T[:, k], f) for k in range(3)]
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


N = np.array([normals(f) for f in F])
mean, nm = F.mean(0), N.mean(0)
q, box = quant(mean)
arr = dict(
    p=q,
    n=np.round(np.clip(nm, -1, 1) * 127).astype(np.int8),
    c=np.round(np.clip(C, 0, 1) * 255).astype(np.uint8),
)
meta = dict(name=KIND, box=box, dur=round((f1 - f0) / sc.render.fps, 3), frames=NF, k=K)
if K:
    D = (F - mean).reshape(NF, -1)
    U, S, Vt = np.linalg.svd(D, full_matrices=False)
    W = U[:, :K] * S[:K]
    B = Vt[:K]
    e = D - W @ B
    print(
        'error mm rms',
        round(float(np.sqrt((e**2).sum() / e.size * 3) * 1000), 2),
        'max',
        round(float(np.abs(e).max() * 1000), 1),
    )
    k = np.abs(B).max(1)
    B /= k[:, None]
    W *= k
    NB = np.linalg.lstsq(W, (N - nm).reshape(NF, -1), rcond=None)[0]
    ns = np.abs(NB).max(1)
    arr['b'] = np.round(B.reshape(K, n, 3) * 32767).astype(np.int16)
    arr['m'] = np.round((NB / ns[:, None]).reshape(K, n, 3) * 127).astype(np.int8)
    meta.update(w=np.round(W, 5).tolist(), ns=np.round(ns, 4).tolist())
arr['i'] = T.astype(np.uint16).ravel()
pack(OUT, arr, meta, delta=('p', 'i'))
print(
    KIND,
    'verts',
    n,
    'tris',
    len(T),
    'size',
    (F[0].max(0) - F[0].min(0)).round(2).tolist(),
    round(time.time() - t0, 1),
)
