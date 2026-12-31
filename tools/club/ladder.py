"""Every building at every level, on one ladder, so the order reads from far away:
1 canvas and timber · 2 tin · 3 painted boards, yellow roof · 4 brick, orange tiles · 5 tall brick, slate · 6 white stone, club band
7 glass, white roof · 8 glass and gold. Fronts face +z. L = level."""
import math
import numpy as np
from kit import Model, KIT1, KIT2
from things import CREAM, WHITE, TIMBER, DARK, BRICK, STONE, STEEL, GOLD, TILE, crate, parasol, table, chimney, quoins, house, goal, lines, cone, dummy
SLATE, PALE, NAVY = "#55667a", "#f3efe6", "#26405c"
def yard(m, w, d, L):
    """The ground it stands on also gets better."""
    if L == 1: m.poly([(math.cos(i / 14 * 6.2832) * w * (.47 + .03 * math.sin(i * 2.4)), math.sin(i / 14 * 6.2832) * d * (.47 + .03 * math.cos(i * 3.1))) for i in range(14)], 0, .05, "soil", "#a98a5e"); return
    mat, col, edge = {2: ("soil", "#b89b6c", None), 3: ("soil", "#d3bd8f", TIMBER), 4: ("paving", "#c6b59a", None), 5: ("paving", "#bdb3a4", STONE), 6: ("paving", "#ded6c6", KIT1), 7: ("paving", "#8f9aa2", WHITE), 8: ("paving", "#f1e9d8", GOLD)}[L]
    m.box(0, 0, 0, w, .08, d, mat, col, .04, 1.6)
    if edge:
        for s in (-1, 1): m.box(0, 0, s * (d / 2 - .1), w, .15, .22, "paint", edge, .02, 9, gloss=.5 if L == 8 else 0); m.box(s * (w / 2 - .1), 0, 0, .22, .15, d - .4, "paint", edge, .02, 9, gloss=.5 if L == 8 else 0)
WIDE = {2: .66, 3: .76, 4: .84, 5: .88, 6: .96, 7: 1, 8: 1}
HIGH = {2: 2.0, 3: 2.4, 4: 2.8, 5: 4.5, 6: 4.7, 7: 4.6, 8: 6.2}
def hall(m, L, w, d, acc, high=None, up=True):
    """The body of a building, standing round 0,0. Gives back its width, depth, height of the walls and where the top is."""
    w, d, h = w * WIDE[L], d * (.8 if L == 2 else .9 if L < 5 else 1), (high or HIGH)[L]; z = d / 2; top = h
    if L == 2: m.box(0, .22, 0, w, h - .2, d, "tin", acc, .05, 1.2); [m.box(x, 0, 0, .3, .26, d - .2, "plank", "#8f6540", .02, 9) for x in (-w * .36, w * .36)]; m.box(0, h + .04, 0, w + .5, .12, d + .6, "tin", "#a9b9bf", .03, 1.3, rx=7); top = h + .3
    elif L == 3: house(m, w, h, d, ("plank", CREAM)); m.box(0, .02, 0, w + .06, .95, d + .06, "plank", acc, .03, 1.4); m.roof(0, h, 0, w, d, 1.1, "tin", "#eab03a", ends=("plank", CREAM)); top = h + 1.1
    elif L == 4: house(m, w, h, d); m.roof(0, h, 0, w, d, 1.35, "tile", "#d0623a", ends=("brick", BRICK)); chimney(m, -w * .34, h + .6, -.35, 1.2); top = h + 1.35
    elif L == 5:
        house(m, w, h, d); quoins(m, w, h, d); m.box(0, 2.45, 0, w + .16, .16, d + .16, "stone", STONE, .03, 2); m.roof(0, h, 0, w, d, 1.7, "slate", SLATE, ends=("brick", BRICK), ridge=GOLD); [chimney(m, s * w * .4, h + .8, -.3, 1.4) for s in (-1, 1)]; top = h + 1.7
    elif L == 6:
        house(m, w, h, d, ("stone", PALE)); quoins(m, w, h, d, "#d9cfbb"); m.box(0, 2.5, 0, w + .14, .2, d + .14, "stone", "#d9cfbb", .03, 2); m.flatroof(0, h, 0, w, d, "#8a8f94", WHITE, .5); m.box(0, h - .55, 0, w + .12, .42, d + .12, "paint", KIT1, .02, 2, vary=0)
    else:
        m.box(0, 0, 0, w + .1, .35, d + .1, "stone", "#6d7780", .04, 2); m.glass(0, .3, 0, w, h - .3, d, 2 if L == 7 else 3, "#eef3f4" if L == 7 else GOLD, "#4f97b5" if L == 7 else "#2f7fa6")
        if L == 7: m.barrel(0, h, 0, w + .5, d + .7, 1.15, "paint", WHITE, gloss=.4); [m.barrel(x, h + .03, 0, .22, d + .8, 1.2, "paint", KIT1, end=KIT1) for x in (-w * .3, w * .3)]; top = h + 1.15
        else: m.box(0, h, 0, w + .5, .3, d + .5, "paint", GOLD, .05, 2, gloss=.8); m.flat(0, h + .31, 0, w + .1, d + .1, "paint", PALE, 2); [m.box(s * w / 2, 0, q * d / 2, .3, h + .1, .3, "paint", GOLD, .05, 2, gloss=.8) for s in (-1, 1) for q in (-1, 1)]; top = h + .3
        m.shut(-w * .27, .3, z + .1, w * .42, 2.0); m.shut(w * .27, .3, z + .1, w * .42, 2.0)
    if up and L in (5, 6):
        n = max(2, round(w / 1.6)); [m.window(-w / 2 + (i + .5) * w / n, 2.95, .85, 1.05, z) for i in range(n)]
        with m.at(w / 2, 0, 0, 90): k = max(1, round(d / 1.8)); [m.window(-d / 2 + (i + .5) * d / k, 2.95, .85, 1.05) for i in range(k)]
    if L in (3, 4, 5, 6):
        with m.at(w / 2, 0, 0, 90): m.window(0, 1.05, 1.0, .95)
    return w, d, h, top
def hatch(m, x, z, w, y=1.0, h=1.15, L=3):
    """A serving hatch with a shelf."""
    if L < 7: m.box(x, y, z, w, h, .1, "paint", "#3a2a20", .02, 9, glow=.9)
    m.box(x, y - .1, z + .25, w + .3, .12, .6, "plank" if L < 7 else "paint", TIMBER if L < 7 else (WHITE if L == 7 else GOLD), .03, 9); m.shut(x, y, z + .14, w, h)
def lit(m, x, z, L):  # lamps come with the better ground
    if L > 4: m.lamp(x, z, 2.4 + L * .1)

def pies(L):
    m = Model(3); yard(m, 5.7, 5.7, L)
    if L == 1:  # a trestle table in the park
        with m.at(-.2, 0, -.2): m.box(0, .8, 0, 2.7, .1, 1.1, "plank", TIMBER, .03, 1.3); m.box(0, .38, .54, 2.7, .5, .05, "cloth", KIT1, .02, 9, vary=0); [m.stick((x, 0, z), (x * .8, .8, z * .7), .05, "plank", "#8f6540") for x in (-1.2, 1.2) for z in (-.5, .5)]; [m.pie(-1.0 + i * .5, .9, .1, .2) for i in range(4)]; m.tube(1.05, .9, -.1, .22, .5, n=10, col=STEEL, gloss=.7); parasol(m, 0, -.6, h=2.3, r=1.5)
        crate(m, -2.0, .7); crate(m, 1.9, -.5, .5, ry=20); return m, (3, 3)
    if L == 2:  # a tea van
        with m.at(-.1, 0, -.9):
            m.box(0, .5, 0, 3.6, 1.8, 1.9, "paint", "#7cc0b4", .22, 1.2); m.box(0, 1.5, 0, 3.64, .5, 1.94, "paint", CREAM, .1, 1.4); m.box(0, 2.28, 0, 3.7, .12, 2.0, "paint", WHITE, .05, 1.4)
            for x in (-1.0, 1.0): m.box(x, .06, .95, .74, .74, .16, "paint", "#23282e", .2, 9); m.box(x, .26, 1.02, .34, .34, .1, "paint", STEEL, .1, 9)
            m.box(-.2, 1.2, .95, 2.3, .9, .1, "paint", "#3a2a20", .02, 9, glow=.8); m.shut(-.2, 1.2, 1.05, 2.3, .9); m.box(-.2, 1.12, 1.2, 2.5, .1, .5, "plank", TIMBER, .03, 9); m.awning(-.2, 2.3, .95, 2.6, 1.0, .4); [m.pie(-1.1 + i * .5, 1.22, 1.2, .15) for i in range(4)]; m.pie(0, 2.38, 0, .75)
        table(m, 1.7, 1.75, False); crate(m, -2.2, 1.2); return m, (3, 3)
    with m.at(0, 0, -1.0):
        w, d, h, top = hall(m, L, 5.4, 3.3, "#3d7a6c"); z = d / 2; o = L > 3; hatch(m, -w * .13, z, w * .56, L=L); m.awning(-w * .13, 2.45 if L > 3 else 2.3, z, w * .62, 1.0 + .06 * L, a=GOLD if L == 8 else KIT1); L < 7 and m.door(w * .34, z=z, col="#2f6b52"); [m.pie(-w * .36 + i * .5, 1.07, z + .28, .17) for i in range(4)]
        m.sign("PIES", -w * .13 if L < 5 else 0, h - .75 if L > 4 else 2.4, 2.0 + .12 * L, .55 + .05 * L, z + .05, back=DARK, frame=GOLD) if L != 6 else m.sign("PIES", 0, h - .1, 2.8, 1.0, z + .1, back=DARK, frame=GOLD)
        r = {3: .95, 4: 1.15, 5: 1.3, 6: 1.6, 7: 1.75, 8: 2.0}[L]; y = top - {3: .35, 4: .4, 5: .45, 6: -.05, 7: .2, 8: -.1}[L]
        if L == 8: m.tube(0, y, 0, r * .75, .4, r * .95, 18, col=GOLD, gloss=.9); y += .35
        m.pie(0 if L > 5 else w * .12, y, 0, r)
    table(m, 1.7, 1.75, L > 3); L > 4 and table(m, -1.6, 1.9); L > 5 and [m.planter(x, 2.45, 1.0) for x in (0, )]; lit(m, 2.6, .3, L); L > 6 and lit(m, -2.6, 2.6, L)
    return m, (3, 3)

