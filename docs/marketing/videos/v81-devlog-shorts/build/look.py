"""v81 look: everything drawn on top of the real game pictures (captions, tags, ring, arrow, cards, end card).
1080 x 1920, 30 fps. Anything that must be read stays inside x 64-940, y 270-1420 (FACT-KIB-019)."""
import functools, glob, os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS = 1080, 1920, 30
ROOT = "/home/user/Tierlist/"; RECS = ROOT + ".recordings/"
SAFE = (64, 270, 940, 1420)
RED, GREEN, YEL, WHITE, INK, GREY = (255, 59, 48), (53, 208, 127), (255, 225, 77), (255, 255, 255), (11, 15, 20), (176, 186, 198)


@functools.lru_cache(None)
def F(name, size):
    return ImageFont.truetype(f"{RECS}fonts/Poppins-{name}.ttf", size)


# ------------------------------------------------------------ easing
def clip01(x): return max(0.0, min(1.0, x))
def ease(x): x = clip01(x); return x * x * (3 - 2 * x)
def out(x): x = clip01(x); return 1 - (1 - x) ** 3
def pop(x):
    x = clip01(x); s = 1.9; return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2


# ------------------------------------------------------------ sprites
class Sprite:
    def __init__(self, im):
        a = np.asarray(im.convert("RGBA")); self.rgb = a[..., :3].copy(); self.a = a[..., 3].astype(np.float32) / 255; self.h, self.w = self.a.shape


def paste(fr, sp, x, y, scale=1.0, alpha=1.0, anchor="tl"):
    """anchor tl = x,y is the top left; c = the centre"""
    if alpha <= 0.004 or scale <= 0.02: return
    rgb, a = sp.rgb, sp.a
    if abs(scale - 1) > 1e-3:
        sz = (max(1, round(sp.w * scale)), max(1, round(sp.h * scale))); it = cv2.INTER_AREA if scale < 1 else cv2.INTER_LINEAR
        rgb = cv2.resize(rgb, sz, interpolation=it); a = cv2.resize(a, sz, interpolation=it)
    h, w = a.shape
    if anchor == "c": x -= w / 2; y -= h / 2
    x, y = int(round(x)), int(round(y)); x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0: return
    m = (a[y0 - y:y1 - y, x0 - x:x1 - x] * alpha)[..., None]; r = fr[y0:y1, x0:x1]
    fr[y0:y1, x0:x1] = (rgb[y0 - y:y1 - y, x0 - x:x1 - x] * m + r * (1 - m) + 0.5).astype(np.uint8)


def words_of(line):
    """'My own *team-mates*' -> [(word, lit)]"""
    o, lit = [], False
    for w in line.split():
        if w.startswith("*"): lit = True; w = w[1:]
        end = w.rstrip(",.?!").endswith("*"); w = w.replace("*", ""); o.append((w, lit))
        if end: lit = False
    return o


