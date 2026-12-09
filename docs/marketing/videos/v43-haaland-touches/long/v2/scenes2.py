"""v43 long v2 (script v3): every scene. A scene is f(c) -> RGBA 1920x1080 (before the bar, the lockbox, captions).
c.u = seconds since the scene started, c.dur = its length, c.w("word") = scene time of that word in this line,
c.r("L14", "Doku") = scene time of a word in ANY line. SCENES at the bottom says which scene starts on which line.

Players are Tifo-style paper figures (art.py / art/tifo.js): no photo cut-outs anywhere (Harry, 9 Dec).
Pitch drawings use the short's top-down look. 3D shots have a crowd behind the pitch (Harry: "a crowd instead of open sky").
Real data (FotMob, public match page, read 9 Dec 2026): 24 touches, 3 in the box, shots at 22' and 73' (goal),
Doku 52' and Cherki 88' shot spots. Pass lines and player positions around them are illustrations, tagged ILLUSTRATION."""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.append(os.path.join(HERE, ".."))
from kit import *                                                         # noqa: F401,F403  (v1 kit, read-only)
import kit as K
import scenes as SC1                                                      # v1 icons (padlock, stopwatch, boot), read-only
import men3d
from fig3d_snap import pitch as pitch3d, goal as goal3d
import art as A
def illus(im, y=150): K.illus(im, y=y)
def snapshot(im, fn, what, u, *a, **k):
    K.SLOTS[fn] = what
    if u > 0: K.snapshot(im, fn, what, u, *a, **k)

NAVY = (14, 20, 34); NAVY2 = (24, 32, 52)
_C = {}
def cached(key, fn):
    if key not in _C: _C[key] = fn()
    return _C[key]
def zoomed(im, s, cx=W / 2, cy=H / 2): return SC1.zoomed(im, s, cx, cy)
def blank(size=(W, H), col=NAVY):
    def mk():
        Wd, Hd = size; yy, xx = np.mgrid[0:Hd, 0:Wd].astype(np.float32); v = 1 - 0.35 * (((xx - Wd / 2) / Wd) ** 2 + ((yy - Hd * 0.45) / Hd) ** 2)
        a = np.stack([np.full((Hd, Wd), c, np.float32) for c in col], 2) * v[..., None]
        return A.papered(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA"), seed=9, amt=0.8)
    return cached(("blank", size, col), mk).copy()
def fig(im, who, anim, t, cx, by, upx, flip=False, alpha=1.0, name=None, tint=None, shadow=True):
    return A.fig(im, who, anim, t, cx, by, upx, flip=flip, alpha=alpha, name=name, reg=reg if name else None, tint=tint, shadow=shadow)
def name_tag(im, t, cx, cy, u, size=40, bg=WHITE, fg=INK, name=None):
    """The clean name slide-in from the short: a Tifo label that slides 60 px in from the left and settles."""
    if u <= 0: return
    k = eout(min(1, u / 0.3)); L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    tifo(L, t, cx - 60 * (1 - k), cy, size=size, bg=bg, fg=fg, k=1.0, name=name)
    if k < 1: L.putalpha(L.getchannel("A").point(lambda v: int(v * k)))
    im.alpha_composite(L)
def src(im, t, y=1046):
    """A small source line, bottom right, under the captions' band."""
    f = PB(20); w_ = tw(t, f); x = SAFE[2] - w_ - 4
    ImageDraw.Draw(im).text((x, y - 26), t, font=f, fill=(214, 218, 226), stroke_width=3, stroke_fill=INK)

# ================================================================== the top-down pitch (the short's look, any size)
class TD:
    """Metres -> pixels. x: 0 = halfway, 52.5 = the goal line on the right. y: -34..34 (down the screen = +)."""
    def __init__(s, x0, x1, px0, px1, cy): s.sc = (px1 - px0) / (x1 - x0); s.x0 = x0; s.px0 = px0; s.cy = cy
    def p(s, x, y): return (s.px0 + (x - s.x0) * s.sc, s.cy + y * s.sc)
    def r(s, m): return m * s.sc
def pitch2d(td, size=(W, H), cold=False):
    key = ("p2d", round(td.sc, 3), td.x0, td.px0, td.cy, size, cold)
    def mk():
        im = blank(size, (16, 26, 46) if cold else NAVY); d = ImageDraw.Draw(im)
        c1, c2 = ((40, 74, 116), (46, 84, 128)) if cold else ((44, 132, 62), (50, 144, 68))
        X0, Y0 = td.p(-52.5, -34); X1, Y1 = td.p(52.5, 34)
        for i in range(-12, 12):
            a, b = td.p(i * 5.25, 0)[0], td.p(i * 5.25 + 5.25, 0)[0]
            if min(X1, b) > max(X0, a): d.rectangle([max(X0, a), Y0, min(X1, b), Y1], fill=c2 if i % 2 else c1)
        lc = (236, 244, 236) if not cold else (200, 220, 240); lw = max(3, int(td.r(0.2)))
        def L(pts): d.line([td.p(*q) for q in pts], fill=lc, width=lw, joint="curve")
        L([(-52.5, -34), (52.5, -34), (52.5, 34), (-52.5, 34), (-52.5, -34)]); L([(0, -34), (0, 34)])
        c = td.p(0, 0); rr = td.r(9.15); d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], outline=lc, width=lw)
        for sg in (1, -1):
            gx = 52.5 * sg
            L([(gx, -20.16), (gx - 16.5 * sg, -20.16), (gx - 16.5 * sg, 20.16), (gx, 20.16)]); L([(gx, -9.16), (gx - 5.5 * sg, -9.16), (gx - 5.5 * sg, 9.16), (gx, 9.16)])
            sp = td.p(gx - 11 * sg, 0); d.ellipse([sp[0] - 5, sp[1] - 5, sp[0] + 5, sp[1] + 5], fill=lc)
            a = math.degrees(math.acos(5.5 / 9.15)); rr = td.r(9.15)
            if sg > 0: d.arc([sp[0] - rr, sp[1] - rr, sp[0] + rr, sp[1] + rr], 180 - a, 180 + a, fill=lc, width=lw)
            else: d.arc([sp[0] - rr, sp[1] - rr, sp[0] + rr, sp[1] + rr], -a, a, fill=lc, width=lw)
            g0, g1 = td.p(gx, -3.66), td.p(gx + 1.8 * sg, 3.66); d.rectangle([min(g0[0], g1[0]), g0[1], max(g0[0], g1[0]), g1[1]], outline=WHITE, width=lw + 2)
        return im
    return cached(key, mk).copy()
def fm(X, Y):
    """FotMob shot-map coordinates (105 x 68, attacking to x = 105) -> our metres (x: 52.5 = goal line)."""
    return (X - 52.5, Y - 34.0)
def pdot(im, td, x, y, col, lab=None, r=24, ring=0.0, alpha=255, name=None, lab_dy=None):
    im0 = im; im = Image.new("RGBA", im0.size, (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = td.p(x, y)
    d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=tuple(col) + (alpha,), outline=(14, 18, 26, alpha), width=5)
    if ring > 0:
        rr = r + 12 + 5 * math.sin(ring * 6); d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], outline=(255, 214, 40, int(255 * min(1, ring))), width=6)
    if lab:
        f = PX(30); w_ = tw(lab, f); ty = c[1] + r + 4 if lab_dy is None else c[1] + lab_dy
        d.text((c[0] - w_ / 2, ty), lab, font=f, fill=WHITE, stroke_width=5, stroke_fill=(14, 18, 26)); reg("label:" + (name or lab), (c[0] - w_ / 2, ty + 6, c[0] + w_ / 2, ty + 42))
    im0.alpha_composite(im); return c
def dashed(im, a, b, k=1.0, col=WHITE, w=8, dash=22, gap=14):
    if k <= 0.01: return
    d = ImageDraw.Draw(im); b = lerp2(a, b, min(1, k)); L = math.hypot(b[0] - a[0], b[1] - a[1]); s = 0.0
    while s < L:
        e = min(L, s + dash); p0, p1 = lerp2(a, b, s / max(L, 1e-6)), lerp2(a, b, e / max(L, 1e-6)); d.line([p0, p1], fill=(14, 18, 26), width=w + 6); d.line([p0, p1], fill=col, width=w); s += dash + gap
    return b

# ================================================================== the lockbox (the question goes in, stays in the corner, the key opens it)
def lockbox(im, cx, cy, s=1.0, lid=0.0, shake=0.0, glow_=0.0):
    """A flat Tifo chest. lid 0 = shut, 1 = wide open. Returns the box rectangle."""
    d = ImageDraw.Draw(im); w, h = 150 * s, 96 * s; dx = 8 * s * math.sin(shake * 70) if shake else 0.0; cx += dx
    if glow_ > 0: glow(im, cx, cy - h * 0.3, 260 * s, col=YEL, a=glow_)
    body = (176, 112, 46); body2 = (140, 86, 34); band = (60, 44, 30); metal = (230, 196, 90)
    d.rectangle([cx - w + 12 * s, cy + 12 * s, cx + w + 12 * s, cy + h + 12 * s], fill=(0, 0, 0, 120))
    d.rectangle([cx - w, cy, cx + w, cy + h], fill=body); d.rectangle([cx - w, cy, cx - w * 0.55, cy + h], fill=body2)
    for x in (-0.62, 0.62): d.rectangle([cx + x * w - 10 * s, cy, cx + x * w + 10 * s, cy + h], fill=band)
    # the lid: a slab hinged at the back (top edge), it lifts and tips back
    lh = 46 * s; up = lid * 120 * s; squash = 1 - 0.75 * lid
    top = cy - lh * squash - up * 0.15
    d.polygon([(cx - w, cy - up * 0.1), (cx + w, cy - up * 0.1), (cx + w * (1 - 0.06 * lid), top - up * 0.55), (cx - w * (1 - 0.06 * lid), top - up * 0.55)], fill=(196, 128, 54))
    for x in (-0.62, 0.62): d.polygon([(cx + x * w - 10 * s, cy - up * 0.1), (cx + x * w + 10 * s, cy - up * 0.1), (cx + x * w + 10 * s, top - up * 0.55), (cx + x * w - 10 * s, top - up * 0.55)], fill=band)
    if lid > 0.05: d.rectangle([cx - w + 10 * s, cy - 4 * s, cx + w - 10 * s, cy + 14 * s * lid], fill=(30, 18, 10))
    # the padlock on the front
    SC1.padlock(im, cx, cy + h * 0.42, s=0.9 * s, open_=min(1, lid * 3), col=metal)
    return (cx - w, min(top - up * 0.55, cy - lh), cx + w, cy + h)