def gatepost(m, x, z, L):
    c = {1: "#8f6540", 2: "#7d8f96", 3: "#3b6f8f", 4: "#3b6f8f", 5: "#2c5068", 6: KIT1, 7: "#dfe7ea", 8: GOLD}[L]; m.box(x, 0, z, .42, 1.05, .85, "paint" if L > 1 else "plank", c, .05, 9, gloss=.7 if L > 6 else 0)
    for a in (0, 120, 240): m.stick((x + .22, .92, z), (x + .85, .92 + .33 * math.sin(math.radians(a)), z + .33 * math.cos(math.radians(a))), .045, col=STEEL if L > 1 else TIMBER, gloss=.8)
def turnstiles(L):
    m = Model(5); yard(m, 5.7, 5.8, L)
    if L == 1:  # a hatch and a rope
        with m.at(-1.3, 0, -.5): m.box(0, 0, 0, 1.3, 1.9, 1.2, "plank", TIMBER, .04, 1.1); m.box(0, 1.9, 0, 1.6, .1, 1.6, "plank", "#8f6540", .03, 1.2, rx=8); m.box(0, .95, .6, .8, .65, .08, "paint", "#33261e", .02, 9, glow=.9); m.box(0, .85, .75, 1.0, .08, .35, "plank", "#c69461", .02, 9); m.shut(0, .95, .72, .8, .65)
        gatepost(m, .3, -.2, 1); m.stick((1.9, 0, -.2), (1.9, 1.1, -.2), .07, "plank", "#8f6540"); m.stick((1.1, .8, -.2), (1.9, .95, -.2), .035, "cloth", "#f3e9d2"); return m, (3, 3)
    if L == 2:  # a tin shed and a sign on posts
        with m.at(-1.5, 0, -.8): hall(m, 2, 2.6, 2.2, "#5d93ab"); m.box(0, 1.0, .9, 1.0, .75, .08, "paint", "#33261e", .02, 9, glow=.9); m.shut(0, 1.0, 1.0, 1.0, .75)
        gatepost(m, .1, .1, 2); gatepost(m, 1.4, .1, 2); [m.box(x, 0, -.5, .24, 2.8, .24, "plank", "#8f6540", .03, 1.2) for x in (-.3, 2.5)]; m.sign("HOME END", 1.1, 2.3, 3.0, .7, -.5, frame=WHITE); m.rail([(2.5, -.4), (2.5, 2.2)], .95, WHITE); return m, (3, 3)
    n = {3: 2, 4: 2, 5: 3, 6: 3, 7: 3, 8: 3}[L]
    with m.at(0, 0, -1.05):
        H = {3: 2.5, 4: 2.9, 5: 3.4, 6: 3.9, 7: 3.6, 8: 4.6}; w, d, h, top = hall(m, L, 5.4, 2.6, "#3b6f8f", H, False); z = d / 2; p = (w - .3) / n
        for i in range(n):
            x = (i - (n - 1) / 2) * p
            if L < 7: m.box(x, 0, z + .03, p - .35, 2.15, .14, "stone" if L > 3 else "plank", STONE if L > 3 else WHITE, .04, 9); m.box(x, 0, z + .08, p - .7, 1.95, .1, "paint", "#1d2126", .02, 9, glow=.35)
            else: m.box(x, .1, z + .06, p - .55, 2.2, .12, "paint", "#173244", .02, 9, glow=.5, gloss=1)
            m.shut(x, .1, z + .2, p - .6, 2.0); gatepost(m, x - .3, z + .7, L)
        m.sign("HOME END", 0, h - {3: .1, 4: .15, 5: .9, 6: .15, 7: .95, 8: 1.3}[L], 3.2 + .16 * L, .62 + .05 * L, z + .1, frame=GOLD)
        if L in (5, 6): [(m.box(s * (w / 2 - .1), 0, z - .4, 1.15, h + 1.3, 1.15, "brick" if L == 5 else "stone", BRICK if L == 5 else PALE, .05, 1.3), m.tube(s * (w / 2 - .1), h + 1.3, z - .4, .95, 1.3, .05, 4 if L == 5 else 12, "slate" if L == 5 else "paint", SLATE if L == 5 else KIT1, vary=0)) for s in (-1, 1)]
        if L > 6: [m.barrel(0, 2.35, z + .5, w + .4, 2.3, .55, "paint", WHITE if L == 7 else GOLD, 8, .6)]; [m.stick((s * w * .47, 0, z + 1.4), (s * w * .47, 2.4, z + 1.4), .09, col=WHITE if L == 7 else GOLD, n=8) for s in (-1, 1)]
        if L == 8: m.dome(0, h + .3, 0, 1.35); [m.flagpole(s * w * .42, 0, 2.6, KIT1, h + .3, 1.5) for s in (-1, 1)]
        elif L > 3: [m.flagpole(s * (w / 2 - .1), -d / 2 + .1, 2.2, [KIT1, KIT2][s > 0], h) for s in (-1, 1)]
    [m.rail([(-w / 2 + i * w / n, 1.3), (-w / 2 + i * w / n, 2.6)], .95, KIT2) for i in range(n + 1)]; lit(m, 2.7, 2.6, L); return m, (3, 3)

def shop(L):
    m = Model(7); yard(m, 7.7, 7.7, L); tee = lambda x, y, z, k, L=L: (m.box(x, y - .3, z, .3 * k, .5, .12, "paint", DARK, .02, 9), m.shirt(x, y, z, k=k))
    if L == 1:  # one rail of shirts and a rug
        m.box(0, .03, .3, 3.6, .04, 2.2, "cloth", KIT2, .01, 2, vary=0); [m.stick((x, 0, -.4), (x, 1.9, -.4), .06, "plank", TIMBER) for x in (-1.7, 1.7)]; m.stick((-1.8, 1.85, -.4), (1.8, 1.85, -.4), .05, "plank", TIMBER); [m.shirt(-1.3 + i * .65, 1.05, -.38, k=1.1, a=[KIT1, "#fff8ea"][i % 2], b=[KIT2, KIT1][i % 2]) for i in range(5)]; m.box(0, 0, .8, 1.8, .5, .8, "plank", TIMBER, .03, 1.3); [m.box(-.6 + i * .4, .5, .8, .32, .14, .5, "cloth", [KIT1, "#fff8ea"][i % 2], .03, 9, vary=0) for i in range(4)]; crate(m, 1.9, .9); return m, (4, 4)
    if L == 2:  # a striped market stall
        with m.at(0, 0, -.4):
            [m.box(x, 0, z, .16, 2.6, .16, "plank", TIMBER, .03, 1.4) for x in (-2.2, 2.2) for z in (-1.2, 1.2)]; m.awning(0, 3.1, 0, 5.0, 1.8, .75)
            with m.at(ry=180): m.awning(0, 3.1, 0, 5.0, 1.8, .75)
            m.box(0, 0, .8, 4.2, 1.0, 1.0, "plank", "#9c6b42", .04, 1.3); m.box(0, 1.0, .8, 4.4, .08, 1.15, "cloth", KIT2, .03, 1.5, vary=0); m.shut(0, 1.05, 1.35, 4.2, 1.3); [m.box(-1.7 + i * .5, 1.08, .8, .36, .16 + .08 * (i % 3), .4, "cloth", [KIT1, KIT2, "#fff8ea"][i % 3], .03, 9, vary=0) for i in range(8)]; [m.shirt(-1.6 + i * .8, 1.5, 1.28, k=1.05, a=[KIT1, "#fff8ea"][i % 2], b=[KIT2, KIT1][i % 2]) for i in range(5)]
        crate(m, 2.9, 1.7); crate(m, -3.0, 1.4, .55); m.flagpole(3.0, -2.4, 3.8); return m, (4, 4)
    with m.at(0, 0, -1.1):
        w, d, h, top = hall(m, L, 7.0, 4.8, "#24493d"); z = d / 2; q = w * .27
        if L < 7:
            m.box(0, .1, z + .05, w - .3, 2.2, .25, "paint", "#24493d", .04, 1.6)
            for x in (-q, q): m.box(x, .5, z + .14, w * .32, 1.6, .12, "paint", "#f2d9a0", .02, 9, glow=1); m.shut(x, .5, z + .3, w * .32, 1.6); [m.shirt(x - .55 + i * .55, .85, z + .26, k=.85, a=[KIT1, KIT2, KIT1][i], b=[KIT2, KIT1, "#fff8ea"][i]) for i in range(3)]
        else: [m.shirt(-w * .4 + i * w * .16, .9, z + .16, k=1.1, a=[KIT1, KIT2][i % 2], b=[KIT2, KIT1][i % 2]) for i in range(6)]
        L < 7 and m.door(0, z=z + .1, w=1.1, h=2.0, col=DARK); [m.awning(x, 2.35, z + .1, w * .36, .85 + .05 * L, .35, a=GOLD if L == 8 else KIT1) for x in (-q, q)]; m.sign("CLUB SHOP", 0, 2.4 if L < 5 else h - .85 if L != 6 else h - .1, w * .6, .55 + .07 * L, z + .12, back=DARK, frame=WHITE if L < 8 else GOLD)
        k = {3: 2.0, 4: 2.5, 5: 3.0, 6: 3.9, 7: 4.4, 8: 5.0}[L]; tee(0, top + (.25 if L > 5 else .1), 0, k)
        if L == 8: [m.dome(s * w * .36, h + .3, -d * .22, .95) for s in (-1, 1)]
    L > 3 and [m.planter(x, 2.9, 1.5) for x in (-2.6, 2.6)]; lit(m, 3.4, 3.4, L); L > 6 and lit(m, -3.4, 3.4, L); L > 4 and m.bench(0, 3.1); return m, (4, 4)

