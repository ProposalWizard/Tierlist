"""THE BANK SHOT, he reads it. The same attack as bank_win up to 1.60 s. The defender keeps his legs shut, turns his right foot out
and stops the ball with the inside of it, then takes it away to his right. The attacker checks and stops."""
import math
import numpy as np
import bank_win as W
from bank_win import K, ease, lerp, foot, arm, hang, chest, leg, runarms, DEF_AT

NAME, LABEL, DUR = "bank_read", "", 3.0
TS, TP = 1.70, 2.32                                                  # his boot stops it; he takes it away
TOUCHES = W.TOUCHES[:3]
DT = [(TS, "R"), (TP, "L")]                                          # the defender's touches (build_move.py only lists the attacker's)
_S = W.ball(TS); _D = _S + np.array([0.03, -0.17]); V = np.array([0.93, -0.36])
def ball(t):
    if t < TS: return W.ball(t)
    if t < TP: u = (t - TS) / (TP - TS); return _S + (_D - _S) * (1 - (1 - u) ** 2)
    s = t - TP; return _D + V * (3.3 * s - 0.65 * s * s)
def D_own(p): return np.array([DEF_AT[0] - p[0], DEF_AT[1] - p[1]])  # the attacker's frame -> the defender's own

SW = 1.60
def attacker(rig, t):
    if t <= SW: return W.attacker(rig, t)
    P = {u: W.attacker(rig, u) for u in (SW - 0.10, SW - 0.05, SW)}
    def go(f, keys): return K([(u, f(P[u])) for u in P] + keys, t)
    fl, pl, tl = foot(t, [(1.60, 1.90, (0.0, 2.06), 0.09), (2.42, 2.66, (0.09, 1.94), 0.05)], W.PLANT)
    fr, pr, tr = foot(t, [(2.06, 2.30, (-0.32, 1.98), 0.05)], (-0.40, 1.88))
    yL = K([(1.60, W.WALL), (1.86, 0.15), (2.42, 0.15), (2.66, 0.55)], t); yR = K([(1.60, -0.25), (2.06, -0.25), (2.30, 0.15)], t)
    if t < 1.75: fr = go(lambda p: np.asarray(p["legR"]["ankle"], float), [(1.64, (-0.40, 0, 1.88)), (1.8, (-0.40, 0, 1.88))]); pr = go(lambda p: p["legR"]["pitch"], [(1.70, 0.0), (1.8, 0.0)])
    hp = go(lambda p: np.array(p["hips"]["pos"], float), [(1.75, (-0.19, -0.16, 1.82)), (1.90, (-0.20, -0.18, 1.93)), (2.10, (-0.18, -0.13, 1.96)), (2.35, (-0.14, -0.09, 1.93)), (2.70, (-0.09, -0.06, 1.90)), (3.0, (-0.08, -0.05, 1.89))])
    hr = go(lambda p: np.array(p["hips"]["rot"], float), [(1.75, (0.16, -0.22, 0.10)), (1.92, (0.0, -0.10, 0.0)), (2.30, (0.06, 0.10, 0)), (2.70, (0.08, 0.40, 0)), (3.0, (0.06, 0.50, 0))])
    sp = go(lambda p: np.array(p["spine"], float), [(1.90, (0.10, 0.08, 0)), (2.3, (0.10, 0.05, 0)), (3.0, (0.12, 0.15, 0))])
    hd = go(lambda p: np.array(p["head"], float), [(1.72, (0.22, 0.12, 0)), (2.0, (0.25, 0.10, 0)), (2.3, (0.28, 0.0, 0)), (2.7, (0.26, 0.25, 0)), (3.0, (0.18, 0.45, 0))])
    w = K([(1.42, 0.9), (1.62, 0.45), (1.80, 0.8), (1.95, 0.9), (2.35, 0.35), (2.7, 0.0)], t); dr = K([(2.1, 0), (2.7, 1.0)], t)
    a = runarms(t, [(1.45, -0.3), (1.62, -0.8), (1.85, 0.2), (2.2, 0.0), (3.0, 0.0)], w, wl=(0.42, -0.14, 0.10), wr=(0.42, -0.16, 0.06))
    q = W.attacker(rig, t); j = ease((t - SW) / 0.16)                # the arms carry on from the win for a moment, then settle
    aL, aR = [arm((lambda c, h=x["hand"], s=s, o=q["arm" + s]["hand"]: lerp(o(c), lerp(h(c), hang(s, out=0.10)(c), dr), j)), s, pole=x["pole"]) for x, s in zip(a, "LR")]
    return {"hips": {"pos": tuple(hp), "rot": tuple(hr)}, "spine": tuple(sp), "head": tuple(hd), "legL": leg(fl, pl, tl, "L", yaw=yL, pole=(0.12 + 0.6 * yL, 0, 1)), "legR": leg(fr, pr, tr, "R", yaw=yR, pole=(-0.2 + 0.4 * yR, 0, 1)), "armL": aL, "armR": aR}

def side(b, yaw, s, gap=0.004, along=0.075):
    """The ankle that puts the INSIDE of this boot on a ball at b (his own frame)."""
    sx = -1 if s == "L" else 1; n = np.array([sx * math.cos(yaw), -sx * math.sin(yaw)]); f = np.array([math.sin(yaw), math.cos(yaw)]); a = np.asarray(b) - n * (0.154 + gap) - f * along; return a
