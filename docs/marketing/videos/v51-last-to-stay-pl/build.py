# v51 "The last to stay wins the Premier League" (Harry 11 Dec 2026: "let's remake mikeys vid of this, I feel like we can
# maximise watch time more in the order of them leaving and the times, also make it more premier league looking, and clearer").
# The v35 engine (one fixed 32 deg gap, hard sides, anonymous balls first, then badges cast by exit order) with:
#   - a watch-time rule for the seed: the first seed (in order) whose anonymous run meets WATCH_SPEC is used. Never the winner.
#   - the phone safe zone: nothing important above y 270 or below y 1480, and 130 px clear each side (tall phones crop ~100 px a side).
#   - the Premier League's own colours (#37003C purple, #00FF85 green, #FF2882 pink, #04F5FF cyan) and our own angular stripes.
#   - bigger badges on white discs, no shrinking, no tiny labels; a big "N LEFT" and "OUT · CLUB · 20TH" callout per exit.
#   python3 build.py --scan 1 200          (prints each seed's exit timeline and whether it passes; stops at the first pass)
#   python3 build.py --seed N --cast [--still T ...]
import os, sys, math, json, random, subprocess, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from multiprocessing import Pool

D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../../..")
WK = REPO + "/.recordings/v51"; FR = WK + "/frames"; os.makedirs(WK, exist_ok=True)
W, H, FPS, SIM = 1080, 1920, 30, 240
FONT = REPO + "/.recordings/fonts/"
def PX(n): return ImageFont.truetype(FONT + "Poppins-ExtraBold.ttf", n)
def PB(n): return ImageFont.truetype(FONT + "Poppins-Bold.ttf", n)

# Premier League colours
PURPLE, GREEN, PINK, CYAN, WHITE = (55, 0, 60), (0, 255, 133), (255, 40, 130), (4, 245, 255), (255, 255, 255)
LAV, DARK = (225, 200, 235), (20, 0, 24)

# the 20 clubs (PREMIER_LEAGUE_CLUBS, lib/star/clubs.ts), short names from CLUB_SHORT_NAMES, ESPN team id for the badge
CLUBS = [("ARSENAL", 359), ("BOURNEMOUTH", 349), ("LIVERPOOL", 364), ("LEEDS", 357), ("PALACE", 384), ("BRENTFORD", 337),
         ("HULL", 306), ("BRIGHTON", 331), ("EVERTON", 368), ("NEWCASTLE", 361), ("FOREST", 393), ("IPSWICH", 373),
         ("MAN CITY", 382), ("SPURS", 367), ("VILLA", 362), ("CHELSEA", 363), ("FULHAM", 370), ("SUNDERLAND", 366),
         ("MAN UNITED", 360), ("COVENTRY", 388)]
BIG = ["ARSENAL", "LIVERPOOL", "MAN CITY", "MAN UNITED", "CHELSEA", "SPURS"]
N = len(CLUBS)

# geometry (round 2, Harry: "the circle can be a little bit bigger", "the teams who are out should go to the bottom"):
# ring radius 416, so a badge touching the inside of the line sits at x 130 / 950 exactly; the line itself goes 13 px into
# the side margin. The ring moved up to y 485-1331 to make room for the out-table (2 rows of 10, y 1341-1475).
SAFE_X, SAFE_TOP, SAFE_BOT = 130, 270, 1480
CX, CY, R, LINE = 540, 908, 416, 14
BR = int(os.environ.get("BR", 63))     # 126 px badge discs (v35: 112 px)
TB = 60                                 # badges in the out-table
TROWS = (1384, 1448)                    # round 3: moved down (bottom edge y 1478)
FLY, PULL = 0.35, 0.5                   # round 3: free flight outside the ring, then the pull into the table
def slot(place):                        # places 1-10 on the top row, 11-20 on the bottom; 20th is the last slot
    r_, k_ = divmod(place - 1, 10); return CX + (k_ - 4.5) * (TB + 8), TROWS[r_]
# Harry round 2: "that previous version was very close, just a bit more of edging": v35's physics with a small tweak,
# gravity 720 (90% of 800), top speed 920 (88% of 1050), the wall a little bouncier (restitution 1.1, was 1.0).
GRAV = float(os.environ.get("GRAV", 720)); OMEGA = 0.8
VMIN, VMAX = float(os.environ.get("VMIN", 300)), float(os.environ.get("VMAX", 920))
WALL_E = float(os.environ.get("WALL_E", 1.1))
HITS = []                               # (t, x, y) of every wall hit, for the small flash
EXIT_V = 320.0
GAP = float(os.environ.get("GAP", 32))  # one fixed gap (v35, Harry 7 Dec: "let's not do the hole getting bigger thing")

