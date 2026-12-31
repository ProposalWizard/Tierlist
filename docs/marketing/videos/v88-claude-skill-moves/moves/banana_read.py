"""THE BANANA SKIN, the defender reads it: he stays on his toes through the fall, then side-steps and blocks the jab with the inside of his left boot.
The attacker is the win file's up to the jab, then he checks and stops."""
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import banana_win as W
from banana_win import K, ease, lerp, foot, arm, hang, chest, leg, toe_leg, swing, guard, clamp, G, B2, JAB
from clips import blend

NAME, LABEL, DUR = "banana_read", "", 3.1
TOUCHES = W.TOUCHES
DEF_AT = (0.16, 4.0, math.pi)
DIR = np.array([-0.17, 1.0]); HIT = 0.96                            # how far up the pitch the ball gets before his boot stops it
TB = JAB + (6.3 - math.sqrt(6.3 ** 2 - 4 * 1.05 * HIT)) / 2.1       # when
BLOCK = B2 + DIR * HIT
def ball(t):
    if t <= TB: return W.ball(t)
    q = min(t - TB, 0.35); return BLOCK - DIR * (0.34 * q - 0.486 * q * q) * 1.0
REST = ball(9.0)
def own(p): return (DEF_AT[0] - p[0], DEF_AT[1] - p[1])            # the attacker's frame -> the defender's

def attacker(rig, t):
    w = W.attacker(rig, min(t, 2.12))
    if t <= JAB: return w
    q = B2 - DIR / np.linalg.norm(DIR) * 0.152
    fr, pr, tr = swing(t, [(1.87, (-0.22, 0.09, 2.08), 0.45), (JAB, (q[0], 0.095, q[1]), 0.12), (2.00, (q[0] - 0.05, 0.13, q[1] + 0.16), 0.02), (2.09, (-0.36, 0.09, 2.66), -0.12), (2.17, (-0.38, G, 2.76), 0.0)], "R")
    if t < 2.42: fl, pl, tl = swing(t, [(JAB, (0.32, G, 2.385), 0.0), (2.12, (0.32, G, 2.385), 0.55), (2.42, (0.32, G, 2.385), 0.70)], "L")
    else: fl, pl, tl = swing(t, [(2.42, (0.32, G, 2.385), 0.70), (2.55, (0.22, 0.10, 2.52), 0.45), (2.70, (0.10, G, 2.60), 0.0)], "L")
    hx = K([(JAB, -0.06), (2.14, -0.20), (2.35, -0.22), (2.70, -0.14), (3.1, -0.13)], t); hz = K([(JAB, 2.31), (2.14, 2.56), (2.32, 2.60), (2.70, 2.48), (3.1, 2.46)], t); hy = K([(JAB, -0.35), (2.14, -0.22), (2.32, -0.18), (2.7, -0.05), (3.1, -0.03)], t)
    pit = K([(JAB, 0.80), (2.14, 0.46), (2.35, 0.24), (2.7, 0.10), (3.1, 0.06)], t); yaw = K([(JAB, 0.06), (2.2, -0.05), (3.1, -0.08)], t)
    def h(s): return lambda c: lerp(chest(c, s, (0.36, -0.26, 0.12)), hang(s, out=0.12)(c), ease((t - 2.45) / 0.45))
    p = {"hips": {"pos": (hx, hy, hz), "rot": (pit, yaw, 0.0)}, "spine": (K([(JAB, 0.2), (2.4, 0.12), (2.9, 0.20), (3.1, 0.22)], t), -0.5 * yaw, 0), "head": (K([(JAB, -0.30), (2.3, 0.05), (2.7, 0.22), (3.1, 0.30)], t), 0, 0),
         "legL": leg(fl, pl, tl, "L"), "legR": leg(fr, pr, tr, "R"), "armL": arm(h("L"), "L", pole=(0.5, -0.5, -0.8)), "armR": arm(h("R"), "R", pole=(-0.5, -0.5, -0.8))}
    k = ease((t - JAB) / 0.18)
    if k >= 1: return p
    o = blend(w, p, k); o["legR"] = p["legR"]; o["legL"] = p["legL"]; o["legL"]["pole"] = tuple(lerp(w["legL"]["pole"], p["legL"]["pole"], k)); return o

