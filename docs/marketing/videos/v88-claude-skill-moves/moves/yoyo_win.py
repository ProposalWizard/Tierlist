"""THE YO-YO (Claude's move 5), the defender buys it. Steps: ../claude-answer.md. Frame and tools: v64 kit/BUILD-THE-MOVE.md.
He slows to a stop, right sole on the top-back of the ball, rakes it: the ball squirts forward with backspin and brakes on the grass.
He drops his shoulders, steps in with his left, the defender stretches for a ball that is not coming, and the outside of the right boot takes it round that leg."""
import math, os, sys
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *[".."] * 5)); sys.path[:0] = [ROOT + "/tools/anims3d", os.path.dirname(os.path.abspath(__file__))]
from curves import K, ease, lerp
from clips import arm, hang, chest, leg
from banana_win import foot, toe_leg, swing, runarms, guard, clamp, G

NAME, LABEL, DUR = "yoyo_win", "", 3.0
ON, RAKE, OFF, DIE, PUSH = 0.98, 0.98, 1.012, 1.71, 1.80           # the chop lands, ball away, the ball has braked, the outside push
TOUCHES = [(ON, OFF, "R"), (PUSH, PUSH, "R")]
V0, V1, A = 2.0, 0.40, (2.0 - 0.40) / (DIE - OFF)                   # m/s off the sole, left after braking (spin.py: a chop down 55 deg behind the top gives 2.2 m/s and backspin)
BX, Z0, Z1 = -0.10, 1.12, 1.18
N = np.array([-0.42, 0.907]); N = N / np.linalg.norm(N)             # the way the outside push goes

def _z(t):                                                          # how far up the pitch, until the push
    if t < ON: u = t / ON; return 0.66 + (Z0 - 0.66) * (2 * u - u * u)
    if t < OFF: return Z0 + (Z1 - Z0) * (t - RAKE) / (OFF - RAKE)
    q = min(t, DIE) - OFF; z = Z1 + V0 * q - A * q * q / 2
    if t > DIE: q = t - DIE; z += V1 * q - 0.5 * q * q
    return z
QB = np.array([BX, _z(PUSH)])
def ball(t):
    if t <= PUSH: return np.array([BX, _z(t)])
    q = t - PUSH; return QB + N * (6.2 * q - 1.0 * q * q)
C, S0 = 2 * math.pi * 0.11, -3.0                                    # one turn of the ball in metres; the backspin off the sole, turns a second
def SPIN(t):
    """Turns so far. Rolls, is spun backwards by the sole, the grass kills the spin while the ball skids, then it just rolls."""
    n = (_z(min(t, ON)) - _z(0)) / C
    if t > RAKE: q = min(t, OFF) - RAKE; n += S0 * q * q / (2 * (OFF - RAKE))
    if t > OFF: q = min(t, DIE) - OFF; n += S0 * q + (V1 / C - S0) * q * q / (2 * (DIE - OFF))
    if t > DIE: n += (_z(min(t, PUSH)) - _z(DIE)) / C
    if t > PUSH: n += float(np.linalg.norm(ball(t) - QB)) / C
    return n

def sole(t):
    """The ball of the foot chops down on the back of the ball, 55 degrees round from the top: 3.5 m/s down, 1 m/s forward."""
    q = t - ON; return (BX + 0.01, max(0.045, 0.11 + 0.153 * math.cos(math.radians(55)) - 3.2 * q), Z0 - 0.153 * math.sin(math.radians(55)) + 0.6 * q)
