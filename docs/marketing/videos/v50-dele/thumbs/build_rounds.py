#!/usr/bin/env python3
"""Thumbnail lab rounds R2-R9 for v50 Dele (built in PIL, no paid tools).

Usage: python3 docs/marketing/videos/v50-dele/thumbs/build_rounds.py [round ...]
Writes .recordings/v50-dele/rounds/<round>/<option>.jpg (1280x720) and a review
sheet per round (each option at 640 and at phone size 320x180) to
.recordings/v50-dele/rounds/_sheets/. Pictures stay out of git.
Every number on a thumbnail comes from script.md "Facts (checked 11 Dec 2026)".
"""
import os, sys, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps, ImageEnhance

ROOT = '/home/user/Tierlist'
MEDIA = f'{ROOT}/.recordings/v50-dele'
SRC = f'{MEDIA}/src'
OUT = f'{MEDIA}/rounds'
FONTS = f'{ROOT}/.recordings/fonts'
W, H = 1280, 720
YEL, GRN, RED, WHT, BLK, NAVY = (255, 210, 63), (31, 211, 107), (235, 50, 45), (255, 255, 255), (12, 12, 14), (16, 24, 52)

# cut-outs: file, head centre x, hair-top y, head height (hair top to chin), in source pixels
CUT = {
    'clap': ('dele_clap.png', 315, 88, 180),   # hands together, looking up and right
    'potm': ('dele_potm.png', 263, 40, 185),   # Player of the Month trophy, smiling
    'kane': ('dele_kane.png', 322, 30, 145),   # celebrating with Kane, smiling
    'jump': ('dele_jump.png', 243, 150, 45),   # full body, fist up
    'bell': ('bell_cut.png', 820, 120, 940),   # Bellingham, England shirt
    'clapnh': ('dele_clap.png', 315, 88, 180),  # the clap photo with the hands erased (huge crops)
}
# Huge crops cut the arm off, so the clapping hands float on the pitch (seen 11 Dec 2026, R9).
# 'clapnh' erases everything left of his face above the jacket arm: the hands and the watch.
NO_HANDS = {'clapnh': (0, 0, 232, 480)}
_cache = {}


def font(name, size):
    f = {'pop': 'Poppins-ExtraBold.ttf', 'anton': 'Anton-Regular.ttf', 'mont': 'Montserrat-ExtraBold.ttf',
         'popb': 'Poppins-Bold.ttf', 'ital': 'Poppins-SemiBoldItalic.ttf'}[name]
    return ImageFont.truetype(f'{FONTS}/{f}', size)


def cut(key):
    if key not in _cache:
        im = Image.open(f'{SRC}/{CUT[key][0]}').convert('RGBA')
        if key in NO_HANDS:
            a = im.getchannel('A')
            ImageDraw.Draw(a).rectangle(NO_HANDS[key], fill=0)
            im.putalpha(a)
        _cache[key] = im
    return _cache[key]


# ---------- backgrounds ----------
def bg_pitch(dark=0.0, seed=1):
    """Floodlit pitch: navy stand + blurred crowd and lights on top, mown stripes below."""
    rnd = random.Random(seed)
    im = Image.new('RGB', (W, H), NAVY)
    d = ImageDraw.Draw(im)
    horizon = 300
    for y in range(horizon, H):  # grass with perspective stripes
        t = (y - horizon) / (H - horizon)
        for k in range(14):
            x0 = W / 2 + (k - 7) * (90 + 260 * t) * 1.0
            x1 = x0 + (90 + 260 * t)
            g = (30, 128, 58) if k % 2 else (38, 148, 66)
            g = tuple(int(c * (0.75 + 0.35 * t)) for c in g)
            d.line((x0, y, x1, y), fill=g)
    crowd = Image.new('RGB', (W, horizon), (20, 24, 40))
    cd = ImageDraw.Draw(crowd)
    for _ in range(5000):
        x, y = rnd.randrange(W), rnd.randrange(40, horizon)
        c = rnd.choice([(230, 230, 235), (40, 60, 120), (200, 200, 210), (90, 90, 110), (25, 35, 80)])
        cd.ellipse((x, y, x + 4, y + 5), fill=c)
    crowd = crowd.filter(ImageFilter.GaussianBlur(5))
    fade = Image.new('L', (W, horizon), 255)
    fd = ImageDraw.Draw(fade)
    for y in range(horizon - 50, horizon):
        fd.line((0, y, W, y), fill=int(255 * (horizon - y) / 50))
    im.paste(crowd, (0, 0), fade)
    # advertising-board strip where the stand meets the grass
    d.rectangle((0, horizon - 8, W, horizon + 6), fill=(12, 18, 40))
    glow = Image.new('L', (W, H), 0)
    gd = ImageDraw.Draw(glow)
    for x in (140, 420, 860, 1140):
        gd.ellipse((x - 70, -40, x + 70, 60), fill=255)
    glow = glow.filter(ImageFilter.GaussianBlur(40))
    im = Image.composite(Image.new('RGB', (W, H), (255, 250, 230)), im, glow.point(lambda v: v * 0.8))
    im = im.filter(ImageFilter.GaussianBlur(2))
    return vignette(darken(im, dark))


