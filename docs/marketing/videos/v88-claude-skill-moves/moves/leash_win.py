"""THE LEASH (Claude's second set, move 2), the defender buys it. Steps: ../claude-answer-2.md. Tool: v64 kit/BUILD-THE-MOVE.md.
Ball almost still. The front of the right sole chops DOWN on its upper-right side (50 degrees round from the top, 3 m/s, 0.03 s:
what the physics showed works): it squirts LEFT with the spin against it and brakes. He lands on the right foot,
the defender goes with the ball, and the inside of the left foot takes it forward and 35 degrees right as the first running step.
Frame: metres, x = his left, y up, z the way he runs. lose_right.py and lose_left.py use the same Rake class with their own times."""
import math, os, sys
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *[".."] * 5)); sys.path[:0] = [ROOT + "/tools/anims3d", os.path.dirname(os.path.abspath(__file__))]
from curves import K, ease, lerp
from clips import arm, chest, leg
from banana_win import toe_leg, clamp, G
from coin_win import defpose, pole

R0, C = 0.110 + 0.044, 2 * math.pi * 0.11                           # ball + boot, one turn of the ball in metres
V0, BRAKE = 1.4, 2.5                                                # m/s off the sole, m/s2 the grass and the wrong-way spin take off it
def M(keys, t):
    """Keys -> value, smooth, never past a key: a planted foot (two equal keys) stays exactly where it is."""
    if t <= keys[0][0]: return np.asarray(keys[0][1], float)
    if t >= keys[-1][0]: return np.asarray(keys[-1][1], float)
    i = max(k for k in range(len(keys) - 1) if keys[k][0] <= t); T = [k[0] for k in keys]; P = [np.asarray(k[1], float) for k in keys]
    def tan(j):
        if j in (0, len(T) - 1): return np.zeros_like(P[0])
        a = (P[j] - P[j - 1]) / (T[j] - T[j - 1]); b = (P[j + 1] - P[j]) / (T[j + 1] - T[j]); return np.where(a * b > 0, 2 * a * b / np.where(a + b == 0, 1, a + b), 0.0)
    h = T[i + 1] - T[i]; u = (t - T[i]) / h; u2, u3 = u * u, u ** 3
    return (2 * u3 - 3 * u2 + 1) * P[i] + (u3 - 2 * u2 + u) * h * tan(i) + (3 * u2 - 2 * u3) * P[i + 1] + (u3 - u2) * h * tan(i + 1)
def F(t, x, y, z, pitch=0.0, yaw=0.0): return (t, (x, y, z, pitch, yaw))      # one foot key: where the ball of the foot is, toes down +, turned out to his left +

