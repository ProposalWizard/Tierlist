"""Small devlog 1, first cut. cut.py <work folder> : needs clips/ (rec.cjs), vo.mp3 + words.json + vo.json, fonts/.
Everything is timed from the words in the voice. 1080x1920, 30 fps. All game pictures are real; the dice, the bin and the
two red dots passing are drawn."""
import sys, os, json, glob, math, subprocess, functools
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
WK = sys.argv[1]; CL = WK + '/clips/'; W, H, FPS = 1080, 1920, 30
REPO = '/home/user/Tierlist/'
LN = json.load(open(WK + '/vo.json'))['lines']; WD = json.load(open(WK + '/words.json'))
GAPS = [(LN[0]['end'] + .1, .25), (LN[7]['end'] + .05, .55), (LN[9]['end'] + .03, .2)]   # a beat after the jokes
def sh(t): return t + sum(g for a, g in GAPS if t > a)
WD = [(w, sh(a), sh(b)) for w, a, b in WD]; L = [(sh(l['start']), sh(l['end'])) for l in LN]
END = L[-1][1]; DUR = END + 3.0
def at(line, word, k=0):
    a, b = L[line - 1]; r = [s for w, s, e in WD if a - .15 <= s <= b + .1 and w.lower().strip('.,"?!') == word]; return r[k]
clip01 = lambda x: max(0., min(1., x))
def ease(x): x = clip01(x); return x * x * (3 - 2 * x)
def pop(x): x = clip01(x); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2
@functools.lru_cache(None)
def F(n, s): return ImageFont.truetype(f'{WK}/fonts/{n}.ttf', s)
@functools.lru_cache(90)
def fr(c, n):
    k = len(glob.glob(CL + c + '/*.jpg')); return cv2.imread(f'{CL}{c}/{min(max(0, int(n)), k - 1):04d}.jpg')
def cam(img, cx, cy, z, bg=(23, 7, 3)):
    M = np.float32([[z, 0, 540 - cx * z], [0, z, 850 - cy * z]]); return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR if z < 1.6 else cv2.INTER_CUBIC, borderValue=bg)
def pt(c, x, y): return 540 + (x - c[0]) * c[2], 850 + (y - c[1]) * c[2]
def mixc(a, b, u): u = ease(u); return tuple(p + (q - p) * u for p, q in zip(a, b))
def ring(im, c, x, y, r, u, col=(255, 255, 255)):
    if u <= 0: return
    X, Y = pt(c, x, y); R = r * c[2] * (1.35 - .35 * pop(u / .25)); e = 360 * ease(u / .3)
    for co, th in (((20, 30, 20), 16), (col[::-1], 9)): cv2.ellipse(im, (int(X), int(Y)), (int(R), int(R)), -90, 0, e, co, th, cv2.LINE_AA)
def over(im, sp, cx, cy, s=1., a=1.):
    if a <= 0 or s <= .02: return
    if abs(s - 1) > .004: sp = cv2.resize(sp, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_LINEAR)
    h, w = sp.shape[:2]; x, y = int(round(cx - w / 2)), int(round(cy - h / 2)); x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0: return
    q = sp[y0 - y:y1 - y, x0 - x:x1 - x].astype(np.float32); m = q[..., 3:] / 255 * a; im[y0:y1, x0:x1] = (q[..., :3] * m + im[y0:y1, x0:x1] * (1 - m)).astype(np.uint8)
def cv(im): a = np.asarray(im.convert('RGBA')); return a[..., [2, 1, 0, 3]].copy()
def emoji(ch, s):
    f = ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109); i = Image.new('RGBA', (150, 150)); ImageDraw.Draw(i).text((5, 5), ch, font=f, embedded_color=True); i = i.crop(i.getbbox()); return i.resize((int(s * i.width / i.height), s), Image.LANCZOS)
