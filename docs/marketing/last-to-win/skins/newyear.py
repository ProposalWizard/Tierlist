# NEW YEAR skin (Harry, 28 Dec 2026: "a few more last to win / get relegated"). Starts from christmas.py (mirrored run, match clock, sound kit) and
# changes the look: a clock at midnight for the ring, a city at night, fireworks, a new font. Each exit plays the next note of Auld Lang Syne (traditional).
exec(compile(open(D + "/skins/christmas.py").read(), "christmas", "exec"))
def PX(n): return ImageFont.truetype(FONT + "TitanOne-Regular.ttf", int(n * .90))
PB = PX; GOLD, RED = (255, 208, 98), (255, 66, 82)
def _bg_pl(cover=False):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u = (yy / H)[..., None]; a, b, c = (np.array(T3(k), np.float32) for k in ("lo", "mid", "hi"))
    col = np.where(u < .55, a + (b - a) * (u / .55), b + (c - b) * ((u - .55) / .45)); r = np.sqrt(((xx - CX) / 620) ** 2 + ((yy - CY) / 660) ** 2); col += (np.clip(1 - r, 0, 1) ** 1.4)[..., None] * np.array(T3("glow"), np.float32) * .42
    im = Image.fromarray(col.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA"); rg = random.Random(27); o = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(o)
    for _ in range(120): x, y, q = rg.uniform(0, W), rg.uniform(0, 1200), rg.uniform(.6, 1.9); d.ellipse([x - q, y - q, x + q, y + q], fill=(255, 250, 225, rg.randint(40, 150)))
    lo = np.array(T3("lo"), float); hi = np.array(T3("hi"), float)
    for lay, (base, k, wmin, wmax, hmax) in enumerate(((1700, .55, 60, 130, 380), (1810, .30, 80, 170, 330), (1930, .10, 110, 230, 300))):   # three rows of rooftops with lit windows
        c_ = tuple(int(v) for v in (lo * (1 - k) * .8 + hi * k)); x = -20
        while x < W + 20:
            w_ = rg.randint(wmin, wmax); h_ = rg.randint(int(hmax * .45), hmax); d.rectangle([x, base - h_, x + w_, H], fill=c_ + (255,))
            if rg.random() < .3: d.polygon([(x + w_ * .35, base - h_), (x + w_ * .5, base - h_ - rg.randint(40, 90)), (x + w_ * .65, base - h_)], fill=c_ + (255,))
            for wy in range(base - h_ + 16, min(H, base + 60), 30):
                for wx in range(x + 12, x + w_ - 14, 26):
                    if rg.random() < .34: d.rectangle([wx, wy, wx + 10, wy + 14], fill=(255, 214, 120, 70 + 50 * lay))
            x += w_ + rg.randint(2, 12)
    im.alpha_composite(o); sh = Image.new("RGBA", (W, H)); ty = TROWS[-1] + TB / 2 + 90; ImageDraw.Draw(sh).rounded_rectangle([60 if N > 20 else 160, 1330, W - 60 if N > 20 else 920, ty], 60, fill=(4, 6, 20, 190)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(26)))
    if cover: return im
    mark(im, W // 2, 1515 if NROWS <= 2 else TROWS[-1] + TB // 2 + 44, 64 if NROWS <= 2 else 52); o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
    for p_ in range(1, N + 1): x_, y_ = slot(p_); od.ellipse([x_ - TB / 2, y_ - TB / 2, x_ + TB / 2, y_ + TB / 2], fill=(255, 255, 255, 22), outline=(255, 255, 255, 80), width=2)
    od.text(slot(N if MODE != "win" else 1), "?", font=PX(34), fill=(PINK if MODE != "win" else GOLD) + (230,), anchor="mm"); im.alpha_composite(o); return im
BG = _bg_pl()
def candy(gap_ang, gw, r=R, ln=20):
    """the ring as a gold clock: sixty minute marks, the big ones at the hours"""
    k = 2; S = int(2 * (r + 40)); im = Image.new("RGBA", (S * k, S * k)); d = ImageDraw.Draw(im); c = S * k / 2; a0, a1 = gap_ang + gw / 2, gap_ang - gw / 2 + 2 * math.pi
    for rr, w_, cl in ((r + ln / 2, ln, (150, 100, 28, 255)), (r + ln / 2 - 2, ln - 4, (255, 214, 110, 255)), (r + 2, 4, (255, 246, 214, 255))): q = rr * k; d.arc([c - q, c - q, c + q, c + q], math.degrees(a0), math.degrees(a1), fill=cl, width=int(w_ * k))
    for j in range(60):
        a = a0 + (a1 - a0) * (j + .5) / 60; big = j % 5 == 2; r0, r1 = (r - ln / 2 - (1 if big else 0)) * k, (r + ln / 2) * k; d.line([(c + r0 * math.cos(a), c + r0 * math.sin(a)), (c + r1 * math.cos(a), c + r1 * math.sin(a))], fill=(60, 34, 8, 255), width=(7 if big else 3) * k)
    for q in (a0, a1): x, y = c + r * k * math.cos(q), c + r * k * math.sin(q); e = 15 * k; d.ellipse([x - e, y - e, x + e, y + e], fill=(120, 78, 18, 255)); e -= 3 * k; d.ellipse([x - e, y - e, x + e, y + e], fill=(255, 226, 140, 255))
    return im.resize((S, S), Image.LANCZOS)
_badge = _plain
def badge(i, box): return _badge0(i, box)
_BC.clear()
_fw = random.Random(5); FWS = [(_fw.uniform(0, 60), _fw.uniform(70, W - 70), _fw.uniform(60, 215), _fw.uniform(110, 210), _fw.choice(((255, 90, 110), (255, 210, 100), (110, 200, 255), (150, 255, 170), (230, 150, 255))), _fw.uniform(0, 6)) for _ in range(74)]
CF_ = [(_fw.uniform(0, W), _fw.uniform(0, H), _fw.uniform(70, 170), _fw.uniform(0, 6.28), _fw.choice(((255, 208, 98), (255, 255, 255), (255, 208, 98), (200, 160, 70)))) for _ in range(46)]
def grade(im, T):
    cov = sys._getframe(1).f_code.co_name == "cover"; o = Image.new("RGBA", (W, 520)); d = ImageDraw.Draw(o); extra = T_END is not None and not cov and T > T_END
    for i, (t0, x, y, r_, c, ph) in enumerate(FWS):   # fireworks along the top; plenty more at the end
        a = (T - t0) if not cov else (.55 if i in (3, 9, 14, 21) else -1)
        if extra and i < 16: a = T - T_END - .12 * i
        if not 0 <= a < 1.5: continue
        g = 1 - (1 - min(1, a / .9)) ** 3; al = int(230 * max(0, 1 - a / 1.5) ** 1.3)
        for j in range(26):
            q = ph + j * 2 * math.pi / 26; rr = r_ * g * (.62 + .38 * ((j * 7) % 5) / 4); x1, y1 = x + rr * math.cos(q), y + rr * math.sin(q) + 46 * a * a; x0, y0 = x + rr * .72 * math.cos(q), y + rr * .72 * math.sin(q) + 40 * a * a; d.line([(x0, y0), (x1, y1)], fill=c + (al // 2,), width=3); d.ellipse([x1 - 4, y1 - 4, x1 + 4, y1 + 4], fill=c + (al,))
        if a < .12: d.ellipse([x - 26, y - 26, x + 26, y + 26], fill=(255, 255, 255, int(200 * (1 - a / .12))))
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(5))); im.alpha_composite(o); o = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(o)
    for x0, y0, v, ph, c in CF_: x = (x0 + 30 * math.sin(T * .9 + ph)) % W; y = (y0 + v * T) % H; w_ = 7 * abs(math.cos(T * 3 + ph)) + 1.5; d.rectangle([x - w_, y - 4, x + w_, y + 4], fill=c + (120,))
    im.alpha_composite(o); _grade0(im, T)
AULD = [67, 72, 72, 72, 76, 74, 72, 74, 76, 72, 72, 76, 79, 81, 81, 79, 76, 76, 72, 74, 72, 74, 76, 72, 69, 69, 67, 72, 81, 79, 76, 76, 72, 74, 72, 74]; AEND = ((74, 0), (72, .22), (74, .40), (76, .62), (72, .86), (69, 1.10), (69, 1.30), (67, 1.50), (72, 1.78))
_src = open(D + "/skins/christmas.py").read(); _i = _src.index("def mix_sfx("); _m = _src[_i:]
_m = _m.replace(_m[_m.index("    if MODE == \"win\":   # Deck"):_m.index("    for k, t0 in enumerate(order_t):")], "    TUNE = AULD[:len(order_t)] if len(order_t) <= 36 else AULD; CH = [(60, 64, 67)] * len(order_t)\n")
_m = _m.replace("for j, (m, q) in enumerate(((81, 0), (81, .18), (81, .30), (81, .42), (79, .6), (77, .84), (76, 1.02), (74, 1.26), (72, 1.56))):", "for j, (m, q) in enumerate(AEND):").replace("add(thump(1.2), T_END + 1.96, 1.); [add(box(n, 2.6), T_END + 1.96, .22)", "add(thump(1.2), T_END + 2.18, 1.); [add(box(n, 2.6), T_END + 2.18, .22)").replace("(74, 74, 72, 74, 67) if MODE", "(76, 74, 72, 69, 67) if MODE")
exec(compile(_m, "newyear_sound", "exec"))

# ---- every video its own background and ring (Harry, 28 Dec 2026: "make the background different for every one"): config "scene": storm | london | europe
SC = CFG.get("scene", "city")
def _base(tw):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u = (yy / H)[..., None]; a, b, c = (np.array(T3(k), np.float32) for k in ("lo", "mid", "hi")); col = np.where(u < .55, a + (b - a) * (u / .55), b + (c - b) * ((u - .55) / .45)); r = np.sqrt(((xx - CX) / 620) ** 2 + ((yy - CY) / 660) ** 2); return col + (np.clip(1 - r, 0, 1) ** 1.4)[..., None] * np.array(T3("glow"), np.float32) * tw
def _finish(im, cover):
    sh = Image.new("RGBA", (W, H)); ty = TROWS[-1] + TB / 2 + (16 if NROWS <= 2 else 90); ImageDraw.Draw(sh).rounded_rectangle([60 if N > 20 else 190, 1346, W - 60 if N > 20 else 890, ty], 40, fill=(4, 6, 20, 170)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(22)))
    if cover: return im
    mark(im, W // 2, 1515 if NROWS <= 2 else TROWS[-1] + TB // 2 + 44, 64 if NROWS <= 2 else 52); o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
    for p_ in range(1, N + 1): x_, y_ = slot(p_); od.ellipse([x_ - TB / 2, y_ - TB / 2, x_ + TB / 2, y_ + TB / 2], fill=(255, 255, 255, 22), outline=(255, 255, 255, 80), width=2)
    od.text(slot(N if MODE != "win" else 1), "?", font=PX(34), fill=(PINK if MODE != "win" else GOLD) + (230,), anchor="mm"); im.alpha_composite(o); return im
def _noise(seed, sx, sy, oct=5):
    rg = np.random.default_rng(seed); o = np.zeros((H, W), np.float32)
    for k in range(oct): g = rg.random((max(2, int(sy * 2 ** k) + 2), max(2, int(sx * 2 ** k) + 2))).astype(np.float32); o += np.asarray(Image.fromarray(g).resize((W, H), Image.BICUBIC)) / 2 ** k
    return (o - o.min()) / (o.max() - o.min())
def _storm(cover):
    col = _base(.34); n = _noise(4, 2, 5); f = np.clip(1.15 - np.mgrid[0:H, 0:W][0] / 1250, .12, 1)[..., None]; col = col * (1 - .55 * f) + (np.array([70, 84, 104], np.float32) * (n[..., None] ** 1.6) * 1.7) * .62 * f + col * .15 * f; im = Image.fromarray(col.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA"); o = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(o)
    for x, s in ((95, -1), (985, 1)):   # dead floodlights
        d.rectangle([x - 9, 1180, x + 9, 1700], fill=(18, 24, 34, 255)); d.rectangle([x - 74, 1090, x + 74, 1196], fill=(18, 24, 34, 255))
        for i in range(4):
            for j in range(3): on = (i, j) == (1, 1) and s < 0; d.ellipse([x - 64 + i * 34, 1098 + j * 32, x - 38 + i * 34, 1124 + j * 32], fill=(255, 236, 170, 255) if on else (44, 54, 70, 255))
    d.polygon([(0, 1640), (180, 1560), (900, 1560), (W, 1640), (W, 1790), (0, 1790)], fill=(26, 34, 46, 255))      # the empty stand
    for r_ in range(9):
        y = 1576 + r_ * 21
        for x in range(-10 + (r_ % 2) * 9, W, 26): d.rounded_rectangle([x, y, x + 18, y + 13], 4, fill=(48 + r_ * 4, 60 + r_ * 4, 80 + r_ * 5, 255))
    d.rectangle([0, 1770, W, 1812], fill=(120, 18, 30, 255)); [d.text((x, 1791), "RELEGATION ZONE", font=PX(26), fill=(255, 214, 214, 255), anchor="mm") for x in (180, 540, 900)]; d.rectangle([0, 1812, W, H], fill=(20, 52, 38, 255)); [d.ellipse([x - w_, y - w_ * .16, x + w_, y + w_ * .16], fill=(74, 104, 120, 200)) for x, y, w_ in ((200, 1866, 130), (640, 1890, 170), (930, 1850, 90))]; im.alpha_composite(o); return _finish(im, cover)
def _london(cover):
    im = Image.fromarray(_base(.45).clip(0, 255).astype(np.uint8), "RGB").convert("RGBA"); rg = random.Random(3); o = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(o); lo, hi = np.array(T3("lo"), float), np.array(T3("hi"), float); c1 = tuple(int(v) for v in lo * .7 + hi * .22) + (255,); c2 = tuple(int(v) for v in lo * .9) + (255,); g = (255, 206, 104)
    for _ in range(110): x, y, q = rg.uniform(0, W), rg.uniform(0, 1100), rg.uniform(.6, 1.9); d.ellipse([x - q, y - q, x + q, y + q], fill=(255, 250, 225, rg.randint(40, 150)))
    ex, ey, er = 880, 1520, 175; d.ellipse([ex - er, ey - er, ex + er, ey + er], outline=(150, 190, 255, 190), width=6)      # the big wheel
    for k in range(24): a = k * math.pi / 12; d.line([(ex, ey), (ex + er * math.cos(a), ey + er * math.sin(a))], fill=(150, 190, 255, 60), width=2); x, y = ex + er * math.cos(a), ey + er * math.sin(a); d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=(200, 224, 255, 230))
    d.line([(ex, ey), (ex - 70, 1760)], fill=c1, width=12); d.line([(ex, ey), (ex + 70, 1760)], fill=c1, width=12)
    d.rectangle([0, 1640, 760, 1780], fill=c1)                                                                     # parliament
    for x in range(20, 760, 46): d.polygon([(x - 8, 1642), (x, 1600), (x + 8, 1642)], fill=c1); [d.rectangle([x - 7, y, x + 7, y + 22], fill=g + (150,)) for y in (1664, 1702, 1740)]
    bx = 118; d.rectangle([bx - 46, 1240, bx + 46, 1780], fill=c2); d.rectangle([bx - 56, 1130, bx + 56, 1262], fill=c2); d.polygon([(bx - 54, 1132), (bx, 985), (bx + 54, 1132)], fill=c2); d.line([(bx, 1000), (bx, 950)], fill=c2, width=6); [d.rectangle([bx - 30 + i * 24, y, bx - 20 + i * 24, y + 40], fill=g + (110,)) for i in range(3) for y in range(1290, 1740, 62)]
    d.ellipse([bx - 47, 1149, bx + 47, 1243], fill=(255, 240, 196, 255)); d.ellipse([bx - 47, 1149, bx + 47, 1243], outline=(120, 84, 24, 255), width=5); [d.line([(bx + 36 * math.cos(k * math.pi / 6), 1196 + 36 * math.sin(k * math.pi / 6)), (bx + 42 * math.cos(k * math.pi / 6), 1196 + 42 * math.sin(k * math.pi / 6))], fill=(40, 30, 14, 255), width=4) for k in range(12)]; d.line([(bx, 1196), (bx, 1160)], fill=(40, 30, 14, 255), width=5); d.line([(bx, 1196), (bx - 2, 1172)], fill=(40, 30, 14, 255), width=8)      # midnight
    gl = Image.new("RGBA", (W, H)); ImageDraw.Draw(gl).ellipse([bx - 110, 1086, bx + 110, 1306], fill=(255, 214, 130, 90)); im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(34))); d.rectangle([0, 1776, W, H], fill=c2)
    for _ in range(170): x, y = rg.uniform(0, W), rg.uniform(1786, H); w_ = rg.uniform(10, 60); d.line([(x - w_, y), (x + w_, y)], fill=rg.choice((g, (120, 170, 255), (255, 120, 140))) + (rg.randint(40, 120),), width=3)
    im.alpha_composite(o); return _finish(im, cover)
