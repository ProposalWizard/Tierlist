# LAST TO WIN engine (Harry, 14 Dec 2026: "bucketing different templates and executing them perfectly ... this video is
# perfect for all last to win concepts - the timing can change anywhere from 30-45, the winners can change at random
# (usually leaning towards big clubs being last), the background can change to match competition").
# One engine, one small JSON per video (configs/*.json). Built from v51 (PL winner) and v57 (relegation):
# the same ring, physics, badges, table and sound. What a config sets: the teams (badges, flags or faces), the two title
# lines, the mode ("win": the last one left wins; "drop": escaping = safe, the last one left loses), the words on the pills,
# the colours, an optional trophy, and who is cast last. The chase is picked by the watch-time rule (seeds.py); the run
# never looks at the badges, so the cast never changes the motion.
#   python3 engine.py --cfg configs/<id>.json [--still 1 20 ...] [--cover]      (see README.md)
import os, sys, math, json, random, subprocess, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from multiprocessing import Pool

D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../..")
_ci = sys.argv.index("--cfg") + 1 if "--cfg" in sys.argv else None
CFGP = os.path.abspath(sys.argv[_ci]) if _ci else os.environ.get("LTW_CFG")
CFG = json.load(open(CFGP)) if CFGP else None
ID = CFG["id"] if CFG else "_scan"
WK = REPO + "/.recordings/last-to-win/" + ID; FR = WK + "/frames"; os.makedirs(WK, exist_ok=True)
ASSETS = REPO + "/.recordings/last-to-win/assets"
W, H, FPS, SIM = 1080, 1920, 30, 240
FONT = REPO + "/.recordings/fonts/"
def PX(n): return ImageFont.truetype(FONT + "Poppins-ExtraBold.ttf", n)
def PB(n): return ImageFont.truetype(FONT + "Poppins-Bold.ttf", n)

# colours: the theme's (themes.json); defaults = the Premier League look of v51
THEMES = json.load(open(D + "/themes.json"))
TH = THEMES[CFG.get("theme", "premier-league")] if CFG else THEMES["premier-league"]
T3 = lambda k: tuple(TH[k])
PURPLE, GREEN, PINK, CYAN, WHITE = T3("mid"), T3("pos"), T3("neg"), T3("acc"), (255, 255, 255)
LAV, DARK = (225, 200, 235), T3("dark")

# the teams: (label, picture file, kind) - kind "badge" (fitted inside a white disc) or "face"/"flag" (fills the disc)
def _pic(t): return t["img"] if os.path.isabs(t["img"]) else ASSETS + "/" + t["img"]
CLUBS = [(t["name"], _pic(t), t.get("kind", "badge")) for t in CFG["teams"]] if CFG else [(f"T{i}", "", "badge") for i in range(int(os.environ.get("LTW_N", 20)))]
MODE = CFG.get("mode", "win") if CFG else "win"
N = len(CLUBS)

