# The director: every shot of the troll video, as functions of time. Baked to keyframes, one per frame.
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

# ---------------------------------------------------------------- shots
XI = ["gk", "dalot", "deligt", "maguire", "dorgu", "bruno", "casemiro", "mainoo", "amad", "mbeumo", "zirkzee"]
FORM = {"gk": (-50, 0), "dalot": (-37, -20), "maguire": (-41, -7), "deligt": (-41, 7), "dorgu": (-37, 20),
        "casemiro": (-28, 0), "mainoo": (-24, -10), "bruno": (-20, 9), "mbeumo": (-8, -19), "amad": (-8, 19), "zirkzee": (-6, 0)}

def face_to(a, b): return math.atan2(b[1] - a[1], b[0] - a[0])
def head_to(pos, facing, tgt):
    d = math.atan2(tgt[1] - pos[1], tgt[0] - pos[0]) - facing
    d = (d + math.pi) % (2 * math.pi) - math.pi
    return clamp(d, -1.3, 1.3)

def S_walkout(t, dur, cam_kind):
    A = {}
    # United line out of the home tunnel at x=-6 (players walk -y); the AWAY line beside them is empty
    order = ["ref1", "bruno", "gk", "zirkzee", "maguire", "deligt", "casemiro", "dorgu", "mainoo", "dalot", "amad", "mbeumo"]
    for i, pid in enumerate(order):
        x = -6.0 if pid == "ref1" else -7.3
        if pid == "ref1": y0 = 39.2
        else: y0 = 39.6 + (i - 1) * 1.25
        y = y0 - 1.15 * (t + 3.2)
        A[pid] = dict(pos=(x, y), face=-math.pi / 2, pose=pose("walk", t, ph=i * 0.7))
    A["ref2"] = dict(pos=(-4.7, 39.4 - 1.15 * (t + 3.2)), face=-math.pi / 2, pose=pose("walk", t, ph=2.0))
    A["ref3"] = dict(pos=(-3.6, 40.4 - 1.15 * (t + 3.2)), face=-math.pi / 2, pose=pose("walk", t, ph=3.0))
    ref = A["ref1"]["pos"]
    ball = (ref[0] + 0.32, ref[1] + 0.15, 1.05)  # under the referee's arm
    A["ref1"]["pose"]["aRx"] = 0.35; A["ref1"]["pose"]["aRy"] = -0.35
    if cam_kind == 0:
        cam = ((-6.6, 30.0 - 0.45 * t, 1.5), (-6.6, 37.0, 1.45), 22)
    else:
        cam = ((-2.0 + 0.3 * t, 31.0, 1.3), (-7.5, 35.0, 1.3), 24)
    return A, ball, cam

def S_static_cam(c0, c1, l0, l1, lens):
    def f(t, dur):
        u = t / max(dur, 0.01)
        return {}, None, (V3(c0, c1, u), V3(l0, l1, u), lens)
    return f

def S_eleven(t, dur):
    A = {}
    order = ["bruno", "maguire", "deligt", "dalot", "dorgu", "gk", "casemiro", "mainoo", "amad", "mbeumo", "zirkzee"]
    for i, pid in enumerate(order):
        side = 1 if i % 2 == 0 else -1; r = i // 2
        x = -24.5 - r * 2.3; y = side * (1.3 + r * 0.55)
        A[pid] = dict(pos=(x, y), face=0.0, pose=pose("stand", t + i))
    u = t / dur
    cam = (V3((-17.5, -0.6, 2.7), (-19.0, -0.4, 2.5), u), (-33, 0, 0.4), 17)
    return A, None, cam

def S_scoreboard(after):
    def f(t, dur):
        u = t / dur
        c = V3((-45.3, 10.5, 11.0), (-46.3, 11.0, 11.6), u)
        return {}, None, (c, (-57.5, 17.0, 16.0), 19)
    return f

