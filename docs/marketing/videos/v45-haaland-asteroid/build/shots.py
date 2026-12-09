# The director for v45 (Could prime Haaland stop the asteroid?). Baked to keyframes, one per frame (v22's method).
# Run: blender -b -P shots.py -- <cut> <timing.json> <out.blend>
# Asteroids, Haaland's kicks and the dinosaurs move on ONE clock (absolute time T); shots only choose the camera,
# plus small per-shot cheats (a fire trail turned side-on to camera, the T-rex moved next to Haaland for the last shot).
import bpy, math, json, sys, os
from mathutils import Vector
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import scene, prehist
from prehist import ROCK_H, SUN_DIR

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
def W(lid, w):
    return next(x["s"] for x in TL[lid]["words"] if x["w"].startswith(w))
def nv(*a): return Vector(a).normalized()
def hz(v): return Vector((v.x, v.y, 0)).normalized()
def right_of(f): return Vector((f.y, -f.x, 0))

# ---------------------------------------------------------------- the clock: contacts
T_V = W("volley", "volleys") + 0.12
T_H = W("header", "heads") + 0.10
T_C = [W("combo", "Left") + 0.15, W("combo", "Right") + 0.15, W("combo", "Header") + 0.15, W("combo", "Scissor") + 0.30]
T_F = W("finish", "One") + 0.12
HITS = [T_V, T_H] + T_C + [T_F]
HP = Vector((0, 0, 0))

# where each asteroid comes FROM (unit vector from Haaland), its kind of touch, where it goes after
AST = {
    "a0": dict(d=nv(220, -50, 150), kind="volR", T=T_V, T0=-0.5, D=275, out=nv(0.55, -0.1, 0.83)),
    "a1": dict(d=nv(0.75, 0.42, 0.5), kind="head", T=T_H, T0=TL["second"]["s"] - 0.6, D=230, out=nv(0.5, 0.35, 0.8)),
    "s0": dict(d=nv(0.85, 0.35, 0.42), kind="volL", T=T_C[0], T0=TL["shower"]["s"] - 0.5, D=260, out=nv(0.35, 0.45, 0.82)),
    "s1": dict(d=nv(0.8, -0.38, 0.46), kind="volR", T=T_C[1], T0=TL["shower"]["s"] - 0.5, D=270, out=nv(0.45, -0.4, 0.8)),
    "s2": dict(d=nv(0.9, 0.05, 0.5), kind="head", T=T_C[2], T0=TL["shower"]["s"] - 0.5, D=280, out=nv(0.3, 0.1, 0.95)),
    "s3": dict(d=nv(0.72, 0.12, 0.68), kind="sciss", T=T_C[3], T0=TL["shower"]["s"] - 0.5, D=290, out=nv(-0.2, -0.3, 0.93)),
    "big": dict(d=nv(0.9, 0.25, 0.38), kind="big", T=T_F, T0=TL["big"]["s"] - 0.4, D=900, out=SUN_DIR),
}
# decor meteors in the shower (cross the sky, never reach the ground: they are gone by the combo)
DECOR = {f"d{k}": dict(p0=Vector(p), v=Vector(v)) for k, (p, v) in enumerate([
    ((230, 80, 210), (-35, -12, -22)), ((260, -120, 230), (-30, 20, -24)), ((300, 20, 260), (-40, -4, -30)), ((200, -40, 250), (-25, 8, -30))])}

def contact_point(k):
    a = AST[k]; f = hz(a["d"])
    if a["kind"] in ("volR", "volL"): return HP + f * 1.15 + Vector((0, 0, ROCK_H + 1.05)), 0.45
    if a["kind"] == "head": return HP + f * 0.45 + Vector((0, 0, ROCK_H + 0.75 + 2.25)), 0.45
    if a["kind"] == "sciss": return HP + f * 0.4 + Vector((0, 0, ROCK_H + 2.45)), 0.45
    return HP + f * 6.6 + Vector((0, 0, ROCK_H + 5.2)), 6.0                # the big one: a 6 m rock above his boot

