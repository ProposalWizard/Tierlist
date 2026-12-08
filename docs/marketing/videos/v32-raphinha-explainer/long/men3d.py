"""3D men for the v32 long video (copied from v31 long, kits for Raphinha added).
Original note: 3D men for the long video: a SNAPSHOT of build7.py's skeleton7 / draw_men7 / striker / ball_at / keeper code (7 Dec 2026),
copied because build7.py was still being edited. Nothing here depends on the frame size. fig3d_snap.py and poses_snap.py
are snapshots of fig3d.py and poses.py for the same reason."""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fig3d_snap import Cam, pitch, goal, KITS, ease, POSE_KEYS, draw_head, ball as draw_ball, rz, rx, ry, D
from poses_snap import *

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../.."))
PF = REPO + "/.recordings/fonts/"
_FONTS = {}
def PX(s):
    s = int(s)
    if s not in _FONTS: _FONTS[s] = ImageFont.truetype(PF + "Poppins-ExtraBold.ttf", s)
    return _FONTS[s]
GX = 0.0
BOX = {}
def reg(name, box):
    x0, y0, x1, y1 = box
    if x1 > x0 and y1 > y0: BOX[name] = (float(x0), float(y0), float(x1), float(y1))
# ================================================================== 3D men: skeleton with folded arms, shirts with text
POSE7 = POSE_KEYS + ["aLy", "aRy"]
def mix7(a, b, t): return {k: a.get(k, 0.0) + (b.get(k, 0.0) - a.get(k, 0.0)) * t for k in POSE7}
def skeleton7(p, root, yaw=0.0):
    """fig3d.skeleton plus aLy/aRy: turns a forearm across the body (arms folded)."""
    J = {}
    def legs(side, f, ab, k):
        hip = np.array([0, 0, 0.1 * side]); hip = rx(hip, D(p["roll"]) * 0.4)
        th = rx(rz(np.array([0, -0.46, 0]), D(f)), -side * D(ab) + D(p["roll"]) * 0.4)
        sh = rx(rz(np.array([0, -0.46, 0]), D(f - k)), -side * D(ab) + D(p["roll"]) * 0.4)
        ft = rx(rz(np.array([0.2, 0, 0]), D(f - k) * 0.5), -side * D(ab) * 0.5)
        n = "L" if side > 0 else "R"; J["hip" + n] = hip; J["knee" + n] = hip + th; J["ank" + n] = hip + th + sh; J["toe" + n] = hip + th + sh + ft
    legs(1, p["Lf"], p["Lab"], p["Lk"]); legs(-1, p["Rf"], p["Rab"], p["Rk"])
    up = rx(rz(np.array([0, 1, 0]), -D(p["pitch"])), D(p["roll"]))
    J["pelvis"] = np.zeros(3); J["chest"] = up * 0.42; J["neck"] = up * 0.59; J["head"] = up * 0.75   # head a little higher than fig3d (0.56/0.70): a clear neck
    def tor(v): return ry(rx(rz(v, -D(p["pitch"])), D(p["roll"])), D(p["yawT"]))
    for side, n in ((1, "L"), (-1, "R")):
        sho = tor(np.array([0, 0.5, 0.19 * side]))
        ua = tor(rx(rz(np.array([0, -0.3, 0]), D(p["a%sf" % n])), -side * D(p["a%sab" % n])))
        fl = rx(rz(np.array([0, -0.28, 0]), D(p["a%sf" % n] + p["a%se" % n])), -side * D(p["a%sab" % n]))
        fl = ry(fl, side * D(p.get("a%sy" % n, 0.0)))
        J["sho" + n] = sho; J["elb" + n] = sho + ua; J["hand" + n] = sho + ua + tor(fl)
    low = min(min(v[1] for k, v in J.items() if k != "head"), J["head"][1] - 0.11)
    out = {}
    for k, v in J.items():
        w = ry(v, D(yaw)); out[k] = np.array([w[0] + root[0], v[1] - low + p["air"], root[1] - w[2]])
    return out