def tickets(L):
    m = Model(8); yard(m, 5.6, 5.6, L)
    def stub(y, k, ry=20, col=GOLD):  # one giant golden ticket
        with m.at(0, y, 0, ry, 0, 12, k): m.box(0, 0, 0, 2.3, 1.15, .16, "paint", col, .04, 9, gloss=.5); m.sign("TICKETS", 0, .22, 1.9, .7, .06, back=None, ink="#7a2f1b"); [m.box(x * 1.15, .12 + i * .3, 0, .1, .12, .2, "paint", CREAM, .01, 9) for x in (-1, 1) for i in range(4)]
    if L == 1:  # a desk under a sunshade
        m.box(0, 0, .1, 1.7, .95, .7, "plank", TIMBER, .04, 1.2); m.box(-.4, .95, .1, .5, .3, .35, "paint", STEEL, .04, 9); m.box(.4, .95, .15, .4, .05, .3, "paint", GOLD, .01, 9); parasol(m, 0, -.3, KIT2, "#fff8ea", 2.2, 1.3); m.box(0, .25, .47, 1.3, .5, .04, "paint", GOLD, .02, 9); crate(m, -1.7, -.2, .5); return m, (3, 3)
    r, h = {2: (1.15, 2.0), 3: (1.45, 2.3), 4: (1.7, 2.7), 5: (1.8, 4.3), 6: (2.05, 4.5), 7: (2.15, 4.9), 8: (2.25, 6.6)}[L]; n = 8 if L < 5 else 12 if L < 7 else 16
    with m.at(0, 0, -.5):
        wall = {2: ("tin", "#58b0a0"), 3: ("plank", CREAM), 4: ("brick", BRICK), 5: ("brick", BRICK), 6: ("stone", PALE), 7: ("paint", "#4f97b5"), 8: ("paint", "#2f7fa6")}[L]; g = dict(glow=.3, gloss=1) if L > 6 else {}
        m.tube(0, 0, 0, r + .2, .28, r + .14, n, "stone", "#a39a8a"); m.tube(0, .2, 0, r, h, r, n, *wall, rows=2, **g); L == 3 and m.tube(0, .2, 0, r + .04, .95, r + .04, n, "plank", "#2f6f6a", top=False)
        if L > 6: fr = WHITE if L == 7 else GOLD; [m.box(math.cos(i / n * 6.2832) * r, .2, math.sin(i / n * 6.2832) * r, .1, h, .1, "paint", fr, .01, 9) for i in range(n)]; [m.tube(0, .2 + h * i / 3, 0, r + .07, .16, r + .07, n, col=fr) for i in range(4)]
        if L in (5, 6): m.tube(0, 2.6, 0, r + .1, .2, r + .1, n, "stone", STONE); L == 6 and m.tube(0, h - .5, 0, r + .06, .45, r + .06, n, col=KIT1, vary=0, top=False)
        for a in (0, 60, -60):
            with m.at(ry=a): L < 7 and m.box(0, 1.1, r * .97, .95, .85, .12, "paint", "#33261e", .02, 9, glow=1); m.shut(0, 1.1, r + .08, 1.0, .9); m.box(0, 1.0, r + .1, 1.1, .08, .35, "plank" if L < 7 else "paint", TIMBER if L < 7 else fr, .02, 9)
            if L in (5, 6):
                with m.at(ry=a), m.at(0, 0, r * .96): m.window(0, 3.0, .8, .95)
        y = .2 + h
        if L < 6: m.tube(0, y, 0, r + .45, {2: .7, 3: 1.1, 4: 1.4, 5: 2.2}[L], .1, n, {2: "tin", 3: "tin", 4: "tile", 5: "slate"}[L], {2: "#a9b9bf", 3: "#eab03a", 4: "#d0623a", 5: SLATE}[L]); m.tube(0, y - .1, 0, r + .47, .14, r + .47, n, col=WHITE); top = y + {2: .7, 3: 1.1, 4: 1.4, 5: 2.2}[L]
        elif L == 6: m.tube(0, y - .1, 0, r + .25, .5, r + .25, n, "stone", WHITE); top = y + .4
        elif L == 7: m.tube(0, y, 0, r + .9, .22, r + 1.0, 20, col=WHITE); m.ball(0, y + .2, 0, r + .3, col=WHITE, n=16, sy=.3, half=True, gloss=.4); top = y + .9
        else: m.tube(0, y, 0, r + .5, .25, r + .5, 20, col=GOLD, gloss=.8); m.dome(0, y + .2, 0, r * .95); top = y + 2.7
        stub(top - .05, .55 + .13 * L)
    L > 2 and m.rail([(-2.4, 2.4), (-.4, 2.4), (-.4, 1.8)], .9, GOLD); L > 3 and m.rail([(.9, 2.4), (2.4, 2.4), (2.4, .4)], .9, GOLD); lit(m, 2.5, -2.4, L); return m, (3, 3)

def spy(m, x, y, z, ry, k, col=GOLD):
    with m.at(x, y, z, ry, k=k): [m.stick((0, .85, 0), (a, 0, b), .05, col=DARK) for a, b in ((-.35, -.2), (.35, -.2), (0, .4))]; m.stick((0, .8, -.5), (0, 1.12, .6), .13, col=col, n=8, gloss=.8); m.stick((0, 1.05, .4), (0, 1.2, .95), .19, col=col, n=8, gloss=.8)
