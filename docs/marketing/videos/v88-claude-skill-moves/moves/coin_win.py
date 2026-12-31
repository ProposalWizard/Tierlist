"""THE COIN TOSS (Claude's move 2), the win. He pushes the ball half a metre, hops off BOTH feet, watches the man's hips in the air, lands with one foot
each side of the ball. The man leans to the attacker's left, so the ball goes right with the inside of the LEFT foot, and he sprints after it.
Frame: metres, x = his left, y up, z the way he runs. coin_legs.py and coin_read.py use the same attack up to the landing (att() takes a tail)."""
import math, os, sys
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *[".."] * 5)); sys.path.insert(0, ROOT + "/tools/anims3d")
from curves import K, ease, lerp, foot
from clips import arm, hang, chest, leg

NAME, LABEL, DUR = "coin_win", "", 3.5
P1, TO, LD, PU, T2 = 0.62, 1.00, 1.30, 1.60, 2.90                    # the gentle push, both feet leave the grass, both land, the push past him, the next touch
Z0, Z1, W1 = 1.28, 1.95, 0.29                                       # both feet: take-off z, landing z, how wide he lands
B0 = 1.32                                                           # the ball's z at the gentle push
N = np.array([-0.42, 0.907])                                        # the way the ball leaves him (x, z)
TOUCHES = [(P1, P1, "R"), (PU, PU, "L"), (T2, T2, "L")]

# ---------- the ball ----------
def ball_in(t):
    """Up to the landing and just after: rolls ahead of him, a soft push, rolls half a metre and dies between his feet."""
    if t <= P1: return np.array([0.0, B0 - (P1 - t) * 1.15 - (P1 - t) ** 2 * 0.55])
    u = t - P1; v, a = 1.84, 2.27; u = min(u, v / a); return np.array([0.0, B0 + v * u - a * u * u / 2])
def roll(p, n, v0, a, u): u = max(0.0, min(u, v0 / a)); return np.asarray(p) + np.asarray(n) * (v0 * u - a * u * u / 2)
def ball(t):
    if t <= PU: return ball_in(t)
    p = lambda t: roll(ball_in(PU), N, 4.36, 1.42, t - PU)
    return p(t) if t <= T2 else roll(p(T2), (-0.12, 0.993), 6.0, 1.9, t - T2)

# ---------- small helpers ----------
def steps(t, ev, rest, yaw0=0.0):
    """foot() with a turn: ev = (lift, land, (x, z), height, yaw)."""
    p = foot(t, [e[:4] for e in ev], rest); y = yaw0
    for e in ev:
        if t >= e[0]: y = y + (e[4] - y) * ease((t - e[0]) / (e[1] - e[0]))
    return p[0], p[1], p[2], y
def pole(yaw, s, out=0.12): x = out if s == "L" else -out; return (x * math.cos(yaw) + math.sin(yaw), 0, math.cos(yaw) - x * math.sin(yaw))
def inside(b, n, gap, s, y=0.035):
    """Where the ankle goes for the inside of foot s to meet ball b and send it along n. Returns (ankle, foot yaw)."""
    n = np.asarray(n) / np.linalg.norm(n); q = 1 if s == "L" else -1; yw = q * math.atan2(n[1], -q * n[0]); f = np.array([math.sin(yw), math.cos(yw)])
    a = np.asarray(b) - n * (0.11 + 0.047 + gap) - f * 0.075; return np.array([a[0], y, a[1]]), yw
def arms(t, swing, wide, up):
    """swing: + = right hand forward. wide 0..1 = arms out for balance, up = how high the wide hands are (m off the shoulder)."""
    f, w, h = K(swing, t), max(0.0, min(1.0, K(wide, t))), K(up, t); o = []
    for s, g in (("L", -f), ("R", f)):
        o.append(arm((lambda s, g: lambda c: lerp(chest(c, s, (0.12, -0.31 + 0.07 * g, 0.03 + 0.24 * g)), chest(c, s, (0.42, h, 0.12)), w))(s, g), s, pole=(0.5 if s == "L" else -0.5, -0.5, -0.8)))
    return o

