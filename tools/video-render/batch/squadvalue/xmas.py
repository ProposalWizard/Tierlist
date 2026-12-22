"""Christmas version of the squad value video (Mikey, 22 Dec 2026): put "xmas": true in the list. The layout and timing stay locked;
this only adds: deep green background, falling snow, snow that settles on each row as it lands, fairy lights that blink on the beat,
Santa hats on the two crests, a snow drift at the bottom and sleigh bells (made here, no samples)."""
import math, random, numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 1080, 1920
NO_TOT = False   # the cover draws the snow on its own total boxes
SNOW = (250, 253, 255, 255)
def cap(w, seed, up=9, dip=9):
    """A lumpy strip of snow w px wide; its flat line (the bar's top edge) sits at y = up."""
    S = 3; r = random.Random(seed); im = Image.new("RGBA", (w * S, (up + dip + 8) * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); n = max(4, w // 34)
    ph = [r.random() * 6.3 for _ in range(4)]
    top = lambda x: up - (up - 1) * min(1, x / 16, (w - x) / 16) ** .5 * (0.72 + 0.28 * math.sin(x / 41 + ph[0]) * math.sin(x / 17 + ph[1]))
    bot = lambda x: up + 3 + (dip - 3) * max(0, math.sin(x / 13 + ph[2]) * 0.6 + math.sin(x / 29 + ph[3]) * 0.5)
    xs = range(0, w + 1, 2); d.polygon([(x * S, top(x) * S) for x in xs] + [(x * S, (bot(x) + 2) * S) for x in reversed(xs)], fill=(176, 205, 226, 255))
    d.polygon([(x * S, top(x) * S) for x in xs] + [(x * S, bot(x) * S) for x in reversed(xs)], fill=SNOW)
    return im.resize((w, up + dip + 8), Image.LANCZOS)
ROWCAPS = [cap(772, i) for i in range(11)]; TITLECAP = cap(752, 50, 10, 8); TOTCAPS = [cap(308, 60, 13, 12), cap(308, 61, 13, 12)]
def put_cap(im, c, x, y, up, k):
    if k <= 0: return
    if k < 1: c = c.copy(); c.putalpha(c.getchannel("A").point(lambda v: int(v * k)))
    im.alpha_composite(c, (int(x), int(y - up - (1 - k) * 14)))
def _flakes(n, seed, r0, r1, v0, v1):
    r = random.Random(seed); return [(r.random() * W, r.random() * (H + 60), r0 + (r1 - r0) * r.random(), v0 + (v1 - v0) * r.random(), 12 + 26 * r.random(), .5 + r.random(), r.random() * 6.3) for _ in range(n)]
SPR = {}
def dot(r, a):
    k = (round(r * 2), a)
    if k not in SPR:
        s = int(r * 2 + 8); im = Image.new("L", (s * 4, s * 4), 0); ImageDraw.Draw(im).ellipse([(s / 2 - r) * 4, (s / 2 - r) * 4, (s / 2 + r) * 4, (s / 2 + r) * 4], fill=a)
        o = Image.new("RGBA", (s, s), (255, 255, 255, 0)); o.putalpha(im.resize((s, s), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.8 if r < 6 else 1.6))); SPR[k] = o
    return SPR[k]
BACK = _flakes(230, 1, 2, 6.5, 90, 190); FRONT = _flakes(34, 2, 4, 8, 210, 330)
def snow(im, T, front):
    for x, y, r, v, a, f, p in (FRONT if front else BACK):
        s = dot(r, 200 if front else 215); yy = (y + v * T) % (H + 60) - 30; xx = (x + a * math.sin(f * T + p)) % W
        px, py = int(xx), int(yy); q = Image.new("RGBA", s.size, (0, 0, 0, 0))
        if 0 <= px <= W - s.width and 0 <= py <= H - s.height: im.alpha_composite(s, (px, py))
def hat(flip):
    S = 4; im = Image.new("RGBA", (120 * S, 96 * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); P = lambda pts: [(x * S, y * S) for x, y in pts]
    d.polygon(P([(16, 74), (22, 48), (38, 24), (60, 12), (82, 16), (102, 36), (110, 56), (98, 54), (90, 44), (96, 74)]), fill=(206, 22, 36, 255))
    d.polygon(P([(78, 22), (102, 36), (110, 56), (98, 54), (88, 40)]), fill=(160, 12, 26, 255))
    d.rounded_rectangle([8 * S, 68 * S, 104 * S, 90 * S], radius=11 * S, fill=SNOW); d.ellipse([94 * S, 48 * S, 118 * S, 72 * S], fill=SNOW)
    im = im.resize((98, 78), Image.LANCZOS)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    return im.rotate(-14 if flip else 14, Image.BICUBIC, expand=True)
def _drift():
    S = 2; im = Image.new("RGBA", (W * S, 190 * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for col, b, a1, p in (((196, 220, 236, 255), 118, 22, .4), (SNOW, 142, 18, 2.2)):
        f = lambda x: b - 62 * (abs(x - W / 2) / (W / 2)) ** 2.4 + a1 * .5 * math.sin(x / 120 + p) + 6 * math.sin(x / 43 + p)
        d.polygon([(x * S, f(x) * S) for x in range(0, W + 1, 4)] + [(W * S, 190 * S), (0, 190 * S)], fill=col)
    return im.resize((W, 190), Image.LANCZOS)
DRIFT = _drift(); HATS = (hat(True), hat(False)); COL = [(255, 70, 60), (255, 208, 60), (90, 220, 120), (90, 180, 255)]
def _lights():
    base = Image.new("RGBA", (W, 190), (0, 0, 0, 0)); d = ImageDraw.Draw(base); pts = []; prev = None
    for x in range(0, W + 1, 4):
        u = (x % 360) / 360; y = 8 + 56 * 4 * u * (1 - u)
        if prev: d.line([prev, (x, y)], fill=(12, 40, 26, 255), width=5)
        prev = (x, y)
    for i in range(18):
        x = 30 + 60 * i; u = (x % 360) / 360; pts.append((x, 8 + 56 * 4 * u * (1 - u)))
    return base, pts
WIRE, BULBS = _lights(); GL = {}
def bulb(c, on):
    if (c, on) not in GL:
        o = Image.new("RGBA", (120, 120), (0, 0, 0, 0)); rgb = COL[c]
        if on: ImageDraw.Draw(o).ellipse([36, 42, 84, 90], fill=rgb + (190,)); o = o.filter(ImageFilter.GaussianBlur(11))
        b = Image.new("RGBA", (480, 480), (0, 0, 0, 0)); d = ImageDraw.Draw(b); dim = rgb if on else tuple(int(v * .5) for v in rgb)
        d.rounded_rectangle([216, 176, 264, 216], 8, fill=(12, 40, 26, 255)); d.ellipse([196, 204, 284, 324], fill=dim + (255,))
        if on: d.ellipse([214, 226, 240, 262], fill=(255, 255, 255, 220))
        o.alpha_composite(b.resize((120, 120), Image.LANCZOS)); GL[(c, on)] = o
    return GL[(c, on)]
def behind(im, T, B):
    snow(im, T, False); im.alpha_composite(DRIFT, (0, H - 190)); im.alpha_composite(WIRE, (0, 0)); k = int(T / B)
    for i, (x, y) in enumerate(BULBS):
        s = bulb(i % 4, (i + k) % 2 == 0); X, Y = int(x - 60), int(y - 46); cx, cy = max(0, -X), max(0, -Y)
        s = s.crop((cx, cy, min(120, W - X), 120)); im.alpha_composite(s, (max(0, X), max(0, Y)))
def cover_top(im, B):
    """The cover wipes the header, so the lights and some snow go back on its top 440 px."""
    top = Image.new("RGBA", (W, H), (0, 0, 0, 0)); behind(top, 11.0, B); im.alpha_composite(top.crop((0, 0, W, 440)), (0, 0))
def hats(im):
    im.alpha_composite(HATS[0], (int(W / 2 - 58 - 74), 50)); im.alpha_composite(HATS[1], (int(W / 2 + 58 - 42), 50))
def front(im, T, start, fill, yc, last):
    for i in range(11): put_cap(im, ROWCAPS[i], 154, yc(i) - 31, 9, min(1, max(0, (T - start[i] - fill * .9) / .35)))
    put_cap(im, TITLECAP, 164, 356, 10, 1)
    if not NO_TOT:
        for c, x in zip(TOTCAPS, (206, 566)): put_cap(im, c, x, yc(11) + 4, 13, min(1, max(0, (T - last) / .35)))
    hats(im); snow(im, T, True)
def bells(SR, total, B):
    """Sleigh bells on every half beat: high metallic partials with a fast shimmer, louder on the beat."""
    out = np.zeros(int(total * SR), np.float32); t = np.arange(int(.22 * SR)) / SR; r = np.random.default_rng(3)
    for n in range(int(total / (B / 2))):
        s = np.zeros_like(t)
        for f in r.uniform(4200, 9500, 14): j = r.uniform(0, .018); s += np.where(t > j, np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-(t - j) / .045), 0)
        i = int(n * B / 2 * SR); m = min(len(s), len(out) - i); out[i:i + m] += (s[:m] * (.030 if n % 2 == 0 else .016)).astype(np.float32)
    return out
