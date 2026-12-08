"""Header idea (Harry 8 Dec: "still more colour, and for the header too it can be better"): before/after on a real frame.
The gold logo lockup (kit2.brand_big) replaces the white KNOWITBALL pill; the chapter bar fills green to gold, done
chapters get gold dots, the chapter you're in is a gold pill. Picture only, not yet wired into the video builds.
    python3 header_demo.py <frame.png> <out.png>"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics"); from kit2 import brand_big
R = "/home/user/Tierlist/.recordings/"; F = lambda n: ImageFont.truetype(R + "fonts/Poppins-ExtraBold.ttf", n)
src = Image.open(sys.argv[1]).convert("RGBA"); W, H = src.size
names = ["THE DOUBT", "LEEDS", "THE WINGER", "#3 POSITION", "#2 THE PRESS", "#1 THE NINE", "THE TEST", "THE HABIT"]; cur = 3
im = src.copy(); top = src.crop((0, 4, W, 5)).resize((W, 150)); im.paste(top, (0, 0))
brand_big(im, x1=470, y=30, icon=78, size=44)
x0, x1, y = 520, W - 90, 72; d = ImageDraw.Draw(im)
d.rounded_rectangle([x0 - 4, y - 14, x1 + 4, y + 14], 14, fill=(20, 24, 34), outline=(255, 190, 30), width=2)
xs = [x0 + 40 + i * (x1 - x0 - 80) / (len(names) - 1) for i in range(len(names))]; xc = xs[cur]
grad = Image.new("RGBA", (int(xc - x0), 20)); gd = ImageDraw.Draw(grad)
for i in range(grad.width):
    k = i / max(1, grad.width - 1); gd.line([(i, 0), (i, 19)], fill=(int(40 + 215 * k), int(205 - 15 * k), int(90 - 60 * k), 255))
m = Image.new("L", grad.size); ImageDraw.Draw(m).rounded_rectangle([0, 0, grad.width - 1, 19], 10, fill=255); im.paste(grad, (x0, y - 10), m)
gl = Image.new("RGBA", im.size); ImageDraw.Draw(gl).ellipse([xc - 26, y - 26, xc + 26, y + 26], fill=(255, 190, 30, 170)); im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(10)))
d = ImageDraw.Draw(im)
for i, (x, n) in enumerate(zip(xs, names)):
    if i < cur: d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=(255, 205, 60), outline=(60, 22, 0), width=2)
    elif i == cur: d.ellipse([x - 14, y - 14, x + 14, y + 14], fill=(255, 255, 255), outline=(255, 190, 30), width=5)
    else: d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(70, 78, 96))
    f = F(25 if i == cur else 20); w = d.textlength(n, font=f)
    if i == cur:
        d.rounded_rectangle([x - w / 2 - 16, y + 22, x + w / 2 + 16, y + 66], 12, fill=(255, 190, 30)); d.text((x - w / 2, y + 24), n, font=f, fill=(20, 12, 0))
    else: d.text((x - w / 2, y + 26), n, font=f, fill=(255, 220, 140) if i < cur else (140, 148, 168))
out = Image.new("RGB", (W, H * 2 + 20), (0, 0, 0)); out.paste(src.convert("RGB"), (0, 0)); out.paste(im.convert("RGB"), (0, H + 20))
out.save(sys.argv[2]); print("ok")
