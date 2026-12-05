# v25 "The last to stay wins the Premier League" (Knockout Archive format, 1.49M plays; Harry 5 Dec 2026),
# in the Knowitball look: the ring is the centre circle on our striped pitch, the gap is a little goal,
# clubs are balls in their kit colours with a 3-letter code (no badges). Real physics, fixed seed.
#   python3 build.py [--seed N] [--probe]   (--probe: simulate only, print length and winner)
#   python3 build.py --still T [T ...]      (single frames to .recordings/v25)
import os, sys, math, random, subprocess, shutil, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../../..")
sys.path.insert(0, D)
import look as V23                                     # same pitch, palette, fonts, Discord card as v23
WK = REPO + "/.recordings/" + ("v26" if "ballondor" in sys.argv else "v25"); FR = WK + "/frames"; os.makedirs(WK, exist_ok=True)
W, H, FPS, SIM = 1080, 1920, 30, 240
CREAM, DARK, GOLD = V23.CREAM, V23.DARK, V23.GOLD
ANT = V23.ANT

# (display name, code, main colour, second colour, pattern)  pattern: plain | stripes | sleeves
CLUBS = [("Arsenal", "ARS", "#DB0007", "#FFFFFF", "sleeves"), ("Bournemouth", "BOU", "#D71920", "#111111", "stripes"),
         ("Liverpool", "LIV", "#C8102E", "#C8102E", "plain"), ("Leeds", "LEE", "#FFFFFF", "#1D428A", "plain"),
         ("Palace", "CRY", "#C4122E", "#1B458F", "stripes"), ("Brentford", "BRE", "#E30613", "#FFFFFF", "stripes"),
         ("Hull", "HUL", "#F5A12D", "#111111", "stripes"), ("Brighton", "BHA", "#0057B8", "#FFFFFF", "stripes"),
         ("Everton", "EVE", "#003399", "#003399", "plain"), ("Newcastle", "NEW", "#111111", "#FFFFFF", "stripes"),
         ("Forest", "NFO", "#DD0000", "#DD0000", "plain"), ("Ipswich", "IPS", "#3A64A3", "#3A64A3", "plain"),
         ("Man City", "MCI", "#6CABDD", "#6CABDD", "plain"), ("Spurs", "TOT", "#FFFFFF", "#132257", "plain"),
         ("Villa", "AVL", "#670E36", "#95BFE5", "sleeves"), ("Chelsea", "CHE", "#034694", "#034694", "plain"),
         ("Fulham", "FUL", "#FFFFFF", "#111111", "plain"), ("Sunderland", "SUN", "#EB172B", "#FFFFFF", "stripes"),
         ("Man United", "MUN", "#DA291C", "#DA291C", "plain"), ("Coventry", "COV", "#6CADDF", "#6CADDF", "plain")]
# second set (Harry, 5 Dec 2026): 20 players from the 2025 Ballon d'Or ranking (data/ballondor/rankings.json, 2025 rows),
# each ball in the club kit listed there, surname on the ball. No photos or faces (RUL-KIB-003).
KIT = {"PSG": ("#004170", "#DA291C", "centre"), "Barcelona": ("#A50044", "#004D98", "stripes"), "Real Madrid": ("#FFFFFF", "#00529F", "plain"),
       "Liverpool": ("#C8102E", "#C8102E", "plain"), "Chelsea": ("#034694", "#034694", "plain"), "Bayern": ("#DC052D", "#DC052D", "plain"),
       "Man City": ("#6CABDD", "#6CABDD", "plain"), "Arsenal": ("#DB0007", "#FFFFFF", "sleeves"), "Inter": ("#010E80", "#111111", "stripes"),
       "Man United": ("#DA291C", "#DA291C", "plain")}
PLAYERS = [("Dembélé", "DEMBÉLÉ", "PSG"), ("Yamal", "YAMAL", "Barcelona"), ("Vitinha", "VITINHA", "PSG"), ("Salah", "SALAH", "Liverpool"),
           ("Raphinha", "RAPHINHA", "Barcelona"), ("Hakimi", "HAKIMI", "PSG"), ("Mbappé", "MBAPPÉ", "Real Madrid"), ("Palmer", "PALMER", "Chelsea"),
           ("Pedri", "PEDRI", "Barcelona"), ("Kane", "KANE", "Bayern"), ("Kvaratskhelia", "KVARA", "PSG"), ("Doué", "DOUÉ", "PSG"),
           ("Vinícius Jr", "VINI JR", "Real Madrid"), ("Bellingham", "BELLINGHAM", "Real Madrid"), ("Haaland", "HAALAND", "Man City"),
           ("Rice", "RICE", "Arsenal"), ("Olise", "OLISE", "Bayern"), ("Wirtz", "WIRTZ", "Liverpool"), ("Gyökeres", "GYÖKERES", "Arsenal"),
           ("Lautaro", "LAUTARO", "Inter"), ("Dalot", "DALOT", "Man United")]   # Dalot: Harry 5 Dec, "a ragebait player", NOT in the ranking
SET = sys.argv[sys.argv.index("--set") + 1] if "--set" in sys.argv else "clubs"
if SET == "ballondor":
    CLUBS = [(n, lab, *KIT[c]) for n, lab, c in PLAYERS]
    TITLE2, NOUN, WINS = "WINS THE BALLON D'OR", ("PLAYERS", "PLAYER"), "WINS THE BALLON D'OR!"
    VID = "v26-last-to-stay-ballondor"
else:
    TITLE2, NOUN, WINS = "WINS THE PREMIER LEAGUE", ("CLUBS", "CLUB"), "WIN THE PREMIER LEAGUE!"
    VID = "v25-last-to-stay"
OUTDIR = REPO + "/docs/marketing/videos/" + VID; os.makedirs(OUTDIR, exist_ok=True)
hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

CX, CY, R, LINE, BR = 540, 1010, 400, 10, 50          # ring centre, radius, line width, ball radius
GAP = math.radians(36); OMEGA = 0.85                    # gap size, spin (rad/s)
def gap_for(left, wait=0.0):
    # Harry 5 Dec: pace it like the MrBeast loading bar (quick early, slower later, never stalled) with the DVD-logo wait:
    # the goal starts wide and narrows as players go, and it slowly WIDENS the longer nobody goes out, snapping back after each exit.
    # A fixed rule set before the run; who wins is still the physics.
    if SET != "ballondor": return GAP
    lo, hi = float(os.environ.get("GAP_LO", 20)), float(os.environ.get("GAP_HI", 36))
    grow, cap = float(os.environ.get("GAP_GROW", 3.5)), float(os.environ.get("GAP_CAP", 62))
    base = lo + (hi - lo) * (max(2, left) - 2) / (len(CLUBS) - 2)
    q = float(os.environ.get("GAP_Q", 1.6))                      # and faster the longer the wait, so no stretch drags
    return math.radians(min(cap, base + grow * wait + q * wait * wait))
CURGAP = GAP
GRAV = 1500.0; FLOOR = 1880
T_INTRO = 1.6
if SET == "ballondor":   # Harry 5 Dec: "just their heads, no name or circle ... the faces are too small" -> bigger heads, bigger ring
    CY, R, BR = 1050, 450, 62
