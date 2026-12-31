"""THE KNEECAP, he reads it. The same attack as kneecap_win up to 1.60 s. The defender never stabs: he drops off two steps,
lets the ball come off the knee, and kills it out of the air with the inside of his left foot, then takes it away. The attacker checks and stops."""
import math
import numpy as np
import kneecap_win as W
from kneecap_win import K, ease, lerp, foot, arm, hang, chest, leg, runarms, DEF_AT, G

NAME, LABEL, DUR = "kneecap_read", "", 3.1
TS, TP = 1.77, 2.42                                                  # he kills it in the air; he takes it away
DT = [(TS, "L"), (TP, "R")]                                          # the defender's touches (build_move.py only lists the attacker's)
TOUCHES = W.TOUCHES[:2]
_S = W.ball(TS); _V = np.array([0.02, -0.34]); _L = TS + math.sqrt(2 * _S[2] / G); _P = _S[:2] + _V * (_L - TS); _D = _P + _V * 0.18
V = np.array([-0.97, -0.22])
def ball(t):
    if t < TS: return W.ball(t)
    if t < _L: s = t - TS; return np.array([*(_S[:2] + _V * s), _S[2] - G * s * s / 2])
    if t < TP:                                                       # one dead little bounce, then it sits
        u = min(1, (t - _L) / (TP - _L)); s = t - _L; return np.array([*(_P + (_D - _P) * (1 - (1 - u) ** 2)), max(0.0, 0.62 * s - G * s * s / 2)])
    s = t - TP; return np.array([*(_D + V * (3.2 * s - 0.65 * s * s)), 0.0])
def D_own(p): return np.array([DEF_AT[0] - p[0], DEF_AT[1] - p[1]])  # the attacker's frame -> the defender's own

SW = 1.60
def attacker(rig, t):
    if t <= SW: return W.attacker(rig, t)
    P = {u: W.attacker(rig, u) for u in (SW - 0.10, SW - 0.05, SW)}
    def go(f, keys): return K([(u, f(P[u])) for u in P] + keys, t)
    fl, pl, tl = foot(t, [(1.96, 2.20, (-0.25, 1.02), 0.05)], (-0.35, 0.72)); pl = K([(1.60, -0.25), (1.70, 0.0)], t) if t < 1.75 else pl
    fr, pr, tr = foot(t, [(2.40, 2.62, (-0.56, 1.02), 0.04)], (-0.62, 1.16))
    if t < 1.95: fr = go(lambda p: np.asarray(p["legR"]["ankle"], float), [(1.72, (-0.50, 0.13, 0.92)), (1.83, (-0.62, 0.0, 1.16)), (1.95, (-0.62, 0.0, 1.16))]); fr[1] = max(0.0, fr[1]); pr = go(lambda p: p["legR"]["pitch"], [(1.74, 0.05), (1.83, -0.22), (1.92, 0.0)]); tr = 0.0
    yR = K([(1.70, 0), (1.83, -0.25)], t); yL = K([(1.96, 0), (2.20, -0.10)], t)
    hp = go(lambda p: np.array(p["hips"]["pos"], float), [(1.75, (-0.43, -0.13, 0.78)), (1.90, (-0.46, -0.17, 0.94)), (2.10, (-0.45, -0.13, 1.00)), (2.4, (-0.43, -0.08, 0.98)), (2.8, (-0.41, -0.05, 0.96)), (3.1, (-0.41, -0.05, 0.96))])
    hr = go(lambda p: np.array(p["hips"]["rot"], float), [(1.75, (0.14, -0.28, 0.05)), (1.92, (0.0, -0.18, 0.0)), (2.3, (0.05, -0.12, 0)), (3.1, (0.06, -0.30, 0))])
    sp = go(lambda p: np.array(p["spine"], float), [(1.90, (0.08, 0.10, 0)), (2.3, (0.10, 0.02, 0)), (3.1, (0.12, -0.10, 0))])
    hd = go(lambda p: np.array(p["head"], float), [(1.75, (0.08, 0.10, 0)), (2.0, (0.25, 0.10, 0)), (2.4, (0.28, 0.05, 0)), (2.8, (0.22, -0.15, 0)), (3.1, (0.18, -0.25, 0))])
    w = K([(1.45, 0.8), (1.70, 0.45), (1.90, 0.9), (2.35, 0.35), (2.7, 0.0)], t); dr = K([(2.1, 0), (2.7, 1.0)], t)
    a = runarms(t, [(1.3, 0.2), (1.60, 0.9), (1.85, 0.0), (3.1, 0.0)], w, wl=(0.42, -0.14, 0.10), wr=(0.42, -0.16, 0.06))
    q = W.attacker(rig, t); j = ease((t - SW) / 0.16)                # the arms carry on from the win for a moment, then settle
    aL, aR = [arm((lambda c, h=x["hand"], s=s, o=q["arm" + s]["hand"]: lerp(o(c), lerp(h(c), hang(s, out=0.10)(c), dr), j)), s, pole=x["pole"]) for x, s in zip(a, "LR")]
    return {"hips": {"pos": tuple(hp), "rot": tuple(hr)}, "spine": tuple(sp), "head": tuple(hd), "legL": leg(fl, pl, tl, "L", yaw=yL, pole=(0.12, 0, 1)), "legR": leg(fr, pr, tr, "R", yaw=yR, pole=(-0.2, 0, 1)), "armL": aL, "armR": aR}

