"""Finish the two Dele thumbnails (same look as v49's finish.py): darkened left, big words, small KNOWITBALL mark.
B: "8 IN 6" (yellow) + "GAMES · AGED 20" (white). C: "AGED 19". Plus a clean (no words) copy of each, and a side-by-side sheet.
Run after the renders: python3 docs/marketing/videos/v50-dele/thumb3d/finish.py"""
from PIL import Image, ImageDraw, ImageFont
import os
R = '/home/user/Tierlist/.recordings/v50-dele/thumb3d'
FONT = '/home/user/Tierlist/.recordings/fonts/Poppins-ExtraBold.ttf'
LOGO = '/home/user/Tierlist/public/brand/knowitball-logo.png'
W, H = 2560, 1440
YEL, WHT = (255, 214, 0), (255, 255, 255)
OUT = f'{R}/final'
os.makedirs(OUT, exist_ok=True)


def dark_left(im, reach=0.58, strength=190):
    sh = Image.new('L', (W, H), 0); g = ImageDraw.Draw(sh)
    for x in range(W):
        g.line([(x, 0), (x, H)], fill=int(max(0, 1 - x / (W * reach)) ** 1.4 * strength))
    return Image.composite(Image.new('RGB', (W, H), (6, 10, 20)), im, sh)


def word(d, xy, s, size, fill):
    f = ImageFont.truetype(FONT, size)
    for o in (10, 6):
        d.text((xy[0] + o, xy[1] + o), s, font=f, fill=(0, 0, 0))
    d.text(xy, s, font=f, fill=fill)
    return d.textbbox(xy, s, font=f)


def mark(im):
    lg = Image.open(LOGO).convert('RGBA'); lg.thumbnail((92, 92))
    d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT, 46)
    im.paste(lg, (110, H - 160), lg)
    d.text((110 + lg.width + 22, H - 160 + (lg.height - 60) // 2), 'KNOWITBALL', font=f, fill=(235, 238, 245))


def save(im, name):
    im.save(f'{OUT}/{name}_2560x1440.jpg', quality=93)
    im.resize((1280, 720), Image.LANCZOS).save(f'{OUT}/{name}_1280x720.jpg', quality=92)
    im.resize((320, 180), Image.LANCZOS).save(f'{OUT}/{name}_320x180.jpg', quality=92)
    return im


def load(n):
    return Image.open(f'{R}/{n}_clean_thumb.png').convert('RGB').resize((W, H), Image.LANCZOS)


made = {}
b0 = load('B')
c = b0.copy(); mark(c); made['B_clean'] = save(c, 'B_clean')
b = dark_left(b0); d = ImageDraw.Draw(b)
word(d, (100, 330), '8 IN 6', 345, YEL)
word(d, (112, 730), 'GAMES · AGED 20', 104, WHT)
mark(b); made['B_8in6'] = save(b, 'B_8in6')

if os.path.exists(f'{R}/C_clean_thumb.png'):
    c0 = load('C')
    c = c0.copy(); mark(c); made['C_clean'] = save(c, 'C_clean')
    cc = dark_left(c0, reach=0.5, strength=170); d = ImageDraw.Draw(cc)
    word(d, (110, 120), 'AGED 19', 330, YEL)
    mark(cc); made['C_aged19'] = save(cc, 'C_aged19')

# side-by-side sheet: big on top, the phone-size copies under each
names = [n for n in ('B_8in6', 'C_aged19', 'B_clean', 'C_clean') if n in made]
tw, th = 1280, 720
sheet = Image.new('RGB', (tw * 2 + 60, (th + 40) * 2 + 260), (18, 20, 26)); sd = ImageDraw.Draw(sheet)
lab = ImageFont.truetype(FONT, 30)
for i, n in enumerate(names):
    x = 20 + (i % 2) * (tw + 20); y = 20 + (i // 2) * (th + 60)
    sheet.paste(made[n].resize((tw, th), Image.LANCZOS), (x, y)); sd.text((x, y + th + 8), n, font=lab, fill=(220, 220, 230))
y = 20 + 2 * (th + 60)
for i, n in enumerate(names):
    sheet.paste(made[n].resize((320, 180), Image.LANCZOS), (20 + i * 340, y))
sheet.save(f'{OUT}/sheet.jpg', quality=90)
print('ok', names)
