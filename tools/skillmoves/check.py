"""The checks every move must pass, measured on the real match man (his skin, not a stick figure).

  touch     at every touch the boot's skin is within 2 cm of the ball (0 = just meeting it)
  ball      the ball is never inside a boot, a leg or the grass
  inside    no body part inside another (the same volumes and the same limits as tools/motionref/body_overlap.mts;
            the folds skin always makes at a hip, a knee or an armpit are that tool's named exceptions)
  slide     a foot that carries weight stays put on the grass
  grass     no boot under the grass, none held up over it while it should be standing on it; no other part of him more
            than 3 cm into it (a hand pressed down, a hip he slides on), and a man who lies down is on it, not over it
  reach     no leg is asked to be longer than it is (that would stretch it or drag the foot)
  turn      no bone turns more than 60 degrees in one frame at 60 a second, and none jumps
"""
import numpy as np
from body import BR, qrot, qmul, qinv, qmat

LIMIT = dict(touch=2.0, ball=1.2, slide=2.0, grass=1.6, press=3.0, reach=0.6, turn=60.0)
# tools/motionref/overlap_exceptions.json: folds of skin at a joint, on today's bodies (cm)
FOLD = {"thigh+torso": 17.2, "thighL+thighR": 10.5, "shin+thigh": 8.3, "torso+upperarm": 20.8, "forearm+hand": 6.3, "forearm+upperarm": 6.3, "foot+shin": 8.3}
TOL = 0.8                        # cm: deeper than this is an overlap


def part_of(n):
    s = "L" if n.startswith("Left") else "R" if n.startswith("Right") else ""
    b = n.replace("Left", "").replace("Right", "")
    if n.lower().startswith("head"):
        return "head"
    if s:
        if b.startswith("Hand"):
            return "hand" + s
        for k, v in (("ForeArm", "forearm"), ("Arm", "upperarm"), ("UpLeg", "thigh"), ("Leg", "shin")):
            if b == k:
                return v + s
        if b.startswith("Foot") or b.startswith("Toe"):
            return "foot" + s
    return "torso"