QUESTION = ["HOW DOES HE SCORE", "ON 24 TOUCHES?"]
def question_card(im, cx, cy, s=1.0, alpha=1.0, name="q"):
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); f = PX(int(64 * s))
    for i, t in enumerate(QUESTION): tifo(L, t, cx, cy + (i - 0.5) * 92 * s, size=int(64 * s), bg=WHITE if i == 0 else YEL, fg=INK, k=1.0, rot=-1.5 + i * 1.0, name=name + str(i))
    if alpha < 1: L.putalpha(L.getchannel("A").point(lambda v: int(v * alpha)))
    im.alpha_composite(L)
CORNER = (205, 250, 0.62)              # where the lockbox sits from L08 to L30 (cx, cy, scale)
def key_icon(im, cx, cy, s=1.0, rot=0.0):
    L = Image.new("RGBA", (int(260 * s), int(110 * s)), (0, 0, 0, 0)); d = ImageDraw.Draw(L); g = (246, 202, 70); dk = (150, 110, 30)
    d.ellipse([4 * s, 10 * s, 94 * s, 100 * s], fill=g, outline=dk, width=int(6 * s)); d.ellipse([32 * s, 38 * s, 66 * s, 72 * s], fill=(0, 0, 0, 0), outline=dk, width=int(6 * s))
    d.rectangle([88 * s, 46 * s, 250 * s, 64 * s], fill=g, outline=dk, width=int(4 * s))
    for x in (200, 228): d.rectangle([x * s, 60 * s, (x + 16) * s, 92 * s], fill=g, outline=dk, width=int(4 * s))
    if rot: L = L.rotate(rot, expand=True, resample=Image.BICUBIC)
    im.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))

# ================================================================== the 3D pitch with a crowd behind it
def _seats():
    rng = np.random.default_rng(43); S = []
    pal = [(120, 52, 40), (190, 116, 60), (70, 40, 34), (232, 196, 154), (160, 70, 52), (216, 160, 92), (90, 58, 110), (46, 80, 138), (230, 230, 226), (108, 172, 228)]
    for side in ("far", "near", "end", "end2"):
        rows = 26
        for r in range(rows):
            dpt = 2.2 + r * 0.85; y = 1.2 + r * 0.62
            if side in ("far", "near"):
                zz = -(36.5 + dpt) if side == "far" else (36.5 + dpt)
                for x in np.arange(-95, 30, 0.75): S.append((x + rng.uniform(-0.15, 0.15), y, zz, pal[rng.integers(len(pal))], rng.random()))
            else:
                xx = 6.5 + dpt if side == "end" else -(110 + dpt)
                for z in np.arange(-36, 36, 0.75): S.append((xx, y, z + rng.uniform(-0.15, 0.15), pal[rng.integers(len(pal))], rng.random()))
    return S
SEATS = None
from fig3d_snap import clip_poly
def crowd3d(im, cam, cold=False):
    global SEATS
    if SEATS is None: SEATS = _seats()
    d = ImageDraw.Draw(im); Wd, Hd = im.size
    stand = (36, 24, 22) if not cold else (16, 26, 42)
    # stand bodies (dark), then the ad boards, then the people (far to near)
    for side in ("far", "near"):
        sg = -1 if side == "far" else 1
        poly = clip_poly(cam, [[-120, 0, sg * 36.0], [40, 0, sg * 36.0], [40, 18, sg * 60.0], [-120, 18, sg * 60.0]])
        if len(poly) > 2: d.polygon(poly, fill=stand)
        roof = clip_poly(cam, [[-120, 18, sg * 60.0], [40, 18, sg * 60.0], [40, 22, sg * 62.0], [-120, 22, sg * 62.0]])
        if len(roof) > 2: d.polygon(roof, fill=(14, 10, 10))
        brd = clip_poly(cam, [[-120, 0, sg * 35.0], [40, 0, sg * 35.0], [40, 1.0, sg * 35.0], [-120, 1.0, sg * 35.0]])
        if len(brd) > 2: d.polygon(brd, fill=(30, 20, 18) if not cold else (14, 22, 36))
        for i, x in enumerate(range(-120, 40, 8)):
            seg = clip_poly(cam, [[x + 0.4, 0.15, sg * 35.0], [x + 7.6, 0.15, sg * 35.0], [x + 7.6, 0.85, sg * 35.0], [x + 0.4, 0.85, sg * 35.0]])
            if len(seg) > 2: d.polygon(seg, fill=((214, 150, 70) if i % 2 else (90, 140, 210)) if not cold else (60, 90, 130))
    end = clip_poly(cam, [[6.5, 0, -40], [6.5, 0, 40], [30, 18, 40], [30, 18, -40]])
    if len(end) > 2: d.polygon(end, fill=stand)
    pts = []
    for (x, y, z, col, rr) in SEATS:
        p = cam.p([x, y, z])
        if p[2] < 1.0 or p[0] < -20 or p[0] > Wd + 20 or p[1] < -20 or p[1] > Hd + 20: continue
        pts.append((p[2], p[0], p[1], col, rr))
    pts.sort(key=lambda q: -q[0])
    for dist, x, y, col, rr in pts:
        s = cam.foc * 0.28 / max(1.0, dist)                                # half a person (~0.28 m) in pixels
        if cold: col = tuple(int(c * 0.45 + v) for c, v in zip(col, (20, 40, 70)))
        else: col = tuple(int(c * 0.85) for c in col)
        hd = (226, 182, 150) if rr < 0.55 else (138, 92, 62)
        if s < 1.2: d.point((x, y), fill=col); continue
        d.rectangle([x - s * 0.9, y, x + s * 0.9, y + s * 1.6], fill=col); d.ellipse([x - s * 0.55, y - s * 1.05, x + s * 0.55, y + s * 0.05], fill=tuple(int(v * (0.85 if not cold else 0.55)) for v in hd))
        if rr > 0.985: d.line([(x + s * 0.8, y), (x + s * 1.6, y - s * 2.2)], fill=col, width=max(1, int(s * 0.5)))   # an arm up
def scene3d2(cam, men, balls=(), cold=False, size=None, net=True):
    """The 3D pitch, a crowd behind it, the goal, our 3D men (v31 men3d), graded into the night."""
    Wd, Hd = size or (W, H)
    sky = ((26, 12, 10), (70, 32, 22)) if not cold else ((6, 12, 26), (22, 44, 80))
    im = Image.new("RGB", (Wd, Hd)); pitch3d(im, cam, gx=0.0, sky=sky)
    im = im.convert("RGBA"); crowd3d(im, cam, cold)
    # floodlight glow over the stand
    gl = Image.new("RGBA", (Wd, Hd), (0, 0, 0, 0)); dg = ImageDraw.Draw(gl)
    for fx in (0.15, 0.85): dg.ellipse([Wd * fx - 260, -260, Wd * fx + 260, 200], fill=(255, 200, 130, 60) if not cold else (150, 190, 255, 50))
    im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(60)))
    goal3d(im, cam, gx=0.0, net=net)
    if men: men3d.draw_men7(im, cam, men)
    for b in balls: men3d.draw_ball(im, cam, b)
    return grade(im, "cold" if cold else "warm", 0.4)

# ================================================================== INTRO
def s_hero(c):
    """L01: the Tifo Haaland in a warm stadium; the title words stamp in."""
    im = A.backdrop("stadium_warm"); fig(im, "haaland", "idle", c.T, 600, 1010, 100, name="haaland")
    im = zoomed(im, 1.0 + 0.05 * c.u / c.dur, 600, 600)
    name_tag(im, "ERLING HAALAND", 900, 250, 1.0,  # v4.3: on from frame 0 (thumbnail frame)
             size=44, bg=SKYB, name="name")
    for i, (t, word) in enumerate((("BARELY", "barely"), ("TOUCHES", "touches"), ("THE BALL", "ball"))):
        stamp(im, t, c.u - c.w(word) + 0.05, 1370, 410 + i * 165, size=96, bg=(WHITE, YEL, WHITE)[i], fg=INK, rot=(-4, 2, -2)[i], name="t" + str(i))
    return im