class Rake:
    """The attack: a soft touch, left foot planted beside the ball, the rake, right foot down, the left takes it away along `deg` (- = right), the sprint."""
    ZB, BX0, BX1 = 1.50, -0.206, 0.22                               # the ball: how far up, where it waits, where it stops
    LX, RX = 0.402, -0.46                                           # the left plant, where the right lands after the rake
    def __init__(s, T1, vin, LIFTL, TL, LIFTR, ON, RAKE, OFF, LR, LL, PUSH, L1, steps, deg, out, back, T2, v2, body, V):
        s.__dict__.update({k: v for k, v in locals().items() if k != "s"}); s.th = math.radians(deg); s.n = np.array([math.sin(s.th), math.cos(s.th)])
        s.dec = 1.2; s.w1 = ON - T1; s.vend = 0.10; s.a1 = (vin - s.vend) / s.w1; s.z1 = s.ZB - 0.012 - (vin + s.vend) / 2 * s.w1
        s.QB = s.ball_rake(PUSH); s.B2 = s.after(T2); s._hips(); s._feet()
    # ----- the ball -----
    def ball_rake(s, t):
        z = s.ZB - 0.012 * (1 - ease((t - s.ON) / 0.05)) if t > s.ON else s.ZB - 0.012; x1 = s.BX1 - (V0 ** 2) / (2 * BRAKE)
        if t <= s.RAKE: return np.array([s.BX0, z])
        if t <= s.OFF: u = (t - s.RAKE) / (s.OFF - s.RAKE); d = s.OFF - s.RAKE; D = x1 - s.BX0; return np.array([s.BX0 + (3 * D - V0 * d) * u * u + (V0 * d - 2 * D) * u ** 3, z])
        q = min(t - s.OFF, V0 / BRAKE); return np.array([x1 + V0 * q - BRAKE * q * q / 2, z])
    def after(s, t): q = t - s.PUSH; return s.QB + s.n * (5.0 * q - s.dec * q * q / 2)
    def ball(s, t):
        if t <= s.T1: return np.array([s.BX0 + 0.05, s.z1 - 1.05 * (s.T1 - t)])
        if t <= s.ON: q = t - s.T1; return np.array([s.BX0 + 0.05 - 0.05 * ease(q / s.w1), s.z1 + s.vin * q - s.a1 * q * q / 2])
        if t <= s.PUSH: return s.ball_rake(t)
        if t <= s.T2: return s.after(t)
        q = t - s.T2; return s.B2 + s.n * (s.v2 * q - 0.6 * q * q)
    def omega(s, t):
        """The ball's spin, radians a second about (x, y, z). Rolling, except: the sole spins it the wrong way (-z axis turn while it goes left), the grass takes that off."""
        h = 1e-3; v = (np.asarray(s.ball(t + h)) - np.asarray(s.ball(t - h))) / (2 * h); roll = np.array([v[1], 0, -v[0]]) / 0.11
        if s.RAKE < t < s.PUSH: w0 = 19.0; roll = np.array([0, 0, w0 * ease((t - s.RAKE) / (s.OFF - s.RAKE)) * clamp(1 - (t - s.OFF) * BRAKE / V0) if t > s.OFF else w0 * ease((t - s.RAKE) / (s.OFF - s.RAKE))])
        return roll
    # ----- the right sole on the ball -----
    def sole(s, t):
        """The chop: the front of the sole meets the ball 48 degrees round to the right and goes straight down past its side. Returns toe x y z, pitch, yaw."""
        u = clamp((t - s.ON) / (s.OFF - s.ON)); a = math.acos(0.669 - 0.564 * u); p = 0.30 - 0.06 * u; b = s.ball(t)
        n = np.array([-math.sin(a), math.cos(a) * math.cos(p), -math.cos(a) * math.sin(p)]); f = np.array([0, math.sin(p), math.cos(p)]); q = np.array([b[0], 0.11, b[1]]) + n * (R0 - 0.003) + f * 0.045
        return np.array([q[0], q[1], q[2], -p, 0.0])
    # ----- hips: keys up to the push, then a speed -----
    def _hips(s):
        s.hk = [(t, np.array(p, float) + [0, 0]) for t, p in s.body["hips"]]; T = [k[0] for k in s.hk]; h = 1 / 240; p = K(s.hk + [(s.PUSH + 0.1, s.hk[-1][1] + (s.hk[-1][1] - s.hk[-2][1]) / (T[-1] - T[-2]) * 0.1)], s.PUSH); t = s.PUSH; v0 = (s.hk[-1][1] - s.hk[-2][1]) / (T[-1] - T[-2]); s.tab = [(t, p.copy())]
        while t < s.PUSH + 2.2:
            k = ease((t - s.PUSH) / 0.22); v = v0 * (1 - k) + (s.n * K(s.V, t)) * k; pull = clamp((t - s.PUSH - 0.1) / 0.9) * 1.1      # drifts onto the ball's line
            o = s.QB - p; nn = np.array([s.n[1], -s.n[0]]); v = v + nn * float(o @ nn) * pull; p = p + v * h; t += h; s.tab.append((t, p.copy()))
    def H(s, t): return s.tab[min(len(s.tab) - 1, int(round((t - s.PUSH) * 240)))][1]
    def hips(s, t):
        if t <= s.PUSH: return K(s.hk + [(s.PUSH + 0.05, s.H(s.PUSH + 0.05))], t)
        i = (t - s.PUSH) * 240; j = min(int(i), len(s.tab) - 2); return lerp(s.tab[j][1], s.tab[j + 1][1], i - j)
    # ----- feet -----
    def _feet(s):
        zb, y0 = s.ZB, s.th; b = s.ball(s.T1); on = s.sole(s.ON); off = s.sole(s.OFF)
        R = [F(0, -0.17, 0.12, s.z1 - 0.50, 0.75), F(s.T1 - 0.05, -0.18, 0.075, b[1] - 0.26, 0.25), F(s.T1, b[0] + 0.02, 0.085, b[1] - 0.151, 0.05), F(s.T1 + 0.12, -0.17, G, s.z1 - 0.03, 0.0), F(s.LIFTR - 0.30, -0.17, G, s.z1 - 0.03, 0.0), F(s.LIFTR, -0.17, G, s.z1 - 0.03, 0.75)]
        R += s.back + [(s.ON, on), (s.OFF, off)]
        s.R1 = R; rz = zb - 0.09
        R = [(s.ON, on), (s.OFF, off), F(s.OFF + 0.03, off[0] - 0.025, 0.088, off[2] - 0.02, -0.12, -0.03), F(s.OFF + 0.085, off[0] - 0.09, 0.115, off[2] - 0.07, 0.0, -0.10), F(s.LR, s.RX, G, rz, 0.0, -0.16)]
        L = [F(0, 0.11, G, s.z1 - 0.24), F(s.LIFTL - 0.18, 0.11, G, s.z1 - 0.24), F(s.LIFTL, 0.11, G, s.z1 - 0.24, 0.75), F((s.LIFTL * 0.55 + s.TL * 0.45), 0.24, 0.14, (s.z1 + zb) / 2 - 0.18, 0.55, 0.05), F(s.TL - 0.05, 0.39, 0.075, zb - 0.07, 0.0, 0.14), F(s.TL, s.LX, G, zb - 0.02, 0, 0.14), F(s.LL - 0.13, s.LX, G, zb - 0.02, 0, 0.14), F(s.LL, s.LX, G, zb - 0.02, 0.70, 0.14)]
        q, n = s.QB, s.n
        if s.out:                                                   # outside of the boot, by the little toe: the foot goes round behind the ball
            yw = -0.60; f = np.array([math.sin(yw), math.cos(yw)]); c = q - n * 0.153
            mid = s.H(s.L1 + 0.10) + np.array([s.n[1], -s.n[0]]) * 0.085 - s.n * 0.03
            L += [F(s.PUSH - 0.13, c[0] + 0.06, 0.13, c[1] - 0.16, 0.80, -0.15), F(s.PUSH - 0.055, *_v(c - n * 0.17, 0.10), 0.42, yw), F(s.PUSH, *_v(c, 0.082), 0.16, yw), F(s.PUSH + 0.05, *_v(c + n * 0.20, 0.10), 0.10, yw * 0.8), F(s.L1 - 0.07, *_v(lerp(c, mid, 0.86), 0.13), 0.05, s.th * 0.4)]
        else:                                                       # inside of the boot, turned out
            yw = math.atan2(n[1], -n[0]); f = np.array([math.sin(yw), math.cos(yw)]); c = q - n * 0.160 + f * 0.0925
            mid = s.H(s.L1 + 0.10) + np.array([s.n[1], -s.n[0]]) * 0.085 - s.n * 0.03
            L += [F(s.PUSH - 0.13, c[0] - 0.02, 0.15, c[1] - 0.24, 0.75, 0.45), F(s.PUSH - 0.055, *_v(c - n * 0.19, 0.10), 0.20, yw * 0.95), F(s.PUSH, *_v(c, 0.080), 0.0, yw), F(s.PUSH + 0.05, *_v(c + n * 0.18, 0.11), 0.0, yw * 0.8), F(s.L1 - 0.07, *_v(lerp(c, mid, 0.86), 0.13), 0.05, s.th * 0.4)]
        prev = {"L": None, "R": F(s.LR, s.RX, G, rz, 0.0, -0.16)}; tr = {"L": L, "R": R}
        ln = [(s.L1, "L")] + [(t, "RL"[i % 2]) for i, t in enumerate(s.steps)]
        for i, (t, w) in enumerate(ln):
            st = max(0.115, 0.20 - 0.022 * i); side = np.array([s.n[1], -s.n[0]]) * (0.085 if w == "L" else -0.085); bias = max(0.0, 0.13 - 0.035 * i) - 0.10    # accelerating: the foot lands under him, not in front
            p = s.H(t + st / 2) + side - s.n * bias; nx = s.land(t, p, w, st); a = prev[w]
            if a is not None:                                       # push off that foot, swing it through, heel up to the backside
                lift = a[2] if len(a) > 2 else s.L1 - (0.10 if s.out else 0.0); A = np.array(a[1]); off_ = F(lift, A[0], A[1], A[2], 0.95, A[4]); d = t - lift; P = lambda u, k, y, pi: F(lift + u * d, *(_v(lerp(A[[0, 2]], p, k), y)), pi, A[4] + (s.th * 1.0 - A[4]) * min(1, u * 1.6))
                tr[w] += [F(max(tr[w][-1][0] + 0.02, lift - 0.13), A[0], A[1], A[2], 0.0, A[4]), off_, P(0.24, 0.10, 0.25, 1.35), P(0.50, 0.45, 0.24, 1.0), P(0.80, 0.93, 0.13, 0.25)]
            tr[w] += [F(t, p[0], G, p[1], 0.10, s.th), F(t + 0.04, p[0], G, p[1], 0.0, s.th)]; prev[w] = (t, (p[0], G, p[1], 0.0, s.th), t + st)
        s.touch2(tr, ln)
        for w in "LR":
            a = prev[w]; A = a[1]; tr[w] += [F(a[2], A[0], A[1], A[2], 0.95, A[4]), F(a[2] + 0.12, A[0] + s.n[0] * 0.5, 0.30, A[2] + s.n[1] * 0.5, 1.3, A[4]), F(a[2] + 0.28, A[0] + s.n[0] * 2.3, 0.13, A[2] + s.n[1] * 2.3, 0.2, A[4])]
        s.L, s.R2 = L, R
    def touch2(s, tr, ln):
        """The next touch in the stride: the foot that lands just after T2 meets the ball."""
        t, w = min((x for x in ln if x[0] > s.T2), key=lambda x: x[0]); c = s.B2 - s.n * 0.150; k = tr[w]; s.w2 = w; i = max(j for j, x in enumerate(k) if x[0] < t); k.insert(i + 1, F(s.T2, *_v(c, 0.085), 0.12, s.th)) if k[i][0] < s.T2 - 0.01 else k.__setitem__(i, F(s.T2, *_v(c, 0.085), 0.12, s.th))
    def land(s, t, p, w, st): return None
    def foot(s, t, w):
        if w == "L": v = M(s.L, t)
        else: v = M(s.R1, t) if t < s.ON else s.sole(t) if t < s.OFF else M(s.R2, t)
        return toe_leg(v[:3], v[3], w, v[4]), float(v[3]), float(v[4])
    def touches(s): return [(s.T1, s.T1, "R"), (s.ON, s.OFF, "R"), (s.PUSH, s.PUSH, "L"), (s.T2, s.T2, s.w2)]
    # ----- the whole man -----
    def pose(s, t):
        fl, pl, yl = s.foot(t, "L"); fr, pr, yr = s.foot(t, "R"); B = s.body; hx, hz = s.hips(t); ln = [s.L1] + list(s.steps); P = s.PUSH; k = ease((t - P + 0.02) / 0.20)
        hy = B["hy"] + [(P + 0.09, -0.15)]; yw = B["yaw"] + [(P + 0.09, 0.4 * s.th + 0.05)]; sw = B["sw"]
        for i, L in enumerate(ln):
            e = max(0.025, 0.05 - 0.016 * i); q = -1 if i % 2 == 0 else 1
            hy = hy + [(L + 0.06, -0.075 - e), (L + (ln[i + 1] - L if i + 1 < len(ln) else 0.26) * 0.80, -0.035 - e)]; yw = yw + [(L, s.th + 0.13 * q)]; sw = sw + [(L, -0.95 * q)]
        yaw = K(yw, t); hdg = s.th * k; rol = K(B["rol"] + [(P + 0.25, 0.10 * math.copysign(1, -s.th) * -1), (P + 0.7, 0)], t)
        pit = K(B["pit"] + [(P + 0.12, 0.34), (P + 0.28, 0.46), (P + 0.60, 0.40), (P + 1.0, 0.30), (P + 1.6, 0.22)], t); spn = K(B["spn"] + [(P + 0.3, 0.14), (P + 1.0, 0.08)], t)
        hd = K(B["hd"] + [(P + 0.22, 0.10), (P + 0.55, -0.22), (s.T2 - 0.22, -0.10), (s.T2, 0.16), (s.T2 + 0.25, -0.12)], t); look = K(B["look"] + [(P + 0.25, 0.0)], t)
        f = K(sw, t); wd, up, pt = clamp(K(B["wd"] + [(P, B["wd"][-1][1]), (P + 0.20, 0)], t)), K(B["up"], t), clamp(K(B["pt"], t))
        def h(w):
            g = f if w == "R" else -f
            def a(c):
                v = lerp(chest(c, w, (0.15, -0.30 + 0.09 * g, 0.03 + 0.27 * g)), chest(c, w, (0.42, up, 0.12)), wd)
                return lerp(v, chest(c, "L", (0.50, -0.04, 0.20)), pt) if w == "L" else v
            return a
        pw = lambda y, w: pole(y * 0.75, w, 0.14)
        return {"hips": {"pos": (hx, K(hy, t), hz), "rot": (pit, yaw, rol)}, "spine": (spn, -0.75 * (yaw - hdg), -0.6 * rol), "head": (hd, -0.2 * (yaw - hdg) + look, -0.3 * rol),
                "legL": leg(fl, pl, 0.0, "L", pole=pw(yl, "L"), yaw=yl), "legR": leg(fr, pr, 0.0, "R", pole=pw(yr, "R"), yaw=yr), "armL": arm(h("L"), "L", pole=(0.5, -0.5, -0.8)), "armR": arm(h("R"), "R", pole=(-0.5, -0.5, -0.8))}
