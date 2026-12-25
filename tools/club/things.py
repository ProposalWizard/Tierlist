"""Every building but the stadium. Fronts face +z (the sunny side, left on screen) or +x. s = stage 1 to 3."""
import math
from kit import Model, KIT1, KIT2
CREAM, WHITE, TIMBER, DARK, BRICK, STONE, GREEN, STEEL, GOLD, TILE = "#f0e2c4", "#f8f2e6", "#b07c4e", "#2e3843", "#bb5f40", "#d6ccba", "#2f6b52", "#aeb9bf", "#e9b93f", "#b9553a"
def yard(m, w, d, mat="paving", col="#cbbfa8", h=.08): m.box(0, 0, 0, w, h, d, mat, col, .04, 1.6)
def house(m, w, h, d, wall=("brick", BRICK), plinth="#8d8577", y=0):
    m.box(0, y, 0, w + .12, .3, d + .12, "stone", plinth, .04, 1.5); m.box(0, y, 0, w, h, d, *wall, b=.05, cut=1.2)
def quoins(m, w, h, d, col=STONE):
    for x in (-1, 1):
        for z in (-1, 1): m.box(x * w / 2, 0, z * d / 2, .26, h, .26, "stone", col, .05, 1.2)
def crate(m, x, z, k=.6, col=TIMBER, ry=0):
    with m.at(x, 0, z, ry):
        m.box(0, 0, 0, k, k * .8, k, "plank", col, .02, 9)
        for s in (-1, 1): m.box(s * k * .5, 0, k * .5, .07, k * .82, .07, "plank", "#8a5c36", .01, 9)
def parasol(m, x, z, a=KIT1, b="#fff8ea", h=2.05, r=1.05):
    m.stick((x, 0, z), (x, h + .3, z), .045, col="#f4efe4"); n = 8
    for i in range(n): m.tube(x, h, z, r, .42, .03, 1, "cloth", a if i % 2 else b, top=False, at=None, vary=0) if False else None
    for i in range(n):
        a0, a1 = i / n * 6.2832, (i + 1) / n * 6.2832; P = [(x, h + .42, z), (x + math.cos(a0) * r, h, z + math.sin(a0) * r), (x + math.cos(a1) * r, h, z + math.sin(a1) * r)]; mid = (a0 + a1) / 2; N = [(0, 1, 0), (math.cos(a0) * .5, 1, math.sin(a0) * .5), (math.cos(a1) * .5, 1, math.sin(a1) * .5)]
        m.add(P, N, [(0, 0), (1, 0), (0, 1)], [(0, 2, 1)], "cloth", a if i % 2 else b, vary=0); m.add(P, [(-p[0], -p[1], -p[2]) for p in N], [(0, 0), (1, 0), (0, 1)], [(0, 1, 2)], "cloth", "#b9a98c", vary=0)
def table(m, x, z, um=True):
    m.tube(x, .72, z, .45, .06, n=12, col=WHITE); m.stick((x, 0, z), (x, .72, z), .05, col=DARK)
    for a in (.6, 2.7, 4.6): m.tube(x + math.cos(a) * .72, .4, z + math.sin(a) * .72, .19, .06, n=8, col=KIT1); m.stick((x + math.cos(a) * .72, 0, z + math.sin(a) * .72), (x + math.cos(a) * .72, .4, z + math.sin(a) * .72), .035, col=DARK, n=4)
    if um: parasol(m, x, z)
def chimney(m, x, y, z, h=1.1, col=BRICK): m.box(x, y, z, .6, h, .6, "brick", col, .04, 9); m.box(x, y + h, z, .74, .12, .74, "stone", STONE, .04, 9); m.tube(x, y + h + .1, z, .15, .32, .12, 8, "tile", "#c06a48", vary=.1)

def pies(s):
    m = Model(3); yard(m, 5.7, 5.7)
    if s == 1:  # a tea caravan with a pie on the roof
        with m.at(-.2, 0, -.9):
            m.box(0, .55, 0, 4, 1.9, 2, "paint", CREAM, .22, 1.2); m.box(0, .5, 0, 4.06, .55, 2.06, "paint", "#5fa39a", .12, 1.4); m.box(0, 2.42, 0, 4.1, .12, 2.1, "paint", WHITE, .05, 1.4)
            for x in (-1.1, 1.1): m.box(x, .1, 1.0, .72, .72, .16, "paint", "#23282e", .2, 9, rz=0); m.box(x, .28, 1.07, .34, .34, .1, "paint", STEEL, .1, 9)
            m.box(-.2, 1.3, 1.0, 2.5, .95, .1, "paint", "#3a2a20", .02, 9, glow=.8); m.box(-.2, 1.2, 1.2, 2.7, .1, .5, "plank", TIMBER, .03, 9); m.awning(-.2, 2.45, 1.0, 2.8, 1.0, .4)
            for i in range(4): m.pie(-1.1 + i * .5, 1.3, 1.22, .15)
            m.box(2.35, .42, 0, .8, .1, .12, "paint", DARK, .02, 9); m.pie(0, 2.52, 0, .95)
        table(m, 1.7, 1.75); crate(m, -2.3, 1.2); crate(m, -2.35, .5, .5, ry=20); m.sign("TEA", -1.1, .3, 1.0, .5, 2.2, back=DARK); m.stick((-1.5, 0, 2.2), (-1.5, .35, 2.2), .04); m.stick((-.7, 0, 2.2), (-.7, .35, 2.2), .04); m.tube(-2.3, .48, 1.2, .2, .3, n=10, col=STEEL, gloss=.7)
    else:
        w, d, h = (4.6, 2.9, 2.7) if s == 2 else (5.2, 3.3, 3.4)
        with m.at(0, 0, -1.1):
            house(m, w, h, d, ("plank", CREAM) if s == 2 else ("brick", BRICK)); m.box(0, .02, 0, w + .05, 1.0, d + .05, "plank", "#3d7a6c", .04, 1.4)
            m.roof(0, h, 0, w, d, 1.15, "tile" if s == 3 else "tin", TILE if s == 3 else "#e0a63c", ends=("plank", CREAM)); z = d / 2
            m.box(-.6, 1.05, z, 2.8, 1.15, .1, "paint", "#3a2a20", .02, 9, glow=.9); m.box(-.6, .95, z + .25, 3.1, .12, .6, "plank", TIMBER, .03, 9); m.awning(-.6, 2.45, z, 3.2, 1.05); m.door(1.6, z=z, col=GREEN); [m.pie(-1.7 + i * .55, 1.07, z + .28, .17) for i in range(5)]
            m.sign("PIES", -.6, 2.55, 2.3, .62, z + .02, back=DARK, frame=GOLD); chimney(m, -w * .32, h + .5, -.5, 1.3); m.pie(w * .2, h + 1.1, 0, 1.1 if s == 2 else 1.4)
            with m.at(w / 2, 0, 0, 90): m.window(0, 1.1, 1, 1.0)
        table(m, 1.7, 1.75); table(m, -1.4, 1.9); m.planter(.3, 2.5, 1.4)
        if s == 3: m.lamp(2.6, .4); m.planter(-2.6, .2, 1.2, .5, 90)
    return m, (3, 3)

