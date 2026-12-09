"""v43 long: the drawing kit (16:9, 1920x1080). The look is the house explainer look (Poppins ExtraBold Tifo labels, stamps,
real photo cut-outs, our 3D men, a top-down pitch), with two worlds: the WARM Camp Nou world and the COLD-BLUE Madrid world.

The 3D men are v31's (men3d.py / fig3d_snap.py / poses_snap.py), imported read-only from ../../v31-cunha-slip/long.
Third-party photos (cut-outs, real stills) are read from .recordings/ and never copied into the repo."""
import math, os, sys, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "v31-cunha-slip", "long"))
import men3d                                                   # noqa: E402  (read-only use)
from men3d import skeleton7, mix7, draw_men7, run_pose, reg, BOX, PX, draw_ball, RUN1, RUN2   # noqa: E402
from fig3d_snap import Cam, pitch as pitch3d, goal as goal3d, pose, ease  # noqa: E402

W, H, FPS = 1920, 1080, 30
SAFE = (96, 54, 1824, 1026)
REC = "/home/user/Tierlist/.recordings/v43/long"
PH = "/home/user/Tierlist/.recordings/statics/photos/"
FONTS = "/home/user/Tierlist/.recordings/fonts/"
WHITE, INK, GREEN, RED, YEL, GOLD = (255, 255, 255), (12, 14, 18), (52, 208, 88), (232, 40, 56), (255, 214, 40), (246, 190, 40)
SKYB = (108, 172, 228)                     # City sky blue
BARCA = (166, 18, 64); BARCA2 = (18, 52, 132)
MADRID = (240, 240, 244)
COLD = (64, 140, 255)                      # the Madrid accent
WARM = (255, 140, 60)                      # the Camp Nou accent
_FB = {}
def PB(s):
    s = int(s)
    if s not in _FB: _FB[s] = ImageFont.truetype(FONTS + "Poppins-Bold.ttf", s)
    return _FB[s]

# ------------------------------------------------------------------ easing
def sstep(a, b, x): x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x)
def eout(x): x = min(1, max(0, x)); return 1 - (1 - x) ** 3
def eback(x):
    x = min(1, max(0, x)); c = 1.70158; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
def pop(u):
    if u <= 0: return 0.0
    if u < 0.12: return 1.15 * u / 0.12
    if u < 0.22: return 1.15 - 0.15 * (u - 0.12) / 0.1
    return 1.0
def lerp(a, b, t): return a + (b - a) * t
def lerp2(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

# ------------------------------------------------------------------ backgrounds: the two worlds
_BG = {}
def world(kind):
    """Full-frame backgrounds. warm = Camp Nou night (deep red-orange glow), cold = Madrid (steel blue), dark = neutral card."""
    if kind not in _BG:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); r = np.sqrt(((xx - W * 0.5) / W) ** 2 + ((yy - H * 0.55) / H) ** 2)
        base, glow = {"warm": ((22, 10, 10), (120, 46, 20)), "cold": ((6, 12, 26), (24, 70, 140)), "dark": ((9, 12, 20), (24, 40, 46)),
                      "end": ((8, 10, 16), (30, 30, 40))}[kind]
        a = np.array(base, np.float32) + np.array(glow, np.float32) * np.clip(1 - r * 1.5, 0, 1)[..., None]
        rng = np.random.default_rng(43); a += rng.normal(0, 3.2, (H, W, 1)).astype(np.float32)             # grain
        L = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(L)
        lc = {"warm": (58, 26, 20), "cold": (20, 40, 70), "dark": (24, 36, 40), "end": (24, 26, 34)}[kind]
        for x in range(-300, W + 300, 150): d.line([(x, H), (W / 2 + (x - W / 2) * 0.3, 360)], fill=lc, width=2)
        _BG[kind] = L.convert("RGBA")
    return _BG[kind].copy()

def grade(im, kind, k=1.0):
    """Push a picture into a world: cold = desaturated steel blue, warm = a warm night."""
    if k <= 0: return im
    a = np.asarray(im.convert("RGB")).astype(np.float32); g = a.mean(2, keepdims=True)
    if kind == "cold": b = (g * 0.55 + a * 0.45) * np.array([0.72, 0.9, 1.25], np.float32) + np.array([0, 4, 14], np.float32)
    else: b = a * np.array([1.12, 0.96, 0.80], np.float32) + np.array([8, 2, 0], np.float32)
    out = a + (b - a) * k; return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).convert("RGBA")