def side(b, yaw, s, gap=0.004, along=0.075):
    """The ankle that puts the INSIDE of this boot on a ball at b (his own frame)."""
    sx = -1 if s == "L" else 1; n = np.array([sx * math.cos(yaw), -sx * math.sin(yaw)]); f = np.array([math.sin(yaw), math.cos(yaw)]); return np.asarray(b) - n * (0.154 + gap) - f * along
YB = 1.15                                                            # the left foot turned out to kill it
def defender(rig, t):
    fl, pl, tl = foot(t, [(0.10, 0.36, (0.20, 0.10), 0.05), (0.98, 1.22, (0.38, -0.66), 0.06), (1.48, 2.10, (0.66, -1.28), 0.05), (2.66, 2.96, (1.34, -0.98), 0.12)], (0.21, 0.24))
    fr, pr, tr = foot(t, [(0.72, 0.96, (-0.12, -0.34), 0.05), (1.22, 1.46, (0.24, -1.12), 0.06), (2.16, 2.64, (0.98, -0.72), 0.06), (2.92, 3.20, (1.70, -0.60), 0.12)], (-0.20, 0.02))
    yl = K([(0.98, 0), (1.48, 0.15), (1.68, YB), (1.82, YB), (2.10, 0.55), (2.66, 0.55), (2.94, 1.3)], t)
    if 1.48 < t < 2.10:                                              # up to meet it, give with it, and down again beside it
        q = side(D_own(_S), YB, "L", -0.006); y = _S[2] + 0.005
        fl = K([(1.48, (0.38, 0.055, -0.66)), (1.58, (0.50, 0.20, -0.86)), (1.68, (q[0] - 0.01, y - 0.02, q[1] + 0.02)), (TS, (q[0], y, q[1])), (1.84, (q[0] - 0.01, y - 0.06, q[1] - 0.10)), (1.96, (0.67, 0.12, -1.22)), (2.10, (0.66, 0.0, -1.28))], t)
        pl = K([(1.48, 0.5), (1.60, 0.3), (1.70, 0.0), (1.85, 0.0), (2.10, -0.25)], t); tl = K([(1.48, 0.5), (1.58, 0)], t)
    yr = K([(1.22, 0), (1.46, 0.05), (2.16, 0.05), (TP, 0.0), (2.62, 0.75), (2.92, 0.9), (3.18, 1.2)], t)
    if 2.16 < t < 2.64:                                              # the inside of the right foot pushes it away to his left
        q = side(D_own(_D), 0.0, "R"); fr = K([(2.16, (0.24, 0.055, -1.12)), (2.29, (0.32, 0.17, -0.98)), (TP, (q[0], 0.035, q[1])), (2.47, (q[0] + 0.08, 0.05, q[1])), (2.64, (0.98, 0.0, -0.72))], t); pr = K([(2.16, 0.5), (2.30, 0.35), (TP, 0.0), (2.64, -0.25)], t); tr = K([(2.16, 0.5), (2.28, 0)], t)
    hx = K([(0, 0), (0.70, 0.0), (0.96, 0.05), (1.22, 0.15), (1.46, 0.27), (TS, 0.31), (2.0, 0.38), (2.18, 0.50), (TP, 0.60), (2.64, 0.82), (2.96, 1.22), (3.1, 1.40)], t)
    hz = K([(0, 0.10), (0.5, 0.04), (0.70, 0.02), (0.96, -0.24), (1.22, -0.66), (1.46, -1.06), (TS, -1.20), (2.0, -1.20), (2.18, -1.16), (TP, -1.06), (2.64, -0.94), (2.96, -0.84), (3.1, -0.80)], t)
    hy = K([(0, -0.09), (0.5, -0.13), (0.8, -0.14), (1.22, -0.12), (1.50, -0.11), (TS, -0.06), (2.05, -0.12), (TP, -0.12), (2.64, -0.10), (2.80, -0.05), (2.96, -0.10), (3.1, -0.06)], t)
    yaw = K([(0.8, 0), (1.3, 0.08), (TS, 0.30), (2.1, 0.20), (TP, 0.25), (2.66, 0.75), (3.0, 1.15), (3.1, 1.2)], t)
    pit = K([(0, 0.16), (0.7, 0.18), (1.3, 0.10), (TS, 0.0), (2.1, 0.16), (2.6, 0.22), (3.1, 0.20)], t); rol = K([(1.45, 0), (TS, -0.12), (2.05, 0)], t)
    up = K([(0.7, 0), (1.2, 0.4), (1.7, 1), (2.1, 0.7), (2.6, 0)], t)
    def h(s): return lambda c: lerp(chest(c, s, (0.27, -0.34, 0.14)), chest(c, s, (0.46, -0.10, 0.06)), up)
    def pole(s, y): return (math.sin(y) + (0.22 if s == "L" else -0.3) * math.cos(y), 0, math.cos(y))
    return {"hips": {"pos": (hx, hy, hz), "rot": (pit, yaw, rol)}, "spine": (K([(0, 0.12), (1.3, 0.10), (TS, 0.16), (3.1, 0.10)], t), -0.4 * yaw, -0.6 * rol), "head": (K([(0, 0.26), (0.9, 0.38), (1.2, 0.22), (1.45, 0.12), (TS, 0.48), (2.1, 0.55), (TP, 0.45), (3.1, 0.12)], t), K([(1.2, 0), (TS, 0.15), (2.5, 0.0)], t), 0),
            "legL": leg(fl, pl, tl, "L", yaw=yl, pole=pole("L", 0.7 * yl)), "legR": leg(fr, pr, tr, "R", yaw=yr, pole=pole("R", 0.7 * yr)), "armL": arm(h("L"), "L", pole=(0.6, -0.4, -0.8)), "armR": arm(h("R"), "R", pole=(-0.6, -0.4, -0.8))}

SHOTS = [(0.0, 3.1, 1.0, [(0.0, (-6.2, 1.2, 0.7), (0.0, 0.82, 0.8), 2100), (1.4, (-6.4, 1.2, 1.2), (0.0, 0.82, 1.4), 1950), (3.1, (-6.8, 1.25, 1.5), (-0.5, 0.82, 1.7), 1950)]),
         (0.85, 2.55, 0.4, [(0.85, (-4.2, 0.95, 0.3), (0.0, 0.82, 1.0), 1900), (1.45, (-4.2, 0.95, 0.0), (-0.1, 0.80, 1.45), 1800), (2.55, (-4.3, 1.0, -0.2), (-0.25, 0.80, 1.7), 1900)])]
