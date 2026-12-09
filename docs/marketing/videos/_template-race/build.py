# TEMPLATE: bar-chart race, top N at any moment (Harry 6 Dec 2026: the race format did 142k in the US; "most Ballon
# d'Ors won ... top 5 at any given moment ... sped up quite a bit", "or another major league, like Serie A").
# Started as v24. One builder; each video is a folder with config.json (look, titles, timing) + data.json (who won when).
#   python3 docs/marketing/videos/_template-race/build.py <video>/config.json [--still 5 20 30]
# data.json: {"first": 1956, "last": 2025, "count": 69, "awards": {"1956": {"who": "matthews", "note": "BLACKPOOL 1956"}},
#             "gaps": {"2020": "NO AWARD (COVID)"},
#             "entities": {"matthews": {"label": "MATTHEWS", "code": "ENG", "c1": [r,g,b], "c2": [r,g,b], "tx": [r,g,b], "logo": "blackpool"}}}
# "logo" (optional) = a file name in our Supabase club-logos store; without it the disc shows "code" on the colours.
import json, os, sys, math, shutil, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
T_DIR = os.path.dirname(os.path.abspath(__file__))
_CFG_PATH = next((x for x in sys.argv[1:] if x.endswith(".json")), None)
if _CFG_PATH is None: sys.exit("usage: build.py <video>/config.json [--still T ...]")
CFG = json.load(open(_CFG_PATH)); D = os.path.dirname(os.path.abspath(_CFG_PATH))
REPO = os.path.abspath(T_DIR + "/../../../..")
if json.load(open(D + "/" + CFG.get("data", "data.json"))).get("mode") == "tally":   # v44: running totals (tally.py), award mode below untouched
    import runpy; runpy.run_path(T_DIR + "/tally.py", run_name="__main__"); sys.exit()
FA =REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
WK = REPO + "/.recordings/" + CFG["id"]; FR = WK + "/frames"
W, H = 1080, 1920   # FPS is set from the config below (60: Harry 6 Dec, "make it crisp")
CREAM = (244, 236, 214); DARK = (14, 44, 28); GOLD = (236, 192, 74)
FPS = CFG.get("fps", 60)
GREEN_A = (40, 88, 60); GREEN_B = (35, 79, 54)
F = lambda n, s: ImageFont.truetype(FA + n, s)
ANT = lambda s: F("Anton.ttf", s); LG = lambda s: F("LuckiestGuy.ttf", s)

# ---------------------------------------------------------------- data (from the video's data.json)
DATA = json.load(open(D + "/" + CFG.get("data", "data.json")))
ENT = DATA["entities"]            # key -> {label, code, c1, c2, tx, logo?}
for e in ENT.values():
    e["c1"], e["c2"] = tuple(e["c1"]), tuple(e["c2"]); e["tx"] = tuple(e.get("tx", CREAM))
YEARS = list(range(DATA["first"], DATA["last"] + 1))
AWARD = {int(y): [(x["who"], x.get("note", "")) for x in (v if isinstance(v, list) else [v])] for y, v in DATA["awards"].items()}   # year -> [(entity, "last" note)] (a split season can have two)
GAPS = {int(y): t for y, t in DATA.get("gaps", {}).items()}                        # year -> "NO AWARD (COVID)"
_ALL = [w for v in AWARD.values() for w, _ in v]
assert all(w in ENT for w in _ALL), [w for w in _ALL if w not in ENT]
if "count" in DATA: assert len(_ALL) == DATA["count"], (len(_ALL), DATA["count"])
TOPN = CFG.get("top", 5)
NAME = {k: e["label"] for k, e in ENT.items()}
KIT = {k: (e["c1"], e["c2"], e["tx"]) for k, e in ENT.items()}
CODE = {k: e["code"] for k, e in ENT.items()}

STATES = []; cnt = {}; reached = {}; last = {}
for k, y in enumerate(YEARS):
    for c, note in AWARD.get(y, []):
        cnt[c] = cnt.get(c, 0) + 1; reached[c] = k; last[c] = note or str(y)
    order = sorted(cnt, key=lambda c: (-cnt[c], reached[c]))
    STATES.append(dict(cnt=dict(cnt), order=order, last=dict(last)))