REAL_TOUCHES = 24          # FotMob, Barcelona 2-1 Man City, 8 Dec 2026 (also Goal)
def touchmap_card(im, cx, cy, pw, k=1.0, name="map"):
    """The REAL heat map slot. If .recordings/v43/long/stills/heatmap.jpg exists (a Sofascore/FotMob screenshot), it shows that.
    Otherwise a pitch with ONLY the real data we could read (his 2 shots from FotMob) and a clear REAL STILL banner."""
    ph = int(pw * 0.66); path = K.STILLS + "heatmap.jpg"
    if os.path.exists(path):
        P = Image.open(path).convert("RGB"); s = min(pw / P.width, ph / P.height); P = P.resize((int(P.width * s), int(P.height * s)), Image.LANCZOS).convert("RGBA")
        cred = K.still_credit("heatmap.jpg") if K.still_credit("heatmap.jpg") != "Photo: credit" else "Source: Sofascore"
    else:
        td = TD(-52.5, 52.5, 0, pw, ph / 2); P = pitch2d(td, size=(pw, ph)).convert("RGBA"); P.alpha_composite(Image.new("RGBA", P.size, (10, 14, 22, 110))); d = ImageDraw.Draw(P)
        for (X, Y, lab, col) in ((97.57, 35.75, "22'", WHITE), (102.16, 30.29, "73' GOAL", YEL)):
            c_ = td.p(*fm(X, Y)); d.ellipse([c_[0] - 16, c_[1] - 16, c_[0] + 16, c_[1] + 16], fill=col, outline=INK, width=5)
            f = PX(26); d.text((c_[0] - tw(lab, f) - 26, c_[1] - 16), lab, font=f, fill=col, stroke_width=4, stroke_fill=INK)
        f1, f2 = PX(40), PB(26); t1 = "REAL STILL: HEAT MAP GOES HERE"; t2 = "Sofascore / FotMob screenshot of Haaland, Barcelona 2-1 Man City"; t3 = "file: stills/heatmap.jpg  ·  dots = his 2 real shots (FotMob)"
        P.alpha_composite(Image.new("RGBA", (pw, 150), (0, 0, 0, 170)), (0, int(ph * 0.12)))
        d.text(((pw - tw(t1, f1)) / 2, ph * 0.12 + 14), t1, font=f1, fill=YEL); d.text(((pw - tw(t2, f2)) / 2, ph * 0.12 + 72), t2, font=f2, fill=WHITE)
        d.text(((pw - tw(t3, f2)) / 2, ph * 0.12 + 108), t3, font=f2, fill=(200, 206, 216))
        cred = "Shots: FotMob"
    bd = 14; C = Image.new("RGBA", (P.width + 2 * bd, P.height + 2 * bd), (250, 250, 246, 255)); C.alpha_composite(P, (bd, bd))
    f = PB(22); dC = ImageDraw.Draw(C); dC.text((C.width - bd - tw(cred, f) - 10, C.height - bd - 34), cred, font=f, fill=WHITE, stroke_width=3, stroke_fill=INK)
    if k < 1: C = C.resize((max(1, int(C.width * (0.85 + 0.15 * k))), max(1, int(C.height * (0.85 + 0.15 * k)))), Image.BILINEAR); C.putalpha(C.getchannel("A").point(lambda v: int(v * k)))
    sh = Image.new("RGBA", (C.width, C.height), (0, 0, 0, int(140 * k))).filter(ImageFilter.GaussianBlur(16))
    im.alpha_composite(sh, (int(cx - C.width / 2 + 14), int(cy - C.height / 2 + 18))); im.alpha_composite(C, (int(cx - C.width / 2), int(cy - C.height / 2)))
    if k >= 0.99: reg("label:" + name, (cx - C.width / 2, cy - C.height / 2, cx + C.width / 2, cy + C.height / 2))
def s_touchmap(c):
    """L02: the match pops up, the real map fills in, the counter runs to 24."""
    im = blank()
    tifo(im, "Barcelona 2-1 Man City  ·  UCL  ·  Tue 8 Dec", 960, 190, size=42, bg=WHITE, k=pop(c.u - 0.05), name="match")
    touchmap_card(im, 700, 590, 1000, k=eout((c.u - c.w("this") + 0.2) / 0.4), name="map")
    t0, t1 = c.w("every"), c.w("Twenty") + 0.2; n = int(REAL_TOUCHES * sstep(t0, t1, c.u)) if c.u > t0 else 0
    if c.u > t0 - 0.1:
        counter(im, "TOUCHES", n, 1550, 470, size=190, col=GREEN if n == 24 else WHITE, name="c24")
        if n == 24: stamp(im, "ALL GAME", c.u - t1, 1550, 720, size=46, bg=YEL, fg=INK, name="allgame")
    src(im, "Touches: FotMob (Goal also has 24)")
    return im
def s_per90(c):
    im = blank(); fig(im, "haaland", "idle", c.T, 1330, 1000, 88, name="haaland")
    k = sstep(c.w("twenty") - 0.2, c.w("ninety") + 0.2, c.u)
    if c.u > c.w("averages") - 0.2:
        f = PX(230); t = f"{24.2 * k:.1f}"; d = ImageDraw.Draw(im); d.text((560 - tw(t, f) / 2, 250), t, font=f, fill=WHITE, stroke_width=9, stroke_fill=INK)
        reg("label:242", (560 - tw("24.2", f) / 2, 290, 560 + tw("24.2", f) / 2, 480))
        tifo(im, "TOUCHES PER 90 MINUTES", 560, 560, size=40, bg=WHITE, k=pop(c.u - c.w("ninety")), name="p90")
        tifo(im, "3RD-LOWEST IN THE PL", 560, 650, size=44, bg=YEL, k=pop(c.u - c.w("lowest")), rot=-2, name="low")
    if c.u > c.w("goalkeepers") - 0.15:
        u = c.u - c.w("goalkeepers") + 0.15; fig(im, "keeper", "idle", c.T, 1700, 1000, 62 * min(1, eout(u / 0.25)) + 0.01, flip=True, name="keeper")
        stamp(im, "MORE", u - 0.3, 1700, 380, size=50, bg=GREEN, fg=INK, name="more")
        tifo(im, "CHECK BEFORE POSTING: keeper touches unsourced", 1470, 300, size=22, bg=RED, fg=WHITE, k=pop(u - 0.4), name="chk", shadow=False)
    src(im, "Opta via premierleague.com, PL 2025-26 to 15 Oct, min. 300 mins")
    return im
def s_passenger(c):
    k = sstep(c.w("When") - 0.3, c.dur, c.u)
    im = Image.blend(A.backdrop("stadium_warm"), A.backdrop("stadium_cold"), k * 0.8)
    a = 1 - 0.75 * sstep(c.w("missing") - 0.1, c.w("missing") + 0.6, c.u)
    fig(im, "haaland", "dejected" if c.u > c.w("When") else "idle", c.T, 760, 1010, 98, alpha=a, name="haaland" if a > 0.9 else None)
    stamp(im, "PASSENGER?", c.u - c.w("passenger"), 1380, 380, size=96, bg=WHITE, fg=INK, rot=-4, name="pass")
    if c.u > c.w("missing"): stamp(im, "GOES MISSING", c.u - c.w("missing"), 1380, 560, size=60, bg=RED, rot=3, name="missing")
    return zoomed(im, 1 + 0.04 * c.u / c.dur, 760, 600)
def _half(kind, T, u_in, who_anim, size=(960, H)):
    im = A.backdrop("stadium_cold" if kind == "cold" else "stadium_warm").crop((480, 0, 1440, H))
    fig(im, "haaland", who_anim, T, 360, 1010, 84, name="h_" + kind)
    return im
def s_split(c):
    """L05-L07: cold Madrid left, warm Camp Nou right, then the two buttons."""
    im = Image.new("RGBA", (W, H), NAVY + (255,)); BOX.clear()
    tL = c.u; L = _half("cold", c.T, tL, "dejected"); bl = dict(BOX); BOX.clear()
    im.paste(L, (0, 0)); [BOX.__setitem__(k + "L", v) for k, v in bl.items()]
    t6 = c.r("L06", "But"); kR = eout((c.u - t6 + 0.15) / 0.35) if c.u > t6 - 0.15 else 0.0
    if kR > 0:
        R = _half("warm", c.T, c.u - t6, "celebrate" if c.u > c.r("L06", "scored") - 0.1 else "idle"); br = dict(BOX); BOX.clear()
        im.paste(R, (int(960 + (1 - kR) * 960), 0)); [BOX.__setitem__(k + "R", (v[0] + 960, v[1], v[2] + 960, v[3])) for k, v in br.items()]
    else:
        d = ImageDraw.Draw(im); d.rectangle([960, 0, W, H], fill=(10, 12, 18))
    ImageDraw.Draw(im).rectangle([954, 0, 966, H], fill=WHITE)
    # left facts
    tifo(im, "Real Madrid 3-0 Man City · 11 Mar", 480, 200, size=30, bg=COLD, fg=WHITE, k=pop(c.u - 0.1), name="madtag")
    if c.u > c.w("ten") - 0.1: counter(im, "TOUCHES", 10, 250, 420, size=120, name="t10")
    if c.u > c.w("no") - 0.1: counter(im, "SHOTS", 0, 250, 660, size=120, col=(255, 130, 130), name="s0")
    snapshot(im, "madrid.jpg", "Haaland at the Bernabeu, 11 Mar 2026", c.u - c.w("Bernab") + 0.2, c.r("L06", "But") - c.w("Bernab") + 0.1,
             tag="Real Madrid 3-0 Man City · 11 Mar 2026", pos=(640, 470), rot=-3, pw=440)
    if kR >= 1:
        tifo(im, "Barcelona 2-1 Man City · 8 Dec", 1440, 200, size=30, bg=WARM, fg=INK, k=1, name="bartag")
        if c.u > c.r("L06", "barely") - 0.1: counter(im, "TOUCHES", 24, 1640, 400, size=110, name="t24")
        if c.u > c.r("L06", "scored") - 0.1: stamp(im, "1 GOAL", c.u - c.r("L06", "scored"), 1640, 590, size=54, bg=GREEN, fg=INK, name="g1")
        if c.u > c.r("L06", "two") - 0.1: stamp(im, "2 CHANCES MADE", c.u - c.r("L06", "two"), 1590, 700, size=40, bg=YEL, fg=INK, rot=2, name="ch2")
    t7 = c.r("L07", "great")
    if c.u > t7 - 0.2:
        for (t, x, bg, fg, w_) in (("BAD GAME", 480, (60, 120, 230), WHITE, "disaster"), ("GOOD GAME", 1440, RED, WHITE, "great")):
            u = c.u - c.r("L07", w_) + 0.1
            if u > 0:
                k = pop(u); f = PX(56); bw = tw(t, f) + 90; bh = 96
                L_ = Image.new("RGBA", (int(bw) + 20, bh + 20), (0, 0, 0, 0)); dl = ImageDraw.Draw(L_)
                dl.rounded_rectangle([10, 14, bw + 10, bh + 14], radius=48, fill=(0, 0, 0, 150)); dl.rounded_rectangle([0, 0, bw, bh], radius=48, fill=bg)
                dl.rounded_rectangle([14, 10, bw - 14, 34], radius=12, fill=tuple(min(255, v + 60) for v in bg)); dl.text((45, 12), t, font=f, fill=fg)
                L_ = L_.resize((max(1, int(L_.width * k)), max(1, int(L_.height * k))), Image.BILINEAR)
                im.alpha_composite(L_, (int(x - L_.width / 2), int(860 - L_.height / 2)))
                if k >= 0.99: reg("label:btn" + t, (x - bw / 2, 860 - bh / 2, x + bw / 2, 860 + bh / 2))
    if c.u > c.r("L07", "which") - 0.1:
        stamp(im, "?", c.u - c.r("L07", "which"), 960, 520, size=140, bg=YEL, fg=INK, rot=0, name="q")
    return im
