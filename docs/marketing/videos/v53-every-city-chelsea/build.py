# v53 "Every Man City v Chelsea Premier League game" (Harry, 12 Dec 2026, the day of game 59):
#   "switch it up on the animation and sounds, link the results directly to a track and make the animations smoother"
# Same format as _template-every-game (same data, same safe-area framing, same badges, same Discord card),
# new picture and new sound:
#   - picture: a MOSAIC. 59 slots on the board from the first frame; each result drops into its slot and STAYS,
#     so by the end the whole history is one picture (Chelsea blue early, City sky blue late). No scrolling belt.
#   - motion: 60 fps, every move eased (ease-in drop, damped squash on landing, spring tally bar, rolling numbers),
#     motion blur on the drop (sub-frame samples), nothing on screen for less than a second.
#   - sound: ONE own-made music track (music.py). Beat detection (librosa) runs on that track and every result
#     lands exactly on a detected beat. A short card "thock" per result (bright for City, deep for Chelsea, soft
#     for a draw) belongs to the card landing (RUL-KIB-010).
#
#   python3 docs/marketing/videos/v53-every-city-chelsea/music.py
#   python3 docs/marketing/videos/v53-every-city-chelsea/build.py [--still 3 20 34]
# Output (never in git): .recordings/v53-every-city-chelsea/knowitball-v53-every-city-chelsea.mp4
import csv, json, math, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../../..")
WK = REPO + "/.recordings/v53-every-city-chelsea"; os.makedirs(WK, exist_ok=True)
sys.path.insert(0, REPO + "/docs/marketing/videos/_shared"); import kit
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
INTER = "/usr/share/fonts/opentype/inter/"
SFX_T = REPO + "/docs/marketing/videos/_template-every-game/sfx/"
ANT = lambda s: ImageFont.truetype(FA + "Anton.ttf", s)
INT = lambda s, w="ExtraBold": ImageFont.truetype(INTER + "Inter-" + w + ".otf", s)
W, H = 1080, 1920; FPS = 60
CITY = (108, 174, 226); CHE = (22, 66, 164); DRAWC = (78, 86, 104); GOLD = (240, 196, 76)
WHITE = (255, 255, 255); NAVY = (10, 22, 48); INK = (8, 14, 30)
KICKOFF = "TODAY 5:30PM"            # Man City v Chelsea, Sat 12 Dec 2026, 17:30 UK (football-data fixtures + ESPN)

# ------------------------------------------------------------------ data (checked: data/verify.csv, notes.md)
games = list(csv.DictReader(open(D + "/data/h2h_pl.csv")))
for g in games:
    hg, ag = int(g["home_goals"]), int(g["away_goals"]); ch = g["home"] == "Man City"
    g["c"], g["k"] = (hg, ag) if ch else (ag, hg)          # City goals, Chelsea goals
    g["res"] = "C" if g["c"] > g["k"] else ("K" if g["k"] > g["c"] else "D")
    g["big"] = (g["c"], g["k"]) in ((6, 0), (0, 6))         # the two biggest wins: City 6-0 (2019), Chelsea 6-0 (2007)
assert len(games) == 58

# ------------------------------------------------------------------ the track and its beats
def detect_beats(path):
    """librosa's beat tracker, then each beat snapped to the hit itself: the kick's attack in the low band
    (under 200 Hz; the first 1 ms sample that reaches half the local peak). Where there is no kick (the intro),
    the same rule on the full signal. So a reveal lands on the actual hit, not on the middle of an analysis frame."""
    import librosa
    from scipy.signal import butter, sosfiltfilt
    y, sr = librosa.load(path, sr=44100, mono=True)
    _, bt = librosa.beat.beat_track(y=y, sr=sr, hop_length=256, start_bpm=132, tightness=400, units="time")
    lo = sosfiltfilt(butter(4, 200, "low", fs=sr, output="sos"), y)
    sm = lambda x: np.convolve(np.abs(x), np.ones(44) / 44, "same")      # 1 ms amplitude envelope
    env_lo, env_all = sm(lo), sm(y); out = []
    for b in bt:
        i0, i1 = max(0, int((b - 0.06) * sr)), int((b + 0.04) * sr)
        seg = env_lo[i0:i1]
        if seg.max() < 0.25 * env_lo.max(): seg = env_all[i0:i1]        # no kick here
        pk = int(np.argmax(seg)); m0 = int(np.argmin(seg[:pk + 1])); fl = seg[m0]   # the quiet point before the hit
        j = m0 + int(np.argmax(seg[m0:pk + 1] >= fl + 0.5 * (seg[pk] - fl)))
        out.append((i0 + j) / sr)
    return np.array(out), np.array(bt)
