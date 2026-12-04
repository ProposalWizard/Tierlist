# The director: every shot of v22 (Pochettino's cones), as functions of time. Baked to keyframes, one per frame.
# Run: blender -b -P shots.py -- <cut> <timing.json> <out.blend>
import bpy, math, json, sys, os
from mathutils import Vector
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import scene

FPS = 30
argv = sys.argv[sys.argv.index("--") + 1:]
CUT, TIMING, OUT = argv[0], argv[1], argv[2]
TL = {l["id"]: l for l in json.load(open(TIMING))}

def lerp(a, b, t): return a + (b - a) * t
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(t): t = clamp(t); return t * t * (3 - 2 * t)
def V3(a, b, t): return tuple(lerp(a[i], b[i], t) for i in range(3))
def pw(tab, x):
    if x <= tab[0][0]: return tab[0][1]
    for (x0, y0), (x1, y1) in zip(tab, tab[1:]):
        if x <= x1: return lerp(y0, y1, (x - x0) / (x1 - x0))
    return tab[-1][1]

# ---------------------------------------------------------------- poses
def pose(kind, t, **k):
    P = dict(lL=0, lR=0, aLx=0, aLy=0.12, aRx=0, aRy=-0.12, hz=0, hx=0, bob=0, tilt=0)
    if kind == "stand":
        P["aLx"] = 0.05 * math.sin(t * 1.3); P["aRx"] = -0.05 * math.sin(t * 1.3 + 0.5)
    elif kind in ("walk", "run", "jog", "back"):
        f = {"walk": 1.6, "jog": 2.3, "run": 2.9, "back": 1.7}[kind] * k.get("rate", 1)
        amp = {"walk": 0.42, "jog": 0.6, "run": 0.85, "back": 0.38}[kind]
        s = math.sin(2 * math.pi * f * t + k.get("ph", 0))
        P["lL"] = amp * s; P["lR"] = -amp * s
        P["aLx"] = -amp * 0.8 * s; P["aRx"] = amp * 0.8 * s
        P["bob"] = 0.03 * abs(math.cos(2 * math.pi * f * t + k.get("ph", 0))) * (2 if kind == "run" else 1)
        P["tilt"] = {"walk": 0.0, "jog": 0.06, "run": 0.14, "back": -0.06}[kind]
        if kind == "walk" and k.get("sad"): P["hx"] = 0.25
    elif kind == "point":
        # one arm out pointing, jabbing; legs planted
        jab = 0.18 * math.sin(t * 7 + k.get("ph", 0))
        side = k.get("arm", "R"); ang = k.get("up", 1.45) + jab
        if side == "R": P["aRx"] = ang; P["aRy"] = k.get("spread", -0.2)
        else: P["aLx"] = ang; P["aLy"] = k.get("spread", 0.2)
        P["hz"] = k.get("hz", 0)
    elif kind == "panic":
        w = math.sin(t * 9 + k.get("ph", 0))
        P["aLx"] = 0.6; P["aLy"] = 2.2 + 0.4 * w; P["aRx"] = 0.6; P["aRy"] = -2.2 + 0.4 * w
        s = math.sin(t * 14 + k.get("ph", 0)); P["lL"] = 0.45 * s; P["lR"] = -0.45 * s; P["bob"] = 0.04 * abs(s)
    elif kind == "hands_head":
        P["aLx"] = 2.6; P["aLy"] = 0.9; P["aRx"] = 2.6; P["aRy"] = -0.9; P["hx"] = -0.15
    elif kind == "gk_ready":
        P["aLx"] = 0.8; P["aLy"] = 0.5; P["aRx"] = 0.8; P["aRy"] = -0.5; P["lL"] = 0.08; P["lR"] = -0.08
    elif kind == "shrug":
        P["aLx"] = 0.3; P["aLy"] = 0.9; P["aRx"] = 0.3; P["aRy"] = -0.9; P["hz"] = 0.0
    elif kind == "hit":   # just got hit by the ball: flinch back, arms up
        a = clamp(t / 0.15)
        P["aLx"] = 1.2 * a; P["aLy"] = 0.7 * a; P["aRx"] = 1.2 * a; P["aRy"] = -0.7 * a; P["tilt"] = -0.25 * a; P["hx"] = -0.2 * a
    if "kick" in k and k["kick"] is not None:
        tr = t - k["kick"]
        if -0.45 < tr < 0.5:
            leg = pw([(-0.45, 0), (-0.14, -0.95), (0.05, 1.15), (0.45, 0)], tr)
            if k.get("foot", "R") == "R": P["lR"] = leg; P["lL"] = -0.1
            else: P["lL"] = leg; P["lR"] = -0.1
            P["aLy"] = 0.6; P["aRy"] = -0.6; P["tilt"] = -0.1
    for kk in ("hz", "hx"):
        if kk in k: P[kk] = k[kk]
    return P

