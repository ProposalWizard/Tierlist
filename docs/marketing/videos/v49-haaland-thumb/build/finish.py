"""Finish the Haaland long-video thumbnail: the picked photo (city_a) + title text + small KNOWITBALL mark.
Makes 3 for YouTube Test & Compare: A "24 TOUCHES", B "10 TOUCHES / 0 SHOTS", C clean (no text).
Run: python3 docs/marketing/videos/v49-haaland-thumb/build/finish.py"""
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import os
R = '/home/user/Tierlist/.recordings/v49-haaland-thumb'
FONT = '/home/user/Tierlist/.recordings/fonts/Poppins-ExtraBold.ttf'
LOGO = '/home/user/Tierlist/public/brand/knowitball-logo.png'
W, H = 2560, 1440
os.makedirs(f'{R}/final2', exist_ok=True)
base = Image.open(f'{R}/higgs/city_a.png').convert('RGB').resize((W, H), Image.LANCZOS)
# darken the left so the words read on any phone
sh = Image.new('L', (W, H), 0); g = ImageDraw.Draw(sh)
for x in range(W):
    a = int(max(0, 1 - x / (W * 0.58)) ** 1.4 * 190)
    g.line([(x, 0), (x, H)], fill=a)
base = Image.composite(Image.new('RGB', (W, H), (6, 10, 20)), base, sh)

def word(d, xy, s, size, fill, shadow=True):
    f = ImageFont.truetype(FONT, size)
    if shadow:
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
    im.save(f'{R}/final2/{name}_2560x1440.jpg', quality=93)
    im.resize((1280, 720), Image.LANCZOS).save(f'{R}/final2/{name}_1280x720.jpg', quality=92)
    im.resize((320, 180), Image.LANCZOS).save(f'{R}/final2/{name}_320x180.jpg', quality=92)

YEL, WHT = (255, 214, 0), (255, 255, 255)
a = base.copy(); d = ImageDraw.Draw(a)
word(d, (110, 330), '24', 560, YEL)
word(d, (130, 930), 'TOUCHES', 190, WHT)
mark(a); save(a, 'A_24_touches')

b = base.copy(); d = ImageDraw.Draw(b)
word(d, (110, 300), '10 TOUCHES', 210, WHT)
word(d, (110, 560), '0 SHOTS', 300, YEL)
word(d, (120, 930), 'STILL ELITE?', 120, WHT)
mark(b); save(b, 'B_10_touches_0_shots')

c = Image.open(f'{R}/higgs/city_a.png').convert('RGB').resize((W, H), Image.LANCZOS)
mark(c); save(c, 'C_clean')
print('ok')

# Round 2 (Harry, 11 Dec: "I don't rlly rate the tags - something more pulling"): hooks, not stats.
RED = (255, 60, 60)
d1 = base.copy(); d = ImageDraw.Draw(d1)
word(d, (110, 280), 'LAZY...', 300, RED)
word(d, (110, 640), 'OR GENIUS?', 190, YEL)
mark(d1); save(d1, 'D_lazy_or_genius')

e = base.copy(); d = ImageDraw.Draw(e)
word(d, (110, 300), "HE DOESN'T", 200, WHT)
word(d, (110, 530), 'NEED', 330, YEL)
word(d, (110, 900), 'THE BALL', 200, WHT)
mark(e); save(e, 'E_doesnt_need_the_ball')

g2 = base.copy(); d = ImageDraw.Draw(g2)
word(d, (110, 360), 'PASSENGER?', 205, WHT)
bb = word(d, (110, 690), 'WATCH AGAIN', 150, YEL)
mark(g2); save(g2, 'F_passenger')
print('round 2 ok')