# ---------- the attack every ending shares ----------
HX = [(0, 0.02), (0.34, -0.03), (0.60, 0.05), (0.86, 0.0), (TO, 0.0), (LD, 0.0)]
HZ = [(0, 0.12), (0.30, 0.55), (0.60, 1.02), (0.84, 1.30), (TO, 1.47), (LD, 1.93)]
HY = [(0, -0.05), (0.16, -0.02), (0.36, -0.06), (0.56, -0.03), (0.74, -0.07), (0.90, -0.20), (0.96, -0.12), (TO, -0.03)]
PIT = [(0, 0.10), (0.6, 0.08), (0.88, 0.30), (TO, 0.14), (1.15, 0.06), (LD, 0.16)]
SPN = [(0, 0.10), (0.6, 0.12), (0.88, 0.20), (TO, 0.08), (1.15, 0.05), (LD, 0.14)]
HD = [(0, 0.28), (0.5, 0.42), (0.7, 0.36), (0.88, 0.05), (TO, -0.12), (1.15, -0.10), (LD, -0.10)]
SW = [(0, 0.7), (0.30, -0.7), (0.54, 0.7), (0.78, -0.5), (0.90, -0.2)]
WD = [(0, 0.1), (0.6, 0.15), (0.80, 0.45), (0.92, 0.6), (1.10, 1.0), (LD, 1.0)]
UP = [(0, -0.22), (0.80, -0.30), (0.92, -0.38), (1.12, 0.02), (1.22, 0.04), (LD, -0.06)]

def hop(t, s):
    """Both feet leave together and land together. Never one before the other: that is the move."""
    q = 1 if s == "L" else -1
    if t < TO:
        ev = [(0.20, 0.46, (0.12, 0.92), 0.10), (0.66, 0.84, (0.13, Z0), 0.07)] if s == "L" else [(0.0, 0.28, (-0.12, 0.50), 0.09), (0.36, 0.78, (-0.13, Z0), 0.04)]
        p = foot(t, ev + [(TO, 9, (0, 0))], (0.12, 0.22) if s == "L" else (-0.12, -0.20))
        if s == "R": p[0][0] += 0.10 * ease((t - 0.42) / 0.18) * (1 - ease((t - P1 - 0.01) / 0.11))       # the push: this foot comes in behind the ball
        return (*p, 0.0)
    if t < LD:
        u = (t - TO) / (LD - TO); y = 0.055 * (1 - u) + 0.03 * u + 0.62 * u * (1 - u); x = 0.13 + (W1 - 0.13) * ease(u * 1.25)
        return np.array([q * x, y, Z0 + (Z1 - Z0) * u]), K([(0, 0.55), (0.35, 0.50), (0.75, 0.22), (1, 0.30)], u), 0.55 * max(0, 1 - 3 * u) + 0.25 * max(0, 3 * u - 2), q * 0.22 * u
    k = 1 - ease((t - LD) / 0.09); return np.array([q * W1, 0.03 * k, Z1]), 0.30 * k, 0.25 * k, q * 0.22

