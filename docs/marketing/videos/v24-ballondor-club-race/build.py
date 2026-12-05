# v24 "Which club has won the most Ballon d'Ors?" - bar chart race, 1956-2025 (format from a Knockout Archive reel,
# Harry 5 Dec 2026), in the Knowitball look (v23's background, palette and italic lettering). Kit-colour discs, no badges.
# Data: data/ballondor/rankings.json (ballondor.com only). Club = the club at the time of the award: where the site
# lists two ("Ajax Amsterdam/FC Barcelona") the LAST one is the club he was at when he won (1973 Cruyff -> Barcelona,
# 1995 Weah -> AC Milan, 1997 Ronaldo -> Inter, 2000 Figo -> Real Madrid, 2002 Ronaldo -> Real Madrid,
# 2006 Cannavaro -> Real Madrid, 2023 Messi -> Inter Miami). 2020: no award.
#   python3 build.py            -> knowitball-v24-ballondor-club-race.mp4
#   python3 build.py --still 10 30 50
import json, os, sys, math, shutil, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(D + "/../../../..")
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
WK = REPO + "/.recordings/v24"; FR = WK + "/frames"
W, H, FPS = 1080, 1920, 30
CREAM = (244, 236, 214); DARK = (14, 44, 28); GOLD = (236, 192, 74)
GREEN_A = (40, 88, 60); GREEN_B = (35, 79, 54)
F = lambda n, s: ImageFont.truetype(FA + n, s)
ANT = lambda s: F("Anton.ttf", s); LG = lambda s: F("LuckiestGuy.ttf", s)

# ---------------------------------------------------------------- data
R = json.load(open(REPO + "/data/ballondor/rankings.json"))
NAME = {"FC Barcelona": "BARCELONA", "Inter Milan": "INTER", "Ajax Amsterdam": "AJAX", "Borussia Monchengladbach": "GLADBACH",
        "Paris Saint-Germain": "PSG", "Manchester United": "MAN UNITED", "Manchester City": "MAN CITY", "Bayern Munich": "BAYERN",
        "Borussia Dortmund": "DORTMUND", "Dynamo Moscow": "DYNAMO MOSCOW", "Dynamo Kyiv": "DYNAMO KYIV", "Dukla Prague": "DUKLA PRAGUE",
        "Ferencvaros": "FERENCVAROS", "Inter Miami": "INTER MIAMI"}
# kit colours (shirt, second colour, text on the bar) - real home colours
KIT = {"Real Madrid": ((246, 244, 238), (214, 178, 80), DARK), "FC Barcelona": ((26, 64, 150), (170, 22, 50), CREAM),
       "Juventus": ((30, 30, 30), (236, 236, 236), CREAM), "AC Milan": ((196, 24, 34), (24, 24, 24), CREAM),
       "Bayern Munich": ((214, 22, 44), (236, 80, 90), CREAM), "Manchester United": ((214, 38, 30), (244, 120, 60), CREAM),
       "Inter Milan": ((20, 60, 160), (20, 20, 30), CREAM), "Paris Saint-Germain": ((20, 34, 80), (200, 26, 40), CREAM),
       "Dynamo Kyiv": ((240, 240, 240), (40, 90, 190), DARK), "Hamburg": ((246, 246, 246), (30, 60, 140), DARK),
       "Ajax Amsterdam": ((240, 240, 240), (200, 20, 40), DARK), "Blackpool": ((242, 120, 30), (255, 170, 90), DARK),
       "Dukla Prague": ((240, 200, 40), (140, 20, 40), DARK), "Dynamo Moscow": ((24, 70, 170), (90, 150, 230), CREAM),
       "Benfica": ((214, 20, 40), (240, 90, 100), CREAM), "Ferencvaros": ((20, 130, 60), (240, 240, 240), CREAM),
       "Borussia Monchengladbach": ((240, 240, 240), (20, 140, 70), DARK), "Marseille": ((244, 244, 244), (60, 170, 230), DARK),
       "Borussia Dortmund": ((252, 214, 20), (30, 30, 30), DARK), "Liverpool": ((200, 16, 46), (240, 80, 90), CREAM),
       "Inter Miami": ((246, 180, 205), (24, 24, 24), DARK), "Manchester City": ((108, 172, 228), (160, 210, 245), DARK)}
