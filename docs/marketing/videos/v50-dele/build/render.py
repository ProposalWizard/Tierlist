"""v50 Dele: the cut (1920x1080, 25 fps) from the guide voice + the visuals. v2 (11 Dec 2026, after Harry's notes:
"where's the 3d model ... we are basing it off cunha"; "all of the graphics could have more motion ... our amazing
transitions ... more tifo ... the progress bar at the top is gone"):
- every shot moves: 3D scenes + top-down boards (scenes3d.py), stats that count and grow, photos with a parallax push,
  title boxes and labels that pop in on the voice;
- the Cunha long video's wipes between sections, the chapter progress bar with Dele riding it, Tifo captions (fx.py).
Needs: vo.py run first (vo/vo.mp3, align.json, text.txt) and visuals.py (out/*.png|jpg).
Run: python3 docs/marketing/videos/v50-dele/build/render.py [--preview SECONDS] [--still t1,t2] [--part K/N]
Out: .recordings/v50-dele/v50-dele-draft-v2.mp4"""
import os, sys, json, re, math, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import scenes3d as S3
import fx
import puppet as PU
from core_long import stamp, label, sstep, eout, PX, DARK, INK, outline, pad
REC = os.path.abspath(os.path.join(HERE, '../../../../../.recordings'))
D = f'{REC}/v50-dele'; OUT, SRC, VO, PL = f'{D}/out', f'{D}/src', f'{D}/vo', f'{REC}/pl-dele-post'
W, H, FPS = 1920, 1080, 25
FB, FS = f'{REC}/fonts/Poppins-ExtraBold.ttf', f'{REC}/fonts/Poppins-Bold.ttf'
WHITE, GREEN, YEL, GREY, RED, NAVY = (255, 255, 255), (52, 208, 88), (255, 214, 40), (150, 156, 168), (220, 38, 38), (19, 34, 74)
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
S3.AT = at

# ---------- moving building blocks: each returns f(t, u, dur) -> 1920x1080 RGB ----------
def back_out(x, s=1.9):
    x = min(1, max(0, x)) - 1; return 1 + x * x * ((s + 1) * x + s)
def pill(im, txt, u, xl, cy, size, bg, fg, rot=0, name=None):
    """A Tifo stamp whose LEFT edge sits at xl."""
    w = ImageDraw.Draw(im).textlength(txt, font=PX(size)) + 64; stamp(im, txt, u, xl + w / 2, cy, size=size, bg=bg, fg=fg, rot=rot, name=name)