def s_lockbox_in(c):
    """L08: NOT LUCK, NOT LAZINESS, three things; the question drops into the lockbox, it shuts and slides to the corner."""
    im = blank(); d = ImageDraw.Draw(im)
    for i, (t, w_) in enumerate((("LUCK", "luck"), ("LAZINESS", "laziness"))):
        u = c.u - c.w(w_) + 0.05
        if u > 0 and c.u < c.w("three") - 0.1:
            b = tifo(im, t, 620 + i * 680, 330, size=80, bg=WHITE, fg=INK, k=pop(u), rot=(-3, 2)[i], name="no" + t)
            if b and u > 0.25: d = ImageDraw.Draw(im); d.line([(b[0] - 10, b[3] + 6), (b[2] + 10, b[1] - 6)], fill=RED, width=16)
    t3 = c.w("three");
    if c.u > t3 - 0.1 and c.u < c.w("best") - 0.1:
        for i in range(3): stamp(im, str(i + 1), c.u - t3 - i * 0.12, 700 + i * 260, 330, size=110, bg=YEL, fg=INK, rot=(-4, 2, -2)[i], name="n%d" % i)
        tifo(im, "THINGS ALMOST NOBODY WATCHES", 960, 470, size=44, bg=WHITE, k=pop(c.u - c.w("nobody")), name="nobody")
    tq = c.w("best") - 0.1; drop = sstep(tq + 0.9, tq + 1.6, c.u); shut = c.line_end + 0.1; slide = sstep(shut + 0.25, shut + 0.85, c.u)
    if c.u > tq:
        bx, by, bs = lerp(960, CORNER[0], slide), lerp(680, CORNER[1], slide), lerp(1.5, CORNER[2], slide)
        lid = 1.0 - sstep(shut - 0.25, shut, c.u)
        if drop < 1: question_card(im, 960, lerp(330, 640, drop ** 2), s=lerp(1.0, 0.45, drop), alpha=1 - 0.6 * sstep(0.7, 1, drop), name="qin")
        lockbox(im, bx, by, s=bs * eout(min(1, (c.u - tq) / 0.3)), lid=lid, shake=(c.u if shut <= c.u < shut + 0.2 else 0))
        if c.u > shut and slide < 0.25: tifo(im, "LOCKED", bx + 330, by - 40, size=56, bg=RED, fg=WHITE, k=pop(c.u - shut) * (1 - slide), name="locked")
    return im
# ================================================================== PART 1: THE MAGNET
H9 = (35.5, 4.5)                                       # illustration of Tuesday's shape (attacking right)
D1A, D2A = (41.0, 1.0), (40.5, 8.5); D1B, D2B = (37.8, 3.2), (37.6, 6.4); GAP = (44.0, 4.6)
def _mag_td(): return TD(14, 56, 60, 1860, 560)
def _magnet_base(c, pull, cold=False, ring=1.0, ghosts=0.0):
    td = _mag_td(); im = pitch2d(td, cold=cold)
    for p in ((22, -14), (24, 20), (30, -6), (29, 14), (45, -13)): pdot(im, td, *p, SKYB if p != (45, -13) else SKYB, None, r=20, alpha=150)
    for p in ((44, -8), (46, 14), (34, -18), (48, -1)): pdot(im, td, *p, BARCA, None, r=20, alpha=150)
    if ghosts > 0:
        for a in (D1A, D2A): pdot(im, td, *a, (150, 150, 160), None, r=26, alpha=int(170 * ghosts))
    d1 = lerp2(D1A, D1B, pull); d2 = lerp2(D2A, D2B, pull)
    return td, im, d1, d2
def s_magnet(c):
    """L10-L12: watch the two defenders. They bend toward him before anyone passes. Then the gap."""
    t11 = c.r("L11", "But") ; t_mv = c.r("L11", "moved"); pull = sstep(t11, t_mv + 0.2, c.u)
    td, im, d1, d2 = _magnet_base(c, pull)
    ring = sstep(c.w("defenders") - 0.15, c.w("defenders") + 0.3, c.u)
    if pull > 0:
        for a, b in ((D1A, d1), (D2A, d2)): dashed(im, td.p(*a), td.p(*b), col=YEL, w=6, dash=14, gap=10)
    t12 = c.r("L12", "gap"); g = sstep(t12 - 0.3, t12 + 0.5, c.u)
    if g > 0:
        p_ = td.p(*GAP); glow(im, p_[0], p_[1], td.r(5.5) * (1 + 0.06 * math.sin(c.u * 7)), col=YEL, a=g)
    pdot(im, td, *d1, BARCA, None, r=26, ring=ring, name="d1"); pdot(im, td, *d2, BARCA, None, r=26, ring=ring, name="d2")
    pdot(im, td, *H9, SKYB, "HAALAND", r=30, name="h9")
    if ring > 0 and c.u < t11: tifo(im, "WATCH THESE TWO", td.p(41, -3)[0], td.p(41, -3)[1], size=36, bg=YEL, k=pop(c.u - c.w("Watch")), name="watch")
    if c.u > c.r("L11", "Nobody") - 0.1 and c.u < t11:
        tifo(im, "NO PASS YET", 520, 270, size=44, bg=WHITE, k=pop(c.u - c.r("L11", "Nobody")), name="nopass")
    if pull > 0.95 and c.u < t12 - 0.3: tifo(im, "ALREADY MOVED", td.p(32, -2)[0], td.p(32, -2)[1], size=40, bg=RED, fg=WHITE, k=pop(c.u - t_mv - 0.2), name="moved")
    if g > 0: tifo(im, "THE GAP", td.p(*GAP)[0], td.p(*GAP)[1] - 110, size=50, bg=YEL, k=pop(c.u - t12), rot=-3, name="gap")
    illus(im); return im
def _chance_half(c, who, X, Y, minute, t_on, fn, still_what, size=(960, H)):
    """One half of the split shot map. The shot spot is REAL (FotMob); Haaland's spot and the pass line are an illustration."""
    td = TD(14, 56, 30, 930, 560); im = pitch2d(td, size=size); sx, sy = fm(X, Y)
    hz = (sx - 9.0, sy + (6.0 if who == "Doku" else -7.0))
    k = sstep(t_on, t_on + 0.6, c.u)
    for p in ((42, -6), (44, 3), (47, 8)): pdot(im, td, *p, BARCA, None, r=20, alpha=170)
    e = dashed(im, td.p(*hz), td.p(sx, sy), k=k, col=YEL, w=7)
    if k >= 1: dashed(im, td.p(sx, sy), td.p(52.5, 0.5 if who == "Doku" else -0.8), k=sstep(t_on + 0.6, t_on + 0.9, c.u), col=WHITE, w=6, dash=30, gap=6)
    pdot(im, td, *hz, SKYB, "Haaland", r=26, name="hz" + who)
    if c.u > t_on - 0.1: pdot(im, td, sx, sy, SKYB, who, r=26, ring=1 if k >= 1 else 0, name="s" + who, lab_dy=-70)
    stamp(im, f"{who} {minute}'", c.u - t_on - 0.1, 330, 420 if who == "Doku" else 760, size=54, bg=GREEN, fg=INK, rot=-3, name="st" + who)
    if c.u - t_on - 0.5 > 0: snapshot(im, fn, still_what, c.u - t_on - 0.5, c.dur, tag=f"{minute}' · from Haaland's pass", pos=(735 if who == "Doku" else 640, 330), rot=-3, pw=330, name="snap" + who)
    return im
def s_chances(c):
    """L13: the short's split top-down. Doku 52' left, Cherki 88' right, each pass line drawn from Haaland."""
    im = Image.new("RGBA", (W, H)); BOX.clear()
    L = _chance_half(c, "Doku", 92.2, 38.0, 52, c.w("Doku") - 0.1, "doku52.jpg", "Doku's 52' shot from Haaland's pass, 8 Dec 2026"); b0 = dict(BOX); BOX.clear()
    R = _chance_half(c, "Cherki", 85.7, 34.5, 88, c.w("Cherki") - 0.1, "cherki88.jpg", "Cherki's 88' shot from Haaland's pass, 8 Dec 2026"); b1 = dict(BOX); BOX.clear()
    im.paste(L, (0, 0)); im.paste(R, (960, 0)); ImageDraw.Draw(im).rectangle([954, 0, 966, H], fill=WHITE)
    for k_, v in b0.items(): BOX[k_ + "L"] = v
    for k_, v in b1.items(): BOX[k_ + "R"] = (v[0] + 960, v[1], v[2] + 960, v[3])
    if c.u > c.w("both", 1) - 0.1: stamp(im, "BOTH FROM HIS PASSES", c.u - c.w("both", 1), 960, 600, size=50, bg=YEL, fg=INK, rot=-2, name="both")
    src(im, "Shot spots: FotMob · pass lines: illustration")
    return im
