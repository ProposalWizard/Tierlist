"""THE YO-YO, the defender reads it: he holds his ground on the loose touch, lets the ball brake, then steps in on balance, puts his left sole on it and drags it away.
The attacker is the win file's until his left foot is down, then he waits for a lunge that never comes, and stops."""
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import yoyo_win as W
from yoyo_win import K, ease, lerp, foot, arm, hang, chest, leg, toe_leg, swing, guard, clamp, G, BX, DIE, _z, C
from clips import blend

NAME, LABEL, DUR = "yoyo_read", "", 3.1
TOUCHES = [W.TOUCHES[0]]
DEF_AT = (0.16, 3.86, math.pi)
ZD = _z(DIE); STOP = ZD + W.V1 ** 2 / 2; ON, PULL, HOME, DRAG = 2.10, 2.20, 2.52, 0.42      # his sole on, the drag starts, ends, how far
def _zr(t):
    if t <= DIE: return _z(t)
    q = min(t - DIE, W.V1); return ZD + W.V1 * q - q * q / 2 + DRAG * ease((t - PULL) / (HOME - PULL))
def ball(t): return np.array([BX, _zr(t)])
def SPIN(t): return W.SPIN(min(t, DIE)) + (_zr(max(t, DIE)) - ZD) / C

T0 = 1.56
def attacker(rig, t):
    if t <= T0: return W.attacker(rig, t)
    w = W.attacker(rig, min(t, 1.62)); fl, pl, tl = foot(t, [(1.26, 1.58, (0.17, 1.70), 0.10)], (0.14, 0.84))
    fr, pr, tr = swing(t, [(T0, (-0.15, G, 0.63), 1.15), (1.72, (-0.15, G, 0.64), 1.20), (1.84, (-0.17, 0.12, 0.86), 0.90), (1.98, (-0.17, 0.09, 1.30), 0.30), (2.10, (-0.17, G, 1.52), 0.0)], "R")
    hx = K([(T0, 0.08), (1.8, 0.10), (2.1, 0.03), (3.1, 0.0)], t); hz = K([(1.44, 1.18), (T0, 1.39), (1.70, 1.49), (1.90, 1.52), (2.1, 1.50), (2.5, 1.42), (3.1, 1.40)], t); hy = K([(1.44, -0.17), (T0, -0.18), (1.75, -0.17), (1.95, -0.10), (2.12, -0.12), (2.5, -0.05), (3.1, -0.03)], t)
    pit = K([(T0, 0.25), (1.8, 0.26), (2.1, 0.12), (2.5, 0.03), (3.1, 0.05)], t); yaw = K([(T0, -0.03), (2.1, 0.06), (3.1, 0.0)], t)
    op = clamp(K([(1.62, 0), (1.90, 0.7), (2.20, 1.0), (2.6, 0.5), (3.0, 0)], t))
    def h(s): return lambda c: lerp(chest(c, s, (0.14, -0.45, 0.05)), chest(c, s, (0.36, -0.26, 0.12)), op)
    p = {"hips": {"pos": (hx, hy, hz), "rot": (pit, yaw, 0.0)}, "spine": (K([(T0, 0.38), (1.85, 0.16), (2.3, 0.06), (3.1, 0.18)], t), -0.6 * yaw, 0), "head": (K([(T0, 0.22), (1.9, 0.12), (2.2, 0.34), (3.1, 0.34)], t), 0, 0),
         "legL": leg(fl, pl, tl, "L"), "legR": leg(fr, pr, tr, "R"), "armL": arm(h("L"), "L", pole=(0.5, -0.5, -0.8)), "armR": arm(h("R"), "R", pole=(-0.5, -0.5, -0.8))}
    k = ease((t - T0) / 0.14)
    if k < 1: o = blend(w, p, k); o["legL"], o["legR"] = p["legL"], p["legR"]; return o
    return p

def dsole(t):                                                       # his sole on the ball, from its far side over the top to his side, in his own frame
    a = math.radians(K([(ON, -14), (PULL, -14), (HOME, 26)], t)); return (DEF_AT[0] - BX, 0.11 + 0.153 * math.cos(a), DEF_AT[1] - _zr(t) - 0.153 * math.sin(a))
