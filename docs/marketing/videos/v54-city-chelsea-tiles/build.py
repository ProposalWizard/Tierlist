# v54 "Every Man City v Chelsea Premier League game", the PIANO TILES version (v2 of v53).
# Harry, 12 Dec 2026: "stick to the idea of the results going up or to the side and going through the win-loss-draw.
# But just match that to the music, like a piano tiles type of vibe ... maybe a more dynamic background with badges
# or players, something a little bit different about it."
#
# Picture: three lanes (CITY WINS | DRAWS | CHELSEA WINS). Every result is a tile that rises from the bottom into its
#   lane's header; the moment it hits, the header flashes and its count goes up. Tiles speed up as the history goes on.
#   Behind: our Premier-League-feel purple, a slowly drifting wall of both badges, Haaland and Palmer faded in at the sides.
# Sound: the tiles ARE the music. Every hit plays one real piano note (VSCO 2 CE upright piano, CC0): high for a
#   City win, middle for a draw, low for a Chelsea win, picked from an Am-F-C-G progression, with a left-hand bass.
#   The two 6-0s play a full chord. So every note you hear is a result landing, exactly on its frame.
# Data: the same checked 58 games as v53 (../v53-every-city-chelsea/data/h2h_pl.csv, verify.csv).
#
#   VSCO_DIR=.recordings/vsco/vsco python3 docs/marketing/videos/v54-city-chelsea-tiles/build.py [--still 5 14 30]
#   (piano: git clone --depth 1 --filter=blob:none --no-checkout https://github.com/sgossner/VSCO-2-CE .recordings/vsco/vsco
#    then in it: git checkout HEAD -- "Keys/Upright Piano")
# Output (never in git): .recordings/v54-city-chelsea-tiles/knowitball-v54-city-chelsea-tiles.mp4
import csv, importlib.util, json, math, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../../..")
WK = REPO + "/.recordings/v54-city-chelsea-tiles"; os.makedirs(WK, exist_ok=True)
sys.path.insert(0, REPO + "/docs/marketing/videos/_shared"); import kit
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
INTER = "/usr/share/fonts/opentype/inter/"
ANT = lambda s: ImageFont.truetype(FA + "Anton.ttf", s)
INT = lambda s, w="ExtraBold": ImageFont.truetype(INTER + "Inter-" + w + ".otf", s)
_pr = importlib.util.spec_from_file_location("pl_round", REPO + "/docs/marketing/photo-posts/pl_round.py"); pr = importlib.util.module_from_spec(_pr); _pr.loader.exec_module(pr)

W, H = 1080, 1920; FPS = 60
CITY = (120, 196, 245); CHE = (28, 78, 196); DRAWC = (118, 124, 146); GOLD = (255, 205, 60)
WHITE = (255, 255, 255); DEEP = (22, 0, 30); PURPLE = (56, 0, 60); MAGENTA = (233, 0, 82); CYAN = (4, 245, 255)
KICKOFF = "TODAY 5:30PM"   # Man City v Chelsea, Sat 12 Dec 2026, 17:30 UK. If posted after the game, change the end banner.

# ------------------------------------------------------------------ data (checked in v53: data/verify.csv, notes.md)
games = list(csv.DictReader(open(REPO + "/docs/marketing/videos/v53-every-city-chelsea/data/h2h_pl.csv")))
for g in games:
    hg, ag = int(g["home_goals"]), int(g["away_goals"]); ch = g["home"] == "Man City"
    g["c"], g["k"] = (hg, ag) if ch else (ag, hg)
    g["res"] = "C" if g["c"] > g["k"] else ("K" if g["k"] > g["c"] else "D")
    g["big"] = (g["c"], g["k"]) in ((6, 0), (0, 6))
assert len(games) == 58
LANE = {"C": 0, "D": 1, "K": 2}; LCOL = [CITY, DRAWC, CHE]

# ------------------------------------------------------------------ timing: tiles hit faster and faster
T0 = 2.2
# Harry, 12 Dec 2026 (v2 notes): "make sure it's centred and cut the last few seconds with the results reveal and
# discord, just have follow for more in there sometimes in the tiles". So: three FOLLOW FOR MORE tiles ride in the
# stream (their own beat, they never count), and the video ends on the three "?" tiles for game 59.
FOLLOW_AFTER = (14, 32, 48)                # a follow tile comes after these games (1-based count)
SEQ = []
for i in range(58):
    SEQ.append(("G", i))
    if i + 1 in FOLLOW_AFTER: SEQ.append(("F", None))