def att(t, T):
    """T = the tail: footL(t), footR(t) (after the landing), and key lists hx hz hy pit spn hd sw wd up yaw rol look."""
    fl, pl, tl, yl = hop(t, "L") if t < T["tL"] else T["footL"](t); fr, pr, tr, yr = hop(t, "R") if t < T["tR"] else T["footR"](t)
    G = lambda a, k: K(a + T[k], t)
    hy = G(HY + [(LD, -0.03)], "hy")
    if TO < t < LD: u = t - TO; hy = -0.03 + 0.5 * 9.81 * u * (LD - TO - u)       # in the air: gravity, nothing else
    yaw = K([(0, 0.08), (0.34, -0.10), (0.60, 0.12), (0.84, 0.0), (LD, 0.0)] + T["yaw"], t); rol = K([(0, 0), (LD, 0.0)] + T["rol"], t); look = K([(0, 0), (LD, 0)] + T["look"], t); hdg = K([(0, 0), (LD, 0)] + T["hdg"], t)
    aL, aR = arms(t, SW + T["sw"], WD + T["wd"], UP + T["up"])
    pL = T["poleL"](t) if t > T["tL"] and "poleL" in T else pole(yl * 0.8, "L", 0.12 + 0.30 * ease((t - TO) / 0.2) * (1 - ease((t - LD - 0.3) / 0.3))); pR = pole(yr * 0.8, "R", 0.12 + 0.30 * ease((t - TO) / 0.2) * (1 - ease((t - LD - 0.3) / 0.3)))
    return {"hips": {"pos": (G(HX, "hx"), hy, G(HZ, "hz")), "rot": (G(PIT, "pit"), yaw, rol)}, "spine": (G(SPN, "spn"), -0.8 * (yaw - hdg), -0.6 * rol), "head": (G(HD, "hd"), -0.2 * (yaw - hdg) + look, 0),
            "legL": leg(fl, pl, tl, "L", pole=pL, yaw=yl), "legR": leg(fr, pr, tr, "R", pole=pR, yaw=yr), "armL": aL, "armR": aR}

# ---------- this ending: right, with the inside of the left ----------
Q, QY = inside(ball_in(PU), N, 0.003, "L")
RUNL = [(1.76, 1.90, (-0.17, 2.55), 0.05, -0.30), (2.14, 2.42, (-0.92, 4.02), 0.20, -0.42), (2.66, 2.94, (-1.77, 6.02), 0.10, -0.25), (3.16, 3.44, (-1.98, 7.90), 0.20, -0.1)]
def footL(t):
    if t < 1.80:
        a = K([(1.38, (W1, 0, Z1)), (1.44, (W1 + 0.02, 0.05, Z1 - 0.03)), (1.51, (0.25, 0.075, Z1 - 0.07)), (PU, Q), (1.67, Q + np.array([N[0] * 0.20, 0.02, N[1] * 0.20])), (1.80, (-0.13, 0.05, 2.36))], t)
        return a, K([(1.38, 0.0), (1.45, 0.25), (1.54, 0.10), (PU, 0.0), (1.70, 0.05), (1.80, 0.0)], t), 0.0, K([(1.38, 0.22), (1.50, 0.70), (PU, QY), (1.68, QY * 0.85), (1.80, 0.1)], t)
    if t < 1.90: k = (t - 1.80) / 0.10; return np.array([-0.13 - 0.04 * k, 0.05 * (1 - k), 2.36 + 0.19 * k]), -0.15 * k, 0.0, 0.1 - 0.4 * k
    return steps(t, RUNL[1:], RUNL[0][2], -0.30)
