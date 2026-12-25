"""One man's performance, as numbers (numpy only): the body, how to pose it, how to join pieces.

A celebration is a PERFORMANCE: every man's whole body over a few seconds, made in the scene's own metres,
on one 60-a-second clock, so a run becomes a slide and three men can touch without passing through each other.

  Frame     x and z on the grass, y up. A man with yaw 0 looks along +z; his left is +x.
  Turn      every bone's turn is measured FROM the standing body ("D" = turn in the scene, "r" = turn on top
            of its parent's). Angles: pitch > 0 leans forward, yaw > 0 turns to his left, roll > 0 tilts to his right.
  Body      the average of the six player heads' skeletons, left and right made equal. The game puts a
            performance on the real head's joints when it loads (lib/star/three3d/performanceFit.ts).
"""
import json
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
sys.path[:0] = [os.path.join(ROOT, "tools", "anims3d"), os.path.join(ROOT, "tools", "mocap3d")]
from rig import Rig, CANON, NAMES  # noqa: E402

FPS = 60
G = 9.81
PARENT = {"hips": None, "spine1": "hips", "spine2": "spine1", "spine3": "spine2", "neck": "spine3", "head": "neck"}
for _s in "LR":
    PARENT.update({"sh" + _s: "spine3", "arm" + _s: "sh" + _s, "fore" + _s: "arm" + _s, "hand" + _s: "fore" + _s,
                   "thigh" + _s: "hips", "shin" + _s: "thigh" + _s, "foot" + _s: "shin" + _s, "toe" + _s: "foot" + _s})
KIDS = {k: [c for c in CANON if PARENT[c] == k] for k in CANON}
SOLE = 0.129  # a flat boot: the ankle joint over the grass, the same on all six bodies to 4 mm
ID = np.array([0, 0, 0, 1.0])
RAD = np.pi / 180


# ── turns, whole runs of them at once: arrays (..., 4) as x y z w ─────────
def qm(a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    ax, ay, az, aw = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    bx, by, bz, bw = b[..., 0], b[..., 1], b[..., 2], b[..., 3]
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)


def qi(q):
    return np.asarray(q, float) * np.array([-1, -1, -1, 1.0])


def qn(q):
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


def qr(q, v):
    q, v = np.broadcast_arrays(np.asarray(q, float)[..., :], np.concatenate([np.asarray(v, float), np.zeros(np.shape(v)[:-1] + (1,))], -1))
    u, w, v = q[..., :3], q[..., 3:], v[..., :3]
    t = 2 * np.cross(u, v)
    return v + w * t + np.cross(u, t)


def qx(axis, ang):
    """Turn by ang (radians, any shape) about one axis (3,) or an axis per frame."""
    ang = np.asarray(ang, float)
    axis = np.asarray(axis, float)
    axis = axis / np.linalg.norm(axis, axis=-1, keepdims=True)
    s = np.sin(ang / 2)[..., None]
    return np.concatenate([np.broadcast_to(axis, ang.shape + (3,)) * s, np.cos(ang / 2)[..., None]], -1)


def turn(pitch=0.0, yaw=0.0, roll=0.0):
    """yaw, then pitch, then roll (degrees), in the man's own frame."""
    p, y, r = np.broadcast_arrays(*(np.asarray(v, float) * RAD for v in (pitch, yaw, roll)))
    return qm(qx([0, 1, 0], y), qm(qx([1, 0, 0], p), qx([0, 0, 1], r)))


def qlog(q):
    """A turn as axis × angle (the short way round)."""
    q = np.where(q[..., 3:] < 0, -q, q)
    s = np.linalg.norm(q[..., :3], axis=-1, keepdims=True)
    a = 2 * np.arctan2(s, q[..., 3:])
    return np.where(s > 1e-9, q[..., :3] / np.maximum(s, 1e-9) * a, 2 * q[..., :3])


def qexp(v):
    a = np.linalg.norm(v, axis=-1, keepdims=True)
    return np.concatenate([np.where(a > 1e-9, v / np.maximum(a, 1e-9) * np.sin(a / 2), v / 2), np.cos(a / 2)], -1)


def mix(a, b, w):
    """a at w = 0, b at w = 1, along the shortest turn."""
    w = np.asarray(w, float)[..., None] if np.ndim(w) else w
    return qn(qm(a, qexp(qlog(qm(qi(a), b)) * w)))


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def m2q(c0, c1, c2):
    """The turn whose x, y, z columns are c0, c1, c2 (each (n, 3))."""
    m = np.stack([c0, c1, c2], -1)
    t = m[..., 0, 0] + m[..., 1, 1] + m[..., 2, 2]
    cand = np.stack([
        np.stack([1 + m[..., 0, 0] - m[..., 1, 1] - m[..., 2, 2], m[..., 0, 1] + m[..., 1, 0], m[..., 0, 2] + m[..., 2, 0], m[..., 2, 1] - m[..., 1, 2]], -1),
        np.stack([m[..., 0, 1] + m[..., 1, 0], 1 - m[..., 0, 0] + m[..., 1, 1] - m[..., 2, 2], m[..., 1, 2] + m[..., 2, 1], m[..., 0, 2] - m[..., 2, 0]], -1),
        np.stack([m[..., 0, 2] + m[..., 2, 0], m[..., 1, 2] + m[..., 2, 1], 1 - m[..., 0, 0] - m[..., 1, 1] + m[..., 2, 2], m[..., 1, 0] - m[..., 0, 1]], -1),
        np.stack([m[..., 2, 1] - m[..., 1, 2], m[..., 0, 2] - m[..., 2, 0], m[..., 1, 0] - m[..., 0, 1], 1 + t], -1)], -2)
    best = np.argmax(np.stack([cand[..., k, k] for k in range(4)], -1), -1)
    q = np.take_along_axis(cand, best[..., None, None], -2)[..., 0, :]
    return qn(q)