_PH = {}
def _photo_layers(name, dim):
    if (name, dim) not in _PH:
        p = Image.open(f'{PL}/{name}.jpg').convert('RGB'); bw = int(W * 1.15)
        bg = p.resize((bw, int(bw * p.height / p.width))); y0 = max(0, (bg.height - int(H * 1.15)) // 3)
        bg = bg.crop((0, y0, bw, y0 + int(H * 1.15))).filter(ImageFilter.GaussianBlur(36)); bg = ImageEnhance.Brightness(bg).enhance(0.36 * dim)
        h = 720; fg = p.resize((int(p.width * h / p.height), h), Image.LANCZOS); fg = ImageEnhance.Sharpness(fg).enhance(1.4)
        if dim < 1: fg = ImageEnhance.Brightness(fg).enhance(0.55 + 0.45 * dim)
        fr = Image.new('RGBA', (fg.width + 24, fg.height + 24), (250, 250, 246, 255)); fr.paste(fg, (12, 12))
        sh = Image.new('RGBA', (fr.width + 60, fr.height + 60), (0, 0, 0, 0)); ImageDraw.Draw(sh).rectangle([30, 40, fr.width + 30, fr.height + 40], fill=(0, 0, 0, 150))
        sh = sh.filter(ImageFilter.GaussianBlur(14)); sh.alpha_composite(fr, (22, 22)); _PH[(name, dim)] = (bg, sh)
    return _PH[(name, dim)]
def photo(name, chip=None, dim=1.0, side='c', chip_col=YEL):
    """A PL post photo with a parallax push: the blurred back moves one way, the framed print the other and nearer."""
    def f(t, u, dur):
        bg, fr = _photo_layers(name, dim); k = sstep(0, 1, u / max(2.0, dur))
        x = int((bg.width - W) * (0.25 + 0.5 * k)); y = int((bg.height - H) * 0.5)
        im = bg.crop((x, y, x + W, y + H)).convert('RGBA')
        s = 1.0 + 0.07 * k; ki = back_out(u / 0.45)
        L = fr.resize((int(fr.width * s), int(fr.height * s)), Image.BILINEAR)
        if ki < 0.999: L = L.rotate(-4 * (1 - ki), expand=True, resample=Image.BILINEAR)
        cx = {'c': W / 2, 'l': 560, 'r': W - 560}[side] - 40 * k
        im.alpha_composite(L, (int(cx - L.width / 2), int(560 - L.height / 2 + (1 - ki) * 700)))
        if chip: stamp(im, chip, u - 0.3, W / 2, 175, size=50, bg=chip_col, fg=INK if chip_col != RED else WHITE, rot=-2, name='chip')
        return im.convert('RGB')
    return f

def title(lines, sub=None, bgname=None):
    """Tifo title: the boxes pop in one at a time (white, then yellow), slightly tilted, over a slow drift."""
    def f(t, u, dur):
        if bgname:
            bg, _ = _photo_layers(bgname, 0.8); k = sstep(0, 1, u / max(2.0, dur)); x = int((bg.width - W) * (0.2 + 0.6 * k))
            im = bg.crop((x, 60, x + W, 60 + H)).convert('RGBA')
        else: im = fx.tifo_bg().convert('RGBA'); im = zoom_c(im, 1 + 0.03 * sstep(0, 1, u / max(2.0, dur)))
        y = 440 - 75 * (len(lines) - 1)
        for i, (tx, col) in enumerate(lines):
            stamp(im, tx, u - 0.08 - 0.32 * i, W / 2, y + i * 165, size=118, bg=col, fg=INK if col != RED else WHITE, rot=(-2.5, 2, -1.5)[i % 3], name=f'ti{i}')
        if sub: label(im, sub, W / 2, y + len(lines) * 165 + 10, size=44, name='sub') if u > 0.25 + 0.32 * len(lines) else None
        return im.convert('RGB')
    return f
def zoom_c(im, s):
    if abs(s - 1) < 1e-3: return im
    w, h = int(W * s), int(H * s); Z = im.resize((w, h), Image.BILINEAR); x, y = (w - W) // 2, (h - H) // 2; return Z.crop((x, y, x + W, y + H))

def slate(kind, line):
    """Placeholder for something Harry films or supplies: FACECAM or a STILL. Stripes run, the word pops."""
    def f(t, u, dur):
        im = Image.new('RGBA', (W, H), (34, 36, 42)); d = ImageDraw.Draw(im); off = int(u * 60) % 90
        for x in range(-H - 90, W + 90, 90): d.line((x + off, 0, x + off + H, H), fill=(40, 42, 50), width=30)
        stamp(im, kind, u, W / 2, 430, size=130, bg=GREEN if kind == 'FACECAM' else YEL, fg=INK, rot=-2, name='k')
        if u > 0.3: d = ImageDraw.Draw(im); d.text((W // 2, 640), line, font=F(52, False), fill=WHITE, anchor='mt')
        return im.convert('RGB')
    return f

_FULL = {}
def full(name):
    """A finished 1920x1080 card: bounces in, then a slow push with a little drift."""
    def f(t, u, dur):
        if name not in _FULL: _FULL[name] = Image.open(f'{OUT}/{name}').convert('RGB').resize((int(W * 1.1), int(H * 1.1)), Image.LANCZOS)
        B = _FULL[name]; k = sstep(0, 1, u / max(2.0, dur)); z = max(1.0, (1.0 + 0.07 * k) * (1 + 0.12 * (1 - back_out(u / 0.4))))
        cw, ch = B.width / z, B.height / z; cx = min(max(B.width / 2 + 40 * (k - 0.5), cw / 2), B.width - cw / 2); cy = B.height / 2
        return B.resize((W, H), Image.BILINEAR, box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2))
    return f

def roadmap():
    items = [('1  THE 2016/17 SEASON', 'through that season'), ('2  DELE vs BELLINGHAM', 'compares with Bellingham'),
             ("3  DELE vs THE BALLON D'OR WINNER", "Ballon d'Or winner who"), ('4  ONE NAME HE FINISHED AHEAD OF  ?', 'one name he finished'),
             ('5  HOW HE ENDED UP ON TWITCH', 'streaming on Twitch')]
    def f(t, u, dur):
        im = fx.tifo_bg().convert('RGBA'); stamp(im, 'TODAY', u, W / 2, 215, size=80, bg=WHITE, fg=INK, rot=-2, name='today')
        for i, (tx, ph) in enumerate(items):
            pill(im, tx, t - at(ph) + 0.15, 300, 340 + i * 118, 56, YEL if i == 3 else WHITE, INK, rot=(-1, 1)[i % 2], name=f'r{i}')
        return im.convert('RGB')
    return f

def clubs():
    def f(t, u, dur):
        im = fx.tifo_bg().convert('RGBA'); d = ImageDraw.Draw(im)
        for i, (c, ph, x) in enumerate([('EVERTON', 'Everton', 420), ('BEŞIKTAŞ', 'Besiktas', 960), ('COMO', 'and then Como', 1480)]):
            q = t - at(ph) + 0.1
            if q > 0 and i: arrow_txt = d.text((x - 270 if i == 1 else x - 230, 560), '›', font=F(140), fill=GREY, anchor='mm')
            stamp(im, c, q, x, 560, size=96, bg=YEL if i == 2 else WHITE, fg=INK, rot=(-3, 2, -2)[i], name=c)
        return im.convert('RGB')
    return f

def europe():
    def f(t, u, dur):
        im = S3.stat_bg("MOST GOAL INVOLVEMENTS · UNDER-21s · EUROPE'S TOP 5 LEAGUES", 'Source: Opta, April 2017', u)
        stamp(im, '1.  DELE ALLI  ·  21', u - 0.3, W / 2, 380, size=100, bg=YEL, fg=INK, rot=-2, name='d')
        if t > at('More than Dembele') - 0.4: label(im, 'BEHIND HIM:', W / 2, 520, size=50, name='bh')
        for i, (nm, ph) in enumerate([('OUSMANE DEMBÉLÉ', 'More than Dembele'), ('TIMO WERNER', 'Timo Werner'), ('KYLIAN MBAPPÉ', 'Kylian Mbappe')]):
            stamp(im, nm, t - at(ph) - 0.05, W / 2 + (-260, 0, 260)[i], 630 + i * 90, size=60, bg=WHITE, fg=INK, rot=(2, -2, 1)[i], name=nm)
        return im.convert('RGB')
    return f

def como():
    def f(t, u, dur):
        im = S3.stat_bg('COMO · MARCH 2025', 'Source: ESPN, Sky Sports', u)
        stamp(im, 'FIRST GAME IN 748 DAYS', u - 0.2, W / 2, 400, size=96, bg=WHITE, fg=INK, rot=-2, name='fg')
        q = t - at('red card') + 0.1
        if q > 0:
            sh = 14 * math.sin(q * 60) * max(0, 1 - q / 0.4)
            stamp(im, 'RED CARD', q, W / 2 + sh, 610, size=150, bg=RED, fg=WHITE, rot=3, name='rc')
        if t > at('after about ten') - 0.1: label(im, 'after about 10 minutes', W / 2, 790, size=54, name='10m')
        return im.convert('RGB')
    return f

_TILES = {}
def tile(n, h=330):
    if n not in _TILES:
        p = Image.open(f'{PL}/p{n}.jpg').convert('RGB'); p = p.resize((int(p.width * h / p.height), h), Image.LANCZOS)
        L = Image.new('RGBA', (p.width + 20, p.height + 20), (250, 250, 246, 255)); L.paste(p, (10, 10)); _TILES[n] = L
    return _TILES[n]
def grid():
    """The Premier League's ten photos land one at a time like prints on a table."""
    def f(t, u, dur):
        im = fx.tifo_bg().convert('RGBA')
        for i in range(10):
            q = (u - 0.1 - i * 0.2) / 0.35
            if q <= 0: continue
            r, c = divmod(i, 5); rot = (-4, 3, -2, 5, -3, 2, -5, 3, -2, 4)[i]; s = 1.0 + 0.5 * (1 - back_out(q))
            L = tile(i + 1); L = L.resize((int(L.width * s), int(L.height * s)), Image.BILINEAR).rotate(rot, expand=True, resample=Image.BILINEAR)
            cx, cy = 250 + c * 355, 340 + r * 370; im.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))
        stamp(im, '"You had to be there."', t - at('You had to be there') + 0.1, W / 2, 520, size=80, bg=WHITE, fg=INK, rot=-2, name='yh')
        stamp(im, 'NEARLY 900,000 SAW IT', t - at('Nearly nine hundred') + 0.1, W / 2, 660, size=60, bg=YEL, fg=INK, rot=2, name='900')
        return im.convert('RGB')
    return f

