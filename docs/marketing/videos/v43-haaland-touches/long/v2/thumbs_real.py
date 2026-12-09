"""3 YouTube Test & Compare thumbnails for 001 Haaland long, ONE idea in 3 looks (Harry, 9 Dec: "narrow down to one type",
"he barely touches it, so how does he score"; people read top-left to bottom-right, so the words sit top-left).
T1 and T2 are real photo cut-outs in the Cunha style (green pitch, yellow box); T3 is the video's own drawn Haaland.
python3 thumbs_real.py  ->  .recordings/v43/long/thumb/yt_T1.jpg yt_T2.jpg yt_T3.jpg"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(HERE, "../../../_shared"); sys.path.insert(0, SH)
cwd = os.getcwd(); os.chdir(SH); import yt_thumb3 as T3; os.chdir(cwd)
B, T2 = T3.B, T3.T2; W, H, YEL = 1280, 720, (255, 214, 0)
R = "/home/user/Tierlist/.recordings/"; OUT = R + "v43/long/thumb/"
def sub(im, text, x, y, size=50):
    d = ImageDraw.Draw(im); f = B.PX(size); bb = d.textbbox((0, 0), text, font=f)
    d.rectangle([x, y, x + bb[2] - bb[0] + 40, y + bb[3] - bb[1] + 30], fill=(12, 14, 18)); d.text((x + 20 - bb[0], y + 15 - bb[1]), text, font=f, fill=(255, 255, 255))
def dots(im, x0, y0, w, h, n=24, seed=4):
    """A small touch map: a pitch half with n dots (his touches), drawn, not data-exact."""
    d = ImageDraw.Draw(im); d.rounded_rectangle([x0, y0, x0 + w, y0 + h], 14, fill=(20, 90, 40), outline=(255, 255, 255), width=5)
    d.line([(x0 + w // 2, y0), (x0 + w // 2, y0 + h)], fill=(255, 255, 255), width=3)
    d.rectangle([x0 + w - w // 6, y0 + h // 4, x0 + w, y0 + 3 * h // 4], outline=(255, 255, 255), width=3)
    rng = np.random.default_rng(seed)
    for _ in range(n):
        x = x0 + w * (0.55 + 0.42 * rng.random()); y = y0 + h * (0.12 + 0.76 * rng.random())
        d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=YEL, outline=(0, 0, 0), width=3)

# T1: the scream, real photo, words top-left, a 24-dot touch map bottom-left
im = T2.pitch(); C, s = T3.cut(R + "statics/photos/cut_haaland_scream.png", 700, 9); T3.shadowed(im, C, W - C.width + 330, H - C.height + 20)
T3.label(im, "HE BARELY|TOUCHES IT", 40, 34, 560, size=120, tilt=-2)
sub(im, "so how does he score?", 52, 360)
dots(im, 52, 470, 330, 200); ImageDraw.Draw(im).text((400, 600), "24", font=B.PX(84), fill=YEL, stroke_width=7, stroke_fill=(0, 0, 0))
T3.save(im, OUT + "yt_T1.jpg")

# T2: fists up, the ball in the net behind, words top-left
im = T2.pitch(); T3.goal(im, 720, 40, 500, 230, ball_at=(1150, 100), ball_r=38)
C, s = T3.cut(R + "statics/photos/cut_haaland_fists.png", 640, 9); T3.shadowed(im, C, W - C.width + 30, H - C.height + 30)
T3.label(im, "BARELY|TOUCHES IT", 40, 40, 520, size=124, tilt=-2)
sub(im, "...still scores", 52, 370, 56)
T3.save(im, OUT + "yt_T2.jpg")

# T3: the drawn Haaland (the video's own look), stadium, words top-left
bg = Image.open(OUT + "bg_stadium_warm.png").convert("RGBA").resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3))
im = Image.alpha_composite(bg, Image.new("RGBA", (W, H), (0, 0, 0, 120)))
m = Image.open(OUT + "h_hips.png").convert("RGBA"); m = m.crop(m.getbbox()); sc = 760 / m.height; m = m.resize((int(m.width * sc), 760), Image.LANCZOS)
m = B.outline2(T3.pad(m, 14), 8); T3.shadowed(im, m, W - m.width - 20, H - m.height + 150)
T3.label(im, "HE BARELY|TOUCHES IT", 40, 34, 560, size=120, tilt=-2)
sub(im, "so how does he score?", 52, 360)
T3.save(im, OUT + "yt_T3.jpg")

# THE HAALAND PARADOX (Harry, 9 Dec: "let's try a Haaland paradox thumbnail"), in the Cunha "THE CUNHA SLIP / EXPLAINED" look:
# dark spotlit background, white title top-left, green EXPLAINED box, the real cut-out right, one yellow stamp.
def paradox(out, photo, h, dx, stamp_xy):
    im = Image.new("RGBA", (W, H), (12, 14, 18, 255))
    g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).ellipse([560, -120, 1380, 820], fill=120)
    im = Image.composite(Image.new("RGBA", (W, H), (70, 84, 96, 255)), im, g.filter(ImageFilter.GaussianBlur(120)))
    C, s = T3.cut(R + photo, h, 9); T3.shadowed(im, C, W - C.width + dx, H - C.height + 20)
    d = ImageDraw.Draw(im); y = 70
    for ln in ("THE HAALAND", "PARADOX"):
        f = B.PX(130)
        while d.textlength(ln, font=f) > 600: f = B.PX(f.size - 4)
        bb = d.textbbox((0, 0), ln, font=f); d.text((50 + 7 - bb[0], y + 7 - bb[1]), ln, font=f, fill=(0, 0, 0)); d.text((50 - bb[0], y - bb[1]), ln, font=f, fill=(255, 255, 255)); y += bb[3] - bb[1] + 26
    f2 = B.PX(70); bb = d.textbbox((0, 0), "EXPLAINED", font=f2); y += 14
    d.rectangle([44, y, 44 + bb[2] - bb[0] + 56, y + bb[3] - bb[1] + 42], fill=B.GREEN); d.text((72 - bb[0], y + 21 - bb[1]), "EXPLAINED", font=f2, fill=(10, 12, 16))
    T3.label(im, "24 TOUCHES|1 GOAL", stamp_xy[0], stamp_xy[1], 330, size=64, tilt=3)
    T3.save(im, out)
paradox(OUT + "yt_P1_scream.jpg", "statics/photos/cut_haaland_scream.png", 700, 330, (60, 470))
paradox(OUT + "yt_P2_fists.jpg", "statics/photos/cut_haaland_fists.png", 660, 40, (60, 470))

# The Cunha look exactly (Harry, 9 Dec: "let's also try one in the cunha style"): green striped pitch, the real cut-out
# big on the left, black-on-yellow words top-right, one curved yellow arrow into one red circle (the ball at his feet).
import math
def cunha_style(out, words):
    im = T2.pitch(); C, s = T3.cut(R + "statics/photos/cut_haaland_fists.png", 720, 9)
    hx, hy = -30, H - C.height + 40; T3.shadowed(im, C, hx, hy)
    bx_, by_ = 830, H - 90                        # the ball, just in front of his boot
    ball = Image.open("/home/user/Tierlist/public/star/ball.png").convert("RGBA").resize((64, 64), Image.LANCZOS)
    im.alpha_composite(ball, (bx_ - 32, by_ - 32)); T3.ring(im, bx_, by_, 70, 56)
    x, y, lw, lh = T3.label(im, words, W - 40, 50, 560, size=140, anchor="tr", tilt=3)
    d = ImageDraw.Draw(im); P0 = (x + lw * 0.5, y + lh + 5); P1 = (W - 180, H - 40); P2 = (bx_ + 86, by_ - 4)
    pts = [((1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0], (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1]) for t in np.linspace(0, 0.93, 40)]
    d.line(pts, fill=(0, 0, 0), width=26, joint="curve"); d.line(pts, fill=YEL, width=16, joint="curve")
    (ax, ay), (ex, ey) = pts[-3], pts[-1]; ang = math.atan2(ey - ay, ex - ax)
    tip = [(ex + 34 * math.cos(ang), ey + 34 * math.sin(ang)), (ex + 26 * math.cos(ang + 2.0), ey + 26 * math.sin(ang + 2.0)), (ex + 26 * math.cos(ang - 2.0), ey + 26 * math.sin(ang - 2.0))]
    d.polygon(tip, fill=YEL, outline=(0, 0, 0), width=4)
    T3.save(im, out)
cunha_style(OUT + "yt_C1_cunha.jpg", "ONLY 24|TOUCHES?")

# The stadium look without the paradox title (Harry, 9 Dec: "let's do a non haaland paradox - i liked the one in the stadium").
# T3's stadium and words; A = real photo, B = the drawn swing. No white outline on players.
def stadium(out, hero, hh, dx, ball=None):
    bg = Image.open(OUT + "bg_stadium_warm.png").convert("RGBA").resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3))
    im = Image.alpha_composite(bg, Image.new("RGBA", (W, H), (0, 0, 0, 120)))
    m = Image.open(hero).convert("RGBA"); m = m.crop(m.getbbox()); sc = hh / m.height; m = m.resize((int(m.width * sc), hh), Image.LANCZOS)
    T3.shadowed(im, m, W - m.width + dx, H - m.height + 20)
    if ball:
        b = Image.open("/home/user/Tierlist/public/star/ball.png").convert("RGBA").resize((76, 76), Image.LANCZOS)
        im.alpha_composite(b, (W - m.width + dx + int(ball[0] * m.width) - 38, H - m.height + 20 + int(ball[1] * hh) - 38))
    T3.label(im, "HE BARELY|TOUCHES IT", 40, 34, 560, size=120, tilt=-2)
    sub(im, "so how does he score?", 52, 360)
    T3.save(im, out)
stadium(OUT + "yt_S_real.jpg", R + "statics/photos/cut_haaland_scream.png", 700, 330)
stadium(OUT + "yt_S_drawn.jpg", OUT + "h_swing.png", 620, -110, ball=(1.04, 0.80))
