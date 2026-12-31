"""THE KNEECAP, he beats him. Claude's steps (claude-answer.md, 4): right sole on the ball, roll it back, toes under it, flick it to knee height,
right foot down, left knee up and through it, forward and to his right, past the defender's hip; land on the left foot and sprint.
Frame: metres, x = the attacker's left, z = the way he runs. Foot targets are the ankle's ground point."""
import math, os, sys
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *[".."] * 5)); sys.path.insert(0, ROOT + "/tools/anims3d")
from curves import K, ease, lerp, foot
from clips import arm, hang, chest, leg
from rig import qrot, euler

NAME, LABEL, DUR = "kneecap_win", "", 3.6
G = 9.81
T0, T1, TF, TU, TK = 0.45, 0.76, 0.93, 1.06, 1.31                    # sole on, sole off, toes under it, it leaves the boot, THE KNEE
T2 = 2.90                                                            # the touch when he is past
TOUCHES = [(T0, T1, "R"), (TF, TU, "R"), (T2, T2, "R")]              # the knee touch is not a boot touch: build_move.py can't list it (measured by hand)
UP = 2.90; UX, UZ = 0.40, 0.60                                       # how it leaves the toes (m/s)
KV = np.array([-1.28, 4.05, 1.75])                                   # how it leaves the knee: x, z, up
H0 = UP * (TU - TF) / 2                                              # it sits on the rising toes until here

def _fly(p, v, s): return np.array([p[0] + v[0] * s, p[1] + v[1] * s, p[2] + v[2] * s - G * s * s / 2])
_K = _fly(np.array([-0.115, 0.335, H0]), np.array([UX, UZ, UP]), TK - TU)
_B = []                                                              # the bounces: (start time, place, speed)
def _bounces():
    t, p, v = TK, _K, KV
    for e in (0.52, 0.42, 0.0):
        s = (v[2] + math.sqrt(v[2] ** 2 + 2 * G * p[2])) / G; _B.append((t, p, v, t + s)); p = _fly(p, v, s); p[2] = 0; v = np.array([v[0] * 0.74, v[1] * 0.84, (G * s - v[2]) * e]); t += s
    _B.append((t, p, v, 99))
_bounces()
def _after(t):
    for a, p, v, b in _B:
        if t < b: s = t - a; return _fly(p, v, s) if b < 99 else np.array([p[0] + v[0] * s * (1 - 0.15 * s), p[1] + v[1] * s * (1 - 0.15 * s), 0.0])
def ball(t):
    if t < TF: z = K([(0, 0.665), (T0, 0.62), (0.54, 0.605), (T1, 0.415), (TF, 0.315)], t); return np.array([-0.115, z, 0.0])
    if t < TU: s = t - TF; u = s / (TU - TF); return np.array([-0.115, 0.315 + 0.02 * u * u, UP / (TU - TF) * s * s / 2])
    if t < TK: return _fly(np.array([-0.115, 0.335, H0]), np.array([UX, UZ, UP]), t - TU)
    if t < T2: return _after(t)
    s = t - T2; p = _after(T2); return np.array([p[0] - 0.25 * s, p[1] + 4.6 * s - 0.65 * s * s, 0.0])
def SPIN(t):                                                         # rolls back, a little backspin off the toes, forward again off the knee
    r = lambda z: z / (2 * math.pi * 0.11)
    if t < TF: return r(ball(t)[1] - 0.665)
    a = r(0.315 - 0.665)
    if t < TK: return a - 1.0 * (t - TF)
    a -= 1.0 * (TK - TF); b = _B[0][3]
    if t < b: return a + 1.2 * (t - TK)
    return a + 1.2 * (b - TK) + r(ball(t)[1] - ball(b)[1])

def runarms(t, keys, wide=0.0, wl=(0.42, -0.22, 0.12), wr=(0.42, -0.22, 0.12)):
    f = K(keys, t)
    def h(s, g, w): return lambda c: lerp(chest(c, s, (0.13, -0.31 + 0.07 * g, 0.03 + 0.24 * g)), chest(c, s, w), wide)
    return arm(h("L", -f, wl), "L", pole=(0.5, -0.5, -0.8)), arm(h("R", f, wr), "R", pole=(-0.5, -0.5, -0.8))