def bg_night(top=(20, 28, 60), bottom=(6, 8, 16), lights=True, seed=2):
    im = grad(top, bottom)
    if lights:
        rnd = random.Random(seed)
        L = Image.new('L', (W, H), 0)
        ld = ImageDraw.Draw(L)
        for _ in range(26):
            x, y, r = rnd.randrange(W), rnd.randrange(0, 300), rnd.randrange(8, 34)
            ld.ellipse((x - r, y - r, x + r, y + r), fill=rnd.randrange(60, 160))
        L = L.filter(ImageFilter.GaussianBlur(10))
        im = Image.composite(Image.new('RGB', (W, H), (255, 240, 210)), im, L)
    return vignette(im)


def grad(top, bottom, horizontal=False):
    g = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(g)
    n = W if horizontal else H
    for i in range(n):
        t = i / (n - 1)
        c = tuple(int(a + (b - a) * t) for a, b in zip(top, bottom))
        d.line((i, 0, i, H) if horizontal else (0, i, W, i), fill=c)
    return g


def darken(im, k):
    return ImageEnhance.Brightness(im).enhance(1 - k) if k else im


def vignette(im, k=0.55):
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).ellipse((-W * .25, -H * .35, W * 1.25, H * 1.35), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(160))
    return Image.composite(im, darken(im, k), m)


# ---------- people ----------
def person(key, head_px, cx, top, flip=False, grey=False, rim=None, shadow=True):
    """Scaled cut-out whose head is head_px tall, head centre at x=cx, hair top at y=top."""
    src = cut(key)
    _, hx, hy, hh = CUT[key]
    s = head_px / hh
    im = src.resize((int(src.width * s), int(src.height * s)), Image.LANCZOS)
    if s > 1.2:
        im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=90, threshold=2))
    hx, hy = hx * s, hy * s
    if flip:
        im = ImageOps.mirror(im)
        hx = im.width - hx
    if grey:
        a = im.getchannel('A')
        im = ImageOps.grayscale(im.convert('RGB'))
        im = ImageEnhance.Contrast(im).enhance(1.15).convert('RGBA')
        im.putalpha(a)
    return dict(im=im, x=int(cx - hx), y=int(top - hy), rim=rim, shadow=shadow)


def paste(canvas, p):
    canvas = canvas.convert('RGBA')
    a = p['im'].getchannel('A')
    if p['shadow']:
        sh = Image.new('RGBA', p['im'].size, (0, 0, 0, 0))
        sh.putalpha(a.point(lambda v: v * 0.6))
        sh = sh.filter(ImageFilter.GaussianBlur(18))
        _comp(canvas, sh, p['x'] + 10, p['y'] + 14)
    if p['rim']:
        r = Image.new('RGBA', p['im'].size, p['rim'] + (0,))
        r.putalpha(a.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(10)))
        _comp(canvas, r, p['x'], p['y'])
    _comp(canvas, p['im'], p['x'], p['y'])
    return canvas.convert('RGB')


def _comp(canvas, im, x, y):
    layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    layer.paste(im, (x, y), im)
    canvas.alpha_composite(layer)


# ---------- text ----------
def text(im, s, xy, size, f='pop', fill=WHT, stroke=0, stroke_fill=BLK, anchor='la', shadow=True, spacing=0):
    d = ImageDraw.Draw(im)
    fo = font(f, size)
    if shadow:
        sh = Image.new('RGBA', im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).multiline_text((xy[0] + 6, xy[1] + 8), s, font=fo, fill=(0, 0, 0, 170), anchor=anchor,
                                          stroke_width=stroke, stroke_fill=(0, 0, 0, 170), spacing=spacing, align='left')
        sh = sh.filter(ImageFilter.GaussianBlur(8))
        base = im.convert('RGBA'); base.alpha_composite(sh); im.paste(base.convert('RGB'))
        d = ImageDraw.Draw(im)
    d.multiline_text(xy, s, font=fo, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=stroke_fill,
                     spacing=spacing, align='left')
    return d.multiline_textbbox(xy, s, font=fo, anchor=anchor, stroke_width=stroke, spacing=spacing)


def label(im, s, xy, size, bg=YEL, fg=BLK, f='pop', pad=(22, 10), tilt=0):
    """Short label in a solid box (the Cunha shape)."""
    fo = font(f, size)
    l, t, r, b = ImageDraw.Draw(im).textbbox((0, 0), s, font=fo)
    w, h = r - l + pad[0] * 2, b - t + pad[1] * 2
    box = Image.new('RGBA', (w, h), bg + (255,))
    ImageDraw.Draw(box).text((pad[0] - l, pad[1] - t), s, font=fo, fill=fg)
    if tilt:
        box = box.rotate(tilt, expand=True, resample=Image.BICUBIC)
    sh = Image.new('RGBA', box.size, (0, 0, 0, 0)); sh.putalpha(box.getchannel('A').point(lambda v: v * .55))
    sh = sh.filter(ImageFilter.GaussianBlur(10))
    base = im.convert('RGBA')
    _comp(base, sh, xy[0] + 6, xy[1] + 10)
    _comp(base, box, xy[0], xy[1])
    im.paste(base.convert('RGB'))
    return (xy[0], xy[1], xy[0] + box.width, xy[1] + box.height)