TRACK = WK + "/track.wav"
if not os.path.exists(TRACK): subprocess.run([sys.executable, D + "/music.py"], check=True)
GRID = json.load(open(WK + "/track_grid.json"))
BEATS, RAW_BEATS = detect_beats(TRACK)
def beat_near(t): return float(BEATS[np.argmin(np.abs(BEATS - t))])
B = GRID["beat"]
land = [beat_near((4 + i) * B) for i in range(len(games))]     # result i lands on detected beat 4 + i
T_END = beat_near(GRID["end_beat"] * B)                         # the end hit
T_DISCORD = beat_near(68 * B)
TOTAL = beat_near(76 * B) + 0.5                              # 6 s of end card, 4 s of Discord, then out

# ------------------------------------------------------------------ layout (a 1080x1920 board, shrunk into the safe area)
SAFE = 0.80; SX = int(W * (1 - SAFE) / 2); SY = int(H * (1 - SAFE))   # same framing as the every-game template
COLS, ROWS = 6, 10; CW, CH = 150, 80; GX0 = 60; GAPX = 12; GY0 = 668; PITCH = 92
def slot_xy(i):
    r, c = divmod(i, COLS)
    if r == ROWS - 1:        # last row: 4 results + the "?" for game 59, centred
        n = 59 - (ROWS - 1) * COLS; x0 = (W - (n * CW + (n - 1) * GAPX)) / 2
    else: x0 = GX0
    return x0 + c * (CW + GAPX), GY0 + r * PITCH
def ease_out(u, p=3): u = min(max(u, 0.0), 1.0); return 1 - (1 - u) ** p
def ease_io(u): u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)
def spring(x, w=16.0): return 0.0 if x <= 0 else 1 - (1 + w * x) * math.exp(-w * x)   # critically damped step

# ------------------------------------------------------------------ background: night navy with two slow club glows
def _bg_base():
    y = np.linspace(0, 1, H)[:, None, None]
    top, bot = np.array([10, 16, 36.]), np.array([4, 8, 20.])
    return np.broadcast_to(top + (bot - top) * y, (H, W, 3)).astype(np.float32).copy()
BASE = _bg_base()
_G = np.zeros((1000, 1000), np.float32); _yy, _xx = np.mgrid[0:1000, 0:1000]
_G[:] = np.exp(-(((_xx - 500) ** 2 + (_yy - 500) ** 2) / (2 * 230.0 ** 2)))
def background(T, full=False):
    im = BASE.copy()
    for col, (cx, cy), ph, k in ((CITY, (240, 520), 0.0, 0.34), (CHE, (860, 1500), 2.1, 0.55)):
        x = int(cx + 70 * math.sin(T * 2 * math.pi / 13 + ph)) - 500; y = int(cy + 90 * math.cos(T * 2 * math.pi / 17 + ph)) - 500
        x0, y0 = max(0, x), max(0, y); x1, y1 = min(W, x + 1000), min(H, y + 1000)
        im[y0:y1, x0:x1] += _G[y0 - y:y1 - y, x0 - x:x1 - x, None] * (np.array(col, np.float32) * k)
    return Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).convert("RGBA")
FULL_BG_STILL = background(0.0)

# ------------------------------------------------------------------ badges (ESPN 500 px, like the template; cached outside git)
def badge_png(team_id):
    p = f"{WK}/badge_{team_id}.png"
    if not os.path.exists(p): subprocess.run(["curl", "-sf", "-o", p, f"https://a.espncdn.com/i/teamlogos/soccer/500/{team_id}.png"], check=True)
    return Image.open(p).convert("RGBA")