def S_maguire_wait(t, dur):
    p = (-38, -6)
    A = {"maguire": dict(pos=p, face=0.05, pose=pose("stand", t, hz=0.25 * math.sin(t * 0.8))),
         "deligt": dict(pos=(-38, 8), face=0.0, pose=pose("stand", t + 1)),
         "casemiro": dict(pos=(-24, 2), face=0.0, pose=pose("stand", t + 2)),
         "mainoo": dict(pos=(-20, -9), face=0.0, pose=pose("stand", t + 3))}
    ball = (-36.6, -5.3, 0.17)
    cam = (V3((-41.6, -7.1, 2.0), (-41.2, -6.9, 2.0), t / dur), (-22, -4.5, 1.3), 30)
    return A, ball, cam

def S_bruno_alone(t, dur):
    p = (-10, 4)
    A = {"bruno": dict(pos=p, face=0.0, pose=pose("stand", t, hz=-0.35 + 0.25 * t))}
    a = lerp(-0.35, 0.05, t / dur)
    cam = ((p[0] - 3.4 * math.cos(a), p[1] - 3.4 * math.sin(a), 2.0), (p[0] + 30, p[1] + 2, 0.8), 30)
    return A, None, cam

def roll(p0, p1, t, T, decel=True):
    u = clamp(t / T)
    u = 1 - (1 - u) ** 2 if decel else u
    return (lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), 0.17)

def S_playout(t, dur):
    gk = (-50.3, -1.5); A = {"gk": dict(pos=gk, face=face_to(gk, (-44, -9)), pose=pose("stand", t, kick=0.9)),
                             "maguire": dict(pos=(-43.5, -10.5), face=face_to((-43.5, -10.5), gk), pose=pose("stand", t))}
    if t < 0.9: ball = (gk[0] + 0.45, gk[1] - 0.35, 0.17)
    else: ball = roll((gk[0] + 0.45, gk[1] - 0.35), (-44.1, -9.9), t - 0.9, 2.0)
    cam = (V3((-45.0, -5.2, 0.9), (-45.4, -5.0, 0.95), t / dur), V3((-50.0, -1.5, 1.0), (-47.5, -6, 0.8), ease(t / dur)), 28)
    return A, ball, cam

def S_cb_pass(t, dur):
    mg = (-44, -9.5); dl = (-44.5, 8.5)
    A = {"maguire": dict(pos=mg, face=face_to(mg, dl), pose=pose("stand", t, kick=0.5)),
         "deligt": dict(pos=dl, face=face_to(dl, mg), pose=pose("stand", t)),
         "gk": dict(pos=(-50.3, -0.5), face=0.0, pose=pose("gk_ready", t))}
    if t < 0.5: ball = (mg[0] + 0.1, mg[1] + 0.45, 0.17)
    else: ball = roll((mg[0] + 0.1, mg[1] + 0.45), (dl[0], dl[1] - 0.5), t - 0.5, 2.3)
    cam = (V3((-46.2, -12.8, 2.0), (-45.8, -12.2, 2.0), t / dur), V3((-43.5, -4, 1.0), (-44, 4, 1.0), ease((t - 0.4) / 1.8)), 26)
    return A, ball, cam

def S_touch(t, dur):
    gk = (-50.2, 0.8)
    A = {"gk": dict(pos=gk, face=face_to(gk, (-44, 7)), pose=pose("stand", t, kick=1.15, hz=0.0))}
    if t < 0.6: ball = roll((-46.5, 5.5), (gk[0] + 0.5, gk[1] + 0.5), t + 0.9, 1.5)
    elif t < 1.15: ball = (gk[0] + 0.5, gk[1] + 0.5, 0.17)
    else: ball = roll((gk[0] + 0.5, gk[1] + 0.5), (gk[0] + 0.9, gk[1] - 1.3), t - 1.15, 0.8)
    cam = (V3((-46.0, -1.9, 1.25), (-46.4, -1.6, 1.2), t / dur), (-50.2, 0.6, 1.0), 34)
    return A, ball, cam