def fit(s, f, maxw, start, minsize=40):
    size = start
    while size > minsize:
        l, _, r, _ = ImageDraw.Draw(Image.new('RGB', (1, 1))).multiline_textbbox((0, 0), s, font=font(f, size))
        if r - l <= maxw:
            return size
        size -= 4
    return size


def save(im, rnd, name):
    os.makedirs(f'{OUT}/{rnd}', exist_ok=True)
    p = f'{OUT}/{rnd}/{name}.jpg'
    im.convert('RGB').save(p, quality=90)
    return f'rounds/{rnd}/{name}.jpg'


# ---------- shared layouts ----------
def huge_face(words, key='clap', face=560, bg=None, cx=930, top=40, flip=False, f='pop', size=150,
              colour=WHT, box=None, stroke=0, grey=False, rim=(255, 255, 255), wx=60, wy=None):
    """Huge face on the right, words stacked on the left (scan order: words, then face)."""
    im = bg or bg_pitch(0.35)
    im = paste(im, person(key, face, cx, top, flip=flip, grey=grey, rim=rim))
    maxw = 560
    if box:
        lines = words.split('\n'); y = wy or 160
        for ln in lines:
            sz = fit(ln, f, maxw - 50, size)
            r = label(im, ln, (wx, y), sz, bg=box[0], fg=box[1], f=f)
            y = r[3] + 14
    else:
        sz = fit(words, f, maxw, size)
        fo = font(f, sz)
        l, t, r, b = ImageDraw.Draw(im).multiline_textbbox((0, 0), words, font=fo, spacing=-int(sz * .12))
        y = wy if wy is not None else (H - (b - t)) // 2 - t - 20
        text(im, words, (wx, y), sz, f=f, fill=colour, stroke=stroke, spacing=-int(sz * .12))
    return im


# ---------- rounds ----------
def r2():
    """Huge face, 3 words: how big should the face be? Words fixed: 8 IN 6."""
    o = []
    o.append((save(huge_face('8 IN 6', face=640, top=0, cx=930, size=200), 'R2', 'a_face640'),
              'A: face 640 px (cut at the forehead)', 'Biggest crop, Star Wars "I GET IT." shape'))
    o.append((save(huge_face('8 IN 6', face=430, top=70, cx=920, size=200), 'R2', 'b_face430'),
              'B: face 430 px, shoulders in', 'Head and hands; clap reads as "applause"'))
    o.append((save(huge_face('8 IN 6', face=250, top=150, cx=900, size=200), 'R2', 'c_face250'),
              'C: face 250 px, upper body', 'The research norm (big, not huge)'))
    o.append((save(huge_face('8 IN 6', key='potm', face=470, top=30, cx=920, size=200), 'R2', 'd_potm'),
              'D: Player of the Month smile, huge', 'Joy instead of a stare; trophy hidden by the crop'))
    o.append((save(huge_face('8 IN 6', key='kane', face=420, top=40, cx=900, size=200), 'R2', 'e_kane'),
              'E: celebrating with Kane, huge', 'Smile + Kane\'s back: "a goal just went in"'))
    o.append((save(huge_face('8 IN 6', face=520, top=30, cx=850, flip=True, size=200,
                             bg=bg_night()), 'R2', 'f_flip_night'),
              'F: mirrored stare, night, looks into the words', 'Mirrored: the Spurs badge swaps sides'))
    return o


def r3():
    """Match moment, no words."""
    o = []
    im = paste(bg_pitch(0.1, seed=3), person('jump', 150, 640, 60, rim=(255, 255, 255)))
    o.append((save(im, 'R3', 'a_jump_centre'), 'A: fist-up jump, centre, 0 words', 'Hughes98 / ArtSoccer shape'))
    im = paste(bg_pitch(0.1, seed=4), person('jump', 190, 860, 40, rim=(255, 255, 255)))
    label(im, '2016/17', (70, 70), 56, bg=WHT)
    o.append((save(im, 'R3', 'b_jump_tag'), 'B: jump, right, small "2016/17" tag', 'One tiny tag, still no sentence'))
    im = paste(bg_pitch(0.15, seed=5), person('kane', 300, 700, 40, rim=(255, 255, 255)))
    o.append((save(im, 'R3', 'c_kane_hug'), 'C: Kane hug, wide, 0 words', 'Celebration photo shape (Torres 4.2M)'))
    im = paste(bg_pitch(0.5, seed=6), person('clap', 150, 640, 260, rim=(255, 240, 200)))
    o.append((save(im, 'R3', 'd_clap_lonely'), 'D: alone, clapping the crowd, 0 words', 'dodilpod shape (159 views per sub)'))
    im = bg_pitch(0.05, seed=7)
    for i, (dx, s) in enumerate([(-260, .28), (-130, .5), (0, 1.0)]):
        p = person('jump', 170, 820 + dx, 60 + (1 - s) * 30)
        p['im'].putalpha(p['im'].getchannel('A').point(lambda v, s=s: v * s))
        p['shadow'] = i == 2; p['rim'] = (255, 255, 255) if i == 2 else None
        im = paste(im, p)
    o.append((save(im, 'R3', 'e_jump_trail'), 'E: jump with a motion trail, 0 words', 'Movement without a match frame'))
    return o


