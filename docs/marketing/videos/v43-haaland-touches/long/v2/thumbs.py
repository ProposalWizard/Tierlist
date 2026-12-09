"""YouTube cover options for 001 Haaland Paradox long (1280x720). Uses the video's own Tifo Haaland sprites.
python3 thumbs.py  -> .recordings/v43/long/thumb/cover_*.jpg"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
T = "/home/user/Tierlist/.recordings/v43/long/thumb/"
F = "/home/user/Tierlist/.recordings/fonts/Poppins-ExtraBold.ttf"
W, H = 1280, 720; YEL = (255, 214, 0); GRN = (40, 200, 90); RED = (230, 50, 50); WHITE = (255, 255, 255); INK = (15, 18, 28)
def font(s): return ImageFont.truetype(F, s)
def bg(name, dark=0.45, blur=3):
    b = Image.open(T + f"bg_{name}.png").convert("RGBA").resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))
    return Image.alpha_composite(b, Image.new("RGBA", (W, H), (0, 0, 0, int(255 * dark))))
def man(pose, h, outline=9):
    m = Image.open(T + f"h_{pose}.png").convert("RGBA"); m = m.crop(m.getbbox())
    s = h / m.height; m = m.resize((int(m.width * s), h), Image.LANCZOS)
    pad = outline + 4; c = Image.new("RGBA", (m.width + 2 * pad, m.height + 2 * pad)); c.alpha_composite(m, (pad, pad))
    a = c.getchannel("A").filter(ImageFilter.MaxFilter(outline * 2 + 1))
    o = Image.new("RGBA", c.size, WHITE + (0,)); o.putalpha(a); o.alpha_composite(c)
    sh = Image.new("RGBA", c.size, (0, 0, 0, 0)); sh.putalpha(a.point(lambda v: v * 0.6)); sh = sh.filter(ImageFilter.GaussianBlur(14))
    out = Image.new("RGBA", (c.width + 30, c.height + 30)); out.alpha_composite(sh, (18, 18)); out.alpha_composite(o, (0, 0)); return out
def label(im, xy, text, size, fg=INK, bgc=WHITE, pad=(18, 8), tilt=0):
    f = font(size); d = ImageDraw.Draw(im); bb = d.textbbox((0, 0), text, font=f)
    w, h = bb[2] - bb[0] + 2 * pad[0], bb[3] - bb[1] + 2 * pad[1]
    t = Image.new("RGBA", (w, h), bgc + (255,)); ImageDraw.Draw(t).text((pad[0] - bb[0], pad[1] - bb[1]), text, font=f, fill=fg)
    if tilt: t = t.rotate(tilt, expand=True, resample=Image.BICUBIC)
    im.alpha_composite(t, (int(xy[0]), int(xy[1]))); return w, h
def big(im, xy, text, size, fill=WHITE, stroke=10):
    ImageDraw.Draw(im).text(xy, text, font=font(size), fill=fill, stroke_width=stroke, stroke_fill=INK)
def brand(im): label(im, (W - 250, H - 62), "KNOWITBALL", 28, fg=WHITE, bgc=INK)

# A: the number. "24 TOUCHES" huge, Haaland hands on hips, smug.
im = bg("stadium_warm"); m = man("hips", 700); im.alpha_composite(m, (W - m.width - 30, H - m.height + 120))
big(im, (50, 40), "24", 300, fill=YEL, stroke=12); label(im, (60, 370), "TOUCHES", 84)
label(im, (60, 500), "...and he still scored", 46, fg=WHITE, bgc=GRN, tilt=2); brand(im); im.convert("RGB").save(T + "cover_A_24touches.jpg", quality=92)

# B: the paradox. Two Haalands: 10 touches = "DISASTER" (sad), 24 touches = "GENIUS" (celebrating).
im = bg("stadium_cold", dark=0.5); d = ImageDraw.Draw(im); d.line([(W // 2, 0), (W // 2, H)], fill=WHITE, width=8)
a = man("dejected", 470); im.alpha_composite(a, (W // 4 + 40 - a.width // 2 + 80, H - a.height + 40))
b = man("celebrate", 520); im.alpha_composite(b, (3 * W // 4 + 120 - b.width // 2, H - b.height + 40))
big(im, (40, 20), "10", 150, fill=WHITE); label(im, (30, 190), "\"MISSING\"", 50, fg=WHITE, bgc=RED, tilt=-3)
big(im, (W // 2 + 40, 20), "24", 150, fill=YEL); label(im, (W // 2 + 30, 190), "GENIUS", 50, fg=INK, bgc=YEL, tilt=3)
label(im, (W // 2 - 175, H - 100), "SAME PLAYER?", 50); im.convert("RGB").save(T + "cover_B_same_player.jpg", quality=92)

# C: the question. Haaland pointing, big "?" and "WHY DOESN'T HE TOUCH THE BALL?"
im = bg("stadium_warm", dark=0.55); m = man("idle", 720); im.alpha_composite(m, (60, H - m.height + 140))
big(im, (W - 250, 40), "?", 380, fill=YEL, stroke=14)
label(im, (440, 230), "HE BARELY", 78); label(im, (440, 350), "TOUCHES IT", 78, fg=INK, bgc=YEL, tilt=-2)
label(im, (450, 480), "so how does he score?", 46, fg=WHITE, bgc=INK); brand(im); im.convert("RGB").save(T + "cover_C_question.jpg", quality=92)

# D: the result. Celebrating Haaland, "FEWEST TOUCHES / MOST GOALS" with three golden boots.
im = bg("stadium_warm", dark=0.4); m = man("celebrate", 760); im.alpha_composite(m, (W - m.width - 10, H - m.height + 110))
label(im, (50, 70), "FEWEST TOUCHES", 76, fg=WHITE, bgc=RED, tilt=-2); label(im, (50, 200), "MOST GOALS", 92, fg=INK, bgc=YEL, tilt=2)
label(im, (60, 360), "3 GOLDEN BOOTS", 60, fg=WHITE, bgc=INK, tilt=-1); im.convert("RGB").save(T + "cover_D_fewest_most.jpg", quality=92)
print("ok")
