"""THE LOOSE LACE (Claude's second set, move 1), the defender buys it. Steps: ../claude-answer-2.md. Frame: metres, x = his left, y up, z the way he runs.
The ball rolls half a metre ahead. He scuffs his right toes on the grass behind it (never the ball), his chest falls, both arms fly out, a short quick left step
beside the ball catches him. The man reaches. The right foot swings through as the next running step and pushes the ball 20 degrees right with the outside of the boot.
Claude's times are stretched 1.4x from START. His hands stay off the grass; the push is the only touch in the clip."""
import math, os, sys
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *[".."] * 5)); sys.path.insert(0, ROOT + "/tools/anims3d")
from curves import K, ease, lerp
from clips import arm, chest, leg
import banana_win as BW                                             # the same patient defender: steps in for a free ball, then can only turn

NAME, LABEL, DUR = "lace_win", "", 2.7
START, SCUFF, STUCK, LLAND, PUSH, RLAND = 0.56, 0.70, 0.76, 1.00, 1.32, 1.54
TOUCHES = [(PUSH, PUSH, "R")]
A = math.radians(20); N = np.array([-math.sin(A), math.cos(A)])     # the way the ball leaves him (x, z)
G = 0.045                                                           # the ball of the foot on the grass

def free(t): return np.array([-0.20, 0.56 + 1.60 * t - 0.35 * t * t])   # rolling by itself from an earlier touch, slowing on the grass
def ball(t):
    if t <= PUSH: return free(t)
    q = t - PUSH; return free(PUSH) + N * (5.0 * q - 0.5 * q * q)

# ---------- feet: a planted toe never moves, the heel peels up around it ----------
def turn(v, y): c, s = math.cos(y), math.sin(y); return np.array([v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s])
def bend(pitch, toe_y): return max(0.0, pitch) * 0.8 * max(0.0, min(1.0, 1 - (toe_y - G) / 0.05))
def foot(t, ev, rest, yaw=0.0, heel=0.75, land=-0.08, bow=0.0):
    """ev = (lift, land, ankle (x, z), height, yaw). Returns ankle, pitch, toe bend, yaw."""
    at = np.array([rest[0], 0.0, rest[1]], float); landed = -9
    for tl, td, to, h, y in ev:
        if t < tl: p = heel * ease((t - tl + 0.14) / 0.14) + land * (1 - ease((t - landed) / 0.07)); return at + turn(BW._peel(max(0.0, p)), yaw), p, max(0.0, p) * 0.8, yaw
        dst = np.array([to[0], 0.0, to[1]], float)
        if t < td:
            u = (t - tl) / (td - tl); a = lerp(at, dst, ease(u) * 0.85 + u * 0.15) + turn(BW._peel(heel), yaw) * (1 - u) ** 2; a[1] += h * math.sin(math.pi * u) ** 0.8; a[0] += bow * math.sin(math.pi * u)
            return a, K([(0, heel), (0.3, 0.75), (0.7, 0.15), (1, land)], u), heel * 0.8 * max(0, 1 - 5 * u), yaw + (y - yaw) * ease(u)
        at, landed, yaw = dst, td, y
    return at.copy(), land * (1 - ease((t - landed) / 0.07)), 0.0, yaw
def swing(t, keys, side):
    """keys = (time, toe (x, y, z), pitch, yaw)."""
    v = K([(a, (*p, q, y)) for a, p, q, y in keys], t); return BW.toe_leg(v[:3], v[3], side, v[4]), float(v[3]), bend(v[3], v[1]), float(v[4])
def flat(toe, yaw, s): a = BW.toe_leg((toe[0], G, toe[1]), 0, s, yaw); return a[0], a[2]
def pole(yaw, s, out=0.10): x = out if s == "L" else -out; return (x * math.cos(yaw) + math.sin(yaw), 0, math.cos(yaw) - x * math.sin(yaw))

