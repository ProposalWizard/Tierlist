"""THE BANANA SKIN (Claude's move 3), the defender buys it. Steps: ../claude-answer.md. Frame and tools: v64 kit/BUILD-THE-MOVE.md.
He dribbles slowly, scuffs his right toes behind the ball, falls onto a deep left knee with his left fingertips on the grass,
the defender steps in for the free ball, the right toe jabs it past the outside of that foot, and he drives off the left leg."""
import math, os, sys
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *[".."] * 5)); sys.path.insert(0, ROOT + "/tools/anims3d")
from curves import K, ease, lerp
from clips import arm, hang, chest, leg

NAME, LABEL, DUR = "banana_win", "", 3.2
T1, JAB = 0.56, 1.94                                                # the last dribble touch, the jab
TOUCHES = [(T1, T1, "R"), (JAB, JAB, "R")]
B1, B2 = np.array([-0.17, 1.19]), np.array([-0.26, 2.46])           # the ball at those two touches

def ball(t):
    """(x, z). Rolls slowly, one soft touch that dies on the grass a step ahead of him, then the jab."""
    if t <= T1: return np.array([-0.15, B1[1] - 0.95 * (T1 - t)]) + np.array([-0.02, 0]) * t / T1
    if t <= JAB:
        L = B2[1] - B1[1]; T = 1.20; u = min(1.0, (t - T1) / T); s = 2 * u - u * u
        return B1 + (B2 - B1) * s if L else B1
    q = t - JAB; z = 6.3 * q - 1.05 * q * q
    return B2 + np.array([-0.17, 1.0]) * z

def toe_leg(p, pitch, side, yaw=0.0):
    """The ankle target that puts the ball of the foot at p (x, y, z)."""
    sx = 0.02 if side == "L" else -0.02; c, s = math.cos(pitch), math.sin(pitch); y = -0.105 * c - 0.165 * s; z = -0.105 * s + 0.165 * c; cy, sy = math.cos(yaw), math.sin(yaw)
    return np.array([p[0] - (sx * cy + z * sy), p[1] - y - 0.15, p[2] - (z * cy - sx * sy)])
def _peel(p): return np.array([0.0, 0.045 + 0.105 * math.cos(p) + 0.165 * math.sin(p) - 0.15, 0.165 + 0.105 * math.sin(p) - 0.165 * math.cos(p)])
def foot(t, events, rest, lift_h=0.12, heel=0.55, land_pitch=-0.25):
    """curves.foot, but the heel peels up AROUND the planted toe, so the boot never slides on the grass."""
    at = np.array([rest[0], 0.0, rest[1]], float); landed = -1e9
    for ev in events:
        tl, td, to = ev[:3]; h = ev[3] if len(ev) > 3 else lift_h
        if t < tl:
            k = ease((t - (tl - 0.12)) / 0.12); return at + _peel(heel * k), heel * k + land_pitch * (1 - ease((t - landed) / 0.1)), 0.0
        dst = np.array([to[0], 0.0, to[1]], float)
        if t < td:
            u = (t - tl) / (td - tl); a = lerp(at, dst, ease(u) * 0.85 + u * 0.15) + _peel(heel) * (1 - u) ** 2; a[1] += h * math.sin(math.pi * u) ** 0.8
            return a, K([(0, heel), (0.35, 0.35), (0.8, 0.0), (1, land_pitch)], u), 0.0
        at, landed = dst, td
    return at.copy(), land_pitch * (1 - ease((t - landed) / 0.1)), 0.0
def swing(t, keys, side, yaw=0.0):
    v = K([(a, (*p, q)) for a, p, q in keys], t); return toe_leg(v[:3], v[3], side, yaw), float(v[3]), 0.0

def runarms(t, keys):
    f = K(keys, t)
    def h(s, g): return lambda c: chest(c, s, (0.15, -0.31 + 0.09 * g, 0.03 + 0.26 * g))
    return h("L", -f), h("R", f)
def clamp(v): return max(0.0, min(1.0, v))