KITS = dict(KITS)
KITS["mbappe"] = dict(KITS["mbappe"], shirt=(30, 46, 108), shorts=(26, 38, 90), socks=(30, 46, 108), boots=(236, 186, 60))   # France navy
# v32 long: our Barca-ish side (garnet shirt, blue shorts, no crest), Yamal, the opponents, Bayern red, a Leeds-ish white
KITS["raph"] = dict(look="mbappe", shirt=(160, 24, 62), shorts=(22, 48, 128), socks=(160, 24, 62), skin=(150, 102, 74), hair=(26, 20, 16), boots=(250, 220, 60))
KITS["yamal"] = dict(KITS["raph"], skin=(132, 90, 64), boots=(240, 240, 240))
KITS["opp"] = dict(shirt=(232, 234, 238), shorts=(34, 36, 44), socks=(232, 234, 238), skin=(214, 172, 140), hair=(80, 56, 30), boots=(20, 20, 20))
KITS["bayern"] = dict(shirt=(208, 22, 42), shorts=(208, 22, 42), socks=(208, 22, 42), skin=(226, 186, 156), hair=(110, 80, 40), boots=(20, 20, 20))
KITS["cb"] = dict(shirt=(110, 170, 220), shorts=(250, 250, 250), socks=(110, 170, 220), skin=(214, 172, 140), hair=(60, 40, 24), boots=(20, 20, 20))
KITS["leeds"] = dict(KITS["raph"], shirt=(244, 244, 246), shorts=(244, 244, 246), socks=(244, 244, 246))
SHIRT_TXT = {"cunha": ((255, 255, 255), "10"), "mbappe": ((255, 255, 255), "10"), "ghost": ((235, 240, 245), "9"),
             "raph": ((255, 255, 255), "11"), "raph9": ((255, 255, 255), "9"), "yamal": ((255, 255, 255), "19"), "leeds": ((30, 40, 80), "10")}
SEGS = [("pelvis", "chest", "shirt", 0.36), ("chest", "neck", "skin", 0.12), ("shoL", "shoR", "shirt", 0.2),
        ("hipL", "kneeL", "shorts", 0.2), ("hipR", "kneeR", "shorts", 0.2), ("kneeL", "ankL", "socks", 0.14), ("kneeR", "ankR", "socks", 0.14),
        ("ankL", "toeL", "boots", 0.11), ("ankR", "toeR", "boots", 0.11), ("shoL", "elbL", "shirt", 0.13), ("shoR", "elbR", "shirt", 0.13),
        ("elbL", "handL", "skin", 0.1), ("elbR", "handR", "skin", 0.1), ("hipL", "hipR", "shorts", 0.24)]
_TXT = {}
def _word(t, col):
    key = (t, col)
    if key not in _TXT:
        f = PX(120); L = Image.new("RGBA", (900, 220), (0, 0, 0, 0)); d = ImageDraw.Draw(L); d.text((10, 10), t, font=f, fill=col)
        _TXT[key] = L.crop(L.getbbox())
    return _TXT[key]
def shirt_text(im, cam, J, who):
    """KNOWITBALL across the chest when we see his front; FOLLOW over the number when we see his back."""
    col, num = SHIRT_TXT[who]
    right = J["shoR"] - J["shoL"]; fw = np.cross([0, 1, 0], right); fw = fw / (np.linalg.norm(fw) + 1e-9)
    mid = (J["shoL"] + J["shoR"]) / 2; hip = (J["hipL"] + J["hipR"]) / 2
    view = cam.e - mid; view = view / np.linalg.norm(view); facing = float(fw @ view)
    a = np.array(cam.p(J["shoL"])[:2]); b = np.array(cam.p(J["shoR"])[:2]); sw = np.linalg.norm(a - b)
    z = cam.p(mid)[2]; torso_px = cam.foc * 0.36 / z
    if sw < 26 or abs(facing) < 0.35: return       # side-on: chest and back hidden
    if a[0] > b[0]: a, b = b, a
    ang = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
    width = min(sw * 0.82, torso_px * 0.80)
    def place(t, c3, wfrac):
        L = _word(t, col); s = width * wfrac / L.width
        L = L.resize((max(1, int(L.width * s)), max(1, int(L.height * s))), Image.LANCZOS).rotate(-ang, expand=True, resample=Image.BICUBIC)
        c = cam.p(c3); im.paste(L, (int(c[0] - L.width / 2), int(c[1] - L.height / 2)), L)
    if facing > 0: place("KNOWITBALL", (mid * 0.36 + hip * 0.64) if who == "mbappe" else (mid * 0.62 + hip * 0.38), 1.0)
    else:
        place("FOLLOW", mid * 0.80 + hip * 0.20, 0.74); place(num, mid * 0.45 + hip * 0.55, 0.42)