# ------------------------------------------------------------------ the watch-time rule (Harry 11 Dec, set before any run; tightened the same day)
SPEC = dict(total=(30.0, 40.0), card=2.8, first=1.2, max_wait_5plus=2.5, min_gap_6to2=1.4, three_left=(2.5, 6.0), duel=(3.0, 6.0), four_left=4.5)   # Harry 11 Dec: "it can be 40 seconds"; round 2 adds the 4-left limit
def watch_ok(e, why=False):
    """e = exit times (19 of them). Returns True when the run meets SPEC (or the first broken rule when why=True)."""
    S = SPEC; bad = []
    if len(e) != N - 1: bad.append("not finished")
    else:
        tot = e[-1] + S["card"]
        if not S["total"][0] <= tot <= S["total"][1]: bad.append(f"length {tot:.1f}")
        if e[0] > S["first"]: bad.append(f"first exit {e[0]:.1f}")
        for k in range(1, N - 4):        # waits ending in exits 2..16, i.e. while 5 or more are left
            if e[k] - e[k - 1] > S["max_wait_5plus"]: bad.append(f"wait {e[k] - e[k - 1]:.1f} at {N - k} left"); break
        for k in range(N - 6, N - 2):    # the exits taken when 6, 5, 4 and 3 are left
            if e[k] - e[k - 1] < S["min_gap_6to2"]: bad.append(f"gap {e[k] - e[k - 1]:.1f} at {N - k} left"); break
        if e[N - 4] - e[N - 5] > S["four_left"]: bad.append(f"4 left {e[N - 4] - e[N - 5]:.1f}")
        w3 = e[N - 3] - e[N - 4]
        if not S["three_left"][0] <= w3 <= S["three_left"][1]: bad.append(f"3 left {w3:.1f}")
        w2 = e[N - 2] - e[N - 3]
        if not S["duel"][0] <= w2 <= S["duel"][1]: bad.append(f"duel {w2:.1f}")
    return (bad[0] if bad else "ok") if why else not bad