# ------------------------------------------------------------------ text, labels, stamps (Tifo look)
def tw(t, f): return ImageDraw.Draw(Image.new("L", (1, 1))).textlength(t, font=f)
def tifo(im, t, cx, cy, size=56, fg=INK, bg=WHITE, name=None, rot=0.0, k=1.0, shadow=True):
    """A solid Tifo label box with a hard ink shadow. k = pop scale (0..1.15)."""
    if k <= 0.01: return None
    f = PX(size); w = int(tw(t, f)); h = int(size * 1.32); pad = int(size * 0.42)
    L = Image.new("RGBA", (w + 2 * pad + 12, h + 14), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    if shadow: d.rectangle([10, 10, w + 2 * pad + 10, h + 12], fill=(0, 0, 0, 200))
    d.rectangle([0, 0, w + 2 * pad, h], fill=bg)
    bb = d.textbbox((0, 0), t, font=f); d.text((pad, (h - (bb[3] + bb[1])) / 2), t, font=f, fill=fg)
    if rot: L = L.rotate(rot, expand=True, resample=Image.BICUBIC)
    if k != 1: L = L.resize((max(1, int(L.width * k)), max(1, int(L.height * k))), Image.BILINEAR)
    x, y = int(cx - L.width / 2), int(cy - L.height / 2); im.alpha_composite(L, (x, y))
    if k >= 0.99: reg("label:" + (name or t), (x, y, x + L.width, y + L.height))
    return (x, y, x + L.width, y + L.height)
def stamp(im, t, u, cx, cy, size=64, bg=RED, fg=WHITE, rot=-4, name=None):
    if bg == WHITE and fg == WHITE: fg = INK
    return tifo(im, t, cx, cy, size=size, fg=fg, bg=bg, name=name, rot=rot, k=pop(u))
def text(im, t, x, y, size=40, fill=WHITE, anchor="la", name=None, font=None, stroke=0):
    d = ImageDraw.Draw(im); f = font or PX(size); d.text((x, y), t, font=f, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=INK)
    bb = d.textbbox((x, y), t, font=f, anchor=anchor, stroke_width=stroke)
    if name: reg("label:" + name, bb)
    return bb
def credit(im, t, x=None, y=158):
    f = PB(20); w = tw(t, f); x = (SAFE[2] - w - 4) if x is None else x
    ImageDraw.Draw(im).text((x, y - 26), t, font=f, fill=(214, 218, 226), stroke_width=3, stroke_fill=INK)
    reg("label:credit", (x - 3, y - 26, x + w + 3, y + 2))
def illus(im, y=126):
    f = PB(20); t = "ILLUSTRATION"; w = tw(t, f); x = SAFE[2] - w - 4
    ImageDraw.Draw(im).text((x, y), t, font=f, fill=(226, 230, 238), stroke_width=3, stroke_fill=INK); reg("label:illustration", (x - 3, y, x + w + 3, y + 30))
def counter(im, label, val, cx, cy, size=120, col=WHITE, sub=None, name=None):
    """A big number with a small word under it."""
    d = ImageDraw.Draw(im); f = PX(size); s = str(val); w = tw(s, f)
    d.text((cx - w / 2, cy - size * 0.75), s, font=f, fill=col, stroke_width=6, stroke_fill=INK)
    f2 = PX(int(size * 0.3)); w2 = tw(label, f2); d.text((cx - w2 / 2, cy + size * 0.48), label, font=f2, fill=col, stroke_width=4, stroke_fill=INK)
    reg("label:" + (name or label), (cx - max(w, w2) / 2, cy - size * 0.7, cx + max(w, w2) / 2, cy + size * 0.48 + size * 0.42))

# ------------------------------------------------------------------ real cut-outs (photos stay in .recordings)
def _trim(L): return L.crop(L.getchannel("A").point(lambda v: 255 if v > 60 else 0).getbbox())
def outline(L, w=6, col=WHITE):
    a = L.getchannel("A").point(lambda v: 255 if v > 100 else 0).filter(ImageFilter.MaxFilter(w * 2 + 1)).filter(ImageFilter.GaussianBlur(1.2))
    o = Image.new("RGBA", L.size, (0, 0, 0, 0)); o.paste(Image.new("RGBA", L.size, col + (255,)), (0, 0), a); o.alpha_composite(L); return o
def padL(L, p=14):
    o = Image.new("RGBA", (L.width + 2 * p, L.height + 2 * p), (0, 0, 0, 0)); o.paste(L, (p, p), L); return o
_SRC = {}
def _src(name):
    if name not in _SRC:
        fn = {"head": "heads/Haaland.png", "scream": "cut_haaland_scream.png", "fists": "cut_haaland_fists.png", "messi": "cut_messi.png"}[name]
        L = _trim(Image.open(PH + fn).convert("RGBA"))
        if name == "head":                                                     # the portrait's square bottom: fade it out
            a = np.array(L.getchannel("A")).astype(np.float32); n = int(L.height * 0.22)
            a[-n:] *= np.linspace(1, 0, n)[:, None]; L.putalpha(Image.fromarray(a.astype(np.uint8)))
        _SRC[name] = L
    return _SRC[name]
_CUT = {}
def cut(name, h, sil=False, ol=True):
    key = (name, int(h), sil, ol)
    if key not in _CUT:
        S = _src(name); L = S.resize((max(1, int(S.width * h / S.height)), int(h)), Image.LANCZOS)
        if sil:
            a = np.array(L); a[..., :3] = (16, 18, 24); L = Image.fromarray(a)
        _CUT[key] = outline(padL(L), 5) if ol else padL(L)
    return _CUT[key]
def put(im, L, cx, by, name=None, k=1.0):
    """Paste with its bottom-centre at (cx, by); register the box."""
    if k <= 0.01: return
    if k != 1: L = L.resize((max(1, int(L.width * k)), max(1, int(L.height * k))), Image.BILINEAR)
    x, y = int(cx - L.width / 2), int(by - L.height); im.alpha_composite(L, (x, y))
    if name: reg(name, (x, y, x + L.width, y + L.height))
def fade(L, a):
    if a >= 0.999: return L
    L = L.copy(); L.putalpha(L.getchannel("A").point(lambda v: int(v * max(0, a)))); return L

# ------------------------------------------------------------------ the REAL STILL card (a real photo when Harry adds it, else a labelled slot)
STILLS = REC + "/stills/"
_CRED = None
def still_credit(fn):
    global _CRED
    if _CRED is None:
        p = STILLS + "credits.json"; _CRED = json.load(open(p)) if os.path.exists(p) else {}
    return _CRED.get(fn, "Photo: credit")
SLOTS = {}                                   # filename -> what it should show (filled by scenes, listed for Harry)
def snapshot(im, fn, what, u, dur, tag=None, pos=(1400, 470), rot=-3.0, pw=720, name="snapshot"):
    """A printed snapshot card on top of the scene: white border, the match tag on its bottom strip, a shadow, a slight tilt.
    Pops in (0.25 s) and slides out to the right at the end. With no file yet: a dark slot that says REAL STILL: <what>."""
    SLOTS[fn] = what
    ph = int(pw * 9 / 16); path = STILLS + fn
    if os.path.exists(path):
        P = Image.open(path).convert("RGB"); s = max(pw / P.width, ph / P.height); P = P.resize((int(P.width * s + 1), int(P.height * s + 1)), Image.LANCZOS)
        P = P.crop(((P.width - pw) // 2, (P.height - ph) // 2, (P.width - pw) // 2 + pw, (P.height - ph) // 2 + ph))
    else:
        P = Image.new("RGB", (pw, ph), (36, 40, 48)); d = ImageDraw.Draw(P)
        for x in range(-ph, pw, 28): d.line([(x, ph), (x + ph, 0)], fill=(44, 48, 58), width=10)
        f1 = PX(30); f2 = PB(24); t1 = "REAL STILL"; d.text(((pw - tw(t1, f1)) / 2, ph / 2 - 62), t1, font=f1, fill=YEL)
        words, lines_, cur = what.split(), [], ""
        for wd in words:
            if tw((cur + " " + wd).strip(), f2) > pw - 60: lines_.append(cur); cur = wd
            else: cur = (cur + " " + wd).strip()
        lines_.append(cur)
        for n, ln in enumerate(lines_[:3]): d.text(((pw - tw(ln, f2)) / 2, ph / 2 - 10 + n * 32), ln, font=f2, fill=WHITE)
    bd = 16; bot = 70 if tag else 16
    C = Image.new("RGBA", (pw + 2 * bd, ph + bd + bot), (250, 250, 246, 255)); C.paste(P, (bd, bd)); d = ImageDraw.Draw(C)
    if tag:
        f = PX(28)
        while tw(tag, f) > pw - 40: f = PX(f.size - 2)
        d.text((bd + 20, ph + bd + 16), tag, font=f, fill=INK); d.rectangle([bd, ph + bd + 6, bd + 8, ph + bd + bot - 10], fill=SKYB)
    if os.path.exists(path):
        f = PB(16); c = still_credit(fn); d.text((pw + bd - tw(c, f) - 6, ph + bd - 24), c, font=f, fill=WHITE, stroke_width=2, stroke_fill=INK)
    kin = eout(min(1.0, u / 0.25)); kout = sstep(dur - 0.25, dur, u) if dur - u < 0.25 else 0.0
    s = 1.25 - 0.25 * kin; r = rot + 6 * (1 - kin)
    C = C.resize((int(C.width * s), int(C.height * s)), Image.BILINEAR).rotate(r, expand=True, resample=Image.BICUBIC)
    a = np.array(C)[..., 3]; sa = np.zeros((C.height, C.width, 4), np.uint8); sa[..., 3] = (a * 0.55).astype(np.uint8)
    sh = Image.fromarray(sa).filter(ImageFilter.GaussianBlur(14))
    x = pos[0] - C.width / 2 + eout(kout) * 1400; y = pos[1] - C.height / 2
    im.alpha_composite(sh, (int(x + 14), int(y + 20))); im.alpha_composite(C, (int(x), int(y)))
    if kin >= 1 and kout == 0: reg("label:" + name, (int(x), int(y), int(x + C.width), int(y + C.height)))

# ------------------------------------------------------------------ the top-down pitch (attacking half, goal on the right)
class TopDown:
    """Metres -> pixels. x: 0 = halfway line, 52.5 = goal line. y: -34..34 across. The view (x0..x1) can zoom."""
    def __init__(s, x0=0.0, x1=60.0, cy=560, kind="warm", box=(60, 160, 1860, 1000)):
        s.kind = kind; s.box = box; bw = box[2] - box[0]; s.sc = bw / (x1 - x0); s.x0 = x0; s.cx = box[0]; s.cy = cy
    def p(s, x, y): return (s.cx + (x - s.x0) * s.sc, s.cy + y * s.sc)
    def r(s, m): return m * s.sc
_TD = {}
def topdown_bg(td, dim=1.0):
    """Mown grass in the world's tint + every marking of the attacking half. Cached per view."""
    key = (td.kind, round(td.sc, 3), round(td.x0, 2), td.cy, dim)
    if key in _TD: return _TD[key].copy()
    im = world("cold" if td.kind == "cold" else "warm"); d = ImageDraw.Draw(im)
    gx0, gy0 = td.p(-5, -36); gx1, gy1 = td.p(60, 36)
    g1, g2 = ((40, 96, 60), (46, 108, 66)) if td.kind != "cold" else ((26, 62, 84), (30, 72, 96))
    for i in range(-2, 14):
        a = td.p(i * 5.0, -36)[0]; b = td.p(i * 5.0 + 5, -36)[0]
        d.rectangle([a, gy0, b, gy1], fill=g1 if i % 2 else g2)
    lc = (232, 238, 232) if td.kind != "cold" else (200, 220, 240); lw = max(3, int(td.r(0.22)))
    def L(pts): d.line([td.p(*q) for q in pts], fill=lc, width=lw, joint="curve")
    L([(0, -34), (52.5, -34), (52.5, 34), (0, 34), (0, -34)])
    L([(52.5, -20.16), (36, -20.16), (36, 20.16), (52.5, 20.16)]); L([(52.5, -9.16), (47, -9.16), (47, 9.16), (52.5, 9.16)])
    c = td.p(0, 0); rr = td.r(9.15); d.arc([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], -90, 90, fill=lc, width=lw)
    sp = td.p(41.5, 0); d.ellipse([sp[0] - 5, sp[1] - 5, sp[0] + 5, sp[1] + 5], fill=lc)
    a = math.degrees(math.acos(5.5 / 9.15)); rr = td.r(9.15); d.arc([sp[0] - rr, sp[1] - rr, sp[0] + rr, sp[1] + rr], 180 - a, 180 + a, fill=lc, width=lw)
    g0, g1_ = td.p(52.5, -3.66), td.p(54.2, 3.66); d.rectangle([g0[0], g0[1], g1_[0], g1_[1]], outline=lc, width=lw)
    # outside the pitch: darker
    a_ = np.asarray(im).astype(np.float32); m = np.ones((H, W), np.float32) * 0.55
    y0, y1 = int(max(0, gy0)), int(min(H, gy1)); x0, x1 = int(max(0, td.p(-5, 0)[0])), int(min(W, td.p(52.5, 0)[0] + 6))
    m[y0:y1, :] = 1.0
    yy, xx = np.mgrid[0:H, 0:W]; v = 1 - 0.3 * (((xx - W / 2) / (W / 1.2)) ** 2 + ((yy - H / 2) / (H / 1.1)) ** 2)
    a_[..., :3] *= (m * v * dim)[..., None]
    im = Image.fromarray(np.clip(a_, 0, 255).astype(np.uint8)); _TD[key] = im; return im.copy()

def dot(im, td, x, y, col, label=None, r_m=0.95, ring=0.0, ring_col=WHITE, name=None, lab_col=None, alpha=255):
    d = ImageDraw.Draw(im, "RGBA"); c = td.p(x, y); r = 34 * r_m / 0.95
    d.ellipse([c[0] - r - 4, c[1] - r - 4, c[0] + r + 4, c[1] + r + 4], fill=INK + (alpha,))
    d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=tuple(col) + (alpha,))
    if ring > 0:
        rr = r + 16 + 6 * math.sin(ring * 6); d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], outline=ring_col + (int(255 * min(1, ring)),), width=6)
    if label:
        f = PX(max(18, int(r * 0.95))); w = tw(label, f); d.text((c[0] - w / 2, c[1] - r * 0.62), label, font=f, fill=lab_col or (INK if sum(col) > 400 else WHITE))
    if name: reg("dot:" + name, (c[0] - r, c[1] - r, c[0] + r, c[1] + r))
    return c
