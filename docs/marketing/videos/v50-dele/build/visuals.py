"""v50 Dele: thumbnails, comment cards and stat cards (1920x1080).
Inputs (not in git): .recordings/v50-dele/src/*.png cut-outs. Output: .recordings/v50-dele/out/
Run: python3 docs/marketing/videos/v50-dele/build/visuals.py"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../../../.recordings'))
SRC, OUT = f'{R}/v50-dele/src', f'{R}/v50-dele/out'
os.makedirs(OUT, exist_ok=True)
FB, FS = f'{R}/fonts/Poppins-ExtraBold.ttf', f'{R}/fonts/Poppins-Bold.ttf'
W, H = 1920, 1080
BG, WHITE, GREEN, YEL, GREY, NAVY = (11, 14, 20), (255, 255, 255), (61, 220, 132), (255, 214, 10), (140, 148, 160), (19, 34, 74)
def F(s, bold=True): return ImageFont.truetype(FB if bold else FS, s)

def bg(c1=(16, 20, 30), c2=(5, 6, 10)):
    im = Image.new('RGB', (W, H), c2); d = ImageDraw.Draw(im)
    for r in range(900, 0, -6):  # soft radial glow
        t = r / 900; col = tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3))
        d.ellipse((W / 2 - r * 1.6, H / 2 - r, W / 2 + r * 1.6, H / 2 + r), fill=col)
    return im

def cut(name, h, sharpen=True):
    im = Image.open(f'{SRC}/{name}.png').convert('RGBA'); im = im.crop(im.split()[-1].getbbox())
    im = im.resize((int(im.width * h / im.height), h), Image.LANCZOS)
    if sharpen: im = Image.merge('RGBA', (*ImageEnhance.Sharpness(im.convert('RGB')).enhance(1.6).split(), im.split()[-1]))
    return im

def outline(im, px=10, col=WHITE):
    a = im.split()[-1].filter(ImageFilter.MaxFilter(px * 2 + 1))
    o = Image.new('RGBA', im.size, col + (0,)); o.putalpha(a)
    pad = Image.new('RGBA', im.size, (0, 0, 0, 0)); pad.alpha_composite(o); pad.alpha_composite(im); return pad

def paste(base, im, x, y, shadow=True):
    if shadow:
        s = Image.new('RGBA', im.size, (0, 0, 0, 0)); s.putalpha(im.split()[-1].point(lambda v: v * 0.6))
        s = s.filter(ImageFilter.GaussianBlur(18)); base.paste(s, (x + 14, y + 18), s)
    base.paste(im, (x, y), im)

def box(d, xy, text, font, fill, tcol, pad=(28, 10), anchor='lt'):
    x, y = xy; b = d.textbbox((0, 0), text, font=font)
    w, h = b[2] - b[0] + pad[0] * 2, b[3] - b[1] + pad[1] * 2
    if anchor == 'mt': x -= w // 2
    if anchor == 'rt': x -= w
    d.rounded_rectangle((x, y, x + w, y + h), 14, fill=fill)
    d.text((x + pad[0] - b[0], y + pad[1] - b[1]), text, font=font, fill=tcol); return (x, y, x + w, y + h)

def ctext(d, y, text, font, fill, cx=W // 2):
    b = d.textbbox((0, 0), text, font=font); d.text((cx - (b[2] - b[0]) // 2 - b[0], y), text, font=font, fill=fill)

def brand(d): d.text((W - 60, H - 50), 'KNOWITBALL', font=F(26), fill=(255, 255, 255, 140), anchor='rs')

# ---------- THUMBNAILS ----------
def thumb_vs():
    im = bg((28, 36, 60)).convert('RGBA'); d = ImageDraw.Draw(im)
    d.polygon([(W // 2 + 40, 0), (W, 0), (W, H), (W // 2 - 40, H)], fill=(235, 238, 242, 255))
    dele = outline(cut('dele_clap', 1120), 9); paste(im, dele, 0, H - dele.height + 30)
    bel = outline(cut('bell_cut', 1100, False), 9, (20, 20, 20)); paste(im, bel, W - bel.width + 120, H - bel.height + 60)
    for x, n, c, tc in [(330, '18', YEL, (0, 0, 0)), (1560, '19', (20, 20, 20), WHITE)]:
        box(d, (x, 740), n, F(260), c, tc, (40, 6), 'mt')
    box(d, (W // 2, 50), 'AT 20', F(150), GREEN, (0, 0, 0), (50, 4), 'mt')
    box(d, (W // 2, 470), 'VS', F(90), WHITE, (0, 0, 0), (26, 2), 'mt')
    im.convert('RGB').save(f'{OUT}/thumb_A_vs_bellingham.jpg', quality=93)

def thumb_legends():
    im = bg((30, 40, 70)).convert('RGBA'); d = ImageDraw.Draw(im)
    dele = outline(cut('dele_clap', 1060), 10); paste(im, dele, W - dele.width - 10, H - dele.height + 10)
    d.text((70, 40), '40', font=F(470), fill=YEL)
    box(d, (80, 600), '= GERRARD', F(96), WHITE, (0, 0, 0))
    box(d, (80, 745), '+ LAMPARD', F(96), WHITE, (0, 0, 0))
    box(d, (80, 890), '+ BECKHAM', F(96), WHITE, (0, 0, 0))
    box(d, (720, 120), 'BEFORE 21', F(64), GREEN, (0, 0, 0))
    im.convert('RGB').save(f'{OUT}/thumb_B_legends_40.jpg', quality=93)

def thumb_kane():
    im = bg((40, 30, 30)).convert('RGBA'); d = ImageDraw.Draw(im)
    pair = outline(cut('dele_kane', 1080), 10); paste(im, pair, W - pair.width - 40, H - pair.height + 10)
    box(d, (70, 140), 'KANE:', F(110), WHITE, (0, 0, 0))
    box(d, (70, 300), "BALLON D'OR", F(120), YEL, (0, 0, 0))
    box(d, (70, 560), 'DELE:', F(110), WHITE, (0, 0, 0))
    box(d, (70, 720), 'NO CLUB', F(150), (220, 38, 38), WHITE)
    im.convert('RGB').save(f'{OUT}/thumb_C_kane_no_club.jpg', quality=93)

# ---------- COMMENT CARDS ----------
CARDS = [
 (1, '18 league goals from midfield at 20 years old 😳', 119, 'x'),
 (2, 'Apart from Paul Gascoigne, he was the most naturally gifted player I had the pleasure to watch.', 26, 'x'),
 (3, 'He made the Prem immensely fun.', 51, 'x'),
 (4, 'i feel bad for whoever was not there to witness his prime it was legit legendary stuff', 88, 'x'),
 (5, 'Dele was the guy before Bellingham.', 591, 'yt'),
 (6, 'Bellingham is who Dele was supposed to be', 34, 'yt'),
 (7, "Kane just won Ballon d'Or and Dele Alli is almost out of football entirely. For reference, Dele Alli is 2 years and 8 months younger than Kane.", 752, 'yt'),
 (8, 'Dele played like double or triple the minutes Kane did before 24, people need to realise this', 74, 'yt'),
 (9, "People claim it's a tragedy he didn't make it far enough, but it's really a miracle he made it that far.", 125, 'yt'),
]
def wrap(d, text, font, maxw):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) <= maxw: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur); return lines

def comment_card(n, text, likes, kind):
    text = text.replace('😳', '').strip()  # font has no emoji, so the emoji is dropped
    cw = 1180; f = F(50, False); tmp = ImageDraw.Draw(Image.new('RGB', (1, 1)))
    lines = wrap(tmp, text, f, cw - 200)
    ch = 150 + len(lines) * 68 + 90
    card = Image.new('RGBA', (cw, ch), (0, 0, 0, 0)); d = ImageDraw.Draw(card)
    d.rounded_rectangle((0, 0, cw, ch), 34, fill=(24, 26, 31, 245) if kind == 'yt' else (0, 0, 0, 245), outline=(60, 64, 72), width=2)
    d.ellipse((40, 40, 130, 130), fill=(90, 96, 108))  # avatar, no real face
    d.rounded_rectangle((160, 52, 420, 84), 16, fill=(70, 74, 84))  # hidden username
    d.text((440, 50), '· YouTube' if kind == 'yt' else '· X', font=F(30, False), fill=GREY)
    y = 120
    for ln in lines: d.text((160, y), ln, font=f, fill=WHITE); y += 68
    y += 20
    if kind == 'yt':  # thumbs-up glyph drawn as shapes
        d.rounded_rectangle((160, y + 14, 176, y + 46), 4, fill=WHITE); d.polygon([(180, y + 46), (180, y + 18), (196, y), (204, y + 6), (198, y + 18), (222, y + 18), (218, y + 46)], fill=WHITE)
    else:  # heart
        d.ellipse((160, y + 6, 182, y + 28), fill=(249, 24, 128)); d.ellipse((176, y + 6, 198, y + 28), fill=(249, 24, 128)); d.polygon([(161, y + 20), (197, y + 20), (179, y + 44)], fill=(249, 24, 128))
    d.text((236, y + 2), f'{likes}', font=F(40), fill=WHITE)
    full = Image.new('RGBA', (W, H), (0, 0, 0, 0)); paste(full, card, (W - cw) // 2, (H - ch) // 2)
    full.save(f'{OUT}/card_{n}.png')

# ---------- STAT CARDS ----------
def stat_frame(title, src):
    im = bg(); d = ImageDraw.Draw(im)
    sz = 64
    while d.textlength(title, font=F(sz)) > W - 220: sz -= 2
    box(d, (W // 2, 70), title, F(sz), WHITE, (0, 0, 0), anchor='mt')
    d.text((W // 2, H - 60), src, font=F(28, False), fill=GREY, anchor='ms'); brand(d); return im, d

def bar(d, x, y, w, h, col, label, val, vf=F(64)):
    d.rounded_rectangle((x, y, x + w, y + h), 14, fill=col)
    d.text((x - 30, y + h // 2), label, font=F(54), fill=WHITE, anchor='rm')
    d.text((x + w + 30, y + h // 2), val, font=vf, fill=WHITE, anchor='lm')

def stat_legends():
    im, d = stat_frame('PREMIER LEAGUE GOALS + ASSISTS BEFORE 21', 'Source: Opta')
    u = 26; x0 = 560
    bar(d, x0, 330, 40 * u, 150, YEL, 'DELE', '40', F(90))
    xs = x0
    for n, nm, c in [(15, 'LAMPARD', (90, 140, 230)), (13, 'GERRARD', (220, 60, 60)), (12, 'BECKHAM', (150, 150, 160))]:
        d.rounded_rectangle((xs, 600, xs + n * u - 8, 750), 14, fill=c)
        d.text((xs + (n * u - 8) // 2, 675), f'{n}', font=F(70), fill=WHITE, anchor='mm')
        d.text((xs + (n * u - 8) // 2, 790), nm, font=F(40), fill=WHITE, anchor='mt'); xs += n * u
    d.text((x0 - 30, 675), 'ALL 3', font=F(54), fill=WHITE, anchor='rm')
    d.text((xs + 22, 675), '= 40', font=F(90), fill=WHITE, anchor='lm')
    im.save(f'{OUT}/stat_1_legends.png')

def stat_season():
    im, d = stat_frame('DELE ALLI · PREMIER LEAGUE 2016/17 · AGE 20', 'Source: Premier League, Wikipedia')
    for i, (n, l) in enumerate([('37', 'GAMES'), ('18', 'GOALS'), ('7', 'ASSISTS'), ('2nd', 'SPURS FINISHED')]):
        cx = 300 + i * 440; d.text((cx, 470), n, font=F(220), fill=YEL if l == 'GOALS' else WHITE, anchor='ms')
        d.text((cx, 540), l, font=F(46), fill=GREY, anchor='mt')
    box(d, (W // 2, 720), 'PFA YOUNG PLAYER OF THE YEAR · 2 IN A ROW', F(56), GREEN, (0, 0, 0), anchor='mt')
    im.save(f'{OUT}/stat_2_season.png')

def stat_8in6():
    im, d = stat_frame('DEC 2016 TO JAN 2017', 'Source: Premier League, Wikipedia')
    ctext(d, 200, '8 GOALS', F(250), YEL); ctext(d, 500, 'IN 6 LEAGUE GAMES', F(110), WHITE)
    box(d, (W // 2, 720), 'PLAYER OF THE MONTH · JANUARY', F(60), GREEN, (0, 0, 0), anchor='mt')
    im.save(f'{OUT}/stat_3_8in6.png')

def stat_europe():
    im, d = stat_frame("MOST GOAL INVOLVEMENTS · UNDER-21s · EUROPE'S TOP 5 LEAGUES", 'Source: Opta, April 2017')
    box(d, (W // 2, 230), '1.  DELE ALLI  ·  21', F(110), YEL, (0, 0, 0), (50, 14), 'mt')
    ctext(d, 470, 'BEHIND HIM:', F(54), GREY)
    for i, nm in enumerate(['KYLIAN MBAPPÉ', 'OUSMANE DEMBÉLÉ', 'TIMO WERNER']):
        ctext(d, 560 + i * 110, nm, F(80), WHITE)
    im.save(f'{OUT}/stat_4_europe_u21.png')

def stat_bellingham():
    im, d = stat_frame('AT 20 · LEAGUE GOALS', 'Source: Wikipedia career tables')
    for cx, nm, g, gm, prev, c in [(560, 'DELE 2016/17', '18', 'in 37 games', '1 top-flight season before', YEL), (1360, 'BELLINGHAM 2023/24', '19', 'in 28 games', '3 Bundesliga seasons before', WHITE)]:
        d.text((cx, 260), nm, font=F(60), fill=WHITE, anchor='mt')
        d.text((cx, 620), g, font=F(300), fill=c, anchor='ms')
        d.text((cx, 660), gm, font=F(60, False), fill=WHITE, anchor='mt')
        d.text((cx, 790), prev, font=F(44, False), fill=GREY, anchor='mt')
    d.line((W // 2, 260, W // 2, 860), fill=(60, 64, 72), width=4)
    im.save(f'{OUT}/stat_5_dele_vs_bellingham.png')

def stat_games():
    im, d = stat_frame('CLUB GAMES BEFORE TURNING 24 (ABOUT)', 'Counted from Wikipedia career tables')
    u = 3.4; x0 = 520
    bar(d, x0, 320, int(300 * u), 150, YEL, 'DELE', '~300')
    d.rounded_rectangle((x0, 580, x0 + int(165 * u), 730), 14, fill=WHITE)
    d.rounded_rectangle((x0 + int(165 * u), 580, x0 + int(230 * u), 730), 14, fill=(120, 126, 138))
    d.text((x0 - 30, 655), 'KANE', font=F(54), fill=WHITE, anchor='rm')
    d.text((x0 + int(230 * u) + 30, 655), '~230', font=F(64), fill=WHITE, anchor='lm')
    d.text((x0 + int(197 * u), 760), '65 ON LOAN', font=F(36), fill=GREY, anchor='mt')
    im.save(f'{OUT}/stat_6_games_before_24.png')

def stat_como():
    im, d = stat_frame('COMO · MARCH 2025', 'Source: ESPN, Sky Sports')
    ctext(d, 240, 'FIRST GAME IN 748 DAYS', F(100), WHITE)
    box(d, (W // 2, 480), 'RED CARD', F(170), (220, 38, 38), WHITE, (60, 10), 'mt')
    ctext(d, 790, 'after about 10 minutes', F(60, False), GREY)
    im.save(f'{OUT}/stat_7_como.png')

if __name__ == '__main__':
    thumb_vs(); thumb_legends(); thumb_kane()
    for c in CARDS: comment_card(*c)
    stat_legends(); stat_season(); stat_8in6(); stat_europe(); stat_bellingham(); stat_games(); stat_como()
    print('\n'.join(sorted(os.listdir(OUT))))