def simulate(seed, max_t=120.0, scan=False):
    rng = random.Random(seed)
    cells = []; step = 2 * BR + 3
    for row in range(-8, 9):
        for col in range(-8, 9):
            x = col * step + (row % 2) * step / 2; y = row * step * 0.866 + step * 0.433   # offset grid: 23 cells fit (centred grid: 19)
            if math.hypot(x, y) < R - BR - LINE / 2 - 3: cells.append((CX + x, CY + y))
    assert len(cells) >= N, len(cells)
    rng.shuffle(cells); pos = [(x + rng.uniform(-2, 2), y + rng.uniform(-2, 2)) for x, y in cells[:N]]
    P = np.array(pos, float); V = np.array([[rng.uniform(-380, 380), rng.uniform(-450, 180)] for _ in range(N)])
    st = np.zeros(N, int); rad = np.full(N, float(BR)); dt = 1.0 / SIM; t = 0.0
    ang0 = rng.uniform(0, 2 * math.pi); frames, events, order = [], [], []; last_out = 0.0; t_end = None; step = 0
    clear = np.ones(N, bool); gw = math.radians(GAP); outs_t = []
    while t < max_t:
        left = int((st == 0).sum())
        if scan and t_end is None:           # stop early once the run can no longer meet the rule
            wait = t - last_out
            if (left == N and t > SPEC["first"]) or (left >= 5 and wait > SPEC["max_wait_5plus"]) or (left == 4 and wait > SPEC["four_left"]) or (left == 3 and wait > SPEC["three_left"][1]) or (left == 2 and wait > SPEC["duel"][1]) \
                    or t > SPEC["total"][1] - SPEC["card"]:
                return None, events, order, None, None, outs_t
        gap_ang = ang0 + OMEGA * t
        live = st == 0
        if t_end is not None: V[live] = 0
        else: V[live, 1] += GRAV * dt
        V[st == 2, 1] += GRAV * dt
        P += V * dt
        dx = P[:, 0] - CX; dy = P[:, 1] - CY; dist = np.hypot(dx, dy) + 1e-9
        # hard sides (v35): every badge, in or out, is pushed off the nearest point of the solid arc; the only way out is the gap
        near = np.where((np.abs(dist - R) < rad + LINE / 2 + 2) & ((st == 2) | (t_end is None)))[0]
        for i in near:
            a = math.atan2(dy[i], dx[i]); da = (a - gap_ang + math.pi) % (2 * math.pi) - math.pi
            if abs(da) >= gw / 2: qa = a
            else: qa = gap_ang + math.copysign(gw / 2, da)
            qx, qy = CX + R * math.cos(qa), CY + R * math.sin(qa)
            ex, ey = P[i, 0] - qx, P[i, 1] - qy; ed = math.hypot(ex, ey); lim0 = rad[i] + LINE / 2
            if ed >= lim0: continue
            if ed < 1e-6: sg = 1 if dist[i] > R else -1; ex, ey, ed = sg * dx[i] / dist[i], sg * dy[i] / dist[i], 1.0
            ex, ey = ex / ed, ey / ed
            wx, wy = -OMEGA * (qy - CY), OMEGA * (qx - CX)
            P[i] = (qx + ex * lim0, qy + ey * lim0)
            vn = (V[i, 0] - wx) * ex + (V[i, 1] - wy) * ey
            if vn < 0:
                e = WALL_E if st[i] == 0 else 0.4
                V[i, 0] -= (1 + e) * vn * ex; V[i, 1] -= (1 + e) * vn * ey
                if st[i] == 0 and not scan: events.append((t, "hoop", i, min(1.0, -vn / 1400))); HITS.append((t, qx, qy))
        dx = P[:, 0] - CX; dy = P[:, 1] - CY; dist = np.hypot(dx, dy) + 1e-9
        for i in np.where((st == 0) & (dist > R))[0] if t_end is None else []:
            st[i] = 2; order.append(i); last_out = t; outs_t.append(t); events.append((t, "out", i, 1.0)); clear[i] = False
            if left - 1 == 1: t_end = t; max_t = t + SPEC["card"] + 0.2
            left -= 1
        if t_end is None:
            sp = np.hypot(V[:, 0], V[:, 1]) + 1e-9; m = st == 0
            V[m & (sp > VMAX)] *= (VMAX / sp[m & (sp > VMAX)])[:, None]
            V[m & (sp < VMIN)] *= (VMIN / sp[m & (sp < VMIN)])[:, None]
        # out badges: finish the exit, then simply fall off the bottom (no pile: the callout carries who went)
        for i in np.where((st == 2) & ~clear)[0]:
            if dist[i] >= R + LINE / 2 + rad[i]: clear[i] = True
            else:
                vr = (V[i, 0] * dx[i] + V[i, 1] * dy[i]) / dist[i]
                if vr < EXIT_V: V[i] += (dx[i] / dist[i] * (EXIT_V - vr), dy[i] / dist[i] * (EXIT_V - vr))
        # badge on badge, in play only (out badges pass over each other as they fall)
        if t_end is None:
            ii0 = np.where(st == 0)[0]
            if len(ii0) > 1:
                Q = P[ii0]; ddx = Q[None, :, 0] - Q[:, None, 0]; ddy = Q[None, :, 1] - Q[:, None, 1]; dd = np.hypot(ddx, ddy)
                a_, b_ = np.nonzero(np.triu((dd < 2 * BR) & (dd > 0), 1))
                for p_, q_ in zip(a_, b_):
                    i, j = ii0[p_], ii0[q_]
                    nx, ny = ddx[p_, q_] / dd[p_, q_], ddy[p_, q_] / dd[p_, q_]; ov = 2 * BR - dd[p_, q_]
                    P[i] -= (nx * ov / 2, ny * ov / 2); P[j] += (nx * ov / 2, ny * ov / 2)
                    rv = (V[j, 0] - V[i, 0]) * nx + (V[j, 1] - V[i, 1]) * ny
                    if rv < 0:
                        k = -rv; V[i] -= (k * nx, k * ny); V[j] += (k * nx, k * ny)
                        if -rv > 300 and not scan: events.append((t, "clack", i, min(1.0, -rv / 1600)))
        if not scan and step % (SIM // FPS) == 0: frames.append((t, P.copy(), st.copy(), rad.copy(), gap_ang, gw))
        t += dt; step += 1
    winner = int(np.where(st == 0)[0][0]) if t_end is not None else None
    return frames, events, order, winner, t_end, outs_t

# ------------------------------------------------------------------ drawing
def mark(im, cx, cy, icon):
    """the Knowitball mark (kit2's icon and cream italic wordmark), icon and word centred on one line"""
    sys.path.insert(0, REPO + "/docs/marketing/statics"); import kit2
    ic = Image.open(REPO + "/public/brand/knowitball-icon.png").convert("RGBA").crop(kit2.ICON_CROP).resize((icon, icon), Image.LANCZOS)
    m = Image.new("L", (icon, icon)); ImageDraw.Draw(m).rounded_rectangle([0, 0, icon - 1, icon - 1], max(8, icon * 22 // 104), fill=255); ic.putalpha(m)
    ImageDraw.Draw(ic).rounded_rectangle([0, 0, icon - 1, icon - 1], max(8, icon * 22 // 104), outline=(255, 255, 255, 150), width=3)
    f = PX(int(icon * 0.62)); t = "KNOWITBALL"; tw = int(ImageDraw.Draw(im).textlength(t, font=f)) + 40
    word = Image.new("RGBA", (tw, icon * 2)); wd = ImageDraw.Draw(word)
    wd.text((14, icon + 4), t, font=f, fill=(10, 40, 28, 255), anchor="lm"); wd.text((10, icon), t, font=f, fill=(244, 236, 206, 255), anchor="lm")
    word = word.transform(word.size, Image.AFFINE, (1, 0.18, -10, 0, 1, 0), resample=Image.BICUBIC); word = word.crop(word.getbbox())
    gap = icon // 6; x0 = int(cx - (icon + gap + word.width) / 2)
    sh = Image.new("RGBA", im.size); sd = Image.new("RGBA", (icon, icon), (0, 0, 20, 200)); sd.putalpha(m.point(lambda v: v * 200 // 255))
    sh.alpha_composite(sd, (x0 + 4, int(cy - icon / 2) + 8)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)))
    im.alpha_composite(ic, (x0, int(cy - icon / 2))); im.alpha_composite(word, (x0 + icon + gap, int(cy - word.height / 2)))

def _bg_pl(cover=False):
    """Premier League look, our own drawing: deep purple lit behind the ring into near-black, broad angular bands,
    and a few thin slashes of green, cyan and pink kept to the corners (never under the text)."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - CX) / 760) ** 2 + ((yy - CY + 140) / 1080) ** 2); u = np.clip(r, 0, 1)[..., None] ** 1.15
    hi = np.array((92, 10, 102), np.float32); mid = np.array(PURPLE, np.float32); lo = np.array((10, 0, 14), np.float32)
    col = np.where(u < 0.5, hi + (mid - hi) * (u / 0.5), mid + (lo - mid) * ((u - 0.5) / 0.5))
    # angular bands: wide stripes at 60 deg, alternately a touch lighter and darker
    band = ((xx * 0.866 + yy * 0.5) // 150) % 2
    col = col * (1 + (band * 0.09 - 0.045))[..., None]
    im = Image.fromarray(col.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA")
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
    def slash(x0, y0, length, width, colr, al):
        dx_, dy_ = 0.5 * length, -0.866 * length; nx_, ny_ = 0.866 * width, 0.5 * width
        od.polygon([(x0, y0), (x0 + dx_, y0 + dy_), (x0 + dx_ + nx_, y0 + dy_ + ny_), (x0 + nx_, y0 + ny_)], fill=colr + (al,))
    for x0, y0, ln, wd, c, al in ((-60, 1900, 520, 26, GREEN, 70), (-20, 1900, 420, 10, CYAN, 80), (40, 1900, 300, 6, PINK, 90),
                                  (900, 760, 520, 22, GREEN, 46), (960, 700, 380, 8, CYAN, 60),
                                  (-160, 900, 420, 18, PINK, 46), (-120, 960, 300, 7, CYAN, 55),
                                  (860, 1920, 520, 30, PINK, 60), (930, 1920, 380, 9, GREEN, 70)):
        slash(x0, y0, ln, wd, c, al)
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(1.2)))
    # a soft light behind the ring so it stands off the bands
    g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([CX - 470, CY - 520, CX + 470, CY + 470], fill=(150, 30, 160, 70))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(120)))
    sys.path.insert(0, REPO + "/docs/marketing/statics"); from kit2 import brand_big
    if cover: return im
    mark(im, W // 2, 1515, 64)                                   # round 3: the mark at the very bottom, under the table (y 1483-1547)
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)        # the empty out-table: 20 faint slots, "?" in 1st
    for p_ in range(1, N + 1):
        x_, y_ = slot(p_); od.ellipse([x_ - TB / 2, y_ - TB / 2, x_ + TB / 2, y_ + TB / 2], fill=(255, 255, 255, 18), outline=(255, 255, 255, 70), width=2)
    od.text(slot(1), "?", font=PX(34), fill=(0, 255, 133, 200), anchor="mm")
    im.alpha_composite(o); return im
BG = _bg_pl()
_GRAIN = None
def grade(im, T):
    """grain + a light vignette, the last pass on every frame (v26/v35)"""
    global _GRAIN
    if _GRAIN is None:
        rng = np.random.default_rng(5); _GRAIN = []
        for _ in range(4):
            n = rng.normal(0, 1, (H // 2, W // 2)); g = Image.fromarray(np.clip(128 + n * 40, 0, 255).astype("uint8")).resize((W, H), Image.BILINEAR)
            _GRAIN.append(Image.merge("RGBA", (g, g, g, Image.new("L", (W, H), 12))))
        yy, xx = np.mgrid[0:H, 0:W]; r = np.hypot((xx - W / 2) / (W * 0.62), (yy - H / 2) / (H * 0.62))
        v = np.clip((r - 0.6) / 0.6, 0, 1) ** 1.6 * 110
        _GRAIN.append(Image.merge("RGBA", (Image.new("L", (W, H), 0),) * 3 + (Image.fromarray(v.astype("uint8")),)))
    im.alpha_composite(_GRAIN[4]); im.alpha_composite(_GRAIN[int(T * FPS) % 4])

def _badge(cid, box):
    """the club badge on a white disc with a thin purple outline, so dark badges (Spurs, Newcastle) read on purple"""
    b = Image.open(f"{WK}/badges/{cid}.png").convert("RGBA"); b = b.crop(b.getchannel("A").getbbox())
    inner = box * 0.74; sc = inner / max(b.size); b = b.resize((max(1, round(b.width * sc)), max(1, round(b.height * sc))), Image.LANCZOS)
    pad = 14; S = box + 2 * pad; out = Image.new("RGBA", (S, S))
    sh = Image.new("RGBA", (S, S)); ImageDraw.Draw(sh).ellipse([pad + 2, pad + 7, pad + box + 2, pad + box + 7], fill=(10, 0, 15, 150))
    out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
    k = 3; big = Image.new("RGBA", (S * k, S * k)); bd = ImageDraw.Draw(big)
    bd.ellipse([pad * k, pad * k, (pad + box) * k - 1, (pad + box) * k - 1], fill=(40, 0, 46, 255))
    ow = max(3, round(box * 0.03)) * k
    bd.ellipse([pad * k + ow, pad * k + ow, (pad + box) * k - 1 - ow, (pad + box) * k - 1 - ow], fill=(255, 255, 255, 255))
    out.alpha_composite(big.resize((S, S), Image.LANCZOS))
    out.alpha_composite(b, (S // 2 - b.width // 2, S // 2 - b.height // 2)); return out
_BC = {}
def badge(i, box):
    box = int(round(box / 2) * 2); k = (i, box)
    if k not in _BC: _BC[k] = _badge(CLUBS[i][1], box)
    return _BC[k]

TROPHY = Image.open(WK + "/trophy.png").convert("RGBA")

def ctext(y, s, f, fill, im, shadow=True, x=W / 2):
    if shadow:
        sh = Image.new("RGBA", im.size); ImageDraw.Draw(sh).text((x, y + 5), s, font=f, fill=DARK + (190,), anchor="mm"); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    ImageDraw.Draw(im).text((x, y), s, font=f, fill=fill, anchor="mm")
def fit(s, mk, size, maxw):
    d = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    while size > 12 and d.textlength(s, font=mk(size)) > maxw: size -= 2
    return mk(size)
TEXT_W = W - 2 * SAFE_X - 20     # 800 px: every line fits inside the 130 px side margins

def header(comment=True):
    im = Image.new("RGBA", (W, H))
    ctext(294, "THE LAST TO STAY", fit("THE LAST TO STAY", PX, 66, TEXT_W), WHITE, im)
    ctext(348, "WINS THE PREMIER LEAGUE", fit("WINS THE PREMIER LEAGUE", PX, 66, TEXT_W), GREEN, im)
    return im

def ring(im, gap_ang, gw):
    lay = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lay)
    a0 = math.degrees(gap_ang + gw / 2); a1 = math.degrees(gap_ang - gw / 2) + 360
    d.arc([CX - R, CY - R, CX + R, CY + R], a0, a1, fill=(255, 255, 255), width=LINE)
    for a in (gap_ang + gw / 2, gap_ang - gw / 2):
        x, y = CX + (R - LINE / 2) * math.cos(a), CY + (R - LINE / 2) * math.sin(a); d.ellipse([x - LINE / 2 - 1, y - LINE / 2 - 1, x + LINE / 2 + 1, y + LINE / 2 + 1], fill=(255, 255, 255))
    sh = Image.new("RGBA", (W, H)); sh.putalpha(lay.getchannel("A").filter(ImageFilter.GaussianBlur(9)).point(lambda v: min(255, v * 2) * 150 // 255))
    im.alpha_composite(sh)
    g = lay.filter(ImageFilter.GaussianBlur(16)); g.putalpha(g.getchannel("A").point(lambda v: v * 130 // 255)); im.alpha_composite(g)
    im.alpha_composite(lay)

def ease(u): u = max(0.0, min(1.0, u)); return 1 - (1 - u) ** 3
def backout(u):
    u = max(0.0, min(1.0, u)); c = 1.6; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2
def ordinal(n): return f"{n}{'TH' if 10 <= n % 100 <= 20 else {1: 'ST', 2: 'ND', 3: 'RD'}.get(n % 10, 'TH')}"

def pill(im, y, text, font, fill, txt=WHITE, scale=1.0, alpha=255, cx=W / 2):
    d = ImageDraw.Draw(im); tw = d.textlength(text, font=font); hh = font.size * 1.45; ww = tw + font.size * 1.3
    ww, hh = ww * scale, hh * scale
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
    od.rounded_rectangle([cx - ww / 2, y - hh / 2, cx + ww / 2, y + hh / 2], hh / 2, fill=fill + (alpha,))
    sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).rounded_rectangle([cx - ww / 2, y - hh / 2 + 6, cx + ww / 2, y + hh / 2 + 6], hh / 2, fill=DARK + (int(170 * alpha / 255),))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6))); im.alpha_composite(o)
    if scale > 0.6:
        f2 = font if scale >= 0.99 else font.font_variant(size=max(8, int(font.size * scale)))
        ImageDraw.Draw(im).text((cx, y + 1), text, font=f2, fill=txt + (alpha,), anchor="mm")

def frame(k):
    t, P, st, rad, gap_ang, gw = F[k]; im = BG.copy()
    left = int((st == 0).sum()); fin = T_END is not None and t >= T_END
    wt = t - T_END if fin else -1
    ring(im, gap_ang, gw)
    for th_, hx, hy in HITS:                                                      # a tiny flash where a badge hits the wall
        a = t - th_
        if 0 <= a < 0.18:
            rr = 6 + 16 * (a / 0.18); al = int(150 * (1 - a / 0.18))
            ImageDraw.Draw(im).ellipse([hx - rr, hy - rr, hx + rr, hy + rr], fill=(255, 255, 255, al // 2), outline=(255, 255, 255, al), width=2)
    if wt >= 0.5:                                                                 # winner card: a glow, the trophy, the badge in front
        u = ease((wt - 0.5) / 0.5)
        g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([CX - 330, CY - 380, CX + 330, CY + 320], fill=(170, 40, 190, int(170 * u))); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
        th = int(560 * (0.85 + 0.15 * backout((wt - 0.5) / 0.5))); tr = TROPHY.resize((int(TROPHY.width * th / TROPHY.height), th), Image.LANCZOS)
        tr.putalpha(tr.getchannel("A").point(lambda v: int(v * u))); im.alpha_composite(tr, (CX - tr.width // 2, CY - 90 - th // 2))
    for i in np.where(st == 0)[0]:                                                # clubs still in
        x, y = P[i]
        if fin and i == WIN:
            u = ease((wt - 0.4) / 0.55); x = x + (CX - x) * u; y = y + (CY + 120 - y) * u; b = badge(i, 2 * BR * (1 + 0.45 * u))
        else:
            b = badge(i, 2 * BR)
        im.alpha_composite(b, (int(x - b.width / 2), int(y - b.height / 2)))
    for j, (to, i, xo, yo, xf, yf) in enumerate(OUTS):                           # out: free flight through the gap, pop, pull into the table
        if t < to: continue
        sx, sy = slot(N - j); a = t - to
        if a < FLY: x, y, sz = min(max(P[i][0], BR + 4), W - BR - 4), P[i][1], 2 * BR
        elif a < FLY + PULL:
            u = (a - FLY) / PULL; e_ = u * u * (3 - 2 * u)
            c1x, c1y = xf + (sx - xf) * 0.2, min(yf, sy) - 90
            x = (1 - e_) ** 2 * xf + 2 * (1 - e_) * e_ * c1x + e_ ** 2 * sx; y = (1 - e_) ** 2 * yf + 2 * (1 - e_) * e_ * c1y + e_ ** 2 * sy
            sz = 2 * BR + (TB - 2 * BR) * e_
        else: x, y, sz = sx, sy, TB
        b = badge(i, sz); im.alpha_composite(b, (int(x - b.width / 2), int(y - b.height / 2)))
        if FLY + PULL <= a < FLY + PULL + 0.25:                                   # a small settle ring as it lands
            v = (a - FLY - PULL) / 0.25; rr = TB / 2 + 4 + 10 * v
            ImageDraw.Draw(im).ellipse([sx - rr, sy - rr, sx + rr, sy + rr], outline=(255, 255, 255, int(160 * (1 - v))), width=3)
    if fin and wt >= 1.0:                                                         # the winner takes 1st in the table
        v = ease((wt - 1.0) / 0.3); b = badge(WIN, TB).copy(); b.putalpha(b.getchannel("A").point(lambda q: int(q * v)))
        sx, sy = slot(1); im.alpha_composite(b, (int(sx - b.width / 2), int(sy - b.height / 2)))
    for to, i, xo0, yo0, xo, yo in OUTS:                                          # the pink ring-pop, once it is clear of the ring
        a = t - to - FLY
        if 0 <= a < 0.5:
            rr = BR + 10 + 70 * ease(a / 0.5); al = int(240 * (1 - a / 0.5))
            ImageDraw.Draw(im).ellipse([xo - rr, yo - rr, xo + rr, yo + rr], outline=PINK + (al,), width=6)
    im.alpha_composite(HEAD if wt < 0.5 else HEAD2); d = ImageDraw.Draw(im)
    if wt < 0.5:                                                                  # "N LEFT" on the left, the OUT pill to its right
        n = left; f1, f2 = PX(74), PX(44); s2 = " LEFT"; w1 = d.textlength(str(n), font=f1); w2 = d.textlength(s2, font=f2)
        x0 = (W - w1 - w2) / 2; y0 = 430                                        # round 3: centred under the title
        for (xx_, s_, f_, c_) in ((x0, str(n), f1, GREEN), (x0 + w1, s2, f2, WHITE)):
            sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).text((xx_, y0 + 5), s_, font=f_, fill=DARK + (190,), anchor="ls"); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
            ImageDraw.Draw(im).text((xx_, y0), s_, font=f_, fill=c_, anchor="ls")
        last = [o for o in OUTS if o[0] <= t]
        if last and t - last[-1][0] < 2.2:
            j = len(last); place = N - j + 1; a = t - last[-1][0]
            txt = f"OUT · {CLUBS[last[-1][1]][0]} · {ordinal(place)}"
            pill(im, 462, txt, fit(txt, PX, 28, TEXT_W - 60), PINK, scale=0.7 + 0.3 * backout(a / 0.22), alpha=int(255 * min(1, a / 0.08)))
    else:
        u = ease((wt - 0.5) / 0.35)
        ctext(432 + 16 * (1 - u), CLUBS[WIN][0], fit(CLUBS[WIN][0], PX, 70, TEXT_W), WHITE + (int(255 * u),), im)
        pill(im, CY + 262, "1ST · WIN THE PREMIER LEAGUE!", fit("1ST · WIN THE PREMIER LEAGUE!", PX, 30, 560), GREEN, txt=PURPLE, alpha=int(255 * u))
        if wt >= 1.1:
            v = ease((wt - 1.1) / 0.35); pill(im, CY + 334 + 10 * (1 - v), "DID YOU GUESS IT?", PX(32), PURPLE, alpha=int(255 * v))
        rng = np.random.default_rng(51); cn = 150
        cx0 = rng.uniform(0, W, cn); cy0 = rng.uniform(-H, 0, cn); vy = rng.uniform(260, 520, cn); sw = rng.uniform(0, 6.28, cn); col = rng.integers(0, 4, cn)
        cc = [WHITE, GREEN, PINK, CYAN]; s = wt - 0.5; c = Image.new("RGBA", (W, H)); cd = ImageDraw.Draw(c)
        for q in range(cn):
            y = cy0[q] + vy[q] * s
            if 0 < y < H:
                x = cx0[q] + 26 * math.sin(sw[q] + s * 3); w_ = 10 * abs(math.cos(sw[q] + s * 5)) + 2
                cd.rectangle([x - w_ / 2, y - 4, x + w_ / 2, y + 4], fill=cc[col[q]] + (230,))
        im.alpha_composite(c)
    if fin and wt < 0.5:
        im.alpha_composite(Image.new("RGBA", (W, H), (255, 255, 255, int(90 * (1 - wt / 0.5)))))
    grade(im, t); return im.convert("RGB")

def save(k): frame(k).save(f"{FR}/f{k:05d}.jpg", quality=92)

# ------------------------------------------------------------------ sound (v35 mix_sfx: no music, all made here)
def load(p, sr=44100):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", p, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).copy(); nz = np.where(np.abs(a) > 0.02 * (np.abs(a).max() + 1e-9))[0]
    return a[max(0, nz[0] - 40):] if len(nz) else a

def mix_sfx(events, order_t, total):
    """v35's sound: each club its own soft marimba note on a bounce, wood ticks, a bubble pop and a climbing bell on every
    exit. New for v51: each of the big six's exits (the last five, places 6 to 2) gets a low thump and a chord, growing
    a little each time; the duel's end (2nd place) gets the biggest. A rising run of bells, a cheer and confetti for the winner."""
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
        key = (int(t0 * 20), kind); cap = 3 if kind == "hoop" else 2
        if per.get(key, 0) >= cap: continue
        per[key] = per.get(key, 0) + 1
        if kind == "hoop": add(TK, t0, 0.10 + 0.10 * g); add(notes[(i * 7) % 10], t0, 0.06 + 0.16 * g)   # a tick on every wall hit, the club's note under it
        else: add(TK, t0, 0.05 + 0.12 * g)
    n_out = len(order_t)
    def whoosh(d=0.32):
        x = tt(d); n = rng.normal(0, 1, len(x)); env = np.sin(np.pi * np.clip(x / d, 0, 1)) ** 2
        lp = np.zeros_like(n); a_ = 0.0; cf = 0.04 + 0.25 * (x / d)                 # a noise sweep, opening up as it flies out
        for q in range(len(n)): a_ += cf[q] * (n[q] - a_); lp[q] = a_
        return lp * env * 2.2
    def click(f=2600, d=0.05):
        x = tt(d); return np.sin(2 * np.pi * f * x) * np.exp(-x * 90) + 0.5 * np.sin(2 * np.pi * f * 1.5 * x) * np.exp(-x * 140)
    WH, CL = whoosh(), click()
    for k, t0 in enumerate(order_t):                          # round 3: whoosh out, pop on the ring, a click as it lands in the table
        add(WH, t0, 0.35); add(bubble(), t0 + FLY, 0.6)
        add(bell(note(5 + int(10 * k / max(1, n_out - 1)))), t0 + FLY + 0.02, 0.22)
        add(CL, t0 + FLY + PULL, 0.25)
    big = order_t[-5:]                                         # the big six's exits: 6th, 5th, 4th, 3rd, 2nd
    for j, t0 in enumerate(big):
        g = 0.55 + 0.1 * j if j < len(big) - 1 else 1.0
        add(thump(), t0 + FLY, g); [add(bell(note(k)), t0 + FLY + 0.03, 0.10 + 0.02 * j) for k in (10, 12, 14)]
    add(thump(0.9), big[-1] + FLY + 0.12, 0.5)                       # the duel's end: a second, longer hit
    if T_END is not None:
        for j, k in enumerate((10, 12, 13, 15, 17, 20)): add(bell(note(k), 2.0), T_END + 0.35 + 0.09 * j, 0.24)
        S = {k: load(WK + "/sfx/" + k + ".mp3") for k in ("cheer", "confetti")}
        for k in S: S[k] = S[k] / (np.abs(S[k]).max() + 1e-9)
        add(S["cheer"], T_END + 0.2, 0.45); add(S["confetti"], T_END + 0.6, 0.35)
    ir_t = tt(0.7); ir = rng.normal(0, 1, len(ir_t)) * np.exp(-ir_t * 7); ir[0] = 0; ir /= np.abs(ir).sum() / 6
    wet = np.convolve(out, ir.astype(np.float32))[: len(out)] * 0.18
    out = out + wet; tv = np.arange(len(out)) / sr; e = tv > total - 0.8; out[e] *= np.clip((total - tv[e]) / 0.8, 0, 1)
    out /= np.sqrt((out[out != 0] ** 2).mean()) * 6 + 1e-9; out = (np.tanh(out * 2.2) / math.tanh(2.2)).astype(np.float32)
    p = WK + "/mix.f32"; out[: int(total * sr)].tofile(p); return p

def _scan_one(s):
    _, _, _, _, te, e = simulate(s, scan=True)
    return s, e, watch_ok(e, why=True) if te is not None else "stopped early"

# ------------------------------------------------------------------ main
F = None; T_END = None; WIN = None; OUTS = []; HEAD = None; HEAD2 = None
if __name__ == "__main__":
    a = sys.argv
    if "--scan" in a:
        s0, s1 = int(a[a.index("--scan") + 1]), int(a[a.index("--scan") + 2]); found = None
        with Pool(3) as p:
            for s, e, why in p.imap(_scan_one, range(s0, s1 + 1)):
                print(s, why, len(e), "exits", " ".join(f"{x:.1f}" for x in e), flush=True)
                if why == "ok" and found is None: found = s; break
        print("FIRST PASS:", found); sys.exit()
    seed = int(a[a.index("--seed") + 1]); F, E, order, WIN, T_END, ex_t = simulate(seed)
    print("watch rule:", watch_ok(ex_t, why=True))
    if "--cast" in a:
        # same run, badges moved only: every badge is the same size and weight, so the exits and times do not change.
        # The big six take the last six places, the other 14 the first 14; each group in a seeded shuffle, never picked by hand.
        rr = random.Random(seed)
        big = [c for c in CLUBS if c[0] in BIG]; rr.shuffle(big)
        rest = [c for c in CLUBS if c[0] not in BIG]; rr.shuffle(rest)
        finish = [WIN] + order[::-1]
        new = [None] * N
        for place, ball in enumerate(finish[:6]): new[ball] = big[place]
        for place, ball in enumerate(finish[6:]): new[ball] = rest[place]
        CLUBS[:] = new
    tt = [e[0] for e in E if e[1] == "out"]
    OUTS = []
    for t0, kind, i, _ in E:
        if kind == "out":
            k = min(range(len(F)), key=lambda q: abs(F[q][0] - t0)); k2 = min(range(len(F)), key=lambda q: abs(F[q][0] - t0 - FLY))
            xf = min(max(F[k2][1][i][0], BR + 4), W - BR - 4); OUTS.append((t0, i, F[k][1][i][0], F[k][1][i][1], xf, F[k2][1][i][1]))
    HEAD = header(); HEAD2 = header(False); TOTAL = round(T_END + SPEC["card"], 2); F = [f for f in F if f[0] <= TOTAL]
    table = [(ordinal(N - k), CLUBS[order[k]][0], round(tt[k], 2)) for k in range(len(order))] + [("1ST", CLUBS[WIN][0], round(T_END, 2))]
    json.dump(dict(seed=seed, winner=CLUBS[WIN][0], exits=table, elimination_end=round(T_END, 2), total=TOTAL), open(WK + "/run.json", "w"), indent=1)
    if "--still" in a:
        for s in a[a.index("--still") + 1:]:
            k = int(float(s) * FPS); frame(min(k, len(F) - 1)).save(f"{WK}/still_{float(s):05.2f}.jpg", quality=92)
        print(json.dumps(table)); sys.exit()
    shutil.rmtree(FR, ignore_errors=True); os.makedirs(FR)
    with Pool(3) as p: p.map(save, range(len(F)), chunksize=8)
    wav = mix_sfx(E, tt, TOTAL); OUT = WK + "/v51-last-to-stay-pl.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg", "-f", "f32le", "-ar", "44100", "-ac", "1", "-i", wav,
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-15:TP=-1.5", "-shortest", OUT], check=True)
    shutil.rmtree(FR, ignore_errors=True)
    print(OUT, "seed", seed, "winner", CLUBS[WIN][0], "elimination", round(T_END, 1), "total", TOTAL)