def footR(t): return steps(t, [(1.86, 2.14, (-0.66, 3.22), 0.16, -0.42), (2.40, 2.68, (-1.62, 5.02), 0.21, -0.42), (2.92, 3.20, (-2.17, 6.98), 0.21, -0.15), (3.42, 3.70, (-2.2, 8.9), 0.2, -0.1)], (-W1, Z1), -0.22)
TAIL = dict(tL=1.38, tR=1.42, footL=footL, footR=footR,
    hx=[(1.42, 0.0), (1.50, -0.07), (PU, -0.15), (1.74, -0.22), (1.90, -0.32), (2.14, -0.68), (2.42, -1.17), (2.68, -1.58), (2.94, -1.85), (3.20, -1.99), (3.5, -2.08)],
    hz=[(1.42, 1.97), (1.52, 1.98), (PU, 2.02), (1.74, 2.22), (1.90, 2.54), (2.14, 3.14), (2.42, 4.00), (2.68, 4.88), (2.94, 5.80), (3.20, 6.78), (3.5, 7.95)],
    hy=[(1.35, -0.13), (1.42, -0.19), (1.52, -0.18), (PU, -0.15), (1.78, -0.12), (1.90, -0.13), (2.02, -0.07), (2.14, -0.09), (2.28, -0.03), (2.42, -0.08), (2.55, -0.02), (2.68, -0.07), (2.81, -0.02), (2.94, -0.07), (3.07, -0.02), (3.20, -0.07), (3.33, -0.02), (3.5, -0.06)],
    pit=[(1.42, 0.24), (PU, 0.16), (1.80, 0.34), (2.2, 0.28), (2.8, 0.18), (3.5, 0.12)], spn=[(1.42, 0.18), (PU, 0.16), (1.9, 0.12), (3.5, 0.06)],
    hd=[(1.42, 0.02), (1.52, 0.36), (PU, 0.42), (1.80, 0.10), (2.6, 0.14), (2.86, 0.32), (3.1, 0.08), (3.5, -0.02)],
    sw=[(1.42, 0.0), (PU, 0.1), (1.90, 0.9), (2.14, -0.95), (2.42, 0.95), (2.68, -0.95), (2.94, 0.95), (3.20, -0.95), (3.46, 0.9)], wd=[(1.42, 1.0), (PU, 0.85), (1.90, 0.10), (2.0, 0.0)], up=[(1.42, -0.20), (PU, -0.14), (2.0, -0.2)],
    yaw=[(1.46, 0.08), (PU, 0.14), (1.80, -0.22), (2.14, -0.52), (2.42, -0.34), (2.68, -0.50), (2.94, -0.20), (3.2, -0.22), (3.5, 0.0)], hdg=[(PU, 0.0), (1.90, -0.40), (2.68, -0.42), (3.2, -0.15), (3.5, -0.1)],
    rol=[(1.45, -0.04), (PU, -0.08), (1.80, -0.16), (2.10, -0.05), (2.4, 0)], look=[(1.42, 0.0), (1.52, 0.0), (3.5, 0.0)])
def attacker(rig, t): return att(t, TAIL)

# ---------- the defender, in HIS OWN frame (z = the way he faces, his right = the attacker's left) ----------
DEF_AT = (0.0, 3.42, math.pi)
DL = [(0.32, 0.54, (0.24, -0.10), 0.05, 0.05), (0.84, 1.04, (0.25, -0.26), 0.045, 0.10)]
DR = [(0.06, 0.28, (-0.24, -0.20), 0.05, -0.05), (0.58, 0.80, (-0.25, -0.34), 0.045, -0.10)]
def defpose(t, L, R, H):
    """One man from steps + key lists (hx hz hy pit yaw rol spn hd look open)."""
    fl, pl, tl, yl = steps(t, L, (0.24, 0.10)); fr, pr, tr, yr = steps(t, R, (-0.24, -0.04)); G = lambda k: K(H[k], t)
    if "footL" in H: fl, pl, tl, yl = H["footL"](t, (fl, pl, tl, yl))
    if "footR" in H: fr, pr, tr, yr = H["footR"](t, (fr, pr, tr, yr))
    yaw, rol, up, drop, f = G("yaw"), G("rol"), G("up"), G("drop"), G("sw")
    def h(s): g = f if s == "R" else -f; return lambda c: lerp(lerp(chest(c, s, (0.30, -0.33, 0.16)), chest(c, s, (0.46, -0.05, 0.14)), up), chest(c, s, (0.20, -0.33 + 0.07 * abs(g), 0.05 + 0.24 * g)), drop)
    return {"hips": {"pos": (G("hx"), G("hy"), G("hz")), "rot": (G("pit"), yaw, rol)}, "spine": (G("spn"), G("tw"), -0.5 * rol), "head": (G("hd"), G("look"), 0),
            "legL": leg(fl, pl, tl, "L", pole=pole(yl * 0.7, "L", 0.3), yaw=yl), "legR": leg(fr, pr, tr, "R", pole=pole(yr * 0.7, "R", 0.3), yaw=yr), "armL": arm(h("L"), "L", pole=(0.6, -0.4, -0.8)), "armR": arm(h("R"), "R", pole=(-0.6, -0.4, -0.8))}
