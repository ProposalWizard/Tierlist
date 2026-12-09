# TALLY MODE for the race template (v44, Harry 9 Dec 2026): a running total, not one award a year.
# "the goals from that season that have been scored by the top five pop up on the right, push into them and their number
#  goes up ... If a new player arrived into the top five ... that person just drops out of the screen and Adriano comes onto
#  the screen. And that happens every year."
# Look = v35 "last to stay wins the UCL" (Harry 9 Dec: "that look works well and we've seen it work"): royal blue to navy,
# the starball faint behind, white stars, Poppins, pale-blue accents, pink OUT line, film grain, the Knowitball logo, and
# v35's own made-in-numpy sound (marimba notes, bubble pops, climbing bells, a thump on the big moments, the licensed cheer).
#   python3 docs/marketing/videos/_template-race/build.py <video>/config.json [--still T ...] [--events]
# build.py hands over to this file when data.json has "mode": "tally". Award mode (v29, v30) is untouched.
# data.json (tally): {"mode": "tally", "seasons": ["1992-93", ...], "start": "1998-99", "so_far": "2026-27",
#   "players": {key: {"label", "name", "code", "face"?, "goals": {season: n}, "clubs": {season: CLUB}}},
#   "clubs": {CLUB: {"c1": [r,g,b], "c2": [r,g,b]}}, "top5": {season: [key, ...]}}   (top5 = the check, recomputed and asserted)
import json, os, sys, math, random, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

T_DIR = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(T_DIR + "/../../../..")
_CFG_PATH = next(x for x in sys.argv[1:] if x.endswith(".json"))
CFG = json.load(open(_CFG_PATH)); D = os.path.dirname(os.path.abspath(_CFG_PATH))
DATA = json.load(open(D + "/" + CFG.get("data", "data.json")))
WK = REPO + "/.recordings/" + CFG.get("work", CFG["id"]); os.makedirs(WK, exist_ok=True)
V35 = REPO + "/.recordings/v35"                       # v35's starball, cheer and confetti (licensed, never in git)
POOL = REPO + "/.recordings/sfx-pool/tiktok/"         # real sound effects (third-party, never in git)
W, H, FPS = 1080, 1920, CFG.get("fps", 30)
FONT = REPO + "/.recordings/fonts/"
def PX(n): return ImageFont.truetype(FONT + "Poppins-ExtraBold.ttf", n)
def PB(n): return ImageFont.truetype(FONT + "Poppins-Bold.ttf", n)
# v35's Champions League palette
BLUE, WHITE, LAV, PINK, GLOW, DARK = (150, 200, 255), (255, 255, 255), (185, 200, 235), (255, 120, 140), (70, 130, 255), (6, 12, 40)

# ---------------------------------------------------------------- data: running totals, the true top N after every season
SEASONS = DATA["seasons"]; P = DATA["players"]; CLUBS = DATA["clubs"]; TOPN = CFG.get("top", 5)
S0 = SEASONS.index(DATA["start"])
def club_of(key, k):
    """the club he has scored the most Champions League goals for, up to season k (main, 9 Dec: Ronaldo reads REAL MADRID
    and Messi BARCELONA on the end board, not their last clubs). Level: the more recent club."""
    cl = P[key].get("clubs", {}); tot = {}
    for j in range(0, k + 1):
        s = SEASONS[j]
        if s in cl and P[key]["goals"].get(s): tot[cl[s]] = tot.get(cl[s], 0) + P[key]["goals"][s]; last = (cl[s], j)
    if not tot: return next(iter(cl.values()), "")
    recent = {c: max(j for j in range(k + 1) if cl.get(SEASONS[j]) == c) for c in tot}
    return max(tot, key=lambda c: (tot[c], recent[c]))
STATES = []; cum = {}; reached = {}
for k, s in enumerate(SEASONS):
    for key, p in P.items():
        g = p["goals"].get(s, 0)
        if g: cum[key] = cum.get(key, 0) + g; reached[key] = p.get("last_goal", {}).get(s) or f"{k:04d}"   # date of his last goal that season
    order = sorted(cum, key=lambda c: (-cum[c], reached[c]))   # a tie: whoever got to that total first stays above
    STATES.append(dict(cnt=dict(cum), order=order))
    if "top5" in DATA and s in DATA["top5"]: assert order[:TOPN] == DATA["top5"][s], (s, order[:TOPN], DATA["top5"][s])
def season_goals(key, k): return P[key]["goals"].get(SEASONS[k], 0)

# ---------------------------------------------------------------- timing: an intro, one beat per season, holds on big moments
DT = CFG.get("dt", 1.1); T0 = CFG.get("t0", 1.3); HOLD = CFG.get("hold", 1.2)
SPOT = set(CFG.get("spotlight", []))                  # players whose first arrival in the top N gets a hold
def moments(k):
    prev, now = STATES[k - 1]["order"][:TOPN], STATES[k]["order"][:TOPN]
    out = []
    if now[0] != prev[0]: out.append(("lead", now[0]))
    for c in now:
        if c not in prev and c in SPOT and all(c not in STATES[j]["order"][:TOPN] for j in range(S0, k)): out.append(("in", c))
    return out