CODE = {"Real Madrid": "RMA", "FC Barcelona": "BAR", "Juventus": "JUV", "AC Milan": "MIL", "Bayern Munich": "BAY",
        "Manchester United": "MUN", "Inter Milan": "INT", "Paris Saint-Germain": "PSG", "Dynamo Kyiv": "DYK", "Hamburg": "HSV",
        "Ajax Amsterdam": "AJA", "Blackpool": "BLA", "Dukla Prague": "DUK", "Dynamo Moscow": "DYM", "Benfica": "BEN",
        "Ferencvaros": "FER", "Borussia Monchengladbach": "BMG", "Marseille": "OM", "Borussia Dortmund": "BVB",
        "Liverpool": "LIV", "Inter Miami": "MIA", "Manchester City": "MCI"}

YEARS = list(range(1956, 2026))
AWARD = {}   # year -> (club, surname)
for y in YEARS:
    row = R.get(str(y))
    if not row: continue
    row = row[0]; assert row[0] == "1"
    club = row[-2].split("/")[-1]; who = row[1:-2]
    AWARD[y] = (club, who[-1].upper())
assert len(AWARD) == 69 and all(c in KIT for c, _ in AWARD.values()), [c for c, _ in AWARD.values() if c not in KIT]

# state after each year index k (counts, first time each club reached its count, last winner)
STATES = []; cnt = {}; reached = {}; last = {}
for k, y in enumerate(YEARS):
    if y in AWARD:
        c, s = AWARD[y]; cnt[c] = cnt.get(c, 0) + 1; reached[c] = k; last[c] = f"{s} {y}"
    order = sorted(cnt, key=lambda c: (-cnt[c], reached[c]))
    STATES.append(dict(cnt=dict(cnt), order=order, last=dict(last)))
FINAL = STATES[-1]
TOP = [(c, FINAL["cnt"][c]) for c in FINAL["order"][:6]]

# ---------------------------------------------------------------- timing
T0 = 2.4; DT = 0.70                     # one year every 0.7 s
T_YEARS_END = T0 + DT * len(YEARS)      # 51.4
T_FINAL = T_YEARS_END + 0.4; T_POP = 55.5; TOTAL = 59.0
LEAD_CHANGES = [k for k in range(1, len(YEARS)) if STATES[k]["order"][:1] != STATES[k - 1]["order"][:1] and STATES[k - 1]["order"]]

def ease(u): u = min(max(u, 0.0), 1.0); return 1 - (1 - u) ** 3
def ease_io(u): u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)