def _europe(cover):
    im = Image.fromarray(_base(.50).clip(0, 255).astype(np.uint8), "RGB").convert("RGBA"); rg = random.Random(8); o = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(o); lo, hi = np.array(T3("lo"), float), np.array(T3("hi"), float); c = tuple(int(v) for v in lo * .85) + (255,); c1 = tuple(int(v) for v in lo * .7 + hi * .30) + (255,); g = (255, 214, 130)
    def star(x, y, r_, fl, a0=-math.pi / 2): d.polygon([(x + (r_ if k % 2 == 0 else r_ * .42) * math.cos(a0 + k * math.pi / 5), y + (r_ if k % 2 == 0 else r_ * .42) * math.sin(a0 + k * math.pi / 5)) for k in range(10)], fill=fl)
    for _ in range(130): x, y, q = rg.uniform(0, W), rg.uniform(0, 1300), rg.uniform(.6, 2.0); d.ellipse([x - q, y - q, x + q, y + q], fill=(255, 250, 235, rg.randint(50, 170)))
    for x, y, r_, al in ((90, 520, 120, 26), (1000, 430, 160, 24), (980, 1240, 110, 26), (70, 1150, 150, 22), (540, 905, 250, 16)): star(x, y, r_, (255, 255, 255, al), rg.uniform(-2, -1))
    d.polygon([(0, 1740), (150, 1560), (260, 1650), (430, 1500), (600, 1660), (760, 1540), (900, 1640), (W, 1530), (W, H), (0, H)], fill=c1); [d.polygon([(x, y), (x - 34, y + 44), (x - 10, y + 34), (x + 6, y + 50), (x + 34, y + 42)], fill=(230, 222, 255, 200)) for x, y in ((150, 1560), (430, 1500), (760, 1540))]
    d.polygon([(130, 1390), (136, 1390), (152, 1600), (190, 1790), (166, 1790), (133, 1690), (100, 1790), (76, 1790), (114, 1600)], fill=c); d.rectangle([106, 1590, 160, 1602], fill=c); d.rectangle([92, 1682, 174, 1696], fill=c); d.ellipse([127, 1378, 139, 1392], fill=g + (255,))      # the tower in Paris
    x0 = 300; d.pieslice([x0, 1640, x0 + 250, 1960], 180, 360, fill=c); d.rectangle([x0, 1790, x0 + 250, 1800], fill=c); [d.pieslice([x0 + 16 + i * 32, y, x0 + 38 + i * 32, y + 40], 180, 360, fill=g + (170,)) or d.rectangle([x0 + 16 + i * 32, y + 20, x0 + 38 + i * 32, y + 36], fill=g + (170,)) for i in range(7) for y in ((1706, 1752) if 0 < i < 6 else (1752,))]      # Rome
    for i, h_ in enumerate((180, 250, 290, 250, 180)): x = 640 + i * 34; d.polygon([(x - 14, 1800), (x - 11, 1800 - h_ * .7), (x, 1800 - h_), (x + 11, 1800 - h_ * .7), (x + 14, 1800)], fill=c); [d.ellipse([x - 4, 1792 - q, x + 4, 1800 - q], fill=g + (150,)) for q in range(30, int(h_ * .7), 34)]      # Barcelona
    x0 = 850; d.rectangle([x0, 1660, x0 + 200, 1690], fill=c); d.rectangle([x0 + 14, 1640, x0 + 186, 1662], fill=c); [d.rectangle([x0 + 6 + i * 36, 1690, x0 + 22 + i * 36, 1800], fill=c) for i in range(6)]; d.polygon([(x0 + 66, 1640), (x0 + 78, 1600), (x0 + 124, 1600), (x0 + 136, 1640)], fill=c)      # Berlin
    d.rectangle([0, 1788, W, H], fill=c); im.alpha_composite(o); return _finish(im, cover)
