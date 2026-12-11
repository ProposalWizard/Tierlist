"""v50 Dele: the full draft cut (1920x1080, 25 fps) from the guide voice + the visuals.
Needs: vo.py run first (vo/vo.mp3, align.json, text.txt) and visuals.py (out/*.png|jpg).
Run: python3 docs/marketing/videos/v50-dele/build/render.py [--preview SECONDS]
Out: .recordings/v50-dele/v50-dele-draft.mp4"""
import os, sys, json, re, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__))
REC = os.path.abspath(os.path.join(HERE, '../../../../../.recordings'))
D = f'{REC}/v50-dele'; OUT, SRC, VO, PL = f'{D}/out', f'{D}/src', f'{D}/vo', f'{REC}/pl-dele-post'
W, H, FPS = 1920, 1080, 25
BW, BH = 2112, 1188  # base size, zoomed in slowly to 1920x1080
FB, FS = f'{REC}/fonts/Poppins-ExtraBold.ttf', f'{REC}/fonts/Poppins-Bold.ttf'
BG, WHITE, GREEN, YEL, GREY, RED = (11, 14, 20), (255, 255, 255), (61, 220, 132), (255, 214, 10), (150, 156, 168), (220, 38, 38)
_fc = {}
def F(s, b=True):
    k = (s, b)
    if k not in _fc: _fc[k] = ImageFont.truetype(FB if b else FS, s)
    return _fc[k]

# ---------- timing from the voice ----------
text = open(f'{VO}/text.txt').read(); al = json.load(open(f'{VO}/align.json'))
assert ''.join(al['chars']) == text, 'alignment does not match text'
T0, T1 = al['start'], al['end']; DUR = T1[-1] + 1.2
def at(phrase, off=0.0):
    i = text.find(phrase); assert i >= 0, phrase; assert text.find(phrase, i + 1) < 0, 'not unique: ' + phrase
    return T0[i] + off

# ---------- building blocks (each returns a BWxBH RGB image) ----------
def radial(c1=(22, 28, 42), c2=(5, 6, 10)):
    im = Image.new('RGB', (BW, BH), c2); d = ImageDraw.Draw(im)
    for r in range(1000, 0, -8):
        t = r / 1000; d.ellipse((BW / 2 - r * 1.6, BH / 2 - r, BW / 2 + r * 1.6, BH / 2 + r), fill=tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3)))
    return im

def box(d, xy, txt, font, fill, tcol, pad=(30, 12), anchor='lt'):
    x, y = xy; b = d.textbbox((0, 0), txt, font=font); w, h = b[2] - b[0] + pad[0] * 2, b[3] - b[1] + pad[1] * 2
    if anchor == 'mt': x -= w // 2
    d.rounded_rectangle((x, y, x + w, y + h), 16, fill=fill); d.text((x + pad[0] - b[0], y + pad[1] - b[1]), txt, font=font, fill=tcol)
    return y + h