def turnstiles(s):
    m = Model(5); yard(m, 5.7, 5.8)
    def gate(x, z, h=2.2):
        m.box(x, 0, z, .5, 1.05, .9, "paint", "#3b6f8f", .06, 9); m.box(x, 1.05, z, .56, .08, .96, "paint", STEEL, .03, 9, gloss=.7)
        for a in (0, 120, 240): m.stick((x + .25, .95, z), (x + .95, .95 + .35 * math.sin(math.radians(a)), z + .35 * math.cos(math.radians(a))), .04, col=STEEL, gloss=.8)
    if s == 1:
        with m.at(-1.7, 0, -.6): m.box(0, 0, 0, 1.6, 2.2, 1.7, "plank", CREAM, .05, 1.1); m.box(0, 2.2, 0, 2.0, .14, 2.1, "tin", "#a9b4b6", .04, 1.2, rx=6); m.box(.0, 1.05, .86, 1.0, .8, .08, "paint", "#33261e", .02, 9, glow=.9); m.box(0, .95, 1.0, 1.2, .1, .4, "plank", TIMBER, .03, 9)
        gate(-.4, .1); gate(1.2, .1)
        for x in (-.75, 2.5): m.box(x, 0, -.6, .3, 3.1, .3, "plank", "#8f6540", .04, 1.2)
        m.box(.88, 2.75, -.6, 3.7, .12, .2, "plank", "#8f6540", .03, 2); m.sign("HOME END", .88, 2.85, 3.3, .75, -.62, frame=WHITE); m.rail([(-2.7, 1.2), (-.6, 1.2), (-.6, 2.6)], .95, KIT2); m.rail([(1, 1.2), (1, 2.6)], .95, KIT2); m.rail([(2.6, -.6), (2.6, 2.6)], .95, KIT2); m.flagpole(2.5, -1.6, 4.2)
    else:
        n = 2 if s == 2 else 3; h = 2.9 if s == 2 else 3.6; d = 2.6
        with m.at(0, 0, -1.0):
            house(m, 5.4, h, d); quoins(m, 5.4, h + .05, d); m.box(0, h - .1, 0, 5.75, .22, d + .35, "stone", STONE, .06, 1.5); m.box(0, h + .1, 0, 5.4, .5, d, "brick", BRICK, .05, 1.5); m.box(0, h + .58, 0, 5.6, .14, d + .2, "stone", STONE, .05, 1.5)
            for i in range(n): x = (i - (n - 1) / 2) * (5.2 / n); m.box(x, 0, d / 2 + .02, 5.2 / n - .55, 2.15, .14, "stone", STONE, .05, 9); m.box(x, 0, d / 2 + .07, 5.2 / n - .9, 1.95, .1, "paint", "#1d2126", .02, 9, glow=.35); m.box(x, 2.0, d / 2 + .12, .5, .3, .1, "paint", GOLD, .03, 9); gate(x - .35, d / 2 + .65)
            m.box(0, h + .7, d / 2 - .3, 3.6, .3, .3, "stone", STONE, .04, 9); m.sign("HOME END", 0, h + .3, 4.4, .95, d / 2 + .06, frame=GOLD)
            if s == 3: m.roof(0, h + .7, -.1, 5.2, d - .2, 1.2, "slate", "#66727f", ends=("brick", BRICK))
        for i in range(n + 1): x = -2.6 + i * 5.2 / n; m.rail([(x, 1.1), (x, 2.7)], .95, KIT2)
        m.flagpole(-2.55, -.0, 5.2 + s * .4); m.flagpole(2.55, -.0, 5.2 + s * .4, KIT2); m.lamp(2.75, 2.7)
    return m, (3, 3)

def shop(s):
    m = Model(7); yard(m, 7.7, 7.7)
    if s == 1:
        with m.at(0, 0, -.6):
            for x in (-2.4, 2.4):
                for z in (-1.3, 1.3): m.box(x, 0, z, .16, 2.7, .16, "plank", TIMBER, .03, 1.4)
            m.awning(0, 3.25, 0, 5.4, 1.9, .75); 
            with m.at(ry=180): m.awning(0, 3.25, 0, 5.4, 1.9, .75)
            m.box(0, 0, .9, 4.6, 1.0, 1.0, "plank", "#9c6b42", .04, 1.3); m.box(0, 1.0, .9, 4.8, .08, 1.15, "cloth", KIT2, .03, 1.5, vary=0)
            for i in range(9): m.box(-2 + i * .5, 1.08, .85 + .25 * (i % 2), .36, .14 + .1 * (i % 3), .4, "cloth", [KIT1, KIT2, "#fff8ea"][i % 3], .04, 9, vary=0)
            m.stick((-2.3, 2.35, 1.35), (2.3, 2.35, 1.35), .03, col=DARK)
            for i in range(6): m.shirt(-1.9 + i * .76, 1.6, 1.38, k=1.05, a=[KIT1, KIT2, "#fff8ea"][i % 3], b=[KIT2, KIT1, KIT1][i % 3])
        crate(m, 2.9, 1.7); crate(m, 3.0, .9, .5, ry=15); crate(m, -3.1, 1.6, .55); m.sign("CLUB SHOP", -2.4, .5, 1.9, .7, 3.0, frame=WHITE); m.stick((-3.2, 0, 3.0), (-3.2, .6, 3.0), .05); m.stick((-1.6, 0, 3.0), (-1.6, .6, 3.0), .05); m.flagpole(3.2, -2.6, 4.4)
    else:
        w, d, h = 6.8, 4.6, 3.3 if s == 2 else 5.8
        with m.at(0, 0, -1.1):
            house(m, w, h, d, ("brick", BRICK) if s == 2 else ("stone", WHITE)); z = d / 2; quoins(m, w, h, d, WHITE if s == 2 else STONE)
            m.box(0, .1, z + .1, w - .4, 2.5, .3, "paint", "#24493d", .05, 1.4)
            for x in (-2.05, 2.05): m.box(x, .55, z + .22, 2.1, 1.8, .12, "paint", "#f2d9a0", .02, 9, glow=1); [m.shirt(x - .6 + i * .6, .95, z + .34, k=.95, a=[KIT1, KIT2, KIT1][i], b=[KIT2, KIT1, "#fff8ea"][i]) for i in range(3)]
            m.door(0, z=z + .18, w=1.2, h=2.1, col=DARK); m.sign("CLUB SHOP", 0, 2.65, 5.2, .8, z + .14, back=DARK, frame=WHITE)
            for x in (-2.05, 2.05): m.awning(x, 2.65, z + .2, 2.2, .85, .35)
            with m.at(w / 2, 0, 0, 90): m.window(-1.0, 1.1, 1.2, 1.2); m.window(1.0, 1.1, 1.2, 1.2)
            if s == 3:
                for x in (-2.3, 0, 2.3): m.window(x, 3.6, 1.5, 1.4, z)
                with m.at(w / 2, 0, 0, 90): m.window(-1.0, 3.6, 1.2, 1.4); m.window(1.0, 3.6, 1.2, 1.4)
                m.flatroof(0, h, 0, w, d)
                m.shirt(0, h + .4, 0, k=3.2)
            else: m.roof(0, h, 0, w, d, 1.8, "tile", TILE, ends=("brick", BRICK)); chimney(m, -2.3, h + .9, -.6)
        m.planter(-2.6, 2.9, 1.5); m.planter(2.6, 2.9, 1.5); m.lamp(3.4, 3.4); m.bench(-.2, 3.1, 0)
    return m, (4, 4)