def fromto(a, b):
    """The shortest turn taking direction a to direction b (one of each)."""
    a, b = unit(a), unit(b)
    return qn(np.concatenate([np.cross(a, b), [1 + float(np.dot(a, b))]]))


def frame(along, front):
    """Axes of a limb: its length, its front (kneecap or elbow point) square to it, and across."""
    u = unit(along)
    f = np.broadcast_to(np.asarray(front, float), u.shape)
    f = unit(f - u * np.sum(f * u, -1, keepdims=True))
    return u, f, np.cross(u, f)


def limb(rest_along, rest_front, along, front):
    """The turn that takes a limb from its rest direction to `along`, its front facing `front`."""
    along = np.atleast_2d(np.asarray(along, float))
    a = m2q(*[np.broadcast_to(v, along.shape) for v in frame(np.asarray(rest_along, float), rest_front)])
    return qm(m2q(*frame(along, front)), qi(a))


# ── curves ───────────────────────────────────────────────────────────────
def keys(ks, t):
    """[(time, value or list), ...] -> smooth values at t (n,). Monotone cubic: never passes a key it should stop at."""
    t = np.asarray(t, float)
    x = np.array([k[0] for k in ks], float)
    y = np.array([np.atleast_1d(k[1]) for k in ks], float)
    d = np.diff(y, axis=0) / np.diff(x)[:, None]
    m = np.zeros_like(y)
    if len(x) > 2:
        h = np.diff(x)[:, None]
        w1, w2 = 2 * h[1:] + h[:-1], h[1:] + 2 * h[:-1]
        same = d[:-1] * d[1:] > 0
        with np.errstate(divide="ignore", invalid="ignore"):
            hm = (w1 + w2) / (w1 / d[:-1] + w2 / d[1:])
        m[1:-1] = np.where(same, hm, 0)
    i = np.clip(np.searchsorted(x, t, "right") - 1, 0, len(x) - 2)
    h = (x[i + 1] - x[i])[:, None]
    u = np.clip((t - x[i])[:, None] / h, 0, 1)
    v = (2 * u**3 - 3 * u**2 + 1) * y[i] + (u**3 - 2 * u**2 + u) * h * m[i] + (3 * u**2 - 2 * u**3) * y[i + 1] + (u**3 - u**2) * h * m[i + 1]
    return v[:, 0] if v.shape[1] == 1 else v


def ramp(t, a, b):
    """0 before a, 1 after b, eased."""
    u = np.clip((np.asarray(t, float) - a) / max(b - a, 1e-9), 0, 1)
    return u * u * (3 - 2 * u)


def spring(x, hz, damp, start=None, kicks=(), fps=FPS):
    """x followed the way a loose limb follows: `hz` how quick, `damp` 1 = no overshoot, 0.4 = loose.
    kicks: [(frame, change of speed)] knocks. x is (n,) or (n, k)."""
    x = np.asarray(x, float)
    y = np.array(x[0] if start is None else start, float)
    v = (x[1] - x[0]) * fps if len(x) > 1 else np.zeros_like(y)
    w = 2 * np.pi * hz
    out, sub = np.empty_like(x), 8
    dt = 1 / (fps * sub)
    kick = {}
    for f, dv in kicks:
        kick[int(f)] = kick.get(int(f), 0) + np.asarray(dv, float)
    for i in range(len(x)):
        a, b = x[max(i - 1, 0)], x[i]
        vx = (b - a) * fps
        if i in kick:
            v = v + kick[i]
        if i:
            for s in range(sub):
                xt = a + (b - a) * (s + 1) / sub
                v = v + dt * (w * w * (xt - y) + 2 * damp * w * (vx - v))
                y = y + dt * v
        out[i] = y
    return out


def speed(p, fps=FPS):
    return np.gradient(np.asarray(p, float), axis=0) * fps


def soften(x, passes=1):
    x = np.array(x, float)
    for _ in range(passes):
        y = x.copy()
        y[1:-1] = (x[:-2] + 2 * x[1:-1] + x[2:]) / 4
        x = y
    return x