def tag_dot(im, td, x, y, t, dy=-2.6, size=30, bg=WHITE, fg=INK, k=1.0, name=None):
    c = td.p(x, y + dy); return tifo(im, t, c[0], c[1], size=size, bg=bg, fg=fg, k=k, name=name, shadow=True)
def glow(im, cx, cy, r, col=YEL, a=1.0):
    if a <= 0.01: return
    s = int(r * 2.4); L = Image.new("RGBA", (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    for i in range(10, 0, -1):
        rr = r * i / 10; al = int(a * 255 * (1 - i / 11) ** 1.4)
        d.ellipse([s / 2 - rr, s / 2 - rr, s / 2 + rr, s / 2 + rr], fill=col + (al,))
    L = L.filter(ImageFilter.GaussianBlur(r * 0.12)); im.alpha_composite(L, (int(cx - s / 2), int(cy - s / 2)))
def arrow(im, a, b, col=WHITE, w=10, head=30, dash=False, k=1.0):
    if k <= 0: return
    b = lerp2(a, b, min(1, k)); d = ImageDraw.Draw(im)
    if dash:
        L = math.hypot(b[0] - a[0], b[1] - a[1]); n = int(L / 30) + 1
        for i in range(n):
            s0, s1 = i * 30 / max(1, L), min(1, (i * 30 + 18) / max(1, L))
            if s0 >= 1: break
            p0, p1 = lerp2(a, b, s0), lerp2(a, b, s1); d.line([p0, p1], fill=INK, width=w + 6); d.line([p0, p1], fill=col, width=w)
    else:
        d.line([a, b], fill=INK, width=w + 6); d.line([a, b], fill=col, width=w)
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    p1 = (b[0] - head * math.cos(ang - 0.5), b[1] - head * math.sin(ang - 0.5)); p2 = (b[0] - head * math.cos(ang + 0.5), b[1] - head * math.sin(ang + 0.5))
    d.polygon([b, p1, p2], fill=col, outline=INK)
def curve(a, c, b, n=24): return [((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]) for t in np.linspace(0, 1, n)]
def polyline(im, pts, k, col=WHITE, w=9, dash=False):
    if k <= 0 or len(pts) < 2: return
    segs = [math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:])]; Lt = sum(segs) * min(1, k); out = [pts[0]]; acc = 0
    for (a, b), s in zip(zip(pts, pts[1:]), segs):
        if acc + s >= Lt: t = (Lt - acc) / max(1e-6, s); out.append(lerp2(a, b, t)); break
        out.append(b); acc += s
    d = ImageDraw.Draw(im)
    if dash:
        for i in range(0, len(out) - 1, 2): d.line([out[i], out[i + 1]], fill=col, width=w)
    else: d.line(out, fill=INK, width=w + 6, joint="curve"); d.line(out, fill=col, width=w, joint="curve")
    return out[-1]