def scout(L):
    m = Model(9); yard(m, 5.5, 5.5, L); H = {1: 1.5, 2: 2.1, 3: 2.7, 4: 3.4, 5: 4.4, 6: 5.2, 7: 6.6, 8: 7.8}[L]; w = {1: 1.7, 2: 2.2, 3: 2.5, 4: 2.7, 5: 2.8, 6: 3.0, 7: 3.1, 8: 3.3}[L]; wood = "#8f6540"
    with m.at(0, 0, -.4):
        if L < 5 or L == 7:  # legs
            c, mt = (wood, "plank") if L < 5 else ("#eef3f4", "paint"); t = .1 if L < 5 else .13
            [m.stick((x * w * .58, 0, z * w * .58), (x * w * .42, H, z * w * .42), t, mt, c, 6) for x in (-1, 1) for z in (-1, 1)]; k = 1 if L < 5 else 3
            for a in range(4):
                with m.at(ry=a * 90):
                    for i in range(k): y0, y1 = .3 + (H - .4) * i / k, .3 + (H - .4) * (i + 1) / k; q0, q1 = w * (.57 - .15 * i / k), w * (.57 - .15 * (i + 1) / k); m.stick((-q0, y0, q0), (q1, y1, q1), .06, mt, c); m.stick((q0, y0, q0), (-q1, y1, q1), .06, mt, c)
        else:  # a tower you can live in
            mt, c = {5: ("brick", BRICK), 6: ("stone", PALE), 8: ("paint", "#2f7fa6")}[L]; b = w * .82; L < 8 and m.box(0, 0, 0, b + .3, .5, b + .3, "stone", STONE, .05, 1.4)
            if L < 8: m.box(0, 0, 0, b, H, b, mt, c, .05, 1.4); quoins(m, b, H, b, STONE if L == 5 else "#d9cfbb"); m.door(0, z=b / 2, col=KIT1); m.window(0, 2.7, .8, .9, b / 2); L == 6 and m.box(0, H - .8, 0, b + .1, .5, b + .1, "paint", KIT1, .02, 9, vary=0)
            else: m.glass(0, 0, 0, b, H, b, 4, GOLD, "#2f7fa6"); m.shut(0, .1, b / 2 + .1, 1.6, 2)
        p = w + (.7 if L < 5 else 1.0); m.box(0, H, 0, p, .16, p, "plank" if L < 6 else "stone" if L == 6 else "paint", TIMBER if L < 6 else WHITE if L < 8 else GOLD, .03, 1.5, gloss=.7 if L == 8 else 0)
        with m.at(0, H + .1, 0): m.rail([(-p * .47, p * .47), (p * .47, p * .47), (p * .47, -p * .47)], .75, WHITE if L < 8 else GOLD, 1.1, 2, .045)
        y = H + .16
        if L == 1: m.box(0, y, -.2, .6, .5, .5, "cloth", KIT1, .06, 9, vary=0); m.box(0, y + .45, -.42, .6, .6, .1, "cloth", KIT1, .04, 9, vary=0)
        elif L == 2: [m.stick((a * .9, y, b * .9), (a * .9, y + 1.5, b * .9), .05, "plank", wood) for a in (-1, 1) for b in (-1, 1)]; m.roof(0, y + 1.5, 0, 2.0, 2.0, .7, "cloth", KIT1, .2, .06)
        else:
            q = w - .4; hh = 1.7 if L < 7 else 2.0
            if L < 7: mt, c = {3: ("plank", CREAM), 4: ("plank", CREAM), 5: ("plank", "#3d7a6c"), 6: ("stone", PALE)}[L]; m.box(0, y, -.15, q, hh, q - .3, mt, c, .05, 1.2); m.window(0, y + .5, 1.3, .8, q / 2 - .3); m.shut(0, y + .5, q / 2 - .1, 1.4, .9)
            else: m.glass(0, y, -.1, q, hh, q - .1, 1, "#eef3f4" if L == 7 else GOLD, "#4f97b5" if L == 7 else "#2f7fa6", .9)
            if L < 7:
                with m.at(q / 2, y, -.15, 90): m.window(0, .5, 1.0, .8)
            if L < 6: m.roof(0, y + hh, -.15, q, q - .3, .9 if L < 5 else 1.3, {3: "tin", 4: "tile", 5: "slate"}[L], {3: "#eab03a", 4: "#d0623a", 5: SLATE}[L], ends=("plank", CREAM if L < 5 else "#3d7a6c"))
            elif L == 6: m.flatroof(0, y + hh, -.15, q, q - .3, "#8a8f94", WHITE, .4); spy(m, 0, y + hh + .1, 0, 20, 1.5)
            elif L == 7: m.tube(0, y + hh, -.1, q * .85, .25, q * .85, 16, col=WHITE); m.ball(0, y + hh + .8, 0, 1.05, col=WHITE, n=14, gloss=.5); m.stick((0, y + hh + 1.5, 0), (0, y + hh + 3, 0), .05, col=KIT1)
            else: m.dome(0, y + hh, -.1, q * .62); spy(m, p * .3, y + hh + .1, p * .32, 25, 2.0)
        L in (3, 4, 5) and spy(m, p * .33, y, p * .33, 25, .8 + .12 * L)
        if L < 5: n = int(H / .34); [m.stick((-.3, .2 + i * .34, w * .5 + 1.1 - i * .34 / H * .8), (.3, .2 + i * .34, w * .5 + 1.1 - i * .34 / H * .8), .045, "plank", "#c69461") for i in range(n)]; [m.stick((x, 0, w * .5 + 1.15), (x, H + .4, w * .5 + .3), .055, "plank", "#c69461") for x in (-.32, .32)]
    if L > 1: m.sign("SCOUTS", -1.6, .7, 1.7, .55, 2.3, frame=WHITE); m.stick((-1.6, 0, 2.28), (-1.6, .7, 2.28), .07, "plank", TIMBER)
    L > 2 and m.flagpole(2.2, -2.2, H + 1.0 + L * .2, w=1.1 + .08 * L); L < 4 and crate(m, 1.9, 1.4); lit(m, 2.4, 2.3, L); return m, (3, 3)

def cup(m, x, y, z, k, col=GOLD):
    with m.at(x, y, z, 45, k=k): m.box(0, 0, 0, .8, .3, .8, "stone", DARK, .04, 9); m.tube(0, .3, 0, .3, .12, .22, 10, col=col, gloss=1); m.tube(0, .4, 0, .1, .35, .09, 8, col=col, gloss=1); m.tube(0, .75, 0, .17, .85, .6, 14, col=col, gloss=1); [m.stick((q * .5, 1.45, 0), (q * .9, 1.3, 0), .06, col=col, gloss=1) for q in (-1, 1)]; [m.stick((q * .9, 1.3, 0), (q * .36, 1.0, 0), .06, col=col, gloss=1) for q in (-1, 1)]
def vault(L):
    m = Model(18); yard(m, 5.7, 5.7, L); C = ("stone", "#e6dcc8")
    if L == 1: m.box(0, 0, 0, 2.0, .7, 1.2, "plank", TIMBER, .05, 1.2); m.barrel(0, .7, 0, 2.0, 1.2, .5, "plank", "#8f6540", 8, end="#8f6540"); [m.box(x, 0, 0, .14, .74, 1.26, "paint", DARK, .02, 9) for x in (-.7, .7)]; m.box(0, .5, .62, .35, .35, .1, "paint", GOLD, .03, 9, gloss=.8); m.shut(0, .1, .68, 1.9, .7); crate(m, 1.7, -.2, .7); cup(m, 1.7, .55, -.2, .5, "#c9ced2"); return m, (3, 3)
    with m.at(0, 0, -.6):
        if L < 4: w, d, h, top = hall(m, L, 4.6, 3.6, "#8d6fb0"); z = d / 2; m.box(0, .15, z, 1.2, 1.7, .16, "paint", GOLD, .05, 9, gloss=.8); m.shut(0, .15, z + .15, 1.3, 1.7); cup(m, 0, top - .1 if L == 2 else top - .25, 0, .8 if L == 2 else 1.0)
        else:
            w, d, h = {4: (3.9, 3.0, 2.5), 5: (4.4, 3.3, 3.2), 6: (4.7, 3.5, 3.9), 7: (4.8, 3.6, 4.5), 8: (5.0, 3.8, 5.4)}[L]; z = d / 2; n = {4: 2, 5: 4, 6: 4, 7: 6, 8: 6}[L]; c = {4: "#e0cfa8", 5: CREAM, 6: PALE, 7: "#f7f6f2", 8: "#fbf8ef"}[L]; s = {4: 1, 5: 1, 6: 2, 7: 3, 8: 3}[L]
            for i in range(s): m.box(0, i * .22, .1, w + 1.0 - i * .25, .24, d + 1.1 - i * .25, "stone", STONE, .04, 1.6)
            y = s * .22; m.box(0, y, 0, w, h, d, "stone" if L < 7 else "paint", c, .05, 1.4, **(dict(gloss=.3) if L > 6 else {})); g = GOLD if L > 6 else WHITE
            for i in range(n): x = (i - (n - 1) / 2) * ((w - .5) / (n - 1)); (abs(x) > .55 or n < 3) and (m.tube(x, y, z + .32, .2, h, .17, 10, "stone", WHITE), m.box(x, y + h - .14, z + .32, .5, .16, .5, "paint", g, .03, 9, gloss=.5), m.box(x, y, z + .32, .48, .14, .48, "paint", g, .03, 9))
            m.box(0, y, z, 1.35, 2.0, .16, "paint", GOLD, .05, 9, gloss=.8); m.shut(0, y, z + .16, 1.5, 2.0); m.box(0, y + h, .15, w + .4, .34, d + .9, "stone", STONE if L < 8 else GOLD, .05, 1.6, gloss=.6 if L == 8 else 0); m.sign("TROPHIES", 0, y + h - .1, 2.6, .55, z + .62, back=DARK if L > 5 else None, ink="#ffe08a" if L > 5 else "#8a5a16"); t = y + h + .34
            if L < 7: m.roof(0, t, .15, w + .2, d + .6, {4: .9, 5: 1.1, 6: 1.3}[L], {4: "tile", 5: "slate", 6: "paint"}[L], {4: "#d0623a", 5: SLATE, 6: KIT1}[L], .15, ends=("stone", c)); cup(m, 0, t + {4: .7, 5: .9, 6: 1.1}[L], .15, {4: 1.0, 5: 1.25, 6: 1.5}[L])
            else: r = {7: 1.6, 8: 1.8}[L]; m.tube(0, t, .1, r * 1.1, .8, r * 1.1, 16, "stone", c); m.dome(0, t + .75, .1, r, "#5fb09a" if L == 7 else GOLD, .75); cup(m, 0, t + .75 + r * .75, .1, 1.3 if L == 7 else 1.75)
    L > 3 and [m.planter(x, 2.4, 1.0) for x in (-2.0, 2.0)]; lit(m, 2.6, .9, L); return m, (3, 3)

def line_of_shirts(m, L):
    for x in (-3.0, 3.0): m.stick((x, 0, 2.6), (x, 2.2, 2.6), .07, "plank", WHITE); m.box(x, 2.05, 2.6, .1, .1, .8, "plank", WHITE, .02, 9)
    m.stick((-3, 2.12, 2.6), (3, 2.12, 2.6), .02, col=WHITE, n=3); [m.shirt(-2.5 + i * .83, 1.44, 2.6, k=1.0, a=KIT1 if i != 3 else "#f3c332", b=KIT2) for i in range(7)]