def _v(p, y): return (p[0], y, p[1])

NAME, LABEL, DUR = "leash_win", "", 3.0
ON, RAKE, OFF, LR, PUSH = 0.97, 0.97, 1.00, 1.15, 1.43              # the chop meets the ball, ball away, right foot down, the inside of the left takes it
Z = Rake.ZB
BODY = dict(hips=[(0, (0.0, 0.42)), (0.14, (0.02, 0.64)), (0.30, (-0.01, 0.86)), (0.48, (0.03, 1.06)), (0.64, (0.12, 1.19)), (0.79, (0.20, 1.24)), (0.90, (0.17, 1.25)), (1.0, (0.09, 1.25)), (LR, (-0.04, 1.26)), (1.26, (-0.17, 1.31)), (PUSH, (-0.29, 1.42))],
    hy=[(0, -0.05), (0.14, -0.03), (0.30, -0.06), (0.46, -0.04), (0.64, -0.09), (0.79, -0.10), (0.90, -0.11), (1.0, -0.13), (LR, -0.15), (1.26, -0.18), (PUSH, -0.16)],
    yaw=[(0, 0.10), (0.14, 0.12), (0.42, -0.06), (0.64, 0.02), (0.79, 0.06), (1.0, -0.08), (LR, -0.10), (1.26, 0.02), (PUSH, 0.10)],
    pit=[(0, 0.08), (0.6, 0.10), (0.79, 0.12), (0.95, 0.18), (LR, 0.24), (PUSH, 0.22)], rol=[(0, 0), (0.6, 0), (0.79, -0.05), (1.0, 0.03), (LR, 0.08), (PUSH, 0.10)], spn=[(0, 0.10), (0.79, 0.16), (LR, 0.18), (PUSH, 0.16)],
    hd=[(0, 0.30), (0.4, 0.40), (0.79, 0.42), (1.0, 0.34), (1.14, 0.14), (1.26, 0.26), (PUSH, 0.36)], look=[(0, 0), (0.9, 0.0), (1.08, 0.15), (1.2, 0.10), (PUSH, 0.28)],
    sw=[(0, -0.35), (0.14, -0.45), (0.45, 0.4), (0.7, 0.0), (1.2, 0.1), (PUSH, -0.1)], wd=[(0, 0.05), (0.5, 0.1), (0.76, 0.75), (1.0, 0.9), (1.2, 0.7), (PUSH, 0.6)], up=[(0, -0.25), (0.76, -0.22), (1.0, -0.12), (1.3, -0.20)], pt=[(0, 0)])