@functools.lru_cache(None)
def text(t, size, keys=(), plain='Montserrat-SemiBold', bold='Montserrat-Black', col=(255, 255, 255), em=None, box=None, maxw=850, first=False):
    ws = t.split(); f = lambda w: F(bold if w.lower().strip('.,!?\'"') in keys else plain, size); sp = F(plain, size).getlength(' '); rows = [[]]; x = 0
    for w in ws:
        l = f(w).getlength(w)
        if rows[-1] and x + l > maxw: rows.append([]); x = 0
        rows[-1].append((w, x, l)); x += l + sp
    lh = int(size * 1.2); rw = [r[-1][1] + r[-1][2] for r in rows]; P = 46; e = emoji(em, int(size * .95)) if em else None; ew = e.width + 18 if e else 0
    IW, IH = int(max(rw) + ew) + 2 * P, lh * len(rows) + 2 * P; im = Image.new('RGBA', (IW, IH)); sh_ = Image.new('L', (IW, IH)); d, ds = ImageDraw.Draw(im), ImageDraw.Draw(sh_)
    if box: ImageDraw.Draw(im).rounded_rectangle([12, 20, IW - 12, IH - 20], 30, fill=box)
    for i, r in enumerate(rows):
        x0 = (IW - rw[i] - (ew if i == len(rows) - 1 else 0)) / 2
        for w, x, l in r: ds.text((x0 + x + (ew if first else 0), P + i * lh - size * .1 + 3), w, font=f(w), fill=255, stroke_width=3)
    if not box: s = Image.new('RGBA', im.size, (4, 12, 8, 255)); s.putalpha(sh_.filter(ImageFilter.GaussianBlur(9)).point(lambda v: min(255, int(v * 1.6)))); im = s; d = ImageDraw.Draw(im)
    for i, r in enumerate(rows):
        x0 = (IW - rw[i] - (ew if i == len(rows) - 1 else 0)) / 2
        for w, x, l in r: d.text((x0 + x + (ew if first else 0), P + i * lh - size * .1), w, font=f(w), fill=col)
        if e and i == len(rows) - 1: im.alpha_composite(e, (int(x0 + (0 if first else rw[i] + 18)), int(P + i * lh + size * .08)))
    return cv(im)
# ---------------------------------------------------------------- captions: short phrases, sentence case
KEYS = set('scored never ball you keeper whole game golden circle shoot stands dive egg works saving annoyed red move pass kick beat dice they worse ever real team play now broken fix'.split())
def phrases():      # every clause is cut into even pieces, so no word is left on its own
    o = []; cur = []
    for i, x in enumerate(WD):
        cur.append(x); nx = WD[i + 1] if i + 1 < len(WD) else None
        if nx and x[0][-1] not in '.,?!' and nx[1] - x[2] < .3: continue
        if len(cur) < 2 and o and not nx: pass
        n = math.ceil(len(' '.join(w[0] for w in cur)) / 19); best = None
        import itertools
        for cs in itertools.combinations(range(1, len(cur)), n - 1):
            g = [cur[a:b] for a, b in zip((0,) + cs, cs + (len(cur),))]; m = max(len(' '.join(w[0] for w in q)) for q in g)
            if best is None or m < best[0]: best = (m, g)
        for q in best[1]: o.append([' '.join(w[0] for w in q).replace('"', ''), q[0][1], q[-1][2]])
        cur = []
    for i in range(len(o) - 1): o[i][2] = o[i + 1][1] if o[i + 1][1] - o[i][2] < .35 else o[i][2] + .2
    return [(s.replace('golden ball', 'Golden Ball').rstrip(',.'), a, b) for s, a, b in o]
PH = phrases()
def caption(im, t):
    for s, a, b in PH:
        if a - .04 <= t < b:
            k = tuple(w for w in (x.lower().strip('.,!?\'"') for x in s.split()) if w in KEYS); over(im, text(s, 76, k, maxw=920), 540, 1330, .86 + .14 * pop((t - a + .04) / .14)); return