HIT = free(PUSH) - N * (0.11 + 0.044 - 0.001)                       # the toe end of the boot: behind the ball and to its left
S1 = (-0.15, G, 1.12)                                               # where the scuffed toe sticks
R1, H = (-0.41, 2.54), -0.36                                        # the toe of the first running step, and the way he runs
def footL(t):
    return foot(t, [(0.04, 0.36, (0.10, 0.80), 0.12, 0.0), (0.74, LLAND, (0.12, 1.66), 0.10, -0.05), (1.52, 1.80, (-0.54, 3.28), 0.20, H), (2.00, 2.30, (-1.36, 5.18), 0.24, H), (2.47, 2.78, (-2.20, 7.70), 0.24, H)], (0.10, -0.22))
def footR(t):
    if t < 0.40: return foot(t, [(0.40, 9, (0, 0), 0, 0)], (-0.11, 0.24), heel=0.6)
    if t < STUCK: return swing(t, [(0.40, (-0.13, G, 0.405), 0.6, 0.0), (0.50, (-0.14, 0.11, 0.62), 0.75, 0.0), (0.61, (-0.15, 0.085, 0.90), 0.55, 0.0), (0.69, (-0.15, G, 1.05), 0.55, 0.0), (STUCK, S1, 0.72, 0.0)], "R")
    if t < 1.07: return swing(t, [(STUCK, S1, 0.72, 0.0), (0.90, S1, 0.90, 0.0), (1.07, S1, 1.10, 0.0)], "R")
    if t < RLAND:
        return swing(t, [(1.07, S1, 1.10, 0.0), (1.15, (-0.14, 0.15, 1.30), 1.15, 0.15), (1.24, (-0.11, 0.11, 1.62), 0.65, 0.45), (PUSH, (HIT[0], 0.085, HIT[1]), 0.20, 0.55), (1.37, (HIT[0] - 0.06, 0.10, HIT[1] + 0.16), 0.12, 0.45), (1.45, (-0.33, 0.11, 2.34), 0.0, -0.05), (1.50, (-0.39, 0.075, 2.48), 0.0, -0.28), (RLAND, (R1[0], G, R1[1]), 0.0, H)], "R")
    return foot(t, [(1.75, 2.05, (-1.10, 4.16), 0.22, H), (2.23, 2.55, (-1.92, 6.30), 0.24, H), (2.72, 3.02, (-2.6, 8.7), 0.24, H)], flat(R1, H, "R"), yaw=H, land=0.0, bow=-0.12)