BRP = 52 if SET == "ballondor" else BR      # the pile's own size: knocked-out players shrink so they sit side by side (Harry: "outs on top of each other")
PILL_Y = 1568 if SET == "ballondor" else 1498

# real badges / faces (RUL-KIB-011, Harry 5 Dec 2026): from our own Supabase storage, cached under .recordings, never in the repo
IMGDIR = REPO + ("/.recordings/v26/faces" if SET == "ballondor" else "/.recordings/v25/badges")
FACE_ID = {"DEMBÉLÉ": 231443, "YAMAL": 277643, "VITINHA": 255253, "SALAH": 209331, "RAPHINHA": 233419, "HAKIMI": 235212, "MBAPPÉ": 231747,
           "PALMER": 257534, "PEDRI": 251854, "KANE": 202126, "KVARA": 247635, "DOUÉ": 271421, "VINI JR": 238794, "BELLINGHAM": 252371,
           "HAALAND": 239085, "RICE": 234378, "OLISE": 247827, "WIRTZ": 256630, "GYÖKERES": 241651, "LAUTARO": 231478, "DALOT": 234574}

_REAL = {}
def real_img(i):
    if i not in _REAL: _REAL[i] = _real_img(i)          # one image object per player, so _head_neck's cache is safe
    return _REAL[i]

def _real_img(i):
    code = CLUBS[i][1]
    f = IMGDIR + (f"/{FACE_ID.get(code)}.png" if SET == "ballondor" else f"/{code}.png")
    return Image.open(f).convert("RGBA") if os.path.exists(f) else None

def ball_img(i, scale=1.0):
    src = real_img(i)
    if src is None: return kit_ball(i, scale)
    name, code, c1, c2, pat = CLUBS[i]; c1, c2 = hexc(c1), hexc(c2)
    D = 2 * BR * scale; k = 3; big = int(D * k)
    if SET != "ballondor":                                   # badge on a white disc with a kit-colour rim
        im = Image.new("RGBA", (big + 24, big + 24), (0, 0, 0, 0)); d = ImageDraw.Draw(im); o = 12
        d.ellipse([o, o, o + big, o + big], fill=c1 + (255,))
        rim = big * 0.09; d.ellipse([o + rim, o + rim, o + big - rim, o + big - rim], fill=(255, 255, 255, 255))
        bb = src.getbbox() or (0, 0, src.width, src.height); src = src.crop(bb)
        fit = big * 0.64; sc = fit / max(src.width, src.height); src = src.resize((max(1, int(src.width * sc)), max(1, int(src.height * sc))), Image.LANCZOS)
        im.alpha_composite(src, (int(o + (big - src.width) / 2), int(o + (big - src.height) / 2)))
        d.ellipse([o, o, o + big, o + big], outline=(255, 255, 255, 255), width=int(3 * k * scale) + 2)
        out = im.resize((int(D) + 8, int(D) + 8), Image.LANCZOS); return out
    # player: just the head (Harry 5 Dec 2026): the portrait cut under the chin, no ring, no name, a soft shadow so it reads on the grass
    return head_img(src, scale)

_HN = {}
def _head_neck(src):
    key = id(src)
    if key in _HN: return _HN[key]
    A = np.array(src.getchannel("A")); al = A > 60; Hh, Wd = al.shape
    spans = [(r.nonzero()[0][0], r.nonzero()[0][-1]) if r.any() else None for r in al]
    hw = np.median([q[1] - q[0] for q in spans[40:70] if q]); cx = np.median([(q[0] + q[1]) / 2 for q in spans[40:70] if q])
    R0 = 100
    for y in range(92, Hh):                                        # where the shoulders start (wider than the head)
        q = spans[y]
        if q and q[1] - q[0] > 1.10 * hw: R0 = y; break
    nw = 0.34 * hw; bottom = min(Hh - 1, R0 + 13); big = 4
    M = Image.new("L", (Wd * big, Hh * big), 0); d = ImageDraw.Draw(M)
    d.rectangle([0, 0, Wd * big, R0 * big], fill=255)
    d.rectangle([(cx - nw) * big, (R0 - 1) * big, (cx + nw) * big, max(R0, bottom - nw) * big], fill=255)
    d.ellipse([(cx - nw) * big, (bottom - 2 * nw) * big, (cx + nw) * big, bottom * big], fill=255)
    M = np.array(M.resize((Wd, Hh), Image.LANCZOS))
    h = src.copy(); h.putalpha(Image.fromarray(np.minimum(A, M))); h = h.crop(h.getbbox()); _HN[key] = h; return h

def head_img(src, scale=1.0):
    # the whole cut-out portrait, nothing cut or faded (Harry 5 Dec: "don't like how the faces are cut off and blurred at the bottom");
    # sized so the face stays as big as before (the head was ~85% of the photo's height)
    # head and neck only, the whole chin kept (Harry 5 Dec: "we don't need the shoulder, just don't want the face cut off near the chin"):
    # under the point where the shoulders start, keep only a neck-wide band ending in a round, clean (not faded) edge
    h = _head_neck(src)
    k = (2 * BR * 1.22 * scale / 0.85) / src.height               # same face size for every player
    h = h.resize((max(1, int(h.width * k)), max(1, int(h.height * k))), Image.LANCZOS)
    pad = 10; out = Image.new("RGBA", (h.width + 2 * pad, h.height + 2 * pad), (0, 0, 0, 0))
    sh = Image.new("RGBA", h.size, (0, 0, 0, 0)); sh.putalpha(h.getchannel("A").point(lambda v: int(v * 0.55)))
    out.alpha_composite(sh, (pad + 2, pad + 5)); out = out.filter(ImageFilter.GaussianBlur(4))
    out.alpha_composite(h, (pad, pad)); return out

