# v36 "The last to stay wins the UCL Golden Boot" (Harry 8 Dec 2026: "make another version of the ucl one but with players
# and to win the ucl golden boot"). v35's build with players in place of clubs: the same spinning ring with one fixed gap,
# hard sides, real physics, v35's Champions League look and v35's final sound (made in mix_sfx, no music).
# Each disc is the player's face in a circle with a thin club-colour rim. 30 of this season's Champions League scorers
# (UEFA / soccernews top-scorer tables, read 8 Dec 2026; list in script.md). Winner card: a drawn golden boot (boot.py).
#   python3 build.py --scan 1 40        (try seeds in order, print elimination length and winner)
#   python3 build.py --seed N --cast [--still T ...]
import os, sys, math, json, random, subprocess, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from multiprocessing import Pool

D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../../..")
WK = REPO + "/.recordings/v36"; V35 = REPO + "/.recordings/v35"; FR = WK + "/frames"   # faces, the boot and the mp4 live here, never in the repo
W, H, FPS, SIM = 1080, 1920, 30, 240
FONT = REPO + "/.recordings/fonts/"
def PX(n): return ImageFont.truetype(FONT + "Poppins-ExtraBold.ttf", n)
def PB(n): return ImageFont.truetype(FONT + "Poppins-Bold.ttf", n)
sys.path.insert(0, D + "/../v25-last-to-stay"); import look as V26   # Harry 7 Dec: "the sound design and colour gradient from our previous version" (v26)
CREAM, GOLD, DARK, RED = V26.CREAM, V26.GOLD, V26.DARK, V26.RED
GREEN, WHITE, LAV, SALMON, TEAL = GOLD, CREAM, (200, 214, 200), (255, 120, 104), GOLD
# Harry 7 Dec: "use the champions league colours/graphics stars" -> the competition's navy, white and silver-blue
GREEN, WHITE, LAV, SALMON, TEAL = (150, 200, 255), (255, 255, 255), (185, 200, 235), (255, 120, 140), (70, 130, 255)
GOLD, CREAM = (200, 215, 240), (255, 255, 255)
BOOTGOLD = (255, 205, 70)   # v36: the Golden Boot line, the winner glow and some confetti are gold

# 30 players who have scored in this season's Champions League (UEFA top-scorer article after matchday 5 and the soccernews
# 2026/27 table, both read 8 Dec 2026). Name as shown, SoFIFA id of our self-hosted portrait (tierlist-images/player-portraits,
# cached in .recordings/v36/faces), club colour for the rim.
RMA, MCI, BAY, BAR, PSG = (245, 245, 245), (108, 171, 221), (220, 5, 45), (165, 0, 68), (225, 35, 45)
LIV, ARS, MUN, INT, COM = (200, 16, 46), (239, 1, 7), (218, 41, 28), (0, 104, 168), (40, 120, 220)
CLUBS = [("MBAPPÉ", 231747, RMA), ("HAALAND", 239085, MCI), ("KANE", 202126, BAY), ("RAPHINHA", 233419, BAR),
         ("LAMINE YAMAL", 277643, BAR), ("DEMBÉLÉ", 231443, PSG), ("DOUVIKAS", 261478, COM), ("LUIS SUÁREZ", 245158, (0, 150, 90)),
         ("MALEN", 231447, (142, 31, 47)), ("TRESOLDI", 266895, (0, 110, 190)), ("BRUNO FERNANDES", 212198, MUN),
         ("DEMIROVIĆ", 238900, (227, 34, 25)), ("GUIRASSY", 215441, (253, 225, 0)), ("FABIÁN RUIZ", 226271, PSG),
         ("ISAK", 233731, LIV), ("LAUTARO", 231478, INT), ("VALVERDE", 239053, RMA), ("DOUÉ", 271421, PSG),
         ("CUNHA", 240243, MUN), ("FODEN", 237692, MCI), ("McTOMINAY", 237238, (18, 160, 215)), ("NICO PAZ", 277846, COM),
         ("GORDON", 242964, BAR), ("BELLINGHAM", 252371, RMA), ("JULIÁN ÁLVAREZ", 246191, (203, 53, 36)), ("GYÖKERES", 241651, ARS),
         ("WIRTZ", 256630, LIV), ("OLISE", 247827, BAY), ("EZE", 235794, ARS), ("BARCOLA", 264652, LIV)]
N = len(CLUBS)

# geometry measured off the reference (540x960, doubled)
CX, CY, R, LINE = 540, 1060, 495, 14   # Harry 7 Dec: "how slow and big the badges are" in the reference -> bigger ring for bigger badges
BR = int(os.environ.get('BR', 68))            # 112 px badges (Harry 7 Dec: "bigger badges"); was 96, near the reference's ~100; the bigger ring keeps them at 40% of its area
BRP = 30           # out clubs in the pile
FLOOR = 1904; GRAV = float(os.environ.get("GRAV", 800)); OMEGA = 0.8
VMIN, VMAX = float(os.environ.get("VMIN", 300)), float(os.environ.get("VMAX", 1050))   # the reference moves at ~500 px/s (measured), ours was ~640
EXIT_V = 320.0   # a badge leaving through the gap goes at least this fast outward, so none sits in the opening

def gap_deg(left, wait):
    # Harry 7 Dec: "let's not do the hole getting bigger thing" -> one fixed gap, set before any run. Who wins is the physics.
    return float(os.environ.get("GAP", 32))