def ast_state(k, T):
    """(pos, trail_dir, radius, visible) on the one clock."""
    a = AST[k]; C, r0 = contact_point(k)
    if T < a["T0"]: return None
    if T < a["T"]:
        u = clamp((T - a["T0"]) / (a["T"] - a["T0"]))
        dist = a["D"] * (1 - u) ** (0.5 if k == "big" else 1.0)
        r = r0 + dist * (0.25 if k == "big" else 0.035)
        return (C + a["d"] * (dist + 0.0), a["d"], r, True)
    s = T - a["T"]
    if k == "big":
        L = 900 * clamp(s / 2.4) ** 1.6
        if s > 2.4: return None
        return (C + a["out"] * L, -a["out"], r0 + L * 0.03, True)
    if s > 6.0: return None
    L = 15 * s + 6 * s * s
    return (C + a["out"] * L, -a["out"], r0 + L * 0.04, True)

def decor_state(k, T):
    T0 = TL["shower"]["s"] - 0.5; T1 = TL["combo"]["s"]
    if not (T0 <= T < T1): return None
    a = DECOR[k]; p = a["p0"] + a["v"] * (T - T0)
    return (p, -a["v"].normalized(), 9.0, True)

# ---------------------------------------------------------------- Haaland
def pose_base(t):
    return dict(lL=0, lR=0, aLx=0.05 * math.sin(t * 1.3), aLy=0.12, aRx=-0.05 * math.sin(t * 1.3 + 0.5), aRy=-0.12,
                hz=0, hx=0, bob=0, tilt=0, lift=0)

def face_at(T):
    """He turns to face the next asteroid; after the big one he turns to the camera side."""
    if T > T_F + 2.6: return math.atan2(-0.75, -0.55)
    order = sorted(AST.items(), key=lambda kv: kv[1]["T"])
    for k, a in order:
        if T < a["T"] + 0.35:
            f = hz(a["d"]); return math.atan2(f.y, f.x)
    return 0.0

def haaland_pose(T):
    P = pose_base(T)
    for k, a in AST.items():
        tr = T - a["T"]
        if not (-0.6 < tr < 0.7): continue
        kind = a["kind"]
        if kind in ("volR", "volL", "big"):
            peak = 1.55 if kind != "big" else 1.75
            leg = pw([(-0.6, 0), (-0.18, -0.7), (0.0, peak), (0.3, peak * 0.8), (0.7, 0)], tr)
            if kind == "volL": P["lL"] = leg; P["lR"] = -0.1
            else: P["lR"] = leg; P["lL"] = -0.1
            P["aLy"] = 0.9; P["aRy"] = -0.9; P["aLx"] = 0.3; P["aRx"] = 0.3
            P["tilt"] = pw([(-0.6, 0), (0, -0.35), (0.7, 0)], tr); P["hx"] = pw([(-0.6, 0.3), (0, 0.15), (0.7, 0.2)], tr)
        elif kind == "head":
            P["lift"] = pw([(-0.6, 0), (-0.3, 0.2), (0.0, 0.75), (0.35, 0.35), (0.6, 0)], tr)
            P["hx"] = pw([(-0.6, 0.45), (-0.08, 0.5), (0.06, -0.35), (0.4, 0.0)], tr)
            P["aLx"] = 0.4; P["aLy"] = 0.9; P["aRx"] = 0.4; P["aRy"] = -0.9; P["lL"] = 0.35 * clamp(P["lift"] / 0.75); P["lR"] = -0.2
        elif kind == "sciss":
            P["lift"] = pw([(-0.6, 0), (-0.25, 0.9), (0.0, 1.15), (0.3, 0.8), (0.7, 0)], tr)
            P["tilt"] = pw([(-0.6, 0), (-0.25, -1.1), (0.0, -1.45), (0.3, -1.0), (0.7, 0)], tr)
            P["lR"] = pw([(-0.6, 0), (-0.2, 0.3), (0.0, 1.5), (0.35, 0.6), (0.7, 0)], tr)
            P["lL"] = pw([(-0.6, 0), (-0.2, 1.2), (0.0, 0.2), (0.35, 0.3), (0.7, 0)], tr)
            P["aLy"] = 1.3; P["aRy"] = -1.3; P["aLx"] = 0.2; P["aRx"] = 0.2
    # "Haaland looks at it": head up, dead still
    if TL["big"]["s"] + 0.6 < T < T_F - 0.6: P["hx"] = 0.55; P["aLx"] = 0; P["aRx"] = 0
    return P