if SC in ("storm", "london", "europe"):
    _scene_fn = {"storm": _storm, "london": _london, "europe": _europe}[SC]; _bg_pl = lambda cover=False: _scene_fn(cover); BG = _bg_pl(False); _gold = candy; _grade_ny = grade
    def candy(gap_ang, gw, r=R, ln=20):
        if SC == "london": return _gold(gap_ang, gw, r, ln)
        k = 2; S = int(2 * (r + 40)); im = Image.new("RGBA", (S * k, S * k)); d = ImageDraw.Draw(im); c = S * k / 2; a0, a1 = gap_ang + gw / 2, gap_ang - gw / 2 + 2 * math.pi; ro, ri = (r + ln / 2) * k, (r - ln / 2) * k; P = lambda q, rr: (c + rr * math.cos(q), c + rr * math.sin(q)); cl = lambda q: min(a1, max(a0, q))
        if SC == "storm":      # hazard tape
            d.arc([c - ro, c - ro, c + ro, c + ro], math.degrees(a0), math.degrees(a1), fill=(255, 206, 40, 255), width=int(ln * k)); n = 84; st = (a1 - a0) / n; sk = .05
            for j in range(0, n, 2): q0, q1 = a0 + j * st, a0 + (j + 1) * st; d.polygon([P(cl(q0 + sk), ro), P(cl(q1 + sk), ro), P(cl(q1), ri), P(cl(q0), ri)], fill=(20, 20, 24, 255))
            ends = ((70, 16, 20, 255), (255, 66, 82, 255))
        else:      # silver, set with stars
            d.arc([c - ro, c - ro, c + ro, c + ro], math.degrees(a0), math.degrees(a1), fill=(92, 104, 150, 255), width=int(ln * k)); q = ro - 3 * k; d.arc([c - q, c - q, c + q, c + q], math.degrees(a0), math.degrees(a1), fill=(222, 230, 250, 255), width=int((ln - 6) * k))
            for j in range(34): a = a0 + (a1 - a0) * (j + .5) / 34; x, y = P(a, r * k); d.polygon([(x + (13 if m % 2 == 0 else 5.6) * k * math.cos(a + m * math.pi / 5), y + (13 if m % 2 == 0 else 5.6) * k * math.sin(a + m * math.pi / 5)) for m in range(10)], fill=(48, 40, 120, 255))
            ends = ((60, 66, 120, 255), (240, 244, 255, 255))
        for q in (a0, a1): x, y = P(q, r * k); e = 15 * k; d.ellipse([x - e, y - e, x + e, y + e], fill=ends[0]); e -= 3 * k; d.ellipse([x - e, y - e, x + e, y + e], fill=ends[1])
        return im.resize((S, S), Image.LANCZOS)
    _rn = random.Random(6); RAIN = [(_rn.uniform(-100, W + 200), _rn.uniform(0, H), _rn.uniform(1500, 2300), _rn.uniform(26, 60)) for _ in range(150)]; BOLT = [1.6, 7.4, 12.2, 18.9, 23.5, 27.0, 31.0]; SHOOT = [(_rn.uniform(0, 40), _rn.uniform(200, W + 200), _rn.uniform(20, 240)) for _ in range(26)]
    def grade(im, T):
        cov = sys._getframe(1).f_code.co_name == "cover"
        if SC == "london":
            f = sys._getframe(1).f_code.co_name; return _grade_l(im, T, cov)
        o = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(o); end = T_END is not None and not cov and T > T_END
        if SC == "storm":
            for b in ([T - .05] if cov else BOLT + ([T_END + .1, T_END + .9] if T_END else [])):
                a = T - b
                if 0 <= a < .34:
                    rb = random.Random(int(b * 100)); x = rb.uniform(120, W - 120); y = 0; pts = [(x, 0)]
                    while y < 470: y += rb.uniform(26, 60); x += rb.uniform(-46, 46); pts.append((x, y))
                    al = int(255 * (1 - a / .34) * (1 if a < .06 or a > .11 else .3)); d.line(pts, fill=(214, 230, 255, al // 3), width=18); d.line(pts, fill=(255, 255, 255, al), width=5); q = pts[len(pts) // 2:]; q = [(px + (px - q[0][0]) * .2 + 26 * i, py - 40 + 6 * i) for i, (px, py) in enumerate(q)]; d.line(q, fill=(230, 240, 255, al // 2), width=3); im.alpha_composite(Image.new("RGBA", (W, H), (190, 210, 255, al // 7)))
            for x0, y0, v, l in RAIN: y = (y0 + v * T) % (H + 80) - 40; x = x0 - y * .16; d.line([(x, y), (x + l * .16, y - l)], fill=(190, 210, 235, 78), width=2)
        else:
            for t0, x, y in ([(-.35 if i < 3 else 99, x, y) for i, (_, x, y) in enumerate(SHOOT)] if cov else SHOOT):
                a = T - t0
                if 0 <= a < .9: px, py = x - 620 * a, y + 330 * a; al = int(230 * math.sin(math.pi * a / .9)); [d.line([(px + 26 * j, py - 13.8 * j), (px + 26 * (j + 1), py - 13.8 * (j + 1))], fill=(255, 250, 230, int(al * (1 - j / 9))), width=max(1, 6 - j // 2)) for j in range(9)]; d.ellipse([px - 6, py - 6, px + 6, py + 6], fill=(255, 255, 255, al))
            for x0, y0, v, ph, c_ in CF_: x = (x0 + 24 * math.sin(T * .7 + ph)) % W; y = (y0 - v * .35 * T) % H; q = 2.2 + 1.6 * math.sin(T * 3 + ph); d.ellipse([x - q, y - q, x + q, y + q], fill=c_ + (130,))
        im.alpha_composite(o); _grade0(im, T)
    def _grade_l(im, T, cov):
        if cov:
            def cover(): _grade_ny(im, T)
            cover()
        else: _grade_ny(im, T)