def changing(L):
    m = Model(12); yard(m, 7.6, 7.6, L)
    if L == 1:  # a tent
        with m.at(0, 0, -.7):
            for i in range(6): m.box(-1.75 + i * .7, .01, 0, .7, 1.1, 2.6, "cloth", [KIT1, "#fff8ea"][i % 2], .02, 1.4, vary=0); m.roof(-1.75 + i * .7, 1.1, 0, .7, 2.6, 1.3, "cloth", [KIT1, "#fff8ea"][i % 2], .0, .06, ends=("cloth", CREAM) if i in (0, 5) else None, ridge=WHITE)
            m.box(0, 0, 1.31, 1.1, 1.5, .05, "cloth", "#3b3128", .02, 9, glow=.6); m.shut(0, 0, 1.4, 1.2, 1.4)
        m.bench(-1.3, 1.8, 180); m.box(1.4, 0, 1.6, .8, .4, .5, "cloth", KIT2, .1, 9, vary=0); return m, (4, 4)
    with m.at(0, 0, -1.3):
        w, d, h, top = hall(m, L, 6.9, 4.2, "#4b7f9b"); z = d / 2
        if L < 7: m.door(0, .1 if L == 2 else 0, z=z, w=1.1, col=KIT1); [m.window(x * w, 1.1, 1.0, .85, z) for x in (-.32, .32)]
        m.sign("THE LADS", 0, {2: 1.95, 3: 2.15, 4: 2.3, 5: 2.45, 6: h - .1, 7: h - .95, 8: h - 1.5}[L], 2.0 + .25 * L, .45 + .07 * L, z + .08, back=DARK, frame=GOLD)
        L in (3, 4, 5, 6) and (m.box(0, 2.05, z + .75, w * .6, .1, 1.5, "tin" if L < 6 else "paint", "#a9b4b6" if L < 6 else KIT1, .03, 1.3, rx=8), [m.stick((x * w, 0, z + 1.35), (x * w, 2.0, z + 1.35), .07, "plank", WHITE) for x in (-.28, .28)])
        y = top - (.1 if L > 5 else .3); k = {2: 0, 3: 1.0, 4: 1.3, 5: 1.6, 6: 2.1, 7: 2.5, 8: 3.0}[L]  # a boot on the roof, bigger each time
        if k:
            c = GOLD if L == 8 else KIT1
            with m.at(-.3 * k, y, 0, 0, k=k): m.box(0, .22, 0, .75, .95, .55, "paint", c, .14, 9, vary=0, gloss=.5); m.box(.55, .22, 0, 1.4, .5, .58, "paint", c, .16, 9, vary=0, gloss=.5); m.box(.4, .12, 0, 1.75, .14, .6, "paint", WHITE, .04, 9); [m.tube(x, 0, q, .08, .14, .1, 6, col=DARK) for x in (-.2, .4, 1.0) for q in (-.18, .18)]; [m.box(.2 + i * .22, .7 - i * .06, 0, .08, .08, .5, "paint", WHITE, .01, 9) for i in range(3)]
    L < 6 and line_of_shirts(m, L); L > 5 and [m.planter(x, 3.1, 1.6) for x in (-2.4, 2.4)]; L > 5 and [m.flagpole(x, 1.6, 3.6 + L * .2, [KIT1, KIT2][x > 0]) for x in (-3.3, 3.0)]; lit(m, 3.4, 3.4, L); return m, (4, 4)

def turf(m, x, z, w, d, L, ry=0):
    """A training pitch: scrub, then stripes, then stripes you could play a final on."""
    a, b = {1: ("#9a9a52", "#94924d"), 2: ("#7fa045", "#789a41"), 3: ("#769f3e", "#668f36")}.get(L, ("#6aa838", "#57932d")); n = max(3, round(w / 1.4)); [m.flat(x - w / 2 + (i + .5) * w / n, .095, z, w / n, d, "lawn" if L > 1 else "wild", a if i % 2 else b, 1.4, vary=.01) for i in range(n)]
    with m.at(x, 0, z): lines(m, w - .6, d - .6, .115, WHITE if L > 1 else "#d8d3b4", .13 if L > 1 else .09, L > 1, L > 1)
def mast(m, x, z, h, face, L): m.stick((x, 0, z), (x, h, z), .1, col="#46535c" if L < 7 else WHITE, n=6); m.box(x, h, z, 1.2 + .1 * L, .5, .25, "paint", DARK, .03, 9, ry=face); m.box(x + math.sin(math.radians(face)) * .1, h + .06, z + math.cos(math.radians(face)) * .1, 1.0 + .1 * L, .36, .24, "paint", "#fff3cf", .02, 9, ry=face, glow=1); m.lamps.append([x, h, z, 6])
def training(L):
    m = Model(11); L > 1 and yard(m, 9.8, 9.8, min(8, L)); zz = -.4 if L < 5 else .5; turf(m, 0, zz, 8.8, 6.8, L)
    with m.at(0, 0, zz):
        if L == 1: [m.box(x, .1, z, .5, .28, .4, "cloth", c, .1, 9, vary=0) for x, z, c in ((-4, -1, KIT1), (-4, 1, "#fff8ea"), (4, -1, "#4b7f9b"), (4, 1, KIT2))]
        else: goal(m, -4.1, 0, 90, r=.05 + .006 * L); goal(m, 4.1, 0, -90, r=.05 + .006 * L)
        [cone(m, -2.6 + i * .9, 1.6 - .25 * (i % 2)) for i in range(4 if L > 1 else 2)]; L > 2 and [dummy(m, 1.5 + i * .62, -.9) for i in range(min(5, L))]; [m.football(x, z, .2, .1) for x, z in ((-1.6, -1.5), (-.9, -2.1), (2.4, 1.4), (.2, 1.9))[:1 + L]]
    m.bench(-2.6, 4.3, 180); L > 2 and L != 4 and m.box(3.55, 0, 4.2, 1.1, .5, .8, "paint", "#3b6f8f", .05, 9)
    if L == 4:  # a brick pavilion
        with m.at(1.6, 0, 4.0): m.box(0, 0, 0, 3.4, 1.9, 1.3, "brick", BRICK, .04, 1.3); m.roof(0, 1.9, 0, 3.4, 1.3, .9, "tile", "#d0623a", .3, ends=("brick", BRICK)); m.door(0, z=.65, col=KIT1); m.window(-1.1, .8, .8, .7, .65); m.window(1.1, .8, .8, .7, .65)
    if L == 3:
        with m.at(1.0, 0, 4.1, 180): m.box(0, 0, 0, 3.0, .12, 1.1, "plank", TIMBER, .03, 1.5); m.box(0, .1, -.45, 3.0, 1.8, .1, "paint", KIT1, .03, 1.5, vary=0); m.box(0, 1.85, 0, 3.2, .1, 1.3, "tin", "#eab03a" if L == 3 else "#d0623a", .03, 1.5)
    if L > 3: h = 3.6 + L * .45; [mast(m, x, z, h, f, L) for x, z, f in (((-4.7, -4.6, 45), (4.7, -4.6, -45)) if L < 5 else ((-4.7, -4.6, 45), (4.7, -4.6, -45), (-4.7, 4.7, 135)))]
    if L == 4: [m.rail([a, b], 2.4, "#3f6f57", 1.9, 4, .066) for a, b in (((-4.7, -4.7), (4.7, -4.7)), ((-4.7, -4.7), (-4.7, 3.2)))]
    if L > 4:  # a real building behind it
        with m.at(0, 0, -4.0):
            w, d, h, top = hall(m, L, 9.2, 1.7, KIT1, {5: 3.2, 6: 4.0, 7: 4.0, 8: 5.2}, False); L < 7 and [m.box(-w / 2 + (i + .5) * w / 5, 1.0 if L == 5 else y, .87, 1.3, 1.1, .1, "paint", "#2a4a5e", .02, 9, glow=.8, gloss=1) for i in range(5) for y in ((1.0,) if L == 5 else (.8, 2.3))]; m.sign("PLAYERS", 0, h - .9 if L != 5 else 2.2, 3.4, .8, .95, back=DARK, frame=GOLD)
            if L > 5: [m.flagpole(x, 0, 1.8, [KIT1, KIT2][x > 0], top, 1.3) for x in (-w * .4, w * .4)]
    if L > 6:  # ribs over the grass
        for i in range(4):
            x = -4.2 + i * 2.8; A = [math.pi * j / 10 for j in range(11)]; pts = [(x, .1 + math.sin(a) * (4.4 if L == 7 else 5.4), .6 + math.cos(a) * 4.0) for a in A]; [m.stick(p, q, .1, col=WHITE if L == 7 else GOLD, n=6, gloss=.5) for p, q in zip(pts, pts[1:])]
        [m.stick((-4.2, .1 + math.sin(a) * (4.4 if L == 7 else 5.4), .6 + math.cos(a) * 4.0), (4.2, .1 + math.sin(a) * (4.4 if L == 7 else 5.4), .6 + math.cos(a) * 4.0), .06, col=WHITE if L == 7 else GOLD, n=5) for a in (.6, 1.1, 1.57, 2.05, 2.5)]
    return m, (5, 5)

