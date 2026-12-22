"""Read a skinned GLB into numpy and pose it (linear blend skinning)."""

import pygltflib, numpy as np
from scipy.spatial.transform import Rotation as Ro

T = {
    5120: np.int8,
    5121: np.uint8,
    5122: np.int16,
    5123: np.uint16,
    5125: np.uint32,
    5126: np.float32,
}
NC = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)


class Rig:
    def __init__(s, path, mesh):
        g = s.g = pygltflib.GLTF2().load(path)
        blob = g.binary_blob()

        def acc(i):
            a = g.accessors[i]
            b = g.bufferViews[a.bufferView]
            dt, n = T[a.componentType], NC[a.type]
            off = (b.byteOffset or 0) + (a.byteOffset or 0)
            st = b.byteStride or n * dt().itemsize
            raw = np.frombuffer(
                blob, np.uint8, count=st * (a.count - 1) + n * dt().itemsize, offset=off
            )
            idx = np.arange(a.count)[:, None] * st + np.arange(n * dt().itemsize)
            return raw[idx].copy().view(dt).reshape(a.count, n)

        p = g.meshes[mesh].primitives[0]
        A = p.attributes
        s.v = acc(A.POSITION).astype(float)
        s.n = acc(A.NORMAL).astype(float)
        s.uv = acc(A.TEXCOORD_0).astype(float)
        s.j = acc(A.JOINTS_0).astype(int)
        s.w = acc(A.WEIGHTS_0).astype(float)
        s.w /= s.w.sum(1, keepdims=True)
        s.f = acc(p.indices).reshape(-1, 3).astype(int)
        # make normals and winding point outwards (one arm is stored mirrored)
        fn = np.cross(s.v[s.f[:, 1]] - s.v[s.f[:, 0]], s.v[s.f[:, 2]] - s.v[s.f[:, 0]])
        c = s.v[s.f].mean(1)
        vol = (fn * (c - s.v.mean(0))).sum()
        if vol < 0:
            s.f = s.f[:, ::-1]
            fn = -fn
        if (fn * s.n[s.f].mean(1)).sum() < 0:
            s.n = -s.n
        sk = g.skins[next(n.skin for n in g.nodes if n.mesh == mesh)]
        s.joints = sk.joints
        s.ibm = acc(sk.inverseBindMatrices).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)
        s.names = [g.nodes[j].name for j in sk.joints]
        par = {c: i for i, n in enumerate(g.nodes) for c in (n.children or [])}
        s.par = [s.joints.index(par[j]) if par.get(j) in s.joints else -1 for j in sk.joints]
        s.t = np.array([g.nodes[j].translation or [0, 0, 0] for j in sk.joints], float)
        s.q = np.array([g.nodes[j].rotation or [0, 0, 0, 1] for j in sk.joints], float)
        s.s = np.array([g.nodes[j].scale or [1, 1, 1] for j in sk.joints], float)
        s.bind = np.linalg.inv(s.ibm)  # joint -> mesh space at bind
        s.lb = np.array(
            [
                np.linalg.inv(s.bind[s.par[i]]) @ s.bind[i] if s.par[i] >= 0 else s.bind[i]
                for i in range(len(s.par))
            ]
        )  # local bind

    def idx(s, name):
        return next(i for i, n in enumerate(s.names) if n.startswith(name))

    def pose(s, rot={}, scale={}, root=None):
        """rot: joint -> 3x3 applied in the joint's own bind frame; returns joint world matrices"""
        W = [None] * len(s.par)
        for i in range(len(s.par)):
            L = s.lb[i].copy()
            if s.par[i] in scale:
                L[:3, 3] *= scale[s.par[i]]
            if i in rot:
                L[:3, :3] = L[:3, :3] @ rot[i]
            W[i] = L if s.par[i] < 0 else W[s.par[i]] @ L
        W = np.array(W)
        return W if root is None else root @ W

    def skin(s, W, v=None, n=None):
        M = np.einsum('nij,njk->nik', W, s.ibm)[s.j]
        M = (M * s.w[..., None, None]).sum(1)
        v = s.v if v is None else v
        o = np.einsum('nij,nj->ni', M[:, :3, :3], v) + M[:, :3, 3]
        if n is None:
            return o
        m = np.einsum('nij,nj->ni', M[:, :3, :3], n)
        return o, m / np.linalg.norm(m, axis=1, keepdims=True)