_CUT = {}
def cut(n, h):
    if (n, h) not in _CUT:
        c = Image.open(f'{SRC}/{n}.png').convert('RGBA'); c = c.crop(c.split()[-1].getbbox()); c = c.resize((int(c.width * h / c.height), h), Image.LANCZOS)
        _CUT[(n, h)] = outline(pad(c, 10), 8)
    return _CUT[(n, h)]
def cutouts_vs():
    def f(t, u, dur):
        im = fx.tifo_bg().convert('RGBA'); a, b = cut('dele_clap', 980), cut('bell_cut', 1020)
        ka, kb = back_out(u / 0.45), back_out((u - 0.15) / 0.45)
        im.alpha_composite(a, (int(240 - (1 - ka) * 1100), H - a.height + 30)); im.alpha_composite(b, (int(W - b.width - 120 + (1 - kb) * 1100), H - b.height + 60))
        stamp(im, 'VS', u - 0.45, W / 2, 470, size=130, bg=WHITE, fg=INK, rot=-4, name='vs')
        return im.convert('RGB')
    return f

# ---------- photo cut-out puppets: a second animation layer on top of a shot (puppet.py) ----------
_PUP = {}
def pup(name, head, h):
    if (name, h) not in _PUP: _PUP[(name, h)] = PU.Puppet(name, head, h)
    return _PUP[(name, h)]