def s_where(c):
    """L14: the defenders' old spots go grey, WHERE THEY STOOD; the gap lights up."""
    td, im, d1, d2 = _magnet_base(c, 1.0, ghosts=sstep(0.3, 1.0, c.u))
    for a, b in ((D1A, d1), (D2A, d2)): dashed(im, td.p(*a), td.p(*b), col=(220, 220, 230), w=5, dash=12, gap=8, k=sstep(0.3, 1.0, c.u))
    g = sstep(c.w("space") - 0.3, c.w("space") + 0.5, c.u)
    p_ = td.p(*GAP); glow(im, p_[0], p_[1], td.r(6) * (1 + 0.06 * math.sin(c.u * 7)), col=YEL, a=0.35 + 0.65 * g)
    pdot(im, td, *d1, BARCA, None, r=26, ring=1, name="d1"); pdot(im, td, *d2, BARCA, None, r=26, ring=1, name="d2"); pdot(im, td, *H9, SKYB, "HAALAND", r=30, name="h9")
    tifo(im, "WHERE THEY STOOD", td.p(D1A[0] + 1, -4.5)[0], td.p(D1A[0] + 1, -4.5)[1], size=34, bg=(200, 200, 210), k=pop(c.u - 0.8), name="stood")
    stamp(im, "AN EXCUSE?", c.u - c.w("excuse"), 620, 300, size=56, bg=WHITE, fg=INK, rot=-3, name="excuse")
    if g > 0: tifo(im, "SPACE HE MADE", p_[0], p_[1] - 120, size=46, bg=YEL, k=pop(c.u - c.w("space")), rot=-2, name="made")
    illus(im); return im
def s_decoy(c):
    """L15: Tifo Benzema walks wide pulling two markers; Tifo Ronaldo runs into the gap he left."""
    im = A.backdrop("stadium_warm"); u = c.u
    bx = lerp(980, 420, sstep(0.1, 2.0, u)); walking = 0.1 < u < 2.0
    fig(im, "barca", "walk" if walking else "idle", c.T + 0.3, bx + 330, 1000, 66, flip=True, name="m1")
    fig(im, "barca2", "walk" if walking else "idle", c.T, bx + 210, 1030, 70, flip=True, name="m2")
    fig(im, "benzema", "walk" if walking else "idle", c.T, bx, 1010, 72, flip=True, name="benzema")
    if u > 0.15: name_tag(im, "KARIM BENZEMA", 560, 210, u - 0.15, size=40, bg=WHITE, name="bz")
    if u > 1.2: stamp(im, "THE DECOY", u - 1.2, 560, 330, size=52, bg=YEL, fg=INK, rot=-3, name="decoy")
    tr = c.w("Cristiano") - 0.4
    if u > tr:
        rr = sstep(tr, tr + 1.3, u); rx = lerp(2100, 1240, rr)
        p_ = (1240, 980); glow(im, p_[0], p_[1], 220, col=YEL, a=0.5 * sstep(tr - 0.4, tr, u))
        fig(im, "ronaldo", "run" if rr < 1 else "celebrate", (c.T if rr < 1 else u - tr - 1.3), rx, 1010, 72, flip=True if rr < 1 else False, name="ronaldo")
        name_tag(im, "CRISTIANO RONALDO", 1400, 210, u - tr - 0.3, size=40, bg=WHITE, name="cr")
        if u > c.w("goals") - 0.1: stamp(im, "THE GOALS", u - c.w("goals"), 1400, 300, size=52, bg=GREEN, fg=INK, rot=2, name="goals")
    else:
        p_ = (bx + 520, 980)
    return im
# ================================================================== PART 2: HIDE
def s_disappear(c):
    """L16: he walks on, and on 'disappears' he is gone (a puff of paper)."""
    im = A.backdrop("stadium_warm"); td_ = c.w("disappears"); a = 1 - sstep(td_, td_ + 0.35, c.u)
    x = lerp(500, 1000, sstep(0, td_, c.u))
    if a > 0.02: fig(im, "haaland", "walk" if c.u < td_ else "idle", c.T, x, 1010, 92, alpha=a, name="haaland" if a > 0.9 else None)
    if c.u > td_:
        rng = np.random.default_rng(16); LP = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(LP); k = sstep(td_, td_ + 0.8, c.u)
        for i in range(40):
            ang = rng.uniform(0, 2 * math.pi); r = 60 + 260 * k * rng.uniform(0.4, 1); px, py = x + r * math.cos(ang), 620 + r * math.sin(ang) * 0.9
            s_ = 18 * (1 - k) + 4; d.rectangle([px - s_, py - s_ * 0.6, px + s_, py + s_ * 0.6], fill=(140, 198, 236, int(220 * (1 - k))))
        im.alpha_composite(LP); stamp(im, "GONE", c.u - td_ - 0.2, x, 520, size=90, bg=WHITE, fg=INK, rot=-4, name="gone")
    if c.u > c.w("Golden") - 0.1 and c.u < td_: tifo(im, "WINS GOLDEN BOOTS", 1400, 300, size=44, bg=YEL, k=pop(c.u - c.w("Golden")), name="gb")
    return im
# the 3D hide shots: cross from the right wing (z < 0), defender between ball and goal, Haaland on his blind side
DEF0 = (-8.6, -0.6); HA0 = (-10.6, 2.4); HA1 = (-11.4, 4.6); BALL0 = [-14.5, 0.11, -27.0]; STOPX = (-9.8, 3.4)
def cam_hide(t=0.0): return cam16([-25.0 + 0.6 * t, 9.0, 16.5], [-8.5, 0.2, -2.5], foc=1350)
def cam_pick(t=0.0): return cam16([-9.6 + 0.3 * t, 2.4, 12.0], [-6.6, 0.9, 2.6], foc=1420, cy=600)
def _eyes_beam(im, cam, frm, to, k=1.0, spread=0.32, length=24.0):
    if k <= 0: return
    L = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(L); ang = math.atan2(to[1] - frm[1], to[0] - frm[0])
    pts = [cam.p([frm[0], 0.03, frm[1]])[:2]] + [cam.p([frm[0] + length * k * math.cos(a), 0.03, frm[1] + length * k * math.sin(a)])[:2] for a in np.linspace(ang - spread, ang + spread, 18)]
    d.polygon(pts, fill=(255, 214, 40, 95)); d.line([pts[0], cam.p([frm[0] + length * k * math.cos(ang), 0.03, frm[1] + length * k * math.sin(ang)])[:2]], fill=(255, 214, 40, 220), width=5)
    im.alpha_composite(L)
def _in_beam(p, frm, to, spread=0.32):
    a = math.atan2(to[1] - frm[1], to[0] - frm[0]); b = math.atan2(p[1] - frm[1], p[0] - frm[0]); return abs((b - a + math.pi) % (2 * math.pi) - math.pi) < spread
def _ring3(im, cam, c, r, col, a=1.0, fill=None):
    L = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    pts = [cam.p([c[0] + r * math.cos(t), 0.02, c[1] + r * math.sin(t)])[:2] for t in np.linspace(0, 2 * math.pi, 40)]
    if fill: d.polygon(pts, fill=fill + (int(110 * a),))
    d.line(pts, fill=col + (int(255 * a),), width=7); im.alpha_composite(L)
def s_beam(c):
    """L17-L18: 3D, crowd behind. The defender's eye line is a beam; Haaland waits, then steps out of it."""
    t18 = c.r("L18", "steps"); m = sstep(t18 - 0.3, t18 + 0.9, c.u); hp = lerp2(HA0, HA1, m)
    look_ball = c.u > c.r("L18", "looks") - 0.2
    cam = cam_hide(c.u / max(1, c.dur))
    men = [man("barca", READY, *DEF0, yaw=-110 if look_ball else 150), man("haaland", STAND if m in (0, 1) else run_pose(c.u, 1.2), *hp, yaw=-80),
           man("city", READY, BALL0[0] - 0.8, BALL0[2] + 0.6, yaw=60)]
    im = scene3d2(cam, [], balls=[BALL0])
    k = sstep(c.w("eyes") - 0.4, c.w("eyes") + 0.3, c.u) if c.key == "L17" else 1.0
    tgt = (BALL0[0], BALL0[2]) if look_ball else hp
    if c.u < c.r("L18", "Haaland"): tgt = (BALL0[0], BALL0[2]) if (int(c.u / 0.9) % 2 == 0) else hp     # eyes flick ball -> man -> ball
    _eyes_beam(im, cam, DEF0, tgt, k=k)
    men3d.draw_men7(im, cam, men)
    hd = cam.p([DEF0[0], 2.1, DEF0[1]])
    if c.u > c.w("eyes") - 0.2: tifo(im, "HIS EYES", hd[0], hd[1] - 60, size=38, bg=YEL, k=pop(c.u - c.w("eyes")), name="eyes")
    if c.u > c.w("ball") - 0.1 and c.u < c.r("L18", "Haaland"):
        tifo(im, "BALL", max(440, cam.p([BALL0[0], 2.4, BALL0[2]])[0]), max(380, cam.p([BALL0[0], 2.4, BALL0[2]])[1]), size=34, bg=WHITE, k=pop(c.u - c.w("ball")), name="lb")
        tifo(im, "OR MAN", 1500, 300, size=44, bg=WHITE, k=pop(c.u - c.w("man")), name="lm")
    if m >= 1: tifo(im, "OUT OF THE BEAM", cam.p([hp[0], 2.4, hp[1]])[0], cam.p([hp[0], 2.4, hp[1]])[1] - 40, size=38, bg=GREEN, fg=INK, k=pop(c.u - t18 - 0.9), name="out")
    illus(im); return im