def simulate(seed, max_t=120.0):
    rng = random.Random(seed)
    # bigger badges no longer fit a random drop, so they start on a packed hex grid, jittered and shuffled by the seed
    cells = []; step = 2 * BR + 6
    for row in range(-8, 9):
        for col in range(-8, 9):
            x = col * step + (row % 2) * step / 2; y = row * step * 0.866
            if math.hypot(x, y) < R - BR - 20: cells.append((CX + x, CY + y))
    rng.shuffle(cells); pos = [(x + rng.uniform(-2, 2), y + rng.uniform(-2, 2)) for x, y in cells[:N]]
    P = np.array(pos, float); V = np.array([[rng.uniform(-380, 380), rng.uniform(-450, 180)] for _ in range(N)])
    st = np.zeros(N, int); rad = np.full(N, float(BR)); dt = 1.0 / SIM; t = 0.0
    ang0 = rng.uniform(0, 2 * math.pi); frames, events, order = [], [], []; last_out = 0.0; t_end = None; step = 0
    rin = R - LINE / 2 - BR; clear = np.ones(N, bool)
    while t < max_t:
        left = int((st == 0).sum()); gw = math.radians(gap_deg(left, t - last_out if t_end is None else 0))
        gap_ang = ang0 + OMEGA * t
        live = st == 0
        if t_end is not None: V[live] = 0
        else: V[live, 1] += GRAV * dt
        V[st == 2, 1] += GRAV * dt
        P += V * dt
        rad[st == 2] = np.maximum(BRP, rad[st == 2] - 60 * dt)                  # an out badge shrinks to pile size as it falls
        dx = P[:, 0] - CX; dy = P[:, 1] - CY; dist = np.hypot(dx, dy) + 1e-9
        # Harry 7 Dec: "the teams aren't actually going through the hole sometimes, phasing through, make it HARD sides".
        # The ring is a solid arc with round ends. Every badge, in or out, is pushed off the nearest point of it, so the
        # only way out is through the opening, and a turning ring shoves a badge rather than sliding over it.
        near = np.where((np.abs(dist - R) < rad + LINE / 2 + 2) & ((st == 2) | (t_end is None)))[0]
        for i in near:
            a = math.atan2(dy[i], dx[i]); da = (a - gap_ang + math.pi) % (2 * math.pi) - math.pi
            if abs(da) >= gw / 2: qa = a                                          # solid part: nearest point on the line
            else: qa = gap_ang + math.copysign(gw / 2, da)                        # in the opening: the nearer round end
            qx, qy = CX + R * math.cos(qa), CY + R * math.sin(qa)
            ex, ey = P[i, 0] - qx, P[i, 1] - qy; ed = math.hypot(ex, ey); lim0 = rad[i] + LINE / 2
            if ed >= lim0: continue
            if ed < 1e-6: sg = 1 if dist[i] > R else -1; ex, ey, ed = sg * dx[i] / dist[i], sg * dy[i] / dist[i], 1.0
            ex, ey = ex / ed, ey / ed
            # the ring turns: its surface moves at OMEGA*R along the tangent
            wx, wy = -OMEGA * (qy - CY), OMEGA * (qx - CX)
            P[i] = (qx + ex * lim0, qy + ey * lim0)
            vn = (V[i, 0] - wx) * ex + (V[i, 1] - wy) * ey
            if vn < 0:
                e = 1.0 if st[i] == 0 else 0.4
                V[i, 0] -= (1 + e) * vn * ex; V[i, 1] -= (1 + e) * vn * ey
                if st[i] == 0: events.append((t, "hoop", i, min(1.0, -vn / 1400)))
        dx = P[:, 0] - CX; dy = P[:, 1] - CY; dist = np.hypot(dx, dy) + 1e-9
        for i in np.where((st == 0) & (dist > R))[0] if t_end is None else []:  # centre past the line, through the opening: out
            st[i] = 2; order.append(i); last_out = t; events.append((t, "out", i, 1.0)); clear[i] = False
            if left - 1 == 1: t_end = t; max_t = t + 9.0
            left -= 1
        if t_end is None:
            sp = np.hypot(V[:, 0], V[:, 1]) + 1e-9; m = st == 0
            V[m & (sp > VMAX)] *= (VMAX / sp[m & (sp > VMAX)])[:, None]
            V[m & (sp < VMIN)] *= (VMIN / sp[m & (sp < VMIN)])[:, None]          # never dies down
        # out badges: the ring is solid from outside (they roll off it), then the floor and the walls
        o = np.where(st == 2)[0]
        for i in o:
            ro = R + LINE / 2 + rad[i]
            if not clear[i]:                                                      # finishing its exit: keep it moving outward
                if dist[i] >= ro: clear[i] = True
                else:
                    vr = (V[i, 0] * dx[i] + V[i, 1] * dy[i]) / dist[i]
                    if vr < EXIT_V: V[i] += (dx[i] / dist[i] * (EXIT_V - vr), dy[i] / dist[i] * (EXIT_V - vr))
            if P[i, 1] > FLOOR - rad[i]:
                P[i, 1] = FLOOR - rad[i]
                if V[i, 1] > 0: V[i, 1] *= -0.25
                V[i, 0] *= 0.98
            if P[i, 1] > CY + 0.6 * R:                                          # walls only below the ring's widest part, so an
                if P[i, 0] < rad[i]: P[i, 0] = rad[i]; V[i, 0] = abs(V[i, 0]) * 0.4   # out badge never wedges between ring and edge
                if P[i, 0] > W - rad[i]: P[i, 0] = W - rad[i]; V[i, 0] = -abs(V[i, 0]) * 0.4
        # badge on badge, within the same group
        ddx = P[None, :, 0] - P[:, None, 0]; ddy = P[None, :, 1] - P[:, None, 1]; dd = np.hypot(ddx, ddy)
        lim = rad[:, None] + rad[None, :]; same = st[:, None] == st[None, :]
        ii, jj = np.nonzero(np.triu(same & (dd < lim) & (dd > 0), 1))
        for i, j in zip(ii, jj):
            if st[i] == 0 and t_end is not None: continue
            nx, ny = ddx[i, j] / dd[i, j], ddy[i, j] / dd[i, j]; ov = lim[i, j] - dd[i, j]
            P[i] -= (nx * ov / 2, ny * ov / 2); P[j] += (nx * ov / 2, ny * ov / 2)
            rv = (V[j, 0] - V[i, 0]) * nx + (V[j, 1] - V[i, 1]) * ny
            if rv < 0:
                e = 1.0 if st[i] == 0 else 0.2; k = -(1 + e) * rv / 2
                V[i] -= (k * nx, k * ny); V[j] += (k * nx, k * ny)
                if st[i] == 0 and -rv > 300: events.append((t, "clack", i, min(1.0, -rv / 1600)))
        if step % (SIM // FPS) == 0: frames.append((t, P.copy(), st.copy(), rad.copy(), gap_ang, gw))
        t += dt; step += 1
    winner = int(np.where(st == 0)[0][0]) if t_end is not None else None
    return frames, events, order, winner, t_end

# ------------------------------------------------------------------ drawing
def _bg_purple():   # the reference's purple, kept for the record
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    top = np.array([67, 8, 72], np.float32); glow = np.array([104, 22, 118], np.float32); bot = np.array([12, 0, 18], np.float32)
    g = np.exp(-(((xx - CX) / 560) ** 2 + ((yy - CY + 60) / 640) ** 2))[..., None]
    col = top + (glow - top) * g
    f = np.clip((yy - 1250) / 600, 0, 1)[..., None]; col = col * (1 - f) + bot * f
    return Image.fromarray(col.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA")
def _bg_grad():
    # Harry 7 Dec: "more gradient than pitch lines", "more contrast between the circle and background":
    # a deep green radial gradient, lit behind the ring, near-black at the edges; the stripes are only a hint.
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - CX) / 760) ** 2 + ((yy - CY + 120) / 1050) ** 2)
    hi = np.array([30, 92, 52], np.float32); lo = np.array([3, 14, 9], np.float32)
    u = np.clip(r, 0, 1)[..., None] ** 1.3; col = hi * (1 - u) + lo * u
    stripe = (((xx // 180) % 2) * 0.05 - 0.025)[..., None]; col = col * (1 + stripe)
    return Image.fromarray(col.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA")
def _star(d, cx, cy, r, fill, rot=-90):
    pts = [(cx + (r if k % 2 == 0 else r * 0.5) * math.cos(math.radians(rot + 36 * k)), cy + (r if k % 2 == 0 else r * 0.5) * math.sin(math.radians(rot + 36 * k))) for k in range(10)]
    d.polygon(pts, fill=fill)

def _bg_ucl(logo=True):
    """Champions League look: royal blue lit behind the ring into navy and near-black, the starball faint and silver
    behind the ring, big white stars round the header and below the ring, a sprinkle of small ones."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - CX) / 820) ** 2 + ((yy - CY + 80) / 1150) ** 2); u = np.clip(r, 0, 1)[..., None] ** 1.2
    col = np.array((24, 44, 165), np.float32) * (1 - u) + np.array((2, 4, 28), np.float32) * u
    im = Image.fromarray(col.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA")
    lg = Image.open(V35 + "/ucl_logo.png").convert("RGBA").crop((0, 0, 500, 268)); lg = lg.crop(lg.getbbox())
    s = 2 * R + 80; lg = lg.resize((s, int(lg.height * s / lg.width)), Image.LANCZOS)
    sil = Image.new("RGBA", lg.size, (215, 228, 255, 0)); sil.putalpha(lg.getchannel("A").point(lambda v: v * 40 // 255))
    im.alpha_composite(sil, (CX - lg.width // 2, CY - lg.height // 2))
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
    for x0, wd, al in ((-300, 200, 30), (330, 100, 20), (820, 240, 26)):
        od.polygon([(x0, H), (x0 + wd, H), (x0 + wd + 700, 0), (x0 + 700, 0)], fill=(110, 160, 255, al))
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(50)))
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
    for x, y, rr, rot in ((70, 90, 46, -80), (1010, 110, 54, -100), (60, 400, 30, -92), (1030, 410, 34, -85),
                          (70, 1640, 40, -95), (1015, 1665, 48, -78)):
        _star(od, x, y, rr, (255, 255, 255, 215), rot)
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(10))); im.alpha_composite(o)
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o); rng = random.Random(9)
    for _ in range(170):
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        if 150 < x < 930 and 150 < y < 545: continue                            # keep the titles clear
        _star(od, x, y, rng.choice((3, 4, 5, 6, 8)), (235, 242, 255, rng.randint(60, 190)), rng.uniform(0, 72))
    im.alpha_composite(o)
    # Harry 8 Dec: Knowitball logo on every UCL piece. Painted into the background, so falling badges pass in front of it.
    if logo:
        sys.path.insert(0, REPO + "/docs/marketing/statics"); from kit2 import brand_big
        brand_big(im, cx=W // 2, y=1600, icon=96, size=54)
    return im
BG = _bg_ucl()
_GRAIN = None
def grade(im, T):
    """v26 film grade: grain + vignette, the last pass on every frame"""
    global _GRAIN
    if _GRAIN is None:
        rng = np.random.default_rng(5); _GRAIN = []
        for _ in range(4):
            n = rng.normal(0, 1, (H // 2, W // 2)); g = Image.fromarray(np.clip(128 + n * 40, 0, 255).astype("uint8")).resize((W, H), Image.BILINEAR)
            _GRAIN.append(Image.merge("RGBA", (g, g, g, Image.new("L", (W, H), 16))))
        yy, xx = np.mgrid[0:H, 0:W]; r = np.hypot((xx - W / 2) / (W * 0.62), (yy - H / 2) / (H * 0.62))
        v = np.clip((r - 0.55) / 0.6, 0, 1) ** 1.6 * 130
        _GRAIN.append(Image.merge("RGBA", (Image.new("L", (W, H), 0),) * 3 + (Image.fromarray(v.astype("uint8")),)))
    im.alpha_composite(_GRAIN[4]); im.alpha_composite(_GRAIN[int(T * FPS) % 4])

HEADK = float(os.environ.get('HEADK', 1.3))
def _head_neck(src):
    """v26's cut: head and neck with the whole chin, the shoulders taken off (the portrait is already cut from its background)."""
    A = np.array(src.getchannel("A")); al = A > 60; Hh, Wd = al.shape
    spans = [(r.nonzero()[0][0], r.nonzero()[0][-1]) if r.any() else None for r in al]
    hw = np.median([q[1] - q[0] for q in spans[40:70] if q]); cx = np.median([(q[0] + q[1]) / 2 for q in spans[40:70] if q])
    R0 = 100
    for y in range(92, Hh):                                        # where the shoulders start (wider than the head)
        q = spans[y]
        if q and q[1] - q[0] > 1.10 * hw: R0 = y; break
    nw = 0.34 * hw; bottom = min(Hh - 1, R0 + 10); big = 4
    M = Image.new("L", (Wd * big, Hh * big), 0); d = ImageDraw.Draw(M)
    d.rectangle([0, 0, Wd * big, R0 * big], fill=255)
    d.rectangle([(cx - nw) * big, (R0 - 1) * big, (cx + nw) * big, max(R0, bottom - nw) * big], fill=255)
    d.ellipse([(cx - nw) * big, (bottom - 2 * nw) * big, (cx + nw) * big, bottom * big], fill=255)
    M = np.array(M.resize((Wd, Hh), Image.LANCZOS))
    h = src.copy(); h.putalpha(Image.fromarray(np.minimum(A, M))); return h.crop(h.getbbox())

def _badge(fid, box, rim=(255, 255, 255)):
    """v2 (Harry 8 Dec: "bit hard to tell who's who, let's make the players faces full with an outline"): the player's whole
    head cut-out, no circle, with a thick white sticker outline and a thin club-colour line round it. Sized so the sticker's
    height is HEADK (1.3) x the collision circle (heads are taller than wide). The 120 px portrait is upscaled in two LANCZOS steps,
    then lightly sharpened."""
    h = _head_neck(Image.open(f"{WK}/faces/{fid}.png").convert("RGBA"))
    ow = max(3, round(box * 0.075)); cw = max(2, round(box * 0.03))      # white outline, club line
    th = box * HEADK - 2 * (ow + cw); k = th / h.height
    mid = h.resize((h.width * 2, h.height * 2), Image.LANCZOS)
    h = mid.resize((max(1, round(h.width * k)), max(1, round(th))), Image.LANCZOS)
    rgb = h.convert("RGB").filter(ImageFilter.UnsharpMask(radius=1.2, percent=70 if k > 1.2 else 40, threshold=2)); h = Image.merge("RGBA", (*rgb.split(), h.getchannel("A")))
    p = ow + cw + 4; S = (h.width + 2 * p, h.height + 2 * p)
    A = Image.new("L", S, 0); A.paste(h.getchannel("A").point(lambda v: 255 if v > 100 else 0), (p, p))
    def grow(m, r): return m.filter(ImageFilter.GaussianBlur(r * 0.55)).point(lambda v: 255 if v > 30 else 0).filter(ImageFilter.GaussianBlur(0.6))
    wm = grow(A, ow); cm = grow(wm, cw)
    out = Image.new("RGBA", S, rim + (0,)); out.putalpha(cm)
    wl = Image.new("RGBA", S, (255, 255, 255, 0)); wl.putalpha(wm); out.alpha_composite(wl); out.alpha_composite(h, (p, p))
    sh = Image.new("RGBA", (S[0] + 16, S[1] + 16)); a = Image.new("RGBA", S, (0, 0, 0, 0)); a.putalpha(cm.point(lambda v: v * 130 // 255))
    sh.alpha_composite(a, (8, 12)); sh = sh.filter(ImageFilter.GaussianBlur(5)); sh.alpha_composite(out, (8, 8)); return sh
_BC = {}
def badge(i, box):
    box = int(round(box / 2) * 2); k = (i, box)
    if k not in _BC: _BC[k] = _badge(CLUBS[i][1], box, CLUBS[i][2])
    return _BC[k]

def _logo():
    l = Image.open(V35 + "/ucl_logo.png").convert("RGBA"); a = l.getchannel("A")
    star = a.crop((0, 0, l.width, int(l.height * 0.47))); star = star.crop(star.getbbox())
    w = Image.new("RGBA", star.size, WHITE + (255,)); w.putalpha(star); h = 116; return w.resize((int(w.width * h / w.height), h), Image.LANCZOS)
LOGO = _logo()
TROPHY = Image.open(WK + "/golden_boot.png").convert("RGBA")   # drawn by boot.py, no third-party image

def ctext(d, y, s, f, fill, shadow=True, im=None):
    if shadow and im is not None:
        sh = Image.new("RGBA", im.size); ImageDraw.Draw(sh).text((W / 2, y + 4), s, font=f, fill=DARK + (170,), anchor="mm"); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
    ImageDraw.Draw(im).text((W / 2, y), s, font=f, fill=fill, anchor="mm")
def fit(s, mk, size, maxw):
    d = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    while size > 12 and d.textlength(s, font=mk(size)) > maxw: size -= 2
    return mk(size)

HEAD = None
def header():
    im = Image.new("RGBA", (W, H)); im.alpha_composite(LOGO, ((W - LOGO.width) // 2, 26))
    ctext(None, 196, "THE LAST TO STAY", PX(80), WHITE, im=im)
    ctext(None, 284, "WINS THE UCL GOLDEN BOOT", fit("WINS THE UCL GOLDEN BOOT", PX, 80, 1036), BOOTGOLD, im=im)
    ctext(None, 358, "COMMENT YOUR PICK BEFORE THE END", PB(28), LAV, shadow=False, im=im)
    return im

def ring(im, gap_ang, gw, glow=True):
    lay = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lay)
    a0 = math.degrees(gap_ang + gw / 2); a1 = math.degrees(gap_ang - gw / 2) + 360
    box = [CX - R, CY - R, CX + R, CY + R]; d.arc(box, a0, a1, fill=(255, 255, 255), width=LINE)
    for a in (gap_ang + gw / 2, gap_ang - gw / 2):                              # round caps, as in the reference
        x, y = CX + (R - LINE / 2) * math.cos(a), CY + (R - LINE / 2) * math.sin(a); d.ellipse([x - LINE / 2 - 1, y - LINE / 2 - 1, x + LINE / 2 + 1, y + LINE / 2 + 1], fill=(255, 255, 255))
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sh.putalpha(lay.getchannel("A").filter(ImageFilter.GaussianBlur(9)).point(lambda v: min(255, v * 2) * 150 // 255))
    im.alpha_composite(sh)                                                       # a dark halo so the white line stands off the green
    if glow:
        g = lay.filter(ImageFilter.GaussianBlur(16)); g.putalpha(g.getchannel("A").point(lambda v: v * 150 // 255)); im.alpha_composite(g)
    im.alpha_composite(lay)

def ease(u): u = max(0.0, min(1.0, u)); return 1 - (1 - u) ** 3
def backout(u):
    u = max(0.0, min(1.0, u)); c = 1.6; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2

def frame(k):
    t, P, st, rad, gap_ang, gw = F[k]; im = BG.copy()
    left = int((st == 0).sum()); fin = T_END is not None and t >= T_END
    wt = t - T_END if fin else -1
    # v2: the ring is drawn over the heads in play (below), so a head pressed on the line sits behind it, never across it
    # the winner card: teal glow, trophy, the badge in front
    if wt >= 0.55:
        u = ease((wt - 0.55) / 0.5)
        g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([CX - 340, CY - 370, CX + 340, CY + 340], fill=(255, 190, 60) + (int(130 * u),)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
        tw_ = int(700 * (0.85 + 0.15 * backout((wt - 0.55) / 0.5))); tr = TROPHY.resize((tw_, int(TROPHY.height * tw_ / TROPHY.width)), Image.LANCZOS)
        tr.putalpha(tr.getchannel("A").point(lambda v: int(v * u))); im.alpha_composite(tr, (CX - tr.width // 2, CY - 130 - tr.height // 2))
    d = ImageDraw.Draw(im)
    # clubs: in play, then the out ones on top (falling over the ring, and the pile)
    for grp in (0, 2):
        if grp == 2: ring(im, gap_ang, gw)
        for i in np.where(st == grp)[0]:
            x, y = P[i]
            if grp == 0 and fin and i == WIN:                                   # the winner glides to the front of the trophy and grows
                u = ease((wt - 0.45) / 0.55); x = x + (CX - x) * u; y = y + (CY + 200 - y) * u; b = badge(i, 2 * BR * (1 + 0.95 * u))
            else:
                b = badge(i, 2 * rad[i])
            im.alpha_composite(b, (int(x - b.width / 2), int(y - b.height / 2)))
            if grp == 0 and left <= 3 and not (fin and wt >= 0.45):            # names show once 3 are left
                ImageDraw.Draw(im).text((x, y - b.height / 2 - 2), CLUBS[i][0], font=PX(26), fill=WHITE, anchor="mm", stroke_width=2, stroke_fill=DARK)
    # the pop where a club went out
    for to, i, xo, yo in OUTS:
        a = t - to
        if 0 <= a < 0.45:
            rr = 34 + 70 * ease(a / 0.45); al = int(230 * (1 - a / 0.45))
            ImageDraw.Draw(im).ellipse([xo - rr, yo - rr, xo + rr, yo + rr], outline=(255, 255, 255, al), width=3)
    im.alpha_composite(HEAD); d = ImageDraw.Draw(im)
    if wt < 0.55:
        n = left; f1, f2 = PX(100), PX(46); w1 = d.textlength(str(n), font=f1); w2 = d.textlength(" PLAYERS LEFT" if n != 1 else " PLAYER LEFT", font=f2)
        x0 = (W - w1 - w2) / 2; d.text((x0, 470), str(n), font=f1, fill=GREEN, anchor="ls"); d.text((x0 + w1, 470), " PLAYERS LEFT" if n != 1 else " PLAYER LEFT", font=f2, fill=WHITE, anchor="ls")
        last = [o for o in OUTS if o[0] <= t]
        if last and t - last[-1][0] < 1.6: d.text((W / 2, 522), "OUT:  " + CLUBS[last[-1][1]][0], font=PB(30), fill=SALMON, anchor="mm")
    else:
        u = ease((wt - 0.55) / 0.35)
        ctext(None, 440 + 20 * (1 - u), CLUBS[WIN][0], fit(CLUBS[WIN][0], PX, 76, 1010), WHITE + (int(255 * u),), im=im)
        ctext(None, 524, "WINS THE GOLDEN BOOT!", PX(40), BOOTGOLD + (int(255 * u),), shadow=False, im=im)
        if wt >= 1.1:
            v = ease((wt - 1.1) / 0.35); ctext(None, 1490 + 16 * (1 - v), "DID YOU GUESS IT?", PX(50), WHITE + (int(255 * v),), im=im)
        # confetti, seeded so every frame agrees
        rng = np.random.default_rng(35); cn = 160
        cx0 = rng.uniform(0, W, cn); cy0 = rng.uniform(-H, 0, cn); vy = rng.uniform(260, 520, cn); sw = rng.uniform(0, 6.28, cn); col = rng.integers(0, 4, cn)
        cc = [(255, 255, 255), (255, 205, 70), (90, 150, 255), (255, 225, 140)]; s = wt - 0.55; c = Image.new("RGBA", (W, H)); cd = ImageDraw.Draw(c)
        for q in range(cn):
            y = cy0[q] + vy[q] * s
            if 0 < y < H:
                x = cx0[q] + 26 * math.sin(sw[q] + s * 3); w_ = 10 * abs(math.cos(sw[q] + s * 5)) + 2
                cd.rectangle([x - w_ / 2, y - 4, x + w_ / 2, y + 4], fill=cc[col[q]] + (230,))
        im.alpha_composite(c)
    if fin and wt < 0.5:                                                        # the flash as the last club goes
        fl = Image.new("RGBA", (W, H), (255, 255, 255, int(90 * (1 - wt / 0.5)))); im.alpha_composite(fl)
    grade(im, t); return im.convert("RGB")

def raw(k): return frame(k).tobytes()

# ------------------------------------------------------------------ sound
def load(p, sr=44100):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", p, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).copy(); nz = np.where(np.abs(a) > 0.02 * (np.abs(a).max() + 1e-9))[0]
    return a[max(0, nz[0] - 40):] if len(nz) else a
V25SFX = REPO + "/docs/marketing/videos/v25-last-to-stay/sfx/"
CANNON = REPO + "/.recordings/v26/sfx/cannon_es.mp3"     # the recorded distant cannon v26 uses (Epidemic Sound via Higgsfield, licensed), never in the repo
MUSIC = REPO + "/.recordings/v26/music/gta4slowed.mp3"   # GTA IV (Slowed), as v26 (Harry: "we've used it quite a few times and the videos do well"), never in the repo
MUSIC_IN, MUSIC_GAIN = 4.5, float(os.environ.get("MUSIC_GAIN", "0.42"))
def mix(events, order_t, total):
    m_ = os.environ.get("MIX", "sfx")
    if m_ == "sfx": return mix_sfx(events, order_t, total)
    if m_ == "ref": return mix_ref(order_t, total)
    """v26's final sound design (Harry 7 Dec): bounce pings per club, clacks, a real distant cannon on every exit (the crowd
    and the music dip under it), a kick-off whistle, a crowd bed that swells as clubs go, a heartbeat once 3 are left, a
    roar and one bass-drum hit for the winner, GTA IV (Slowed) leading underneath."""
    sr = 44100; out = np.zeros(int(total * sr) + sr, np.float32)
    S = {k: load(V25SFX + k + ".mp3") for k in ("hoop", "clack", "kickoff", "crowd", "heartbeat", "roar", "drum")}
    c = load(CANNON)[: int(4.6 * sr)].copy(); f = int(1.8 * sr); c[-f:] *= np.linspace(1, 0, f) ** 2; S["boom"] = c
    for k in S: S[k] = S[k] / (np.abs(S[k]).max() + 1e-9)
    def add(a, t0, g):
        s = int(t0 * sr)
        if 0 <= s < len(out): out[s:s + len(a)] += (a * g)[: len(out) - s]
    pitch = lambda a, f: np.interp(np.arange(0, len(a) - 1, f), np.arange(len(a)), a).astype(np.float32)
    per = {}
    for t0, kind, i, g in sorted(events):
        if kind == "out": continue
        key = (int(t0 * FPS), kind); cap = 2 if kind == "hoop" else 1
        if per.get(key, 0) >= cap: continue
        per[key] = per.get(key, 0) + 1
        if kind == "hoop": add(pitch(S["hoop"], 0.8 + 0.5 * ((i * 7) % 36) / 35), t0, 0.25 + 0.55 * g)
        else: add(S["clack"], t0, 0.15 + 0.4 * g)
    last = -9.0
    for t0 in order_t:                                                         # one cannon per exit, never two within 0.45 s
        if t0 - last >= 0.45: last = t0; add(S["boom"], t0 + 0.03, 0.95)
    add(S["kickoff"], 0.05, 0.7)
    tv = np.arange(len(out)) / sr; outs = np.array(order_t)
    left = N - np.searchsorted(outs, tv)
    gain = (0.07 + 0.16 * (1 - (left - 1) / (N - 1))); gain = np.where(tv > T_END, 0.05, gain) * np.minimum(1, tv / 0.6)
    for t0 in outs:
        w = (tv >= t0) & (tv < t0 + 1.6); gain[w] *= 1 - 0.7 * np.clip(1 - (tv[w] - t0) / 1.6, 0, 1) ** 0.5
    bed = np.tile(S["crowd"], int(len(out) / len(S["crowd"])) + 2)[: len(out)]
    out += bed * gain.astype(np.float32) * 0.45                                # music on, so the crowd steps back
    hb = outs[N - 4] + 0.3
    while hb < T_END - 0.3: add(S["heartbeat"], hb, 0.75); hb += 0.72
    add(S["roar"], T_END + 0.1, 0.7); add(S["drum"], T_END + 0.6, 0.9)
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-ss", str(MUSIC_IN), "-i", MUSIC, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    m = np.frombuffer(raw, np.float32).copy()[: len(out)]; m = np.pad(m, (0, len(out) - len(m))); m /= np.sqrt((m[m != 0] ** 2).mean()) + 1e-9
    mg = np.full(len(out), MUSIC_GAIN, np.float32) * np.minimum(1, tv / 0.4)
    for t0 in outs:
        w = (tv >= t0) & (tv < t0 + 1.4); mg[w] *= 1 - 0.3 * np.clip(1 - (tv[w] - t0) / 1.4, 0, 1)
    mg = np.where(tv > T_END, mg * 0.8, mg); e = tv > total - 1.2; mg[e] *= np.clip((total - tv[e]) / 1.2, 0, 1)
    out += m * mg; out = np.tanh(out * 0.9)
    p = WK + "/mix.f32"; out[: int(total * sr)].tofile(p); return p

def mix_ref(order_t, total):
    """Mix B (Harry 7 Dec: the reference's sound is 'more satisfying'). Like the reference: the music leads all the way,
    no cannon, no pings, no crowd; one soft pop per exit, the music dips a touch before the last two exits, a cheer for the winner.
    Harry 7 Dec: "remove the gta audio" -> the music is our own ElevenLabs 94 bpm beat (.recordings/v35/sfx/music.mp3)."""
    sr = 44100; out = np.zeros(int(total * sr) + sr, np.float32)
    S = {k: load(WK + "/sfx/" + k + ".mp3") for k in ("pop", "cheer", "confetti")}
    S["drum"] = load(V25SFX + "drum.mp3")
    for k in S: S[k] = S[k] / (np.abs(S[k]).max() + 1e-9)
    def add(a, t0, g):
        s = int(t0 * sr)
        if 0 <= s < len(out): out[s:s + len(a)] += (a * g)[: len(out) - s]
    last = -9.0
    for t0 in order_t:
        if t0 - last >= 0.2: last = t0; add(S["pop"], t0, 0.35)
    for t0 in order_t[-2:]: add(S["drum"], t0, 0.6)
    add(S["cheer"], T_END + 0.1, 0.55); add(S["confetti"], T_END + 0.6, 0.4)
    tv = np.arange(len(out)) / sr
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", WK + "/sfx/music.mp3", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    m = np.frombuffer(raw, np.float32).copy()[: len(out)]; m = np.pad(m, (0, len(out) - len(m))); m /= np.sqrt((m[m != 0] ** 2).mean()) + 1e-9
    mg = np.full(len(out), 0.62, np.float32) * np.minimum(1, tv / 0.4)
    for t0 in order_t[-2:]:
        w = (tv >= t0 - 1.6) & (tv < t0); mg[w] *= 1 - 0.55 * ((tv[w] - (t0 - 1.6)) / 1.6)
    e = tv > total - 1.2; mg[e] *= np.clip((total - tv[e]) / 1.2, 0, 1)
    out += m * mg; out = np.tanh(out * 0.9)
    p = WK + "/mix.f32"; out[: int(total * sr)].tofile(p); return p

def mix_sfx(events, order_t, total):
    """Harry 7 Dec: "no music needed, just very satisfying sound effects". All made here, nothing licensed:
    each club has its own soft marimba note (pentatonic, so any mix of bounces sounds in tune), soft wood ticks when
    badges touch, a bubble pop plus a bell on every exit whose note climbs as the field shrinks, a low thump and a
    chord on the last two exits, a rising arpeggio and a cheer for the winner. A small room reverb glues it."""
    sr = 44100; out = np.zeros(int(total * sr) + 2 * sr, np.float32)
    PENT = [0, 2, 4, 7, 9]; note = lambda k: 261.63 * 2 ** ((12 * (k // 5) + PENT[k % 5]) / 12)
    tt = lambda d: np.arange(int(d * sr)) / sr
    def marimba(f, d=0.5):
        x = tt(d); return (np.sin(2 * np.pi * f * x) * np.exp(-x * 9) + 0.25 * np.sin(2 * np.pi * 4 * f * x) * np.exp(-x * 30)
                           + 0.08 * np.sin(2 * np.pi * 10 * f * x) * np.exp(-x * 60)) * np.minimum(1, x / 0.002)
    def bell(f, d=1.4):
        x = tt(d); return (np.sin(2 * np.pi * f * x) * np.exp(-x * 3.2) + 0.5 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 5)
                           + 0.25 * np.sin(2 * np.pi * 5.4 * f * x) * np.exp(-x * 9)) * np.minimum(1, x / 0.003)
    def bubble(f0=280, f1=1100, d=0.13):
        x = tt(d); ph = 2 * np.pi * np.cumsum(f0 + (f1 - f0) * (x / d) ** 0.6) / sr; return np.sin(ph) * np.exp(-x * 26) * np.minimum(1, x / 0.001)
    def thump(d=0.6):
        x = tt(d); ph = 2 * np.pi * np.cumsum(48 + 90 * np.exp(-x * 30)) / sr; return np.sin(ph) * np.exp(-x * 6)
    rng = np.random.default_rng(3)
    def tick(d=0.04):
        x = tt(d); n = rng.normal(0, 1, len(x)); n = np.convolve(n, np.ones(6) / 6, "same"); return (n * np.exp(-x * 140) + 0.6 * np.sin(2 * np.pi * 1900 * x) * np.exp(-x * 120))
    def add(a, t0, g):
        s0 = int(t0 * sr)
        if 0 <= s0 < len(out): out[s0:s0 + len(a)] += (a * g).astype(np.float32)[: len(out) - s0]
    notes = [marimba(note(k)) for k in range(10)]; TK = tick()
    per = {}
    for t0, kind, i, g in sorted(events):
        if kind == "out" or (T_END is not None and t0 > T_END): continue
        key = (int(t0 * 20), kind); cap = 3 if kind == "hoop" else 2              # at most 3 notes per 50 ms: busy, never mush
        if per.get(key, 0) >= cap: continue
        per[key] = per.get(key, 0) + 1
        if kind == "hoop": add(notes[(i * 7) % 10], t0, 0.10 + 0.32 * g)
        else: add(TK, t0, 0.05 + 0.12 * g)
    n_out = len(order_t)
    for k, t0 in enumerate(order_t):
        add(bubble(), t0, 0.55)
        add(bell(note(5 + int(10 * k / max(1, n_out - 1)))), t0 + 0.02, 0.22)   # the exit bell climbs two octaves over the run
    for t0 in order_t[-2:]:
        add(thump(), t0, 0.9); [add(bell(note(k)), t0 + 0.03, 0.18) for k in (10, 12, 14)]
    if T_END is not None:
        for j, k in enumerate((10, 12, 13, 15, 17, 20)): add(bell(note(k), 2.0), T_END + 0.35 + 0.09 * j, 0.24)
        S = {k: load(V35 + "/sfx/" + k + ".mp3") for k in ("cheer", "confetti")}   # v35's licensed cheer and confetti
        for k in S: S[k] = S[k] / (np.abs(S[k]).max() + 1e-9)
        add(S["cheer"], T_END + 0.2, 0.45); add(S["confetti"], T_END + 0.6, 0.35)
    ir_t = tt(0.7); ir = rng.normal(0, 1, len(ir_t)) * np.exp(-ir_t * 7); ir[0] = 0; ir /= np.abs(ir).sum() / 6
    wet = np.convolve(out, ir.astype(np.float32))[: len(out)] * 0.18
    out = out + wet; tv = np.arange(len(out)) / sr; e = tv > total - 0.8; out[e] *= np.clip((total - tv[e]) / 0.8, 0, 1)
    out /= np.sqrt((out[out != 0] ** 2).mean()) * 6 + 1e-9; out = (np.tanh(out * 2.2) / math.tanh(2.2)).astype(np.float32)
    p = WK + "/mix.f32"; out[: int(total * sr)].tofile(p); return p

# ------------------------------------------------------------------ main
F = None; T_END = None; WIN = None; OUTS = []
if __name__ == "__main__":
    a = sys.argv
    if "--scan" in a:
        s0, s1 = int(a[a.index("--scan") + 1]), int(a[a.index("--scan") + 2])
        for s in range(s0, s1 + 1):
            _, _, order, win, te = simulate(s); print(s, None if te is None else round(te, 1), CLUBS[win][0] if win is not None else "-", flush=True)
        sys.exit()
    seed = int(a[a.index("--seed") + 1]); F, E, order, WIN, T_END = simulate(seed)
    if "--cast" in a:
        # Harry 7 Dec: "some of the bigger clubs in longer for retention and bouncing around for a while". Every badge is the
        # same size and weight, so the run is the same; only the badges are moved so the big six take the last six places.
        # Their order among themselves is a seeded shuffle (not picked by hand).
        BIG = ["MBAPPÉ", "HAALAND", "KANE", "RAPHINHA", "LAMINE YAMAL", "DEMBÉLÉ"]   # v36: the six biggest names (Salah is at Trabzonspor this season)
        big = [c for c in CLUBS if c[0] in BIG]; random.Random(seed).shuffle(big)
        rest = [c for c in CLUBS if c[0] not in BIG]
        finish = [WIN] + order[::-1]                       # ball indexes, 1st place first
        new = [None] * N
        for place, ball in enumerate(finish[:6]): new[ball] = big[place]
        for ball in range(N):
            if new[ball] is None: new[ball] = rest.pop(0)
        CLUBS[:] = new
    tt = [e[0] for e in E if e[1] == "out"]
    OUTS = []
    for t0, kind, i, _ in E:
        if kind == "out":
            k = min(range(len(F)), key=lambda q: abs(F[q][0] - t0)); OUTS.append((t0, i, F[k][1][i][0], F[k][1][i][1]))
    HEAD = header(); TOTAL = round(T_END + 2.8, 2)   # Harry 7 Dec: "the last 5 seconds is too long"; the card is complete by 1.5 s; F = [f for f in F if f[0] <= TOTAL]
    if "--still" in a:
        for s in a[a.index("--still") + 1:]:
            k = int(float(s) * FPS); frame(min(k, len(F) - 1)).save(f"{WK}/still_{float(s):05.1f}.jpg", quality=90)
        sys.exit()
    F = [f for f in F if f[0] <= TOTAL]   # v35 left the extra frames to ffmpeg -shortest; a pipe needs them trimmed
    wav = mix(E, tt, TOTAL); OUT = WK + "/knowitball-v36-last-to-stay-ucl-golden-boot" + os.environ.get("OUTSFX", "-v2") + ".mp4"   # has v35's licensed cheer and the portraits: kept out of the repo
    # frames go straight into ffmpeg, none saved to disk (the disk is nearly full)
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-framerate", str(FPS), "-i", "-",
                           "-f", "f32le", "-ar", "44100", "-ac", "1", "-i", wav, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
                           "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-14:TP=-1.5", "-shortest", OUT], stdin=subprocess.PIPE)
    with Pool(4) as p:
        for buf in p.imap(raw, range(len(F)), chunksize=4): ff.stdin.write(buf)
    ff.stdin.close(); ff.wait()
    json.dump(dict(seed=seed, winner=CLUBS[WIN][0], order=[CLUBS[i][0] for i in order], elimination_end=round(T_END, 2), total=TOTAL), open(WK + "/run" + os.environ.get("OUTSFX", "-v2") + ".json", "w"), indent=1)
    print(OUT, "seed", seed, "winner", CLUBS[WIN][0], "elimination", round(T_END, 1), "total", TOTAL)