HEADS = {'dele_clap': (0.36, 0.80, 0.36), 'dele_potm': (0.27, 0.58, 0.30), 'bell_cut': (0.27, 0.71, 0.43), 'dele_jump': None, 'dele_kane': None}
def with_pup(shot, layer):
    def f(t, u, dur):
        im = shot(t, u, dur).convert('RGBA'); layer(im, t, u, dur); return im.convert('RGB')
    return f
def pup_legends(im, t, u, dur):            # Dele hops in beside the bars and bounces; a hop on "you get forty"
    P = pup('dele_clap', HEADS['dele_clap'], 600); t0 = starts_of('Before he was twenty-one, Dele') + 0.35
    q = PU.merge(PU.hop_in(t, t0, -460, height=30), PU.bob(t - t0, on=PU.clamp((t - t0 - 0.6) / 0.3)), PU.hop(t, at('you get forty') - 0.05, 35))
    P.draw(im, 180 + q['dx'], H + 45, **q)
def pup_eight(im, t, u, dur):              # the jump-and-flip on "eight goals in six"
    P = pup('dele_jump', None, 400); t0 = starts_of('Then around Christmas') + 0.2
    q = PU.merge(PU.hop_in(t, t0, 380), PU.jump_flip(t, at('eight goals') - 0.1, height=230), PU.hop(t, at('eight goals') + 1.6, 40))
    P.draw(im, 1838 + q['dx'], 880, **q)