def ball2d(im, c, r=13):
    d = ImageDraw.Draw(im); d.ellipse([c[0] - r - 3, c[1] - r - 3, c[0] + r + 3, c[1] + r + 3], fill=INK); d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=WHITE)
    d.ellipse([c[0] - r * 0.35, c[1] - r * 0.35, c[0] + r * 0.35, c[1] + r * 0.35], fill=(40, 40, 46))
def filings(im, td, hx, hy, defs, k, col=(220, 226, 232)):
    """Iron filings: short dashes all round the defenders, turned toward Haaland (the magnet). k 0..1 grows them in."""
    if k <= 0: return
    d = ImageDraw.Draw(im, "RGBA"); rng = np.random.default_rng(9); H_ = td.p(hx, hy)
    for (dx, dy) in defs:
        for i in range(26):
            ang0 = rng.uniform(0, 2 * math.pi); rr = rng.uniform(1.6, 4.6)
            px, py = dx + rr * math.cos(ang0), dy + rr * math.sin(ang0); c = td.p(px, py)
            a = math.atan2(H_[1] - c[1], H_[0] - c[0]); l = 12 * k
            al = int(230 * k * (1 - (rr - 1.6) / 3.6))
            d.line([(c[0] - l * math.cos(a), c[1] - l * math.sin(a)), (c[0] + l * math.cos(a), c[1] + l * math.sin(a))], fill=col + (al,), width=5)