def kit_ball(i, scale=1.0, plain=False):
    name, code, c1, c2, pat = CLUBS[i]; c1, c2 = hexc(c1), hexc(c2); s = int(2 * BR * scale) + 8
    big = s * 3; im = Image.new("RGBA", (big, big), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    m = Image.new("L", (big, big), 0); ImageDraw.Draw(m).ellipse([12, 12, big - 12, big - 12], fill=255)
    fill = Image.new("RGBA", (big, big), c1 + (255,)); fd = ImageDraw.Draw(fill)
    if pat == "stripes":
        n = 5; w = big / n
        for k in range(n):
            if k % 2: fd.rectangle([k * w, 0, (k + 1) * w, big], fill=c2)
    elif pat == "centre":
        fd.rectangle([big * 0.36, 0, big * 0.64, big], fill=c2); fd.rectangle([big * 0.42, 0, big * 0.58, big], fill=(255, 255, 255)); fd.rectangle([big * 0.45, 0, big * 0.55, big], fill=c2)
    elif pat == "sleeves":
        fd.rectangle([0, 0, big * 0.2, big], fill=c2); fd.rectangle([big * 0.8, 0, big, big], fill=c2)
    im.paste(fill, (0, 0), m)
    d.ellipse([12, 12, big - 12, big - 12], outline=(255, 255, 255, 255), width=int(9 * scale) + 3)
    if plain: return im
    lum = 0.3 * c1[0] + 0.59 * c1[1] + 0.11 * c1[2]
    txt = c2 if (lum > 200 and pat == "plain") else (255, 255, 255)
    fs = int(78 * scale * 3 / 2.2); f = ANT(fs); tw = d.textlength(code, font=f)
    while tw > big * 0.8 and fs > 10: fs -= 2; f = ANT(fs); tw = d.textlength(code, font=f)   # long surnames shrink to fit
    d.text(((big - tw) / 2, big / 2 - f.size * 0.62), code, font=f, fill=txt + (255,), stroke_width=int(7 * scale) + 2,
           stroke_fill=((20, 20, 30, 255) if txt == (255, 255, 255) else (255, 255, 255, 255)))
    return im.resize((s, s), Image.LANCZOS)

# ------------------------------------------------------------------ physics
def simulate(seed, max_t=100.0):
    rng = random.Random(seed)
    n = len(CLUBS); pos = [];
    while len(pos) < n:                                 # random non-overlapping start inside the circle
        a = rng.uniform(0, 2 * math.pi); r = math.sqrt(rng.uniform(0, 1)) * (R - BR - 30)
        p = (CX + r * math.cos(a), CY + r * math.sin(a))
        if all(math.hypot(p[0] - q[0], p[1] - q[1]) > 2 * BR + 6 for q in pos): pos.append(p)
    P = np.array(pos, float); V = np.array([[rng.uniform(-500, 500), rng.uniform(-600, 200)] for _ in range(n)])
    state = np.zeros(n, int)                             # 0 in play, 1 out (falling / piled)
    dt = 1.0 / SIM; t = 0.0; frames = []; events = []; out_order = []
    ang0 = rng.uniform(0, 2 * math.pi)
    rin = R - LINE / 2 - BR; rout = R + LINE / 2 + BR
    out_t = []; gw = GAP
    step = 0; nframe_steps = SIM // FPS; started = False; t_end = None; ANG = [0.0] * n; TGT = [0.0] * n
    while t < max_t:
        gap_ang = ang0 + OMEGA * (max(0.0, (t_end or t) - T_INTRO))
        live = t >= T_INTRO
        gw = gap_for(int((state == 0).sum()), max(0.0, t - max(T_INTRO, out_t[-1] if out_t else 0.0)) if t_end is None else 0.0)
        half_ok = gw / 2 - math.asin(BR / R)
        if live:
            if t_end is not None: V[state == 0] = 0      # the winner stays still; the pile keeps settling
            V[state == 2, 1] += GRAV * dt
            if t_end is None: V[state == 0, 1] += GRAV * dt
            P += V * dt
            for i in range(n):
                dx, dy = P[i, 0] - CX, P[i, 1] - CY; dist = math.hypot(dx, dy) or 1e-6; nx, ny = dx / dist, dy / dist
                a = math.atan2(dy, dx); da = (a - gap_ang + math.pi) % (2 * math.pi) - math.pi
                if state[i] == 0 and t_end is not None: continue
                if state[i] == 0:
                    if dist > rin:
                        if abs(da) < half_ok:              # through the goal
                            if dist > R + BR:
                                out_order.append(i); events.append((t, "out", i, 1.0)); out_t.append(t)
                                # leave through the goal, then go round the OUTSIDE of the circle to its side and drop
                                # (5 Dec: a ball that fell straight down showed inside the circle after it was out)
                                if math.sin(a) > 0.3: state[i] = 2; V[i] = (nx * 200, ny * 200)
                                else: state[i] = 1; ANG[i] = a; TGT[i] = 0.0 if math.cos(a) >= 0 else math.pi; V[i] = 0
                        else:
                            vn = V[i, 0] * nx + V[i, 1] * ny
                            if vn > 0:
                                V[i, 0] -= 2.02 * vn * nx; V[i, 1] -= 2.02 * vn * ny   # a touch lively
                                events.append((t, "hoop", i, min(1.0, vn / 1400)))
                                if SET == "ballondor" and abs(da) < half_ok + math.radians(6) and vn > 250:
                                    events.append((t, "post", i, 1.0 if da > 0 else -1.0))   # clipped the post: so close
                            P[i, 0] = CX + nx * rin; P[i, 1] = CY + ny * rin
                    sp = math.hypot(V[i, 0], V[i, 1])
                    if sp > 1700: V[i] *= 1700 / sp
                    if sp < 450 and sp > 0: V[i] *= 450 / sp  # never dies down
                elif state[i] == 1:                       # travelling round the outside, scripted
                    rr = min(R + 75, dist + 600 * dt); da2 = (TGT[i] - ANG[i] + math.pi) % (2 * math.pi) - math.pi
                    ANG[i] += max(-5 * dt, min(5 * dt, da2))
                    P[i, 0] = CX + rr * math.cos(ANG[i]); P[i, 1] = CY + rr * math.sin(ANG[i])
                    if abs(da2) < 0.01 and rr >= R + 74: state[i] = 2; V[i] = (250 * math.cos(TGT[i]), 0)
                else:
                    if P[i, 1] < 640 + BR:                  # out balls fall behind the ring, never up into the title
                        P[i, 1] = 640 + BR; V[i, 1] = abs(V[i, 1]) * 0.3
                    if P[i, 1] > FLOOR - BRP:
                        P[i, 1] = FLOOR - BRP
                        if V[i, 1] > 0: V[i, 1] *= -0.25
                        V[i, 0] *= 0.985
                    if P[i, 0] < BRP: P[i, 0] = BRP; V[i, 0] = abs(V[i, 0]) * 0.4
                    if P[i, 0] > W - BRP: P[i, 0] = W - BRP; V[i, 0] = -abs(V[i, 0]) * 0.4
            for i in range(n):                              # ball on ball, only within the same group
                for j in range(i + 1, n):
                    if state[i] != state[j] or state[i] == 1: continue
                    dx, dy = P[j, 0] - P[i, 0], P[j, 1] - P[i, 1]; dd = math.hypot(dx, dy)
                    rb = BRP if state[i] == 2 else BR
                    if 0 < dd < 2 * rb:
                        nx, ny = dx / dd, dy / dd; ov = 2 * rb - dd
                        P[i, 0] -= nx * ov / 2; P[i, 1] -= ny * ov / 2; P[j, 0] += nx * ov / 2; P[j, 1] += ny * ov / 2
                        rv = (V[j, 0] - V[i, 0]) * nx + (V[j, 1] - V[i, 1]) * ny
                        if rv < 0:
                            e = 1.0 if state[i] == 0 else 0.2
                            k = -(1 + e) * rv / 2
                            V[i, 0] -= k * nx; V[i, 1] -= k * ny; V[j, 0] += k * nx; V[j, 1] += k * ny
                            if state[i] == 0 and -rv > 300: events.append((t, "clack", i, min(1.0, -rv / 1600)))
        if step % nframe_steps == 0:
            frames.append((t, P.copy(), state.copy(), gap_ang, gw))
        if t_end is None and (state == 0).sum() == 1 and t > T_INTRO:
            t_end = t; max_t = t + 8.0
        t += dt; step += 1
    winner = int(np.where(state == 0)[0][0]) if (state == 0).sum() == 1 else None
    # the pile keeps settling for the end cards
    return frames, events, out_order, winner, t_end

# ------------------------------------------------------------------ drawing
BG = V23.BG
H1 = V23.italic("THE LAST TO STAY", ANT(96), CREAM); H2 = V23.italic(TITLE2, ANT(80), GOLD)
BALLS = [ball_img(i) for i in range(len(CLUBS))]
def _fade(b): b = b.copy(); b.putalpha(b.getchannel("A").point(lambda v: int(v * 0.55))); return b
FADED = [_fade(b) for b in BALLS]

GLASS = SET == "ballondor"     # Harry 5 Dec: "blur out the pitch around it ... more like proper glass"
def _glass_layers():
    base = BG.convert("RGBA")
    out = base.filter(ImageFilter.GaussianBlur(9)); out = Image.blend(out, Image.new("RGBA", out.size, (8, 22, 12, 255)), 0.30)
    inner = Image.blend(base, Image.new("RGBA", base.size, (235, 250, 240, 255)), 0.06)
    m = Image.new("L", base.size, 0); ImageDraw.Draw(m).ellipse([CX - R, CY - R, CX + R, CY + R], fill=255)
    out.paste(inner, (0, 0), m)
    sh = Image.new("RGBA", base.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse([CX - R - 26, CY - R - 14, CX + R + 26, CY + R + 38], outline=(0, 0, 0, 120), width=30)
    out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    rim = Image.new("RGBA", base.size, (0, 0, 0, 0)); rd = ImageDraw.Draw(rim); RW = 24
    rd.ellipse([CX - R - RW / 2, CY - R - RW / 2, CX + R + RW / 2, CY + R + RW / 2], outline=(220, 245, 255, 70), width=RW)
    rd.ellipse([CX - R - RW / 2, CY - R - RW / 2, CX + R + RW / 2, CY + R + RW / 2], outline=(255, 255, 255, 235), width=4)
    rd.ellipse([CX - R + RW / 2 - 3, CY - R + RW / 2 - 3, CX + R - RW / 2 + 3, CY + R - RW / 2 + 3], outline=(255, 255, 255, 150), width=3)
    rr = R - 4; rd.arc([CX - rr, CY - rr, CX + rr, CY + rr], 198, 258, fill=(255, 255, 255, 200), width=9)     # the shine
    rd.arc([CX - rr, CY - rr, CX + rr, CY + rr], 268, 280, fill=(255, 255, 255, 150), width=7)
    rr = R - 34; rd.arc([CX - rr, CY - rr, CX + rr, CY + rr], 205, 240, fill=(255, 255, 255, 60), width=14)
    return out.convert("RGB"), rim
if GLASS: BG, GLASS_RIM = _glass_layers()

def draw_glass(im, gap_ang):
    gm = Image.new("L", (W, H), 255); g0 = math.degrees(gap_ang - CURGAP / 2); g1 = math.degrees(gap_ang + CURGAP / 2)
    ImageDraw.Draw(gm).pieslice([CX - R - 60, CY - R - 60, CX + R + 60, CY + R + 60], g0, g1, fill=0)
    a = GLASS_RIM.getchannel("A"); r = GLASS_RIM.copy(); r.putalpha(Image.fromarray(np.minimum(np.array(a), np.array(gm))))
    im.alpha_composite(r)

def draw_ring(im, gap_ang, flash=0.0):
    d = ImageDraw.Draw(im)
    a0 = math.degrees(gap_ang + CURGAP / 2); a1 = math.degrees(gap_ang - CURGAP / 2) + 360
    if GLASS: draw_glass(im, gap_ang)
    else: d.arc([CX - R - LINE / 2, CY - R - LINE / 2, CX + R + LINE / 2, CY + R + LINE / 2], a0, a1, fill=(250, 250, 245), width=LINE)
    d.ellipse([CX - 9, CY - 9, CX + 9, CY + 9], fill=(250, 250, 245))          # the centre spot
    # the goal: two posts at the gap edges and a net box behind it
    ends = [gap_ang - CURGAP / 2, gap_ang + CURGAP / 2]; depth = 56 if SET == "ballondor" else 70
    pts_in = [(CX + R * math.cos(a), CY + R * math.sin(a)) for a in ends]
    pts_out = [(CX + (R + depth) * math.cos(a), CY + (R + depth) * math.sin(a)) for a in ends]
    net = Image.new("RGBA", (W, H), (0, 0, 0, 0)); nd = ImageDraw.Draw(net)
    poly = [pts_in[0], pts_out[0]] + [(CX + (R + depth) * math.cos(a), CY + (R + depth) * math.sin(a)) for a in np.linspace(ends[0], ends[1], 12)] + [pts_out[1], pts_in[1]]
    nd.polygon(poly, fill=(255, 255, 255, int(40 + 150 * flash)))
    for k in range(1, 8):                                                   # mesh
        rr = R + depth * k / 8; nd.arc([CX - rr, CY - rr, CX + rr, CY + rr], math.degrees(ends[0]), math.degrees(ends[1]), fill=(255, 255, 255, 120), width=2)
    for a in np.linspace(ends[0], ends[1], 10):
        nd.line([(CX + R * math.cos(a), CY + R * math.sin(a)), (CX + (R + depth) * math.cos(a), CY + (R + depth) * math.sin(a))], fill=(255, 255, 255, 120), width=2)
    im.alpha_composite(net) if im.mode == "RGBA" else im.paste(net, (0, 0), net)
    for pi, po in zip(pts_in, pts_out):
        d.line([pi, po], fill=(255, 255, 255), width=9)
    d.line([pts_out[0]] + [(CX + (R + depth) * math.cos(a), CY + (R + depth) * math.sin(a)) for a in np.linspace(ends[0], ends[1], 12)] + [pts_out[1]], fill=(255, 255, 255), width=7)

def header(im, left, out_name, out_age):
    d = ImageDraw.Draw(im); pop = 1
    V23.paste_c(im, H1, W / 2, 150); V23.paste_c(im, H2, W / 2, 262)
    s = "COMMENT YOUR PICK BEFORE THE END"; f = ANT(34); w = d.textlength(s, font=f); d.text(((W - w) / 2, 378), s, font=f, fill=(205, 220, 205))
    num = str(left); fn = ANT(int(110 * pop)); fl = ANT(50); wn = d.textlength(num, font=fn); wl = d.textlength(f" {NOUN[0]} LEFT", font=fl)
    x = (W - wn - wl) / 2
    if GLASS and out_age < 0.45:                              # the counter rolls: old number up and out, new one up from below
        u = expo(out_age / 0.45); top, bot = fn.getbbox("0123456789")[1] - 6, fn.getbbox("0123456789")[3] + 6; hh = bot - top
        box = Image.new("RGBA", (int(wn) + 120, hh), (0, 0, 0, 0)); bd = ImageDraw.Draw(box)
        bd.text((10, -top - hh * u), str(left + 1), font=fn, fill=GOLD, stroke_width=4, stroke_fill=DARK)
        bd.text((10, -top + hh * (1 - u)), num, font=fn, fill=GOLD, stroke_width=4, stroke_fill=DARK)
        im.alpha_composite(box, (int(x - 10), 420 + top))
    else: d.text((x, 420), num, font=fn, fill=GOLD, stroke_width=4, stroke_fill=DARK)
    d.text((x + wn, 470), f" {NOUN[0]} LEFT" if left != 1 else f" {NOUN[1]} LEFT", font=fl, fill=CREAM, stroke_width=3, stroke_fill=DARK)


OUT_SHOW = 2.0 if SET == "ballondor" else 1.6
# ---- graphic-designer kit (Harry 5 Dec: "no obvious AI-isms ... graphic designer / cinematic vibe")
INTER = lambda w, s: ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", s)
def expo(u): u = max(0.0, min(1.0, u)); return 1.0 if u >= 1 else 1 - 2 ** (-10 * u)
def inout(u): u = max(0.0, min(1.0, u)); return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2
def tracked(text, font, fill, track):
    """text with letter-spacing, on its own layer"""
    tmp = ImageDraw.Draw(Image.new("RGBA", (1, 1))); ws = [tmp.textlength(c, font=font) for c in text]
    w = int(sum(ws) + track * (len(text) - 1)) + 4; h = int(font.size * 1.4)
    L = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(L); x = 2
    for c, cw in zip(text, ws): d.text((x, 0), c, font=font, fill=fill); x += cw + track
    return L.crop(L.getbbox() or (0, 0, w, h))
def wipe(L, u, from_left=True):
    """mask reveal: show the first u of the layer's width"""
    w = int(L.width * max(0.0, min(1.0, u)))
    if w <= 0: return None
    return L.crop((0, 0, w, L.height)) if from_left else L.crop((L.width - w, 0, L.width, L.height))
def rise_mask(im, L, x, y, u, dist=None):
    """text rises out from behind its own baseline (a clip at the layer's bottom edge)"""
    dist = dist or L.height; off = int(dist * (1 - expo(u)))
    vis = L.crop((0, 0, L.width, max(0, L.height - off)))
    if vis.height > 0: im.alpha_composite(vis, (int(x), int(y + off)))
_GRAIN = None
def grade(im, T):
    """film grain + vignette, the last pass on every frame"""
    global _GRAIN
    if _GRAIN is None:
        rng = np.random.default_rng(5); _GRAIN = []
        for _ in range(4):
            n = rng.normal(0, 1, (H // 2, W // 2)); g = Image.fromarray(np.clip(128 + n * 40, 0, 255).astype("uint8")).resize((W, H), Image.BILINEAR)
            lay = Image.merge("RGBA", (g, g, g, Image.new("L", (W, H), 16))); _GRAIN.append(lay)
        yy, xx = np.mgrid[0:H, 0:W]; r = np.hypot((xx - W / 2) / (W * 0.62), (yy - H / 2) / (H * 0.62))
        v = np.clip((r - 0.55) / 0.6, 0, 1) ** 1.6 * 130
        _GRAIN.append(Image.merge("RGBA", (Image.new("L", (W, H), 0),) * 3 + (Image.fromarray(v.astype("uint8")),)))
    im.alpha_composite(_GRAIN[4]); im.alpha_composite(_GRAIN[int(T * FPS) % 4])

def out_pill(im, out_name, out_age, out_i=None):
    # its own dark pill in the clear band between the ring (net bottom 1480) and the pile, drawn over everything,
    # so the ring, the goal or a ball can never cover it (Harry, 5 Dec 2026: "the red text is a bit blocked")
    if not out_name or out_age >= OUT_SHOW: return
    if GLASS:      # a broadcast lower third: wipes in from the left, holds still, wipes out (Harry: "name clearer", "no AI-isms")
        tag = tracked("OUT", INTER("Bold", 30), (255, 255, 255, 255), 7); nm = tracked(out_name.upper(), ANT(70), CREAM + (255,), 2)
        hb = head_img(real_img(out_i), 0.6); hb = hb.crop(hb.getbbox())
        bh = 112; tw = tag.width + 44; pw = tw + 22 + hb.width + 20 + nm.width + 40
        L = Image.new("RGBA", (pw, bh + 6), (0, 0, 0, 0)); ld = ImageDraw.Draw(L)
        ld.rectangle([0, 0, pw, bh], fill=(14, 22, 18, 240)); ld.rectangle([0, 0, tw, bh], fill=(200, 30, 38, 255))
        ld.rectangle([0, bh, pw, bh + 5], fill=(200, 30, 38, 255))
        L.alpha_composite(tag, (22, (bh - tag.height) // 2)); L.alpha_composite(hb, (tw + 22, bh - hb.height))
        L.alpha_composite(nm, (tw + 22 + hb.width + 20, (bh - nm.height) // 2 + 2))
        u = expo(out_age / 0.35) if out_age < OUT_SHOW - 0.3 else 1 - inout((out_age - (OUT_SHOW - 0.3)) / 0.3)
        V = wipe(L, u)
        if V is not None: im.alpha_composite(V, (int(W / 2 - pw / 2), int(PILL_Y)))
        return
    d = ImageDraw.Draw(im); s = "OUT: " + out_name.upper(); f = ANT(46); w = d.textlength(s, font=f)
    a = min(1.0, out_age / 0.12, (1.6 - out_age) / 0.2); A = int(255 * a)
    d.rounded_rectangle([(W - w) / 2 - 30, PILL_Y, (W + w) / 2 + 30, PILL_Y + 70], radius=35, fill=DARK + (int(240 * a),), outline=CREAM + (A,), width=4)
    d.text(((W - w) / 2, PILL_Y + 9), s, font=f, fill=(255, 110, 100, A))

def frame(k, F, out_times, winner, t_end):
    row = F[min(k, len(F) - 1)]; t, P, st, gap_ang, gw_k = row
    if k >= len(F): t = F[-1][0] + (k - len(F) + 1) / FPS
    T = k / FPS
    im = BG.copy().convert("RGBA")
    left = int((st == 0).sum())
    last_out = [(tt, i) for tt, i in out_times if tt <= t]
    header(im, left, CLUBS[last_out[-1][1]][0] if last_out else None, (t - last_out[-1][0]) if last_out else 99)
    age = (t - last_out[-1][0]) if last_out else 99
    global CURGAP; CURGAP = gw_k
    draw_ring(im, gap_ang, flash=(max(0.0, 1 - age / 0.3) if GLASS else 0.0))
    if GLASS:                                                    # the post lights up when a head clips it
        for tp, side in POSTS:
            if 0 <= t - tp < 0.25:
                pa = gap_ang + side * CURGAP / 2; px, py = CX + R * math.cos(pa), CY + R * math.sin(pa); v = 1 - (t - tp) / 0.25
                gl = Image.new("RGBA", (120, 120), (0, 0, 0, 0)); ImageDraw.Draw(gl).ellipse([30, 30, 90, 90], fill=(255, 255, 255, int(200 * v)))
                gl = gl.filter(ImageFilter.GaussianBlur(12)); im.alpha_composite(gl, (int(px - 60), int(py - 60)))
    for i in sorted(range(len(CLUBS)), key=lambda j: (st[j] == 2, P[j, 1])):   # in play first, then the pile top to bottom (lower faces on top)
        if winner is not None and i == winner and T >= T_WIN: continue
        b = BALLS[i]
        ot = OUT_AT.get(i)
        if GLASS and ot is not None and t >= ot and BRP < BR:      # shrinks to its pile size as it leaves
            q = round(1 - (1 - 0.88 * BRP / BR) * expo((t - ot) / 0.5), 2)
            b = SMALL.setdefault((i, q), head_img(real_img(i), q))
        if GLASS and st[i] == 0 and k > 0 and (winner is None or T < T_WIN):
            vx = (P[i, 0] - F[min(k, len(F) - 1) - 1][1][i, 0]) * FPS
            ang = max(-8.0, min(8.0, -vx * 0.008))
            if abs(ang) > 1: b = b.rotate(ang, resample=Image.BICUBIC, expand=True)
        im.alpha_composite(b, (int(P[i, 0] - b.width / 2), int(P[i, 1] - b.height / 2)))
    if winner is None or T < T_WIN:
        out_pill(im, CLUBS[last_out[-1][1]][0] if last_out else None, age, last_out[-1][1] if last_out else None)
    if GLASS and winner is not None and T >= T_WIN:
        im = winner_show(im, T, P, winner)
    elif winner is not None and T >= T_WIN:
        u = V23.ease((T - T_WIN) / 0.6); x0, y0 = P[winner]
        x = x0 + (CX - x0) * u; y = y0 + (CY - y0) * u; sc = 1 + (0.9 if SET == "ballondor" else 1.6) * u
        b = ball_img(winner, sc); im.alpha_composite(b, (int(x - b.width / 2), int(y - b.height / 2)))
        if T >= T_WIN + 0.5:
            v = V23.ease((T - T_WIN - 0.5) / 0.4); d = ImageDraw.Draw(im)
            name = CLUBS[winner][0].upper(); f1 = ANT(84); f2 = ANT(44)
            for txt, f, col, y in ((name, f1, GOLD, 1166), (WINS, f2, CREAM, 1272)):
                w = d.textlength(txt, font=f); d.text(((W - w) / 2, y + (1 - v) * 30), txt, font=f, fill=col + (int(255 * v),), stroke_width=4, stroke_fill=DARK)
            s = "DID YOU GUESS IT?"; f = ANT(60); w = d.textlength(s, font=f)
            d.rounded_rectangle([(W - w) / 2 - 36, 1500, (W + w) / 2 + 36, 1590], radius=44, fill=GOLD + (int(255 * v),))
            d.text(((W - w) / 2, 1508), s, font=f, fill=DARK + (int(255 * v),))
    if GLASS:
        im = camera(im, T, age, winner)
        if winner is not None and T >= T_WIN:                    # letterbox bars slide in
            bh = int(250 * expo((T - T_WIN) / 0.5)); d = ImageDraw.Draw(im)
            d.rectangle([0, 0, W, bh], fill=(5, 8, 6, 255)); d.rectangle([0, H - bh, W, H], fill=(5, 8, 6, 255))
        if T >= T_POP: end_card(im, T - T_POP)
        grade(im, T)
    elif T >= T_POP:
        u = min(1.0, (T - T_POP) / 0.27); s = 0.55 + 0.6 * u / 0.75 if u < 0.75 else 1.0 + 0.1 * (1 - (u - 0.75) / 0.25)
        pop = V23.discord_card(); pc = pop.resize((max(1, int(pop.width * s)), max(1, int(pop.height * s))), Image.LANCZOS)
        im.alpha_composite(pc, (int(W / 2 - pc.width / 2), int(1010 - pc.height / 2)))
    return im.convert("RGB")

OUT_AT, OUT_POS, SMALL, POSTS = {}, {}, {}, []
START = 1.45 if SET == "ballondor" else 0.0      # Harry 5 Dec: "start quicker" - the still first 1.45 s is cut (physics unchanged)

def camera(im, T, age, winner):
    # a slow push-in over the game, a punch on every exit, a stronger push on the winner (Harry: "have some motion")
    z = 1 + 0.04 * min(1.0, max(0.0, (T - START) / max(1.0, T_WIN - START)))
    if winner is None or T < T_WIN: z += 0.012 * max(0.0, 1 - age / 0.3)
    else: z += 0.025 * V23.ease(min(1.0, (T - T_WIN) / 1.2))
    if z <= 1.001: return im
    cw, ch = W / z, H / z; cx = W / 2; cy = H / 2
    x0 = max(0, min(W - cw, cx - cw / 2)); y0 = max(0, min(H - ch, cy - ch / 2))
    return im.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W, H), Image.BICUBIC)

BLURPLE, YEL, NAVY = (88, 101, 242), (255, 226, 0), (24, 27, 74)
def end_card(im, a):
    """the Discord ending as a motion-graphics build (Harry 5 Dec: "the last 4 seconds is too slow ... more of a motion graphics")"""
    d = ImageDraw.Draw(im)
    lead = H * expo(a / 0.42); y_y = H - lead; y_b = H - H * expo((a - 0.06) / 0.42)   # a yellow edge leads the panel up
    d.rectangle([0, y_y, W, H], fill=YEL + (255,)); d.rectangle([0, max(0, y_b), W, H], fill=BLURPLE + (255,))
    if a < 0.3: return
    lab = tracked("KNOWITBALL DISCORD", INTER("Bold", 32), YEL + (255,), 11)
    V = wipe(lab, expo((a - 0.3) / 0.3))
    if V: im.alpha_composite(V, (int(W / 2 - lab.width / 2), 390))
    y = 455   # all inside the Reels safe area (top 14%, bottom 35% clear)
    # Harry 5 Dec: "discuss all things football, if you know ball"
    for k2, (line, sz, col) in enumerate((("DISCUSS ALL", 132, (255, 255, 255)), ("THINGS", 132, (255, 255, 255)),
                                          ("FOOTBALL", 132, (255, 255, 255)), ("IF YOU KNOW BALL.", 86, YEL))):
        L = tracked(line, ANT(sz), col + (255,), 4 if sz > 100 else 3)
        t0 = 0.38 + 0.09 * k2 + (0.1 if k2 == 3 else 0)
        if a >= t0: rise_mask(im, L, W / 2 - L.width / 2, y, (a - t0) / 0.35)
        y += L.height + (18 if k2 < 2 else 26)
    y += 26
    btn = tracked("+ JOIN THE CLOSED BETA", INTER("ExtraBold", 46), NAVY + (255,), 5); bw, bhh = btn.width + 90, btn.height + 54
    if a >= 0.75:                                                           # the yellow bar draws across, then its words wipe on
        u = inout((a - 0.75) / 0.3); d.rectangle([W / 2 - bw / 2, y, W / 2 - bw / 2 + bw * u, y + bhh], fill=YEL + (255,))
        if a >= 0.9:
            V = wipe(btn, expo((a - 0.9) / 0.3))
            if V: im.alpha_composite(V, (int(W / 2 - btn.width / 2), int(y + (bhh - btn.height) / 2)))
    y += bhh + 44
    if a >= 1.05:
        u = expo((a - 1.05) / 0.35); lb = tracked("LINK IN BIO", INTER("Bold", 48), (255, 255, 255, 255), 12)
        lb2 = lb.copy(); lb2.putalpha(lb2.getchannel("A").point(lambda v: int(v * u)))
        ax = W / 2 - (lb.width + 60) / 2; im.alpha_composite(lb2, (int(ax), int(y + 14 * (1 - u))))
        x2 = ax + lb.width + 26; ya = y + 4 + 14 * (1 - u)
        d.polygon([(x2, ya + 22), (x2 + 17, ya), (x2 + 34, ya + 22)], fill=YEL + (int(255 * u),)); d.rectangle([x2 + 12, ya + 20, x2 + 22, ya + 42], fill=YEL + (int(255 * u),))

def winner_show(im, T, P, winner):
    """film-title reveal: the world defocuses, a slow dolly onto the winner, type set like a title card"""
    a = T - T_WIN; u0 = expo(a / 0.6)
    blur = im.filter(ImageFilter.GaussianBlur(14 * u0))
    blur = Image.blend(blur, Image.new("RGBA", (W, H), (6, 14, 9, 255)), 0.5 * u0); im = blur
    x0, y0 = P[winner]; m = expo(a / 1.1); x = x0 + (CX - x0) * m; y = y0 + (790 - y0) * m
    sc = 1 + 1.4 * m + 0.04 * max(0.0, a - 1.1)                 # the dolly keeps creeping in, slowly
    b = head_img(real_img(winner), sc); im.alpha_composite(b, (int(x - b.width / 2), int(y - b.height / 2)))
    kick = tracked("THE LAST ONE STANDING", INTER("SemiBold", 28), CREAM + (230,), 9)
    if a >= 0.4:
        V = wipe(kick, expo((a - 0.4) / 0.35))
        if V: im.alpha_composite(V, (int(W / 2 - kick.width / 2), 1068))
    if a >= 0.5:                                                   # gold hairlines draw out from the centre
        d = ImageDraw.Draw(im); hl = 300 * inout((a - 0.5) / 0.4)
        d.rectangle([W / 2 - hl, 1118, W / 2 + hl, 1120], fill=GOLD + (255,))
    nsz = 170
    while True:                                                    # long names shrink to fit (Kvaratskhelia)
        name = tracked(CLUBS[winner][0].upper(), ANT(nsz), GOLD + (255,), 6)
        if name.width <= 900 or nsz <= 80: break
        nsz -= 6
    if a >= 0.6: rise_mask(im, name, W / 2 - name.width / 2, 1140, (a - 0.6) / 0.4)
    sub = tracked(WINS.rstrip("!"), INTER("Bold", 34), CREAM + (255,), 10)
    if a >= 0.85:
        V = wipe(sub, expo((a - 0.85) / 0.35))
        if V: im.alpha_composite(V, (int(W / 2 - sub.width / 2), 1140 + name.height + 34))
    q = tracked("DID YOU GUESS IT?", INTER("SemiBold", 30), GOLD + (255,), 8)
    if a >= 1.15:
        u = expo((a - 1.15) / 0.35); qq = q.copy(); qq.putalpha(qq.getchannel("A").point(lambda v: int(v * u)))
        im.alpha_composite(qq, (int(W / 2 - q.width / 2), int(1140 + name.height + 110 + 16 * (1 - u))))
    return im

# ------------------------------------------------------------------ sound
MUSIC = next((x.split("=", 1)[1] for x in sys.argv if x.startswith("--music=")), "")   # third-party track, kept in .recordings
MUSIC_IN = 4.5        # skip the near-silent first 4.5 s so the beat is there from the first frame
MUSIC_GAIN = float(os.environ.get("MUSIC_GAIN", "0.42"))
REAL_CANNON = REPO + "/.recordings/v26/sfx/cannon_es.mp3"   # Harry 5 Dec: the AI boom "sounds like ai"; a recorded distant cannon (Epidemic Sound via Higgsfield, licensed, kept out of the repo)

def load(name):
    src = REAL_CANNON if (name == "boom" and os.path.exists(REAL_CANNON)) else f"{D}/sfx/{name}.mp3"
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", src, "-ac", "1", "-ar", "44100", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).copy()
    nz = np.where(np.abs(a) > 0.02 * np.abs(a).max())[0]               # trim silence before the sound
    a = a[max(0, nz[0] - 40):] if len(nz) else a
    if src == REAL_CANNON:                                  # keep the shot and 2.6 s of its echo, fade the rest
        a = a[: int(4.6 * 44100)].copy(); f = int(1.8 * 44100); a[-f:] *= np.linspace(1, 0, f) ** 2   # Harry 5 Dec: "a bit longer", the full rolling echo
    return a / (np.abs(a).max() + 1e-9)

def pitch(a, f):
    idx = np.arange(0, len(a) - 1, f); return np.interp(idx, np.arange(len(a)), a).astype(np.float32)

def mix(events, total, t_whistle):
    sr = 44100; out = np.zeros(int(total * sr) + sr, np.float32)
    S = {k: load(k) for k in ("hoop", "clack", "net", "whistle") + (("boom", "post", "crowd", "heartbeat", "roar", "drum", "kickoff") if GLASS else ())}
    PITCH = [0.8 + 0.5 * ((i * 7) % 20) / 19 for i in range(len(CLUBS))]   # each club its own note
    per_frame = {}; used = []; last_boom = [-9.0]
    for t, kind, i, g in sorted(events):
        fr = int(t * FPS); key = (fr, kind)
        cap = {"hoop": 2, "clack": 1, "out": 9, "post": 1}[kind]
        if per_frame.get(key, 0) >= cap: continue
        per_frame[key] = per_frame.get(key, 0) + 1
        if kind == "hoop": a = pitch(S["hoop"], PITCH[i]) * (0.25 + 0.55 * g)
        elif kind == "clack": a = S["clack"] * (0.15 + 0.4 * g)
        elif kind == "post": a = S["post"] * 0.55
        else: a = S["net"] * 0.9
        s = int(t * sr); out[s:s + len(a)] += a[: len(out) - s]; used.append((round(t, 3), kind, CLUBS[i][1]))
        if kind == "out" and GLASS and t - last_boom[0] >= 0.45:   # one cannon per exit; in the opening rush, never two within 0.45 s
            last_boom[0] = t; a = S["boom"] * 0.95; s = int((t + 0.03) * sr); out[s:s + len(a)] += a[: len(out) - s]   # one distant cannon per elimination
    s = int(t_whistle * sr); a = S["whistle"] * 0.8; out[s:s + len(a)] += a[: len(out) - s]; used.append((round(t_whistle, 3), "whistle", ""))
    if GLASS:
        outs = sorted(t for t, kd, _, _ in events if kd == "out"); n0 = len(CLUBS)
        def add(nm, t0, g2):
            a = S[nm] * g2; s = int(t0 * sr)
            if s < len(out): out[s:s + len(a)] += a[: len(out) - s]
        add("kickoff", T_INTRO - 0.02, 0.7)
        bed = np.tile(S["crowd"], int(len(out) / len(S["crowd"])) + 2)[: len(out)]   # crowd bed, swelling as players go
        tt = np.arange(len(out)) / sr; left = n0 - np.searchsorted(np.array(outs), tt)
        gain = 0.07 + 0.16 * (1 - (left - 1) / (n0 - 1)); gain = np.where(tt > t_whistle, 0.05, gain) * np.minimum(1, tt / 0.6)
        for t0 in outs:                                         # the crowd falls quiet under each cannon, then comes back
            w = (tt >= t0) & (tt < t0 + 1.6); gain[w] *= 1 - 0.7 * np.clip(1 - (tt[w] - t0) / 1.6, 0, 1) ** 0.5
        out += bed * gain.astype(np.float32) * (0.45 if MUSIC else 1.0)   # with music on, the crowd steps back so the track carries the bed
        t3 = outs[n0 - 4] if len(outs) >= n0 - 3 else None             # heartbeat once 3 are left
        if t3 is not None:
            hb = t3 + 0.3
            while hb < t_whistle - 0.3: add("heartbeat", hb, 0.75); hb += 0.72
        add("roar", t_whistle + 0.1, 0.7); add("drum", t_whistle + 0.6, 0.9)
        out = out[int(START * sr):]
        if MUSIC and os.path.exists(MUSIC):                    # Harry 5 Dec: GTA IV (Slowed) under everything, never on top
            raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-ss", str(MUSIC_IN), "-i", MUSIC, "-ac", "1", "-ar", "44100", "-f", "f32le", "-"], capture_output=True, check=True).stdout
            m = np.frombuffer(raw, np.float32).copy()[: len(out)]; m = np.pad(m, (0, len(out) - len(m)))
            m /= np.sqrt((m[m != 0] ** 2).mean()) + 1e-9           # by loudness, not by peak
            tv = np.arange(len(out)) / sr; mg = np.full(len(out), MUSIC_GAIN, np.float32)
            mg *= np.minimum(1, tv / 0.4)                       # quick fade in
            for t0 in outs:                                     # the music dips under each cannon, then comes back
                t0 -= START; w = (tv >= t0) & (tv < t0 + 1.4); mg[w] *= 1 - 0.3 * np.clip(1 - (tv[w] - t0) / 1.4, 0, 1)
            tw = t_whistle - START; mg = np.where(tv > tw, mg * 0.8, mg)
            end = tv > (total - START - 1.2); mg[end] *= np.clip((total - START - tv[end]) / 1.2, 0, 1)
            out += m * mg
    out = np.tanh(out * 0.9)
    wav = WK + "/mix.f32"; out[: int((total - START) * sr)].tofile(wav)
    return wav, used

# ------------------------------------------------------------------ main
SEED = 0
def run(seed):
    F, E, order, win, t_end = simulate(seed)
    return F, E, order, win, t_end

if __name__ == "__main__":
    a = sys.argv[1:]
    seed = int(a[a.index("--seed") + 1]) if "--seed" in a else 1
    F, E, order, win, t_end = run(seed)
    if SET == "ballondor" and "--cast" in a:
        # Harry 5 Dec: Yamal wins, Dalot and Mbappé in the top 5. Every head is the same size and weight, so which face
        # sits on which head does not change the physics: keep this run, put the faces on the heads that finish there.
        CAST = {"YAMAL": 1, "MBAPPÉ": 2, "DALOT": 4}
        ball_at = {1: win, 2: order[-1], 3: order[-2], 4: order[-3], 5: order[-4]}
        shows = list(range(len(CLUBS)))                        # ball i shows player shows[i]
        orig = list(CLUBS)
        for code, place in CAST.items():
            p_i = [k for k, c in enumerate(orig) if c[1] == code][0]; b = ball_at[place]; q = shows.index(p_i)
            shows[b], shows[q] = shows[q], shows[b]
        CLUBS[:] = [orig[shows[k]] for k in range(len(CLUBS))]
        _REAL.clear(); _HN.clear(); SMALL.clear()
        BALLS[:] = [ball_img(k) for k in range(len(CLUBS))]; FADED[:] = [_fade(b) for b in BALLS]
        print("cast:", {c[0]: pl for pl, c in ((1, CLUBS[win]), (2, CLUBS[order[-1]]), (3, CLUBS[order[-2]]), (4, CLUBS[order[-3]]), (5, CLUBS[order[-4]]))})
    T_WIN = t_end + 0.4; T_POP = T_WIN + (2.5 if SET == "ballondor" else 3.2); TOTAL = round(T_POP + (2.9 if SET == "ballondor" else 3.3), 2)
    if "--probe" in a:
        print("seed", seed, "elimination ends", round(t_end, 1), "winner", CLUBS[win][0] if win is not None else None, "total", TOTAL); sys.exit()
    out_times = [(t, i) for t, k, i, g in E if k == "out"]
    for t0, i0 in out_times:
        OUT_AT[i0] = t0; OUT_POS[i0] = tuple(F[min(len(F) - 1, int(round(t0 * FPS)))][1][i0])
    POSTS.extend((t0, g0) for t0, k0, i0, g0 in E if k0 == "post")
    if "--still" in a:
        for T in map(float, a[a.index("--still") + 1:]):
            frame(int(T * FPS), F, out_times, win, t_end).save(f"{WK}/still_{T:05.1f}.jpg", quality=90)
        sys.exit()
    K0 = int(round(START * FPS)); n = int(TOTAL * FPS) - K0
    if "--audio-only" in a and len(os.listdir(FR)) >= n: pass   # picture unchanged: keep the frames, redo the sound
    else:
      shutil.rmtree(FR, ignore_errors=True); os.makedirs(FR)
    from multiprocessing import Pool
    def save(k): frame(k + K0, F, out_times, win, t_end).save(f"{FR}/f{k:05d}.jpg", quality=90)
    import multiprocessing as mp
    ctx = mp.get_context("fork")
    if not ("--audio-only" in a and len(os.listdir(FR)) >= n):
      with ctx.Pool(6) as p: p.map(save, range(n), chunksize=20)
    wav, used = mix(E, TOTAL, T_WIN)
    out = OUTDIR + f"/knowitball-{VID}.mp4" if not MUSIC else REPO + f"/.recordings/v26/knowitball-{VID}-music.mp4"   # a copy with the track stays out of the repo
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg",
                    "-f", "f32le", "-ar", "44100", "-ac", "1", "-i", wav, "-af", "loudnorm=I=-16:TP=-1.5",
                    "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-t", str(round(TOTAL - START, 2)), "-movflags", "+faststart", out], check=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", "6", "-i", out, "-frames:v", "1", OUTDIR + "/cover.jpg"], check=True)
    json.dump(dict(seed=seed, winner=CLUBS[win][0], order=[CLUBS[i][0] for i in order], elimination_end=round(t_end, 2), total=TOTAL,
                   effects={k: sum(1 for u in used if u[1] == k) for k in ("hoop", "clack", "out", "whistle")}), open(WK + "/run.json", "w"), indent=1)
    print(out, "seed", seed, "winner", CLUBS[win][0], "total", TOTAL)