def pup_vs(im, t, u, dur):                  # Dele and Bellingham hop onto the stage, then bob on the beat
    t0 = starts_of('Which is where the comparisons') + 0.05
    a, b = pup('dele_clap', HEADS['dele_clap'], 900), pup('bell_cut', HEADS['bell_cut'], 860)
    qa = PU.merge(PU.hop_in(t, t0, -900, dur=0.45, height=40), PU.bob(t - t0, beat=0.6, on=PU.clamp((t - t0 - 0.5) / 0.3)))
    qb = PU.merge(PU.hop_in(t, t0 + 0.18, 900, dur=0.45, height=40), PU.bob(t - t0 - 0.3, beat=0.6, on=PU.clamp((t - t0 - 0.7) / 0.3)))
    a.draw(im, 470 + qa['dx'], H + 60, **qa); b.draw(im, 1450 + qb['dx'], H + 60, **qb)
def pup_wrong(im, t, u, dur):               # slides in, then the slow sad slump on "What went wrong"
    P = pup('dele_clap', HEADS['dele_clap'], 620); t0 = starts_of('So what went wrong') + 0.35
    q = PU.merge(PU.hop_in(t, t0, 520, dur=0.45, height=25), PU.slump(t, t0 + 0.75, dur=1.6))
    P.draw(im, 1730 + q['dx'], H + 40, **q)
def pup_twitch(im, t, u, dur):              # a small bob in the corner on the Twitch line
    P = pup('dele_potm', HEADS['dele_potm'], 470); t0 = starts_of("Now he's thirty") + 0.3
    q = PU.merge(PU.hop_in(t, t0, 420, dur=0.4, height=25), PU.bob(t - t0, beat=0.5, head=0.10, on=PU.clamp((t - at('streams on Twitch') + 0.3) / 0.3)))
    P.draw(im, 1720 + q['dx'], H + 35, **q)
def starts_of(phrase): return at(phrase, -0.12)

def vs_stage():
    """The stage the two puppets hop onto: Tifo paper, a VS stamp that slams in after them."""
    def f(t, u, dur):
        im = fx.tifo_bg().convert('RGBA'); stamp(im, 'VS', u - 0.75, W / 2, 470, size=130, bg=WHITE, fg=INK, rot=-4, name='vs')
        return im.convert('RGB')
    return f
LEG_INTRO = S3.legends(lambda: (at('as many Premier League goals') - 0.1, at('Lampard and') + 0.1, at('as Gerrard') + 0.1, at('Beckham put') + 0.1, at('put together.') - 0.1))
LEG_MAIN = S3.legends(lambda: (at('forty Premier') - 0.3, at('fifteen,') - 0.05, at('Gerrard thirteen') + 0.35, at('twelve') - 0.05, at('you get forty') - 0.05))

