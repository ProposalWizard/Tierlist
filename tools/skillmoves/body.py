"""The match man, in numbers: his bones, his skin and his boots (numpy only).

Skill moves are solved on the body the 3D match really draws (toon-p1, after the game's own hip fit), not on the
clip skeleton: that one stands 16 cm taller at the hips, so a boot placed on the ball there would miss it here.
Everything works on a whole clip at once: arrays are (frames, …). Frame: x = his left, y = up, z = forward, metres.
"""
import json, os, subprocess, tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
CACHE = os.environ.get("SKILLMOVES_CACHE") or os.path.join(tempfile.gettempdir(), "knowitball-skillmoves")
BR = 0.1155          # the ball as every 3D screen draws it: 0.11 m x SIZE3D.ball 1.05 (lib/star/style3d/size3d.ts)
D2R = np.pi / 180


# ── turns: quaternions [x, y, z, w] on the last axis ─────────────────────
def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(np.asarray(a, float), -1, 0)
    bx, by, bz, bw = np.moveaxis(np.asarray(b, float), -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)


def qinv(q):
    return np.asarray(q, float) * np.array([-1, -1, -1, 1.0])


def qrot(q, v):
    q, v = np.asarray(q, float), np.asarray(v, float)
    u, w = q[..., :3], q[..., 3:]
    c = np.cross(u, v)
    return v + 2 * (w * c + np.cross(u, c))


def qnorm(q):
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


def qaxis(axis, ang):
    axis = np.asarray(axis, float)
    axis = axis / np.linalg.norm(axis, axis=-1, keepdims=True)
    ang = np.asarray(ang, float)[..., None] / 2
    return np.concatenate([axis * np.sin(ang), np.broadcast_to(np.cos(ang), (axis * np.sin(ang)).shape[:-1] + (1,))], -1)


def euler(p=0.0, y=0.0, r=0.0):
    """Degrees: turn (y, + to his left), then pitch (p, + leans forward), then roll (r, + tilts the top to his right)."""
    p, y, r = np.broadcast_arrays(np.asarray(p, float) * D2R, np.asarray(y, float) * D2R, np.asarray(r, float) * D2R)
    X, Y, Z = (np.broadcast_to(np.array(a, float), p.shape + (3,)) for a in ([1, 0, 0], [0, 1, 0], [0, 0, 1]))
    return qmul(qaxis(Y, y), qmul(qaxis(X, p), qaxis(Z, r)))


def to_euler(q):
    """The three angles of a turn (degrees), the inverse of euler()."""
    M = qmat(q)
    p = np.arcsin(np.clip(-M[..., 1, 2], -1, 1))
    y = np.arctan2(M[..., 0, 2], M[..., 2, 2])
    r = np.arctan2(M[..., 1, 0], M[..., 1, 1])
    return np.stack([p, y, r], -1) / D2R


def qmat(q):
    x, y, z, w = np.moveaxis(np.asarray(q, float), -1, 0)
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1),
                     np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
                     np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)


def mat2q(M):
    """Rotation matrices → quaternions (all frames at once, stable for every turn)."""
    M = np.asarray(M, float)
    m00, m11, m22 = M[..., 0, 0], M[..., 1, 1], M[..., 2, 2]
    q = np.stack([np.sqrt(np.maximum(0, 1 + m00 - m11 - m22)), np.sqrt(np.maximum(0, 1 - m00 + m11 - m22)),
                  np.sqrt(np.maximum(0, 1 - m00 - m11 + m22)), np.sqrt(np.maximum(0, 1 + m00 + m11 + m22))], -1) / 2
    k = np.argmax(q, -1)
    x, y, z, w = np.moveaxis(q, -1, 0)
    a, b, c = M[..., 2, 1] - M[..., 1, 2], M[..., 0, 2] - M[..., 2, 0], M[..., 1, 0] - M[..., 0, 1]
    d, e, f = M[..., 1, 0] + M[..., 0, 1], M[..., 0, 2] + M[..., 2, 0], M[..., 2, 1] + M[..., 1, 2]
    s = 4 * np.take_along_axis(q, k[..., None], -1)[..., 0]
    out = np.where((k == 3)[..., None], np.stack([a / s, b / s, c / s, w], -1),
                   np.where((k == 0)[..., None], np.stack([x, d / s, e / s, a / s], -1),
                            np.where((k == 1)[..., None], np.stack([d / s, y, f / s, b / s], -1), np.stack([e / s, f / s, z, c / s], -1))))
    return qnorm(out)


def frame_q(d0, f0, d1, f1):
    """The turn taking a rest direction d0 (with "front" f0) onto d1 (with front f1)."""
    def fr(d, f):
        d = d / np.linalg.norm(d, axis=-1, keepdims=True)
        f = f - d * np.sum(f * d, -1, keepdims=True)
        f = f / np.maximum(1e-9, np.linalg.norm(f, axis=-1, keepdims=True))
        return np.stack([d, f, np.cross(d, f)], -1)
    A, B = fr(np.asarray(d0, float), np.asarray(f0, float)), fr(np.asarray(d1, float), np.asarray(f1, float))
    return mat2q(B @ np.swapaxes(A, -1, -2))


