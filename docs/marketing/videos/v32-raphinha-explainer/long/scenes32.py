"""v32 long: every scene. A scene is fn(u, c): u = seconds since the scene started, c.w("word") = when that word is said
(seconds since the scene started), c.D = the scene's length. Scenes start on a line or on a word in it (build_list), so a
new voice re-times them all. Facts on screen come only from the script (youtube-long.md section 3)."""
import math, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import kit32 as KT
from kit32 import *
import men3d as M
from men3d import draw_men7, striker, ball_at, keeper_at, run_pose, mix7, skeleton7, TC, KITS
from poses_snap import *
from fig3d_snap import pose
from core_long import cam16, scene3d, SKY_FN, SKY_COL

B = None
def bind(b):
    global B; B = b
EVENTS = []
_HITS = []; _FAST = []
def hit(t, kind): _HITS.append((round(t, 3), kind))
def HITS(): return sorted(set(_HITS))
def fast(T): return any(a <= T <= b for a, b in _FAST)

class Ctx:
    def __init__(s, sc, T, end): s.sc = sc; s.T = T; s.t0 = sc["start"]; s.D = end - sc["start"]; s.key = sc["key"]
    def w(s, word, nth=0, key=None, end=False): return B.wt(key or s.key, word, nth, end) - s.t0
    def ls(s, key=None): return B.S(key or s.key) - s.t0           # line start, scene time
    def le(s, key=None): return B.E(key or s.key) - s.t0           # line end, scene time

# ================================================================== shared pieces
def comp(im, L, x, y):
    """alpha_composite that allows a layer hanging off the frame edge."""
    x, y = int(x), int(y); cx0, cy0 = max(0, -x), max(0, -y)
    if cx0 >= L.width or cy0 >= L.height or x >= im.width or y >= im.height: return
    im.alpha_composite(L.crop((cx0, cy0, L.width, L.height)) if cx0 or cy0 else L, (x + cx0, y + cy0))
def sh_bg(u, dim=0.55, seed=0):
    """The night stadium behind cut-outs: the realistic pitch, dimmed and soft, drifting slowly."""
    bg = KT.tifo_ground(); return zoom(bg, 1.04 + 0.015 * math.sin(u * 0.3 + seed), 960 + 30 * math.sin(u * 0.2 + seed), 540)   # v3: chapter colour
_SOFT = {}
def soft_bg(dim=0.5):
    return KT.tifo_ground()
# v4 (Harry: "the characters should almost float against the background / have some movement"): every cut-out bobs,
# sways and breathes a little, each on its own phase; text never floats.
FLOAT = True
def floatv(name, u, amp=1.0):
    ph = (sum(map(ord, name)) % 97) / 97 * 6.283
    bob = amp * 7.0 * math.sin(6.283 * u / 2.7 + ph)
    rot = amp * 0.9 * math.sin(6.283 * u / 3.6 + ph * 1.7)
    sc = 1.0 + amp * 0.008 * math.sin(6.283 * u / 4.1 + ph * 0.6)
    return bob, rot, sc
def put_cut(im, name, h, cx, top, u=0.0, drift=(0, 0), fadebot=0.18, s=1.0, alpha=1.0, head=True, flip=False):
    """Paste a real cut-out with its feet/bottom faded, at (cx, top); drift = px per second (parallax)."""
    C = cut(name, h, line=False, fadebot=fadebot)
    if flip: C = C.transpose(Image.FLIP_LEFT_RIGHT)
    fb, fr, fs = floatv(name, u) if FLOAT else (0.0, 0.0, 1.0)
    s = s * fs
    if s != 1.0: C = C.resize((max(1, int(C.width * s)), max(1, int(C.height * s))), Image.BILINEAR)
    if abs(fr) > 0.02:                                                 # v4: a tiny sway about the middle
        w0, h0 = C.size; C = C.rotate(fr, resample=Image.BICUBIC, expand=True); top -= (C.height - h0) / 2
    x = cx - C.width / 2 + drift[0] * u; y = top + drift[1] * u + fb
    if alpha > 0.5: KT.flat_shadow(im, C, x, y, off=(20 - 0.6 * fb, 16 - 1.6 * fb))   # v3 flat shadow; v4: it moves against the bob, so he hovers
    comp(im, fade(C, alpha) if alpha < 1 else C, int(x), int(y))
    if head and alpha > 0.9: head_box(name, C, x, y)
    if name in CUT_SRC and alpha > 0.5: KT.credit(im, CUT_SRC[name])
    return x, y, C
CUT_SRC = {"mbappe": "mb_sky", "press_lead": "ps_bbg2", "press_run": "pr_4", "bay_three": "bz_1", "bay_arms": "bz_7", "bay_fcb": "bz_8", "flick": "flick_fe", "raph_leeds": "sign_442", "raph_sign": "sign_score", "dembele": "bdo_outlook"}   # which photo each cut-out came from
def bubble(im, t, x, y, k, tail=(-60, 70), size=70, name="bubble"):
    """A speech bubble (white, black outline) popping in, the tail pointing at (x + tail)."""
    if k <= 0.01: return
    f = PX(size); tw = ImageDraw.Draw(Image.new("L", (1, 1))).textlength(t, font=f); bw, bh = tw + 90, size * 1.9
    Lr = Image.new("RGBA", (int(bw + 200), int(bh + 200)), (0, 0, 0, 0)); d = ImageDraw.Draw(Lr); ox, oy = 100, 40
    tx, ty = ox + bw / 2 + tail[0], oy + bh + tail[1]
    d.polygon([(ox + bw / 2 - 40, oy + bh - 10), (ox + bw / 2 + 10, oy + bh - 10), (tx, ty)], fill=DARK)
    d.rounded_rectangle([ox - 6, oy - 6, ox + bw + 6, oy + bh + 6], radius=46, fill=DARK); d.rounded_rectangle([ox, oy, ox + bw, oy + bh], radius=40, fill=WHITE)
    d.polygon([(ox + bw / 2 - 30, oy + bh - 14), (ox + bw / 2 + 4, oy + bh - 14), (tx - 6, ty - 12)], fill=WHITE)
    d.text((ox + 45, oy + bh / 2 - size * 0.7), t, font=f, fill=INK)
    sc_ = pop(k * 0.32); paste_at(im, Lr, sc_, x, y, None)
    if sc_ > 0.5: reg("label:" + name, (x - bw / 2 * sc_, y - (Lr.height / 2 - oy) * sc_, x + bw / 2 * sc_, y - (Lr.height / 2 - oy - bh) * sc_))
