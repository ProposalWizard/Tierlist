# Vertical cover for the Dele short in the style of the long video's thumbnail A "PRIME" (Harry, 12 Dec 2026:
# "create a custom one that's similar to the youtube thumbnail where it said prime"): dark green glow, a huge yellow
# PRIME behind Dele's head, Dele (cut out of thumbnail A with rembg birefnet-general) in front, filling the frame.
#   python3 docs/marketing/videos/v50-dele/build/short_cover_prime.py   -> .recordings/v50-dele/cover-short-prime-9x16.png
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance
REPO = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + "/../../../../..")
W, H = 1080, 1920; YEL = (255, 214, 0); WHITE = (255, 255, 255)
BLACK = lambda s: ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Black.otf", s)
# background: the thumbnail's green, lighter in the middle
yy, xx = np.mgrid[0:H, 0:W]; r = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H * 0.42) / H) ** 2)
k = np.clip(r / 0.75, 0, 1)[..., None]; inner = np.array([44, 128, 62]); outer = np.array([14, 48, 24])
im = Image.fromarray((inner * (1 - k) + outer * k).astype("uint8")).convert("RGBA")
d = ImageDraw.Draw(im)
# PRIME, as wide as the frame allows
size = 400
while d.textlength("PRIME", font=BLACK(size)) > W - 60: size -= 4
d.text((W / 2, 700), "PRIME", font=BLACK(size), fill=YEL, anchor="mm")
d.text((W / 2, 470), "DELE ALLI  ·  2016/17", font=BLACK(52), fill=WHITE, anchor="mm")
# Dele in front, bottom of the frame, head over the lower half of the letters
p = Image.open(REPO + "/.recordings/v50-dele/dele_cut.png").convert("RGBA")
sc = 1.95; p = p.resize((int(p.width * sc), int(p.height * sc)), Image.LANCZOS)
p = p.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2)); p = ImageEnhance.Contrast(p).enhance(1.05)
sh = Image.new("RGBA", p.size, (0, 0, 0, 0)); sh.putalpha(p.getchannel("A").point(lambda v: int(v * 0.5)))
x = int(W / 2 - p.width / 2 + 10); y = H - p.height
im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)), (x + 12, y + 16)); im.alpha_composite(p, (x, y))
out = REPO + "/.recordings/v50-dele/cover-short-prime-9x16.png"; im.convert("RGB").save(out); print(out, "Dele top at y", y)
