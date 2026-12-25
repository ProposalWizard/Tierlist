"""Real motion capture onto the average body (CMU, free to use: public/star/anims3d/LICENSE-mocap.txt).

A run is kept as one stride cycle and laid along a path by DISTANCE, so a planted boot stays where it is
however fast he goes. A one-off (a stop, a jump) is kept whole, its floor at y = 0.
"""
import numpy as np

import make
from body import CANON, FPS, PARENT, RAD, Take, mix, qi, qlog, qm, qn, qr, qx, unit
from retarget import Retarget, Source, solve_clip, find_cycle


# CMU's files all say 120 pictures a second. These subjects were filmed at 60: read at 120 their jumps fall four times
# too fast (measured: 34 to 68 m/s2 in the air where everyone falls at 9.8; every other trial used here is right).
CLOCK = {"75": 60, "143": 60}


class Captures:
    def __init__(self, body, folder):
        self.b, self.dir = body, folder

    def motion(self, trial):
        mo = make.motion(self.dir, trial)
        mo.fps = CLOCK.get(trial.split("_")[0], mo.fps)
        return mo

    def raw(self, trial, t0, t1, face="start", mirror=False, rate=1.0, lock=True, face_t=None, turn=0.0, **kw):
        """A cut of one trial, 60 a second -> (Take, info). He starts at the origin, facing +z as `face` says."""
        mo = self.motion(trial)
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
        mo = self.motion(trial)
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


def turned(take, yaw, at=(0.0, 0.0), frame=0):
    """The whole take turned about the upright and moved so that at `frame` his hips are over `at` (x, z)."""
    t = take.copy()
    q = qx([0, 1, 0], np.array(float(yaw)))
    y = t.h[:, 1].copy()
    h = qr(q, np.stack([t.h[:, 0], 0 * y, t.h[:, 2]], -1))
    h += np.array([at[0], 0, at[1]]) - np.array([h[frame, 0], 0, h[frame, 2]])
    h[:, 1] = y
    t.h = h
    t.r["hips"] = qm(np.broadcast_to(q, t.r["hips"].shape), t.r["hips"])
    return t


def spread(take, start, n):
    """The take on the scene's clock: its first frame at `start`, its last one held to the end (n frames)."""
    i = np.clip(np.arange(n) - start, 0, take.n - 1)
    t = Take(take.b, n)
    t.h = take.h[i]
    t.r = {k: v[i] for k, v in take.r.items()}
    return t


def match(cycle, take, i=3):
    """The share of the stride at which the cycle looks most like frame i of `take` (legs, and the way they swing)."""
    ph = np.arange(0, 1, 1 / 120)
    legs = ["thighL", "thighR", "shinL", "shinR"]
    a, b = cycle.at(ph), cycle.at(ph + 2 / FPS / cycle.dur)
    e = np.zeros(len(ph))
    for k in legs:
        e += np.linalg.norm(qlog(qm(a.r[k], qi(np.broadcast_to(take.r[k][i], a.r[k].shape)))), axis=-1)
        e += np.linalg.norm(qlog(qm(b.r[k], qi(np.broadcast_to(take.r[k][i + 2], a.r[k].shape)))), axis=-1)
    return float(ph[e.argmin()])


def run_to(cycle, stop, n, still, at, yaw, v, stretch=1.0, curve=0.0, i=4, settle=0.24):
    """A man who runs in and pulls up: `cycle` at v m/s, then the captured stop, standing still at frame `still`
    with his hips over `at`, facing yaw (radians). curve: he comes in on a bend (degrees of turn over the run)."""
    sp = np.linalg.norm(np.gradient(stop.h[:, [0, 2]], axis=0), axis=-1) * FPS
    m = int(np.flatnonzero(sp > 0.18)[-1]) + 1
    fw = qr(stop.r["hips"][m:m + 1], np.array([0, 0, 1.0]))[0]
    tk = turned(stop, yaw - np.arctan2(fw[0], fw[2]), at, min(m, stop.n - 1))
    start = still - m
    b = spread(tk, start, n)
    j = start + i
    go = unit(b.h[j + 3, [0, 2]] - b.h[j, [0, 2]])
    ph = match(cycle, tk, i)
    d = (np.arange(n) - j) / FPS * v
    # back along the way he came, bending if asked
    ang = np.arctan2(go[0], go[1]) - curve * RAD * np.clip(-d / max(-d[0], 1e-6), 0, 1) ** 1.5
    step = np.stack([np.sin(ang), np.cos(ang)], -1) * v / FPS
    P = np.zeros((n, 2))
    P[j] = b.h[j, [0, 2]]
    for k in range(j - 1, -1, -1):
        P[k] = P[k + 1] - step[k]
    for k in range(j + 1, n):
        P[k] = P[k - 1] + step[k]
    a = along(cycle, d, lambda s: (P[:, 0], P[:, 1], ang), ph, stretch)
    off = b.h[j, [0, 2]] - a.h[j, [0, 2]]
    a.h[:, [0, 2]] += off
    return a.then(j, b, settle=settle), start