A = Rake(T1=0.14, vin=1.35, LIFTL=0.30, TL=0.62, LIFTR=0.60, ON=ON, RAKE=RAKE, OFF=OFF, LR=LR, LL=1.20, PUSH=PUSH, L1=1.63, steps=[1.90, 2.15, 2.39, 2.63, 2.87], deg=-35, out=False,
    back=[F(0.72, -0.25, 0.26, Z - 0.30, 0.50), F(0.84, -0.315, 0.44, Z + 0.02, -0.20), F(0.90, -0.322, 0.40, Z + 0.04, -0.30)], T2=2.53, v2=6.0, body=BODY, V=[(PUSH, 1.6), (1.63, 2.5), (1.90, 3.6), (2.15, 4.4), (2.39, 4.9), (2.63, 5.2), (3.2, 5.5)])
def ball(t): return A.ball(t)
def OMEGA(t): return A.omega(t)                                     # rad/s about (x, y, z): for the physics, and for the film's ball
TOUCHES = A.touches()
def attacker(rig, t): return A.pose(t)

# ---------- the defender, in HIS OWN frame (his right = the attacker's left) ----------
DEF_AT = (0.04, 2.78, math.pi)
def shift(H, d): return {k: [(t + d, v) for t, v in ks] for k, ks in H.items()}
S0 = 1.20                                                           # his hips go: 0.25 s after the ball starts to move
BITE = dict(hx=[(0, 0), (S0, 0.0), (S0 + 0.13, -0.10), (S0 + 0.30, -0.34), (S0 + 0.46, -0.50), (S0 + 0.64, -0.54), (S0 + 0.84, -0.48), (S0 + 1.10, -0.30), (S0 + 1.36, -0.02), (S0 + 1.64, 0.40), (S0 + 1.9, 0.85)],
    hz=[(0, 0.10), (0.30, 0.0), (0.60, -0.07), (0.9, -0.11), (S0, -0.08), (S0 + 0.13, -0.05), (S0 + 0.30, 0.02), (S0 + 0.50, 0.07), (S0 + 0.76, 0.02), (S0 + 1.10, -0.14), (S0 + 1.36, -0.28), (S0 + 1.64, -0.50), (S0 + 1.9, -0.75)],
    hy=[(0, -0.11), (0.28, -0.13), (0.54, -0.12), (0.80, -0.15), (1.04, -0.17), (S0, -0.18), (S0 + 0.16, -0.16), (S0 + 0.32, -0.21), (S0 + 0.50, -0.28), (S0 + 0.74, -0.21), (S0 + 1.08, -0.13), (S0 + 1.22, -0.07), (S0 + 1.36, -0.10), (S0 + 1.50, -0.05), (S0 + 1.66, -0.09), (S0 + 1.8, -0.04)],
    pit=[(0, 0.18), (1.1, 0.25), (S0 + 0.30, 0.28), (S0 + 0.50, 0.34), (S0 + 1.0, 0.16), (S0 + 1.5, 0.20), (S0 + 1.9, 0.18)], yaw=[(0, 0), (S0, 0), (S0 + 0.28, -0.24), (S0 + 0.50, -0.16), (S0 + 0.70, 0.06), (S0 + 1.05, 0.95), (S0 + 1.36, 1.70), (S0 + 1.66, 2.0), (S0 + 1.9, 2.0)],
    rol=[(0, 0), (S0, 0), (S0 + 0.21, 0.15), (S0 + 0.42, 0.08), (S0 + 0.60, -0.06), (S0 + 0.9, 0)], spn=[(0, 0.14), (S0 + 0.40, 0.20), (S0 + 1.4, 0.08)], tw=[(0, 0), (S0 + 0.52, 0), (S0 + 0.78, 0.35), (S0 + 1.1, 0.30), (S0 + 1.5, 0)],
    hd=[(0, 0.26), (1.1, 0.34), (S0 + 0.48, 0.40), (S0 + 0.95, 0.15), (S0 + 1.7, 0.05)], look=[(0, 0), (S0 - 0.05, -0.05), (S0 + 0.30, -0.10), (S0 + 0.46, 0.0), (S0 + 0.68, 0.50), (S0 + 1.0, 0.45), (S0 + 1.5, 0.15)],
    up=[(0, 0.10), (S0, 0.3), (S0 + 0.32, 0.95), (S0 + 0.64, 0.8), (S0 + 1.1, 0.1), (S0 + 1.5, 0)], drop=[(0, 0), (S0 + 0.9, 0), (S0 + 1.3, 1)], sw=[(0, 0), (S0 + 1.06, 0.4), (S0 + 1.36, -0.8), (S0 + 1.64, 0.8), (S0 + 1.9, -0.6)])