def tickets(s):
    m = Model(8); yard(m, 5.6, 5.6); n, r, h = (8, 1.5, 2.3) if s == 1 else (10, 1.9, 2.8) if s == 2 else (12, 2.1, 4.4)
    with m.at(0, 0, -.5):
        m.tube(0, 0, 0, r + .2, .25, r + .15, n, "stone", "#a39a8a"); m.tube(0, .2, 0, r, h, r, n, "plank" if s == 1 else "paint", CREAM, rows=2); m.tube(0, .2, 0, r + .04, .95, r + .04, n, "plank", "#2f6f6a", top=False)
        for a in range(0, 360, 60 if s < 3 else 45):
            if a in (0, 60, 300, 45, 315):
                with m.at(ry=a): m.box(0, 1.2, r * .97, .95, .8, .12, "paint", "#33261e", .02, 9, glow=1); m.box(0, 1.1, r + .1, 1.1, .08, .35, "plank", TIMBER, .02, 9)
            elif s > 1:
                with m.at(0, 0, 0, a), m.at(0, 0, r * .97): m.window(0, 1.2, .7, .9)
        m.tube(0, .2 + h, 0, r + .5, 1.15, .12, n, "tile" if s > 1 else "tin", "#4f9a8c"); m.tube(0, .1 + h, 0, r + .52, .14, r + .52, n, col=WHITE); m.ball(0, 1.4 + h, 0, .18, col=GOLD, gloss=.8)
        with m.at(0, h + 1.25 if s > 1 else h + 1.1, .4, 20, 0, 12): m.box(0, 0, 0, 2.3, 1.15, .14, "paint", GOLD, .04, 9); m.sign("TICKETS", 0, .22, 1.9, .7, .05, back=None, ink="#7a2f1b"); [m.box(x * 1.15, .12 + i * .3, 0, .1, .12, .18, "paint", CREAM, .02, 9) for x in (-1, 1) for i in range(4)]
    m.rail([(-2.4, 2.4), (-.4, 2.4), (-.4, 1.6)], .9, GOLD); m.rail([(.9, 2.4), (2.4, 2.4), (2.4, .4)], .9, GOLD); m.planter(-2.2, .7, 1.2, .5, 90)
    if s > 1: m.lamp(2.5, 2.5); m.bench(-2.4, -1.6, 90)
    return m, (3, 3)

def scout(s):
    m = Model(9); yard(m, 5.5, 5.5, "soil", "#b89b6c", .06); H, w = (2.4, 2.6) if s == 1 else (3.3, 2.9) if s == 2 else (4.4, 3.2)
    with m.at(0, 0, -.4):
        for x in (-1, 1):
            for z in (-1, 1): m.stick((x * w * .56, 0, z * w * .56), (x * w * .42, H, z * w * .42), .12, "plank", "#8f6540", 6)
        for a in range(4):
            with m.at(ry=a * 90): m.stick((-w * .5, .5, w * .52), (w * .44, H - .3, w * .44), .06, "plank", "#8f6540"); m.stick((w * .5, .5, w * .52), (-w * .44, H - .3, w * .44), .06, "plank", "#8f6540")
        m.box(0, H, 0, w + 1.0, .16, w + 1.0, "plank", TIMBER, .03, 1.3); m.box(0, H + .16, -.2, w - .1, 1.9, w - .5, "plank", CREAM if s > 1 else "#c69461", .05, 1.1)
        with m.at(0, H, 0): m.rail([(-w * .66, w * .66), (w * .66, w * .66), (w * .66, -w * .66)], .75, WHITE, 1); m.window(0, 1.0, 1.3, .75, w / 2 - .45)
        with m.at(w / 2 - .05, H, -.2, 90): m.window(0, 1.0, 1.0, .75)
        m.roof(0, H + 2.05, -.2, w, w - .5, 1.0, "tile" if s > 1 else "tin", TILE if s > 1 else "#8fa3a0", ends=("plank", CREAM if s > 1 else "#c69461"))
        with m.at(w * .5, H + .16, w * .5, -35): m.stick((0, 0, 0), (0, .85, 0), .04, col=DARK); m.stick((0, .85, -.3), (0, 1.1, .55), .1, col=GOLD, n=8, gloss=.8); m.stick((0, 1.05, .4), (0, 1.13, .68), .14, col=GOLD, n=8, gloss=.8)
        for i in range(int(H / .32)): t = i * .32 / H; m.stick((-.3, .15 + i * .32, w * .5 + 1.35 - t * .9), (.3, .15 + i * .32, w * .5 + 1.35 - t * .9), .04, "plank", "#c69461")
        for x in (-.32, .32): m.stick((x, 0, w * .5 + 1.4), (x, H + .5, w * .5 + .4), .05, "plank", "#c69461")
    m.sign("SCOUTS", -1.5, .7, 1.7, .55, 2.2, frame=WHITE); m.stick((-1.5, 0, 2.18), (-1.5, .7, 2.18), .07, "plank", TIMBER); m.flagpole(2.1, -2.0, H + 2.2); crate(m, 2.0, 1.4); m.ball(-2.2, .2, -.4, .5, "wild", "#4f7d34", 8, .8, .4)
    return m, (3, 3)

def goal(m, x, z, ry, w=2.2, h=1.25, d=.7, col="#ffffff", r=.06):
    with m.at(x, 0, z, ry):
        for s in (-1, 1): m.stick((s * w / 2, 0, 0), (s * w / 2, h, 0), r, col=col, n=6); m.stick((s * w / 2, h, 0), (s * w / 2, h * .9, -d * .4), r * .6, col=col); m.stick((s * w / 2, h * .9, -d * .4), (s * w / 2, 0, -d), r * .6, col=col)
        m.stick((-w / 2 - r, h, 0), (w / 2 + r, h, 0), r, col=col, n=6); g = .22; q = [(0, h, 0), (0, h * .9, -d * .4), (0, 0, -d)]
        for i in range(int(w / g) + 1): X = -w / 2 + i * g; [m.stick((X, *a[1:]), (X, *b[1:]), .012, col="#e9eef0", n=3) for a, b in zip(q[1:], q[2:])]
        for j in range(5): t = j / 5; m.stick((-w / 2, h * .9 * (1 - t), -d * (.4 + .6 * t)), (w / 2, h * .9 * (1 - t), -d * (.4 + .6 * t)), .012, col="#e9eef0", n=3)
def lines(m, w, d, y=.1, col="#fdfdf5", t=.13, box=True, circle=True):
    for s in (-1, 1): m.flat(0, y, s * (d / 2), w + t, t, "paint", col, 3, vary=0); m.flat(s * w / 2, y, 0, t, d, "paint", col, 3, vary=0)
    m.flat(0, y, 0, t, d, "paint", col, 3, vary=0); R = d * .17
    if circle:
        for i in range(24): a = (i + .5) / 24 * 6.2832; m.flat(math.cos(a) * R, y, math.sin(a) * R, t, R * .27, "paint", col, 3, ry=-math.degrees(a), vary=0)
    if box:
        for s in (-1, 1): m.flat(s * (w / 2 - w * .16), y, 0, t, d * .56, "paint", col, 3, vary=0); [m.flat(s * (w / 2 - w * .08), y, q * d * .28, w * .16, t, "paint", col, 3, vary=0) for q in (-1, 1)]
def cone(m, x, z, col="#f4732a"): m.box(x, .08, z, .34, .04, .34, "paint", col, .01, 9); m.tube(x, .1, z, .13, .4, .03, 8, col=col); m.tube(x, .24, z, .098, .1, .075, 8, col=WHITE, top=False)
def dummy(m, x, z, ry=0):
    with m.at(x, .08, z, ry): m.box(0, .35, 0, .5, .95, .1, "paint", "#f6c62f", .05, 9); m.ball(0, 1.5, 0, .19, col="#f6c62f", n=8); m.box(0, 0, 0, .6, .06, .3, "paint", DARK, .02, 9); m.stick((0, 0, 0), (0, .4, 0), .04, col=DARK)