NS = len(SEQ)
SLOT = [T0 + sum(0.50 - 0.15 * (j / (NS - 1)) for j in range(k)) for k in range(NS)]
HIT = [t for (kind, _), t in zip(SEQ, SLOT) if kind == "G"]
FHIT = [t for (kind, _), t in zip(SEQ, SLOT) if kind == "F"]
iv = [(HIT[i + 1] if i + 1 < 58 else HIT[i] + 0.36) - HIT[i] for i in range(58)]   # gap to the next game
def flane(t):   # a follow tile rides in the lane the games either side of it do not use
    prv = max(i for i in range(58) if HIT[i] < t); used = {LANE[games[prv]["res"]], LANE[games[prv + 1]["res"]]}
    return next(l for l in (1, 0, 2) if l not in used) if len(used) < 3 else 1
T_Q = HIT[-1] + 0.62                       # the "?" tiles (game 59) hit all three lanes at once
T_DISC = 1e9; TOTAL = T_Q + 1.9            # no banner, no Discord card: end on the "?" tiles

# ------------------------------------------------------------------ layout (inside the Shorts safe area)
LX0, LX1, GAP = 120, 960, 14;   # centred on the 1080 frame
_ = 0; LW = (LX1 - LX0 - 2 * GAP) / 3
def lane_x(l): return LX0 + l * (LW + GAP)
HEAD_Y0, HEAD_Y1 = 296, 548                # lane headers (the hit zone)
HIT_Y = HEAD_Y1 + 6                        # a tile's top edge touches this when it hits
SPEED = 820                               # px per second
TW, TH = int(LW - 20), 190

def ease_out(x, p=3): x = min(1, max(0, x)); return 1 - (1 - x) ** p
def ease_io(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)

# ------------------------------------------------------------------ background: purple, drifting badges, two players
def glow(im, box, colour, alpha, blur):
    m = Image.new("L", im.size, 0); ImageDraw.Draw(m).ellipse(box, fill=alpha); m = m.filter(ImageFilter.GaussianBlur(blur))
    im.paste(Image.new("RGBA", im.size, colour + (255,)), (0, 0), m)

def base_bg():
    y = np.linspace(0, 1, H)[:, None, None]; col = np.array(PURPLE) * (1 - y) + np.array(DEEP) * y
    im = Image.fromarray(np.broadcast_to(col, (H, W, 3)).astype("uint8")).convert("RGBA")
    glow(im, [-500, -300, 600, 900], MAGENTA, 120, 220); glow(im, [500, -200, 1600, 900], CYAN, 70, 220)
    glow(im, [-400, 700, 500, 1700], CITY, 70, 220); glow(im, [600, 700, 1500, 1700], CHE, 90, 220)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for x0, wd, a, c in ((-500, 140, 26, MAGENTA), (-300, 26, 50, WHITE), (560, 180, 24, CYAN), (820, 24, 44, WHITE)):
        d.polygon([(x0, H), (x0 + wd, H), (x0 + wd + 1300, 0), (x0 + 1300, 0)], fill=c + (a,))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(3)))
    return im