# ---------------------------------------------------------------- dinosaurs
UP0, UP1 = TL["big"]["s"] + 0.7, T_F + 1.0       # everyone looks up at the big one
def look_up_amt(T): return clamp((T - UP0) / 0.6) * (1 - clamp((T - UP1) / 0.8))

def longneck_state(k, T):
    ph = {"ln1": 0, "ln2": 1.3, "ln3": 2.1, "ln4": 3.4, "ln5": 4.2}[k]
    if k == "ln1": th, al = 0.62 + 0.06 * math.sin(T * 0.5), 0.15
    else: th, al = 2.12 + 0.12 * math.sin(T * 0.9 + ph), 1.0
    u = look_up_amt(T)
    th = lerp(th, 0.28, u); al = lerp(al, -0.45, u)
    chew = 0.14 * max(0.0, math.sin(T * 6.5 + ph)) * (1 - u)
    return th, al, chew

TREX_FACE = math.radians(-115)
def trex_state(T):
    """head yaw, head pitch, arm flap 0..1, jaw"""
    pitch = -0.12 + 0.05 * math.sin(T * 0.7)
    if T_V - 0.3 < T < TL["clap"]["e"] + 0.5: pitch = -0.55       # watching the first one go
    pitch = lerp(pitch, -0.6, look_up_amt(T))
    flap = 0.0
    if TL["clap"]["s"] - 0.1 < T < TL["clap"]["e"] + 0.4: flap = 0.5 + 0.5 * math.sin((T - TL["clap"]["s"]) * 13)
    return 0.0, pitch, flap, 0.08 + 0.05 * math.sin(T * 1.1)

# ---------------------------------------------------------------- shots (t = time in shot, d = length, T = absolute)
def F(k): return hz(AST[k]["d"])
def R(k): return right_of(F(k))
def at(v, z=None): return (v.x, v.y, v.z if z is None else z)
SIDE = {"a0": nv(-0.4, -1, 0.45)}

def S_hook(t, d, T):
    return dict(cam=(V3((-4.6, 0.9, 1.25), (-3.7, 0.75, 1.3), ease(t / d)), (20, -3.5, 8.6), 22),
                lnpos={"ln5": ((17.5, -6.0), math.radians(120))},     # a long-neck grazing in the hook frame
                trail={"a0": nv(0.1, 0.85, 0.55)})

def S_astclose(t, d, T):
    P = Vector((150, -10, 95)) + Vector((-24, 4, -15)) * t
    cam = P + Vector((-9, -30, -5))
    return dict(cam=(at(cam), at(P), 26), ast={"a0": (P, nv(0.75, -0.1, 0.62), 4.0)})

def S_wide(t, d, T):
    return dict(cam=(V3((26, -26, 8.5), (22, -28, 8.0), ease(t / d)), V3((-40, 40, 10), (-46, 34, 10), ease(t / d)), 24))

def S_graze(t, d, T):
    return dict(cam=(V3((-2.0, -4.0, 3.4), (-2.4, -3.4, 3.4), ease(t / d)), (-11.0, 12.0, 2.0), 28))

def S_lookup(t, d, T):
    p, _, _, _ = ast_state("a0", T)
    u = ease(t / d)
    hd = Vector((8.6, 7.9, 7.5)); look = hd + (Vector(p) - hd).normalized() * lerp(6, 14, u)
    return dict(cam=((-7.0, 14.0, 1.0), at(look), 22), trail={"a0": nv(0.3, 0.8, 0.5)})

def S_back(t, d, T):
    f, r = F("a0"), R("a0")
    c = HP - f * lerp(3.4, 2.8, ease(t / d)) + r * 0.35
    return dict(cam=(at(c, 2.05), at(HP + f * 10, 2.2), 30), trail={"a0": nv(0.1, 0.85, 0.55)})

def S_hero(t, d, T):
    f, r = F("a0"), R("a0")
    c = HP + f * 2.7 + r * 0.9
    return dict(cam=(at(c, lerp(0.55, 0.7, t / d)), at(HP, ROCK_H + 1.75), 24), trail={"a0": nv(0.1, 0.85, 0.55)})

def S_incoming(t, d, T):
    p, _, _, _ = ast_state("a0", T); f = AST["a0"]["d"]; side = right_of(hz(f))
    cam = p - side * 20 - f * 3 + Vector((0, 0, -3))
    return dict(cam=(at(cam), at(p - f * 5), 24))