def training(s):
    m = Model(11); yard(m, 9.8, 9.8, "paving", "#c3b79f"); 
    for i in range(6): m.flat(-3.55 + i * 1.42, .095, -.6, 1.42, 6.6, "lawn", "#6f9a3a" if i % 2 else "#5d8a31", 1.2, vary=.01)
    with m.at(0, 0, -.6): lines(m, 8.0, 6.0, .115); goal(m, -4.0, 0, 90); goal(m, 4.0, 0, -90)
    for i in range(4): cone(m, -2.6 + i * .9, 1.2 - .25 * (i % 2))
    for i in range(3): dummy(m, 1.5 + i * .62, -.4, 0)
    for x, z in ((-1.6, -1.5), (-.9, -2.1), (2.4, 1.4), (.2, 1.9), (3.4, 3.4), (3.7, 3.2), (3.5, 3.1)): m.football(x, z, .2, .1)
    m.bench(-1.8, 3.9, 180); m.box(3.55, 0, 3.6, 1.1, .5, .8, "paint", "#3b6f8f", .05, 9)
    if s > 1:
        for x, z in ((-4.7, -4.6), (4.7, -4.6), (-4.7, 4.6), (4.7, 4.6)): m.stick((x, 0, z), (x, 5.2, z), .09, col="#46535c", n=6); m.box(x, 5.1, z, .9, .5, .25, "paint", DARK, .04, 9, ry=45 if x * z > 0 else -45); m.box(x * .985, 5.16, z * .985, .7, .36, .28, "paint", "#fff3cf", .03, 9, ry=45 if x * z > 0 else -45, glow=1); m.lamps.append([x, 5.1, z, 6])
        for a, b in (((-4.7, -4.6), (4.7, -4.6)), ((-4.7, -4.6), (-4.7, 3.2))): m.rail([a, b], 2.3, "#3f6f57", 1.6, 5, .025)
        with m.at(-2.9, 0, 3.75): m.box(0, 0, 0, 2.6, .12, 1.2, "plank", TIMBER, .03, 1.5); m.box(0, .1, -.5, 2.6, 1.9, .1, "paint", KIT1, .03, 1.5, vary=0); m.box(0, 1.95, 0, 2.8, .1, 1.3, "tin", STEEL, .03, 1.5)
    if s > 2:
        with m.at(0, 0, -4.2): m.box(0, 0, 0, 8.6, 3.0, 1.0, "brick", BRICK, .05, 1.4); m.box(0, 1.5, .45, 8.0, 1.1, .2, "paint", "#22384a", .02, 1.5, glow=.8, gloss=1); m.flatroof(0, 3.0, 0, 8.6, 1.0)
    return m, (5, 5)

def changing(s):
    m = Model(12); yard(m, 7.6, 7.6); w, d, h = (5.4, 3.4, 2.4) if s == 1 else (6.4, 4.0, 2.8) if s == 2 else (6.8, 4.4, 5.2); wall = ("plank", CREAM) if s == 1 else ("brick", BRICK)
    with m.at(0, 0, -1.4):
        house(m, w, h, d, wall); z = d / 2; m.box(0, .02, 0, w + .05, .9, d + .05, "plank" if s == 1 else "stone", "#4b7f9b" if s == 1 else STONE, .04, 1.4)
        if s < 3: m.roof(0, h, 0, w, d, 1.35, "felt" if s == 1 else "tile", "#5d6a5c" if s == 1 else "#66788a", ends=wall)
        else: m.flatroof(0, h, 0, w, d); [m.window(x, 3.4, 1.4, 1.1, z) for x in (-2.2, 0, 2.2)]
        m.door(0, z=z, w=1.1, col=KIT1); [m.window(x, 1.2, 1.1, .9, z) for x in (-1.8, 1.8)]; m.sign("THE LADS", 0, 2.25, 2.4, .55, z + .05, back=DARK, frame=GOLD)
        with m.at(w / 2, 0, 0, 90): m.window(-.8, 1.3, .8, .7); m.window(.8, 1.3, .8, .7)
        m.box(0, .06, z + .8, w - .4, .1, 1.5, "plank", TIMBER, .03, 1.4)
        for x in (-w / 2 + .4, -.9, .9, w / 2 - .4): m.box(x, 0, z + 1.4, .13, 2.3, .13, "plank", WHITE, .03, 1.2)
        m.box(0, 2.28, z + .85, w + .1, .1, 1.7, "tin", "#a9b4b6", .03, 1.2, rx=8)
    for x in (-3.0, 3.0): m.box(x, 0, 2.6, .12, 2.2, .12, "plank", WHITE, .02, 1.2); m.box(x, 2.05, 2.6, .1, .1, .8, "plank", WHITE, .02, 9)
    for q in (0, .3): m.stick((-3, 2.1, 2.45 + q), (3, 2.1, 2.45 + q), .015, col=WHITE, n=3)
    for i in range(7): m.shirt(-2.5 + i * .83, 1.42, 2.45 + .3 * (i % 2), k=1.0, a=KIT1 if i != 3 else "#f3c332", b=KIT2)
    m.box(-1.9, 0, 3.3, .9, .5, .6, "plank", "#c69461", .04, 9); m.box(1.2, 0, 3.2, .8, .4, .5, "cloth", KIT2, .1, 9, vary=0)
    return m, (4, 4)

def hut(s):
    m = Model(13); yard(m, 3.7, 3.7, "soil", "#b89b6c", .05)
    with m.at(-.15, 0, -.55): m.box(0, .2, 0, 3.0, 2.0, 1.9, "tin", "#f0b429", .05, 1.2); m.box(0, 2.18, 0, 3.12, .12, 2.02, "tin", WHITE, .04, 1.4); [m.box(x, 0, 0, .3, .24, 1.8, "plank", "#8f6540", .02, 9) for x in (-1.1, 1.1)]; m.door(-.8, .2, .8, 1.65, .95, "#2f5f8a", glass=False); m.window(.65, 1.0, .9, .6, .95); m.box(0, 1.85, .97, 3.0, .24, .06, "paint", DARK, .02, 2); m.tube(.9, 2.28, -.4, .11, .6, .11, 8, col=DARK)
    for i in range(4): m.box(.6, .05 + i * .1, 1.35, 1.7, .08, .24, "plank", "#d9a566", .01, 9, ry=4 * i - 5); m.box(.6, .05 + i * .1, 1.05, 1.7, .08, .24, "plank", "#d9a566", .01, 9, ry=-3 * i)
    cone(m, -1.5, 1.4); cone(m, -1.1, 1.6); 
    with m.at(-.7, 0, 1.0, 25): m.box(0, .32, 0, .5, .3, .75, "paint", "#3e7a52", .08, 9); m.ball(0, .16, .52, .17, col="#23282e", n=8); [m.stick((x, .5, -.3), (x, .55, -.85), .03, "plank", TIMBER) for x in (-.18, .18)]; m.ball(0, .55, 0, .28, "soil", "#a08050", 8, .5, .3)
    if s > 1: m.stick((1.6, 0, -1.5), (1.6, 3.4, -1.5), .06, col=DARK); m.box(1.45, 3.3, -1.4, .5, .3, .2, "paint", "#fff3cf", .03, 9, glow=1)
    return m, (2, 2)

def cannon(s):
    m = Model(14); m.tube(0, 0, 0, 1.75, .5, 1.65, 12, "stone", "#b9ae9a"); m.tube(0, .5, 0, 1.45, .12, 1.4, 12, "plank", TIMBER)
    for i in range(14): a = i / 14 * 6.2832; (abs(a - 1.0) > .5) and m.box(math.cos(a) * 1.5, .5, math.sin(a) * 1.5, .5, .32, .72, "cloth", "#cdb98d", .12, 9, ry=-math.degrees(a))
    with m.at(0, .62, 0, 35):
        for q in (-1, 1): m.box(q * .42, 0, 0, .14, .8, .8, "plank", "#8f6540", .04, 9)
        def barrel(x, k=1.):
            with m.at(x, .85, 0, 0, -28): m.stick((0, 0, -.7 * k), (0, 0, 1.15 * k), .34 * k, col=KIT1, n=14, gloss=.5); [m.stick((0, 0, z * k), (0, 0, (z + .12) * k), .39 * k, col=KIT2 if s < 3 else GOLD, n=14, gloss=.6) for z in (-.65, .1, .98)]; m.stick((0, 0, 1.12 * k), (0, 0, 1.17 * k), .27 * k, col="#15181d", n=14); m.ball(0, 0, -.72 * k, .34 * k, col=KIT1, n=12, vary=0)
        barrel(0) if s < 3 else (barrel(-.5, .85), barrel(.5, .85))
    for x, z in ((1.0, .9), (1.25, .55), (.75, 1.2)): m.football(x, z, .2, .62)
    m.football(1.02, .88, .2, .96); return m, (2, 2)