def toe_at(rig, p, pitch, sx):                                       # the ankle target that puts the toe of the boot exactly at p
    return np.array(p, float) - qrot(euler(pitch, 0, 0), np.array([sx * 0.02, -0.105, 0.165])) - np.array([0, rig.ankleY, 0])

def attacker(rig, t):
    fl, pl, tl = foot(t, [(1.09, 1.60, (-0.35, 0.72), 0.1), (1.74, 2.10, (-0.84, 2.62), 0.24), (2.24, 2.62, (-1.10, 4.42), 0.26), (2.76, 3.14, (-1.36, 6.25), 0.26), (3.28, 3.66, (-1.45, 8.1), 0.26)], (0.13, 0.0))
    poleL, yR = (0.12, 0, 1), 0.0
    if 1.09 < t < 1.60:                                              # the knee: heel tucked, thigh up and through the ball, then down on this foot
        fl = K([(1.09, (0.13, 0.055, 0.0)), (1.19, (0.10, 0.20, -0.12)), (1.25, (0.085, 0.25, -0.10)), (TK, (0.065, 0.245, -0.02)), (1.37, (0.02, 0.30, 0.12)), (1.46, (-0.15, 0.20, 0.42)), (1.60, (-0.35, 0.0, 0.72))], t)
        pl = K([(1.09, 0.55), (1.20, 0.75), (TK, 0.55), (1.45, 0.15), (1.60, -0.2)], t); tl = K([(1.09, 0.5), (1.2, 0)], t); poleL = K([(1.09, (0.12, 0, 1)), (TK, (-0.05, 0, 1)), (1.60, (0.0, 0, 1))], t)
    fr, pr, tr = foot(t, [(1.48, 1.85, (-0.88, 1.66), 0.22), (1.98, 2.36, (-1.14, 3.52), 0.26), (2.50, 2.93, (-1.42, 5.38), 0.20), (3.02, 3.40, (-1.60, 7.2), 0.26), (3.53, 3.92, (-1.60, 9.0), 0.26)], (-0.13, 0.10))
    if t < 1.20:
        def sole(u): b = ball(u); return np.array([b[0] - 0.005, 0.216, b[1] - 0.085])
        def under(u):                                                # the toe end sits under and behind the ball, and tips up as it lifts
            b = ball(u); k = (u - TF) / (TU - TF); al = math.radians(25 + 25 * k * k); p = -0.40 * k * k
            return toe_at(rig, (b[0], 0.11 + b[2] - 0.157 * math.sin(al), b[1] - 0.157 * math.cos(al)), p, -1), p
        if t < T0: fr = K([(0.0, (-0.14, 0.03, -0.32)), (0.12, (-0.14, 0.14, -0.12)), (0.30, (-0.13, 0.28, 0.32)), (T0, sole(T0))], t); pr = K([(0, 0.5), (0.15, 0.4), (0.32, 0.05), (T0, 0.02)], t); tr = K([(0, 0.4), (0.12, 0)], t)
        elif t <= T1: fr = sole(t); pr = K([(T0, 0.02), (T1, 0.12)], t); tr = 0.0
        elif t < TF: a, p = under(TF); fr = K([(T1 - 0.05, sole(T1 - 0.05)), (T1, sole(T1)), (0.82, (-0.125, 0.235, 0.12)), (0.88, (-0.105, 0.09, -0.005)), (TF, a), (TF + 0.03, under(TF + 0.03)[0])], t); pr = K([(T1, 0.12), (0.84, 0.10), (TF, p)], t); tr = 0.0
        elif t <= TU: fr, pr = under(t); tr = 0.0
        else: a, p = under(TU); fr = K([(TU - 0.03, under(TU - 0.03)[0]), (TU, a), (1.10, (-0.12, 0.15, 0.09)), (1.20, (-0.13, 0.0, 0.10))], t); pr = K([(TU, p), (1.12, -0.2), (1.20, 0.0)], t); tr = 0.0
        fr = np.array([fr[0], max(-0.01, fr[1]), fr[2]])
    hx = K([(0, 0.02), (0.45, 0.07), (0.95, 0.06), (1.12, 0.0), (1.24, -0.06), (TK, -0.07), (1.45, -0.16), (1.60, -0.36), (1.85, -0.72), (2.10, -0.94), (2.36, -1.06), (2.62, -1.18), (2.88, -1.32), (3.14, -1.44), (3.6, -1.55)], t)
    hz = K([(0, -0.16), (0.30, -0.02), (0.55, 0.04), (0.80, 0.0), (0.95, -0.04), (1.10, -0.02), (1.20, 0.03), (TK, 0.08), (1.45, 0.25), (1.60, 0.52), (1.85, 1.36), (2.10, 2.30), (2.36, 3.24), (2.62, 4.16), (2.88, 5.06), (3.14, 5.98), (3.40, 6.92), (3.6, 7.64)], t)
    hy = K([(0, -0.05), (0.45, -0.05), (0.80, -0.08), (0.95, -0.10), (1.08, -0.07), (1.20, -0.05), (TK, -0.02), (1.45, -0.05), (1.60, -0.10), (1.74, -0.05), (1.85, -0.08), (1.98, -0.02), (2.10, -0.07), (2.23, -0.02), (2.36, -0.07), (2.49, -0.02), (2.62, -0.07), (2.75, -0.02), (2.88, -0.07), (3.01, -0.02), (3.14, -0.07), (3.27, -0.02), (3.40, -0.07), (3.6, -0.02)], t)
    yaw = K([(0, 0.06), (0.45, 0.10), (0.95, -0.04), (1.15, 0.10), (TK, -0.28), (1.45, -0.42), (1.60, -0.42), (1.85, -0.15), (2.10, -0.32), (2.36, -0.02), (2.62, -0.24), (2.88, -0.02), (3.14, -0.20), (3.40, 0.0), (3.6, -0.1)], t)
    pit = K([(0, 0.06), (0.8, 0.12), (0.95, 0.16), (1.12, 0.04), (TK, -0.06), (1.45, 0.12), (1.65, 0.30), (2.1, 0.26), (2.7, 0.18), (3.6, 0.15)], t); rol = K([(0.9, -0.03), (1.15, 0.03), (TK, 0.08), (1.60, 0.14), (1.9, 0.02), (2.3, 0)], t)
    w = K([(0, 0.2), (0.45, 0.6), (0.95, 0.75), (TK, 1.0), (1.45, 0.8), (1.70, 0.0)], t)
    aL, aR = runarms(t, [(0, 0.5), (0.5, 0.0), (1.3, 0.2), (1.60, 0.9), (1.85, -0.9), (2.10, 0.95), (2.36, -0.95), (2.62, 0.95), (2.88, -0.95), (3.14, 0.95), (3.40, -0.95), (3.6, -0.3)], w, wl=(0.42, -0.22, -0.02), wr=(0.42, -0.14, 0.16))
    return {"hips": {"pos": (hx, hy, hz), "rot": (pit, yaw, rol)}, "spine": (K([(0, 0.10), (0.95, 0.20), (TK, 0.12), (1.7, 0.10), (3.6, 0.07)], t), -0.7 * yaw, -0.6 * rol),
            "head": (K([(0, 0.42), (0.95, 0.55), (1.15, 0.40), (TK, 0.42), (1.45, 0.05), (1.8, -0.10), (2.3, 0.10), (2.75, 0.36), (3.1, 0.05), (3.6, 0)], t), -0.3 * yaw + K([(TK, 0), (1.45, -0.30), (1.9, -0.15), (2.4, 0)], t), 0),
            "legL": leg(fl, pl, tl, "L", pole=tuple(poleL)), "legR": leg(fr, pr, tr, "R", yaw=yR), "armL": aL, "armR": aR}