def caption_across(words, key, head, cx, top, bg, f='anton', size=150, y=None, flip=False):
    """Raymar shape: one photo, one line of white words with black outline across the middle."""
    im = paste(bg, person(key, head, cx, top, flip=flip, rim=None))
    sz = fit(words, f, W - 80, size)
    fo = font(f, sz)
    l, t, r, b = ImageDraw.Draw(im).textbbox((0, 0), words, font=fo, stroke_width=8)
    text(im, words, ((W - (r - l)) // 2 - l, (y or 400) - t), sz, f=f, stroke=8, shadow=True)
    return im


def r4():
    """The question, written across the photo (Raymar: JUST HOW GOOD WAS HE? 6.0M)."""
    o = []
    o.append((save(caption_across('JUST HOW GOOD WAS HE?', 'potm', 230, 640, 40, bg_pitch(0.2, seed=8)), 'R4', 'a_howgood'),
              'A: JUST HOW GOOD WAS HE?', 'Word for word the 6.0M Raymar caption'))
    o.append((save(caption_across('HOW GOOD WAS HE?', 'clap', 260, 640, 40, bg_pitch(0.3, seed=9)), 'R4', 'b_howgood_clap'),
              'B: HOW GOOD WAS HE? (clap photo)', 'Shorter, serious face'))
    o.append((save(caption_across('WAS HE THAT GOOD?', 'kane', 240, 700, 30, bg_pitch(0.2, seed=10)), 'R4', 'c_thatgood'),
              'C: WAS HE THAT GOOD?', 'Doubt first; matches the title "As Good As People Say?"'))
    o.append((save(caption_across('WHAT HAPPENED?', 'clap', 260, 640, 40, bg_pitch(0.45, seed=11)), 'R4', 'd_whathappened'),
              'D: WHAT HAPPENED?', 'Most used words in the research (5 thumbnails); the video only covers it at the end'))
    o.append((save(caption_across('YOU HAD TO BE THERE', 'jump', 140, 640, 60, bg_pitch(0.1, seed=12), y=430), 'R4', 'e_bethere'),
              'E: YOU HAD TO BE THERE', 'Repeats the lead title: breaks the 3d rule, kept as a control'))
    return o


def split_then_now(left_label, right_label, style='line'):
    im = Image.new('RGB', (W, H))
    L = bg_pitch(0.15, seed=13).crop((0, 0, W // 2, H))
    R = ImageOps.grayscale(bg_night(lights=False)).convert('RGB').crop((W // 2, 0, W, H))
    im.paste(L, (0, 0)); im.paste(R, (W // 2, 0))
    im = paste(im, person('kane', 300, 330, 60, rim=(255, 255, 255)))
    right = person('clap', 330, 960, 70, grey=True)
    right['im'] = ImageEnhance.Brightness(right['im']).enhance(.8)
    im = paste(im, right)
    d = ImageDraw.Draw(im)
    if style == 'line':
        d.polygon([(W // 2 - 10, 0), (W // 2 + 10, 0), (W // 2 - 30, H), (W // 2 - 50, H)], fill=RED)
    label(im, left_label, (40, 40), 64, bg=GRN)
    label(im, right_label, (W // 2 + 40, 40), 64, bg=(200, 200, 200))
    return im


def r5():
    """Then vs now (4 of 38; Adriano splits 0.95M-4.2M)."""
    o = []
    o.append((save(split_then_now('AGED 20', 'AGED 30'), 'R5', 'a_aged'),
              'A: AGED 20 | AGED 30', 'Needs a real 2026 photo for the right side; the grey clap stands in'))
    o.append((save(split_then_now('2016/17', 'NOW'), 'R5', 'b_years'),
              'B: 2016/17 | NOW', 'Gustavo Marques 2004 | 2024 shape (1.76M)'))
    # chart behind the face (PedTalksSports 546k)
    im = Image.new('RGB', (W, H), (245, 245, 245))
    d = ImageDraw.Draw(im)
    pts = [(0, 560), (120, 470), (200, 520), (300, 300), (380, 380), (470, 140), (560, 230)]
    d.polygon(pts + [(560, H), (0, H)], fill=(205, 245, 215)); d.line(pts, fill=(20, 170, 70), width=12)
    pts2 = [(560, 230), (700, 420), (790, 360), (900, 560), (1000, 500), (1120, 650), (1280, 700)]
    d.polygon(pts2 + [(1280, H), (560, H)], fill=(250, 210, 210)); d.line(pts2, fill=(220, 40, 40), width=12)
    im = paste(im, person('clap', 300, 600, 110, rim=None))
    label(im, '2016/17', (60, 60), 70, bg=GRN)
    o.append((save(im, 'R5', 'c_chart'), 'C: up-then-down chart, 2016/17 at the peak', 'PedTalksSports shape (546k)'))
    # colour fades to grey across the face
    base = huge_face('', face=560, top=20, cx=760, bg=bg_pitch(0.3, seed=14), rim=None)
    g = ImageOps.grayscale(base).convert('RGB')
    m = grad((255, 255, 255), (0, 0, 0), horizontal=True).convert('L')
    im = Image.composite(base, g, m)
    label(im, 'THEN', (50, 560), 70, bg=GRN); label(im, 'NOW?', (1010, 380), 70, bg=(210, 210, 210))
    o.append((save(im, 'R5', 'd_fade'), 'D: one face fading from colour to grey', 'Then vs now without a second photo'))
    return o


def r6():
    """Black and white prime (the Star Wars creator's round; 1 of 38 football thumbnails uses it)."""
    o = []
    bw = lambda im: ImageOps.grayscale(im).convert('RGB')
    im = bw(huge_face('', face=560, top=20, cx=900, bg=bg_pitch(0.4, seed=15), rim=None))
    text(im, 'PRIME.', (60, 270), 190, fill=YEL)
    o.append((save(im, 'R6', 'a_bw_yellow'), 'A: all black and white, yellow PRIME.', 'One colour = the eye goes to the word'))
    bg = bw(bg_pitch(0.4, seed=16))
    im = paste(bg, person('kane', 400, 880, 40, rim=(255, 255, 255)))
    text(im, 'AGED\n20', (60, 170), 190, fill=WHT, spacing=-20)
    o.append((save(im, 'R6', 'b_bw_bg_colour_dele'), 'B: grey world, Dele in colour', 'He is the only thing in colour'))
    im = bw(paste(bg_night(lights=False), person('clap', 520, 860, 40, rim=None)))
    im = ImageEnhance.Contrast(im).enhance(1.4)
    label(im, 'YOU FORGOT.', (60, 300), 88, bg=WHT)
    o.append((save(im, 'R6', 'c_bw_forgot'), 'C: hard black and white, YOU FORGOT.', 'Old-photo feel = "a long time ago"'))
    im = bw(paste(bg_pitch(0.2, seed=17), person('jump', 160, 820, 60, rim=None)))
    label(im, '2016/17', (70, 80), 70, bg=YEL)
    o.append((save(im, 'R6', 'd_bw_jump'), 'D: black-and-white match moment + yellow year', 'R3 shape, aged look'))
    return o


def r7():
    """One number that sounds made up (numbers: 3 of 38, lowest views per sub; tested, not trusted)."""
    o = []
    def num(big, small, key='clap', face=520, cx=930, top=30, bg=None):
        im = paste(bg or bg_pitch(0.4, seed=18), person(key, face, cx, top, rim=(255, 255, 255)))
        sz = fit(big, 'pop', 560, 260)
        b = text(im, big, (60, 150), sz, fill=YEL)
        if small:
            label(im, small, (66, b[3] + 20), fit(small, 'pop', 520, 56), bg=WHT)
        return im
    o.append((save(num('40', 'BEFORE AGE 21'), 'R7', 'a_40'), 'A: 40 + BEFORE AGE 21',
              'Hand in 40 PL goals before 21 (Opta, checked)'))
    o.append((save(num('40', '= GERRARD + LAMPARD\n+ BECKHAM'.replace('\n', ' ')), 'R7', 'b_40_legends'),
              'B: 40 = GERRARD + LAMPARD + BECKHAM', 'The script\'s opening fact; too many words?'))
    o.append((save(num('8 IN 6', None, key='potm', face=470, cx=920), 'R7', 'c_8in6'), 'C: 8 IN 6 (Player of the Month photo)',
              '8 goals in 6 league games, Dec 2016-Jan 2017 (checked)'))
    o.append((save(num('18', 'GOALS AT 20', key='kane', face=420, cx=900, top=40), 'R7', 'd_18'), 'D: 18 + GOALS AT 20',
              '18 PL goals in 2016/17, aged 20 (checked)'))
    o.append((save(num('#1', 'AHEAD OF MBAPPÉ'), 'R7', 'e_mbappe'), 'E: #1 + AHEAD OF MBAPPÉ',
              'Most goal involvements of any U21 in the top 5 leagues, Apr 2017 (Opta, checked)'))
    o.append((save(num('2×', 'PFA YOUNG PLAYER', key='potm', face=470, cx=920), 'R7', 'f_pfa'), 'F: 2× PFA YOUNG PLAYER',
              'Won it 2016 and 2017 (checked)'))
    return o


def r8():
    """Dele + Bellingham, kept simple (Harry's ask; 17 of 38 show 2+ people)."""
    o = []
    im = bg_pitch(0.35, seed=19)
    im = paste(im, person('bell', 300, 330, 120, rim=None, grey=True))
    im = paste(im, person('clap', 520, 930, 30, rim=(255, 255, 255)))
    label(im, 'BEFORE BELLINGHAM', (40, 560), 64, bg=YEL)
    o.append((save(im, 'R8', 'a_before'), 'A: Dele huge, Bellingham small + grey, BEFORE BELLINGHAM',
              'Comment card 5 (591 likes): "Dele was the guy before Bellingham"'))
    im = bg_pitch(0.35, seed=20)
    im = paste(im, person('bell', 330, 330, 90, rim=(255, 255, 255)))
    im = paste(im, person('kane', 330, 950, 70, rim=(255, 255, 255)))
    label(im, 'AT 20', (W // 2 - 110, 40), 80, bg=YEL)
    text(im, '19', (250, 560), 120, fill=WHT, stroke=6)
    text(im, '18', (900, 560), 120, fill=YEL, stroke=6)
    o.append((save(im, 'R8', 'b_18_19'), 'B: side by side, AT 20, 19 vs 18 (R0 A cleaned up)',
              'Bellingham 19 La Liga at 20; Dele 18 PL at 20 (checked)'))
    im = bg_night()
    im = paste(im, person('bell', 420, 340, 60, rim=(255, 255, 255)))
    im = paste(im, person('clap', 420, 940, 60, rim=(255, 255, 255)))
    d = ImageDraw.Draw(im); d.rectangle((W // 2 - 4, 0, W // 2 + 4, H), fill=YEL)
    label(im, 'WHO WAS BETTER?', (W // 2 - 300, 590), 64, bg=YEL)
    o.append((save(im, 'R8', 'c_who'), 'C: two big faces, WHO WAS BETTER?', 'Hazard + Messi shape (1.78M)'))
    im = bg_pitch(0.3, seed=21)
    im = paste(im, person('clap', 520, 900, 30, rim=(255, 255, 255)))
    im = paste(im, person('bell', 200, 220, 400, rim=(255, 255, 255)))
    label(im, 'THE FIRST\nBELLINGHAM'.replace('\n', ' '), (40, 70), 64, bg=WHT)
    o.append((save(im, 'R8', 'd_first'), 'D: THE FIRST BELLINGHAM, Bellingham small bottom-left',
              'Claim, not a question'))
    return o


def r9():
    """Lettering: 10 word options on the R2 layout (huge face right, words left)."""
    o = []
    opts = [
        ('a', '8 IN 6', dict(f='pop', size=200), 'Poppins, white'),
        ('b', 'AGED 20.', dict(f='pop', size=170), 'Full stop = a statement'),
        ('c', 'YOU\nFORGOT.', dict(f='pop', size=150), 'Speaks to the viewer (Star Wars "I GET IT." shape)'),
        ('d', 'UNREAL.', dict(f='anton', size=210, colour=YEL), 'Anton, yellow'),
        ('e', 'PRIME\nDELE', dict(f='anton', size=210), 'Anton, 2 words'),
        ('f', 'HOW\nGOOD?', dict(f='pop', size=170, colour=YEL), 'The question, 2 words'),
        ('g', 'BETTER\nTHAN YOU\nREMEMBER', dict(f='mont', size=110), '3 lines, the "claim" angle'),
        ('h', 'AHEAD OF\nMBAPPÉ', dict(f='pop', size=120, box=(YEL, BLK)), 'Yellow box (Cunha label)'),
        ('i', 'I WAS\nTHERE.', dict(f='pop', size=160, box=(WHT, BLK)), 'White box; first person'),
        ('j', '18 AT 20', dict(f='pop', size=150, colour=YEL, stroke=8), 'Yellow with black outline'),
    ]
    for k, w, kw, note in opts:
        kw = dict(kw)
        im = huge_face(w, key='clapnh', face=500, top=40, cx=930, **kw)
        o.append((save(im, 'R9', f'{k}'), f'{k.upper()}: {w.replace(chr(10), " ")}', note))
    return o


# ---------- R13: the v54 round-5 quality bar (12 Dec 2026) ----------
# Real photos only, never AI and never altered faces. One sharp face at the edge (~40% of the width), cut out
# clean (no white outline), 2-3 words in a tilted box, one idea each. Every photo is scaled 1.5x or less so it
# stays sharp (R2-R9 blew a 544 px photo up 2.8x; that is why they looked soft).
PL = f'{ROOT}/.recordings/pl-dele-post'
OVERLAP = (f'{SRC}/yt_neville.jpg', (0, 52, 530, 720))   # Dele on The Overlap, 2023: the sharpest face we have


def bg_photo(path, crop=None, blur=7, dark=0.45, grey=False, tint=None):
    """A real photo (crowd, stadium) as the background: cropped to 16:9, blurred, darkened."""
    im = Image.open(path).convert('RGB')
    if crop:
        im = im.crop(crop)
    s = max(W / im.width, H / im.height)
    im = im.resize((int(im.width * s) + 1, int(im.height * s) + 1), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2
    im = im.crop((x, y, x + W, y + H)).filter(ImageFilter.GaussianBlur(blur))
    if grey:
        im = ImageOps.grayscale(im).convert('RGB')
    if tint:
        im = Image.blend(im, Image.new('RGB', (W, H), tint), 0.25)
    return vignette(darken(im, dark))


def edge_person(canvas, key, scale, side='right', top=30, margin=0):
    """Cut-out scaled by `scale` (<=1.5), bottom of the photo at or below the frame bottom, pressed to one edge."""
    src = cut(key)
    a = src.getchannel('A')
    l, t, r, b = a.getbbox()
    im = src.crop((l, 0, r, src.height))
    im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.6, percent=80, threshold=2))
    hair = CUT[key][2] * scale
    y = int(top - hair)
    if y + im.height < H:          # never leave a gap under the body
        y = H - im.height
    x = W - im.width - margin if side == 'right' else margin
    return paste(canvas, dict(im=im, x=x, y=y, rim=None, shadow=True))


def edge_photo(canvas, path, crop, side='left', fade=90, grey=0.0):
    """A full-height photo panel at the edge (for a face we have no clean cut-out of), its inner side fading into the
    background. No outline."""
    im = Image.open(path).convert('RGB').crop(crop)
    s = H / im.height
    im = im.resize((int(im.width * s), H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
    if grey:
        g = ImageOps.grayscale(im).convert('RGB')
        im = Image.blend(im, g, grey)
    m = Image.new('L', im.size, 255)
    d = ImageDraw.Draw(m)
    for i in range(fade):
        x = im.width - 1 - i if side == 'left' else i
        d.line((x, 0, x, H), fill=int(255 * (i / fade) ** 1.4))
    x = 0 if side == 'left' else W - im.width
    canvas = canvas.convert('RGB')
    canvas.paste(im, (x, 0), m)
    return canvas


def side_shade(im, side='left', width=760, k=0.55):
    """Darken the text side so a box reads at search size."""
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    for i in range(width):
        x = i if side == 'left' else W - 1 - i
        d.line((x, 0, x, H), fill=int(255 * k * (1 - i / width)))
    return Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), im, m)


def boxes(im, lines, x, y, gap=16, tilt=-4, maxw=600):
    """2-3 words in tilted boxes, stacked (v54 r5 / Cunha shape). lines: [(text, size, bg, fg)]; each box fits maxw."""
    for s, size, bg, fg in lines:
        size = fit(s, 'pop', maxw - 52 - 18 * len(lines), size)
        r = label(im, s, (x, y), size, bg=bg, fg=fg, f='pop', pad=(26, 12), tilt=tilt)
        y = r[3] + gap - 18
        x += 18
    return im


CROWD = (f'{PL}/p2.jpg', (0, 0, 544, 300))   # the jump photo: blue, blurred White Hart Lane crowd
LANE = (f'{PL}/p10.jpg', None)               # White Hart Lane, wide, from the stand


def r13():
    """Real photos, the v54 round-5 bar."""
    o = []
    # A: the clap (proud, looking up) + YOU FORGOT.
    im = side_shade(bg_photo(*CROWD, blur=8, dark=0.4), 'left')
    im = edge_person(im, 'clap', 1.38, 'right', top=34)
    boxes(im, [('YOU', 150, YEL, BLK), ('FORGOT.', 150, YEL, BLK)], 60, 150)
    o.append((save(im, 'R13', 'a_clap_forgot'), 'A: clap + YOU FORGOT.',
              'Pairs with "Everyone Forgot How Good Dele Alli Was". Claim, not a number'))
    # B: the clap + BETTER THAN JUDE?
    im = side_shade(bg_photo(*CROWD, blur=8, dark=0.4), 'left')
    im = edge_person(im, 'clap', 1.38, 'right', top=34)
    boxes(im, [('BETTER', 140, WHT, BLK), ('THAN JUDE?', 120, YEL, BLK)], 40, 170, maxw=640)
    o.append((save(im, 'R13', 'b_clap_jude'), 'B: clap + BETTER THAN JUDE?',
              'Pairs with "Was Dele Alli at 20 Better Than Bellingham?". One face, Jude only in words'))
    # C: Kane hug (joy) + BETTER THAN JUDE?
    im = side_shade(bg_photo(*LANE, blur=6, dark=0.45), 'left')
    im = edge_person(im, 'kane', 1.42, 'right', top=20)
    boxes(im, [('BETTER', 140, WHT, BLK), ('THAN JUDE?', 120, YEL, BLK)], 40, 170, maxw=640)
    o.append((save(im, 'R13', 'c_kane_jude'), 'C: Kane hug + BETTER THAN JUDE?',
              'Same promise as B, a goal-celebration face instead of the clap'))
    # D: Kane hug + AGED 20.
    im = side_shade(bg_photo(*LANE, blur=6, dark=0.45), 'left')
    im = edge_person(im, 'kane', 1.42, 'right', top=20)
    boxes(im, [('AGED 20.', 170, YEL, BLK)], 40, 260, maxw=560)
    o.append((save(im, 'R13', 'd_kane_aged20'), 'D: Kane hug + AGED 20.',
              'The prime in 2 words; the title carries the number'))
    # E: The Overlap face (now, reflective) + WHAT WENT WRONG?
    im = side_shade(bg_photo(*LANE, blur=9, dark=0.55, grey=True), 'right', k=0.5)
    im = edge_photo(im, *OVERLAP, side='left')
    boxes(im, [('WHAT WENT', 112, WHT, BLK), ('WRONG?', 150, RED, WHT)], 610, 200, maxw=640)
    o.append((save(im, 'R13', 'e_overlap_wrong'), 'E: The Overlap face + WHAT WENT WRONG?',
              'Pairs with "18 Goals at 20. So What Went Wrong for Dele?". The fall/mystery angle 11 of 14 Dele videos sell'))
    # F: The Overlap face + HE HAD IT ALL
    im = side_shade(bg_photo(*LANE, blur=9, dark=0.55, grey=True), 'right', k=0.5)
    im = edge_photo(im, *OVERLAP, side='left')
    boxes(im, [('HE HAD', 140, WHT, BLK), ('IT ALL.', 150, YEL, BLK)], 640, 200, maxw=620)
    o.append((save(im, 'R13', 'f_overlap_hadit'), 'F: The Overlap face + HE HAD IT ALL.',
              'Same face as E, a sadder claim instead of a question'))
    # G: The Overlap face, half grey (a fading prime) + 18 AT 20
    im = side_shade(bg_photo(*LANE, blur=9, dark=0.55, grey=True), 'right', k=0.5)
    im = edge_photo(im, *OVERLAP, side='left', grey=0.7)
    boxes(im, [('18 GOALS', 130, YEL, BLK), ('AT 20.', 150, WHT, BLK)], 620, 200, maxw=630)
    o.append((save(im, 'R13', 'g_overlap_18'), 'G: The Overlap face, washed out + 18 GOALS AT 20.',
              'Number test (numbers scored worst in the research); kept as a control'))
    # H: then | now, two real photos
    im = bg_photo(*CROWD, blur=8, dark=0.35)
    im = edge_person(im, 'clap', 1.12, 'left', top=110, margin=40)
    im = edge_photo(im, OVERLAP[0], OVERLAP[1], side='right', grey=1.0)
    d = ImageDraw.Draw(im)
    d.polygon([(W - 571 - 6, 0), (W - 571 + 6, 0), (W - 571 - 18, H), (W - 571 - 30, H)], fill=YEL)
    label(im, 'AGED 20', (40, 40), 80, bg=YEL, tilt=-4)
    label(im, 'NOW', (W - 300, 560), 90, bg=WHT, tilt=-4)
    o.append((save(im, 'R13', 'h_then_now'), 'H: then | now (clap, colour | The Overlap, grey)',
              'Two faces: breaks the one-face rule on purpose, the then-vs-now shape (4 of 38)'))
    # I: Player of the Month smile + PRIME DELE
    im = side_shade(bg_photo(*CROWD, blur=8, dark=0.4), 'left')
    im = edge_person(im, 'potm', 1.48, 'right', top=24)
    boxes(im, [('PRIME', 160, YEL, BLK), ('DELE.', 160, WHT, BLK)], 60, 150)
    o.append((save(im, 'R13', 'i_potm_prime'), 'I: Player of the Month smile + PRIME DELE.',
              'Real award photo; the old title in 2 words'))
    # J: the clap on the Palace volley frame (real) + AT 19.
    im = side_shade(bg_photo(f'{PL}/g_volley.jpg', None, blur=3, dark=0.35), 'left', k=0.4)
    im = edge_person(im, 'clap', 1.38, 'right', top=34)
    boxes(im, [('THAT', 130, WHT, BLK), ('VOLLEY.', 150, YEL, BLK)], 60, 170)
    o.append((save(im, 'R13', 'j_clap_volley'), 'J: clap on the Palace volley frame + THAT VOLLEY.',
              'The video\'s first 30 s; the volley picture sits behind him'))
    return o


ROUNDS = {'R2': r2, 'R3': r3, 'R4': r4, 'R5': r5, 'R6': r6, 'R7': r7, 'R8': r8, 'R9': r9, 'R13': r13}


def sheet(rnd, opts):
    """Review sheet: each option at 640x360 and beside it at phone size 320x180."""
    rows = (len(opts) + 1) // 2
    sh = Image.new('RGB', (2 * 980, rows * 380), (30, 30, 30))
    for i, (rel, lab, _) in enumerate(opts):
        im = Image.open(f'{MEDIA}/{rel}')
        x, y = (i % 2) * 980, (i // 2) * 380
        sh.paste(im.resize((640, 360), Image.LANCZOS), (x + 5, y + 5))
        sh.paste(im.resize((320, 180), Image.LANCZOS), (x + 650, y + 5))
        ImageDraw.Draw(sh).text((x + 650, y + 200), lab[:34], font=font('popb', 16), fill=WHT)
    os.makedirs(f'{OUT}/_sheets', exist_ok=True)
    sh.save(f'{OUT}/_sheets/{rnd}.jpg', quality=78)


if __name__ == '__main__':
    import json
    want = sys.argv[1:] or list(ROUNDS)
    manifest = f'{OUT}/manifest.json'
    allm = json.load(open(manifest)) if os.path.exists(manifest) else {}
    for r in want:
        opts = ROUNDS[r]()
        allm[r] = opts
        sheet(r, opts)
        print(r, len(opts))
    json.dump(allm, open(manifest, 'w'), indent=1, ensure_ascii=False)
