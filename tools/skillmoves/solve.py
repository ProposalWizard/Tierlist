"""A pose (or a whole clip of poses) → the bones' own turns, on the match man. All frames at once.

What a pose says, in the move's frame (metres; x = his left, y = up, z = forward) and degrees (pitch, yaw, roll:
+ leans forward · turns to his left · tilts the top to his right). Pelvis, chest and head are ABSOLUTE (how that part
stands in the world), so a head can stay still over a rocking chest.
  hips   (F,3) where the hip bone is        pelvis, chest, head (F,3) degrees
  footL  {pos (F,3) the ankle, rot (F,3) degrees (yaw = where the boot points), toe (F,) toe bend}
  kneeL  (F,3) the way the knee points
  armL   (F,4) fwd, out, twist, bend (below)    handL (F,3) wrist    shL (F,3) shoulder lift
Arms: hanging straight down is 0,0,0,0. fwd swings it forward, out lifts it sideways, bend folds the elbow, twist turns
the forearm in across the body (+) or out (-).
"""
import numpy as np
from body import qmul, qinv, qrot, qnorm, qaxis, euler, to_euler, frame_q, share, BONES, D2R

SPINE = (0.30, 0.35, 0.35)
NECK = 0.45
SX = {"L": 1.0, "R": -1.0}
Y = np.array([0, 1.0, 0])


def lean_of(rot):
    return euler(rot[..., 0], rot[..., 1], rot[..., 2])


def foot_turn(bd, s, rot):
    """The foot bone's world turn for a boot pointing `yaw`, pitched and rolled."""
    F = rot.shape[:-1]
    un = qaxis(np.broadcast_to(Y, F + (3,)), np.full(F, -bd.boot[s]["yaw"] * D2R))
    return qmul(euler(rot[..., 0], rot[..., 1], rot[..., 2]), un)


def sole_to_ankle(bd, s, rot, point, at):
    """Where the ankle is when a point of the boot (heel, ball, toe, centre) sits at `at`."""
    return at - qrot(foot_turn(bd, s, rot), bd.boot[s][point] - bd.boot[s]["ankle"])


def arm_dirs(a, s):
    """fwd, out, twist, bend → the upper arm's and the forearm's directions in the chest's frame, and the bend's front."""
    f, o, tw, be = (a[..., i] * D2R for i in range(4))
    d = np.stack([SX[s] * np.sin(o), -np.cos(o) * np.cos(f), np.cos(o) * np.sin(f)], -1)
    b0 = np.stack([np.zeros_like(f), np.sin(f), np.cos(f)], -1)
    b = qrot(qaxis(d, SX[s] * tw), b0)
    fore = d * np.cos(be)[..., None] + b * np.sin(be)[..., None]
    fb = b * np.cos(be)[..., None] - d * np.sin(be)[..., None]
    return d, b, fore, fb