def S_pointing(t, dur):
    A = {"maguire": dict(pos=(-44.2, -1.7), face=-1.75, pose=pose("point", t, arm="R", up=1.6, ph=0)),
         "deligt": dict(pos=(-43.4, 1.8), face=1.6, pose=pose("point", t, arm="L", up=1.65, ph=1.3)),
         "dalot": dict(pos=(-42.0, 0.1), face=2.2, pose=pose("point", t, arm="L", up=1.9, ph=2.1)),
         "gk": dict(pos=(-49.8, 0.3), face=0.0, pose=pose("shrug", t)),
         }
    ball = (-49.1, 0.9, 0.17)
    u = t / dur
    cam = (V3((-35.2, -1.2, 1.9), (-36.6, -0.9, 1.8), u), (-43.6, 0.0, 1.25), 19)
    return A, ball, cam

def S_dorgu_run(t, dur):
    x = -32 + 7.2 * t; p = (x, 21.5)
    A = {"dorgu": dict(pos=p, face=0.0, pose=pose("run", t))}
    cam = ((x - 4.2, 20.6, 1.9), (x + 12, 22.5, 0.9), 30)
    return A, None, cam

def S_dorgu_far(t, dur):
    p = (10, 24)
    A = {"dorgu": dict(pos=p, face=0.15, pose=pose("stand", t, hz=0.7 * math.sin(t * 2.2)))}
    A["dorgu"]["pose"].update(dict(aLy=0.5, aRy=-0.5))
    cam = ((3.5, 22.5, 2.4), (30, 27, 1.2), 30)
    return A, None, cam

def S_zirk_back(t, dur):
    x = -30 - 6.0 * t; p = (x, 1.5)
    A = {"zirkzee": dict(pos=p, face=math.pi, pose=pose("jog", t))}
    cam = (V3((-46.5, -0.5, 2.0), (-46.0, -0.3, 2.0), t / dur), (x, 1.5, 1.5), 40)
    return A, None, cam

def S_zirk_asked(t, dur):
    z = (-49.0, 1.6); gk = (-51.0, -0.6)
    A = {"zirkzee": dict(pos=z, face=0.3, pose=pose("stand", t)),
         "gk": dict(pos=gk, face=face_to(gk, z), pose=pose("shrug", t) if t > 0.4 else pose("stand", t))}
    cam = (V3((-43.6, -0.6, 1.7), (-44.0, -0.5, 1.7), t / dur), (-50.0, 0.6, 1.4), 24)
    return A, None, cam

def S_backpass(t, dur):
    b0 = (-37.5, 2.2); gk = (-51.0, 0.0)
    A = {"bruno": dict(pos=(-37.0, 2.6), face=math.pi + 0.1, pose=pose("stand", t, kick=0.35)),
         "gk": dict(pos=gk, face=0.0, pose=pose("gk_ready", t)),
         "zirkzee": dict(pos=(-48.5, 3.4), face=-0.4, pose=pose("stand", t))}
    if t < 0.35: ball = (b0[0] - 0.3, b0[1], 0.17)
    else: ball = roll((b0[0] - 0.3, b0[1]), (gk[0] + 0.7, gk[1] + 0.1), t - 0.35, 2.4)
    bx = ball[0]
    cam = ((max(bx + 2.6, -47.6), ball[1] + 0.7, 0.75), (-51.0, 0.0, 1.1), 30)
    return A, ball, cam

def S_clear(t, dur):
    gk = (-50.6, 0.2); br = (-46.0, 0.6)
    tk = 1.0; th = 1.22
    A = {"gk": dict(pos=gk, face=0.05, pose=pose("stand", t, kick=tk)),
         "bruno": dict(pos=br, face=math.pi, pose=pose("hit", t - th) if t > th else pose("stand", t)),
         "zirkzee": dict(pos=(-48.0, 4.5), face=-1.6, pose=pose("stand", t, hz=-0.6))}
    p0 = (gk[0] + 0.45, gk[1], 0.17)
    if t < tk: ball = p0
    elif t < th:
        u = (t - tk) / (th - tk); ball = (lerp(p0[0], br[0] - 0.25, u), lerp(p0[1], br[1], u), lerp(0.17, 1.25, u) + 0.4 * math.sin(math.pi * u))
    else:
        u = t - th
        x = br[0] - 0.25 - 2.2 * u; y = br[1] + 0.9 * u
        z = 1.25 + 2.5 * u - 4.9 * u * u
        if z < 0.17:   # bounce
            u0 = 0.94; x = br[0] - 0.25 - 2.2 * u0 - 0.9 * (u - u0); y = br[1] + 0.9 * u0 + 0.3 * (u - u0)
            z = 0.17 + max(0.0, 2.0 * (u - u0) - 4.9 * (u - u0) ** 2)
        ball = (x, y, z)
    cam = (V3((-48.0, -8.6, 1.6), (-48.3, -8.3, 1.6), t / dur), (-48.3, 0.8, 1.05), 19)
    return A, ball, cam