# geometry (round 2, Harry: "the circle can be a little bit bigger", "the teams who are out should go to the bottom"):
# ring radius 416, so a badge touching the inside of the line sits at x 130 / 950 exactly; the line itself goes 13 px into
# the side margin. The ring moved up to y 485-1331 to make room for the out-table (2 rows of 10, y 1341-1475).
SAFE_X, SAFE_TOP, SAFE_BOT = 130, 270, 1480
CX, CY, R, LINE = 540, 908, 416, 14
BR = int(os.environ.get("BR", 63 if N <= 20 else round(63 * math.sqrt(20 / N) * 1.04)))   # 20 teams: 126 px; more teams: smaller, same filled area     # 126 px badge discs (v35: 112 px)
COLS = 10 if N <= 20 else (12 if N <= 48 else 18); NROWS = -(-N // COLS)
TB = 60 if N <= 20 else (48 if N <= 36 else (40 if N <= 48 else 34))   # badges in the out-table
TROWS = (1384, 1448) if NROWS <= 2 else tuple(1366 + k * (TB + 6) for k in range(NROWS))   # 2 rows as v51; 3-4 rows for 24-48 teams
FLY, PULL = 0.35, 0.5                   # round 3: free flight outside the ring, then the pull into the table
def slot(place):                        # places 1-10 on the top row, 11-20 on the bottom; 20th is the last slot
    r_, k_ = divmod(place - 1, COLS); return CX + (k_ - (COLS - 1) / 2) * (TB + 8), TROWS[r_]
# Harry round 2: "that previous version was very close, just a bit more of edging": v35's physics with a small tweak,
# gravity 720 (90% of 800), top speed 920 (88% of 1050), the wall a little bouncier (restitution 1.1, was 1.0).
GRAV = float(os.environ.get("GRAV", 720)); OMEGA = 0.8
VMIN, VMAX = float(os.environ.get("VMIN", 300)), float(os.environ.get("VMAX", 920))
WALL_E = float(os.environ.get("WALL_E", 1.1))
HITS = []                               # (t, x, y) of every wall hit, for the small flash
EXIT_V = 320.0
GAP = float(os.environ.get("GAP", 32 if N >= 8 else 26))   # measured 14 Dec: 32 gives 18-25 usable 30-45 s runs per 300 for 8-12 teams (with the small-group pacing below); 7 teams needs 26. One fixed gap (v35, Harry 7 Dec)

# ------------------------------------------------------------------ the watch-time rule (Harry 11 Dec, set before any run; tightened the same day)
SPEC = dict(total=tuple(CFG.get("length", (30.0, 45.0))) if CFG else (30.0, 45.0), card=2.8, first=1.2, max_wait_5plus=2.5, min_gap_6to2=1.4, three_left=(2.5, 6.0), duel=(3.0, 6.0), four_left=4.5)   # Harry 11 Dec: "it can be 40 seconds"; round 2 adds the 4-left limit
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

END_AT = 0 if CFG and CFG.get("empty") else 1      # "empty": the run ends when the ring is completely empty (ring_filter)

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
            if left - 1 == END_AT: t_end = t; max_t = t + SPEC["card"] + 0.2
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
    winner = (int(np.where(st == 0)[0][0]) if END_AT else int(order[-1])) if t_end is not None else None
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
    hi = np.array(T3("hi"), np.float32); mid = np.array(PURPLE, np.float32); lo = np.array(T3("lo"), np.float32)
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
    g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([CX - 470, CY - 520, CX + 470, CY + 470], fill=T3("glow") + (70,))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(120)))
    if CFG and CFG.get("backdrop"): im = Image.open(ASSETS + "/" + CFG["backdrop"]).convert("RGBA")      # a painted scene instead of the theme's colours
    sys.path.insert(0, REPO + "/docs/marketing/statics"); from kit2 import brand_big
    if cover: return im
    mark(im, W // 2, 1515 if NROWS <= 2 else TROWS[-1] + TB // 2 + 44, 64)                                   # round 3: the mark at the very bottom, under the table (y 1483-1547)
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)        # the empty out-table: 20 faint slots, "?" in 1st
    for p_ in range(1, N + 1):
        x_, y_ = slot(p_); od.ellipse([x_ - TB / 2, y_ - TB / 2, x_ + TB / 2, y_ + TB / 2], fill=(255, 255, 255, 18), outline=(255, 255, 255, 70), width=2)
    od.text(slot(1 if MODE == "win" else N), "?", font=PX(34), fill=(GREEN if MODE == "win" else PINK) + (200,), anchor="mm")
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