def dfoot(t, ev, rest, yaw0=0.0):
    """His feet: ev = (lift, land, (x, z), height, yaw). The heel peels up around the planted toe, whichever way the foot points: no creep."""
    at, y, landed = np.array([rest[0], 0.0, rest[1]]), yaw0, -9.0
    def peel(p, yw): z = 0.165 - 0.165 * math.cos(p) + 0.105 * math.sin(p); return np.array([z * math.sin(yw), 0.105 * math.cos(p) + 0.165 * math.sin(p) - 0.105, z * math.cos(yw)])
    for a, b, to, h, yw in ev:
        if t < a: k = 0.5 * ease((t - a + 0.12) / 0.12); return at + peel(k, y), k + 0.12 * (1 - ease((t - landed) / 0.06)), 0.0, y
        to = np.array([to[0], 0.0, to[1]])
        if t < b: u = (t - a) / (b - a); p = lerp(at, to, ease(u)) + peel(0.5, y) * (1 - u) ** 2 + peel(0.12, yw) * u ** 2; p[1] += h * math.sin(math.pi * u); return p, K([(0, 0.5), (0.4, 0.35), (1, 0.12)], u), 0.0, y + (yw - y) * ease(u)
        at, y, landed = to, yw, b
    p = 0.12 * (1 - ease((t - landed) / 0.06)); return at + peel(p, y), p, 0.0, y