class Solid:
    """The body's parts as solids at rest: tubes for limbs, slices for the trunk, an egg for the head."""

    def __init__(self, bd):
        self.bd = bd
        P = bd.g["P"].astype(float)
        self.part = np.array([part_of(n) for n in bd.dom])
        rp = {n: bd.fk({}, bd.T[bd.b["hips"]][None], all_nodes=True)[1][i][0] for i, n in enumerate(bd.names)}
        self.zone = {}
        adj = lambda a, b, j, z: self.zone.__setitem__("+".join(sorted((a, b))), (j, z))
        adj("head", "torso", "Head", 0.06)
        self.vol = {}
        for s, n in (("L", "Left"), ("R", "Right")):
            adj("torso", "upperarm" + s, n + "Arm", 0.15)
            adj("upperarm" + s, "forearm" + s, n + "ForeArm", 0.07)
            adj("forearm" + s, "hand" + s, n + "Hand", 0.05)
            adj("torso", "thigh" + s, n + "UpLeg", 0.13)
            adj("thigh" + s, "shin" + s, n + "Leg", 0.08)
            adj("shin" + s, "foot" + s, n + "Foot", 0.07)
            for p, a, b, ext in (("upperarm", "Arm", "ForeArm", 0), ("forearm", "ForeArm", "Hand", 0), ("hand", "Hand", "HandMiddle1", 0), ("thigh", "UpLeg", "Leg", 0), ("shin", "Leg", "Foot", 0), ("foot", "Foot", "ToeBase", 0.09)):
                A, B = rp[n + a], rp[n + b]
                if ext:
                    B = B + (B - A) / np.linalg.norm(B - A) * ext
                u = B - A
                L = np.linalg.norm(u)
                u = u / L
                pts = P[self.part == p + s]
                rings = []
                for t in np.arange(0.05, 1, 0.1):
                    at = A + u * t * L
                    ring = pts[np.abs((pts - at) @ u) < 0.012]
                    if len(ring) < 5:
                        continue
                    c = ring.mean(0)
                    c = c - u * ((c - at) @ u)
                    d = ring - c
                    d = d - np.outer(d @ u, u)
                    rings.append((t, c, float(np.median(np.linalg.norm(d, axis=1)))))
                self.vol[p + s] = ("tube", n + a, A, u, L, np.array([r[0] for r in rings]), np.array([r[1] for r in rings]), np.array([r[2] for r in rings]))
        hip, neck = rp["Hips"], rp["neck"]
        pts = P[self.part == "torso"]
        ys, cs, rs = [], [], []
        for y in np.arange(hip[1] - 0.22, neck[1] - 0.02, 0.02):
            sl = pts[np.abs(pts[:, 1] - y) < 0.012]
            if len(sl) < 12:
                continue
            c = np.array([hip[0], (sl[:, 2].max() + sl[:, 2].min()) / 2])
            r = np.zeros(24)
            k = np.round(np.arctan2(sl[:, 2] - c[1], sl[:, 0] - c[0]) / (2 * np.pi) * 24).astype(int) % 24
            np.maximum.at(r, k, np.hypot(sl[:, 0] - c[0], sl[:, 2] - c[1]))
            for j in np.where(r == 0)[0]:
                nb = [r[(j + q) % 24] for q in (-1, 1, -2, 2) if r[(j + q) % 24]]
                r[j] = np.mean(nb) if nb else 0
            ys.append(y), cs.append(c), rs.append(r)
        self.torso = (hip[1] + (neck[1] - hip[1]) * 0.4, np.array(ys), np.array(cs), np.array(rs))
        hp = P[self.part == "head"]
        self.headc = hp.mean(0)
        self.heada = np.abs(hp - self.headc).max(0) * 0.85
        self.parts = list(self.vol) + ["torso", "head"]
        self.bones = sorted({v[1] for v in self.vol.values()} | {"Hips", "Spine", "Head"})
        self.joints = sorted({z[0] for z in self.zone.values()})
        self.rest = self._world({}, bd.T[bd.b["hips"]][None])[0]
        # every third point is plenty: the skin has one every centimetre
        self.pick = {p: np.where(self.part == p)[0][:: (3 if p in ("torso", "head") else 2)] for p in self.parts}
        self.base = self._depths(P, self.rest)

    def _world(self, loc, hipsT):
        Q, P = self.bd.fk(loc, hipsT, all_nodes=True)
        out = []
        for f in range(len(hipsT)):
            d = {}
            for n in set(self.bones) | set(self.joints):
                i = self.bd.idx[n]
                m = np.eye(4)
                m[:3, :3] = qmat(Q[i][f])
                m[:3, 3] = P[i][f]
                d[n] = m
            out.append(d)
        return out

    def _depth(self, p, X, B):
        """How deep points (already moved back to the part's rest place) sit in a part."""
        if p == "head":
            q = (X - self.headc) / self.heada
            s = np.linalg.norm(q, axis=1)
            return np.where(s < 1, (1 - s) * np.linalg.norm(X - self.headc, axis=1) / np.maximum(s, 0.2), 0)
        _, _, A, u, L, ts, cs, rs = self.vol[p]
        t = (X - A) @ u / L
        ok = (t >= ts[0]) & (t <= ts[-1])
        c = np.stack([np.interp(t, ts, cs[:, a]) for a in range(3)], 1)
        r = np.interp(t, ts, rs)
        d = X - c
        d = d - np.outer(d @ u, u)
        return np.where(ok, r - np.linalg.norm(d, axis=1), 0)

    def _torso(self, X, lo, hi):
        mid, ys, cs, rs = self.torso
        ok = (X[:, 1] >= lo) & (X[:, 1] <= hi) & (X[:, 1] >= ys[0] - 0.01) & (X[:, 1] <= ys[-1] + 0.01)
        k = np.clip(np.searchsorted(ys, X[:, 1]), 0, len(ys) - 1)
        dx, dz = X[:, 0] - cs[k, 0], X[:, 2] - cs[k, 1]
        ff = (np.arctan2(dz, dx) / (2 * np.pi) * 24) % 24
        a = np.floor(ff).astype(int)
        R = rs[k, a % 24] * (1 - (ff - a)) + rs[k, (a + 1) % 24] * (ff - a)
        return np.where(ok, R - np.hypot(dx, dz), 0)

    def back(self, bone, M):
        return self.rest[bone] @ np.linalg.inv(M[bone])

    def _depths(self, V, M):
        """{(part of the point, part it is in): depth per picked point}"""
        out = {}
        mv = {b: self.back(b, M) for b in self.bones}
        ap = lambda m, X: X @ m[:3, :3].T + m[:3, 3]
        lo = {p: V[self.pick[p]].min(0) for p in self.parts}
        hi = {p: V[self.pick[p]].max(0) for p in self.parts}
        for pb in self.parts:
            for pa in self.parts:
                if pa == pb or np.any(lo[pa] > hi[pb] + 0.02) or np.any(lo[pb] > hi[pa] + 0.02):
                    continue
                X = V[self.pick[pa]]
                if pb == "torso":
                    mid = self.torso[0]
                    d = np.maximum(self._torso(ap(mv["Hips"], X), -9, mid + 0.06), self._torso(ap(mv["Spine"], X), mid - 0.06, 9))
                elif pb == "head":
                    d = self._depth("head", ap(mv["Head"], X), None)
                else:
                    d = self._depth(pb, ap(mv[self.vol[pb][1]], X), None)
                z = self.zone.get("+".join(sorted((pa, pb))))
                if z:
                    d = np.where(np.linalg.norm(X - M[z[0]][:3, 3], axis=1) < z[1], 0, d)
                out[(pa, pb)] = np.maximum(d, 0)
        return out

    def overlaps(self, loc, hipsT, skins):
        """Worst depth (cm) for each pair over the frames given, and when."""
        M = self._world(loc, hipsT)
        worst = {}
        for f, V in enumerate(skins):
            for (a, b), d in self._depths(V, M[f]).items():
                bs = self.base.get((a, b))
                ex = d - bs if bs is not None else d
                m = float(ex.max()) * 100 if len(ex) else 0
                k = "+".join(sorted((a, b)))
                if m > worst.get(k, (0, 0))[0]:
                    worst[k] = (m, f)
        return worst


