# v28 "Every Arsenal v Spurs league game ever" (Harry 6 Dec: "it's Arsenal vs SPURS"; v27 was Chelsea by mistake)
# was: v27 "Every Arsenal v Chelsea league game ever" (Harry 6 Dec 2026: the v23 format, Knowitball colours, slightly
# different sounds). Built from v23's build.py. Data: data/h2h_league.csv, 179 league games 1907-2026 from
# engsoccerdata (jalapic, to Mar 2025) + football-data.co.uk (2022/23 and later); totals checked against
# Wikipedia's North London derby table (league): 178 games, Arsenal 75, draws 48, Spurs 55.
#   python3 build.py  ->  knowitball-v28-every-arsenal-spurs.mp4
import csv, os, math, subprocess, shutil
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(D + "/../../../..")
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
WK = REPO + "/.recordings/v28"; FR = WK + "/frames"
W, H, FPS = 1080, 1920, 30
CREAM = (244, 236, 214); DARK = (14, 44, 28); GOLD = (236, 192, 74); RED = (214, 38, 30); SKY = (236, 240, 248)   # Arsenal red, Spurs white
GREEN_A = (40, 88, 60); GREEN_B = (35, 79, 54)
F = lambda n, s: ImageFont.truetype(FA + n, s)
ANT = lambda s: F("Anton.ttf", s); LG = lambda s: F("LuckiestGuy.ttf", s)

games = list(csv.DictReader(open(D + "/data/h2h_league.csv")))
for g in games:
    u = g["home"] == "Arsenal"; a, b = int(g["home_goals"]), int(g["away_goals"])
    g["us"], g["them"] = (a, b) if u else (b, a)
    g["res"] = "W" if g["us"] > g["them"] else ("D" if g["us"] == g["them"] else "L")
    g["score"] = f"{a}-{b}"; g["uhome"] = u; g["year"] = g["date"][:4]
    g["tag"] = {"FA Cup": "FA CUP", "League Cup": "LEAGUE CUP"}.get(g["competition"], "")
def _big(res):
    c = [g for g in games if g["res"] == res]; return max(c, key=lambda g: (abs(g["us"] - g["them"]), g["date"]))["date"]
for _d in (_big("W"), _big("L")):
    for g in games:
        if g["date"] == _d: g["tag"] = "BIGGEST WIN"
assert len(games) == 178

# timing: slow start, faster middle, each game lands at t_i
T0 = 1.0; t = T0; land = []
for i in range(len(games)):
    land.append(t); t += 0.6 if i < 5 else (0.4 if i < 15 else 0.245)
T_END_GAMES = t + 0.6
T_TODAY = T_END_GAMES + 2.4; T_POP = T_TODAY + 2.6; TOTAL = T_POP + 3.0

LOOK = os.environ.get("LOOK", "gradient")   # picked 6 Dec: the tiles stand out more than on the pitch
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

HEAD1 = italic("EVERY ARSENAL v SPURS", ANT(84), CREAM); HEAD2 = italic("LEAGUE GAME EVER", ANT(84), GOLD)
# sizes taken from the reference frame (540x960) doubled: boxes 340x324 at y 236, tiles 340x110, rows 122 apart
COLS = [("ARSENAL WINS", RED, 180, "ARS"), ("DRAWS", CREAM, 540, "="), ("SPURS WINS", SKY, 900, "TOT")]
TW, TH, ROW = 340, 110, 122
BOX_Y, BOX_H = 268, 330
LIST_TOP = BOX_Y + BOX_H + 24          # tiles fade out under the boxes
ENTRY_Y = 1690                         # the newest tile lands here