# ---------------------------------------------------------------- look (from v23)
def bg():
    im = Image.new("RGB", (W, H), GREEN_A); d = ImageDraw.Draw(im)
    for x in range(0, W, 180):
        if (x // 180) % 2: d.rectangle([x, 0, x + 179, H], fill=GREEN_B)
    v = Image.new("L", (W, H), 0); dv = ImageDraw.Draw(v)
    dv.ellipse([-300, -200, W + 300, H + 200], fill=255); v = v.filter(ImageFilter.GaussianBlur(160))
    dark = Image.new("RGB", (W, H), (12, 34, 22)); return Image.composite(im, dark, v)
BG = bg()

def italic(text, font, fill, shadow=DARK, sw=6, shear=0.18):
    tw = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(text, font=font)) + 60
    th = font.size + 40
    lay = Image.new("RGBA", (tw, th), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.text((24, 14), text, font=font, fill=shadow + (255,), stroke_width=sw, stroke_fill=shadow + (255,))
    d.text((16, 6), text, font=font, fill=fill + (255,), stroke_width=sw, stroke_fill=shadow + (255,))
    return lay.transform((tw + int(th * shear), th), Image.AFFINE, (1, shear, -th * shear, 0, 1, 0), Image.BICUBIC)

def paste_c(im, lay, cx, y): im.paste(lay, (int(cx - lay.width / 2), int(y)), lay)

HEAD1 = italic("WHICH CLUB HAS WON", ANT(96), CREAM); HEAD2 = italic("THE MOST BALLON D'ORS?", ANT(96), GOLD)
YEAR_F = ANT(168)

def crown(d, cx, y, s=1.0):
    p = [(-34, 30), (-34, 0), (-17, 16), (0, -6), (17, 16), (34, 0), (34, 30)]
    d.polygon([(cx + a * s, y + b * s) for a, b in p], fill=GOLD, outline=DARK)

_DISC = {}
BADGES = WK + "/badges/"   # real badges from the club_logos table (RUL-KIB-011), downloaded here, not kept in the repo
def badge_file(club):
    import re
    f = BADGES + re.sub(r"[^a-z0-9]", "", club.lower()) + ".png"
    return f if os.path.exists(f) else None
def disc(club):
    if club in _DISC: return _DISC[club]
    c1, c2, tx = KIT[club]; S = 116
    lay = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    bf = badge_file(club)
    if bf:   # the badge inside a cream circle with a kit-colour ring
        d.ellipse([2, 2, S - 3, S - 3], fill=c1 if c1 != (246, 244, 238) else c2); d.ellipse([8, 8, S - 9, S - 9], fill=CREAM)
        bd = Image.open(bf).convert("RGBA"); bb = bd.getbbox(); bd = bd.crop(bb) if bb else bd
        k = 80 / max(bd.size); bd = bd.resize((max(1, int(bd.width * k)), max(1, int(bd.height * k))), Image.LANCZOS)
        lay.paste(bd, ((S - bd.width) // 2, (S - bd.height) // 2), bd)
        _DISC[club] = lay; return lay
    d.ellipse([2, 2, S - 3, S - 3], fill=c2); d.ellipse([10, 10, S - 11, S - 11], fill=c1)
    f = ANT(38); code = CODE[club]; w = d.textlength(code, font=f)
    d.text(((S - w) / 2, S / 2 - 30), code, font=f, fill=tx)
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
        d.text((30, 6 + BH / 2 - 34), name, font=f, fill=tx)
    return lay, name

def frame(T):
    im = BG.copy(); d = ImageDraw.Draw(im)
    paste_c(im, HEAD1, W / 2, 70); paste_c(im, HEAD2, W / 2, 172)
    sub = "MEN'S BALLON D'OR · CLUB AT THE TIME OF THE AWARD"; fs = ANT(30); w = d.textlength(sub, font=fs)
    d.text(((W - w) / 2, 300), sub, font=fs, fill=(205, 215, 205))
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
        d.text(((W - w) / 2, 322), yr, font=YEAR_F, fill=GOLD, stroke_width=6, stroke_fill=DARK)
        if YEARS[k] == 2020:
            t2 = "NO AWARD (COVID)"; f2 = ANT(34); w2 = d.textlength(t2, font=f2); d.text(((W - w2) / 2, 1640), t2, font=f2, fill=GOLD)
    else:
        t2 = "1956 → 2025"; w2 = d.textlength(t2, font=YEAR_F); d.text(((W - w2) / 2, 330), t2, font=YEAR_F, fill=GOLD, stroke_width=6, stroke_fill=DARK)
    # values + ranks (tweened)
    clubs = set(s_now["order"][:7]) | set(s_prev["order"][:7])
    val = {c: s_prev["cnt"].get(c, 0) + (s_now["cnt"].get(c, 0) - s_prev["cnt"].get(c, 0)) * ua for c in clubs}
    def rank(st, c): return st["order"].index(c) if c in st["order"] else 7
    pos = {c: rank(s_prev, c) + (rank(s_now, c) - rank(s_prev, c)) * ur for c in clubs}
    vmax = max([1.0] + list(val.values()))
    leader = s_now["order"][0] if s_now["order"] else None
    Y0, STEP = 572, 178
    for c in sorted(clubs, key=lambda c: -pos[c]):
        p = pos[c]
        if p >= 6.0: continue
        y = Y0 + p * STEP
        alpha = max(0.0, min(1.0, 6.0 - p)) if p > 5.0 else 1.0
        L = 690 * val[c] / vmax
        OY = 40; lay = Image.new("RGBA", (W, 190 + OY), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
        dl = disc(c); lay.paste(dl, (40, OY), dl)
        if c == leader and val[c] > 0: crown(ld, 98, OY - 28, 0.9)
        b, name = bar(c, max(L, 14), c == leader and val[c] > 0); lay.paste(b, (176, OY), b)
        num = str(int(round(val[c]))); fn = ANT(64); ld.text((176 + b.width + 14, OY + 12), num, font=fn, fill=CREAM, stroke_width=3, stroke_fill=DARK)
        if ld.textlength(name, font=ANT(46)) + 40 >= L:   # short bar: the name sits after the number
            ld.text((176 + b.width + 30 + ld.textlength(num, font=fn), OY + 26), name, font=ANT(40), fill=CREAM, stroke_width=3, stroke_fill=DARK)
        lt = s_now["last"].get(c) or s_prev["last"].get(c)
        if lt: ld.text((182, OY + 128), "LAST: " + lt, font=ANT(30), fill=(200, 212, 200))
        if alpha < 1: lay.putalpha(lay.getchannel("A").point(lambda v: int(v * alpha)))
        im.paste(lay, (0, int(y) - OY), lay)
    # awards so far
    if k >= 0:
        n = sum(1 for yy in YEARS[:k + 1] if yy in AWARD); t3 = f"{n} BALLON D'ORS AWARDED"; f3 = ANT(40); w3 = d.textlength(t3, font=f3)
        d.text(((W - w3) / 2, 1690), t3, font=f3, fill=(205, 215, 205))
    if T >= T_FINAL: final_card(im, ease((T - T_FINAL) / 0.45))
    if T >= T_POP:
        u = min(1.0, (T - T_POP) / 0.27); s = 0.55 + 0.6 * u / 0.75 if u < 0.75 else 1.0 + 0.1 * (1 - (u - 0.75) / 0.25)
        pop = discord_card(); pc = pop.resize((max(1, int(pop.width * s)), max(1, int(pop.height * s))), Image.LANCZOS)
        im.paste(pc, (int(W / 2 - pc.width / 2), int(1080 - pc.height / 2)), pc)
    return im

def final_card(im, u):
    card = Image.new("RGBA", (900, 560), (0, 0, 0, 0)); c = ImageDraw.Draw(card)
    c.rounded_rectangle([0, 0, 899, 559], radius=48, fill=(14, 40, 26, 250), outline=GOLD + (255,), width=8)
    def ct(y, t, f, col): tw = c.textlength(t, font=f); c.text(((900 - tw) / 2, y), t, font=f, fill=col)
    a, b = TOP[0], TOP[1]
    ct(40, "70 YEARS LATER…", ANT(44), GOLD)
    ct(110, f"{NAME.get(a[0], a[0]).upper()} {a[1]}", ANT(96), CREAM)
    ct(225, f"{NAME.get(b[0], b[0]).upper()} {b[1]}", ANT(96), CREAM)
    ct(360, "DEAD HEAT" if a[1] == b[1] else "", ANT(70), GOLD)
    ct(460, "WHO WINS THE NEXT ONE? COMMENT 👇".replace(" 👇", ""), ANT(40), (190, 205, 190))
    sc = 0.85 + 0.15 * u; card = card.resize((int(900 * sc), int(560 * sc)), Image.LANCZOS)
    if u < 1: card.putalpha(card.getchannel("A").point(lambda v: int(v * u)))
    im.paste(card, (int(W / 2 - card.width / 2), int(1060 - card.height / 2)), card)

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

# ---------------------------------------------------------------- sound
SR = 44100
def load(name):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f"{D}/sfx/{name}.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).copy(); i = int(np.argmax(np.abs(a) > 0.02 * np.abs(a).max()))
    a = a[max(0, i - 40):]; return a / (np.abs(a).max() + 1e-9)
def pitch(a, r): return np.interp(np.arange(0, len(a), r), np.arange(len(a)), a).astype(np.float32)

def sound_events():
    ev = []   # (time, name, rate, gain, what)
    for k, y in enumerate(YEARS):
        if y in AWARD:
            r = 1.0 + 0.45 * k / (len(YEARS) - 1)   # each counter a little higher: the build
            ev.append((T0 + k * DT, "clack", r, 0.55, f"{y}: {NAME.get(AWARD[y][0], AWARD[y][0])} +1, bar grows"))
    for k in LEAD_CHANGES:
        ev.append((T0 + k * DT + 0.30, "stamp", 1.0, 0.9, f"{YEARS[k]}: new leader {NAME.get(STATES[k]['order'][0], STATES[k]['order'][0])}, gold border + crown move"))
    ev.append((T_FINAL, "gavel", 1.0, 0.9, "final card lands"))
    ev.append((T_POP, "card", 1.0, 0.8, "Discord pop-up lands"))
    return sorted(ev)

def mix(path):
    mixb = np.zeros(int(TOTAL * SR) + SR, np.float32); cache = {}
    for t, n, r, g, _ in sound_events():
        a = cache.setdefault((n, r), pitch(load(n), r)); i = int(t * SR); mixb[i:i + len(a)] += g * a[:len(mixb) - i]
    mixb = mixb[:int(TOTAL * SR)]; mixb /= max(1.0, np.abs(mixb).max() / 0.9)
    import wave
    w = wave.open(path, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mixb * 32767).astype(np.int16).tobytes()); w.close()

def save(i): frame(i / FPS).save(f"{FR}/f{i:05d}.jpg", quality=90)

def main():
    os.makedirs(WK, exist_ok=True)
    if "--still" in sys.argv:
        for T in map(float, sys.argv[sys.argv.index("--still") + 1:]): frame(T).save(f"{WK}/still_{T:05.1f}.jpg", quality=90)
        return
    if "--events" in sys.argv:
        for e in sound_events(): print(f"{e[0]:6.2f}  {e[1]:6s}  x{e[2]:.2f}  {e[4]}")
        return
    from multiprocessing import Pool
    shutil.rmtree(FR, ignore_errors=True); os.makedirs(FR)
    with Pool(6) as p: p.map(save, range(int(TOTAL * FPS)), chunksize=30)
    mix(WK + "/sfx.wav")
    out = D + "/knowitball-v24-ballondor-club-race.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg", "-i", WK + "/sfx.wav",
                    # sparse clicks: loudnorm under-shoots, so mono to both sides, a fixed gain and a peak limit (about -18 LUFS, peak -1.3 dB)
                    "-af", "pan=stereo|c0=c0|c1=c0,volume=10dB,alimiter=limit=0.84:attack=2:release=80:level=false",
                    "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-t", str(TOTAL), "-movflags", "+faststart", out], check=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", "40", "-i", out, "-frames:v", "1", D + "/cover.jpg"], check=True)
    print(out, "years end", round(T_YEARS_END, 1), "final", round(T_FINAL, 1), "pop", T_POP)

if __name__ == "__main__":
    main()
