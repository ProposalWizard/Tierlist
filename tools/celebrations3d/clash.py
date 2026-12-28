"""Do two men pass through each other, and which way round can an arm go? (numpy only)

`deep` is the quick answer: every limb as a row of beads as thick as its own skin, against a sample of the other man's.
`way_round` tries hand places and elbow directions for one arm and keeps the one that touches without passing through.
`body.touch` is the slow, full measure of skin against skin: the last word, with pictures.
"""
import numpy as np

from body import CANON, FPS, Take, qm, qr, qx, ramp, soften, unit

LIMBS = {}
for _s in "LR":
    LIMBS.update({"arm" + _s: "fore" + _s, "fore" + _s: "hand" + _s, "hand" + _s: None,
                  "thigh" + _s: "shin" + _s, "shin" + _s: "foot" + _s, "foot" + _s: "toe" + _s})
HAND = 0.115  # the hand's tube: from the wrist along the fingers


def moments(take, frames):
    """Only these frames of a take, as a small take of its own."""
    m = Take(take.b, len(frames))
    m.h = take.h[frames].copy()
    m.r = {k: v[frames].copy() for k, v in take.r.items()}
    return m


def beads(body, which="toon-p1", cuts=6):
    """Each limb as a row of beads measured on the standing body: {limb: (places from its joint (cuts, 3), radii)}.
    The flesh does not sit on the bone (an elbow is 4 cm behind it), so every bead has its own middle."""
    c = body.__dict__.setdefault("_beads", {})
    if which not in c:
        S = body.surface(which)
        out = {}
        for k, to in LIMBS.items():
            x = S["x"][S["main"] == CANON.index(k)]
            a = S["rest"][k]
            e = S["rest"][to] if to else a + body.hand[k[-1]]["along"] * HAND
            L = np.linalg.norm(e - a)
            u = (e - a) / L
            e1 = unit(np.cross(u, [0.2, 0.1, 1.0]))
            e2 = np.cross(u, e1)
            t = (x - a) @ u / L
            v = x - a - t[:, None] * L * u
            mid, rad = [], []
            for q in range(cuts):
                m = (t > q / cuts - 0.04) & (t < (q + 1) / cuts + 0.04)
                if m.sum() < 5:
                    continue
                p1, p2 = v[m] @ e1, v[m] @ e2
                mid.append(u * L * (q + 0.5) / cuts + e1 * (p1.max() + p1.min()) / 2 + e2 * (p2.max() + p2.min()) / 2)
                rad.append((np.ptp(p1) + np.ptp(p2)) / 4)
            out[k] = (np.array(mid), np.array(rad))
        c[which] = out
    return c[which]


class Sample:
    """One man at a few moments: a thinned skin, and his limbs as beads."""

    def __init__(self, take, which="toon-p1", step=7):
        b = take.b
        self.on = take.on(which)
        S = b.surface(which)
        self.keep = np.arange(len(S["x"]))[::step]
        self.main = S["main"][self.keep]
        self.x = take.skin(which, on=self.on)[:, self.keep]
        D, P = self.on
        self.bead = {k: (P[k][:, None] + qr(D[k][:, None], np.broadcast_to(c, (take.n,) + c.shape)), r) for k, (c, r) in beads(b, which).items()}


def deep(A, B, limbs=("armL", "foreL", "handL", "armR", "foreR", "handR")):
    """How far A's limbs go into B's skin: {limb: (deepest m over the moments, where on B, which moment)}. A, B: Samples."""
    out = {}
    for k in limbs:
        c, r = A.bead[k]
        d = np.linalg.norm(B.x[:, :, None] - c[:, None], axis=-1)       # moments, skin points, beads
        in_ = (r - d).max(-1)
        f, i = np.unravel_index(in_.argmax(), in_.shape)
        out[k] = (float(in_.max()), CANON[B.main[i]], int(f))
    return out