def numcard(t, size=300, col=GOLD):
    f = KT.ImageFont.truetype(K_ANTON, size); m = ImageDraw.Draw(Image.new("L", (1, 1))); bb = m.textbbox((0, 0), t, font=f)
    Lr = Image.new("RGBA", (bb[2] - bb[0] + 60, bb[3] - bb[1] + 60), (0, 0, 0, 0)); d = ImageDraw.Draw(Lr)
    d.text((30 - bb[0], 30 - bb[1]), t, font=f, fill=col, stroke_width=max(6, size // 40), stroke_fill=DARK); return Lr
K_ANTON = KT.REPO + "/.recordings/fonts/Anton-Regular.ttf"
def light_rays(im, u, cx=W / 2, cy=-200, col=(255, 236, 190), n=9, a=70):
    return                                                             # v3: no spotlights on black (Harry: "dark and flat")
    Lr = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(Lr)
    for i in range(n):
        ang = math.radians(60 + i * 60 / (n - 1) + 6 * math.sin(u * 0.7 + i)); w_ = 0.05
        p1 = (cx + 2600 * math.cos(ang - w_), cy + 2600 * math.sin(ang - w_)); p2 = (cx + 2600 * math.cos(ang + w_), cy + 2600 * math.sin(ang + w_))
        d.polygon([(cx, cy), p1, p2], fill=col + (a,))
    im.alpha_composite(Lr.filter(ImageFilter.GaussianBlur(24)))
def particles(im, u, n=60, col=GOLD, seed=4, rise=40):
    rng = np.random.default_rng(seed); d = ImageDraw.Draw(im, "RGBA")
    for i in range(n):
        x = rng.uniform(0, W); y = (rng.uniform(0, H) - u * rise * rng.uniform(0.5, 1.5)) % H; r = rng.uniform(1.5, 4.5)
        a = int(120 + 120 * math.sin(u * 3 + i)); d.ellipse([x - r, y - r, x + r, y + r], fill=col + (max(0, a),))

# ---------------------------------------------------------------- the face-off (frame 0 and the last frame)
def faceoff(u, bub=None, extra=None, fk=1.0):
    """Raphinha (left, looking right) and Flick (right, looking left) face to face over a dim stadium. Slow push + parallax.
    fk < 1 (version B's hook): Flick is still on his way in from the right."""
    im = sh_bg(u, 0.5); k = u
    vx = 1.0 + 0.012 * k
    put_cut(im, "raph", 860, 560, 170, u, drift=(5, 0), s=vx)
    if fk > 0: put_cut(im, "flick", 700, 1390 + 900 * (1 - fk), 330, u, drift=(-6, 0), s=vx, alpha=fk, head=fk > 0.99)
    if bub is not None and bub > 0: big_text(im, "A No.9?", 980, 200, int(150 * min(1.0, 0.7 + 0.3 * eout(min(1, bub * 3)))), fg=KT.CREAM, name="no9")
    return im

# ================================================================== COLD OPEN
VARIANT = os.environ.get("V32L", "A")
def s_open(u, c):
    if VARIANT == "B" and "L00" in B.L:      # B: "explained in four minutes" over Raphinha alone, then Flick walks in for L01
        s1 = B.S("L01"); fk = sstep(s1 - 0.45, s1 + 0.15, u); out = sstep(s1 - 0.75, s1 - 0.3, u)
        im = faceoff(u, fk=fk)
        if out < 1:
            for i, (w_, t_, bg_, fg_) in enumerate((("ten", "10 GOALS A SEASON", (70, 76, 88), WHITE), ("top", "EUROPE'S TOP SCORER", GREEN, INK),
                                                   ("explained", "EXPLAINED IN 4 MINUTES", WHITE, INK))):
                ts_ = c.w(w_, key="L00") - 0.1
                if u > ts_: stamp(im, t_, u - ts_, 1390 + 1000 * eout(out), 360 + i * 170, size=72 if i < 2 else 62, bg=bg_, fg=fg_, rot=(-4, 3, -2)[i], name="hb" + str(i))
        if u > c.w("can") - 0.05: big_text(im, "A No.9?", 980, 200, int(150 * min(1.0, 0.7 + 0.3 * eout(min(1, (u - c.w("can") + 0.05) / 0.32 * 3)))), fg=KT.CREAM, name="no9")
        if u > c.w("august") - 0.1: KT.photo_tag(im, "AUGUST", x=SAFE[0], y=136)
        return im
    im = faceoff(u, bub=(u - c.w("can") + 0.05) / 0.32 if u > c.w("can") - 0.05 else None)
    if u > c.w("august") - 0.1: KT.photo_tag(im, "AUGUST", x=SAFE[0], y=136)
    return im
def s_yes(u, c):
    """v5 (Harry: "bad transition at 5 seconds"): no cut. The face-off carries on: Flick slides away right, "A No.9?"
    lifts off the top, and Raphinha glides from his face-off spot into his own frame. Same background, same clock."""
    T = KT.NOW[0]; im = sh_bg(T, 0.5); k = sstep(0.0, 0.6, u)
    tl = c.w("later") - 0.1
    if k < 1:
        put_cut(im, "flick", 700, 1390 - 6 * T + 900 * k, 330, T, s=1.0 + 0.012 * T, alpha=1 - k, head=False)
        big_text(im, "A No.9?", 980, 200 - 340 * k, 150, fg=KT.CREAM, name="no9", alpha=1 - k)
    cx = (560 + 5 * T) * (1 - k) + (760 + 8 * u) * k; h = 860 + 80 * k; top = 170 * (1 - k) + (150 - 4 * u) * k
    sc = (1.0 + 0.012 * T) * (1 - k) + (1.0 + 0.02 * u) * k
    if u < tl:
        put_cut(im, "raph", h, cx, top, T, s=sc)
        if u > c.w("yes") - 0.05: stamp(im, "YES", u - c.w("yes") + 0.05, 1380, 420, size=130, bg=GREEN, rot=-6, name="yes")
    else:
        v = u - tl; g = min(1, v / 0.35)
        put_cut(im, "raph", h, cx, top, T, s=sc * (1 + 0.04 * v))
        im = KT.tint(im, 1 - 0.85 * g, 1 - 0.25 * g)
        if u > c.w("doubts") - 0.1: stamp(im, "DOUBTS", u - c.w("doubts") + 0.1, 1390, 430, size=110, bg=(70, 76, 88), rot=5, name="doubts")
        if u > c.w("admitted") - 0.1: tifo(im, "HE ADMITTED IT LATER", 1390, 640, size=40, bg=WHITE, edge=RED, s=pop(u - c.w("admitted") + 0.1), name="admit")
    return im
def s_top(u, c):
    """Europe's big five leagues: the top-scorer board rises, his row lands on top; then ahead of Mbappé, ahead of Haaland."""
    im = night_bg((8, 12, 22), (16, 40, 30), 2); light_rays(im, u, cy=-300, a=34)
    d = ImageDraw.Draw(im); X0, X1 = 360, 1560
    k = eout(min(1, (u + 0.1) / 0.5)); y0 = 140 + 60 * (1 - k)
    tifo(im, "EUROPE'S BIG FIVE LEAGUES · TOP SCORER", W / 2, y0 + 40, size=42, s=k, name="topt")
    rows = [("raph_head", "RAPHINHA", GREEN, c.w("top") - 0.1, "1st"), ("mbappe", "MBAPPÉ", (90, 98, 112), c.w("mbapp") - 0.12, "BEHIND"),
            ("haaland", "HAALAND", (90, 98, 112), c.w("haaland") - 0.12, "BEHIND")]
    for i, (cn, nm, col, ts, tag_) in enumerate(rows):
        if u < ts: continue
        q = eout(min(1, (u - ts) / 0.35)); y = 300 + i * 175 + 260 * (1 - q)
        al = min(1, (u - ts) / 0.15); Lr = Image.new("RGBA", (X1 - X0, 150), (0, 0, 0, 0)); dl = ImageDraw.Draw(Lr)
        dl.rounded_rectangle([0, 0, X1 - X0, 150], radius=24, fill=(14, 20, 32, 235), outline=col, width=5)
        H_ = cut(cn, 128, line=False) if cn not in ("haaland", "mbappe") else KT.sized(KT._load_cut(cn).crop((0, 0, KT._load_cut(cn).width, int(KT._load_cut(cn).height * 0.5))), 128) if cn == "mbappe" else KT.sized(KT._load_cut("haaland").crop((0, 0, KT._load_cut("haaland").width, int(KT._load_cut("haaland").height * 0.45))), 128)
        Lr.alpha_composite(H_, (30, 150 - H_.height - 6) if H_.height <= 150 else (30, 0))
        dl.text((220, 34), nm, font=PX(66), fill=WHITE)
        tw = dl.textlength(tag_, font=PX(54)); dl.rounded_rectangle([X1 - X0 - tw - 80, 34, X1 - X0 - 30, 116], radius=16, fill=col)
        dl.text((X1 - X0 - tw - 55, 38), tag_, font=PX(54), fill=WHITE)
        im.alpha_composite(fade(Lr, al), (X0, int(y)))
        reg(f"label:row{i}", (X0, y, X1, y + 150))
    if u > c.w("top"): particles(im, u, 40, GOLD, 3)
    if u > c.w("mbapp") - 0.12: KT.credit(im, "mb_sky")
    return im
def s_flash(u, c):
    """Three years ago: a grainy grey flashback of him in the 2022 Barca shirt; 10 GOALS, then SOLD? hovering."""
    im = soft_bg(0.35); put_cut(im, "raph_sign", 900, 760, 160, u, drift=(-6, 0), s=1.0 + 0.015 * u)
    im = grain(im, c.T, 10)
    d = ImageDraw.Draw(im); f = PX(30); t = "◀◀ 3 YEARS AGO"
    big_text(im, "3 YEARS AGO", 1500, 230, int(120 * max(0.05, pop(u + 0.05))), fg=KT.CREAM, name="ago")
    if u > c.w("ten") - 0.1: stamp(im, "10 GOALS A SEASON", u - c.w("ten") + 0.1, 1500, 420, size=62, bg=KT.CREAM, fg=INK, rot=-4, name="ten")
    if u > c.w("reports") - 0.1: tifo(im, "REPORTS", 1500, 600, size=48, bg=WHITE, edge=RED, s=pop(u - c.w("reports") + 0.1), name="reports")
    if u > c.w("sell") - 0.1:
        v = u - c.w("sell") + 0.1; stamp(im, "SOLD?", v, 1560 + 10 * math.sin(v * 3), 770 + 12 * math.sin(v * 4), size=110, bg=RED, rot=-8, name="sold")
    return im
def habit_card(im, u, cx, cy, s=1.0, open_=0.0, rattle=0.0, glow=0.0, label_="THE HABIT"):
    P = KT.padlock(open_, s, label_, glow)
    if rattle: P = P.rotate(rattle * math.sin(u * 40), resample=Image.BICUBIC, center=(P.width / 2, 40))
    comp(im, P, int(cx - P.width / 2), int(cy - P.height / 2)); reg("label:padlock", (cx - P.width / 2 + 60, cy - P.height / 2 + 60, cx + P.width / 2 - 60, cy + P.height / 2 - 10))
def s_changed(u, c):
    im = night_bg((10, 12, 22), (50, 36, 10), 5); light_rays(im, u, a=40)
    th = c.w("by") - 0.1; tb = c.w("one") - 0.1; tn = c.w("isn't") - 0.15
    if u < th:
        k = pop(u + 0.05); big_text(im, "WHAT CHANGED?", W / 2, 470, int(150 * max(0.05, k)), name="what")
    else:
        if u < tn:
            v = u - tb; s = 0.25 + 0.75 * eout(min(1, max(0, v) / 0.4)) if v > 0 else 0.25
            habit_card(im, u, W / 2, 470, s=min(1.0, s) * 1.0, rattle=2.5 if 0 < v < 0.5 else 0.4, glow=0.6)
            if v < 0: big_text(im, "WHAT CHANGED?", W / 2, 470, 150, name="what", alpha=0.5)
            if u > c.w("behind") - 0.1: tifo(im, "LOCKED UNTIL THE END", W / 2, 790, size=40, bg=GOLD, fg=INK, edge=None, s=pop(u - c.w("behind") + 0.1), name="locked")
        else:
            v = u - tn; habit_card(im, u, 560, 470, s=0.8, glow=0.4)
            Lr = Image.new("RGBA", (W, H), (0, 0, 0, 0)); M_ = M.KITS
            ic = K.man_icon("raph", TC - 0.02, 420); im.alpha_composite(ic, (int(1350 - ic.width / 2), 220))
            dd = ImageDraw.Draw(im); cross(dd, 1350, 430, 300, RED, min(1, v / 0.25))
            if v > 0.15: tifo(im, "NOT HIS SHOOTING", 1350, 760, size=52, bg=WHITE, edge=RED, s=pop(v - 0.15), name="notshoot")
    return im
import core_long as K
_TL = {}
def title_layer(n):
    if n not in _TL: _TL[n] = Image.open(KT.REC + f"/title/{n}.png").convert("RGBA").resize((W, H), Image.LANCZOS)
    return _TL[n]
def _tl_box(n):
    k = "box:" + n
    if k not in _TL: L = title_layer(n); bb = L.getbbox(); _TL[k] = (L.crop(bb), ((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2))
    return _TL[k]
def _tl_man(im, n, u, ph, dx, dy, amp):
    """A title man on his own layer: arrives at (dx, dy) offset, then floats (bob, sway, breath) with a flat
    shadow that moves the other way, so he hovers in front of the ground."""
    L, (cx, cy) = _tl_box(n)
    bob = amp * 9 * math.sin(6.283 * u / 2.6 + ph); rot = amp * 1.1 * math.sin(6.283 * u / 3.3 + ph * 1.9)
    sc = 1.0 + amp * 0.012 * math.sin(6.283 * u / 3.9 + ph * 0.7)
    P = L.resize((int(L.width * sc), int(L.height * sc)), Image.BILINEAR).rotate(rot, resample=Image.BICUBIC, expand=True)
    x = cx + dx - P.width / 2; y = cy + dy + bob - P.height / 2
    S = Image.new("RGBA", P.size, (24, 6, 22, 150)); S.putalpha(P.getchannel("A").point(lambda v: v * 150 // 255))
    comp(im, S, x + 26 - 0.8 * bob, y + 22 - 2.0 * bob); comp(im, P, x, y)
def s_title(u, c):
    """v4 (Harry: "the transition into the video shouldn't just be the thumbnail, that'd lazy ... the characters should
    almost float"): the title BUILDS from the thumbnail's own layers. 2022 slides in from the left, 2026 rises from
    the bottom right, H-O-W-? slam in one by one behind them (a small shake each), the labels pop on. Then both men
    keep floating on their own rhythms while the ground drifts the other way. Never one still frame."""
    im = zoom(title_layer("bg").copy(), 1.05 + 0.012 * u, 960 + 40 * u, 540 + 10 * u)
    sx = sy = 0.0
    for i in range(4):                                     # the letters, behind the men
        t0 = 0.75 + 0.16 * i; v = u - t0
        if v <= 0: continue
        L, (cx, cy) = _tl_box(f"how{i}"); k = min(1, v / 0.16)
        sc = 2.1 - 1.1 * eout(k) if k < 1 else 1.0 + 0.04 * math.exp(-(v - 0.16) * 14) * math.cos((v - 0.16) * 40)
        paste_at(im, fade(L, min(1, v / 0.08)), sc * (1 + 0.004 * math.sin(u * 2.2)), cx - 14 * u, cy)
        if 0.16 < v < 0.40: a = 9 * math.exp(-(v - 0.16) * 18); sx += a * math.sin(v * 95); sy += a * math.cos(v * 77)
    amp = min(1.0, max(0.0, (u - 0.9) / 0.8))             # float fades up once they have landed
    k1 = bk(min(1, max(0, u - 0.12) / 0.55)) if u > 0.12 else 0
    if k1 > 0: _tl_man(im, "p2022", u, 0.4, -760 * (1 - k1) - 10 * u, 60 * (1 - k1), amp)
    k2 = bk(min(1, max(0, u - 0.36) / 0.55)) if u > 0.36 else 0
    if k2 > 0: _tl_man(im, "p2026", u, 2.3, 120 * (1 - k2) + 8 * u, 700 * (1 - k2), amp)
    if u > 0.6:                                            # the split line draws down
        L = title_layer("line"); g = eout(min(1, (u - 0.6) / 0.25)); Lc = L.crop((0, 0, W, max(1, int(H * g))))
        im.alpha_composite(Lc, (0, 0))
    for n, t0 in (("l2022", 1.45), ("l10", 1.6), ("l2026", 1.75), ("ltop", 1.9)):
        if u > t0: L, (cx, cy) = _tl_box(n); paste_at(im, L, pop(u - t0, 0.28), cx, cy)
    if "logo" not in _TL:
        sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics"); from kit2 import brand_big
        Lg = Image.new("RGBA", (W, 200), (0, 0, 0, 0)); brand_big(Lg, x1=W - 60, y=24, icon=84, size=48); _TL["logo"] = Lg
    if abs(sx) + abs(sy) > 0.5:
        from PIL import ImageChops; im = ImageChops.offset(im, int(round(sx)), int(round(sy)))
    im.alpha_composite(_TL["logo"])
    return im
def s_title_old(u, c):
    im = night_bg((8, 12, 22), (60, 20, 40), 7); light_rays(im, u, a=46, col=(255, 210, 150))
    put_cut(im, "raph", 900, 1440, 150, u, drift=(-10, 0), s=1.0 + 0.02 * u, fadebot=0.2)
    k1 = pop(u - 0.05); k2 = pop(u - 0.25); k3 = pop(u - 0.45)
    tifo(im, "HOW BARCELONA TURNED", 640, 330, size=60, s=k1, name="t1")
    tifo(im, "A 10-GOAL WINGER", 640, 450, size=74, bg=YEL, edge=GARNET, rot=1.5, s=k2, name="t2")
    tifo(im, "INTO EUROPE'S TOP SCORER", 640, 580, size=60, s=k3, name="t3")
    if u > 0.8: KT.photo_tag(im, "KNOWITBALL EXPLAINS", x=430, y=700, col=GREEN)
    return im

# ================================================================== LEEDS (scrapbook)
def scrap_page(u, seed=3): im = KT.paper_bg(seed); return zoom(im, 1.02 + 0.01 * u, 960, 540)
def hand(im, t, x, y, size=46, col=(30, 34, 46), rot=0, name=None, k=1.0):
    if k <= 0: return
    f = PSB(size); m = ImageDraw.Draw(Image.new("L", (1, 1))); tw = m.textlength(t, font=f)
    Lr = Image.new("RGBA", (int(tw + 20), int(size * 1.6)), (0, 0, 0, 0)); ImageDraw.Draw(Lr).text((10, 0), t[: max(1, int(len(t) * min(1, k)))], font=f, fill=col)
    if rot: Lr = Lr.rotate(rot, expand=True, resample=Image.BICUBIC)
    comp(im, Lr, int(x - Lr.width / 2), int(y - Lr.height / 2)); reg("label:" + (name or t), (x - Lr.width / 2, y - Lr.height / 2, x + Lr.width / 2, y + Lr.height / 2))
def s_leeds(u, c):
    im = scrap_page(u); tb = c.w("go") - 0.1; tr_ = c.w("if") - 0.1; tran = c.w("fit", 0) - 0.15
    hand(im, "LEEDS UNITED", 330, 205, 60, rot=3, k=(u - tb) / 0.5, name="leedsh")
    drop_in(im, KT.polaroid("bielsa_fotmob", 560, "Marcelo Bielsa", -4, (0.62, 0.35)), u - tb, 520, 520, "p1")
    drop_in(im, KT.polaroid("bielsa_yahoo2", 470, "Run, or you don't play", 5, (0.5, 0.45)), u - tr_, 1150, 440, "p2")
    if u > tran:
        v = u - tran; P = KT.polaroid("bielsa_yahoo", 620, "...and Raphinha fit right in.", -2, (0.4, 0.4))
        drop_in(im, P, v, 1440 - 40 * min(1, v), 600, "p3")
        if v > 0.2:
            d = ImageDraw.Draw(im)
            for i in range(5):
                y = 520 + i * 40; x = 1080 - 30 * i - 200 * eout(min(1, (v - 0.2) / 0.3)); d.line([(x, y), (x + 140, y)], fill=(40, 44, 56), width=6)
    return im
def s_brentford_date(u, c):
    im = scrap_page(u, 5)
    k = pop(u + 0.1)
    d = ImageDraw.Draw(im); x0, y0 = 330, 230
    if k > 0.01:   # a calendar page
        Lr = Image.new("RGBA", (436, 486), (0, 0, 0, 0)); dl = ImageDraw.Draw(Lr); dl.rectangle([16, 16, 436, 486], fill=(14, 17, 22))
        dl.rectangle([0, 0, 420, 470], fill=WHITE, outline=(14, 17, 22), width=5); dl.rounded_rectangle([0, 0, 420, 130], radius=26, fill=RED)
        dl.rectangle([0, 100, 420, 130], fill=RED); f = PX(80); dl.text((210 - dl.textlength("MAY", font=f) / 2, 14), "MAY", font=f, fill=WHITE)
        f = PX(150); dl.text((210 - dl.textlength("2022", font=f) / 2, 170), "2022", font=f, fill=INK)
        f = PSB(42); dl.text((210 - dl.textlength("last day", font=f) / 2, 380), "last day", font=f, fill=(60, 64, 76))
        paste_at(im, Lr.rotate(-4, expand=True), k, 520, 500, "label:calendar")
    tw = c.w("leeds") - 0.1
    if u > tw:
        v = u - tw; q = eout(min(1, v / 0.4))
        Lr = Image.new("RGBA", (916, 316), (0, 0, 0, 0)); dl = ImageDraw.Draw(Lr); dl.rectangle([16, 16, 916, 316], fill=(14, 17, 22))
        dl.rectangle([0, 0, 900, 300], fill=(28, 60, 150)); dl.rectangle([0, 0, 900, 14], fill=LEEDS_Y); f = PX(54)
        dl.text((40, 30), "WIN AT BRENTFORD", font=f, fill=WHITE); dl.text((40, 110), "TO STAY UP", font=PX(84), fill=YEL)
        dl.text((40, 220), "or go down", font=PSB(40), fill=(220, 228, 245))
        paste_at(im, Lr.rotate(2, expand=True), 0.6 + 0.4 * q, 1260, 480, "label:stayup")
        if v > 0.5:
            dd = ImageDraw.Draw(im); r = 1 if int(v * 4) % 2 else 0
    return im
def s_penalty(u, c):
    im = KT.photo("brent_442", u, c.D, focus=(0.52, 0.48), z=(1.05, 1.16), pan=(0.04, 0))
    KT.photo_tag(im, "BRENTFORD 1-2 LEEDS? NOT YET", x=SAFE[0], y=136) if False else KT.photo_tag(im, "PENALTY · RAPHINHA", x=SAFE[0], y=136, col=LEEDS_Y)
    if u > c.w("scores") - 0.1: stamp(im, "SCORES", u - c.w("scores") + 0.1, 1500, 330, size=90, bg=GREEN, rot=-5, name="scores")
    return im
def s_leedswin(u, c):
    im = KT.photo("brent_sky", u, c.D, focus=(0.55, 0.4), z=(1.08, 1.0), pan=(-0.03, 0))
    stamp(im, "LEEDS WIN", u + 0.05, 560, 300, size=96, bg=LEEDS_Y, fg=INK, rot=-4, name="leedswin"); stamp(im, "STAYED UP", u - 0.35, 560, 470, size=60, bg=GREEN, rot=3, name="stayed")
    return im
def s_knee_photo(u, c):
    im = KT.photo("knee_sportbible", u, c.D, focus=(0.5, 0.5), z=(1.0, 1.07), pan=(0.0, 0.0))
    if u > c.w("final") - 0.1: KT.photo_tag(im, "THE FINAL WHISTLE", col=LEEDS_Y)
    return im
def board(im, box, stripes=True, dim=1.0, lines_=True):
    """A top-down pitch, 105 x 68, attacking right. Returns P(x, y) metres -> screen."""
    x0, y0, x1, y1 = box; d = ImageDraw.Draw(im)
    sx = (x1 - x0) / 105; sy = (y1 - y0) / 68
    def P(x, y): return (x0 + x * sx, y0 + y * sy)
    for i in range(14):
        col = (44, 132, 62) if i % 2 else (50, 144, 68); col = tuple(int(v * dim) for v in col)
        d.rectangle([x0 + i * (x1 - x0) / 14, y0, x0 + (i + 1) * (x1 - x0) / 14, y1], fill=col)
    if lines_:
        Lc = (236, 244, 236); wl = 4
        d.rectangle([x0, y0, x1, y1], outline=Lc, width=wl); d.line([P(52.5, 0), P(52.5, 68)], fill=Lc, width=wl)
        r = 9.15 * sx; c_ = P(52.5, 34); d.ellipse([c_[0] - r, c_[1] - 9.15 * sy, c_[0] + r, c_[1] + 9.15 * sy], outline=Lc, width=wl)
        for gx, sgn in ((0, 1), (105, -1)):
            d.rectangle([min(P(gx, 13.84)[0], P(gx + sgn * 16.5, 0)[0]), P(0, 13.84)[1], max(P(gx, 0)[0], P(gx + sgn * 16.5, 0)[0]), P(0, 54.16)[1]], outline=Lc, width=wl)
            d.rectangle([min(P(gx, 0)[0], P(gx + sgn * 5.5, 0)[0]), P(0, 24.84)[1], max(P(gx, 0)[0], P(gx + sgn * 5.5, 0)[0]), P(0, 43.16)[1]], outline=Lc, width=wl)
            d.rectangle([min(P(gx, 0)[0], P(gx - sgn * 2, 0)[0]), P(0, 30.34)[1], max(P(gx, 0)[0], P(gx - sgn * 2, 0)[0]), P(0, 37.66)[1]], outline=Lc, width=wl)
    return P
def dot(im, p, col, r=22, ring=WHITE, label_=None, ly=-48, name=None, lsize=30):
    d = ImageDraw.Draw(im); d.ellipse([p[0] - r - 4, p[1] - r - 4, p[0] + r + 4, p[1] + r + 4], fill=DARK); d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=col, outline=ring, width=4)
    if label_: label(im, label_, p[0], p[1] + ly, size=lsize, name=name or ("dot " + label_))
KITS["raph_bare"] = dict(KITS["raph"], shirt=(150, 102, 74), shorts=(178, 168, 226), socks=(178, 168, 226), boots=(240, 240, 240))
KNEEL = pose(Lk=100, Rk=100, Lf=4, Rf=4, pitch=-6, aLf=165, aLab=25, aRf=165, aRab=25, aLe=-10, aRe=-10)
KITS["brent"] = dict(KITS["opp"], shirt=(206, 32, 44), shorts=(24, 24, 30), socks=(206, 32, 44))
PL, PW = 52.5, 34.0                                           # a real pitch: 105 x 68 m, goals at x = -52.5 and +52.5
def _pitch_lines():
    """Every marking of a full pitch as 3D segments (x along the pitch, z across it), cut into short pieces."""
    segs = []
    def ln(a, b, n=None):
        n = n or max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 2.0))
        for i in range(n): segs.append(((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n), (a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n)))
    def arc(cx, cz, r, a0, a1, n=40):
        for i in range(n):
            t0, t1 = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
            segs.append(((cx + r * math.cos(t0), cz + r * math.sin(t0)), (cx + r * math.cos(t1), cz + r * math.sin(t1))))
    ln((-PL, -PW), (PL, -PW)); ln((-PL, PW), (PL, PW)); ln((-PL, -PW), (-PL, PW)); ln((PL, -PW), (PL, PW)); ln((0, -PW), (0, PW))
    arc(0, 0, 9.15, 0, 6.2832, 64)
    for sg in (-1, 1):
        gx = sg * PL
        for dx, hz in ((16.5, 20.16), (5.5, 9.16)):
            ln((gx, -hz), (gx - sg * dx, -hz)); ln((gx - sg * dx, -hz), (gx - sg * dx, hz)); ln((gx - sg * dx, hz), (gx, hz))
        a = 0.9273; c0 = math.pi if sg > 0 else 0.0
        arc(gx - sg * 11, 0, 9.15, c0 - a, c0 + a, 20)
    return segs
_PSEG = _pitch_lines()
def _draw_pitch_lines(im, cam):
    from fig3d_snap import clip_poly
    d = ImageDraw.Draw(im)
    for (a, b) in _PSEG:
        q = clip_poly(cam, [[a[0], 0.01, a[1]], [b[0], 0.01, b[1]], [b[0], 0.01, b[1]]])
        if len(q) < 2: continue
        z = cam.p([(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2])[2]
        d.line(q[:2], fill=(238, 244, 236), width=max(2, min(12, int(cam.foc * 0.12 / max(z, 1)))))
    for sx in (-PL + 11, PL - 11, 0):
        p_ = cam.p([sx, 0, 0])
        if p_[2] > 0.5: r_ = max(3, cam.foc * 0.2 / p_[2]); d.ellipse([p_[0] - r_, p_[1] - r_ * 0.4, p_[0] + r_, p_[1] + r_ * 0.4], fill=(238, 244, 236))
def _goal_end(im, cam, gx, sg):
    """Goal posts + net at x = gx, the net going away from the pitch (sg = +1 right end, -1 left end)."""
    d = ImageDraw.Draw(im); w, h, dp = 3.66, 2.44, 1.8 * sg
    def L(a, b, wd, col):
        pa, pb = cam.p(a), cam.p(b)
        if pa[2] > 0.3 and pb[2] > 0.3: d.line([pa[:2], pb[:2]], fill=col, width=max(1, int(wd)))
    nc = (205, 214, 222)
    for zz in np.linspace(-w, w, 15): L([gx + dp, 0, zz], [gx + dp, h * 0.8, zz], 1, nc); L([gx + dp, h * 0.8, zz], [gx, h, zz], 1, nc)
    for yy in np.linspace(0, h * 0.8, 6): L([gx + dp, yy, -w], [gx + dp, yy, w], 1, nc)
    zf = cam.p([gx, h, 0])[2]; pw = max(3, cam.foc * 0.12 / max(zf, 1))
    for zz in (-w, w): L([gx, 0, zz], [gx, h, zz], pw, (250, 250, 250))
    L([gx, h, -w], [gx, h, w], pw, (250, 250, 250))
def _far_stand(im, cam, col):
    """The far stand along the touchline (z < -34): a dark block with a strip of lights, so the pitch reads as a ground."""
    from fig3d_snap import clip_poly
    d = ImageDraw.Draw(im); q = clip_poly(cam, [[-90, 0, -40], [90, 0, -40], [90, 9, -56], [-90, 9, -56]])
    if len(q) > 2: d.polygon(q, fill=col)
    for i in range(-18, 18):
        q = clip_poly(cam, [[i * 5, 7.6, -53], [i * 5 + 4, 7.6, -53], [i * 5 + 4, 8.3, -54.4], [i * 5, 8.3, -54.4]])
        if len(q) > 2: d.polygon(q, fill=shade(col, 1.6) if 'shade' in globals() else (90, 90, 100))
KNEE_Z = 6.0
def _mini_pitch(im, k, box=(1536, 205, 1836, 400)):
    """A top-down pitch in the corner: the whole 105 m, his dot and trail going end to end."""
    x0, y0, x1, y1 = box; d = ImageDraw.Draw(im)
    d.rectangle([x0 + 10, y0 + 10, x1 + 10, y1 + 10], fill=(14, 17, 22)); d.rectangle([x0, y0, x1, y1], fill=(46, 132, 60), outline=(14, 17, 22), width=4)
    def P(x, z): return (x0 + 14 + (x + PL) / (2 * PL) * (x1 - x0 - 28), y0 + 12 + (z + PW) / (2 * PW) * (y1 - y0 - 24))
    for (a, b) in _PSEG: d.line([P(*a), P(*b)], fill=(236, 244, 236), width=2)
    xs = -PL + 2 + (2 * PL - 4) * k; pts = [P(-PL + 2 + (2 * PL - 4) * kk, KNEE_Z) for kk in np.linspace(0, k, 30)]
    if k > 0.01:
        for a, b in zip(pts, pts[1:]): d.line([a, b], fill=LEEDS_Y, width=5)
    p_ = P(xs, KNEE_Z); d.ellipse([p_[0] - 9, p_[1] - 9, p_[0] + 9, p_[1] + 9], fill=LEEDS_Y, outline=(14, 17, 22), width=3)
    reg("label:minipitch", (x0, y0, x1 + 10, y1 + 10))
def s_knee3d(u, c):
    """v4 (Harry: "quality control that to make sure he's actually crossing a pitch"): a real 105 m pitch with every
    marking, both goals and a far stand. He starts on one goal line and slides on his knees, arms up, past the box,
    the centre circle and the halfway line, to the other box, with the camera tracking alongside so the markings pass.
    A top-down pitch in the corner shows his dot going end to end. (v3 hugged him on blank grass with one goal mid-route.)"""
    t0 = 0.15; t1 = c.w("knees") + 0.5; k = sstep(t0, t1, u)
    x = -PL + 2 + (2 * PL - 4) * k; z = KNEE_Z + 0.8 * math.sin(k * 5)
    p = dict(KNEEL); sw = math.sin(u * 7); p["Lf"] = 4 + 10 * sw; p["Rf"] = 4 - 10 * sw; p["roll"] = 3 * sw
    R = skeleton7(p, (x, z), yaw=0)
    lag = 3.5 * math.sin(math.pi * k)                       # the camera falls a little behind at full speed, then catches up
    cam = cam16([x - 6 - lag, 4.4, z + 12.5], [x + 2.5 - lag * 0.5, 0.3, z - 3], foc=1150, cy=540)
    sk = SKY_COL[0]() if SKY_COL[0] else ((10, 16, 30), (34, 48, 74), (22, 26, 36))
    from fig3d_snap import pitch as _pitch
    im = (SKY_FN[0]() if SKY_FN[0] else Image.new("RGB", (W, H), sk[0]))
    _pitch(im, cam, gx=PL + 8, sky=sk[:2], stand=sk[2], lines=False)       # grass + the stand behind the far goal
    _far_stand(im, cam, sk[2]); _draw_pitch_lines(im, cam); _goal_end(im, cam, -PL, -1); _goal_end(im, cam, PL, 1)
    others = [(-36, -4, 30, "leeds"), (-22, -9, 200, "brent"), (-9, -2, 60, "leeds"), (5, -7, 160, "brent"), (17, -3, 20, "leeds"),
              (31, -10, 210, "brent"), (44, -5, 120, "leeds")]
    men = [(man_at(ox, oz, yw, u + i, 0.0), KITS[kt], f"o{i}") for i, (ox, oz, yw, kt) in enumerate(others) if abs(ox - x) < 40]
    im = im.convert("RGBA"); draw_men7(im, cam, men + [(R, KITS["raph_bare"], "raph")])
    d = ImageDraw.Draw(im); ground_line(d, cam, [(-PL + 2 + (x + PL - 2) * i / 30, KNEE_Z + 0.8 * math.sin(k * i / 30 * 5)) for i in range(31)], col=LEEDS_Y, w=10)
    if u > c.w("final") - 0.1: KT.photo_tag(im, "THE FINAL WHISTLE · BRENTFORD", col=LEEDS_Y)
    m_ = int(round(105 * k))
    if k < 0.999: tifo(im, f"{m_} m", W / 2, 215, size=60, bg=WHITE, edge=LEEDS_Y, name="metres")
    else: stamp(im, "THE WHOLE PITCH", u - t1, W / 2, 215, size=60, bg=LEEDS_Y, fg=INK, name="wholepitch")
    if u > c.w("knees") - 0.15: tifo(im, "ON HIS KNEES", 1686, 470, size=40, bg=WHITE, edge=RED, s=pop(u - c.w("knees") + 0.15), name="knees")
    _mini_pitch(im, k)
    illus16(im); return im
def s_kneeroute(u, c):
    """The knee-walk drawn as a route the whole length of a pitch, a metres counter running with him."""
    im = night_bg((10, 14, 24), (20, 50, 30), 9)
    P = board(im, (200, 260, 1720, 820))
    t0 = 0.05; t1 = c.w("knees") + 0.3; k = sstep(t0, t1, u)
    xs = 2 + 101 * k; pts = [P(2 + 101 * kk, 34 + 3 * math.sin(kk * 9)) for kk in np.linspace(0, k, 40)]
    d = ImageDraw.Draw(im)
    if k > 0: drawn_line(d, pts, 1.0, col=YEL, w=12)
    hd = cut("raph_leeds", 130, line=True); pnow = pts[-1] if k > 0 else P(2, 34); comp(im, hd, int(pnow[0] - hd.width / 2), int(pnow[1] - hd.height - 18))
    dot(im, pnow, LEEDS_Y, 16)
    m_ = int(round(103 * k))
    if k < 0.999: tifo(im, f"{m_} m", W / 2, 205, size=60, bg=WHITE, edge=LEEDS_Y, name="metres")
    else: stamp(im, "THE WHOLE PITCH", u - t1, W / 2, 205, size=60, bg=LEEDS_Y, fg=INK, rot=-2, name="wholepitch")
    label(im, "ON HIS KNEES", W / 2, 870, size=1, name="none") if False else None
    if u > c.w("knees") - 0.15: tifo(im, "ON HIS KNEES", 1500, 870 - 40, size=44, bg=WHITE, edge=RED, s=pop(u - c.w("knees") + 0.15), name="knees")
    return im
def s_remember(u, c):
    im = scrap_page(u, 6)
    put_cut(im, "raph_leeds", 820, 720, 170, u, drift=(-4, 0), s=1.0 + 0.012 * u, fadebot=0.0)
    hand(im, "the player Barcelona bought", 1350, 260, 50, rot=-3, k=(u + 0.1) / 0.8, name="bought")
    tr_ = c.w("keep") - 0.1
    if u > tr_: stamp(im, "KEEP THAT PASSION IN MIND", u - tr_, 1350, 470, size=58, bg=LEEDS_Y, fg=INK, name="keeppassion")
    if u > c.w("answer") - 0.15: tifo(im, "IT'S THE ANSWER", 1350, 640, size=52, bg=(14, 17, 22), fg=WHITE, edge=LEEDS_Y, s=pop(u - c.w("answer") + 0.15), name="answer")
    return im

# ================================================================== THE WINGER
def s_signing(u, c):
    im = KT.photo("sign_score", u, c.D, focus=(0.5, 0.42), z=(1.02, 1.12), pan=(0.03, 0))
    KT.photo_tag(im, "TWO MONTHS LATER · BARCELONA", col=GARNET)
    tf = c.w("fifty") - 0.1
    if u > tf:
        v = u - tf; sw = 10 * math.exp(-v * 2) * math.sin(v * 9)
        Lr = Image.new("RGBA", (440, 260), (0, 0, 0, 0)); dl = ImageDraw.Draw(Lr)
        dl.polygon([(60, 40), (440, 40), (440, 260), (60, 260), (0, 150)], fill=WHITE); dl.ellipse([24, 136, 50, 162], fill=DARK)
        dl.text((80, 52), "AROUND", font=PX(40), fill=(90, 96, 110)); dl.text((80, 100), "€58M", font=PX(110), fill=INK)
        Lr = Lr.rotate(-8 + sw, expand=True, resample=Image.BICUBIC); paste_at(im, Lr, pop(v), 1460, 440, "label:price")
        d = ImageDraw.Draw(im); d.line([(1250, 150), (1290, 390)], fill=WHITE, width=4) if False else None
    return im
def nets(im, u, specs, Y0=330, NW=420, NH=380):
    d = ImageDraw.Draw(im); B_ = real_ball(16); bw = B_.width - 3
    for j, (title, n, t0, step, numcol) in enumerate(specs):
        x0 = W / 2 - (len(specs) * NW + (len(specs) - 1) * 70) / 2 + j * (NW + 70)
        for i in range(0, NW, 24): d.line([(x0 + i, Y0), (x0 + i + 9, Y0 + NH)], fill=(200, 205, 215), width=2)
        for i in range(0, NH, 24): d.line([(x0, Y0 + i), (x0 + NW, Y0 + i)], fill=(220, 220, 230), width=2)
        d.rectangle([x0 - 12, Y0 - 12, x0 + NW + 12, Y0], fill=WHITE); d.rectangle([x0 - 12, Y0, x0, Y0 + NH], fill=WHITE); d.rectangle([x0 + NW, Y0, x0 + NW + 12, Y0 + NH], fill=WHITE)
        cols = int((NW - 8) // bw); shown = 0
        for i in range(n):
            ti = t0 + i * step
            if u < ti: break
            r_, c_ = divmod(i, cols); x = x0 + 6 + c_ * bw; y = Y0 + NH - B_.height - r_ * (bw - 5) - (1 - eout((u - ti) / 0.2)) * 480
            comp(im, B_, int(x), int(y)); shown += 1
        f = PX(40); tw = d.textlength(title, font=f); d.text((x0 + NW / 2 - tw / 2, Y0 - 76), title, font=f, fill=WHITE, stroke_width=5, stroke_fill=DARK)
        reg("label:" + title, (x0 + NW / 2 - tw / 2, Y0 - 76, x0 + NW / 2 + tw / 2, Y0 - 22))
        num = str(shown); f = PX(100); tw = d.textlength(num, font=f)
        d.text((x0 + NW / 2 - tw / 2, Y0 + NH + 6), num, font=f, fill=numcol, stroke_width=8, stroke_fill=DARK)
        reg("label:num " + title, (x0 + NW / 2 - tw / 2, Y0 + NH + 28, x0 + NW / 2 + tw / 2, Y0 + NH + 118))
SEASONS = [("SEASON 1", "2022/23", 10, "raph_sign"), ("SEASON 2", "2023/24", 10, "raph_sign"), ("FLICK'S FIRST", "2024/25", 34, "raph")]
def season_card(im, u, i, t_in, t_roll, cx, cy, s=1.0, dim=False, hot=False):
    """A season card that flips in (turns on its edge), his cut-out inside, the goal count rolling over him like a scoreboard."""
    if u < t_in: return
    top, yr, n, cn = SEASONS[i]; cw, chh = 440, 600
    Lr = Image.new("RGBA", (cw, chh), (0, 0, 0, 0)); dl = ImageDraw.Draw(Lr)
    dl.rounded_rectangle([0, 0, cw, chh], radius=26, fill=(26, 40, 30) if hot else (28, 32, 44), outline=GREEN if hot else (150, 156, 170), width=6)
    P_ = cut(cn, 430, line=False, fadebot=0.3); P_ = P_.crop((max(0, (P_.width - cw + 20) // 2), 0, max(0, (P_.width - cw + 20) // 2) + cw - 20, min(P_.height, chh - 150)))
    if not hot: P_ = KT.tint(P_, 0.35, 0.9)
    Lr.alpha_composite(P_, (10, 90))
    dl.rectangle([0, 0, cw, 84], fill=GREEN if hot else (60, 66, 80)); f = PX(40); tw = dl.textlength(top, font=f); dl.text((cw / 2 - tw / 2, 14), top, font=f, fill=WHITE)
    k = sstep(t_roll, t_roll + (1.1 if n > 20 else 0.6), u); v = int(round(n * k)); f2 = PX(190 if n > 20 else 170)
    dl.rectangle([0, chh - 220, cw, chh], fill=(8, 12, 18, 225)); num = str(v); tw = dl.textlength(num, font=f2)
    roll = (k * n) % 1.0 if k < 1 else 0.0; dy = int(-40 * roll)
    dl.text((cw / 2 - tw / 2, chh - 236 + dy), num, font=f2, fill=GREEN if hot else WHITE, stroke_width=6, stroke_fill=DARK)
    dl.text((cw / 2 - dl.textlength("GOALS · " + yr, font=PX(26)) / 2, chh - 44), "GOALS · " + yr, font=PX(26), fill=(200, 206, 220))
    fl = eout(min(1, (u - t_in) / 0.35)); sx = max(0.03, abs(math.cos((1 - fl) * math.pi / 2)) if fl < 1 else 1.0)
    if dim: Lr = fade(Lr, 0.55)
    Lr = Lr.resize((max(2, int(cw * sx * s)), int(chh * s)), Image.BILINEAR)
    im.alpha_composite(Lr, (int(cx - Lr.width / 2), int(cy - Lr.height / 2))); reg(f"label:season{i}", (cx - cw * s / 2, cy - chh * s / 2, cx + cw * s / 2, cy + chh * s / 2))
def season_col(im, u, i, t_roll, x, col, dim=1.0):
    """v3 (Harry: "again flat visually ... go full tifo"): a season as one huge printed number that counts up, its season
    under it, and one small ball per goal filling in."""
    if u < t_roll - 0.3: return
    top, yr, n, _ = SEASONS[i]; k = sstep(t_roll, t_roll + (1.1 if n > 20 else 0.6), u); v = int(round(n * k))
    c_ = col if dim >= 1 else tuple(int(a * dim + b * (1 - dim)) for a, b in zip(col, KT.chap_col()))
    big_text(im, str(v), x + (140 if n > 20 else 100), 420, 250 if n > 20 else 210, fg=c_, name=f"sn{i}")
    d = ImageDraw.Draw(im); d.text((x + 8, 600), yr, font=PX(40), fill=c_)
    for g in range(v):
        bx = x + 20 + (g % 10) * 30; by = 680 + (g // 10) * 30; d.ellipse([bx - 11, by - 11, bx + 11, by + 11], fill=c_)
def s_tens(u, c):
    im = KT.tifo_ground(); t1 = c.w("ten", 0) - 0.5; t2 = c.w("ten", 1) - 0.5
    put_cut(im, "bay_three", 860, 1500, 220, u, drift=(-6, 0), fadebot=0.15)
    season_col(im, u, 0, t1, 150, KT.CREAM); season_col(im, u, 1, t2, 520, KT.CREAM)
    if u > t2 + 0.9: stamp(im, "FLAT", u - t2 - 0.9, 560, 230, size=80, bg=(14, 17, 22), name="flat")
    return im
def s_tens_old(u, c):
    im = night_bg((10, 16, 30), (20, 30, 60), 11)
    tifo(im, "RAPHINHA · GOALS PER SEASON", W / 2, 170, size=40, name="gps")
    t1 = c.w("ten", 0) - 0.15; t2 = c.w("ten", 1) - 0.15
    nets(im, u, [("SEASON 1", 10, t1, 0.05, (200, 206, 220)), ("SEASON 2", 10, t2, 0.05, (200, 206, 220))], Y0=290, NW=440, NH=390)
    if u > t2 + 0.6: stamp(im, "FLAT", u - t2 - 0.6, W / 2, 470, size=70, bg=(84, 90, 100), rot=-5, name="flat")
    return im
def s_fine(u, c):
    im = KT.photo("sign_fcb", u, c.D, focus=(0.45, 0.5), z=(1.08, 1.16), pan=(0.05, 0.0))
    tf = c.w("fine") - 0.1; ti = c.w("isn't") - 0.1
    if u > c.w("winger") - 0.1: tifo(im, "FOR A WINGER", 1480, 230, size=50, bg=KT.CREAM, fg=INK, edge=GREEN, s=pop(u - c.w("winger") + 0.1), name="p1")
    if u > tf: stamp(im, "FINE", u - tf, 1480, 360, size=96, bg=GREEN, rot=-3, name="fine")
    if u > c.w("money") - 0.1: tifo(im, "€58M, AT BARÇA", 1480, 530, size=50, bg=KT.CREAM, fg=INK, edge=RED, s=pop(u - c.w("money") + 0.1), name="p2")
    if u > ti: stamp(im, "NOT FINE", u - ti, 1480, 670, size=96, bg=RED, rot=3, name="notfine")
    return im
def s_manager(u, c):
    im = night_bg((10, 12, 24), (40, 30, 10), 13); light_rays(im, u, a=50)
    put_cut(im, "flick", 820, 1300, 220, u, drift=(-10, 0), s=1.0 + 0.02 * u)
    stamp(im, "NEW MANAGER", u + 0.05, 600, 330, size=92, bg=GARNET, rot=-4, name="newman")
    if u > 0.35: tifo(im, "HANSI FLICK", 600, 500, size=56, s=pop(u - 0.35), name="flickn")
    return im
def s_34(u, c):
    im = KT.tifo_ground(); t34 = c.w("thirty") - 0.35
    put_cut(im, "bay_three", 860, 1500, 220, u + 4, drift=(-6, 0), fadebot=0.15)
    season_col(im, u, 0, -9, 150, KT.CREAM, dim=0.55); season_col(im, u, 1, -9, 520, KT.CREAM, dim=0.55)
    if u > c.w("ten") - 0.1 and u < t34: stamp(im, "NOT 10...", u - c.w("ten") + 0.1, 1000, 230, size=50, bg=(14, 17, 22), name="not10")
    season_col(im, u, 2, t34, 890, (255, 190, 30))
    return im
def s_34_old(u, c):
    im = night_bg((10, 16, 30), (20, 30, 60), 11)
    t34 = c.w("thirty") - 0.25; tdn = 0.0
    nets(im, u, [("SEASON 1", 10, -9, 0.0, (150, 156, 170)), ("SEASON 2", 10, -9, 0.0, (150, 156, 170)), ("FLICK'S FIRST", 34, t34, 0.022, GREEN)], Y0=300, NW=400, NH=360)
    if u > c.w("ten") - 0.1 and u < t34: stamp(im, "NOT 10...", u - c.w("ten") + 0.1, W / 2 + 440, 200, size=50, bg=(84, 90, 100), rot=3, name="not10")
    if u > t34 + 0.9:
        v = u - t34 - 0.9; d = ImageDraw.Draw(im); pts = [(200, 900), (700, 890), (1200, 880), (1500, 500), (1700, 100), (1800, -200)]
        drawn_line(d, pts, min(1, v / 0.5), col=GREEN, w=12)
    return im
def shake_after(im, u, t, amp=14, d=0.35):
    if t <= u < t + d: return KT.shake(im, amp * (1 - (u - t) / d), u)
    return im

# ================================================================== countdown cards (big, cinematic)
CH_COL = {3: (70, 150, 255), 2: (232, 52, 60), 1: GOLD}            # one accent colour per countdown chapter (Tifo study)
def countdown(im, u, n, sub, t_slam):
    """The big number slams in (scale 2.3 -> 1, dust burst, shake), its name under it; 3 2 1 strip at the bottom."""
    light_rays(im, u, a=60, col=(255, 230, 170)); particles(im, u, 50, GOLD, 8)
    v = u - t_slam
    if v > 0:
        k = min(1, v / 0.18); s = 2.3 - 1.3 * eout(k); C = numcard(str(n), 520, CH_COL.get(n, GOLD))
        if k < 1: C = fade(C, k)
        paste_at(im, C, s, W / 2, 440, "label:num")
        if 0.15 < v < 0.6:
            d = ImageDraw.Draw(im, "RGBA"); r = 200 + 900 * eout((v - 0.15) / 0.45); d.ellipse([W / 2 - r, 440 - r * 0.5, W / 2 + r, 440 + r * 0.5], outline=(255, 236, 190, int(200 * (1 - (v - 0.15) / 0.45))), width=10)
        if v > 0.25: tifo(im, sub, W / 2, 790, size=64, bg=WHITE, edge=CH_COL.get(n, GARNET), s=pop(v - 0.25), name="cdsub")
    d = ImageDraw.Draw(im)
    for j, m in enumerate((3, 2, 1)):
        x = 1700; y_ = 330 + j * 90; on = m == n and v > 0; done = m > n
        d.rounded_rectangle([x - 34, y_, x + 34, y_ + 60], radius=12, fill=GOLD if on else (60, 64, 76) if not done else (30, 34, 44))
        d.text((x - 12, y_ + 2), str(m), font=PX(44), fill=INK if on else (140, 146, 160))
    reg("label:strip", (1660, 330, 1740, 570))
    return shake_after(im, u, t_slam + 0.16, 18)
def s_cd3(u, c):
    im = night_bg((8, 10, 18), (40, 24, 8), 21); tn = c.w("number") - 0.1
    if u < tn:
        for j, m in enumerate((3, 2, 1)):     # three locked cards, face down
            x = W / 2 + (j - 1) * 430; k = pop(u - 0.1 - j * 0.12)
            Lr = Image.new("RGBA", (360, 470), (0, 0, 0, 0)); dl = ImageDraw.Draw(Lr); dl.rectangle([18, 18, 360, 470], fill=(14, 17, 22)); dl.rectangle([0, 0, 342, 452], fill=KT.CREAM, outline=(14, 17, 22), width=6)
            fa = KT.AN(240); dl.text((171 - dl.textlength(str(m), font=fa) / 2, 40), str(m), font=fa, fill=(196, 184, 160))
            dl.text((171 - dl.textlength("?", font=KT.AN(80)) / 2, 330), "?", font=KT.AN(80), fill=GARNET)
            paste_at(im, Lr, k, x, 480, f"label:card{m}")
        if u > c.w("three") - 0.1: tifo(im, "3 THINGS CHANGED", W / 2, 820, size=52, bg=GOLD, fg=INK, edge=None, s=pop(u - c.w("three") + 0.1), name="3things")
        return im
    return countdown(im, u, 3, "POSITION: WHERE HE STANDS", tn)
def s_cd2(u, c):
    im = night_bg((8, 10, 18), (40, 24, 8), 22)
    im = countdown(im, u, 2, "THE PRESS", c.ls("L19") - 0.4)
    if u > c.w("starts", key="L19") - 0.1: tifo(im, "HE STARTS THE ATTACK HIMSELF", W / 2, 900 - 60, size=40, bg=GREEN, fg=WHITE, edge=None, s=pop(u - c.w("starts", key="L19") + 0.1), name="starts") if False else None
    return im
def s_cd1(u, c):
    im = night_bg((8, 10, 18), (40, 24, 8), 23); return countdown(im, u, 1, "THE NINE", c.ls("L26") - 0.4)

# ================================================================== 3D (our own men, ILLUSTRATION)
STAND = pose(Lk=6, Rk=6, Lf=3, Rf=3, aLab=8, aRab=8, aLe=-10, aRe=-10)
def man_at(x, z, yaw, t, speed):
    p = mix7(STAND, run_pose(t), min(1.0, max(0.0, speed))); return skeleton7(p, (x, z), yaw=yaw)
def yaw_of(dx, dz): return math.degrees(math.atan2(dz, dx))
def ground_line(d, cam, pts3, col=YEL, w=9):
    q = [cam.p([x, 0.02, z])[:2] for x, z in pts3]
    for a, b in zip(q, q[1:]): dotted(d, a, b, col=col, w=w, dash=20, gap=14)
def tag3(im, cam, J, t, size=32, fg=WHITE, dy=40, name=None):
    p = cam.p([J["pelvis"][0], 0, J["pelvis"][2]]); label(im, t, p[0], p[1] + dy, size=size, fg=fg, name=name or ("tag " + t))
def head_xy(cam, J): return cam.p(J["head"])[:2]
def illus16(im): illus(im, y=146)
R1_A, R1_B, R1_Y, R1_D = (-21.5, -5.0), (-15.5, -0.6), (-18.5, 4.6), (-12.0, -1.4)
def r1_state(v, td):
    if v < td: q = v / max(0.1, td); return (R1_A[0] + 1.5 * q, R1_A[1]), 0.0, 0.55, 0.0
    k = eout(min(1.0, (v - td) / 1.5)); x0 = R1_A[0] + 1.5
    return (x0 + (R1_B[0] - x0) * k, R1_A[1] + (R1_B[1] - R1_A[1]) * k), yaw_of(R1_B[0] - x0, R1_B[1] - R1_A[1]) * (1 - sstep(0.85, 1, k)), 1.0 - 0.6 * sstep(0.8, 1.0, k), k
def r1_frame(v, td, why, wv, c, cam):
    (x, z), yw, sp, k = r1_state(v, td); R = man_at(x, z, yw, v, sp)
    dz = R1_D[1] + (1.4 * math.sin(max(0.0, wv) * 4.2) * sstep(0, 0.4, wv) if why else 0)
    Dd = man_at(R1_D[0], dz, 180, v, 0.25); Y = man_at(R1_Y[0] + 0.6 * min(v, 3) / 3, R1_Y[1], 0, v, 0.3)
    im = scene3d(cam, [(Dd, KITS["opp"], "def"), (Y, KITS["yamal"], "yamal"), (R, KITS["raph"], "raph")], [(np.array([x + 0.45, 0.11, z + 0.1]), None)])
    d = ImageDraw.Draw(im)
    if k > 0:
        x0 = R1_A[0] + 1.5; ground_line(d, cam, [(x0 + (R1_B[0] - x0) * k * i / 12, R1_A[1] + (R1_B[1] - R1_A[1]) * k * i / 12) for i in range(13)])
    return im, R, Dd, Y
def s_r1how(u, c):
    td = c.w("drifts") - 0.3; cam = cam16([-34.0 + 0.6 * u, 6.0, -0.8], [-15.5, 0.0, -0.6], foc=1250, cy=470)
    im, R, Dd, Y = r1_frame(u, td, False, 0, c, cam)
    label(im, "HOW", 170, 200, size=54, bg=GREEN, fg=INK, name="how")
    if u > c.w("touchline") - 0.2: label(im, "OFF THE TOUCHLINE", 560, 200, size=40, name="how2")
    if u > c.w("gap") - 0.15: label(im, "INTO THE GAP", 1040, 200, size=40, bg=YEL, fg=INK, name="gap")
    tag3(im, cam, R, "Raphinha", name="traph"); tag3(im, cam, Y, "Yamal", name="tyamal"); tag3(im, cam, Dd, "Full-back", name="tfb")
    illus16(im)
    tb = min(c.w("touchline") + 0.45, c.w("starts") - 0.1) if True else 0
    if u < tb + 0.5:                                   # the tactics board first, then it dives into the 3D scene
        bd = night_bg((10, 14, 24), (20, 50, 30), 17); P = board(bd, (330, 250, 1590, 880))
        k = sstep(0.15, tb - 0.1, u); a = P(72, 7); b_ = P(90, 34); p = (a[0] + (b_[0] - a[0]) * k, a[1] + (b_[1] - a[1]) * k)
        dd = ImageDraw.Draw(bd, "RGBA"); dd.ellipse([a[0] - 70, a[1] - 46, a[0] + 70, a[1] + 46], fill=(255, 255, 255, 40))
        if k > 0: drawn_line(ImageDraw.Draw(bd), [a, p], 1, col=YEL, w=9)
        dot(bd, p, GARNET, 24, label_="Raphinha", name="dboard")
        label(bd, "LEFT WING", a[0] - 200, a[1] + 8, size=28, bg=WHITE, fg=INK, name="lw")
        if k > 0.95: label(bd, "STRIKER SPOT", b_[0] - 40, b_[1] + 64, size=28, bg=GREEN, fg=WHITE, name="ss")
        tifo(bd, "UNDER FLICK", W / 2, 192, size=44, name="underflick")
        q = sstep(tb, tb + 0.5, u)
        if q > 0:
            z = 1 + 1.4 * q; bd = bd.resize((int(W * z), int(H * z)), Image.BILINEAR); ox = int((bd.width - W) * (p[0] / W)); oy = int((bd.height - H) * (p[1] / H))
            bd = bd.crop((ox, oy, ox + W, oy + H)); bd = fade(bd, 1 - q)
        im.alpha_composite(bd)
    return im
def s_r1why(u, c):
    v0 = c.ls("L16") - c.ls("L15") if False else 0
    td = -5; v = 6.0 + u; cam = cam16([-9.0 - 0.3 * u, 8.5, 13.0], [-15.0, 0.0, 0.8], foc=1350, cy=540)
    im, R, Dd, Y = r1_frame(v, -5, True, u - 0.3, c, cam); d = ImageDraw.Draw(im)
    label(im, "WHY", 170, 200, size=54, bg=YEL, fg=INK, name="why"); label(im, "THE FULL-BACK HAS TO CHOOSE", 640, 200, size=40, name="why2")
    hd = head_xy(cam, Dd); hr = head_xy(cam, R); hy = head_xy(cam, Y)
    tf = c.w("follow") - 0.1; ts = c.w("stay") - 0.1
    if u >= tf: arrow(d, (hd[0] - 10, hd[1] - 40), (hr[0] + 30, hr[1] - 40), col=WHITE, w=9, head=26)
    if u >= ts: arrow(d, (hd[0] + 10, hd[1] - 40), (hd[0] + 160, hd[1] - 120), col=YEL, w=9, head=26)
    label(im, "?", hd[0] + 70, hd[1] - 60, size=70, fg=YEL, name="defq")
    if u >= c.w("yamal") - 0.05 and u < ts: stamp(im, "FREE", u - c.w("yamal") + 0.05, hy[0], hy[1] - 120, size=44, bg=YEL, fg=INK, name="free1")
    if u >= c.w("raphinha") - 0.05: stamp(im, "FREE", u - c.w("raphinha") + 0.05, hr[0], hr[1] - 120, size=44, bg=YEL, fg=INK, name="free2")
    tag3(im, cam, R, "Raphinha", name="traph"); tag3(im, cam, Y, "Yamal", fg=YEL, name="tyamal")
    illus16(im); return im
def s_r1c(u, c):
    at = min(TC + 0.9, 0.35 + max(0.0, u) * 1.0); x0, z0 = -21.0, 4.0; tgt = (0.3, 0.6, -2.7)
    Yj = striker("yamal", at, x0, z0); b = ball_at("yamal", at, x0, z0, tgt, -1.2)
    tr = [ball_at("yamal", at - i * 0.025, x0, z0, tgt, -1.2) for i in range(10, -1, -1)] if TC < at < TC + 0.75 else None
    Kp = keeper_at(at, tgt[2], TC + 0.3); R = man_at(-14.5 + 0.8 * min(u, 1.5), -3.0, 20, u, 0.4); Dd = man_at(-12.8, -2.2 + 0.2 * min(u, 1), 200, u, 0.2)
    cam = cam16([-24.0, 2.8, 9.5], [-8.0, 0.6, 0.6], foc=1150, cy=520)
    im = scene3d(cam, [(Kp, KITS["keeper"], "keeper"), (Dd, KITS["opp"], "def"), (R, KITS["raph"], "raph"), (Yj, KITS["yamal"], "yamal")], [(b, tr)])
    t_in = TC + 0.62 - 0.35
    if u >= t_in: stamp(im, "GOAL", (u - t_in) * 1.2, 1350, 300, size=90, bg=GREEN, rot=-4, name="goal")
    if u > c.w("can't") - 0.1: stamp(im, "DEFENDERS CAN'T WIN", u - c.w("can't") + 0.1, 640, 300, size=56, bg=RED, rot=3, name="cantwin")
    illus16(im); return im
def s_box(u, c):
    im = night_bg((10, 14, 24), (20, 50, 30), 9); P = board(im, (160, 200, 1760, 840))
    d = ImageDraw.Draw(im); k = sstep(0.1, 1.2, u)
    path = [P(60 + 30 * kk, 8 + 22 * kk ** 1.5) for kk in np.linspace(0, k, 20)]
    if k > 0: drawn_line(d, path, 1, col=YEL, w=9)
    dot(im, path[-1] if k > 0 else P(60, 8), GARNET, 20, label_="Raphinha", name="draph")
    box = (P(88.5, 13.84)[0], P(0, 13.84)[1], P(105, 0)[0], P(0, 54.16)[1])
    if u > c.w("box") - 0.1:
        dd = ImageDraw.Draw(im, "RGBA"); dd.rectangle(box, fill=(52, 208, 88, 70), outline=GREEN, width=6)
        tifo(im, "INTO THE BOX", 1300, 260, size=44, bg=WHITE, edge=GREEN, s=pop(u - c.w("box") + 0.1), name="intobox")
    if u > c.w("scoring") - 0.1:
        stamp(im, "SCORING EVERYTHING?", u - c.w("scoring") + 0.1, 760, 560, size=60, bg=RED, rot=-3, name="scoringq")
    return im
def s_noball(u, c):
    """Without the ball: our Raphinha jogs, no ball anywhere, the camera pushes in; WITHOUT THE BALL."""
    v = u; R = man_at(-18 + 2.0 * v, -1.0, 0, v, 0.6)
    p = R["pelvis"]; cam = cam16([p[0] - 1.0 - 0.5 * v, 1.6, p[2] + 6.5 - 1.6 * min(v, 1.8)], [p[0] + 0.5, 0.9, p[2]], foc=1200, cy=560)
    im = scene3d(cam, [(R, KITS["raph"], "raph")], [])
    stamp(im, "WITHOUT THE BALL", u - 0.25, 1360, 260, size=62, bg=YEL, fg=INK, rot=-3, name="noball")
    d = ImageDraw.Draw(im); cross(d, 1690, 500, 90, RED, min(1, max(0, u - 0.6) / 0.25)); im.alpha_composite(real_ball(30), (1690 - 30, 470)) if u < 0.6 else None
    illus16(im); return im

# ================================================================== #2 THE PRESS
def s_callback(u, c):
    """Remember Leeds? the Leeds polaroid comes back pinned, an arrow carries it to the Barca photo."""
    im = scrap_page(u, 7)
    P1 = KT.polaroid("bielsa_yahoo", 560, "Leeds: he ran.", -5, (0.4, 0.4)); drop_in(im, P1, u + 0.1, 520, 480, "cb1")
    Lr = Image.new("RGBA", (420, 120), (0, 0, 0, 0)); dl = ImageDraw.Draw(Lr); dl.rectangle([0, 10, 420, 120], fill=YEL); dl.text((30, 26), "REMEMBER?", font=PX(56), fill=INK)
    paste_at(im, Lr.rotate(6, expand=True), pop(u + 0.05), 520, 215, "label:rem2")
    tt = c.w("that's") - 0.1
    if u > tt:
        v = u - tt; d = ImageDraw.Draw(im); drawn_line(d, [(830, 470), (1000, 380), (1120, 430)], min(1, v / 0.3), col=GARNET, w=12)
        P2 = KT.polaroid("bay_si", 560, "Barcelona: he still runs.", 4, (0.5, 0.4)); drop_in(im, P2, v - 0.2, 1400, 520, "cb2")
    return im
def s_bayernnight(u, c):
    im = KT.photo("bay_cbs", u, c.D, focus=(0.45, 0.45), z=(1.12, 1.02), pan=(0.04, 0))
    KT.photo_tag(im, "BARCELONA v BAYERN · OCT 2024", col=GARNET)
    if u > c.w("home") - 0.1: stamp(im, "AT HOME", u - c.w("home") + 0.1, 1500, 330, size=70, bg=GARNET, rot=-4, name="athome")
    return im
P_X0, P_Z0, P_D, P_TGT = -20.0, 0.0, (-16.1, -0.65), (0.3, 0.7, 2.6)
def s_press(u, c):
    """The press from the left: he closes the man on the ball, Bayern panic, the ball breaks, he's gone (ILLUSTRATION)."""
    tp = c.w("panic") - 0.1; tb = c.w("breaks") - 0.1; tg = c.w("gone") - 0.2
    at = 0.62 * sstep(0, tb, u) + (u > tb) * min(0.5, (u - tb) * 0.6) if u < tg else 0.62 + 0.5 * 0.0 + min(TC + 0.2, 0.82 + (u - tg) * 0.9) - 0.62
    WIN = 0.6; R = striker("raph", min(at, 1.0), P_X0, P_Z0)
    lost = sstep(WIN, WIN + 0.4, at); Dp = mix7(STAND, G_BRAKE, lost); Dp["pitch"] = -8 * lost
    Dd = skeleton7(Dp, (P_D[0] + 0.5 * lost, P_D[1] - 0.6 * lost), yaw=180 - 50 * lost)
    D2 = man_at(-13.0, 3.2, 200, u, 0.3 * lost)
    b = np.array([P_D[0] - 0.55, 0.11, P_D[1] + 0.05]) if at < WIN else np.array([R["pelvis"][0] + 0.7, 0.11, R["pelvis"][2] + 0.1])
    cam = cam16([-25.5, 3.4, 5.0], [-12.0, 0.5, -0.3], foc=1150, cy=520)
    im = scene3d(cam, [(D2, KITS["bayern"], "def2"), (Dd, KITS["bayern"], "def"), (R, KITS["raph"], "raph")], [(b, None)]); d = ImageDraw.Draw(im)
    if at < WIN + 0.1:
        pd = cam.p([P_D[0], 0, P_D[1]]); d.ellipse([pd[0] - 90, pd[1] - 26, pd[0] + 90, pd[1] + 26], outline=YEL, width=7)
        pr = cam.p([R["pelvis"][0], 0, R["pelvis"][2]]); arrow(d, (pr[0] + 40, pr[1] - 10), (pd[0] - 70, pd[1] - 10), col=YEL, w=10, head=30)
        label(im, "THE PRESS", (pr[0] + pd[0]) / 2, min(pd[1] + 70, 860), size=44, bg=YEL, fg=INK, name="press")
    if u > tp: stamp(im, "PANIC", u - tp, 600, 290, size=72, bg=RED, rot=-5, name="panic", out=tg - tp - 0.2)
    if u > tg: stamp(im, "HE'S GONE", u - tg, 1350, 290, size=72, bg=GREEN, rot=4, name="gone")
    tag3(im, cam, R, "Raphinha", name="traph"); illus16(im)
    for nm, t_, cx, h_ in (("press_lead", tb - 0.05, 1640, 600), ("press_run", tg + 0.05, 260, 640)):     # the real thing, in a Barça shirt
        if u > t_:
            v = u - t_; sl = eout(min(1, v / 0.3)); off = (1 - sl) * (420 if cx > W / 2 else -420)
            put_cut(im, nm, h_, cx + off, 1080 - h_ + 10, v, drift=(0, -6), fadebot=0.2, head=False)
    return im
def s_threegoals(u, c):
    cam = cam16([-13.5, 2.0, 0.0], [0.0, 1.0, 0.0], foc=1250, cy=640)
    times = [c.w("scores") - 0.32, c.w("then", 0) - 0.32, c.w("then", 1) - 0.32]
    shots = [((-11.5, -4.0), (0.3, 0.5, 2.8)), ((-10.0, 3.0), (0.3, 1.9, -2.9)), ((-12.5, 0.5), (0.3, 0.4, -2.6))]
    balls = []; scored = 0
    for i, ((sx, sz), tg) in enumerate(shots):
        w_ = u - times[i]
        if w_ < 0: continue
        k = min(1.0, w_ / 0.32); a = np.array([sx, 0.11, sz]); tgv = np.array(tg); mid = (a + tgv) / 2 + np.array([0, 0.6, 0])
        pt = (1 - k) ** 2 * a + 2 * (1 - k) * k * mid + k * k * tgv
        if k >= 1: scored += 1; pt = tgv + np.array([0.6, -min(tgv[1] - 0.11, (w_ - 0.32) * 5), 0])
        trl = [(1 - kk) ** 2 * a + 2 * (1 - kk) * kk * mid + kk * kk * tgv for kk in np.linspace(max(0, k - 0.3), k, 8)] if k < 1 else None
        balls.append((pt, trl))
    side = 1 if scored % 2 else -1; last = max([t for t in times if t <= u] or [times[0]])
    Kp = skeleton7(mix7(K_SET, K_DIVE_L if side > 0 else M.K_DIVE_R, sstep(0, 0.25, u - last)), (-0.6, 0.0), yaw=180)
    R = man_at(-3.6, -2.7, 20, u, 0.0); Db = man_at(-2.8, 2.6, 160, u, 0.0)
    im = scene3d(cam, [(Kp, KITS["keeper"], "keeper"), (Db, KITS["bayern"], "def"), (R, KITS["raph"], "raph")], balls)
    if scored: big_text(im, str(scored), 1600, 330, 220, fg=GREEN, name="count")
    for t in times:
        if 0 < u - t - 0.32 < 0.3: im = KT.shake(im, 12 * (1 - (u - t - 0.32) / 0.3), u)
    illus16(im); return im
def s_hattrick(u, c):
    im = KT.photo("bay_yahoo", u, c.D, focus=(0.5, 0.25), z=(1.0, 1.08), pan=(0.0, -0.02))
    if u > 0.25:
        v = u - 0.25; sl = eout(min(1, v / 0.3)); put_cut(im, "bay_fcb", 720, 330 - (1 - sl) * 500, 360, v, drift=(4, 0), fadebot=0.15, head=False)
    stamp(im, "HAT-TRICK", u + 0.05, 1480, 300, size=90, bg=RED, rot=-5, name="ht")
    if u > c.w("four") - 0.1: stamp(im, "4-1", u - c.w("four") + 0.1, 1480, 470, size=110, bg=GARNET, rot=4, name="41")
    KT.photo_tag(im, "BARCELONA v BAYERN · OCT 2024", col=GARNET)
    return im
def s_quote200(u, c):
    im = KT.photo("bay_si", u, c.D, focus=(0.45, 0.4), z=(1.1, 1.18), pan=(-0.04, 0), shade=True)
    dim = Image.new("RGBA", (W, H), (6, 10, 18, 60)); im.alpha_composite(dim)
    panel(im, (1060, 170, 1800, 760)); d = ImageDraw.Draw(im)
    d.text((1100, 190), "“", font=PX(140), fill=GREEN); d.text((1190, 230), "HE SAID:", font=PX(40), fill=(200, 206, 220))
    t1 = c.w("hundred", 0) - 0.15; t2 = c.w("two") - 0.15
    for i, (lab, tt, frac, col) in enumerate((("BEFORE", t1, 0.5, (150, 156, 170)), ("NOW", t2, 1.0, GREEN))):
        y = 360 + i * 190; d.text((1100, y), lab, font=PX(40), fill=WHITE)
        d.rounded_rectangle([1100, y + 60, 1760, y + 120], radius=18, fill=(40, 46, 58))
        if u > tt:
            k = eout(min(1, (u - tt) / 0.5)); d.rounded_rectangle([1100, y + 60, 1100 + max(40, 660 * frac * k), y + 120], radius=18, fill=col)
            d.text((1600, y - 6), f"{int(round((100 if i == 0 else 200) * k))}%", font=PX(64), fill=col, stroke_width=4, stroke_fill=DARK)
    reg("label:quote", (1060, 170, 1800, 760))
    return im
def s_high(u, c):
    """Win it high: three bodies left, space glowing, a short run (top-down)."""
    im = night_bg((10, 14, 24), (20, 50, 30), 12); P = board(im, (160, 200, 1760, 840)); d = ImageDraw.Draw(im, "RGBA")
    tw = c.w("win") - 0.1; tf = c.w("fewer") - 0.1; ts = c.w("space") - 0.1; tr = c.w("shorter") - 0.1
    win = P(80, 22)
    defs = [(88, 40), (93, 16), (84, 55)] if u > tw else [(88, 40), (93, 16), (84, 55), (92, 30), (86, 46)]
    if u > tw:
        rr = 30 + 30 * abs(math.sin(u * 4)); d.ellipse([win[0] - rr, win[1] - rr, win[0] + rr, win[1] + rr], outline=YEL, width=6)
        label(im, "BALL WON HIGH", win[0] - 160, win[1] - 60, size=34, bg=YEL, fg=INK, name="won")
    if u > ts:
        for gx, gy in ((96, 25), (90, 31)): p = P(gx, gy); d.ellipse([p[0] - 70, p[1] - 50, p[0] + 70, p[1] + 50], fill=(52, 208, 88, int(70 + 40 * math.sin(u * 5))))
    for i, (x, y) in enumerate(defs): dot(im, P(x - (0 if u > tw else 0), y), (232, 234, 238), 18)
    dot(im, win, GARNET, 20)
    if u > tr: drawn_line(ImageDraw.Draw(im), [win, P(92, 28), P(104, 33)], min(1, (u - tr) / 0.5), col=GREEN, w=10)
    for i, (t, lab) in enumerate(((tf, "FEWER BODIES"), (ts, "MORE SPACE"), (tr, "SHORTER RUN"))):
        if u > t:
            y = 300 + i * 120; panel(im, (220, y - 44, 760, y + 44), fill=(10, 16, 28, 230)); dd = ImageDraw.Draw(im)
            tick(dd, 270, y, 44); dd.text((320, y - 30), lab, font=PX(44), fill=WHITE); reg(f"label:tick{i}", (220, y - 44, 760, y + 44))
    if u < tw: label(im, "WHY IT TURNS INTO GOALS", 960, 160, size=40, name="whyg") if False else None
    return im
def s_stats(u, c):
    im = KT.photo("cel_excel", u, c.D, focus=(0.6, 0.35), z=(1.15, 1.22), pan=(0.03, 0)); im.alpha_composite(Image.new("RGBA", (W, H), (6, 10, 18, 150)))
    tg = c.w("thirty") - 0.15; ta = c.w("twenty") - 0.15
    for i, (n, lab, t, col) in enumerate(((34, "GOALS", tg, GREEN), (22, "ASSISTS", ta, YEL))):
        x = 560 + i * 800
        if u > t:
            k = eout(min(1, (u - t) / 0.6)); big_text(im, count_text(0, n, k), x, 440, 260, fg=col, name=f"stat{i}")
            tifo(im, lab, x, 660, size=56, s=pop(u - t - 0.1), name=f"statl{i}")
    tifo(im, "THAT SEASON", W / 2, 190, size=40, bg=WHITE, edge=GARNET, name="thatseason")
    return im
def s_ceremony(u, c):
    """The Ballon d'Or night: a gold stage, spotlights, the ceremony on the big screen, his card rises to 5th."""
    im = night_bg((6, 6, 10), (60, 44, 10), 31); d = ImageDraw.Draw(im, "RGBA")
    scr = KT.photo("bdo_si", u, 6, focus=(0.6, 0.45), z=(1.0, 1.06), shade=False, cred=False).resize((900, 506), Image.BILINEAR)
    x0, y0 = W / 2 - 450, 225; d.rectangle([x0 - 14, y0 - 14, x0 + 914, y0 + 520], fill=(20, 20, 26)); comp(im, scr, int(x0), int(y0))
    im.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, 60)))
    for i, cx in enumerate((300, 1620)):
        Lr = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dl = ImageDraw.Draw(Lr); sw = math.sin(u * 0.9 + i * 2) * 160
        dl.polygon([(cx, -40), (cx - 120 + sw, H), (cx + 260 + sw, H)], fill=(255, 226, 150, 60)); im.alpha_composite(Lr.filter(ImageFilter.GaussianBlur(30)))
    d = ImageDraw.Draw(im); d.rectangle([0, 760, W, H], fill=(30, 22, 8)); d.line([(0, 760), (W, 760)], fill=GOLD, width=6)
    particles(im, u, 90, GOLD, 12, 60)
    k = eout(min(1, max(0, u - 0.15) / 0.55))
    card = Image.new("RGBA", (620, 200), (0, 0, 0, 0)); dc = ImageDraw.Draw(card); dc.rounded_rectangle([0, 0, 620, 200], radius=26, fill=(14, 12, 8), outline=GOLD, width=6)
    hd = cut("raph_head", 170, line=False); card.alpha_composite(hd, (20, 200 - hd.height - 6))
    dc.text((220, 20), "5th", font=PX(110), fill=GOLD); dc.text((420, 60), "RAPHINHA", font=PX(36), fill=WHITE) if False else dc.text((220, 140), "RAPHINHA", font=PX(40), fill=WHITE)
    paste_at(im, card, 0.6 + 0.4 * k, W / 2, 900 - 420 * k + 20, "label:5th")
    tifo(im, "BALLON D'OR", W / 2, 195, size=44, bg=GOLD, fg=INK, edge=None, name="bdo")
    KT.credit(im, "bdo_si", y=745, x=x0 + 900 - 230)
    return im
def s_injury(u, c):
    im = night_bg((12, 10, 16), (50, 14, 20), 33); d = ImageDraw.Draw(im)
    X0, Y0, X1, Y1 = 260, 230, 1660, 820; d.line([(X0, Y1), (X1, Y1)], fill=(120, 128, 142), width=4)
    tifo(im, "RAPHINHA'S GOALS", 520, 170, size=38, name="rg")
    pts = [(X0, 760), (X0 + 300, 750), (X0 + 600, 300), (X0 + 900, 290)]
    drawn_line(d, pts, 1.0, col=(120, 200, 140), w=10)
    ti = c.w("injuries") - 0.1; tdrop = c.w("dropped") - 0.2
    if u > tdrop: drawn_line(d, [pts[-1], (X0 + 1050, 420), (X0 + 1300, 640)], min(1, (u - tdrop) / 0.5), col=RED, w=12)
    for x, lab in ((X0 + 150, "10"), (X0 + 450, "10"), (X0 + 750, "34")):
        pass
    if u > ti: stamp(im, "INJURIES", u - ti, X0 + 1050, 330, size=70, bg=RED, rot=-4, name="inj"); cross(ImageDraw.Draw(im), X0 + 1050, 480, 90, RED, min(1, (u - ti) / 0.3))
    if u > c.w("doubts") - 0.1: stamp(im, "THE DOUBTS ARE BACK", u - c.w("doubts") + 0.1, 760, 470, size=54, bg=(70, 76, 88), rot=3, name="doubtsback")
    return im
def s_question(u, c):
    im = faceoff(u + 3, bub=(u + 0.2) / 0.32); return im

# ================================================================== #1 THE NINE
def shirt(num, col=GARNET, w=360):
    Lr = Image.new("RGBA", (w, int(w * 1.05)), (0, 0, 0, 0)); d = ImageDraw.Draw(Lr); s = w / 360
    body = [(80, 40), (130, 20), (230, 20), (280, 40), (350, 110), (300, 160), (280, 140), (280, 370), (80, 370), (80, 140), (60, 160), (10, 110)]
    d.polygon([(x * s, y * s) for x, y in body], fill=col, outline=DARK)
    for i in range(1, 5): d.rectangle([80 * s + i * 40 * s, 30 * s, 80 * s + i * 40 * s + 18 * s, 368 * s], fill=BLAUGRANA)
    f = KT.ImageFont.truetype(K_ANTON, int(190 * s)); tw = d.textlength(num, font=f); d.text((180 * s - tw / 2, 110 * s), num, font=f, fill=WHITE, stroke_width=int(6 * s), stroke_fill=DARK)
    return Lr
def s_nine(u, c):
    im = night_bg((10, 14, 24), (20, 50, 30), 14); P = board(im, (520, 210, 1760, 830)); d = ImageDraw.Draw(im, "RGBA")
    tm = c.w("middle") - 0.2; k = sstep(tm, tm + 1.0, u)
    a = P(70, 6); b = P(86, 34); p = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
    for j in range(8):          # heat map: from the wing to the box
        q = j / 7 * k; hx = a[0] + (b[0] - a[0]) * q; hy = a[1] + (b[1] - a[1]) * q; r = 90 - 30 * q
        d.ellipse([hx - r, hy - r, hx + r, hy + r], fill=(232, 40, 56, 40))
    if k > 0: drawn_line(ImageDraw.Draw(im), [a, p], 1, col=YEL, w=9)
    dot(im, p, GARNET, 22, label_="Raphinha", name="draph9")
    tw = c.w("now") - 0.15; flip = sstep(tw, tw + 0.4, u)
    sc = abs(1 - 2 * flip); S_ = shirt("11" if flip < 0.5 else "9", w=340)
    S_ = S_.resize((max(2, int(S_.width * max(0.03, sc))), S_.height), Image.BILINEAR); im.alpha_composite(S_, (int(290 - S_.width / 2), 330))
    reg("label:shirt", (120, 330, 460, 690))
    tifo(im, "WINGER" if flip < 0.5 else "NUMBER 9", 290, 760, size=48, bg=WHITE if flip < 0.5 else GREEN, fg=INK if flip < 0.5 else WHITE, edge=GARNET, name="wing9")
    label(im, "HIS ROLE, NOT HIS SHIRT NUMBER", 290, 830 - 20, size=18, fg=(190, 198, 210), name="graphicnote")
    return im
def s_striker_quote(u, c):
    im = night_bg((8, 12, 22), (16, 30, 60), 15); light_rays(im, u, a=30)
    put_cut(im, "raph", 900, 470, 150, u, drift=(6, 0), s=1.0 + 0.012 * u)
    if u > c.w("worried") - 0.1: tifo(im, "IT WORRIED HIM", 1330, 230, size=44, bg=RED, fg=WHITE, edge=None, s=pop(u - c.w("worried") + 0.1), name="worried")
    for i, (wd, txt) in enumerate((("people", "“People judge you by goals.”"), ("end", "“At the end of the day, you're a striker.”"))):
        t = c.w(wd) - 0.1
        if u > t:
            k = pop(u - t); y = 400 + i * 200; Lr = Image.new("RGBA", (914, 174), (0, 0, 0, 0)); dl = ImageDraw.Draw(Lr); dl.rectangle([14, 14, 914, 174], fill=(14, 17, 22))
            dl.rectangle([0, 0, 900, 160], fill=WHITE, outline=(14, 17, 22), width=4); dl.rectangle([0, 0, 20, 160], fill=GREEN)
            f = PX(42)
            words = txt.split(); ln1, ln2 = [], []
            for wd_ in words: (ln1 if dl.textlength(" ".join(ln1 + [wd_]), font=f) < 820 and not ln2 else ln2).append(wd_)
            dl.text((44, 22 if ln2 else 50), " ".join(ln1), font=f, fill=INK)
            if ln2: dl.text((44, 82), " ".join(ln2), font=f, fill=INK)
            paste_at(im, Lr, k, 1350, y + 40, f"label:q{i}")
    return im
def s_split(u, c):
    im = night_bg((10, 14, 24), (20, 50, 30), 16); d = ImageDraw.Draw(im)
    tw = c.w("wing") - 0.15; tn = c.w("nine") - 0.15
    for i, (lab, t, rec, near) in enumerate((("ON THE WING", tw, (88, 3), "1 touch from the touchline"), ("AS A NUMBER 9", tn, (92, 34), "already near goal"))):
        x0 = 120 + i * 860; P = board(im, (x0, 260, x0 + 820, 790), dim=0.8 if u < t else 1.0)
        if u > t:
            k = pop(u - t); p = P(*rec); dd = ImageDraw.Draw(im, "RGBA")
            dd.ellipse([p[0] - 60 * k, p[1] - 60 * k, p[0] + 60 * k, p[1] + 60 * k], fill=(255, 214, 40, 70))
            src = P(60, 30); drawn_line(ImageDraw.Draw(im), [src, p], min(1, (u - t) / 0.4), col=WHITE, w=6)
            dot(im, p, GARNET, 18)
            if i == 0: drawn_line(ImageDraw.Draw(im), [p, P(rec[0], 0)], min(1, (u - t - 0.4) / 0.3), col=RED, w=8)
            else: drawn_line(ImageDraw.Draw(im), [p, P(105, 34)], min(1, (u - t - 0.4) / 0.3), col=GREEN, w=8)
            tifo(im, near.upper(), x0 + 410, 860 - 20, size=30, bg=WHITE, edge=RED if i == 0 else GREEN, s=k, name=f"near{i}")
        tifo(im, lab, x0 + 410, 190, size=44, bg=WHITE if u > t else (120, 126, 140), edge=GARNET, name=f"lab{i}")
    return im
def s_blueprint(u, c):
    im = blueprint_bg(); im = zoom(im, 1.02 + 0.02 * u); d = ImageDraw.Draw(im)
    tb = c.w("blueprint") - 0.1; to = min(c.w("ousmane") - 0.1, 0.35); tw = c.w("winger") - 0.1
    tifo(im, "THE BLUEPRINT", 420, 210, size=56, bg=WHITE, edge=(40, 120, 220), s=pop(u - 0.05), name="bp")
    if u > to:
        put_cut(im, "dembele", 700, 560, 280, u - to, drift=(4, 0), fadebot=0.15)
        tifo(im, "OUSMANE DEMBÉLÉ", 560, 260, size=40, bg=YEL, fg=INK, edge=None, s=pop(u - to), name="dembn") if False else None
        label(im, "OUSMANE DEMBÉLÉ", 1350, 250, size=52, name="dembn")
    if u > tw:
        x0, y0 = 1060, 330; w_, h_ = 600, 420; d = ImageDraw.Draw(im)
        d.rectangle([x0, y0, x0 + w_, y0 + h_], outline=WHITE, width=4); d.line([(x0 + w_ / 2, y0), (x0 + w_ / 2, y0 + h_)], fill=WHITE, width=3)
        d.rectangle([x0 + w_ - 90, y0 + 110, x0 + w_, y0 + h_ - 110], outline=WHITE, width=3)
        k = sstep(tw + 0.3, tw + 1.3, u); a = (x0 + 380, y0 + 40); b = (x0 + 520, y0 + h_ / 2)
        drawn_line(d, [a, (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)], 1, col=YEL, w=9)
        d.ellipse([a[0] - 14, a[1] - 14, a[0] + 14, a[1] + 14], outline=WHITE, width=4)
        if k > 0.95: label(im, "WINGER → MIDDLE · PSG".replace("→", "TO"), x0 + w_ / 2, y0 + h_ + 50, size=34, name="psg")
    return im
def s_dembele_bdo(u, c):
    im = KT.photo("bdo_outlook", u, c.D, focus=(0.47, 0.4), z=(1.02, 1.14), pan=(0, -0.02))
    particles(im, u, 50, GOLD, 21, 50)
    stamp(im, "BALLON D'OR", u - c.w("won") + 0.1, 1420, 300, size=84, bg=GOLD, fg=INK, rot=-4, name="dbdo") if u > c.w("won") - 0.1 else None
    KT.photo_tag(im, "DEMBÉLÉ · THAT SEASON", col=GOLD)
    return im
def s_presscb(u, c):
    """A striker who presses like a winger: he hunts the centre-back, the pass goes astray, one on one (ILLUSTRATION)."""
    cb0 = (-10.5, -2.0); R = man_at(-17.0 + min(u, 1.6) * 4.0, -0.4 - 0.6 * min(1, u / 1.6), yaw_of(1, -0.3), u, 1.0 if u < 1.6 else 0.6)
    CB = man_at(cb0[0], cb0[1], 0 if u < 1.0 else 140, u, 0.1); CB2 = man_at(-11.5, 4.0, 180, u, 0.2)
    tp = 1.2
    if u < tp: b = np.array([cb0[0] - 0.6, 0.11, cb0[1] + 0.1])
    else:
        k = min(1, (u - tp) / 0.6); a = np.array([cb0[0] - 0.6, 0.11, cb0[1] + 0.1]); e = np.array([-15.5, 0.11, 1.0])
        b = a + (e - a) * eout(k)
    cam = cam16([-24.0, 3.6, 7.0], [-12.0, 0.5, 0.5], foc=1150, cy=520)
    im = scene3d(cam, [(CB2, KITS["cb"], "cb2"), (CB, KITS["cb"], "cb"), (R, KITS["raph"], "raph9")], [(b, None)])
    stamp(im, "FIRST TO PRESS", u - c.w("first") + 0.1, 600, 280, size=64, bg=YEL, fg=INK, rot=-3, name="firstp") if u > c.w("first") - 0.1 else None
    if u > c.w("striker") - 0.1: tifo(im, "A STRIKER WHO PRESSES LIKE A WINGER", 1100, 830, size=36, bg=WHITE, edge=GREEN, s=pop(u - c.w("striker") + 0.1), name="presslike") if False else None
    tag3(im, cam, R, "Raphinha", name="traph"); tag3(im, cam, CB, "Centre-back", name="tcb"); illus16(im); return im
def s_deportivo(u, c):
    im = KT.photo("dep_score", u, c.D, focus=(0.5, 0.4), z=(1.03, 1.13), pan=(0.03, 0))
    KT.photo_tag(im, "AT DEPORTIVO", col=GARNET); stamp(im, "HAT-TRICK", u - 0.4, 1520, 320, size=84, bg=RED, rot=-4, name="dht")
    return im
def s_celta(u, c):
    im = KT.photo("cel_101", u, c.D, focus=(0.45, 0.4), z=(1.12, 1.03), pan=(0.03, 0))
    KT.photo_tag(im, "v CELTA · OFF THE BENCH", col=GARNET); stamp(im, "2 GOALS", u - 0.4, 1520, 320, size=84, bg=GREEN, rot=4, name="2g")
    return im
CAT = ["bay_si", "bay_yahoo", "cel_excel", "dep_score", "cel_101", "sign_fcb", "dep_bd", "bay_cbs", "dep_qt", "sign_fe"]
_CATC = {}
def cat_card(i):
    if i in _CATC: return _CATC[i]
    if i % 3 == 2:
        Lr = Image.new("RGBA", (300, 190), (0, 0, 0, 0)); d = ImageDraw.Draw(Lr); d.rounded_rectangle([0, 0, 300, 190], radius=14, fill=GARNET if i % 2 else BLAUGRANA)
        Lr.alpha_composite(real_ball(28), (40, 52)); d.text((150, 62), "GOAL", font=PX(48), fill=WHITE)
    else:
        nm = CAT[(i * 7) % len(CAT)]; P, _ = KT._photo(nm); s = max(300 / P.width, 190 / P.height); cw, ch = 300 / s, 190 / s
        im = P.resize((300, 190), Image.BILINEAR, box=(max(0, (P.width - cw) / 2), max(0, (P.height - ch) * 0.35), min(P.width, (P.width + cw) / 2), min(P.height, max(0, (P.height - ch) * 0.35) + ch)))
        Lr = Image.new("RGBA", (300, 190), (0, 0, 0, 0)); m = Image.new("L", (300, 190), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, 300, 190], radius=14, fill=255)
        Lr.paste(im, (0, 0), m)
    _CATC[i] = Lr; return Lr
def s_catalogue(u, c):
    """The goal catalogue: a wall of his goals scrolls past, faster then slowing, the counter runs to 100 on 'hundredth'."""
    im = night_bg((6, 8, 14), (30, 20, 40), 41); t100 = c.w("hundredth") - 0.05
    k = min(1, max(0, u) / max(0.3, t100)); off = 2600 * (1 - (1 - k) ** 2.2)
    cols = 7; rows = 12
    for j in range(rows):
        for i in range(cols):
            x = 60 + i * 320 + (j % 2) * 140 - 140; y = 1080 - j * 210 + off - 400 + 0
            y = y % (rows * 210) - 300
            if -200 < y < H: comp(im, cat_card(i + j * cols), x, y)
    im.alpha_composite(Image.new("RGBA", (W, H), (6, 8, 14, 110)))
    n = int(round(100 * (1 - (1 - k) ** 1.6))) if u < t100 else 100
    big_text(im, str(n), W / 2, 450, 300 if n < 100 else int(300 + 60 * max(0, 1 - (u - t100) / 0.25)), fg=GOLD if n == 100 else WHITE, name="cat100")
    tifo(im, "GOALS FOR BARCELONA", W / 2, 700, size=52, bg=WHITE, edge=GARNET, name="gfb")
    if u > t100: particles(im, u, 80, GOLD, 3, 80)
    return shake_after(im, u, t100, 16)
def s_bars(u, c):
    im = night_bg((8, 12, 22), (30, 22, 50), 42); d = ImageDraw.Draw(im)
    tifo(im, "GAMES TO 100 GOALS", W / 2, 205, size=46, name="g100")
    tr_ = c.w("hundred", 1) - 0.2 if False else 0.1; tm = c.w("messi") - 0.1
    for i, (nm, cn, n, t, col) in enumerate((("RAPHINHA", "raph_head", 196, tr_, GARNET), ("MESSI", "messi", 188, tm, BLAUGRANA))):
        y = 340 + i * 250
        if u < t: continue
        k = eout(min(1, (u - t) / 0.7)); X0 = 520; maxw = 1100; bw = maxw * n / 200 * k
        hd = cut(cn, 190, line=True) if cn != "messi" else KT.sized(KT._load_cut("messi").crop((0, 0, KT._load_cut("messi").width, int(KT._load_cut("messi").height * 0.42))), 190)
        comp(im, hd, int(X0 - hd.width - 40), int(y - 40))
        d.rounded_rectangle([X0, y + 20, X0 + maxw, y + 130], radius=20, fill=(40, 46, 58)); d.rounded_rectangle([X0, y + 20, X0 + max(40, bw), y + 130], radius=20, fill=col)
        d.text((X0 + 30, y + 34), nm, font=PX(56), fill=WHITE); tt = count_text(0, n, k)
        d.text((X0 + maxw + 30, y + 26), tt, font=PX(80), fill=WHITE, stroke_width=5, stroke_fill=DARK)
        reg(f"label:bar{i}", (X0 - 260, y - 40, X0 + maxw + 220, y + 150))
    KT.credit(im, "x", y=1040) if False else None
    return im

# ================================================================== THE TEST
def s_hot(u, c):
    im = night_bg((16, 8, 8), (70, 24, 6), 51); d = ImageDraw.Draw(im)
    th = c.w("hot") - 0.1; ts = c.w("over") - 0.1; tc = c.w("chances") - 0.15
    if u < ts:
        fl = 1 + 0.06 * math.sin(u * 18); big_text(im, "HOT STREAK?", W / 2, 470, int(170 * fl * pop(u - th)), fg=(255, 150, 40), name="hot") if u > th else None
        particles(im, u, 70, (255, 120, 30), 5, 120)
    else:
        P = board(im, (140, 230, 900, 760), dim=0.9); shots = [(88, 30), (94, 22), (85, 40), (97, 37), (91, 46), (99, 28)]
        for i, (x, y) in enumerate(shots):
            t = ts + i * 0.12
            if u < t: break
            a = P(x, y); e = P(105, 34 + (i % 3 - 1) * 2); k = eout(min(1, (u - t) / 0.2)); dd = ImageDraw.Draw(im)
            dd.line([a, (a[0] + (e[0] - a[0]) * k, a[1] + (e[1] - a[1]) * k)], fill=YEL, width=6); dot(im, a, GARNET, 14)
        tifo(im, "3+ SHOTS A GAME", 520, 170, size=46, bg=YEL, fg=INK, edge=None, s=pop(u - ts), name="3shots")
        if u > tc:
            k = eout(min(1, (u - tc) / 0.6)); X0, Yb = 1150, 760
            for i, (lab, hh, col) in enumerate((("GOALS", 470, GREEN), ("EXPECTED", 330, (150, 156, 170)))):
                x = X0 + i * 300; d = ImageDraw.Draw(im); d.rectangle([x, Yb - hh * k, x + 200, Yb], fill=col)
                f = PX(34); tw = d.textlength(lab, font=f); d.text((x + 100 - tw / 2, Yb + 12), lab, font=f, fill=WHITE)
            reg("label:xg", (X0 - 10, Yb - 480, X0 + 520, Yb + 60))
            if k > 0.9: label(im, "MORE THAN HIS CHANCES SAY", 1400, 230, size=34, bg=WHITE, fg=INK, name="xgsay")
    return im
RACE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "race_laliga.json")))
_BADGE = {}
def badge(code, h=56):
    fn = {"BAR": "fcbarcelona.png", "RMA": "realmadrid.png"}.get(code)
    if not fn: return None
    if (code, h) not in _BADGE: _BADGE[(code, h)] = KT.sized(Image.open(KT.PH + fn).convert("RGBA"), h)
    return _BADGE[(code, h)]
def league_race(im, u, t_end):
    """La Liga top scorers, 2026/27: rows re-order gameweek by gameweek (dates), Mbappé chasing Raphinha. Counted from ESPN."""
    snaps = RACE["snapshots"]; ns = len(snaps); who = list(snaps[0]["goals"]); clubs = RACE["clubs"]
    t0 = 0.15; step = max(0.25, (t_end - t0) / ns); f = min(ns - 1.0, max(0.0, (u - t0) / step)); i0 = int(f); fr = sstep(0.0, 0.6, f - i0) if i0 + 1 < ns else 0
    def ranks(i): g = snaps[i]["goals"]; o = sorted(who, key=lambda w: (-g[w], w != "Kylian Mbappé", w != "Raphinha")); return {w: o.index(w) for w in who}, g
    r0, g0 = ranks(i0); r1, g1 = ranks(min(ns - 1, i0 + 1))
    X0, X1, Y0, RH = 140, 1240, 270, 118; d = ImageDraw.Draw(im)
    tifo(im, "LA LIGA TOP SCORERS · 2026/27", (X0 + X1) / 2, 180, size=40, name="lg")
    dt = snaps[i0 + (1 if fr > 0.5 and i0 + 1 < ns else 0)]["date"]; label(im, dt, X1 - 70, 180, size=30, bg=YEL, fg=INK, name="racedate")
    top = max(max(g1.values()), 1)
    for w in sorted(who, key=lambda w: -(r0[w] * (1 - fr) + r1[w] * fr)):
        rk = r0[w] * (1 - fr) + r1[w] * fr; y = Y0 + rk * RH; gv = g0[w] + (g1[w] - g0[w]) * fr
        me = w == "Raphinha"; mb = w == "Kylian Mbappé"; col = GARNET if me else KT.NAVY if mb else (150, 140, 120)
        d.rectangle([X0 + 10, y + 10, X1 + 10, y + RH - 4], fill=(14, 17, 22)); d.rectangle([X0, y, X1, y + RH - 14], fill=KT.CREAM, outline=(14, 17, 22), width=4)
        if me: d.rectangle([X0, y, X0 + 12, y + RH - 14], fill=GREEN)
        bw = 470 * gv / top; d.rounded_rectangle([X0 + 520, y + 24, X0 + 520 + max(12, bw), y + RH - 38], radius=12, fill=col)
        bg_ = badge(clubs[w], 64)
        if bg_: comp(im, bg_, X0 + 18, int(y + (RH - 14 - bg_.height) / 2))
        d = ImageDraw.Draw(im); d.text((X0 + 100, y + 22), w.split()[-1].upper() if w != "Raphinha" else "RAPHINHA", font=PX(46), fill=INK)
        d.text((X0 + 520 + max(12, bw) + 18, y + 14), str(int(round(gv))), font=PX(58), fill=INK)
    reg("label:race", (X0, Y0, X1, Y0 + 5 * RH))
    d.text((X0, Y0 + 5 * RH + 4), "Goals counted from ESPN match data", font=PX(20), fill=(170, 178, 190))
def s_race(u, c):
    im = night_bg((8, 12, 22), (16, 30, 60), 52); d = ImageDraw.Draw(im)
    tm = c.w("kylian") - 0.1; tcl = c.w("champions") - 0.1
    put_cut(im, "mbappe", 640, 1580, 440 - 40 * eout(min(1, u / 0.5)), u, drift=(-4, 0), fadebot=0.25)
    if u < tcl: league_race(im, u, tcl - 0.15)
    else:
        put_cut(im, "raph", 560, 360, 260, u, drift=(4, 0), fadebot=0.25)
        v = u - tcl; tifo(im, "CHAMPIONS LEAGUE", 900, 215, size=44, bg=BLAUGRANA, fg=WHITE, edge=GOLD, s=pop(v), name="cl")
        panel(im, (560, 280, 1240, 600)); d = ImageDraw.Draw(im)
        for i, (nm, n, col) in enumerate((("MBAPPÉ", 6, WHITE), ("RAPHINHA", 4, GARNET))):
            y = 330 + i * 130; k = eout(min(1, max(0, v - 0.6 - i * 0.2) / 0.5))
            d.text((650, y), nm, font=PX(40), fill=WHITE); d.rounded_rectangle([900, y, 900 + 300 * n / 6 * k + 10, y + 60], radius=12, fill=col if col != WHITE else (230, 232, 236))
            d.text((1220, y - 6), str(n) if k > 0.3 else "", font=PX(60), fill=WHITE, stroke_width=4, stroke_fill=DARK)
        reg("label:clrace", (560, 280, 1240, 600))
        if v > 0.3: stamp(im, "MBAPPÉ LEADS", v - 0.3, 960, 680, size=50, bg=(200, 200, 210), fg=INK, rot=2, name="mleads") if False else None
    return im
def s_bignights(u, c):
    im = KT.photo("bay_cbs", u, c.D + 1, focus=(0.5, 0.3), z=(1.25, 1.4), pan=(0, 0), par=False, cred=True)
    im = KT.tint(im, 0.7, 0.55); light_rays(im, u, cx=W / 2, cy=-100, a=90, col=(230, 240, 255))
    for x in (200, 1720):
        Lr = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(Lr).ellipse([x - 120, 40, x + 120, 200], fill=(255, 255, 255, 200)); im.alpha_composite(Lr.filter(ImageFilter.GaussianBlur(40)))
    stamp(im, "THE BIG NIGHTS", u - c.w("big") + 0.1, W / 2, 470, size=110, bg=DARK, fg=WHITE, rot=-2, name="bignights") if u > c.w("big") - 0.1 else None
    return im

# ================================================================== THE HABIT
def s_unlock(u, c):
    im = night_bg((10, 12, 22), (60, 44, 10), 61); light_rays(im, u, a=60)
    tn = c.w("never") - 0.1; to = c.w("starts") - 0.25
    op = eout(min(1, max(0, u - to) / 0.45))
    habit_card(im, u, 520 if u > to else W / 2, 480, s=0.95 if u > to else 1.0, open_=op, rattle=3.0 if 0 < u - (to - 0.4) < 0.4 else 0, glow=0.5 + 0.5 * op)
    if tn - 0.2 < u < to:
        r = tifo(im, "THE FINISHING", W / 2, 840 - 40, size=48, bg=WHITE, edge=RED, s=pop(u - tn), name="finishing")
        d = ImageDraw.Draw(im); strike(d, (W / 2 - 220, 780, W / 2 + 220, 840), (u - tn - 0.3) / 0.3, RED, 12)
    if u > to + 0.2:
        v = u - to - 0.2
        for i, t in enumerate(("HE STARTS THE MOVE", "HIMSELF")):
            tifo(im, t, 1300, 380 + i * 130, size=70 if i == 0 else 90, bg=GOLD if i else WHITE, fg=INK, edge=GARNET, s=pop(v - i * 0.15), name=f"habit{i}")
        if u > c.w("wherever") - 0.1: tifo(im, "WHEREVER HE'S STANDING", 1300, 680, size=44, bg=DARK, fg=WHITE, edge=GREEN, s=pop(u - c.w("wherever") + 0.1), name="wherever")
        particles(im, u, 60, GOLD, 9, 70)
    return im
def s_replay(u, c):
    """The press, replayed fast from the wing to the box: wing = GOOD, as a nine = TOP SCORER IN EUROPE."""
    tn = c.w("as") - 0.1
    if u < tn:
        v = u * 1.4; R = man_at(-30 + 6 * v, -14 + 2 * v, yaw_of(3, 1), v, 1.0); D_ = man_at(-24 + 5.5 * v, -12 + 1.5 * v, 160, v, 0.5)
        cam = cam16([R["pelvis"][0] - 7, 3.0, R["pelvis"][2] + 7.0], [R["pelvis"][0] + 2, 0.6, R["pelvis"][2]], foc=1100, cy=520)
        im = scene3d(cam, [(D_, KITS["opp"], "def"), (R, KITS["raph"], "raph")], [(np.array([R["pelvis"][0] + 0.7, 0.11, R["pelvis"][2]]), None)])
        im = KT.hblur(im, 40); stamp(im, "ON THE WING: GOOD", u - c.w("good") + 0.1, 640, 290, size=60, bg=WHITE, fg=INK, rot=-3, name="good") if u > c.w("good") - 0.1 else None
    else:
        v = u - tn; at = min(TC + 0.9, 0.5 + v * 1.1); R = striker("raph9", at, -21.0, -0.5); tgt = (0.3, 0.6, 2.2)
        b = ball_at("raph9", at, -21.0, -0.5, tgt, 1.0); tr = [ball_at("raph9", at - i * 0.025, -21.0, -0.5, tgt, 1.0) for i in range(10, -1, -1)] if TC < at < TC + 0.75 else None
        Kp = keeper_at(at, tgt[2], TC + 0.3); cam = cam16([-24.0, 2.8, 8.0], [-8.0, 0.6, 0.6], foc=1150, cy=520)
        im = scene3d(cam, [(Kp, KITS["keeper"], "keeper"), (R, KITS["raph"], "raph9")], [(b, tr)])
        if v > 0.3: stamp(im, "TOP SCORER IN EUROPE", v - 0.3, 1200, 290, size=66, bg=GREEN, rot=-3, name="tse")
        if v > 0.3: particles(im, v, 60, GOLD, 2, 90)
    illus16(im); return im
def s_end(u, c):
    """The last line, then the loop: back to exactly frame 0 (the face-off before the bubble)."""
    t_end = c.le() + 0.35; q = sstep(0, 1, (u - t_end) / max(0.3, c.D - t_end - 0.15))
    if B.HOLD > 0: return end_hold(u, c, t_end)
    if q >= 1: return s_open(-0.25 + 0 * u, c0())
    im = faceoff(-0.25 + (1 - q) * 0.0)
    if q < 1:
        a = 1 - q
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        if u > c.w("sold") - 0.15: stamp(lay, "SOLD?", u - c.w("sold") + 0.15, 960, 250, size=120, bg=RED, rot=-6, name="sold2")
        if u > c.w("tell") - 0.1:
            k = pop(u - c.w("tell") + 0.1); Lr = Image.new("RGBA", (760, 170), (0, 0, 0, 0)); dl = ImageDraw.Draw(Lr)
            dl.rounded_rectangle([0, 0, 760, 150], radius=30, fill=WHITE); dl.polygon([(90, 140), (150, 140), (70, 170)], fill=WHITE)
            dl.ellipse([24, 30, 114, 120], fill=GREEN); dl.text((44, 40), "?", font=PX(60), fill=WHITE) if False else dl.text((54, 32), "K", font=PX(60), fill=WHITE)
            dl.text((140, 22), "Would you have", font=PX(40), fill=INK); dl.text((140, 74), "sold him?  Comment below", font=PX(40), fill=GREEN)
            paste_at(lay, Lr, k, 720, 720, "label:comment")
        im.alpha_composite(fade(lay, a))
    return im
def end_hold(u, c, t_end):
    """v2: no loop. The face-off holds ~8 s for YouTube's end cards: a slow push-in, SOLD? stays, the people slide left so
    the right half (x 1150-1820, y 300-800) is clear for the cards."""
    v = max(0.0, u - t_end); sl = sstep(0, 1.2, v); ue = -0.25 + v; z = 1.0 + 0.012 * ue + 0.02 * sstep(0, 8, v)   # until t_end: exactly the v1 frame
    im = sh_bg(ue, 0.5)
    put_cut(im, "raph", 860, 560 - 250 * sl, 170, ue, drift=(5, 0), s=z)
    put_cut(im, "flick", 700 - 80 * sl, 1390 - 520 * sl, 330 + 60 * sl, ue, drift=(-6, 0), s=z)
    if u > c.w("sold") - 0.15: stamp(im, "SOLD?", u - c.w("sold") + 0.15, 960 - 300 * sl, 250, size=120, bg=RED, rot=-6, name="sold2")
    if u > c.w("tell") - 0.1:
        k = pop(u - c.w("tell") + 0.1); Lr = Image.new("RGBA", (760, 170), (0, 0, 0, 0)); dl = ImageDraw.Draw(Lr)
        dl.rounded_rectangle([0, 0, 760, 150], radius=30, fill=WHITE); dl.polygon([(90, 140), (150, 140), (70, 170)], fill=WHITE)
        dl.ellipse([24, 30, 114, 120], fill=GREEN); dl.text((54, 32), "K", font=PX(60), fill=WHITE)
        dl.text((140, 22), "Would you have", font=PX(40), fill=INK); dl.text((140, 74), "sold him?  Comment below", font=PX(40), fill=GREEN)
        paste_at(im, Lr, k, 720 - 180 * sl, 720 + 100 * sl, "label:comment")
    return im
_C0 = None
def c0():
    s = dict(start=B.S("L01") - 0.25 - 0.0, key="L01"); return Ctx(dict(start=0.0, key="L01"), 0.0, 1.0)

# ================================================================== THE LIST: (line, start word or time, scene, transition in)
def build_list():
    _HITS.clear(); _FAST.clear()
    out = []
    def add(key, fn, tr=None, at=None, name=None, nth=0, pre=0.1, **kw):
        if at is None: t = B.S(key) - pre
        elif isinstance(at, str): t = B.wt(key, at, nth) - pre
        else: t = at
        out.append(dict(start=round(max(0.0, t), 3), fn=fn, tr=tr, key=key, name=name or fn.__name__[2:] + "·" + key, **kw))
    S, E = B.S, B.E
    add("L01", s_open, at=0.0, nobar=True)
    add("L02", s_yes, None, nobar=True); add("L03", s_top, "whip"); add("L04", s_flash, "glitch", nobar=True); add("L05", s_changed, "zoomblur")
    add("L05", s_title, "leak", at=B.TITLE_AT, name="title", nobar=True, nocap=True)
    add("L06", s_leeds, "page", at=E("L05") + B.TITLE_LEN + 0.45)
    add("L07", s_brentford_date, "glitch"); add("L07", s_penalty, "cut", at="raphinha"); add("L07", s_leedswin, "cut", at="leeds", nth=1)
    add("L08", s_knee3d, "page")
    add("L09", s_remember, "cut", pre=0.25)
    add("L10", s_signing, "tear", at=E("L09") + 0.2)
    add("L11", s_tens, "ballcam", nobar=True); add("L12", s_fine, "tiles"); add("L13", s_manager, "zoomblur"); add("L13", s_34, "cut", at="and", nobar=True)
    add("L14", s_cd3, "leak", at=E("L13") + 0.25)
    add("L15", s_r1how, "whip"); add("L16", s_r1why, "cut"); add("L17", s_r1c, "cut")
    add("L18", s_box, "glitch"); add("L18", s_noball, "cut", at="watch")
    add("L19", s_cd2, "brush", at=E("L18") + 0.15); add("L19", s_callback, "cut", at="remember")
    add("L20", s_bayernnight, "ballcam"); add("L20", s_press, "cut", at="raphinha")
    add("L21", s_threegoals, "cut"); add("L21", s_hattrick, "cut", at="hat", pre=0.25, nobar=True)
    add("L22", s_quote200, "brush"); add("L23", s_high, "whip")
    add("L24", s_stats, "cut"); add("L24", s_ceremony, "iris", at="he", pre=0.2)
    add("L25", s_injury, "zoomblur"); add("L25", s_question, "cut", at="which", nobar=True)
    add("L26", s_cd1, "crest", at=E("L25") + 0.15); add("L26", s_nine, "cut", at="this")
    add("L27", s_striker_quote, "leak", nobar=True); add("L28", s_split, "brush")
    add("L29", s_blueprint, "ballcam"); add("L29", s_dembele_bdo, "cut", at="that", nobar=True)
    add("L30", s_presscb, "cut")
    add("L31", s_deportivo, "page"); add("L31", s_celta, "cut", at="two"); add("L31", s_catalogue, "tiles", at="and")
    add("L31", s_bars, "cut", at="in", pre=0.15)
    add("L32", s_hot, "tiles", at=E("L31") + 0.95); add("L33", s_race, "cut"); add("L34", s_bignights, "iris", nobar=True)
    add("L35", s_unlock, "crest", at=E("L34") + 0.2); add("L36", s_replay, "cut"); add("L37", s_end, "shutter", pre=0.2)
    out.sort(key=lambda s: s["start"])
    B.T_UNLOCK = B.wt("L35", "starts") + 0.2
    for i in range(4): hit(B.TITLE_AT + 0.75 + 0.16 * i, "letter")      # v4 title build
    hit(B.TITLE_AT + 0.12, "swish"); hit(B.TITLE_AT + 0.36, "swish")
    # sound cues that are not transitions: stamps / counts / slams (times from the same words)
    for k, w, kind in (("L02", "yes", "stamp"), ("L02", "doubts", "stamp"), ("L03", "top", "rise"), ("L04", "ten", "stamp"), ("L04", "sell", "stamp"),
                       ("L05", "one", "lock"), ("L05", "isn't", "stamp"), ("L07", "scores", "stamp"), ("L08", "knees", "stamp"),
                       ("L09", "keep", "pin"), ("L10", "fifty", "stamp"), ("L13", "thirty", "pour"), ("L14", "number", "slam"),
                       ("L17", "can't", "stamp"), ("L18", "scoring", "stamp"), ("L20", "panic", "stamp"), ("L20", "gone", "whoosh"),
                       ("L21", "hat", "stamp"), ("L21", "four", "stamp"), ("L24", "thirty", "count"), ("L24", "fifth", "reveal"),
                       ("L25", "injuries", "stamp"), ("L29", "won", "reveal"), ("L30", "first", "stamp"), ("L31", "hundredth", "slam"),
                       ("L33", "kylian", "reveal"), ("L34", "big", "slam"), ("L35", "starts", "unlock"), ("L37", "sold", "stamp")):
        hit(B.wt(k, w), kind)
    if "L00" in B.L:
        for w, kind in (("ten", "stamp"), ("top", "rise"), ("explained", "lock")): hit(B.wt("L00", w), kind)
    hit(B.S("L19") - 0.4, "slam"); hit(B.S("L26") - 0.4, "slam")
    for k, w in (("L21", "scores"), ("L21", "then"), ("L21", "then")): pass
    for n in range(3): hit(B.wt("L21", ["scores", "then", "then"][n], [0, 0, 1][n]), "goal")
    hit(B.wt("L17", "either") + 0.55, "goal"); hit(B.wt("L36", "as") + 0.6, "goal")
    _FAST.extend([(B.wt("L21", "he") - 0.3, B.wt("L21", "hat")), (B.S("L36") - 0.1, B.E("L36"))])
    return out