def shade(c, k): return tuple(max(0, min(255, int(v * k))) for v in c)
def draw_men7(im, cam, men, outline_=True, text=True, boxes=True):
    """men = list of (joints, kit, name). Far-to-near like fig3d.draw_men, plus shirt text and the measured boxes."""
    d = ImageDraw.Draw(im); items = []
    for J, kt, name in men:
        pc = J["pelvis"]; s0 = cam.p([pc[0], 0, pc[2]]); rx_ = cam.foc * 0.45 / s0[2]
        d.ellipse([s0[0] - rx_, s0[1] - rx_ * 0.28, s0[0] + rx_, s0[1] + rx_ * 0.28], fill=(28, 90, 40))
        tz = tzt = 1e9
        for a, b, part, w in SEGS:
            pa, pb = cam.p(J[a]), cam.p(J[b]); zz = (pa[2] + pb[2]) / 2; items.append((zz, "seg", pa, pb, kt[part], w))
            if part == "shirt" and a in ("pelvis", "chest"): tz = min(tz, zz)
            tzt = min(tzt, zz)
        # the head is drawn over his own body, always (Harry, 7 Dec: "Cunha's head's in his body" in the sprint: chest and a swinging arm were over it)
        items.append((min(cam.p(J["head"])[2] - 0.05, tzt - 0.02), "head", cam.p(J["head"]), kt, J))
        if text and name in SHIRT_TXT: items.append((tz - 0.012, "txt", J, name))
        if boxes:
            pts = np.array([cam.p(v)[:2] for v in J.values()]); r = cam.foc * 0.16 / cam.p(J["head"])[2]
            reg("body:" + name, (pts[:, 0].min() - r, pts[:, 1].min() - r, pts[:, 0].max() + r, pts[:, 1].max() + r))
            h = cam.p(J["head"]); reg("head:" + name, (h[0] - r * 1.2, h[1] - r * 1.3, h[0] + r * 1.2, h[1] + r))
    items.sort(key=lambda t: -t[0])
    for it in items:
        if it[1] == "seg":
            _, _, pa, pb, col, w = it; z = (pa[2] + pb[2]) / 2; px = max(2, cam.foc * w / z)
            if outline_: d.line([pa[:2], pb[:2]], fill=(12, 16, 20), width=int(px + 6))
            d.line([pa[:2], pb[:2]], fill=col, width=int(px))
            for q in (pa, pb):
                r = px / 2; d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=col)
        elif it[1] == "txt":
            shirt_text(im, cam, it[2], it[3]); d = ImageDraw.Draw(im)
        else:
            _, _, ph, kt, J = it; r = cam.foc * (0.15 if kt.get("look") else 0.13) / ph[2]
            d.ellipse([ph[0] - r - 3, ph[1] - r - 3, ph[0] + r + 3, ph[1] + r + 3], fill=(12, 16, 20))
            if kt.get("look"): draw_head(im, cam, J, ph, r, kt); d = ImageDraw.Draw(im)
            else:
                d.ellipse([ph[0] - r, ph[1] - r, ph[0] + r, ph[1] + r], fill=kt["skin"])
                d.chord([ph[0] - r, ph[1] - r, ph[0] + r, ph[1] + r], 180, 360, fill=kt["hair"])

# ---------------------------------------------------------------- the shot as a little simulation (from build.py)
TC = 1.2
def run_pose(t, f=1.55): return mix7(RUN1, RUN2, 0.5 - 0.5 * math.cos(2 * math.pi * f * t))
def mirror(p):
    q = dict(p)
    for a, b in (("Lf", "Rf"), ("Lab", "Rab"), ("Lk", "Rk"), ("aLf", "aRf"), ("aLab", "aRab"), ("aLe", "aRe")): q[a], q[b] = p[b], p[a]
    q["roll"] = -p["roll"]; return q