# ---------------------------------------------------------------- the dice: a real cube, drawn
def faces():
    P = {1: [(.5, .5)], 2: [(.27, .27), (.73, .73)], 3: [(.25, .25), (.5, .5), (.75, .75)], 4: [(.27, .27), (.73, .27), (.27, .73), (.73, .73)], 5: [(.27, .27), (.73, .27), (.5, .5), (.27, .73), (.73, .73)], 6: [(.27, .22), (.27, .5), (.27, .78), (.73, .22), (.73, .5), (.73, .78)]}; o = {}
    for n, p in P.items():
        i = Image.new('RGB', (300, 300), (214, 214, 208)); d = ImageDraw.Draw(i); d.rounded_rectangle([5, 5, 294, 294], 44, fill=(252, 252, 248))
        for x, y in p: r = 46 if n == 1 else 29; d.ellipse([x * 300 - r, y * 300 - r, x * 300 + r, y * 300 + r], fill=(214, 40, 40) if n == 1 else (24, 28, 34))
        o[n] = np.asarray(i)[..., ::-1].copy()
    return o
FC = faces(); Q = {1: (0, 0, 1), 6: (0, 0, -1), 2: (0, 1, 0), 5: (0, -1, 0), 3: (1, 0, 0), 4: (-1, 0, 0)}
def dice(im, x, y, s, ax, ay, az, alpha=1):
    def R(a, i, j): m = np.eye(3); c, q = math.cos(a), math.sin(a); m[i, i] = c; m[i, j] = -q; m[j, i] = q; m[j, j] = c; return m
    M = R(az, 0, 1) @ R(ay, 0, 2) @ R(ax, 1, 2); cv2.ellipse(im, (int(x), int(y + s * .95)), (int(s * .8), int(s * .16)), 0, 0, 360, (8, 20, 10), -1, cv2.LINE_AA)
    for n, v in Q.items():
        v = np.array(v, float); w = M @ v
        if w[2] <= .02: continue
        u = np.array([1., 0, 0]) if abs(v[0]) < .5 else np.array([0, 1., 0]); q = np.cross(v, u); C = [v - u - q, v + u - q, v + u + q, v - u + q]; d = []
        for c in C: c = M @ (c * .5 * 1.0 if False else c * .58); z = 4 / (4 - c[2]); d.append([x + c[0] * s * z, y - c[1] * s * z])
        d = np.float32(d); T = cv2.getPerspectiveTransform(np.float32([[0, 0], [300, 0], [300, 300], [0, 300]]), d); li = .62 + .38 * max(0, float(w @ np.array([-.3, .55, .78])))
        t = np.clip(FC[n] * li, 0, 255).astype(np.uint8); o = cv2.warpPerspective(t, T, (W, H), flags=cv2.INTER_AREA); m = np.zeros((H, W), np.uint8); cv2.fillConvexPoly(m, (d * 16).astype(np.int32), 255, cv2.LINE_AA, 4); m = (m[..., None] / 255.) * alpha; im[:] = (o * m + im * (1 - m)).astype(np.uint8)
def roll(im, x, y, s, u):          # u 0..1: tumbles, lands on the red one, a little tilted
    k = (1 - clip01(u)) ** 2; dice(im, x - 700 * k, y - abs(math.sin(u * 9)) * 260 * k, s, .42 + 11 * k, -.5 + 9 * k, .1 + 6 * k)
# ---------------------------------------------------------------- drawn pitch
def grass():
    g = np.zeros((H, W, 3), np.uint8)
    for i in range(0, H, 150): g[i:i + 150] = (70, 148, 30) if i // 150 % 2 else (62, 128, 24)
    return g