# ---------- the edit: (start phrase, shot, transition into it) ----------
SHOTS = [
    ('Before he turned twenty-one, Dele', photo('p3', 'DELE ALLI · SPURS'), None),
    ('as many Premier League goals as Gerrard', LEG_INTRO, 'whip'),
    ('He won PFA Young Player', photo('p5', 'PFA YOUNG PLAYER OF THE YEAR · 2016 + 2017'), 'flip'),
    ('And today, at thirty', photo('p9', 'TODAY · AGE 30 · NO CLUB', chip_col=RED), None),
    ('So how good actually', title([('HOW GOOD WAS', WHITE), ('2016/17 DELE?', YEL)], bgname='p7'), 'whip'),
    ('But do the numbers', full('thumb_A_vs_bellingham.jpg'), None),
    ('Because genuinely', slate('FACECAM', '"one of the best seasons a young player has ever had"'), None),
    ('So today we', roadmap(), 'flip'),
    ('Start with the one', title([('THE STAT THAT', WHITE), ('SOUNDS MADE UP', YEL)]), 'net'),
    ('Before he was twenty-one, Dele', with_pup(LEG_MAIN, pup_legends), None),
    ('And most of that comes', S3.season, 'runner'),
    ('Spurs finished second', photo('p10', 'WHITE HART LANE · 2016/17'), None),
    ('Then around Christmas', with_pup(S3.eight_in_six, pup_eight), 'flip'),
    ('Eight in six, from', S3.late_run, 'whip'),
    ("Here's the name", title([('THE NAME', YEL)], "Every player aged 21 or under · Europe's top 5 leagues"), 'whip'),
    ('and Dele had more goal', europe(), None),
    ('The Premier League just posted', grid(), 'flip'),
    ('So if you weren', photo('p1', "IF YOU WEREN'T THERE"), None),
    ('At nineteen, at Selhurst', S3.palace_main, 'ball'),
    ('Garth Crooks wrote', S3.palace_replay, 'keeper'),
    ('At White Hart Lane, two headers', S3.chelsea_board, 'net'),
    ('Chelsea had won', S3.chelsea_3d, 'whip'),
    ('And the season after', S3.real_madrid, 'flip'),
    ('Plus a celebration', S3.celebration, 'ball'),
    ('Which is where the comparisons', with_pup(vs_stage(), pup_vs), 'runner'),
    ("So let's line them up", S3.bell_vs, None),
    ('On those numbers, "the guy', slate('FACECAM', '"the guy before Bellingham isn\'t a stretch"'), 'whip'),
    ("Then there's the man", photo('p8', 'DELE + KANE · 2016/17'), 'flip'),
    ("It's true. Harry Kane", full('thumb_C_kane_no_club.jpg'), None),
    ('Someone else said', photo('p8', dim=0.5), None),
    ('I counted', S3.games_24, 'whip'),
    ("That's a lot of football", slate('FACECAM', '"before you\'re even allowed to hire a car"'), None),
    ('So what went wrong', with_pup(title([('WHAT WENT WRONG?', WHITE)], bgname='p9'), pup_wrong), 'keeper'),
    ("and you've probably seen the clip", slate('STILL NEEDED', 'Mourinho and Dele · All or Nothing (Amazon), credited'), None),
    ('He played less and less', photo('p7', dim=0.6), None),
    ('After that it was Everton', clubs(), 'whip'),
    ('where his first game', como(), None),
    ("Now he's thirty", with_pup(slate('STILL NEEDED', "Dele's Twitch stream, credited"), pup_twitch), 'whip'),
    ('So was Dele at twenty', slate('FACECAM', 'close: "tell me which goal you remember"'), 'flip'),
]
CHAPTERS = [('THE STAT', at('Start with the one')), ('2016/17', at('And most of that comes')), ('YOU HAD TO BE THERE', at('The Premier League just posted')),
            ('BELLINGHAM', at('Which is where the comparisons')), ('KANE', at("Then there's the man")), ('WHAT WENT WRONG', at('So what went wrong')),
            ('NOW', at("Now he's thirty"))]
fx.setup(CHAPTERS, at('So today we'), DUR)

# comment cards (phrase, card number, seconds on screen)
CARDS = [('People put him next to Gascoigne', 2, 2.6), ('Bellingham before Bellingham', 5, 2.6), ('and he was a midfielder', 1, 3.0),
         ('and the replies were full', 4, 3.0), ('So if you weren', 3, 2.6),
         ("So let's line them up", 6, 2.6), ("Then there's the man", 7, 4.8), ('Someone else said', 8, 4.2),
         ('about the addiction', 9, 4.0)]
CARDS = [(at(p), n, s) for p, n, s in CARDS]
CARDS[4] = (CARDS[3][0] + 3.0, 3, 2.6)  # card 3 follows card 4
CARDS.sort()
CARDS = [(s0, n, min(d0, CARDS[k + 1][0] - s0 - 0.05) if k + 1 < len(CARDS) else d0) for k, (s0, n, d0) in enumerate(CARDS)]
starts = [0.0] + [at(p, -0.12) for p, _, _ in SHOTS[1:]]
assert starts == sorted(starts), 'shots out of order'
_cards = {}
def card(n):
    if n not in _cards:
        c = Image.open(f'{OUT}/card_{n}.png').convert('RGBA'); c = c.crop(c.split()[-1].getbbox()); c.putalpha(c.split()[-1].point(lambda v: 255 if v > 200 else v)); _cards[n] = c
    return _cards[n]

