"""Real motion capture onto the average body (CMU, free to use: public/star/anims3d/LICENSE-mocap.txt).

A run is kept as one stride cycle and laid along a path by DISTANCE, so a planted boot stays where it is
however fast he goes. A one-off (a stop, a jump) is kept whole, its floor at y = 0.
"""
import numpy as np

import make
from body import CANON, FPS, PARENT, RAD, Take, mix, qi, qm, qn, qr, qx
from retarget import Retarget, Source, solve_clip, find_cycle


class Captures:
    def __init__(self, body, folder):
        self.b, self.dir = body, folder

    def raw(self, trial, t0, t1, face="start", mirror=False, rate=1.0, lock=True, face_t=None, turn=0.0, **kw):
        """A cut of one trial, 60 a second -> (Take, info). He starts at the origin, facing +z as `face` says."""
        mo = make.motion(self.dir, trial)
        src = Source(mo, t0, t1, mirror=mirror, face=face, face_t=face_t, yaw_extra=turn * RAD, speed=rate)
        rt = Retarget(self.b.rig, mo.sk)
        frames, info = solve_clip(rt, src, loop=False, lock_feet=lock, inplace=False, **kw)
        n0 = len(frames)
        D = {k: np.array([f[0][k] for f in frames]) for k in CANON}
        D = {k: qm(v, qi(self.b.restQ[k])) for k, v in D.items()}
        h = np.array([f[1] for f in frames])
        x = np.arange(0, (n0 - 1) / src.fps + 1e-6, 1 / FPS) * src.fps
        i = np.clip(np.floor(x).astype(int), 0, n0 - 2)
        u = np.clip(x - i, 0, 1)
        t = Take(self.b, len(x))
        t.h = h[i] * (1 - u[:, None]) + h[i + 1] * u[:, None]
        for k in CANON:
            r = qm(qi(D[PARENT[k]]), D[k]) if PARENT[k] else D[k]
            t.r[k] = mix(r[i], r[i + 1], u)
        info["fps"] = src.fps
        return t, info

    def cycle(self, trial, t0, t1, period, mirror=False):
        mo = make.motion(self.dir, trial)
        a, b, _ = find_cycle(mo, t0, t1, *period)
        # a little either side, so the seam can be crossed smoothly
        t, info = self.raw(trial, a, b, face="travel", mirror=mirror)
        return Cycle(t, b - a)


class Cycle:
    """One stride (two steps) in place: how far it carries him, and his pose at any share of it."""

    def __init__(self, take, dur):
        self.b, self.n = take.b, take.n
        d = take.h[-1] - take.h[0]
        self.dist = float(np.hypot(d[0], d[2]))
        self.dur = dur
        k = np.arange(take.n) / (take.n - 1)
        h = take.h - np.outer(k, [d[0], 0, d[2]])
        h[:, 1] -= k * (h[-1, 1] - h[0, 1])
        h[:, [0, 2]] -= h[:-1, [0, 2]].mean(0)
        self.h = h
        self.r = {}
        for b in CANON:
            q = take.r[b]
            err = qm(qi(q[-1]), q[0])
            self.r[b] = mix(q, qm(q, np.broadcast_to(err, q.shape)), k)
        self.speed = self.dist / dur

    def at(self, phase):
        """Pose at phase (n,), any numbers (whole part = strides done) -> Take in place, facing +z."""
        x = (np.asarray(phase, float) % 1.0) * (self.n - 1)
        i = np.clip(np.floor(x).astype(int), 0, self.n - 2)
        u = x - i
        t = Take(self.b, len(x))
        t.h = self.h[i] * (1 - u[:, None]) + self.h[i + 1] * u[:, None]
        for k in CANON:
            t.r[k] = mix(self.r[k][i], self.r[k][i + 1], u)
        return t


def along(cycle, s, path, phase0=0.0, stretch=1.0):
    """The cycle run along path(s) -> (x, z, yaw radians) for distances s (n,). stretch: a longer (> 1) stride."""
    x, z, yaw = path(s)
    t = cycle.at(phase0 + np.asarray(s) / (cycle.dist * stretch))
    q = qx([0, 1, 0], yaw)
    h = t.h.copy()
    y = h[:, 1].copy()
    h[:, 1] = 0
    h = qr(q, h) + np.stack([x, np.zeros_like(x), z], -1)
    h[:, 1] = y
    t.h = h
    t.r["hips"] = qm(q, t.r["hips"])
    return t


def line(p, q):
    """A straight path from p to q (x, z), for along()."""
    p, q = np.array(p, float), np.array(q, float)
    u = (q - p) / np.linalg.norm(q - p)
    yaw = np.arctan2(u[0], u[1])
    return lambda s: (p[0] + u[0] * s, p[1] + u[1] * s, np.full(np.shape(s), yaw))
