"""Knowitball 'print' look: sample frames (8 Dec 2026). Our content and identity (green, tactics boards, progress bar,
3D) grown towards a flat-colour, grain, greyscale-cut-out print style. Pictures only; nothing here is wired into a video.
python3 samples.py  ->  .recordings/look/sample-*.png + sheet.jpg"""
import os, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps, ImageChops
R = "/home/user/Tierlist/.recordings/"; PH = R + "v32long/photos/"; OUT = R + "look/"; os.makedirs(OUT, exist_ok=True)
W, H = 1920, 1080
F = lambda n, f="Poppins-ExtraBold": ImageFont.truetype(R + f"fonts/{f}.ttf", n)
AN = lambda n: ImageFont.truetype(R + "fonts/Anton-Regular.ttf", n)
# chapter palette: one flat colour per chapter (ours: pitch green leads, club colours follow the story)
PAL = dict(green=(22, 120, 72), garnet=(150, 28, 62), cream=(238, 228, 206), navy=(18, 32, 74), gold=(233, 180, 76),
           slate=(20, 46, 34), ink=(14, 17, 22), leeds=(236, 200, 40), white=(250, 248, 242), madrid=(240, 240, 236))

def shade(c, k): return tuple(max(0, min(255, int(v * k))) for v in c)

