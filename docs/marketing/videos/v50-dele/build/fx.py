"""v50 Dele: the house look on top of every frame, reused from the Cunha long video (v31-cunha-slip/long/build_long.py):
the chapter progress bar (Dele's real cut-out rides it), Tifo captions (white boxes, the spoken word in green), comment
cards that bounce in, the creative wipes (net, runner, keeper, whip, flip, ball) and a paper grain for flat backgrounds."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import scenes3d as S3
import core_long as C
from core_long import W, H, SAFE, WHITE, DARK, GREEN, INK, PX, sstep, eout, pop, paste_at, outline, pad, sized, clean, trim
from men3d import draw_men7, skeleton7, keeper_at, Cam
import os
REC = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../../.recordings'))

# ------------------------------------------------------------------ paper grain for flat backgrounds
_GR = None
def grain(im, amt=9.0):
    """A subtle paper grain (fixed, so it does not crawl). Use on cached backgrounds only."""
    global _GR
    if _GR is None:
        rng = np.random.default_rng(11); n = rng.normal(0, 1, (H, W)).astype(np.float32)
        fib = np.array(Image.fromarray(np.clip(128 + rng.normal(0, 1, (H // 4, W // 4)) * 60, 0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32)
        _GR = n * 0.7 + (fib - 128) / 60 * 0.6
    mode = im.mode; a = np.array(im.convert('RGB')).astype(np.float32); a += _GR[..., None] * amt
    out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); return out.convert(mode) if mode != 'RGB' else out
_TB = None
def tifo_bg():
    """Deep navy with a pitch-green glow (core_long.dark_bg) plus paper grain."""
    global _TB
    if _TB is None: _TB = grain(C.dark_bg().convert('RGB'))
    return _TB.copy()

# ------------------------------------------------------------------ chapter progress bar (build_long.top_bar, for this video)
CH, BAR_ON, TOTAL = [], 0.0, 1.0
def setup(chapters, bar_on, total):
    global CH, BAR_ON, TOTAL
    CH, BAR_ON, TOTAL = chapters, bar_on, total
_ICON = {}
ICON_KEY = 'dele'
def icon():
    if ICON_KEY not in _ICON:                # Harry v7: "the top bar should have belli with his cele going across" in part 3
        f = {'dele': 'dele_jump.png', 'bell': 'bell_full_cut.png'}[ICON_KEY]
        L = clean(trim(Image.open(f'{REC}/v50-dele/src/{f}').convert('RGBA'))); _ICON[ICON_KEY] = outline(pad(sized(L, 70), 8), 4)
    return _ICON[ICON_KEY]
def top_bar(im, t):
    d = ImageDraw.Draw(im); fn = PX(30)
    tw = d.textlength('KNOWITBALL', font=fn); d.rounded_rectangle([96, 50, 96 + tw + 40, 96], radius=23, fill=DARK); d.text((96 + 20 + tw / 2, 73), 'KNOWITBALL', font=fn, fill=WHITE, anchor='mm')
    if t < BAR_ON: return
    k = eout((t - BAR_ON) / 0.9); X0, X1, Y = int(96 + tw + 80), SAFE[2], 64; Lw = (X1 - X0) * k
    d.rounded_rectangle([X0 - 5, Y - 5, X0 + Lw + 5, Y + 23], radius=14, fill=DARK); d.rounded_rectangle([X0, Y, X0 + Lw, Y + 18], radius=9, fill=(54, 60, 72))
    fx = X0 + (X1 - X0) * min(1, t / TOTAL)
    if k > 0.99: d.rounded_rectangle([X0, Y, max(X0 + 18, fx), Y + 18], radius=9, fill=GREEN)
    cur = max([i for i, (_, s) in enumerate(CH) if t >= s] or [-1])
    xs, ws, fs = [], [], []                              # lay the labels out left to right so none overlap
    for n, (nm, s) in enumerate(CH):
        c = X0 + (X1 - X0) * s / TOTAL; nx = X0 + (X1 - X0) * (CH[n + 1][1] if n + 1 < len(CH) else TOTAL) / TOTAL
        f = PX(22 if n == cur else 17); tw = d.textlength(nm, font=f); x = max(X0, (c + nx) / 2 - tw / 2)
        if xs: x = max(x, xs[-1] + ws[-1] + 16)
        xs.append(x); ws.append(tw); fs.append(f)
    over = xs[-1] + ws[-1] - X1
    if over > 0:                                         # push back from the right edge
        xs[-1] -= over
        for n in range(len(xs) - 2, -1, -1): xs[n] = min(xs[n], xs[n + 1] - ws[n] - 16)
    for n, (nm, s) in enumerate(CH):
        c = X0 + (X1 - X0) * s / TOTAL
        if c > X0 + Lw: break
        d.ellipse([c - 9, Y, c + 9, Y + 18], fill=WHITE if t >= s else (120, 128, 142), outline=DARK, width=3)
        d.text((xs[n], Y + 32), nm, font=fs[n], fill=(236, 190, 70) if 'BELLINGHAM' in nm else WHITE if n == cur else (170, 178, 190), stroke_width=3, stroke_fill=DARK)
    if k > 0.99:
        bob = 3 * math.sin(t * 9)                       # the cut-out runs along the bar
        paste_at(im, icon(), 1.0, min(max(fx, X0 + 30), X1 - 30), Y + 2 + bob)

# ------------------------------------------------------------------ Tifo captions: white boxes, ink text, the spoken word green
CAP = []
def caption(im, t, T0, T1):
    for s, e, c in CAP:
        if s <= t < min(e, T1[c[-1][1] - 1] + 0.6):
            d = ImageDraw.Draw(im); f = PX(48); sp = d.textlength(' ', font=f)
            ws = [d.textlength(w, font=f) for _, _, w in c]; tw = sum(ws) + sp * (len(c) - 1)
            x = (W - tw) / 2; y = 950
            k = eout((t - s) / 0.12); yy = y + (1 - k) * 18
            d.rectangle((x - 22, yy - 8, x + tw + 22, yy + 62), fill=WHITE)
            for (a, b, w), ww in zip(c, ws):
                on = T0[a] <= t < T1[b - 1] + 0.05
                d.text((x, yy - 4), w, font=f, fill=(20, 150, 70) if on else INK); x += ww + sp
            return

# ------------------------------------------------------------------ comment cards: slide up with a bounce, a slight tilt
def back_out(x, s=1.9):
    x = min(1, max(0, x)) - 1; return 1 + x * x * ((s + 1) * x + s)
_CR = {}
def card_layer(c, rot=-2.0):
    k = id(c)
    if k not in _CR: _CR[k] = c.rotate(rot, expand=True, resample=Image.BICUBIC)
    return _CR[k]
def draw_card(im, c, s, dur, t, n):
    kin = (t - s) / 0.42; kout = (s + dur - t) / 0.22
    dim = min(1, (t - s) / 0.18, max(0, kout))
    im.alpha_composite(Image.new('RGBA', (W, H), (0, 0, 0, int(140 * dim))))
    L = card_layer(c, -2.0 if n % 2 else 2.0)
    y0 = max(60, (870 - L.height) // 2)
    y = y0 + (1 - back_out(kin)) * 700 + (0 if kout >= 1 else (1 - kout) * 900)
    im.alpha_composite(L, ((W - L.width) // 2, int(y)))

# ------------------------------------------------------------------ creative wipes (build_long.transition, sprites in Dele's kit)
_SPR = {}
def sprite(name, t=0.0):
    key = (name, round(t * 30))
    if key not in _SPR:
        if name == 'runner':
            J = skeleton7(S3.run_at(t * 1.4), (0, 0), 0); p = J['pelvis']
            cam = Cam([p[0], 1.0, p[2] + 3.4], [p[0], 0.95, p[2]], fov=46, W=700, H=1100, cy=560)
            L = Image.new('RGBA', (700, 1100), (0, 0, 0, 0)); draw_men7(L, cam, [(J, S3.KIT['dele'], 'dele')], boxes=False)
        else:
            J = keeper_at(1.0, 2.5, 0.3); p = J['pelvis']; cam = Cam([p[0] - 3.2, p[1] + 0.2, p[2]], [p[0], p[1], p[2]], fov=55, W=900, H=900, cy=450)
            L = Image.new('RGBA', (900, 900), (0, 0, 0, 0)); draw_men7(L, cam, [(J, S3.KIT['keeper'], 'keeper')], boxes=False)
        a = np.array(L); g = (a[..., 1] > 80) & (a[..., 0] < 60) & (a[..., 2] < 70); a[g, 3] = 0; _SPR[key] = Image.fromarray(a)
    return _SPR[key]
_BI = {}
def ball_icon(r):
    if r not in _BI:
        L = Image.new('RGBA', (2 * r + 8, 2 * r + 8), (0, 0, 0, 0)); d = ImageDraw.Draw(L); c = r + 4
        d.ellipse([c - r - 3, c - r - 3, c + r + 3, c + r + 3], fill=DARK); d.ellipse([c - r, c - r, c + r, c + r], fill=WHITE)
        pts = [(c + r * 0.42 * math.cos(math.radians(-90 + 72 * i)), c + r * 0.42 * math.sin(math.radians(-90 + 72 * i))) for i in range(5)]
        d.polygon(pts, fill=(30, 30, 34))
        for i in range(5):
            a = math.radians(-90 + 72 * i); d.line([(c + r * 0.42 * math.cos(a), c + r * 0.42 * math.sin(a)), (c + r * 0.95 * math.cos(a), c + r * 0.95 * math.sin(a))], fill=(30, 30, 34), width=max(2, r // 8))
        _BI[r] = L
    return _BI[r]
def transition(kind, A, Bm, p):
    if kind == 'whip':                            # a fast push with motion smear
        q = sstep(0, 1, p); off = int(W * q); out = Image.new('RGBA', (W, H)); out.paste(A, (-off, 0)); out.paste(Bm, (W - off, 0))
        sm = 1 - abs(2 * q - 1)
        if sm > 0.05: out = out.resize((W // 24, H), Image.BILINEAR).resize((W, H), Image.BILINEAR) if sm > 0.7 else Image.blend(out.convert('RGB'), out.convert('RGB').resize((W // 12, H), Image.BILINEAR).resize((W, H), Image.BILINEAR), sm).convert('RGBA')
        return out
    if kind == 'net':
        out = (A if p < 0.5 else Bm).copy(); d = ImageDraw.Draw(out, 'RGBA')
        k = sstep(0, 0.5, p) if p < 0.5 else 1.0; z = 1 + 2.6 * sstep(0.35, 1, p); al = int(255 * (1 - sstep(0.7, 1, p)))
        if p < 0.5: d.rectangle([0, 0, W, H], fill=(8, 12, 20, int(120 * k)))
        step = 90 * z; cx, cy = W / 2, H / 2
        if al > 0 and k > 0.02:
            n = int(16 / z) + 8
            for i in range(-n, n + 1):
                for sgn in (1, -1):
                    pts = []
                    for j in range(-n, n + 1):
                        x, y = cx + (i + j) * step * 0.5 * sgn, cy + (j - i) * step * 0.5
                        r = math.hypot(x - cx, y - cy) / 900; bul = 1 + 0.35 * math.exp(-r * r * 3) * math.sin(math.pi * min(1, p * 2))
                        pts.append((cx + (x - cx) * bul, cy + (y - cy) * bul))
                    d.line(pts, fill=(245, 245, 245, int(al * min(1, k * 1.5))), width=max(3, int(5 * z)))
        return out
    if kind == 'flip':                            # 12 horizontal slats flip over
        out = A.copy(); n = 12; hh = H / n
        for i in range(n):
            q = sstep(0, 1, (p - i * 0.035) / 0.58); y0 = int(i * hh); y1 = int((i + 1) * hh)
            src, s = (A, 1 - q * 2) if q < 0.5 else (Bm, q * 2 - 1)
            strip = src.crop((0, y0, W, y1)); hs = max(1, int((y1 - y0) * s)); cy = (y0 + y1) / 2
            out.paste(Image.new('RGBA', (W, y1 - y0), (6, 8, 14, 255)), (0, y0)); out.paste(strip.resize((W, hs)), (0, int(cy - hs / 2)))
            ImageDraw.Draw(out).line([(0, y1 - 2), (W, y1 - 2)], fill=(0, 0, 0), width=4)
        return out
    if kind == 'keeper':                          # the keeper dives across and wipes the frame
        q = sstep(0, 1, p); x = -500 + q * (W + 1000); y = H * 0.8 - q * H * 0.55
        yy, xx = np.mgrid[0:H, 0:W]; m = Image.fromarray((((xx - (x - 120)) * 0.83 + (yy - (y + 60)) * -0.55) < 0).astype(np.uint8) * 255)
        out = A.copy(); out.paste(Bm, (0, 0), m); S = sprite('keeper').rotate(-15 + 25 * q, resample=Image.BICUBIC)
        out.alpha_composite(S, (int(x - S.width / 2), int(y - S.height / 2))); return out
    if kind == 'runner':                          # Dele sprints across and pulls the next shot behind him
        x = -380 + p * (W + 760); out = A.copy(); c_ = int(min(W, max(0, x)))
        if c_ > 0: out.paste(Bm.crop((0, 0, c_, H)), (0, 0))
        d = ImageDraw.Draw(out)
        for i, y in enumerate((360, 500, 640, 780, 920)):
            ln = 260 + 90 * (i % 2); d.line([(x - 260 - ln, y), (x - 260, y)], fill=WHITE, width=10 - 2 * (i % 2))
        d.rectangle([c_ - 8, 0, c_, H], fill=WHITE)
        S = sprite('runner', p * 0.56); out.alpha_composite(S, (int(x - 350), -10)); return out
    if kind == 'ball':                            # a ball flies at the lens and opens on the next shot
        q = p ** 1.8; r = 50 * math.exp(q * math.log(2600 / 50)); cx = W * (0.2 + 0.3 * sstep(0, 0.7, p)); cy = H * (1.02 - 0.52 * sstep(0, 0.7, p))
        out = A.copy()
        if p > 0.38:
            m = Image.new('L', (W, H), 0); ri = r * 0.93; ImageDraw.Draw(m).ellipse([cx - ri, cy - ri, cx + ri, cy + ri], fill=255); out.paste(Bm, (0, 0), m)
        d = ImageDraw.Draw(out)
        if p <= 0.38:
            L = ball_icon(max(8, int(r))).rotate(-p * 900, resample=Image.BICUBIC); out.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))
        else: d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=DARK, width=max(6, int(r * 0.07)))
        return out
    return A if p < 0.5 else Bm