def S_volley(t, d, T):
    f, r = F("a0"), R("a0")
    c = HP - r * 7.6 + f * 0.2
    return dict(cam=(at(c, 1.4), at(HP + f * 1.0, 2.6), 20))

def S_under(t, d, T):
    f, r = F("a0"), R("a0")
    p, _, _, _ = ast_state("a0", T)
    c = HP - f * 2.4 + r * 1.4
    lk = Vector(V3(tuple(HP + Vector((0, 0, 2.0))), tuple(p), 0.3 if (p - HP).length < 60 else 60 / (p - HP).length * 0.3))
    return dict(cam=(at(c, 0.3), at(lk), 20))

def S_space(t, d, T):
    f = F("a0"); p, _, _, _ = ast_state("a0", T)
    c = HP - f * 1.2 + Vector((0, 0, ROCK_H + 2.4))
    return dict(cam=(at(c), at(p), 30))

def rex_pos(): return Vector((6.0, 7.5, 0))
def rex_fwd(): return Vector((math.cos(TREX_FACE), math.sin(TREX_FACE), 0))

def S_trex(t, d, T):
    fw = rex_fwd(); rt = right_of(fw)
    c = rex_pos() + fw * 7.5 + rt * 3.2
    return dict(cam=(at(c, lerp(2.4, 2.6, t / d)), at(rex_pos() + fw * 0.8, 3.4), 28))

def S_clap(t, d, T):
    fw = rex_fwd(); rt = right_of(fw)
    c = rex_pos() + fw * 6.2 + rt * 3.4
    return dict(cam=(at(c, 3.0), at(rex_pos() + fw * 1.5, 3.0), 30))

def S_second(t, d, T):
    p, _, _, _ = ast_state("a1", T)
    return dict(cam=((-5.0, -6.5, 1.0), at(p), 26), trail={"a1": nv(-0.2, 0.9, 0.4)})

def S_header(t, d, T):
    f, r = F("a1"), R("a1")
    c = HP + r * 6.5 + f * 0.6
    return dict(cam=(at(c, 2.4), at(HP + f * 0.6, 2.9), 24))

def S_headup(t, d, T):
    f = F("a1"); p, _, _, _ = ast_state("a1", T)
    c = HP - f * 2.6 + right_of(f) * 1.0
    return dict(cam=(at(c, 0.8), at(p), 22))

def ln_head_world(k, T):
    o = prehist_dinos[k]; S = o["S"]; th, al, _ = longneck_state(k, T)
    loc = Vector((1.9 + 4.75 * math.sin(th), 0, 3.6 + 4.75 * math.cos(th))) * S
    root = o["root"]; fa = root.rotation_euler[2]
    return Vector((root.location.x + loc.x * math.cos(fa), root.location.y + loc.x * math.sin(fa), loc.z)), fa

def S_eat(t, d, T):
    h, fa = ln_head_world("ln4", T)
    fw = Vector((math.cos(fa), math.sin(fa), 0)); rt = right_of(fw)
    c = h - rt * 5.0 + fw * 3.0
    return dict(cam=(at(c, 1.8), at(h, 1.2), 30))

def S_shower(t, d, T):
    tr = {k: nv(0.15 + 0.1 * i, 0.85 - 0.25 * i, 0.55) for i, k in enumerate(["s0", "s1", "s2", "s3"])}
    return dict(cam=(V3((-9, -4, 1.2), (-9.5, -4.2, 1.1), ease(t / d)), (60, 2, 38), 20), trail=tr)

def S_left(t, d, T):
    f, r = F("s0"), R("s0")
    return dict(cam=(at(HP + r * 5.6 + f * 2.3, 1.0), at(HP + f * 0.6, 1.9), 24))

def S_right(t, d, T):
    f, r = F("s1"), R("s1")
    return dict(cam=(at(HP - r * 5.0 - f * 2.8, 1.7), at(HP + f * 0.8, 2.1), 24))

def S_head2(t, d, T):
    f, r = F("s2"), R("s2")
    return dict(cam=(at(HP + r * 5.2 - f * 0.4, 4.4), at(HP + f * 0.6, 2.8), 24))