GR = grass()
def dot(im, x, y, r, c, lab=None):
    x, y = int(x), int(y); cv2.circle(im, (x + 4, y + 8), r, (30, 60, 12), -1, cv2.LINE_AA); cv2.circle(im, (x, y), r, tuple(int(v * .6) for v in c), -1, cv2.LINE_AA); cv2.circle(im, (x, y), r - 7, c, -1, cv2.LINE_AA); cv2.circle(im, (x - r // 3, y - r // 3), r // 4, tuple(min(255, v + 60) for v in c), -1, cv2.LINE_AA)
def ball(im, x, y, r=24): cv2.circle(im, (int(x), int(y)), r, (20, 20, 20), -1, cv2.LINE_AA); cv2.circle(im, (int(x), int(y)), r - 4, (255, 255, 255), -1, cv2.LINE_AA); cv2.circle(im, (int(x), int(y)), r // 3, (30, 30, 30), -1, cv2.LINE_AA)
def bin_(im, x, y, lid):
    p = np.int32([[x - 150, y], [x + 150, y], [x + 118, y + 380], [x - 118, y + 380]]); cv2.fillPoly(im, [p], (70, 62, 56), cv2.LINE_AA)
    for k in (-80, 0, 80): cv2.line(im, (x + k, y + 50), (x + int(k * .8), y + 340), (98, 88, 80), 14, cv2.LINE_AA)
    c, s = math.cos(lid), math.sin(lid); a = np.array([x - 165, y - 6]); q = [(0, 0), (330, 0), (330, -44), (0, -44)]; cv2.fillPoly(im, [np.int32([[a[0] + u * c + v * s, a[1] - u * s + v * c] for u, v in q])], (92, 82, 74), cv2.LINE_AA)
RED, BLUE = (38, 38, 220), (246, 130, 59)
# ---------------------------------------------------------------- the shots
def shot(t):
    if t < L[1][0] - .1:                                            # 1 they scored
        a = at(1, 'they'); u = t / 2.2; c = mixc((540, 960, 1.12), (540, 985, 1.2), u) if t < a - .05 else mixc((540, 330, 1.3), (540, 300, 1.42), (t - a) / 1.6)
        if t < a - .05: im = cam(fr('oppgoal', t * 15), *c); g = .5 + .5 * math.sin(t * 9); X0, Y0 = pt(c, 105, 1068); X1, Y1 = pt(c, 975, 1146); cv2.rectangle(im, (int(X0), int(Y0)), (int(X1), int(Y1)), (30, int(170 + 60 * g), 255), 7, cv2.LINE_AA)
        else:
            c = mixc((540, 800, 1.05), (560, 860, 1.25), (t - a) / 1.5); im = cam(fr('miss1', 4), *c); ring(im, c, 542, 1125, 78, t - a - .15, (255, 80, 70)); ring(im, c, 746, 1170, 78, t - a - .3, (255, 80, 70))
        return im
    if t < L[2][0] - .05:                                           # 2 this is the game
        y, k, w = at(2, 'dot'), at(2, 'keeper'), at(2, 'whole'); full = (540, 700, 1.0); you = (720, 470, 2.1); gk = (560, 330, 2.5)
        c = full if t < y - .35 else mixc(full, you, (t - y + .35) / .45) if t < k - .4 else mixc(you, gk, (t - k + .4) / .45) if t < w - .25 else mixc(gk, full, (t - w + .25) / .6)
        im = cam(fr('v0_3', (t * 20) % 15), *c, bg=(40, 60, 6)); 
        if t < w - .25: ring(im, c, 721, 470, 52, t - y, (255, 255, 255)); ring(im, c, 493, 192, 50, t - k, (255, 255, 255))
        return im
    if t < L[3][0] - .1:                                            # 3 you're a circle
        r = at(3, 'right') - .1; s0 = L[2][0]
        if t < r: im = cam(fr('setup', (t - s0) / (r - s0) * 69)[:1700], 540, 998, .66, bg=(38, 50, 4)); cv2.rectangle(im, (184, 191), (896, 1313), (120, 150, 60), 5, cv2.LINE_AA); return im
        c = mixc((540, 800, 1.05), (468, 1040, 2.2), (t - r - .1) / .7); im = cam(fr('sv1', 3), *c); ring(im, c, 468, 986, 96, t - at(3, 'circle')); return im
    if t < L[4][0] - .05:                                           # 4 he watches it go in
        s, k = at(4, 'shoot'), at(4, 'keeper'); n = 8 if t < s - .1 else 16 + (t - s + .1) * 16; c = mixc((600, 560, 1.25), (580, 330, 2.35), (t - s + .1) / .9); im = cam(fr('v0_3', min(n, 41)), *c, bg=(40, 60, 6)); ring(im, c, 493, 192, 50, t - k - .15); return im
    if t < L[5][0] - .05:                                           # 5 the egg
        h, d = at(5, "he's") - .1, at(5, 'dives') - .15
        if t < h: return cam(fr('pen2', min(27, 4 + (t - L[4][0]) * 14)), *mixc((540, 720, 1.), (540, 760, 1.1), (t - L[4][0]) / 1.8))
        c = mixc((560, 620, 1.5), (700, 620, 2.3), (t - d) / .9); n = 8 if t < d else 47 + (t - d) * 9; im = cam(fr('pen', min(n, 55)), *c); ring(im, c, 540, 619, 84, (t - at(5, 'circle')) if t < d else 0); return im
    if t < L[6][0] - .05:                                           # 6 three saves
        a = L[5][0] - .05; T = L[6][0] - .05 - a; i = min(2, int((t - a) / T * 3)); u = (t - a) - i * T / 3; nm = ('sv2', 'pen2', 'sv3')[i]; z = (540, 800, 1.0); return cam(fr(nm, 47 + u * 24), *mixc(z, (z[0], z[1], z[2] * 1.05), u))
    if t < L[7][0] - .05:                                           # 7 the reds do nothing
        a = L[6][0]; m, k = at(7, 'move') - .3, at(7, "i've") - .1
        if t < k: c = mixc((560, 720, 1.05), (720, 800, 2.1), (t - m + .5) / .8); im = cam(fr('redgoal', 8), *c); ring(im, c, 705, 801, 50, t - at(7, 'red'), (255, 80, 70)); ring(im, c, 808, 780, 50, t - at(7, 'red') - .12, (255, 80, 70)); return im
        c = mixc((700, 700, 1.7), (680, 620, 1.55), (t - k) / 1.6); im = cam(fr('redgoal', min(68, 47 + (t - k) * 11)), *c); return im
    if t < L[8][0] - .05: a = L[7][0]; return cam(fr('final', (t - a) * 12), *mixc((540, 860, 1.1), (540, 930, 1.5), (t - a) / 1.3))     # 8
    if t < L[9][0] - .05:                                           # 9 the dice
        a, r, s = L[8][0], at(9, 'rolls') - .25, at(9, 'says'); im = cam(fr('simplain', (t - a) * 12), 540, 960, 1.12) if t < s - .1 else cam(fr('oppgoal', 20), *mixc((540, 960, 1.12), (540, 1000, 1.3), (t - s + .1) / .6))
        if t > r: k = ease((t - r) / .25) * .55; im = (im * (1 - k * (1 if t < s - .1 else .35))).astype(np.uint8); y = 760 if t < s - .1 else 760 - 320 * ease((t - s + .1) / .4); roll(im, 540, y, 190 - 70 * ease((t - s + .1) / .4), (t - r) / 1.3)
        return im
    if t < L[10][0] - .05:                                          # 10 the blues
        a = L[9][0]; i = at(10, 'if') - .1
        if t < i: c = mixc((620, 850, 1.05), (600, 1230, 1.45), (t - a) / 1.2); im = cam(fr('blue', 8), *c)
        else: c = mixc((600, 1230, 1.45), (560, 1000, 1.25), (t - i) / 2.5); im = cam(fr('blue', 8), *c)
        for j, (x, y) in enumerate(((580, 1051), (359, 1368), (667, 1458))): ring(im, c, x, y, 62, t - a - .25 - j * .14, (120, 190, 255))
        e = at(10, 'ever')
        if t > e - .05: im = (im * .6).astype(np.uint8)
        return im
    if t < L[11][0] - .05:                                          # 11 next (drawn)
        a, g, r = L[10][0], at(11, 'goes'), at(11, "we're") - .1; im = GR.copy()
        if t < r:
            u = (t - a) / (g - a + .1); y = 620 + 460 * max(0, u) ** 2; lid = 1.9 * (1 - ease((t - g - .1) / .2)); x = 540
            if y < 1010: dice(im, x, y, 120, .4 + u * 3, -.5 + u * 2, u * 2)
            bin_(im, x, 900, lid); return im
        u = t - r; P = [(260, 760), (800, 640), (620, 1000), (330, 1080)]; n = len(P); seg = .62; i = int(u / seg); f = ease((u / seg - i) / .75); drift = lambda j: (P[j][0] + 26 * math.sin(u * 2.3 + j * 2), P[j][1] + 22 * math.cos(u * 1.9 + j))
        for j in range(n): x, y = drift(j); dot(im, x - 700 * (1 - pop((u + .1 - j * .06) / .35)) * (1 if j % 2 == 0 else -1), y, 62, RED)
        if u > .25: p, q = drift(i % n), drift((i + 1) % n); ball(im, p[0] + 50 + (q[0] - p[0]) * f, p[1] + 50 + (q[1] - p[1]) * f)
        return im
    if t < END + .15:                                               # 12 play it
        a = L[11][0] - .05; im = np.full((H, W, 3), (40, 52, 6), np.uint8); im[:] = (GR * .45).astype(np.uint8); u = t - a; nm, n0 = ('sv2', 20) if u < 1.9 else ('redgoal', 44); n = n0 + (u if u < 1.9 else u - 1.9) * 26; f = cv2.resize(fr(nm, n)[0:1740], (600, 967), interpolation=cv2.INTER_AREA); s = pop(u / .35); y = int(290 + 500 * (1 - s)); x = 240
        cv2.rectangle(im, (x - 20, y - 24), (x + 620, y + 991), (18, 14, 12), -1, cv2.LINE_AA)
        im[y:y + 967, x:x + 600] = f[:max(0, H - y)]; cv2.rectangle(im, (x - 20, y - 24), (x + 620, y + 991), (92, 84, 78), 6, cv2.LINE_AA); return im
    im = np.full((H, W, 3), (34, 44, 2), np.uint8); u = t - END - .15
    over(im, CARD['logo'], 540, 520, .9 + .1 * pop(u / .3)); over(im, text('Join the Discord', 92, ('join', 'the', 'discord'), maxw=900), 540, 790, pop((u + .02) / .3)); over(im, text('discord.gg/4kvXDZRBnh', 62, box=(88, 101, 242, 255), plain='Montserrat-Bold', maxw=900), 540, 940, pop((u - .1) / .3))
    over(im, text("if you've lost to a dice", 50, em='\u2764\ufe0f', first=True), 540, 1120, pop((u - .3) / .3)); return im
def logo():
    sys.path.insert(0, REPO + 'docs/marketing/statics'); import kit2; kit2.REC = WK + '/'; i = Image.new('RGBA', (1000, 200)); r = kit2.brand_big(i, cx=500, y=40); i = r if isinstance(r, Image.Image) else i; return cv(i)
CARD = {}
def frame(t):
    im = shot(t)
    if t < L[1][0] - .1: over(im, text('How is this a goal?', 62, plain='Montserrat-Bold', em='\U0001F447', box=(8, 20, 14, 225), maxw=900), 500, 345)
    if L[10][0] - .05 <= t < L[11][0] - .05: over(im, text('Next', 54, plain='Montserrat-Bold', box=(8, 20, 14, 225)), 540, 345)
    if t < END + .15: caption(im, t)
    return im
def audio():
    SR = 48000; n = int(DUR * SR); rd = lambda p: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).copy()
    v = rd(WK + '/vo.mp3'); o = np.zeros(n, np.float32); pv = 0; off = 0.
    for a, g in GAPS + [(9e9, 0)]: e = min(len(v), int(a * SR)); p = pv + int(off * SR); o[p:p + e - pv] += v[pv:e]; pv = e; off += g
    o *= .16 / (np.sqrt(np.mean(o[np.abs(o) > .02] ** 2)) + 1e-9); fx = np.zeros(n, np.float32); X = REPO + 'public/sfx/'
    def put(f, t, g, d=None, fade=.3):
        s = rd(X + f + '.mp3'); s = s / (np.abs(s).max() + 1e-9)
        if d: s = s[:int(d * SR)]; k = min(len(s), int(fade * SR)); s[-k:] *= np.linspace(1, 0, k)
        p = int(max(0, t) * SR); q = min(n, p + len(s)); fx[p:q] += s[:q - p] * g
    put('crowd-groan', 0, .22, 2.4, .8); put('kick-hard', at(4, 'shoot') - .05, .4); put('crowd-cheer-small', at(4, 'watches'), .16, 1.6, .7); put('whistle-start', L[2][1] - .1, .0001)
    d = at(5, 'dives') - .15; put('kick-hard', d, .35); a = L[5][0] - .05; T = (L[6][0] - .05 - a) / 3
    for i in range(3): put('kick-hard', a + i * T, .28)
    put('kick-soft', at(7, "i've") - .05, .35); put('goal-net', at(7, "i've") + 1.05, .3, 1.2); put('whistle-full', L[7][1] - .05, .16, 1.3, .3)
    r = at(9, 'rolls') - .25
    for k in (0, .22, .4, .55, .67, .78): put('kick-soft', r + k, .3 * (1 - k * .5), .09, .05)
    put('crowd-groan', at(9, 'says'), .18, 1.6, .6); put('kick-soft', at(11, 'goes') + .05, .5, .25, .1); put('achievement-pop', END + .2, .18, 1.2)
    c = rd(X + 'match-crowd.mp3'); c = np.tile(c / (np.abs(c).max() + 1e-9), int(n / len(c)) + 1)[:n] * .035; mix = o + fx + c; mix[-int(.4 * SR):] *= np.linspace(1, 0, int(.4 * SR))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'alimiter=limit=0.9,loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '48000', '-ac', '2', WK + '/mix0.wav'], input=mix.astype(np.float32).tobytes(), check=True); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', WK + '/mix0.wav', '-af', 'volume=2.1dB,alimiter=limit=0.84:level=false', WK + '/mix.wav'], check=True)