def attacker(rig, t):
    if t < 1.86: fl, pl, tl = foot(t, [(0.30, 0.62, (0.14, 0.84), 0.07), (1.26, 1.58, (0.17, 1.70), 0.10)], (0.12, 0.02))
    elif t < 2.30: fl, pl, tl = swing(t, [(1.86, (0.19, G, 1.865), 0.0), (1.96, (0.19, G, 1.87), 0.55), (2.02, (0.14, 0.09, 1.92), 0.95), (2.10, (-0.14, 0.23, 2.06), 1.10), (2.18, (-0.34, 0.24, 2.50), 0.75), (2.25, (-0.39, 0.14, 3.24), 0.10), (2.30, (-0.38, 0.089, 3.596), -0.25)], "L")
    else: fl, pl, tl = foot(t, [(1.9, 2.30, (-0.40, 3.41), 0.2), (2.52, 2.82, (-0.98, 6.0), 0.23)], (0, 0), heel=0.8)
    yr, pole = 0.0, (-0.12, 0, 1)
    if t <= 0.60: fr, pr, tr = foot(t, [(0.0, 0.30, (-0.13, 0.42), 0.07), (0.62, 0.9, (-0.13, 0.8))], (-0.12, -0.20))
    elif t < 2.04:
        q = QB - N * 0.153; yr = K([(1.56, 0), (1.72, 0.55), (PUSH, 0.70), (1.88, 0.55), (2.02, 0.0)], t); pole = K([(1.56, (-0.12, 0, 1)), (PUSH, (0.45, 0, 1)), (2.02, (-0.12, 0, 1))], t)
        if t < ON or t > OFF:
            fr, pr, tr = swing(t, [(0.60, (-0.15, G, 0.585), 0.51), (0.68, (-0.15, 0.13, 0.66), 0.55), (0.80, (-0.12, 0.33, 0.88), 0.0), (0.92, sole(0.92), -0.15), (ON, sole(ON), -0.05)] if t < ON else
                               [(OFF, sole(OFF), 0.05), (1.11, (-0.11, 0.11, 0.90), 0.35), (1.20, (-0.14, 0.08, 0.68), 0.45), (1.28, (-0.15, G, 0.62), 0.25), (1.40, (-0.15, G, 0.62), 0.70), (1.56, (-0.15, G, 0.63), 1.15), (1.64, (-0.17, 0.17, 1.02), 0.95), (1.73, (-0.09, 0.12, 1.50), 0.40),
                                (PUSH, (q[0], 0.085, q[1]), 0.12), (1.86, (q[0] - 0.13, 0.11, q[1] + 0.20), 0.05), (1.95, (-0.44, 0.10, 2.36), -0.10), (2.04, (-0.58, G, 2.62), 0.0)], "R", yr)
        else: fr, pr, tr = swing(t, [(ON, sole(t), 0), (OFF, sole(t), 0)], "R"); pr = K([(ON, -0.38), (RAKE, -0.42), (OFF, 0.18)], t); fr = toe_leg(sole(t), pr, "R")
    else: fr, pr, tr = foot(t, [(2.24, 2.54, (-1.08, 4.70), 0.22), (2.80, 3.10, (-1.55, 7.30), 0.24)], tuple(toe_leg((-0.58, G, 2.62), 0, "R")[[0, 2]]), heel=0.8, land_pitch=-0.12); fr[0] -= 0.10 * math.sin(math.pi * clamp((t - 2.24) / 0.30))
    hx = K([(0, -0.02), (0.30, -0.03), (0.62, 0.05), (0.90, 0.10), (1.10, 0.09), (1.30, 0.02), (1.58, 0.08), (1.80, 0.06), (2.04, -0.33), (2.30, -0.74), (2.56, -0.93), (3.0, -1.26)], t)
    hz = K([(0, 0.02), (0.30, 0.36), (0.62, 0.72), (0.90, 0.84), (1.08, 0.85), (1.28, 0.92), (1.44, 1.18), (1.58, 1.42), (1.80, 1.66), (2.04, 2.20), (2.30, 3.14), (2.56, 4.24), (2.82, 5.46), (3.0, 6.36)], t)
    hy = K([(0, -0.04), (0.15, -0.03), (0.32, -0.05), (0.48, -0.03), (0.66, -0.06), (0.90, -0.07), (1.08, -0.10), (1.28, -0.12), (1.44, -0.17), (1.58, -0.18), (1.80, -0.15), (2.04, -0.12), (2.18, -0.06), (2.30, -0.10), (2.43, -0.03), (2.56, -0.08), (2.69, -0.02), (2.82, -0.07), (2.95, -0.01), (3.0, -0.02)], t)
    yaw = K([(0, -0.08), (0.30, 0.10), (0.62, -0.10), (0.90, 0.0), (1.08, -0.10), (1.28, -0.16), (1.58, -0.02), (1.80, 0.24), (2.04, -0.10), (2.30, -0.42), (2.56, -0.18), (2.82, -0.36), (3.0, -0.25)], t)
    pit = K([(0, 0.06), (0.9, 0.05), (1.08, 0.12), (1.22, 0.16), (1.44, 0.24), (1.66, 0.26), (1.80, 0.24), (2.04, 0.42), (2.30, 0.36), (2.6, 0.24), (3.0, 0.18)], t)
    rol = K([(0.6, 0), (0.95, 0.06), (1.2, 0.03), (1.6, 0.0), (1.80, -0.10), (2.04, 0.04), (2.4, 0)], t)
    sad = clamp(K([(1.08, 0), (1.30, 1), (1.58, 0.9), (1.82, 0)], t))   # step 5: the shoulders drop, as if he has lost it
    sp = K([(0, 0.08), (0.9, 0.12), (1.08, 0.16), (1.30, 0.48), (1.58, 0.38), (1.80, 0.12), (2.2, 0.10), (3.0, 0.05)], t)
    hdp = K([(0, 0.35), (0.6, 0.42), (1.0, 0.48), (1.14, 0.28), (1.32, 0.22), (1.60, 0.22), (1.80, 0.32), (2.1, 0.0), (3.0, -0.08)], t)
    rl, rr = runarms(t, [(0, -0.4), (0.30, 0.4), (0.62, -0.35), (0.90, 0.0), (1.58, 0.25), (1.80, 0.1), (2.04, -1.0), (2.30, 1.0), (2.56, -1.0), (2.82, 1.0), (3.0, 0.2)])
    bal = clamp(K([(0.60, 0), (0.90, 0.9), (1.08, 1.0), (1.26, 0)], t)); wide = clamp(K([(1.60, 0), (1.80, 1), (2.04, 0)], t))
    def h(s, r):
        def f(c):
            v = lerp(r(c), chest(c, s, (0.36, -0.26, 0.10)), max(bal, 0.8 * wide)); return lerp(v, chest(c, s, (0.17, -0.44, 0.06)), sad)
        return f
    shr = 0.16 * sad
    return {"hips": {"pos": (hx, hy, hz), "rot": (pit, yaw, rol)}, "spine": (sp, -0.7 * yaw, -0.6 * rol), "head": (hdp, -0.25 * yaw, 0), "shrugL": (0.10 * sad, 0, -shr), "shrugR": (0.10 * sad, 0, shr),
            "legL": leg(fl, pl, tl, "L"), "legR": leg(fr, pr, tr, "R", pole=tuple(pole), yaw=yr), "armL": arm(h("L", rl), "L", pole=(0.5, -0.5, -0.8)), "armR": arm(h("R", rr), "R", pole=(-0.5, -0.5, -0.8))}