@functools.lru_cache(None)
def caption(text, size=74, maxw=830, weight="ExtraBold"):
    f = F(weight, size); ws = words_of(text); sp = f.getlength(" ")
    wid = [f.getlength(w) for w, _ in ws]; best = None; n = len(ws)
    full = sum(wid) + sp * (n - 1)
    if full <= maxw: lines = [ws]
    else:   # two lines, as even as they can be
        for k in range(1, n):
            a, b = sum(wid[:k]) + sp * (k - 1), sum(wid[k:]) + sp * (n - k - 1)
            if best is None or max(a, b) < best[0]: best = (max(a, b), k)
        lines = [ws[:best[1]], ws[best[1]:]]
        if best[0] > maxw: return caption(text, int(size * maxw / best[0]) - 1, maxw, weight)
    lh = int(size * 1.16); pad = 34; st = max(5, size // 9)
    tw = max(sum(f.getlength(w) for w, _ in l) + sp * (len(l) - 1) for l in lines); IW, IH = int(tw) + 2 * pad, lh * len(lines) + 2 * pad
    sh = Image.new("L", (IW, IH)); im = Image.new("RGBA", (IW, IH)); ds, d = ImageDraw.Draw(sh), ImageDraw.Draw(im); spots = []
    for i, l in enumerate(lines):
        x = (IW - (sum(f.getlength(w) for w, _ in l) + sp * (len(l) - 1))) / 2; y = pad + i * lh - size * 0.12
        for w, lit in l: spots.append((x, y, w, lit)); x += f.getlength(w) + sp
    for x, y, w, _ in spots: ds.text((x, y + 7), w, font=f, fill=190, stroke_width=st)
    blk = Image.new("RGBA", (IW, IH), INK + (0,)); blk.putalpha(sh.filter(ImageFilter.GaussianBlur(9))); im = blk; d = ImageDraw.Draw(im)
    for x, y, w, _ in spots: d.text((x, y), w, font=f, fill=INK + (255,), stroke_width=st, stroke_fill=INK + (255,))
    for x, y, w, lit in spots: d.text((x, y), w, font=f, fill=(YEL if lit else WHITE) + (255,))
    return Sprite(im)


def shadowed(im, r=10, dy=6, a=120, pad=26):
    o = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad)); m = Image.new("L", o.size); m.paste(im.getchannel("A").point(lambda v: v * a // 255), (pad, pad + dy))
    s = Image.new("RGBA", o.size, (0, 0, 0, 0)); s.putalpha(m.filter(ImageFilter.GaussianBlur(r))); o.alpha_composite(s); o.alpha_composite(im, (pad, pad)); return o


def emoji(ch, size):
    f = ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf", 109); im = Image.new("RGBA", (140, 140)); ImageDraw.Draw(im).text((2, 2), ch, font=f, embedded_color=True)
    im = im.crop(im.getbbox()); return im.resize((int(size * im.width / im.height), size), Image.LANCZOS)


@functools.lru_cache(None)
def day_chip(day, ask="what should I fix next?"):
    """the fixed top line: the day, and the question the series asks (RUL-KIB-009)"""
    f, g = F("ExtraBold", 40), F("SemiBold", 31); t = f"DAY {day}"; w1 = int(f.getlength(t)) + 44; w2 = int(g.getlength(ask)); h = 64
    im = Image.new("RGBA", (w1 + 20 + w2 + 56, h + 8)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w1 + 20 + w2 + 54, h], 32, fill=INK + (205,)); d.rounded_rectangle([0, 0, w1, h], 32, fill=WHITE + (255,))
    d.text((22, 2), t, font=f, fill=INK + (255,)); d.text((w1 + 16, 9), ask, font=g, fill=WHITE + (255,))
    e = emoji("\U0001F447", 34); im.alpha_composite(e, (w1 + 20 + w2 + 8, 15)); return Sprite(shadowed(im, 8, 4, 90, 16))


@functools.lru_cache(None)
def tag(kind, date):
    """BEFORE / NOW with its date"""
    f, g = F("ExtraBold", 40), F("SemiBold", 32); c = RED if kind == "BEFORE" else GREEN; w1 = int(f.getlength(kind)) + 44; w2 = int(g.getlength(date)) + 38; h = 62
    im = Image.new("RGBA", (w1 + w2, h)); d = ImageDraw.Draw(im); d.rounded_rectangle([0, 0, w1 + w2 - 1, h - 1], 16, fill=INK + (225,))
    d.rounded_rectangle([0, 0, w1, h - 1], 16, fill=c + (255,)); d.rectangle([w1 - 18, 0, w1, h - 1], fill=c + (255,))
    d.text((22, 1), kind, font=f, fill=(WHITE if kind == "BEFORE" else INK) + (255,)); d.text((w1 + 17, 8), date, font=g, fill=WHITE + (255,)); return Sprite(shadowed(im, 9, 5, 110, 20))


@functools.lru_cache(None)
def illo(why="old bug put back"):
    f, g = F("Bold", 25), F("Medium", 25); a, b = "ILLUSTRATION", why; w1 = int(f.getlength(a)); w2 = int(g.getlength(b)) if b else 0; h = 44; w = w1 + (w2 + 12 if b else 0) + 30
    im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im); d.rounded_rectangle([0, 0, w - 1, h - 1], 12, fill=INK + (215,), outline=WHITE + (200,), width=2)
    d.text((15, 3), a, font=f, fill=YEL + (255,)); d.text((15 + w1 + 12, 3), b, font=g, fill=WHITE + (255,)); return Sprite(shadowed(im, 7, 4, 90, 16))