# ---------- the body ----------
HX = [(0, 0.0), (0.36, 0.03), (0.70, 0.0), (1.00, 0.03), (1.16, 0.04), (PUSH, 0.0), (RLAND, -0.26), (1.80, -0.70), (2.05, -1.06), (2.30, -1.42), (2.55, -1.78), (2.8, -2.20)]
HZ = [(0, 0.10), (0.36, 0.57), (0.70, 1.02), (0.85, 1.24), (LLAND, 1.46), (1.16, 1.67), (PUSH, 1.90), (RLAND, 2.38), (1.80, 3.10), (2.05, 3.96), (2.30, 4.98), (2.55, 6.12), (2.8, 7.36)]
HY = [(0, -0.05), (0.18, -0.03), (0.36, -0.06), (0.54, -0.03), (0.70, -0.06), (0.85, -0.11), (LLAND, -0.18), (1.12, -0.25), (1.22, -0.25), (PUSH, -0.21), (RLAND, -0.16), (1.66, -0.15), (1.78, -0.10), (1.88, -0.13), (2.03, -0.09), (2.13, -0.11), (2.28, -0.08), (2.38, -0.11), (2.53, -0.08), (2.63, -0.11), (2.78, -0.08)]
PIT = [(0, 0.08), (0.62, 0.10), (0.74, 0.17), (0.86, 0.46), (LLAND, 0.72), (1.14, 0.80), (PUSH, 0.68), (RLAND, 0.56), (1.80, 0.58), (2.3, 0.50), (2.8, 0.44)]
SPN = [(0, 0.10), (0.70, 0.10), (0.86, 0.30), (LLAND, 0.40), (1.16, 0.36), (PUSH, 0.24), (1.6, 0.14), (2.8, 0.08)]
HD = [(0, 0.28), (0.5, 0.40), (0.72, 0.30), (0.88, 0.25), (LLAND, -0.05), (1.14, -0.50), (PUSH, -0.25), (1.6, -0.35), (2.0, -0.18), (2.8, -0.12)]
YAW = [(0, 0.10), (0.36, -0.10), (0.70, 0.08), (LLAND, -0.10), (1.16, -0.08), (PUSH, 0.06), (RLAND, -0.10), (1.80, -0.50), (2.05, -0.22), (2.30, -0.50), (2.55, -0.24), (2.8, -0.48)]
HDG = [(0, 0), (PUSH, 0), (1.62, -0.28), (1.8, H), (2.8, H)]
SW = [(0, 0.6), (0.36, 0.7), (0.70, -0.5), (LLAND, 0.3), (PUSH, 0.1), (RLAND, -0.95), (1.80, 1), (2.05, -1), (2.30, 1), (2.55, -1), (2.80, 1)]
SW[0] = (0, -0.6)
PO = (0.3, -0.1, -1.0)                                              # which way the elbows point
FLY = [(0, 0), (0.74, 0), (0.92, 1), (1.10, 1), (1.24, 0.75), (1.46, 0)]
def attacker(rig, t):
    fl, pl, tl, yl = footL(t); fr, pr, tr, yr = footR(t); yaw, hdg, f = K(YAW, t), K(HDG, t), K(SW, t); fly = max(0.0, min(1.0, K(FLY, t))); rol = K([(0, 0), (0.75, 0), (0.95, -0.10), (1.15, -0.05), (PUSH, 0.04), (1.6, 0.06), (2.1, 0)], t)
    def h(s, g, w): return lambda c: lerp(chest(c, s, (0.12 if s == 'L' else 0.15, -0.30 + 0.10 * g, 0.04 + 0.26 * g)), chest(c, s, w), fly)
    return {"hips": {"pos": (K(HX, t), K(HY, t), K(HZ, t)), "rot": (K(PIT, t), yaw, rol)}, "spine": (K(SPN, t), -0.9 * (yaw - hdg), -0.5 * rol), "head": (K(HD, t), -0.1 * (yaw - hdg), 0),
            "legL": leg(fl, pl, tl, "L", pole=pole(yl, "L"), yaw=yl), "legR": leg(fr, pr, tr, "R", pole=pole(min(yr, 0.15), "R"), yaw=yr),
            "armL": arm(h("L", -f, (0.46, 0.08, 0.22)), "L", pole=(PO[0], PO[1], PO[2])), "armR": arm(h("R", f, (0.46, 0.06, 0.16)), "R", pole=(-PO[0], PO[1], PO[2]))}

DEF_AT = (0.27, 3.68, math.pi)
def defender(rig, t): return BW.defender(rig, t + 0.52)             # sees the scuff (0.70), lifts his foot for the free ball at 0.96, it lands at 1.34

SHOTS = [(0.0, DUR, 1.0, [(0.0, (-5.0, 1.05, 1.7), (0.0, 0.82, 1.9), 1500), (1.3, (-4.9, 1.0, 2.4), (0.0, 0.78, 2.5), 1500), (1.9, (-5.8, 1.1, 3.6), (-0.3, 0.80, 3.7), 1400), (2.7, (-8.0, 1.4, 5.3), (-0.9, 0.85, 5.3), 1400)]),
         (0.55, 1.75, 0.4, [(0.55, (-3.7, 0.95, 4.6), (0.0, 0.75, 2.2), 1300), (1.2, (-3.6, 0.9, 4.6), (0.0, 0.70, 2.4), 1350), (1.75, (-4.1, 1.0, 5.3), (-0.3, 0.75, 2.9), 1250)])]