K_DIVE_R = mirror(K_DIVE_L)
def strike_pose(kind): return C_STRIKE_W if kind == "cunha" else M_STRIKE
def striker(kind, t, x0, z0):
    def xpos(tt):
        if tt <= 0.9: return 7 * tt
        if tt <= TC: return 6.3 + 5 * (tt - 0.9)
        base = 6.3 + 5 * (TC - 0.9); u = tt - TC
        if kind == "mbappe": return base + 4.2 * u
        return base + 3.4 * min(u, 0.9) - 1.7 * min(u, 0.9) ** 2 + 0.2 * max(0, u - 0.9)
    if t < 0.9: p = run_pose(t)
    elif t < 1.02: p = mix7(run_pose(0.9), C_PLANT if kind == "cunha" else M_PLANT, ease((t - 0.9) / 0.12))
    elif t < TC: p = mix7(C_PLANT if kind == "cunha" else M_PLANT, strike_pose(kind), ease((t - 1.02) / (TC - 1.02)))
    elif kind == "cunha":
        if t < TC + 0.22: p = mix7(C_STRIKE_W, C_SLIDE, ease((t - TC) / 0.22))
        elif t < TC + 0.7: p = mix7(C_SLIDE, C_DOWN, ease((t - TC - 0.22) / 0.48))
        else: p = mix7(C_DOWN, C_DOWN, 0)
    else:
        if t < TC + 0.2: p = mix7(M_STRIKE, M_LAND, ease((t - TC) / 0.2))
        elif t < TC + 0.42: p = mix7(M_LAND, run_pose(TC + 0.42 - 0.32), ease((t - TC - 0.2) / 0.22))
        else: p = run_pose(t - 0.32)
    dz = -0.55 * ease((t - TC) / 0.6) if (kind == "cunha" and t > TC) else 0.0
    return skeleton7(p, (x0 + xpos(t), z0 + dz))
def contact_spot(kind, x0, z0):
    J = striker(kind, TC, x0, z0); a = J["toeR"]; return np.array([a[0] + 0.02, 0.11, a[2]])
def ball_at(kind, t, x0, z0, target, curl=0.0, fly=0.62):
    c = contact_spot(kind, x0, z0)
    if t <= TC: return c - np.array([6.0 * (TC - t), 0, 0])
    u = min(1.0, (t - TC) / fly); tg = np.array(target, float)
    mid = (c + tg) / 2 + np.array([0, 0.0, curl]); mid[1] = max(c[1], tg[1]) + 0.5
    pt = (1 - u) ** 2 * c + 2 * (1 - u) * u * mid + u * u * tg
    if u >= 1.0: pt = tg + np.array([min(0.9, (t - TC - fly) * 3), -min(tg[1] - 0.11, (t - TC - fly) * 6), 0])
    return pt
def keeper_at(t, ztarget, tdive):
    if t < tdive: return skeleton7(mix7(K_SET, K_SET, 0), (GX - 0.6, ztarget * 0.25), yaw=180)      # he faces the shooter
    u = ease((t - tdive) / 0.35)
    return skeleton7(mix7(K_SET, K_DIVE_L if ztarget > 0 else K_DIVE_R, u), (GX - 0.6, ztarget * 0.25 + (ztarget * 0.75) * u * 0.9), yaw=180)
def keeper_shuffle(t, tdive, ztarget, z0=-0.4):
    """Side-steps across his line; at the moment of the shot (t = TC) he is at the top of a hop, both feet off the grass."""
    ph = 2 * math.pi * 1.7 * (t - TC)
    if t >= tdive:
        J0 = keeper_shuffle(tdive - 1e-3, 1e9, ztarget, z0); u = ease((t - tdive) / 0.4)
        p = mix7(K_SHUF_A, K_DIVE_L if ztarget > 0 else K_DIVE_R, u); zc = J0["pelvis"][2] + (ztarget * 0.8 - J0["pelvis"][2]) * u
        return skeleton7(p, (GX - 0.9, zc), yaw=180)
    p = mix7(K_SHUF_A, K_SHUF_B, 0.5 - 0.5 * math.cos(ph)); p["air"] = 0.2 * abs(math.cos(ph / 2))
    return skeleton7(p, (GX - 0.9, z0 + 0.35 * math.sin(ph / 2)), yaw=180)