def pose2(kind, t, **k):
    """Extra poses for v22: write (clipboard), carry (one cone), hug (stack of cones), armsout (furious), hit."""
    if kind == "write":
        P = pose("stand", t); w = math.sin(t * 11)
        P.update(aLx=1.05, aLy=-1.25, aRx=1.15 + 0.06 * w, aRy=0.95 + 0.08 * math.sin(t * 7), hx=0.38, hz=0.1)
        return P
    if kind in ("carry", "hug"):
        P = pose("walk", t, ph=k.get("ph", 0), rate=k.get("rate", 1.0)) if k.get("walking") else pose("stand", t)
        a = 1.0 if kind == "carry" else 0.85
        P.update(aLx=a, aLy=-0.62, aRx=a, aRy=0.62)
        return P
    if kind == "armsout":
        P = pose("stand", t); w = math.sin(t * 6 + k.get("ph", 0))
        P.update(aLx=0.5 + 0.2 * w, aLy=1.25, aRx=0.5 + 0.2 * w, aRy=-1.25, hx=-0.1, tilt=-0.05)
        return P
    return pose(kind, t, **k)

def face_to(a, b): return math.atan2(b[1] - a[1], b[0] - a[0])
def head_to(pos, facing, tgt):
    d = math.atan2(tgt[1] - pos[1], tgt[0] - pos[0]) - facing
    d = (d + math.pi) % (2 * math.pi) - math.pi
    return clamp(d, -1.3, 1.3)
def unit(v):
    l = math.hypot(v[0], v[1]); return (v[0] / l, v[1] / l)
def add(p, v, s=1.0): return (p[0] + v[0] * s, p[1] + v[1] * s)
def body_to_world(pos, face, lx, ly):
    return (pos[0] + lx * math.sin(face) + ly * math.cos(face), pos[1] - lx * math.cos(face) + ly * math.sin(face))
def ST(pos, face, P): return dict(pos=pos, face=face, pose=P)
def look(pid, pos, tgt, t, kind="stand", **k):
    f = face_to(pos, tgt); return ST(pos, f, pose2(kind, t, **k))

def roll(p0, p1, t, T, decel=True):
    u = clamp(t / T)
    u = 1 - (1 - u) ** 2 if decel else u
    return (lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), 0.17)

# ---------------------------------------------------------------- the set
R_CONTACT = 0.33           # ball centre to cone axis when the ball rests against a cone
def sg(i): return 1 if i % 2 == 0 else -1
CN = [(20 + 2.6 * i, 2.4 * sg(i)) for i in range(10)]     # the zigzag
CW = [(20 + 2.6 * i, 6.0 * sg(i)) for i in range(10)]     # after "further apart"
GOAL_X = 9.5                                              # United's goal line (portable goal, net towards -x)
KEEP = (10.3, 0.0)
CH = (14.5, -7.5); CHF = face_to(CH, (30, 0))             # Pochettino's spot by the drill
BIBS = [((24.5, -4.6), 0.4), ((35.0, 1.4), 1.1), ((13.0, -10.6), -0.3), ((40.6, -4.2), -0.6)]

# first pass (line 10): Maguire clips cone 0, ball dies 1.3 m off it
MAG = (16.3, -0.6); B_START = (16.75, -0.25)
_d = unit((CN[0][0] - B_START[0], CN[0][1] - B_START[1]))
CC1 = add(CN[0], _d, -R_CONTACT)                          # where it clips the cone
B0 = (CC1[0] + 0.2, CC1[1] - 1.25)                        # where it dies
CC2 = add(CN[0], unit((B0[0] - CN[0][0], B0[1] - CN[0][1])), R_CONTACT)   # where it rests against the cone (line 13)

# keeper clears into cone 0 (wide), rebound rolls into United's goal
KOUT = (12.6, -0.4); CASE = (15.6, -1.5)
_k = unit((CW[0][0] - KOUT[0], CW[0][1] - KOUT[1]))
RC = add(CW[0], _k, -0.28)                                # contact on the cone (ball is in the air, cone is thinner)
B_END = (8.7, 1.25)                                       # rests in the net

def ball_final(T):
    """The rebound off the cone to the line: one function of absolute time, shared by four shots."""
    u = max(0.0, T - TR); L = math.hypot(B_END[0] - RC[0], B_END[1] - RC[1]); Tt = TT_ROLL
    s = L * clamp(u / Tt) ** 0.8 if u < Tt else L
    d = unit((B_END[0] - RC[0], B_END[1] - RC[1]))
    if u < 0.12:   # coming off the cone at knee height, dropping to the grass
        z = lerp(0.40, 0.17, u / 0.12)
    else: z = 0.17
    return (RC[0] + d[0] * s, RC[1] + d[1] * s, z)

def cones_at(T):
    """Default cone placement by time (shots can override)."""
    if T < SH["apart"]: return [(x, y, 0, 0, 0) for x, y in CN]
    if T < SH["away"]: return [(x, y, 0, 0, 0) for x, y in CW]
    return [(0, 0, -100, 0, 0)] * 10

# ---------------------------------------------------------------- shots (t = time in shot, d = shot length, T = absolute)
def cam_behind(pos, face, back, side, z, ahead, lz, lens):
    f = (math.cos(face), math.sin(face)); r = (math.sin(face), -math.cos(face))
    c = (pos[0] - f[0] * back + r[0] * side, pos[1] - f[1] * back + r[1] * side, z)
    return (c, (pos[0] + f[0] * ahead, pos[1] + f[1] * ahead, lz), lens)