@functools.lru_cache(None)
def note(t="that version, run again"):
    """the plain line under a tag, for real footage of an old version of the game"""
    g = F("SemiBold", 27); w, h = int(g.getlength(t)) + 32, 46; im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im); d.rounded_rectangle([0, 0, w - 1, h - 1], 12, fill=INK + (225,)); d.text((16, 3), t, font=g, fill=WHITE + (255,)); return Sprite(shadowed(im, 7, 4, 90, 16))


def cover(fr, y, a=1.0):
    """plain dark ground above y, for the caption: while the camera moves, the phone's own words slide under it and never under a caption"""
    y = int(y)
    if a <= .01 or y <= 0: return fr
    k = np.clip((y + 26 - np.arange(y + 26)) / 26, 0, 1)[:, None, None] * a; fr[:y + 26] = (fr[:y + 26] * (1 - k) + np.array((9, 12, 20)) * k).astype(np.uint8); return fr


def phone(fr, cam, h=844):
    """the edge of the phone, when the whole screen is in the picture"""
    if cam[2] > 2.74: return fr
    (x0, y0), (x1, y1) = at(cam, 0, 0), at(cam, 390, h); k = 4; m = Image.new("L", (W // k, H // k)); r = 34 * cam[2] / k; d = ImageDraw.Draw(m); d.rounded_rectangle([x0 / k, y0 / k, x1 / k, y1 / k], r, fill=255)
    a = cv2.resize(np.asarray(m), (W, H), interpolation=cv2.INTER_LINEAR)[:, :, None] / 255.0; fr[:] = (fr * a + np.array((9, 12, 20)) * (1 - a)).astype(np.uint8)
    im = Image.new("RGBA", (W, H)); ImageDraw.Draw(im).rounded_rectangle([x0, y0, x1, y1], 34 * cam[2], outline=(108, 120, 140, 255), width=5); q = np.asarray(im); b = q[:, :, 3:] / 255.0; fr[:] = (fr * (1 - b) + q[:, :, :3] * b).astype(np.uint8); return fr


# ------------------------------------------------------------ ring, arrow, light
def _poly(fr, pts, col, th):
    cv2.polylines(fr, [np.round(np.asarray(pts) * 16).astype(np.int32)], False, col, int(th), cv2.LINE_AA, 4)


def ring(fr, cx, cy, rx, ry=None, p=1.0, th=13, col=RED):
    """a drawn-on ring; p 0-1 is how much of it is there"""
    ry = ry or rx
    if p <= 0: return
    n = max(2, int(150 * clip01(p))); a = np.radians(-118 + np.arange(n) * (378 / 149)); g = 1 + 0.035 * np.sin(a * 1.5 + 0.6) + 0.02 * np.linspace(0, 1, 150)[:n]
    pts = np.stack([cx + rx * g * np.cos(a), cy + ry * g * np.sin(a)], 1); _poly(fr, pts, WHITE, th + 9); _poly(fr, pts, col, th)


def arrow(fr, x0, y0, x1, y1, p=1.0, th=15, head=44, col=RED):
    if p <= 0.02: return
    a, b = np.array([x0, y0], float), np.array([x1, y1], float); L = np.linalg.norm(b - a); u = (b - a) / L; n = np.array([-u[1], u[0]]); L *= clip01(p); tip = a + u * L; hd = min(head, L * 0.8); neck = tip - u * hd * 0.82
    for c, t, g in ((WHITE, th + 9, 7), (col, th, 0)):
        _poly(fr, [a, neck], c, t); tri = np.array([tip + u * g * 1.7, neck + n * (hd * 0.62 + g) - u * g * 0.6, neck - n * (hd * 0.62 + g) - u * g * 0.6])
        cv2.fillPoly(fr, [np.round(tri * 16).astype(np.int32)], c, cv2.LINE_AA, 4)


def dashed(fr, x0, y0, x1, y1, p=1.0, th=7, dash=20, gap=16, col=WHITE):
    a, b = np.array([x0, y0], float), np.array([x1, y1], float); L = np.linalg.norm(b - a); u = (b - a) / max(L, 1e-6); s = 0
    while s < L * clip01(p): _poly(fr, [a + u * s, a + u * min(L * clip01(p), s + dash)], INK, th + 6); s += dash + gap
    s = 0
    while s < L * clip01(p): _poly(fr, [a + u * s, a + u * min(L * clip01(p), s + dash)], col, th); s += dash + gap


def light(fr, spots, k=1.0, dark=0.5):
    """darken everything but the spots [(x, y, r)]"""
    if k <= 0.01: return fr
    q = 8; m = np.zeros((H // q, W // q), np.float32)
    for x, y, r in spots: cv2.circle(m, (int(x / q), int(y / q)), max(1, int(r / q)), 1.0, -1)
    m = cv2.resize(cv2.GaussianBlur(m, (0, 0), 10), (W, H), interpolation=cv2.INTER_LINEAR); g = 1 - k * (1 - dark) * (1 - m); return (fr * g[..., None]).astype(np.uint8)


def dim_blur(fr, dark=0.42, r=16):
    s = cv2.resize(fr, (W // 4, H // 4), interpolation=cv2.INTER_AREA); s = cv2.GaussianBlur(s, (0, 0), r / 4); return (cv2.resize(s, (W, H), interpolation=cv2.INTER_CUBIC) * dark).clip(0, 255).astype(np.uint8)


# ------------------------------------------------------------ text blocks and cards
@functools.lru_cache(None)
def text(t, size, col=WHITE, weight="ExtraBold", stroke=0, shadow=True):
    f = F(weight, size); w = int(f.getlength(t)) + 2 * stroke + 8; h = int(size * 1.5) + 2 * stroke; im = Image.new("RGBA", (w, h)); ImageDraw.Draw(im).text((4 + stroke, stroke), t, font=f, fill=col + (255,), stroke_width=stroke, stroke_fill=INK + (255,))
    return Sprite(shadowed(im, 9, 5, 150, 22) if shadow else im)


def panel(w, h, r=34, fill=(17, 22, 29, 244), edge=(255, 255, 255, 40)):
    im = Image.new("RGBA", (w * 2, h * 2)); ImageDraw.Draw(im).rounded_rectangle([2, 2, w * 2 - 3, h * 2 - 3], r * 2, fill=fill, outline=edge, width=4); return im.resize((w, h), Image.LANCZOS)


def mark(ok, size=84):
    k = 4; s = size * k; im = Image.new("RGBA", (s, s)); d = ImageDraw.Draw(im); d.rounded_rectangle([0, 0, s - 1, s - 1], s // 4, fill=(GREEN if ok else RED) + (255,)); w = s // 9
    pts = [(s * .25, s * .53), (s * .43, s * .71), (s * .76, s * .32)] if ok else None
    if ok: d.line(pts, fill=INK + (255,), width=w, joint="curve")
    else: d.line([(s * .29, s * .29), (s * .71, s * .71)], fill=WHITE + (255,), width=w); d.line([(s * .71, s * .29), (s * .29, s * .71)], fill=WHITE + (255,), width=w)
    return im.resize((size, size), Image.LANCZOS)


@functools.lru_cache(None)
def logo(size=74, icon=128):
    sys.path.insert(0, ROOT + "docs/marketing/statics"); import kit2   # the one true logo, never redrawn (RUL-KIB-012)
    im = Image.new("RGBA", (1080, 260)); kit2.brand_big(im, y=50, icon=icon, cx=540, size=size); return Sprite(im)


@functools.lru_cache(None)
def with_emoji(ch, t, size, col=WHITE, weight="SemiBold", after=False):
    f = F(weight, size); e = emoji(ch, int(size * 1.05)); w = int(f.getlength(t)); im = Image.new("RGBA", (w + e.width + 22, int(size * 1.6))); d = ImageDraw.Draw(im); ey = int(size * 0.28)
    if after: d.text((0, 0), t, font=f, fill=col + (255,)); im.alpha_composite(e, (w + 14, ey))
    else: im.alpha_composite(e, (0, ey)); d.text((e.width + 14, 0), t, font=f, fill=col + (255,))
    return Sprite(im)


@functools.lru_cache(None)
def pill(t="knowitball.co.uk", size=50):
    f = F("ExtraBold", size); w = int(f.getlength(t)) + 92; im = Image.new("RGBA", (w, 92)); d = ImageDraw.Draw(im); d.rounded_rectangle([0, 0, w - 1, 91], 46, fill=GREEN + (255,)); d.text((46, 8), t, font=f, fill=INK + (255,)); return Sprite(im)


CX = (SAFE[0] + SAFE[2]) // 2   # the middle of the safe box (the right side holds the like and share buttons)


def end_card(fr, u, like, q=("WHAT SHOULD", "I FIX", "NEXT?")):
    """u = seconds since the card came up. The question is the picture; the Discord comes straight after it (RUL-KIB-009)."""
    paste(fr, logo(), CX - 540, 232, alpha=out(u / 0.25))
    for i, s in enumerate(q):
        k = u - 0.05 - i * 0.12
        if k > 0: paste(fr, text(s, 116, YEL if i == len(q) - 1 else WHITE, "Black", 8), CX, 560 + i * 128, 0.8 + 0.2 * pop(k / 0.25), out(k / 0.12), "c")
    k = u - 0.5
    if k > 0:
        a = out(k / 0.25)
        paste(fr, with_emoji("\U0001F447", "Tell me in the comments", 42, after=True), CX, 930, alpha=a, anchor="c")
        paste(fr, text("Join the Discord", 70, WHITE, "ExtraBold", 0, False), CX, 1056, alpha=a, anchor="c"); paste(fr, text("discord.gg/4kvXDZRBnh", 44, YEL, "SemiBold", 0, False), CX, 1128, alpha=a, anchor="c")
        paste(fr, pill(), CX, 1240, alpha=a, anchor="c"); paste(fr, with_emoji("\u2764\ufe0f", like, 40), CX, 1348, alpha=a, anchor="c")


# ------------------------------------------------------------ real game pictures
class Clip:
    """frames f0000.jpg... cut from the phone page. ox, oy = where the cut starts on the phone (css px), ss = picture px per css px"""
    def __init__(self, d, ox, oy, ss):
        self.f = sorted(glob.glob(d + "/f*.jpg")); self.ox, self.oy, self.ss = ox, oy, ss; self.c = {}
        if not self.f: raise SystemExit("no footage in " + d)

    def __len__(self): return len(self.f)

    def img(self, i, small):
        i = max(0, min(len(self.f) - 1, int(i + 1e-3))); k = (i, small)   # 1e-3: 38.99999 is picture 39, or the ball stutters
        if k not in self.c:
            if len(self.c) > 5: self.c.pop(next(iter(self.c)))
            im = cv2.cvtColor(cv2.imread(self.f[i]), cv2.COLOR_BGR2RGB)
            if small: im = cv2.resize(im, None, fx=0.6, fy=0.6, interpolation=cv2.INTER_AREA)
            self.c[k] = im
        return self.c[k]

    def view(self, i, cam):
        """cam = (cx, cy, s): the css point in the middle of the picture, and px per css px"""
        cx, cy, s = cam; small = s / self.ss < 0.6; ss = self.ss * (0.6 if small else 1); im = self.img(i, small); k = s / ss
        M = np.float32([[k, 0, (self.ox - cx) * s + W / 2 + (k - 1) / 2], [0, k, (self.oy - cy) * s + H / 2 + (k - 1) / 2]])
        return cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_LINEAR if k <= 1 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def at(cam, x, y):
    cx, cy, s = cam; return (x - cx) * s + W / 2, (y - cy) * s + H / 2


def mix(a, b, p):
    p = ease(p); return (a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, float(np.exp(np.log(a[2]) + (np.log(b[2]) - np.log(a[2])) * p)))