def bounce_ball(t, p0, v, h0=0.9):
    # small decaying bounces
    x = p0[0] + v[0] * (1 - math.exp(-t * 1.2)) / 1.2; y = p0[1] + v[1] * (1 - math.exp(-t * 1.2)) / 1.2
    period = 0.55; n = int(t / period); u = (t - n * period) / period
    amp = h0 * (0.45 ** n)
    return (x, y, 0.17 + amp * 4 * u * (1 - u))

def S_loose(t, dur):
    gk = (-50.6, 0.2)
    A = {"gk": dict(pos=gk, face=face_to(gk, (-49.0, 2.0)), pose=pose("stand", t, hz=0.2))}
    ball = bounce_ball(t, (-49.6, 1.7), (0.25, 0.1), 0.6)
    cam = (V3((-46.4, -2.0, 1.45), (-46.7, -1.8, 1.45), t / dur), (-49.9, 1.0, 1.0), 24)
    return A, ball, cam

def S_nobody_attacking(t, dur):
    A = {"gk": dict(pos=(-50.6, 0.2), face=0.4, pose=pose("stand", t)),
         "bruno": dict(pos=(-46.5, 1.0), face=math.pi - 0.3, pose=pose("stand", t)),
         "zirkzee": dict(pos=(-48.2, 4.2), face=-1.9, pose=pose("stand", t)),
         "maguire": dict(pos=(-46.8, -3.8), face=2.4, pose=pose("stand", t)),
         "deligt": dict(pos=(-44.5, 6.0), face=-2.6, pose=pose("stand", t))}
    ball = (-49.2, 1.9, 0.17)
    cam = (V3((-34.0, -8.5, 2.6), (-35.2, -8.0, 2.5), t / dur), (-47.5, 1.5, 0.9), 30)
    return A, ball, cam

def S_panic(t, dur):
    A = {"maguire": dict(pos=(-47.8 - 0.4 * t, -1.6), face=2.7, pose=pose("panic", t, ph=0)),
         "deligt": dict(pos=(-47.2 - 0.3 * t, 4.0), face=-2.6, pose=pose("panic", t, ph=1.7)),
         "zirkzee": dict(pos=(-46.6, 1.6), face=math.pi, pose=pose("hands_head", t)),
         "gk": dict(pos=(-50.8, -0.6), face=0.5, pose=pose("panic", t, ph=0.8)),
         "bruno": dict(pos=(-46.0, -0.8), face=2.9, pose=pose("panic", t, ph=2.4))}
    ball = (-49.3, 1.4, 0.17)
    sh = (0.04 * math.sin(t * 13), 0.03 * math.sin(t * 17 + 1), 0.03 * math.sin(t * 11))
    c = (-42.6 + sh[0], 3.4 + sh[1], 1.8 + sh[2])
    return A, ball, (c, (-48.6, 1.0, 1.1), 22)