def S_q(t, d, T):
    A = {}
    squad = ["maguire", "deligt", "dalot", "dorgu", "bruno", "casemiro", "mainoo", "amad", "mbeumo", "zirkzee"]
    for i, pid in enumerate(squad):
        x = 26.1 + (i % 5) * 2.6 + (i // 5) * 1.1; y = -10.6 - (i // 5) * 2.0 + 2.5 * (t + 0.3) - 0.4 * (i % 3)
        A[pid] = ST((x, y), math.pi / 2, pose("jog", t, ph=i * 0.9))
    return dict(A=A, cam=(V3((16.0, -1.4, 0.62), (16.9, -1.15, 0.62), t / d), (40, -3.5, 0.9), 20))

def S_seen(t, d, T):
    A = {"coach": ST(CH, CHF, pose("stand", t, hz=0.12 * math.sin(t * 0.7)))}
    c, l, lens = cam_behind(CH, CHF, lerp(3.4, 2.9, ease(t / d)), 0.1, 1.95, 12, 0.5, 30)
    return dict(A=A, cam=(c, l, lens))

def S_drill(t, d, T):
    c = CN[0]
    return dict(A={}, cam=(V3((18.55, 1.25, 0.48), (18.85, 1.5, 0.46), t / d), (c[0], c[1], 0.36), 36))

def S_ten(t, d, T):
    return dict(A={}, cam=(V3((15.6, -6.2, 1.0), (17.4, -5.6, 1.0), ease(t / d)), (34, 0.5, 0.25), 24))

def S_press(t, d, T):
    # slow push in on the cone (was a locked-off shot: 1.5 s of nothing moving read as a freeze)
    c = CN[3]; u = ease(t / d)
    return dict(A={}, cam=(V3((c[0] - 2.6, c[1] - 1.75, 0.5), (c[0] - 1.55, c[1] - 0.9, 0.42), u), (c[0], c[1], 0.38), 40))

def S_mark(t, d, T):
    # slow orbit round the cone, about 30 degrees
    c = CN[5]; a = math.atan2(1.25, 1.8) + math.radians(-15 + 30 * ease(t / d)); r = 2.2
    return dict(A={}, cam=((c[0] + r * math.cos(a), c[1] + r * math.sin(a), 0.62), (c[0], c[1], 0.36), 38))

def S_run(t, d, T):
    c = CN[6]
    gust = math.exp(-((t - 0.55) / 0.45) ** 2) * (0.55 + 0.15 * math.sin(t * 17))
    return dict(A={}, cam=(V3((33.3, -0.2, 0.8), (33.9, 0.4, 0.72), ease(t / d)), (35.1, 1.7, 0.2), 30), bibflap={1: gust})

LINEUP = ["bruno", "maguire", "deligt", "dalot", "dorgu", "gk", "casemiro", "mainoo", "amad", "mbeumo", "zirkzee"]
def S_job(t, d, T):
    A = {}
    for i, pid in enumerate(LINEUP):
        side = 1 if i % 2 == 0 else -1; r = i // 2
        A[pid] = ST((1.8 - r * 2.3, -16.0 + side * (1.3 + r * 0.55)), 0.0, pose("stand", t + i))
    A["coach"] = ST((5.0, -17.2), math.pi, pose("stand", t, hz=0.1))
    cam = (V3((11.2, -16.3, 2.3), (10.2, -16.3, 2.2), t / d), (-2.0, -16.2, 0.7), 24)
    return dict(A=A, ball=(3.4, -16.4, 0.17), cam=cam)

def S_scoreit(t, d, T):
    return dict(A={}, cam=(V3((40.4, -1.0, 0.55), (42.2, -0.8, 0.55), ease(t / d)), (52.5, 0, 1.0), 26))

def bystanders(t, which=("deligt", "bruno", "gk")):
    spots = {"deligt": (19.2, 4.8), "bruno": (14.4, 3.6), "gk": KEEP, "casemiro": (13.6, -3.5), "dorgu": (17.0, -4.6)}
    return {p: look(p, spots[p], CN[0], t) for p in which}

def S_first(t, d, T):
    tk = 0.45; ta = 1.05
    A = bystanders(t)
    A["maguire"] = ST(MAG, face_to(MAG, CN[0]), pose("stand", t, kick=tk))
    if t < tk: b = (*B_START, 0.17)
    elif t < ta: b = roll(B_START, CC1, t - tk, ta - tk, decel=False)
    else: b = roll(CC1, B0, t - ta, 0.55)
    cam = (V3((13.8, -2.7, 2.1), (14.1, -2.45, 2.05), t / d), (19.4, 1.4, 0.35), 28)
    return dict(A=A, ball=b, cam=cam)

def S_writes(t, d, T):
    A = {"coach": ST(CH, CHF, pose2("write", t))}
    a = CHF + 0.6; c = (CH[0] + 3.0 * math.cos(a), CH[1] + 3.0 * math.sin(a), 2.0)
    c2 = (CH[0] + 2.6 * math.cos(a), CH[1] + 2.6 * math.sin(a), 1.95)
    return dict(A=A, cam=(V3(c, c2, t / d), (CH[0], CH[1], 1.15), 30))

D0 = (23.0, 0.2)
def cb_pos(t):
    """Maguire and De Ligt run at the same ball and bump."""
    dm = unit((B0[0] - MAG[0], B0[1] - MAG[1])); dd = unit((B0[0] - D0[0], B0[1] - D0[1]))
    em = add(B0, dm, -0.43); ed = add(B0, dd, -0.43)
    t0, t1 = 0.15, 1.1
    u = clamp((t - t0) / (t1 - t0))
    pm = (lerp(MAG[0], em[0], u), lerp(MAG[1], em[1], u)); pd = (lerp(D0[0], ed[0], u), lerp(D0[1], ed[1], u))
    if t > t1:
        k = 0.4 * (1 - math.exp(-(t - t1) * 8)); pm = add(pm, dm, -k); pd = add(pd, dd, -k)
    return pm, pd, dm, dd, t1

def S_twocb(t, d, T):
    pm, pd, dm, dd, t1 = cb_pos(t)
    A = {"maguire": ST(pm, math.atan2(dm[1], dm[0]), pose("run", t) if t < t1 else pose2("hit", t - t1)),
         "deligt": ST(pd, math.atan2(dd[1], dd[0]), pose("run", t, ph=1.3) if t < t1 else pose2("hit", t - t1)),
         "bruno": look("bruno", (14.4, 3.6), B0, t), "gk": look("gk", KEEP, B0, t)}
    cam = (V3((19.6, -5.4, 1.5), (19.8, -5.0, 1.5), t / d), (20.0, 1.1, 0.75), 30)
    return dict(A=A, ball=(*B0, 0.17), cam=cam)

def S_wins(t, d, T):
    pm, pd, dm, dd, t1 = cb_pos(9.0)
    A = {"maguire": look("maguire", pm, CC2, t), "deligt": look("deligt", pd, CC2, t + 1)}
    b = roll(B0, CC2, t - 0.15, 0.95)
    return dict(A=A, ball=b, cam=((21.25, 3.35, 1.25), (19.95, 1.95, 0.2), 30))

DOR_C = CN[4]; DOR_R = 1.0; DOR_W = 2 * math.pi / 1.05
def dorgu_at(T):
    th = -math.pi / 2 + DOR_W * (T - SH["beats"])
    p = (DOR_C[0] + DOR_R * math.cos(th), DOR_C[1] + DOR_R * math.sin(th))
    b = (DOR_C[0] + DOR_R * math.cos(th + 0.55), DOR_C[1] + DOR_R * math.sin(th + 0.55), 0.17)
    return p, th + math.pi / 2, b

def S_beats(t, d, T):
    p, f, b = dorgu_at(T)
    return dict(A={"dorgu": ST(p, f, pose("run", t))}, ball=b, cam=((27.4, -1.2, 1.65), (DOR_C[0], DOR_C[1], 0.6), 28))

def S_again(t, d, T):
    p, f, b = dorgu_at(T)
    return dict(A={"dorgu": ST(p, f, pose("run", t))}, ball=b, cam=((33.7, 0.4, 1.25), (DOR_C[0], DOR_C[1], 0.6), 30))

def S_why(t, d, T):
    p, f, b = dorgu_at(SH["why"])
    # he pulls up: ball rolls 0.5 m on and stops, he looks around
    fb = unit((b[0] - p[0], b[1] - p[1])); bb = roll(b, add(b, fb, 0.5), t, 0.5)
    P = pose("stand", t, hz=0.95 * math.sin(t * 1.9)); P.update(aLy=0.45, aRy=-0.45)
    return dict(A={"dorgu": ST(p, f, P)}, ball=bb, cam=(V3((24.6, -3.6, 1.4), (25.0, -3.4, 1.4), t / d), (31.0, 2.6, 1.0), 24))

BR = (36.95, -3.15)
def S_bruno(t, d, T):
    f = face_to(BR, CN[7])
    P = pose("point", t, arm="R", up=1.55, ph=0) if t < 1.25 else pose2("armsout", t)
    c = CN[7]; u = unit((c[0] - BR[0], c[1] - BR[1]))
    cam = (V3((c[0] + u[0] * 1.9 + 0.3, c[1] + u[1] * 1.9 - 0.2, 0.62), (c[0] + u[0] * 1.6 + 0.3, c[1] + u[1] * 1.6 - 0.2, 0.62), t / d), (BR[0], BR[1], 1.25), 28)
    return dict(A={"bruno": ST(BR, f, P)}, cam=cam)

def S_react(t, d, T):
    f = face_to(BR, CN[7])
    P = pose2("armsout", t + 2) if (t % 1.6) < 0.9 else pose("point", t, arm="R", up=1.5)
    c = CN[7]
    return dict(A={"bruno": ST(BR, f, P)}, cam=((c[0] + 1.75, c[1] + 0.85, 0.5), (c[0] - 0.3, c[1] - 0.15, 0.75), 32))

Z_END = (10.95, 1.45)
def S_zirk(t, d, T):
    z0 = (17.6, 1.7); u = clamp(t / 1.7)
    p = (lerp(z0[0], Z_END[0], u), lerp(z0[1], Z_END[1], u))
    P = pose("jog", t) if u < 1 else pose("stand", t)
    A = {"zirkzee": ST(p, math.pi if u < 1 else face_to(Z_END, (20, 1)), P), "gk": ST(KEEP, 0.0, pose("gk_ready", t))}
    return dict(A=A, cam=((12.6, -5.6, 1.6), (p[0], p[1], 1.2), 28))

def S_asked(t, d, T):
    A = {"zirkzee": ST(Z_END, face_to(Z_END, (20, 1)), pose("stand", t)),
         "gk": ST(KEEP, face_to(KEEP, Z_END) if t > 0.35 else 0.0, pose("shrug", t) if t > 0.45 else pose("gk_ready", t))}
    return dict(A=A, cam=(V3((14.6, 0.35, 1.5), (14.2, 0.4, 1.5), t / d), (10.6, 0.5, 1.25), 30))

def S_apart(t, d, T):
    u = clamp(t / 2.3)
    c3 = (CN[3][0], lerp(CN[3][1], CW[3][1], u))
    face = -math.pi / 2; cp = (c3[0], c3[1] + 0.45)
    cones = [(x, y, 0, 0, 0) for x, y in CW[:3]] + [(c3[0], c3[1], 0.82, 0, 0)] + [(x, y, 0, 0, 0) for x, y in CN[4:]]
    A = {"coach": ST(cp, face, pose2("carry", t, walking=u < 1, rate=0.9)),
         "casemiro": look("casemiro", (17.0, -3.0), cp, t), "mbeumo": look("mbeumo", (21.4, -0.2), cp, t + 1)}
    cam = (V3((31.8, -10.6, 1.8), (31.4, -10.1, 1.75), t / d), (27.6, -3.6, 0.8), 26)
    return dict(A=A, cam=cam, cones=cones)

PASSER = (21.4, -0.2); PDIR = unit((0.64, -0.77))
def S_perfect(t, d, T):
    tk = 0.3
    A = {"mbeumo": ST(PASSER, math.atan2(PDIR[1], PDIR[0]), pose("stand", t, kick=tk)), "casemiro": look("casemiro", (17.0, -3.0), (27, -6), t),
         "coach": look("coach", (27.8, -6.6), (24, -3), t)}
    b0 = add(PASSER, PDIR, 0.45)
    b = (*b0, 0.17) if t < tk else roll(b0, add(b0, PDIR, 13.0), t - tk, 1.45, decel=False)
    return dict(A=A, ball=b, cam=((20.0, 1.7, 1.8), (27.5, -6.3, 0.3), 28))

def S_tonobody(t, d, T):
    b = roll((40.3, -29.2), (43.4, -37.6), t, 1.9)
    return dict(A={}, ball=b, cam=((49.5, -28.0, 0.9), (b[0], b[1], 0.3), 22))

def S_clear_hit(t, d, T):
    R = S_clear(T - SH["clear"], 9.0, T); c = CW[0]
    pp = (_k[1], -_k[0])
    R["cam"] = ((c[0] + 2.8 * pp[0] - 0.9 * _k[0], c[1] + 2.8 * pp[1] - 0.9 * _k[1], 0.5), (c[0] - 0.7 * _k[0], c[1] - 0.7 * _k[1], 0.35), 24); return R

def S_clear(t, d, T):
    tp, ta, tk, th = 0.25, 1.0, 1.05, 1.45
    A = {"casemiro": ST(CASE, face_to(CASE, KOUT), pose("stand", t, kick=tp)),
         "gk": ST(KOUT, face_to(KOUT, CW[0]), pose("stand", t, kick=tk)),
         "zirkzee": look("zirkzee", (10.2, 4.4), KOUT, t)}
    bp0 = add(CASE, unit((KOUT[0] - CASE[0], KOUT[1] - CASE[1])), 0.45)
    bk = add(KOUT, _k, 0.42)
    if t < tp: b = (*bp0, 0.17)
    elif t < ta: b = roll(bp0, bk, t - tp, ta - tp)
    elif t < tk: b = (*bk, 0.17)
    elif t < th:
        u = (t - tk) / (th - tk); b = (lerp(bk[0], RC[0], u), lerp(bk[1], RC[1], u), 0.17 + 0.23 * u + 0.35 * math.sin(math.pi * u))
    else: b = ball_final(T)
    cones = None
    if t > th:   # the cone takes it, rocks a fraction, settles
        w = 0.09 * math.exp(-(t - th) * 6) * math.sin((t - th) * 30)
        cones = cones_at(T); x, y, z, _, _ = cones[0]; cones[0] = (x, y, z, -_k[1] * w, _k[0] * w)
    return dict(A=A, ball=b, cam=(V3((16.0, -12.5, 2.2), (16.0, -12.1, 2.15), t / d), (15.6, 0.5, 0.7), 20), cones=cones)

def frozen(t, bp):
    spots = {"gk": KOUT, "zirkzee": (10.2, 4.4), "casemiro": CASE, "maguire": (18.2, -2.6), "deligt": (20.8, 1.2),
             "bruno": (22.4, -1.8), "dorgu": (17.0, 7.6), "coach": CH, "mbeumo": (23.6, 3.0)}
    return {p: ST(q, face_to(q, bp), pose("stand", t * 0.2)) for p, q in spots.items()}

def S_rolls(t, d, T):
    b = ball_final(T); dv = unit((B_END[0] - RC[0], B_END[1] - RC[1]))
    c = (b[0] - dv[0] * 1.7 + 0.15, b[1] - dv[1] * 1.7 - 0.25, 0.42)
    return dict(A=frozen(t, b), ball=b, cam=(c, (9.0, 1.2, 0.7), 28))

def S_watch(t, d, T):
    b = ball_final(T)
    return dict(A=frozen(t, b), ball=b, cam=(V3((21.0, -9.8, 2.6), (20.6, -9.4, 2.55), t / d), (14.0, 1.6, 0.6), 22))

def S_gets(t, d, T):
    b = ball_final(T)
    return dict(A=frozen(t, b), ball=b, cam=((12.6, 2.0, 0.4), (8.4, 1.25, 0.62), 30))

CHD = face_to(CH, B_END)
def drop_clip(t, td=0.55):
    """The clipboard leaves his left hand at td and lands flat."""
    a = 0.1
    lx, ly, lz = -0.335, 0.07 * math.cos(a) + 0.6 * math.sin(a), 1.44 - 0.6 * math.cos(a) + 0.07 * math.sin(a)
    w = body_to_world(CH, CHD, lx, ly)
    u = clamp((t - td) / 0.42)
    z = lerp(lz, 0.02, u * u); rx = lerp(a, math.pi / 2 - 0.04, u * u)
    return (w[0] + 0.12 * u * math.cos(CHD), w[1] + 0.12 * u * math.sin(CHD), z, rx, 0.0, CHD - math.pi / 2)

def S_score(t, d, T):
    td = 0.55
    P = pose("stand", t * 0.3, hz=0.0); P.update(aLx=0.1, aLy=0.12, hx=0.05)
    A = {"coach": ST(CH, CHD, P)}
    a = CHD - 0.32; c = (CH[0] + 3.1 * math.cos(a), CH[1] + 3.1 * math.sin(a), 1.45)
    return dict(A=A, cam=(V3(c, (c[0] - 0.4 * math.cos(a), c[1] - 0.4 * math.sin(a), 1.42), t / d), (CH[0], CH[1], 1.05), 30),
                clip="hand" if t < td else "hidden", clipfree=drop_clip(t, td) if t >= td else None, ball=(*B_END, 0.17))

def S_away(t, d, T):
    f = 2.62; p0 = (24.5, -2.6); p = add(p0, (math.cos(f), math.sin(f)), 1.3 * t)
    cones = []
    for k in range(10):
        w = body_to_world(p, f, 0.0, 0.46); cones.append((w[0], w[1], 0.52 + 0.085 * k, 0, 0))
    A = {"coach": ST(p, f, pose2("hug", t, walking=True, rate=0.85)),
         "bruno": look("bruno", (27.2, 1.4), p, t), "dorgu": look("dorgu", (30.6, 3.4), p, t + 1),
         "maguire": look("maguire", (21.0, 3.6), p, t + 2), "zirkzee": look("zirkzee", (29.0, -4.2), p, t + 3)}
    cam = ((21.6, -8.6, 1.25), (p[0] + 0.4, p[1], 1.15), 26)
    return dict(A=A, cam=cam, cones=cones, clip="hidden", clipfree=drop_clip(9))

def S_anyway(t, d, T):
    spot = (41.5, 0.0); br = (40.95, 0.32); tk = 0.55
    A = {"bruno": ST(br, face_to(br, (52.5, 1.5)), pose("stand", t, kick=tk)),
         "zirkzee": look("zirkzee", (47.6, 1.0), spot, t), "casemiro": look("casemiro", (44.2, -6.0), spot, t + 1),
         "maguire": look("maguire", (37.6, -4.4), spot, t + 2), "dorgu": look("dorgu", (45.4, 7.2), spot, t + 3)}
    b = (*spot, 0.17) if t < tk else roll(spot, (54.6, 5.9), t - tk, 1.75)
    return dict(A=A, ball=b, cam=(V3((36.6, -3.4, 1.6), (37.0, -3.2, 1.6), t / d), (48.0, 2.4, 0.6), 24))

# ---------------------------------------------------------------- the cut list
def shotlist():
    L = [("q", S_q), ("seen", S_seen), ("drill", S_drill), ("ten", S_ten), ("press", S_press), ("mark", S_mark), ("run", S_run),
         ("job", S_job), ("score_it", S_scoreit), ("first", S_first), ("writes", S_writes), ("twocb", S_twocb), ("wins", S_wins),
         ("beats", S_beats), ("again", S_again), ("why", S_why), ("bruno", S_bruno), ("react", S_react), ("zirk", S_zirk),
         ("asked", S_asked), ("apart", S_apart), ("perfect", S_perfect), ("perfect@To", S_tonobody), ("clear", S_clear), ("clear@1.3", S_clear_hit),
         ("rolls", S_rolls), ("watch", S_watch), ("gets", S_gets), ("score", S_score), ("away", S_away), ("anyway", S_anyway)]
    out = []
    for lid, fn in L:
        if "@" in lid:
            a, w = lid.split("@")
            try: start = TL[a]["s"] - 0.12 + float(w)
            except ValueError: start = next(x["s"] for x in TL[a]["words"] if x["w"].startswith(w)) - 0.1
        else:
            start = max(0.0, TL[lid]["s"] - 0.12) if lid != "q" else 0.0
        out.append([lid, start, fn])
    end3d = TL["coventry"]["s"] - 0.12
    for i, s in enumerate(out):
        s.append(out[i + 1][1] if i + 1 < len(out) else end3d)
    return out, end3d

SH = {}; TR = 0.0; TT_ROLL = 5.4

# Casemiro is in the background of these shots, lying down (only where he is not already in the shot)
EGG = {"seen": (10, 2.4), "ten": (10, -1.8), "first": (9, 2.0), "twocb": (9, -1.8), "wins": (8, 1.6), "why": (10, -2.2),
       "bruno": (9, 2.0), "zirk": (9, -2.0), "asked": (8, 1.8), "watch": (10, 2.2), "score": (9, -2.0), "away": (10, 2.2), "anyway": (9, -2.2)}
def egg_spot(cam, lid):
    """A spot `dist` m out along the camera's line and `lat` m to the side, kept on the pitch; he lies across the view."""
    (px, py, _), (lx, ly, _), lens = cam
    dist, lat = EGG[lid]; dx, dy = lx - px, ly - py; n = math.hypot(dx, dy) or 1; dx, dy = dx / n, dy / n
    lat = lat * lens / 30.0 * 0.6
    for k in range(20):
        x, y = px + dx * dist - dy * lat, py + dy * dist + dx * lat
        if abs(x) < 55 and abs(y) < 35: break
        dist *= 0.85; lat *= 0.85
    return (x, y, math.atan2(dx, -dy))

EGG_AT = {}
def egg_place(sh, c0):
    """Pick his spot once per shot, clear of everyone in it (Harry, 4 Dec: at 25 s his head sat inside De Ligt's).
    A spot is good when, all through the shot, he is >= 2 m from every player, the ball and the camera's line to them
    is >= 9 degrees away from his. Tries both sides and a few distances; none good = no Casemiro in that shot."""
    lid, t0, fn, t1 = sh
    (px, py, _), (lx, ly, _), lens = c0
    samples = [fn(t, t1 - t0, t0 + t) for t in [ (t1 - t0) * k / 6 for k in range(7) ]]
    dist0, lat0 = EGG[lid]
    for dist, lat in [(dist0, lat0), (dist0, -lat0), (dist0 + 2, lat0 * 1.4), (dist0 + 2, -lat0 * 1.4), (dist0 - 2, lat0 * 1.3), (dist0 - 2, -lat0 * 1.3)]:
        EGG[lid] = (dist, lat); x, y, face = egg_spot(c0, lid); EGG[lid] = (dist0, lat0)
        be = math.atan2(y - py, x - px); ok = True
        for R in samples:
            pts = [a["pos"] for k, a in R["A"].items() if k != "casemiro"] + ([R["ball"][:2]] if R.get("ball") else [])
            for q in pts:
                bq = math.atan2(q[1] - py, q[0] - px); dang = abs((bq - be + math.pi) % (2 * math.pi) - math.pi)
                if math.hypot(q[0] - x, q[1] - y) < 2.0 or math.degrees(dang) < 9: ok = False; break
            if not ok: break
        if ok: print("EGG", lid, "dist", dist, "lat", lat); return (x, y, face)
    print("EGG", lid, "no clear spot: left out"); return None

def main():
    global TR, TT_ROLL
    actors, ball, cam, cones, bibs = scene.build_all()
    # a loose clipboard for the drop (same build as the one in his hand)
    cf = bpy.data.objects.new("clipfree", None); bpy.context.collection.objects.link(cf); cf.rotation_mode = 'XYZ'
    scene.box("clipfree_b", (0, 0, 0), (0.24, 0.02, 0.32), scene.mat("clipboard", (0.45, 0.28, 0.12)), parent=cf)
    scene.box("clipfree_p", (0, 0.012, -0.02), (0.2, 0.006, 0.25), scene.mat("paper", (0.97, 0.97, 0.95)), parent=cf)
    scene.box("clipfree_m", (0, 0.014, 0.13), (0.09, 0.012, 0.04), scene.mat("clipmetal", (0.75, 0.75, 0.78)), parent=cf)
    for i, (b, h) in enumerate(bibs):
        (x, y), r = BIBS[i]; b.location = (x, y, 0); b.rotation_euler = (0, 0, r)
    sc = bpy.context.scene
    shots, end3d = shotlist()
    for s in shots: SH.setdefault(s[0], s[1])
    TR = SH["clear"] + 1.45
    # the ball must cross the line during "Nobody gets there": solve the roll length so it crosses 0.45 s into the line
    L = math.hypot(B_END[0] - RC[0], B_END[1] - RC[1]); Lx = (RC[0] - (GOAL_X - 0.17)) / (RC[0] - B_END[0]) * L
    t_cross = TL["gets"]["s"] + 0.45 - TR
    TT_ROLL = t_cross / (Lx / L) ** (1 / 0.8)
    nF = int(round(end3d * FPS))
    sc.frame_start = 0; sc.frame_end = nF - 1; sc.render.fps = FPS
    keys = {}
    def put(o, path, idx, f, v): keys.setdefault((o.name, path, idx), [None] * nF)[f] = v
    brot = [0.0, 0.0]; prev = None; goal_frame = None
    meta = {"shots": [dict(id=s[0], s=s[1], e=s[3]) for s in shots], "nframes": nF, "end3d": end3d}
    for f in range(nF):
        T = f / FPS
        sh = next((s for s in shots if s[1] <= T < s[3]), shots[-1])
        lid, t0, fn, t1 = sh
        R = fn(T - t0, t1 - t0, T)
        A = R["A"]; b = R.get("ball"); c = R["cam"]
        # every shot drifts in a little (6% of the way to what it looks at): no locked-off camera reads as a freeze
        u = ease((T - t0) / max(t1 - t0, 0.01)) * 0.06
        c = (V3(c[0], c[1], u), c[1], c[2])
        lie = None
        if "casemiro" not in A and lid in EGG:   # comment bait: Casemiro lying on the grass, hands behind his head, all session
            if lid not in EGG_AT: EGG_AT[lid] = egg_place(sh, c)   # one spot per shot: he never slides with the camera
            lie = EGG_AT[lid]
        if lie:
            A = dict(A)
            A["casemiro"] = ST(lie[:2], lie[2], dict(pose("stand", 0), aLx=2.8, aLy=0.5, aRx=2.8, aRy=-0.5, lL=0.0, lR=0.12, lift=0.17))
        for pid, a in actors.items():
            st = A.get(pid); r = a["root"]
            if st is None:
                for i in range(3): put(r, "location", i, f, (0, 0, -100)[i])
                continue
            P = st["pose"]
            put(r, "location", 0, f, st["pos"][0]); put(r, "location", 1, f, st["pos"][1])
            put(r, "location", 2, f, P["bob"] + P.get("lift", 0.0))
            put(r, "rotation_euler", 0, f, 0.0); put(r, "rotation_euler", 1, f, (math.pi / 2 if (pid == "casemiro" and lie) else 0.0))
            put(r, "rotation_euler", 2, f, st["face"] - math.pi / 2)
            put(a["body"], "rotation_euler", 0, f, -P["tilt"])
            put(a["legL"], "rotation_euler", 0, f, P["lL"]); put(a["legR"], "rotation_euler", 0, f, P["lR"])
            put(a["armL"], "rotation_euler", 0, f, P["aLx"]); put(a["armL"], "rotation_euler", 1, f, P["aLy"])
            put(a["armR"], "rotation_euler", 0, f, P["aRx"]); put(a["armR"], "rotation_euler", 1, f, P["aRy"])
            put(a["head"], "rotation_euler", 2, f, P["hz"]); put(a["head"], "rotation_euler", 0, f, P["hx"])
        clip = R.get("clip", "hand" if T < SH["score"] else "hidden")
        put(actors["coach"]["clip"], "location", 2, f, 0.0 if clip == "hand" else -100.0)
        cfp = R.get("clipfree")
        if cfp is None and T >= SH["score"] + 1.0: cfp = drop_clip(9)
        if cfp is None: cfp = (0, 0, -100, 0, 0, 0)
        for i in range(3): put(cf, "location", i, f, cfp[i]); put(cf, "rotation_euler", i, f, cfp[3 + i])
        cs = R.get("cones") or cones_at(T)
        for i, o in enumerate(cones):
            x, y, z, rx, ry = cs[i]
            put(o, "location", 0, f, x); put(o, "location", 1, f, y); put(o, "location", 2, f, z)
            put(o, "rotation_euler", 0, f, rx); put(o, "rotation_euler", 1, f, ry)
        fl = R.get("bibflap", {})
        for i, (bo, h) in enumerate(bibs): put(h, "rotation_euler", 0, f, -fl.get(i, 0.0))
        if b is None:
            bp = (0, 0, -100); prev = None
        else:
            bp = b
            if prev is not None and abs(bp[0] - prev[0]) + abs(bp[1] - prev[1]) < 3:
                brot[0] -= (bp[1] - prev[1]) / 0.17; brot[1] += (bp[0] - prev[0]) / 0.17
            prev = bp
            if goal_frame is None and lid == "gets" and bp[0] < GOAL_X - 0.17: goal_frame = f
        for i in range(3): put(ball, "location", i, f, bp[i])
        put(ball, "rotation_euler", 0, f, brot[0]); put(ball, "rotation_euler", 1, f, brot[1])
        cpos, clook, lens = c
        q = (Vector(clook) - Vector(cpos)).to_track_quat('-Z', 'Y')
        for i in range(3): put(cam, "location", i, f, cpos[i])
        for i in range(4): put(cam, "rotation_quaternion", i, f, q[i])
        put(cam.data, "lens", -1, f, lens)
    meta["goal_frame"] = goal_frame
    objs = {o.name: o for o in bpy.data.objects}
    for (name, path, idx), vals in keys.items():
        ob = objs.get(name) or bpy.data.cameras.get(name)
        if ob is None: continue
        if ob.animation_data is None: ob.animation_data_create()
        if ob.animation_data.action is None: ob.animation_data.action = bpy.data.actions.new(name + "_act")
        fc = ob.animation_data.action.fcurves.new(path, index=max(idx, 0))
        fc.keyframe_points.add(nF)
        co = []; last = 0.0
        for f, v in enumerate(vals):
            if v is None: v = last
            last = v; co += [float(f), float(v)]
        fc.keyframe_points.foreach_set("co", co)
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
        fc.update()
    r = sc.render
    r.resolution_x = 1080; r.resolution_y = 1920; r.resolution_percentage = 50
    r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 92
    sc.eevee.taa_render_samples = 3; sc.eevee.use_gtao = True; sc.eevee.gtao_distance = 0.6; sc.eevee.use_soft_shadows = True
    sun = bpy.data.lights["sun"]; sun.use_contact_shadow = True; sun.contact_shadow_distance = 0.3
    r.use_persistent_data = True
    json.dump(meta, open(os.path.splitext(OUT)[0] + "_meta.json", "w"), indent=1)
    bpy.ops.wm.save_as_mainfile(filepath=OUT)
    print("SAVED", OUT, nF, "frames, goal frame", goal_frame)

main()
