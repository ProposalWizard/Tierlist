"""v31: why does Cunha slip? A 3D explainer (Harry, 6 Dec 2026): "you've seen cunha's slip but why does he do it?
Explaining different goals and also comparing to mbappes technique. All before a minute and with a mr beast progress bar."
No real clips: every football picture is our own 3D recreation (fig3d.py), marked ILLUSTRATION. Two photos (Wikimedia,
kept in .recordings/faces, never in the repo). Voice E (offline Chatterbox), our own drums.

  python3 docs/marketing/videos/v31-cunha-slip/build.py            # whole video
  python3 docs/marketing/videos/v31-cunha-slip/build.py --still 3.2 [more times]   # stills to the scratch folder
"""
import json, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
REPO = os.path.abspath(os.path.join(HERE, "../../../.."))
sys.path.insert(0, os.path.join(REPO, "docs/marketing/videos/_shared"))
import kit
from fig3d import Cam, pitch, goal, skeleton, draw_men, ball as draw_ball, KITS, mix, ease, pose, POSE_KEYS, clip_poly
from poses import *

W, H, FPS = 1080, 1920, 60
VARIANT = os.environ.get("V31", "A")   # A/B test for Facebook (Harry, 6 Dec): B has another voice and another caption style
WK = REPO + "/.recordings/v31" + ("" if VARIANT == "A" else VARIANT)
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
ANT = lambda s: ImageFont.truetype(FA + "Anton.ttf", s)
WHITE, DARK, GREEN, RED = (255, 255, 255), (8, 12, 18), (52, 208, 88), (232, 40, 56)
GX = 0.0   # goal line

# ------------------------------------------------------------------ timing from the voice
LINES = [l[0] for l in json.load(open(WK + "/vo_lines.json"))]
EST = dict(l1=3.6, l2=6.0, l3=6.2, l4=3.8, l5=8.0, l6=5.6, l7=4.2, l8=6.4, l9=3.6, l10=2.8)
DUR = json.load(open(WK + "/vo/durs.json")) if os.path.exists(WK + "/vo/durs.json") else EST
GAP = {"l2": 1.1, "l8": 0.4, "l3": 0.5, "l5": 0.5, "l7": 0.5, "l10": 0.4}
START = {}; t = 0.3
for k in LINES:
    t += GAP.get(k, 0.22); START[k] = t; t += DUR[k]
T_END_VO = t; TOTAL = T_END_VO + 1.0
WORDS = json.load(open(WK + "/words.json")) if os.path.exists(WK + "/words.json") else {}

LEAD = {"l2": 0.45}   # a scene can start a little before its line (the goal collage needs the room)
def B0(k): return START[k] - LEAD.get(k, 0.12)
def line_at(T):
    cur = LINES[0]
    for k in LINES:
        if T >= B0(k): cur = k
    return cur

# chapters of the progress bar: label, first line
CHAP = [("THE SLIP", "l1"), ("REASON 1", "l3"), ("REASON 2", "l5"), ("MBAPPÉ", "l7")]
CH_T = [START[c[1]] - 0.12 for c in CHAP] + [T_END_VO]   # (chapter lines all use the 0.12 lead)

# ------------------------------------------------------------------ the shot, as a little simulation
def mirror(p):
    q = dict(p)
    for a, b in (("Lf", "Rf"), ("Lab", "Rab"), ("Lk", "Rk"), ("aLf", "aRf"), ("aLab", "aRab"), ("aLe", "aRe")): q[a], q[b] = p[b], p[a]
    q["roll"] = -p["roll"]; return q
K_DIVE_R = mirror(K_DIVE_L)

TC = 1.2   # the moment of contact, seconds into the move
def run_pose(t, f=1.55):
    return mix(RUN1, RUN2, 0.5 - 0.5 * math.cos(2 * math.pi * f * t))

def striker(kind, t, x0, z0):
    """Joints at action time t. Runs in at 7 m/s, plants, strikes at TC, then Cunha slides down / Mbappe lands and runs."""
    def xpos(tt):   # distance run, by integrating the speed
        if tt <= 0.9: return 7 * tt
        if tt <= TC: return 6.3 + 5 * (tt - 0.9)
        base = 6.3 + 5 * (TC - 0.9); u = tt - TC
        if kind == "mbappe": return base + 4.2 * u
        return base + 3.4 * min(u, 0.9) - 1.7 * min(u, 0.9) ** 2 + 0.2 * max(0, u - 0.9)
    if t < 0.9: p = run_pose(t)
    elif t < 1.02: p = mix(run_pose(0.9), C_PLANT if kind == "cunha" else M_PLANT, ease((t - 0.9) / 0.12))
    elif t < TC:
        a, b = (C_PLANT, C_STRIKE) if kind == "cunha" else (M_PLANT, M_STRIKE); p = mix(a, b, ease((t - 1.02) / (TC - 1.02)))
    elif kind == "cunha":
        if t < TC + 0.22: p = mix(C_STRIKE, C_SLIDE, ease((t - TC) / 0.22))
        elif t < TC + 0.7: p = mix(C_SLIDE, C_DOWN, ease((t - TC - 0.22) / 0.48))
        else: p = C_DOWN
    else:
        if t < TC + 0.2: p = mix(M_STRIKE, M_LAND, ease((t - TC) / 0.2))
        elif t < TC + 0.42: p = mix(M_LAND, run_pose(TC + 0.42 - 0.32), ease((t - TC - 0.2) / 0.22))
        else: p = run_pose(t - 0.32)
    dz = 0.0
    if kind == "cunha" and t > TC: dz = -0.55 * ease((t - TC) / 0.6)   # his weight falls away to his left
    return skeleton(p, (x0 + xpos(t), z0 + dz))

def contact_spot(kind, x0, z0):
    J = striker(kind, TC, x0, z0); a = J["toeR"]; return np.array([a[0] + 0.02, 0.11, a[2]])

def ball_at(kind, t, x0, z0, target, curl=0.0, fly=0.62):
    c = contact_spot(kind, x0, z0)
    if t <= TC:
        return c - np.array([6.0 * (TC - t), 0, 0]) * (1 if t > 0 else 1)
    u = min(1.0, (t - TC) / fly); tg = np.array(target, float)
    mid = (c + tg) / 2 + np.array([0, 0.0, curl]); mid[1] = max(c[1], tg[1]) + 0.5
    pt = (1 - u) ** 2 * c + 2 * (1 - u) * u * mid + u * u * tg
    if u >= 1.0: pt = tg + np.array([min(0.9, (t - TC - fly) * 3), -min(tg[1] - 0.11, (t - TC - fly) * 6), 0])
    return pt

def keeper_at(t, ztarget, tdive):
    if t < tdive: return skeleton(K_SET, (GX - 0.6, ztarget * 0.25))
    u = ease((t - tdive) / 0.35)
    p = mix(K_SET, K_DIVE_R if ztarget > 0 else K_DIVE_L, u)
    return skeleton(p, (GX - 0.6, ztarget * 0.25 + (ztarget * 0.75) * u * 0.9))

# ------------------------------------------------------------------ 2D bits
def text_c(d, cx, y, t, size, fill=WHITE, sw=6, maxw=None):
    f = ANT(size)
    while maxw and d.textlength(t, font=f) > maxw: size -= 2; f = ANT(size)
    w = d.textlength(t, font=f); d.text((cx - w / 2, y), t, font=f, fill=fill, stroke_width=sw, stroke_fill=DARK)

def pill(d, cx, cy, t, size=40, bg=RED, fg=WHITE, pad=26):
    f = ANT(size); w = d.textlength(t, font=f); h = size * 1.35
    d.rounded_rectangle([cx - w / 2 - pad, cy - h / 2, cx + w / 2 + pad, cy + h / 2], radius=h / 2, fill=bg, outline=WHITE, width=5)
    d.text((cx - w / 2, cy - size * 0.62), t, font=f, fill=fg)

def pop(u):   # 0 -> 1.15 -> 1
    if u <= 0: return 0.0
    if u < 0.12: return 1.15 * u / 0.12
    if u < 0.22: return 1.15 - 0.15 * (u - 0.12) / 0.1
    return 1.0

