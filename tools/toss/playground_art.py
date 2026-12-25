"""School Playground: the children's paintings, the notices and a worn bit of paint, drawn here with a wobbly brush.

   python -I tools/toss/playground_art.py WORK        writes WORK/tex/art_d.png (4 x 4 pictures) 
"""
import math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

WORK = sys.argv[1]; N, C, K = 4, 256, 3; R = np.random.default_rng(8)
RED, ORA, YEL, GRN, DGR, BLU, SKY, BLK, WHI, BRN, PNK, PUR = (204, 44, 34), (232, 128, 34), (246, 200, 46), (70, 150, 62), (34, 96, 52), (38, 78, 168), (126, 186, 226), (38, 36, 42), (248, 246, 238), (128, 82, 48), (232, 130, 158), (112, 66, 150)
class Page:
    """A sheet of sugar paper, 0..100 across and down, and a fat brush."""
    def __init__(s, paper): s.im = Image.new("RGB", (C * K, C * K), paper); s.d = ImageDraw.Draw(s.im); s.k = C * K / 100
    def dab(s, x, y, r, c): j = R.integers(-9, 10, 3); c = tuple(int(np.clip(a + b, 0, 255)) for a, b in zip(c, j)); r = r * R.uniform(.88, 1.12); s.d.ellipse([(x - r) * s.k, (y - r) * s.k, (x + r) * s.k, (y + r) * s.k], fill=c)
    def stroke(s, pts, w, c):
        for (a, b), (e, f) in zip(pts, pts[1:]):
            n = max(2, int(math.hypot(e - a, f - b) / (w * .22)))
            for i in range(n + 1): t = i / n; s.dab(a + (e - a) * t + R.normal(0, .25), b + (f - b) * t + R.normal(0, .25), w / 2, c)
    def fill(s, x0, y0, x1, y1, c, w=6):
        y = y0 + w / 2
        while y < y1: s.stroke([(x0 + w / 2 + R.uniform(-1, 1), y), (x1 - w / 2 + R.uniform(-1, 1), y + R.uniform(-1, 1))], w * 1.25, c); y += w * .8
    def disc(s, x, y, r, c): s.dab(x, y, r, c); [s.dab(x + r * .55 * math.cos(a), y + r * .55 * math.sin(a), r * .5, c) for a in np.linspace(0, 6.28, 12)]
    def ring(s, x, y, r, w, c, a0=0, a1=360): s.stroke([(x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a))) for a in np.linspace(a0, a1, 40)], w, c)
def sun(p):
    p.fill(0, 74, 100, 100, GRN); p.disc(50, 42, 17, YEL); [p.stroke([(50 + 23 * math.cos(a), 42 + 23 * math.sin(a)), (50 + 35 * math.cos(a), 42 + 35 * math.sin(a))], 5, ORA) for a in np.linspace(0, 6.283, 11)[:-1]]
    p.dab(44, 38, 2, BLK); p.dab(56, 38, 2, BLK); p.ring(50, 43, 8, 2, RED, 25, 155)
def house(p):
    p.fill(0, 80, 100, 100, GRN); p.fill(26, 46, 76, 84, RED); [p.stroke([(51 - (y - 18) * 1.15, y), (51 + (y - 18) * 1.15, y)], 5, BRN) for y in np.arange(20, 47, 3.4)]; p.fill(44, 62, 57, 84, BLU, 5); [p.fill(x, 52, x + 11, 62, YEL, 4) for x in (30, 61)]
    p.fill(64, 14, 71, 32, BRN, 4); p.ring(74, 9, 4, 2.4, (150, 150, 156)); p.disc(12, 14, 8, YEL)
def football(p):
    p.fill(0, 78, 100, 100, GRN); p.disc(50, 46, 27, WHI); p.ring(50, 46, 28, 3, BLK); p.disc(50, 46, 8.5, BLK)
    for a in np.radians(np.arange(5) * 72 - 90): p.stroke([(50 + 8 * math.cos(a), 46 + 8 * math.sin(a)), (50 + 18 * math.cos(a), 46 + 18 * math.sin(a))], 2.6, BLK); p.disc(50 + 23 * math.cos(a), 46 + 23 * math.sin(a), 4.6, BLK)
def goal(p):
    p.fill(0, 70, 100, 100, GRN); [p.stroke([(x, 26), (x, 74)], .8, (190, 194, 200)) for x in range(24, 80, 8)]; [p.stroke([(20, y), (80, y)], .8, (190, 194, 200)) for y in range(30, 74, 8)]; p.stroke([(18, 76), (18, 22), (82, 22), (82, 76)], 4.5, WHI); p.disc(62, 42, 7, ORA); p.ring(62, 42, 7, 1.6, BLK)