def s_pick(c):
    """L19-L20: the cross is coming. NEAR or FAR? 3 · 2 · 1 on screen. Then: neither, he stops."""
    t19e = c.r("L19", "one", 0) + 0.35; t20 = c.r("L20", "Neither"); ts = c.r("L20", "stops")
    bp = sstep(0, t19e, c.u)
    ball = [lerp(BALL0[0], -12.5, bp), 0.11 + 1.6 * math.sin(math.pi * bp * 0.25), lerp(BALL0[2], -21.0, bp)]
    cam = cam_pick(min(c.u, 4.0) / 4.0); hp = HA1; frozen = c.u > t19e
    stopk = sstep(ts - 0.1, ts + 0.4, c.u)
    hpos = lerp2(hp, STOPX, sstep(t20 - 0.2, ts, c.u)) if c.u > t20 - 0.2 else lerp2(hp, (-10.0, 3.9), bp * 0.6)
    men = [man("barca", READY, *DEF0, yaw=-110), man("haaland", READY if not frozen else STAND, *hpos, yaw=-80), man("city", run_pose(min(c.u, t19e)), BALL0[0] + 2.0 * bp, BALL0[2] + 3 * bp, yaw=60)]
    im = scene3d2(cam, men, balls=[ball])
    if frozen and c.u < t20: im = grade(im, "cold", 0.25 * sstep(t19e, t19e + 0.3, c.u))
    ka = sstep(c.w("near") - 0.3, c.w("near") + 0.2, c.u) * (1 - sstep(t20 - 0.1, t20 + 0.4, c.u))
    kb = sstep(c.w("far") - 0.3, c.w("far") + 0.2, c.u) * (1 - sstep(t20 - 0.1, t20 + 0.4, c.u))
    for lab, tgt, kk in (("NEAR", (-0.6, -3.66), ka), ("FAR", (-0.6, 3.66), kb)):
        if kk > 0.02:
            dx, dz = tgt[0] - hpos[0], tgt[1] - hpos[1]; dl = math.hypot(dx, dz)
            a = cam.p([hpos[0] + 0.9 * dx / dl, 0.05, hpos[1] + 0.9 * dz / dl])[:2]; b = cam.p([tgt[0], 0.05, tgt[1]])[:2]
            L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); arrow(L, a, b, col=YEL, w=12, head=36, dash=True, k=1); L.putalpha(L.getchannel("A").point(lambda v: int(v * kk))); im.alpha_composite(L)
            tifo(im, lab, min(1700, b[0] + (60 if lab == "FAR" else -70)), b[1] - 40, size=52, bg=YEL, k=kk * pop(c.u - c.w(lab.lower())), name="arr" + lab)
    if c.u > c.w("Pick") - 0.1 and c.u < t20: stamp(im, "PICK ONE", c.u - c.w("Pick"), 960, 270, size=64, bg=WHITE, fg=INK, rot=-3, name="pick")
    if t19e < c.u < t20 - 0.1:                         # the 3 · 2 · 1
        stp = min(0.62, (t20 - 0.1 - t19e) / 3)           # v4.2: 3 · 2 · 1 always runs to the end before "Neither" (Harry 1:39.9)
        n = 3 - int((c.u - t19e) / stp)
        if n >= 1:
            uu = (c.u - t19e) % stp; s_ = 1.4 - 0.4 * eout(uu / min(0.2, stp * 0.6)); f = PX(int(230 * s_)); t = str(n); d = ImageDraw.Draw(im)
            d.text((1000 - tw(t, f) / 2, 480 - 230 * s_ * 0.7), t, font=f, fill=WHITE, stroke_width=12, stroke_fill=INK); reg("label:count", (1000 - 90, 350, 1000 + 90, 620))
    if c.u < ts - 0.05:
        hh = cam.p([hpos[0], 2.35, hpos[1]]); tifo(im, "HAALAND 9", min(max(hh[0], 330), 1600), hh[1] - 34, size=30, bg=SKYB, fg=INK, k=1.0, name="h9")
    if c.u > t20 - 0.05: stamp(im, "NEITHER", c.u - t20, 960, 270, size=60, bg=WHITE, fg=INK, rot=-3, name="neither")
    if c.u > ts - 0.05:
        hpp = cam.p([hpos[0], 2.6, hpos[1]]); stamp(im, "STOP", c.u - ts, hpp[0] + 120, hpp[1] - 40, size=96, bg=RED, rot=-4, name="stop")
    illus(im); return im
def s_space(c):
    """L21: the defender's run carries him on toward the near post; the grass under Haaland lights up."""
    t = c.u; run = sstep(0, 1.6, t); dpos = (lerp(DEF0[0], -2.6, run), lerp(DEF0[1], -3.6, run))
    cam = cam_hide(0.2 * t / max(1, c.dur))
    men = [(skeleton7(run_pose(t, 1.5) if run < 1 else READY, dpos, yaw=-150), KITS["barca"], "barca"), man("haaland", STAND, *STOPX, yaw=-80)]
    im = scene3d2(cam, [], balls=[[-12.5, 0.11, -21.0]])
    k = sstep(c.w("space") - 0.3, c.w("space") + 0.6, t)
    if k > 0: _ring3(im, cam, STOPX, 1.9, YEL, a=k, fill=YEL)
    men3d.draw_men7(im, cam, men)
    dp = cam.p([dpos[0], 2.4, dpos[1]]); tifo(im, "KEEPS RUNNING", dp[0], dp[1] - 50, size=38, bg=WHITE, k=pop(t - c.w("keeps")), name="keeps")
    if k > 0: hp = cam.p([STOPX[0], 0, STOPX[1]]); tifo(im, "SPACE", hp[0], hp[1] + 80, size=46, bg=YEL, k=pop(t - c.w("space")), name="space")
    illus(im); return im
def s_derby(c):
    """L22: the 2022 derby on a top-down (illustration) + the REAL STILL slot."""
    td = TD(26, 56, 760, 1860, 560); im = pitch2d(td)
    km = sstep(c.w("backed") - 0.2, c.w("backed") + 1.0, c.u); lm = (lerp(44.0, 49.5, km), lerp(0.4, 0.6, km)); Hh = (42.5, 0.8); sg = (49.8, -12.0)
    pdot(im, td, *lm, (210, 16, 40), "Martínez", r=28, name="lm", lab_dy=-76); pdot(im, td, *sg, SKYB, None, r=26, name="sg")
    if km > 0: dashed(im, td.p(44.0, 0.4), td.p(*lm), col=(230, 230, 236), w=5, k=km)
    kp = sstep(c.w("pull") - 0.1, c.w("pull") + 0.4, c.u)
    if kp > 0:
        dashed(im, td.p(*sg), td.p(*Hh), col=YEL, w=7, k=kp)
        if kp >= 1: dashed(im, td.p(*Hh), td.p(52.4, -1.5), col=WHITE, w=6, k=sstep(c.w("found") + 0.1, c.w("found") + 0.4, c.u), dash=30, gap=6)
    pdot(im, td, *Hh, SKYB, "Haaland", r=30, name="h")
    p = td.p(*Hh)
    if c.u > c.w("stood") - 0.1: stamp(im, "STOOD STILL", c.u - c.w("stood"), p[0], p[1] - 110, size=40, bg=RED, name="still")
    if c.u > c.w("ten") - 0.1:
        a, b = td.p(*Hh), td.p(52.5, Hh[1]); d = ImageDraw.Draw(im); d.line([(a[0], a[1] + 70), (b[0], a[1] + 70)], fill=YEL, width=5)
        tifo(im, "10 YARDS", (a[0] + b[0]) / 2, a[1] + 120, size=30, bg=YEL, k=pop(c.u - c.w("ten")), name="10y")
    snapshot(im, "derby2022.jpg", "Haaland's goal v Man United, 2 Oct 2022: the pull-back, him unmarked", c.u - 0.2, c.dur + 0.3,
             tag="Man City 6-3 Man United · 2 Oct 2022 · 65'", pos=(420, 560), rot=-3, pw=560)
    illus(im); return im
def s_messi(c):
    """L23: Tifo Messi walking; 64% WALKING; then he bursts into a run."""
    im = A.backdrop("stadium_warm"); tg = c.w("gone") - 0.15; u = c.u
    if u < tg: x = lerp(380, 900, u / max(0.1, tg)); anim, tt = "walk", c.T * 0.75
    else: x = 900 + 2200 * eout((u - tg) / 0.8) * ((u - tg) / 0.8); anim, tt = "run", c.T
    if x < 2100: fig(im, "messi", anim, tt, x, 1010, 80, name="messi")
    if u > tg and x < 2200:
        d = ImageDraw.Draw(im)
        for i in range(6): yy = 560 + i * 60; d.line([(x - 200 - i * 30, yy), (x - 80 - i * 10, yy)], fill=(255, 240, 210), width=6)
    name_tag(im, "LIONEL MESSI", 560, 210, u - 0.1, size=40, bg=WHITE, name="lm")
    k = sstep(c.w("sixty") - 0.2, c.w("percent") + 0.2, u)
    if u > c.w("tracking") - 0.3:
        f = PX(180); t = f"{int(64 * k)}%"; d = ImageDraw.Draw(im); d.text((1450 - tw(t, f) / 2, 260), t, font=f, fill=WHITE, stroke_width=9, stroke_fill=INK)
        reg("label:64", (1450 - tw("64%", f) / 2, 300, 1450 + tw("64%", f) / 2, 450)); tifo(im, "WALKING", 1450, 520, size=56, bg=YEL, k=pop(u - c.w("walking")), name="walk")
        tifo(im, "of the distance he covered", 1450, 600, size=30, bg=WHITE, k=pop(u - c.w("distance")), name="dist")
    if u > tg: stamp(im, "THEN HE'S GONE", u - tg, 960, 820, size=56, bg=GREEN, fg=INK, rot=-2, name="hegone")
    src(im, "FIFA tracking data, 2026 World Cup (via NBC)")
    return im