FINAL = STATES[-1]
TOP = [(c, FINAL["cnt"][c]) for c in FINAL["order"][:TOPN]]

# ---------------------------------------------------------------- timing (Harry 6 Dec: "sped up quite a bit")
T0 = CFG.get("t0", 1.2); DT = CFG.get("dt", 0.42)
T_YEARS_END = T0 + DT * len(YEARS)
T_FINAL = T_YEARS_END + 0.4; TOTAL = T_FINAL + CFG.get("final_hold", 2.6)   # Harry 6 Dec: no dead last 5 seconds
sys.path.insert(0, os.path.dirname(T_DIR) + "/_shared"); import kit
T_DISCORD = kit.pop_discord_time(TOTAL)
T_FOLLOW = kit.follow_times(TOTAL, T_DISCORD)   # Harry 6 Dec: a small follow tile goes by in the empty strip 3 times, the button pops as it passes the middle
LEAD_CHANGES = [k for k in range(1, len(YEARS)) if STATES[k]["order"][:1] != STATES[k - 1]["order"][:1] and STATES[k - 1]["order"]]

def ease(u): u = min(max(u, 0.0), 1.0); return 1 - (1 - u) ** 3
def ease_io(u): u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)

# ---------------------------------------------------------------- look (from v23)
def bg():
    if CFG.get("look", "gradient") == "gradient": return bg_grad()
    return bg_stripes()
def bg_grad():
    """Same as the every-game template: dark green at the top into deep plum (Harry 6 Dec liked it on v28)."""
    y = np.linspace(0, 1, H)[:, None, None]
    top = np.array([12, 46, 30]); mid = np.array([22, 38, 52]); bot = np.array([58, 18, 60])
    col = np.where(y < 0.45, top + (mid - top) * (y / 0.45), mid + (bot - mid) * ((y - 0.45) / 0.55))
    im = Image.fromarray(np.broadcast_to(col, (H, W, 3)).astype("uint8"))
    glow = Image.new("L", (W, H), 0); ImageDraw.Draw(glow).ellipse([-200, H * 0.55, W + 200, H * 1.25], fill=90)
    return Image.composite(Image.new("RGB", (W, H), (120, 40, 110)), im, glow.filter(ImageFilter.GaussianBlur(180)))