def dman(t, L, R, H): return defpose(t, [], [], {**H, "footL": lambda t, _: dfoot(t, L, (0.24, 0.10)), "footR": lambda t, _: dfoot(t, R, (-0.24, -0.02))})
def bite(t, d=0.0):
    """Backs off on his toes, then goes with the ball (his right). d = seconds later than in the Leash."""
    e = S0 + d; H = {k: [(a if a < S0 - 0.06 else a + d, v) for a, v in ks] for k, ks in BITE.items()}
    return dman(t, [(0.30, 0.52, (0.24, -0.02), 0.05, 0.05), (0.80, 1.00, (0.25, -0.10), 0.045, 0.10), (e + 0.76, e + 1.04, (-0.24, -0.34), 0.07, 1.25), (e + 1.38, e + 1.66, (0.50, -0.62), 0.13, 1.95)],
                      [(0.04, 0.26, (-0.24, -0.06), 0.05, -0.05), (0.56, 0.78, (-0.25, -0.14), 0.045, -0.10), (e + 0.08, e + 0.33, (-0.80, 0.10), 0.08, -0.30), (e + 1.08, e + 1.36, (0.16, -0.12), 0.10, 1.80), (e + 1.66, e + 1.94, (0.98, -0.6), 0.15, 1.95)], H)
def defender(rig, t): return bite(t)

SHOTS = [(0.0, DUR, 1.0, [(0.0, (-5.2, 1.05, 1.0), (0.0, 0.80, 1.7), 1800), (1.4, (-5.0, 1.0, 1.4), (0.0, 0.78, 2.0), 1800), (2.0, (-6.2, 1.1, 2.6), (-0.5, 0.80, 2.8), 1700), (2.95, (-9.0, 1.5, 4.4), (-1.6, 0.8, 4.4), 1650)]),
         (0.6, 2.1, 0.4, [(0.6, (0.9, 2.1, -2.6), (0.0, 0.70, 2.0), 1650), (1.4, (0.8, 2.1, -2.4), (0.0, 0.66, 2.1), 1650), (2.1, (0.5, 2.1, -2.3), (-0.4, 0.75, 2.7), 1500)])]
