"""v87 version 2's look (Harry, 31 Dec: "the cuts seem a bit flatter on this vid, not as many cutouts relevant, same backgrounds consistently, feels rushed"):
a different background for every person and club, the man being talked about cut out over it, both moving at different speeds, and each pundit's words landing as he says them."""
import functools, math, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
from kit32 import W, H, PX, SAFE, eout, reg, YEL, RED, WHITE, GREEN
import kit32 as KT
CUT = "/dev/shm/r2/cut/"; RAW = "/dev/shm/r2/raw/"; PH = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + "/../../../../../.recordings/v86-poch-turnaround/photos") + "/"
BW, BH = 2120, 1192; INK = (14, 17, 22)
def _font(n):
    for r, ds, fs in os.walk(os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + "/../../../../..")):
        ds[:] = [x for x in ds if x != "node_modules"]
        if n in fs: return os.path.join(r, n)
LI, BO = _font("Montserrat-Light.ttf"), _font("Montserrat-ExtraBold.ttf")
def _lerp(a, b, k): return np.array(a, np.float32) * (1 - k) + np.array(b, np.float32) * k
def _open(f): return Image.open(f if f[0] == "/" else PH + f if os.path.exists(PH + f) else RAW + f).convert("RGB")
@functools.lru_cache(20)
def bg(kind):
    """'duo|photo|dark|light' = a real photo in two inks, soft · 'rays|a|b' = studio light · 'stripes|a|b|n' = a club's shirt · 'lozenge|a|b' · 'paper' · 'board'"""
    k, *a = kind.split("|"); col = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)); yy, xx = np.mgrid[0:BH, 0:BW].astype(np.float32); vig = 1 - .55 * (((xx / BW - .5) ** 2 + (yy / BH - .5) ** 2) * 1.9)[..., None]
    if k == "duo":
        m = _open(a[0]); s = max(BW / m.width, BH / m.height); m = m.resize((int(m.width * s) + 1, int(m.height * s) + 1), Image.LANCZOS); m = m.crop(((m.width - BW) // 2, (m.height - BH) // 2, (m.width - BW) // 2 + BW, (m.height - BH) // 2 + BH)).filter(ImageFilter.GaussianBlur(7)); g = np.asarray(m.convert("L"), np.float32) / 255; g = np.clip((g - np.percentile(g, 3)) / (np.percentile(g, 97) - np.percentile(g, 3) + 1e-3), 0, 1); g = g ** 1.15
        dots = ((np.sin((xx + yy) * .33) * np.sin((xx - yy) * .33)) > (1 - 2 * g)).astype(np.float32); g = (.8 * g + .2 * dots)[..., None]; o = _lerp(col(a[1]), col(a[2]), g)
    elif k == "rays":
        ang = np.arctan2(yy - BH * 1.15, xx - BW * .5); r = .5 + .5 * np.sin(ang * 34); r = np.clip((r - .5) * 5 + .5, 0, 1); d = np.clip(1 - np.hypot((xx - BW * .62) / BW, (yy - BH * .5) / BH), 0, 1); o = _lerp(col(a[0]), col(a[1]), (np.clip(.16 + .84 * d ** 1.6, 0, 1) * (.72 + .28 * r))[..., None])
    elif k == "stripes":
        n = float(a[2]); s = np.clip(np.sin((xx + yy * .18) / BW * math.pi * 2 * n) * 9 + .5, 0, 1); wave = 1 + .10 * np.sin(xx / 90 + yy / 240) + .06 * np.sin(yy / 37 + xx / 400); o = _lerp(col(a[0]), col(a[1]), s[..., None]) * wave[..., None]
    elif k == "lozenge":
        u, v = (xx * .5 + yy) / 120, (xx * .5 - yy) / 120; o = _lerp(col(a[0]), col(a[1]), ((np.floor(u) + np.floor(v)) % 2)[..., None])
    elif k == "paper":
        rng = np.random.default_rng(4); o = np.full((BH, BW, 3), (226, 219, 202), np.float32); im = Image.fromarray(o.astype(np.uint8)); d = ImageDraw.Draw(im)
        for cx in range(7):
            x = 40 + cx * 300
            for j in range(48):
                if rng.random() > .1: d.rectangle([x, 60 + j * 23, x + 262 - int(rng.random() * 70 * (j % 6 == 5)), 60 + j * 23 + 8], fill=(204, 196, 178))
        o = np.asarray(im.filter(ImageFilter.GaussianBlur(1.2)), np.float32) + rng.normal(0, 4, (BH, BW, 1)); vig = 1 - .5 * (1 - vig)
    elif k == "board":
        im = Image.new("RGB", (BW, BH), (24, 92, 62)); d = ImageDraw.Draw(im); L = (214, 232, 220)
        for i in range(0, 12, 2): d.rectangle([i * BW // 12, 0, (i + 1) * BW // 12, BH], fill=(28, 101, 69))
        x0, y0, x1, y1 = 150, 190, BW - 150, BH - 60; d.rectangle([x0, y0, x1, y1], outline=L, width=6); d.line([(BW // 2, y0), (BW // 2, y1)], fill=L, width=6); d.ellipse([BW // 2 - 140, (y0 + y1) // 2 - 140, BW // 2 + 140, (y0 + y1) // 2 + 140], outline=L, width=6); d.rectangle([x1 - 260, 370, x1, 880], outline=L, width=6); d.rectangle([x1 - 95, 500, x1, 750], outline=L, width=6); o = np.asarray(im, np.float32)
    return Image.fromarray((o * vig).clip(0, 255).astype(np.uint8))
def ground2(kind, u, D, dx=1, z=(1.0, 1.05)):
    """The background, drifting one way (the man drifts the other)."""
    b = bg(kind); k = z[0] + (z[1] - z[0]) * min(1, u / max(D, .1)); w, h = W / k, H / k; x = (BW - w) / 2 + dx * 34 * (min(1, u / max(D, .1)) - .5); y = (BH - h) / 2
    im = b.transform((W, H), Image.AFFINE, (w / W, 0, x, 0, h / H, y), Image.BILINEAR); a = np.asarray(im, np.float32); s = 1 - .5 * np.clip((.17 - np.arange(H) / H) / .17, 0, 1); return Image.fromarray((a * s[:, None, None]).clip(0, 255).astype(np.uint8)).convert("RGBA")
@functools.lru_cache(40)
def _man(n, h, grey, flip):
    m = Image.open(CUT + n + ".png").convert("RGBA") if os.path.exists(CUT + n + ".png") else Image.open(PH + n + ".png").convert("RGBA"); m = m.crop(m.split()[3].point(lambda a: 255 if a > 40 else 0).getbbox()); m = m.resize((int(m.width * h / m.height), h), Image.LANCZOS)
    if flip: m = m.transpose(Image.FLIP_LEFT_RIGHT)
    if grey: a = m.split()[3]; g = m.convert("L").point(lambda v: int(v * (1 - .42 * (grey > 1)))); m = Image.merge("RGBA", [g, g, g, a])
    e = m.width // 14; al = np.asarray(m.split()[3], np.float32).copy()                      # an arm that the photo cut off fades out instead of ending in a straight edge
    for side in (0, 1):
        if (al[:, 2 if side == 0 else -3] > 120).mean() > .06: r = np.linspace(0, 1, e) ** .8; al[:, :e] *= r if side == 0 else 1; al[:, -e:] *= r[::-1] if side else 1
    m.putalpha(Image.fromarray(al.astype(np.uint8))); s = Image.new("L", (m.width // 4 + 40, h // 4 + 40), 0); s.paste(m.split()[3].resize((m.width // 4, h // 4)), (20, 20)); return m, s.filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * .62))
def man(im, n, u, x, h, t=0.0, side=1, grey=0, flip=False, y=0, go=None, drift=22, face=None):
    """A cut-out: slides in from his side, then drifts; leaves at `go`."""
    if u < t: return
    m, s = _man(n, h, grey, flip); k = eout(min(1, (u - t) / .38)); X = x - m.width / 2 + side * (1 - k) * 760 - side * drift * min(1.4, (u - t) / 4)
    if go is not None and u > go: q = min(1, (u - go) / .4); X += side * 1500 * q * q
    X, Y = int(X), H - h + 6 + y; sh = s.resize((s.width * 4, s.height * 4)); im.paste((5, 7, 11, 255), (X - 80 + 22, Y - 80 + 18), sh); im.paste(m, (X, Y), m)
def _pop(L, a): L = L.copy(); L.putalpha(L.split()[3].point(lambda v: int(v * a))); return L
def quote(im, T, line, x, y, wide, size=96, fg=(255, 255, 255), hot=YEL, bold=(), t_out=None):
    """His words, big, each one landing when he says it. line = the timings row."""
    ws = [(w, line["start"] + a, line["start"] + b) for w, a, b in line["words"]]; f = lambda w: ImageFont.truetype(BO if w.strip("“”.,?!'").lower() in bold else LI, size); d = ImageDraw.Draw(im); sp = size * .25; rows, cur, cw = [], [], 0
    for w, a, b in ws:
        l = f(w).getlength(w)
        if cur and cw + sp + l > wide: rows.append(cur); cur, cw = [], 0
        cw += (sp if cur else 0) + l; cur.append((w, a, b, l))
    rows.append(cur); yy = y; y0 = y
    for r in rows:
        xx = x
        for w, a, b, l in r:
            if T >= a - .03:
                k = eout(min(1, (T - a + .03) / .13)); on = w.strip("“”.,?!'").lower() in bold; dy = (1 - k) * 26; c = hot if on else fg; q = (xx, yy + size * .8 + dy); fg[0] > 100 and d.text((q[0] + 4, q[1] + 5), w, font=f(w), fill=INK, anchor="ls"); d.text(q, w, font=f(w), fill=tuple(c[:3]), anchor="ls", stroke_width=0)
            xx += l + sp
        yy += size * 1.17
    reg("label:quote", (x, y0, x + wide, yy)); return yy
@functools.lru_cache(4)
def _env(run):
    import soundfile as sf; v, sr = sf.read(run + "/voice.wav", dtype="float32"); v = v if v.ndim == 1 else v.mean(1); n = sr // 60; e = np.sqrt((v[:len(v) // n * n].reshape(-1, n) ** 2).mean(1)); return e / (np.percentile(e, 98) + 1e-6)
def wave(im, T, run, x, y, w=420, h=54, col=YEL):
    """Bars that move with his voice."""
    e = _env(run); d = ImageDraw.Draw(im); n = 26
    for i in range(n): j = int((T - .012 * abs(i - n / 2)) * 60); v = float(e[max(0, min(len(e) - 1, j))]) * (.35 + .65 * abs(math.sin(i * 1.9 + T * 9))); q = max(4, h * min(1, v)); X = x + i * w / n; d.rounded_rectangle([X, y - q / 2, X + w / n * .55, y + q / 2], 4, fill=col)
def tag2(im, name, sub, x, y, col=YEL):
    d = ImageDraw.Draw(im); a = KT.block(name, PX(46), INK, WHITE, edge=col, padx=22, pady=9); im.alpha_composite(a, (int(x), int(y))); b = KT.block(sub, PX(26), col, INK if sum(col[:3]) > 330 else WHITE, padx=16, pady=6); im.alpha_composite(b, (int(x), int(y + a.height + 4))); reg("label:tag", (x, y, x + max(a.width, b.width), y + a.height + b.height + 4)); return y + a.height + b.height + 4
def fine(im, t="His real words, read by an AI voice", x=None, y=1036): ImageDraw.Draw(im).text((x if x else W - 40, y), t, font=PX(24), fill=(236, 236, 236), anchor="rs" if not x else "ls", stroke_width=2, stroke_fill=INK)
def cred(im, t): ImageDraw.Draw(im).text((SAFE[2] - 10, 158), "Photo: " + t, font=PX(19), fill=(235, 235, 235), anchor="ra", stroke_width=2, stroke_fill=INK)

_FL = None
def floor(im):
    """The bottom goes dark so the captions read on any shirt."""
    global _FL
    if _FL is None: y = np.arange(H) / H; a = (np.clip((y - .72) / .2, 0, 1) * 165).astype(np.uint8); _FL = Image.merge("RGBA", [Image.new("L", (W, H), v) for v in (6, 8, 13)] + [Image.fromarray(np.repeat(a[:, None], W, 1))])
    im.alpha_composite(_FL); return im