def sprinkler(s):
    m = Model(50); m.tube(0, 0, 0, 1.6, .1, 1.55, 14, "lawn", "#5d8a31"); m.tube(0, .08, 0, 1.0, .1, .95, 14, "soil", "#7a5c3e"); m.tube(0, .1, 0, .42, .5 + .15 * s, .34, 10, "stone", STONE); h = .6 + .15 * s
    m.tube(0, h, 0, .16, .5, .13, 10, col=GOLD, gloss=.8); m.ball(0, h + .55, 0, .2, col=GOLD, n=10, gloss=.8)
    for k in range(1 + s): 
        a = k / (1 + s) * 6.2832 + .6; m.stick((0, h + .5, 0), (math.cos(a) * .85, h + .75, math.sin(a) * .85), .055, col=GOLD, n=6, gloss=.8); m.stick((math.cos(a) * .85, h + .75, math.sin(a) * .85), (math.cos(a) * 1.02, h + 1.0, math.sin(a) * 1.02), .08, col=DARK, n=6)
    for i in range(9): a = i / 9 * 5 + .9; m.stick((math.cos(a) * 1.25, .16 + (i % 2) * .02, math.sin(a) * 1.25), (math.cos(a + .56) * 1.25, .16 + (i % 2) * .02, math.sin(a + .56) * 1.25), .06, col="#2f8f5a", n=5)
    m.ball(1.05, .12, 1.1, .26, "wild", "#4f7d34", 6, .8, .3); return m, (2, 2)
def drum(s):
    m = Model(51); m.box(0, 0, 0, 3.5, .5, 3.5, "plank", TIMBER, .05, 1.3); m.box(0, .02, 1.72, 3.3, .45, .1, "cloth", KIT1, .02, 2, vary=0); R = (.75, .9, 1.05)[s - 1]
    with m.at(-.25, .5 + R, -.1, 25, 90): m.tube(0, -.45, 0, R, .9, R, 18, "paint", KIT2, top=False, vary=0); m.tube(0, .45, 0, R * .97, .02, R * .97, 18, col=WHITE); m.tube(0, .36, 0, R + .05, .14, R + .05, 18, col=GOLD, top=False, gloss=.6); m.tube(0, -.46, 0, R + .05, .14, R + .05, 18, col=GOLD, top=False, gloss=.6); m.tube(0, .47, 0, R * .5, .01, R * .5, 14, col=KIT1, vary=0)
    for x, z in ((1.15, .95), (1.2, -.9))[:s]: m.tube(x, .5, z, .42, .55, .42, 12, col="#2f6f8a", top=False); m.tube(x, 1.0, z, .44, .08, .44, 12, col=WHITE)
    m.flagpole(-1.5, -1.5, 3.2 + s * .5, KIT1, .5, 1.6); m.flagpole(1.5, -1.5, 3.2 + s * .5, KIT2, .5, 1.6); return m, (2, 2)
def keeper(s):
    m = Model(52); m.flat(0, .06, 0, 5.6, 3.6, "lawn", "#6f9a3a", 1.2); m.flat(0, .075, .6, 5.0, .13, "paint", WHITE, 3)
    with m.at(0, 0, .6): goal(m, 0, 0, 0, 4.4, 2.0 + .2 * s, 1.5, r=.09)
    m.poly([(math.cos(i / 12 * 6.2832) * 1.7, .9 + math.sin(i / 12 * 6.2832) * .7) for i in range(12)], .06, .02, "soil", "#a3875a")
    with m.at(0, .08, 1.0, k=1.25):
        c = "#f2c230"; [m.stick((q * .16, .85, 0), (q * .3, .45, .12), .1, col=DARK, n=6) or m.stick((q * .3, .45, .12), (q * .3, .08, 0), .075, col=c, n=6) for q in (-1, 1)]; m.stick((0, .8, 0), (0, 1.3, .08), .22, "cloth", c, 8); m.ball(0, 1.55, .12, .17, col="#c68a5c", n=8, sy=1.15); m.ball(0, 1.62, .08, .18, col="#2a1c14", n=8, half=True)
        for q in (-1, 1): m.stick((q * .2, 1.25, .08), (q * .62, 1.2, .25), .085, "cloth", c, 6); m.ball(q * .72, 1.22, .3, .14, col=WHITE, n=7)
    if s > 1: [m.box(q * 2.55, 0, -.2, .3, 1.0 + s * .3, 1.9, "brick", BRICK, .05, 1.2) for q in (-1, 1)]
    return m, (3, 2)
def stopper(s):
    m = Model(53); m.tube(0, 0, 0, 1.6, .35, 1.5, 12, "stone", STONE); m.tube(0, .33, 0, 1.35, .05, 1.35, 12, "lawn", "#6f9a3a")
    with m.at(0, .38, 0, 20, k=1.45): m.box(0, 0, 0, .9, .08, .7, "paint", DARK, .03, 9); m.box(0, .06, 0, .62, .8, .16, "paint", KIT2, .06, 9, vary=0); m.box(0, .78, 0, .86, .62, .2, "paint", KIT1, .08, 9, vary=0); m.ball(0, 1.56, 0, .2, col="#c68a5c", n=9, sy=1.1); m.ball(0, 1.64, -.03, .21, col="#2a1c14", n=9, half=True); [m.stick((q * .42, 1.3, 0), (q * .3, .98, .22), .09, "cloth", KIT1, 6) for q in (-1, 1)]
    for i in range(3 + s * 2): a = i / (3 + s * 2) * 6.2832; m.stick((math.cos(a) * 1.42, .3, math.sin(a) * 1.42), (math.cos(a) * 1.42, .95, math.sin(a) * 1.42), .07, "plank", TIMBER)
    if s > 1: m.box(0, .5, 1.38, 1.3, .5, .12, "paint", GOLD, .04, 9, gloss=.5)
    return m, (2, 2)
def tactics(s):
    m = Model(54); yard(m, 5.6, 5.6); w, d, h = (4.2, 3.0, 2.4) if s == 1 else (4.6, 3.3, 2.8) if s == 2 else (4.8, 3.4, 4.6)
    with m.at(0, 0, -.9):
        house(m, w, h, d, ("plank", "#7f9aa3") if s == 1 else ("brick", "#a8573e")); z = d / 2; m.door(-1.3, z=z, col=GOLD); m.box(.6, .85, z, 2.2, 1.35, .14, "paint", "#1f5a3c", .03, 9); m.box(.6, .78, z + .06, 2.4, .08, .3, "plank", TIMBER, .02, 9)
        for x, y in ((0, 1.2), (.4, 1.7), (.9, 1.35), (1.3, 1.8)): m.ball(x, y, z + .16, .09, col=GOLD, n=6)
        for a, b in (((0, 1.2), (.4, 1.7)), ((.4, 1.7), (.9, 1.35)), ((.9, 1.35), (1.3, 1.8))): m.stick((*a, z + .15), (*b, z + .15), .025, col=WHITE, n=4)
        if s == 3: [m.window(x, 3.0, 1.2, 1.0, z) for x in (-1.4, 0, 1.4)]
        m.roof(0, h, 0, w, d, 1.1, "slate", "#4d6f86", ends=("plank", "#7f9aa3") if s == 1 else ("brick", "#a8573e")); m.sign("TACTICS", .4, h - .15, 2.2, .5, z + .1, back=DARK, frame=GOLD)
        m.stick((-1.6, h + .6, 0), (-1.6, h + 2.0, 0), .04, col=DARK); m.stick((-2.1, h + 1.8, 0), (-1.1, h + 1.8, 0), .03, col=DARK)
    m.bench(1.6, 2.0, 180); m.planter(-1.8, 2.1, 1.2); return m, (3, 3)
