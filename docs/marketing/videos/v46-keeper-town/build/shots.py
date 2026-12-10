# v46 The keeper town: the shot list, cut to the voiceover's word times, and the renderer.
#   blender -b -P shots.py -- preview <outdir> [scale]        one still per shot (mid frame) for a contact sheet
#   blender -b -P shots.py -- render <outdir> <f_start> <f_end> one block of the film, JPG frames -> 90-frame mp4 segments
#   blender -b -P shots.py -- list                              print the shot table
import bpy, sys, os, json, math, subprocess, glob
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import town
from town import *
from mathutils import Vector

FPS = 30
TL = json.load(open(os.environ.get("V46_TIMING", WORK + "/vo/timing_paced.json")))   # every shot time comes from this file
W = build()
LOOK = os.environ.get("V46_LOOK", "1") != "0"      # the look pass: light, density, the giant stone keeper
if LOOK:
    import look; look.enhance(W); KZ, KF = look.KZ, look.KF
else:
    KZ, KF = 0.0, 1.0
KP = W["keeper"]; THEO = W["theo"]; GD = W["grandad"]; SIS = W["sister"]; MAN = W["man"]; MUM = W["mum"]
PAINTER = W["painter"]; BALL = W["ball"]; BALL2 = W["ball2"]; CAM = W["cam"]
CAM.data.shift_y = -0.085        # subjects sit a little high: the caption lives in the lower third
SPOT = Vector((0, 16, 0.15))
SC = bpy.context.scene

def wt(line, i): return TL[line - 1]["words"][i]["s"]
def S(line, i=0): return max(0.0, wt(line, i) - 0.08)
END_T = TL[-1]["e"] + 0.2

# ------------------------------------------------------------------ v2: a huge stone arm + pointing finger for close "it picks" shots
STONE = imat("stone", "stone.png", tile=0.9, rough=0.9)
BIGARM = reg(empty("bigarm", (0, -300, 0)))      # origin = the fingertip; the arm runs back along local +Z
box((1.1, 1.1, 14.0), (0, 0, 2.6), STONE, "bottom", BIGARM, bevel=0.12)            # forearm
box((1.9, 1.5, 1.8), (0, 0, 0.9), imat("stoneg", "stone.png", tile=0.6), "bottom", BIGARM, bevel=0.2)   # glove
box((0.42, 0.42, 1.3), (0.35, 0, -0.35), imat("stoneg", "stone.png", tile=0.6), "bottom", BIGARM, bevel=0.12)  # pointing finger
for k in range(3): box((0.4, 0.4, 0.7), (-0.15 - k * 0.35 + 0.35, 0.55, 0.6), imat("stoneg", "stone.png", tile=0.6), "bottom", BIGARM, rot=(1.4, 0, 0), bevel=0.1)
BIGARM.scale = (0.001, 0.001, 0.001); reg_fix(BIGARM)

def bigarm(f0, e, target, frm=None, gap=0.9, travel=4.0, arrive=0.6):
    """the keeper's arm reaches in from its body towards target; the fingertip stops gap metres short"""
    frm = frm or (0, 29.2, 7.0 * KF)
    t = Vector(target); d = (t - Vector(frm)).normalized()
    rot = (-d).to_track_quat("Z", "Y").to_euler()     # local +Z points back towards the keeper
    tip = t - d * gap; start = tip - d * travel
    fa = f0 + int((e - f0) * arrive)
    K(BIGARM, f0, tuple(start), tuple(rot), 1.0); K(BIGARM, fa, tuple(tip), tuple(rot), 1.0)
    K(BIGARM, e, tuple(tip - d * 0.15), tuple(rot), 1.0)

# ------------------------------------------------------------------ helpers
CAMLOG = []
def KM(p):
    """a point near the keeper, carried along when the keeper grows: the framing of a keeper close-up stays the same"""
    return (p[0] * KF, 29.2 + (p[1] - 29.2) * KF, KZ + p[2] * KF)
def KH(p):
    """a look-at point on the keeper's body: same spot, raised to the bigger keeper's height"""
    return (p[0], p[1], KZ + p[2] * KF)

def clear_sightlines():
    """sink any look-pass extra that stands on or near a camera's line of sight (first 12 m of every shot)"""
    if not LOOK: return 0
    n = 0
    for pr in W.get("extras", []):
        q = Vector((pr.root.location.x, pr.root.location.y, 1.0))
        for (p, t) in CAMLOG:
            a = Vector(p); d = Vector(t) - a; L_ = min(d.length, 12.0); d.normalize()
            u = max(0.0, min(L_, (q - a).dot(d))); dist = ((a + d * u) - q); dist.z *= 0.5
            if dist.length < 1.4 or (Vector((p[0], p[1])) - q.xy).length < 2.2:
                pr.root.location.z = -60; n += 1; break
    return n

def cam(f0, e, p0, t0, p1=None, t1=None, lens0=30, lens1=None):
    CAMLOG.append((p0, t0)); CAMLOG.append((p1 or p0, t1 or t0))
    prev = None
    for f, p, t, l in ((f0, p0, t0, lens0), (e, p1 or p0, t1 or t0, lens1 or lens0)):
        d = Vector(t) - Vector(p); r = d.to_track_quat("-Z", "Y").to_euler()
        if prev: r.make_compatible(prev)
        prev = r; K(CAM, f, p, r); CAM.data.lens = l; CAM.data.keyframe_insert("lens", frame=f)

def light(f0, e, night=False):
    for f in (f0, e):
        W["sun"].energy = (0.35 if night else (4.2 if LOOK else 2.5)); W["sun"].keyframe_insert("energy", frame=f)
        W["sun"].color = (0.55, 0.65, 1.0) if night else ((1.0, 0.9, 0.76) if LOOK else (1.0, 0.96, 0.9)); W["sun"].keyframe_insert("color", frame=f)
        W["bg"].inputs[0].default_value = lin("#1B2A4A") if night else lin("#9FD3F5"); W["bg"].inputs[0].keyframe_insert("default_value", frame=f)
        W["bg"].inputs[1].default_value = (0.08 if LOOK else 0.35) if night else (0.8 if LOOK else 0.75); W["bg"].inputs[1].keyframe_insert("default_value", frame=f)
        W["porch"].energy = 350 if night else 0; W["porch"].keyframe_insert("energy", frame=f)

def wpos(o, f):
    SC.frame_set(f); return o.matrix_world.translation.copy()

def point(p, f, target, i=1, head=True, finger=False):
    """aim arm i of person p at a world target (the arm's -Z axis points at it)"""
    SC.frame_set(f)
    sh = p.arms[i].matrix_world.translation
    mw = p.root.matrix_world.to_3x3().normalized()
    dl = mw.inverted() @ (Vector(target) - sh)
    r = dl.to_track_quat("-Z", "Y").to_euler()
    K(p.arms[i], f, rot=tuple(r))
    if head:
        hd = mw.inverted() @ (Vector(target) - p.head.matrix_world.translation)
        yaw = math.atan2(hd.x, -hd.y); pitch = math.atan2(hd.z, math.hypot(hd.x, hd.y))
        K(p.head, f, rot=(-max(-0.5, min(0.5, pitch)) * 0.6, 0, max(-0.9, min(0.9, yaw))))
    if finger: K(W["finger"], f, sc=(1, 1, 1))

