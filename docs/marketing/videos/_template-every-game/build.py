# TEMPLATE: "Every <A> v <B> game ever" (Harry 6 Dec 2026: "make sure we are templating each video so we can just
# swap out clubs"). One builder, one config per video. Started as v23 (142k in the US), then v27/v28.
#
# New video:
#   1. python3 docs/marketing/videos/_template-every-game/fetch_h2h.py --a "Arsenal,Woolwich Arsenal" \
#        --b "Tottenham Hotspur,Tottenham" --country england --out docs/marketing/videos/vNN-.../data/h2h.csv
#   2. copy a config.json from an existing video (e.g. v28-every-arsenal-spurs/config.json) and change it
#   3. python3 docs/marketing/videos/_template-every-game/build.py docs/marketing/videos/vNN-.../config.json
#   Optional: --still 10 30 50 (stills only), LOOK=pitch|gradient|stripes.
import csv, os, sys, math, subprocess, shutil, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter
T_DIR = os.path.dirname(os.path.abspath(__file__))
_CFG_PATH = next((x for x in sys.argv[1:] if x.endswith(".json")), None)
if _CFG_PATH is None: sys.exit("usage: build.py <video>/config.json [--still T ...]")
CFG = json.load(open(_CFG_PATH)); D = os.path.dirname(os.path.abspath(_CFG_PATH))
REPO = os.path.abspath(T_DIR + "/../../../..")
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
WK = REPO + "/.recordings/" + CFG["id"]; FR = WK + "/frames"
W, H, FPS = 1080, 1920, 30
CREAM = (244, 236, 214); DARK = (14, 44, 28); GOLD = (236, 192, 74); RED = tuple(CFG["a"]["colour"]); SKY = tuple(CFG["b"]["colour"])   # team A colour, team B colour (names kept from v23)
GREEN_A = (40, 88, 60); GREEN_B = (35, 79, 54)
F = lambda n, s: ImageFont.truetype(FA + n, s)
ANT = lambda s: F("Anton.ttf", s); LG = lambda s: F("LuckiestGuy.ttf", s)

games = list(csv.DictReader(open(D + "/" + CFG["data"])))
for g in games:
    u = g["home"] == CFG["a"]["data_name"]; a, b = int(g["home_goals"]), int(g["away_goals"])
    g["us"], g["them"] = (a, b) if u else (b, a)
    g["res"] = "W" if g["us"] > g["them"] else ("D" if g["us"] == g["them"] else "L")
    g["score"] = f"{a}-{b}"; g["uhome"] = u; g["year"] = g["date"][:4]
    g["tag"] = {"FA Cup": "FA CUP", "League Cup": "LEAGUE CUP"}.get(g["competition"], "")
def _big(res):
    c = [g for g in games if g["res"] == res]; return max(c, key=lambda g: (abs(g["us"] - g["them"]), g["date"]))["date"]
for _d in (_big("W"), _big("L")):
    for g in games:
        if g["date"] == _d: g["tag"] = "BIGGEST WIN"
assert len(games) == CFG["games"], (len(games), CFG["games"])   # the count checked against a second source

# timing: slow start, faster middle, each game lands at t_i
T0 = 1.0; t = T0; land = []
for i in range(len(games)):
    land.append(t); t += 0.6 if i < 5 else (0.4 if i < 15 else 0.245)
T_END_GAMES = t + 0.6
T_TODAY = T_END_GAMES + 2.4; T_POP = T_TODAY + 2.6; TOTAL = T_POP + 3.0

LOOK = os.environ.get("LOOK", CFG.get("look", "gradient"))   # picked 6 Dec: the tiles stand out more than on the pitch
def bg():
    if LOOK == "pitch": return bg_pitch()
    if LOOK == "gradient": return bg_grad()
    return bg_stripes()