def beam(im, td, ex, ey, ang, k=1.0, spread=24, length=30, col=YEL):
    """The defender's eye line: a yellow wedge from his eyes."""
    if k <= 0: return
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(L); e = td.p(ex, ey); R = td.r(length) * k
    a0, a1 = math.radians(ang - spread / 2), math.radians(ang + spread / 2)
    pts = [e] + [(e[0] + R * math.cos(a), e[1] + R * math.sin(a)) for a in np.linspace(a0, a1, 20)]
    d.polygon(pts, fill=col + (78,)); d.line([e, (e[0] + R * math.cos(math.radians(ang)), e[1] + R * math.sin(math.radians(ang)))], fill=col + (200,), width=5)
    im.alpha_composite(L)

# ------------------------------------------------------------------ 3D men
KITS = dict(men3d.KITS)
SKIN = (236, 196, 172)
KITS.update({
    "haaland": dict(shirt=SKYB, shorts=(250, 250, 252), socks=SKYB, skin=SKIN, hair=(232, 208, 140), boots=(250, 230, 60)),
    "city": dict(shirt=SKYB, shorts=(250, 250, 252), socks=SKYB, skin=(196, 150, 120), hair=(40, 30, 24), boots=(30, 30, 30)),
    "barca": dict(shirt=BARCA, shorts=BARCA2, socks=BARCA2, skin=(200, 156, 126), hair=(36, 26, 20), boots=(240, 240, 240)),
    "madrid": dict(shirt=MADRID, shorts=MADRID, socks=MADRID, skin=(200, 156, 126), hair=(36, 26, 20), boots=(30, 30, 30)),
    "drogba": dict(shirt=(18, 64, 170), shorts=(18, 64, 170), socks=(245, 245, 245), skin=(110, 72, 52), hair=(20, 16, 14), boots=(250, 250, 250)),
    "ruud": dict(shirt=(210, 16, 40), shorts=(250, 250, 250), socks=(20, 20, 24), skin=(232, 196, 170), hair=(70, 50, 34), boots=(20, 20, 20)),
    "muller": dict(shirt=(214, 0, 40), shorts=(214, 0, 40), socks=(214, 0, 40), skin=(236, 200, 176), hair=(120, 90, 60), boots=(250, 250, 250)),
    "sil": dict(shirt=(16, 18, 24), shorts=(16, 18, 24), socks=(16, 18, 24), skin=(16, 18, 24), hair=(16, 18, 24), boots=(16, 18, 24)),
})
men3d.SHIRT_TXT.update({"haaland": ((22, 40, 80), "9"), "city": ((22, 40, 80), "10"), "barca": ((255, 255, 255), "4"), "madrid": ((30, 30, 40), "4"),
                        "drogba": ((255, 255, 255), "11"), "ruud": ((255, 255, 255), "10"), "muller": ((255, 255, 255), "25")})