def kp_ready(f):
    KP.at(f, (0, 29.2, KZ), 0.0)
    KP.leg(f, 0, 0, 0.22); KP.leg(f, 1, 0, -0.22)
    KP.arm(f, 0, -0.45, 0.75); KP.arm(f, 1, -0.45, -0.75); KP.look(f, 0, 0)
    KP.brows(f, "angry")

DIVE = dict(tilt=0.85, x=0.7, z=1.0) if not LOOK else dict(tilt=1.0, x=1.5, z=0.6)
def kp_dive(f, side=1, h=4.6):
    """side=+1: dives to +X (the kicker's right); the lead glove reaches for (side*7, h)"""
    KP.at(f, (side * DIVE["x"], 29.0, KZ + DIVE["z"]), 0.0)
    K(KP.root, f, rot=(0, side * DIVE["tilt"], 0))
    KP.leg(f, 0, 0, 0.22 + 0.25 * side); KP.leg(f, 1, 0, -0.22 + 0.25 * side)
    lead, other = (1, 0) if side > 0 else (0, 1)
    point(KP, f, (side * 7.5 * KF, 28.6, h), lead, head=False)
    point(KP, f, (side * 6.5 * KF, 28.6, h + 2.0), other, head=False)
    KP.look(f, -0.35 * side, 0)
    KP.brows(f, "angry")

def kp_glove(f, side):
    """world position of the glove on the diving side"""
    SC.frame_set(f); h = KP.hands[1 if side > 0 else 0]
    return h.matrix_world @ Vector((0, -0.27, -0.16))

def arc(o, f0, f1, p0, p1, h=0.0, hold_to=None):
    p0 = Vector(p0); p1 = Vector(p1); n = max(1, f1 - f0)
    for k in range(n + 1):
        t = k / n; p = p0.lerp(p1, t); p.z += 4 * h * t * (1 - t)
        K(o, f0 + k, tuple(p), rot=(t * 8, t * 3, 0))
    if hold_to: K(o, hold_to, tuple(p1))

def crowd_mood(f0, e, mood="worried", lookup=-0.3, mouth=0.5):
    for p in W["crowd"]:
        for f in (f0 - 1, e + 1):
            if f >= 0: p.brows(f, "flat"); p.look(f, 0, 0); p.smile(f, 1.0)
        for f in (f0, e):
            p.brows(f, mood); p.look(f, 0, lookup); p.smile(f, mouth)

def kick(p, f, side=1, back=6):
    """leg 1 swings: back at f-back, through at f, follow at f+4"""
    p.leg(f - back, 1, 0.9); p.leg(f, 1, -0.4); p.leg(f + 4, 1, -0.9)
    p.arm(f - back, 0, 0, 0.5); p.arm(f, 0, -0.6, 0.6); p.arm(f, 1, 0.4, -0.4)

# ------------------------------------------------------------------ shots
def s1a(f0, e):
    kp_ready(f0); kp_ready(e)
    cam(f0, e, (6.5, 5.5, 0.6), (-5, 28, 12.5), (5.4, 8.0, 0.9), (-5, 28, 12.0), 20, 21)

def s1b(f0, e):
    MAN.at(f0, PICK + (0,), math.pi); MAN.at(e, PICK + (0,), math.pi)
    MAN.brows(f0 + 6, "worried"); MAN.brows(e, "worried"); MAN.eyes(e, 1.2)
    kp_ready(f0); kp_ready(e); MAN.look(f0, 0, -0.25); MAN.look(e, 0, -0.35)
    bigarm(f0, e, (PICK[0], PICK[1], 1.85), gap=0.7)
    cam(f0, e, (0.9, 5.0, 2.1), (5.0, 6.4, 2.2), (1.3, 5.2, 2.1), (5.0, 6.4, 2.2), 26, 28)

def s2(f0, e):
    kp_ready(f0); kp_ready(e)
    MAN.at(f0, (-0.5, 14.6, 0), math.pi); MAN.at(e, (-0.5, 14.6, 0), math.pi)
    cam(f0, e, (1.3, 10.2, 1.5), KH((0, 26, 4.5)), (1.0, 11.6, 1.5), KH((0, 26, 4.8)), 26, 27)

def s3a(f0, e):
    kp_ready(f0); kp_ready(e)
    for f in (f0, e):
        MAN.at(f, (-0.5, 14.6, 0), math.pi); MAN.brows(f, "worried"); MAN.look(f, 0, -0.15)
    MAN.arm(f0, 0, 0, 0.1); MAN.arm(e, 0, 0, 0.25)
    cam(f0, e, (-4.8, 13.0, 1.7), (0, 15.6, 1.55), (-4.0, 13.4, 1.7), (0, 15.6, 1.55), 34, 36)

def s3b(f0, e):
    side = 1; fk = f0 + 12
    kp_dive(f0, side); kp_dive(e, side)
    MAN.walk(f0, fk - 2, (-0.6, 13.6, 0), (-0.35, 15.45, 0), step=4, amp=0.6, face=math.pi)
    kick(MAN, fk); MAN.at(e, (-0.35, 15.45, 0), math.pi); MAN.brows(e, "worried")
    g = kp_glove(fk + 14, side)
    K(BALL, f0, tuple(SPOT)); K(BALL, fk, tuple(SPOT))
    arc(BALL, fk, fk + 14, SPOT, g, 1.2)
    arc(BALL, fk + 14, e, g, (g.x - 1.5, g.y - 2.5, 0.15), 0.6)
    EV.append(("thud", (fk + 14) / FPS)); EV.append(("kick", fk / FPS))
    cam(f0, e, (-1.8, 9.6, 2.2), (2.0, 26, 4.8), (-1.5, 10.6, 2.3), (2.4, 26, 5.0), 24, 25)

def s4(f0, e):
    kp_ready(f0); kp_ready(e)
    K(W["bag"], f0, (-1.3, 14.9, 0.06), (0, 0, 0.4)); K(W["bag"], e, (-1.3, 14.9, 0.06), (0, 0, 0.4))
    cam(f0, e, (-3.2, 11.0, 0.7), (-0.6, 17.5, 0.9), (-2.6, 12.2, 0.75), (-0.6, 17.5, 0.9), 26, 28)

def s5a(f0, e):
    kp_ready(f0); kp_ready(e)
    cam(f0, e, (7.5, 6.5, 6.0), (-4.5, 28, 4.8), (8.5, 3.5, 7.0), (-4.5, 28, 4.8), 24, 24)

def s5b(f0, e):
    kp_ready(f0); kp_ready(e)
    cam(f0, e, (-10.0, 21.0, 2.5), (-11.5, 27.1, 2.45), (-10.8, 23.0, 2.45), (-11.5, 27.1, 2.45), 32, 34)

def s6(f0, e):
    kp_ready(f0); kp_ready(e)
    crowd_mood(f0, e, "worried", -0.35, 0.5)
    cam(f0, e, (-3.0, 12.2, 1.7), (-10.0, 8.5, 1.9), (-2.6, 12.2, 1.7), (-4.0, 7.0, 1.9), 28, 28)