def bg_grad():
    """Harry 6 Dec: the gradient idea from the original, green into a contrasting colour (deep plum)."""
    import numpy as np
    y = np.linspace(0, 1, H)[:, None, None]
    top = np.array([12, 46, 30]); mid = np.array([22, 38, 52]); bot = np.array([58, 18, 60])
    col = np.where(y < 0.45, top + (mid - top) * (y / 0.45), mid + (bot - mid) * ((y - 0.45) / 0.55))
    im = Image.fromarray(np.broadcast_to(col, (H, W, 3)).astype("uint8"))
    glow = Image.new("L", (W, H), 0); ImageDraw.Draw(glow).ellipse([-200, H * 0.55, W + 200, H * 1.25], fill=90)
    glow = glow.filter(ImageFilter.GaussianBlur(180))
    return Image.composite(Image.new("RGB", (W, H), (120, 40, 110)), im, glow)
def bg_pitch():
    """Harry 6 Dec: "more of a pitch look". Mown bands across the pitch plus faint white markings, dark at the edges."""
    im = Image.new("RGB", (W, H), GREEN_A); d = ImageDraw.Draw(im)
    for y in range(0, H, 160):
        if (y // 160) % 2: d.rectangle([0, y, W, y + 159], fill=GREEN_B)
    m = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dm = ImageDraw.Draw(m); L = (255, 255, 255, 46); lw = 6
    dm.rectangle([60, 40, W - 60, H - 40], outline=L, width=lw)
    dm.line([60, H / 2, W - 60, H / 2], fill=L, width=lw); dm.ellipse([W / 2 - 170, H / 2 - 170, W / 2 + 170, H / 2 + 170], outline=L, width=lw)
    dm.ellipse([W / 2 - 9, H / 2 - 9, W / 2 + 9, H / 2 + 9], fill=L)
    for top in (True, False):
        y0 = 40 if top else H - 40; s = 1 if top else -1
        dm.rectangle(sorted([(W / 2 - 330, y0), (W / 2 + 330, y0 + s * 300)]), outline=L, width=lw) if False else None
        dm.line([W / 2 - 330, y0, W / 2 - 330, y0 + s * 300], fill=L, width=lw); dm.line([W / 2 + 330, y0, W / 2 + 330, y0 + s * 300], fill=L, width=lw)
        dm.line([W / 2 - 330, y0 + s * 300, W / 2 + 330, y0 + s * 300], fill=L, width=lw)
        dm.line([W / 2 - 150, y0, W / 2 - 150, y0 + s * 110], fill=L, width=lw); dm.line([W / 2 + 150, y0, W / 2 + 150, y0 + s * 110], fill=L, width=lw)
        dm.line([W / 2 - 150, y0 + s * 110, W / 2 + 150, y0 + s * 110], fill=L, width=lw)
        dm.ellipse([W / 2 - 8, y0 + s * 210 - 8, W / 2 + 8, y0 + s * 210 + 8], fill=L)
        bb = [W / 2 - 170, y0 + s * 210 - 170, W / 2 + 170, y0 + s * 210 + 170]
        dm.arc(bb, 30 if top else 210, 150 if top else 330, fill=L, width=lw)
    im = im.convert("RGBA"); im.alpha_composite(m); im = im.convert("RGB")
    v = Image.new("L", (W, H), 0); dv = ImageDraw.Draw(v)
    dv.ellipse([-300, -200, W + 300, H + 200], fill=255); v = v.filter(ImageFilter.GaussianBlur(160))
    return Image.composite(im, Image.new("RGB", (W, H), (12, 34, 22)), v)
def bg_stripes():
    im = Image.new("RGB", (W, H), GREEN_A); d = ImageDraw.Draw(im)
    for x in range(0, W, 180):
        if (x // 180) % 2: d.rectangle([x, 0, x + 179, H], fill=GREEN_B)
    v = Image.new("L", (W, H), 0); dv = ImageDraw.Draw(v)
    dv.ellipse([-300, -200, W + 300, H + 200], fill=255); v = v.filter(ImageFilter.GaussianBlur(160))
    dark = Image.new("RGB", (W, H), (12, 34, 22)); return Image.composite(im, dark, v)
BG = bg()

def italic(text, font, fill, shadow=DARK, sw=6, shear=0.18):
    """Cream italic lettering with a dark offset shadow, like the Knowitball banner wordmark."""
    tw = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(text, font=font)) + 60
    th = font.size + 40
    lay = Image.new("RGBA", (tw, th), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.text((24, 14), text, font=font, fill=shadow + (255,), stroke_width=sw, stroke_fill=shadow + (255,))
    d.text((16, 6), text, font=font, fill=fill + (255,), stroke_width=sw, stroke_fill=shadow + (255,))
    return lay.transform((tw + int(th * shear), th), Image.AFFINE, (1, shear, -th * shear, 0, 1, 0), Image.BICUBIC)

def paste_c(im, lay, cx, y):
    im.paste(lay, (int(cx - lay.width / 2), int(y)), lay)

HEAD1 = italic(CFG["title1"], ANT(CFG.get("title_size", 84)), CREAM); HEAD2 = italic(CFG["title2"], ANT(CFG.get("title_size", 84)), GOLD)
# sizes taken from the reference frame (540x960) doubled: boxes 340x324 at y 236, tiles 340x110, rows 122 apart
COLS = [(CFG["a"]["short"] + " WINS", RED, 180, "A"), ("DRAWS", CREAM, 540, "="), (CFG["b"]["short"] + " WINS", SKY, 900, "B")]
TW, TH, ROW = 340, 110, 122
BOX_Y, BOX_H = 268, 330
LIST_TOP = BOX_Y + BOX_H + 24          # tiles fade out under the boxes
ENTRY_Y = 1690                         # the newest tile lands here

# real badges (Harry 5 Dec, RUL-KIB-011), from club_logos -> our own Supabase storage, cached outside the repo
BADGE_FILES = {"A": WK + "/badges/a.png", "B": WK + "/badges/b.png"}
def _fetch_badges():   # from our own club-logos store (RUL-KIB-011), cached outside the repo
    os.makedirs(WK + "/badges", exist_ok=True)
    for k, t in (("A", CFG["a"]), ("B", CFG["b"])):
        if not os.path.exists(BADGE_FILES[k]):
            subprocess.run(["curl", "-sf", "-o", BADGE_FILES[k], "https://cagkgfketucousksgtbk.supabase.co/storage/v1/object/public/tierlist-images/club-logos/" + t["logo"] + ".png"], check=True)
_fetch_badges()
_BADGES = {}
def badge(im, cx, cy, r, code):
    key = (code, r)
    if key not in _BADGES:
        b = Image.open(BADGE_FILES[code]).convert("RGBA"); s = int(r * 2 * 0.82)
        k = s / max(b.size); b = b.resize((max(1, int(b.width * k)), max(1, int(b.height * k))), Image.LANCZOS)
        lay = Image.new("RGBA", (2 * r + 2, 2 * r + 2), (0, 0, 0, 0)); dd = ImageDraw.Draw(lay)
        dd.ellipse([1, 1, 2 * r, 2 * r], fill=CREAM + (255,), outline=(RED if code == "A" else SKY) + (255,), width=max(3, r // 9))
        lay.paste(b, (r + 1 - b.width // 2, r + 1 - b.height // 2), b); _BADGES[key] = lay
    lay = _BADGES[key]; im.paste(lay, (int(cx - r - 1), int(cy - r - 1)), lay)

def disc(d, cx, cy, r, col, txt):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col, outline=CREAM, width=max(2, r // 10))
    f = ANT(int(r * 0.78)); w = d.textlength(txt, font=f)
    d.text((cx - w / 2, cy - r * 0.62), txt, font=f, fill=(255, 255, 255) if col != CREAM else DARK)

def tile(g):
    lay = Image.new("RGBA", (TW, TH), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    hl = g["tag"] == "BIGGEST WIN"
    edge = GOLD if hl else {"W": RED, "D": CREAM, "L": SKY}[g["res"]]
    d.rounded_rectangle([0, 0, TW - 1, TH - 1], radius=20, fill=(16, 48, 31, 240), outline=edge + (255,), width=4)
    yr = g["year"] + ("  " + g["tag"] if g["tag"] else ""); f = ANT(24 if not g["tag"] else 20); w = d.textlength(yr, font=f)
    d.text(((TW - w) / 2, 6), yr, font=f, fill=GOLD if hl else (225, 205, 140))
    hc, ac = (RED, SKY) if g["uhome"] else (SKY, RED); hcode, acode = ("A", "B") if g["uhome"] else ("B", "A")
    badge(lay, 52, 70, 30, hcode); badge(lay, TW - 52, 70, 30, acode)
    s = g["score"].replace("-", "–"); fs = ANT(64); w = d.textlength(s, font=fs)
    d.text(((TW - w) / 2, 30), s, font=fs, fill=CREAM)
    return lay
TILES = None

def crown(d, cx, y):
    d.polygon([(cx - 40, y + 34), (cx - 40, y), (cx - 20, y + 18), (cx, y - 8), (cx + 20, y + 18), (cx + 40, y), (cx + 40, y + 34)], fill=GOLD, outline=DARK)

def ease(u): u = min(max(u, 0), 1); return 1 - (1 - u) ** 3

def frame(T):
    global TILES
    if TILES is None: TILES = [tile(g) for g in games]
    im = BG.copy(); d = ImageDraw.Draw(im)
    done = [g for g, tl in zip(games, land) if tl <= T]
    # the list: game i on row i, scrolled so the newest sits at ENTRY_Y
    k = sum(1 for tl in land if tl <= T)
    if k:
        tl = land[k - 1]; prev = (k - 2) * ROW if k > 1 else (k - 1) * ROW
        scroll = prev + ((k - 1) * ROW - prev) * ease((T - tl) / 0.25)
    else: scroll = 0
    for i, (g, tl) in enumerate(zip(games, land)):
        if tl > T: break
        y = ENTRY_Y + i * ROW - scroll
        if y < LIST_TOP - TH or y > H: continue
        u = ease((T - tl) / 0.18); sc = 0.8 + 0.2 * u
        lay = TILES[i] if sc >= 0.999 else TILES[i].resize((int(TW * sc), int(TH * sc)), Image.LANCZOS)
        a = u * min(1.0, max(0.0, (y - LIST_TOP + TH) / 140))
        if a < 1: lay = lay.copy(); lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a)))
        cx = {"W": 180, "D": 540, "L": 900}[g["res"]]
        im.paste(lay, (int(cx - lay.width / 2), int(y + (TH - lay.height) / 2)), lay)
    # header on top of the list
    top = BG.crop((0, 0, W, LIST_TOP - 10)); im.paste(top, (0, 0))
    paste_c(im, HEAD1, W / 2, 10); paste_c(im, HEAD2, W / 2, 104)
    n = {"W": 0, "D": 0, "L": 0}
    for g in done: n[g["res"]] += 1
    lead = max(n, key=n.get) if done else None
    if lead and list(n.values()).count(n[lead]) > 1: lead = None
    for (lab, col, cx, code), kk in zip(COLS, "WDL"):
        x0 = cx - 170
        d.rounded_rectangle([x0, BOX_Y, x0 + 340, BOX_Y + BOX_H], radius=28, fill=(14, 40, 26), outline=(GOLD if lead == kk else (62, 112, 82)), width=7 if lead == kk else 3)
        if code == "=":
            for yy in (BOX_Y + 62, BOX_Y + 96): d.rounded_rectangle([cx - 46, yy, cx + 46, yy + 20], radius=6, fill=CREAM)
        else: badge(im, cx, BOX_Y + 82, 60, code)
        fl = ANT(30); w = d.textlength(lab, font=fl); d.text((cx - w / 2, BOX_Y + 152), lab, font=fl, fill=(215, 225, 215))
        num = str(n[kk]); fn = ANT(124); w = d.textlength(num, font=fn); d.text((cx - w / 2, BOX_Y + 178), num, font=fn, fill=GOLD if lead == kk else CREAM)
        if lead == kk: crown(d, cx, BOX_Y - 44)
    if T >= T_END_GAMES:
        _m = sum(g['res']=='W' for g in games) - sum(g['res']=='L' for g in games)
        txt = (f"{CFG['a']['short'] if _m > 0 else CFG['b']['short']} LEAD BY {abs(_m)} WIN" + ("S" if abs(_m) != 1 else "")) if _m else "DEAD LEVEL"; fp = ANT(56); w = d.textlength(txt, font=fp); cy = LIST_TOP + 20
        d.rounded_rectangle([(W - w) / 2 - 34, cy - 8, (W + w) / 2 + 34, cy + 82], radius=44, fill=GOLD, outline=DARK, width=4)
        d.text(((W - w) / 2, cy), txt, font=fp, fill=DARK)
    if T >= T_TODAY:
        u = ease((T - T_TODAY) / 0.3)
        card = Image.new("RGBA", (900, 520), (0, 0, 0, 0)); c = ImageDraw.Draw(card)
        c.rounded_rectangle([0, 0, 899, 519], radius=48, fill=(14, 40, 26, 250), outline=GOLD + (255,), width=8)
        def ct(y, t, f, colr): tw = c.textlength(t, font=f); c.text(((900 - tw) / 2, y), t, font=f, fill=colr)
        ct(40, CFG.get("next_line", "THE NEXT ONE"), ANT(46), GOLD); ct(110, f"GAME {len(games) + 1}", ANT(170), CREAM)
        ct(330, "WHICH COLUMN GETS IT?", ANT(60), CREAM); ct(420, "COMMENT YOUR SCORE", ANT(46), (190, 205, 190))
        sc = 1.25 - 0.25 * u
        card = card.resize((int(900 * sc), int(520 * sc)), Image.LANCZOS)
        if u < 1: card.putalpha(card.getchannel("A").point(lambda v: int(v * u)))
        im.paste(card, (int(W / 2 - card.width / 2), int(1180 - card.height / 2)), card)
    if T >= T_POP:
        u = min(1.0, (T - T_POP) / 0.27); s = 0.55 + 0.6 * u / 0.75 if u < 0.75 else 1.0 + 0.1 * (1 - (u - 0.75) / 0.25)
        pop = discord_card(); pc = pop.resize((max(1, int(pop.width * s)), max(1, int(pop.height * s))), Image.LANCZOS)
        im.paste(pc, (int(W / 2 - pc.width / 2), int(1180 - pc.height / 2)), pc)
    return im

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

def main():
    import sys
    from multiprocessing import Pool
    shutil.rmtree(FR, ignore_errors=True); os.makedirs(FR)
    n = int(TOTAL * FPS)
    if "--still" in sys.argv:
        for T in map(float, sys.argv[sys.argv.index("--still") + 1:]): frame(T).save(f"{WK}/still_{T:05.1f}.jpg", quality=90)
        return
    with Pool(6) as p: p.map(save, range(n), chunksize=30)
    out = D + f"/knowitball-{CFG['id']}.mp4"
    wav = WK + "/sfx_mix.wav"; mix_sfx(wav)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg", "-i", wav,
                    "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "160k", "-t", str(TOTAL), "-movflags", "+faststart", out], check=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(T_END_GAMES + 1), "-i", out, "-frames:v", "1", D + "/cover.jpg"], check=True)
    print(out, "games end", round(T_END_GAMES, 1), "today card", round(T_TODAY, 1), "pop", round(T_POP, 1))

SFX_LOG = []
def marimba(freq, dur=0.9, bright=1.0, sr=44100):
    """A struck wooden bar (marimba), made in numpy: the bar's own overtones (x1, x3.93, x9.2) with their real
    decay times, a 2 ms mallet click. A real instrument, so it keeps to RUL-KIB-010 (no whooshes or risers)."""
    import numpy as np
    t = np.arange(int(dur * sr)) / sr
    x = (np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.42)
         + 0.32 * bright * np.sin(2 * np.pi * freq * 3.93 * t) * np.exp(-t / 0.09)
         + 0.08 * bright * np.sin(2 * np.pi * freq * 9.2 * t) * np.exp(-t / 0.03))
    click = np.random.default_rng(int(freq)).standard_normal(int(0.002 * sr)) * 0.15 * bright
    x[:len(click)] += click * np.linspace(1, 0, len(click))
    x *= np.minimum(1, t / 0.0015)
    return (x / np.abs(x).max()).astype(np.float32)

SFX_LOG = []
def mix_sfx(path):
    """Harry 6 Dec: "the sounds aren't addictive enough, needs to be nice to listen to, each result should have a
    slightly different tone (win, draw, loss)". Every result is a marimba note in one key (G major pentatonic), so
    any run of results is a tune, never a clash:
      team A win -> bright high notes that climb with each win in a row (a streak sounds like it is building)
      draw       -> one soft middle note, the same every time (a shrug)
      team B win -> darker low notes that step DOWN with each win in a row
      gold tile  -> a quick three-note chord + the stamp;  lead pill -> the full chord + stamp
      next-game card -> stamp;  Discord card -> a card slapped on a table
    A light room echo (three short delays) glues the notes together."""
    import numpy as np, wave
    def load(n, start=0.0):
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f"{T_DIR}/sfx/{n}.mp3", "-ss", str(start), "-ac", "1", "-ar", "44100", "-f", "s16le", "-"], capture_output=True, check=True).stdout
        return np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    stamp, card = load("stamp", 0.025), load("card", 0.17)
    sr = 44100; out = np.zeros(int(TOTAL * sr) + 2 * sr, np.float32)
    def put(x, t, g):
        i = int(t * sr); out[i:i + len(x)] += x[:len(out) - i] * g
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    UP = [79, 81, 83, 86, 88, 91]        # G5 A5 B5 D6 E6 G6: team A, climbing
    DOWN = [64, 62, 59, 57, 55, 52]      # E4 D4 B3 A3 G3 E3: team B, falling
    DRAW = 74                            # D5
    notes = {}
    def note(m, bright):
        if (m, bright) not in notes: notes[(m, bright)] = marimba(hz(m), bright=bright)
        return notes[(m, bright)]
    streak, last = 0, None
    for i, (g, tl) in enumerate(zip(games, land)):
        r = g["res"]; streak = streak + 1 if r == last else 0; last = r
        hl = g["tag"] == "BIGGEST WIN"
        if r == "W": m, b, gain = UP[min(streak, len(UP) - 1)], 1.0, 0.55
        elif r == "L": m, b, gain = DOWN[min(streak, len(DOWN) - 1)], 0.7, 0.62
        else: m, b, gain = DRAW, 0.45, 0.42
        put(note(m, b), tl, gain); SFX_LOG.append((tl, "note", g["date"] + " " + r))
        if hl:
            base = 79 if r == "W" else 55
            for k, step in enumerate((0, 4, 7)): put(note(base + step, 1.0), tl + 0.06 * k, 0.4)
            put(stamp, tl, 0.6)
    for k, m in enumerate((67, 71, 74, 79, 83)): put(note(m, 1.0), T_END_GAMES + 0.07 * k, 0.45)
    put(stamp, T_END_GAMES, 0.7); put(stamp, T_TODAY, 0.8); put(card, T_POP, 0.9)
    dry = out.copy()
    for dly, g in ((0.037, 0.22), (0.053, 0.16), (0.089, 0.12), (0.141, 0.08)):
        k = int(dly * sr); out[k:] += dry[:-k] * g
    out = out[:int(TOTAL * sr)]; out /= max(1e-6, np.abs(out).max()) / 0.89
    w = wave.open(path + ".raw.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", path + ".raw.wav", "-af", "loudnorm=I=-15:TP=-1.5", "-ar", "44100", "-ac", "2", path], check=True)

def save(i): frame(i / FPS).save(f"{FR}/f{i:05d}.jpg", quality=90)

if __name__ == "__main__":
    main()