# ================================================================== PART 3: ONE TOUCH
def s_onetouch_card(c):
    """L24: the third thing. Haaland ready to finish; the boot + ball icon."""
    im = A.backdrop("stadium_warm"); fig(im, "haaland", "ready", c.T, 620, 1010, 90, name="haaland")
    k = eout(min(1, max(0, (c.u - c.w("finish") + 0.1) / 0.3)))
    if k > 0: _boot_ball(im, 1380, 480, 2.4 * k)
    if c.u > c.w("third") - 0.1: stamp(im, "THING 3: ONE TOUCH", c.u - c.w("third"), 1380, 760, size=54, bg=GREEN, fg=INK, rot=-2, name="t3")
    if c.u > c.w("catches") - 0.2 and c.u < c.w("third") - 0.1: tifo(im, "BEFORE ANYONE CATCHES UP", 1380, 760, size=40, bg=WHITE, k=pop(c.u - c.w("catches")), name="cu")
    return zoomed(im, 1 + 0.03 * c.u / c.dur, 960, 600)
def _boot_ball(im, cx, cy, s=1.0):
    """The short's boot + ball icon (boot side on, toe right, a ball at the toe), drawn at any size."""
    if s <= 0.02: return
    L = Image.new("RGBA", (200, 130), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    boot = [(8, 40), (40, 40), (48, 58), (92, 66), (112, 76), (114, 92), (8, 92)]
    d.polygon(boot, fill=(250, 214, 60)); d.rectangle([8, 22, 40, 44], fill=(250, 214, 60)); d.rectangle([8, 90, 116, 100], fill=WHITE)
    for sx in (20, 46, 70, 96): d.rectangle([sx, 100, sx + 10, 110], fill=INK)
    for lx in (56, 68, 80): d.line([(lx, 60), (lx + 6, 52)], fill=WHITE, width=4)
    d.ellipse([118, 50, 172, 104], fill=WHITE, outline=INK, width=4); d.polygon([(145, 64), (157, 72), (153, 86), (137, 86), (133, 72)], fill=INK)
    L = L.crop(L.getbbox()); L = L.resize((max(1, int(L.width * s)), max(1, int(L.height * s))), Image.LANCZOS)
    im.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))
def _one_two(c, side, t0):
    Wd = 960; t = c.u - t0; cam = cam16([-11.6, 2.4, 9.0], [-8.6, 0.8, 0], foc=950, Wd=Wd, Hd=H)
    sx = -9.0; arrive = 0.5; dpos = lambda tt: (lerp(-16, sx - 0.9 + side * 0.4, sstep(0, 1.15, tt)), lerp(4.5, 0.6, sstep(0, 1.15, tt)))
    if t < arrive: b = [lerp(sx - 6, sx + 0.5, max(0, t) / arrive), 0.11, lerp(-5, -0.2, max(0, t) / arrive)]
    elif side == 0: u = min(1, (t - arrive) / 0.35); b = [lerp(sx + 0.5, 0.2, u), lerp(0.11, 0.9, u), lerp(-0.2, 1.2, u)]
    else:
        if t < 0.85: b = [lerp(sx + 0.5, sx + 1.4, (t - arrive) / 0.35), 0.11, -0.2]
        else: u = min(1, (t - 0.85) / 0.4); b = [lerp(sx + 1.4, sx - 0.2, u), 0.11, lerp(-0.2, -2.2, u)]
    dx, dz = dpos(max(0, t))
    men = [man("haaland", READY if t < arrive else run_pose(0.2), sx, 0, yaw=0), runner("barca", max(0, t), dx, -dz, yaw=-30)]
    im = scene3d2(cam, men, balls=[b], size=(Wd, H))
    shown = max(0, min(t - arrive, 0.02 if side == 0 else 0.4)) if t > arrive else 0
    SC1.stopwatch(im, 480, 250, 66, shown * 4, k=1)
    tifo(im, "1 TOUCH" if side == 0 else "2 TOUCHES", 480, 368, size=40, bg=GREEN if side == 0 else RED, fg=INK if side == 0 else WHITE, name="ot%d" % side)
    if side == 1 and t > 0.9: stamp(im, "BLOCKED", t - 0.9, 480, 800, size=48, bg=RED, name="blk")
    if side == 0 and t > arrive + 0.35: stamp(im, "GONE", t - arrive - 0.35, 480, 800, size=48, bg=GREEN, fg=INK, name="gone")
    return im
def s_one_two(c):
    im = Image.new("RGBA", (W, H)); BOX.clear()
    L = _one_two(c, 0, c.w("touch") - 0.5); b0 = dict(BOX); BOX.clear()
    R = _one_two(c, 1, c.w("touch") - 0.2); b1 = dict(BOX); BOX.clear()
    im.paste(L, (0, 0)); im.paste(R, (960, 0)); ImageDraw.Draw(im).rectangle([954, 0, 966, H], fill=WHITE)
    for k_, v in b0.items(): BOX[k_ + "L"] = v
    for k_, v in b1.items(): BOX[k_ + "R"] = (v[0] + 960, v[1], v[2] + 960, v[3])
    if c.u > c.w("first") - 0.1: stamp(im, "FIRST TIME", c.u - c.w("first"), 960, 560, size=64, bg=YEL, fg=INK, rot=-3, name="ft")
    illus(im); return im
def s_goal73(c):
    """L26: the 73' goal: free kick, deflected cross, header (the header spot is FotMob's real one). The stopwatch barely starts."""
    td = TD(14, 56, 80, 1840, 620); im = pitch2d(td); kf = sstep(c.w("free") - 0.2, c.w("header") + 0.4, c.u)
    fk = (36.0, -9.0); kd = (45.0, -4.0); hh = fm(102.16, 30.29)
    pdot(im, td, *kd, BARCA, None, r=26, name="kd"); pdot(im, td, *fk, SKYB, None, r=26, name="fk"); pdot(im, td, *hh, SKYB, "Haaland", r=30, name="hh")
    tifo(im, "FREE KICK", td.p(*fk)[0], td.p(*fk)[1] - 70, size=30, bg=WHITE, k=pop(c.u - c.w("free")), name="fkt")
    p1 = curve(td.p(*fk), td.p(40, -12), td.p(*kd)); p2 = curve(td.p(*kd), td.p(48.5, -6), td.p(*hh), 12); p3 = [td.p(*hh), td.p(52.8, -3.0)]
    e = polyline(im, p1, kf / 0.55, col=WHITE, w=7)
    if kf > 0.55:
        c_ = td.p(*kd); glow(im, c_[0], c_[1], 50, col=YEL, a=1 - sstep(0.6, 0.8, kf)); tifo(im, "DEFLECTION", c_[0], c_[1] + 70, size=30, bg=YEL, k=pop(c.u - c.w("deflection")), name="defl")
        e = polyline(im, p2, (kf - 0.55) / 0.3, col=WHITE, w=7)
    if kf > 0.85:
        e = polyline(im, p3, (kf - 0.85) / 0.15, col=GREEN, w=9); hp = td.p(*hh); tifo(im, "HEADER", hp[0] + 40, hp[1] - 90, size=32, bg=GREEN, k=pop(c.u - c.w("header")), name="hdr")
    if e: ball2d(im, e)
    st = max(0.0, c.u - (c.w("header") + 0.2)); SC1.stopwatch(im, 1150, 640, 96, min(st, 0.06), k=pop(c.u - c.w("header")))
    if c.u > c.w("One") - 0.1: stamp(im, "ONE TOUCH", c.u - c.w("One"), 1150, 790, size=40, bg=GREEN, fg=INK, name="onet")
    stamp(im, "73'", c.u - 0.15, 520, 230, size=70, bg=YEL, fg=INK, name="73")
    snapshot(im, "header73.jpg", "Haaland's 73' header at the Camp Nou, 8 Dec 2026", c.u - 0.3, c.dur + 0.3, tag="73' · Barcelona 2-1 Man City", pos=(430, 600), rot=-3, pw=440, name="h73")
    src(im, "Header spot: FotMob · the build-up: illustration"); return im
def s_2833(c):
    im = blank(); k = sstep(c.w("twenty") - 0.2, c.w("thirty") + 0.3, c.u); d = ImageDraw.Draw(im)
    for i in range(33):
        r_, c_ = divmod(i, 11); x, y = 1080 + c_ * 66, 330 + r_ * 80
        if i / 33 < k * 1.02:
            col = GREEN if i < 28 else (150, 150, 160); d.ellipse([x - 26, y - 26, x + 26, y + 26], fill=INK); d.ellipse([x - 21, y - 21, x + 21, y + 21], fill=col)
            if i < 28: d.text((x - 8, y - 22), "1", font=PX(30), fill=INK)
    reg("fx:balls", (1050, 300, 1800, 600))
    n = int(28 * k); f = PX(200); t = f"{n}/33"; d.text((640 - tw(t, f) / 2, 260), t, font=f, fill=WHITE, stroke_width=9, stroke_fill=INK)
    reg("label:2833", (640 - tw("28/33", f) / 2, 300, 640 + tw("28/33", f) / 2, 470))
    tifo(im, "ONE-TOUCH GOALS", 640, 560, size=48, bg=GREEN, fg=INK, k=pop(c.u - c.w("one", 0)), name="otg")
    tifo(im, "His first Premier League season", 1400, 680, size=32, bg=WHITE, k=pop(c.u - c.w("first")), name="fs")
    fig(im, "haaland", "celebrate", max(0, c.u - c.w("one", 0)), 1400, 1080 + 380, 60, shadow=False) if False else None
    src(im, "Mail Sport, late April 2023"); return im