def S_clearance_hits(t, dur):
    mg = (-49.3, -0.4); dl = (-47.6, 2.2); tk = 0.45; th = 0.62
    A = {"maguire": dict(pos=mg, face=face_to(mg, dl), pose=pose("stand", t, kick=tk)),
         "deligt": dict(pos=dl, face=face_to(dl, mg), pose=pose("hit", t - th) if t > th else pose("panic", t)),
         "gk": dict(pos=(-51.0, -1.8), face=0.6, pose=pose("panic", t, ph=1))}
    p0 = (mg[0] + 0.25, mg[1] + 0.4)
    if t < tk: ball = (*p0, 0.17)
    elif t < th:
        u = (t - tk) / (th - tk); ball = (lerp(p0[0], dl[0] - 0.2, u), lerp(p0[1], dl[1] - 0.3, u), lerp(0.17, 0.55, u))
    else:
        u = t - th; ball = (dl[0] - 0.2 - 1.6 * u, dl[1] - 0.3 - 0.45 * u, max(0.17, 0.55 + 1.2 * u - 4.9 * u * u))
    cam = (V3((-43.8, -3.6, 1.5), (-44.1, -3.3, 1.5), t / dur), (-48.4, 0.8, 0.9), 22)
    return A, ball, cam

def ball_final(t_abs, t0):
    # the slow roll to the line: shared by the three last shots, continuous in time
    u = t_abs - t0
    x = -49.3 - 3.37 * (max(u, 0) / 4.9) ** 0.85
    y = 1.2 - 0.25 * clamp(u / 5.2)
    return (x, y, 0.17)

def frozen(t, ballp):
    out = {}
    spots = {"gk": (-51.2, -2.6), "maguire": (-48.6, -2.6), "deligt": (-46.6, 3.6), "bruno": (-45.8, 0.2), "zirkzee": (-47.6, 4.8)}
    for pid, p in spots.items():
        f = face_to(p, ballp)
        out[pid] = dict(pos=p, face=f, pose=pose("stand", t * 0.2))
    return out

def S_rolls(t, dur, t_abs, t0):
    b = ball_final(t_abs, t0); A = frozen(t, b)
    cam = (V3((-45.6, 1.9, 0.55), (-46.4, 1.7, 0.5), t / dur), (-52.6, 1.0, 0.75), 30)
    return A, b, cam

def S_watch(t, dur, t_abs, t0):
    b = ball_final(t_abs, t0); A = frozen(t, b)
    cam = (V3((-41.5, -8.5, 2.4), (-42.0, -8.2, 2.4), t / dur), (-48.6, 0.8, 0.8), 20)
    return A, b, cam

def S_getsthere(t, dur, t_abs, t0):
    b = ball_final(t_abs, t0); A = frozen(t, b)
    cam = ((-49.0, 1.0, 0.42), (-53.0, 0.95, 0.75), 30)
    return A, b, cam


def S_draw_save(t, dur, t_abs, t0):
    b = ball_final(t_abs, t0); A = frozen(t, b)
    th = 0.72
    zp = (-52.45, 3.15)
    if t < 0.45:
        P = pose("run", t); zpos = (zp[0], zp[1] + 1.2 * (0.45 - t) / 0.45)
    else:
        k = clamp((t - 0.45) / (th - 0.45)); P = pose("stand", t)
        P["tilt"] = 1.5 * k; P["lift"] = 0.22 * k; P["aLx"] = 2.8 * k; P["aRx"] = 2.8 * k; P["hx"] = -0.5 * k
        zpos = zp
    A["zirkzee"] = dict(pos=zpos, face=-math.pi / 2, pose=P)
    if t > th:
        hb = ball_final(t0 + (t_abs - t0) - (t - th), t0)
        u = t - th; b = (hb[0] + 1.3 * (1 - math.exp(-u * 2.2)), hb[1] - 0.2 * u, 0.17 + max(0, 0.5 * u - 1.2 * u * u))
    cam = ((-49.0, 1.2, 0.45), (-53.0, 1.6, 0.7), 26)
    return A, b, cam

def S_win_stop(t, dur, t_abs, t0):
    b = ball_final(t_abs, t0)
    x = max(b[0], -52.52)
    if b[0] < -52.0: x = -52.0 - 0.52 * (1 - math.exp(-(b[0] + 52.0) / -0.4 * 1.0)) if False else max(b[0], -52.52)
    b = (x, b[1], 0.17); A = frozen(t, b)
    cam = ((-49.0, 1.0, 0.42), (-53.0, 0.95, 0.75), 30)
    return A, b, cam