def fold_limit(pair):
    g = lambda p: p if p in ("torso", "head") else p[:-1]
    a, b = pair.split("+")
    same = a[-1] == b[-1] or "torso" in (a, b)
    if pair in FOLD:
        return FOLD[pair]
    k = "+".join(sorted((g(a), g(b))))
    return FOLD.get(k, TOL) if same else TOL


_solid = {}


def solid(bd):
    if bd.name not in _solid:
        _solid[bd.name] = Solid(bd)
    return _solid[bd.name]


def tri_dist(p, A, B, C):
    """Nearest distance from a point to triangles."""
    ab, ac, ap = B - A, C - A, p - A
    d1, d2 = (ab * ap).sum(1), (ac * ap).sum(1)
    bp, cp = p - B, p - C
    d3, d4, d5, d6 = (ab * bp).sum(1), (ac * bp).sum(1), (ab * cp).sum(1), (ac * cp).sum(1)
    va, vb, vc = d3 * d6 - d5 * d4, d5 * d2 - d1 * d6, d1 * d4 - d3 * d2
    den = va + vb + vc
    den = np.where(np.abs(den) < 1e-14, 1e-14, den)
    v, w = vb / den, vc / den
    q = A + ab * v[:, None] + ac * w[:, None]
    inside = (v >= 0) & (w >= 0) & (v + w <= 1)
    best = np.where(inside, np.linalg.norm(p - q, axis=1), 9.0)
    for a, b in ((A, B), (B, C), (C, A)):
        e = b - a
        t = np.clip(((p - a) * e).sum(1) / np.maximum((e * e).sum(1), 1e-14), 0, 1)
        best = np.minimum(best, np.linalg.norm(p - (a + e * t[:, None]), axis=1))
    return best