G = 0.045                                                           # the ball of the foot on the grass
HAND = np.array([0.42, 0.062, 2.55])                                 # where the left fingertips touch the grass
def attacker(rig, t):
    if t < 1.94:
        fl, pl, tl = foot(t, [(0.02, 0.32, (0.11, 0.62), 0.09), (0.60, 0.90, (0.12, 1.42), 0.09), (1.12, 1.40, (0.30, 2.22), 0.10)], (0.12, -0.12))
    elif t < 2.42:
        fl, pl, tl = swing(t, [(1.94, (0.32, G, 2.385), 0.0), (2.08, (0.32, G, 2.39), 0.60), (2.14, (0.27, 0.09, 2.43), 0.95), (2.22, (-0.08, 0.24, 2.56), 1.10), (2.30, (-0.44, 0.27, 2.98), 0.75), (2.37, (-0.66, 0.14, 3.74), 0.10), (2.42, (-0.64, 0.089, 4.066), -0.25)], "L")
    else:
        fl, pl, tl = foot(t, [(2.0, 2.42, (-0.66, 3.88), 0.20), (2.64, 2.94, (-0.94, 6.60), 0.24), (3.16, 3.46, (-1.12, 9.3), 0.24)], (0.30, 2.22), heel=0.8)
    if t <= 0.86: fr, pr, tr = foot(t, [(0.28, 0.64, (-0.12, 0.98), 0.07), (0.88, 1.2, (-0.12, 1.6))], (-0.12, 0.22))
    elif t < 2.14:
        n = np.array([-0.17, 1.0]); n = n / np.linalg.norm(n); q = B2 - n * (0.11 + 0.044 - 0.002)
        fr, pr, tr = swing(t, [(0.86, (-0.14, G, 1.145), 0.51), (0.94, (-0.15, 0.10, 1.26), 0.75), (1.02, (-0.16, 0.07, 1.48), 0.55), (1.08, (-0.17, G - 0.004, 1.62), 0.50), (1.16, (-0.17, G - 0.006, 1.70), 0.78), (1.24, (-0.17, G, 1.73), 0.95), (1.45, (-0.17, G, 1.76), 1.12), (1.70, (-0.17, G, 1.77), 1.12),
                                (1.78, (-0.19, 0.075, 1.85), 0.95), (1.87, (-0.22, 0.09, 2.08), 0.45), (JAB, (q[0], 0.095, q[1]), 0.12), (2.00, (q[0] - 0.05, 0.13, q[1] + 0.16), 0.02), (2.08, (-0.54, 0.09, 2.74), -0.12), (2.14, (-0.66, G, 2.92), 0.0)], "R")
    else: fr, pr, tr = foot(t, [(2.38, 2.68, (-0.98, 5.25), 0.22), (2.90, 3.20, (-1.12, 7.95), 0.24)], tuple(toe_leg((-0.66, G, 2.92), 0, "R")[[0, 2]]), heel=0.8, land_pitch=-0.12); fr[0] -= 0.10 * math.sin(math.pi * clamp((t - 2.38) / 0.30))
    hx = K([(0, 0.0), (0.32, 0.03), (0.62, -0.02), (0.92, 0.03), (1.12, 0.0), (1.42, 0.06), (1.60, 0.07), (1.80, 0.03), (1.94, -0.06), (2.14, -0.38), (2.42, -0.80), (2.68, -0.95), (3.5, -1.04)], t)
    hz = K([(0, 0.14), (0.32, 0.52), (0.62, 0.92), (0.90, 1.32), (1.08, 1.60), (1.24, 1.92), (1.42, 2.16), (1.58, 2.21), (1.74, 2.21), (1.86, 2.25), (1.94, 2.31), (2.14, 2.68), (2.42, 3.62), (2.68, 4.72), (2.94, 5.98), (3.20, 7.32), (3.5, 8.92)], t)
    hy = K([(0, -0.05), (0.16, -0.03), (0.34, -0.06), (0.48, -0.03), (0.64, -0.06), (0.78, -0.03), (0.92, -0.06), (1.06, -0.06), (1.22, -0.14), (1.40, -0.38), (1.54, -0.555), (1.72, -0.56), (1.79, -0.53), (1.87, -0.42), (1.94, -0.35), (2.14, -0.20), (2.30, -0.10), (2.42, -0.13), (2.55, -0.05), (2.68, -0.09), (2.81, -0.02), (2.94, -0.07), (3.07, -0.01), (3.20, -0.07), (3.33, -0.01), (3.5, -0.06)], t)
    yaw = K([(0, 0.10), (0.32, -0.10), (0.62, 0.10), (0.90, -0.10), (1.10, 0.06), (1.42, -0.10), (1.70, -0.12), (1.94, 0.06), (2.14, -0.02), (2.42, -0.36), (2.68, -0.05), (2.94, -0.22), (3.20, 0.05), (3.5, -0.10)], t)
    pit = K([(0, 0.08), (0.9, 0.10), (1.08, 0.18), (1.24, 0.58), (1.42, 1.02), (1.54, 1.14), (1.76, 1.14), (1.94, 0.80), (2.14, 0.62), (2.42, 0.42), (2.94, 0.26), (3.5, 0.18)], t)
    rol = K([(0, 0), (1.1, 0.0), (1.42, -0.30), (1.54, -0.40), (1.76, -0.40), (2.05, 0.06), (2.4, 0.05), (2.9, 0)], t)
    sp = K([(0, 0.10), (1.05, 0.12), (1.16, 0.02), (1.42, 0.38), (1.54, 0.56), (1.76, 0.56), (2.1, 0.16), (2.6, 0.08), (3.5, 0.04)], t)
    hdp = K([(0, 0.30), (0.5, 0.42), (0.9, 0.20), (1.10, 0.35), (1.24, 0.10), (1.45, -0.45), (1.62, -0.62), (1.80, -0.40), (1.94, -0.30), (2.2, -0.45), (2.6, -0.20), (3.5, -0.08)], t)
    # arms: a slow swing, then the trip throws the left out and down to the grass and the right up behind him
    rl, rr = runarms(t, [(0, 0.45), (0.32, -0.45), (0.62, 0.45), (0.90, -0.45), (1.08, 0.1), (1.94, 0.2), (2.14, -1.0), (2.42, 1.0), (2.68, -1.0), (2.94, 1.0), (3.20, -1.0), (3.5, 0.9)])
    fly = K([(1.10, 0), (1.26, 1), (1.36, 1), (1.50, 0)], t); down = K([(1.28, 0), (1.50, 1), (1.79, 1), (1.90, 0)], t); wild = K([(1.10, 0), (1.30, 1), (1.80, 0.9), (2.20, 0)], t); off = 1 - ease((t - 1.95) / 0.22)
    fly, down, wild = clamp(fly), clamp(down), clamp(wild)
    def hl(c): return lerp(HAND, lerp(rl(c), chest(c, "L", (0.33, 0.02, 0.26)), fly) if t < 1.7 else lerp(rl(c), chest(c, "L", (0.50, -0.08, 0.20)), off), 1 - down)
    def hr(c): return lerp(rr(c), chest(c, "R", (0.38, -0.01, -0.14)), wild)
    return {"hips": {"pos": (hx, hy, hz), "rot": (pit, yaw, rol)}, "spine": (sp, -0.7 * yaw + K([(1.1, 0), (1.5, -0.10), (1.9, 0)], t), 0.4 * rol), "head": (hdp, -0.2 * yaw + K([(1.4, 0), (1.62, 0.10), (1.9, 0)], t), -0.5 * rol),
            "shrugL": (0, 0, -0.45 * down), "legL": leg(fl, pl, tl, "L", pole=tuple(K([(1.05, (0.12, 0, 1)), (1.4, (1.0, 0.1, 1)), (1.84, (1.0, 0.1, 1)), (2.2, (0.12, 0, 1))], t))), "legR": leg(fr, pr, tr, "R"),
            "armL": arm(hl, "L", pole=tuple(K([(1.05, (0.5, -0.5, -0.8)), (1.4, (0.9, 0.3, -0.2)), (1.8, (0.9, 0.3, -0.2)), (2.1, (0.5, -0.5, -0.8))], t))), "armR": arm(hr, "R", pole=(-0.5, -0.5, -0.8))}

