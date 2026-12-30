# CHRISTMAS skin (Harry, 27 Dec 2026: "last to stay is relegated from the prem with a christmas aura, slightly change the
# font, background etc to avoid reupload"). engine.py runs this file in its own names when a config says "skin": "christmas".
# New: font, snowy night, candy-cane ring, badges as baubles, Santa hat on the loser, falling snow, and each exit plays the
# next note of the Jingle Bells chorus (1857, out of copyright): 19 exits, 19 notes. The run is mirrored (gap turns the other way).
def PX(n): return ImageFont.truetype(FONT + "LilitaOne-Regular.ttf", int(n * 1.02))
PB = PX
GOLD, RED, SNOW = (255, 205, 92), (226, 38, 52), (236, 246, 255)
def _tree(d, x, y, s, c, snow):
    for k in range(4):
        w = s * (.30 + .20 * k); y0 = y - s * (1.55 - .36 * k); y1 = y0 + s * .56
        d.polygon([(x, y0), (x - w, y1), (x - w * .5, y1 - s * .05), (x, y1 + s * .03), (x + w * .5, y1 - s * .05), (x + w, y1)], fill=c)
        d.polygon([(x, y0), (x - w * .42, y0 + s * .235), (x - w * .20, y0 + s * .20), (x, y0 + s * .27), (x + w * .20, y0 + s * .20), (x + w * .42, y0 + s * .235)], fill=snow)
    d.rectangle([x - s * .07, y - s * .1, x + s * .07, y + s * .12], fill=(50, 32, 26, 255))