YB = -1.15                                                           # the right foot turned out to stop it
def defender(rig, t):
    fl, pl, tl = foot(t, [(0.12, 0.38, (0.24, 0.14), 0.05), (0.72, 0.96, (0.25, 0.0), 0.05), (2.10, 2.52, (-0.28, 0.50), 0.08), (2.80, 3.10, (-1.10, 0.92), 0.12)], (0.23, 0.44))
    fr, pr, tr = foot(t, [(0.42, 0.68, (-0.20, 0.06), 0.05), (1.84, 2.08, (-0.17, 0.06), 0.05), (2.52, 2.82, (-0.86, 0.46), 0.12)], (-0.20, 0.32))
    st = side(D_own(_S), YB, "R", -0.014); st = np.array([st[0], 0.035, st[1]])
    if 1.36 < t < 2.08:
        fr = K([(1.36, (-0.20, 0.0, 0.06)), (1.50, (-0.13, 0.06, 0.10)), (1.62, st + [0, 0.005, 0.035]), (TS, st), (1.78, st + [0, 0, -0.03]), (1.86, st + [-0.03, 0.01, -0.045]), (1.97, (-0.09, 0.045, 0.04)), (2.08, (-0.17, 0.0, 0.06))], t); pr = K([(1.36, 0.0), (1.45, 0.25), (1.62, 0), (1.95, 0.1), (2.08, -0.25)], t); tr = 0.0
        if t < 1.5: fr[1] = max(fr[1], 0.0)
    yr = K([(1.36, 0), (1.62, YB), (1.86, YB), (2.08, -0.55), (2.52, -0.55), (2.80, -1.15)], t)
    if 2.10 < t < 2.52:                                              # the inside of the left foot pushes it away to his right
        q = side(D_own(_D), -0.35, "L"); fl = K([(2.10, (0.25, 0.055, 0.0)), (2.21, (0.31, 0.16, 0.20)), (TP, (q[0], 0.035, q[1])), (2.37, (q[0] - 0.06, 0.05, q[1] + 0.03)), (2.52, (-0.28, 0.0, 0.50))], t); pl = K([(2.10, 0.5), (2.22, 0.35), (TP, 0.0), (2.52, -0.25)], t); tl = K([(2.1, 0.5), (2.2, 0)], t)
    yl = K([(2.12, 0), (TP, -0.35), (2.50, -0.9), (2.80, -1.0), (3.05, -1.2)], t)
    hx = K([(0, 0), (1.30, 0.02), (1.55, 0.13), (1.75, 0.15), (1.95, 0.08), (2.12, -0.03), (TP, -0.10), (2.52, -0.28), (2.82, -0.66), (3.0, -0.95)], t)
    hz = K([(0, 0.40), (0.4, 0.24), (0.7, 0.10), (1.0, 0.03), (1.35, 0.02), (1.70, -0.02), (1.95, 0.0), (2.12, 0.08), (TP, 0.20), (2.52, 0.36), (2.82, 0.54), (3.0, 0.66)], t)
    hy = K([(0, -0.10), (0.5, -0.12), (1.0, -0.15), (1.3, -0.18), (1.55, -0.20), (1.75, -0.19), (2.1, -0.15), (TP, -0.12), (2.52, -0.10), (2.66, -0.06), (2.82, -0.10), (3.0, -0.05)], t)
    yaw = K([(1.3, 0), (1.6, 0.14), (1.8, 0.10), (2.1, -0.15), (TP, -0.30), (2.55, -0.85), (2.85, -1.10), (3.0, -1.12)], t)
    pit = K([(0, 0.18), (1.2, 0.22), (1.7, 0.20), (2.1, 0.20), (2.5, 0.22), (3.0, 0.20)], t)
    up = K([(1.3, 0), (1.6, 1), (1.9, 0.6), (2.3, 0.7), (2.6, 0)], t)
    def h(s): return lambda c: lerp(chest(c, s, (0.28, -0.34, 0.16)), chest(c, s, (0.40, -0.20, 0.08)), up)
    def pole(s, y): return (math.sin(y) + (0.3 if s == "L" else -0.3) * math.cos(y), 0, math.cos(y))
    return {"hips": {"pos": (hx, hy, hz), "rot": (pit, yaw, 0)}, "spine": (K([(0, 0.14), (1.6, 0.18), (3.0, 0.10)], t), -0.4 * yaw, 0), "head": (K([(0, 0.22), (1.3, 0.35), (1.7, 0.58), (2.3, 0.50), (2.7, 0.30), (3.0, 0.15)], t), 0.1 * yaw, 0),
            "legL": leg(fl, pl, tl, "L", yaw=yl, pole=pole("L", 0.6 * yl)), "legR": leg(fr, pr, tr, "R", yaw=yr, pole=pole("R", 0.6 * yr)), "armL": arm(h("L"), "L", pole=(0.6, -0.4, -0.8)), "armR": arm(h("R"), "R", pole=(-0.6, -0.4, -0.8))}

SHOTS = [(0.0, 3.0, 1.0, [(0.0, (-6.4, 1.25, 1.5), (0.0, 0.80, 1.4), 1900), (1.5, (-6.2, 1.2, 2.2), (0.0, 0.80, 2.3), 1950), (3.0, (-6.2, 1.2, 2.4), (0.2, 0.80, 2.5), 1950)]),
         (1.22, 2.50, 0.4, [(1.22, (-3.3, 0.95, 0.45), (-0.05, 0.78, 2.35), 1760), (2.50, (-3.2, 0.95, 0.3), (0.10, 0.78, 2.5), 1720)])]