SEG = []   # (season index, start, length, moments)
t = T0
for k in range(S0, len(SEASONS)):
    m = moments(k); L = DT + (HOLD if m else 0); SEG.append((k, t, L, m)); t += L
T_SEASONS_END = t; T_FINAL = t + 0.25; TOTAL = round(T_FINAL + CFG.get("final_hold", 3.2), 2)
def seg_at(T):
    if T < T0: return None, 0.0
    for k, t0, L, m in SEG:
        if T < t0 + L: return (k, t0, L, m), T - t0
    k, t0, L, m = SEG[-1]; return (k, t0, L, m), L

def ease(u): u = max(0.0, min(1.0, u)); return 1 - (1 - u) ** 3
def ease_io(u): u = max(0.0, min(1.0, u)); return u * u * (3 - 2 * u)
def backout(u):
    u = max(0.0, min(1.0, u)); c = 1.6; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2

# phases inside one season beat (seconds from its start)
FLY0, FLY = 0.04, 0.48          # chips leave the right edge, staggered by row
ROW_LAG = 0.035
XR = 1030                       # nothing flies past this x (phones crop the right edge)
TICK = 0.16                     # the number counts up once the chip lands
RE0, RE1 = 0.67, 1.03           # re-sort, entrants slide in from the right, the dropped slide out left

# ---------------------------------------------------------------- the v35 look
def _star(d, cx, cy, r, fill, rot=-90):
    pts = [(cx + (r if q % 2 == 0 else r * 0.5) * math.cos(math.radians(rot + 36 * q)), cy + (r if q % 2 == 0 else r * 0.5) * math.sin(math.radians(rot + 36 * q))) for q in range(10)]
    d.polygon(pts, fill=fill)