def defender(rig, t):
    """The loose touch (1.08) only makes him set his feet. The ball brakes (about 1.55): two short steps, sole on at 2.10, drag, and he stands over it."""
    if t < 1.80: fl, pl, tl = foot(t, [(0.30, 0.52, (0.22, 0.10), 0.05), (1.22, 1.38, (0.24, 0.16), 0.04)], (0.22, 0.20))
    elif t < ON: s = dsole(ON); fl, pl, tl = swing(t, [(1.80, (0.26, G, 0.33), 0.10), (1.88, (0.26, 0.13, 0.52), 0.70), (1.97, (0.26, 0.31, 1.12), 0.15), (2.04, (0.26, 0.33, 1.56), -0.20), (ON, s, -0.20)], "L")
    else: pl = K([(ON, -0.20), (PULL, -0.20), (HOME, -0.40)], t); fl, tl = toe_leg(dsole(t), pl, "L"), 0.0
    fr, pr, tr = foot(t, [(0.06, 0.28, (-0.21, 0.0), 0.05), (0.70, 0.92, (-0.22, -0.08), 0.05), (1.24, 1.40, (-0.24, -0.02), 0.04), (1.54, 1.82, (-0.12, 0.82), 0.08)], (-0.21, 0.08))
    hx = K([(0, 0.02), (0.5, 0.0), (1.5, 0.0), (1.82, 0.0), (2.10, -0.02), (3.1, -0.03)], t); hz = K([(0, 0.12), (0.5, 0.05), (1.1, 0.02), (1.40, 0.10), (1.60, 0.30), (1.82, 0.70), (2.0, 1.02), (2.15, 1.14), (2.30, 1.10), (2.55, 0.94), (3.1, 0.90)], t)
    hy = K([(0, -0.12), (0.5, -0.14), (1.1, -0.18), (1.30, -0.22), (1.5, -0.19), (1.82, -0.16), (2.10, -0.13), (2.5, -0.07), (3.1, -0.05)], t); yaw = K([(0, 0), (1.55, 0.05), (1.85, -0.08), (2.1, -0.05), (3.1, 0.05)], t)
    pit = K([(0, 0.18), (1.2, 0.26), (1.5, 0.26), (1.85, 0.20), (2.10, 0.16), (2.5, 0.10), (3.1, 0.03)], t); rol = 0.0
    up = clamp(K([(1.05, 0), (1.30, 0.35), (1.7, 0.2), (2.10, 0.55), (2.6, 0.2), (3.0, 0)], t)); drop = clamp(K([(2.4, 0), (2.9, 0.7)], t))
    def h(s): return lambda c: lerp(guard(c, s, up), hang(s, out=0.12)(c), drop)
    return {"hips": {"pos": (hx, hy, hz), "rot": (pit, yaw, rol)}, "spine": (K([(0, 0.14), (1.4, 0.18), (2.3, 0.10), (3.1, 0.04)], t), -0.6 * yaw, 0), "head": (K([(0, 0.22), (1.1, 0.40), (2.1, 0.48), (2.6, 0.35), (3.1, 0.02)], t), 0, 0),
            "legL": leg(fl, pl, tl, "L"), "legR": leg(fr, pr, tr, "R"), "armL": arm(h("L"), "L", pole=(0.6, -0.4, -0.8)), "armR": arm(h("R"), "R", pole=(-0.6, -0.4, -0.8))}

SHOTS = [(0.0, 3.1, 1.0, [(0.0, (-5.0, 1.10, 1.6), (0.0, 0.82, 1.85), 1500), (1.5, (-4.5, 1.0, 2.2), (0.0, 0.80, 2.3), 1500), (2.2, (-3.9, 1.0, 2.1), (0.0, 0.85, 2.15), 1500), (3.1, (-3.9, 1.0, 2.15), (0.0, 0.88, 2.2), 1500)]),
         (1.0, 2.8, 0.4, [(1.0, (-3.0, 0.7, 3.8), (0.0, 0.80, 2.35), 1200), (2.8, (-2.9, 0.7, 3.5), (0.0, 0.82, 2.2), 1250)])]