def badge_disc(team_id, r, ring):
    lay = Image.new("RGBA", (2 * r + 12, 2 * r + 12), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.ellipse([6, 10, 2 * r + 6, 2 * r + 10], fill=(0, 0, 0, 110))
    d.ellipse([4, 4, 2 * r + 4, 2 * r + 4], fill=WHITE + (255,), outline=ring + (255,), width=max(4, r // 11))
    b = badge_png(team_id); s = int(r * 1.45); k = s / max(b.size); b = b.resize((int(b.width * k), int(b.height * k)), Image.LANCZOS)
    lay.alpha_composite(b, (r + 4 - b.width // 2, r + 4 - b.height // 2)); return lay

# ------------------------------------------------------------------ cards: solid colour tiles, not the template's dark outlined tiles
def rr_grad(w, h, col, r=18):
    top = np.array([min(255, c * 1.18 + 12) for c in col], np.float32); bot = np.array([c * 0.82 for c in col], np.float32)
    g = top + (bot - top) * np.linspace(0, 1, h)[:, None, None]
    im = Image.fromarray(np.broadcast_to(g, (h, w, 3)).astype(np.uint8)).convert("RGBA")
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], radius=r, fill=255); im.putalpha(m)
    return im
def make_card(g):
    col = {"C": CITY, "K": CHE, "D": DRAWC}[g["res"]]; ink = INK if g["res"] == "C" else WHITE
    im = rr_grad(CW, CH, col); d = ImageDraw.Draw(im)
    d.rounded_rectangle([3, 3, CW - 4, CH - 4], radius=15, outline=(255, 255, 255, 70), width=2)
    if g["big"]: d.rounded_rectangle([0, 0, CW - 1, CH - 1], radius=18, outline=GOLD + (255,), width=6)
    d.text((CW / 2, 17), g["date"][:4], font=INT(22, "Bold"), fill=ink + (215,), anchor="mm")
    d.text((CW / 2, 50), f"{g['c']}–{g['k']}", font=ANT(46), fill=ink + (255,), anchor="mm")
    return im
CARDS = [make_card(g) for g in games]
def make_next(lit):
    im = Image.new("RGBA", (CW, CH), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if lit: d.rounded_rectangle([0, 0, CW - 1, CH - 1], radius=18, fill=GOLD + (255,))
    else: d.rounded_rectangle([0, 0, CW - 1, CH - 1], radius=18, fill=(255, 255, 255, 18), outline=GOLD + (150,), width=3)
    ink = INK if lit else GOLD
    d.text((CW / 2, 17), "TODAY", font=INT(20, "Bold"), fill=ink + (255,), anchor="mm")
    d.text((CW / 2, 50), "?", font=ANT(46), fill=ink + (255,), anchor="mm"); return im
NEXT_DIM, NEXT_LIT = make_next(False), make_next(True)

# ------------------------------------------------------------------ the still parts of the board
TALLY_Y = 300; BAR_Y = 590; BAR_X0, BAR_X1 = 60, 1020
def static_layer():
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.text((W / 2, 92), "EVERY MAN CITY v CHELSEA", font=ANT(84), fill=WHITE, anchor="mm", stroke_width=3, stroke_fill=INK)
    d.text((W / 2, 176), "PREMIER LEAGUE GAME", font=ANT(58), fill=GOLD, anchor="mm", stroke_width=3, stroke_fill=INK)
    lay.alpha_composite(badge_disc(382, 66, CITY), (190 - 70, TALLY_Y - 70))
    lay.alpha_composite(badge_disc(363, 66, CHE), (890 - 70, TALLY_Y - 70))
    for x, t in ((190, "CITY WINS"), (540, "DRAWS"), (890, "CHELSEA WINS")):
        d.text((x, TALLY_Y + 98 if x != 540 else TALLY_Y - 40), t, font=INT(26, "ExtraBold"), fill=(205, 214, 232), anchor="mm")
    d.rounded_rectangle([BAR_X0 - 4, BAR_Y - 4, BAR_X1 + 4, BAR_Y + 30], radius=17, fill=(255, 255, 255, 26))
    d.text((W / 2, 642), "SCORES SHOWN  CITY – CHELSEA", font=INT(22, "Bold"), fill=(150, 162, 190), anchor="mm")
    for i in range(58):
        x, y = slot_xy(i)
        d.rounded_rectangle([x, y, x + CW - 1, y + CH - 1], radius=18, fill=(255, 255, 255, 14), outline=(255, 255, 255, 34), width=2)
        d.text((x + CW / 2, y + CH / 2), str(i + 1), font=INT(24, "Bold"), fill=(255, 255, 255, 40), anchor="mm")
    return lay
STATIC = static_layer()

# ------------------------------------------------------------------ tally: rolling numbers + a spring bar
EV = {"C": [], "D": [], "K": []}
for g, tl in zip(games, land): EV[g["res"]].append(tl)
FRAC = [(0, 0, 0)]
_n = {"C": 0, "D": 0, "K": 0}
for g in games:
    _n[g["res"]] += 1; s = sum(_n.values()); FRAC.append((_n["C"] / s, _n["D"] / s, _n["K"] / s))
def counts(T): return {k: sum(1 for t in v if t <= T) for k, v in EV.items()}
def rolling_number(im, k, cx, cy, size, T, colour):
    """Odometer: the old number slides up out of a window as the new one slides in from below (eased, 0.24 s)."""
    ev = EV[k]; n = sum(1 for t in ev if t <= T); last = max([t for t in ev if t <= T], default=-9)
    u = (T - last) / 0.24; f = ANT(size); wh = int(size * 1.25)
    lay = Image.new("RGBA", (360, wh), (0, 0, 0, 0)); d = ImageDraw.Draw(lay); my = wh / 2
    if u < 1:
        e = ease_out(u, 4)
        d.text((180, my - e * wh), str(n - 1), font=f, fill=colour, anchor="mm", stroke_width=4, stroke_fill=INK)
        d.text((180, my + (1 - e) * wh), str(n), font=f, fill=colour, anchor="mm", stroke_width=4, stroke_fill=INK)
        sc = 1 + 0.10 * math.sin(math.pi * u)
        lay = lay.resize((int(lay.width * sc), int(lay.height * sc)), Image.BICUBIC)
    else: d.text((180, my), str(n), font=f, fill=colour, anchor="mm", stroke_width=4, stroke_fill=INK)
    im.alpha_composite(lay, (int(cx - lay.width / 2), int(cy - lay.height / 2)))
def tally(im, T):
    n = counts(T); lead = "C" if n["C"] > n["K"] else "K" if n["K"] > n["C"] else None
    rolling_number(im, "C", 190, TALLY_Y + 178, 112, T, GOLD if lead == "C" else WHITE)
    rolling_number(im, "K", 890, TALLY_Y + 178, 112, T, GOLD if lead == "K" else WHITE)
    rolling_number(im, "D", 540, TALLY_Y + 52, 120, T, WHITE)
    # spring bar: each new result moves the three shares, each move eased by a critically damped spring
    v = np.array(FRAC[1], float)
    for i in range(1, len(games)): v += (np.array(FRAC[i + 1]) - np.array(FRAC[i])) * spring(T - land[i])
    a = spring(T - land[0], 10.0)
    if a <= 0.001: return
    d = ImageDraw.Draw(im); span = (BAR_X1 - BAR_X0) * a; x = BAR_X0 + (BAR_X1 - BAR_X0 - span) / 2
    lay = Image.new("RGBA", (W, 40), (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
    for share, col in zip(v, (CITY, DRAWC, CHE)):
        w = share * span
        if w > 0.5: dl.rectangle([x, 4, x + w, 30], fill=col + (255,)); x += w
    m = Image.new("L", (W, 40), 0); ImageDraw.Draw(m).rounded_rectangle([BAR_X0, 4, BAR_X1, 30], radius=13, fill=255)
    lay.putalpha(Image.fromarray(np.minimum(np.array(lay.getchannel("A")), np.array(m))))
    im.alpha_composite(lay, (0, BAR_Y - 4))

# ------------------------------------------------------------------ one card's flight: eased drop, motion blur, damped squash
DROP = 0.26; RISE = 60
def card_pose(i, t):
    """(dy, scale_x, scale_y, alpha, flash) at time t, relative to its landing time."""
    x = t - land[i]
    if x < -DROP: return None
    if x < 0:
        u = 1 + x / DROP; p = u ** 2.4                     # accelerates into the slot, lands ON the beat
        s = 1.32 - 0.32 * p; return (-(1 - p) * RISE, s, s, min(1.0, u / 0.3), 0.0)
    damp = math.exp(-x / 0.075) * math.cos(2 * math.pi * x / 0.2)
    return (0.0, 1 + 0.09 * damp, 1 - 0.11 * damp, 1.0, math.exp(-x / 0.11))
def draw_card(im, i, T):
    card = CARDS[i]; x0, y0 = slot_xy(i)
    if T - land[i] > 0.6:                                    # settled
        im.alpha_composite(card, (int(x0), int(y0))); return
    moving = land[i] - DROP < T < land[i]
    samples = [T + (k / 4 - 0.5) / FPS * 0.5 for k in range(5)] if moving else [T]   # 180-degree shutter, 5 samples
    PX, PY = 60, RISE + 60                                   # a local canvas around the slot
    cw, chh = CW + 2 * PX, CH + PY + 40
    acc = np.zeros((chh, cw, 4), np.float32); got = 0
    for ts in samples:
        p = card_pose(i, ts)
        if p is None: continue
        dy, sx, sy, a, fl = p; c = card
        if fl > 0.02:
            c = card.copy(); c.alpha_composite(Image.new("RGBA", card.size, (255, 255, 255, int(170 * fl)))); c.putalpha(card.getchannel("A"))
        w, h = max(2, int(round(CW * sx))), max(2, int(round(CH * sy))); c = c.resize((w, h), Image.BICUBIC)
        lay = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
        lay.alpha_composite(c, (int(PX + CW / 2 - w / 2), int(PY + CH - h + dy)))   # squash keeps the bottom edge planted
        arr = np.asarray(lay, np.float32); al = arr[..., 3:4] / 255 * a
        acc[..., :3] += arr[..., :3] * al; acc[..., 3:4] += al; got += 1
    if not got: return
    al = acc[..., 3:4] / len(samples)                       # premultiplied average -> straight alpha
    rgb = np.where(acc[..., 3:4] > 0, acc[..., :3] / np.maximum(acc[..., 3:4], 1e-6), 0)
    patch = Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype(np.uint8), "RGBA")
    im.alpha_composite(patch, (int(x0 - PX), int(y0 - PY)))
def ring(im, i, T):
    """An outline that grows out of the card and fades (0.7 s): it shows where the last result went."""
    x = T - land[i]
    if not 0 <= x < 0.7: return
    e = ease_out(x / 0.7); g = 6 + 34 * e; a = int((1 - e) * (230 if games[i]["big"] else 160))
    col = GOLD if games[i]["big"] else {"C": CITY, "K": (90, 140, 240), "D": (190, 198, 214)}[games[i]["res"]]
    x0, y0 = slot_xy(i); lay = Image.new("RGBA", (CW + 120, CH + 120), (0, 0, 0, 0))
    ImageDraw.Draw(lay).rounded_rectangle([60 - g, 60 - g, 60 + CW + g, 60 + CH + g], radius=18 + g, outline=col + (a,), width=5 if games[i]["big"] else 4)
    im.alpha_composite(lay, (int(x0 - 60), int(y0 - 60)))
def halo(im, T):
    """A soft glow behind the newest card; it hands over to the next card on the next beat."""
    k = sum(1 for t in land if t <= T) - 1
    if k < 0: return
    for i in (k - 1, k):
        if i < 0: continue
        a = ease_out((T - land[i]) / 0.12) if i == k else max(0.0, 1 - (T - land[k]) / 0.3)
        if i == k and T > T_END: a *= max(0.0, 1 - (T - T_END) / 0.4)
        if a <= 0: continue
        x0, y0 = slot_xy(i); col = GOLD if games[i]["big"] else WHITE
        im.alpha_composite(_halo(col, a), (int(x0 - 40), int(y0 - 40)))
_HC = {}
def _halo(col, a):
    q = round(a * 20) / 20
    if (col, q) not in _HC:
        lay = Image.new("RGBA", (CW + 80, CH + 80), col + (0,)); m = Image.new("L", lay.size, 0)
        ImageDraw.Draw(m).rounded_rectangle([30, 30, CW + 50, CH + 50], radius=24, fill=int(150 * q)); lay.putalpha(m.filter(ImageFilter.GaussianBlur(14)))
        _HC[(col, q)] = lay
    return _HC[(col, q)]

# ------------------------------------------------------------------ end: summary banner, the lit "?" for game 59, Discord
def banner():
    n = counts(99); lead = "CHELSEA" if n["K"] > n["C"] else "CITY"
    w0, h0 = 900, 390; lay = Image.new("RGBA", (w0, h0), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.rounded_rectangle([0, 8, w0 - 1, h0 - 1], radius=40, fill=(0, 0, 0, 120))
    d.rounded_rectangle([0, 0, w0 - 1, h0 - 9], radius=40, fill=(14, 24, 52, 250), outline=GOLD + (255,), width=5)
    d.text((w0 / 2, 66), f"{lead} LEAD THE PL RECORD", font=INT(36, "ExtraBold"), fill=(205, 214, 232), anchor="mm")
    d.text((w0 / 2, 160), f"{max(n['C'], n['K'])} WINS TO {min(n['C'], n['K'])}", font=ANT(120), fill=WHITE, anchor="mm", stroke_width=4, stroke_fill=INK)
    t = f"GAME 59: {KICKOFF}"; f = ANT(58); tw = d.textlength(t, font=f)
    d.rounded_rectangle([(w0 - tw) / 2 - 36, 252, (w0 + tw) / 2 + 36, 344], radius=46, fill=GOLD)
    d.text((w0 / 2, 296), t, font=f, fill=INK, anchor="mm"); return lay
BANNER = banner(); DISCORD = kit.discord_card(FA + "LuckiestGuy.ttf")
def end_layers(im, T):
    u = (T - T_END)
    if u < 0: return
    a = ease_io(u / 0.4)                                    # the board dims behind the banner
    dim = Image.new("RGBA", (W, H - GY0 + 30), (4, 8, 20, int(150 * a))); im.alpha_composite(dim, (0, GY0 - 20))
    s = 0.6 + 0.4 * ease_out(u / 0.32, 3) + 0.05 * math.sin(math.pi * min(1, u / 0.32))   # pops with a little overshoot
    if u > 0.32: s = 1 + 0.05 * math.exp(-(u - 0.32) / 0.08) * math.cos(2 * math.pi * (u - 0.32) / 0.25)
    b = BANNER.resize((int(BANNER.width * s), int(BANNER.height * s)), Image.BICUBIC)
    if u < 0.2: b.putalpha(b.getchannel("A").point(lambda v: int(v * u / 0.2)))
    im.alpha_composite(b, (int(W / 2 - b.width / 2), int(900 - b.height / 2)))
def next_card(im, T):
    x0, y0 = slot_xy(58)
    if T < T_END: im.alpha_composite(NEXT_DIM, (int(x0), int(y0))); return
    u = T - T_END; pulse = 1 + 0.07 * (0.5 - 0.5 * math.cos(2 * math.pi * u / (2 * B)))
    c = NEXT_LIT.resize((int(CW * pulse), int(CH * pulse)), Image.BICUBIC)
    if u < 0.25: c = Image.blend(NEXT_DIM.resize(c.size), c, ease_io(u / 0.25))
    im.alpha_composite(_halo(GOLD, 0.9), (int(x0 - 40), int(y0 - 40)))
    im.alpha_composite(c, (int(x0 + CW / 2 - c.width / 2), int(y0 + CH / 2 - c.height / 2)))

# ------------------------------------------------------------------ one frame
def board(T):
    im = STATIC.copy()                                      # transparent board; the background is drawn once, full size
    tally(im, T); halo(im, T)
    for i in range(len(games)):
        if T >= land[i] - DROP: draw_card(im, i, T)
    for i in range(len(games)): ring(im, i, T)
    next_card(im, T); end_layers(im, T)
    if T >= T_DISCORD:
        u = T - T_DISCORD; s = 0.72 * (ease_out(u / 0.3) + 0.08 * math.sin(math.pi * min(1, u / 0.3)))
        if s > 0.02:
            c = DISCORD.resize((int(DISCORD.width * s), int(DISCORD.height * s)), Image.BICUBIC)
            im.alpha_composite(c, (int(W / 2 - c.width / 2), int(1390 - c.height / 2)))
    return im
def shot(T):
    f = board(T).resize((int(W * SAFE), int(H * SAFE)), Image.LANCZOS)
    out = background(T).copy(); out.alpha_composite(f, (SX, SY)); return out.convert("RGB")
def raw(i): return shot(i / FPS).tobytes()

# ------------------------------------------------------------------ sound: the track + one "thock" per card landing
SR = 44100
def thock(kind, rng):
    t = np.arange(int(0.16 * SR)) / SR
    from scipy.signal import butter, sosfilt
    n = rng.standard_normal(len(t))
    if kind == "C":   # City: bright, wooden
        x = sosfilt(butter(2, [1800, 6500], "band", fs=SR, output="sos"), n) * np.exp(-t / 0.012) + 0.6 * np.sin(2 * np.pi * 1320 * t) * np.exp(-t / 0.03)
    elif kind == "K": # Chelsea: deep, a felt thud
        f = 70 + 90 * np.exp(-t / 0.02); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.07) + 0.3 * sosfilt(butter(2, 900, "low", fs=SR, output="sos"), n) * np.exp(-t / 0.02)
    else:             # draw: a soft, muted tap
        x = 0.6 * sosfilt(butter(2, [400, 1600], "band", fs=SR, output="sos"), n) * np.exp(-t / 0.018)
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)
def load_mp3(p):
    raw_ = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", p, "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw_, np.int16).astype(np.float32) / 32768
def mix(path):
    w = wave.open(TRACK); mus = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768; w.close()
    out = mus.copy() * 0.8; rng = np.random.default_rng(59)
    def put(x, t, g):
        i = int(round(t * SR)); n = min(len(x), len(out) - i)
        if 0 <= i and n > 0: out[i:i + n] += (x[:n] * g)[:, None]
    for g, tl in zip(games, land):
        put(thock(g["res"], rng), tl, {"C": 0.32, "K": 0.42, "D": 0.22}[g["res"]])
        if g["big"]: put(load_mp3(SFX_T + "stamp.mp3"), tl, 0.5)
    put(load_mp3(SFX_T + "stamp.mp3"), T_END, 0.55)          # the banner lands
    put(load_mp3(SFX_T + "card.mp3"), T_DISCORD, 0.6)        # the Discord card lands
    out = out[:int(TOTAL * SR)]; fade = int(0.5 * SR); out[-fade:] *= np.linspace(1, 0, fade)[:, None]
    out /= np.abs(out).max() / 0.9
    tmp = WK + "/mix_raw.wav"
    with wave.open(tmp, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((out * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", path], check=True)
    os.remove(tmp)

def main():
    if "--still" in sys.argv:
        for T in map(float, sys.argv[sys.argv.index("--still") + 1:]): shot(T).save(f"{WK}/still_{T:05.1f}.jpg", quality=90)
        print("stills in", WK); return
    from multiprocessing import Pool
    wav = WK + "/mix.wav"; mix(wav)
    out = WK + "/knowitball-v53-every-city-chelsea.mp4"; n = int(TOTAL * FPS)
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-t", f"{TOTAL:.3f}", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    with Pool(int(os.environ.get("JOBS", "2"))) as p:
        for k, buf in enumerate(p.imap(raw, range(n), chunksize=6)):
            ff.stdin.write(buf)
            if k % 300 == 0: print(f"frame {k}/{n}", flush=True)
    ff.stdin.close(); ff.wait(); os.remove(wav)
    json.dump({"land": land, "end": T_END, "discord": T_DISCORD, "total": TOTAL, "fps": FPS,
               "librosa_beats": RAW_BEATS.tolist(), "snapped_beats": BEATS.tolist()}, open(WK + "/timing.json", "w"))
    print(out, "total", round(TOTAL, 2), "end", round(T_END, 2), "discord", round(T_DISCORD, 2))

if __name__ == "__main__":
    main()