def S_sciss(t, d, T):
    f, r = F("s3"), R("s3")
    return dict(cam=(at(HP - r * 7.0 + f * 0.8, 0.7), at(HP + f * 0.4, 2.0), 22))

def S_none(t, d, T):
    return dict(cam=(V3((-6.0, -6.0, 0.5), (-5.6, -6.2, 0.5), ease(t / d)), (10, 8, 14), 20))

def S_big(t, d, T):
    p, _, r, _ = ast_state("big", T)
    return dict(cam=(V3((-11, -7, 1.4), (-10.4, -6.6, 1.4), ease(t / d)), at(Vector(p) * 0.4 + Vector((0, 0, 0)), None), 20))

def S_dinos_up(t, d, T):
    return dict(cam=(V3((-3.5, 3.2, 1.0), (-3.8, 3.6, 1.0), ease(t / d)), (-13, 14, 8.5), 22))

def S_looks(t, d, T):
    f, r = F("big"), R("big")
    c = HP + f * 2.1 + r * 0.35
    return dict(cam=(at(c, ROCK_H + 1.45), at(HP, ROCK_H + 2.05), 38))

def S_finish(t, d, T):
    f, r = F("big"), R("big")
    c = HP - f * 9.0 + r * 5.0
    return dict(cam=(at(c, 2.0), at(HP + f * 4.0, 4.2), 22), tscale={"big": 0.3})

def S_sun(t, d, T):
    sh = hz(SUN_DIR)
    c = HP - sh * 6.5 + right_of(sh) * 1.2
    return dict(cam=(at(c, 2.0), at(SUN_DIR * 900), 24))

def S_survive(t, d, T):
    return dict(cam=(V3((22, -24, 6.5), (18, -27, 6.5), ease(t / d)), V3((-14, 12, 3), (-18, 10, 3), ease(t / d)), 24))

def S_empty(t, d, T):
    return dict(cam=(V3((5, -20, 0.6), (4, -21, 0.6), ease(t / d)), (-20, -60, 4), 24))

def S_sit(t, d, T):
    return dict(cam=(V3((-6.2, -7.4, 1.9), (-5.7, -6.9, 1.9), ease(t / d)), (4.0, 3.2, 3.0), 26))

def S_touch(t, d, T):
    fa = face_at(T); f = Vector((math.cos(fa), math.sin(fa), 0))
    return dict(cam=(at(HP + f * lerp(3.5, 3.1, ease(t / d)) + right_of(f) * 0.3, 1.9), at(HP, ROCK_H + 1.5), 30))

def S_pair(t, d, T):
    fa = face_at(T); f = Vector((math.cos(fa), math.sin(fa), 0)); r = right_of(f)
    rp = HP + r * 3.4 - f * 0.6
    c = HP + f * 9.5 + r * 1.6
    return dict(cam=(at(c, 2.2), at(HP + r * 1.6, 2.3), 26), rex=(rp, fa))

def shotlist():
    L = [("q", S_hook), ("q@asteroid", S_astclose), ("place", S_wide), ("dinos", S_graze), ("rock", S_lookup),
         ("stand", S_back), ("stand@prime", S_hero), ("r1", S_incoming), ("volley", S_volley), ("volley@First", S_under),
         ("space", S_space), ("trex", S_trex), ("clap", S_clap), ("second", S_second), ("header", S_header),
         ("header@out", S_headup), ("eat", S_eat), ("shower", S_shower), ("combo", S_left), ("combo@Right", S_right),
         ("combo@Header", S_head2), ("combo@Scissor", S_sciss), ("none", S_none), ("big", S_big), ("big@It", S_dinos_up),
         ("looks", S_looks), ("finish", S_finish), ("finish@Into", S_sun), ("survive", S_survive), ("humans", S_empty),
         ("humans@Football", S_sit), ("touches", S_touch), ("lot", S_pair)]
    out = []
    for lid, fn in L:
        if "@" in lid:
            a, w = lid.split("@"); start = W(a, w) - 0.1
        else:
            start = max(0.0, TL[lid]["s"] - 0.12) if lid != "q" else 0.0
        out.append([lid, start, fn])
    end3d = TL["yt"]["s"] - 0.12
    for i, s in enumerate(out):
        s.append(out[i + 1][1] if i + 1 < len(out) else end3d)
    return out, end3d