DHZ = [(0, 0.06), (0.30, -0.06), (0.58, -0.14), (0.84, -0.24), (1.04, -0.29)]; DHY = [(0, -0.11), (0.28, -0.13), (0.54, -0.12), (0.80, -0.14), (1.04, -0.15), (1.20, -0.17)]
BITE = dict(hx=[(0, 0), (1.21, 0.0), (1.34, -0.12), (1.52, -0.38), (1.70, -0.56), (1.90, -0.60), (2.10, -0.52), (2.34, -0.36), (2.60, -0.10), (2.90, 0.34), (3.2, 0.82), (3.5, 1.34)],
    hz=DHZ + [(1.30, -0.28), (1.52, -0.22), (1.75, -0.20), (2.0, -0.26), (2.34, -0.38), (2.60, -0.48), (2.90, -0.66), (3.2, -0.88), (3.5, -1.14)],
    hy=DHY + [(1.36, -0.15), (1.54, -0.20), (1.72, -0.27), (1.95, -0.20), (2.3, -0.13), (2.45, -0.06), (2.60, -0.09), (2.75, -0.04), (2.90, -0.08), (3.05, -0.03), (3.2, -0.08), (3.35, -0.03), (3.5, -0.07)],
    pit=[(0, 0.18), (1.2, 0.24), (1.7, 0.28), (2.2, 0.16), (2.7, 0.18), (3.5, 0.16)], yaw=[(0, 0), (1.22, 0.0), (1.50, -0.22), (1.72, -0.12), (1.92, 0.10), (2.28, 1.05), (2.58, 1.72), (2.9, 1.98), (3.5, 1.96)],
    rol=[(0, 0), (1.21, 0), (1.42, 0.17), (1.62, 0.10), (1.78, -0.05), (2.1, 0)], spn=[(0, 0.14), (1.6, 0.18), (2.6, 0.08), (3.5, 0.08)], tw=[(0, 0), (1.72, 0), (1.98, 0.35), (2.3, 0.30), (2.7, 0.0), (3.5, 0)],
    hd=[(0, 0.24), (1.2, 0.28), (1.7, 0.36), (2.2, 0.15), (3.5, 0.05)], look=[(0, 0), (1.25, 0), (1.5, -0.12), (1.72, 0.0), (1.90, 0.55), (2.2, 0.45), (2.7, 0.15), (3.5, 0.05)],
    up=[(0, 0.10), (1.1, 0.25), (1.24, 0.3), (1.52, 1.0), (1.85, 0.8), (2.3, 0.1), (3.5, 0)], drop=[(0, 0), (2.1, 0), (2.5, 1), (3.5, 1)], sw=[(0, 0), (2.28, 0.4), (2.58, -0.8), (2.88, 0.8), (3.18, -0.8), (3.48, 0.8)])
def defender(rig, t):
    """Backs off on his toes. The hop shows him no standing foot, so he guesses: his hips go to HIS right (0.2 s after the take-off), the ball goes the other way."""
    return defpose(t, DL + [(1.98, 2.26, (-0.26, -0.56), 0.07, 1.25), (2.60, 2.88, (0.44, -0.80), 0.13, 1.95), (3.18, 3.46, (1.38, -1.22), 0.15, 1.95)],
                   DR + [(1.32, 1.56, (-0.84, -0.22), 0.07, -0.30), (2.30, 2.58, (0.14, -0.34), 0.10, 1.80), (2.88, 3.16, (0.92, -0.80), 0.15, 1.95)], BITE)

SHOTS = [(0.0, DUR, 1.0, [(0.0, (-5.0, 0.85, 1.5), (0.0, 0.80, 1.8), 1650), (1.5, (-4.9, 0.85, 2.3), (0.0, 0.80, 2.6), 1650), (2.4, (-6.0, 1.0, 3.8), (-0.6, 0.80, 3.9), 1500), (3.5, (-8.2, 1.3, 6.2), (-1.4, 0.8, 6.1), 1450)]),
         (0.8, 2.3, 0.4, [(0.8, (1.15, 2.25, -2.7), (0.0, 0.70, 2.3), 1700), (1.6, (1.05, 2.25, -2.3), (0.05, 0.65, 2.5), 1700), (2.3, (0.8, 2.2, -2.0), (-0.3, 0.75, 3.1), 1600)])]