def academy(L):
    m = Model(15); yard(m, 9.6, 9.6, L)
    with m.at(0, 0, -2.5):
        if L == 1: m.box(0, .01, 0, 4.4, .9, 2.4, "cloth", CREAM, .03, 1.4); m.roof(0, .9, 0, 4.4, 2.4, 1.2, "cloth", "#e8d9b4", .25, .06, ends=("cloth", CREAM)); m.box(0, 0, 1.22, 1.0, 1.4, .05, "cloth", "#3b3128", .02, 9, glow=.6); m.shut(0, 0, 1.3, 1.1, 1.4); [m.stick((x, 0, 1.9), (x * .9, 1.6, 1.6), .05, "plank", TIMBER) for x in (2.6, 3.6)]; m.box(3.05, .75, 1.7, 1.5, 1.0, .08, "paint", "#1f5a3c", .02, 9)
        else:
            w, d, h, top = hall(m, L, 8.8, 4.0, KIT1 if L == 2 else "#8c2f35", {2: 2.1, 3: 2.6, 4: 3.0, 5: 4.7, 6: 5.2, 7: 5.2, 8: 7.0}); z = d / 2
            if L < 7: m.door(0, .1 if L == 2 else 0, z=z, w=1.3, h=1.9, col=KIT1); k = 2 if L < 5 else 3; [m.window(s * (1.3 + i * (w / 2 - 1.2) / k + .4), 1.0, .95, 1.0, z) for s in (-1, 1) for i in range(k)]
            m.sign("ACADEMY", 0, {2: 1.95, 3: 2.2, 4: 2.45, 5: 2.55, 6: h - .1, 7: h - 1.1, 8: h - 1.7}[L], 2.2 + .25 * L, .5 + .07 * L, z + .1, back=DARK, frame=GOLD)
            if L > 3:  # the clock tower
                t = {4: 1.2, 5: 1.7, 6: 2.6, 7: 3.0, 8: 3.6}[L]; q = {4: 1.3, 5: 1.6, 6: 1.9, 7: 2.0, 8: 2.2}[L]; y = h if L > 5 else h + .6; mt, c = {4: ("brick", BRICK), 5: ("brick", BRICK), 6: ("stone", PALE), 7: ("paint", WHITE), 8: ("paint", GOLD)}[L]
                m.box(0, y, .2, q, t, q, mt, c, .05, 1.4, gloss=.6 if L == 8 else 0)
                for a in (0, 90):
                    with m.at(0, y + t * .55, .2, a), m.at(0, 0, q / 2, 0, 90): m.tube(0, 0, 0, q * .38, .1, q * .38, 16, col=WHITE); m.stick((0, .12, 0), (0, .12, -q * .28), .05, col=DARK); m.stick((0, .12, 0), (q * .2, .12, 0), .05, col=DARK)
                m.tube(0, y + t, .2, q * .85, {4: .8, 5: 1.5, 6: 1.5, 7: 1.2, 8: .3}[L], .06 if L < 8 else q * .85, 4 if L < 7 else 14, {4: "tile", 5: "slate"}.get(L, "paint"), {4: "#d0623a", 5: SLATE, 6: KIT1, 7: "#5fa9c9", 8: WHITE}[L], vary=0); L == 8 and m.dome(0, y + t + .3, .2, q * .7)
    turf(m, -.75, 2.6, 6.2, 3.6, L)
    with m.at(-.75, 0, 2.6):
        if L > 1: goal(m, -2.8, 0, 90, 1.5, .9, .5); goal(m, 2.8, 0, -90, 1.5, .9, .5)
        else: [m.box(s * 2.8, .1, q * .5, .4, .25, .3, "cloth", [KIT1, KIT2][q > 0], .08, 9, vary=0) for s in (-1, 1) for q in (-1, 1)]
    m.football(.3, 2.0, .18, .1); L > 2 and m.bench(3.8, 1.6, -90); L > 3 and m.planter(3.8, 3.6, 1.4, .5, 90); L > 1 and m.flagpole(4.1, .3, 3.2 + L * .35); L > 5 and mast(m, -4.5, 4.4, 5, 135, L); lit(m, 4.3, 4.3, L); return m, (5, 5)