prehist_dinos = {}
LN_HOME = {}

def main():
    actors, dinos, asts, cam, sun = prehist.build_all()
    prehist_dinos.update(dinos)
    for k, o in dinos.items(): LN_HOME[k] = (o["root"].location.x, o["root"].location.y, o["root"].rotation_euler[2])
    sc = bpy.context.scene
    shots, end3d = shotlist()
    nF = int(round(end3d * FPS))
    sc.frame_start = 0; sc.frame_end = nF - 1; sc.render.fps = FPS
    keys = {}
    def put(o, path, idx, f, v): keys.setdefault((o.name, path, idx), [None] * nF)[f] = v
    spin = {k: 0.0 for k in asts}
    hl = actors["haaland"]
    for f in range(nF):
        T = f / FPS
        sh = next((s for s in shots if s[1] <= T < s[3]), shots[-1])
        lid, t0, fn, t1 = sh
        Rr = fn(T - t0, t1 - t0, T)
        c = Rr["cam"]
        u = ease((T - t0) / max(t1 - t0, 0.01)) * 0.05       # every shot drifts in a little (v22)
        c = (V3(c[0], c[1], u), c[1], c[2])
        # Haaland
        P = haaland_pose(T); fa = face_at(T); r = hl["root"]
        put(r, "location", 0, f, 0.0); put(r, "location", 1, f, 0.0); put(r, "location", 2, f, ROCK_H + P["bob"] + P["lift"])
        put(r, "rotation_euler", 2, f, fa - math.pi / 2)
        put(hl["body"], "rotation_euler", 0, f, -P["tilt"])
        put(hl["legL"], "rotation_euler", 0, f, P["lL"]); put(hl["legR"], "rotation_euler", 0, f, P["lR"])
        put(hl["armL"], "rotation_euler", 0, f, P["aLx"]); put(hl["armL"], "rotation_euler", 1, f, P["aLy"])
        put(hl["armR"], "rotation_euler", 0, f, P["aRx"]); put(hl["armR"], "rotation_euler", 1, f, P["aRy"])
        put(hl["head"], "rotation_euler", 2, f, P["hz"]); put(hl["head"], "rotation_euler", 0, f, P["hx"])
        # long-necks
        for k, o in dinos.items():
            if k == "rex": continue
            th, al, chew = longneck_state(k, T)
            (lx, ly), lf = Rr.get("lnpos", {}).get(k, (LN_HOME[k][:2], LN_HOME[k][2]))
            put(o["root"], "location", 0, f, lx); put(o["root"], "location", 1, f, ly); put(o["root"], "rotation_euler", 2, f, lf)
            put(o["neck"], "rotation_euler", 1, f, th); put(o["head"], "rotation_euler", 1, f, al - th)
            put(o["jaw"], "rotation_euler", 1, f, chew)
        rx = dinos["rex"]; yaw, pitch, flap, jaw = trex_state(T)
        rp, rf = Rr.get("rex", (Vector((6.0, 7.5, 0)), TREX_FACE))
        put(rx["root"], "location", 0, f, rp[0]); put(rx["root"], "location", 1, f, rp[1]); put(rx["root"], "rotation_euler", 2, f, rf)
        put(rx["head"], "rotation_euler", 1, f, pitch); put(rx["head"], "rotation_euler", 2, f, yaw)
        put(rx["jaw"], "rotation_euler", 1, f, jaw)
        put(rx["armL"], "rotation_euler", 1, f, -0.9); put(rx["armR"], "rotation_euler", 1, f, -0.9)
        put(rx["armL"], "rotation_euler", 0, f, -0.55 * flap); put(rx["armR"], "rotation_euler", 0, f, 0.55 * flap)
        # asteroids
        for k, o in asts.items():
            st = Rr.get("ast", {}).get(k) or (ast_state(k, T) if k in AST else decor_state(k, T))
            if st is None:
                for i in range(3): put(o["root"], "location", i, f, (0, 0, -500)[i])
                put(o["root"], "scale", 0, f, 1); put(o["root"], "scale", 1, f, 1); put(o["root"], "scale", 2, f, 1)
                continue
            p, tdir, rad = st[0], st[1], st[2]
            tdir = Rr.get("trail", {}).get(k, tdir)
            for i in range(3): put(o["root"], "location", i, f, p[i]); put(o["root"], "scale", i, f, rad)
            q = Vector((0, 0, 1)).rotation_difference(Vector(tdir).normalized())
            for i in range(4): put(o["trail"], "rotation_quaternion", i, f, q[i])
            ts = Rr.get("tscale", {}).get(k, 0.55 if k == "big" else 1.0)
            for i in range(3): put(o["trail"], "scale", i, f, ts)
            spin[k] += 0.06
            put(o["spin"], "rotation_euler", 0, f, spin[k]); put(o["spin"], "rotation_euler", 1, f, spin[k] * 0.7)
        cpos, clook, lens = c
        q = (Vector(clook) - Vector(cpos)).to_track_quat('-Z', 'Y')
        for i in range(3): put(cam, "location", i, f, cpos[i])
        for i in range(4): put(cam, "rotation_quaternion", i, f, q[i])
        put(cam.data, "lens", -1, f, lens)
    objs = {o.name: o for o in bpy.data.objects}
    for (name, path, idx), vals in keys.items():
        ob = objs.get(name) or bpy.data.cameras.get(name)
        if ob is None: continue
        if ob.animation_data is None: ob.animation_data_create()
        if ob.animation_data.action is None: ob.animation_data.action = bpy.data.actions.new(name + "_act")
        fc = ob.animation_data.action.fcurves.new(path, index=max(idx, 0))
        fc.keyframe_points.add(nF)
        co = []; last = 0.0
        for fr, v in enumerate(vals):
            if v is None: v = last
            last = v; co += [float(fr), float(v)]
        fc.keyframe_points.foreach_set("co", co)
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
        fc.update()
    # light: normal -> red under the big one -> flash as it hits the sun -> golden evening
    sund = sun; bgn = sc.world.node_tree.nodes["Background"].inputs["Strength"]
    disc = objs["sundisc"]
    def key(T, col, en, bg, ds):
        fr = int(round(T * FPS))
        sund.color = col; sund.energy = en; bgn.default_value = bg; disc.scale = (ds, ds, ds)
        sund.keyframe_insert("color", frame=fr); sund.keyframe_insert("energy", frame=fr)
        bgn.keyframe_insert("default_value", frame=fr); disc.keyframe_insert("scale", frame=fr)
    hit_sun = T_F + 2.4
    key(0, (1.0, 0.9, 0.76), 2.6, 1.0, 1.0)
    key(TL["big"]["s"] - 0.1, (1.0, 0.9, 0.76), 2.6, 1.0, 1.0)
    key(TL["big"]["s"] + 0.6, (1.0, 0.42, 0.28), 2.0, 0.6, 1.0)
    key(T_F + 0.4, (1.0, 0.42, 0.28), 2.0, 0.6, 1.0)
    key(hit_sun - 0.05, (1.0, 0.8, 0.6), 2.4, 0.9, 1.0)
    key(hit_sun + 0.15, (1.0, 0.95, 0.8), 6.0, 1.6, 2.2)
    key(hit_sun + 0.8, (1.0, 0.78, 0.55), 2.5, 0.95, 1.0)
    key(end3d, (1.0, 0.78, 0.55), 2.5, 0.95, 1.0)
    for idb in (sund, sc.world.node_tree, disc):
        ad = idb.animation_data
        if ad and ad.action:
            for fc in ad.action.fcurves:
                for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    r = sc.render
    r.resolution_x = 1080; r.resolution_y = 1920; r.resolution_percentage = 50
    r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 92
    sc.eevee.taa_render_samples = 3; sc.eevee.use_gtao = True; sc.eevee.gtao_distance = 0.6; sc.eevee.use_soft_shadows = True
    sund.use_contact_shadow = True; sund.contact_shadow_distance = 0.3
    r.use_persistent_data = True
    meta = {"shots": [dict(id=s[0], s=s[1], e=s[3]) for s in shots], "nframes": nF, "end3d": end3d, "hits": HITS}
    json.dump(meta, open(os.path.splitext(OUT)[0] + "_meta.json", "w"), indent=1)
    bpy.ops.wm.save_as_mainfile(filepath=OUT)
    print("SAVED", OUT, nF, "frames, hits", [round(h, 2) for h in HITS])

main()