def share(q, k):
    """A part (k, 0 to 1) of a turn."""
    q = np.where(q[..., 3:] < 0, -q, q)
    v = np.linalg.norm(q[..., :3], axis=-1, keepdims=True)
    a = np.arctan2(v, q[..., 3:]) * k
    return np.concatenate([q[..., :3] / np.maximum(v, 1e-12) * np.sin(a), np.cos(a)], -1)


CANON = {"hips": "Hips", "spine1": "Spine02", "spine2": "Spine01", "spine3": "Spine", "neck": "neck", "head": "Head",
         "shL": "LeftShoulder", "armL": "LeftArm", "foreL": "LeftForeArm", "handL": "LeftHand",
         "shR": "RightShoulder", "armR": "RightArm", "foreR": "RightForeArm", "handR": "RightHand",
         "thighL": "LeftUpLeg", "shinL": "LeftLeg", "footL": "LeftFoot", "toeL": "LeftToeBase",
         "thighR": "RightUpLeg", "shinR": "RightLeg", "footR": "RightFoot", "toeR": "RightToeBase"}
BONES = list(CANON)
OTHER = {"L": "R", "R": "L"}
MIRROR = {k: (k[:-1] + OTHER[k[-1]] if k[-1] in "LR" and k not in ("hips",) else k) for k in BONES}