DEF_AT = (0.16, 4.0, math.pi)                                       # x, z, turn: he faces the attacker
def guard(c, s, up): return lerp(chest(c, s, (0.27, -0.33, 0.17)), chest(c, s, (0.44, -0.08, 0.10)), up)
def defender(rig, t):
    """Patient: gives ground in small steps. Sees the trip (chest drops 1.20), steps in for the free ball at 1.48, foot down 1.86. Then he can only turn."""
    fl, pl, tl = foot(t, [(0.14, 0.36, (0.21, 0.13), 0.05), (0.74, 0.96, (0.21, 0.02), 0.05), (1.48, 1.86, (0.19, 1.15), 0.09)], (0.21, 0.24))
    yl = 0.0; yr = 0.0
    if t > 2.6: fl, pl, tl = foot(t, [(2.76, 3.06, (0.52, 0.50), 0.08)], (0.19, 1.15)); yl = K([(2.76, 0), (3.06, 1.0)], t)
    if t < 1.40: fr, pr, tr = foot(t, [(0.44, 0.66, (-0.21, -0.12), 0.05), (1.02, 1.24, (-0.21, -0.18), 0.05)], (-0.21, 0.0))
    elif t < 2.46: fr, pr, tr = swing(t, [(1.40, (-0.23, G, -0.015), 0.0), (1.62, (-0.23, G, -0.01), 0.45), (1.86, (-0.23, G, 0.0), 0.85), (2.20, (-0.23, G, 0.0), 0.80), (2.46, (-0.23, G, 0.0), 0.75)], "R")
    else: fr, pr, tr = swing(t, [(2.46, (-0.23, G, 0.0), 0.75), (2.62, (-0.22, 0.13, 0.42), 0.5), (2.78, (-0.02, 0.06, 0.84), 0.0), (2.84, (0.04, G, 0.90), 0.0)], "R", K([(2.46, 0), (2.8, 0.7)], t)); yr = K([(2.46, 0), (2.8, 0.7)], t)
    hx = K([(0, 0.02), (0.9, 0.0), (1.40, -0.03), (1.86, 0.0), (2.2, 0.03), (2.8, 0.12), (3.5, 0.20)], t)
    hz = K([(0, 0.10), (0.6, 0.02), (1.2, -0.08), (1.46, -0.04), (1.66, 0.22), (1.86, 0.52), (2.02, 0.64), (2.3, 0.74), (2.6, 0.86), (2.9, 0.80), (3.5, 0.74)], t)
    hy = K([(0, -0.12), (0.6, -0.13), (1.2, -0.16), (1.45, -0.18), (1.66, -0.19), (1.86, -0.27), (2.02, -0.33), (2.3, -0.27), (2.6, -0.18), (2.85, -0.11), (3.1, -0.06), (3.5, -0.04)], t)
    yaw = K([(0, 0), (1.45, 0), (1.86, -0.20), (2.05, -0.10), (2.4, 0.25), (2.8, 0.80), (3.2, 1.25), (3.5, 1.35)], t)
    pit = K([(0, 0.18), (1.3, 0.22), (1.62, 0.22), (1.86, 0.34), (2.05, 0.42), (2.4, 0.26), (2.9, 0.08), (3.5, 0.04)], t); rol = K([(1.9, 0), (2.15, -0.10), (2.6, 0)], t)
    up = K([(1.42, 0), (1.80, 0.9), (2.1, 1.0), (2.6, 0.2), (3.0, 0)], t); drop = K([(2.5, 0), (3.1, 0.9), (3.5, 1.0)], t)
    look = K([(1.95, 0), (2.18, 0.45), (2.6, 0.70), (3.1, 0.55), (3.5, 0.50)], t)
    def h(s): return lambda c: lerp(guard(c, s, up), hang(s, out=0.10)(c), drop)
    return {"hips": {"pos": (hx, hy, hz), "rot": (pit, yaw, rol)}, "spine": (K([(0, 0.14), (1.9, 0.20), (2.8, 0.04)], t), K([(1.5, 0), (1.86, 0.15), (2.2, 0.20), (3.5, 0.2)], t), 0), "head": (K([(0, 0.20), (1.2, 0.30), (1.86, 0.35), (2.2, 0.10), (3.5, 0.06)], t), look, 0),
            "legL": leg(fl, pl, tl, "L", yaw=yl), "legR": leg(fr, pr, tr, "R", yaw=yr), "armL": arm(h("L"), "L", pole=(0.6, -0.4, -0.8)), "armR": arm(h("R"), "R", pole=(-0.6, -0.4, -0.8))}

# (start, end, speed, camera keys [(move time, eye, look, focal)]) in the attacker's frame: x = his left, z = the way he runs.
SHOTS = [(0.0, 3.5, 1.0, [(0.0, (-5.0, 1.10, 1.7), (0.0, 0.82, 2.0), 1500), (1.5, (-4.6, 1.0, 2.6), (0.0, 0.75, 2.75), 1500), (2.1, (-5.2, 1.05, 3.1), (-0.2, 0.80, 3.2), 1450), (2.6, (-6.6, 1.2, 4.6), (-0.4, 0.85, 4.6), 1450), (3.2, (-7.6, 1.4, 5.8), (-0.6, 0.85, 5.8), 1400)]),
         (1.0, 2.5, 0.4, [(1.0, (-3.6, 0.95, 5.0), (0.0, 0.72, 2.6), 1400), (1.7, (-3.5, 0.9, 5.0), (0.0, 0.66, 2.75), 1450), (2.5, (-4.1, 1.05, 5.6), (-0.3, 0.75, 3.4), 1250)])]