# real badges (Harry 5 Dec, RUL-KIB-011), from club_logos -> our own Supabase storage, cached outside the repo
BADGE_FILES = {"ARS": WK + "/badges/arsenal.png", "TOT": WK + "/badges/tottenham.png"}
_BADGES = {}
def badge(im, cx, cy, r, code):
    key = (code, r)
    if key not in _BADGES:
        b = Image.open(BADGE_FILES[code]).convert("RGBA"); s = int(r * 2 * 0.82)
        k = s / max(b.size); b = b.resize((max(1, int(b.width * k)), max(1, int(b.height * k))), Image.LANCZOS)
        lay = Image.new("RGBA", (2 * r + 2, 2 * r + 2), (0, 0, 0, 0)); dd = ImageDraw.Draw(lay)
        dd.ellipse([1, 1, 2 * r, 2 * r], fill=CREAM + (255,), outline=(RED if code == "ARS" else SKY) + (255,), width=max(3, r // 9))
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
    hc, ac = (RED, SKY) if g["uhome"] else (SKY, RED); hcode, acode = ("ARS", "TOT") if g["uhome"] else ("TOT", "ARS")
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
        txt = f"ARSENAL LEAD BY {sum(g['res']=='W' for g in games) - sum(g['res']=='L' for g in games)} WINS"; fp = ANT(56); w = d.textlength(txt, font=fp); cy = LIST_TOP + 20
        d.rounded_rectangle([(W - w) / 2 - 34, cy - 8, (W + w) / 2 + 34, cy + 82], radius=44, fill=GOLD, outline=DARK, width=4)
        d.text(((W - w) / 2, cy), txt, font=fp, fill=DARK)
    if T >= T_TODAY:
        u = ease((T - T_TODAY) / 0.3)
        card = Image.new("RGBA", (900, 520), (0, 0, 0, 0)); c = ImageDraw.Draw(card)
        c.rounded_rectangle([0, 0, 899, 519], radius=48, fill=(14, 40, 26, 250), outline=GOLD + (255,), width=8)
        def ct(y, t, f, colr): tw = c.textlength(t, font=f); c.text(((900 - tw) / 2, y), t, font=f, fill=colr)
        ct(40, "THE NEXT ONE", ANT(46), GOLD); ct(110, "GAME 179", ANT(170), CREAM)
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
    out = D + "/knowitball-v28-every-arsenal-spurs.mp4"
    wav = WK + "/sfx_mix.wav"; mix_sfx(wav)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg", "-i", wav,
                    "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "160k", "-t", str(TOTAL), "-movflags", "+faststart", out], check=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(T_END_GAMES + 1), "-i", out, "-frames:v", "1", D + "/cover.jpg"], check=True)
    print(out, "games end", round(T_END_GAMES, 1), "today card", round(T_TODAY, 1), "pop", round(T_POP, 1))

SFX_LOG = []
def mix_sfx(path):
    """No music (Harry 5 Dec: "don't need background music but addictive sound effects as it's coming").
    Every sound belongs to something landing on screen (RUL-KIB-010):
      a result tile lands  -> a domino clacked onto a table, pitched by column (United low, draws middle,
                              Coventry high) and rising a little through the video so it builds
      a gold tile lands, the gold pill, the GAME 85 card -> a rubber stamp
      the Discord card     -> a playing card slapped onto a table"""
    import numpy as np, wave
    def load(n, start=0.0):
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f"{D}/sfx/{n}.mp3", "-ss", str(start), "-ac", "1", "-ar", "44100", "-f", "s16le", "-"], capture_output=True, check=True).stdout
        return np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    clack, stamp, card = load("clack", 0.0), load("stamp", 0.025), load("card", 0.17)
    sr = 44100; out = np.zeros(int(TOTAL * sr) + sr, np.float32)
    def put(x, t, g):
        i = int(t * sr); out[i:i + len(x)] += x[:len(out) - i] * g
    def pitch(x, f):
        idx = np.arange(0, len(x) - 1, f); return np.interp(idx, np.arange(len(x)), x).astype(np.float32)
    for i, (g, tl) in enumerate(zip(games, land)):
        hl = g["tag"] == "BIGGEST WIN"
        if hl: put(stamp, tl, 0.9); SFX_LOG.append((tl, "stamp", g["date"] + " gold tile"))
        else:
            f = {"W": 0.86, "D": 1.0, "L": 1.16}[g["res"]] * (1 + 0.18 * i / len(games))
            put(pitch(clack, f), tl, 0.42); SFX_LOG.append((tl, "clack", g["date"] + " " + g["res"]))
    for t, x, n in ((T_END_GAMES, stamp, "lead pill"), (T_TODAY, stamp, "GAME 180 card"), (T_POP, card, "Discord card")):
        put(x, t, 0.95); SFX_LOG.append((t, n, n))
    out = out[:int(TOTAL * sr)]; out /= max(1e-6, np.abs(out).max()) / 0.89
    w = wave.open(path + ".raw.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", path + ".raw.wav", "-af", "volume=14dB,alimiter=limit=0.89:attack=0.5:release=40:level=false", "-ar", "44100", "-ac", "2", path], check=True)

def save(i): frame(i / FPS).save(f"{FR}/f{i:05d}.jpg", quality=90)

if __name__ == "__main__":
    main()