STAND = pose(pitch=2, Lf=4, Lab=5, Rf=-4, Rab=5, aLf=6, aLab=12, aLe=-14, aRf=6, aRab=12, aRe=-14)
READY = pose(pitch=10, Lf=14, Lab=8, Lk=22, Rf=10, Rab=8, Rk=24, aLf=16, aLab=20, aLe=-30, aRf=16, aRab=20, aRe=-30)
HEAD_UP = pose(pitch=-14, Lf=-6, Lk=30, Rf=-24, Rk=60, aLf=40, aLab=40, aLe=-30, aRf=40, aRab=40, aRe=-30, air=0.25)
SKY = {"warm": ((26, 12, 10), (84, 34, 20)), "cold": ((6, 12, 26), (26, 50, 90)), "dark": ((4, 6, 10), (12, 16, 24))}
def cam16(eye, look, foc=1400, cy=560, Wd=W, Hd=H):
    fov = 2 * math.degrees(math.atan((Wd / 2) / foc)); return Cam(eye, look, fov=fov, W=Wd, H=Hd, cy=cy)
def scene3d(cam, men, balls=(), kind="warm", size=None, net=True):
    Wd, Hd = size or (W, H); im = Image.new("RGB", (Wd, Hd)); pitch3d(im, cam, gx=0.0, sky=SKY[kind]); goal3d(im, cam, gx=0.0, net=net)
    im = im.convert("RGBA")
    if men: draw_men7(im, cam, men)
    for b in balls: draw_ball(im, cam, b)
    return grade(im, kind, 0.55)