def photo(name, chip=None, dim=1.0, side='c'):
    """A PL post photo (portrait): blurred fill behind, sharp photo with white frame in front."""
    p = Image.open(f'{PL}/{name}.jpg').convert('RGB')
    bg = p.resize((BW, int(BW * p.height / p.width))).crop((0, 300, BW, 300 + BH)).filter(ImageFilter.GaussianBlur(40))
    bg = ImageEnhance.Brightness(bg).enhance(0.35 * dim)
    h = 1000; fg = p.resize((int(p.width * h / p.height), h), Image.LANCZOS)
    fg = Image.merge('RGB', ImageEnhance.Sharpness(fg).enhance(1.5).split())
    x = {'c': (BW - fg.width) // 2, 'l': 230, 'r': BW - fg.width - 230}[side]
    d = ImageDraw.Draw(bg); d.rectangle((x - 8, 86, x + fg.width + 8, 94 + h), fill=WHITE); bg.paste(fg, (x, 90))
    if chip: box(d, (BW // 2, 130), chip, F(56), YEL, (0, 0, 0), anchor='mt')
    if dim < 1: bg = ImageEnhance.Brightness(bg).enhance(dim)
    return bg

def full(name):  # a finished 1920x1080 card from visuals.py
    return Image.open(f'{OUT}/{name}').convert('RGB').resize((BW, BH), Image.LANCZOS)

def title(lines, sub=None, bgimg=None):
    im = bgimg.copy() if bgimg else radial(); d = ImageDraw.Draw(im)
    if bgimg: im = ImageEnhance.Brightness(im).enhance(0.45); d = ImageDraw.Draw(im)
    y = 380 - 80 * (len(lines) - 1)
    for i, (t, col) in enumerate(lines):
        y = box(d, (BW // 2, y), t, F(120), col, (0, 0, 0) if col != RED else WHITE, (44, 14), 'mt') + 30
    if sub: d.text((BW // 2, y + 40), sub, font=F(58, False), fill=WHITE, anchor='mt')
    return im

def slate(kind, line):
    """Placeholder for something Harry films or supplies: FACECAM or a STILL."""
    im = Image.new('RGB', (BW, BH), (34, 36, 42)); d = ImageDraw.Draw(im)
    for x in range(-BH, BW, 90): d.line((x, 0, x + BH, BH), fill=(40, 42, 50), width=30)
    box(d, (BW // 2, 360), kind, F(130), GREEN if kind == 'FACECAM' else YEL, (0, 0, 0), (50, 14), 'mt')
    d.text((BW // 2, 600), line, font=F(52, False), fill=WHITE, anchor='mt')
    return im

def moment(place, score, detail, bgname):
    im = ImageEnhance.Brightness(photo(bgname)).enhance(0.5); d = ImageDraw.Draw(im)
    box(d, (BW // 2, 260), place, F(70), WHITE, (0, 0, 0), anchor='mt')
    box(d, (BW // 2, 420), score, F(130), YEL, (0, 0, 0), (50, 14), 'mt')
    box(d, (BW // 2, 660), detail, F(64), GREEN, (0, 0, 0), anchor='mt')
    return im

def quote():
    im = radial(); d = ImageDraw.Draw(im)
    lines = ['"I doubt whether I will see a goal', 'scored with such individual flair,', 'and by a 19-year-old, as', 'Dele Alli\'s goal at Selhurst Park"']
    for i, l in enumerate(lines): d.text((BW // 2, 300 + i * 110), l, font=F(76), fill=WHITE if i != 1 else YEL, anchor='mt')
    d.text((BW // 2, 800), 'GARTH CROOKS · BBC SPORT', font=F(50), fill=GREY, anchor='mt')
    return im

def cutouts_vs():
    im = radial((30, 36, 58)); d = ImageDraw.Draw(im)
    def cut(n, h):
        c = Image.open(f'{SRC}/{n}.png').convert('RGBA'); c = c.crop(c.split()[-1].getbbox())
        return c.resize((int(c.width * h / c.height), h), Image.LANCZOS)
    a, b = cut('dele_clap', 1050), cut('bell_cut', 1100)
    im.paste(a, (260, BH - a.height), a); im.paste(b, (BW - b.width - 120, BH - b.height + 40), b)
    box(d, (BW // 2, 480), 'VS', F(120), WHITE, (0, 0, 0), (36, 6), 'mt')
    return im

def roadmap():
    im = radial(); d = ImageDraw.Draw(im)
    d.text((BW // 2, 160), 'TODAY', font=F(90), fill=GREY, anchor='mt')
    for i, (t, c) in enumerate([('1  THE 2016/17 SEASON', WHITE), ('2  DELE vs BELLINGHAM', WHITE), ("3  DELE vs THE BALLON D'OR WINNER", WHITE), ('4  ONE NAME HE FINISHED AHEAD OF  ?', YEL), ('5  HOW HE ENDED UP ON TWITCH', WHITE)]):
        d.text((330, 330 + i * 140), t, font=F(78), fill=c)
    return im

def clubs():
    im = radial(); d = ImageDraw.Draw(im)
    ws = [d.textbbox((0, 0), c, font=F(100))[2] + 80 for c in ['EVERTON', 'BEŞIKTAŞ', 'COMO']]
    x = (BW - sum(ws) - 220) // 2
    for i, c in enumerate(['EVERTON', 'BEŞIKTAŞ', 'COMO']):
        w = ws[i]
        d.rounded_rectangle((x, 480, x + w, 680), 20, fill=WHITE if i < 2 else YEL); d.text((x + 40, 580), c, font=F(100), fill=(0, 0, 0), anchor='lm')
        x += w + (110 if i < 2 else 0)
        if i < 2: d.text((x - 55, 580), '›', font=F(140), fill=GREY, anchor='mm')
    return im

# ---------- the edit: (start phrase, shot) ----------
SHOTS = [
    ('Before he turned twenty-one, Dele', lambda: photo('p3', 'DELE ALLI · SPURS')),
    ('as many Premier League goals as Gerrard', lambda: full('stat_1_legends.png')),
    ('He won PFA Young Player', lambda: photo('p5', 'PFA YOUNG PLAYER OF THE YEAR · 2016 + 2017')),
    ('And today, at thirty', lambda: photo('p9', 'TODAY · AGE 30 · NO CLUB')),
    ('So how good actually', lambda: title([('HOW GOOD WAS', WHITE), ('2016/17 DELE?', YEL)], bgimg=photo('p7'))),
    ('But do the numbers', lambda: full('thumb_A_vs_bellingham.jpg')),
    ('Because genuinely', lambda: slate('FACECAM', '"one of the best seasons a young player has ever had"')),
    ('So today we', lambda: roadmap()),
    ('Start with the one', lambda: title([('THE STAT THAT', WHITE), ('SOUNDS MADE UP', YEL)])),
    ('Lampard at that age', lambda: full('stat_1_legends.png')),
    ('And most of that comes', lambda: full('stat_2_season.png')),
    ('Spurs finished second', lambda: photo('p10', 'WHITE HART LANE · 2016/17')),
    ('Then around Christmas', lambda: full('stat_3_8in6.png')),
    ('Eight in six, from', lambda: slate('FACECAM', '"Eight in six, from midfield, at twenty"')),
    ("Here's the name", lambda: title([('THE NAME', YEL)], 'Every player aged 21 or under · Europe\'s top 5 leagues')),
    ('and Dele had more goal', lambda: full('stat_4_europe_u21.png')),
    ('The Premier League just posted', lambda: Image.open(f'{PL}/sheet.jpg').convert('RGB').resize((BW, BH))),
    ('So if you weren', lambda: photo('p1', 'IF YOU WEREN\'T THERE')),
    ('At nineteen, at Selhurst', lambda: moment('SELHURST PARK · JAN 2016 · AGE 19', 'PALACE 1-3 SPURS', '25-YARD VOLLEY', 'p4')),
    ('Garth Crooks wrote', lambda: quote()),
    ('At White Hart Lane, two headers', lambda: moment('WHITE HART LANE · JAN 2017', 'SPURS 2-0 CHELSEA', 'TWO HEADERS · ENDS A 13-WIN RUN', 'p6')),
    ('And the season after', lambda: moment('WEMBLEY · NOV 2017', 'SPURS 3-1 REAL MADRID', "DELE 27' + 56'", 'p2')),
    ('Plus a celebration', lambda: slate('FACECAM', 'do the celebration: hand over one eye, fingers through')),
    ('Which is where the comparisons', lambda: cutouts_vs()),
    ("So let's line them up", lambda: full('stat_5_dele_vs_bellingham.png')),
    ('On those numbers, "the guy', lambda: slate('FACECAM', '"the guy before Bellingham isn\'t a stretch"')),
    ("Then there's the man", lambda: photo('p8', 'DELE + KANE · 2016/17')),
    ("It's true. Harry Kane", lambda: full('thumb_C_kane_no_club.jpg')),
    ('Someone else said', lambda: photo('p8', dim=0.5)),
    ('I counted', lambda: full('stat_6_games_before_24.png')),
    ("That's a lot of football", lambda: slate('FACECAM', '"before you\'re even allowed to hire a car"')),
    ('So what went wrong', lambda: title([('WHAT WENT WRONG?', WHITE)], bgimg=photo('p9'))),
    ("and you've probably seen the clip", lambda: slate('STILL NEEDED', 'Mourinho and Dele · All or Nothing (Amazon), credited')),
    ('He played less and less', lambda: photo('p7', dim=0.6)),
    ('After that it was Everton', lambda: clubs()),
    ('where his first game', lambda: full('stat_7_como.png')),
    ("Now he's thirty", lambda: slate('STILL NEEDED', "Dele's Twitch stream, credited")),
    ('So was Dele at twenty', lambda: slate('FACECAM', 'close: "tell me which goal you remember"')),
]
# comment cards (phrase, card number, seconds on screen)
CARDS = [('People put him next to Gascoigne', 2, 2.6), ('Bellingham before Bellingham', 5, 2.6), ('and he was a midfielder', 1, 3.0),
         ('and the replies were full', 4, 3.0), ('So if you weren', 3, 2.6), ('Which is where the comparisons', 5, 1.8),
         ("So let's line them up", 6, 1.8), ("Then there's the man", 7, 4.8), ('Someone else said', 8, 4.2),
         ('about the addiction', 9, 4.0)]
CARDS = [(at(p) - (0.0 if n not in (6,) else 0), n, s) for p, n, s in CARDS]
CARDS[6] = (CARDS[5][0] + 1.8, 6, 2.6)  # card 6 follows card 5 straight away
CARDS[4] = (CARDS[3][0] + 3.0, 3, 2.6)   # card 3 follows card 4

CARDS.sort()
CARDS = [(s0, n, min(d0, CARDS[k + 1][0] - s0 - 0.05) if k + 1 < len(CARDS) else d0) for k, (s0, n, d0) in enumerate(CARDS)]
starts = [0.0] + [at(p, -0.12) for p, _ in SHOTS[1:]]
assert starts == sorted(starts), 'shots out of order'
_cache = {}
def base(i):
    if i not in _cache:
        _cache.clear(); _cache[i] = SHOTS[i][1]()
    return _cache[i]
_cards = {}
def card(n):
    if n not in _cards:
        c = Image.open(f'{OUT}/card_{n}.png').convert('RGBA'); c = c.crop(c.split()[-1].getbbox()); c.putalpha(c.split()[-1].point(lambda v: 255 if v > 200 else v)); _cards[n] = c
    return _cards[n]

# ---------- captions ----------
words = [(m.start(), m.end(), m.group()) for m in re.finditer(r"\S+", text)]
DISP = {'twenty-sixteen': '2016/17', 'Dembele,': 'Dembélé,', 'Mbappe.': 'Mbappé.', 'Besiktas,': 'Beşiktaş,'}
chunks, cur = [], []
for k, (a, b, w) in enumerate(words):
    if k and w.startswith('seventeen') and words[k - 1][2] == 'twenty-sixteen':
        cur[-1] = (cur[-1][0], b, cur[-1][2]); continue
    cur.append((a, b, DISP.get(w, w)))
    brk = w[-1] in '.?!:' or '\n' in text[b:b + 2] or len(cur) >= 6 or (w[-1] == ',' and len(cur) >= 3)
    if brk: chunks.append(cur); cur = []
if cur: chunks.append(cur)
CAP = [(T0[c[0][0]], (T0[chunks[i + 1][0][0]] if i + 1 < len(chunks) else DUR), c) for i, c in enumerate(chunks)]

def draw_caption(im, t):
    for s, e, c in CAP:
        if s <= t < min(e, T1[c[-1][1] - 1] + 0.6):
            d = ImageDraw.Draw(im); f = F(56); sp = d.textlength(' ', font=f)
            ws = [d.textlength(w, font=f) for _, _, w in c]; tw = sum(ws) + sp * (len(c) - 1)
            x = (W - tw) / 2; y = 930
            d.rounded_rectangle((x - 28, y - 16, x + tw + 28, y + 76), 18, fill=(0, 0, 0))
            for (a, b, w), ww in zip(c, ws):
                d.text((x, y - 4), w, font=f, fill=GREEN if T0[a] <= t < T1[b - 1] + 0.05 else WHITE); x += ww + sp
            return

def frame(t):
    i = max(k for k, s in enumerate(starts) if s <= t)
    end = starts[i + 1] if i + 1 < len(starts) else DUR
    p = min(1, (t - starts[i]) / max(1.0, end - starts[i]))
    cw, ch = BW - 192 * p * 0.6, BH - 108 * p * 0.6
    b = base(i); x0, y0 = (BW - cw) / 2, (BH - ch) / 2
    im = b.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch)).convert('RGBA')
    if t - starts[i] < 0.12 and i > 0:  # short flash on each cut
        im = Image.blend(im, Image.new('RGBA', (W, H), (255, 255, 255, 255)), 0.25 * (1 - (t - starts[i]) / 0.12))
    for s, n, dur in CARDS:
        if s <= t < s + dur:
            kk = min(1, (t - s) / 0.18, (s + dur - t) / 0.15)
            im = Image.blend(im, Image.new('RGBA', (W, H), (0, 0, 0, 255)), 0.55 * kk)
            c = card(n); k = min(1, (t - s) / 0.18); sc = 0.88 + 0.12 * k
            if s + dur - t < 0.15: k = (s + dur - t) / 0.15
            cc = c.resize((int(c.width * sc), int(c.height * sc)), Image.BILINEAR)
            if k < 1: cc.putalpha(cc.split()[-1].point(lambda v: int(v * k)))
            im.alpha_composite(cc, ((W - cc.width) // 2, max(40, (860 - cc.height) // 2)))
    im = im.convert('RGB'); draw_caption(im, t); return im

if __name__ == '__main__':
    if '--still' in sys.argv:
        for t in [float(x) for x in sys.argv[sys.argv.index('--still') + 1].split(',')]: frame(t).save(f'{D}/still_{t:06.1f}.jpg', quality=85)
        sys.exit()
    lim = float(sys.argv[sys.argv.index('--preview') + 1]) if '--preview' in sys.argv else DUR
    out = f'{D}/v50-dele-draft.mp4' if lim >= DUR else f'{D}/preview.mp4'
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-i', f'{VO}/vo.mp3', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p',
                           '-c:a', 'aac', '-b:a', '160k', '-t', f'{lim:.2f}', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    n = int(lim * FPS)
    for f in range(n):
        ff.stdin.write(frame(f / FPS).tobytes())
        if f % 500 == 0: print(f'{f}/{n}', flush=True)
    ff.stdin.close(); ff.wait(); print('done', out, round(DUR, 1), 's')