def tree(p): p.fill(0, 82, 100, 100, GRN); p.fill(45, 48, 55, 86, BRN, 5); [p.disc(x, y, 13, DGR) for x, y in ((36, 38), (64, 38), (50, 24), (50, 42))]; [p.dab(x, y, 3.4, RED) for x, y in ((38, 34), (58, 24), (66, 42), (48, 44), (32, 46))]
def rainbow(p): [p.ring(50, 82, r, 6.2, c, 180, 360) for r, c in ((44, RED), (38, ORA), (32, YEL), (26, GRN), (20, BLU), (14, PUR))]; [p.disc(x, y, 8, WHI) for x, y in ((10, 82), (20, 86), (80, 86), (90, 82))]
def snowman(p): p.fill(0, 80, 100, 100, WHI); p.disc(50, 68, 19, WHI); p.disc(50, 38, 13, WHI); p.stroke([(38, 26), (62, 26)], 4, BLK); p.fill(42, 10, 58, 25, BLK, 5); p.stroke([(50, 40), (60, 42)], 3, ORA); [p.dab(x, y, 1.8, BLK) for x, y in ((45, 35), (55, 35), (50, 60), (50, 69), (50, 78))]; p.stroke([(38, 50), (62, 50), (64, 64)], 5, RED); [p.dab(R.uniform(2, 98), R.uniform(2, 74), 1.5, WHI) for _ in range(26)]
def boat(p): p.fill(0, 66, 100, 100, BLU); [p.stroke([(50 - (76 - y) * 0 - 24 + (y - 62) * .7, y), (74 - (y - 62) * .7, y)], 4.5, RED) for y in np.arange(62, 76, 3.4)]; p.stroke([(50, 60), (50, 16)], 3, BRN); [p.stroke([(53, y), (53 + (y - 16) * .55, y)], 4, YEL) for y in np.arange(20, 56, 3.4)]; p.disc(86, 14, 8, YEL)
def rocket(p): [p.dab(R.uniform(3, 97), R.uniform(3, 97), 1.4, YEL) for _ in range(30)]; p.fill(40, 30, 60, 74, WHI); [p.stroke([(50 - (y - 12) * .55, y), (50 + (y - 12) * .55, y)], 4, RED) for y in np.arange(14, 31, 3)]; p.disc(50, 44, 6, BLU); [p.stroke([(a, 60), (b, 78)], 6, RED) for a, b in ((39, 29), (61, 71))]; [p.stroke([(x, 78), (50 + (x - 50) * .4, 94)], 6, c) for x, c in ((44, ORA), (56, ORA), (50, YEL))]
def hands(p): [([p.stroke([(x, y), (x + 13 * math.cos(a), y - 15 * math.sin(a))], 4.6, c) for a in np.radians((25, 62, 88, 114, 145))], p.disc(x, y, 8, c)) for x, y, c in ((26, 32, RED), (70, 30, BLU), (28, 78, YEL), (72, 76, GRN))]
def cat(p): p.disc(50, 66, 20, ORA); p.disc(50, 36, 15, ORA); [p.stroke([(x, 26), (x + dx, 12), (x + 2 * dx + 3, 24)], 5, ORA) for x, dx in ((38, 1), (56, 3))]; [p.dab(x, 34, 2.4, GRN) for x in (44, 56)]; p.dab(50, 41, 2, PNK); [p.stroke([(50 + s * 6, 42), (50 + s * 22, 40 + d)], 1, BLK) for s in (-1, 1) for d in (-3, 2, 6)]; p.stroke([(68, 74), (84, 66), (84, 48)], 6, ORA)
def fish(p): p.disc(46, 50, 18, RED); p.disc(36, 50, 14, RED); [p.stroke([(62, 50), (84, 34 + i * 5.4)], 5, ORA) for i in range(7)]; p.dab(32, 46, 3.4, WHI); p.dab(32, 46, 1.6, BLK); [p.ring(x, y, 3, 1.2, WHI) for x, y in ((18, 30), (13, 18), (20, 8))]
def notice(c, rows):
    def f(p): p.fill(0, 0, 100, 16, c, 7); [p.stroke([(10, 28 + i * 9), (R.uniform(55, 90), 28 + i * 9)], 2, (70, 72, 80)) for i in range(rows)]
    return f
PAGES = [(sun, SKY), (house, SKY), (football, (170, 206, 232)), (goal, SKY), (tree, (190, 218, 236)), (rainbow, (214, 230, 240)), (snowman, (96, 140, 196)), (boat, SKY), (rocket, (30, 34, 78)), (hands, WHI), (cat, (226, 214, 180)), (fish, (60, 140, 176)), (notice(RED, 7), WHI), (notice(BLU, 5), (250, 240, 190)), (notice(GRN, 7), WHI), (notice(PUR, 6), (226, 238, 226))]
sheet = Image.new("RGB", (N * C, N * C))
for i, (f, paper) in enumerate(PAGES): p = Page(paper); f(p); im = p.im.resize((C, C), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.5)); sheet.paste(im, ((i % N) * C, (i // N) * C))
a = np.asarray(sheet, np.float32) / 255; g = R.normal(0, 1, (N * C, N * C)).astype(np.float32); g = (g + np.roll(g, 1, 0) + np.roll(g, 1, 1)) * .6; a = np.clip(a * (1 + .035 * g[..., None]), 0, 1); Image.fromarray((a * 255).astype(np.uint8)).save(f"{WORK}/tex/art_d.png"); print("art", a.shape)