def s7(f0, e):
    for i, k in enumerate(W["kids"]):
        x = -87 + i * 2.8; fk = f0 + 6 + 5 * i
        k.at(f0, (x, 4.0, 0), math.pi); k.at(e, (x, 4.0, 0), math.pi); kick(k, fk, back=5)
        b = W["kid_balls"][i]; p0 = (x, 4.55, 0.11)
        K(b, f0, p0); arc(b, fk, fk + 8, p0, (x + (i % 3 - 1) * 0.4, 8.35, 0.7), 0.4)
        arc(b, fk + 8, min(e, fk + 20), (x + (i % 3 - 1) * 0.4, 8.35, 0.7), (x, 6.6, 0.15), 0.3, hold_to=e)
    cam(f0, e, (-89.5, -1.5, 2.2), (-85, 6, 0.8), (-78.0, -1.5, 2.2), (-74.5, 6, 0.8), 26, 26)

def s8a(f0, e):
    cam(f0, e, (82.0, -10.5, 1.6), (86, -4.5, 4.4), (82.6, -9.2, 1.8), (86, -4.6, 4.6), 26, 28)

def s8b(f0, e):
    D_ = W["driver"]; x0 = 78.6
    D_.at(f0, (x0, -3.9, 0), math.pi / 2)
    for k in range(0, e - f0 + 1, 4):
        f = f0 + k; sg = 1 if (k // 4) % 2 else -1
        D_.at(f, (x0 + min(1.2, k * 0.02), -3.9, 0.05 * (k // 4 % 2)), math.pi / 2)
        D_.leg(f, 0, 0.45 * sg); D_.leg(f, 1, -0.45 * sg); D_.arm(f, 0, -0.5 * sg, 0.2); D_.arm(f, 1, 0.5 * sg, -0.2)
    D_.brows(f0, "angry"); D_.brows(e, "angry")
    cam(f0, e, (77.2, -9.6, 1.6), (79.6, -3.9, 1.1), (77.8, -8.8, 1.6), (80.0, -3.9, 1.1), 30, 32)

def s9(f0, e):
    B = W["barber"]; C = W["customer"]
    for f in (f0, e): C.at(f, (2.8, -77.0, 0.05), math.pi); C.sit(f)
    for k in range(0, e - f0 + 1, 6):
        f = f0 + k; point(B, f, (2.8, -77.0, 1.75 + (0.12 if (k // 6) % 2 else 0)), 1, head=(k == 0))
    cam(f0, e, (0.9, -82.3, 1.9), (0.8, -75.2, 2.7), (0.85, -81.7, 1.9), (0.75, -75.2, 2.7), 22, 23)

def s10a(f0, e):
    cam(f0, e, (7.5, 1.0, 1.5), (20, 10.5, 5.0), (7.8, 1.3, 1.6), (20, 10.5, 8.5), 22, 22)

def s10b(f0, e):
    P = PAINTER; lp = (18.2 + 4.2 * 0.12, 12.75, 4.2)
    P.at(f0, lp, math.pi / 2); P.at(e, lp, math.pi / 2)
    P.leg(f0, 0, -0.3); P.leg(e, 0, -0.3)
    tgt = Vector((19.9, 12.1, 6.6))
    for k in range(0, e - f0 + 1, 5):
        point(P, f0 + k, tgt + Vector((0, 0.25 * (1 if (k // 5) % 2 else -1), 0.15)), 1)
    cam(f0, e, (14.8, 8.6, 4.4), (19.4, 12.6, 6.0), (15.8, 9.6, 4.9), (19.4, 12.6, 6.0), 28, 30)

def s11(f0, e):
    P = PAINTER; ng = W["new_glove"]
    P.at(f0, (11.0, 3.6, -0.25), 0.9); P.at(e, (11.0, 3.6, -0.25), 0.9)
    P.leg(f0, 0, -1.4); P.leg(f0, 1, -1.4); P.leg(e, 0, -1.4); P.leg(e, 1, -1.4)
    for k in range(0, e - f0 + 1, 5): point(P, f0 + k, (12.0 + 0.2 * ((k // 5) % 2), 4.5, 0.1), 1)
    K(ng, f0, sc=0.001); K(ng, f0 + 4, sc=0.3); K(ng, e, sc=1.0)
    cam(f0, e, (8.0, -3.5, 7.0), (14.5, 5.0, 0.3), (7.4, -4.6, 8.6), (14.5, 5.0, 0.3), 24, 24)

THEO_SPOT = (-12.0, -14.0, 0)
def s12a(f0, e):
    THEO.at(f0, THEO_SPOT, 0.0); THEO.at(e, THEO_SPOT, 0.0)
    THEO.brows(f0, "sly"); THEO.brows(e, "sly"); THEO.smile(f0, 1.6); THEO.smile(e, 1.8); THEO.look(e, 0.15, 0)
    cam(f0, e, (-12.0, -16.6, 1.45), (-12.0, -14.0, 1.32), (-12.0, -16.0, 1.42), (-12.0, -14.0, 1.32), 40, 42)

def s12b(f0, e):
    THEO.at(f0, THEO_SPOT, math.pi); THEO.at(e, THEO_SPOT, math.pi)
    THEO.arm(f0, 0, 0, 0.3); THEO.arm(e, 0, 0, 0.6); THEO.arm(e, 1, 0, -0.6)
    for p, x in ((W["kid_a"], -13.3), (W["kid_b"], -10.8)):
        loc = (x, -17.3, 0)
        p.at(f0, loc, math.atan2(-12.0 - x, -(-14.0 + 17.3))); p.at(e, loc, math.atan2(-12.0 - x, -(-14.0 + 17.3)))
        point(p, f0 + 4, (-12, -14, 1.0), 0 if x < -12 else 1, True); point(p, e, (-12, -14, 1.1), 0 if x < -12 else 1, True)
        p.brows(e, "angry")
    cam(f0, e, (-12.9, -11.3, 1.7), (-12.0, -17.3, 0.8), (-12.7, -11.9, 1.6), (-12.0, -17.3, 0.8), 30, 32)

def s13a(f0, e):
    THEO.at(f0, THEO_SPOT, -0.35); THEO.at(e, THEO_SPOT, -0.35)
    THEO.smile(f0, 1.5); THEO.smile(e, 1.7); THEO.brows(f0, "sly"); THEO.brows(e, "sly")
    THEO.eyes(f0 + 8, 1.0); THEO.eyes(f0 + 11, 1.0)
    K(THEO.eye_l[1], f0 + 13, sc=(0.085, 0.04, 0.012)); K(THEO.eye_l[1], e, sc=(0.085, 0.04, 0.012))
    cam(f0, e, (-10.6, -16.1, 1.35), (-12.0, -14.0, 1.28), (-10.9, -15.6, 1.35), (-12.0, -14.0, 1.28), 38, 40)

def s13b(f0, e):
    THEO.at(f0, (-60.0, -81.05, 0), math.pi); THEO.at(e, (-60.0, -81.05, 0), math.pi)
    THEO.arm(f0, 0, -0.9, 0.15); THEO.arm(e, 0, -1.0, 0.15); THEO.brows(f0, "sly"); THEO.brows(e, "sly"); THEO.smile(e, 1.5)
    for k, c in enumerate(W["cards_sleeve"]):
        c.parent = THEO.arms[0]
        K(c, f0 - 1, sc=0.001); K(c, e + 1, sc=0.001)
        K(c, f0, (-0.112, -0.02 + k * 0.03, -0.36 - k * 0.04), (0, -math.pi / 2, 0.25 * (k - 1)), 1.0); K(c, e, sc=1.0)
    W["kid_b"].at(f0, (-60.0, -78.8, 0), 0.0); W["kid_b"].at(e, (-60.0, -78.8, 0), 0.0)
    cam(f0, e, (-58.3, -81.3, 0.9), (-59.65, -80.6, 0.72), (-58.6, -81.1, 0.85), (-59.65, -80.6, 0.72), 32, 36)

def s13c(f0, e):
    for i, r in enumerate(W["runners"]):
        r.walk(f0, e, (-96 - i * 1.6, 45.5 + i * 3, 0), (-86 - i * 1.6, 45.5 + i * 3, 0), step=4, amp=0.8)
    cam(f0, e, (-94, 38, 1.4), (-92, 48, 0.8), (-86, 38, 1.4), (-84, 48, 0.8), 26, 26)

def s13d(f0, e):
    THEO.at(f0, (-92.55, -6.95, 0), math.pi); THEO.at(e, (-92.55, -6.95, 0), math.pi)
    K(THEO.root, f0 + 6, rot=(0, 0.25, math.pi)); K(THEO.root, e, rot=(0, 0.28, math.pi))
    THEO.look(f0 + 6, -0.6, 0.3); THEO.look(e, -0.6, 0.3); THEO.brows(e, "sly")
    W["kid_a"].at(f0, (-91.45, -6.95, 0), math.pi); W["kid_a"].at(e, (-91.45, -6.95, 0), math.pi); W["kid_a"].look(e, 0, 0.3)
    cam(f0, e, (-92.0, -9.6, 1.65), (-92.0, -6.4, 0.95), (-92.0, -9.1, 1.6), (-92.0, -6.4, 0.95), 30, 32)

def s13e(f0, e):
    fx = int(round(wt(13, 11) * FPS))
    BK = W["bike"]; x0, x1 = -78.5, -64.0
    xc = -70.0; fc = fx + 4   # the bike breaks the tape on "bike"
    def bx(f): return x0 + (xc - x0) * (f - f0) / max(1, fc - f0)
    for f in (f0, e):
        x = bx(f); K(BK, f, (x, 50, 0)); THEO.at(f, (x + 0.05, 50, 0.42), math.pi / 2)
        THEO.leg(f, 0, -1.2); THEO.leg(f, 1, -1.0); THEO.arm(f, 0, -1.3, 0); THEO.arm(f, 1, -1.3, 0)
        THEO.smile(f, 1.7); THEO.brows(f, "sly")
    for i, r in enumerate(W["runners"]):
        r.walk(f0, e, (bx(f0) - 6 - i * 1.4, 46 + i * 3.2, 0), (bx(e) - 6.5 - i * 1.4, 46 + i * 3.2, 0), step=4, amp=0.8)
        r.brows(e, "worried")
    for t, side in zip(W["tape"], (-1, 1)):
        K(t, f0, (-70, 50 + side * 3.25, 1.1), (0, 0, 0)); K(t, fc, (-70, 50 + side * 3.25, 1.1), (0, 0, 0))
        K(t, min(e, fc + 8), (-69.0, 50 + side * 4.8, 0.9), (0, 0, -side * 0.9)); K(t, e, (-68.8, 50 + side * 4.9, 0.8), (0, 0, -side * 1.0))
    cam(f0, e, (-68.0, 45.0, 1.3), (-72.5, 50, 0.9), (-67.8, 45.2, 1.3), (-69.5, 50, 0.9), 26, 26)

def s14a(f0, e):
    THEO.at(f0, (-70.0, -6.15, -0.12), 0.0); THEO.at(e, (-70.0, -6.15, -0.12), 0.0); THEO.sit(f0); THEO.sit(e)
    THEO.brows(f0, "worried"); THEO.brows(e, "worried"); THEO.look(f0, 0, 0.2); THEO.look(e, 0.4, 0.15); THEO.smile(e, 0.6)
    for i in range(3):
        k = W["kids"][i]; k.walk(f0, e, (-80 + i * 1.4, -13 + i, 0), (-81 + i * 1.4, -12 + i, 0), step=6, amp=0.4)
    cam(f0, e, (-68.0, -10.4, 1.5), (-70.6, -6.0, 0.9), (-68.5, -9.6, 1.4), (-70.6, -6.0, 0.9), 30, 32)

GOAL_G = (86.0, -76.35, 0)
def s14b(f0, e):
    GD.at(f0, GOAL_G, 0.0); GD.at(e, GOAL_G, 0.0); GD.smile(f0, 1.4); GD.smile(e, 1.6)
    for k in range(0, e - f0 + 1, 6):
        GD.arm(f0 + k, 1, 0, -2.5 - 0.3 * ((k // 6) % 2))
    cam(f0, e, (84.6, -83.0, 1.5), (86.0, -76.3, 1.3), (85.0, -81.6, 1.5), (86.0, -76.3, 1.3), 30, 32)

def s15a(f0, e):
    fk = f0 + 9
    GD.at(f0, GOAL_G, 0.0); GD.at(e, GOAL_G, 0.0)
    THEO.at(f0, (86.0, -80.6, 0), math.pi); THEO.at(e, (86.0, -80.4, 0), math.pi); kick(THEO, fk, back=6)
    GD.arm(fk, 0, -0.5, 0.4); GD.arm(fk, 1, -0.5, -0.4)
    GD.arm(fk + 10, 0, -1.35, -0.2); GD.arm(fk + 10, 1, -1.35, 0.2); GD.arm(e, 0, -1.35, -0.2); GD.arm(e, 1, -1.35, 0.2)
    GD.smile(e, 1.6)
    b0 = (86.0, -80.0, 0.15); b1 = (86.0, -76.95, 1.05)
    K(BALL2, f0, b0); arc(BALL2, fk, fk + 10, b0, b1, 0.3, hold_to=e)
    EV.append(("kick", fk / FPS))
    cam(f0, e, (82.0, -82.6, 1.5), (86.0, -78.4, 0.9), (82.3, -82.2, 1.5), (86.0, -78.4, 0.9), 28, 28)

def s15b(f0, e):
    T = (86.5, -78.4, 0); G = (85.65, -78.05, 0)
    THEO.at(f0, T, -0.15); THEO.at(e, T, -0.15); THEO.brows(f0, "angry"); THEO.brows(e, "angry"); THEO.smile(e, 0.6)
    GD.at(f0, G, 0.5); GD.at(e, G, 0.5); GD.smile(f0, 1.5); GD.smile(e, 1.6)
    for k in range(0, e - f0 + 1, 5):
        point(GD, f0 + k, (T[0] + 0.08 * (1 if (k // 5) % 2 else -1), T[1], 1.5), 1, head=(k == 0))
    BALL2.location = (86.0, -76.95, 0.11); K(BALL2, f0, (86.6, -76.9, 0.15)); K(BALL2, e, (86.6, -76.9, 0.15))
    cam(f0, e, (85.7, -81.4, 1.45), (86.1, -78.2, 1.35), (85.8, -80.7, 1.45), (86.1, -78.2, 1.35), 34, 36)

def s16a(f0, e):
    kp_ready(f0); kp_ready(e)
    GD.at(f0, PICK + (0,), math.pi); GD.at(e, PICK + (0,), math.pi); GD.look(f0, 0, -0.2); GD.look(e, 0, -0.2)
    cam(f0, e, (14.0, -4.0, 13.0), (-8.0, 25.0, 12.0), (12.5, -5.5, 13.5), (-8.5, 25.0, 13.0), 24, 24)

def s16b(f0, e):
    kp_ready(f0); kp_ready(e)
    GD.at(f0, PICK + (0,), math.pi); GD.at(e, PICK + (0,), math.pi); GD.look(f0, 0, -0.35); GD.look(e, 0, -0.4)
    GD.brows(f0, "worried"); GD.brows(e, "worried"); GD.smile(e, 0.7)
    bigarm(f0, e, (PICK[0], PICK[1], 1.9), gap=0.7)
    cam(f0, e, (0.9, 5.0, 2.1), (5.0, 6.4, 2.2), (1.3, 5.2, 2.1), (5.0, 6.4, 2.2), 26, 28)

def s17a(f0, e):
    kp_ready(f0); kp_ready(e)
    GD.at(f0, (0.35, 14.5, 0), math.pi); GD.at(e, (0.35, 14.5, 0), math.pi); GD.smile(f0, 1.4); GD.smile(e, 1.5)
    THEO.at(f0, (1.05, 14.55, 0.08), math.pi + math.pi / 2); THEO.at(e, (1.0, 14.55, 0.1), math.pi + math.pi / 2)
    THEO.look(f0, 0.0, -0.2); THEO.look(e, 0.0, -0.25); THEO.brows(f0, "sly"); THEO.brows(e, "sly")
    THEO.arm(f0, 0, -1.2, -0.6); THEO.arm(e, 0, -1.3, -0.6)
    for k in range(0, e - f0, 8): THEO.smile(f0 + k, 0.6 if (k // 8) % 2 else 1.3)
    cam(f0, e, (1.6, 17.9, 1.6), (0.55, 14.5, 1.35), (1.3, 17.4, 1.55), (0.55, 14.5, 1.35), 34, 36)

def s17b(f0, e):
    kp_ready(f0); kp_ready(e)
    GD.at(f0, (0.35, 14.5, 0), math.pi); GD.at(e, (0.35, 14.5, 0), math.pi); GD.smile(f0, 1.6); GD.smile(e, 1.6)
    THEO.at(f0, (1.05, 14.55, 0), math.pi); THEO.at(e, (1.05, 14.55, 0), math.pi); THEO.brows(f0, "worried"); THEO.brows(e, "worried")
    for k in range(0, e - f0 + 1, 5):
        point(GD, f0 + k, (1.05 + 0.08 * (1 if (k // 5) % 2 else -1), 14.6, 1.55), 0, head=(k == 0))
    cam(f0, e, (-0.6, 17.6, 1.55), (0.6, 14.5, 1.3), (-0.4, 17.1, 1.5), (0.6, 14.5, 1.3), 32, 34)

GD_SPOT = (-0.35, 15.3, 0)
def s18a(f0, e):
    kp_ready(f0); kp_ready(e)
    GD.at(f0, GD_SPOT, math.pi); GD.at(e, GD_SPOT, math.pi)
    GD.look(f0, 0, 0); GD.look(f0 + 6, 0.9, 0); GD.look(e, 0.9, 0)
    cam(f0, e, (0.9, 11.4, 1.9), (-1.0, 22, 2.8), (0.7, 12.0, 1.9), (-1.2, 22, 2.8), 28, 29)

def s18b(f0, e):
    fk = f0 + 7; side = -1
    kp_ready(f0); kp_ready(fk); kp_dive(fk + 5, side); kp_dive(e, side)
    GD.at(f0, GD_SPOT, math.pi); GD.at(e, GD_SPOT, math.pi); GD.look(f0, 0.5, 0); kick(GD, fk, back=6); GD.look(e, 0.3, 0)
    g = kp_glove(fk + 13, side)
    K(BALL, f0, tuple(SPOT)); K(BALL, fk, tuple(SPOT)); arc(BALL, fk, fk + 13, SPOT, g, 0.5, hold_to=e)
    EV.append(("kick", fk / FPS)); EV.append(("whoosh", (fk + 1) / FPS))
    cam(f0, e, (1.4, 10.6, 2.0), (-1.5, 26, 3.5), (1.2, 11.4, 2.0), (-2.0, 26, 3.5), 25, 26)

def s18c(f0, e):
    side = -1; kp_dive(f0, side); kp_dive(e, side)
    g = kp_glove(f0, side); K(BALL, f0, tuple(g)); K(BALL, e, tuple(g))
    GD.at(f0, GD_SPOT, math.pi); GD.at(e, GD_SPOT, math.pi)
    EV.append(("thud", f0 / FPS + 0.02))
    cam(f0, e, (g.x + 2.0, g.y - 4.4, g.z - 0.4), tuple(g), (g.x + 1.6, g.y - 3.6, g.z - 0.3), tuple(g), 30, 32)

def s19(f0, e):
    light(f0, e, night=True)
    fg = W["fence_glove"]
    MUM.at(f0, (77.75, -73.2, 0), math.pi); MUM.at(e, (77.75, -73.2, 0), math.pi)
    for k in range(0, e - f0 + 1, 5):
        point(MUM, f0 + k, (78.9 + 0.25 * (1 if (k // 5) % 2 else -1), -72.2, 1.1 + 0.2 * ((k // 10) % 2)), 0, head=(k == 0))
    K(fg, f0, sc=0.15); K(fg, e, sc=1.0)
    cam(f0, e, (79.6, -78.6, 1.6), (78.6, -72.4, 1.15), (79.4, -77.4, 1.55), (78.6, -72.4, 1.15), 28, 30)

ROOF = (-11.0, 30.35, 15.95)
def s20a(f0, e):
    kp_ready(f0); kp_ready(e)
    THEO.at(f0, ROOF, 0.15); THEO.at(e, ROOF, 0.15); THEO.sit(f0); THEO.sit(e); THEO.look(f0, -0.3, 0.2); THEO.look(e, -0.45, 0.25)
    cam(f0, e, (-13.6, 31.6, 18.6), KH((-1.0, 22.0, 6.0)), (-13.4, 31.2, 18.4), KH((-1.0, 22.0, 5.6)), 26, 27)

def s20b(f0, e):
    kp_ready(f0); kp_ready(e)
    cam(f0, e, KM((1.1, 21.0, 6.3)), KM((0, 28.6, 7.15)), KM((0.8, 22.6, 6.6)), KM((0, 28.6, 7.15)), 34, 36)

def s21a(f0, e):
    kp_ready(f0); kp_ready(e)
    THEO.at(f0, (-0.28, 15.35, 0), math.pi); THEO.at(e, (-0.28, 15.35, 0), math.pi)
    THEO.leg(f0, 1, 0.8); THEO.leg(e, 1, -0.15); THEO.arm(f0, 0, -0.2, 0.5); THEO.arm(e, 0, -0.5, 0.6)
    K(BALL, f0, tuple(SPOT)); K(BALL, e, tuple(SPOT))
    cam(f0, e, (1.7, 14.0, 0.45), (0.0, 16.2, 0.5), (1.5, 14.3, 0.45), (0.0, 16.2, 0.5), 26, 28)

def s21b(f0, e):
    side = 1; fk = f0 + 1
    kp_ready(f0); kp_dive(fk + 4, side); kp_dive(e, side)
    THEO.at(f0, (-0.28, 15.35, 0), math.pi); THEO.at(e, (-0.28, 15.35, 0), math.pi)
    THEO.leg(f0, 1, -0.2); THEO.leg(e, 1, -0.9)
    g = kp_glove(fk + 11, side); K(BALL, f0, tuple(SPOT)); arc(BALL, fk, fk + 11, SPOT, g, 0.8, hold_to=e)
    EV.append(("kick", fk / FPS)); EV.append(("thud", (fk + 11) / FPS))
    cam(f0, e, (-2.2, 9.6, 2.6), KH((2.0, 26, 4.2)), (-2.0, 10.4, 2.6), KH((2.2, 26, 4.4)), 24, 25)

def s21c(f0, e):
    side = -1; fk = f0 + 3; K_ = W["kid_a"]
    kp_ready(f0); kp_ready(fk); kp_dive(fk + 4, side); kp_dive(e, side)
    K_.at(f0, (0.3, 15.2, 0), math.pi); K_.at(e, (0.3, 15.2, 0), math.pi); kick(K_, fk, back=3)
    g = kp_glove(fk + 10, side); K(BALL, f0, tuple(SPOT)); arc(BALL, fk, fk + 10, SPOT, g, 0.5, hold_to=e)
    EV.append(("thud", (fk + 10) / FPS))
    cam(f0, e, (-11.0, 16.0, 6.0), (-3.0, 28.5, 3.0), (-10.6, 16.6, 5.9), (-3.0, 28.5, 3.0), 24, 24)

LIB = (-80.0, -80.35, -0.1)
def s22a(f0, e):
    THEO.at(f0, LIB, math.pi); THEO.at(e, LIB, math.pi); THEO.sit(f0); THEO.sit(e)
    THEO.arm(f0, 0, -1.1, 0.1); THEO.arm(f0, 1, -1.1, -0.1); THEO.arm(e, 0, -1.1, 0.1); THEO.arm(e, 1, -1.1, -0.1)
    THEO.look(f0, 0, 0.45); THEO.look(e, 0, 0.5); THEO.eyes(e, 1.25)
    cam(f0, e, (-82.4, -83.2, 2.1), (-80.0, -79.6, 0.95), (-82.0, -82.4, 2.0), (-80.0, -79.6, 0.95), 28, 30)

def s22b(f0, e):
    THEO.at(f0, LIB, math.pi); THEO.at(e, LIB, math.pi); THEO.sit(f0); THEO.sit(e)
    cam(f0, e, (-80.15, -79.55, 2.75), (-80.2, -79.12, 0.96), (-80.17, -79.45, 2.35), (-80.2, -79.12, 0.96), 32, 34)

def s23a(f0, e):
    for o in W["studio"]: K(o, f0, sc=1.0); K(o, e, sc=1.0)
    for k in range(0, e - f0 + 1, 8): K(W["rec"], f0 + k, sc=((0.12, 0.06, 0.12) if (k // 8) % 2 == 0 else (0.001,) * 3))
    cam(f0, e, (-78.4, 87.2, 3.3), (-80.0, 91.2, 3.0), (-78.9, 88.4, 3.15), (-80.0, 91.2, 3.0), 30, 32)

def s23b(f0, e):
    for o in W["studio"]: K(o, f0, sc=1.0); K(o, e, sc=1.0)
    K(W["film"], f0, (-77.5, 89.5, 1.0)); K(W["film"], e, (-82.5, 89.5, 1.0))
    cam(f0, e, (-80.0, 87.1, 1.0), (-80.0, 89.5, 1.0), (-80.0, 87.3, 1.0), (-80.0, 89.5, 1.0), 30, 30)

def s23c(f0, e):
    kp_ready(f0); kp_ready(e)
    for k in range(0, e - f0 + 1, 10):
        KP.eyes(f0 + k, 1.0, 0.03 * (1 if (k // 10) % 2 else -1))
    cam(f0, e, KM((0.35, 25.2, 7.2)), KM((0, 28.4, 7.15)), KM((0.3, 25.9, 7.2)), KM((0, 28.4, 7.15)), 32, 34)

def s24(f0, e):
    fw = int(round((wt(24, 3) - 0.0) * FPS))
    THEO.at(f0, THEO_SPOT, 0.0); THEO.at(e, THEO_SPOT, 0.0)
    THEO.eyes(f0, 1.0); THEO.eyes(fw, 1.0); THEO.eyes(fw + 6, 0.42); THEO.eyes(e, 0.42)
    THEO.brows(f0, "flat"); THEO.brows(fw, "flat"); THEO.brows(fw + 6, "angry"); THEO.brows(e, "angry")
    THEO.smile(fw + 6, 0.7); THEO.smile(e, 0.7)
    cam(f0, e, (-12.0, -15.95, 1.42), (-12.0, -14.0, 1.33), (-12.0, -15.5, 1.41), (-12.0, -14.0, 1.33), 40, 44)

def s25a(f0, e):
    kp_ready(f0); kp_ready(e)
    cam(f0, e, (-13.8, 13.5, 16.0), (-18.5, 25.9, 21.0), (-14.6, 15.8, 17.6), (-18.5, 25.9, 21.0), 30, 32)

SIS_P = PICK + (0,)
THEO_P = (PICK[0] + 0.95, PICK[1] - 0.2, 0)
def s25b(f0, e):
    kp_ready(f0)
    for f in (f0 + 6, e): kp_ready(f); point(KP, f, (SIS_P[0], SIS_P[1], 0.8), 1, True, True)
    SIS.at(f0, SIS_P, math.pi); SIS.at(e, SIS_P, math.pi); SIS.look(e, 0, -0.4); SIS.brows(e, "worried")
    THEO.at(f0, THEO_P, math.pi); THEO.at(e, THEO_P, math.pi); THEO.look(e, 0, -0.3); THEO.brows(e, "worried")
    cam(f0, e, (7.6, 12.6, 4.6), (SIS_P[0], SIS_P[1], 0.7), (7.3, 11.6, 4.2), (SIS_P[0], SIS_P[1], 0.7), 30, 32)

def s26a(f0, e):
    kp_ready(f0); kp_ready(e)
    SIS.at(f0, SIS_P, math.pi); SIS.at(e, SIS_P, math.pi); SIS.brows(f0, "worried"); SIS.brows(e, "worried"); SIS.look(e, 0, -0.25)
    THEO.walk(f0, f0 + 12, THEO_P, (PICK[0] + 0.05, PICK[1] + 0.95, 0), step=6, amp=0.5)
    THEO.at(f0 + 12, (PICK[0] + 0.05, PICK[1] + 0.95, 0), math.pi); THEO.at(e, (PICK[0] + 0.05, PICK[1] + 0.95, 0), math.pi)
    THEO.arm(f0 + 12, 0, 0, 0.5); THEO.arm(e, 0, 0, 0.55); THEO.arm(e, 1, 0, -0.55); THEO.brows(e, "angry")
    cam(f0, e, (PICK[0] - 0.9, PICK[1] + 4.6, 1.25), (PICK[0] + 0.1, PICK[1] + 0.4, 0.95), (PICK[0] - 0.7, PICK[1] + 4.0, 1.2),
        (PICK[0] + 0.1, PICK[1] + 0.4, 0.95), 30, 32)
    for p in W["crowd"]:
        pass

def s26b(f0, e):
    kp_ready(f0); kp_ready(e)
    SIS.at(f0, SIS_P, math.pi); SIS.at(e, SIS_P, math.pi)
    THEO.at(f0, (PICK[0] + 0.05, PICK[1] + 0.95, 0), math.pi); THEO.at(e, (PICK[0] + 0.05, PICK[1] + 0.95, 0), math.pi)
    crowd_mood(f0, e, "worried", -0.1, 0.4)
    EV.append(("hush", f0 / FPS - 0.2))
    cam(f0, e, (-16.0, -6.0, 12.0), (2.0, 16.0, 1.0), (-14.5, -4.0, 11.0), (2.0, 16.0, 1.0), 26, 27)

TH_RUN0 = (-1.2, 9.8, 0); TH_KICK = (-0.3, 15.3, 0)
def s27a(f0, e):
    kp_ready(f0); kp_ready(e)
    THEO.walk(f0, e, TH_RUN0, (-0.45, 13.9, 0), step=5, amp=0.85, face=math.pi)
    THEO.brows(f0, "angry"); THEO.brows(e, "angry")
    K(BALL, f0, tuple(SPOT)); K(BALL, e, tuple(SPOT))
    cam(f0, e, (-1.9, 6.4, 1.5), (0.0, 26, 3.5), (-1.3, 9.8, 1.4), (0.0, 26, 3.5), 26, 27)

def s27b(f0, e):
    kp_ready(f0); kp_ready(e)
    crowd_mood(f0, e, "worried", -0.05, 0.25)
    cam(f0, e, (-5.6, 11.6, 1.75), (-7.8, 7.8, 1.75), (-5.4, 11.2, 1.75), (-8.5, 7.6, 1.75), 32, 34)

def s28(f0, e):
    kp_ready(f0); kp_ready(f0 + 3); kp_dive(f0 + 10, 1); kp_dive(e, 1)
    THEO.at(f0, (-0.4, 14.6, 0), math.pi); THEO.at(e, (-0.32, 15.2, 0), math.pi)
    THEO.leg(f0, 1, 0.6); THEO.leg(e, 1, 1.0); THEO.leg(e, 0, -0.2); THEO.arm(e, 0, 0, 0.7); THEO.arm(e, 1, 0, -0.7)
    K(BALL, f0, tuple(SPOT)); K(BALL, e, tuple(SPOT))
    EV.append(("whoosh", (f0 + 1) / FPS))
    cam(f0, e, (-1.3, 6.6, 3.0), KH((4.5 if LOOK else 1.8, 26, 4.2)), (-1.2, 7.3, 3.0), KH((4.5 if LOOK else 1.8, 26, 4.2)), 21 if LOOK else 23, 21 if LOOK else 23)

def s29a(f0, e):
    kp_dive(f0, 1); kp_dive(e, 1); fk = f0 + 12
    THEO.walk(f0, fk - 4, (-0.3, 13.7, 0), (-0.3, 15.15, 0), step=4, amp=0.9, face=math.pi)
    THEO.leg(fk - 4, 1, 1.0); THEO.leg(fk, 1, -0.2); THEO.leg(e, 1, -1.1); THEO.leg(e, 0, 0.15)
    THEO.arm(fk, 0, -0.5, 0.8); THEO.arm(e, 0, -0.7, 0.9); THEO.arm(e, 1, 0.5, -0.6)
    THEO.at(fk, (-0.3, 15.2, 0), math.pi); THEO.at(e, (-0.3, 15.25, 0.05), math.pi); THEO.brows(e, "sly")
    K(BALL, f0, tuple(SPOT)); K(BALL, fk, tuple(SPOT)); arc(BALL, fk, e, SPOT, (0, 16.7, 0.95), 0.15)
    EV.append(("kick", fk / FPS))
    cam(f0, e, (-4.6, 15.0, 0.95), (0.0, 15.5, 0.85), (-4.2, 15.2, 0.95), (0.0, 15.8, 0.95), 30, 31)

def s29b(f0, e):
    kp_dive(f0, 1); kp_dive(e, 1); K(W["ring"], f0, sc=0.001); K(W["ring"], e, sc=0.001)
    K(KP.head, f0, rot=(0.15, 0, -0.55)); K(KP.head, e, rot=(0.2, 0, -0.85))
    KP.eyes(f0, 1.15, -0.035); KP.eyes(e, 1.35, -0.045); KP.brows(f0, "worried"); KP.brows(e, "worried")
    THEO.at(f0, (-0.3, 15.0, 0), math.pi); THEO.at(e, (-0.3, 15.0, 0), math.pi); THEO.leg(f0, 1, -0.3); THEO.leg(e, 1, -0.3)
    K(BALL, f0, (0.0, 17.2, 1.15), (0, 0, 0)); K(BALL, e, (0.0, 19.2, 2.25), (1.2, 0.4, 0))
    if LOOK:
        THEO.at(f0, (-0.3, 13.8, 0), math.pi); THEO.at(e, (-0.3, 13.8, 0), math.pi)     # out from under the low camera
        hd = wpos(KP.head, (f0 + e) // 2) + Vector((0, 0, 0.23 * KF * 4.2 * 0.5))
        b0 = Vector((0.0, 18.2, 1.7)); aim = b0.lerp(hd, 0.5)
        print("S29B head", tuple(round(v, 2) for v in hd))
        cam(f0, e, (-1.9, 15.4, 0.55), tuple(aim), (-1.8, 15.7, 0.6), tuple(aim + Vector((0, 0, 0.1))), 18, 19)
    else: cam(f0, e, (0.45, 15.9, 0.45), (0.4, 24.0, 3.0), (0.42, 16.2, 0.5), (0.4, 24.0, 3.1), 22, 23)

def s17c(f0, e):
    s17a(f0, e)
    cam(f0, e, (0.2, 16.6, 1.75), (0.35, 14.5, 1.62), (0.25, 16.2, 1.72), (0.35, 14.5, 1.62), 40, 42)

def s22c(f0, e):
    s22b(f0, e)
    cam(f0, e, (-80.2, -79.4, 2.1), (-80.22, -79.12, 0.96), (-80.2, -79.35, 1.95), (-80.22, -79.12, 0.96), 26, 27)

def s24b(f0, e):
    kp_ready(f0); kp_ready(e)
    KP.eyes(f0, 1.0, 0.0); KP.eyes(f0 + 6, 1.0, -0.035); KP.eyes(f0 + 14, 1.0, 0.035); KP.eyes(e, 1.0, 0.035)
    cam(f0, e, KM((-0.6, 25.6, 7.0)), KM((0, 28.4, 7.15)), KM((-0.45, 26.2, 7.05)), KM((0, 28.4, 7.15)), 30, 33)

SHOTS = [
    (0.0, s1a), (S(1, 7), s1b), (S(2), s2), (S(3), s3a), (S(3, 3), s3b), (S(4), s4), (S(5), s5a), (S(5, 4), s5b), (S(6), s6),
    (S(7), s7), (S(8), s8a), (S(8, 3), s8b), (S(9), s9), (S(10), s10a), (S(10, 4), s10b), (S(11), s11),
    (S(12), s12a), (S(12, 2), s12b), (S(13), s13a), (S(13, 3), s13b), (S(13, 4), s13c), (S(13, 5), s13d), (S(13, 6), s13e),
    (S(14), s14a), (S(14, 6), s14b), (S(15), s15a), (S(15, 5), s15b), (S(16), s16a), (S(16, 2), s16b),
    (S(17), s17a), (S(17, 3), s17c), (S(17, 7), s17b), (S(18), s18a), (S(18, 3), s18b), (S(18, 6), s18c), (S(19), s19),
    (S(20), s20a), (S(20, 5), s20b), (S(21), s21a), (S(21, 9), s21b), (S(21, 12), s21c), (S(22), s22a), (S(22, 6), s22b), (S(22, 7), s22c),
    (S(23), s23a), (S(23, 2), s23b), (S(23, 5), s23c), (S(24), s24), (S(24, 4), s24b), (S(25), s25a), (S(25, 5), s25b), (S(26), s26a),
    (S(26, 5), s26b), (S(27), s27a), (S(27, 8), s27b), (S(28), s28), (S(29), s29a), (S(29, 4), s29b),
]
EV = []
NFRAMES = int(round(END_T * FPS))

def build_anim():
    rng = []
    for i, (t, fn) in enumerate(SHOTS):
        f0 = int(round(t * FPS)); f1 = int(round(SHOTS[i + 1][0] * FPS)) if i + 1 < len(SHOTS) else NFRAMES
        rng.append((f0, f1, fn))
    for f0, f1, fn in rng:
        e = f1 - 1
        rest_all(f0); rest_all(e); light(f0, e)
        fn(f0, e)
    # every key eases in and out (per segment, so a cut never drags the next shot)
    for o in bpy.data.objects:
        ad = o.animation_data
        if ad and ad.action:
            for fc in ad.action.fcurves:
                for kp in fc.keyframe_points: kp.interpolation = "SINE"; kp.easing = "EASE_IN_OUT"
    for idb in (CAM.data, W["sun"], W["porch"]):
        ad = idb.animation_data
        if ad and ad.action:
            for fc in ad.action.fcurves:
                for kp in fc.keyframe_points: kp.interpolation = "SINE"; kp.easing = "EASE_IN_OUT"
    return rng

def setup_render(scale=1.0, samples=5):
    if LOOK:
        look.setup_look(scale, samples, dof=False); SC.render.fps = FPS
        CAM.data.shift_y = -0.085
        return
    r = SC.render; r.engine = "BLENDER_EEVEE"
    r.resolution_x = int(1080 * scale); r.resolution_y = int(1920 * scale); r.resolution_percentage = 100
    r.fps = FPS; r.image_settings.file_format = "JPEG"; r.image_settings.quality = 93
    ee = SC.eevee; ee.taa_render_samples = samples; ee.use_soft_shadows = False; ee.use_gtao = False
    ee.shadow_cascade_size = "1024"; ee.shadow_cube_size = "512"; ee.use_shadow_high_bitdepth = False
    sun = W["sun"]; sun.shadow_cascade_count = 3; sun.shadow_cascade_max_distance = 70; sun.shadow_cascade_exponent = 0.75
    for o in list(bpy.data.objects):
        if o.name in ("Cube", "Light", "Camera"): bpy.data.objects.remove(o)
    SC.view_settings.view_transform = "Standard"; SC.view_settings.look = "Medium Contrast"; SC.view_settings.exposure = -0.1

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:]
    rng = build_anim()
    print("CLEARED", clear_sightlines())
    json.dump({"shots": [(f0, f1, fn.__name__) for f0, f1, fn in rng], "events": EV, "nframes": NFRAMES, "end_t": END_T},
              open(os.environ.get("V46_SHOTS", WORK + "/shots.json"), "w"), indent=0)
    if a[0] == "list":
        for f0, f1, fn in rng: print(fn.__name__, f0, f1, round((f1 - f0) / FPS, 2))
    elif a[0] == "preview":
        out = a[1]; os.makedirs(out, exist_ok=True); setup_render(float(a[2]) if len(a) > 2 else 0.33, 4)
        only = a[3].split(",") if len(a) > 3 else None
        for f0, f1, fn in rng:
            if only and fn.__name__ not in only: continue
            for tag, f in (("a", f0 + 2), ("b", (f0 + f1) // 2), ("c", f1 - 2)):
                if tag != "b" and not os.environ.get("ALL3"): continue
                SC.frame_set(f); SC.render.filepath = f"{out}/{f:05d}_{fn.__name__}_{tag}.jpg"; bpy.ops.render.render(write_still=True)
    elif a[0] == "frames":
        out = a[1]; os.makedirs(out, exist_ok=True); setup_render(float(os.environ.get("RSCALE", "0.75")), int(os.environ.get("RSAMPLES", "2")))
        for f in range(int(a[2]), int(a[3])):
            p = f"{out}/f{f:05d}.jpg"
            if os.path.exists(p): continue
            SC.frame_set(f); SC.render.filepath = p; bpy.ops.render.render(write_still=True)
    elif a[0] == "render":
        out = a[1]; s, en = int(a[2]), int(a[3]); os.makedirs(out, exist_ok=True)
        setup_render(float(os.environ.get("RSCALE", "0.75")), int(os.environ.get("RSAMPLES", "2")))
        STEP = int(os.environ.get("RSTEP", "1"))
        BLK = 90
        for b0 in range(s, en, BLK):
            b1 = min(en, b0 + BLK); seg = f"{out}/seg_{b0:05d}.mp4"
            if os.path.exists(seg): continue
            fd = f"{out}/fr_{b0:05d}"; os.makedirs(fd, exist_ok=True)
            for f in range(b0, b1):
                p = f"{fd}/f{f:05d}.jpg"
                if os.path.exists(p): continue
                if STEP > 1 and f % STEP and os.path.exists(f"{fd}/f{f - 1:05d}.jpg"):
                    import shutil; shutil.copy(f"{fd}/f{f - 1:05d}.jpg", p); continue
                SC.frame_set(f); SC.render.filepath = p; bpy.ops.render.render(write_still=True)
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-start_number", str(b0), "-i", f"{fd}/f%05d.jpg",
                            "-frames:v", str(b1 - b0), "-vf", "scale=1080:1920:flags=lanczos", "-c:v", "libx264", "-crf", "13", "-preset", "veryfast", "-pix_fmt", "yuv420p", seg + ".tmp.mp4"], check=True)
            os.rename(seg + ".tmp.mp4", seg)
            for x in glob.glob(fd + "/*.jpg"): os.remove(x)
            os.rmdir(fd)
            print("SEG", seg, flush=True)