def S_win_lump(t, dur):
    br = (-53.1, 0.9); tk = 0.7
    A = {"bruno": dict(pos=(lerp(-50.5, br[0], clamp(t / 0.55)), lerp(2.5, br[1], clamp(t / 0.55))), face=0.0,
                       pose=pose("jog", t, kick=tk) if t < 0.55 else pose("stand", t, kick=tk))}
    A.update({k: v for k, v in frozen(t, (-52.52, 0.95)).items() if k not in ("bruno", "zirkzee", "deligt")})
    if t < tk: b = (-52.52, 0.95, 0.17)
    else:
        u = t - tk; b = (-52.52 + 16 * u, 0.95, 0.17 + 7 * u - 4.9 * u * u)
    cam = (V3((-48.6, 6.8, 1.3), (-48.9, 6.6, 1.5), t / dur), V3((-52.3, 0.9, 1.1), (-48.0, 0.6, 2.6), ease((t - tk) / 0.7)), 24)
    return A, b, cam

def S_win_net(t, dur):
    T = 2.6
    b = roll((44.0, 1.2), (53.3, 0.6), t, T)
    cam = (V3((47.0, -1.6, 1.3), (47.6, -1.0, 1.3), t / dur), (52.6, 0.4, 1.0), 28)
    return {}, b, cam

def S_deeper(t, dur):
    A = {}
    for i, pid in enumerate(["bruno", "casemiro", "mainoo", "zirkzee", "maguire", "deligt"]):
        y = -12 + i * 4.2; x = -31 - 1.6 * t - (i % 2) * 2
        A[pid] = dict(pos=(x, y), face=0.0, pose=pose("back", t, ph=i))
    cam = (V3((-30.0, -20.0, 1.8), (-32.5, -20.0, 1.8), t / dur), (-36.0, -3, 1.2), 26)
    return A, None, cam

