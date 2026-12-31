"""Full-time thumbnails: one real photo (or two), one short line. python3 thumb.py font.ttf"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageOps
F = sys.argv[1]; O = "/dev/shm/ft/th/"; YEL, RED, WH, INK = (255, 214, 40), (216, 20, 32), (255, 255, 255), (12, 14, 18)
def pic(i, w, h, zoom=1., cx=.5, cy=.5, grey=False):
    m = Image.open(f"/dev/shm/ft/p{i}.jpg").convert("RGB"); k = max(w / m.width, h / m.height) * zoom; m = m.resize((int(m.width * k + 1), int(m.height * k + 1)), Image.LANCZOS); x = min(max(0, int(m.width * cx - w / 2)), m.width - w); y = min(max(0, int(m.height * cy - h / 2)), m.height - h); m = m.crop((x, y, x + w, y + h))
    if grey: m = ImageOps.colorize(ImageOps.grayscale(m), (8, 8, 10), (225, 222, 215))
    return ImageEnhance.Color(ImageEnhance.Contrast(m).enhance(1.08)).enhance(1.1)
def two(a, b):
    im = Image.new("RGB", (1280, 720)); im.paste(b, (1280 - b.width, 0)); k = Image.new("L", a.size, 0); ImageDraw.Draw(k).polygon([(0, 0), (690, 0), (630, 720), (0, 720)], fill=255); im.paste(a, (0, 0), k); ImageDraw.Draw(im).line([(691, 0), (631, 720)], fill=WH, width=9); return im
def box(im, t, x, y, size, bg=RED, fg=WH, anchor="mm"):
    d = ImageDraw.Draw(im); f = ImageFont.truetype(F, size); b = d.textbbox((0, 0), t, font=f); w, h = b[2] - b[0], b[3] - b[1]; p = size * .17
    if anchor == "lm": x += w / 2 + p
    if bg: d.rectangle([x - w / 2 - p, y - h / 2 - p, x + w / 2 + p, y + h / 2 + p], fill=bg)
    d.text((x - w / 2 - b[0], y - h / 2 - b[1]), t, font=f, fill=fg, **({} if bg else dict(stroke_width=10, stroke_fill=INK)))
def save(im, n): im.save(O + n + ".png")
im = pic(48, 1280, 720, 1.25, .56, .42); box(im, "THEY DON'T", 60, 480, 120, None, WH, "lm"); box(im, "WANT THE BALL", 60, 615, 120, RED, WH, "lm"); save(im, "bri-1")
im = two(pic(48, 760, 720, 1.1, .5, .3), pic(170, 760, 720, 1.5, .5, .3)); box(im, "HAVE THE BALL", 640, 620, 130); save(im, "bri-2")
im = pic(76, 1280, 720, 1.2, .55, .3); box(im, "£0", 200, 170, 260, RED); save(im, "lee-1")
im = two(pic(123, 760, 720, 1.1, .62, .3, True), pic(76, 760, 720, 1.5, .56, .3)); box(im, "HE LEFT FOR £0", 640, 620, 130); save(im, "lee-2")
im = pic(171, 1280, 720, 1.25, .3, .4); box(im, "AWAY: 16", 900, 470, 120, YEL, INK); box(im, "HOME: 10", 900, 620, 120, RED); save(im, "che-1")
im = two(pic(164, 760, 720, 1.4, .42, .3), pic(87, 760, 720, 1.7, .45, .25)); box(im, "ONLY GOOD AWAY?", 640, 620, 130); save(im, "che-2")
im = pic(190, 1280, 720, 1.3, .5, .3); box(im, "WHY SO SLOW?", 640, 610, 150); save(im, "cit-1")
im = two(pic(156, 760, 720, 1.1, .5, .4), pic(149, 760, 720, 1.5, .55, .2)); box(im, "1 GOAL IN 15 MINS", 640, 620, 125); save(im, "cit-2")
im = pic(235, 1280, 720, 1.2, .5, .3); box(im, "5TH", 230, 180, 240, RED); box(im, "AT HALF-TIME", 640, 620, 130, YEL, INK); save(im, "ars-1")
im = pic(234, 1280, 720, 1.15, .52, .3); box(im, "STOP AT HALF-TIME", 640, 620, 130); save(im, "ars-2")
im = pic(316, 1280, 720, 1.1, .5, .3); box(im, "NOT A STRIKER", 640, 620, 150); save(im, "bar-1")
im = two(pic(288, 760, 720, 1.2, .6, .4), pic(282, 760, 720, 1.5, .55, .3)); box(im, "YOU? UP FRONT?", 640, 620, 125); save(im, "bar-2")
S = Image.new("RGB", (1300, 6 * 246), (40, 40, 44))
for n, g in enumerate(("bri", "lee", "che", "cit", "ars", "bar")):
    for k in (1, 2): m = Image.open(f"{O}{g}-{k}.png"); S.paste(m.resize((427, 240)), ((k - 1) * 435, n * 246)); S.paste(m.resize((168, 94)), (890 + (k - 1) * 180, n * 246 + 70))
S.save(O + "sheet.jpg", quality=88)