def bg_stripes():
    im = Image.new("RGB", (W, H), GREEN_A); d = ImageDraw.Draw(im)
    for x in range(0, W, 180):
        if (x // 180) % 2: d.rectangle([x, 0, x + 179, H], fill=GREEN_B)
    v = Image.new("L", (W, H), 0); dv = ImageDraw.Draw(v)
    dv.ellipse([-300, -200, W + 300, H + 200], fill=255); v = v.filter(ImageFilter.GaussianBlur(160))
    dark = Image.new("RGB", (W, H), (12, 34, 22)); return Image.composite(im, dark, v)
BG = bg()
# Harry 6 Dec: Facebook "zoomed in" after upload. It fills a tall phone (19.5:9) by cutting ~9% off each side, and its
# caption/buttons cover the bottom fifth and the right edge. So everything is drawn smaller inside a safe area:
# the content is SAFE (80%) of the frame, centred left-right, sitting high; the background runs on edge to edge.
SAFE = CFG.get("safe", 0.80); SX = int(W * (1 - SAFE) / 2); SY = CFG.get("safe_top", 230)   # Harry 6 Dec: "everything needs to be lower"
FULL_BG = BG
BG = FULL_BG.crop((SX, SY, SX + int(W * SAFE), SY + int(H * SAFE))).resize((W, H), Image.LANCZOS)
def shot(T):
    f = frame(T).resize((int(W * SAFE), int(H * SAFE)), Image.LANCZOS)
    out = FULL_BG.copy(); out.paste(f, (SX, SY)); return out   # no fade at the bottom (Harry 6 Dec: "the blur at the bottom sucks")

def italic(text, font, fill, shadow=DARK, sw=6, shear=0.18):
    tw = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(text, font=font)) + 60
    th = font.size + 40
    lay = Image.new("RGBA", (tw, th), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.text((24, 14), text, font=font, fill=shadow + (255,), stroke_width=sw, stroke_fill=shadow + (255,))
    d.text((16, 6), text, font=font, fill=fill + (255,), stroke_width=sw, stroke_fill=shadow + (255,))
    return lay.transform((tw + int(th * shear), th), Image.AFFINE, (1, shear, -th * shear, 0, 1, 0), Image.BICUBIC)

def paste_c(im, lay, cx, y): im.paste(lay, (int(cx - lay.width / 2), int(y)), lay)

# Harry 6 Dec: like the winners, ONE line of plain bold white title, smaller; the faces/badges get the room
TITLE = CFG.get("title", (CFG["title1"] + " " + CFG["title2"]).strip())
def _title_font():
    s = CFG.get("title_size", 60)
    while s > 30 and ImageDraw.Draw(Image.new("L", (1, 1))).textlength(TITLE, font=ANT(s)) > W - 90: s -= 2
    return ANT(s)
TITLE_F = _title_font()
YEAR_F = ANT(120)

def crown(d, cx, y, s=1.0):
    p = [(-34, 30), (-34, 0), (-17, 16), (0, -6), (17, 16), (34, 0), (34, 30)]
    d.polygon([(cx + a * s, y + b * s) for a, b in p], fill=GOLD, outline=DARK)

_DISC = {}
DS = CFG.get("disc", 172)   # face/badge size (was 116; Harry 6 Dec: bigger and clearer)
BADGES = WK + "/badges/"   # real badges from our club-logos store (RUL-KIB-011), downloaded here, not kept in the repo
def badge_file(key):
    logo = ENT[key].get("logo")
    if not logo: return None
    f = BADGES + logo + ".png"
    if not os.path.exists(f):
        os.makedirs(BADGES, exist_ok=True)
        r = subprocess.run(["curl", "-sf", "-o", f, "https://cagkgfketucousksgtbk.supabase.co/storage/v1/object/public/tierlist-images/club-logos/" + logo + ".png"])
        if r.returncode: return None
    return f
FACES = REPO + "/.recordings/faces/"   # player faces (game-card photos), cached outside the repo
def face_disc(key):
    f = ENT[key].get("face"); f = FACES + f if f else None
    if not f or not os.path.exists(f): return None
    c1, c2, tx = KIT[key]; S = DS
    src = Image.open(f).convert("RGBA"); bb = src.getbbox(); src = src.crop(bb) if bb else src
    side = min(src.width, src.height); src = src.crop(((src.width - side) // 2, 0, (src.width + side) // 2, side)).resize((S - 12, S - 12), Image.LANCZOS)
    lay = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.ellipse([0, 0, S - 1, S - 1], fill=c1); d.ellipse([4, 4, S - 5, S - 5], fill=c2); d.ellipse([6, 6, S - 7, S - 7], fill=(30, 44, 40))
    m = Image.new("L", (S - 12, S - 12), 0); ImageDraw.Draw(m).ellipse([0, 0, S - 13, S - 13], fill=255)
    m = Image.composite(src.getchannel("A"), Image.new("L", m.size, 0), m) if src.mode == "RGBA" else m
    lay.paste(src, (6, 6), m)
    fc = ANT(30); code = CODE[key]; w = d.textlength(code, font=fc)       # nation code on a little tab
    d.rounded_rectangle([(S - w) / 2 - 9, S - 38, (S + w) / 2 + 9, S - 2], radius=9, fill=c1); d.text(((S - w) / 2, S - 40), code, font=fc, fill=(255, 255, 255), stroke_width=2, stroke_fill=DARK)
    return lay
def disc(club):
    if club in _DISC: return _DISC[club]
    fd = face_disc(club)
    if fd: _DISC[club] = fd; return fd
    c1, c2, tx = KIT[club]; S = DS
    lay = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    bf = badge_file(club)
    if bf:   # the badge inside a cream circle with a kit-colour ring
        d.ellipse([2, 2, S - 3, S - 3], fill=c1 if c1 != (246, 244, 238) else c2); d.ellipse([8, 8, S - 9, S - 9], fill=CREAM)
        bd = Image.open(bf).convert("RGBA"); bb = bd.getbbox(); bd = bd.crop(bb) if bb else bd
        k = S * 0.72 / max(bd.size); bd = bd.resize((max(1, int(bd.width * k)), max(1, int(bd.height * k))), Image.LANCZOS)
        lay.paste(bd, ((S - bd.width) // 2, (S - bd.height) // 2), bd)
        _DISC[club] = lay; return lay
    d.ellipse([2, 2, S - 3, S - 3], fill=c2); d.ellipse([10, 10, S - 11, S - 11], fill=c1)
    f = ANT(int(S * 0.33)); code = CODE[club]; w = d.textlength(code, font=f)
    d.text(((S - w) / 2, S / 2 - S * 0.27), code, font=f, fill=(255, 255, 255), stroke_width=3, stroke_fill=DARK)
    _DISC[club] = lay; return lay

def bar(club, length, lead):
    c1, c2, tx = KIT[club]; L = max(int(length), 1); BH = 110
    lay = Image.new("RGBA", (L + 12, BH + 12), (0, 0, 0, 0))
    g = np.zeros((BH, L, 3), np.uint8)
    u = np.linspace(0, 1, L)[None, :, None]
    g[:] = (np.array(c1) * (1 - u * 0.55) + np.array(c2) * (u * 0.55)).astype(np.uint8)
    gi = Image.fromarray(g, "RGB"); m = Image.new("L", (L, BH), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, L - 1, BH - 1], radius=18, fill=255)
    lay.paste(gi, (6, 6), m); d = ImageDraw.Draw(lay)
    if lead: d.rounded_rectangle([1, 1, L + 10, BH + 10], radius=22, outline=GOLD, width=6)
    name = NAME.get(club, club.upper()); f = ANT(46)
    if d.textlength(name, font=f) + 40 < L:
        d.text((30, 6 + BH / 2 - 34), name, font=f, fill=(255, 255, 255), stroke_width=3, stroke_fill=DARK)
    return lay, name

def frame(T):
    im = BG.copy(); d = ImageDraw.Draw(im)
    w = d.textlength(TITLE, font=TITLE_F); d.text(((W - w) / 2, 70), TITLE, font=TITLE_F, fill=(255, 255, 255), stroke_width=3, stroke_fill=DARK)
    k = int((T - T0) // DT); frac = (T - T0) - k * DT
    if T < T0: k, frac = -1, DT
    k = min(k, len(YEARS) - 1)
    if k >= len(YEARS) - 1: frac = DT
    s_now = STATES[k] if k >= 0 else dict(cnt={}, order=[], last={})
    s_prev = STATES[k - 1] if k >= 1 else dict(cnt={}, order=[], last={})
    ua = ease(frac / 0.32); ur = ease_io(frac / 0.45)
    # year
    yr = str(YEARS[max(k, 0)]); w = d.textlength(yr, font=YEAR_F)
    if k >= 0:
        d.text(((W - w) / 2, 150), yr, font=YEAR_F, fill=(255, 255, 255), stroke_width=6, stroke_fill=DARK)
        if YEARS[k] in GAPS:
            t2 = GAPS[YEARS[k]]; f2 = ANT(34); w2 = d.textlength(t2, font=f2); d.text(((W - w2) / 2, 300), t2, font=f2, fill=(255, 255, 255), stroke_width=2, stroke_fill=DARK)
    else:
        t2 = f"{YEARS[0]} → {YEARS[-1]}"; w2 = d.textlength(t2, font=YEAR_F); d.text(((W - w2) / 2, 150), t2, font=YEAR_F, fill=(255, 255, 255), stroke_width=6, stroke_fill=DARK)
    # values + ranks (tweened)
    clubs = set(s_now["order"][:TOPN + 1]) | set(s_prev["order"][:TOPN + 1])
    val = {c: s_prev["cnt"].get(c, 0) + (s_now["cnt"].get(c, 0) - s_prev["cnt"].get(c, 0)) * ua for c in clubs}
    def rank(st, c): return st["order"].index(c) if c in st["order"] else TOPN + 1
    pos = {c: rank(s_prev, c) + (rank(s_now, c) - rank(s_prev, c)) * ur for c in clubs}
    vmax = max([1.0] + list(val.values()))
    leader = s_now["order"][0] if s_now["order"] else None
    Y0, STEP = 345, CFG.get("step", 245)
    for c in sorted(clubs, key=lambda c: -pos[c]):
        p = pos[c]
        if p >= TOPN: continue
        y = Y0 + p * STEP
        alpha = max(0.0, min(1.0, TOPN - p)) if p > TOPN - 1 else 1.0
        BX = 40 + DS + 22; L = (W - BX - 150) * val[c] / vmax
        OY = 40; BY = OY + (DS - 122) // 2 - 14; lay = Image.new("RGBA", (W, DS + 60 + OY), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
        dl = disc(c); lay.paste(dl, (40, OY), dl)
        if c == leader and val[c] > 0: crown(ld, 40 + DS / 2, OY - 30, 1.0)
        b, name = bar(c, max(L, 14), c == leader and val[c] > 0); lay.paste(b, (BX, BY), b)
        num = str(int(round(val[c]))); fn = ANT(64); ld.text((BX + b.width + 14, BY + 12), num, font=fn, fill=(255, 255, 255), stroke_width=3, stroke_fill=DARK)
        if ld.textlength(name, font=ANT(46)) + 40 >= L:   # short bar: the name sits after the number
            ld.text((BX + b.width + 30 + ld.textlength(num, font=fn), BY + 26), name, font=ANT(40), fill=(255, 255, 255), stroke_width=3, stroke_fill=DARK)
        lt = s_now["last"].get(c) or s_prev["last"].get(c)
        if lt: ld.text((BX + 6, BY + 128), CFG.get("last_word", "LAST: ") + lt, font=ANT(30), fill=(255, 255, 255), stroke_width=2, stroke_fill=DARK)
        if alpha < 1: lay.putalpha(lay.getchannel("A").point(lambda v: int(v * alpha)))
        im.paste(lay, (0, int(y) - OY), lay)
    # awards so far
    if k >= 0:
        n = sum(len(AWARD.get(yy, [])) for yy in YEARS[:k + 1]); t3 = CFG["counter"].format(n=n); f3 = ANT(34); w3 = d.textlength(t3, font=f3)
        if not (k >= 0 and YEARS[k] in GAPS): d.text(((W - w3) / 2, 288), t3, font=f3, fill=(255, 255, 255), stroke_width=2, stroke_fill=DARK)
    if T >= T_FINAL: final_card(im, ease((T - T_FINAL) / 0.45))
    for tf in T_FOLLOW:                      # rides right to left through the empty strip above the counter
        u = T - tf
        if -0.9 < u < 0.9: im.paste(FTILE, (int(W / 2 - FTILE.width / 2 - u * 900), FOLLOW_Y - FTILE.height // 2), FTILE)
        kit.paste_at(im, FBUTTON, kit.button_scale(T, tf), W / 2 + 330, FOLLOW_Y)
    if T < T_FINAL: kit.paste_popup(im, DISCORD, kit.popup_scale(T, T_DISCORD, kit.POP_HOLD + 0.4), 1150)
    return im

def final_card(im, u):
    card = Image.new("RGBA", (900, 640), (0, 0, 0, 0)); c = ImageDraw.Draw(card)
    c.rounded_rectangle([0, 0, 899, 639], radius=48, fill=(14, 40, 26, 250), outline=GOLD + (255,), width=8)
    def ct(y, t, f, col): tw = c.textlength(t, font=f); c.text(((900 - tw) / 2, y), t, font=f, fill=(255, 255, 255), stroke_width=3, stroke_fill=DARK)
    ct(40, CFG.get("final_head", "ALL TIME TOP 3"), ANT(44), GOLD)
    for i, (who, n) in enumerate(TOP[:3]):
        ct(110 + i * 118, f"{i + 1}. {NAME[who]} {n}", ANT(92 if i == 0 else 76), CREAM if i else GOLD)
    ct(500, CFG.get("final_ask", "WHO'S NEXT? COMMENT"), ANT(42), (190, 205, 190))
    sc = 0.85 + 0.15 * u; card = card.resize((int(900 * sc), int(640 * sc)), Image.LANCZOS)
    if u < 1: card.putalpha(card.getchannel("A").point(lambda v: int(v * u)))
    im.paste(card, (int(W / 2 - card.width / 2), int(1060 - card.height / 2)), card)

FTILE = kit.follow_tile(FA + "LuckiestGuy.ttf"); FBUTTON = kit.follow_button(FA + "LuckiestGuy.ttf"); FOLLOW_Y = 1565; DISCORD = kit.discord_card(FA + "LuckiestGuy.ttf")
_DC = None
def discord_card():
    global _DC
    if _DC: return _DC
    w0, h0 = 860, 610
    card = Image.new("RGBA", (w0, h0), (0, 0, 0, 0)); d = ImageDraw.Draw(card)
    d.rounded_rectangle([0, 0, w0 - 1, h0 - 1], radius=52, fill=(88, 101, 242, 255), outline=(255, 255, 255, 255), width=8)
    def ct(y, t, f, col=(255, 255, 255), sw=4):
        tw = d.textlength(t, font=f); d.text(((w0 - tw) / 2, y), t, font=f, fill=col, stroke_width=sw, stroke_fill=(30, 33, 90))
    ct(52, "KNOWITBALL DISCORD", LG(38), (255, 226, 0)); ct(116, "DISCUSS THE GAME", LG(84)); ct(210, "WITH US", LG(84))
    t = "+ JOIN THE CLOSED BETA"; fm = LG(50); tw = d.textlength(t, font=fm)
    d.rounded_rectangle([(w0 - tw) / 2 - 34, 330, (w0 + tw) / 2 + 34, 410], radius=22, fill=(255, 226, 0, 255)); d.text(((w0 - tw) / 2, 342), t, font=fm, fill=(30, 33, 90))
    t = "LINK IN BIO"; tw = d.textlength(t, font=fm); x = (w0 - tw) / 2 - 30
    d.text((x, 470), t, font=fm, fill=(255, 255, 255), stroke_width=4, stroke_fill=(30, 33, 90)); ax = x + tw + 34
    d.polygon([(ax, 506), (ax + 22, 476), (ax + 44, 506)], fill=(255, 226, 0)); d.rectangle([ax + 15, 504, ax + 29, 526], fill=(255, 226, 0))
    _DC = card; return card

# ---------------------------------------------------------------- sound (same family as the every-game template)
SR = 44100
def load(name):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f"{T_DIR}/sfx/{name}.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).copy(); i = int(np.argmax(np.abs(a) > 0.02 * np.abs(a).max()))
    a = a[max(0, i - 40):]; return a / (np.abs(a).max() + 1e-9)

def marimba(freq, dur=0.9, bright=1.0):
    """A struck wooden bar: the bar's own overtones (x1, x3.93, x9.2) with their decay times, a 2 ms mallet click."""
    t = np.arange(int(dur * SR)) / SR
    x = (np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.42) + 0.32 * bright * np.sin(2 * np.pi * freq * 3.93 * t) * np.exp(-t / 0.09)
         + 0.08 * bright * np.sin(2 * np.pi * freq * 9.2 * t) * np.exp(-t / 0.03))
    ck = np.random.default_rng(int(freq)).standard_normal(int(0.002 * SR)) * 0.15 * bright; x[:len(ck)] += ck * np.linspace(1, 0, len(ck))
    x *= np.minimum(1, t / 0.0015); return (x / np.abs(x).max()).astype(np.float32)

def sound_events():
    """Harry 6 Dec: drums that fit a beat, not piano. One year = one beat (DT), so the hits are the rhythm:
      award that makes or keeps a leader -> kick + snare;  rank 2-3 -> snare;  rank 4-5 -> clap;  lower -> kick
      a soft closed hi-hat on every off-beat;  new leader -> crash;  final card -> crash + kick + snare;
      pop-ups -> two quick snares."""
    ev = []
    for k, y in enumerate(YEARS):
        t = T0 + k * DT
        for who, _ in AWARD.get(y, []):
            r = STATES[k]["order"].index(who)
            if r == 0: ev += [(t, "K", 0.8, f"{y}: {NAME[who]} leads"), (t, "S", 0.75, "")]
            elif r <= 2: ev.append((t, "S", 0.7, f"{y}: {NAME[who]} rank {r + 1}"))
            elif r <= 4: ev.append((t, "C", 0.6, f"{y}: {NAME[who]} rank {r + 1}"))
            else: ev.append((t, "K", 0.7, f"{y}: {NAME[who]} rank {r + 1}"))
        ev.append((t + DT / 2, "H", 0.22, ""))
    for k in LEAD_CHANGES: ev.append((T0 + k * DT, "CR", 0.5, f"{YEARS[k]}: new leader {NAME[STATES[k]['order'][0]]}"))
    ev += [(T_FINAL, "CR", 0.6, "final card"), (T_FINAL, "K", 0.9, ""), (T_FINAL, "S", 0.6, "")]
    for tp in T_FOLLOW: ev += [(tp, "CB", 0.55, "follow"), (tp + DT / 2, "CB", 0.35, "")]
    ev += [(T_DISCORD, "S", 0.5, "discord pop-up"), (T_DISCORD + 0.07, "S", 0.6, "")]
    return sorted(ev, key=lambda e: e[0])

def mix(path):
    mixb = np.zeros(int(TOTAL * SR) + 2 * SR, np.float32)
    HITS = {"K": kit.kick(), "S": kit.snare(), "C": kit.clap(), "H": kit.hat(), "CR": kit.crash(), "CB": kit.cowbell()}
    for t, n, g, _ in sound_events():
        a = HITS[n]; i = int(t * SR)
        if i < len(mixb): mixb[i:i + len(a)] += g * a[:len(mixb) - i]
    mixb = kit.room(mixb)[:int(TOTAL * SR)]; mixb /= max(1e-6, np.abs(mixb).max()) / 0.89
    import wave
    w = wave.open(path, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mixb * 32767).astype(np.int16).tobytes()); w.close()

def save(i): shot(i / FPS).save(f"{FR}/f{i:05d}.jpg", quality=97)

def main():
    os.makedirs(WK, exist_ok=True)
    if "--still" in sys.argv:
        for T in map(float, sys.argv[sys.argv.index("--still") + 1:]): shot(T).save(f"{WK}/still_{T:05.1f}.jpg", quality=90)
        return
    if "--events" in sys.argv:
        for e in sound_events():
            if e[3]: print(f"{e[0]:6.2f}  {e[1]:2s}  {e[3]}")
        return
    from multiprocessing import Pool
    shutil.rmtree(FR, ignore_errors=True); os.makedirs(FR)
    with Pool(6) as p: p.map(save, range(int(TOTAL * FPS)), chunksize=30)
    mix(WK + "/sfx.wav")
    out = D + f"/knowitball-{CFG['id']}.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg", "-i", WK + "/sfx.wav",
                    # sparse clicks: loudnorm under-shoots, so mono to both sides, a fixed gain and a peak limit (about -18 LUFS, peak -1.3 dB)
                    "-af", "pan=stereo|c0=c0|c1=c0,loudnorm=I=-15:TP=-1.5",
                    "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-tune", "animation", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-t", str(TOTAL), "-movflags", "+faststart", out], check=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(round(T_YEARS_END * 0.7, 1)), "-i", out, "-frames:v", "1", D + "/cover.jpg"], check=True)
    print(out, "years end", round(T_YEARS_END, 1), "final", round(T_FINAL, 1), "follow", T_FOLLOW, "discord", round(T_DISCORD, 1), "total", round(TOTAL, 1))

if __name__ == "__main__":
    main()