def s_ruud(c):
    im = A.backdrop("stadium_warm"); cel = c.u > c.w("goals") - 0.1
    fig(im, "ruud", "celebrate" if cel else "idle", (c.u - c.w("goals") + 0.1) if cel else c.T, 560, 1010, 92, name="ruud")
    name_tag(im, "RUUD VAN NISTELROOY", 560, 210, c.u - 0.1, size=40, bg=WHITE, name="rvn")
    k = sstep(c.w("Ninety") - 0.2, c.w("goals") + 0.2, c.u)
    if c.u > c.w("Ninety") - 0.3:
        f = PX(200); t = str(int(95 * k)); d = ImageDraw.Draw(im); d.text((1360 - tw(t, f) / 2, 250), t, font=f, fill=WHITE, stroke_width=9, stroke_fill=INK)
        reg("label:95", (1360 - tw("95", f) / 2, 290, 1360 + tw("95", f) / 2, 460)); tifo(im, "PREMIER LEAGUE GOALS", 1360, 540, size=40, bg=WHITE, k=pop(c.u - c.w("goals")), name="plg")
    if c.u > c.w("outside") - 0.15: stamp(im, "ONLY 1 FROM OUTSIDE THE BOX", c.u - c.w("outside"), 1360, 660, size=40, bg=YEL, fg=INK, rot=-2, name="out1")
    return im
def s_catch(c):
    """L29: cold Madrid (10 touches, went missing) -> warm goal (nobody counts the touches) -> Tifo Ronaldo, same treatment."""
    tw_ = c.w("scores") - 0.2; warm = sstep(tw_, tw_ + 0.5, c.u)
    im = Image.blend(A.backdrop("stadium_cold"), A.backdrop("stadium_warm"), warm)
    tr = c.w("Cristiano") - 0.2; shift = sstep(tr, tr + 0.5, c.u)
    hx = lerp(760, 560, shift)
    if warm < 0.5: fig(im, "haaland", "dejected", c.T, hx, 1010, 92, name="haaland")
    else: fig(im, "haaland", "celebrate", c.u - tw_, hx, 1010, 92, name="haaland")
    if warm < 0.5:
        if c.u > c.w("Madrid") - 0.1: counter(im, "TOUCHES", 10, 1400, 380, size=150, name="t10")
        if c.u > c.w("missing") - 0.1: stamp(im, "WENT MISSING", c.u - c.w("missing"), 1400, 620, size=56, bg=RED, rot=-3, name="miss")
        if c.u < min(c.w("terrible") + 0.6, c.w("Madrid") - 0.15) and c.u > c.w("terrible") - 0.15:  # v4.3: gone before 10 lands
            stamp(im, "LOOKS TERRIBLE", c.u - c.w("terrible"), 1400, 300, size=52, bg=WHITE, fg=INK, name="terr")
    else:
        if c.u < tr + 0.3:
            d = ImageDraw.Draw(im); tifo(im, "TOUCHES:", 1240, 380, size=56, bg=WHITE, k=1, name="tl")
            d.rectangle([1440, 340, 1640, 420], fill=INK); reg("label:censor", (1440, 340, 1640, 420))
            stamp(im, "NOBODY COUNTS", c.u - c.w("nobody"), 1400, 540, size=52, bg=YEL, fg=INK, rot=2, name="nobody")
    if shift > 0:
        fig(im, "ronaldo", "idle", c.T, lerp(2200, 1400, shift), 1010, 88, flip=True, name="ronaldo")
        name_tag(im, "CRISTIANO RONALDO", 1400, 210, c.u - tr - 0.3, size=40, bg=WHITE, name="cr")
        if c.u > c.w("treatment") - 0.1: stamp(im, "SAME TREATMENT", c.u - c.w("treatment"), 1400, 300, size=48, bg=RED, rot=-2, name="same")
    return im
# ================================================================== THE ANSWER
def s_unlock(c):
    """L30: the lockbox comes out of the corner, the key slides in, turns, the lid opens and the question comes out."""
    im = blank(); k = eout(min(1, c.u / 0.5)); bx, by, bs = lerp(CORNER[0], 960, k), lerp(CORNER[1], 640, k), lerp(CORNER[2], 1.6, k)
    tk = c.w("box") - 0.35; kin = sstep(tk - 0.5, tk + 0.05, c.u); turn = sstep(tk + 0.05, tk + 0.3, c.u); lid = sstep(tk + 0.35, tk + 0.8, c.u)
    lockbox(im, bx, by, s=bs, lid=lid, glow_=lid * 0.8)
    if kin > 0 and lid < 0.3: key_icon(im, lerp(1900, bx + 150, kin), by + 70 * bs / 1.6 + 30, s=1.1, rot=-90 * turn * 0.5)
    if lid > 0.2:
        q = sstep(tk + 0.45, tk + 1.1, c.u); question_card(im, 960, lerp(620, 300, q), s=lerp(0.4, 1.0, q), alpha=min(1, q * 2), name="qout")
    return im
GREATS = [("benzema", "PULLS", "Benzema", 250), ("messi", "HIDES", "Messi", 560), ("ruud", "FINISHES", "Van", 1360), ("muller", "READS SPACE", "Thomas", 1670)]
def s_answer(c):
    im = A.backdrop("stadium_warm"); fig(im, "haaland", "idle", c.T, 960, 1010, 84, name="haaland")
    for who, verb, word, x in GREATS:
        u = c.u - c.w(word) + 0.15
        if u > 0:
            s_ = eout(min(1, u / 0.3)); glow(im, x, 620, 200, col=WHITE, a=max(0, 1 - u / 0.35))
            fig(im, who, "point" if who == "muller" else "idle", u if who == "muller" else c.T, x, 1010, 66 * s_ + 0.01, flip=x > 960, name=who)
            tifo(im, verb, x, 230 if who in ("benzema", "muller") else 300, size=38, bg=YEL, k=pop(u - 0.1), name="v" + who)
    if c.u > c.w("Raumdeuter") - 0.1:
        stamp(im, "RAUMDEUTER", c.u - c.w("Raumdeuter"), 960, 420, size=80, bg=RED, rot=-3, name="raum")
        tifo(im, "THE SPACE INVESTIGATOR", 960, 550, size=40, bg=WHITE, k=pop(c.u - c.w("space")), name="si")
    return im
def s_boots(c):
    im = blank()
    for i, (yr, word) in enumerate((("2022-23", "three"), ("2023-24", "Golden"), ("2025-26", "four"))):
        u = c.u - c.w(word) - 0.1 * i; x = 560 + i * 400
        if u > 0: SC1.boot(im, x, 420, s=2.0, k=pop(u)); tifo(im, yr, x, 620, size=40, bg=WHITE, k=pop(u - 0.1), name="y" + yr)
    if c.u > c.w("fewer") - 0.1: stamp(im, "ON FEWER TOUCHES THAN ALMOST ANYONE", c.u - c.w("fewer"), 960, 790, size=46, bg=YEL, fg=INK, rot=-2, name="few")
    return zoomed(im, 1 + 0.04 * c.u / c.dur)
def s_touchmap_back(c):
    im = blank(); touchmap_card(im, 880, 515, 980, k=eout(c.u / 0.35), name="map2")
    if c.u > c.w("Twenty") - 0.1: stamp(im, "24 TOUCHES", c.u - c.w("Twenty"), 1590, 330, size=56, bg=GREEN, fg=INK, rot=-3, name="t24")
    return zoomed(im, 1 + 0.05 * c.u / c.dur)
def s_end(c):
    im = blank(col=(10, 12, 18))
    tifo(im, "THE HAALAND PARADOX", 460, 220, size=48, bg=WHITE, k=pop(c.u - 0.1), name="e1")
    tifo(im, "KNOWITBALL", 460, 300, size=32, bg=INK, fg=WHITE, k=pop(c.u - 0.25), name="e2", shadow=False)
    return im

# line -> (scene, flags). "same" = the scene before carries on. flags: wipe | punch | cam | cut
SCENES = {"L01": (s_hero, "cut"), "L02": (s_touchmap, "punch"), "L03": (s_per90, "wipe"), "L04": (s_passenger, "wipe"), "L05": (s_split, "wipe"),
          "L06": "same", "L07": "same", "L08": (s_lockbox_in, "punch"), "L09": (None, "cam"), "L10": (s_magnet, "punch"), "L11": "same", "L12": "same",
          "L13": (s_chances, "wipe"), "L14": (s_where, "wipe"), "L15": (s_decoy, "wipe"), "L16": (s_disappear, "punch"), "L17": (s_beam, "wipe"), "L18": "same",
          "L19": (s_pick, "cut"), "L20": "same", "L21": (s_space, "cut"), "L22": (s_derby, "wipe"), "L23": (s_messi, "wipe"), "L24": (s_onetouch_card, "punch"),
          "L25": (s_one_two, "wipe"), "L26": (s_goal73, "wipe"), "L27": (s_2833, "wipe"), "L28": (s_ruud, "wipe"), "L29": (s_catch, "wipe"),
          "L30": (s_unlock, "punch"), "L31": (s_answer, "wipe"), "L32": (s_boots, "wipe"), "L33": (s_touchmap_back, "wipe"), "L34": (None, "cam"), "END": (s_end, "cut")}