def layer_pill(t, size=40, bg=RED):
    f = ANT(size); w = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(t, font=f)); h = int(size * 1.35)
    L = Image.new("RGBA", (w + 70, h + 14), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rounded_rectangle([5, 5, w + 64, h + 8], radius=h // 2, fill=bg, outline=WHITE, width=5)
    d.text((35, 7 + h / 2 - size * 0.62), t, font=f, fill=WHITE); return L

def stamp(im, t, u, cx, cy, size=40, bg=RED, rot=0):
    s = pop(u)
    if s <= 0.01: return
    L = layer_pill(t, size, bg)
    if rot: L = L.rotate(rot, expand=True, resample=Image.BICUBIC)
    kit.paste_at(im, L, s, cx, cy)

def arrow(d, a, b, col=WHITE, w=12, head=34):
    d.line([a, b], fill=DARK, width=w + 8); d.line([a, b], fill=col, width=w)
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    p1 = (b[0] - head * math.cos(ang - 0.5), b[1] - head * math.sin(ang - 0.5)); p2 = (b[0] - head * math.cos(ang + 0.5), b[1] - head * math.sin(ang + 0.5))
    d.polygon([b, p1, p2], fill=col, outline=DARK)

_FACES = {}
def face(name, r):
    key = (name, r)
    if key in _FACES: return _FACES[key]
    box = {"cunha": ("Matheus_Cunha.jpg", (300, 200, 1050, 950)), "mbappe": ("Kylian_Mbappe.jpg", (720, 220, 1620, 1120))}[name]
    im = Image.open(REPO + "/.recordings/faces/" + box[0]).convert("RGB").crop(box[1]).resize((2 * r, 2 * r), Image.LANCZOS)
    m = Image.new("L", (2 * r, 2 * r), 0); ImageDraw.Draw(m).ellipse([0, 0, 2 * r - 1, 2 * r - 1], fill=255)
    out = Image.new("RGBA", (2 * r + 16, 2 * r + 16), (0, 0, 0, 0)); ImageDraw.Draw(out).ellipse([0, 0, 2 * r + 15, 2 * r + 15], fill=WHITE)
    out.paste(im, (8, 8), m); _FACES[key] = out; return out

def name_tag(im, who, label, u, cx, cy, r=92):
    s = pop(u)
    if s <= 0.01: return
    f = head_icon(who, int(r * 2.0)); L = Image.new("RGBA", (f.width + 420, f.height), (0, 0, 0, 0)); L.paste(f, (0, 0), f)
    d = ImageDraw.Draw(L); fo = ANT(54)
    d.text((f.width + 18, f.height / 2 - 40), label, font=fo, fill=WHITE, stroke_width=5, stroke_fill=DARK)
    kit.paste_at(im, L, s, cx, cy)

# ------------------------------------------------------------------ the MrBeast-style progress bar
BX0, BX1, BY, BH = 120, 960, 236, 34
def progress(im, T):
    """One solid bar that fills at one steady speed for the whole video (Harry, 6 Dec). Checkpoints sit where each chapter
    really starts; the face of whoever the chapter is about rides the front of the fill."""
    d = ImageDraw.Draw(im); n = len(CHAP); L = BX1 - BX0
    frac = min(1.0, max(0.0, T / T_END_VO)); fx = BX0 + L * frac
    xs = [BX0 + L * CH_T[i] / T_END_VO for i in range(n)] + [BX1]
    d.rounded_rectangle([BX0 - 6, BY - 6, BX1 + 6, BY + BH + 6], radius=(BH + 12) / 2, fill=DARK)
    d.rounded_rectangle([BX0, BY, BX1, BY + BH], radius=BH / 2, fill=(54, 60, 72))
    if fx > BX0 + 6:
        d.rounded_rectangle([BX0, BY, fx, BY + BH], radius=BH / 2, fill=GREEN)
        d.rounded_rectangle([BX0 + 10, BY + 5, max(BX0 + 12, fx - 12), BY + 12], radius=3, fill=(150, 240, 170))
    for i in range(1, n):   # checkpoint ticks on the line
        cx = xs[i]; done = T >= CH_T[i]; u = T - CH_T[i]; s = 1 + (0.5 * math.exp(-u * 7) if 0 <= u < 1 else 0); r = 15 * s
        d.ellipse([cx - r - 4, BY + BH / 2 - r - 4, cx + r + 4, BY + BH / 2 + r + 4], fill=DARK)
        d.ellipse([cx - r, BY + BH / 2 - r, cx + r, BY + BH / 2 + r], fill=WHITE if done else (120, 128, 142))
    cur = max(i for i in range(n) if T >= CH_T[i] or i == 0)
    for i, (lab, _) in enumerate(CHAP):
        cx = (xs[i] + xs[i + 1]) / 2; on = i == cur
        text_c(d, cx, BY + BH + 14, lab, 38 if on else 28, fill=WHITE if on else (170, 178, 190), sw=5 if on else 3, maxw=xs[i + 1] - xs[i] - 8)
    who = "mbappe" if cur == 3 and T < START["l8"] - 0.12 else "cunha"
    f = head_icon(who, 86); kit.paste_at(im, f, 1.0, min(max(fx, BX0 + 30), BX1 - 10), BY + BH / 2 - 6)

# ------------------------------------------------------------------ captions: a few words at a time, the spoken word big
CAP_Y = 1395
def captions(im, T):
    k = line_at(T); ws = WORDS.get(k)
    if not ws or T < START[k] - 0.05 or T > START[k] + DUR[k] + 0.25: return
    tt = T - START[k]; idx = 0
    for i, w in enumerate(ws):
        if tt >= w[1] - 0.03: idx = i
    g0 = idx - idx % 3; grp = ws[g0:g0 + 3]
    d = ImageDraw.Draw(im); f = ANT(86); fb = ANT(100)
    parts = [(w[0].upper(), fb if g0 + j == idx else f) for j, w in enumerate(grp)]
    widths = [d.textlength(p, font=fo) for p, fo in parts]; total = sum(widths) + 26 * (len(parts) - 1)
    if total > 880:
        sc = 880 / total; parts = [(p, ANT(int(fo.size * sc))) for p, fo in parts]; widths = [d.textlength(p, font=fo) for p, fo in parts]; total = sum(widths) + 26 * (len(parts) - 1)
    x = W / 2 - total / 2
    for (p, fo), w in zip(parts, widths):
        d.text((x, CAP_Y + (100 - fo.size) * 0.8), p, font=fo, fill=WHITE, stroke_width=8, stroke_fill=DARK); x += w + 26


# ------------------------------------------------------------------ real photos (Harry, 6 Dec: "start with a picture of the cunha goal
# vs coventry and some other slip goals, also the same with mbappe, use real image"). Press photos, kept in .recordings, not the repo.
PH = REPO + "/.recordings/v31/photos/"
CUNHA_PH = [("c12_hi.jpg", "V COVENTRY · 5 DEC 2026", 0.38), ("c16.jpg", "V BOURNEMOUTH · DEC 2025", 0.45), ("c19.jpg", "BRAZIL V HAITI · WORLD CUP", 0.7)]
MBAPPE_PH = [("c04_hi.jpg", "FRANCE · 2022 WORLD CUP", 0.55), ("c03.jpg", "PSG · CHAMPIONS LEAGUE", 0.5)]
_PH = {}
def _photo(f):
    if f not in _PH:
        im = Image.open(PH + f).convert("RGB")
        bg = im.copy(); s = max(W / bg.width, H / bg.height); bg = bg.resize((int(bg.width * s) + 1, int(bg.height * s) + 1), Image.LANCZOS)
        bg = bg.crop(((bg.width - W) // 2, (bg.height - H) // 2, (bg.width - W) // 2 + W, (bg.height - H) // 2 + H)).filter(ImageFilter.GaussianBlur(28))
        bg = Image.blend(bg, Image.new("RGB", (W, H), (6, 10, 18)), 0.45)
        _PH[f] = (im, bg)
    return _PH[f]
def photo_frame(f, label, fx, v):
    """One photo: blurred copy fills the screen, the sharp photo in a big card, slowly pushing in; label pill under it."""
    im, bg = _photo(f); out = bg.copy()
    cw, ch = 1000, 1000                      # a square-ish crop around the player, fills the safe area
    ar = im.width / im.height; zoom = 1.0 + 0.06 * v
    sh = im.height / zoom; sw = min(im.width, sh * cw / ch); sh = sw * ch / cw
    cx = fx * im.width; x0 = min(max(0, cx - sw / 2), im.width - sw); y0 = (im.height - sh) / 2
    card = im.crop((int(x0), int(y0), int(x0 + sw), int(y0 + sh))).resize((cw - 20, ch - 20), Image.LANCZOS)
    fr = Image.new("RGB", (cw, ch), WHITE); fr.paste(card, (10, 10))
    s = 0.92 + 0.08 * min(1, v * 6)
    fr = fr.resize((int(cw * s * 0.8), int(ch * s * 0.8)), Image.LANCZOS)
    out.paste(fr, ((W - fr.width) // 2, 885 - fr.height // 2))
    d = ImageDraw.Draw(out); pill(d, W / 2, 885 + fr.height // 2 + 6, label, size=44, bg=DARK)
    d.text((W - 100 - d.textlength("PHOTO", font=ANT(24)), 885 - fr.height // 2 - 34), "PHOTO", font=ANT(24), fill=(220, 226, 236), stroke_width=3, stroke_fill=DARK)
    return out
def photo_reel(lst, u, each):
    i = min(len(lst) - 1, int(u / each)); f, lab, fx = lst[i]
    return photo_frame(f, lab, fx, (u - i * each) / each)
PH_EACH = 0.85

LIL = lambda s: ImageFont.truetype(FA + "LilitaOne.ttf", s)
def captions_b(im, T):
    """Caption style B: a short phrase in normal case, the spoken word in a green box (karaoke), a soft shadow, no outline."""
    k = line_at(T); ws = WORDS.get(k)
    if not ws or T < START[k] - 0.05 or T > START[k] + DUR[k] + 0.25: return
    tt = T - START[k]; idx = 0
    for i, w in enumerate(ws):
        if tt >= w[1] - 0.03: idx = i
    g0 = idx - idx % 4; grp = ws[g0:g0 + 4]
    d = ImageDraw.Draw(im); size = 78; f = LIL(size)
    words = [w[0] for w in grp]
    while d.textlength(" ".join(words), font=f) + 40 * len(words) > 900: size -= 4; f = LIL(size)
    widths = [d.textlength(w, font=f) for w in words]; gap = 30; total = sum(widths) + gap * (len(words) - 1)
    x = W / 2 - total / 2; y = CAP_Y + 6
    for j, (w, wd) in enumerate(zip(words, widths)):
        if g0 + j == idx:
            d.rounded_rectangle([x - 14, y - 4, x + wd + 14, y + size * 1.12], radius=18, fill=GREEN)
        d.text((x + 4, y + 5), w, font=f, fill=(0, 0, 0))
        d.text((x, y), w, font=f, fill=WHITE); x += wd + gap

# ------------------------------------------------------------------ scenes
SKY = None
def blank():
    global SKY
    if SKY is None:
        y = np.linspace(0, 1, H)[:, None, None]; a, b = np.array([10, 16, 30]), np.array([30, 44, 70])
        SKY = Image.fromarray(np.broadcast_to(a + (b - a) * y, (H, W, 3)).astype("uint8"))
    return SKY.copy()

def scene3d(cam, men, balls=(), gx=GX, keeper=None):
    im = blank(); pitch(im, cam, gx=gx); goal(im, cam, gx=gx)
    allmen = list(men) + ([(keeper, KITS["keeper"], 1)] if keeper else [])
    # the ball is drawn in depth order with the men: simplest is ball first if it is further away
    bl = [b for b in balls]
    far = [b for b in bl if cam.p(b[0])[2] > min(cam.p(m[0]["pelvis"])[2] for m in allmen)]
    for b in far: draw_ball(im, cam, b[0], b[1])
    draw_men(im, cam, allmen)
    for b in bl:
        if b not in far: draw_ball(im, cam, b[0], b[1])
    return im

def illus(d):
    f = ANT(26); t = "ILLUSTRATION"; w = d.textlength(t, font=f)
    d.text((W - 120 - w, 1300), t, font=f, fill=(220, 226, 236), stroke_width=3, stroke_fill=DARK)

# the hook / slip shot: Cunha from the left edge of the box, curls it to the far corner
C_X0, C_Z0 = -22.0, -6.0
TARGET_FAR = (GX + 0.3, 0.55, 3.1)
def shot_frame(kind, at, cam, x0=C_X0, z0=C_Z0, target=TARGET_FAR, curl=2.2, trail=True, keeper=True, tdive=None):
    J = striker(kind, at, x0, z0)
    b = ball_at(kind, at, x0, z0, target, curl)
    tr = [ball_at(kind, at - i * 0.025, x0, z0, target, curl) for i in range(10, -1, -1)] if (trail and at > TC) else None
    K = keeper_at(at, target[2], tdive if tdive else TC + 0.18) if keeper else None
    return scene3d(cam, [(J, KITS[kind], 1)], [(b, tr)], keeper=K), J, b

def side_cam(J, dist=6.5, h=1.3, ahead=0.6, fov=42, cy=860):
    p = J["pelvis"]
    return Cam([p[0] + ahead, h, p[2] + dist], [p[0] + ahead, 0.8, p[2]], fov=fov, cy=cy)

def S_hook(T, u):
    """l1: real photos of his goals, then the slip at full speed, a freeze, WHY?"""
    PT = PH_EACH * len(CUNHA_PH)
    if u < PT:
        im = photo_reel(CUNHA_PH, u, PH_EACH); name_tag(im, "cunha", "MATHEUS CUNHA", u - 0.05, 470, 440, r=70); return im
    u = u - PT
    at = min(u * 1.0 + 0.5, 2.25)
    c = contact_spot("cunha", C_X0, C_Z0).copy()
    c[0] += striker("cunha", min(at, TC), C_X0, C_Z0)["pelvis"][0] - striker("cunha", TC, C_X0, C_Z0)["pelvis"][0]
    cam = Cam([c[0] - 4.3, 1.9, c[2] - 4.6], [c[0] + 3.0, 0.3, c[2] + 1.2], fov=44, cy=1000)
    im, J, b = shot_frame("cunha", at, cam)
    d = ImageDraw.Draw(im)
    if at >= 2.25 - 1e-6:
        pf = cam.p(J["ankL"]); d.ellipse([pf[0] - 120, pf[1] - 70, pf[0] + 120, pf[1] + 70], outline=RED, width=10)
        stamp(im, "WHY?", u - 2.15, W / 2, 560, size=120, rot=4)
    name_tag(im, "cunha", "MATHEUS CUNHA", u - 0.05, 470, 440, r=70)
    illus(d); return im

_BALL = {}
def ball_icon(r, col=WHITE):
    key = (r, col)
    if key not in _BALL:
        L = Image.new("RGBA", (2 * r + 8, 2 * r + 8), (0, 0, 0, 0)); d = ImageDraw.Draw(L); c = r + 4
        d.ellipse([c - r - 3, c - r - 3, c + r + 3, c + r + 3], fill=DARK); d.ellipse([c - r, c - r, c + r, c + r], fill=col)
        pts = [(c + r * 0.42 * math.cos(math.radians(-90 + 72 * i)), c + r * 0.42 * math.sin(math.radians(-90 + 72 * i))) for i in range(5)]
        d.polygon(pts, fill=(30, 30, 34))
        for i in range(5):
            a = math.radians(-90 + 72 * i); d.line([(c + r * 0.42 * math.cos(a), c + r * 0.42 * math.sin(a)), (c + r * 0.95 * math.cos(a), c + r * 0.95 * math.sin(a))], fill=(30, 30, 34), width=max(2, r // 8))
        _BALL[key] = L
    return _BALL[key]

WOLVES_PH = ("wolves_hi.jpg", "WOLVES · 2024/25 PREMIER LEAGUE", 0.52)
GOALS = [("goals/villa.jpg", "V ASTON VILLA", 0.62, 0.35), ("goals/fulham.jpg", "V FULHAM", 0.78, 0.3),
         ("goals/brighton.jpg", "V BRIGHTON · 93RD MINUTE", 0.5, 0.35), ("goals/bournemouth.jpg", "V BOURNEMOUTH", 0.4, 0.3),
         ("goals/spurs.jpg", "V SPURS", 0.55, 0.4), ("goals/manutd.jpg", "V MAN UTD · STRAIGHT FROM A CORNER", 0.5, 0.45)]
ROTS = [-5, 4, -3, 5, -4, 2]; JIT = [(-36, -20), (30, 24), (-20, 30), (38, -16), (-30, 12), (0, 0)]
def crop_card(f, fx, fy, cw, ch, zoom=1.0, border=10):
    im, _ = _photo(f); sh = im.height / zoom; sw = min(im.width, sh * cw / ch); sh = sw * ch / cw
    x0 = min(max(0, fx * im.width - sw / 2), im.width - sw); y0 = min(max(0, fy * im.height - sh / 2), im.height - sh)
    c = im.crop((int(x0), int(y0), int(x0 + sw), int(y0 + sh))).resize((cw - 2 * border, ch - 2 * border), Image.LANCZOS)
    fr = Image.new("RGBA", (cw, ch), WHITE + (255,)); fr.paste(c, (border, border)); return fr
_GC = {}
def goal_card(i):
    if i not in _GC:
        f, lab, fx, fy = GOALS[i]; c = crop_card(f, fx, fy, 860, 620)
        sh = Image.new("RGBA", (c.width + 60, c.height + 60), (0, 0, 0, 0)); sh.paste(Image.new("RGBA", c.size, (0, 0, 0, 150)), (34, 40))
        sh = sh.filter(ImageFilter.GaussianBlur(14)); sh.paste(c, (30, 30), c)
        _GC[i] = sh.rotate(ROTS[i], resample=Image.BICUBIC, expand=True)
    return _GC[i]
def wtime(k, word, nth=0):
    hits = [t for w, t in WORDS.get(k, []) if w.lower().startswith(word)]
    return hits[min(nth, len(hits) - 1)] if hits else 0.0
def S_stats(T, u):
    """l2 (Harry 6 Dec): a fast collage of his Wolves goals (real photos, one slam per card) as the way in, then the
    Wolves photo settles at the top and two piles of balls you can count: 15 scored, 8.6 expected."""
    L = LEAD["l2"]; uf = wtime("l2", "fifteen") + L; ux = wtime("l2", "eight") + L
    E = max(0.2, (uf - 0.45) / len(GOALS)); s0 = uf - 0.42   # settle starts here
    _, bg = _photo(WOLVES_PH[0]); out = bg.copy(); d = ImageDraw.Draw(out)
    if u < s0 + 0.36:   # the collage
        p = ease(min(1, max(0, (u - s0) / 0.34)))
        for i in range(len(GOALS)):
            t0 = 0.02 + i * E
            if u < t0: break
            v = u - t0; s = 1.22 - 0.22 * ease(min(1, v / 0.11))
            g = goal_card(i); jx, jy = JIT[i]
            kit.paste_at(out, g if p <= 0 else _fade(g, 1 - p), s * (1 - 0.25 * p), W / 2 + jx, 860 + jy - 380 * p)
        top = min(len(GOALS) - 1, int((u - 0.02) / E))
        if p < 0.3 and u >= 0.02: pill(d, W / 2, 1230, GOALS[top][1], size=44, bg=DARK)
    if u >= s0:   # the Wolves photo settles at the top
        p = ease(min(1, (u - s0) / 0.34)); f, lab, fx = WOLVES_PH
        hc = crop_card(f, fx, 0.4, 900, 520, zoom=1.0 + 0.05 * min(1, u / 6), border=8)
        kit.paste_at(out, _fade(hc, p), 0.85 + 0.15 * p, W / 2, 620); d = ImageDraw.Draw(out)
    R = 34; step = 80
    def grid(x0, y0, n, frac_last, col, k_on, glow_from=None):
        for i in range(n):
            if i >= k_on: break
            gx, gy = x0 + (i % 5) * step, y0 + (i // 5) * step
            c = GREEN if (glow_from is not None and i >= glow_from) else col
            Lb = ball_icon(R, c)
            if i == n - 1 and frac_last < 1:
                m = Image.new("L", Lb.size, 0); ImageDraw.Draw(m).rectangle([0, 0, int(Lb.width * frac_last), Lb.height], fill=255)
                g = Image.new("RGBA", Lb.size, (0, 0, 0, 0)); g.paste(Lb, (0, 0), m); Lb = g
            out.paste(Lb, (int(gx - Lb.width / 2), int(gy - Lb.height / 2)), Lb)
    t_g, t_xg = uf, max(ux, uf + 15 * 0.06 + 0.1)
    k2 = int(min(15, (u - t_g) / 0.06 + 0.999)) if u > t_g else 0
    k1 = int(min(9, (u - t_xg) / 0.08 + 0.999)) if u > t_xg else 0
    lx, rx, gy = 150, 600, 1015; done = t_xg + 9 * 0.08 + 0.25
    if u > t_g - 0.05:
        text_c(d, lx + 2 * step, 945, "EXPECTED", 44); text_c(d, rx + 2 * step, 945, "SCORED", 44)
    grid(lx, gy + 20, 9, 0.6, (150, 162, 180), k1)
    grid(rx, gy + 20, 15, 1.0, WHITE, k2, glow_from=9 if u > done else None)
    if u > t_xg: text_c(d, lx + 2 * step, 1255, f"{min(8.6, 8.6 * (u - t_xg) / 0.7):.1f} xG", 64)
    if u > t_g: text_c(d, rx + 2 * step, 1255, f"{k2} GOALS", 64)
    if u > done: stamp(out, "+6.4 MORE THAN EXPECTED", (u - done), W / 2, 905, size=46, bg=(30, 150, 70))
    elif u > s0 + 0.3: pill(d, W / 2, 884, WOLVES_PH[1], size=40, bg=DARK)
    return out

def _fade(L, a):
    if a >= 0.999: return L
    L = L.copy(); L.putalpha(L.getchannel("A").point(lambda v: int(v * max(0, a)))); return L

def S_speed(T, u):
    """l3: most strikers brake to set their feet, Cunha does not"""
    im = blank(); d = ImageDraw.Draw(im)
    for half, kind, lab, y0 in ((0, "ghost", "MOST STRIKERS", 370), (1, "cunha", "CUNHA", 890)):
        sub = Image.new("RGB", (W, 520))
        at = u * 0.7
        sp = 7 if kind == "cunha" else max(3.0, 7 - 3.2 * at)
        tb = 4 / 3.2   # the grey striker brakes from 7 to 3 m/s, then jogs on at 3
        x = -20 + (7 * at if kind == "cunha" else (7 * min(at, tb) - 1.6 * min(at, tb) ** 2 + 3 * max(0, at - tb)))
        ph = at * (1.55 if kind == "cunha" else max(0.9, 1.55 - 0.5 * at))
        p = mix(RUN1, RUN2, 0.5 - 0.5 * math.cos(2 * math.pi * ph))
        if kind != "cunha": p = mix(p, pose(pitch=-4, Lf=10, Lk=20, Rf=-10, Rk=30, aLf=-10, aRf=10, aLe=-40, aRe=-40, aLab=12, aRab=12), min(0.6, at * 0.4))
        J = skeleton(p, (x, 0))
        cam = Cam([x + 0.5, 1.2, 8.5], [x + 0.5, 0.9, 0], fov=40, cy=330)
        big = Image.new("RGB", (W, H)); big.paste(blank()); pitch(big, cam, gx=x + 30, lines=False)
        draw_men(big, cam, [(J, KITS[kind], 1)])
        sub = big.crop((0, 40, W, 560)); im.paste(sub, (0, y0))
        d = ImageDraw.Draw(im)
        d.rectangle([0, y0, W, y0 + 520], outline=DARK, width=6)
        text_c(d, W / 2, y0 + 24, lab, 58)
        # speed bar
        f = sp / 7; bx, by = 200, y0 + 430
        d.rounded_rectangle([bx, by, bx + 680, by + 44], radius=22, fill=(30, 34, 44), outline=WHITE, width=4)
        d.rounded_rectangle([bx + 6, by + 6, bx + 6 + 668 * f, by + 38], radius=16, fill=GREEN if f > 0.75 else (230, 120, 60))
        d.text((bx - 120, by - 6), "SPEED", font=ANT(40), fill=WHITE, stroke_width=4, stroke_fill=DARK)
    return im

def S_momentum(T, u):
    """l4: the speed has to go somewhere - slow motion side-on, arrow, SLIP"""
    at = 0.95 + min(u, 3.4) * 0.38
    J0 = striker("cunha", min(at, TC + 0.35), C_X0, C_Z0); cam = side_cam(J0, dist=5.6, h=1.1, ahead=0.2, fov=46, cy=960)
    im, J, b = shot_frame("cunha", at, cam, keeper=False)
    d = ImageDraw.Draw(im)
    pc = cam.p(J["chest"]); a = (pc[0] - 260, pc[1] - 40); bb = (pc[0] + 120, pc[1] + 20)
    if at < TC + 0.5: arrow(d, a, bb, col=WHITE, w=16, head=44); text_c(d, a[0] + 60, a[1] - 110, "ALL THAT SPEED", 52)
    pf = cam.p(J["ankL"])
    if at > TC + 0.05:
        k = min(1, (at - TC) / 0.3)
        for i in range(3): d.line([(pf[0] - 40 - 60 * i, pf[1] + 10 + 12 * i), (pf[0] - 40 - 60 * i - 90 * k, pf[1] + 10 + 12 * i)], fill=WHITE, width=6)
    if at > TC + 0.45: stamp(im, "SLIP!", (at - TC - 0.45) / 0.38, pf[0] + 40, pf[1] - 260, size=96, rot=-5)
    illus(d); return im

def S_lean(T, u):
    """l5: plant wide, lean away, wrap the foot, curl to the far corner - from behind, high"""
    at = 0.7 + min(u, 6.5) * 0.24
    J0 = striker("cunha", min(at, TC + 0.2), C_X0, C_Z0)
    p0 = J0["pelvis"]
    cam = Cam([p0[0] - 4.2, 2.3, p0[2] - 1.6], [p0[0] + 6, 0.2, p0[2] + 2.6], fov=48, cy=900)
    im, J, b = shot_frame("cunha", at, cam, tdive=TC + 0.32)
    d = ImageDraw.Draw(im)
    if 1.0 < at < TC + 0.45:
        a = cam.p(J["ankL"]); pb = cam.p(contact_spot("cunha", C_X0, C_Z0))
        d.line([a[:2], (pb[0], pb[1])], fill=WHITE, width=5)
        text_c(d, (a[0] + pb[0]) / 2, a[1] + 30, "WIDE PLANT", 46)
    if 1.08 < at < TC + 0.45:
        top = cam.p(J["head"]); bot = cam.p(J["pelvis"]); hgt = math.hypot(top[0] - bot[0], top[1] - bot[1])
        d.line([bot[:2], (bot[0], bot[1] - hgt * 1.15)], fill=(220, 228, 236), width=5)
        d.line([bot[:2], (bot[0] + (top[0] - bot[0]) * 1.15, bot[1] + (top[1] - bot[1]) * 1.15)], fill=GREEN, width=9)
        text_c(d, bot[0] - 190, bot[1] - hgt * 1.3, "LEANS AWAY", 50)
    if at > TC + 0.1: text_c(d, W / 2, 440, "CURLS INTO THE FAR CORNER", 58, maxw=860)
    illus(d); return im

def S_arsenal(T, u):
    """l6: the Arsenal winner, drawn top-down: wrapped round Gabriel into the bottom corner (positions are an illustration)"""
    im = blank(); d = ImageDraw.Draw(im)
    PX = 20; GY = 600; CX = W / 2
    def P(lat, dep): return (CX + lat * PX, GY + dep * PX)
    for i in range(12):   # grass stripes
        d.rectangle([60, GY + i * 60 - 60, W - 60, GY + i * 60], fill=(44, 132, 62) if i % 2 else (50, 144, 68))
    L = (236, 244, 236)
    d.line([P(-23, 0), P(23, 0)], fill=L, width=5)
    for hw, dp in ((20.16, 16.5), (9.16, 5.5)):
        d.line([P(-hw, 0), P(-hw, dp), P(hw, dp), P(hw, 0)], fill=L, width=5)
    sp = P(0, 11); d.ellipse([sp[0] - 5, sp[1] - 5, sp[0] + 5, sp[1] + 5], fill=L)
    r = 9.15 * PX; d.arc([sp[0] - r, sp[1] - r, sp[0] + r, sp[1] + r], 37, 143, fill=L, width=5)
    g0, g1 = P(-3.66, -1.6), P(3.66, 0); d.rectangle([g0, g1], outline=WHITE, width=7)
    for i in range(1, 9): x = g0[0] + (g1[0] - g0[0]) * i / 9; d.line([(x, g0[1]), (x, g1[1])], fill=(200, 210, 220), width=1)
    shooter, gab, ctrl, corner = np.array(P(-6, 24)), np.array(P(-4.2, 19.5)), np.array(P(7.5, 9)), np.array(P(3.2, 0.3))
    k = ease((u - 0.8) / 1.5); pts = []
    for i in range(51):
        s = i / 50 * k; pts.append(tuple((1 - s) ** 2 * shooter + 2 * (1 - s) * s * ctrl + s * s * corner))
    if k > 0.02:
        d.line(pts, fill=DARK, width=18); d.line(pts, fill=WHITE, width=10)
    gk = P(-0.6, 1.2); d.ellipse([gk[0] - 26, gk[1] - 26, gk[0] + 26, gk[1] + 26], fill=(40, 200, 120), outline=DARK, width=6)
    for (x, y), col, lab, side in ((shooter, RED, "CUNHA", 1), (gab, (240, 240, 240), "GABRIEL", -1)):
        d.ellipse([x - 32, y - 32, x + 32, y + 32], fill=col, outline=DARK, width=6)
        f = ANT(44); tw = d.textlength(lab, font=f); tx = x - 44 - tw if side < 0 else x - tw / 2
        d.text((tx, y - 24 if side < 0 else y + 40), lab, font=f, fill=WHITE, stroke_width=5, stroke_fill=DARK)
    if k > 0.02: q = pts[-1]; d.ellipse([q[0] - 15, q[1] - 15, q[0] + 15, q[1] + 15], fill=WHITE, outline=DARK, width=4)
    text_c(d, W / 2, 352, "ARSENAL 2-3 MAN UTD", 72)
    text_c(d, W / 2, 440, "25 JAN 2026 · CUNHA'S WINNER", 40)
    if u > 1.6: stamp(im, "0.04 xG", u - 1.6, 790, 1180, size=64, bg=(30, 150, 70))
    illus(d); return im

def S_mbappe(T, u):
    """l7: Mbappe - real photos, then he hits it so hard his standing foot leaves the ground"""
    PT = PH_EACH * len(MBAPPE_PH)
    if u < PT:
        im = photo_reel(MBAPPE_PH, u, PH_EACH); name_tag(im, "mbappe", "KYLIAN MBAPPÉ", u - 0.05, 470, 440, r=70); return im
    u = u - PT
    at = 0.85 + min(u, 3.0) * 0.36
    J0 = striker("mbappe", min(at, TC + 0.35), C_X0, C_Z0); cam = side_cam(J0, dist=5.6, h=1.1, ahead=0.2, fov=46, cy=960)
    im, J, b = shot_frame("mbappe", at, cam, keeper=False)
    d = ImageDraw.Draw(im)
    name_tag(im, "mbappe", "KYLIAN MBAPPÉ", u - 0.05, 440, 470, r=70)
    if TC - 0.02 < at < TC + 0.2:
        pf = cam.p(J["ankL"]); g = cam.p([J["ankL"][0], 0, J["ankL"][2]])
        arrow(d, (g[0] + 160, g[1] + 40), (pf[0] + 30, pf[1] + 10), w=10, head=30)
        text_c(d, g[0] + 230, g[1] + 50, "OFF THE GROUND", 46)
    if at >= TC + 0.2: stamp(im, "OFF THE GROUND", 0.5, W / 2, 1150, size=50, bg=(40, 90, 200))
    illus(d); return im

def split_pair(u, rate=0.29, start=0.85):
    at = start + u * rate   # one replay, no loop: the voice talks over it once
    at = min(at, 2.4)
    im = blank(); d = ImageDraw.Draw(im)
    for kind, y0, lab, verdict in (("mbappe", 330, "MBAPPÉ", "LANDS ON HIS SHOOTING FOOT"), ("cunha", 850, "CUNHA", "STANDING FOOT SLIDES OUT")):
        J0 = striker(kind, min(at, TC + 0.35), C_X0, C_Z0); cam = side_cam(J0, dist=6.0, h=1.0, ahead=0.2, fov=46, cy=330)
        fr, J, b = shot_frame(kind, at, cam, keeper=False)
        im.paste(fr.crop((0, 80, W, 580)), (0, y0)); d = ImageDraw.Draw(im)
        d.rectangle([0, y0, W, y0 + 500], outline=DARK, width=8)
        kit.paste_at(im, head_icon(kind, 120), 1, 190, y0 + 80)
        d.text((260, y0 + 42), lab, font=ANT(60), fill=WHITE, stroke_width=6, stroke_fill=DARK)
        if at > TC + 0.22:
            ok = kind == "mbappe"
            L = layer_pill(("✓ " if False else "") + verdict, 38, bg=(30, 150, 70) if ok else RED)
            kit.paste_at(im, L, pop((at - TC - 0.22) / rate), W / 2, y0 + 440)
    return im

def S_compare(T, u):
    im = split_pair(u); illus(ImageDraw.Draw(im)); return im

def S_deal(T, u):
    """l9: same deal: lose balance, gain power and angle"""
    im = split_pair(99); d = ImageDraw.Draw(im)
    ov = Image.new("RGBA", (W, H), (6, 10, 18, 170)); im.paste(ov, (0, 0), ov); d = ImageDraw.Draw(im)
    stamp(im, "BALANCE  ↓", u - 0.1, W / 2, 640, size=84, bg=RED)
    stamp(im, "POWER + ANGLE  ↑", u - 0.9, W / 2, 900, size=84, bg=(30, 150, 70))
    return im

def S_end(T, u):
    im = split_pair(99); ov = Image.new("RGBA", (W, H), (6, 10, 18, 200)); im.paste(ov, (0, 0), ov); d = ImageDraw.Draw(im)
    text_c(d, W / 2, 560, "WOULD YOU HIT THE DECK", 96, maxw=860)
    text_c(d, W / 2, 680, "FOR A GOAL?", 96)
    b = kit.follow_button(FA + "Anton.ttf"); kit.paste_at(im, b, 1.6 * pop(u - 1.0), W / 2, 980)
    return im

HEADS = {"cunha": "Matheus_Cunha_head.png", "mbappe": "Kylian_Mbappe_head.png"}   # cut out with rembg, shirt trimmed off
def _kit_face(name):
    return Image.open(REPO + "/.recordings/faces/" + HEADS[name]).convert("RGBA")
def head_icon(name, h):
    key = ("head", name, h)
    if key not in _FACES:
        f = _kit_face(name); f = f.resize((int(h * f.width / f.height), h), Image.LANCZOS)
        sh = Image.new("RGBA", (f.width + 12, f.height + 12), (0, 0, 0, 0)); a = f.getchannel("A").point(lambda v: 255 if v > 40 else 0)
        dark = Image.new("RGBA", f.size, DARK + (255,)); sh.paste(dark, (6, 6), a); sh = sh.filter(ImageFilter.MaxFilter(7))
        sh.paste(f, (6, 6), f); _FACES[key] = sh
    return _FACES[key]
KITS["cunha"] = dict(KITS["cunha"], face=None); KITS["mbappe"] = dict(KITS["mbappe"], face=None)
def faces_on():
    pass   # drawn heads now (fig3d.draw_head); photo heads stay only on the progress bar and name tags

SCENES = dict(l1=S_hook, l2=S_stats, l3=S_speed, l4=S_momentum, l5=S_lean, l6=S_arsenal, l7=S_mbappe, l8=S_compare, l9=S_deal, l10=S_end)

def _scene(k, T):
    return SCENES[k](T, T - B0(k) if k != "l1" else T)
# ------------------------------------------------------------------ transitions (Harry 6 Dec: "get creative ... a character
# moving across a screen ... clean continuous", after the TikTok "salt transition"): something from the video carries you in.
TR = 0.56
TRANS = {"l2": ("net", None), "l3": ("flip", None), "l4": ("runner", "cunha"), "l5": ("slide", None),
         "l6": ("keeper", None), "l7": ("var", None), "l8": ("ball", None), "l9": ("card", None), "l10": ("runner", "mbappe")}
def sstep(a, b, x): x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x)
_RUN = {}
def runner_sprite(kind, t):
    """A big Cunha / Mbappe running in profile, transparent background, for the run-across wipe."""
    key = (kind, round(t * 30))
    if key not in _RUN:
        J = striker(kind, (t * 0.65) % 0.6, 0, 0); p = J["pelvis"]
        cam = Cam([p[0], 1.0, p[2] + 3.1], [p[0], 0.95, p[2]], fov=46, W=900, H=1500, cy=760)
        L = Image.new("RGBA", (900, 1500), (0, 0, 0, 0)); draw_men(L, cam, [(J, KITS[kind], 1)])
        a = np.array(L); g = (a[..., 1] > 80) & (a[..., 0] < 60) & (a[..., 2] < 70); a[g, 3] = 0   # drop the drawn shadow
        _RUN[key] = Image.fromarray(a)
    return _RUN[key]
def sprite(name):
    """Big transparent cut-outs of the 3D men for the wipes: a sliding Cunha, a diving keeper."""
    if name not in _RUN:
        if name == "slide":
            J = striker("cunha", TC + 0.3, 0, 0); p = J["pelvis"]; cam = Cam([p[0] + 0.2, 0.7, p[2] + 3.0], [p[0] + 0.2, 0.45, p[2]], fov=50, W=1000, H=900, cy=470)
            L = Image.new("RGBA", (1000, 900), (0, 0, 0, 0)); draw_men(L, cam, [(J, KITS["cunha"], 1)])
        else:
            J = keeper_at(TC + 0.6, 2.5, TC); p = J["pelvis"]; cam = Cam([p[0] - 3.2, p[1] + 0.2, p[2]], [p[0], p[1], p[2]], fov=55, W=1100, H=1100, cy=550)
            L = Image.new("RGBA", (1100, 1100), (0, 0, 0, 0)); draw_men(L, cam, [(J, KITS["keeper"], 1)])
        a = np.array(L); g = (a[..., 1] > 80) & (a[..., 0] < 60) & (a[..., 2] < 70); a[g, 3] = 0; _RUN[name] = Image.fromarray(a)
    return _RUN[name]
def side_mask(px, py, nx, ny):
    """White where (x - px, y - py) . (nx, ny) < 0: the side of a line the wipe has already passed."""
    yy, xx = np.mgrid[0:H, 0:W]; return Image.fromarray((((xx - px) * nx + (yy - py) * ny) < 0).astype(np.uint8) * 255)
def transition(kind, arg, A, Bm, p):
    if kind == "net":      # the ball hits the net: the net fills the screen, bulges at us, and the next scene is behind it
        out = A.copy() if p < 0.5 else Bm.copy(); d = ImageDraw.Draw(out, "RGBA")
        k = sstep(0, 0.5, p) if p < 0.5 else 1 - sstep(0.5, 1, p) * 0.0; z = 1 + 2.6 * sstep(0.35, 1, p); al = int(255 * (1 - sstep(0.7, 1, p)))
        if p < 0.5: d.rectangle([0, 0, W, H], fill=(8, 12, 20, int(120 * k)))
        step = 90 * z; cx, cy = W / 2, H / 2
        if al > 0 and k > 0.02:
            n = int(14 / z) + 6
            for i in range(-n, n + 1):
                for sgn in (1, -1):
                    pts = []
                    for j in range(-n, n + 1):
                        x, y = cx + (i + j) * step * 0.5 * sgn, cy + (j - i) * step * 0.5 * 1.0
                        r = math.hypot(x - cx, y - cy) / 900; bul = 1 + 0.35 * math.exp(-r * r * 3) * math.sin(math.pi * min(1, p * 2))
                        pts.append((cx + (x - cx) * bul, cy + (y - cy) * bul))
                    d.line(pts, fill=(245, 245, 245, int(al * min(1, k * 1.5))), width=max(3, int(5 * z)))
        return out
    if kind == "flip":     # stadium scoreboard: strips flip over, top to bottom
        out = A.copy(); n = 12; hh = H / n
        for i in range(n):
            q = sstep(0, 1, (p - i * 0.035) / 0.58); y0 = int(i * hh); y1 = int((i + 1) * hh)
            src, s = (A, 1 - q * 2) if q < 0.5 else (Bm, q * 2 - 1)
            strip = src.crop((0, y0, W, y1)); hs = max(1, int((y1 - y0) * s)); cy = (y0 + y1) / 2
            out.paste(Image.new("RGB", (W, y1 - y0), (6, 8, 14)), (0, y0))
            out.paste(strip.resize((W, hs)), (0, int(cy - hs / 2)))
            ImageDraw.Draw(out).line([(0, y1 - 2), (W, y1 - 2)], fill=(0, 0, 0), width=4)
        return out
    if kind == "slide":    # Cunha slides in along the bottom and kicks up a wall of turf; it falls away on the next scene
        out = A.copy() if p < 0.55 else Bm.copy(); rng = np.random.default_rng(7)
        top = H * (1.05 - 1.25 * sstep(0, 0.5, p)) if p < 0.55 else H * (-0.2 - 1.2 * sstep(0.55, 1, p))
        d = ImageDraw.Draw(out)
        if p < 0.55:
            xs = np.linspace(-20, W + 20, 40); pts = [(x, top + 60 * math.sin(x / 70 + p * 9) + rng.uniform(-30, 30)) for x in xs]
            d.polygon(pts + [(W + 20, H + 20), (-20, H + 20)], fill=(46, 140, 64))
            for _ in range(160):
                x = rng.uniform(0, W); y = top + rng.uniform(-260, 500); r = rng.uniform(6, 22)
                d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6], fill=[(52, 150, 70), (96, 70, 44), (70, 170, 84)][int(rng.integers(0, 3))])
            S = sprite("slide"); x = -500 + sstep(0, 0.5, p) * (W + 200); out.paste(S, (int(x), int(H - 880)), S)
        else:
            for _ in range(90):   # clods falling off the top
                x = rng.uniform(0, W); y = H * (1 - 1.8 * sstep(0.55, 1, p)) + rng.uniform(-800, 0); r = rng.uniform(6, 18)
                if y > -40: d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6], fill=(96, 70, 44))
        return out
    if kind == "keeper":   # the keeper flies across at full stretch; the next scene is everywhere he has passed
        q = sstep(0, 1, p); x = -500 + q * (W + 1000); y = H * 0.78 - q * H * 0.5
        out = A.copy(); out.paste(Bm, (0, 0), side_mask(x - 120, y + 60, 0.83, -0.55))
        S = sprite("keeper").rotate(-15 + 25 * q, resample=Image.BICUBIC); out.paste(S, (int(x - S.width / 2), int(y - S.height / 2)), S); return out
    if kind == "var":      # the referee draws the TV screen; we go into the check
        out = A.copy(); d = ImageDraw.Draw(out, "RGBA"); bw, bh = 620, 380; cx, cy = W / 2, H * 0.46
        if p < 0.45:
            d.rectangle([0, 0, W, H], fill=(6, 10, 18, int(150 * sstep(0, 0.2, p))))
            per = 2 * (bw + bh); L = per * sstep(0.05, 0.42, p); x0, y0 = cx - bw / 2, cy - bh / 2
            path = [(x0, y0), (x0 + bw, y0), (x0 + bw, y0 + bh), (x0, y0 + bh), (x0, y0)]; acc = 0
            for (ax, ay), (bx, by) in zip(path, path[1:]):
                seg = math.hypot(bx - ax, by - ay)
                if L <= acc: break
                t = min(1, (L - acc) / seg); d.line([(ax, ay), (ax + (bx - ax) * t, ay + (by - ay) * t)], fill=WHITE, width=14); acc += seg
            text_c(d, cx, y0 - 110, "VAR CHECK", 64)
        else:
            q = sstep(0.45, 1, p); w = bw + (W + 40 - bw) * q; h = bh + (H + 40 - bh) * q; yc = cy + (H / 2 - cy) * q
            inner = Bm.resize((int(w), int(h)), Image.BILINEAR) if q < 0.999 else Bm
            out = A.copy(); d = ImageDraw.Draw(out, "RGBA"); d.rectangle([0, 0, W, H], fill=(6, 10, 18, 150))
            out.paste(inner, (int(cx - w / 2), int(yc - h / 2))); d = ImageDraw.Draw(out)
            d.rectangle([cx - w / 2, yc - h / 2, cx + w / 2, yc + h / 2], outline=WHITE, width=14)
        return out
    if kind == "card":     # a yellow card held up at the camera; it fills the screen, then drops away on the next scene
        out = A.copy() if p < 0.5 else Bm.copy()
        q = sstep(0, 0.5, p); s = 0.15 + 3.2 * q * q if p < 0.5 else 3.35; yoff = 0 if p < 0.5 else H * 1.4 * sstep(0.5, 1, p) ** 1.5
        cw, ch = 420, 600; C = Image.new("RGBA", (cw + 30, ch + 30), (0, 0, 0, 0)); g = ImageDraw.Draw(C)
        g.rounded_rectangle([15, 15, 15 + cw, 15 + ch], radius=34, fill=(250, 214, 30), outline=DARK, width=10)
        C = C.rotate((-8 + 8 * q) if p < 0.5 else -4 * sstep(0.5, 1, p) * 6, resample=Image.BICUBIC, expand=True)
        kit.paste_at(out, C, s, W / 2, H / 2 + yoff); return out
    if kind == "runner":   # he sprints across; the next scene is behind him
        x = -380 + p * (W + 760); out = A.copy(); cut = int(min(W, max(0, x)))
        if cut > 0: out.paste(Bm.crop((0, 0, cut, H)), (0, 0))
        d = ImageDraw.Draw(out)
        for i, y in enumerate((700, 860, 1020, 1180, 1340)):   # speed lines trailing him
            ln = 260 + 90 * (i % 2); d.line([(x - 300 - ln, y), (x - 300, y)], fill=(255, 255, 255), width=10 - 2 * (i % 2))
        d.rectangle([cut - 8, 0, cut, H], fill=WHITE)
        S = runner_sprite(arg, p * 0.56); out.paste(S, (int(x - 450), 360), S); return out
    if kind == "ball":     # the ball is struck at the camera; the next scene is inside it
        q = p ** 1.8; r = 50 * math.exp(q * math.log(2600 / 50)); cx = W * (0.15 + 0.35 * sstep(0, 0.7, p)); cy = H * (1.02 - 0.52 * sstep(0, 0.7, p))
        out = A.copy()
        if p > 0.38:
            m = Image.new("L", (W, H), 0); ri = r * 0.93; ImageDraw.Draw(m).ellipse([cx - ri, cy - ri, cx + ri, cy + ri], fill=255); out.paste(Bm, (0, 0), m)
        d = ImageDraw.Draw(out); w = max(6, int(r * 0.07))
        if p <= 0.38:
            L = ball_icon(max(8, int(r)), WHITE).rotate(-p * 900, resample=Image.BICUBIC); out.paste(L, (int(cx - L.width / 2), int(cy - L.height / 2)), L)
        else: d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=DARK, width=w)
        return out
    if kind == "dive":     # dive into one spot of this scene and come out in the next (dir -1: pull back out of it)
        fx, fy, dr = arg; q = sstep(0, 1, p)
        if dr < 0: A, Bm, q = Bm, A, 1 - q
        z = 1 + 4 * q * q; Az = A.resize((int(W * z), int(H * z)), Image.BILINEAR)
        Az = Az.crop((int(fx * z - fx), int(fy * z - fy), int(fx * z - fx) + W, int(fy * z - fy) + H))
        zb = 0.55 + 0.45 * sstep(0.3, 1, q); Bz = Bm.resize((int(W * zb), int(H * zb)), Image.BILINEAR)
        Bf = Image.new("RGB", (W, H), DARK); Bf.paste(Bz, ((W - Bz.width) // 2, (H - Bz.height) // 2))
        return Image.blend(Az, Bf, sstep(0.35, 0.75, q))
def frame(T):
    k = line_at(T); i = LINES.index(k)
    nb = B0(LINES[i + 1]) if i + 1 < len(LINES) else 1e9
    if i > 0 and T < B0(k) + TR / 2: a, b, t0 = LINES[i - 1], k, B0(k)
    elif T > nb - TR / 2: a, b, t0 = k, LINES[i + 1], nb
    else: a = None
    if a is None: im = _scene(k, T).convert("RGB")
    else:
        p = min(1, max(0, (T - (t0 - TR / 2)) / TR))
        A = _scene(a, min(T, t0 - 1e-3)).convert("RGB"); Bm = _scene(b, max(T, t0)).convert("RGB")
        im = transition(*TRANS[b], A, Bm, p)
    progress(im, T); (captions if VARIANT == "A" else captions_b)(im, T)
    return im

def save(i):
    p = f"{WK}/frames/f{i:05d}.png"
    if not os.path.exists(p): frame(i / FPS).save(p, compress_level=1)

# ------------------------------------------------------------------ sound: voice, a light kit groove, hits on the beats
def audio():
    SR = kit.SR; n = int(TOTAL * SR) + SR; mixd = np.zeros(n, np.float32); vo = np.zeros(n, np.float32)
    def add(buf, x, t, g=1.0):
        i = int(t * SR); x = x[: max(0, n - i)]; buf[i:i + len(x)] += x * g
    import soundfile as sf
    for k in LINES:
        x, sr = sf.read(f"{WK}/vo/{k}.wav", dtype="float32")
        if x.ndim > 1: x = x.mean(1)
        if sr != SR:
            x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x).astype(np.float32)
        add(vo, x, START[k], 1.0)
    SFX = REPO + "/public/sfx/"
    def load(path, start=0.0, dur=None):
        cmd = ["ffmpeg", "-v", "error", "-ss", str(start)] + (["-t", str(dur)] if dur else []) + ["-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"]
        return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()
    kick_h, net, cheer, cheer_s, groan, tick = (load(SFX + f) for f in ("kick-hard.mp3", "goal-net.mp3", "crowd-cheer-stadium.mp3",
                                                                      "crowd-cheer-small.mp3", "crowd-groan.mp3", "star-tick.mp3"))
    soft = load(SFX + "kick-soft.mp3")
    shutter = load(SFX + "cut-camera-shutters.mp3", 0, 0.22); shutter[-400:] *= np.linspace(1, 0, 400)
    # music: our own game track (original, CC0 samples), under the voice and ducked while he talks
    mus = load(REPO + "/public/star/music/02-working-it-out.mp3")[:n]; music = np.zeros(n, np.float32); music[:len(mus)] = mus
    env = np.convolve(np.abs(vo), np.ones(SR // 10) / (SR // 10), "same"); duck = 1 - 0.55 * np.clip(env / 0.05, 0, 1)
    duck = np.convolve(duck, np.ones(SR // 8) / (SR // 8), "same")
    fade = np.clip((T_END_VO + 0.9 - np.arange(n) / SR) / 0.9, 0, 1)
    music *= 0.42 * duck * fade
    # the chapter checkpoints and every push between sections
    for c in CH_T[1:]: add(mixd, tick, c, 0.6); add(mixd, kit.kick(0.9), c, 0.35)
    keeper_s, whistle, whistle_s = load(SFX + "keeper-save.mp3"), load(SFX + "whistle-full.mp3", 0, 0.9), load(SFX + "whistle-half.mp3", 0, 0.5)
    for k in LINES[1:]:
        kind = TRANS[k][0]; t0 = B0(k) - TR / 2
        if kind == "ball": add(mixd, kick_h, t0, 0.8)
        elif kind == "runner":
            for j in range(5): add(mixd, soft, t0 + 0.05 + j * 0.11, 0.45)
        elif kind == "net": add(mixd, kick_h, t0 - 0.05, 0.7); add(mixd, net, t0 + 0.15, 0.8)
        elif kind == "flip":
            for j in range(12): add(mixd, tick, t0 + j * 0.03 + 0.12, 0.25)
        elif kind == "slide": add(mixd, soft, t0, 0.6); add(mixd, groan, t0 + 0.1, 0.25)
        elif kind == "keeper": add(mixd, keeper_s, t0 + 0.05, 0.7)
        elif kind == "var": add(mixd, whistle_s, t0, 0.35)
        elif kind == "card": add(mixd, whistle, t0, 0.4)
    # real photos: a camera shutter and a hit on every one
    for t0, lst in ((0.0, CUNHA_PH), (B0("l7"), MBAPPE_PH)):
        for i in range(len(lst)): add(mixd, shutter, t0 + i * PH_EACH, 0.5); add(mixd, kit.kick(0.9), t0 + i * PH_EACH, 0.45)
    L = LEAD["l2"]; uf = wtime("l2", "fifteen") + L; ux = wtime("l2", "eight") + L; E = max(0.2, (uf - 0.45) / len(GOALS)); b2 = B0("l2")
    for i in range(len(GOALS)): add(mixd, shutter, b2 + 0.02 + i * E, 0.6); add(mixd, kit.kick(1.0), b2 + 0.02 + i * E, 0.5)
    t_xg = max(ux, uf + 15 * 0.06 + 0.1)
    for i in range(15): add(mixd, tick, b2 + uf + i * 0.06, 0.25 if i < 9 else 0.4)
    for i in range(9): add(mixd, kit.hat(), b2 + t_xg + i * 0.08, 0.25)
    add(mixd, cheer_s, b2 + t_xg + 9 * 0.08 + 0.25, 0.5)
    # the shots: boot on ball at the moment of contact, the net, the crowd
    PT = PH_EACH * len(CUNHA_PH)
    add(mixd, kick_h, PT + 0.7, 0.9); add(mixd, net, PT + 0.7 + 0.62, 0.6); add(mixd, cheer, PT + 0.7 + 0.5, 0.35)
    add(mixd, kick_h, B0("l4") + 0.66, 0.8); add(mixd, groan, B0("l4") + 1.84, 0.4)
    add(mixd, kick_h, B0("l5") + 2.08, 0.8)
    add(mixd, net, B0("l5") + 2.08 + 0.62 / 0.24, 0.5)
    add(mixd, kick_h, B0("l7") + PH_EACH * len(MBAPPE_PH) + 0.97, 0.9)
    add(mixd, kick_h, B0("l8") + 1.21, 0.8)
    add(mixd, kit.crash(), PT + 2.15, 0.35); add(mixd, kit.kick(0.8), PT + 2.15, 0.8)   # the WHY? freeze
    add(mixd, kit.crash(), T_END_VO + 0.05, 0.5); add(mixd, kit.kick(0.8), T_END_VO + 0.05, 0.9); add(mixd, cheer, T_END_VO + 0.05, 0.35)
    mixd = kit.room(mixd) if hasattr(kit, "room") else mixd
    out = vo * 0.95 + mixd * 0.55 + music; out = out[: int(TOTAL * SR)]
    out = out / max(1.0, np.abs(out).max() / 0.95)
    sf.write(WK + "/mix.wav", out, SR)

if __name__ == "__main__":
    if "--still" in sys.argv:
        sd = "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/cunha"
        ts = [float(a) for a in sys.argv[sys.argv.index("--still") + 1:]]
        ims = [frame(t).resize((540, 960)) for t in ts]
        sheet = Image.new("RGB", (540 * len(ims), 960))
        for i, a in enumerate(ims): sheet.paste(a, (540 * i, 0))
        sheet.save(sd + "/stills.jpg", quality=88); print(sd + "/stills.jpg", {k: round(v, 2) for k, v in START.items()}, round(TOTAL, 2)); sys.exit()
    os.makedirs(WK + "/frames", exist_ok=True)
    N = int(TOTAL * FPS)
    with Pool(4) as p: p.map(save, range(N), chunksize=20)
    audio()
    out = HERE + f"/knowitball-v31-cunha-slip-{VARIANT}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", WK + "/frames/f%05d.png", "-i", WK + "/mix.wav",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-tune", "animation", "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", "-shortest", out], check=True)
    frame(PH_EACH * 3 + 1.95).convert("RGB").save(HERE + "/cover.jpg", quality=94) if VARIANT == "A" else None
    print(out, round(TOTAL, 2))