# ── the average body ─────────────────────────────────────────────────────
class Body:
    """Bones (offset from the parent at rest) and skin of the average player, and each real body's own."""

    def __init__(self, skin_json):
        if not os.path.exists(skin_json):
            subprocess.run(["npx", "tsx", os.path.join(HERE, "skin.mts"), skin_json], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
        self.skin = json.load(open(skin_json))
        names = NAMES["p3"]
        self.rig = Rig("p3", os.path.join(ROOT, "public", "star", "people3d", "toon-p1.glb"))
        self.restQ = {k: np.array(self.rig.restQ[self.rig.b[k]]) for k in CANON}
        self.own = {b: self.offsets({k: np.array(d["bones"][names[k]]["p"]) for k in CANON}) for b, d in self.skin.items()}
        O = {k: np.mean([o[k] for o in self.own.values()], 0) for k in CANON}
        flip = np.array([-1, 1, 1.0])
        for k in CANON:
            if k[-1] in "LR":
                o = (O[k[:-1] + "L"] + O[k[:-1] + "R"] * flip) / 2 if k[-1] == "L" else None
                if o is not None:
                    O[k], O[k[:-1] + "R"] = o, o * flip
            else:
                O[k][0] = 0
        # the hips bone in the middle of the two hip joints, standing with flat boots
        mid = (O["thighL"] + O["thighR"]) / 2
        for k in KIDS["hips"]:
            O[k] = O[k] - mid
        O["hips"] = np.array([0, SOLE - O["thighL"][1] - O["shinL"][1] - O["footL"][1], 0])
        self.O = O
        self.L = {k: float(np.linalg.norm(O[k])) for k in CANON}
        # hands: along the fingers, out of the palm, towards the thumb (at rest)
        self.hand = {}
        for s in "LR":
            h = [d["hands"][s] for d in self.skin.values()]
            al = unit(np.mean([x["along"] for x in h], 0))
            pa = np.mean([x["palm"] for x in h], 0)
            pa = unit(pa - al * np.dot(pa, al))
            self.hand[s] = dict(along=al, palm=pa, side=np.cross(al, pa))
        self.write_rest()

    def offsets(self, P):
        return {k: P[k] - (P[PARENT[k]] if PARENT[k] else 0) for k in CANON}

    def write_rest(self):
        """The clip file's own skeleton: this average body (the game reads the hips' height and the legs off it)."""
        rig, b = self.rig, self.rig.b
        P = {}
        for k in CANON:
            P[k] = self.O[k] + (P[PARENT[k]] if PARENT[k] else 0)
        for k in CANON:
            p = rig.parent[b[k]]
            pq, ps = rig.restQ[p], rig.restS[p]
            pp = P[PARENT[k]] if PARENT[k] else rig.restP[p]
            local = qr(qi(pq), P[k] - pp) / ps
            rig.T[b[k]] = local
            rig.nodes[b[k]]["translation"] = [round(float(v), 6) for v in local]
        rig.restQ, rig.restP, rig.restS = rig.fk(rig.R, rig.T)
        rig.ankleY = SOLE
        rig.hipsY = float(rig.restP[b["hips"]][1])
        for s in "LR":
            for a, c in (("thigh", "shin"), ("shin", "foot"), ("arm", "fore"), ("fore", "hand")):
                rig.L[a + s] = float(np.linalg.norm(rig.restP[b[c + s]] - rig.restP[b[a + s]]))
                rig.child[a + s] = rig.T[b[c + s]]
        self.restP = P


class Take:
    """n frames of one man: hips place h (n, 3) in the scene, and each bone's turn r on top of its parent's."""

    def __init__(self, body, n):
        self.b, self.n = body, n
        self.h = np.tile(body.O["hips"], (n, 1))
        self.r = {k: np.tile(ID, (n, 1)) for k in CANON}

    def copy(self):
        t = Take(self.b, self.n)
        t.h = self.h.copy()
        t.r = {k: v.copy() for k, v in self.r.items()}
        return t

    def cut(self, i, j):
        t = Take(self.b, j - i)
        t.h = self.h[i:j].copy()
        t.r = {k: v[i:j].copy() for k, v in self.r.items()}
        return t

    def fk(self):
        D, P = {}, {}
        for k in CANON:
            p = PARENT[k]
            if p is None:
                D[k], P[k] = self.r[k], self.h
            else:
                D[k] = qm(D[p], self.r[k])
                P[k] = P[p] + qr(D[p], self.b.O[k])
        return D, P

    def put(self, k, D_world, w=1.0):
        """Give bone k this turn in the scene (by share w), its children riding on it."""
        D, _ = self.fk()
        r = qm(qi(D[PARENT[k]]), D_world) if PARENT[k] else D_world
        self.r[k] = r if np.ndim(w) == 0 and w >= 1 else mix(self.r[k], r, w)

    # ── legs ──
    def leg(self, s, ankle, foot=None, front=None, w=1.0):
        """Ankle joint at `ankle` (scene, (n, 3)), the knee's front towards `front`, the boot turned `foot` (scene)."""
        D, P = self.fk()
        H = P["thigh" + s]
        L1, L2 = self.b.L["shin" + s], self.b.L["foot" + s]
        v = np.asarray(ankle, float) - H
        d = np.clip(np.linalg.norm(v, axis=-1, keepdims=True), 0.3 * (L1 + L2), 0.9985 * (L1 + L2))
        u = unit(v)
        a = np.clip((L1**2 + d**2 - L2**2) / (2 * L1 * d), -1, 1)
        f = qr(D["thigh" + s], np.array([0, 0, 1.0])) if front is None else np.broadcast_to(np.asarray(front, float), u.shape)
        f = unit(f - u * np.sum(f * u, -1, keepdims=True))
        K = H + u * L1 * a + f * L1 * np.sqrt(1 - a * a)
        E = H + u * d
        fD = D["foot" + s] if foot is None else foot
        self.shank(s, K - H, E - K, f, w)
        self.put("foot" + s, fD, w)

    def shank(self, s, thigh_dir, shin_dir, front, w=1.0):
        """Thigh and shin along these directions (scene), the kneecap towards `front`."""
        O = self.b.O
        self.put("thigh" + s, limb(O["shin" + s], [0, 0, 1], thigh_dir, front), w)
        # the shin's front: square to the shin, in the plane the knee bends in
        t, h = unit(thigh_dir), unit(shin_dir)
        fr = np.broadcast_to(np.asarray(front, float), h.shape)
        hinge = np.cross(fr, t)
        self.put("shin" + s, limb(O["foot" + s], [0, 0, 1], h, np.cross(h, unit(hinge))), w)

    def steps(self, only=None, slow=0.5, near=0.05, P=None):
        """When each boot is on the grass: the ball of the foot down and nearly still -> [(side, first, last frame)]"""
        P = P or self.fk()[1]
        n = self.n
        v = np.maximum(np.linalg.norm(soften(speed(self.h[:, [0, 2]]), 8), axis=-1), 0.8)
        done = []
        for s in "LR":
            ball = P["toe" + s]
            still = np.linalg.norm(speed(ball[:, [0, 2]]), axis=-1) < slow * v + 0.25
            down = still & (ball[:, 1] < self.b.restP["toeL"][1] + near)
            if only is not None:
                down &= only
            # short gaps close, short touches go
            i = 0
            while i < n:
                if down[i]:
                    j = i
                    while j + 1 < n and (down[j + 1] or (j + 3 < n and down[j + 2:j + 4].any())):
                        j += 1
                    if j - i >= 3:
                        done.append((s, i, j))
                    i = j + 1
                else:
                    i += 1
        return done

    def plant(self, fade=6, only=None, slow=0.5, near=0.05, heel=True):
        """Boots that meet the grass stay where they landed. While the ball of a foot is down and nearly still it is
        fixed to its spot, the toes flat, the heel free to rise; the leg reaches for it. -> [(side, first, last frame)]"""
        D, P = self.fk()
        n, b = self.n, self.b
        flat = b.restP["toeL"][1]
        done = self.steps(only, slow, near, P)
        for s in "LR":
            ball = P["toe" + s]
            runs = [(i, j) for q, i, j in done if q == s]
            if not runs:
                continue
            fD = D["foot" + s]
            fw = qr(fD, np.array([0, 0, 1.0]))
            yaw = np.unwrap(np.arctan2(fw[:, 0], fw[:, 2]))
            pitch = -np.arcsin(np.clip(fw[:, 1], -1, 1))
            ank, foot = P["foot" + s].copy(), fD.copy()
            w = np.zeros(n)
            want_a, want_f = ank.copy(), foot.copy()
            for i, j in runs:
                m = slice(i, j + 1)
                spot = ball[m][: max(2, (j - i) // 2 + 1)].mean(0)
                y0 = np.median(yaw[m])
                lift = np.maximum(pitch[m], 0) if heel else np.zeros(j - i + 1)
                lift = np.maximum.accumulate(soften(lift, 1)) if (j - i) < 40 else soften(lift, 2)
                q = qm(qx([0, 1, 0], np.full(j - i + 1, y0)), qx([1, 0, 0], lift))
                want_f[m] = q
                want_a[m] = np.array([spot[0], flat, spot[2]]) - qr(q, b.O["toe" + s])
                w[m] = 1
            # what the plant changed fades out either side, so nothing jumps
            da, df = want_a - ank, qlog(qm(want_f, qi(foot)))
            oa, of, tot = np.zeros((n, 3)), np.zeros((n, 3)), np.zeros(n)
            for i, j in runs:
                t = np.arange(n)
                k = np.where(t < i, ramp(t, i - fade, i), np.where(t > j, 1 - ramp(t, j, j + fade), 1.0))
                hold = np.clip(t, i, j)
                oa += k[:, None] * da[hold]
                of += k[:, None] * df[hold]
                tot += k
            c = np.maximum(tot, 1)[:, None]
            self.leg(s, ank + oa / c, qm(qexp(of / c), foot))
            # the toes lie flat while the heel comes up
            D2, _ = self.fk()
            lev = qx([0, 1, 0], yaw)
            tw = np.zeros(n)
            for i, j in runs:
                t = np.arange(n)
                tw = np.maximum(tw, np.where(t < i, ramp(t, i - 3, i), np.where(t > j, 1 - ramp(t, j, j + 4), 1.0)))
            for i, j in runs:
                lev[i:j + 1] = qx([0, 1, 0], np.full(j - i + 1, np.median(yaw[i:j + 1])))
            r = qm(qi(D2["foot" + s]), lev)
            self.r["toe" + s] = mix(self.r["toe" + s], r, tw)
        return done

    def over(self, runs, high=0.075, before=9, which="toon-p1"):
        """A boot on its way to the grass comes DOWN on it: captured runs let the heel skim the last few frames. runs:
        plant()'s list (side, first frame down, last); the boot is held over a height that falls to 0 as it lands."""
        on = self.on(which)
        f = np.arange(self.n)
        for s in "LR":
            need = np.zeros(self.n)
            for sd, i, j in runs:
                if sd == s and i > 1:
                    k = np.clip((i - f) / before, 0, 1)
                    # only on the way to this one, never while the same boot is still on the grass from the step before
                    last = max([b for q, a, b in runs if q == s and b < i], default=-99)
                    free = np.clip((f - last - 1) / 5, 0, 1)
                    need = np.maximum(need, np.where(f < i, high * np.sin(k * np.pi / 2) * free, 0))
            up = np.maximum(need - self.low(["foot" + s, "toe" + s], which, on=on), 0) * (need > 0)
            if up.max() < 1e-3:
                continue
            up = np.minimum(soften(up, 3), up + .01) * np.where(need > 0, 1, 0)
            D, P = self.fk()
            self.leg(s, P["foot" + s] + np.stack([0 * up, up, 0 * up], -1), D["foot" + s])
        return self

    def crossed(self, which="toon-p1", gap=0.006, cell=0.02):
        """How far the two legs must still move apart, across him, for nothing below the knees to be inside the other
        leg (m, (n,)), on the real skin. -> that, and his own left on the grass (n, 3)."""
        S = self.b.surface(which)
        low = S["x"][:, 1] < S["rest"]["shinL"][1] - 0.09
        on = self.on(which)
        fw = qr(on[0]["hips"], np.array([0, 0, 1.0]))
        yaw = soften(np.unwrap(np.arctan2(fw[:, 0], fw[:, 2])), 30)
        left, front = np.stack([np.cos(yaw), 0 * yaw, -np.sin(yaw)], -1), np.stack([np.sin(yaw), 0 * yaw, np.cos(yaw)], -1)
        pts = {}
        for s in "LR":
            parts = [k + s for k in ("shin", "foot", "toe")]
            keep = low[np.isin(S["main"], [CANON.index(k) for k in parts])]
            pts[s] = self.skin(which, parts, on=on)[:, keep] - self.h[:, None]
        need = np.zeros(self.n)
        for f in range(self.n):
            g = {}
            for s in "LR":
                q = pts[s][f]
                g[s] = (q @ left[f], np.floor(q @ front[f] / cell).astype(int) + 200, np.floor(q[:, 1] / cell).astype(int) + 200)
            inner = np.full((400, 400), np.inf)
            np.minimum.at(inner, (g["L"][1], g["L"][2]), g["L"][0])
            a, x, y = g["R"]
            d = max((a - inner[x + i, y + j]).max() for i in (-1, 0, 1) for j in (-1, 0, 1))
            need[f] = max(0.0, d + gap)
        return np.where(np.isfinite(need), need, 0), left

    def apart(self, track=0.66, stand=1.18, which=None, passes=6):
        """No boot or shin goes into the other leg (RUL-3D-005), and no run lands on one line. The captured men are
        slimmer than ours, so (as lib/star/three3d/stride.ts does for the walking and running loops) every step
        lands at least `track` of the hips' width apart, and the leg swinging past goes round the standing one.
        On both feet (a landing, standing) they are `stand` of it apart: nobody comes down with his heels together.
        A boot on the grass is moved for the whole of its step: it still never slides. Your own player can have any of
        the six bodies, so the legs must clear on all of them (which: only these)."""
        bodies = [which] if isinstance(which, str) else list(which or self.b.skin)
        n, sg = self.n, {"L": 1.0, "R": -1.0}
        t = np.arange(n)
        steps = self.steps()
        _, left = self.crossed(bodies[0])
        P0 = self.fk()[1]
        on_grass = {s: np.zeros(n, bool) for s in "LR"}
        for s, i, j in steps:
            on_grass[s][i:j + 1] = True
        wide = []                                       # how far out each step is moved
        for s, i, j in steps:
            d = sg[s] * ((P0["foot" + s] - self.h) * left)[i:j + 1].sum(-1).mean()
            two = on_grass["R" if s == "L" else "L"][i:j + 1].mean() > 0.55 and j - i > 14
            wide.append(max(0.0, (stand if two else track) * self.b.O["thighL"][0] - d))
        down = {s: np.zeros(n) for s in "LR"}
        for s, i, j in steps:
            down[s] = np.maximum(down[s], np.where(t < i, ramp(t, i - 4, i), np.where(t > j, 1 - ramp(t, j, j + 4), 1.0)))
        air = {s: np.zeros(n) for s in "LR"}
        start = self.copy()
        for turn_ in range(passes):
            self.r = {k: v.copy() for k, v in start.r.items()}
            D, P = self.fk()
            for s in "LR":
                mine = [(i, j, left[(i + j) // 2] * sg[s] * w) for (q, i, j), w in zip(steps, wide) if q == s]
                move = np.zeros((n, 3))
                for k, (i, j, v) in enumerate(mine):
                    if k == 0:
                        move[:i] = v
                    move[i:j + 1] = v
                    e, nxt = (mine[k + 1][0], mine[k + 1][2]) if k + 1 < len(mine) else (n, v)
                    move[j + 1:e] = v + (nxt - v) * ramp(t[j + 1:e], j, e)[:, None]
                # a leg in the air is moved only as far as under its own hip: never swung out wide
                far = np.linalg.norm(move, axis=-1)
                room = np.clip(1.05 * self.b.O["thighL"][0] - sg[s] * ((P["foot" + s] - self.h) * left).sum(-1), 0, None)
                less = soften(np.minimum(1, room / np.maximum(far, 1e-4)), 4)
                move = move * np.maximum(less, down[s])[:, None]
                move = move + left * (sg[s] * air[s])[:, None]
                if np.abs(move).max() > 1e-4:
                    self.leg(s, P["foot" + s] + move, D["foot" + s])
            if turn_ == passes - 1:
                break
            need = np.max([self.crossed(w)[0] for w in bodies], 0)
            if need.max() < 0.002:
                break
            free = {s: 1 - down[s] for s in "LR"}
            both = free["L"] + free["R"]
            for s in "LR":
                o = "R" if s == "L" else "L"
                e = need * np.where(both > 0.15, free[s] / np.maximum(both, 0.15), 0)
                k = np.max([np.roll(e, q) for q in range(-3, 4)], 0)
                air[s] = air[s] + np.minimum(soften(k, 5), k) * free[s]
                # both boots on the grass: the two steps themselves are too close
                for q, (z, i, j) in enumerate(steps):
                    if z == s:
                        m = need[i:j + 1] * (down[o][i:j + 1] > 0.9)
                        wide[q] += 0.5 * float(m.max(initial=0))
        return self

    def weight(self, dh=0.0, tilt=None, only=None):
        """Shift his weight: hips moved by dh (scene, (n, 3)) and turned by `tilt` (his own frame), boots staying put."""
        D, P = self.fk()
        ank = {s: P["foot" + s] for s in "LR"}
        foot = {s: D["foot" + s] for s in "LR"}
        front = {s: qr(D["thigh" + s], np.array([0, 0, 1.0])) for s in "LR"}
        self.h = self.h + dh
        if tilt is not None:
            self.r["hips"] = qm(self.r["hips"], tilt)
        for s in "LR":
            self.leg(s, ank[s], foot[s], front[s])
        return self

    def bend(self, pitch=0.0, yaw=0.0, roll=0.0, head=0.0):
        """Lay an extra bend over the back (degrees, shared by its three joints) and `head` over the neck and head."""
        for i, f in zip((1, 2, 3), (0.3, 0.35, 0.35)):
            k = f"spine{i}"
            self.r[k] = qm(self.r[k], turn(np.asarray(pitch) * f, np.asarray(yaw) * f, np.asarray(roll) * f))
        if np.ndim(head) or head:
            for k, f in (("neck", 0.4), ("head", 0.6)):
                self.r[k] = qm(self.r[k], turn(np.asarray(head) * f, 0, 0))
        return self

    def face(self, target, w=1.0, most=70.0, share=0.45):
        """Turn the head (and a little of the neck) to look at a place (scene, (3,) or (n, 3)), by share w."""
        D, P = self.fk()
        eyes = P["head"] + qr(D["head"], np.array([0, 0.08, 0.08]))
        v = unit(np.broadcast_to(np.asarray(target, float), eyes.shape) - eyes)
        C = D["spine3"]
        l = qr(qi(C), v)
        yaw = np.arctan2(l[:, 0], l[:, 2]) / RAD
        pitch = -np.arcsin(np.clip(l[:, 1], -1, 1)) / RAD
        yaw, pitch = np.clip(yaw, -most, most), np.clip(pitch, -45, 45)
        want = {"neck": turn(pitch * share, yaw * share, 0), "head": turn(pitch * (1 - share), yaw * (1 - share), 0)}
        for k, q in want.items():
            self.r[k] = mix(self.r[k], q, np.broadcast_to(np.asarray(w, float), (self.n,)))
        return self

    def clear(self, which="toon-p1", floor=0.0, only=None):
        """No boot under the grass: the ankle comes up by whatever is below `floor`."""
        on = self.on(which)
        for s in "LR":
            lo = self.low(["foot" + s, "toe" + s], which, on=on)
            up = np.maximum(floor - lo, 0)
            if only is not None:
                up = up * only
            if up.max() < 1e-4:
                continue
            up = np.maximum(up, soften(up, 3))
            D, P = self.fk()
            self.leg(s, P["foot" + s] + np.stack([0 * up, up, 0 * up], -1), D["foot" + s])

    # ── arms ──
    def arm(self, s, out, up, swivel=0.0, bend=0.0, palm=None, twist=0.0, wrist=0.0, side=0.0, w=1.0, world_dir=None, carry=0.35):
        """The arm from the chest: `out` 0 = straight out to his side, 90 = straight in front, -40 = behind;
        `up` -90 = hanging, 0 = level, 90 = overhead (degrees, (n,) or a number). swivel: the elbow point turned
        about the arm. bend: the elbow. palm: a direction in the scene the palm should face (the forearm and wrist
        share the twist), or twist degrees. wrist > 0 bends the hand back. world_dir: the upper arm's direction in
        the scene instead of out / up. carry: how much the collarbone lifts with a raised arm."""
        n, b = self.n, self.b
        sg = 1.0 if s == "L" else -1.0
        A = lambda v: np.broadcast_to(np.asarray(v, float), (n,)) * RAD
        D, _ = self.fk()
        C = D["spine3"]
        if world_dir is None:
            o, e = A(out), A(up)
            u = np.stack([sg * np.cos(e) * np.cos(o), np.sin(e), np.cos(e) * np.sin(o)], -1)
        else:
            u = qr(qi(C), unit(world_dir))
        # the collarbone gives: up with a raised arm, forward or back with a reaching one
        lift = np.clip(np.arcsin(np.clip(u[:, 1], -1, 1)) / RAD + 25, 0, 90) * carry
        fwd = np.clip(u[:, 2], -1, 1) * 14 * min(1.0, carry / 0.35)
        self.r["sh" + s] = mix(self.r["sh" + s], turn(0, -sg * fwd, sg * lift), w)
        D, _ = self.fk()
        # (the arm's direction stays where it was asked for: only the shoulder joint has moved)
        el = np.array([0, -0.35, -1.0])
        e0 = unit(el - u * np.sum(el * u, -1, keepdims=True))
        e0 = qr(qx(u, A(swivel) * sg), e0)
        f = A(bend)[:, None]
        fw = np.cos(f) * u - np.sin(f) * e0
        fe = np.cos(f) * e0 + np.sin(f) * u
        O, back = b.O, [0, 0, -1]
        self.put("arm" + s, limb(O["fore" + s], back, qr(C, u), qr(C, e0)), w)
        FD = limb(O["hand" + s], back, qr(C, fw), qr(C, fe))
        H = b.hand[s]
        W = qr(C, fw)
        if palm is not None:
            now = qr(FD, H["palm"])
            want = np.broadcast_to(np.asarray(palm, float), now.shape)
            pa, pb = unit(now - W * np.sum(now * W, -1, keepdims=True)), unit(want - W * np.sum(want * W, -1, keepdims=True))
            tw = np.arctan2(np.sum(np.cross(pa, pb) * W, -1), np.sum(pa * pb, -1))
            tw = np.unwrap(tw)
            tw = np.clip(tw - 2 * np.pi * np.round(np.median(tw) / (2 * np.pi)), -100 * RAD, 100 * RAD)
        else:
            tw = A(twist) * sg
        self.put("fore" + s, qm(qx(W, tw * 0.55), FD), w)
        hD = qm(qx(W, tw), FD)
        hD = qm(hD, qm(qx(H["side"], -A(wrist)), qx(H["palm"], A(side) * sg)))
        self.put("hand" + s, hD, w)

    def reach(self, s, wrist, pole, palm=None, along=None, w=1.0, soft=0.985):
        """The wrist at `wrist` (scene, (n, 3)), the elbow bending towards `pole` (a direction in the scene).
        along / palm: the way the fingers lie and the palm faces (scene). What it cannot reach it leaves short."""
        b, n = self.b, self.n
        D, P = self.fk()
        H = P["arm" + s]
        L1, L2 = b.L["fore" + s], b.L["hand" + s]
        v = np.asarray(wrist, float) - H
        d = np.clip(np.linalg.norm(v, axis=-1, keepdims=True), 0.32 * (L1 + L2), soft * (L1 + L2))
        u = unit(v)
        a = np.clip((L1**2 + d**2 - L2**2) / (2 * L1 * d), -1, 1)
        f = np.broadcast_to(np.asarray(pole, float), u.shape)
        f = unit(f - u * np.sum(f * u, -1, keepdims=True))
        K = u * L1 * a + f * L1 * np.sqrt(1 - a * a)
        au, fu = unit(K), unit(u * d - K)
        e0 = unit(f - au * np.sum(f * au, -1, keepdims=True))
        fe = np.cross(np.cross(au, e0), fu)
        self.put("arm" + s, limb(b.O["fore" + s], [0, 0, -1], au, e0), w)
        FD = limb(b.O["hand" + s], [0, 0, -1], fu, fe)
        R = b.hand[s]
        if palm is None:
            self.put("fore" + s, FD, w)
            return
        al = np.broadcast_to(np.asarray(along, float), fu.shape) if along is not None else fu
        pa = np.broadcast_to(np.asarray(palm, float), fu.shape)
        HD = limb(R["along"], R["palm"], al, pa)
        # the forearm turns with the hand as far as it can (a wrist only bends)
        pa0, pa1 = qr(FD, R["palm"]), qr(HD, R["palm"])
        x, y = unit(pa0 - fu * np.sum(pa0 * fu, -1, keepdims=True)), unit(pa1 - fu * np.sum(pa1 * fu, -1, keepdims=True))
        tw = np.unwrap(np.arctan2(np.sum(np.cross(x, y) * fu, -1), np.sum(x * y, -1)))
        tw = np.clip(tw - 2 * np.pi * np.round(np.median(tw) / (2 * np.pi)), -95 * RAD, 95 * RAD)
        self.put("fore" + s, qm(qx(fu, tw * 0.6), FD), w)
        self.put("hand" + s, HD, w)

    def swing(self, s, dir_world, w=1.0):
        """Only the upper arm's direction in the scene, everything below it riding along."""
        D, _ = self.fk()
        k = "arm" + s
        cur = unit(qr(D[k], self.b.O["fore" + s]))
        want = unit(dir_world)
        ax = np.cross(cur, want)
        sn = np.linalg.norm(ax, axis=-1)
        ang = np.arctan2(sn, np.sum(cur * want, -1))
        q = qx(np.where(sn[:, None] > 1e-6, ax, [1.0, 0, 0]), ang * w)
        self.put(k, qm(q, D[k]))

    # ── joining ──
    def then(self, i, other, settle=0.22, slow=None):
        """This take to frame i, then `other` (same clock), what is different at i dying away smoothly:
        place, turn AND speed carry over, so a join never shows. slow: {bone: its own settle}."""
        a, c, n = self, other, other.n
        out = other.copy()
        out.h[:i] = a.h[:i]
        t = (np.arange(n) - i) / FPS
        t = np.maximum(t, 0)

        def fade(x0, v0, T):
            k = 5.0 / T
            return ((x0 + (v0 + k * x0) * t[:, None]) * np.exp(-k * t)[:, None])
        for k in CANON:
            T = (slow or {}).get(k, settle)
            q0, q1 = a.r[k][i], a.r[k][i - 1]
            o0, o1 = qlog(qm(q0, qi(c.r[k][i]))), qlog(qm(q1, qi(c.r[k][i - 1])))
            off = fade(o0, (o0 - o1) * FPS, T)
            r = qn(qm(qexp(off), c.r[k]))
            r[:i] = a.r[k][:i]
            out.r[k] = r
        x0, x1 = a.h[i] - c.h[i], a.h[i - 1] - c.h[i - 1]
        off = fade(x0, (x0 - x1) * FPS, settle)
        out.h[i:] = c.h[i:] + off[i:]
        return out

    # ── the real skin ──
    def on(self, which):
        """The same performance on one real head's own joints, as the game puts it there (performanceFit.ts):
        the hip joints where they were asked for, every limb pointing where it was asked to point."""
        O = self.b.own[which]
        mid = (O["thighL"] + O["thighR"]) / 2
        legs = lambda o: sum(np.linalg.norm(o[k + s]) for k in ("shin", "foot") for s in "LR")
        D, P = {}, {}
        for k in CANON:
            p = PARENT[k]
            if p is None:
                D[k] = self.r[k]
                h = self.h.copy()
                h[:, 1] = SOLE + (h[:, 1] - SOLE) * legs(O) / legs(self.b.O)
                P[k] = h - qr(D[k], mid)
                continue
            D[k] = qm(D[p], self.r[k])
            P[k] = P[p] + qr(D[p], O[k])
            if k.startswith("thigh"):
                c = "shin" + k[-1]
                fix = fromto(O[c], self.b.O[c])
                D[k + "+"] = D[k]
                D[k] = qm(D[k], fix)
            elif k.startswith("shin"):
                D[k] = qm(D["thigh" + k[-1] + "+"], self.r[k])
        return {k: v for k, v in D.items() if not k.endswith("+")}, P

    def skin(self, which="toon-p1", parts=None, frames=None, on=None):
        """Where one real head's skin is, as the game bends it (every point hangs on up to four bones):
        (frames, points, 3). parts: only the points that hang mostly on these bones. on: a self.on(which) to reuse."""
        D, P = on or self.on(which)
        S = self.b.surface(which)
        pick = np.arange(len(S["x"])) if parts is None else np.flatnonzero(np.isin(S["main"], [CANON.index(k) for k in parts]))
        fr = np.arange(self.n) if frames is None else np.asarray(frames)
        at = np.full(len(S["x"]), -1)
        at[pick] = np.arange(len(pick))
        out = np.zeros((len(fr), len(pick), 3))
        for k in CANON:
            i, w = S["on"][k]
            m = at[i] >= 0
            if not m.any():
                continue
            i, w = i[m], w[m]
            out[:, at[i]] += w[None, :, None] * (P[k][fr][:, None] + qr(D[k][fr][:, None], np.broadcast_to(S["x"][i] - S["rest"][k], (len(fr), len(i), 3))))
        return out

    def mark(self, rest, parts, which="toon-p1"):
        """A spot on his skin (given as a place on the standing body), through the whole take -> place, facing (n, 3)."""
        S = self.b.surface(which)
        ok = np.isin(S["main"], [CANON.index(k) for k in parts])
        d = ((S["x"] - np.asarray(rest)) ** 2).sum(1) + np.where(ok, 0, 9)
        near = np.argsort(d)[:14]
        on = self.on(which)
        pos = np.zeros((self.n, 3))
        nor = np.zeros((self.n, 3))
        for i in near:
            for k in CANON:
                j, w = S["on"][k]
                a = np.flatnonzero(j == i)
                if len(a):
                    pos += w[a[0]] / len(near) * (on[1][k] + qr(on[0][k], np.broadcast_to(S["x"][i] - S["rest"][k], (self.n, 3))))
            nor += qr(on[0][CANON[S["main"][i]]], np.broadcast_to(S["n"][i], (self.n, 3)))
        return pos, unit(nor)

    def hold(self, s, spot, nor, along, pole, w=1.0, gap=0.024, palm=0.088, press=None):
        """The palm on a spot of somebody's skin: fingers `along` (scene), the elbow towards `pole`. gap: palm to skin."""
        al = np.broadcast_to(np.asarray(along, float), spot.shape)
        al = unit(al - nor * np.sum(al * nor, -1, keepdims=True))
        g = gap if press is None else gap + np.asarray(press)[:, None]
        self.reach(s, spot + nor * g - al * palm, pole, palm=-nor, along=al, w=w)

    def low(self, parts, which="toon-p1", frames=None, on=None):
        """The lowest skin of these parts, per frame (m over the grass)."""
        return self.skin(which, parts, frames, on)[..., 1].min(1)


def _surface(self, which):
    """One body's skin at rest: places x, facings n, the bone each point hangs on most (main, an index into CANON),
    each bone's points and shares (on), and the bones' rest places. Fingers count with their hand."""
    cache = self.__dict__.setdefault("_surf", {})
    if which not in cache:
        d = self.skin[which]
        n2c = {n: k for k, n in NAMES["p3"].items()}
        def canon(n):
            if n in n2c:
                return n2c[n]
            for s, w in (("L", "Left"), ("R", "Right")):
                if n.startswith(w + "Hand"):
                    return "hand" + s
                if n.startswith(w + "Toe"):
                    return "toe" + s
            return "head"
        bone = [CANON.index(canon(n)) for n in d["names"]]
        rows = d["skin"]
        x = np.array([r[:3] for r in rows])
        nn = np.array([r[3:6] for r in rows])
        W = np.zeros((len(rows), len(CANON)))
        for i, r in enumerate(rows):
            for j in range(6, len(r), 2):
                W[i, bone[int(r[j])]] += r[j + 1]
        W /= W.sum(1, keepdims=True)
        rest = {k: np.array(d["bones"][NAMES["p3"][k]]["p"]) for k in CANON}
        on = {k: (np.flatnonzero(W[:, c] > 0), W[W[:, c] > 0, c]) for c, k in enumerate(CANON)}
        cache[which] = dict(x=x, n=nn, main=W.argmax(1), on=on, rest=rest)
    return cache[which]


Body.surface = _surface


def inside(pts, skin, nor, reach=0.09, cell=0.05):
    """How deep each point is inside a skin (m, 0 = outside): against the nearest skin point's own facing.
    pts (m, 3); skin, nor (k, 3). Quick, for one pair of men at one moment."""
    pts, skin = np.asarray(pts), np.asarray(skin)
    lo, hi = pts.min(0) - reach, pts.max(0) + reach
    near = np.all((skin > lo) & (skin < hi), 1)
    skin, nor = skin[near], nor[near]
    out = np.zeros(len(pts))
    if not len(skin):
        return out
    sel = np.flatnonzero(np.all((pts > skin.min(0) - 0.001) & (pts < skin.max(0) + 0.001), 1))
    for a in range(0, len(sel), 400):
        i = sel[a:a + 400]
        d2 = ((pts[i][:, None] - skin[None]) ** 2).sum(-1)
        j = np.argpartition(d2, 6, 1)[:, :6]
        v = pts[i][:, None] - skin[j]
        dd = -(v * nor[j]).sum(-1)
        ok = (dd > 0).mean(1) > 0.8
        dist = np.sqrt(np.take_along_axis(d2, j, 1).min(1))
        out[i] = np.where(ok & (dist < reach), np.minimum(dist, np.abs(dd).min(1) + 0.02), 0)
    return out


def touch(men, frames, which=None, every=2):
    """The deepest any two of these takes are inside each other -> [(mm, frame, who, whose part, whom, part)], deepest first."""
    which = which or ["toon-p1"] * len(men)
    ons = [m.on(w) for m, w in zip(men, which)]
    res = []
    for f in frames:
        S = []
        for m, w, on in zip(men, which, ons):
            sf = m.b.surface(w)
            q = np.stack([on[0][k][f] for k in CANON])[sf["main"]]
            S.append((m.skin(w, frames=[f], on=on)[0], qr(q, sf["n"]), sf["main"]))
        for a in range(len(men)):
            for b in range(len(men)):
                if a == b:
                    continue
                if np.linalg.norm(men[a].h[f] - men[b].h[f]) > 2.2:
                    continue
                d = inside(S[a][0][::every], S[b][0], S[b][1])
                if d.max() > 0.004:
                    i = int(d.argmax())
                    j = int(((S[b][0] - S[a][0][::every][i]) ** 2).sum(1).argmin())
                    res.append((round(float(d.max()) * 1000), f, a, CANON[S[a][2][::every][i]], b, CANON[S[b][2][j]]))
    return sorted(res, reverse=True)