def part(i, k):
    N = int(DUR * FPS); a, b = N * i // k, N * (i + 1) // k; p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', f'{WK}/p{i}.mp4'], stdin=subprocess.PIPE)
    for n in range(a, b): p.stdin.write(frame(n / FPS).tobytes())
    p.stdin.close(); p.wait()
if __name__ == '__main__':
    cv2.setNumThreads(1); CARD['logo'] = logo()
    if len(sys.argv) > 2 and sys.argv[2] == 'stills':
        ts = [float(x) for x in sys.argv[3:]] or [.6, 3, 5, 6.5, 8.2, 11, 14.1, 16.9, 18.3, 19.8, 21.6, 23.2, 24.6, 27, 28.6, 31.5, 33.4, 36.4, 38.4, 40.5, 44.6, 45.4, 47.9, 50, 54.5]
        S_ = Image.new('RGB', (9 * 216, 3 * 384))
        for i, t in enumerate(ts[:27]): S_.paste(Image.fromarray(frame(t)[..., ::-1]).resize((214, 380), Image.LANCZOS), (i % 9 * 216, i // 9 * 384))
        S_.save(WK + '/stills.jpg'); print('dur', DUR, L); sys.exit()
    import multiprocessing as mp; K = min(4, os.cpu_count()); ps = [mp.Process(target=part, args=(i, K)) for i in range(K)] + [mp.Process(target=audio)]; [p.start() for p in ps]; [p.join() for p in ps]; assert not any(p.exitcode for p in ps)
    open(WK + '/list.txt', 'w').write(''.join(f"file 'p{i}.mp4'\n" for i in range(K))); out = sys.argv[2] if len(sys.argv) > 2 else WK + '/cut.mp4'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-i', WK + '/list.txt', '-i', WK + '/mix.wav', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True); print(out, round(DUR, 1), 's')