DEF_AT = (0.16, 3.86, math.pi)                                      # x, z, turn: he faces the attacker
def defender(rig, t):
    """Quick to jump on a loose touch. The ball squirts loose at 1.08, he goes at 1.32 for where it SHOULD roll to, foot down 1.70, 20 cm short of it. Then he is stuck in the stretch."""
    yl = yr = 0.0
    fl, pl, tl = foot(t, [(0.30, 0.52, (0.22, 0.10), 0.05), (1.32, 1.70, (0.19, 1.34), 0.10)], (0.22, 0.20))
    if t > 2.5: fl, pl, tl = foot(t, [(2.66, 2.96, (0.56, 0.86), 0.08)], (0.19, 1.34)); yl = K([(2.66, 0), (2.96, 0.9)], t)
    if t < 1.24: fr, pr, tr = foot(t, [(0.06, 0.28, (-0.21, 0.0), 0.05), (0.70, 0.92, (-0.22, -0.08), 0.05)], (-0.21, 0.08))
    elif t < 2.36: fr, pr, tr = swing(t, [(1.24, (-0.24, G, 0.085), 0.0), (1.46, (-0.24, G, 0.09), 0.50), (1.70, (-0.24, G, 0.10), 1.00), (1.92, (-0.24, G, 0.10), 1.10), (2.36, (-0.24, G, 0.10), 0.90)], "R")
    else: yr = K([(2.36, 0), (2.7, 0.6)], t); fr, pr, tr = swing(t, [(2.36, (-0.24, G, 0.10), 0.90), (2.52, (-0.24, 0.13, 0.50), 0.5), (2.68, (-0.08, 0.06, 0.94), 0.0), (2.74, (-0.04, G, 1.0), 0.0)], "R", yr)
    hx = K([(0, 0.02), (0.5, 0.0), (1.25, -0.03), (1.70, 0.0), (2.0, 0.03), (2.6, 0.12), (3.0, 0.22)], t)
    hz = K([(0, 0.12), (0.5, 0.05), (1.1, 0.0), (1.30, 0.06), (1.50, 0.36), (1.70, 0.70), (1.86, 0.80), (2.15, 0.86), (2.5, 1.02), (2.75, 1.00), (3.0, 0.94)], t)
    hy = K([(0, -0.12), (0.5, -0.14), (1.1, -0.18), (1.30, -0.21), (1.50, -0.22), (1.70, -0.34), (1.86, -0.42), (2.10, -0.36), (2.5, -0.19), (2.75, -0.12), (3.0, -0.08)], t)
    yaw = K([(0, 0), (1.28, 0), (1.70, -0.28), (1.90, -0.18), (2.25, 0.20), (2.6, 0.65), (3.0, 1.05)], t)
    pit = K([(0, 0.18), (1.2, 0.24), (1.46, 0.22), (1.70, 0.36), (1.88, 0.50), (2.2, 0.34), (2.6, 0.14), (3.0, 0.06)], t); rol = K([(1.7, 0), (1.95, -0.12), (2.4, 0)], t)
    up = clamp(K([(1.26, 0), (1.62, 0.8), (1.9, 1.0), (2.4, 0.3), (2.8, 0)], t)); drop = clamp(K([(2.4, 0), (3.0, 0.8)], t)); look = K([(1.86, 0), (2.08, 0.50), (2.5, 0.75), (3.0, 0.60)], t)
    def h(s): return lambda c: lerp(guard(c, s, up), hang(s, out=0.10)(c), drop)
    return {"hips": {"pos": (hx, hy, hz), "rot": (pit, yaw, rol)}, "spine": (K([(0, 0.14), (1.8, 0.24), (2.6, 0.06)], t), K([(1.3, 0), (1.70, 0.20), (2.1, 0.25), (3.0, 0.2)], t), 0), "head": (K([(0, 0.22), (1.1, 0.34), (1.7, 0.30), (2.1, 0.08), (3.0, 0.04)], t), look, 0),
            "legL": leg(fl, pl, tl, "L", yaw=yl), "legR": leg(fr, pr, tr, "R", yaw=yr), "armL": arm(h("L"), "L", pole=(0.6, -0.4, -0.8)), "armR": arm(h("R"), "R", pole=(-0.6, -0.4, -0.8))}

# (start, end, speed, camera keys [(move time, eye, look, focal)]) in the attacker's frame: x = his left, z = the way he runs.
SHOTS = [(0.0, 3.0, 1.0, [(0.0, (-5.0, 1.10, 1.6), (0.0, 0.82, 1.85), 1500), (1.5, (-4.5, 1.0, 2.2), (0.0, 0.78, 2.3), 1500), (2.0, (-5.2, 1.05, 2.8), (-0.2, 0.80, 2.9), 1450), (2.5, (-6.8, 1.2, 4.2), (-0.5, 0.85, 4.2), 1400), (3.0, (-8.2, 1.4, 5.3), (-0.8, 0.85, 5.3), 1400)]),
         (0.7, 2.2, 0.4, [(0.7, (-3.3, 0.60, 2.0), (0.0, 0.80, 2.15), 1150), (1.8, (-3.1, 0.55, 2.3), (0.0, 0.76, 2.35), 1150), (2.2, (-4.2, 0.75, 2.9), (-0.2, 0.78, 2.85), 1150)])]