def gate(s):
    m = Model(55); yard(m, 7.7, 5.7); h = (2.8, 3.6, 4.4)[s - 1]
    for q in (-1, 1): m.box(q * 2.2, 0, 0, .9, h, .9, "brick" if s < 3 else "stone", BRICK if s < 3 else WHITE, .05, 1.2); m.box(q * 2.2, h, 0, 1.15, .25, 1.15, "stone", STONE, .05, 9); m.ball(q * 2.2, h + .5, 0, .3, col=GOLD if s > 1 else STONE, n=10, gloss=.6); m.box(q * 3.2, 0, 0, 1.2, 1.4, .4, "brick", BRICK, .04, 1.2); m.box(q * 3.2, 1.38, 0, 1.3, .12, .5, "stone", STONE, .03, 9)
    for q in (-1, 1):
        with m.at(q * 1.75, 0, 0, -q * 55): [m.stick((-q * i * .24, .15, 0), (-q * i * .24, 1.9 + .1 * i, 0), .032, col=DARK, n=4) for i in range(7)]; [m.stick((0, y, 0), (-q * 1.45, y, 0), .035, col=DARK, n=4) for y in (.3, 1.6)]
    m.box(0, h - .75, 0, 3.6, .14, .3, "paint", DARK, .03, 2); m.sign("UP THE CLUB", 0, h - .65, 3.4, .85, .05, back=KIT1, frame=GOLD); m.lamp(-3.3, 2.2); m.lamp(3.3, 2.2)
    if s > 1: m.flagpole(-2.2, -.9, h + 1.8); m.flagpole(2.2, -.9, h + 1.8, KIT2)
    return m, (4, 3)
def mural(s):
    m = Model(56); m.box(0, 0, 0, 5.6, 2.6, .5, "brick", BRICK, .05, 1.2); m.box(0, 2.58, 0, 5.8, .16, .7, "stone", STONE, .04, 2)
    with m.at(0, 0, .26): m.box(0, .2, 0, 5.2, 2.2, .04, "paint", KIT2, .01, 9, vary=0); [m.box(-2.2 + i * 1.1, .2, .02, .5, 2.2, .04, "paint", KIT1, .01, 9, vary=0) for i in range(5)]; m.box(0, .7, .05, 4.0, 1.0, .04, "paint", DARK, .01, 9); m.sign("UP THE CLUB", 0, .75, 3.9, .9, .02, back=None)
    m.planter(-1.6, .7, 1.8, .4); m.planter(1.6, .7, 1.8, .4); return m, (3, 1)

def academy(s):
    m = Model(15); yard(m, 9.6, 9.6); w, d, h = (6.6, 3.0, 2.5) if s == 1 else (8.4, 4.0, 4.6) if s == 2 else (8.6, 4.4, 6.4)
    with m.at(0, 0, -2.4):
        if s == 1: m.box(0, .3, 0, w, h, d, "tin", CREAM, .06, 1.2); m.box(0, h + .3, 0, w + .2, .16, d + .2, "felt", "#66707a", .04, 1.5); [m.box(x, 0, 0, .4, .32, d - .2, "stone", "#9a9182", .03, 9) for x in (-2.8, 0, 2.8)]; [m.window(x, 1.35, 1.1, .95, d / 2) for x in (-2.3, 2.3, 1.0)]; m.door(-.6, .3, z=d / 2, col=KIT1); m.box(-.6, 0, d / 2 + .6, 1.5, .28, 1.0, "plank", TIMBER, .03, 9); m.sign("ACADEMY", 1.4, 2.35, 2.8, .5, d / 2 + .02)
        else:
            house(m, w, h, d); quoins(m, w, h, d); z = d / 2; [m.window(x, y, 1.1, 1.3, z) for y in ((1.0, 3.0) if s == 2 else (.9, 2.8, 4.6)) for x in (-3.2, -1.7, 1.7, 3.2)]; m.box(0, 0, z + .1, 2.1, h + .5, .6, "brick", BRICK, .05, 1.2); m.door(0, z=z + .4, w=1.3, h=2.2, col=KIT1); m.sign("ACADEMY", 0, 2.65, 2.0, .5, z + .42, frame=GOLD)
            with m.at(0, h - .5, z + .45, 0, 90): m.tube(0, 0, 0, .62, .1, .62, 18, col=WHITE); m.stick((0, .12, 0), (0, .12, -.42), .035, col=DARK); m.stick((0, .12, 0), (.28, .12, 0), .035, col=DARK)
            with m.at(w / 2, 0, 0, 90): [m.window(x, y, 1.1, 1.3) for y in (1.0, 3.0) for x in (-1, 1)]
            m.roof(0, h, 0, w, d, 1.7, "slate", "#5f6d7b", ends=("brick", BRICK)); 
            with m.at(0, h + .5, z + .3, 90): m.roof(0, 0, 0, 1.0, 2.3, .9, "slate", "#5f6d7b", .2, ends=("brick", BRICK))
    for i in range(4): m.flat(-3.0 + i * 1.5, .095, 2.4, 1.5, 3.6, "lawn", "#6f9a3a" if i % 2 else "#5d8a31", 1.2, vary=.01)
    with m.at(-.75, 0, 2.4): lines(m, 5.6, 3.2, .115, box=False); goal(m, -2.8, 0, 90, 1.5, .9, .5); goal(m, 2.8, 0, -90, 1.5, .9, .5)
    m.football(.3, 2.0, .18, .1); m.bench(3.8, 1.6, -90); m.planter(3.8, 3.6, 1.4, .5, 90); m.flagpole(4.1, -.2, 4.8); return m, (5, 5)

def physio(s):
    m = Model(16); yard(m, 5.6, 5.6)
    if s == 1:
        with m.at(0, 0, -.6): m.box(0, .02, 0, 4.0, 1.6, 3.0, "cloth", WHITE, .05, 1.1, vary=0); m.roof(0, 1.6, 0, 4.0, 3.0, 1.25, "cloth", WHITE, .3, .06, ends=("cloth", WHITE), ridge=WHITE); m.box(0, 0, 1.5, 1.4, 1.9, .06, "cloth", "#3b3128", .02, 9, glow=.6); [m.box(x, .8, 1.52, .9, .28, .05, "paint", "#d6402f", .02, 9) for x in (-1.35, 1.35)]; [m.box(x, .49, 1.53, .28, .9, .05, "paint", "#d6402f", .02, 9) for x in (-1.35, 1.35)]
    else:
        w, d, h = 4.8, 3.2, 2.8 if s == 2 else 4.8
        with m.at(0, 0, -.9):
            house(m, w, h, d, ("stone", WHITE)); z = d / 2; m.door(0, z=z, w=1.3, col="#3b8f86"); [m.window(x, 1.1, 1.0, 1.1, z) for x in (-1.6, 1.6)]; m.box(0, 2.25, z + .5, 2.2, .12, 1.1, "paint", "#3b8f86", .04, 9); m.flatroof(0, h, 0, w, d, lip="#3b8f86"); 
            with m.at(0, h + .5, z - .1): m.box(0, 0, 0, 1.4, 1.4, .2, "paint", WHITE, .06, 9); m.box(0, .52, .1, 1.0, .34, .1, "paint", "#d6402f", .03, 9, glow=.6); m.box(0, .19, .1, .34, 1.0, .1, "paint", "#d6402f", .03, 9, glow=.6)
            if s == 3: [m.window(x, 3.1, 1.0, 1.1, z) for x in (-1.6, 0, 1.6)]
            with m.at(w / 2, 0, 0, 90): m.window(0, 1.1, 1.2, 1.1)
    m.tube(1.9, 0, 1.6, .75, .62, .75, 16, "plank", "#a8744a", top=False); m.tube(1.9, .5, 1.6, .7, .04, .7, 16, col="#8fd3e6", gloss=1); m.tube(1.9, .28, 1.6, .78, .08, .78, 16, col=STEEL, top=False); [m.box(1.9 + x, .52, 1.6 + z, .22, .16, .22, "paint", "#e8fbff", .04, 9, ry=30 * x, gloss=.8) for x, z in ((.2, .1), (-.3, .2), (0, -.35))]; m.bench(-1.5, 2.0, 180); m.planter(-2.3, .8, 1.2, .5, 90)
    return m, (3, 3)