class Body:
    """One of the game's match men (dump_body.mts writes him out of his own model file)."""

    def __init__(self, name="toon-p1"):
        f = os.path.join(CACHE, name + ".json")
        src = os.path.join(ROOT, "public", "star", "people3d", name + ".glb")
        if not os.path.exists(f) or os.path.getmtime(f) < os.path.getmtime(src):
            subprocess.run(["npx", "tsx", os.path.join(HERE, "dump_body.mts"), CACHE, name], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
        m = json.load(open(f))
        self.name, self.meta = name, m
        nd = m["nodes"]
        self.names = [n["name"] for n in nd]
        self.idx = {n: i for i, n in enumerate(self.names)}
        self.par = [self.idx[n["parent"]] if n["parent"] else -1 for n in nd]
        self.T = np.array([n["t"] for n in nd], float)
        self.R = np.array([n["r"] for n in nd], float)
        self.S = np.array([n["s"] for n in nd], float)
        self.look = np.array([n["look"] for n in nd], float)
        self.b = {k: self.idx[v] for k, v in CANON.items()}
        self.unit = float(self.S[self.par[self.b["hips"]]][0])      # the armature's step (0.01: the file is in centimetres)
        raw = open(os.path.join(CACHE, name + ".bin"), "rb").read()
        N, o = m["verts"], 0
        g = {}
        for k, c, t in (("P", 3, "<f4"), ("N", 3, "<f4"), ("UV", 2, "<f4"), ("W", 4, "<f4"), ("J", 4, "<u2")):
            a = np.frombuffer(raw, t, N * c, o).reshape(N, c)
            o += a.nbytes
            g[k] = a
        g["I"] = np.frombuffer(raw, "<u4", m["tris"] * 3, o).reshape(-1, 3)
        self.g = g
        self.joint = np.array([self.idx[n] for n in m["joints"]])
        self.inv = np.array(m["inverses"], float).reshape(-1, 4, 4).transpose(0, 2, 1) @ np.array(m["bind"], float).reshape(4, 4).T
        self.build = np.array(m["build"], float)
        W = g["W"].astype(float)
        self.w = W / np.maximum(W.sum(1, keepdims=True), 1e-9)
        self.dom = np.array([self.names[self.joint[j]] for j in g["J"][np.arange(N), g["W"].argmax(1)]])
        # the rest pose
        Q, P = self.fk({}, self.T[self.b["hips"]][None])
        self.rQ = {k: Q[k][0] for k in Q}
        self.rP = {k: P[k][0] for k in P}
        self.hipsY = float(self.rP["hips"][1])
        self.L = {}
        for s in "LR":
            for a, c, n in (("thigh", "shin", "thigh"), ("shin", "foot", "shin"), ("arm", "fore", "arm"), ("fore", "hand", "fore")):
                self.L[n + s] = float(np.linalg.norm(self.rP[c + s] - self.rP[a + s]))
        self._boots()

    # ── bones ────────────────────────────────────────────────────────────
    def fk(self, local, hipsT, look=False, all_nodes=False):
        """local {bone: (F,4)} and the hips' own position (F,3, the file's units) → every bone's world turn and place."""
        F = len(hipsT)
        n = len(self.names)
        canon = {self.b[k]: v for k, v in local.items()}
        Q, P = [None] * n, [None] * n
        M = [None] * n
        for i in range(n):
            r = canon.get(i, self.R[i])
            t = hipsT if i == self.b["hips"] else self.T[i]
            p = self.par[i]
            if look:
                m = np.zeros((F, 4, 4))
                m[:, :3, :3] = qmat(np.broadcast_to(r, (F, 4))) * (self.S[i] * self.look[i])[None, None, :]
                m[:, :3, 3] = t
                m[:, 3, 3] = 1
                M[i] = m if p < 0 else M[p] @ m
                continue
            if p < 0:
                Q[i] = np.broadcast_to(qnorm(np.asarray(r, float)), (F, 4))
                P[i] = np.broadcast_to(np.asarray(t, float), (F, 3)) * 1.0
            else:
                Q[i] = qnorm(qmul(Q[p], np.broadcast_to(r, (F, 4))))
                P[i] = P[p] + qrot(Q[p], np.broadcast_to(t, (F, 3))) * (self.unit if self.par[p] >= 0 or p != 0 else self.S[p][0])
        if look:
            return M
        if all_nodes:
            return Q, P
        return {k: Q[i] for k, i in self.b.items()}, {k: P[i] for k, i in self.b.items()}

    def skin(self, local, hipsT, frame, match=False, verts=None):
        """The skin at one frame: points and normals (match = the match's own head, neck and across sizes)."""
        loc = {k: v[frame:frame + 1] for k, v in local.items()}
        keep = self.look
        if not match:
            self.look = np.ones_like(keep)
        M = self.fk(loc, hipsT[frame:frame + 1], look=True)
        self.look = keep
        B = np.stack([M[j][0] for j in self.joint]) @ self.inv
        sel = slice(None) if verts is None else verts
        J, W = self.g["J"][sel], self.w[sel]
        A = np.einsum("vk,vkij->vij", W, B[J])
        P = self.g["P"][sel]
        V = np.einsum("vij,vj->vi", A[:, :3, :3], P) + A[:, :3, 3]
        N = np.einsum("vij,vj->vi", A[:, :3, :3], self.g["N"][sel])
        N = N / np.maximum(1e-9, np.linalg.norm(N, axis=1, keepdims=True))
        if match:
            V = V * self.build
        return V, N

    # ── boots ────────────────────────────────────────────────────────────
    def _boots(self):
        """The boots' own shape at rest: which way they point, the heel, the ball of the foot, the toe and the two sides."""
        P = self.g["P"]
        self.boot = {}
        for s, n in (("L", "Left"), ("R", "Right")):
            k = np.where(np.isin(self.dom, [n + "Foot", n + "ToeBase"]) & (P[:, 1] < 0.13))[0]
            low = P[k][P[k][:, 1] < 0.06]
            c = low[:, [0, 2]].mean(0)
            u, d, v = np.linalg.svd(low[:, [0, 2]] - c)
            ax = v[0] if v[0][1] > 0 else -v[0]
            out = float(np.degrees(np.arctan2(ax[0], ax[1])))      # + = points to his left
            along = (low[:, [0, 2]] - c) @ ax
            side = np.array([ax[1], -ax[0]])                       # his left of the boot's line
            across = (low[:, [0, 2]] - c) @ side
            floor = float(np.percentile(low[:, 1], 2))
            tj, fj = self.rP["toe" + s], self.rP["foot" + s]
            at = lambda a, b: np.array([c[0] + ax[0] * a + side[0] * b, floor, c[1] + ax[1] * a + side[1] * b])
            toe_along = float((tj[[0, 2]] - c) @ ax)
            self.boot[s] = dict(yaw=out, floor=floor, heel=at(float(np.percentile(along, 1)) + 0.012, 0.0), toe=at(float(np.percentile(along, 99)) - 0.012, 0.0),
                                ball=at(toe_along + 0.015, 0.0), half=float(np.percentile(np.abs(across), 97)), axis=np.array([ax[0], 0, ax[1]]), side=np.array([side[0], 0, side[1]]),
                                centre=np.array([c[0], floor, c[1]]), ankle=fj.copy(), verts=k)
            self.boot[s]["len"] = float(along.max() - along.min())
        self.ankleY = {s: float(self.rP["foot" + s][1] - self.boot[s]["floor"]) for s in "LR"}


_got = {}


def body(name="toon-p1"):
    if name not in _got:
        _got[name] = Body(name)
    return _got[name]


if __name__ == "__main__":
    for i in range(1, 9):
        b = body(f"toon-p{i}")
        print(b.name, "hips", round(b.hipsY, 3), {k: round(v, 3) for k, v in b.L.items()}, "unit", b.unit)
        for s in "LR":
            q = b.boot[s]
            print("   ", s, "points", round(q["yaw"], 1), "long", round(q["len"], 3), "half", round(q["half"], 3), "floor", round(q["floor"], 3), "ankle", np.round(q["ankle"], 3), "heel", np.round(q["heel"], 3), "ball", np.round(q["ball"], 3), "toe", np.round(q["toe"], 3))