def ground(col, seed=1, lines=None):
    """Flat colour, soft centre glow, paper grain; optional engraved line-art behind."""
    im = Image.new("RGB", (W, H), col)
    glow = Image.new("L", (W, H), 0); ImageDraw.Draw(glow).ellipse([W * .1, -H * .3, W * .9, H * 1.1], fill=255)
    im = Image.composite(Image.new("RGB", (W, H), shade(col, 1.18)), im, glow.filter(ImageFilter.GaussianBlur(260)))
    if lines:
        im.paste(Image.new("RGB", (W, H), shade(col, 0.72)), (0, 0), lines)
    random.seed(seed); n = Image.effect_noise((W // 2, H // 2), 40).resize((W, H)).convert("L")
    return ImageChops.overlay(im, Image.merge("RGB", (n, n, n)).point(lambda v: 128 + (v - 128) // 3))

def engraving(path, box=None, thresh=40):
    """A real photo turned into thin line-art (the stadium behind the scene), returned as an alpha mask."""
    p = Image.open(path).convert("L")
    if box: p = p.crop(box)
    p = ImageOps.fit(p, (W, H)); e = p.filter(ImageFilter.GaussianBlur(1.2)).filter(ImageFilter.FIND_EDGES)
    return e.point(lambda v: 200 if v > thresh else 0).filter(ImageFilter.GaussianBlur(0.6))

def cutout(name, h, mono=True, flip=False):
    c = Image.open(PH + name + ".png").convert("RGBA"); c = c.crop(c.getbbox())
    if flip: c = ImageOps.mirror(c)
    c = c.resize((int(c.width * h / c.height), h), Image.LANCZOS)
    if mono:  # greyscale, punchy, grainy: the print treatment
        g = ImageOps.autocontrast(c.convert("L"), cutoff=1); g = ImageOps.colorize(g, (16, 16, 18), (246, 242, 232), mid=(120, 118, 112))
        n = Image.effect_noise(c.size, 28).convert("L"); g = ImageChops.overlay(g, Image.merge("RGB", (n, n, n)).point(lambda v: 128 + (v - 128) // 2))
        c = Image.merge("RGBA", (*g.split(), c.split()[3]))
    return c

def place(im, c, x, y, shadow=None, off=(18, 14)):
    if shadow:
        s = Image.new("RGBA", c.size, shadow + (255,)); im.paste(s, (x + off[0], y + off[1]), c.split()[3])
    im.paste(c, (x, y), c)

def label(im, x, y, t1, t2=None, bg=PAL["navy"], fg=PAL["white"], s=40):
    d = ImageDraw.Draw(im); f1 = F(s, "Poppins-ExtraBold"); w = d.textlength(t1, font=f1); h = s + 22
    d.rectangle([x, y, x + w + 36, y + h], fill=bg); d.text((x + 18, y + 8), t1, font=f1, fill=fg)
    if t2:
        f2 = F(int(s * .62), "Poppins-Bold"); w2 = d.textlength(t2, font=f2)
        d.rectangle([x, y + h, x + w2 + 36, y + h + int(s * .62) + 20], fill=fg); d.text((x + 18, y + h + 6), t2, font=f2, fill=bg)

def chrome(im, chapter=2, light=False, names=("THE DOUBT", "LEEDS", "THE WINGER", "No.3", "No.2", "No.1", "THE HABIT")):
    """Our identity kept: the KNOWITBALL mark and a thinner, quieter chapter bar."""
    d = ImageDraw.Draw(im); y = 54; x0, x1 = 360, W - 120
    d.rounded_rectangle([60, 30, 330, 78], radius=24, fill=PAL["ink"]); d.text((84, 36), "KNOWITBALL", font=F(30), fill=PAL["white"])
    d.ellipse([300, 44, 318, 62], fill=PAL["green"]) if False else None
    ink = PAL["navy"] if light else PAL["white"]
    d.line([x0, y, x1, y], fill=shade(ink, .6) if light else (150, 150, 150), width=4)
    step = (x1 - x0) / (len(names) - 1); xc = x0 + step * chapter
    d.line([x0, y, xc, y], fill=ink, width=6)
    for i, n in enumerate(names):
        cx = x0 + step * i; r = 9 if i == chapter else 6
        d.ellipse([cx - r, y - r, cx + r, y + r], fill=ink if i <= chapter else shade(ink, .6))
        if i == chapter:
            f = F(24); w = d.textlength(n, font=f); d.text((cx - w / 2, y + 16), n, font=f, fill=ink)

def caption(im, text, hi=None):
    d = ImageDraw.Draw(im); f = F(44, "Poppins-Bold"); w = d.textlength(text, font=f); x = (W - w) / 2; y = H - 120
    d.rectangle([x - 22, y - 10, x + w + 22, y + 62], fill=PAL["ink"]); d.text((x, y), text, font=f, fill=PAL["white"])

def ball(d, cx, cy, r, col):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)

def credit(im, t):
    d = ImageDraw.Draw(im); f = F(18, "Poppins-Bold"); w = d.textlength(t, font=f); d.text((W - w - 40, H - 34), t, font=f, fill=(255, 255, 255))

frames = {}
stad = engraving(PH + "fg_bay_cbs.png", thresh=34)

# 1. THE DOUBT: garnet chapter, engraved stadium, two greyscale cut-outs, one big question
im = ground(PAL["garnet"], 1, stad).convert("RGB")
place(im, cutout("cut_flick", 820, flip=True), 120, 290, shadow=shade(PAL["garnet"], .55))
place(im, cutout("cut_raph_sign", 860), 1080, 240, shadow=shade(PAL["garnet"], .55))
d = ImageDraw.Draw(im); f = AN(160); t = "A No.9?"; w = d.textlength(t, font=f); d.text((660, 140), t, font=f, fill=PAL["cream"])
label(im, 150, 820, "Hansi Flick", "August 2026", bg=PAL["ink"]); chrome(im, 0); caption(im, "Can you play as a number nine?"); credit(im, "Photos via Football España")
frames["1-doubt"] = im

# 2. LEEDS: cream paper, yellow flat shadow, navy label blocks, one quote
im = ground(PAL["cream"], 2).convert("RGB")
place(im, cutout("cut_raph_leeds", 900), 1000, 180, shadow=PAL["leeds"], off=(26, 18))
d = ImageDraw.Draw(im); d.text((150, 300), "“If you didn't run,", font=AN(120), fill=PAL["navy"]); d.text((150, 440), "you didn't play.”", font=AN(120), fill=PAL["navy"])
label(im, 150, 620, "Marcelo Bielsa", "Leeds United, 2018-2022", bg=PAL["navy"]); chrome(im, 1, light=True); caption(im, "And Raphinha ran."); credit(im, "Photo via FourFourTwo")
frames["2-leeds"] = im

# 3. THE WINGER: navy, three season numbers instead of the ball nets, small ball icons, one figure in colour
im = ground(PAL["navy"], 3).convert("RGB"); d = ImageDraw.Draw(im)
seasons = [("22/23", 10, PAL["white"]), ("23/24", 10, PAL["white"]), ("24/25", 34, PAL["gold"])]
for i, (s, n, col) in enumerate(seasons):
    x = 150 + i * 370; d.text((x, 250), str(n), font=AN(260 if n > 10 else 200), fill=col); d.text((x + 6, 560), s, font=F(40), fill=shade(PAL["white"], .75))
    for k in range(n):
        ball(d, x + 20 + (k % 10) * 30, 650 + (k // 10) * 30, 11, col)
place(im, cutout("cut_bay_three", 860), 1250, 220, shadow=shade(PAL["navy"], .55))
chrome(im, 2); caption(im, "Then a new manager arrived."); credit(im, "Photo via Yahoo Sports")
frames["3-winger"] = im

# 4. THE MOVE: our tactics board in chalk on a green slate, his route wing -> 9, Flick beside it (board turns into 3D next)
im = ground(PAL["slate"], 4).convert("RGB"); d = ImageDraw.Draw(im); chalk = (230, 236, 226)
px0, py0, px1, py1 = 260, 200, 1500, 900
d.rectangle([px0, py0, px1, py1], outline=chalk, width=5); mx = (px0 + px1) / 2; d.line([mx, py0, mx, py1], fill=chalk, width=4)
d.ellipse([mx - 95, (py0 + py1) / 2 - 95, mx + 95, (py0 + py1) / 2 + 95], outline=chalk, width=4)
for side in (0, 1):
    bx = px1 - 190 if side else px0; d.rectangle([bx, py0 + 180, bx + 190, py1 - 180], outline=chalk, width=4)
pts = [(1060, 270), (1180, 330), (1270, 440), (1330, 550)]
for a, b in zip(pts, pts[1:]): d.line([a, b], fill=PAL["gold"], width=8)
d.polygon([(1350, 590), (1300, 540), (1355, 535)], fill=PAL["gold"])
for (x, y) in [(980, 400), (980, 700), (1100, 560), (1200, 780)]: ball(d, x, y, 22, PAL["cream"])
for (x, y) in [(1380, 470), (1380, 650), (1300, 330), (1300, 780)]: ball(d, x, y, 22, (60, 120, 220))
ball(d, 1060, 270, 30, PAL["garnet"]); d.ellipse([1316, 540, 1376, 600], outline=PAL["garnet"], width=8)
d.text((1000, 205), "LEFT WING", font=F(28), fill=chalk); d.text((1210, 610), "No.9", font=F(34), fill=PAL["gold"])
place(im, cutout("cut_flick", 640), 1540, 420, shadow=shade(PAL["slate"], .5))
d.text((270, 120), "RAPHINHA UNDER FLICK", font=AN(70), fill=PAL["gold"])
chrome(im, 3); caption(im, "Flick took him off the touchline."); credit(im, "Illustration")
frames["4-board"] = im

# 5. THE PRESS: red chapter, real pressing photos as greyscale cut-outs, one word per card
im = ground((214, 72, 52), 5, stad).convert("RGB")
place(im, cutout("cut_press_run", 760), 140, 300, shadow=(150, 40, 30))
place(im, cutout("cut_press_lead", 860), 1150, 210, shadow=(150, 40, 30))
d = ImageDraw.Draw(im); f = AN(230); t = "200%"; w = d.textlength(t, font=f); d.text(((W - w) / 2, 330), t, font=f, fill=PAL["cream"])
label(im, (W - 520) // 2, 640, "“If before I was at 100%,", "now it's 200%.”", bg=PAL["ink"], s=36)
chrome(im, 4); caption(im, "He starts the attack himself."); credit(im, "Photos via Sports Illustrated, CBS Sports")
frames["5-press"] = im

# 6. THE RACE: cream, head discs like a club badge table, Mbappé visible (Real Madrid), gameweek tag
im = ground(PAL["cream"], 6).convert("RGB"); d = ImageDraw.Draw(im)
d.text((150, 150), "LA LIGA TOP SCORERS", font=AN(96), fill=PAL["navy"]); label(im, 1460, 165, "GAMEWEEK 15", bg=PAL["garnet"], s=36)
rows = [("Raphinha", "cut_raph_sign", PAL["garnet"]), ("Kylian Mbappé", "cut_mbappe_rm", PAL["navy"])]
for i, (nm, cn, col) in enumerate(rows):
    y = 330 + i * 230; d.ellipse([150, y, 350, y + 200], fill=col)
    head = cutout(cn, 420); head = head.crop((0, 0, head.width, 210)); disc = Image.new("L", (200, 200), 0); ImageDraw.Draw(disc).ellipse([0, 0, 199, 199], fill=255)
    hx = Image.new("RGBA", (200, 200)); hx.paste(head, ((200 - head.width) // 2, -2), head); im.paste(hx, (150, y), ImageChops.multiply(disc, hx.split()[3]))
    d.text((400, y + 50), f"{i + 1}. {nm}", font=AN(84), fill=PAL["navy"])
    d.rounded_rectangle([1120, y + 70, 1120 + (640 if i == 0 else 470), y + 140], radius=14, fill=col)
chrome(im, 5, light=True); caption(im, "...with one of the best in the world chasing him."); credit(im, "Photos via Football España, Real Madrid")
frames["6-race"] = im

for k, im in frames.items(): im.save(OUT + f"sample-{k}.png")
th = [im.resize((640, 360), Image.LANCZOS) for im in frames.values()]
sheet = Image.new("RGB", (640 * 3 + 40, 360 * 2 + 30), (10, 10, 10))
for i, t in enumerate(th): sheet.paste(t, (10 + (i % 3) * 650, 10 + (i // 3) * 370))
sheet.save(OUT + "sheet.jpg", quality=90); print("ok", list(frames))