def floodlight(s):
    m = Model(17); H = (5.4, 7.2, 8.8)[s - 1]; m.box(0, 0, 0, 1.7, .5, 1.7, "stone", "#aca28f", .08, 1)
    for x in (-1, 1):
        for z in (-1, 1): m.stick((x * .55, .4, z * .55), (x * .26, H, z * .26), .07, col="#56666f", n=5)
    n = int(H / .9)
    for i in range(n):
        a, b = .4 + (H - .4) * i / n, .4 + (H - .4) * (i + 1) / n; q = lambda y: .55 - .29 * (y - .4) / (H - .4)
        for r in range(4):
            with m.at(ry=r * 90): m.stick((-q(a), a, q(a)), (q(b), b, q(b)), .035, col="#56666f", n=4); m.stick((-q(a), a, q(a)), (q(a), a, q(a)), .035, col="#56666f", n=4)
    with m.at(0, H, 0, 45):
        for j in range(s + 1): m.box(0, j * .55, .15, 2.4, .1, .16, "paint", DARK, .02, 9); [(m.box(-.95 + i * .63, j * .55 - .2, .3, .5, .46, .26, "paint", DARK, .05, 9), m.box(-.95 + i * .63, j * .55 - .15, .4, .4, .36, .12, "paint", "#fff3cf", .04, 9, glow=1)) for i in range(4)]
    m.lamps.append([0, H, 0, 8]); m.box(.95, 0, .6, .5, 1.0, .4, "paint", "#4c7a62", .04, 9); return m, (2, 2)

def vault(s):
    m = Model(18); yard(m, 5.7, 5.7); w, d, h = 4.4, 3.4, (2.4, 3.0, 3.6)[s - 1]
    with m.at(0, 0, -.7):
        m.box(0, 0, 0, w + .7, .45, d + .7, "stone", STONE, .06, 1.3); m.box(0, .4, 0, w, h, d, "stone", CREAM, .05, 1.2); z = d / 2
        for i in range(2 if s == 1 else 4): x = (i - (1 if s == 1 else 3) / 2) * (3.2 if s == 1 else 1.25); m.tube(x, .4, z + .3, .2, h, .16, 12, "stone", WHITE); m.box(x, .4 + h - .1, z + .3, .5, .16, .5, "stone", WHITE, .03, 9)
        m.box(0, .4, z, 1.3, 1.9, .16, "paint", GOLD, .05, 9, gloss=.8); m.box(0, h + .45, .15, w + .5, .3, d + .9, "stone", STONE, .06, 1.3); m.roof(0, h + .75, .15, w + .2, d + .6, .9, "slate" if s < 3 else "tile", "#66727f" if s < 3 else GOLD, .15, ends=("stone", CREAM)); m.sign("TROPHIES", 0, h + .1, 2.6, .5, z + .52, back=None, ink="#8a5a16")
        y = h + 1.5; m.tube(0, y, .15, .45, .2, .38, 12, "stone", STONE); m.tube(0, y + .2, .15, .1, .3, .08, 10, col=GOLD, gloss=1); m.tube(0, y + .5, .15, .16, .7, .55, 14, col=GOLD, gloss=1); [m.stick((q * .45, y + 1.05, .15), (q * .78, y + .95, .15), .05, col=GOLD, gloss=1) for q in (-1, 1)]; [m.stick((q * .78, y + .95, .15), (q * .35, y + .65, .15), .05, col=GOLD, gloss=1) for q in (-1, 1)]
    m.planter(-1.9, 2.2, 1.2); m.planter(1.9, 2.2, 1.2); m.lamp(2.6, .9) if s > 1 else None; return m, (3, 3)

def statue(s):
    m = Model(19); m.box(0, 0, 0, 3.4, .16, 3.4, "paving", "#cbbfa8", .05, 1.4); m.box(0, .15, 0, 1.9, .3, 1.9, "stone", STONE, .06, 1); m.box(0, .4, 0, 1.35, 1.3, 1.35, "stone", WHITE, .06, 1); m.box(0, 1.65, 0, 1.6, .16, 1.6, "stone", STONE, .05, 9); c, g = ("#5d7f6d", .5) if s < 3 else (GOLD, 1)
    with m.at(0, 1.8, 0, 35, k=1.25):
        m.stick((.1, .55, 0), (.12, 1.05, 0), .1, col=c, n=8, gloss=g); m.stick((.1, 0, -.04), (.1, .55, 0), .08, col=c, n=8, gloss=g); m.stick((-.1, 1.0, 0), (-.2, .62, .3), .1, col=c, n=8, gloss=g); m.stick((-.2, .62, .3), (-.2, .3, .62), .075, col=c, n=8, gloss=g); m.ball(0, 1.3, 0, .24, col=c, n=10, sy=1.4, gloss=g); m.ball(0, 1.82, .02, .16, col=c, n=10, sy=1.2, gloss=g); m.stick((.2, 1.5, 0), (.62, 1.72, .1), .07, col=c, n=8, gloss=g); m.stick((-.2, 1.5, 0), (-.58, 1.25, -.15), .07, col=c, n=8, gloss=g); m.ball(-.2, .2, .85, .17, col=c, n=8, gloss=g)
    m.box(0, .8, .68, .9, .5, .06, "paint", GOLD, .02, 9, gloss=.8); return m, (2, 2)

def wall(s, arm=None):
    """One square. arm=None: the post; arm 'x' or 'z': the piece that joins it to the next square."""
    m = Model(20); h = (1.0, 1.35, 1.7)[s - 1]; mat, col = (("plank", TIMBER), ("brick", BRICK), ("stone", STONE))[s - 1]
    if arm is None: m.box(0, 0, 0, .72, h + .25, .72, mat, col, .06, 1); m.box(0, h + .22, 0, .86, .14, .86, "stone" if s > 1 else "plank", WHITE, .04, 9)
    else: m.box(*((1, 0, 0, 1.5, h, .42) if arm == "x" else (0, 0, 1, .42, h, 1.5)), mat, col, .04, 1); m.box(*((1, h - .02, 0, 1.4, .12, .54) if arm == "x" else (0, h - .02, 1, .54, .12, 1.4)), "stone" if s > 1 else "plank", KIT1 if s == 1 else WHITE, .04, 9)
    return m, (1, 1)
def flag(s): m = Model(21); m.tube(0, 0, 0, .3, .25, .2, 8, "stone", STONE); m.flagpole(0, 0, 4.4, KIT1, 0, 1.7); return m, (1, 1)

# ── things to clear away
def skip(s):
    m = Model(30); m.poly([(-1.5, -.85), (1.5, -.85), (1.5, .85), (-1.5, .85)], .1, .1, "paint", "#d9a21f")
    for z in (-.85, .85): m.box(0, .15, z, 3.2, 1.0, .1, "paint", "#e0a820", .03, 1.2); [m.box(x, .15, z * 1.06, .1, 1.0, .1, "paint", "#b98516", .02, 9) for x in (-1, 0, 1)]
    for x in (-1.6, 1.6): m.box(x, .15, 0, .1, .8, 1.7, "paint", "#e0a820", .03, 1.2, rz=-18 if x > 0 else 18)
    m.ball(0, .75, 0, 1.0, "soil", "#8a7252", 10, .5, .4); m.box(.5, .9, .1, 1.4, .1, .3, "plank", "#c69461", .02, 9, ry=30, rz=24); m.box(-.6, .9, -.2, .7, .6, .5, "brick", BRICK, .05, 9, ry=20, rx=20); m.box(-.2, 1.1, .3, 1.2, .08, .25, "plank", "#8f6540", .02, 9, ry=-40, rz=-15); return m, (2, 2)