PERIOD = 240
def badge_wall():
    """A tile-able wall of both badges, faint; drifts diagonally (one PERIOD every 4 s)."""
    tile = Image.new("RGBA", (PERIOD * 2, PERIOD * 2), (0, 0, 0, 0))
    for (bx, by), nm in zip(((0, 0), (PERIOD, 0), (0, PERIOD), (PERIOD, PERIOD)), ("Man City", "Chelsea", "Chelsea", "Man City")):
        b = pr.badge(nm, 120); a = b.getchannel("A").point(lambda v: int(v * 0.10)); b.putalpha(a)
        tile.alpha_composite(b, (bx + (PERIOD - b.width) // 2, by + (PERIOD - b.height) // 2))
    big = Image.new("RGBA", (W + PERIOD * 2, H + PERIOD * 2), (0, 0, 0, 0))
    for y in range(0, big.height, PERIOD * 2):
        for x in range(0, big.width, PERIOD * 2): big.alpha_composite(tile, (x, y))
    return big

def players():
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for path, side in ((".recordings/pl-images/cut/haaland_b.png", 0), (".recordings/pl-images/cut/palmer_a.png", 1)):
        p = Image.open(REPO + "/" + path).convert("RGBA"); hh = 1000; p = p.resize((int(p.width * hh / p.height), hh), Image.LANCZOS)
        p = ImageEnhance.Brightness(p).enhance(0.8)
        a = np.array(p.getchannel("A")).astype(float); fade = np.clip((hh - np.arange(hh)) / (hh * 0.45), 0, 1)[:, None]
        p.putalpha(Image.fromarray((a * fade * 0.42).astype("uint8")))
        x = -int(p.width * 0.38) if side == 0 else W - int(p.width * 0.62)
        lay.alpha_composite(p, (x, 760))
    return lay

BASE = base_bg(); WALL = badge_wall(); PLAYERS = players()

def background(T):
    im = BASE.copy()
    o = int((T / 4.0) * PERIOD * 2) % (PERIOD * 2)
    im.alpha_composite(WALL.crop((o, PERIOD * 2 - o, o + W, PERIOD * 2 - o + H)))
    im.alpha_composite(PLAYERS)
    return im

# ------------------------------------------------------------------ tiles
MONTHS = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()
def key_tile(col, lit):
    """A solid piano-key tile (Harry, 12 Dec 2026: "City ones more light blue, not this classic glass/blurred look"):
    solid colour, a lighter top band, a darker bottom lip like a key, a hard drop shadow. Lit = flashes white."""
    t = Image.new("RGBA", (TW + 40, TH + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
    dark = tuple(int(c * 0.62) for c in col); light = tuple(int(c + (255 - c) * 0.28) for c in col)
    face = WHITE if lit else col
    d.rounded_rectangle([20, 30, TW + 20, TH + 26], radius=20, fill=(0, 0, 0, 150))                 # hard shadow
    d.rounded_rectangle([20, 20, TW + 20, TH + 20], radius=20, fill=(WHITE if lit else dark) + (255,))  # the lip
    d.rounded_rectangle([20, 20, TW + 20, TH + 8], radius=20, fill=face + (255,))                     # the face
    if not lit: d.rounded_rectangle([34, 25, TW + 6, 25 + 10], radius=5, fill=light + (150,))        # thin top shine
    return t

def tile_img(g, lit):
    col = GOLD if g["big"] else LCOL[LANE[g["res"]]]
    t = key_tile(col, lit); d = ImageDraw.Draw(t)
    ink = col if lit else WHITE; stroke = WHITE if lit else tuple(int(c * 0.45) for c in col)
    if g["res"] == "C" and not lit and not g["big"]: ink, stroke = (10, 30, 70), WHITE        # navy on the light blue
    d.text((20 + TW / 2, 20 + 84), f"{g['c']}–{g['k']}", font=ANT(98), fill=ink, anchor="mm", stroke_width=3, stroke_fill=stroke)
    y, m = g["date"][:4], MONTHS[int(g["date"][5:7]) - 1]
    d.text((20 + TW / 2, 20 + 148), f"{m} {y}", font=INT(30), fill=ink, anchor="mm")
    if g["big"]: d.text((20 + TW / 2, 20 + 14), "BIGGEST WIN", font=INT(20), fill=(60, 30, 0), anchor="mt")
    return t
TILES = [(tile_img(g, False), tile_img(g, True)) for g in games]
def q_tile(lit):
    col = GOLD; t = Image.new("RGBA", (TW + 40, TH + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
    d.rounded_rectangle([24, 28, TW + 16, TH + 20], radius=22, fill=(0, 0, 0, 120))
    d.rounded_rectangle([20, 20, TW + 20, TH + 20], radius=22, fill=col + (255,) if lit else (14, 6, 22, 240), outline=col + (255,), width=5)
    ink = DEEP if lit else WHITE
    d.text((20 + TW / 2, 20 + 32), "GAME 59", font=INT(22), fill=DEEP if lit else GOLD, anchor="mm")
    d.text((20 + TW / 2, 20 + 100), "?–?", font=ANT(96), fill=ink, anchor="mm")
    d.text((20 + TW / 2, 20 + 162), "TODAY", font=INT(30), fill=ink, anchor="mm")
    return t
Q_DARK, Q_LIT = q_tile(False), q_tile(True)
def follow_tile():
    t = Image.new("RGBA", (TW + 40, TH + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
    d.rounded_rectangle([24, 28, TW + 16, TH + 20], radius=22, fill=(0, 0, 0, 120))
    d.rounded_rectangle([20, 20, TW + 20, TH + 20], radius=22, fill=MAGENTA + (255,), outline=WHITE + (255,), width=5)
    d.text((20 + TW / 2, 20 + 74), "+ FOLLOW", font=ANT(62), fill=WHITE, anchor="mm")
    d.text((20 + TW / 2, 20 + 142), "FOR MORE", font=INT(30), fill=WHITE, anchor="mm")
    return t
_F = follow_tile(); FOLLOW = (_F, _F)

def tile_y(t_hit, T):
    """Top edge of a tile: rises from below and meets HIT_Y at t_hit (constant speed, a little ease at the very end)."""
    return HIT_Y + (t_hit - T) * SPEED

def draw_tile(im, pair, lane, t_hit, T):
    dark, lit = pair; u = T - t_hit
    if u < -1.4 or u > 0.22: return
    x = lane_x(lane) + (LW - TW) / 2 - 20
    if u < 0:
        y = tile_y(t_hit, T)
        if y > 1640: return
        im.alpha_composite(dark, (int(x), int(y - 20)))
    else:   # the hit: it lights up, squashes and sinks into the header
        s = 1 - 0.25 * ease_out(u / 0.22); a = 1 - ease_io(u / 0.22)
        c = lit.resize((int(lit.width * (1 + 0.06 * (1 - s))), int(lit.height * s)), Image.BICUBIC)
        c.putalpha(c.getchannel("A").point(lambda v: int(v * a)))
        im.alpha_composite(c, (int(x + lit.width / 2 - c.width / 2), int(HIT_Y - 20)))

# ------------------------------------------------------------------ header: title, lane heads, counters
TITLE = Image.new("RGBA", (W, 300), (0, 0, 0, 0))
def _title():
    import importlib.util as iu
    sp = iu.spec_from_file_location("pp", REPO + "/docs/marketing/photo-posts/build.py"); pp = iu.module_from_spec(sp); sp.loader.exec_module(pp)
    l1 = pp.fit_italic("EVERY MAN CITY v CHELSEA", 92, WHITE, W - 120, shadow=DEEP, sw=4)
    TITLE.alpha_composite(l1, (int(W / 2 - l1.width / 2), 78))
    d = ImageDraw.Draw(TITLE); f = INT(28); t = "PREMIER LEAGUE GAME  ·  SCORES CITY–CHELSEA"; tw = d.textlength(t, font=f)
    d.rounded_rectangle([W / 2 - tw / 2 - 24, 212, W / 2 + tw / 2 + 24, 258], radius=23, fill=MAGENTA)
    d.text((W / 2, 235), t, font=f, fill=WHITE, anchor="mm")
_title()
HEAD_BADGE = [pr.badge("Man City", 74), None, pr.badge("Chelsea", 74)]
LABEL = ["CITY WINS", "DRAWS", "CHELSEA WINS"]

def counts(T):
    n = [0, 0, 0]
    for g, h in zip(games, HIT):
        if T >= h: n[LANE[g["res"]]] += 1
    return n

def header(im, T):
    im.alpha_composite(TITLE, (0, 0))
    n = counts(T); d = ImageDraw.Draw(im)
    for l in range(3):
        x0 = lane_x(l); x1 = x0 + LW; col = LCOL[l]
        last = max([h for g, h in zip(games, HIT) if LANE[g["res"]] == l and h <= T] + [-9])
        if T >= T_Q: last = max(last, T_Q)
        fl = math.exp(-(T - last) / 0.16) if T >= last else 0
        lay = Image.new("RGBA", (int(LW), HEAD_Y1 - HEAD_Y0), (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
        base = col; lip = tuple(int(c * 0.62) for c in col)
        mixc = tuple(int(b + (255 - b) * 0.55 * fl) for b in base)          # flashes towards white on a hit
        dl.rounded_rectangle([0, 0, lay.width - 1, lay.height - 1], radius=26, fill=lip + (255,))
        dl.rounded_rectangle([0, 0, lay.width - 1, lay.height - 12], radius=26, fill=mixc + (255,))
        im.alpha_composite(lay, (int(x0), HEAD_Y0))
        if fl > 0.02:   # glow above the lane when it is hit
            gl = Image.new("RGBA", (int(LW) + 120, 340), (0, 0, 0, 0))
            ImageDraw.Draw(gl).rounded_rectangle([60, 60, gl.width - 60, 280], radius=40, fill=col + (int(170 * fl),))
            im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(26)), (int(x0 - 60), HEAD_Y0 - 60))
        cx = x0 + LW / 2; d = ImageDraw.Draw(im)
        if HEAD_BADGE[l] is not None:
            d.ellipse([cx - 46, HEAD_Y0 + 14, cx + 46, HEAD_Y0 + 106], fill=WHITE)
            b = HEAD_BADGE[l]; im.alpha_composite(b, (int(cx - b.width / 2), int(HEAD_Y0 + 60 - b.height / 2)))
        else:
            d.ellipse([cx - 46, HEAD_Y0 + 14, cx + 46, HEAD_Y0 + 106], outline=WHITE, width=5)
            d.text((cx, HEAD_Y0 + 58), "=", font=ANT(66), fill=WHITE, anchor="mm")
        s = 1 + 0.28 * fl; f = ANT(int(92 * s))
        d.text((cx, HEAD_Y0 + 166), str(n[l]), font=f, fill=WHITE, anchor="mm", stroke_width=3, stroke_fill=DEEP)
        d.text((cx, HEAD_Y0 + 226), LABEL[l], font=INT(23), fill=WHITE, anchor="mm")
    # progress under the lanes: game number and year
    pass   # (each tile carries its own date; a progress line here collided with the rising tiles)

# ------------------------------------------------------------------ ending: the "?" tiles, then the banner and Discord
def banner():
    n = counts(99); w0, h0 = 900, 470
    lay = Image.new("RGBA", (w0, h0), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.rounded_rectangle([0, 8, w0 - 1, h0 - 1], radius=40, fill=(0, 0, 0, 120))
    d.rounded_rectangle([0, 0, w0 - 1, h0 - 9], radius=40, fill=(26, 0, 34, 250), outline=GOLD + (255,), width=5)
    d.text((w0 / 2, 66), "CHELSEA LEAD THE PL RECORD", font=INT(36), fill=(225, 210, 235), anchor="mm")
    d.text((w0 / 2, 160), f"{n[2]} WINS TO {n[0]}", font=ANT(120), fill=WHITE, anchor="mm", stroke_width=4, stroke_fill=DEEP)
    d.text((w0 / 2, 262), "BUT NO CHELSEA WIN IN THE LAST 10", font=INT(34), fill=CYAN, anchor="mm")
    t = f"GAME 59: {KICKOFF}"; f = ANT(58); tw = d.textlength(t, font=f)
    d.rounded_rectangle([(w0 - tw) / 2 - 36, 326, (w0 + tw) / 2 + 36, 418], radius=46, fill=GOLD)
    d.text((w0 / 2, 370), t, font=f, fill=DEEP, anchor="mm"); return lay
BANNER = banner(); DISCORD = kit.discord_card(FA + "LuckiestGuy.ttf")

def ending(im, T):
    # the three "?" tiles rise together and hit at T_Q
    for l in range(3):
        u = T - T_Q; x = lane_x(l) + (LW - TW) / 2 - 20
        if u < 0:
            y = tile_y(T_Q, T)
            if y < 1640: im.alpha_composite(Q_DARK, (int(x), int(y - 20)))
        else:
            p = 1 + 0.05 * math.sin(2 * math.pi * u / 0.9)
            c = Q_LIT.resize((int(Q_LIT.width * p), int(Q_LIT.height * p)), Image.BICUBIC)
            im.alpha_composite(c, (int(x + Q_LIT.width / 2 - c.width / 2), int(HIT_Y + 4 - 20)))
    u = T - (T_Q + 0.35)
    if False:   # the banner was cut (Harry, 12 Dec 2026)
        s = 0.6 + 0.4 * ease_out(u / 0.32) + 0.05 * math.sin(math.pi * min(1, u / 0.32))
        if u > 0.32: s = 1 + 0.04 * math.exp(-(u - 0.32) / 0.08) * math.cos(2 * math.pi * (u - 0.32) / 0.25)
        b = BANNER.resize((int(BANNER.width * s), int(BANNER.height * s)), Image.BICUBIC)
        if u < 0.2: b.putalpha(b.getchannel("A").point(lambda v: int(v * u / 0.2)))
        im.alpha_composite(b, (int(W / 2 - b.width / 2), int(1000 - b.height / 2)))
    if T >= T_DISC:
        u = T - T_DISC; s = 0.7 * (ease_out(u / 0.3) + 0.08 * math.sin(math.pi * min(1, u / 0.3)))
        if s > 0.02:
            c = DISCORD.resize((int(DISCORD.width * s), int(DISCORD.height * s)), Image.BICUBIC)
            im.alpha_composite(c, (int(W / 2 - c.width / 2), int(1430 - c.height / 2)))

def frame(T):
    im = background(T)
    # intro: the lanes slide up into place in the first 0.6 s
    header(im, T)
    for i, g in enumerate(games): draw_tile(im, TILES[i], LANE[g["res"]], HIT[i], T)
    for t in FHIT: draw_tile(im, FOLLOW, flane(t), t, T)
    ending(im, T)
    if T < 0.5:   # fade in from black
        im.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, int(255 * (1 - T / 0.5)))))
    return im.convert("RGB")
def raw(i): return frame(i / FPS).tobytes()

# ------------------------------------------------------------------ the music: every hit is a piano note
SR = 44100
CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]   # Am F C G (one chord per 4 tiles)
def tones(chord, lo, hi):
    out = sorted({p + 12 * k for p in chord for k in range(-3, 4) if lo <= p + 12 * k <= hi}); return out
def music(path):
    os.environ.setdefault("VSCO_DIR", REPO + "/.recordings/vsco/vsco")
    sys.path.insert(0, REPO + "/tools/game-music"); import sampler
    sampler.CACHE = WK + "/pitch_cache.json"
    sampler._cache = json.load(open(sampler.CACHE)) if os.path.exists(sampler.CACHE) else {}
    piano = sampler.Inst("Keys/Upright Piano/*.wav", pan=0.0, gain=0.9, release=0.5)
    mx = sampler.Mix(TOTAL + 2)
    contour = [0, 1, 2, 1]
    # count-in: the Am chord climbing under the title
    for j, p in enumerate([57, 60, 64, 69]): mx.add(piano, p, 0.45 + j * 0.42, 0.5, 70 + j * 6)
    for i, (g, t) in enumerate(zip(games, HIT)):
        ch = CHORDS[(i // 4) % 4]; prog = i / 57
        lo, hi = {"C": (72, 88), "D": (64, 74), "K": (50, 62)}[g["res"]]
        ts = tones(ch, lo, hi); p = ts[min(len(ts) - 1, contour[i % 4] + (1 if prog > 0.5 and g["res"] == "C" else 0))]
        vel = min(127, int(84 + 30 * prog) + {"C": 18, "D": 6, "K": 0}[g["res"]])   # high notes need more to cut through
        mx.add(piano, p, t, iv[i] * 1.2, vel)
        if i % 4 == 0:                                   # left hand: the chord's root, an octave down
            root = ch[0] - 24 if ch[0] - 24 >= 33 else ch[0] - 12
            mx.add(piano, root, t, sum(iv[i:i + 4]), 64 + int(16 * prog))
            if prog > 0.45: mx.add(piano, root + 12, t + sum(iv[i:i + 2]), sum(iv[i + 2:i + 4]), 58 + int(16 * prog))
        if g["big"]:                                     # the two 6-0s: a full chord
            for q in tones(ch, 60, 79): mx.add(piano, q, t, 0.9, 112)
    # game 59: a question (E7 without resolve), then the answer chord under the banner
    for q in (52, 56, 59, 62, 64, 68): mx.add(piano, q, T_Q, 1.6, 104)
    for t in FHIT:                                       # follow tiles: a soft high grace note, keeps the pulse
        k = max(i for i in range(58) if HIT[i] < t); ch = CHORDS[(k // 4) % 4]
        mx.add(piano, tones(ch, 79, 91)[-1], t, 0.3, 66)
    tmp = WK + "/piano.wav"; y = mx.out(tmp, wet={"dry": 0.22})
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-t", f"{TOTAL:.3f}", "-af",
                    f"afade=t=out:st={TOTAL - 0.9:.3f}:d=0.9,loudnorm=I=-14:TP=-1.5", "-ar", "44100", path], check=True)
    os.remove(tmp)

def cover(T=None):
    """The cover (Harry, 12 Dec 2026: "need a cover for the piano tiles"): a real frame with tiles mid-flight, darkened,
    and a big title in the middle (inside the 4:5 grid crop, y 285-1635)."""
    import importlib.util as iu
    sp = iu.spec_from_file_location("pp", REPO + "/docs/marketing/photo-posts/build.py"); pp = iu.module_from_spec(sp); sp.loader.exec_module(pp)
    global TITLE
    T = HIT[-4] + 0.1 if T is None else T                    # near the end: the counts read almost 21 / 10 / 27
    TITLE = Image.new("RGBA", (W, 300), (0, 0, 0, 0))         # the cover's own title replaces the small one
    im = frame(T).convert("RGBA")
    band = Image.new("L", (W, H), 0); ImageDraw.Draw(band).rectangle([0, 700, W, 1290], fill=240)
    im.paste(Image.new("RGBA", (W, H), DEEP + (255,)), (0, 0), band.filter(ImageFilter.GaussianBlur(60)))
    l1 = pp.fit_italic("EVERY CITY v CHELSEA", 120, WHITE, W - 90, shadow=DEEP, sw=5)
    l2 = pp.fit_italic("GAME...", 150, WHITE, W - 90, shadow=DEEP, sw=5)
    im.alpha_composite(l1, (int(W / 2 - l1.width / 2), 770)); im.alpha_composite(l2, (int(W / 2 - l2.width / 2), 770 + l1.height + 6))
    d = ImageDraw.Draw(im); t = "AS PIANO TILES"; f = ANT(92); tw = d.textlength(t, font=f); y = 770 + l1.height + l2.height + 40
    d.rounded_rectangle([W / 2 - tw / 2 - 40, y, W / 2 + tw / 2 + 40, y + 120], radius=30, fill=MAGENTA)
    d.text((W / 2, y + 62), t, font=f, fill=WHITE, anchor="mm")
    em = pp.emoji_img("🎹", 110); im.alpha_composite(em, (int(W / 2 + tw / 2 + 10), int(y - 50)))
    out = WK + "/cover-v54-city-chelsea-tiles.png"; im.convert("RGB").save(out); print(out); return out

def cover_custom():
    """The custom cover (Harry, 12 Dec 2026: "make it custom"): both stars at the top, the title, and a drawn piano
    keyboard with three real result tiles dropping onto it. Title and keys sit inside the 4:5 grid crop (y 285-1635)."""
    import importlib.util as iu
    sp = iu.spec_from_file_location("pp", REPO + "/docs/marketing/photo-posts/build.py"); pp = iu.module_from_spec(sp); sp.loader.exec_module(pp)
    im = BASE.copy(); im.alpha_composite(WALL.crop((0, 0, W, H)))
    # the two stars: Haaland (smiling, arm up) left, Palmer right, faded at the bottom
    def star(path, crop, hh, cx, top, side):
        q = Image.open(REPO + "/" + path).convert("RGBA")
        if crop: q = q.crop(crop)
        q = q.resize((int(q.width * hh / q.height), hh), Image.LANCZOS); q = ImageEnhance.Contrast(q).enhance(1.12)
        a = np.array(q.getchannel("A")).astype(float); fade = np.clip((hh - np.arange(hh)) / (hh * 0.35), 0, 1)[:, None]
        q.putalpha(Image.fromarray((a * fade).astype("uint8")))
        rim = Image.new("RGBA", q.size, (CITY if side == 0 else CHE) + (0,)); rim.putalpha(q.getchannel("A").filter(ImageFilter.GaussianBlur(16)))
        x = int(cx - q.width / 2); im.alpha_composite(rim, (x + (-10 if side == 0 else 10), top)); im.alpha_composite(q, (x, top))
    star(".recordings/pl-images/cut/haaland_c.png", (0, 0, 800, 482), 740, 250, 90, 0)
    star(".recordings/pl-images/cut/palmer_a.png", None, 640, 880, 230, 1)
    band = Image.new("L", (W, H), 0); ImageDraw.Draw(band).rectangle([0, 740, W, 1130], fill=225)
    im.paste(Image.new("RGBA", (W, H), DEEP + (255,)), (0, 0), band.filter(ImageFilter.GaussianBlur(50)))
    l1 = pp.fit_italic("EVERY CITY v CHELSEA", 116, WHITE, W - 80, shadow=DEEP, sw=5)
    l2 = pp.fit_italic("PL GAME...", 140, WHITE, W - 80, shadow=DEEP, sw=5)
    y = 740; im.alpha_composite(l1, (int(W / 2 - l1.width / 2), y)); y += l1.height + 2
    im.alpha_composite(l2, (int(W / 2 - l2.width / 2), y)); y += l2.height + 18
    d = ImageDraw.Draw(im); t = "AS PIANO TILES"; f = ANT(86); tw = d.textlength(t, font=f)
    d.rounded_rectangle([W / 2 - tw / 2 - 36, y, W / 2 + tw / 2 + 36, y + 112], radius=30, fill=MAGENTA)
    d.text((W / 2, y + 58), t, font=f, fill=WHITE, anchor="mm")
    # the keyboard
    KY0, KY1 = 1430, 1660; n = 8; kw = (W - 80) / n
    kb = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dk = ImageDraw.Draw(kb)
    dk.rounded_rectangle([30, KY0 - 24, W - 30, KY1 + 22], radius=22, fill=(18, 6, 26, 255))
    for i in range(n):
        x0 = 40 + i * kw
        dk.rounded_rectangle([x0 + 3, KY0, x0 + kw - 3, KY1], radius=10, fill=(200, 200, 210, 255))
        dk.rounded_rectangle([x0 + 3, KY0, x0 + kw - 3, KY1 - 14], radius=10, fill=(250, 250, 252, 255))
    for i in (0, 1, 3, 4, 5, 7):
        if i == n - 1: continue
        cx = 40 + (i + 1) * kw
        dk.rounded_rectangle([cx - kw * 0.3, KY0, cx + kw * 0.3, KY0 + 150], radius=8, fill=(14, 14, 20, 255))
    im.alpha_composite(kb)
    # three real tiles dropping onto the keys: City 3-0 (Apr 2026), a draw 4-4 (Nov 2023), Chelsea 3-0 away (Aug 2006)
    pick = [next(i for i, g in enumerate(games) if g["date"].startswith(dt)) for dt in ("2026-04", "2023-11", "2006-08")]
    for (i, cx, y0, rot) in zip(pick, (210, 540, 870), (1205, 1175, 1215), (-6, 3, 7)):
        t_ = TILES[i][0].rotate(rot, resample=Image.BICUBIC, expand=True)
        im.alpha_composite(t_, (int(cx - t_.width / 2), int(y0)))
    # the record, small, above the stars' heads is busy: put it under the keys inside the safe area
    d = ImageDraw.Draw(im); line = "CHELSEA 27  ·  DRAWS 10  ·  CITY 21"
    d.text((W / 2, 1735), line, font=INT(40), fill=WHITE, anchor="mm")
    em = pp.emoji_img("🎹", 84); im.alpha_composite(em, (int(W / 2 + tw / 2 + 48), int(y + 56 - em.height / 2)))
    out = WK + "/cover-v54-city-chelsea-tiles.png"; im.convert("RGB").save(out); print(out); return out

def main():
    if "--cover" in sys.argv: cover_custom(); return
    if "--cover-frame" in sys.argv: cover(); return
    if "--still" in sys.argv:
        for T in map(float, sys.argv[sys.argv.index("--still") + 1:]): frame(T).save(f"{WK}/still_{T:05.1f}.jpg", quality=90)
        print("stills in", WK); return
    wav = WK + "/mix.wav"
    music(wav)
    if "--audio-only" in sys.argv:   # re-mix the sound onto the finished picture
        out = WK + "/knowitball-v54-city-chelsea-tiles.mp4"; tmp = out + ".tmp.mp4"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", out, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", f"{TOTAL:.3f}", "-movflags", "+faststart", tmp], check=True)
        os.replace(tmp, out); print(out); return
    from multiprocessing import Pool
    out = WK + "/knowitball-v54-city-chelsea-tiles.mp4"; n = int(TOTAL * FPS)
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-t", f"{TOTAL:.3f}", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    with Pool(int(os.environ.get("JOBS", "3"))) as p:
        for k, buf in enumerate(p.imap(raw, range(n), chunksize=8)):
            ff.stdin.write(buf)
            if k % 300 == 0: print(f"frame {k}/{n}", flush=True)
    ff.stdin.close(); ff.wait()
    json.dump({"hit": HIT, "follow": FHIT, "q": T_Q, "discord": T_DISC, "total": TOTAL, "fps": FPS}, open(WK + "/timing.json", "w"))
    print(out, "total", round(TOTAL, 2))

if __name__ == "__main__":
    main()