def solve(bd, ps):
    """→ local {bone: (F,4)}, the hips' own position (the file's units), world turns Q, world places P."""
    F = len(ps["hips"])
    b, r = bd.b, bd.rQ
    Q, P, loc = {}, {}, {}
    par = {k: next((c for c in BONES if b[c] == bd.par[b[k]]), None) for k in BONES}
    root = np.broadcast_to(np.array([0, 0, 0, 1.0]), (F, 4))      # the armature is not turned

    def put(k, Wq):
        p = par[k]
        pq = Q[p] if p else root
        loc[k] = qnorm(qmul(qinv(pq), Wq))
        Q[k] = qnorm(Wq)
        P[k] = ps["hips"] if p is None else P[p] + qrot(Q[p], np.broadcast_to(bd.T[b[k]] * bd.unit, (F, 3)))

    pel, che, hed = lean_of(ps["pelvis"]), lean_of(ps["chest"]), lean_of(ps["head"])
    put("hips", qmul(pel, r["hips"]))
    rel = qmul(che, qinv(pel))
    acc = 0.0
    for k, f in zip(("spine1", "spine2", "spine3"), SPINE):
        acc += f
        put(k, qmul(qmul(share(rel, acc), pel), r[k]))
    rel = qmul(hed, qinv(che))
    put("neck", qmul(qmul(share(rel, NECK), che), r["neck"]))
    put("head", qmul(hed, r["head"]))
    for s in "LR":
        fo = ps["foot" + s]
        put("thigh" + s, qmul(pel, r["thigh" + s]))                # for the joint's place only
        H, A = P["thigh" + s], fo["pos"]
        L1, L2 = bd.L["thigh" + s], bd.L["shin" + s]
        v = A - H
        d0 = np.linalg.norm(v, axis=-1)
        # a leg nearly out of reach straightens gently (no knee snapping straight and back)
        Lm = L1 + L2
        da, dm = 0.978 * Lm, 0.9985 * Lm
        d = np.where(d0 > da, dm - (dm - da) * np.exp(-(d0 - da) / (dm - da)), np.maximum(d0, 0.35 * Lm))
        al = v / d0[:, None]
        c = np.clip((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)
        h = L1 * np.sqrt(1 - c * c)
        pole = ps["knee" + s]
        pp = pole - al * np.sum(pole * al, -1, keepdims=True)
        pp = pp / np.maximum(1e-6, np.linalg.norm(pp, axis=-1, keepdims=True))
        Kn = H + al * (L1 * c)[:, None] + pp * h[:, None]
        E = H + al * d[:, None]
        rest_t = bd.rP["shin" + s] - bd.rP["thigh" + s]
        rest_s = bd.rP["foot" + s] - bd.rP["shin" + s]
        fr = np.array([0, 0, 1.0])
        put("thigh" + s, qmul(frame_q(rest_t, fr, Kn - H, pp), r["thigh" + s]))
        put("shin" + s, qmul(frame_q(rest_s, fr, E - Kn, pp), r["shin" + s]))
        ft = foot_turn(bd, s, fo["rot"])
        put("foot" + s, qmul(ft, r["foot" + s]))
        ax = bd.boot[s]["side"]
        put("toe" + s, qmul(qmul(ft, qaxis(np.broadcast_to(ax, (F, 3)), -np.asarray(fo["toe"], float) * D2R)), r["toe" + s]))
    for s in "LR":
        sh = ps.get("sh" + s)
        base = qmul(Q["spine3"], qinv(r["spine3"]))
        shq = qmul(base, euler(sh[:, 0], sh[:, 1], sh[:, 2])) if sh is not None else base
        put("sh" + s, qmul(shq, r["sh" + s]))
        d, bf, fore, fb = arm_dirs(ps["arm" + s], s)
        rd, rf = bd.rP["fore" + s] - bd.rP["arm" + s], bd.rP["hand" + s] - bd.rP["fore" + s]
        fr = np.array([0, 0, 1.0])
        put("arm" + s, qmul(qmul(base, frame_q(rd, fr, d, bf)), r["arm" + s]))
        put("fore" + s, qmul(qmul(base, frame_q(rf, fr, fore, fb)), r["fore" + s]))
        hr = ps.get("hand" + s)
        fd = qmul(Q["fore" + s], qinv(r["fore" + s]))
        put("hand" + s, qmul(qmul(fd, euler(hr[:, 0], hr[:, 1], hr[:, 2])) if hr is not None else fd, r["hand" + s]))
    for k in BONES:                                               # one side of the double cover all the way through
        q = loc[k]
        flip = np.cumprod(np.where(np.sum(q[1:] * q[:-1], -1) < 0, -1.0, 1.0))
        loc[k] = np.concatenate([q[:1], q[1:] * flip[:, None]])
    hipsT = ps["hips"] / bd.unit
    return loc, hipsT, Q, P


def measure(bd, loc, hipsT):
    """The other way round: a clip's bones → the numbers a pose is written in (to read real captured movement)."""
    Q, P = bd.fk(loc, hipsT)
    D = lambda k: qmul(Q[k], qinv(bd.rQ[k]))
    out = {"hips": P["hips"], "pelvis": to_euler(D("hips")), "chest": to_euler(D("spine3")), "head": to_euler(D("head"))}
    for s in "LR":
        ft = D("foot" + s)
        F = len(ft)
        re = qmul(ft, qaxis(np.broadcast_to(Y, (F, 3)), np.full(F, bd.boot[s]["yaw"] * D2R)))
        c = P["foot" + s] + qrot(ft, bd.boot[s]["centre"] - bd.boot[s]["ankle"])
        k = [np.linalg.norm(P[a + s] - P[c2 + s], axis=-1) for a, c2 in (("thigh", "shin"), ("shin", "foot"), ("thigh", "foot"))]
        knee = 180 - np.degrees(np.arccos(np.clip((k[0] ** 2 + k[1] ** 2 - k[2] ** 2) / (2 * k[0] * k[1]), -1, 1)))
        out["foot" + s] = {"rot": to_euler(re), "centre": c, "pos": P["foot" + s], "knee": knee}
        ch = qinv(D("spine3"))
        d = qrot(ch, P["fore" + s] - P["arm" + s])
        f = qrot(ch, P["hand" + s] - P["fore" + s])
        d /= np.linalg.norm(d, axis=-1, keepdims=True)
        f /= np.linalg.norm(f, axis=-1, keepdims=True)
        o, fw = np.arcsin(np.clip(SX[s] * d[:, 0], -1, 1)), np.arctan2(d[:, 2], -d[:, 1])
        be = np.arccos(np.clip(np.sum(d * f, -1), -1, 1))
        b = f - d * np.sum(d * f, -1, keepdims=True)
        b /= np.maximum(1e-9, np.linalg.norm(b, axis=-1, keepdims=True))
        b0 = np.stack([np.zeros_like(fw), np.sin(fw), np.cos(fw)], -1)
        tw = np.arctan2(np.sum(np.cross(b0, b) * d, -1), np.sum(b0 * b, -1)) * SX[s]
        out["arm" + s] = np.stack([fw, o, tw, be], -1) / D2R
    return out