def scrap(s):
    m = Model(31); m.flat(0, .03, 0, 3.2, 3.0, "soil", "#9c8462", .8)
    for i in range(3): m.tube(-.8 + .1 * i, i * .26, -.6, .52, .24, .52, 14, col="#2a2e33"); 
    m.tube(.7, 0, -.7, .4, 1.1, .4, 12, "tin", "#b0603a"); m.tube(1.1, 0, .2, .4, 1.0, .4, 12, "tin", "#4d7d8c"); m.box(-.5, .1, .7, 1.7, .08, 1.0, "tin", "#a7aeb0", .02, .9, rz=14, ry=20); m.box(.5, 0, 1.0, .8, .7, .7, "paint", "#e8e4da", .08, 9, ry=-20); m.stick((-1.3, 0, .2), (.2, 1.0, .3), .05, col="#9a5a3a"); m.stick((-1.2, 0, 1.2), (.6, .5, -.1), .05, col="#9a5a3a"); return m, (2, 2)
def allotment(s):
    m = Model(32); m.flat(0, .03, 0, 7.2, 5.2, "wild", "#8b9150", 1.3)
    for i in range(4):
        x = -2.7 + i * 1.35; m.box(x, 0, .7, 1.0, .22, 3.0, "soil", "#8a6a48", .08, 1)
        for j in range(6): (m.ball(x, .3, -.5 + j * .48, .2, "wild", "#6c9a3c" if i % 2 else "#4f8a4a", 7, .8, .4) if i != 2 else (m.stick((x, .2, -.5 + j * .48), (x, 1.4, -.5 + j * .48), .025, "plank", TIMBER), m.ball(x, .8, -.5 + j * .48, .2, "wild", "#5d8f3a", 6, 2, .4), m.ball(x + .16, .7, -.42 + j * .48, .06, col="#d9432f", n=5)))
    with m.at(2.4, 0, -1.7): m.box(0, 0, 0, 1.9, 1.7, 1.3, "plank", "#6f9088", .04, 1); m.roof(0, 1.7, 0, 1.9, 1.3, .5, "felt", "#59606a", .15, .08, ends=("plank", "#6f9088")); m.box(0, 0, .66, .7, 1.4, .06, "plank", "#4a6a62", .02, 9)
    m.tube(.9, 0, -1.9, .35, .8, .35, 10, col="#2f6b8a"); m.rail([(-3.5, 2.5), (3.5, 2.5)], .8, "#c2b49a", 1.0, 2, .04, "plank"); m.rail([(-3.5, -2.5), (3.5, -2.5)], .8, "#c2b49a", 1.0, 2, .04, "plank"); m.stick((-1, 0, -1.9), (-1, 1.7, -1.9), .05, "plank", TIMBER); m.stick((-1.6, 1.2, -1.9), (-.4, 1.2, -1.9), .05, "plank", TIMBER); m.box(-1, .7, -1.9, .6, .7, .24, "cloth", "#c0563c", .08, 9); m.ball(-1, 1.75, -1.9, .2, "cloth", "#e2c48c", 8); m.tube(-1, 1.85, -1.9, .36, .05, .34, 10, "plank", "#b58a4a"); return m, (4, 3)
def rocks(s):
    m = Model(33); [m.ball(x, r * .35, z, r, "stone", "#a7a294", 9, .75, .35) for x, z, r in ((-.4, -.3, .95), (.7, .3, .65), (-.5, .9, .5), (1.0, -.7, .4))]; return m, (2, 2)

# ── round the edge
def terrace(s):
    """A row of the town's houses, for beyond the fence."""
    m = Model(40)
    for i in range(4):
        with m.at(-8.4 + i * 5.6, 0, 0):
            c = [BRICK, "#a8573e", "#c27350", "#b0644a"][i]; house(m, 5.6, 4.6, 5, ("brick", c)); [m.window(x, y, 1.1, .88, 2.5, sill=False) for x in (-1.6, 1.3) for y in (1.1, 3.1)]; m.door(-.1, z=2.5, w=.9, h=2.0, col=["#2f6b52", "#8c2f35", "#2f5f8a", "#d6a32c"][i]); m.roof(0, 4.6, 0, 5.6, 5, 2.1, "slate", "#6d7682", .25 if i in (0, 3) else 0, ends=("brick", c) if i in (0, 3) else None); chimney(m, 2.5, 6.0, 0, 1.4, c); m.box(0, 0, 4.2, 5.6, .7, .2, "brick", c, .04, 2)
    return m, (12, 5)
def fence(s):
    """One square of the edge of your land, running along x."""
    m = Model(41)
    if s == 1:
        m.stick((-1, 0, 0), (-1, 1.05, 0), .09, "plank", "#9a7048", 5); [m.stick((-1, y, 0), (1, y + .03, 0), .055, "plank", "#b98a5c", 4) for y in (.42, .85)]
    else: m.box(0, 0, 0, 2.02, .75, .3, "brick", BRICK, .02, 9, skip="-x+x"); m.box(0, .74, 0, 2.02, .1, .4, "stone", STONE, .02, 9, skip="-x+x-y"); m.box(-1, 0, 0, .42, 1.35, .42, "brick", BRICK, .02, 9); m.box(-1, 1.34, 0, .54, .12, .54, "stone", STONE, .03, 9); [m.stick((-.7 + i * .35, .8, 0), (-.7 + i * .47, 1.4, 0), .026, col=DARK, n=3) for i in range(4)]; m.stick((-1, 1.36, 0), (1, 1.36, 0), .03, col=DARK, n=3)
    return m, (1, 1)
def lamp(s): m = Model(60); m.lamp(0, 0, 3.0); return m, (1, 1)
def bunting(s):
    """One square of little flags on a string, along x, hung between the lamps."""
    m = Model(61); y = lambda t: 2.75 - .28 * (1 - (2 * t - 1) ** 2)
    for i in range(4): m.stick((-1 + i * .5, y(i / 4), 0), (-.5 + i * .5, y((i + 1) / 4), 0), .025, col=WHITE, n=3)
    for i in range(4):
        x, h = -.75 + i * .5, y((i + .5) / 4) - .02; pts = [(x - .2, h, 0), (x + .2, h, 0), (x, h - .52, .05)]
        for d in (1, -1): m.add(pts, [(0, 0, d)] * 3, [(0, 0), (.3, 0), (.15, .4)], [(0, 2, 1) if d > 0 else (0, 1, 2)], "cloth", [KIT1, "#fff6dc", GOLD, KIT2][i], vary=0)
    return m, (1, 1)
ALL = dict(lamp=lamp, bunting=bunting, sprinkler=sprinkler, drum=drum, keeper=keeper, stopper=stopper, tactics=tactics, gate=gate, mural=mural, fence=fence, pies=pies, turnstiles=turnstiles, shop=shop, tickets=tickets, scout=scout, training=training, changing=changing, hut=hut, cannon=cannon, academy=academy, physio=physio, floodlight=floodlight, vault=vault, statue=statue, wall=wall, flag=flag, skip=skip, scrap=scrap, allotment=allotment, rocks=rocks, terrace=terrace)
STAGES = dict(lamp=1, bunting=1, mural=1, fence=2, wall=3, skip=1, scrap=1, allotment=1, rocks=1, terrace=1, flag=1, hut=2)
