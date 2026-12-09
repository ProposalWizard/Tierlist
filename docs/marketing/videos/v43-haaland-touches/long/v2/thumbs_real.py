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