def man(kit, pose_, x, z, yaw=0.0): return (skeleton7(pose_, (x, z), yaw=yaw), KITS[kit], kit)
def runner(kit, t, x, z, yaw=0.0, f=1.5): return man(kit, run_pose(t, f), x, z, yaw)

# ------------------------------------------------------------------ the overlap check (16:9)
def overlaps():
    """Pairs of drawn things that touch and must not: two labels, a label on a head, anything outside the title-safe area."""
    out = []; ks = list(BOX.items())
    for i, (a, A) in enumerate(ks):
        if a.startswith(("label:", "cap", "bar", "tile")) and (A[0] < SAFE[0] - 2 or A[2] > SAFE[2] + 2 or A[1] < 30 or A[3] > SAFE[3] + 2):
            out.append((a, "OUTSIDE SAFE"))
        for b, B in ks[i + 1:]:
            if a.split(":")[0] in ("dot", "body", "fx") and b.split(":")[0] in ("dot", "body", "fx"): continue
            if not (a.startswith(("label:", "cap", "bar", "tile")) or b.startswith(("label:", "cap", "bar", "tile"))): continue
            if a.startswith("body:") or b.startswith("body:"): continue
            ix = min(A[2], B[2]) - max(A[0], B[0]); iy = min(A[3], B[3]) - max(A[1], B[1])
            if ix > 4 and iy > 4: out.append((a, b))
    return out
