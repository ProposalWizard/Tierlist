# v23 "Every Man United v Coventry game ever" (format from a Knockout Archive reel, Harry 5 Dec 2026),
# in the Knowitball look: striped pitch green, cream italic lettering, gold for the leader, kit colours
# instead of club badges. Data: data/h2h_raw.csv (mufcinfo.com, 84 games, totals checked 43-18-23, 140-83).
#   python3 build.py  ->  knowitball-v23-every-united-coventry.mp4
import csv, os, math, subprocess, shutil
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(D + "/../../../..")
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
WK = REPO + "/.recordings/v23"; FR = WK + "/frames"
W, H, FPS = 1080, 1920, 30
CREAM = (244, 236, 214); DARK = (14, 44, 28); GOLD = (236, 192, 74); RED = (214, 38, 30); SKY = (110, 180, 232)
GREEN_A = (40, 88, 60); GREEN_B = (35, 79, 54)
F = lambda n, s: ImageFont.truetype(FA + n, s)
ANT = lambda s: F("Anton.ttf", s); LG = lambda s: F("LuckiestGuy.ttf", s)

games = list(csv.DictReader(open(D + "/data/h2h_raw.csv")))
for g in games:
    u = g["home"] == "Manchester United"; a, b = int(g["home_goals"]), int(g["away_goals"])
    g["us"], g["them"] = (a, b) if u else (b, a)
    g["res"] = "W" if g["us"] > g["them"] else ("D" if g["us"] == g["them"] else "L")
    g["score"] = f"{a}-{b}"; g["uhome"] = u; g["year"] = g["date"][:4]
    g["tag"] = {"FA Cup": "FA CUP", "League Cup": "LEAGUE CUP"}.get(g["competition"], "")
    if g["date"] == "2024-04-21": g["tag"] = "FA CUP SEMI · UTD WON ON PENS"
    if g["date"] == "1992-12-28": g["tag"] = "BIGGEST WIN"
assert len(games) == 84

# timing: slow start, faster middle, each game lands at t_i
T0 = 2.2; t = T0; land = []
for i in range(len(games)):
    land.append(t); t += 0.85 if i < 6 else (0.7 if i < 20 else 0.505)
T_END_GAMES = t + 0.6
T_TODAY = T_END_GAMES + 2.8; T_POP = T_TODAY + 2.8; TOTAL = 59.0

def bg():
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

HEAD1 = italic("EVERY MAN UNITED v", ANT(84), CREAM); HEAD2 = italic("COVENTRY GAME EVER", ANT(84), CREAM)
COLS = [("UNITED WINS", RED, 210), ("DRAWS", CREAM, 540), ("COVENTRY WINS", SKY, 870)]
TW, TH = 300, 74