def check(clip, loc, hipsT, ball, t, bd=None, match=False, every=2):
    """All the checks on a baked move (60 a second). Returns {name: number} and a list of what failed."""
    bd = bd or clip.bd
    m = clip.m
    F = len(t)
    fail, out = [], {}
    Q, P = bd.fk(loc, hipsT)
    leg = np.isin(np.array([part_of(n)[:-1] for n in bd.dom]), ["foot", "shin", "thigh"])
    tri = bd.g["I"]
    legtri = tri[leg[tri].all(1)]
    skins = [bd.skin(loc, hipsT, f, match)[0] for f in range(F)]
    ft = {s: legtri[np.isin(bd.dom[legtri[:, 0]], [n + "Foot", n + "ToeBase"])] for s, n in (("L", "Left"), ("R", "Right"))}
    # touches
    gaps = []
    for q in getattr(m, "TOUCHES", []):
        f = int(round(q["t"] * 60))
        # the exact moment sits between two frames: take the nearer one's truth
        V = skins[min(F - 1, f)]
        a = ft[q["foot"]]
        g = (tri_dist(ball[min(F - 1, f)], V[a[:, 0]], V[a[:, 1]], V[a[:, 2]]).min() - BR) * 100
        gaps.append(round(float(g), 1))
        if not (-1.5 <= g <= q.get("tol", LIMIT["touch"])):
            fail.append(f"touch at {q['t']:.2f} ({q['foot']} {q['part']}): boot is {g:+.1f} cm from the ball")
    out["touch"] = gaps
    # the ball inside him or the grass
    into = np.zeros(F)
    side = [""] * F
    for f in range(F):
        V = skins[f]
        near = legtri[np.linalg.norm(V[legtri[:, 0]] - ball[f], axis=1) < 0.2]
        if len(near):
            d = tri_dist(ball[f], V[near[:, 0]], V[near[:, 1]], V[near[:, 2]])
            into[f] = max(0.0, (BR - d.min()) * 100)
            side[f] = part_of(bd.dom[near[int(d.argmin()), 0]])
    out["ball"] = round(float(into.max()), 1)
    f = 0
    while f < F:                                                   # every stretch it is inside him, not only the worst
        g = f
        while g < F and into[g] > LIMIT["ball"]:
            g += 1
        if g > f:
            w = f + int(into[f:g].argmax())
            fail.append(f"ball {into[w]:.1f} cm inside his {side[w]} at {t[w]:.2f} ({t[f]:.2f} to {t[g - 1]:.2f})")
        f = max(g, f + 1)
    if ball[:, 1].min() < BR - 0.004:
        fail.append("ball under the grass")
    # inside itself
    fr = list(range(0, F, every))
    w = solid(bd).overlaps({k: v[fr] for k, v in loc.items()}, hipsT[fr], [skins[f] if not match else bd.skin(loc, hipsT, f)[0] for f in fr])
    bad = {k: v for k, v in w.items() if v[0] > fold_limit(k)}
    top = max(((v[0], k, v[1]) for k, v in w.items() if fold_limit(k) == TOL), default=(0, "", 0))
    out["inside"] = round(top[0], 1)
    for k, v in sorted(bad.items(), key=lambda x: -x[1][0]):
        fail.append(f"{k} {v[0]:.1f} cm inside each other at {t[fr[v[1]]]:.2f}")
    # feet
    slide, lift, under, short = 0.0, 0.0, 0.0, 0.0
    sw = up = un = sh = ""
    for s, n in (("L", "Left"), ("R", "Right")):
        bt = bd.boot[s]
        D = qmul(Q["foot" + s], qinv(bd.rQ["foot" + s]))
        A = P["foot" + s]
        front = A + qrot(D, np.broadcast_to(bt["ball"] - bt["ankle"], A.shape))
        vv = bt["verts"]
        for q in clip.foot[s]["plants"]:
            ix = np.where((t >= q["t0"] + 0.02) & (t <= q["t1"] - 0.02))[0]
            if len(ix) < 3 or q["load"] < 0.05:
                continue
            # once the boot is flat its front must stay put (the heel may peel)
            pitch = np.interp(t[ix], clip.t, clip.foot[s]["r"][:, 0])
            X = front[ix]
            flat = pitch > -1.5
            if flat.sum() >= 2:
                X = X[flat]
                d = np.linalg.norm(X[:, [0, 2]] - X[0, [0, 2]], axis=1).max() * 100
                if d > slide:
                    slide, sw = float(d), f"{s} at {q['t0']:.2f}"
            lo = np.array([skins[i][vv][:, 1].min() for i in ix]) * 100
            if lo.max() > lift:
                lift, up = float(lo.max()), f"{s} at {t[ix[int(lo.argmax())]]:.2f}"
        lo = np.array([skins[f][vv][:, 1].min() for f in range(F)]) * 100
        if -lo.min() > under:
            under, un = float(-lo.min()), f"{s} at {t[int(lo.argmin())]:.2f}"
        # asked against given, before it is thinned to keys
        w0, a0, on = clip.ps["foot" + s]["pos"], clip.Pw["foot" + s], clip.foot[s]["on"]
        e = np.linalg.norm(w0 - a0, axis=1)[clip.a:clip.b + 1] * 100
        e = np.where(on[clip.a:clip.b + 1], e, e * 0.08)          # in the air a few cm short is not seen; standing, it is
        if e.max() > short:
            short, sh = float(e.max()), f"{s} at {int(e.argmax()) / 120:.2f}"
    out.update(slide=round(slide, 1), over=round(lift, 1), under=round(under, 1), reach=round(short, 1))
    if slide > LIMIT["slide"]:
        fail.append(f"foot slides {slide:.1f} cm while it stands ({sw})")
    if lift > LIMIT["grass"]:
        fail.append(f"boot {lift:.1f} cm over the grass while it should stand ({up})")
    if under > LIMIT["grass"]:
        fail.append(f"boot {under:.1f} cm under the grass ({un})")
    if short > LIMIT["reach"]:
        fail.append(f"leg {short:.1f} cm too short for the step ({sh})")
    # the rest of him: a hand, a knee, a hip on the grass
    rest = np.where(~np.isin(bd.dom, ["LeftFoot", "LeftToeBase", "RightFoot", "RightToeBase"]))[0]
    low = np.array([V[rest][:, 1].min() for V in skins]) * 100
    if -low.min() > LIMIT["press"]:
        i = int(low.argmin())
        fail.append(f"{part_of(bd.dom[rest[int(skins[i][rest][:, 1].argmin())]])} {-low.min():.1f} cm under the grass at {t[i]:.2f}")
    down = P["hips"][:, 1] < 0.24
    if down.any() and low[down].max() > 2.5:
        i = np.where(down)[0][int(low[down].argmax())]
        fail.append(f"he lies {low[i]:.1f} cm over the grass at {t[i]:.2f}")
    out["low"] = round(float(low.min()), 1)
    # turns
    big, jump, bn = 0.0, 0.0, ""
    jn = ""
    for k, q in Q.items():
        d = np.degrees(2 * np.arccos(np.clip(np.abs(np.sum(q[1:] * q[:-1], -1)), 0, 1)))
        if d.max() > big:
            big, bn = float(d.max()), f"{k} at {t[int(d.argmax())]:.2f}"
        if len(d) > 2:
            nb = np.maximum(d[:-2], d[2:])
            j = np.where((d[1:-1] > 12) & (d[1:-1] > 2.5 * nb), d[1:-1], 0)
            if j.max() > jump:
                jump, jn = float(j.max()), f"{k} at {t[int(j.argmax()) + 1]:.2f}"
    out["turn"] = round(big, 0)
    if big > LIMIT["turn"]:
        fail.append(f"{bn} turns {big:.0f} degrees in one frame")
    if jump > 0:
        fail.append(f"{jn} jumps {jump:.0f} degrees in one frame")
    return out, fail