def S_walkoff(t, dur):
    A = {}
    order = ["bruno", "zirkzee", "dorgu", "maguire", "gk", "casemiro"]
    for i, pid in enumerate(order):
        p0 = (-13 + (i % 3) * 2.2 - i * 0.4, 28 + (i // 3) * -3.0 - i * 0.3)
        tgt = (-6, 41)
        d = Vector((tgt[0] - p0[0], tgt[1] - p0[1])).normalized()
        p = (p0[0] + d.x * 1.0 * t, p0[1] + d.y * 1.0 * t)
        A[pid] = dict(pos=p, face=math.atan2(d.y, d.x), pose=pose("walk", t, ph=i, sad=True, rate=0.8))
    cam = (V3((-17.5, 21.0, 2.0), (-17.0, 22.0, 2.0), t / dur), (-8.5, 32.0, 1.6), 24)
    return A, None, cam

# The cut list: (first line id, shot fn). A shot runs from its first line's start until the next shot starts.
def shotlist():
    L = [
        ("q", lambda t, d: S_walkout(t, d, 0)),
        ("q@1.9", lambda t, d: S_walkout(t + 1.9, d, 1)),
        ("noshow", S_static_cam((6, 30.5, 1.6), (6, 32.6, 1.6), (6, 41, 2.6), (6, 41, 2.6), 26)),
        ("nostriker", S_static_cam((-3.0, -4.0, 1.4), (-1.5, -4.0, 1.4), (25, 2, 0.6), (25, 2, 0.6), 24)),
        ("nomid", S_static_cam((12, -8, 1.8), (13, -9.5, 1.8), (30, 30, 3.5), (34, 29, 3.5), 24)),
        ("nokeeper", S_static_cam((47.6, -1.2, 1.25), (47.6, 1.0, 1.25), (52.5, -1.2, 1.25), (52.5, 1.0, 1.25), 30)),
        ("nosub", S_static_cam((12.4, 35.2, 1.05), (13.4, 35.0, 1.05), (17.0, 39.0, 0.9), (18.0, 39.0, 0.9), 28)),
        ("eleven", S_eleven),
        ("concede", S_scoreboard(False)),
        ("tenmin", S_maguire_wait),
        ("nobody", S_bruno_alone),
        ("playout", S_playout),
        ("cb", S_cb_pass),
        ("touch", S_touch),
        ("point", S_pointing),
        ("dorgu", S_dorgu_run),
        ("why", S_dorgu_far),
        ("zirk", S_zirk_back),
        ("asked", S_zirk_asked),
        ("backpass", S_backpass),
        ("clear", S_clear),
        ("loose", S_loose),
        ("still", S_nobody_attacking),
        ("panic", S_panic),
        ("hits", S_clearance_hits),
        ("rolls", "ROLLS"),
        ("watch", "WATCH"),
    ]
    if CUT == "loss": L += [("getsthere", "GETS"), ("score", S_scoreboard(True))]
    elif CUT == "draw": L += [("getsthere", "DRAWSAVE"), ("score", S_scoreboard(True))]
    else: L += [("getsthere", "WINSTOP"), ("lump", S_win_lump), ("lump@1.75", S_win_net), ("score", S_scoreboard(True))]
    L += [("deeper", S_deeper), ("defeat", S_walkoff)]
    out = []
    for lid, fn in L:
        if "@" in lid:
            a, off = lid.split("@"); start = TL[a]["s"] + float(off)
        else:
            start = max(0.0, TL[lid]["s"] - 0.12) if lid != "q" else 0.0
        out.append([lid, start, fn])
    end3d = TL["defeat"]["e"] + 0.25
    for i, s in enumerate(out):
        s.append(out[i + 1][1] if i + 1 < len(out) else end3d)
    return out, end3d

def main():
    actors, ball, cam = scene.build_all()
    sc = bpy.context.scene
    shots, end3d = shotlist()
    nF = int(round(end3d * FPS))
    sc.frame_start = 0; sc.frame_end = nF - 1; sc.render.fps = FPS
    roll_t0 = dict((s[0], s[1]) for s in shots)["rolls"]
    keys = {}  # (obj, path, idx) -> list of values per frame
    def put(o, path, idx, f, v): keys.setdefault((o.name, path, idx), [None] * nF)[f] = v
    brot = [0.0, 0.0]; prev = None
    goal_frame = None
    meta = {"shots": [], "nframes": nF, "end3d": end3d}
    for s in shots: meta["shots"].append(dict(id=s[0], s=s[1], e=s[3]))
    for f in range(nF):
        T = f / FPS
        sh = next(s for s in shots if s[1] <= T < s[3]) if T < shots[-1][3] else shots[-1]
        lid, t0, fn, t1 = sh; t = T - t0; dur = t1 - t0
        if fn == "ROLLS": A, b, c = S_rolls(t, dur, T, roll_t0)
        elif fn == "WATCH": A, b, c = S_watch(t, dur, T, roll_t0)
        elif fn == "GETS": A, b, c = S_getsthere(t, dur, T, roll_t0)
        elif fn == "DRAWSAVE": A, b, c = S_draw_save(t, dur, T, roll_t0)
        elif fn == "WINSTOP": A, b, c = S_win_stop(t, dur, T, roll_t0)
        else: A, b, c = fn(t, dur)
        for pid, a in actors.items():
            st = A.get(pid)
            r = a["root"]
            if st is None:
                for i in range(3): put(r, "location", i, f, (0, 0, -100)[i])
                continue
            P = st["pose"]
            put(r, "location", 0, f, st["pos"][0]); put(r, "location", 1, f, st["pos"][1]); put(r, "location", 2, f, P["bob"])
            put(r, "rotation_euler", 0, f, 0.0); put(r, "rotation_euler", 1, f, 0.0)
            put(r, "rotation_euler", 2, f, st["face"] - math.pi / 2)
            put(a["body"], "rotation_euler", 0, f, -P["tilt"])
            put(r, "location", 2, f, P["bob"] + P.get("lift", 0.0))
            put(a["legL"], "rotation_euler", 0, f, P["lL"]); put(a["legR"], "rotation_euler", 0, f, P["lR"])
            put(a["armL"], "rotation_euler", 0, f, P["aLx"]); put(a["armL"], "rotation_euler", 1, f, P["aLy"])
            put(a["armR"], "rotation_euler", 0, f, P["aRx"]); put(a["armR"], "rotation_euler", 1, f, P["aRy"])
            put(a["head"], "rotation_euler", 2, f, P["hz"]); put(a["head"], "rotation_euler", 0, f, P["hx"])
        if b is None:
            bp = (0, 0, -100); prev = None
        else:
            bp = b
            if prev is not None and abs(bp[0] - prev[0]) + abs(bp[1] - prev[1]) < 3:
                brot[0] -= (bp[1] - prev[1]) / 0.17; brot[1] += (bp[0] - prev[0]) / 0.17
            prev = bp
            if goal_frame is None and CUT == "loss" and lid == "getsthere" and bp[0] < -52.5 - 0.17: goal_frame = f
            if goal_frame is None and CUT == "win" and bp[0] > 52.5 + 0.17: goal_frame = f
        for i in range(3): put(ball, "location", i, f, bp[i])
        put(ball, "rotation_euler", 0, f, brot[0]); put(ball, "rotation_euler", 1, f, brot[1])
        cpos, clook, lens = c
        q = (Vector(clook) - Vector(cpos)).to_track_quat('-Z', 'Y')
        for i in range(3): put(cam, "location", i, f, cpos[i])
        for i in range(4): put(cam, "rotation_quaternion", i, f, q[i])
        put(cam.data, "lens", -1, f, lens)
    meta["goal_frame"] = goal_frame
    # scoreboard rows: only MAN UTD 0 until the reveal (loss/win: the goal; draw: the score line)
    if goal_frame is None: goal_frame = int(TL["score"]["s"] * FPS)
    gf = goal_frame
    after = {"loss": {"sb_away", "sb_a1", "sb_h0"}, "draw": {"sb_away", "sb_a0", "sb_h0"}, "win": {"sb_away", "sb_a0", "sb_h1"}}[CUT]
    for nm in ("sb_away", "sb_a0", "sb_a1", "sb_h0", "sb_h1"):
        o = bpy.data.objects[nm]
        for f, vis in ((0, nm == "sb_h0"), (gf - 1, nm == "sb_h0"), (gf, nm in after)):
            o.hide_render = not vis; o.keyframe_insert("hide_render", frame=max(f, 0))
    # write keys fast
    objs = {o.name: o for o in bpy.data.objects}
    for (name, path, idx), vals in keys.items():
        ob = objs.get(name) or bpy.data.cameras.get(name)
        if ob is None: continue
        if ob.animation_data is None: ob.animation_data_create()
        if ob.animation_data.action is None: ob.animation_data.action = bpy.data.actions.new(name + "_act")
        act = ob.animation_data.action
        fc = act.fcurves.new(path, index=max(idx, 0))
        fc.keyframe_points.add(nF)
        co = []
        last = 0.0
        for f, v in enumerate(vals):
            if v is None: v = last
            last = v; co += [float(f), float(v)]
        fc.keyframe_points.foreach_set("co", co)
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
        fc.update()
    r = sc.render
    r.resolution_x = 1080; r.resolution_y = 1920; r.resolution_percentage = 50
    r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 92
    sc.eevee.taa_render_samples = 3; sc.eevee.use_gtao = True; sc.eevee.gtao_distance = 0.6; sc.eevee.use_soft_shadows = True; r.resolution_percentage = 50
    sun = bpy.data.lights["sun"]; sun.use_contact_shadow = True; sun.contact_shadow_distance = 0.3
    r.use_persistent_data = True
    json.dump(meta, open(os.path.splitext(OUT)[0] + "_meta.json", "w"), indent=1)
    bpy.ops.wm.save_as_mainfile(filepath=OUT)
    print("SAVED", OUT, nF, "frames, goal frame", goal_frame)

main()
