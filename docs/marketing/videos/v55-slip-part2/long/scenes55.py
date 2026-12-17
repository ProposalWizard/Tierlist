"""v55 long: every scene. A scene is fn(u, c): u = seconds since the scene started, c.w("word") = when that word is said
(seconds since the scene started), c.D = the scene's length. Scenes start on a line (build_list), so a new voice re-times
them all. Facts on screen come only from ../script.md. Look: v32's Tifo print kit (kit32.py), our 3D men (ILLUSTRATION).
No sound cues are made here: the only sounds in this video are the voice and one music bed (Harry's hard rule)."""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); V32 = HERE + "/../../v32-raphinha-explainer/long"
sys.path.insert(0, HERE); sys.path.insert(0, V32)
import kit32 as KT
from kit32 import *
import men3d as M
from men3d import draw_men7, striker, ball_at, keeper_at, run_pose, mix7, skeleton7, TC, KITS
from fig3d_snap import ease
from core_long import cam16, scene3d
import poses55 as P

REPO = KT.REPO
B = None
def bind(b):
    global B; B = b
_FAST = []
def fast(T): return any(a <= T <= b for a, b in _FAST)

class Ctx:
    def __init__(s, sc, T, end): s.sc = sc; s.T = T; s.t0 = sc["start"]; s.D = end - sc["start"]; s.key = sc["key"]
    def w(s, word, nth=0, key=None, end=False): return B.wt(key or s.key, word, nth, end) - s.t0
    def ls(s, key=None): return B.S(key or s.key) - s.t0
    def le(s, key=None): return B.E(key or s.key) - s.t0

# ================================================================== kits (plain mannequin heads: never a real face)
def _plain(k): k = dict(k); k.pop("look", None); return k
KIT = {
    "cunha": _plain(KITS["cunha"]),
    "bell": dict(shirt=(244, 244, 246), shorts=(26, 36, 86), socks=(244, 244, 246), skin=(132, 92, 66), hair=(26, 20, 16), boots=(240, 240, 240)),
    "bellrm": dict(shirt=(244, 244, 246), shorts=(244, 244, 246), socks=(244, 244, 246), skin=(132, 92, 66), hair=(26, 20, 16), boots=(30, 30, 34)),
    "terry": dict(shirt=(18, 64, 160), shorts=(18, 64, 160), socks=(244, 244, 246), skin=(226, 186, 156), hair=(70, 50, 30), boots=(20, 20, 20)),
    "drib": dict(shirt=(240, 160, 40), shorts=(20, 22, 28), socks=(240, 160, 40), skin=(170, 120, 90), hair=(30, 22, 16), boots=(250, 250, 250)),
    "grey": dict(shirt=(150, 158, 170), shorts=(110, 118, 130), socks=(150, 158, 170), skin=(170, 176, 186), hair=(110, 118, 130), boots=(90, 96, 106)),
    "keeper": _plain(KITS["keeper"]), "opp": dict(shirt=(40, 90, 200), shorts=(250, 250, 250), socks=(40, 90, 200), skin=(214, 172, 140), hair=(80, 56, 30), boots=(20, 20, 20)),
}
M.SHIRT_TXT.update({"bellrm": ((196, 160, 60), "5"), "cunha": ((255, 255, 255), "10"), "bell": ((26, 36, 86), "10"), "terry": ((255, 255, 255), "26"), "drib": ((20, 22, 28), "7")})

# ================================================================== shared pieces
def comp(im, L, x, y):
    x, y = int(x), int(y); cx0, cy0 = max(0, -x), max(0, -y)
    if cx0 >= L.width or cy0 >= L.height or x >= im.width or y >= im.height: return
    im.alpha_composite(L.crop((cx0, cy0, L.width, L.height)) if cx0 or cy0 else L, (x + cx0, y + cy0))
def ground(u=0.0, seed=0):
    return zoom(KT.tifo_ground(), 1.04 + 0.015 * math.sin(u * 0.3 + seed), 960 + 30 * math.sin(u * 0.2 + seed), 540)
def illus16(im): illus(im, y=150)
def srcline(im, t):
    d = ImageDraw.Draw(im); f = PX(20); tw = d.textlength(t, font=f); x = SAFE[2] - tw; y = 852
    d.text((x, y), t, font=f, fill=(236, 238, 242), stroke_width=3, stroke_fill=DARK); reg("fx:source", (x, y, x + tw, y + 28))
def ink():
    return KT.NAVY if KT.is_light(KT.chap_col()) else KT.CREAM

# ---- real cut-outs (press / Wikimedia photos, in .recordings only, greyscale print look, never altered)
CUTS = {"bell": (REPO + "/.recordings/statics/photos/cut_bellingham.png", "Press photo"),
        "cunha": (REPO + "/.recordings/v31/photos/cut_cunha_strike.png", "Photo: Wikimedia Commons"),
        "cunha_floor": (REPO + "/.recordings/v31/photos/cut_cunha_floor.png", "Press photo")}