def defender(rig, t):
    """Sits, gives a hand's width, watches the ball and not the fall. The jab leg comes (1.80): he is already side-stepping, boot turned out, in the ball's way at 2.10."""
    b, r = own(BLOCK), own(REST); d = np.array([0.17, -1.0]) / 1.0143; m = np.array(b) + d * 0.156; ya = 1.10; tip = m + np.array([math.sin(ya), math.cos(ya)]) * 0.07
    if t < 1.80:
        fl, pl, tl = foot(t, [(0.14, 0.36, (0.21, 0.13), 0.05), (0.74, 0.96, (0.21, 0.02), 0.05), (1.42, 1.60, (0.25, 0.03), 0.04)], (0.21, 0.24)); yl = 0.0
        fr, pr, tr = foot(t, [(0.44, 0.66, (-0.21, -0.12), 0.05), (1.02, 1.24, (-0.21, -0.12), 0.05), (1.40, 1.58, (-0.24, -0.06), 0.04)], (-0.21, 0.0))
    else:
        yl = K([(1.82, 0), (2.02, ya), (2.38, ya), (2.60, 0.15)], t); on = 0.153; a = math.radians(24)
        fl, pl, tl = swing(t, [(1.80, (0.27, G, 0.193), 0.0), (1.86, (0.29, 0.07, 0.22), 0.15), (1.98, (tip[0] - 0.10, 0.075, tip[1] - 0.05), 0.0), (TB, (tip[0], 0.062, tip[1]), 0.0), (2.16, (tip[0], G, tip[1]), 0.0), (2.36, (tip[0], G, tip[1]), 0.0),
                               (2.46, (tip[0] - 0.02, 0.17, tip[1] - 0.05), 0.0), (2.58, (r[0] - 0.01, 0.31, r[1] - 0.10), -0.25), (2.68, (r[0], 0.11 + on * math.cos(a), r[1] - on * math.sin(a)), -0.38)], "L", yl)
        fr, pr, tr = foot(t, [(2.14, 2.34, (0.12, -0.02), 0.05)], (-0.24, -0.06))
    hx = K([(0, 0.02), (0.9, 0.0), (1.5, 0.0), (1.78, 0.03), (1.95, 0.18), (2.10, 0.32), (2.34, 0.36), (2.68, 0.24), (3.1, 0.22)], t); hz = K([(0, 0.10), (0.6, 0.02), (1.2, -0.04), (1.8, 0.0), (2.10, 0.18), (2.34, 0.16), (2.68, 0.10), (3.1, 0.10)], t)
    hy = K([(0, -0.12), (0.6, -0.13), (1.2, -0.17), (1.5, -0.20), (1.8, -0.22), (2.10, -0.20), (2.34, -0.14), (2.68, -0.06), (3.1, -0.05)], t)
    yaw = K([(0, 0), (1.8, 0), (2.10, 0.25), (2.4, 0.20), (2.8, 0.05)], t); pit = K([(0, 0.18), (1.3, 0.24), (1.8, 0.28), (2.10, 0.26), (2.5, 0.12), (3.1, 0.03)], t); rol = K([(1.8, 0), (1.98, -0.12), (2.2, 0.02), (2.5, 0)], t)
    up = clamp(K([(1.2, 0), (1.5, 0.35), (1.8, 0.4), (2.08, 0.8), (2.4, 0.3), (2.8, 0)], t)); drop = clamp(K([(2.4, 0), (2.9, 0.7)], t))
    def h(s): return lambda c: lerp(guard(c, s, up), hang(s, out=0.12)(c), drop)
    return {"hips": {"pos": (hx, hy, hz), "rot": (pit, yaw, rol)}, "spine": (K([(0, 0.14), (1.8, 0.18), (2.6, 0.05)], t), -0.6 * yaw, -0.5 * rol), "head": (K([(0, 0.22), (1.3, 0.42), (2.10, 0.42), (2.6, 0.30), (3.1, 0.05)], t), K([(1.8, 0), (2.1, 0.20), (2.6, 0.10), (3.1, -0.1)], t), 0),
            "legL": leg(fl, pl, tl, "L", yaw=yl, pole=tuple(K([(1.8, (0.12, 0, 1)), (2.05, (0.7, 0, 1)), (2.36, (0.7, 0, 1)), (2.6, (0.15, 0, 1))], t))), "legR": leg(fr, pr, tr, "R"), "armL": arm(h("L"), "L", pole=(0.6, -0.4, -0.8)), "armR": arm(h("R"), "R", pole=(-0.6, -0.4, -0.8))}

SHOTS = [(0.0, 3.1, 1.0, [(0.0, (-5.0, 1.10, 1.7), (0.0, 0.82, 2.0), 1500), (1.5, (-4.6, 1.0, 2.7), (0.0, 0.78, 2.85), 1500), (2.2, (-4.5, 1.0, 3.1), (0.0, 0.80, 3.15), 1500), (3.1, (-4.5, 1.05, 3.1), (0.0, 0.85, 3.15), 1500)]),
         (1.1, 2.8, 0.4, [(1.1, (-3.7, 0.9, 1.2), (0.0, 0.74, 2.95), 1350), (2.8, (-3.6, 0.9, 1.5), (-0.1, 0.80, 3.1), 1350)])]