def _bg_pl(cover=False):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u = (yy / H)[..., None]
    a, b, c = (np.array(T3(k), np.float32) for k in ("lo", "mid", "hi")); col = np.where(u < .5, a + (b - a) * u * 2, b + (c - b) * (u - .5) * 2)
    r = np.sqrt(((xx - CX) / 640) ** 2 + ((yy - CY) / 700) ** 2); col += (np.clip(1 - r, 0, 1) ** 1.5)[..., None] * np.array([34, 78, 58], np.float32)
    im = Image.fromarray(col.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA"); rg = random.Random(24)
    o = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(o)
    for _ in range(150): x, y, q = rg.uniform(0, W), rg.uniform(0, 1150), rg.uniform(.7, 2.2); d.ellipse([x - q, y - q, x + q, y + q], fill=(255, 250, 225, rg.randint(60, 190)))
    hill = lambda y0, am, ph, wl: [(x, y0 + am * math.sin(x / wl + ph)) for x in range(0, W + 20, 20)] + [(W, H), (0, H)]
    d.polygon(hill(1490, 34, .6, 190), fill=(44, 98, 104, 255))
    for x, y, s in ((60, 1500, 150), (200, 1512, 100), (905, 1470, 110), (1015, 1480, 165)): _tree(d, x, y, s, (16, 66, 58, 255), (170, 205, 214, 255))
    d.polygon(hill(1590, 26, 2.2, 230), fill=(38, 92, 100, 255) if cover else (120, 170, 186, 255))
    for x, y, s in ((-6, 1690, 250), (1090, 1700, 270)): _tree(d, x, y, s, (12, 78, 54, 255), (226, 240, 246, 255))
    d.polygon(hill(1700, 22, 4.0, 210), fill=(24, 74, 84, 255) if cover else (206, 228, 238, 255)); im.alpha_composite(o)
    sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).rounded_rectangle([170, 1342, 910, 1562], 60, fill=(4, 26, 30, 120)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(26)))
    if cover: return im
    mark(im, W // 2, 1515, 64); o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
    for p_ in range(1, N + 1): x_, y_ = slot(p_); od.ellipse([x_ - TB / 2, y_ - TB / 2, x_ + TB / 2, y_ + TB / 2], fill=(255, 255, 255, 22), outline=(255, 255, 255, 90), width=2)
    od.text(slot(N if MODE != "win" else 1), "?", font=PX(34), fill=(PINK if MODE != "win" else GOLD) + (230,), anchor="mm"); im.alpha_composite(o); return im
BG = _bg_pl()
def candy(gap_ang, gw, r=R, ln=22):
    """the ring as a candy cane: slanted red and white stripes that turn with the gap, a gold ball at each end"""
    k = 2; S = int(2 * (r + 40)); im = Image.new("RGBA", (S * k, S * k)); d = ImageDraw.Draw(im); c = S * k / 2; ri, ro = (r - ln / 2) * k, (r + ln / 2) * k
    a0, a1 = gap_ang + gw / 2, gap_ang - gw / 2 + 2 * math.pi; n = 64; st = (a1 - a0) / n; sk = .055; p = lambda q, rr: (c + rr * math.cos(q), c + rr * math.sin(q)); cl = lambda q: min(a1, max(a0, q))
    d.arc([c - ro, c - ro, c + ro, c + ro], math.degrees(a0), math.degrees(a1), fill=(255, 255, 255, 255), width=int(ln * k))
    for j in range(0, n, 2):
        q0, q1 = a0 + j * st, a0 + (j + 1) * st; d.polygon([p(cl(q0 + sk), ro), p(cl((q0 + q1) / 2 + sk), ro), p(cl(q1 + sk), ro), p(cl(q1), ri), p(cl((q0 + q1) / 2), ri), p(cl(q0), ri)], fill=RED + (255,))
    for q in (a0, a1):
        x, y = p(q, r * k); e = 15 * k; d.ellipse([x - e, y - e, x + e, y + e], fill=(150, 96, 20, 255)); e -= 3 * k; d.ellipse([x - e, y - e, x + e, y + e], fill=GOLD + (255,)); d.ellipse([x - e * .5, y - e * .6, x, y - e * .1], fill=(255, 246, 210, 255))
    return im.resize((S, S), Image.LANCZOS)
def clock(im, t):
    """a match clock in the middle of the ring ("clock": 94 = the minute the last exit lands on, shown as 90+4')"""
    m = min(CFG["clock"], CFG["clock"] * t / T_END) if T_END else 0; s_ = f"{int(m)}'" if m < 91 else f"90+{int(m) - 90}'"; hot = m >= 88
    o = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(o); f = PX(190 if len(s_) < 5 else 170); d.text((CX, CY), s_, font=f, fill=((255, 96, 96) if hot else (255, 255, 255)) + (int(150 + 60 * math.sin(t * 9)) if hot else 62,), anchor="mm"); im.alpha_composite(o)
def ring(im, gap_ang, gw):
    if CFG.get("clock") and sys._getframe(1).f_code.co_name == "frame": t_ = sys._getframe(1).f_locals["t"]; (T_END is None or t_ < T_END + .5) and clock(im, t_)
    c = candy(gap_ang, gw); g = c.resize((c.width // 4, c.height // 4)).filter(ImageFilter.GaussianBlur(5)).resize(c.size); x, y = CX - c.width // 2, CY - c.height // 2
    dk = Image.new("RGBA", c.size, (0, 14, 20, 0)); dk.putalpha(g.getchannel("A").point(lambda v: v * 170 // 255)); im.alpha_composite(dk, (x, y + 6)); im.alpha_composite(c, (x, y))
def cover_ring(cx, cy, r, gc, gw):
    o = Image.new("RGBA", (W, H)); c = candy(gc, gw, r, 28); o.alpha_composite(c, (cx - c.width // 2, cy - c.height // 2)); return o
def hat(w):
    """a Santa hat, w wide, drawn here"""
    k = 3; q = w * k; im = Image.new("RGBA", (int(q * 1.3), int(q))); d = ImageDraw.Draw(im); P = lambda *a: [(q * x, q * y) for x, y in a]
    d.polygon(P((.12, .74), (.20, .48), (.34, .24), (.52, .10), (.72, .08), (.92, .18), (1.08, .36), (1.14, .50), (1.04, .50), (.94, .40), (.84, .36), (.90, .54), (.92, .74)), fill=(214, 30, 44, 255))
    d.polygon(P((.62, .30), (.84, .36), (.90, .54), (.92, .74), (.72, .74)), fill=(168, 18, 34, 255))
    d.rounded_rectangle([q * .04, q * .68, q * 1.0, q * .90], q * .11, fill=(250, 252, 255, 255)); d.rounded_rectangle([q * .10, q * .80, q * .94, q * .88], q * .04, fill=(214, 226, 238, 255)); d.ellipse([q * .98, q * .44, q * 1.22, q * .68], fill=(250, 252, 255, 255))
    return im.resize((im.width // k, im.height // k), Image.LANCZOS)
_plain = _badge
def _badge(cid, box, kind="badge"):
    """the badge as a bauble: gold rim (theme) with a little gold cap and hook"""
    b = _plain(cid, box, kind)
    if box < 90: return b
    m = int(box * .24); o = Image.new("RGBA", (b.width + 2 * m, b.height + 2 * m)); d = ImageDraw.Draw(o); c = o.width / 2; t = m + 14; s = box / 126
    d.ellipse([c - 9 * s, t - 25 * s, c + 9 * s, t - 7 * s], outline=GOLD + (255,), width=max(2, int(4 * s))); o.alpha_composite(b, (m, m)); d = ImageDraw.Draw(o)
    d.rounded_rectangle([c - 17 * s, t - 11 * s, c + 17 * s, t + 5 * s], 4 * s, fill=(176, 118, 30, 255)); d.rounded_rectangle([c - 15 * s, t - 10 * s, c + 15 * s, t + 1 * s], 3 * s, fill=GOLD + (255,)); return o
_badge0 = badge
def badge(i, box):
    b = _badge0(i, box)
    if i != WIN or box < 150 or MODE == "win": return b
    m = int(box * .45); o = Image.new("RGBA", (b.width + 2 * m, b.height + 2 * m)); o.alpha_composite(b, (m, m)); h = hat(int(box * .72)); o.alpha_composite(h, (int(o.width / 2 - box * .40), int(o.height / 2 - box * .5 - h.height * .62))); return o
def header(comment=True):
    im = Image.new("RGBA", (W, H)); t1, t2 = CFG["title"]; ctext(284, t1, fit(t1, PX, 60, TEXT_W), WHITE, im); f = fit(t2, PX, 60, TEXT_W)
    sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).text((W / 2, 347), t2, font=f, fill=DARK + (200,), anchor="mm", stroke_width=6, stroke_fill=DARK + (200,)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    ImageDraw.Draw(im).text((W / 2, 341), t2, font=f, fill=RED if MODE != "win" else (214, 140, 16), anchor="mm", stroke_width=5, stroke_fill=WHITE); return im
_rs = np.random.default_rng(12); _FL = [(_rs.uniform(0, W), _rs.uniform(0, H), _rs.uniform(60, 170), _rs.uniform(0, 6.28), _rs.uniform(1.6, 5.2)) for _ in range(130)]
_BC4 = [(255, 70, 70), (255, 206, 80), (90, 230, 130), (90, 190, 255)]
_grade0 = grade
def grade(im, T):
    cov = sys._getframe(1).f_code.co_name == "cover"
    if cov and MODE != "win": h = hat(165); im.alpha_composite(h.rotate(12, expand=True, resample=Image.BICUBIC), (436, 806))
    o = Image.new("RGBA", (W, 260)); d = ImageDraw.Draw(o); B = []                  # a string of lights along the top, twinkling
    for x0, x1, sag in ((-30, 380, 74), (380, 700, 58), (700, 1110, 74)):
        L = [(x0 + (x1 - x0) * q / 20, 128 + sag * 4 * (q / 20) * (1 - q / 20)) for q in range(21)]; d.line(L, fill=(10, 40, 34, 255), width=5); B += L[2:20:3]
    for j, (x, y) in enumerate(B):
        c = _BC4[j % 4]; on = .55 + .45 * math.sin(T * 5 + j * 1.9)
        for e, al in ((30, 26), (20, 46)): d.ellipse([x - e, y + 14 - e, x + e, y + 14 + e], fill=c + (int(al * on),))
        d.ellipse([x - 9, y + 3, x + 9, y + 27], fill=tuple(int(v * (.62 + .38 * on)) for v in c) + (255,)); d.rectangle([x - 5, y - 3, x + 5, y + 5], fill=(24, 60, 50, 255))
    im.alpha_composite(o); o = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(o)
    for x0, y0, v, ph, q in _FL:
        x = (x0 + 26 * math.sin(T * .9 + ph)) % W; y = (y0 + v * T) % H; d.ellipse([x - q, y - q, x + q, y + q], fill=SNOW + (int(90 + 22 * q),))
    im.alpha_composite(o); _grade0(im, T)
def post_sim(F):
    """mirror the run left to right, so the gap turns the other way from every earlier video"""
    global HITS
    HITS[:] = [(t, 2 * CX - x, y) for t, x, y in HITS]; R_ = []
    for t, P, st, rad, ga, gw in F: P = P.copy(); P[:, 0] = 2 * CX - P[:, 0]; R_.append((t, P, st, rad, math.pi - ga, gw))
    return R_
def mix_sfx(events, order_t, total):
    sr = 44100; out = np.zeros(int(total * sr) + 3 * sr, np.float32); rng = np.random.default_rng(3); tt = lambda d: np.arange(int(d * sr)) / sr; hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    def box(m, d=1.6):   # music box
        x = tt(d); f = hz(m); return (np.sin(2 * np.pi * f * x) * np.exp(-x * 3.4) + .45 * np.sin(2 * np.pi * 3 * f * x) * np.exp(-x * 8) + .16 * np.sin(2 * np.pi * 6.2 * f * x) * np.exp(-x * 18)) * np.minimum(1, x / .002)
    def sleigh(d=.16):   # a handful of tiny bells shaken once
        x = tt(d); y = np.zeros(len(x))
        for _ in range(9): y += np.sin(2 * np.pi * rng.uniform(4600, 9800) * x + rng.uniform(0, 6)) * np.exp(-x * rng.uniform(18, 40)) * rng.uniform(.4, 1)
        return y / 4 * np.minimum(1, x / .004)
    def thump(d=.6): x = tt(d); return np.sin(2 * np.pi * np.cumsum(48 + 90 * np.exp(-x * 30)) / sr) * np.exp(-x * 6)
    def add(a, t0, g):
        s0 = int(t0 * sr)
        if 0 <= s0 < len(out): out[s0:s0 + len(a)] += (a * g).astype(np.float32)[: len(out) - s0]
    PEN = [60, 62, 64, 67, 69, 72, 74, 76]; soft = [box(m, .5) for m in PEN]; SL = [sleigh() for _ in range(6)]; per = {}
    for t0, kind, i, g in sorted(events):
        if kind == "out" or (T_END is not None and t0 > T_END): continue
        key = (int(t0 * 20), kind); per[key] = per.get(key, 0) + 1
        if per[key] > 2: continue
        x = tt(.04); tk = rng.normal(0, 1, len(x)) * np.exp(-x * 160); add(tk, t0, .05 + .06 * g)
        if kind == "hoop": add(soft[(i * 5) % 8], t0, .04 + .10 * g)
    b = 0
    while b * .25 < T_END: add(SL[b % 6], b * .25, (.10, .045, .07, .045)[b % 4] * (1 + .9 * (b * .25 > order_t[-3]))); b += 1   # sleigh bells keep the beat, louder for the last three
    if MODE == "win":   # Deck the Halls (traditional): 17 notes, then the start of the next line; the winner gets its last line
        TUNE = [79, 77, 76, 74, 72, 74, 76, 72, 74, 76, 77, 74, 76, 74, 72, 71, 72, 79, 77]; CH = [(60, 64, 67)] * 8 + [(59, 62, 67)] * 4 + [(60, 64, 67)] * 7
    else: TUNE = [76, 76, 76, 76, 76, 76, 76, 79, 72, 74, 76, 77, 77, 77, 77, 77, 76, 76, 76]; CH = [(60, 64, 67)] * 11 + [(60, 65, 69)] * 5 + [(60, 64, 67)] * 3
    for k, t0 in enumerate(order_t):
        m = TUNE[k * len(TUNE) // len(order_t)]; add(box(m), t0 + .05, .46); add(box(m + 12, 1.), t0 + .05, .12); [add(SL[(k + q) % 6], t0 + q * .06, .30) for q in range(3)]
        if k >= len(order_t) - 5: add(thump(), t0 + .05, .5 + .1 * (k - len(order_t) + 5)); [add(box(n, 2.2), t0 + .05, .13) for n in CH[k]]
    if MODE == "win":
        for j, (m, q) in enumerate(((81, 0), (81, .18), (81, .30), (81, .42), (79, .6), (77, .84), (76, 1.02), (74, 1.26), (72, 1.56))): add(box(m, 2.2), T_END + .40 + q, .42); add(box(m - 12, 2.), T_END + .40 + q, .20); add(SL[j % 6], T_END + .40 + q, .4)
        add(thump(1.2), T_END + .40, .8); add(thump(1.2), T_END + 1.96, 1.); [add(box(n, 2.6), T_END + 1.96, .22) for n in (48, 60, 64, 67)]
    for j, m in enumerate((74, 74, 72, 74, 67) if MODE != "win" else ()): add(box(m - 12, 2.4), T_END + .55 + .2 * j + (.12 if j == 4 else 0), .5)      # the next bars, an octave down: he's staying behind
    if MODE != "win": add(thump(1.2), T_END + 1.47, .9); [add(box(n, 2.6), T_END + 1.47, .2) for n in (43, 50, 58)]
    irt = tt(.9); ir = rng.normal(0, 1, len(irt)) * np.exp(-irt * 5.5); ir /= np.abs(ir).sum() / 6
    from scipy.signal import fftconvolve
    out = out + fftconvolve(out, ir.astype(np.float32))[: len(out)] * .22; tv = np.arange(len(out)) / sr; e = tv > total - .6; out[e] *= np.clip((total - tv[e]) / .6, 0, 1)
    out /= np.sqrt((out[out != 0] ** 2).mean()) * 6 + 1e-9; out = (np.tanh(out * 2.) / math.tanh(2.)).astype(np.float32); p = WK + "/mix.f32"; out[: int(total * sr)].tofile(p); return p