def tile(g, glow=0.0):
    lay = Image.new("RGBA", (TW + 20, TH + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    hl = g["tag"] in ("BIGGEST WIN",) or g["date"] == "2024-04-21"
    edge = GOLD if hl else {"W": RED, "D": CREAM, "L": SKY}[g["res"]]
    d.rounded_rectangle([10, 10, 10 + TW, 10 + TH], radius=16, fill=(16, 48, 31, 235), outline=edge + (255,), width=4)
    hc, ac = (RED, SKY) if g["uhome"] else (SKY, RED)
    d.rounded_rectangle([22, 26, 34, 10 + TH - 16], radius=5, fill=hc); d.rounded_rectangle([TW - 14, 26, TW - 2, 10 + TH - 16], radius=5, fill=ac)
    f = ANT(22); d.text((46, 16), g["year"], font=f, fill=(190, 205, 190))
    if g["tag"]:
        tf = ANT(15) if len(g["tag"]) > 12 else ANT(17); d.text((46, 58), g["tag"], font=tf, fill=GOLD if hl else (170, 190, 175))
    s = g["score"].replace("-", "–"); fs = ANT(44); w = d.textlength(s, font=fs)
    d.text((10 + TW - 34 - w, 14), s, font=fs, fill=CREAM)
    return lay

def crown(d, cx, y):
    d.polygon([(cx - 34, y + 30), (cx - 34, y), (cx - 17, y + 16), (cx, y - 6), (cx + 17, y + 16), (cx + 34, y), (cx + 34, y + 30)], fill=GOLD, outline=DARK)

def ease(u): u = min(max(u, 0), 1); return 1 - (1 - u) ** 3

def frame(T):
    im = BG.copy(); d = ImageDraw.Draw(im)
    paste_c(im, HEAD1, W / 2, 262); paste_c(im, HEAD2, W / 2, 352)
    sub = "ALL COMPETITIONS · 1912 TO TODAY"; fs = ANT(30); w = d.textlength(sub, font=fs)
    d.text(((W - w) / 2, 470), sub, font=fs, fill=GOLD)
    done = [g for g, tl in zip(games, land) if tl <= T]
    n = {"W": 0, "D": 0, "L": 0}
    for g in done: n[g["res"]] += 1
    lead = max(n, key=n.get) if done else None
    if lead and list(n.values()).count(n[lead]) > 1: lead = None
    for (lab, col, cx), k in zip(COLS, "WDL"):
        x0, y0 = cx - 150, 530
        d.rounded_rectangle([x0, y0, x0 + 300, y0 + 190], radius=26, fill=(14, 40, 26), outline=(GOLD if lead == k else (60, 110, 80)), width=6 if lead == k else 3)
        d.rounded_rectangle([x0 + 18, y0 + 18, x0 + 282, y0 + 30], radius=6, fill=col)
        fl = ANT(28); w = d.textlength(lab, font=fl); d.text((cx - w / 2, y0 + 40), lab, font=fl, fill=(205, 215, 205))
        num = str(n[k]); fn = ANT(96); w = d.textlength(num, font=fn); d.text((cx - w / 2, y0 + 72), num, font=fn, fill=CREAM)
        if lead == k: crown(d, cx, y0 - 46)
    # year marker
    if done and T < T_END_GAMES:
        yr = done[-1]["year"]; fy = ANT(40); w = d.textlength(yr, font=fy); d.text(((W - w) / 2, 742), yr, font=fy, fill=CREAM)
    # columns: newest at the top, pushed down, fading out at the bottom
    for k, (lab, col, cx) in zip("WDL", COLS):
        col_games = [(g, tl) for g, tl in zip(games, land) if g["res"] == k and tl <= T]
        for j, (g, tl) in enumerate(reversed(col_games)):
            u = ease((T - tl) / 0.35)
            y = 810 + j * (TH + 12) - (1 - u) * 60
            if y > 1500: break
            lay = tile(g)
            a = u * max(0.0, min(1.0, (1460 - y) / 160))
            if a <= 0: continue
            if a < 1: lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a)))
            im.paste(lay, (int(cx - lay.width / 2), int(y)), lay)
    if T >= T_END_GAMES:   # the final tally
        u = ease((T - T_END_GAMES) / 0.4); txt = "UNITED LEAD BY 20 WINS"; fp = ANT(46); w = d.textlength(txt, font=fp)
        cy = 770; s = 0.7 + 0.3 * u
        d.rounded_rectangle([(W - w) / 2 - 30, cy - 6, (W + w) / 2 + 30, cy + 66], radius=36, fill=GOLD)
        d.text(((W - w) / 2, cy), txt, font=fp, fill=DARK)
    if T >= T_TODAY:
        u = ease((T - T_TODAY) / 0.45)
        card = Image.new("RGBA", (860, 470), (0, 0, 0, 0)); c = ImageDraw.Draw(card)
        c.rounded_rectangle([0, 0, 859, 469], radius=48, fill=(14, 40, 26, 250), outline=GOLD + (255,), width=8)
        def ct(y, t, f, colr): tw = c.textlength(t, font=f); c.text(((860 - tw) / 2, y), t, font=f, fill=colr)
        ct(40, "TODAY · 3 PM · OLD TRAFFORD", ANT(40), GOLD)
        ct(110, "GAME 85", ANT(150), CREAM)
        ct(300, "WHICH COLUMN GETS IT?", ANT(52), CREAM)
        ct(380, "COMMENT YOUR SCORE 👇".replace(" 👇", ""), ANT(40), (190, 205, 190))
        card = card.resize((int(860 * (0.85 + 0.15 * u)), int(470 * (0.85 + 0.15 * u))), Image.LANCZOS)
        if u < 1: card.putalpha(card.getchannel("A").point(lambda v: int(v * u)))
        im.paste(card, (int(W / 2 - card.width / 2), int(1080 - card.height / 2)), card)
    if T >= T_POP:
        u = min(1.0, (T - T_POP) / 0.27); s = 0.55 + 0.6 * u / 0.75 if u < 0.75 else 1.0 + 0.1 * (1 - (u - 0.75) / 0.25)
        pop = discord_card(); pc = pop.resize((max(1, int(pop.width * s)), max(1, int(pop.height * s))), Image.LANCZOS)
        im.paste(pc, (int(W / 2 - pc.width / 2), int(1080 - pc.height / 2)), pc)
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
    mus = REPO + "/public/star/music/"
    out = D + "/knowitball-v23-every-united-coventry.mp4"
    # music: our own game tracks (CC0 recordings, original notes), two chained, faded out under the end card
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg",
                    "-i", mus + "04-dribble.mp3", "-i", mus + "09-last-attack.mp3",
                    "-filter_complex", f"[1:a][2:a]acrossfade=d=2[m];[m]atrim=0:{TOTAL},afade=t=out:st={TOTAL - 2.5}:d=2.5,loudnorm=I=-16:TP=-1.5[a]",
                    "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "160k", "-t", str(TOTAL), "-movflags", "+faststart", out], check=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(T_END_GAMES + 1), "-i", out, "-frames:v", "1", D + "/cover.jpg"], check=True)
    print(out, "games end", round(T_END_GAMES, 1), "today card", round(T_TODAY, 1), "pop", round(T_POP, 1))

def save(i): frame(i / FPS).save(f"{FR}/f{i:05d}.jpg", quality=90)

if __name__ == "__main__":
    main()