def way_round(A, s, B, spots, poles, along, which=("toon-p1", "toon-p1"), others=(), gap=0.024):
    """A's arm s to a place on B: tries every spot (B's skin at rest, with its bones) and every elbow direction,
    -> the best [(cost, spot index, pole index, detail)], first = best. others: more men (Samples) not to touch."""
    limbs = ("arm" + s, "fore" + s, "hand" + s)
    sb = Sample(B, which[1])
    res = []
    for i, (rest, parts) in enumerate(spots):
        p, m = B.mark(rest, parts, which[1])
        for j, pole in enumerate(poles):
            T = A.copy()
            T.hold(s, p, m, along, pole, gap=gap)
            sa = Sample(T, which[0], step=60)
            hits = {k: v for k, v in deep(sa, sb, limbs).items()}
            for o in others:
                for k, v in deep(sa, o, limbs).items():
                    if v[0] > hits[k][0]:
                        hits[k] = v
            # the hand is meant to touch; the arm is not
            cost = max(hits["arm" + s][0], 0) + max(hits["fore" + s][0], 0) + max(hits["hand" + s][0] - 0.012, 0)
            # a hand that cannot get there is no hug
            D, P = T.fk()
            palm = P["hand" + s] + qr(D["hand" + s], A.b.hand[s]["along"]) * 0.088
            cost += 1.5 * float(np.max(np.maximum(np.linalg.norm(palm - p, axis=-1) - 0.05, 0)))
            res.append((round(cost, 4), i, j, {k: (round(v[0] * 1000), v[1], v[2]) for k, v in hits.items()}))
    return sorted(res, key=lambda r: r[0])


def arms_clear(take, which=None, gap=0.016, only=None):
    """A swinging arm that brushes his own hip or thigh passes a little wider: the whole arm turns out from the
    shoulder by what the forearm and hand are inside him, eased in and out. Clear on every one of the game's bodies
    (which: only these). only: a share per frame (n,)."""
    bodies = [which] if isinstance(which, str) else list(which or take.b.skin)
    D, P = take.fk()
    n = take.n
    fw = qr(D["spine3"], np.array([0, 0, 1.0]))
    trunk = [CANON.index(k) for k in ("hips", "spine1", "spine2", "spine3", "thighL", "thighR")]
    for _ in range(3):
        dep = {s: np.zeros(n) for s in "LR"}
        for w in bodies:
            on = take.on(w)
            x = take.skin(w, on=on)[:, np.flatnonzero(np.isin(take.b.surface(w)["main"], trunk))[::3]]
            for s in "LR":
                for k in ("fore" + s, "hand" + s):
                    c, r = beads(take.b, w)[k]
                    g = np.where(np.arange(len(r)) < 2, 0.014, gap) if k[:-1] == "fore" else gap  # the elbow end may pass close to the ribs, never into them
                    at = on[1][k][:, None] + qr(on[0][k][:, None], np.broadcast_to(c, (n,) + c.shape))
                    near = np.linalg.norm(x[:, :, None] - at[:, None], axis=-1)
                    dep[s] = np.maximum(dep[s], (r + g - near).max((1, 2)))
        worst = 0.0
        for s, sg in (("L", 1.0), ("R", -1.0)):
            d = np.maximum(dep[s], 0) * (1 if only is None else only)
            worst = max(worst, float(d.max()))
            if d.max() < 0.002:
                continue
            k = np.max([np.roll(d, q) for q in range(-5, 6)], 0)
            D, P = take.fk()
            ang = soften(k, 14) / np.maximum(np.linalg.norm(P["hand" + s] - P["arm" + s], axis=-1), 0.3) * 1.15
            take.put("arm" + s, qm(qx(fw, sg * ang), D["arm" + s]))
        if worst < 0.002:
            break
    return take


def tidy(men, until):
    """The last step for every man, once he does what he does: his arms clear of his own body up to `until` (seconds,
    one for all or one each; after that they hold somebody), and his legs clear of each other (body.apart)."""
    for m, u in zip(men, np.broadcast_to(until, len(men))):
        arms_clear(m, only=1 - ramp(np.arange(m.n) / FPS, u - 0.12, u))
        m.apart()
    return men


ALL = tuple(LIMBS)


def watch(men, frames, which=None, over=0.012):
    """Every pair of men through the whole take: [(first s, last s, deepest mm, whose limb, in whose part)] over `over` m."""
    names = list(men)
    which = which or {}
    smp = {k: Sample(moments(men[k], frames), which.get(k, "toon-p1")) for k in names}
    out = []
    for i in names:
        for j in names:
            if i == j:
                continue
            A, B = smp[i], smp[j]
            for k in ALL:
                c, r = A.bead[k]
                d = np.linalg.norm(B.x[:, :, None] - c[:, None], axis=-1)
                in_ = (r - d).max(-1)                       # moments, points
                deepest, at = in_.max(1), in_.argmax(1)
                bad = np.flatnonzero(deepest > over)
                if not len(bad):
                    continue
                for run in np.split(bad, np.flatnonzero(np.diff(bad) > 1) + 1):
                    w = run[deepest[run].argmax()]
                    out.append((frames[run[0]] / 60, frames[run[-1]] / 60, round(float(deepest[w]) * 1000), f"{i} {k}", f"{j} {CANON[B.main[at[w]]]}", round(frames[w] / 60, 2)))
    return sorted(out, key=lambda r: -r[2])
