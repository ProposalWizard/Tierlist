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

    def skin(self, which="toon-p1", parts=None, every=1):
        """Where one real head's skin is: {bone: (n, m, 3)}."""
        D, P = self.on(which)
        out = {}
        for k in parts or CANON:
            s = self.b.points(which, k)[::every, :3]
            out[k] = P[k][:, None] + qr(D[k][:, None], np.broadcast_to(s, (self.n,) + s.shape))
        return out

    def low(self, parts, which="toon-p1", every=1):
        """The lowest skin of these parts, per frame (m over the grass)."""
        return np.min([v[..., 1].min(1) for v in self.skin(which, parts, every).values()], 0)


def _points(self, which, k):
    """Skin points of one body on one bone, the fingers counted with their hand: (m, 6) place and facing."""
    cache = self.__dict__.setdefault("_pts", {})
    if (which, k) not in cache:
        B = self.skin[which]["bones"]
        n = NAMES["p3"][k]
        own = np.array(B[n]["p"])
        rows = [np.array(B[n]["pts"], float).reshape(-1, 6)]
        if k.startswith("hand"):
            for m, d in B.items():
                if m.startswith(n) and m != n and d["pts"]:
                    q = np.array(d["pts"], float).reshape(-1, 6)
                    q[:, :3] += np.array(d["p"]) - own
                    rows.append(q)
        cache[(which, k)] = np.concatenate(rows)
    return cache[(which, k)]


Body.points = _points