CX, CY, R = 540, 1020, 495
def _bg():
    """v35's _bg_ucl: royal blue lit in the middle into navy and near-black, the starball faint and silver behind the board,
    light beams, six big white stars, a sprinkle of small ones (kept off the titles), the Knowitball logo painted in."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - CX) / 820) ** 2 + ((yy - CY + 80) / 1150) ** 2); u = np.clip(r, 0, 1)[..., None] ** 1.2
    col = np.array((24, 44, 165), np.float32) * (1 - u) + np.array((2, 4, 28), np.float32) * u
    im = Image.fromarray(col.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA")
    lg = Image.open(V35 + "/ucl_logo.png").convert("RGBA").crop((0, 0, 500, 268)); lg = lg.crop(lg.getbbox())
    s = 2 * R + 80; lg = lg.resize((s, int(lg.height * s / lg.width)), Image.LANCZOS)
    sil = Image.new("RGBA", lg.size, (215, 228, 255, 0)); sil.putalpha(lg.getchannel("A").point(lambda v: v * 30 // 255))
    im.alpha_composite(sil, (CX - lg.width // 2, CY - lg.height // 2))
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
    for x0, wd, al in ((-300, 200, 30), (330, 100, 20), (820, 240, 26)):
        od.polygon([(x0, H), (x0 + wd, H), (x0 + wd + 700, 0), (x0 + 700, 0)], fill=(110, 160, 255, al))
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(50)))
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
    for x, y, rr, rot in ((70, 90, 46, -80), (1010, 110, 54, -100), (60, 400, 30, -92), (1030, 410, 34, -85),
                          (60, 1640, 34, -95), (1025, 1660, 40, -78)):
        _star(od, x, y, rr, (255, 255, 255, 215), rot)
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(10))); im.alpha_composite(o)
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o); rng = random.Random(9)
    for _ in range(170):
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        if 150 < x < 930 and 150 < y < 600: continue
        _star(od, x, y, rng.choice((3, 4, 5, 6, 8)), (235, 242, 255, rng.randint(50, 150)), rng.uniform(0, 72))
    im.alpha_composite(o)
    sys.path.insert(0, REPO + "/docs/marketing/statics"); from kit2 import brand_big
    brand_big(im, cx=W // 2, y=1712, icon=76, size=44)
    return im
_GRAIN = None
def grade(im, T):
    """v26/v35 film grade: grain + vignette, the last pass on every frame"""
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

def _logo():
    l = Image.open(V35 + "/ucl_logo.png").convert("RGBA"); a = l.getchannel("A")
    star = a.crop((0, 0, l.width, int(l.height * 0.47))); star = star.crop(star.getbbox())
    w = Image.new("RGBA", star.size, WHITE + (255,)); w.putalpha(star); h = 84; return w.resize((int(w.width * h / w.height), h), Image.LANCZOS)
def fit(s, mk, size, maxw):
    d = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    while size > 12 and d.textlength(s, font=mk(size)) > maxw: size -= 2
    return mk(size)
def ctext(im, y, s, f, fill, shadow=True, x=W / 2, anchor="mm"):
    if shadow:
        sh = Image.new("RGBA", im.size); ImageDraw.Draw(sh).text((x, y + 4), s, font=f, fill=DARK + (170,), anchor=anchor); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
    ImageDraw.Draw(im).text((x, y), s, font=f, fill=fill, anchor=anchor)

def header():
    im = Image.new("RGBA", (W, H)); lg = _logo(); im.alpha_composite(lg, ((W - lg.width) // 2, 16))
    # v30's layout (Harry 9 Dec: "does it look exactly like the serie a trophies one?"): a short question at the top, the big
    # season right under it, then the rows straight away; v35's Champions League skin
    ctext(im, 148, CFG["title1"], fit(CFG["title1"], PX, 58, 960), WHITE)
    ctext(im, 210, CFG["title2"], fit(CFG["title2"], PX, 58, 960), BLUE)
    ctext(im, 388, CFG["sub"], fit(CFG["sub"], PB, 26, 1000), LAV, shadow=False)
    ctext(im, 1830, CFG["small"], fit(CFG["small"], PB, 24, 980), LAV, shadow=False)
    return im

# ---------------------------------------------------------------- rows
DS = CFG.get("disc", 188); ROW_Y0 = CFG.get("row_y0", 470); STEP = CFG.get("step", 228)   # faces 1.4x the first cut (Harry: "players a bit bigger")
BX = 30 + DS + 22; BH = 110; BAR_MAX = 1030 - 175 - BX   # room for "140" after the longest bar, inside x 1030
FACES = WK + "/faces/"
# one real photo per spell (Harry, 9 Dec: "can we use an image of the player from that season?"; real photos only, no game
# renders): each spec row is a 360 px square already framed by one rule (era_faces.py); it changes with a cross-fade at
# the start of the season it belongs to
FACE_LIST = {}
for _r in (json.load(open(D + "/" + CFG["faces"])) if CFG.get("faces") else []):
    FACE_LIST.setdefault(_r["key"], []).append((SEASONS.index(_r["from"]), FACES + "era/out/" + _r["name"] + ".png"))
for _v in FACE_LIST.values(): _v.sort()
def face_at(key, k):
    L = FACE_LIST.get(key)
    if not L: return None
    f = L[0][1]
    for kk, pth in L:
        if k >= kk: f = pth
    return f
FADE = 0.3                      # the photo cross-fade at the start of a season
def _cols(club):
    c = CLUBS.get(club, {"c1": [60, 90, 200], "c2": [20, 30, 90]}); return tuple(c["c1"]), tuple(c["c2"])
_DISC = {}
def disc(key, club, face=None):
    """Clean circular portrait, no outline (Harry: no white cut-out outlines): the portrait on a soft club-colour gradient.
    No portrait (90s players): his initials on the club's two colours."""
    k = (key, club, face)
    if k in _DISC: return _DISC[k]
    c1, c2 = _cols(club); S = DS; big = S * 3
    yy = np.linspace(0, 1, big)[:, None, None]
    g = (np.array(c1) * (1 - yy) * 0.9 + np.array(c2) * yy * 0.9 + 12).clip(0, 255)
    base = Image.fromarray(np.broadcast_to(g, (big, big, 3)).astype(np.uint8)).convert("RGBA")
    f = P[key].get("face"); f = FACES + f if f else None
    if face and os.path.exists(face):                                          # a spell photo, framed already: fill the circle
        base.alpha_composite(Image.open(face).convert("RGBA").resize((big, big), Image.LANCZOS))
    elif f and os.path.exists(f) and key not in FACE_LIST:                      # (old single portraits; never when spell photos exist)
        src = Image.open(f)
        if src.mode == "RGBA" and src.getchannel("A").getextrema()[0] < 200:   # a cut-out portrait: on the club gradient
            bb = src.getchannel("A").getbbox(); src = src.crop(bb) if bb else src
            sc = big * 0.98 / src.width; src = src.resize((int(src.width * sc), int(src.height * sc)), Image.LANCZOS)
            base.alpha_composite(src, ((big - src.width) // 2, int(big * 0.10)))
        else:                                                                   # a photo: fill the circle with it
            src = src.convert("RGBA"); side = min(src.size); src = src.crop(((src.width - side) // 2, 0, (src.width + side) // 2, side)).resize((big, big), Image.LANCZOS)
            base.alpha_composite(src)
    else:
        d = ImageDraw.Draw(base); fc = PX(int(big * 0.34)); code = P[key]["code"]
        d.text((big / 2, big / 2 + big * 0.02), code, font=fc, fill=WHITE, anchor="mm", stroke_width=6, stroke_fill=DARK)
    m = Image.new("L", (big, big), 0); ImageDraw.Draw(m).ellipse([0, 0, big - 1, big - 1], fill=255)
    base.putalpha(m); lay = base.resize((S, S), Image.LANCZOS)
    out = Image.new("RGBA", (S + 24, S + 24)); sh = Image.new("RGBA", (S, S), (0, 0, 0, 0)); sh.putalpha(lay.getchannel("A").point(lambda v: v * 130 // 255))
    out.alpha_composite(sh, (12, 18)); out = out.filter(ImageFilter.GaussianBlur(6)); out.alpha_composite(lay, (12, 12))
    _DISC[k] = out; return out

_BAR = {}
def bar(club, L, lead):
    L = max(int(L), BH); k = (club, L, lead)
    if k in _BAR: return _BAR[k]
    c1, c2 = _cols(club)
    u = np.linspace(0, 1, L)[None, :, None]; v = np.linspace(0, 1, BH)[:, None, None]
    g = np.array(c1) * (1 - u * 0.5) + np.array(c2) * (u * 0.5)
    g = g * (1.12 - 0.3 * v) + 18 * (v < 0.42)                 # a glassy light on the top half
    gi = Image.fromarray(g.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA")
    m = Image.new("L", (L, BH), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, L - 1, BH - 1], radius=BH // 2, fill=255); gi.putalpha(m)
    pad = 22; lay = Image.new("RGBA", (L + 2 * pad, BH + 2 * pad))
    if lead:
        gl = Image.new("RGBA", lay.size); ImageDraw.Draw(gl).rounded_rectangle([pad - 4, pad - 4, pad + L + 3, pad + BH + 3], radius=BH // 2 + 4, fill=GLOW + (200,))
        lay.alpha_composite(gl.filter(ImageFilter.GaussianBlur(12)))
    sh = Image.new("RGBA", lay.size); ImageDraw.Draw(sh).rounded_rectangle([pad, pad + 6, pad + L - 1, pad + BH + 5], radius=BH // 2, fill=(0, 0, 0, 110))
    lay.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5))); lay.alpha_composite(gi, (pad, pad))
    if lead: ImageDraw.Draw(lay).rounded_rectangle([pad, pad, pad + L - 1, pad + BH - 1], radius=BH // 2, outline=WHITE, width=4)
    _BAR[k] = lay; return lay

def ball(s):
    """a small white football: a white disc with a dark pentagon and five dark patches at the rim"""
    big = s * 4; im = Image.new("RGBA", (big, big)); d = ImageDraw.Draw(im)
    d.ellipse([2, 2, big - 3, big - 3], fill=(250, 250, 250, 255), outline=(30, 30, 50, 255), width=max(2, big // 28))
    c = big / 2; r = big * 0.17
    d.polygon([(c + r * math.cos(math.radians(-90 + 72 * q)), c + r * math.sin(math.radians(-90 + 72 * q))) for q in range(5)], fill=(25, 25, 40, 255))
    for q in range(5):
        a = math.radians(-90 + 36 + 72 * q); x, y = c + big * 0.40 * math.cos(a), c + big * 0.40 * math.sin(a); rr = big * 0.09
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(25, 25, 40, 255))
    m = Image.new("L", (big, big)); ImageDraw.Draw(m).ellipse([2, 2, big - 3, big - 3], fill=255)
    im.putalpha(Image.fromarray(np.minimum(np.array(im.getchannel("A")), np.array(m))))
    return im.resize((s, s), Image.LANCZOS)
BALL = ball(44); BALL_S = ball(30)
_CHIP = {}
def chip(g):
    """the '+N' token: a white pill with a ball and the number in navy"""
    if g in _CHIP: return _CHIP[g]
    t = f"+{g}"; f = PX(50); tw = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength("+00", font=f))   # one size for every token
    w0, h0 = tw + 44 + 56, 76; lay = Image.new("RGBA", (w0 + 30, h0 + 30)); d = ImageDraw.Draw(lay)
    gl = Image.new("RGBA", lay.size); ImageDraw.Draw(gl).rounded_rectangle([15, 15, 15 + w0, 15 + h0], radius=35, fill=GLOW + (220,))
    lay.alpha_composite(gl.filter(ImageFilter.GaussianBlur(9)))
    d.rounded_rectangle([15, 15, 15 + w0, 15 + h0], radius=35, fill=(255, 255, 255, 255))
    lay.alpha_composite(BALL, (15 + 13, 15 + 13)); d.text((15 + 13 + 44 + 8 + tw / 2, 15 + h0 / 2 + 2), t, font=f, fill=(12, 24, 90), anchor="mm")
    _CHIP[g] = lay; return lay

def rank_of(st, c): return st["order"].index(c) if c in st["order"][:TOPN] else TOPN

def board(im, T):
    sg, u = seg_at(T)
    if sg is None: k = S0; prev = STATES[S0 - 1]; now = STATES[S0 - 1]; u = 0.0; mom = []
    else: k, t0, L, mom = sg; prev = STATES[k - 1]; now = STATES[k]
    on_prev = prev["order"][:TOPN]; on_now = now["order"][:TOPN]
    keys = list(dict.fromkeys(on_prev + on_now))
    re = ease_io((u - RE0) / (RE1 - RE0))
    # what each number shows: the old total, then the new one once his chip lands (entrants arrive with the new total)
    val, land = {}, {}
    for c in keys:
        a, b = prev["cnt"].get(c, 0), now["cnt"].get(c, 0)
        if c in on_prev:
            r = on_prev.index(c); tl = FLY0 + r * ROW_LAG + FLY; land[c] = tl
            val[c] = a + (b - a) * ease((u - tl) / TICK) if b > a else a
        else: val[c] = b
    shown = [val[c] for c in keys if (c in on_now) or re < 1]
    vmax_prev = max([prev["cnt"].get(c, 0) for c in on_prev] + [1]); vmax_now = max([now["cnt"].get(c, 0) for c in on_now] + [1])
    vmax = max(1, max(val[c] for c in on_prev) if on_prev else 1) * (1 - re) + vmax_now * re
    vmax = max(vmax, max(val[c] for c in on_now if c in on_prev) if any(c in on_prev for c in on_now) else 1)
    leader = (on_now if re >= 0.5 else on_prev)[0]
    d = ImageDraw.Draw(im); FN = PX(72); FNAME = PX(50); FCLUB = PB(30)
    for c in sorted(keys, key=lambda c: -(rank_of(prev, c) + (rank_of(now, c) - rank_of(prev, c)) * re)):
        rp, rn = rank_of(prev, c), rank_of(now, c)
        pos = rp + (rn - rp) * re; dx = 0.0; alpha = 1.0
        # v30's motion: every row glides to its new place; a newcomer rises from below and fades in, the one he
        # passes sinks below 5th and fades out (the rows cross each other smoothly)
        if c not in on_prev: alpha = ease(re)
        if c not in on_now: alpha = 1 - ease(re)
        if sg is None and c not in on_prev: continue
        y = ROW_Y0 + pos * STEP; club = club_of(c, k if c in on_now and sg is not None and (u >= land.get(c, 0) or c not in on_prev) else k - 1)
        lay = Image.new("RGBA", (W + 200, DS + 60)); ld = ImageDraw.Draw(lay); oy = 20
        L = BAR_MAX * val[c] / vmax
        b = bar(club, L, c == leader); lay.alpha_composite(b, (BX - 22, oy + (DS - BH) // 2 - 22 - 10))
        kf = k if sg is not None else k - 1; f_now = face_at(c, kf); f_old = face_at(c, kf - 1) if sg is not None else f_now
        dsc = disc(c, club, f_now)
        if f_old != f_now and u < FADE:                                       # a new photo for the new spell: cross-fade + a small pop
            a = ease_io(u / FADE); dsc = Image.blend(disc(c, club, f_old), dsc, a)
            sc = 1 + 0.08 * math.sin(math.pi * a); w2 = int(dsc.width * sc)
            dsc = dsc.resize((w2, w2), Image.LANCZOS); lay.alpha_composite(dsc, (30 - 12 - (w2 - DS - 24) // 2, max(0, oy - 12 - (w2 - DS - 24) // 2)))
        else: lay.alpha_composite(dsc, (30 - 12, oy - 12))
        n = int(round(val[c])); xb = BX + max(int(L), BH); yb = oy + DS // 2 - 10
        pulse = 0.0
        if c in land and now["cnt"].get(c, 0) > prev["cnt"].get(c, 0): pulse = max(0.0, 1 - abs(u - land[c] - 0.05) / 0.18)
        fn = PX(int(72 * (1 + 0.25 * pulse)))
        ld.text((xb + 16, yb), str(n), font=fn, fill=WHITE if pulse < 0.3 else BLUE, anchor="lm", stroke_width=3, stroke_fill=DARK)
        name = P[c]["label"]; fnm = fit(name, PX, 50, max(L, BH) - 56); nw = 0   # the name always sits in his bar, smaller on a short bar
        if fnm.size < 28: fnm = PX(28)
        ld.text((BX + 28, yb), name, font=fnm, fill=WHITE, anchor="lm", stroke_width=3, stroke_fill=DARK)
        ld.text((BX + 30, yb + BH // 2 + 26), club, font=FCLUB, fill=LAV, anchor="lm")
        # "+N this season" after the chip has landed (or with an entrant)
        g = season_goals(c, k) if sg is not None else 0
        if g and (c not in on_prev or u >= land[c]):
            a0 = land.get(c, RE0); fa = min(1.0, (u - a0) / 0.12) if c in on_prev else 1.0
            if sg is not None and u > L_SEG(sg) - 0.25: fa *= max(0.0, (L_SEG(sg) - u) / 0.25)
            tx = xb + 26 + ld.textlength(str(n), font=FN)
            if nw + 50 < max(L, BH) and fa > 0.03 and T < T_SEASONS_END - 0.05:   # gone before the end board holds
                ld.text((tx, yb - 44), f"+{g}", font=PX(36), fill=BLUE + (int(255 * fa),), anchor="lm", stroke_width=2, stroke_fill=DARK + (int(255 * fa),))
        if c == leader:
            _star(ld, 30 + DS - 18, oy + 16, 28, WHITE, -90)
        if alpha < 1: lay.putalpha(lay.getchannel("A").point(lambda v: int(v * alpha)))
        im.alpha_composite(lay, (int(dx), int(y - oy)))
        # the chip + its balls: up at the right edge, then in from the side into the end of his bar
        if c in land and g:
            tl = land[c]; ts = tl - FLY; xe = xb - 12 + dx; ye = y - oy + yb   # into the end of his bar
            nb = 0                                                   # uniform tokens (Harry): no trailing balls
            for q in range(nb):                                       # the small balls trail the chip and land just after it
                tq = ts + 0.3 * FLY + q * 0.03; vq = (u - tq) / (0.7 * FLY)
                if 0 <= vq < 1:
                    e = ease_io(vq); x = XR - 100 + (xe - XR + 100) * e; yq = ye - 70 * math.sin(math.pi * e) * (1 if q % 2 else 0.6)
                    im.alpha_composite(BALL_S, (int(x - 15), int(yq - 15)))
            vq = (u - ts) / FLY
            if 0 <= vq < 1.0:   # it pops up at the right edge (first 30%), then flies left into his bar
                POP = 0.3; xs = XR - 100
                if vq < POP: x = xs; s = backout(vq / POP)
                else: e = ease_io((vq - POP) / (1 - POP)); x = xs + (xe - xs) * e; s = 1.0 - 0.6 * max(0, (vq - 0.8) / 0.2)
                cp = chip(g)
                if s != 1.0: cp = cp.resize((max(1, int(cp.width * s)), max(1, int(cp.height * s))), Image.LANCZOS)
                x = min(x, XR - cp.width / 2 + 15)   # the pill (15 px of glow each side) never passes x 1030
                im.alpha_composite(cp, (int(x - cp.width / 2), int(ye - cp.height / 2)))
            if 0 <= u - tl < 0.25:                                     # the same small pop where every token lands
                a = (u - tl) / 0.25; rr = 30 + 40 * ease(a)
                ImageDraw.Draw(im).ellipse([xe - rr, ye - rr, xe + rr, ye + rr], outline=(255, 255, 255, int(220 * (1 - a))), width=4)
    return k, u, mom, on_prev, on_now
def L_SEG(sg): return sg[2]

def label(s): return s.replace("-", "–")
HEAD = None; BG = None
SW0, SW1 = 0.14, 0.34           # the season change: the old one goes in 0.14 s, the new one lands by 0.34 s
_CNT = {}
def counter(im, s, dy=0.0, sc=1.0, alpha=1.0):
    """the season counter as one layer (v35's "N CLUBS LEFT" style), so it can slide, scale and fade"""
    if s not in _CNT:
        f1 = PX(100); tail = " SO FAR" if s == DATA.get("so_far") else " SEASON"; f2 = PX(42)
        dd = ImageDraw.Draw(Image.new("L", (1, 1))); w1 = dd.textlength(label(s), font=f1); w2 = dd.textlength(tail, font=f2)
        lay = Image.new("RGBA", (W, 170)); d = ImageDraw.Draw(lay); x0 = (W - w1 - w2) / 2
        d.text((x0, 130), label(s), font=f1, fill=BLUE, anchor="ls"); d.text((x0 + w1, 130), tail, font=f2, fill=WHITE, anchor="ls")
        _CNT[s] = lay
    lay = _CNT[s]
    if sc != 1.0:
        w2, h2 = max(1, int(W * sc)), max(1, int(170 * sc)); lay = lay.resize((w2, h2), Image.LANCZOS)
    if alpha < 1: lay = lay.copy(); lay.putalpha(lay.getchannel("A").point(lambda v: int(v * max(0.0, alpha))))
    im.alpha_composite(lay, (int((W - lay.width) / 2), int(307 - lay.height / 2 + dy)))
def frame(T):
    im = BG.copy(); k, u, mom, on_prev, on_now = board(im, T)
    im.alpha_composite(HEAD); d = ImageDraw.Draw(im)
    fin = T >= T_FINAL
    # the season counter, in v35's "N CLUBS LEFT" style
    if not fin:
        s = SEASONS[k]; f1 = PX(100); tail = " SO FAR" if s == DATA.get("so_far") else " SEASON"; f2 = PX(42)
        w1 = d.textlength(label(s), font=f1); w2 = d.textlength(tail, font=f2); x0 = (W - w1 - w2) / 2
        sg0, uu0 = seg_at(T)
        if sg0 is not None and k > S0 and uu0 < SW1:
            ou = uu0 / SW0
            if ou < 1: counter(im, SEASONS[k - 1], dy=-26 * ease(ou), sc=1 - 0.3 * ease(ou), alpha=(1 - ou) ** 2)
            v = (uu0 - SW0 * 0.6) / (SW1 - SW0 * 0.6)
            if v > 0: counter(im, s, dy=30 * (1 - ease(v)), sc=0.55 + 0.45 * backout(v), alpha=min(1.0, v * 2.5))
        else: counter(im, s)
    # IN / OUT, in v35's pink OUT line; the big moments get a caption under it
    sg, uu = seg_at(T)
    if sg is not None and not fin:
        ins = [c for c in on_now if c not in on_prev]; outs = [c for c in on_prev if c not in on_now]
        if ins and uu >= RE0:
            t = "IN: " + ", ".join(P[c]["label"] for c in ins) + "    OUT: " + ", ".join(P[c]["label"] for c in outs)
            d.text((W / 2, 1600), t, font=fit(t, PB, 34, 1000), fill=PINK, anchor="mm")
        for j, (kind, c) in enumerate(mom):
            if uu < RE1 - 0.1: continue
            a = ease((uu - RE1 + 0.1) / 0.25)
            txt = f"{P[c]['label']} TAKES FIRST PLACE" if kind == "lead" else f"{P[c]['label']} ENTERS THE TOP {TOPN}"
            if kind == "lead" and any(kk == "in" for kk, _ in mom): continue
            ctext(im, 1652, txt, fit(txt, PX, 44, 1000), WHITE + (int(255 * a),))
            break
    if fin:
        wt = T - T_FINAL; u = ease(wt / 0.4)
        txt = CFG["final_head"]; ctext(im, 318 - 14 * (1 - u), txt, fit(txt, PX, 60, 1000), BLUE + (int(255 * u),))
        if wt >= 0.5:   # the question for the comments sits between the counter and the board, never over a row
            v = ease((wt - 0.5) / 0.35)
            for i, line in enumerate(CFG["final_ask"]):
                ctext(im, 1608 + i * 54 + 10 * (1 - v), line, fit(line, PX, 50 if i == 0 else 32, 1000), (WHITE if i == 0 else LAV) + (int(255 * v),))
    # a flash when the leader changes
    if sg is not None and any(kk == "lead" for kk, _ in mom) and 0 <= uu - RE1 + 0.15 < 0.35:
        a = (uu - RE1 + 0.15) / 0.35; im.alpha_composite(Image.new("RGBA", (W, H), (255, 255, 255, int(70 * (1 - a)))))
    grade(im, T); return im.convert("RGB")

# ---------------------------------------------------------------- sound: v35's made-in-numpy set, plus a few real effects
SR = 44100
def load(p):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).copy(); nz = np.where(np.abs(a) > 0.02 * (np.abs(a).max() + 1e-9))[0]
    a = a[max(0, nz[0] - 40):] if len(nz) else a; return a / (np.abs(a).max() + 1e-9)
def sound_events():
    ev = []
    for k, t0, L, mom in SEG:
        prev, now = STATES[k - 1], STATES[k]; on_prev, on_now = prev["order"][:TOPN], now["order"][:TOPN]
        if k > S0: ev.append((t0, "whoosh", 0.0, f"{SEASONS[k]}")); ev.append((t0 + SW0 * 0.6 + 0.09, "land", 0.0, ""))
        for r, c in enumerate(on_prev):
            g = season_goals(c, k)
            if g: ev.append((t0 + FLY0 + r * ROW_LAG + FLY, "hit", 0, f"  +{g} {P[c]['label']}"))
        for c in on_now:
            if c not in on_prev: ev.append((t0 + RE0 + 0.2, "in", k / len(SEASONS), f"  IN {P[c]['label']}"))
        for kind, c in mom:
            ev.append((t0 + RE1 - 0.15, "lead" if kind == "lead" else "spot", 0, f"  ** {kind} {P[c]['label']}"))
    ev.append((T_FINAL, "final", 0, "final board"))
    return sorted(ev, key=lambda e: e[0])

def mix(path):
    out = np.zeros(int(TOTAL * SR) + 2 * SR, np.float32)
    PENT = [0, 2, 4, 7, 9]; note = lambda q: 261.63 * 2 ** ((12 * (q // 5) + PENT[q % 5]) / 12)
    tt = lambda d: np.arange(int(d * SR)) / SR
    def marimba(f, d=0.5):
        x = tt(d); return (np.sin(2 * np.pi * f * x) * np.exp(-x * 9) + 0.25 * np.sin(2 * np.pi * 4 * f * x) * np.exp(-x * 30)
                           + 0.08 * np.sin(2 * np.pi * 10 * f * x) * np.exp(-x * 60)) * np.minimum(1, x / 0.002)
    def bell(f, d=1.4):
        x = tt(d); return (np.sin(2 * np.pi * f * x) * np.exp(-x * 3.2) + 0.5 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 5)
                           + 0.25 * np.sin(2 * np.pi * 5.4 * f * x) * np.exp(-x * 9)) * np.minimum(1, x / 0.003)
    def bubble(f0=280, f1=1100, d=0.13):
        x = tt(d); ph = 2 * np.pi * np.cumsum(f0 + (f1 - f0) * (x / d) ** 0.6) / SR; return np.sin(ph) * np.exp(-x * 26) * np.minimum(1, x / 0.001)
    def thump(d=0.6):
        x = tt(d); ph = 2 * np.pi * np.cumsum(48 + 90 * np.exp(-x * 30)) / SR; return np.sin(ph) * np.exp(-x * 6)
    def whoosh(d=0.24):
        x = tt(d); n = np.random.default_rng(7).normal(0, 1, len(x)); fc = 400 + 2600 * (x / d) ** 1.5
        y = np.zeros_like(n); a1 = 0.0; a2 = 0.0
        for i in range(len(n)):                                   # a swept two-pole low-pass on noise
            c = 2 * math.pi * fc[i] / SR; a1 += c * (n[i] - a1); a2 += c * (a1 - a2); y[i] = a2
        return y / (np.abs(y).max() + 1e-9) * np.sin(np.pi * x / d) ** 1.5
    def kick(d=0.28, f0=150, f1=46):
        x = tt(d); ph = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-x * 38)) / SR
        return (np.sin(ph) * np.exp(-x * 13) + 0.15 * np.sin(2 * ph) * np.exp(-x * 25)) * np.minimum(1, x / 0.0015)
    def add(a, t0, g):
        s0 = int(t0 * SR)
        if 0 <= s0 < len(out): out[s0:s0 + len(a)] += (a * g).astype(np.float32)[: len(out) - s0]
    X = {k: load(POOL + k + ".wav") for k in ("mouse_click", "ding", "cinematic_impact")}
    ci = X["cinematic_impact"][: int(0.22 * SR)]; ci = np.interp(np.arange(0, len(ci), 0.72), np.arange(len(ci)), ci)   # trimmed, pitched down
    ci *= np.linspace(1, 0, len(ci)) ** 1.5; HIT = kick() * 0.85; HIT[: len(ci)] += ci[: len(HIT)] * 0.45
    WH = whoosh(); SOFT = kick(0.22, 120, 60) * 0.5
    X.update({k: load(V35 + "/sfx/" + k + ".mp3") for k in ("cheer",)})
    for t0, kind, v, _ in sound_events():
        if kind == "whoosh": add(WH, t0, 0.16)
        elif kind == "land": add(SOFT, t0, 0.35); add(X["mouse_click"], t0, 0.06)
        elif kind == "hit": add(HIT, t0, 0.30)
        elif kind == "in": add(bubble(), t0, 0.5); add(bell(note(5 + int(10 * v))), t0 + 0.02, 0.22)
        elif kind == "spot": add(X["ding"], t0, 0.35); add(thump(), t0, 0.6)
        elif kind == "lead":
            add(X["cinematic_impact"], t0, 0.55); add(thump(), t0, 0.8); [add(bell(note(q)), t0 + 0.03, 0.16) for q in (10, 12, 14)]
        elif kind == "final":
            add(thump(), t0, 0.8)
            for j, q in enumerate((10, 12, 13, 15, 17, 20)): add(bell(note(q), 2.0), t0 + 0.2 + 0.09 * j, 0.22)
            add(X["cheer"], t0 + 0.1, 0.4)
    rng = np.random.default_rng(3); ir_t = tt(0.7); ir = rng.normal(0, 1, len(ir_t)) * np.exp(-ir_t * 7); ir[0] = 0; ir /= np.abs(ir).sum() / 6
    out = out + np.convolve(out, ir.astype(np.float32))[: len(out)] * 0.18
    tv = np.arange(len(out)) / SR; e = tv > TOTAL - 0.8; out[e] *= np.clip((TOTAL - tv[e]) / 0.8, 0, 1)
    out /= np.sqrt((out[out != 0] ** 2).mean()) * 6 + 1e-9; out = (np.tanh(out * 2.2) / math.tanh(2.2)).astype(np.float32)
    out[: int(TOTAL * SR)].tofile(path)

# ---------------------------------------------------------------- main: frames go straight into ffmpeg, none kept on disk
def _init():
    global HEAD, BG
    BG = _bg(); HEAD = header()
def render(i): return frame(i / FPS).tobytes()
def main():
    _init()
    a = sys.argv
    if "--events" in a:
        for e in sound_events(): print(f"{e[0]:6.2f}  {e[1]:5s}  {e[3]}")
        print("total", TOTAL); return
    if "--still" in a:
        for s in a[a.index("--still") + 1:]: frame(float(s)).save(f"{WK}/still_{float(s):05.2f}.jpg", quality=92)
        return
    from multiprocessing import Pool
    wav = WK + "/mix.f32"; mix(wav)
    out = CFG.get("out", WK + f"/knowitball-{CFG['id']}.mp4")
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", wav,
                           "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p",
                           "-af", "pan=stereo|c0=c0|c1=c0,loudnorm=I=-14:TP=-1.5", "-c:a", "aac", "-b:a", "192k", "-ar", "44100",
                           "-t", str(TOTAL), "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    n = int(TOTAL * FPS)
    with Pool(4, initializer=_init) as p:
        for j, b in enumerate(p.imap(render, range(n), chunksize=6)):
            ff.stdin.write(b)
            if j % 150 == 0: print("frame", j, "/", n, flush=True)
    ff.stdin.close(); ff.wait()
    print(out, "seasons end", round(T_SEASONS_END, 1), "total", TOTAL)

if __name__ == "__main__":
    main()