def cannon(L):
    m = Model(14); m.M = m.M @ np.diag([S := (.72 + .04 * L), .85 + .05 * L, S, 1.]); k = {1: .85, 2: 1.0, 3: 1.2, 4: 1.45, 5: 1.35, 6: 1.6, 7: 1.8, 8: 2.5}[L]; N = 1 if L < 5 else 2 if L < 7 else 3 if L == 7 else 1; c = {1: "#6b6f73", 2: "#55595e", 3: KIT1, 4: KIT1, 5: KIT1, 6: KIT1, 7: "#e9eff1", 8: GOLD}[L]; band = {1: "#3b3f44", 2: KIT1, 3: KIT2, 4: GOLD, 5: GOLD, 6: GOLD, 7: KIT1, 8: KIT1}[L]
    if L == 1: m.poly([(math.cos(i / 10 * 6.28) * 1.2, math.sin(i / 10 * 6.28) * 1.1) for i in range(10)], 0, .05, "soil", "#a98a5e"); base = .05
    elif L == 2: m.tube(0, 0, 0, 1.6, .16, 1.5, 12, "soil", "#9c8055"); base = .16; [m.box(math.cos(a) * 1.3, .12, math.sin(a) * 1.3, .5, .32, .7, "cloth", "#cdb98d", .1, 9, ry=-math.degrees(a)) for a in [i / 10 * 6.2832 + .3 for i in range(10)] if abs(a - 1.0) > .5]
    else:
        mt, cc, hb = {3: ("plank", TIMBER, .8), 4: ("brick", BRICK, 1.3), 5: ("brick", "#a8573e", 2.0), 6: ("stone", PALE, 2.7), 7: ("paint", "#4f97b5", 3.4), 8: ("paint", "#fbf8ef", 4.3)}[L]; m.tube(0, 0, 0, 1.78, hb, 1.62, 14, mt, cc); m.tube(0, hb - .02, 0, 1.72, .16, 1.72, 14, "stone" if L < 7 else "paint", {3: "#8f6540", 4: STONE, 5: STONE, 6: KIT1, 7: WHITE, 8: GOLD}[L], gloss=.6 if L == 8 else 0, vary=0); base = hb + .14
        if L > 4: m.tube(0, 0, 0, 1.95, .4, 1.9, 14, "stone", STONE if L < 7 else WHITE if L == 7 else GOLD, gloss=.5 if L == 8 else 0); m.tube(0, hb * .55, 0, 1.76, .32, 1.75, 14, col=[KIT1, KIT1, WHITE, GOLD][L - 5], top=False, gloss=.4)
        if L > 3: m.shut(0, .1, 1.72, .9, 1.1); m.box(0, .1, 1.66, .8, min(1.5, hb * .5), .12, "plank" if L < 7 else "paint", KIT1, .03, 9)
        if L in (6, 8): m.flagpole(-1.35, -.9, 2.6, KIT1, base, 1.3)
        if L in (5, 6): [m.box(math.cos(a) * 1.5, base, math.sin(a) * 1.5, .3, .35, .5, mt, cc, .03, 9, ry=-math.degrees(a)) for a in [i / 10 * 6.2832 for i in range(10)] if abs(a - 1.0) > .5]
        if L == 7: m.tube(0, base, 0, 1.2, .3, 1.0, 14, col=WHITE); [m.box(math.cos(a) * 1.72, .4, math.sin(a) * 1.72, .14, 2.9, .14, "paint", WHITE, .02, 9, ry=-math.degrees(a)) for a in [i / 10 * 6.2832 for i in range(10)]]
        if L == 8: [m.ball(math.cos(a) * 1.6, base + .1, math.sin(a) * 1.6, .2, col=GOLD, n=8, gloss=.9) for a in [i / 8 * 6.2832 for i in range(8)]]
    with m.at(0, base, 0, 35):
        W = .42 * k + (N - 1) * .4; [m.box(q * W, 0, 0, .14, .75 * k + .1, .8 * k, "plank" if L < 7 else "paint", "#8f6540" if L < 7 else STEEL, .04, 9) for q in (-1, 1)]; L < 3 and [m.tube(q * (W + .12), .36, 0, .4, .1, .4, 10, "plank", "#6e4a2e") if False else m.stick((q * (W + .06), .38, 0), (q * (W + .2), .38, 0), .4, "plank", "#6e4a2e", 10) for q in (-1, 1)]
        for i in range(N):
            j = k * (.72 if N == 2 else .62 if N == 3 else 1)
            with m.at((i - (N - 1) / 2) * .72, .72 * k + .1 + (.35 if N == 3 and i == 1 else 0), 0, 0, -28): m.stick((0, 0, -.7 * j), (0, 0, 1.25 * j), .34 * j, col=c, n=12, gloss=.5); [m.stick((0, 0, z * j), (0, 0, (z + .14) * j), .4 * j, col=band, n=12, gloss=.6) for z in (-.65, .15, 1.08)]; m.stick((0, 0, 1.22 * j), (0, 0, 1.27 * j), .27 * j, col="#15181d", n=12); m.ball(0, 0, -.72 * j, .34 * j, col=c, n=10, vary=0)
    [m.football(x, z, .2, base) for x, z in ((1.0, .9), (1.25, .55), (.75, 1.2))[:1 + L // 2]]; m.shut(1.1, 0, 1.55, 1.2, .8, 35); return m, (2, 2)

def sprinkler(L):
    m = Model(50); arms = [2, 2, 3, 3, 4, 4, 6, 6][L - 1]; H = [.45, .7, .9, 1.2, 1.5, 1.9, 2.4, 3.0][L - 1]; c = ["#5f6b70", "#c0693c", "#c0693c", GOLD, GOLD, GOLD, WHITE, GOLD][L - 1]
    m.tube(0, 0, 0, 1.6, .08, 1.55, 14, "lawn", "#5d8a31"); hose = lambda: [m.stick((math.cos(a) * 1.25, .13, math.sin(a) * 1.25), (math.cos(a + .56) * 1.25, .13, math.sin(a + .56) * 1.25), .07, col="#2f8f5a", n=5) for a in [i / 9 * 5 + .9 for i in range(9)]]
    if L < 4: hose()
    if L == 2: m.tube(0, 0, 0, .8, .42, .9, 12, "plank", TIMBER); m.tube(0, .3, 0, .9, .1, .92, 12, col=STEEL, top=False); m.tube(0, .4, 0, .8, .03, .8, 12, col="#6fc4de", gloss=1)
    if L > 2: r = .7 + .11 * L; mt, cc = {3: ("brick", BRICK), 4: ("brick", BRICK), 5: ("stone", STONE), 6: ("stone", PALE), 7: ("paint", "#dfe7ea"), 8: ("paint", "#fbf8ef")}[L]; m.tube(0, 0, 0, r, .3 + .03 * L, r, 14, mt, cc); m.tube(0, .3 + .03 * L, 0, r * .86, .03, r * .86, 14, col="#6fc4de", gloss=1); L > 5 and m.tube(0, .24 + .03 * L, 0, r + .05, .12, r + .05, 14, col=KIT1 if L == 6 else GOLD if L == 8 else "#4f97b5", vary=0, top=False)
    m.tube(0, 0, 0, .2 + .02 * L, H, .1 + .01 * L, 8, "stone" if L > 4 else "paint", STONE if L in (5, 6) else c, gloss=.4)
    for i, y in enumerate([H * .62] * (L > 4) + [H * .84] * (L > 6)): m.tube(0, y, 0, .15, .22, .75 - .22 * i, 12, "stone" if L < 7 else "paint", c if L != 7 else WHITE, gloss=.4); m.tube(0, y + .2, 0, .66 - .22 * i, .03, .66 - .22 * i, 12, col="#6fc4de", gloss=1)
    m.ball(0, H + .1, 0, .17 + .025 * L, col=c, n=10, gloss=.8)
    for k in range(arms): a = k / arms * 6.2832 + .6; q = .5 + .06 * L; m.stick((0, H + .08, 0), (math.cos(a) * q, H + .3, math.sin(a) * q), .05 + .005 * L, col=c, n=6, gloss=.8); m.stick((math.cos(a) * q, H + .3, math.sin(a) * q), (math.cos(a) * (q + .15), H + .52, math.sin(a) * (q + .15)), .08, col=DARK, n=6)
    return m, (2, 2)

def statue(L):
    m = Model(19); t = min(3, L)
    if t == 1: m.box(0, 0, 0, 2.2, .14, 2.2, "paving", "#cbbfa8", .04, 1.4); m.box(0, .12, 0, 1.0, 1.3, 1.0, "stone", STONE, .06, 1); m.ball(0, 2.0, 0, .62, "stone", WHITE, 12); [m.ball(math.cos(a) * .5, 2.0 + b * .4, math.sin(a) * .5, .2, "stone", "#8f897c", 6) for a, b in ((.8, 0), (2.2, .6), (-.4, .6), (.8, 1.2))]; return m, (2, 2)
    c, g = ("#5d8f79", .5) if t == 2 else (GOLD, 1); H = 1.3 if t == 2 else 2.4; m.box(0, 0, 0, 3.4, .16, 3.4, "paving", "#cbbfa8" if t == 2 else "#f1e9d8", .05, 1.4); m.box(0, .15, 0, 2.1, .35, 2.1, "stone", STONE, .06, 1.2); m.box(0, .45, 0, 1.4, H, 1.4, "stone", WHITE if t == 2 else "#6d7780", .06, 1.2); m.box(0, .45 + H, 0, 1.65, .18, 1.65, "stone" if t == 2 else "paint", STONE if t == 2 else GOLD, .05, 9)
    with m.at(0, .6 + H, 0, 35, k=1.25 if t == 2 else 1.7):
        st = lambda p, q, r: m.stick(p, q, r, col=c, n=8, gloss=g); st((.1, .55, 0), (.12, 1.05, 0), .1); st((.1, 0, -.04), (.1, .55, 0), .08); st((-.1, 1.0, 0), (-.2, .62, .3), .1); st((-.2, .62, .3), (-.2, .3, .62), .075); m.ball(0, 1.3, 0, .24, col=c, n=10, sy=1.4, gloss=g); m.ball(0, 1.82, .02, .16, col=c, n=10, sy=1.2, gloss=g); st((.2, 1.5, 0), (.62, 1.72, .1), .07); st((-.2, 1.5, 0), (-.58, 1.25, -.15), .07); m.ball(-.2, .2, .85, .17, col=c, n=8, gloss=g)
    m.box(0, .8, .72, .9, .5, .06, "paint", GOLD, .02, 9, gloss=.8); t == 3 and [m.lamp(a * 1.45, b * 1.45, 1.5) for a in (-1, 1) for b in (-1, 1)]; return m, (2, 2)

def tactics(L):
    m = Model(54); yard(m, 5.6, 5.6, L)
    def board(x, y, z, w, h):
        m.box(x, y, z, w, h, .14, "paint", "#1f5a3c", .03, 9); P = [(-.35, .3), (-.1, .65), (.15, .4), (.38, .75)]; Q = [(x + a * w, y + b * h) for a, b in P]; [m.ball(a, b, z + .12, .1, col=GOLD, n=6) for a, b in Q]; [m.stick((*a, z + .11), (*b, z + .11), .03, col=WHITE, n=4) for a, b in zip(Q, Q[1:])]
    if L == 1: board(0, .8, 0, 2.4, 1.4); [m.stick((s, 0, .4), (s * .8, 2.3, -.1), .06, "plank", TIMBER) for s in (-1.1, 1.1)]; m.bench(0, 1.5, 180, 2.2); return m, (3, 3)
    with m.at(0, 0, -.9):
        w, d, h, top = hall(m, L, 5.0, 3.3, "#4d6f86"); z = d / 2; L < 7 and m.door(-w * .32, .1 if L == 2 else 0, z=z, col=GOLD); board(w * .14, .8, z + .03, w * .5, 1.35 if L > 2 else 1.0); m.sign("TACTICS", 0, 2.35 if 2 < L < 6 else 1.9 if L == 2 else h - .9, 2.0 + .15 * L, .45 + .05 * L, z + .1, back=DARK, frame=GOLD); k = {2: .5, 3: .6, 4: .7, 5: .85, 6: 1.0, 7: 1.15, 8: 1.3}[L]
        with m.at(0, top - .15, 0, 20, k=k): m.stick((0, 0, 0), (0, 1.2, 0), .08, col=DARK); board(0, 1.0, 0, 2.6, 1.7)
    m.bench(1.6, 2.1, 180); L > 3 and m.planter(-1.8, 2.3, 1.2); lit(m, 2.5, .5, L); return m, (3, 3)
def physio(L):
    m = Model(16); yard(m, 5.6, 5.6, L); red = "#d6402f"
    def cross(x, y, z, k, back=True):
        with m.at(x, y, z, k=k): back and m.box(0, 0, 0, 1.4, 1.4, .2, "paint", WHITE, .06, 9); m.box(0, .52, .1, 1.0, .34, .1, "paint", red, .03, 9, glow=.6); m.box(0, .19, .1, .34, 1.0, .1, "paint", red, .03, 9, glow=.6)
    if L == 1: m.box(0, .5, 0, 2.2, .14, .8, "cloth", WHITE, .05, 9); [m.stick((s, 0, q), (s, .5, q), .05, col=STEEL) for s in (-.9, .9) for q in (-.3, .3)]; parasol(m, 0, -.7, red, WHITE, 2.1, 1.3); m.box(1.7, 0, .4, .8, .5, .5, "paint", WHITE, .06, 9); cross(1.7, -.05, .6, .35, False)
    else:
        with m.at(0, 0, -.9): w, d, h, top = hall(m, L, 5.0, 3.2, "#e9efef"); z = d / 2; L < 7 and (m.door(0, .1 if L == 2 else 0, z=z, w=1.2, col="#3b8f86"), L > 2 and [m.window(x * w, 1.05, .9, .95, z) for x in (-.33, .33)]); cross(0, top - (.3 if L < 6 else 0), .1, .55 + .13 * L); m.sign("PHYSIO", 0, 2.2 if L < 6 else h - .9, 2.0 + .1 * L, .5 + .04 * L, z + .1, back="#3b8f86", frame=WHITE) if L > 2 else None
    L > 1 and (m.tube(1.9, 0, 1.7, .75, .62, .75, 14, "plank" if L < 6 else "paint", "#a8744a" if L < 6 else WHITE, top=False), m.tube(1.9, .5, 1.7, .7, .04, .7, 14, col="#8fd3e6", gloss=1)); L > 2 and m.bench(-1.5, 2.1, 180); lit(m, 2.6, .2, L); return m, (3, 3)
def gate(L):
    m = Model(55); yard(m, 7.7, 5.7, L); h = 1.5 + L * .5; mt, c = [("plank", TIMBER), ("plank", CREAM), ("plank", "#3d7a6c"), ("brick", BRICK), ("brick", BRICK), ("stone", PALE), ("paint", "#4f97b5"), ("paint", GOLD)][L - 1]; t = .4 + L * .09; cap = GOLD if L > 4 else STONE
    for q in (-1, 1): m.box(q * 2.2, 0, 0, t, h, t, mt, c, .05, 1.4, **(dict(glow=.6, gloss=1) if L == 7 else {})); m.box(q * 2.2, h, 0, t + .25, .2, t + .25, "stone", STONE if L < 7 else WHITE, .04, 9); L > 2 and m.ball(q * 2.2, h + .2 + t * .4, 0, t * .42, col=cap, n=10, gloss=.6); m.box(q * 3.2, 0, 0, 1.2, .7 + L * .12, .35, mt if L != 7 else "paint", c if L != 7 else WHITE, .04, 1.4)
    for q in (-1, 1):
        with m.at(q * 1.8, 0, 0, -q * 55): [m.stick((-q * i * .24, .15, 0), (-q * i * .24, .9 + .13 * L + .08 * i, 0), .045, col=DARK if L < 8 else GOLD, n=4) for i in range(7)]
    m.box(0, h - .75, 0, 3.8, .14, .3, "paint", DARK if L < 8 else GOLD, .03, 2); L > 1 and m.sign("UP THE CLUB", 0, h - .65, 2.6 + .12 * L, .6 + .05 * L, .05, back=KIT1, frame=GOLD); L > 5 and m.barrel(0, h + .2, 0, 4.8, 1.2, .7, "paint", {6: KIT1, 7: WHITE, 8: GOLD}[L], 8); L > 3 and [m.flagpole(q * 2.2, -.9, h + 1.6, [KIT1, KIT2][q > 0]) for q in (-1, 1)]; m.shut(0, .1, .2, 3.6, 1.8); [lit(m, q * 3.3, 2.2, L) for q in (-1, 1)]; return m, (4, 3)
def floodlight(L):
    m = Model(17); H = 3.2 + L * .95
    if L < 3: m.tube(0, 0, 0, .5, .3, .4, 8, "stone", "#aca28f"); m.stick((0, 0, 0), (0, H, 0), .12, "plank", "#8f6540", 6)
    else:
        c = {3: "#7d6a52", 4: "#56666f", 5: "#56666f", 6: "#dfe5e6", 7: WHITE, 8: GOLD}[L]; m.box(0, 0, 0, 1.4 + L * .06, .5, 1.4 + L * .06, "stone" if L > 4 else "brick", "#aca28f" if L > 4 else BRICK, .06, 1.2); [m.stick((x * .55, .4, z * .55), (x * .24, H, z * .24), .085, col=c, n=5) for x in (-1, 1) for z in (-1, 1)]; n = int(H / 1.2); q = lambda y: .55 - .31 * (y - .4) / (H - .4)
        for i in range(n):
            a, b = .4 + (H - .4) * i / n, .4 + (H - .4) * (i + 1) / n
            for r in range(4):
                with m.at(ry=r * 90): m.stick((-q(a), a, q(a)), (q(b), b, q(b)), .05, col=c, n=4)
    R, C = [(1, 1), (1, 2), (1, 3), (2, 3), (2, 4), (3, 4), (3, 5), (4, 5)][L - 1]
    with m.at(0, H, 0, 45): m.box(0, -.15, .05, C * .62 + .2, R * .56 + .15, .12, "paint", DARK if L < 8 else GOLD, .03, 9); [m.box((i - (C - 1) / 2) * .62, j * .56, .18, .48, .44, .16, "paint", "#fff3cf", .03, 9, glow=1) for i in range(C) for j in range(R)]
    m.lamps.append([0, H, 0, 5 + L * .5]); return m, (2, 2)
PLINTH = [("soil", "#a98a5e"), ("plank", TIMBER), ("plank", "#3d7a6c"), ("brick", BRICK), ("brick", "#a8573e"), ("stone", PALE), ("paint", "#6d7780"), ("paint", "#fbf8ef")]
def drum(L):
    m = Model(51); hb = .1 + L * .12; m.box(0, 0, 0, 3.0 + L * .07, hb, 3.0 + L * .07, *PLINTH[L - 1], .05, 1.4); L > 5 and m.box(0, hb - .16, 0, 3.12 + L * .07, .18, 3.12 + L * .07, "paint", {6: KIT1, 7: WHITE, 8: GOLD}[L], .03, 9, vary=0); R = .5 + L * .085
    with m.at(-.2, hb + R, -.1, 25, 90): m.tube(0, -.42, 0, R, .84, R, 16, "paint", KIT2 if L < 8 else GOLD, top=False, vary=0); m.tube(0, .42, 0, R * .97, .02, R * .97, 16, col=WHITE); [m.tube(0, y, 0, R + .05, .14, R + .05, 16, col=GOLD if L > 3 else TIMBER, top=False, gloss=.6) for y in (.33, -.43)]; m.tube(0, .44, 0, R * .5, .01, R * .5, 12, col=KIT1, vary=0)
    [(m.tube(x, hb, z, .4, .55, .4, 10, col="#2f6f8a", top=False), m.tube(x, hb + .5, z, .42, .08, .42, 10, col=WHITE)) for x, z in ((1.15, .95), (1.2, -.9), (-1.2, 1.1))[:L // 2]]; [m.flagpole(q * 1.4, -1.4, 1.8 + L * .35, [KIT1, KIT2][q > 0], hb, 1.0 + .1 * L) for q in ((-1, 1) if L > 2 else (-1,))]; return m, (2, 2)
def stopper(L):
    m = Model(53); hb = .1 + L * .16; m.tube(0, 0, 0, 1.5, hb, 1.4, 12, *PLINTH[L - 1]); L > 5 and m.tube(0, hb - .1, 0, 1.5, .16, 1.5, 12, col={6: KIT1, 7: WHITE, 8: GOLD}[L], vary=0); c = GOLD if L == 8 else None
    with m.at(0, hb, 0, 20, k=.95 + L * .1): m.box(0, 0, 0, .9, .08, .7, "paint", DARK, .03, 9); m.box(0, .06, 0, .62, .8, .16, "paint", c or KIT2, .06, 9, vary=0); m.box(0, .78, 0, .86, .62, .2, "paint", c or KIT1, .08, 9, vary=0); m.ball(0, 1.56, 0, .2, col=c or "#c68a5c", n=8, sy=1.1); m.ball(0, 1.64, -.03, .21, col="#2a1c14", n=8, half=True); [m.stick((q * .42, 1.3, 0), (q * .3, .98, .22), .09, "cloth", c or KIT1, 6) for q in (-1, 1)]
    2 < L < 6 and [m.stick((math.cos(a) * 1.3, hb, math.sin(a) * 1.3), (math.cos(a) * 1.3, hb + .6, math.sin(a) * 1.3), .08, "plank", TIMBER) for a in [i / 9 * 6.2832 for i in range(9)]]; return m, (2, 2)
def keeper(L):
    m = Model(52); m.flat(0, .06, 0, 5.6, 3.6, "lawn" if L > 1 else "wild", "#6f9a3a" if L > 1 else "#9a9a52", 1.4); m.flat(0, .075, .6, 5.0, .13, "paint", WHITE, 3)
    with m.at(0, 0, .6): goal(m, 0, 0, 0, 3.4 + .2 * L, 1.7 + .13 * L, 1.5, r=.07 + .008 * L, col=WHITE if L < 8 else GOLD) if L > 1 else [m.box(q * 1.6, .06, 0, .5, .3, .4, "cloth", [KIT1, KIT2][q > 0], .1, 9, vary=0) for q in (-1, 1)]
    with m.at(0, .08, 1.0, k=1.0 + .07 * L):
        c = "#f2c230"; [m.stick((q * .16, .85, 0), (q * .3, .45, .12), .1, col=DARK, n=6) or m.stick((q * .3, .45, .12), (q * .3, .08, 0), .075, col=c, n=6) for q in (-1, 1)]; m.stick((0, .8, 0), (0, 1.3, .08), .22, "cloth", c, 8); m.ball(0, 1.55, .12, .17, col="#c68a5c", n=8, sy=1.15); m.ball(0, 1.62, .08, .18, col="#2a1c14", n=8, half=True)
        for q in (-1, 1): m.stick((q * .2, 1.25, .08), (q * .62, 1.2, .25), .085, "cloth", c, 6); m.ball(q * .72, 1.22, .3, .14, col=WHITE, n=7)
    L > 2 and [m.box(q * 2.55, 0, -.2, .3, .5 + L * .22, 1.9, *PLINTH[L - 1], .05, 1.4) for q in (-1, 1)]; L > 5 and m.box(0, .5 + L * .22, -1.0, 5.4, .2, .8, "paint", {6: KIT1, 7: WHITE, 8: GOLD}[L], .03, 3, vary=0); return m, (3, 2)
def wall(L, arm=None):
    """One square. arm=None: the post; arm 'x' or 'z': the piece that joins it to the next square."""
    m = Model(20); h = .7 + L * .17; mat, col = [("plank", "#8f6540"), ("tin", "#7fb0b8"), ("plank", CREAM), ("brick", BRICK), ("brick", "#a8573e"), ("stone", PALE), ("paint", "#6d7780"), ("paint", "#fbf8ef")][L - 1]; cap = [None, "#a9b9bf", "#eab03a", "#d0623a", SLATE, KIT1, "#8fd0e8", GOLD][L - 1]; t = .22 + .04 * L; g = dict(gloss=.6, glow=.8 if L == 7 else 0) if L > 6 else {}
    if arm is None: m.box(0, 0, 0, t + .28, h + .25, t + .28, mat, col, .05, 2); cap and m.box(0, h + .22, 0, t + .42, .16, t + .42, "paint", cap, .03, 9, vary=0, **g)
    else: b = lambda y, hh, tt, ma, co, **k: m.box(*((1, y, 0, 1.5, hh, tt) if arm == "x" else (0, y, 1, tt, hh, 1.5)), ma, co, .03, 2, **k); (b(.3, .14, .12, mat, col), b(.68, .14, .12, mat, col)) if L == 1 else (b(0, h, t, mat, col), b(h - .02, .13, t + .14, "paint", cap, vary=0, **g))
    return m, (1, 1)
TOP = dict(statue=3); KINDS = dict(pies=pies, turnstiles=turnstiles, shop=shop, tickets=tickets, scout=scout, vault=vault, changing=changing, training=training, academy=academy, cannon=cannon, sprinkler=sprinkler, statue=statue, tactics=tactics, physio=physio, gate=gate, floodlight=floodlight, drum=drum, stopper=stopper, keeper=keeper, wall=wall)