def _badge(cid, box, kind="badge"):
    """the club badge on a white disc with a thin purple outline, so dark badges (Spurs, Newcastle) read on purple"""
    b = Image.open(cid).convert("RGBA"); bb = b.getchannel("A").getbbox(); b = b.crop(bb) if bb else b
    if kind == "badge":
        inner = box * 0.74; sc = inner / max(b.size); b = b.resize((max(1, round(b.width * sc)), max(1, round(b.height * sc))), Image.LANCZOS)
    else:   # a face or a flag fills the disc (faces: head and shoulders, cropped from the top)
        inner = int(box * 0.9); sq = min(b.size); top = 0 if kind == "face" else (b.height - sq) // 2
        b = b.crop(((b.width - sq) // 2, top, (b.width - sq) // 2 + sq, top + sq)).resize((inner, inner), Image.LANCZOS)
        m = Image.new("L", (inner * 3, inner * 3)); ImageDraw.Draw(m).ellipse([0, 0, inner * 3 - 1, inner * 3 - 1], fill=255)
        bg_ = Image.new("RGBA", (inner, inner), (235, 235, 240, 255) if kind == "face" else (0, 0, 0, 0)); bg_.alpha_composite(b); b = bg_
        b.putalpha(Image.composite(b.getchannel("A"), Image.new("L", b.size, 0), m.resize((inner, inner), Image.LANCZOS)))
    pad = 14; S = box + 2 * pad; out = Image.new("RGBA", (S, S))
    sh = Image.new("RGBA", (S, S)); ImageDraw.Draw(sh).ellipse([pad + 2, pad + 7, pad + box + 2, pad + box + 7], fill=(10, 0, 15, 150))
    out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
    k = 3; big = Image.new("RGBA", (S * k, S * k)); bd = ImageDraw.Draw(big)
    bd.ellipse([pad * k, pad * k, (pad + box) * k - 1, (pad + box) * k - 1], fill=T3("rim") + (255,))
    ow = max(3, round(box * 0.03)) * k
    bd.ellipse([pad * k + ow, pad * k + ow, (pad + box) * k - 1 - ow, (pad + box) * k - 1 - ow], fill=(255, 255, 255, 255))
    out.alpha_composite(big.resize((S, S), Image.LANCZOS))
    out.alpha_composite(b, (S // 2 - b.width // 2, S // 2 - b.height // 2)); return out
_BC = {}
def badge(i, box):
    box = int(round(box / 2) * 2); k = (i, box)
    if k not in _BC: _BC[k] = _badge(CLUBS[i][1], box, CLUBS[i][2])
    return _BC[k]


TROPHY, TROPHY_H = None, 560
if CFG and CFG.get("trophy"):     # a cut-out PNG in assets/trophies, checked by eye against photos of the real trophy (README)
    TROPHY = Image.open(_pic({"img": CFG["trophy"]})).convert("RGBA"); TROPHY = TROPHY.crop(TROPHY.getchannel("A").getbbox()); TROPHY_H = CFG.get("trophy_h", 560)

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
    t1, t2 = CFG["title"]
    ctext(294, t1, fit(t1, PX, 66, TEXT_W), WHITE, im)
    ctext(348, t2, fit(t2, PX, 66, TEXT_W), GREEN if MODE == "win" else PINK, im)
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

# Engagement versions per platform (Harry 14 Dec: "gotta be more engagement bait ... each engagement one has to be modified by
# platform"). PLATFORM=FB (Facebook + Instagram: Meta shows posts less that tell people what to type, so it asks real questions)
# or PLATFORM=TT (TikTok + YouTube Shorts: asks for the comment straight out). Unset = the plain version.
PLATFORM = os.environ.get("PLATFORM") or None
ASK = {"FB": dict(start="WHO'S YOUR PICK?", four="{n} LEFT · WHO ARE YOU BACKING?", end="DID YOU GUESS IT?", next="WHAT SHOULD WE DO NEXT?"),
       "TT": dict(start="PICK ONE NOW · COMMENT IT", four="{n} LEFT · COMMENT YOUR PICK", end="COMMENT IF YOU GOT IT", next="COMMENT WHAT WE DO NEXT")}.get(PLATFORM)
EXTRA = 1.3 if ASK else 0.0                            # the end card holds longer so the "what next" ask can be read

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
    if wt >= 0.5 and MODE == "win":                                               # winner card: a glow, the trophy (if any), the badge in front
        u = ease((wt - 0.5) / 0.5)
        g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([CX - 330, CY - 380, CX + 330, CY + 320], fill=T3("glow") + (int(170 * u),)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
        if TROPHY is not None:
            th = int(TROPHY_H * (0.85 + 0.15 * backout((wt - 0.5) / 0.5))); tr = TROPHY.resize((int(TROPHY.width * th / TROPHY.height), th), Image.LANCZOS)
            tr.putalpha(tr.getchannel("A").point(lambda v: int(v * u))); im.alpha_composite(tr, (CX - tr.width // 2, CY - 90 - th // 2))
    elif wt >= 0.5:                                                               # loser card: a red glow behind the badge
        u = ease((wt - 0.5) / 0.5)
        g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([CX - 330, CY - 330, CX + 330, CY + 330], fill=(220, 20, 50, int(190 * u))); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
    for i in np.where(st == 0)[0]:                                                # clubs still in
        x, y = P[i]
        if fin and i == WIN:
            u = ease((wt - 0.4) / 0.55)
            ty_, grow = (CY + 120, 0.45 * 63 / BR + (126 / (2 * BR) - 1)) if (MODE == "win" and TROPHY is not None) else (CY, 2.2 * 63 / BR - 1)
            x = x + (CX - x) * u; y = y + (ty_ - y) * u; b = badge(i, 2 * BR * (1 + grow * u))
        else:
            b = badge(i, 2 * BR)
        im.alpha_composite(b, (int(x - b.width / 2), int(y - b.height / 2)))
    for j, (to, i, xo, yo, xf, yf) in enumerate(OUTS):                           # out: free flight through the gap, pop, pull into the table
        if t < to: continue
        sx, sy = slot(j + 1 if MODE != "win" else N - j); a = t - to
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
        sx, sy = slot(N if MODE != "win" else 1); im.alpha_composite(b, (int(sx - b.width / 2), int(sy - b.height / 2)))
    for to, i, xo0, yo0, xo, yo in OUTS:                                          # the pink ring-pop, once it is clear of the ring
        a = t - to - FLY
        if 0 <= a < 0.5:
            rr = BR + 10 + 70 * ease(a / 0.5); al = int(240 * (1 - a / 0.5))
            ImageDraw.Draw(im).ellipse([xo - rr, yo - rr, xo + rr, yo + rr], outline=(GREEN if MODE != "win" else PINK) + (al,), width=6)
    im.alpha_composite(HEAD if wt < 0.5 else HEAD2); d = ImageDraw.Draw(im)
    if ASK and t < 2.0:                                                           # the opening ask takes the "N LEFT" line for 2 s
        a_ = t; pill(im, 412, ASK["start"], fit(ASK["start"], PX, 40, TEXT_W - 40), CYAN, txt=PURPLE, scale=0.75 + 0.25 * backout(min(1, a_ / 0.25)), alpha=int(255 * min(1, a_ / 0.1)))
    if wt < 0.5:                                                                  # "N LEFT" on the left, the OUT pill to its right
        n = left; f1, f2 = PX(74), PX(44); s2 = " LEFT"; w1 = d.textlength(str(n), font=f1); w2 = d.textlength(s2, font=f2)
        x0 = (W - w1 - w2) / 2; y0 = 430                                        # round 3: centred under the title
        for (xx_, s_, f_, c_) in (() if (ASK and t < 2.0) else ((x0, str(n), f1, GREEN), (x0 + w1, s2, f2, WHITE))):
            sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).text((xx_, y0 + 5), s_, font=f_, fill=DARK + (190,), anchor="ls"); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
            ImageDraw.Draw(im).text((xx_, y0), s_, font=f_, fill=c_, anchor="ls")
        last = [o for o in OUTS if o[0] <= t]
        if ASK and not (last and t - last[-1][0] < 2.2):                          # the asks sit where the OUT pill goes, when it is free
            if left in (3, 4) and last: a_ = t - max(o[0] for o in last) - 2.2; txt_ = ASK["four"].format(n=left)
            else: txt_ = None
            if txt_: pill(im, 462, txt_, fit(txt_, PX, 30, TEXT_W - 60), CYAN, txt=PURPLE, scale=0.75 + 0.25 * backout(min(1, max(0, a_) / 0.25)), alpha=int(255 * min(1, max(0, a_) / 0.1)))
        if last and t - last[-1][0] < 2.2:
            j = len(last); place = j if MODE != "win" else N - j + 1; a = t - last[-1][0]
            txt = CFG.get("exit_pill", "OUT · {name} · {place}" if MODE == "win" else "SAFE · {name} · {place}").format(name=CLUBS[last[-1][1]][0], place=ordinal(place))
            good = MODE != "win"
            pill(im, 462, txt, fit(txt, PX, 28, TEXT_W - 60), GREEN if good else PINK, txt=PURPLE if good else WHITE, scale=0.7 + 0.3 * backout(a / 0.22), alpha=int(255 * min(1, a / 0.08)))
    else:
        u = ease((wt - 0.5) / 0.35)
        ctext(432 + 16 * (1 - u), CLUBS[WIN][0], fit(CLUBS[WIN][0], PX, 70, TEXT_W), WHITE + (int(255 * u),), im)
        ep = CFG["end_pill"]
        if MODE == "win": pill(im, CY + 262, ep, fit(ep, PX, 30, 560), GREEN, txt=PURPLE, alpha=int(255 * u))
        else: pill(im, CY + 262, ep, fit(ep, PX, 34, 560), PINK, alpha=int(255 * u))
        if wt >= 1.1:
            v = ease((wt - 1.1) / 0.35); pill(im, CY + 334 + 10 * (1 - v), ASK["end"] if ASK else CFG.get("end_question", "DID YOU GUESS IT?"), PX(32), PURPLE, alpha=int(255 * v))
        if ASK and wt >= 2.4:
            v = ease((wt - 2.4) / 0.35); pill(im, CY + 400 + 10 * (1 - v), ASK["next"], PX(30), CYAN, txt=PURPLE, alpha=int(255 * v))
        if MODE == "win":                                                         # confetti for a winner (v51)
            rng = np.random.default_rng(51); cn = 150
            cx0 = rng.uniform(0, W, cn); cy0 = rng.uniform(-H, 0, cn); vy = rng.uniform(260, 520, cn); sw = rng.uniform(0, 6.28, cn); col = rng.integers(0, 4, cn)
            cc = [WHITE, GREEN, PINK, CYAN]; s_ = wt - 0.5; c = Image.new("RGBA", (W, H)); cd = ImageDraw.Draw(c)
            for q in range(cn):
                y = cy0[q] + vy[q] * s_
                if 0 < y < H:
                    x = cx0[q] + 26 * math.sin(sw[q] + s_ * 3); w_ = 10 * abs(math.cos(sw[q] + s_ * 5)) + 2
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
        if MODE == "win":
            for j, k in enumerate((10, 12, 13, 15, 17, 20)): add(bell(note(k), 2.0), T_END + 0.35 + 0.09 * j, 0.24)   # rising: a winner
        else:
            for j, k in enumerate((17, 15, 13, 12, 10, 7)): add(bell(note(k), 2.0), T_END + 0.35 + 0.11 * j, 0.24)   # falling: the loser
            add(thump(1.2), T_END + 0.35, 0.9)
    ir_t = tt(0.7); ir = rng.normal(0, 1, len(ir_t)) * np.exp(-ir_t * 7); ir[0] = 0; ir /= np.abs(ir).sum() / 6
    wet = np.convolve(out, ir.astype(np.float32))[: len(out)] * 0.18
    out = out + wet; tv = np.arange(len(out)) / sr; e = tv > total - 0.8; out[e] *= np.clip((total - tv[e]) / 0.8, 0, 1)
    out /= np.sqrt((out[out != 0] ** 2).mean()) * 6 + 1e-9; out = (np.tanh(out * 2.2) / math.tanh(2.2)).astype(np.float32)
    p = WK + "/mix.f32"; out[: int(total * sr)].tofile(p); return p

def _scan_one(s):
    _, _, _, _, te, e = simulate(s, scan=True)
    return s, e, watch_ok(e, why=True) if te is not None else "stopped early"

# ------------------------------------------------------------------ main
# ------------------------------------------------------------------ seeds: one list per ring size, shared by every config
def penalty(e):
    """how far a run is from the watch-time rule (0 = meets it). Same rules as watch_ok, measured instead of pass/fail."""
    S = SPEC
    if len(e) != N - 1: return 999.0
    p = 0.0; tot = e[-1] + S["card"]; lo, hi = S["total"]
    p += max(0, lo - tot) + max(0, tot - hi) + 2 * max(0, e[0] - S["first"])
    for k in range(1, N - 4): p += max(0, e[k] - e[k - 1] - S["max_wait_5plus"])
    for k in range(N - 6, N - 2): p += max(0, S["min_gap_6to2"] - (e[k] - e[k - 1]))
    p += max(0, e[N - 4] - e[N - 5] - S["four_left"])
    w3 = e[N - 3] - e[N - 4]; p += max(0, S["three_left"][0] - w3) + max(0, w3 - S["three_left"][1])
    w2 = e[N - 2] - e[N - 3]; p += 1.5 * (max(0, S["duel"][0] - w2) + max(0, w2 - S["duel"][1]))
    return round(p, 2)

RELAX = dict(first=2.0, max_wait_5plus=3.5, min_gap_6to2=0.8, three_left=(1.5, 8.0), duel=(2.0, 8.5), four_left=7.0)
if N <= 12:   # small groups: only 6-11 exits, so the 2.5 s pacing rules cap the run under 30 s; each exit is a bigger moment, so allow a longer build-up
    SPEC.update(max_wait_5plus=4.5, three_left=(3.0, 9.0), duel=(3.5, 9.0), four_left=7.5)
    RELAX = dict(first=2.5, max_wait_5plus=6.0, min_gap_6to2=0.8, three_left=(2.0, 11.0), duel=(2.5, 11.0), four_left=10.0)
def _near_one(s):
    strict = dict(SPEC); SPEC.update(RELAX); SPEC["total"] = (strict["total"][0] - 4, strict["total"][1] + 4)
    try: r = simulate(s, scan=True)
    finally: SPEC.clear(); SPEC.update(strict)
    e = r[5]
    if r[4] is None or len(e) != N - 1: return None
    return [s, penalty(e), round(e[-1] + SPEC["card"], 1)]

SEEDS = D + f"/seeds/N{N}_BR{BR}_L{int(SPEC['total'][0])}-{int(SPEC['total'][1])}" + (f"_G{GAP:g}" if GAP != 32 else "") + ("_S2" if N <= 12 else "") + ".json"
def seed_list(upto=1500):
    if os.path.exists(SEEDS): return json.load(open(SEEDS))
    os.makedirs(D + "/seeds", exist_ok=True); out = []
    with Pool(3) as p:
        for r in p.imap(_near_one, range(1, upto + 1), chunksize=4):
            if r: out.append(r)
    out.sort(key=lambda r: (r[1], r[0])); json.dump(out, open(SEEDS, "w")); return out

USED = D + "/used.json"
def pick_seed():
    used = json.load(open(USED)) if os.path.exists(USED) else {}
    if CFG.get("seed"):
        used[ID] = dict(seed=int(CFG["seed"]), ring=os.path.basename(SEEDS), penalty=None); json.dump(used, open(USED, "w"), indent=1, sort_keys=True)
        return int(CFG["seed"])
    mine = used.get(ID)
    if mine and mine.get("ring") == os.path.basename(SEEDS): return mine["seed"]
    taken = {v["seed"] for k, v in used.items() if v.get("ring") == os.path.basename(SEEDS)}
    lo, hi = SPEC["total"]
    for s_, pen, tot in seed_list():
        if s_ not in taken and lo <= tot <= hi:          # never shorter than 30 s or longer than 45 s (Harry, 14 Dec)
            used[ID] = dict(seed=s_, ring=os.path.basename(SEEDS), penalty=pen); json.dump(used, open(USED, "w"), indent=1, sort_keys=True); return s_
    raise SystemExit("no unused seed left for this ring size: raise seed_list(upto)")

def cast(order, WIN):
    """Who finishes where. The run never looks at badges, so this only moves badges. config:
       "last": names fixed from the very last one backwards (e.g. ["MAN UNITED", "MAN CITY"])
       "late": the big names: they take the next places in a shuffle (so the winner is random but leans big)
       everyone else takes the first places in a shuffle. Shuffles are seeded by the config id (stable on re-render)."""
    rr = random.Random(ID)
    by = {c[0]: c for c in CLUBS}
    fixed = [by[n] for n in CFG.get("last", [])]
    late = [by[n] for n in CFG.get("late", []) if by[n] not in fixed]; rr.shuffle(late)
    rest = [c for c in CLUBS if c not in fixed and c not in late]; rr.shuffle(rest)
    ranked = fixed + late + rest                      # ranked[0] = the last one left
    finish = [WIN] + order[::-1]
    new = [None] * N
    for place, ball in enumerate(finish): new[ball] = ranked[place]
    CLUBS[:] = new

# ------------------------------------------------------------------ cover (v51's cover, from the config)
def cover():
    im = _bg_pl(cover=True); MB = lambda n: ImageFont.truetype(FONT + "Montserrat-ExtraBold.ttf", n) if os.path.exists(FONT + "Montserrat-ExtraBold.ttf") else PX(n)
    def glow_text(xy, text, font, fill, glow, r=22, op=200):
        g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).text(xy, text, font=font, fill=glow + (op,), anchor="mm"); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(r)))
        s_ = Image.new("RGBA", (W, H)); ImageDraw.Draw(s_).text((xy[0], xy[1] + 8), text, font=font, fill=DARK + (180,), anchor="mm"); im.alpha_composite(s_.filter(ImageFilter.GaussianBlur(8)))
        ImageDraw.Draw(im).text(xy, text, font=font, fill=fill, anchor="mm")
    def put(b, cx, cy):
        s_ = Image.new("RGBA", (W, H)); sh = Image.new("RGBA", b.size, (0, 0, 20, 255)); sh.putalpha(b.getchannel("A").point(lambda v: v * 160 // 255))
        s_.alpha_composite(sh, (int(cx - b.width / 2 + 6), int(cy - b.height / 2 + 14))); im.alpha_composite(s_.filter(ImageFilter.GaussianBlur(14)))
        im.alpha_composite(b, (int(cx - b.width / 2), int(cy - b.height / 2)))
    def bad(name, size, rot=0):
        c = next(c for c in CLUBS if c[0] == name); b = _badge(c[1], int(size), c[2])
        return b.rotate(rot, resample=Image.BICUBIC, expand=True) if rot else b
    l1, l2 = CFG.get("cover_title", CFG["title"])
    glow_text((W / 2, 372), l1, fit(l1, PX, 150, W - 120), WHITE, T3("glow"))
    glow_text((W / 2, 520), l2, fit(l2, PX, 128, W - 120), GREEN if MODE == "win" else PINK, T3("glow"), op=230)
    cx, cy, r, ln = 540, 1080, 410, 16; gc, gw = math.radians(-38), math.radians(34)
    ring_ = Image.new("RGBA", (W, H)); rd = ImageDraw.Draw(ring_)
    rd.arc([cx - r, cy - r, cx + r, cy + r], math.degrees(gc + gw / 2), math.degrees(gc - gw / 2) + 360, fill=WHITE + (255,), width=ln)
    if "cover_ring" in globals(): ring_ = cover_ring(cx, cy, r, gc, gw)
    g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([cx - 330, cy - 360, cx + 330, cy + 330], fill=(T3("glow") if MODE == "win" else (220, 20, 50)) + (120,))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90))); im.alpha_composite(ring_.filter(ImageFilter.GaussianBlur(18))); im.alpha_composite(ring_)
    if MODE == "win" and TROPHY is not None:
        th = 560; tr = TROPHY.resize((int(TROPHY.width * th / TROPHY.height), th), Image.LANCZOS); im.alpha_composite(tr, (cx - tr.width // 2, cy - th // 2 - 30))
    else:
        glow_text((cx, cy - 40), "?", PX(300), WHITE, T3("glow"), op=160)
    late = CFG.get("cover_big") or (CFG.get("last", []) + CFG.get("late", []))[:6]
    others = [c[0] for c in CLUBS if c[0] not in late]; rr = random.Random(ID + "cover"); rr.shuffle(others)
    flyer = late[-1] if (len(late) > 5 or (len(others) < 6 and late)) else (others.pop() if len(others) < 6 else None)   # small groups (7-10): the flyer comes from the big names so no badge shows twice
    for n_, (x, y, rt) in zip(others[:5], [(420, 1435, -8), (330, 800, 6), (240, 1120, -12), (850, 1080, 8), (690, 1410, -6)]): put(bad(n_, 104, rt), x, y)
    spots = [(380, 960, -10, 176), (720, 900, 8, 168), (300, 1240, 6, 160), (780, 1220, -8, 150), (560, 1330, 4, 164)]
    for n_, (x, y, rt, sz) in zip([n for n in late if n != flyer], spots): put(bad(n_, sz, rt), x, y)
    fly = flyer or others[5]
    ex, ey = cx + (r + 30) * math.cos(gc), cy + (r + 30) * math.sin(gc); dxn, dyn = math.cos(gc), math.sin(gc)
    st = Image.new("RGBA", (W, H)); sd = ImageDraw.Draw(st)
    for k_, off in enumerate((-34, -12, 12, 34)):
        px_, py_ = -dyn * off, dxn * off
        sd.line([(ex - dxn * 240 + px_, ey - dyn * 240 + py_), (ex - dxn * 40 + px_, ey - dyn * 40 + py_)], fill=(255, 255, 255, 150 - k_ * 15), width=7)
    im.alpha_composite(st.filter(ImageFilter.GaussianBlur(3)))
    pr_ = Image.new("RGBA", (W, H)); ImageDraw.Draw(pr_).ellipse([ex - 120, ey - 120, ex + 120, ey + 120], outline=(255, 255, 255, 200), width=6); im.alpha_composite(pr_)
    put(bad(fly, 170, -18), ex + dxn * 30, ey + dyn * 30)
    d = ImageDraw.Draw(im); d.text((ex + 10, ey + 150), "OUT!" if MODE == "win" else "SAFE!", font=PX(34), fill=PINK if MODE == "win" else GREEN, anchor="mm", stroke_width=4, stroke_fill=DARK)
    f = MB(52); t = CFG.get("cover_pill", f"{N} TEAMS  ·  1 {'WINNER' if MODE == 'win' else 'LOSER'}"); f = fit(t, MB if os.path.exists(FONT + "Montserrat-ExtraBold.ttf") else PX, 52, W - 200); tw = d.textlength(t, font=f); y = 1575
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
    od.rounded_rectangle([W / 2 - tw / 2 - 46, y - 50, W / 2 + tw / 2 + 46, y + 50], 50, fill=DARK + (240,), outline=GREEN + (255,), width=5)
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(14))); im.alpha_composite(o)
    ImageDraw.Draw(im).text((W / 2, y + 2), t, font=f, fill=WHITE, anchor="mm")
    glow_text((W / 2, 1720), CFG.get("cover_question", "WHO'S YOUR PICK?"), PX(58), WHITE, T3("glow"), r=16, op=150)
    sys.path.insert(0, REPO + "/docs/marketing/statics"); from kit2 import brand_big
    brand_big(im, cx=W // 2, y=1790, icon=96, size=54)
    grade(im, 0); out = WK + "/cover.jpg"; im.convert("RGB").save(out, quality=93); print(out)

if CFG and CFG.get("skin"): exec(compile(open(D + f"/skins/{CFG['skin']}.py").read(), CFG['skin'], "exec"))      # a full new look (skins/)
# ------------------------------------------------------------------ main
F = None; T_END = None; WIN = None; OUTS = []; HEAD = None; HEAD2 = None
if __name__ == "__main__":
    a = sys.argv
    if "--seeds" in a: print(seed_list()[:10]); sys.exit()
    if "--cover" in a: cover(); sys.exit()
    seed = pick_seed(); F, E, order, WIN, T_END, ex_t = simulate(seed)
    if "post_sim" in globals(): F = post_sim(F)
    print("seed", seed, "watch rule:", watch_ok(ex_t, why=True), "penalty", penalty(ex_t))
    cast(order, WIN)
    tt = [e[0] for e in E if e[1] == "out"]
    OUTS = []
    for t0, kind, i, _ in E:
        if kind == "out":
            k = min(range(len(F)), key=lambda q: abs(F[q][0] - t0)); k2 = min(range(len(F)), key=lambda q: abs(F[q][0] - t0 - FLY))
            xf = min(max(F[k2][1][i][0], BR + 4), W - BR - 4); OUTS.append((t0, i, F[k][1][i][0], F[k][1][i][1], xf, F[k2][1][i][1]))
    HEAD = header(); HEAD2 = header(False); TOTAL = round(T_END + SPEC["card"] + EXTRA, 2); F = [f for f in F if f[0] <= TOTAL]
    while F[-1][0] < TOTAL - 0.5 / FPS: F.append((F[-1][0] + 1.0 / FPS,) + tuple(F[-1][1:]))   # hold the last picture for the longer end card
    pl = (lambda k: ordinal(k + 1)) if MODE != "win" else (lambda k: ordinal(N - k))
    table = [(pl(k), CLUBS[order[k]][0], round(tt[k], 2)) for k in range(len(order))] + [("LAST", CLUBS[WIN][0], round(T_END, 2))]
    json.dump(dict(id=ID, seed=seed, last=CLUBS[WIN][0], exits=table, elimination_end=round(T_END, 2), total=TOTAL), open(WK + "/run.json", "w"), indent=1)
    if "--still" in a:
        for s in a[a.index("--still") + 1:]:
            k = int(float(s) * FPS); frame(min(k, len(F) - 1)).save(f"{WK}/still_{float(s):05.2f}.jpg", quality=92)
        print(json.dumps(table)); sys.exit()
    shutil.rmtree(FR, ignore_errors=True); os.makedirs(FR)
    with Pool(3) as p: p.map(save, range(len(F)), chunksize=8)
    wav = mix_sfx(E, tt, TOTAL); OUT = WK + f"/{ID}" + (f"-{PLATFORM}" if PLATFORM else "") + ".mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg", "-f", "f32le", "-ar", "44100", "-ac", "1", "-i", wav,
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-15:TP=-1.5", "-shortest", OUT], check=True)
    shutil.rmtree(FR, ignore_errors=True)
    cover()
    print(OUT, "seed", seed, "last", CLUBS[WIN][0], "total", TOTAL)