# ---------- captions (Tifo, fx.caption) ----------
words = [(m.start(), m.end(), m.group()) for m in re.finditer(r"\S+", text)]
DISP = {'twenty-sixteen': '2016/17', 'Dembele,': 'Dembélé,', 'Mbappe.': 'Mbappé.', 'Besiktas,': 'Beşiktaş,'}
chunks, cur = [], []
for k, (a, b, w) in enumerate(words):
    if k and w.startswith('seventeen') and words[k - 1][2] == 'twenty-sixteen':
        cur[-1] = (cur[-1][0], b, cur[-1][2])
        if w[-1] in '.?!:,': chunks.append(cur); cur = []
        continue
    cur.append((a, b, DISP.get(w, w)))
    brk = w[-1] in '.?!:' or '\n' in text[b:b + 2] or len(cur) >= 7 or (w[-1] == ',' and len(cur) >= 3)
    if brk: chunks.append(cur); cur = []
if cur: chunks.append(cur)
fx.CAP[:] = [(T0[c[0][0]], (T0[chunks[i + 1][0][0]] if i + 1 < len(chunks) else DUR), c) for i, c in enumerate(chunks)]

TR = 0.5
def shot_img(i, t):
    end = starts[i + 1] if i + 1 < len(starts) else DUR
    return SHOTS[i][1](t, t - starts[i], end - starts[i]).convert('RGBA')
def frame(t):
    i = max(k for k, s in enumerate(starts) if s <= t)
    kind_next = SHOTS[i + 1][2] if i + 1 < len(SHOTS) else None
    kind_here = SHOTS[i][2]
    if kind_here and t < starts[i] + TR / 2 and i > 0:          # second half of the wipe into this shot
        p = 0.5 + (t - starts[i]) / TR; im = fx.transition(kind_here, shot_img(i - 1, t), shot_img(i, t), p)
    elif kind_next and t >= starts[i + 1] - TR / 2:               # first half of the wipe out of this shot
        p = 0.5 - (starts[i + 1] - t) / TR; im = fx.transition(kind_next, shot_img(i, t), shot_img(i + 1, t), p)
    else:
        im = shot_img(i, t)
        if not kind_here and i > 0 and t - starts[i] < 0.22:      # a plain cut lands with a small punch
            im = zoom_c(im, 1 + 0.05 * (1 - eout((t - starts[i]) / 0.22)))
    im = im.convert('RGBA')
    for s, n, dur in CARDS:
        if s <= t < s + dur: fx.draw_card(im, card(n), s, dur, t, n)
    fx.top_bar(im, t)
    im = im.convert('RGB'); fx.caption(im, t, T0, T1); return im

if __name__ == '__main__':
    if '--starts' in sys.argv:
        for k, s0 in enumerate(starts): print(k, round(s0, 2), SHOTS[k][2], SHOTS[k][0])
        sys.exit()
    if '--still' in sys.argv:
        for t in [float(x) for x in sys.argv[sys.argv.index('--still') + 1].split(',')]: frame(t).save(f'{D}/still_{t:06.1f}.jpg', quality=85)
        sys.exit()
    lim = float(sys.argv[sys.argv.index('--preview') + 1]) if '--preview' in sys.argv else DUR
    n = int(lim * FPS); f0, f1 = 0, n; out = f'{D}/v50-dele-draft-v2.mp4' if lim >= DUR else f'{D}/preview.mp4'
    if '--part' in sys.argv:                                  # K/N: render one slice (video only) to join later
        k, N = map(int, sys.argv[sys.argv.index('--part') + 1].split('/')); f0, f1 = n * k // N, n * (k + 1) // N; out = f'{D}/part{k}.mp4'
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
               '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', out]
    else:
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
               '-i', f'{VO}/vo.mp3', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p',
               '-c:a', 'aac', '-b:a', '160k', '-t', f'{lim:.2f}', '-movflags', '+faststart', out]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(f0, f1):
        ff.stdin.write(frame(f / FPS).tobytes())
        if f % 250 == 0: print(f'{f}/{f1}', flush=True)
    ff.stdin.close(); ff.wait(); print('done', out, round(DUR, 1), 's')