_C = {}
def rcut(name, h):
    key = (name, int(h))
    if key not in _C:
        L = Image.open(CUTS[name][0]).convert("RGBA")
        if max(L.size) > 2000: L.thumbnail((2000, 2000), Image.LANCZOS)
        L = clean(trim(L)); L = sized(L, int(h)); L = KT.mono_cut(L)
        a = np.array(L.getchannel("A")).astype(np.float32); n = int(L.height * 0.16); a[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.4
        L.putalpha(Image.fromarray(a.astype(np.uint8))); _C[key] = pad(L, 12)
    return _C[key]
def put_cut(im, name, h, cx, top, u=0.0, k=1.0):
    """A real cut-out that slides up into place (k 0..1) and floats a little; flat Tifo shadow; credit bottom right."""
    if k <= 0: return
    C = rcut(name, h); bob = 6 * math.sin(6.283 * u / 2.7 + len(name))
    x = cx - C.width / 2; y = top + (1 - eout(k)) * 140 + bob
    KT.flat_shadow(im, C, x, y); comp(im, C if k >= 1 else fade(C, min(1, k * 2)), x, y)
    reg("head:" + name, (x + C.width * 0.25, y + 10, x + C.width * 0.75, y + C.height * 0.28))
    d = ImageDraw.Draw(im); f = PX(19); t = CUTS[name][1]; tw = d.textlength(t, font=f)
    d.text((SAFE[2] - tw, 1040 - 26), t, font=f, fill=(226, 230, 236), stroke_width=3, stroke_fill=DARK); reg("fx:credit", (SAFE[2] - tw, 1014, SAFE[2], 1040))

# ---- a comment card (from part 1's comments: the words only, no username, no avatar photo)
def wrap(t, f, w):
    m = ImageDraw.Draw(Image.new("L", (1, 1))); out, ln = [], ""
    for wd in t.split():
        tr = (ln + " " + wd).strip()
        if m.textlength(tr, font=f) <= w: ln = tr
        else: out.append(ln); ln = wd
    out.append(ln); return out
_CC = {}
def comment_card(text, likes=None, who="A VIEWER, IN THE COMMENTS", w=1100, size=44, reply_to=None):
    key = (text, likes, who, w, size, reply_to)
    if key in _CC: return _CC[key]
    f = PB(size); fs = PX(24); lines = wrap(text, f, w - 140); lh = int(size * 1.32)
    top = 96 + (70 if reply_to else 0); hh = top + lh * len(lines) + (90 if likes is not None else 40)
    L = Image.new("RGBA", (w + 16, hh + 16), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rectangle([16, 16, w + 15, hh + 15], fill=(14, 17, 22)); d.rectangle([0, 0, w - 1, hh - 1], fill=KT.CREAM)
    d.rectangle([0, 0, 18, hh - 1], fill=GREEN)
    d.ellipse([52, 26, 104, 78], fill=(150, 158, 170)); d.ellipse([68, 34, 88, 54], fill=(230, 232, 236)); d.chord([58, 52, 98, 92], 180, 360, fill=(230, 232, 236))
    d.text((126, 36), who, font=fs, fill=(90, 96, 108))
    if reply_to:
        d.rectangle([52, 96, w - 40, 150], fill=(226, 220, 204)); d.text((70, 106), "REPLYING TO: " + reply_to, font=PX(22), fill=(90, 96, 108))
    for i, ln in enumerate(lines): d.text((52, top + i * lh), ln, font=f, fill=INK)
    if likes is not None:
        y = top + lh * len(lines) + 24; x = 52
        d.polygon([(x, y + 34), (x, y + 14), (x + 10, y + 14), (x + 22, y - 2), (x + 28, y), (x + 24, y + 12), (x + 40, y + 12), (x + 40, y + 34)], fill=(60, 66, 78))
        d.text((x + 56, y), f"{likes} LIKES", font=PX(26), fill=(60, 66, 78))
    _CC[key] = L; return L
def drop_card(im, L, u, cx, cy, name):
    if u <= 0: return
    k = eout(min(1, u / 0.28)); y = cy + (1 - k) * 60
    comp(im, L if k >= 1 else fade(L, min(1, u / 0.12)), cx - L.width / 2, y - L.height / 2)
    reg("label:card:" + name, (cx - L.width / 2, y - L.height / 2, cx + L.width / 2, y + L.height / 2))

def kicker(im, t, u, x=SAFE[0], y=176, col=None):
    """The chapter's small black label top-left (under the bar)."""
    if u <= 0: return
    L = KT.block(t, PX(30), (14, 17, 22), WHITE, edge=col or (255, 190, 30), padx=18, pady=8); comp(im, L, x, y); reg("label:kicker", (x, y, x + L.width, y + L.height))

# ---- 3D helpers
def mini(J, kit, h, cam_eye, look, name="m"):
    """Render one man to a transparent layer h px tall (for cards and rows)."""
    from fig3d_snap import Cam
    cam = Cam(cam_eye, look, fov=40, W=700, H=700, cy=350); L = Image.new("RGBA", (700, 700), (0, 0, 0, 0))
    draw_men7(L, cam, [(J, kit, name)], text=False, boxes=False)
    a = np.array(L); g = (a[..., 1] > 80) & (a[..., 0] < 60) & (a[..., 2] < 70); a[g, 3] = 0; L = Image.fromarray(a); bb = L.getbbox()
    L = L.crop(bb); return L.resize((max(1, int(h * L.width / L.height)), int(h)), Image.LANCZOS)
def feet_zone(d, cam, J, col):
    pts = [cam.p([J[k][0], 0.01, J[k][2]])[:2] for k in ("ankL", "toeL", "toeR", "ankR")]
    cx = sum(p[0] for p in pts) / 4; cy = sum(p[1] for p in pts) / 4
    pts = sorted(pts, key=lambda p: math.atan2(p[1] - cy, p[0] - cx))
    pts = [(cx + (p[0] - cx) * 1.35, cy + (p[1] - cy) * 1.35 + 0) for p in pts]
    d.polygon(pts, fill=col + (120,), outline=col + (255,)); return pts
def com_dot(d, cam, J, off=(0, 0), col=RED, r=20):
    p = J["pelvis"] + np.array([off[0], 0.05, off[1]]); a = cam.p(p)[:2]; g = cam.p([p[0], 0.01, p[2]])[:2]
    dotted(d, a, g, col=WHITE, w=5, dash=12, gap=8)
    d.ellipse([g[0] - 9, g[1] - 5, g[0] + 9, g[1] + 5], fill=WHITE)
    d.ellipse([a[0] - r - 5, a[1] - r - 5, a[0] + r + 5, a[1] + r + 5], fill=DARK); d.ellipse([a[0] - r, a[1] - r, a[0] + r, a[1] + r], fill=col)
    return a, g
def front_cam(x, z, d=5.2, h=1.3, foc=1500, cy=600):
    return cam16([x, h, z + d], [x, 0.85, z], foc=foc, cy=cy)

# ================================================================== CHAPTER: THE SLIP
def cunha_shot(at, x0=-22.0, z0=-6.0, tgt=(0.3, 0.55, 3.1)):
    J = striker("cunha", at, x0, z0); b = ball_at("cunha", at, x0, z0, tgt, 2.2)
    tr = [ball_at("cunha", at - i * 0.03, x0, z0, tgt, 2.2) for i in range(14, -1, -1)] if at > TC else None
    K = keeper_at(at, tgt[2], TC + 0.32); return J, K, b, tr
def bell_lunge(u, t_down=1.5):
    """Bellingham (Real Madrid white) stretches for a ball and ends on the grass: stand, lunge, down."""
    k = sstep(0.0, t_down * 0.6, u); k2 = sstep(t_down * 0.6, t_down, u)
    p = mix7(P.STAND, P.LUNGE, k) if k2 <= 0 else mix7(P.LUNGE, P.LUNGE_FLAT, k2)
    J = skeleton7(p, (-12, 0), yaw=0); b = np.array([-12 + 0.6 + 1.6 * sstep(0, t_down * 0.6, u) + 0.4 * min(0.5, max(0, u - t_down * 0.6)), 0.11, 0.0])
    return J, b
def s_hook(u, c):
    """H1 (0:00): 3D Bellingham lunges for the ball and ends on the floor; SHOT · PASS · TACKLE stamp on."""
    J, b = bell_lunge(u); k = sstep(0, c.D, u)
    cam = cam16([-11.0 + 0.3 * k, 1.05, 5.4 - 1.0 * k], [-11.0, 0.55, 0], foc=1400 + 150 * k, cy=640)
    im = scene3d(cam, [(J, KIT["bellrm"], "bellrm")], [(b, None)])
    if u > 0.3: label(im, "JUDE BELLINGHAM", 420, 250, size=44, bg=(14, 17, 22), fg=WHITE, name="name")
    if u > c.w("floor") - 0.05: stamp(im, "ALWAYS ON THE FLOOR", u - c.w("floor") + 0.05, 1380, 250, size=56, bg=RED, name="floor")
    for i, wd in enumerate(("shot", "pass", "tackle")):
        tw = c.w(wd) - 0.05
        if u >= tw: stamp(im, wd.upper(), u - tw, 1180 + i * 260, 370, size=46, bg=(GREEN, YEL, KT.CREAM)[i], fg=INK, name="h" + wd)
    illus16(im); return im
def s_alaves(u, c):
    """H2: the Alaves red card, as the referee gave it (BBC Sport). We never say whether it was a dive."""
    im = ground(u, 1); kicker(im, "LA LIGA · 28 NOVEMBER 2026", u)
    scoreboard(im, "REAL MADRID", 1, "ALAVÉS", 2, clock="88'", sub="BERNABÉU", y=440)
    tw = c.w("sent") - 0.1
    if u > tw: stamp(im, "SECOND YELLOW: DIVING", u - tw, W / 2, 760, size=56, bg=RED, name="red")
    srcline(im, "Source: BBC Sport, 28 Nov 2026"); return im
def s_notdive(u, c):
    """H3: his real cut-out; DIVING? crossed out on "isn't"."""
    im = ground(u, 2); put_cut(im, "bell", 760, 1500, 170, u, k=sstep(0, 0.3, u))
    tifo(im, "DIVING?", 620, 430, size=120, bg=WHITE, edge=RED, s=pop(u - 0.05), name="dv")
    if u > c.w("most") - 0.1: label(im, "MOST OF THE TIME", 620, 270, size=40, bg=(14, 17, 22), fg=WHITE, name="most")
    ti = c.w("isn") - 0.05
    if u > ti: cross(ImageDraw.Draw(im), 620, 430, 150, RED, min(1, (u - ti) / 0.25))
    if u > c.w("all") - 0.1: stamp(im, "NOT A DIVE", u - c.w("all") + 0.1, 620, 650, size=56, bg=GREEN, name="nd")
    return im
def s_cold(u, c):
    """L01: our 3D Cunha strikes and slips (the habit on screen at 0:00), then the camera holds on him on the grass."""
    at = min(TC + 0.75, 0.25 + u * 0.55); J, K, b, tr = cunha_shot(at)
    p0 = striker("cunha", TC, -22.0, -6.0)["pelvis"]; k = sstep(0, c.D, u)
    cam = cam16([p0[0] - 4.8 + 1.2 * k, 1.8, p0[2] - 3.6 + 0.6 * k], [p0[0] + 7.5, 0.6, p0[2] + 4.4], foc=1250 + 160 * k, cy=470)
    im = scene3d(cam, [(K, KIT["keeper"], "keeper"), (J, KIT["cunha"], "cunha")], [(b, tr)])
    if u > c.w("matheus") - 0.1: label(im, "MATHEUS CUNHA", 520, 250, size=44, bg=(200, 16, 46), name="name")
    if u > c.w("falls") - 0.05: stamp(im, "FALLS OVER", u - c.w("falls") + 0.05, 1420, 300, size=58, bg=RED, name="falls")
    kicker(im, "PART 1", u - 0.2)
    illus16(im); return im

NAMES = [("Pulisic", "pulisic"), ("Dzeko", "dzeko"), ("Henry", "henry"), ("Mané", "man"), ("Mbappé", "mbapp")]
def s_names(u, c):
    """L02-L03: the comments pile in; each name you gave lands on its word."""
    im = ground(u); t0 = min(c.w("comments") - 0.15, 0.1)
    cards = [("Pulisic does the same", 24), ("Dzeko does it a lot too", 23), ("Henry did this a lot too", 5), ("Sadio Mane used to do this a lot as well", 0), ("Mbappe does that too", 1)]
    for i, (t, lk) in enumerate(cards):
        tt = t0 + 0.22 * i
        if u < tt: continue
        L = comment_card(t, lk, w=600, size=34); L = L.rotate((-3, 2, -1.5, 3, -2)[i], expand=True, resample=Image.BICUBIC)
        drop_card(im, L, u - tt, 420 + (i % 3) * 540 + (270 if i >= 3 else 0), 330 + (i // 3) * 270, f"c{i}")
    if u > c.ls("L03") - 0.2:
        im.alpha_composite(Image.new("RGBA", (W, H), (8, 10, 14, int(170 * sstep(0, 0.3, u - c.ls("L03") + 0.2)))))
        for i, (nm, w_) in enumerate(NAMES):
            tw = c.w(w_, key="L03") - 0.05
            if u >= tw: stamp(im, nm.upper(), u - tw, 330 + i * 315, 470 + (i % 2) * 120, size=64, bg=(KT.CREAM, YEL, GREEN, KT.CREAM, YEL)[i], fg=INK, name="n" + nm)
        if u > c.w("mbapp", key="L03") + 0.4: tifo(im, "9 PLAYERS NAMED IN 59 COMMENTS", W / 2, 760, size=40, name="nine")
    return im

def s_bell_comment(u, c):
    """L04: the Bellingham comment, word for word; then his cut-out; SHOT · PASS · TACKLE tick on."""
    im = ground(u, 2)
    L = comment_card("Jude Bellingham is literally ALWAYS on the floor after executing, regardless of if it's shot, pass, tackle, interception etc.", 6, w=860, size=40)
    drop_card(im, L, u - 0.05, 560, 450, "bell")
    tb = c.w("bellingham") - 0.1
    put_cut(im, "bell", 760, 1560, 160, u, k=sstep(tb, tb + 0.35, u))
    for i, (wd, t) in enumerate((("shot", "SHOT"), ("pass", "PASS"), ("tackle", "TACKLE"))):
        tw = c.w(wd) - 0.05
        if u >= tw:
            stamp(im, t, u - tw, 300 + i * 300, 800, size=50, bg=GREEN, fg=WHITE, name="t" + t)
    if u > c.w("everything") - 0.05: stamp(im, "EVERYTHING", u - c.w("everything") + 0.05, 1500, 860, size=56, bg=RED, name="every")
    return im

def s_question(u, c):
    """L05: the title question over a man frozen mid-tip (front-on 3D)."""
    k = sstep(0, 1.6, u); J = skeleton7(mix7(P.TIP, P.TIP_FALL, 0.55 * k), (-12, 0), yaw=90)
    cam = front_cam(-12, 0, d=5.4 - 0.5 * k, foc=1500, cy=640); im = scene3d(cam, [(J, KIT["drib"], "drib")])
    d = ImageDraw.Draw(im, "RGBA"); com_dot(d, cam, J, (0, 0))
    if u > c.w("just") - 0.1: tifo(im, "JUST SHOOTING?", 470, 250, size=60, name="q1", s=pop(u - c.w("just") + 0.1))
    if u > c.w("or") - 0.1: tifo(im, "OR PART OF BEING GOOD?", 1420, 250, size=56, bg=YEL, edge=RED, name="q2", s=pop(u - c.w("or") + 0.1))
    illus16(im); return im

# ================================================================== CHAPTER: THE RULE
def counter(im, cx, cy, v, label_, col, big=200):
    big_text(im, v, cx, cy, big, fg=col, name="cnt" + label_); tifo(im, label_, cx, cy + big * 0.85, size=36, bg=(14, 17, 22), fg=WHITE, edge=col, name="cl" + label_)
def s_numbers(u, c):
    im = ground(u, 3); kicker(im, "WOLVES · PREMIER LEAGUE 2024/25", u)
    ta, tb = c.w("fifteen") - 0.1, c.w("eight") - 0.1
    if u > ta: counter(im, 1320, 470, str(int(round(15 * eout((u - ta) / 0.8)))), "GOALS SCORED", GREEN)
    if u > tb:
        k = eout((u - tb) / 0.8); counter(im, 600, 470, f"{8.6 * k:.1f}", "EXPECTED (xG)", (200, 206, 220))
    tc = c.le() - 0.6
    if u > tc: stamp(im, "+6.4", u - tc, W / 2, 470, size=80, bg=YEL, fg=INK, name="plus")
    srcline(im, "Source: Opta Analyst, 28 May 2025"); return im

def s_recap3d(u, c):
    """L07: side-on slow motion of the part 1 shot; FULL SPEED · WIDE PLANT · LEAN; then he goes down."""
    te = c.w("down"); at = TC - 0.55 + (TC + 0.7 - (TC - 0.55)) * sstep(0, te + 0.2, u)
    J, K, b, tr = cunha_shot(at); p = J["pelvis"]
    cam = cam16([p[0] + 0.4, 1.15, p[2] + 6.4], [p[0] + 0.4, 0.8, p[2]], foc=1350, cy=600)
    im = scene3d(cam, [(J, KIT["cunha"], "cunha")], [(b, tr)])
    for i, (wd, t, col) in enumerate((("speed", "FULL SPEED", GREEN), ("plants", "WIDE PLANT", YEL), ("leans", "LEAN AWAY", KT.CREAM))):
        tw = c.w(wd) - 0.1
        if u >= tw: stamp(im, t, u - tw, 330 + i * 420, 250, size=46, bg=col, fg=INK, name="r" + t)
    if u > te - 0.05: stamp(im, "HE GOES DOWN", u - te + 0.05, 1500, 640, size=56, bg=RED, name="down")
    illus16(im); return im

def s_forward(u, c):
    im = ground(u, 4); kicker(im, "THE MOST LIKED EXPLANATION", u)
    L = comment_card("As a forward I can tell you it's about balance, you get more time to angle the shot when you don't have to worry about planting your foot after the shot is made.", 80, who="A FORWARD, IN THE COMMENTS", w=1300, size=46)
    drop_card(im, L, u - 0.1, W / 2, 520, "fwd")
    if u > c.w("angle") - 0.1: stamp(im, "MORE TIME TO ANGLE IT", u - c.w("angle") + 0.1, 1420, 820, size=46, bg=YEL, fg=INK, name="angle")
    return im

def s_landing(u, c):
    """L09: Cunha on the grass, the ball in the net; STOP CARING ABOUT THE LANDING."""
    J, K, b, tr = cunha_shot(TC + 0.75 + 0.1 * u); p = J["pelvis"]; k = sstep(0, c.D, u)
    cam = cam16([p[0] - 2.4 + 0.6 * k, 1.0, p[2] - 3.4 + 0.5 * k], [p[0] + 3, 0.4, p[2] + 2.5], foc=1350 + 120 * k, cy=560)
    im = scene3d(cam, [(K, KIT["keeper"], "keeper"), (J, KIT["cunha"], "cunha")], [(b, None)])
    if u > c.w("stop") - 0.1: stamp(im, "STOP CARING ABOUT THE LANDING", u - c.w("stop") + 0.1, 620, 640, size=58, bg=GREEN, fg=WHITE, name="stop")
    if u > c.w("more") - 0.1: stamp(im, "DO MORE WITH THE BALL", u - c.w("more") + 0.1, 620, 760, size=48, bg=KT.CREAM, fg=INK, name="more")
    illus16(im); return im

def s_dot(u, c):
    """L10-L12: one man, his centre as a red dot; the feet zone; the dot leaves it and he has to step or fall."""
    t_dot = c.w("dot", key="L11") - 0.1; t_zone = c.w("over", key="L12") - 0.1; t_out = c.w("outside", key="L12") - 0.1; t_fall = c.w("fall", key="L12") - 0.1
    k1 = sstep(t_out, t_out + 1.2, u); k2 = sstep(t_fall, t_fall + 0.7, u)
    p = mix7(P.STAND, P.TIP, k1) if k2 <= 0 else mix7(P.TIP, P.TIP_FALL, k2)
    J = skeleton7(p, (-12, 0), yaw=90); cam = front_cam(-12, 0, d=5.6 - 0.4 * sstep(0, 3, u), foc=1550, cy=640)
    im = scene3d(cam, [(J, KIT["grey"], "grey")]); d = ImageDraw.Draw(im, "RGBA")
    if u < c.ls("L11"): tifo(im, "NOT JUST SHOTS", 1380, 330, size=64, s=pop(u - 0.1), name="nj")
    if u > t_zone:
        out = u > t_out + 0.6; feet_zone(d, cam, J, RED if out else GREEN)
        label(im, "YOUR FEET", 1450, 860 - 140, size=34, bg=(RED if out else GREEN), fg=WHITE, name="feet")
    if u > t_dot:
        a, g = com_dot(d, cam, J); label(im, "YOUR CENTRE", a[0] + 250, a[1] - 20, size=34, bg=KT.CREAM, fg=INK, name="centre")
    if u > t_out + 0.6: stamp(im, "STEP OR FALL", u - t_out - 0.6, 520, 300, size=60, bg=RED, name="step")
    if u > c.ls("L12") - 0.1: srcline(im, "Balance: centre over the base of support (biomechanics)")
    illus16(im); return im

def three_men(im, u, t_in, labels, poses, yaws, kit="grey", out=True):
    for i in range(3):
        if u < t_in[i]: continue
        J = skeleton7(poses[i], (0, 0), yaw=yaws[i]); a = math.radians(yaws[i])
        Lm = mini(J, KIT[kit], 340, [J["pelvis"][0] + 0.3, 1.1, J["pelvis"][2] + 4.0], [J["pelvis"][0] + 0.3, 0.7, J["pelvis"][2]], name="m%d" % i)
        cx = 380 + i * 580; k = eout(min(1, (u - t_in[i]) / 0.3)); y = 640 - Lm.height + (1 - k) * 60
        panel(im, (cx - 250, 300, cx + 250, 700)); comp(im, Lm, cx - Lm.width / 2, y)
        d = ImageDraw.Draw(im); gy = 676; d.ellipse([cx - 120, gy - 14, cx + 120, gy + 14], outline=GREEN, width=5)
        if out: d.ellipse([cx + 150, gy - 22 - 300, cx + 186, gy + 14 - 300], fill=RED); dotted(d, (cx + 168, gy - 286), (cx + 168, gy), col=WHITE, w=4)
        tifo(im, labels[i], cx, 770, size=44, name="tm" + labels[i])
def s_three(u, c):
    im = ground(u, 5); t = [c.w("bend") - 0.1, c.w("reach") - 0.1, c.w("hit") - 0.1]
    three_men(im, u, t, ["BEND A RUN", "REACH A BALL", "HIT IT HARD"], [P.CUT_LEAN, P.LUNGE, P.TIP], [90, 0, 90])
    if u > c.w("past") - 0.1: stamp(im, "CENTRE OUTSIDE YOUR FEET", u - c.w("past") + 0.1, W / 2, 230, size=48, bg=RED, name="past")
    return im

def lunge_scene(u, c, kit, safe):
    """L14/L15: the same reach, side-on. Safe: the dot comes back in, short reach, he stays up. All in: long reach, down."""
    k = sstep(0.2, 1.4, u); k2 = sstep(1.5, 2.3, u)
    if safe: p = mix7(P.STAND, P.LUNGE_SAFE, k) if k2 <= 0 else mix7(P.LUNGE_SAFE, P.STAND, k2 * 0.6)
    else: p = mix7(P.STAND, P.LUNGE, k) if k2 <= 0 else mix7(P.LUNGE, P.OH_LAND, k2 * 0.85)
    J = skeleton7(p, (-12, 0), yaw=0); cam = cam16([-11.2, 1.1, 5.6], [-11.2, 0.7, 0], foc=1450, cy=620)
    bx = -12 + (1.3 if safe else 1.75); ball = np.array([bx + 0.25, 0.11, 0.0])
    im = scene3d(cam, [(J, KIT[kit], kit)], [(ball, None)]); d = ImageDraw.Draw(im)
    toe = cam.p(J["toeL"]); st = cam.p([-12, 0.05, 0])
    if k > 0.3: arrow(d, (st[0], st[1] + 40), (toe[0], st[1] + 40), col=GREEN if not safe else (200, 206, 220), w=10, head=28)
    return im
def s_safe(u, c):
    im = lunge_scene(u, c, "grey", True); kicker(im, "MOST PLAYERS", u)
    if u > c.w("give") - 0.1: stamp(im, "LESS REACH", u - c.w("give") + 0.1, 1450, 300, size=56, bg=KT.CREAM, fg=INK, name="less")
    if u > c.w("standing") - 0.1: stamp(im, "STAYS UP", u - c.w("standing") + 0.1, 1450, 420, size=56, bg=GREEN, name="up")
    illus16(im); return im
def s_allin(u, c):
    im = lunge_scene(u, c, "cunha", False); kicker(im, "THE PLAYERS YOU NAMED", u, col=GREEN)
    if u > c.w("all") - 0.1: stamp(im, "ALL IN", u - c.w("all") + 0.1, 1450, 300, size=70, bg=GREEN, name="allin")
    if u > c.w("landing") - 0.1: stamp(im, "LANDING: LATER", u - c.w("landing") + 0.1, 1450, 430, size=50, bg=RED, name="later")
    illus16(im); return im

# ================================================================== CHAPTER: THE TURN
CONE = (-14.0, 0.0)
def drib_at(t, t_cut=1.6, slip=False):
    """A dribbler runs along +x towards the cone, then cuts hard to his left (+z...) and leans in; slip: the outside foot goes."""
    if t < t_cut:
        x = CONE[0] - 7.5 * (t_cut - t); p = run_pose(t, 1.6); return skeleton7(p, (x, CONE[1]), yaw=0), np.array([x + 0.55, 0.11, CONE[1]])
    v = t - t_cut; ang = min(70.0, 70 * v / 0.35); r = math.radians(ang)
    x = CONE[0] + 2.4 * math.sin(r) * min(1, v / 0.35) + (0 if v < 0.35 else 0.0); z = CONE[1] + 2.0 * (1 - math.cos(r)) + (max(0, v - 0.35) * 4.0 * (0 if slip else 1))
    if slip:
        if v < 0.3: p = mix7(run_pose(t_cut, 1.6), P.CUT_LEAN, ease(v / 0.3))
        elif v < 0.6: p = mix7(P.CUT_LEAN, P.CUT_SLIP, ease((v - 0.3) / 0.3))
        else: p = mix7(P.CUT_SLIP, P.CUT_DOWN, ease((v - 0.6) / 0.4))
    else: p = mix7(run_pose(t_cut, 1.6), P.CUT_LEAN, ease(min(1, v / 0.3)))
    bz = CONE[1] + 2.0 * (1 - math.cos(r)) + v * 5.0
    return skeleton7(p, (x, z), yaw=-ang), np.array([x + 0.5 * math.cos(r), 0.11, bz])
def cone(d, cam, x, z):
    a = cam.p([x, 0.45, z]); b1 = cam.p([x - 0.2, 0, z]); b2 = cam.p([x + 0.2, 0, z])
    d.polygon([a[:2], b1[:2], b2[:2]], fill=(255, 140, 20), outline=DARK)
def turn_cam(u): return cam16([CONE[0] - 6.0, 3.2, -4.0], [CONE[0] - 0.3, 0.5, 0.8], foc=1350, cy=540)
def s_turn_setup(u, c):
    t = min(1.55, 0.2 + u * 0.75); J, b = drib_at(t); cam = turn_cam(u)
    im = scene3d(cam, [(J, KIT["drib"], "drib")], [(b, None)]); d = ImageDraw.Draw(im); cone(d, cam, CONE[0] + 0.6, CONE[1] - 0.6)
    pts = [cam.p([CONE[0] - 6 + 6 * i / 10, 0.02, CONE[1]])[:2] for i in range(11)] + [cam.p([CONE[0] + 2.4 * math.sin(math.radians(a)), 0.02, CONE[1] + 2.0 * (1 - math.cos(math.radians(a)))])[:2] for a in range(0, 71, 7)]
    drawn_line(d, pts, sstep(0.2, 1.4, u), col=YEL, w=9)
    if u > c.w("sharp") - 0.1: stamp(im, "SHARP TURN", u - c.w("sharp") + 0.1, 520, 260, size=56, bg=YEL, fg=INK, name="sharp")
    if u > c.w("full") - 0.1: stamp(im, "FULL SPEED", u - c.w("full") + 0.1, 1400, 260, size=56, bg=GREEN, name="fs")
    illus16(im); return im

def s_tradeoff(u, c):
    im = ground(u, 6); kicker(im, "SPORTS SCIENCE", u)
    tifo(im, "THE ANGLE-VELOCITY TRADE-OFF", W / 2, 260, size=54, s=pop(u - c.w("angle") + 0.1) if u > c.w("angle") - 0.1 else 0, name="avt")
    t1 = c.w("faster") - 0.1; k = sstep(t1, t1 + 2.4, u)
    d = ImageDraw.Draw(im)
    for i, (nm, v, col) in enumerate((("SPEED IN", 0.25 + 0.7 * k, GREEN), ("HOW SHARP THE TURN", 0.9 - 0.65 * k, RED))):
        y = 430 + i * 190; x0, x1 = 420, 1500
        d.rectangle([x0 + 10, y + 10, x1 + 10, y + 90], fill=(14, 17, 22)); d.rectangle([x0, y, x1, y + 80], fill=(40, 46, 58))
        d.rectangle([x0, y, x0 + (x1 - x0) * v, y + 80], fill=col); label(im, nm, x0 + 260, y - 34, size=32, bg=KT.CREAM, fg=INK, name="bar" + nm)
    srcline(im, "Source: Dos'Santos et al., Sports Medicine, 2018"); return im

def s_lean(u, c):
    """L18: front-on, the dribbler drops low and leans into the cut; a tilt line through him; LIKE A MOTORBIKE."""
    k = sstep(0.1, 1.5, u); p = mix7(run_pose(0.3, 1.6), P.CUT_LEAN, k)
    J = skeleton7(p, (-12, 0), yaw=90); cam = front_cam(-12, 0, d=5.0, foc=1500, cy=620)
    im = scene3d(cam, [(J, KIT["drib"], "drib")]); d = ImageDraw.Draw(im)
    if k > 0.5:
        a = cam.p(J["head"])[:2]; g = cam.p([J["pelvis"][0], 0, J["pelvis"][2]])[:2]
        mid = ((J["ankL"] + J["ankR"]) / 2); f = cam.p([mid[0], 0, mid[2]])[:2]; drawn_line(d, [f, a], sstep(0.5, 1, k), col=YEL, w=8)
    if u > c.w("lean") - 0.1: stamp(im, "LEAN", u - c.w("lean") + 0.1, 520, 260, size=70, bg=YEL, fg=INK, name="lean")
    if u > c.w("drop") - 0.1: stamp(im, "DROP LOW", u - c.w("drop") + 0.1, 520, 390, size=50, bg=KT.CREAM, fg=INK, name="drop")
    if u > c.w("motorbike") - 0.1: stamp(im, "LIKE A MOTORBIKE IN A CORNER", u - c.w("motorbike") + 0.1, 1300, 820 - 40, size=46, bg=GREEN, name="moto")
    illus16(im); return im

def s_skid(u, c):
    """L19-L20: the full cut from above, the outside foot goes, he skids down on his hip, the ball runs on."""
    t = 1.25 + min(u, 3.0) * 0.45 if u < c.ls("L20") else 1.25 + min(c.ls("L20"), 3.0) * 0.45 + (u - c.ls("L20")) * 0.05
    J, b = drib_at(t, t_cut=1.6, slip=True); cam = turn_cam(u)
    im = scene3d(cam, [(J, KIT["drib"], "drib")], [(b, None)]); d = ImageDraw.Draw(im); cone(d, cam, CONE[0] + 0.6, CONE[1] - 0.6)
    if u > c.w("turn") - 0.1: stamp(im, "YOU MAKE THE TURN", u - c.w("turn") + 0.1, 520, 260, size=48, bg=GREEN, name="turn")
    if u > c.w("next") - 0.1: stamp(im, "NOT THE NEXT STEP", u - c.w("next") + 0.1, 1400, 260, size=48, bg=RED, name="next")
    tb = c.w("bill", key="L20") - 0.1
    if u > tb: stamp(im, "THE BILL FOR THE TURN", u - tb, W / 2, 770, size=64, bg=YEL, fg=INK, name="bill")
    illus16(im); return im

# ================================================================== CHAPTER: BELLINGHAM
def s_bell(u, c):
    """L21-L22: his cut-out, then three 3D cards: a block, a stretch pass, a shot, each ending on the grass."""
    im = ground(u, 7); put_cut(im, "bell", 700, 330, 200, u, k=sstep(0, 0.35, u))
    tifo(im, "JUDE BELLINGHAM", 330, 920 - 60, size=40, s=pop(u - 0.3), name="bname")
    t0 = c.ls("L22") + 0.4
    for i, (t, pz) in enumerate((("BLOCK", P.LUNGE_DOWN), ("PASS", P.LUNGE), ("SHOT", P.OH_LAND))):
        tt = t0 + 0.45 * i
        if u < tt: continue
        J = skeleton7(pz, (0, 0), yaw=0); Lm = mini(J, KIT["bell"], 240, [J["pelvis"][0] + 0.3, 1.1, 4.0], [J["pelvis"][0] + 0.3, 0.5, 0], name="b%d" % i)
        cx = 920 + i * 330; panel(im, (cx - 150, 330, cx + 150, 640)); comp(im, Lm, cx - Lm.width / 2, 610 - Lm.height)
        tifo(im, t, cx, 700, size=38, name="bb" + t)
    tt = c.w("everything", key="L22") - 0.1
    if u > tt: stamp(im, "EVERYTHING AT THE BALL", u - tt, 1250, 250, size=50, bg=RED, name="ev")
    if u > t0: d = ImageDraw.Draw(im); f = PX(20); t = "ILLUSTRATION"; d.text((SAFE[2] - d.textlength(t, font=f), 760), t, font=f, fill=(230, 232, 236), stroke_width=3, stroke_fill=DARK)
    return im

def scoreboard(im, a, sa, b, sb, clock=None, sub=None, y=470, s=1.0):
    f = AN(120); d = ImageDraw.Draw(im); w1 = 560; x0 = W / 2 - w1 - 140
    d.rectangle([x0 + 16, y - 100 + 16, W - x0 + 16, y + 100 + 16], fill=(14, 17, 22)); d.rectangle([x0, y - 100, W - x0, y + 100], fill=KT.CREAM)
    d.rectangle([W / 2 - 140, y - 100, W / 2 + 140, y + 100], fill=(14, 17, 22))
    for t, cx in ((a, x0 + w1 / 2), (b, W - x0 - w1 / 2)):
        ff = PX(64); tw = d.textlength(t, font=ff)
        while tw > w1 - 40: ff = PX(ff.size - 2); tw = d.textlength(t, font=ff)
        d.text((cx - tw / 2, y - 42), t, font=ff, fill=INK)
    sc = f"{sa}-{sb}"; tw = d.textlength(sc, font=f); d.text((W / 2 - tw / 2, y - 92), sc, font=f, fill=WHITE)
    reg("label:score", (x0, y - 100, W - x0, y + 100))
    if clock: tifo(im, clock, W / 2, y + 160, size=50, bg=RED, fg=WHITE, edge=None, name="clock")
    if sub: label(im, sub, W / 2, y - 170, size=34, bg=(14, 17, 22), fg=WHITE, name="sub")
def s_score(u, c):
    im = ground(u, 8); kicker(im, "EURO 2024 · ROUND OF 16 · 30 JUNE 2024", u)
    t9 = c.w("ninety") - 0.4; k = sstep(t9 - 1.2, t9, u); mins = 88 + int(7 * k) if u < t9 + 0.01 else 95
    clk = f"{mins}'" if mins <= 90 else f"90+{mins - 90}'"
    scoreboard(im, "ENGLAND", 0, "SLOVAKIA", 1, clock=clk, sub="GELSENKIRCHEN"); srcline(im, "Sources: UEFA match report via Wikipedia; Sky Sports")
    return im

def oh_at(t):
    """Overhead kick: he jumps back from x=-8 towards his own half... facing away from goal (yaw 180), kicks, lands flat."""
    if t < 0.35: p = mix7(P.STAND, P.OH_JUMP, ease(t / 0.35))
    elif t < 0.7: p = mix7(P.OH_JUMP, P.OH_KICK, ease((t - 0.35) / 0.35))
    elif t < 1.2: p = mix7(P.OH_KICK, P.OH_LAND, ease((t - 0.7) / 0.5))
    else: p = P.OH_LAND
    return skeleton7(p, (-8.2, -0.6), yaw=180)
def oh_ball(t):
    a = np.array([-11.5, 2.6, -2.0]); c_ = np.array([-8.3, 2.1, -0.6]); g = np.array([0.4, 1.6, -1.2])
    if t < 0.62: u = t / 0.62; return a + (c_ - a) * u, None

    u = min(1, (t - 0.62) / 0.5); p = c_ + (g - c_) * u
    if u >= 1: p = g + np.array([0.6, -min(1.5, (t - 1.12) * 4), 0])
    return p, [c_ + (p - c_) * i / 10 for i in range(11)]
def s_overhead(u, c):
    t_k = c.w("overhead") - 0.1; t = 0.62 + (u - t_k) * 0.6
    b, tr = oh_ball(max(-1.5, t)); t = max(0.0, t); J = oh_at(t)
    K = keeper_at(TC - 0.5 if t < 0.8 else TC + (t - 0.8), -1.2, TC + 0.05)
    cam = cam16([-12.8, 1.5, 4.2], [-7.0, 1.1, -0.6], foc=1250, cy=560)
    im = scene3d(cam, [(K, KIT["keeper"], "keeper"), (J, KIT["bell"], "bell")], [(b, tr)])
    if u > c.w("upside") - 0.1: stamp(im, "UPSIDE DOWN", u - c.w("upside") + 0.1, 460, 260, size=52, bg=YEL, fg=INK, name="ud")
    if u > c.w("one") - 0.1: stamp(im, "ENGLAND 1-1 SLOVAKIA", u - c.w("one") + 0.1, 1350, 260, size=52, bg=GREEN, name="11")
    if u > c.w("extra") - 0.1: stamp(im, "2-1 AFTER EXTRA TIME (KANE)", u - c.w("extra") + 0.1, 1350, 380, size=44, bg=KT.CREAM, fg=INK, name="21")
    illus16(im); return im

def s_flat(u, c):
    J = oh_at(2.0); b, _ = oh_ball(2.0); p = J["pelvis"]; k = sstep(0, c.D, u)
    cam = cam16([p[0] - 3.0 + 0.6 * k, 1.3 - 0.2 * k, p[2] + 3.2 - 0.5 * k], [p[0] + 1.0, 0.2, p[2]], foc=1300, cy=560)
    im = scene3d(cam, [(J, KIT["bell"], "bell")], [(b, None)])
    if u > c.w("nobody") - 0.1: stamp(im, "NOBODY LANDS ON THEIR FEET", u - c.w("nobody") + 0.1, 520, 230, size=44, bg=KT.CREAM, fg=INK, name="nb")
    if u > c.w("fall") - 0.1: stamp(im, "THE FALL IS PART OF THE MOVE", u - c.w("fall") + 0.1, 520, 330, size=44, bg=GREEN, name="part")
    illus16(im); return im

def s_columns(u, c):
    im = ground(u, 9); d = ImageDraw.Draw(im)
    for i, (h, t, wd, good) in enumerate((("STAY UP", "MISS", "stay", False), ("REACH IT", "GOAL", "reach", True))):
        tt = c.w(wd) - 0.1; cx = 620 + i * 680
        if u < 0.1 + 0.25 * i: continue
        panel(im, (cx - 280, 260, cx + 280, 760)); tifo(im, h, cx, 340, size=56, bg=KT.CREAM, edge=GREEN if good else RED, name="ch" + h)
        if u < tt: continue
        k = min(1, (u - tt - 0.3) / 0.25)
        if k > 0:
            if good: tick(ImageDraw.Draw(im), cx, 520, 140, GREEN)
            else: cross(ImageDraw.Draw(im), cx, 520, 140, RED, k)
            big_text(im, t, cx, 680, 70, fg=GREEN if good else RED, name="cr" + t)
    if u > c.w("land") - 0.1: stamp(im, "LAND BADLY", u - c.w("land") + 0.1, 1300, 840 - 40, size=40, bg=RED, name="lb")
    return im

def s_fair(u, c):
    im = ground(u, 10); kicker(im, "A FAIR POINT", u)
    L = comment_card("2:05 cunha didn't fall after his goal vs arsenal", 0, w=1100, size=50); drop_card(im, L, u - 0.1, W / 2, 440, "fair")
    if u > c.w("fair") - 0.1: stamp(im, "FAIR", u - c.w("fair") + 0.1, 1560, 280, size=80, bg=GREEN, name="fairs")
    if u > c.w("not") - 0.1: stamp(im, "NOT EVERY TIME", u - c.w("not") + 0.1, 700, 720, size=56, bg=KT.CREAM, fg=INK, name="net")
    if u > c.w("needs") - 0.1: stamp(im, "WHEN IT NEEDS EVERYTHING", u - c.w("needs") + 0.1, 1260, 820, size=48, bg=YEL, fg=INK, name="needs")
    return im

def s_passjoke(u, c):
    """L28: the joke comment; a 3D man lying on the grass, pointing for the ball back."""
    J = skeleton7(P.LIE_POINT, (-12, 0), yaw=0); cam = cam16([-11.6, 1.3, 4.6], [-11.6, 0.3, 0], foc=1400, cy=700)
    b = np.array([-12 + 3.2 - 0.6 * min(u, 3), 0.11, 0.2])
    im = scene3d(cam, [(J, KIT["drib"], "drib")], [(b, None)])
    L = comment_card("I fall when I pass. It's so I'm ready for the return ball.", 12, w=1040, size=46); drop_card(im, L, u - 0.1, W / 2, 330, "pj")
    if u > c.w("allow") - 0.1: stamp(im, "WE'LL ALLOW IT", u - c.w("allow") + 0.1, 1480, 820 - 30, size=50, bg=GREEN, name="allow")
    illus16(im); return im

# ================================================================== CHAPTER: THE PENALTY
def s_penq(u, c):
    im = ground(u, 11); kicker(im, "THE BEST QUESTION IN THE THREAD", u)
    tq = c.w("why") - 0.15
    if u < tq + 0.2: big_text(im, "THE BEST QUESTION", W / 2, 480, 150, fg=WHITE, name="bq", alpha=1 - sstep(tq - 0.1, tq + 0.2, u))
    L = comment_card("Why i never see this during penalties?", 0, w=1100, size=56); drop_card(im, L, u - tq, W / 2, 500, "penq")
    return im
def s_terry_name(u, c):
    im = ground(u, 12)
    L = comment_card("they do, eg: John Terry champion leaque final 2008 penalty", 12, w=1240, size=46, reply_to="Why i never see this during penalties?")
    drop_card(im, L, u - 0.05, W / 2, 400, "terry")
    tt = c.w("john") - 0.1
    if u > tt: stamp(im, "JOHN TERRY", u - tt, W / 2, 760, size=110, bg=KT.CREAM, fg=INK, name="jt")
    return im
def s_moscow(u, c):
    im = ground(u, 13); kicker(im, "21 MAY 2008 · LUZHNIKI STADIUM, MOSCOW", u)
    tc = c.w("champions") - 0.1
    if u < tc + 0.2:
        al = sstep(0.0, 0.3, u) * (1 - sstep(tc - 0.1, tc + 0.2, u))
        big_text(im, "MOSCOW", W / 2, 430, 190, fg=WHITE, name="msk", alpha=al)
        if u > c.w("may") - 0.15: big_text(im, "21 MAY 2008", W / 2, 640, 110, fg=YEL, name="date", alpha=al)
    if u > tc: tifo(im, "CHAMPIONS LEAGUE FINAL", W / 2, 260, size=54, s=pop(u - c.w("champions") + 0.1), name="clf")
    if u > c.w("chelsea") - 0.1: scoreboard(im, "CHELSEA", 1, "MAN UNITED", 1, clock="AFTER EXTRA TIME" if u > c.w("extra") - 0.1 else None, y=520)
    srcline(im, "Sources: Wikipedia (UEFA); The National"); return im
def s_shootout(u, c):
    im = ground(u, 14); d = ImageDraw.Draw(im)
    tifo(im, "PENALTIES", W / 2, 230, size=58, s=pop(u), name="pens")
    if u > c.w("four") - 0.1: big_text(im, "4 - 4", W / 2, 440, 170, fg=WHITE, name="44")
    if u > c.w("fifth") - 0.1:
        g = 0.5 + 0.5 * math.sin(u * 7); x, y = W / 2, 640
        d.ellipse([x - 60 - 14 * g, y - 60 - 14 * g, x + 60 + 14 * g, y + 60 + 14 * g], fill=YEL); d.ellipse([x - 50, y - 50, x + 50, y + 50], fill=(18, 64, 160))
        label(im, "CHELSEA'S 5TH: TERRY", W / 2, 750, size=36, bg=(14, 17, 22), fg=WHITE, name="c5")
    if u > c.w("win") - 0.1: stamp(im, "SCORE = CHAMPIONS", u - c.w("win") + 0.1, 1460, 640, size=52, bg=GREEN, name="win")
    return im

SPOT = (-11.0, 0.0)
def terry_at(t, t_plant):
    """Penalty from the spot: a short slow run-up along +x, plant at t_plant, the standing foot slides, he sits down."""
    x0 = SPOT[0] - 3.2
    if t < t_plant - 0.15: x = x0 + 2.6 * (t / max(0.2, t_plant - 0.15)) if t > 0 else x0; p = run_pose(t, 1.0) if t > 0 else P.STAND; p = mix7(P.STAND, p, min(1, max(t, 0) / 0.3))
    elif t < t_plant: x = x0 + 2.6 + 0.25 * (t - t_plant + 0.15) / 0.15; p = mix7(run_pose(t_plant - 0.15, 1.0), P.P_PLANT, ease((t - t_plant + 0.15) / 0.15))
    else:
        v = t - t_plant; x = x0 + 2.85 + 0.25 * min(1, v / 0.3)
        p = mix7(P.P_PLANT, P.P_SLIP, ease(v / 0.18)) if v < 0.18 else mix7(P.P_SLIP, P.P_SIT, ease((v - 0.18) / 0.55))
    return skeleton7(p, (x, SPOT[1] + 0.25), yaw=0)
def pen_ball(t, t_plant):
    s = np.array([SPOT[0], 0.11, SPOT[1]]); post = np.array([0.0, 1.0, 3.66 + 0.12])
    tk = t_plant + 0.12
    if t < tk: return s, None
    u = (t - tk) / 0.55
    if u <= 1: p = s + (post - s) * u; p[1] = 0.11 + (1.0 - 0.11) * u + 0.3 * math.sin(math.pi * u); return p, [s + (p - s) * i / 8 for i in range(9)]
    v = t - tk - 0.55; return post + np.array([-2.2 * v, -min(0.89, 2.5 * v * v + 0.4 * v), 3.5 * v]), None
def s_pen3d(u, c):
    """L33-L34: from behind Terry: run-up, plant, the standing foot slides (on 'goes'), the ball hits the outside of the post."""
    t_plant = c.w("goes") - 0.2; t = u
    J = terry_at(t, t_plant); b, tr = pen_ball(t, t_plant); K = keeper_at(TC - 0.6 if t < t_plant + 0.1 else TC + (t - t_plant - 0.1), -2.6, TC + 0.02)
    slow = sstep(t_plant - 0.4, t_plant, u)
    cam = cam16([SPOT[0] - 6.5 + 1.5 * slow, 1.7, SPOT[1] - 1.8 + 0.4 * slow], [0.0, 1.0, 0.8], foc=1250 + 200 * slow, cy=520)
    im = scene3d(cam, [(K, KIT["keeper"], "keeper"), (J, KIT["terry"], "terry")], [(b, tr)])
    if u > c.w("plants") - 0.1: stamp(im, "PLANTS", u - c.w("plants") + 0.1, 460, 260, size=50, bg=KT.CREAM, fg=INK, name="pl")
    if u > c.w("goes") - 0.05: stamp(im, "SLIP", u - c.w("goes") + 0.05, 460, 380, size=80, bg=RED, name="slip")
    tp = c.ls("L34") + c.w("post", key="L34") - c.ls("L34") - 0.1
    if u > tp: stamp(im, "OUTSIDE OF THE POST", u - tp, 1400, 260, size=52, bg=YEL, fg=INK, name="post")
    if u > c.w("wide", key="L34") - 0.1: stamp(im, "WIDE", u - c.w("wide", key="L34") + 0.1, 1400, 380, size=60, bg=RED, name="wide")
    kicker(im, "CHELSEA'S 5TH PENALTY · 4-4", u)
    illus16(im); return im
def s_final(u, c):
    im = ground(u, 15); kicker(im, "MAN UNITED WIN ON PENALTIES", u)
    if u > c.w("six") - 0.1: scoreboard(im, "MAN UNITED", 6, "CHELSEA", 5, y=470)
    if u > c.w("van") - 0.1: tifo(im, "VAN DER SAR SAVES FROM ANELKA", W / 2, 720, size=46, bg=GREEN, fg=WHITE, edge=None, s=pop(u - c.w("van") + 0.1), name="vds")
    srcline(im, "Sources: Wikipedia (UEFA); The National"); return im
def s_panenka(u, c):
    im = ground(u, 16); kicker(im, "JOHN TERRY, ON THE BUILD-UP", u)
    q = "“We'd been doing that for two weeks at the training ground, and I'd been dinking them down the middle like the panenka!”"
    f = PB(54); lines = wrap(q, f, 1400); d = ImageDraw.Draw(im); k = sstep(0, 0.4, u)
    panel(im, (220, 290, 1700, 330 + 74 * len(lines) + 70))
    for i, ln in enumerate(lines): d.text((270, 340 + i * 74), ln, font=f, fill=KT.CREAM if k >= 1 else (int(250 * k), int(246 * k), int(236 * k)))
    reg("label:quote", (220, 290, 1700, 330 + 74 * len(lines) + 70))
    if u > c.w("two") - 0.1: stamp(im, "2 WEEKS OF CHIPS", u - c.w("two") + 0.1, 1450, 800 - 20, size=50, bg=YEL, fg=INK, name="chips")
    srcline(im, "Source: Goal, 1 May 2020"); return im

# ================================================================== CHAPTER: THE PRICE
def split(u, lab=(None, None), stamps=()):
    """Left: our Cunha on the grass after a goal. Right: our Terry sat by the spot. Each in its own panel."""
    im = ground(u, 17)
    J, K, b, tr = cunha_shot(TC + 0.9); p = J["pelvis"]
    L1 = mini(J, KIT["cunha"], 300, [p[0] - 0.5, 1.2, p[2] + 4.2], [p[0] + 0.2, 0.4, p[2]], name="lc")
    T = terry_at(3.0, 0.5); q = T["pelvis"]; L2 = mini(T, KIT["terry"], 300, [q[0] + 0.3, 1.2, q[2] + 4.2], [q[0] + 0.3, 0.4, q[2]], name="lt")
    for i, (Lm, nm, sub) in enumerate(((L1, "CUNHA", "AT FULL SPEED"), (L2, "TERRY", "FROM A STANDING START"))):
        cx = 520 + i * 880; panel(im, (cx - 340, 260, cx + 340, 700)); comp(im, Lm, cx - Lm.width / 2, 650 - Lm.height)
        tifo(im, nm, cx, 300, size=44, name="sp" + nm); label(im, sub, cx, 740, size=30, bg=(14, 17, 22), fg=WHITE, name="sub" + nm)
    for t, side, txt, col in stamps:
        if u > t: stamp(im, txt, u - t, 520 + side * 880, 470, size=52, bg=col, fg=INK if col in (YEL, KT.CREAM) else WHITE, name="ss" + txt)
    d = ImageDraw.Draw(im); f = PX(20); t = "ILLUSTRATION"; d.text((SAFE[2] - d.textlength(t, font=f), 150), t, font=f, fill=(230, 232, 236), stroke_width=3, stroke_fill=DARK)
    return im
def s_why(u, c): return split(u)
def s_buys(u, c):
    im = ground(u, 18); kicker(im, "WHAT THE FALL BUYS", u)
    for i, (wd, t) in enumerate((("speed", "SPEED"), ("reach", "REACH"), ("angle", "ANGLE"))):
        tt = c.w(wd) - 0.1
        if u < tt: continue
        cx = 420 + i * 540; panel(im, (cx - 220, 300, cx + 220, 700)); big_text(im, t, cx, 420, 80, fg=KT.CREAM, name="by" + t)
        if u > tt + 0.25: tick(ImageDraw.Draw(im), cx, 580, 120, GREEN)
    if u < c.w("speed") - 0.1:
        for i, (wd, t) in enumerate((("cunha", "CUNHA"), ("bellingham", "BELLINGHAM"), ("dribbler", "A DRIBBLER"))):
            tt = c.w(wd) - 0.1
            if u > tt: stamp(im, t, u - tt, 420 + i * 540, 500, size=56, bg=KT.CREAM, fg=INK, name="who" + t)
        if u > c.w("moving") - 0.1: stamp(im, "ALL MOVING FAST", u - c.w("moving") + 0.1, W / 2, 700, size=56, bg=GREEN, name="mf")
    return im
def s_nothing(u, c):
    im = ground(u, 19); kicker(im, "ON A PENALTY", u, col=RED)
    for i, (wd, t) in enumerate((("still", "THE BALL IS STILL"), ("nobody", "NOBODY CLOSING YOU"), ("nothing", "NOTHING TO REACH"))):
        tt = c.w(wd) - 0.1 if i else min(c.w(wd) - 0.1, 0.35)     # the first row lands as the line starts (no empty frame)
        if u < tt: continue
        y = 300 + i * 150; panel(im, (420, y - 55, 1500, y + 55)); d = ImageDraw.Draw(im)
        cross(d, 500, y, 60, RED, min(1, (u - tt) / 0.2)); d.text((580, y - 34), t, font=PX(50), fill=KT.CREAM); reg("label:n" + t, (420, y - 55, 1500, y + 55))
    if u > c.w("buys") - 0.1: stamp(im, "THE SLIP BUYS NOTHING", u - c.w("buys") + 0.1, W / 2, 790, size=62, bg=RED, name="bn")
    return im
def s_verdict(u, c):
    return split(u, stamps=((c.w("price") - 0.1, 0, "THE PRICE OF A GOAL", GREEN), (c.w("just") - 0.1, 1, "JUST A SLIP", RED)))
def s_terry_end(u, c):
    T = terry_at(1.5, 0.5); q = T["pelvis"]; k = sstep(0, c.D, u); b, _ = pen_ball(9.0, 0.5)
    cam = cam16([q[0] + 3.2 - 0.8 * k, 1.2, q[2] + 3.6 - 0.9 * k], [q[0], 0.4, q[2]], foc=1300 + 180 * k, cy=560)
    im = scene3d(cam, [(T, KIT["terry"], "terry")], [])
    if u > c.w("biggest") - 0.1: stamp(im, "THE BIGGEST NIGHT OF HIS CAREER", u - c.w("biggest") + 0.1, 1440, 230, size=44, bg=KT.CREAM, fg=INK, name="big")
    illus16(im); return im
def s_dive(u, c):
    """D1-D2: a dive wants something from the referee; his falls want the ball (our reading). Pays off the hook."""
    im = ground(u, 21); kicker(im, "OUR READING", u)
    rows = ((0, "A DIVE", "WANTS THE REFEREE", RED, 0.1, c.w("referee", key="D1") - 0.1),
            (1, "HIS FALLS", "WANT THE BALL", GREEN, c.w("bellingham", key="D2") - 0.1, c.w("ball", key="D2") - 0.1))
    for i, h, t, col, t_in, t_ans in rows:
        if u < t_in: continue
        cx = 620 + i * 680; panel(im, (cx - 300, 260, cx + 300, 780)); tifo(im, h, cx, 330, size=56, bg=KT.CREAM, edge=col, name="dh" + h)
        if i == 1:
            J, b = bell_lunge(9.0); Lm = mini(J, KIT["bellrm"], 120, [J["pelvis"][0], 0.9, 4.2], [J["pelvis"][0], 0.3, 0], name="dm")
            if Lm.width > 460: Lm = Lm.resize((460, int(Lm.height * 460 / Lm.width)), Image.LANCZOS)
            comp(im, Lm, cx - Lm.width / 2, 610 - Lm.height)
        else:
            d = ImageDraw.Draw(im); d.rounded_rectangle([cx - 46, 440, cx + 46, 560], 10, fill=(232, 40, 56)); d.rounded_rectangle([cx - 46, 440, cx + 46, 560], 10, outline=WHITE, width=4)
        if u > t_ans: stamp(im, t, u - t_ans, cx, 700, size=46, bg=col, fg=WHITE, name="da" + t)
    return im
def s_end(u, c):
    """L42 + the end-screen hold: the question on the left, the right half clear for YouTube's end-screen boxes."""
    im = ground(u, 20)
    tifo(im, "WHO ELSE HITS THE DECK", 600, 360, size=60, s=pop(u - 0.1), name="e1")
    tifo(im, "ON PURPOSE?", 600, 470, size=60, bg=YEL, edge=RED, s=pop(u - 0.4), name="e2")
    if u > c.w("comments") - 0.1:
        L = comment_card("Part three might be yours.", None, who="YOU, IN THE COMMENTS", w=760, size=44); drop_card(im, L, u - c.w("comments") + 0.1, 600, 680, "end")
    return im

# ================================================================== the list (which scene starts on which line)
def build_list():
    _FAST.clear(); out = []
    def add(key, fn, at=None, name=None, nth=0, pre=0.12, **kw):
        if at is None: t = B.S(key) - pre
        elif isinstance(at, str): t = B.wt(key, at, nth) - pre
        else: t = at
        out.append(dict(start=round(max(0.0, t), 3), fn=fn, key=key, name=name or fn.__name__[2:] + "·" + key, **kw))
    add("H1", s_hook, at=0.0); add("H2", s_alaves); add("H3", s_notdive); add("L01", s_cold); add("L02", s_names); add("L04", s_bell_comment); add("L05", s_question)
    add("L06", s_numbers); add("L07", s_recap3d); add("L08", s_forward); add("L09", s_landing); add("L10", s_dot)
    add("L13", s_three); add("L14", s_safe); add("L15", s_allin)
    add("L16", s_turn_setup); add("L17", s_tradeoff); add("L18", s_lean); add("L19", s_skid)
    add("L21", s_bell); add("L23", s_score); add("L24", s_overhead); add("L25", s_flat); add("L26", s_columns); add("L27", s_fair); add("L28", s_passjoke)
    add("L29", s_penq); add("L30", s_terry_name); add("L31", s_moscow); add("L32", s_shootout); add("L33", s_pen3d); add("L35", s_final); add("L36", s_panenka)
    add("L37", s_why); add("L38", s_buys); add("L39", s_nothing); add("L40", s_verdict); add("L41", s_terry_end); add("D1", s_dive); add("L42", s_end)
    out.sort(key=lambda s: s["start"]); return out
