"""Small parts the buildings share, and everything that has no levels. Fronts face +z (the sunny side, left on screen)."""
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

def hut(s):
    m = Model(13); yard(m, 3.7, 3.7, "soil", "#b89b6c", .05)
    with m.at(-.15, 0, -.55): m.box(0, .2, 0, 3.0, 2.0, 1.9, "tin", "#f0b429", .05, 1.2); m.box(0, 2.18, 0, 3.12, .12, 2.02, "tin", WHITE, .04, 1.4); [m.box(x, 0, 0, .3, .24, 1.8, "plank", "#8f6540", .02, 9) for x in (-1.1, 1.1)]; m.door(-.8, .2, .8, 1.65, .95, "#2f5f8a", glass=False); m.window(.65, 1.0, .9, .6, .95); m.box(0, 1.85, .97, 3.0, .24, .06, "paint", DARK, .02, 2); m.tube(.9, 2.28, -.4, .11, .6, .11, 8, col=DARK)
    for i in range(4): m.box(.6, .05 + i * .1, 1.35, 1.7, .08, .24, "plank", "#d9a566", .01, 9, ry=4 * i - 5); m.box(.6, .05 + i * .1, 1.05, 1.7, .08, .24, "plank", "#d9a566", .01, 9, ry=-3 * i)
    cone(m, -1.5, 1.4); cone(m, -1.1, 1.6); 
    with m.at(-.7, 0, 1.0, 25): m.box(0, .32, 0, .5, .3, .75, "paint", "#3e7a52", .08, 9); m.ball(0, .16, .52, .17, col="#23282e", n=8); [m.stick((x, .5, -.3), (x, .55, -.85), .03, "plank", TIMBER) for x in (-.18, .18)]; m.ball(0, .55, 0, .28, "soil", "#a08050", 8, .5, .3)
    if s > 1: m.stick((1.6, 0, -1.5), (1.6, 3.4, -1.5), .06, col=DARK); m.box(1.45, 3.3, -1.4, .5, .3, .2, "paint", "#fff3cf", .03, 9, glow=1)
    return m, (2, 2)

def mural(s):
    m = Model(56); m.box(0, 0, 0, 5.6, 2.6, .5, "brick", BRICK, .05, 1.2); m.box(0, 2.58, 0, 5.8, .16, .7, "stone", STONE, .04, 2)
    with m.at(0, 0, .26): m.box(0, .2, 0, 5.2, 2.2, .04, "paint", KIT2, .01, 9, vary=0); [m.box(-2.2 + i * 1.1, .2, .02, .5, 2.2, .04, "paint", KIT1, .01, 9, vary=0) for i in range(5)]; m.box(0, .7, .05, 4.0, 1.0, .04, "paint", DARK, .01, 9); m.sign("UP THE CLUB", 0, .75, 3.9, .9, .02, back=None)
    m.planter(-1.6, .7, 1.8, .4); m.planter(1.6, .7, 1.8, .4); return m, (3, 1)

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
ALL = dict(lamp=lamp, mural=mural, fence=fence, hut=hut, flag=flag, skip=skip, scrap=scrap, allotment=allotment, rocks=rocks, terrace=terrace)
STAGES = dict(fence=2, hut=2)