# The defender, in HIS OWN frame (his left foot is on the attacker's right).
DEF_AT = (0.10, 1.50, math.pi)
def defender(rig, t):
    """Close and square. Sees the ball roll loose, stabs at it along the grass with his left foot. It goes over that foot and past his hip."""
    fl, pl, tl = foot(t, [(0.10, 0.36, (0.20, 0.10), 0.05), (0.80, 1.05, (0.15, 0.68), 0.035), (1.62, 1.92, (0.13, -0.24), 0.08), (2.36, 2.62, (0.42, -0.66), 0.10), (2.98, 3.24, (0.84, -1.22), 0.12)], (0.21, 0.24))
    fr, pr, tr = foot(t, [(0.40, 0.64, (-0.20, -0.10), 0.05), (2.06, 2.32, (0.40, 0.04), 0.09), (2.66, 2.92, (0.80, -0.66), 0.11), (3.28, 3.54, (1.15, -1.25), 0.12)], (-0.20, 0.02))
    hx = K([(0, 0), (0.78, -0.02), (1.05, 0.02), (1.5, 0.03), (1.8, 0.02), (2.0, 0.05), (2.3, 0.16), (2.62, 0.30), (2.92, 0.50), (3.24, 0.72), (3.6, 0.95)], t)
    hz = K([(0, 0.10), (0.5, 0.02), (0.78, 0.03), (1.05, 0.25), (1.35, 0.27), (1.6, 0.22), (1.8, 0.10), (2.0, 0.02), (2.3, -0.12), (2.62, -0.36), (2.92, -0.64), (3.24, -0.95), (3.6, -1.22)], t)
    hy = K([(0, -0.09), (0.5, -0.12), (0.78, -0.15), (1.05, -0.24), (1.35, -0.23), (1.6, -0.19), (2.0, -0.12), (2.6, -0.08), (3.6, -0.05)], t)
    yaw = K([(0.8, 0), (1.05, -0.18), (1.4, -0.12), (1.7, 0.25), (2.0, 0.9), (2.3, 1.65), (2.62, 2.15), (3.0, 2.35), (3.6, 2.4)], t)
    pit = K([(0, 0.16), (0.78, 0.20), (1.05, 0.34), (1.4, 0.22), (1.8, 0.16), (2.4, 0.12), (3.6, 0.12)], t)
    yl = K([(1.62, 0), (1.90, 0.95), (2.36, 1.2), (2.60, 2.1), (2.98, 2.2), (3.22, 2.4)], t); yr = K([(2.06, 0), (2.30, 1.65), (2.66, 1.8), (2.90, 2.3), (3.3, 2.4)], t)
    up = K([(0.8, 0), (1.05, 1), (1.45, 0.8), (1.85, 0.0)], t); drop = K([(2.0, 0), (2.5, 0.6)], t)
    def h(s): return lambda c: lerp(lerp(chest(c, s, (0.27, -0.34, 0.14)), chest(c, s, (0.44, 0.0, -0.10) if s == "L" else (0.42, -0.10, 0.14)), up), hang(s, out=0.12)(c), drop)
    look = K([(1.25, 0), (1.45, 0.35), (1.7, 0.75), (2.1, 0.6), (2.8, 0.3), (3.6, 0.1)], t)
    def pole(s, y): return (math.sin(y) + (0.22 if s == "L" else -0.3) * math.cos(y), 0, math.cos(y))
    return {"hips": {"pos": (hx, hy, hz), "rot": (pit, yaw, 0)}, "spine": (K([(0, 0.12), (1.05, 0.22), (1.5, 0.10), (2.5, 0.06)], t), K([(0.8, 0), (1.05, 0.12), (1.7, 0.2), (3.4, 0.05)], t), 0), "head": (K([(0, 0.26), (0.9, 0.42), (1.15, 0.30), (1.40, -0.05), (1.8, 0.0), (3.6, 0.08)], t), look, 0),
            "legL": leg(fl, pl, tl, "L", yaw=yl, pole=pole("L", yl)), "legR": leg(fr, pr, tr, "R", yaw=yr, pole=pole("R", yr)), "armL": arm(h("L"), "L", pole=(0.6, -0.4, -0.8)), "armR": arm(h("R"), "R", pole=(-0.6, -0.4, -0.8))}

SHOTS = [(0.0, 3.6, 1.0, [(0.0, (-6.2, 1.2, 0.5), (0.0, 0.82, 0.75), 2100), (1.4, (-6.2, 1.2, 0.8), (0.0, 0.82, 1.1), 2100), (3.6, (-8.4, 1.5, 4.4), (-0.4, 0.82, 5.0), 1500)]),
         (0.42, 1.72, 0.4, [(0.42, (-3.6, 0.95, 3.7), (0.0, 0.80, 0.75), 2150), (1.72, (-3.8, 1.0, 4.4), (-0.12, 0.80, 1.05), 2000)])]
