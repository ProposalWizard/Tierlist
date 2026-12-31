"""The club on the workbench: every building is a real thing somebody left in a shed, with a little door cut in it.
The higher the level, the better the thing and the better what it stands on:
1 a bit of card · 2 a plank · 3 two planks · 4 an old book · 5 two books · 6 a painted tin · 7 slate · 8 black lacquer and brass. Fronts face +z."""
import math
import numpy as np
from kit import Model, KIT1, KIT2
from things import CREAM, WHITE, TIMBER, DARK, STEEL, GOLD, goal
CARD, INK, BRASS = "#c39a63", "#1d2230", "#d9a441"
COVER = ["#2f5d4a", "#8c3b32", "#28456b", "#b98a2f"]
def book(m, w, h, d, col, y=0, ry=0, x=0, z=0):
    """Lying flat, spine to the left, pages showing on the two sides you see."""
    with m.at(x, y, z, ry): t = h * .16; m.box(0, 0, 0, w, t, d, "cloth", col, .03, 3); m.box(.06, t, 0, w - .22, h - 2 * t, d - .24, "plank", "#efe3c4", 0, 3); m.box(0, h - t, 0, w, t, d, "cloth", col, .03, 3); m.box(-w / 2 + .06, 0, 0, .12, h, d, "cloth", col, .05, 3); [m.box(-w / 2 + .3 + a, h - .01, 0, .05, .02, d, "paint", BRASS, 0, 9, gloss=.9) for a in (0, .12)]
def base(m, w, d, L, seed=0):
    """What it stands on. Gives back the height of its top."""
    if L == 1: m.poly([(x * w * .49 + .1 * math.sin(i * 2.7 + seed), z * d * .49 + .1 * math.cos(i * 1.9)) for i, (x, z) in enumerate([(-1, -.96), (-.2, -1), (.95, -.94), (1, .1), (.94, 1), (-.1, .95), (-.97, .98), (-1, .2)])], 0, .07, "cloth", CARD); return .07
    if L == 2: m.box(0, 0, 0, w, .16, d, "plank", "#c89b62", .04, 3); return .16
    if L == 3: m.box(-w * .02, 0, 0, w * .98, .16, d, "plank", "#b98955", .04, 3); m.box(0, .16, 0, w * .9, .16, d * .92, "plank", "#d8ab70", .04, 3); [m.tube(a * w * .4, .32, b * d * .41, .08, .03, .08, 6, col=STEEL, gloss=1) for a in (-1, 1) for b in (-1, 1)]; return .32
    if L == 4: book(m, w * .98, .55, d * .96, COVER[seed % 4]); return .55
    if L == 5: book(m, w, .55, d * .98, COVER[(seed + 1) % 4]); book(m, w * .94, .45, d * .9, COVER[(seed + 2) % 4], .55, 4); return 1.0
    if L == 6: m.box(0, 0, 0, w * .98, .8, d * .98, "paint", KIT1, .16, 3, gloss=.55, vary=0); m.box(0, .5, 0, w, .3, d, "paint", KIT2, .1, 3, gloss=.55, vary=0); m.flat(0, .805, 0, w * .92, d * .92, "paint", "#efe2c2", 3); return .81
    if L == 7: m.box(0, 0, 0, w, .3, d, "slate", "#5b6470", .06, 3); m.box(0, .3, 0, w * .9, .55, d * .9, "stone", "#f3efe6", .08, 3); m.box(0, .85, 0, w * .96, .12, d * .96, "stone", "#fbf8f0", .05, 3); return .97
    m.box(0, 0, 0, w, .22, d, "paint", BRASS, .06, 3, gloss=.95); m.box(0, .22, 0, w * .96, .75, d * .96, "paint", INK, .1, 3, gloss=.7); m.box(0, .97, 0, w * .98, .14, d * .98, "paint", BRASS, .05, 3, gloss=.95); m.flat(0, 1.112, 0, w * .9, d * .9, "cloth", KIT1, 3, vary=0); return 1.12
def door(m, x, y, z, ry=0, k=1., L=3):
    """A door somebody small cut and painted, with a light on inside and a step."""
    with m.at(x, y, z, ry, k=k): m.box(0, 0, -.05, .98, 1.55, .16, "plank", CREAM if L < 7 else BRASS, .04, 3); m.box(0, 0, .02, .74, 1.36, .14, "paint", KIT1, .03, 3, vary=0, gloss=.35); m.box(0, .86, .07, .5, .36, .06, "paint", "#ffdf9a", .02, 3, glow=1); m.ball(.25, .66, .12, .06, col=BRASS, n=6, gloss=1); m.box(0, -.02, .3, 1.1, .12, .5, "plank", TIMBER, .03, 3)
    m.shut(x, y, z + .1, .8 * k, 1.4 * k, ry)
def glim(m, x, y, z, ry=0, r=.26):
    """A lit porthole."""
    with m.at(x, y, z, ry, 90): m.tube(0, -.05, 0, r * 1.35, .1, r * 1.3, 12, col=BRASS, gloss=.9); m.tube(0, .03, 0, r, .04, r, 12, col="#ffe2a0", glow=1)
def ladder(m, x, z, h, y=0, ry=0, lean=14, w=.5):
    with m.at(x, y, z, ry, -lean): [m.stick((s * w / 2, 0, 0), (s * w / 2, h, 0), .05, "plank", "#d3a56b", 5) for s in (-1, 1)]; [m.stick((-w / 2, .25 + i * .34, 0), (w / 2, .25 + i * .34, 0), .035, "plank", "#e2bb84", 4) for i in range(int((h - .3) / .34))]
def bunting(m, a, b, n=6, sag=.35):
    a, b = np.array(a, float), np.array(b, float); q = lambda t: a + (b - a) * t - [0, sag * 4 * t * (1 - t), 0]
    for i in range(n): m.stick(q(i / n), q((i + 1) / n), .02, "cloth", "#f3e9d2", 3)
    d = b - a; ry = math.degrees(math.atan2(-d[2], d[0]))
    for i in range(n):
        p = q((i + .5) / n)
        with m.at(*p, ry): m.add([(-.17, 0, 0), (.17, 0, 0), (0, -.42, .02)] * 2, [(0, 0, 1)] * 3 + [(0, 0, -1)] * 3, [(0, 0), (1, 0), (.5, 1)] * 2, [(0, 2, 1), (3, 4, 5)], "cloth", [KIT1, KIT2, BRASS][i % 3], vary=0)
def pin(m, x, z, h, y=0, col=KIT1): m.stick((x, y, z), (x, y + h, z), .045, col=STEEL, n=6, gloss=1); m.ball(x, y + h, z, .16, col=col, n=8, gloss=.8, vary=0)
def flag(m, x, z, h, y=0, col=KIT1): m.flagpole(x, z, h, col, y, 1.0)
def pencil(m, x, z, h, col, r=.13, y=0): m.tube(x, y, z, r, h * .84, r, 6, col=col, top=False, gloss=.4, vary=0 if col in (KIT1, KIT2) else .05); m.tube(x, y + h * .84, z, r, h * .13, r * .25, 6, "plank", "#e8c795", top=False); m.tube(x, y + h * .96, z, r * .3, h * .05, .005, 5, col="#2b2b30", top=False)
def reel(m, x, y, z, r, h, col): m.tube(x, y, z, r, h * .18, r, 14, "plank", "#dcb47c"); m.tube(x, y + h * .18, z, r * .72, h * .64, r * .72, 14, "cloth", col, top=False, vary=0); m.tube(x, y + h * .82, z, r, h * .18, r, 14, "plank", "#dcb47c")
def coins(m, x, z, y, n, r=.36): [m.tube(x + .04 * math.sin(i * 2.3), y + i * .1, z + .04 * math.cos(i * 1.7), r, .09, r, 12, col=BRASS, gloss=.95) for i in range(n)]
def fairy(m, w, d, y, L):  # little bulbs round the better places
    if L < 5: return
    n = 3 if L < 7 else 4
    for i in range(n + 1): m.ball(-w / 2 + w * i / n, y + .08, d / 2, .1, col="#ffe7a8", n=6, glow=1); m.ball(w / 2, y + .08, -d / 2 + d * i / n, .1, col="#ffe7a8", n=6, glow=1)

def pies(L):
    m = Model(3); h = base(m, 5.5, 5.3, L, 0); fairy(m, 5.0, 4.8, h, L)
    if L < 3: m.thing("croissant", -.1, h, -.6, 4.0 + L * .5, 14); door(m, .55, h, .28 + L * .1, 14, .75, L); m.thing("can", -1.9, h, 1.5, 1.9) if L == 2 else m.pie(-1.5, h, 1.5, .5)
    elif L == 3: m.pie(-.1, h, -.3, 1.75); door(m, .65, h, 1.3, 24, .8, L); m.thing("can", 2.0, h, -1.3, 2.3, 30)
    elif L == 4: m.thing("kettle", -.6, h, -.8, 3.9, 24); door(m, -.1, h, .72, 20, .85, L); m.pie(1.6, h, 1.4, .72)
    elif L == 5: m.thing("cake", 0, h, -.4, 4.6, 10); door(m, .9, h, 1.75, 24, .85, L); m.pie(-1.7, h, 1.7, .55)
    elif L == 6: m.thing("cake", .3, h, .3, 4.4, 10); m.thing("kettle", -1.0, h, -1.4, 4.2, 30); door(m, 1.2, h, 2.25, 26, .85, L)
    elif L == 7: m.thing("gateau", 0, h, 0, 5.2, 0); door(m, .95, h, 2.35, 22, .9, L); m.thing("can", -2.2, h, -2.0, 3.2)
    else: m.tube(0, h, 0, 1.0, .5, .7, 16, col=BRASS, gloss=.95); m.tube(0, h + .5, 0, .6, .5, 2.5, 20, col=BRASS, gloss=.95); m.thing("gateau", 0, h + 1.0, 0, 5.0, 0); m.thing("can", -2.1, h, 1.9, 2.4); door(m, 1.6, h, 2.0, 30, .8, L); m.thing("croissant", .3, h + 2.35, -.2, 1.8, 40)
    if L > 2: bunting(m, (-2.5, h + 1.9, 2.5), (2.5, h + 1.9, 2.5), 7, .3); [pin(m, s * 2.5, 2.5, 1.9, h) for s in (-1, 1)]
    return m, (3, 3)
def arms(m, x, z, y, L):  # a peg turnstile
    m.tube(x, y, z, .16, .85, .12, 8, "plank", "#e2bb84"); [m.stick((x, y + .72, z), (x + math.cos(a) * .55, y + .72, z + math.sin(a) * .55), .055, col=KIT1 if L < 8 else BRASS, n=6) for a in (.4, 2.5, 4.6)]
def turnstiles(L):
    m = Model(5); h = base(m, 5.6, 5.4, L, 1); fairy(m, 5.1, 4.9, h, L)
    if L < 3: m.thing("trap", 0, h, -.5, 3.8 + L * .5, 90 if L == 2 else 24); arms(m, 1.7, 1.8, h, L); arms(m, .3, 2.0, h, L)
    elif L < 5: m.thing("clock", 0, h, -.5, 3.6 + (L - 3) * .7, 22); door(m, .9, h, .55, 22, .8, L); [arms(m, x, 1.9, h, L) for x in (-1.6, -.4)]
    elif L == 5: m.thing("mantel", 0, h, -.5, 5.0, 14); door(m, .9, h, .55, 14, .85, L); [arms(m, x, 1.8, h, L) for x in (-1.6, -.4, 2.1)]
    elif L == 6: m.thing("mantel", 0, h, -.9, 5.2, 12); m.thing("watch", -.1, h + 2.15, -1.0, 2.6, 16); door(m, .9, h, .25, 12, .85, L); [arms(m, x, 1.7, h, L) for x in (-1.6, -.4, 2.0)]
    elif L == 7: m.thing("tallclock", -.2, h, -.6, 7.0, 25); m.thing("clock", 1.7, h, .3, 2.2, 30); door(m, .2, h, .32, 25, .9, L); [arms(m, x, 1.9, h, L) for x in (-1.8, -.6)]
    else: [m.thing("tallclock", s * 1.9, h, -1.0, 6.8, 20) for s in (-1, 1)]; m.thing("mantel", 0, h + 3.6, -1.1, 3.6, 10); m.box(0, h + 3.4, -1.1, 4.8, .22, 1.3, "paint", INK, .05, 3, gloss=.7); door(m, 0, h, -.7, 0, 1.15, L); [arms(m, x, 1.6, h, L) for x in (-1.6, 0, 1.6)]
    L > 2 and flag(m, -2.4, -2.2, 3.0 + L * .3, h); return m, (3, 3)
def shop(L):
    m = Model(7); h = base(m, 7.4, 7.0, L, 2); fairy(m, 6.9, 6.5, h, L); name = ["boot1", "boot1", "boot2", "boot2", "boot3", "boot3", "boot4", "boot4"][L - 1]; y = h
    if L == 2: m.thing("crate", 0, h, -.8, 5.2, 0, WHITE); y = h + 1.6
    if L in (4, 5): m.thing("case", 0, h, -1.0, 5.2, 0, WHITE, -90); y = h + 1.7
    if L == 6: m.box(0, h, -.6, 5.6, 1.5, 3.6, "paint", KIT2, .06, 3, vary=0); m.box(0, h + 1.2, -.6, 5.75, .4, 3.75, "paint", KIT1, .05, 3, vary=0, gloss=.4); y = h + 1.6
    if L == 8: m.box(0, h, -.6, 5.2, 1.7, 3.6, "paint", INK, .08, 3, gloss=.8); m.box(0, h + 1.7, -.6, 5.5, .16, 3.9, "paint", BRASS, .04, 3, gloss=.95); y = h + 1.86
    col = [WHITE, KIT1, KIT1, "#8a5230", KIT1, KIT1, KIT1, BRASS][L - 1]; m.thing(name, 0, y, -.6, [5.2, 5.0, 6.4, 5.8, 6.0, 6.2, 7.0, 6.4][L - 1], 0, col, shine=1. if L == 8 else None)
    if L == 7: m.thing("boot4", 1.7, y, 2.3, 3.4, 20, KIT2)
    door(m, -1.0 if L < 8 else 0, h, {2: .75, 4: .9, 5: .9, 6: 1.3, 8: 1.3}.get(L, 1.9), 0, 1.0, L); [m.box(x, h, 2.8, .1, 1.5, .1, "plank", "#e2bb84", .02, 9) for x in (.4, 3.0)]; m.stick((.4, h + 1.45, 2.8), (3.0, h + 1.45, 2.8), .035, "cloth", "#f3e9d2")
    for i in range(3): x = .85 + i * .85; c = [KIT1, KIT2, KIT1][i]; m.box(x, h + .75, 2.8, .5, .62, .06, "cloth", c, .02, 3, vary=0); [m.box(x + s * .33, h + 1.05, 2.8, .26, .3, .06, "cloth", c, .02, 3, vary=0, rz=s * -20) for s in (-1, 1)]
    return m, (4, 4)
def stub(m, x, y, z, k, ry=20, col="#f0c95a"): 
    with m.at(x, y, z, ry, -8, k=k): m.box(0, 0, 0, 2.2, 1.1, .08, "paint", col, .02, 3); m.box(-.62, .08, .02, .05, .94, .08, "paint", KIT1, .0, 9, vary=0); [m.box(.3, .26 + i * .26, .02, [.9, 1.2, .7][i], .1, .08, "paint", KIT1, 0, 9, vary=0) for i in range(3)]
def tickets(L):
    m = Model(9); h = base(m, 5.4, 5.3, L, 3); fairy(m, 4.9, 4.8, h, L)
    if L == 1: m.thing("oiltin", -.2, h, -.4, 3.2, 28); door(m, .4, h, .62, 28, .75, L); coins(m, 1.7, 1.4, h, 3)
    elif L == 2: m.thing("bucket", -.2, h, -.5, 3.6, 10); door(m, .5, h, .75, 20, .8, L); coins(m, -1.8, 1.6, h, 4); coins(m, 1.9, 1.2, h, 6)
    elif L == 3: m.thing("box", 0, h, -.6, 4.4, 16); door(m, .7, h, 1.55, 16, .9, L); coins(m, -1.9, 1.7, h, 6); stub(m, -.4, h + 2.75, -.8, 1.0)
    else:
        k = [4.0, 4.2, 4.5, 4.8, 5.2][L - 4]; m.thing("till", -.1, h, -.4, k, 18, "#ffd88a" if L == 8 else WHITE); door(m, 1.9, h, 1.6, 30, .75, L); [coins(m, -2.0 + i * .62, 2.0, h, 2 + (i * 3 + L) % 6, .3) for i in range(2 + L // 3)]; stub(m, .2, h + k * .93, -1.0, .8 + .06 * L, 18)
    L > 2 and flag(m, 2.4, -2.3, 2.4 + L * .3, h, KIT2); return m, (3, 3)
def scout(L):
    m = Model(11); h = base(m, 5.4, 5.3, L, 1); fairy(m, 4.9, 4.8, h, L)
    if L == 1: m.thing("crate", 0, h, -.3, 3.6, 20); y = h + 1.45; m.thing("field", 0, y, -.3, 3.0, 40)
    elif L == 2: m.thing("barrel", 0, h, -.3, 2.8, 0); y = h + 2.8; m.thing("field", 0, y, -.2, 3.2, 40); door(m, .45, h, .95, 24, .75, L)
    elif L == 3: [book(m, 3.4 - .2 * i, .5, 2.6, COVER[(i + 1) % 4], h + .5 * i, [6, -8, 12, -4, 8][i], 0, -.4) for i in range(5)]; y = h + 2.5; m.thing("field", 0, y, -.3, 3.6, 40)
    elif L == 4: m.thing("barrel", 0, h, -.4, 3.3, 0); y = h + 3.3; m.thing("glasses", 0, y, -.3, 3.7, 40); door(m, .6, h, 1.05, 26, .85, L)
    elif L == 5: m.thing("radio", 0, h, -.4, 4.6, 14); y = h; m.thing("glasses", -.2, h + 2.5, -.7, 3.0, 40)
    elif L == 6: m.thing("case", 0, h, -.6, 4.4, 14); y = h + 3.6; m.thing("camera", 0, y, -.5, 3.8, 24); door(m, .8, h, .35, 14, .9, L)
    elif L == 7: m.box(0, h, -.4, 2.4, 1.6, 2.4, "stone", "#f3efe6", .08, 3); y = h + 1.6; m.thing("cine", 0, y, -.4, 4.4, 34); door(m, .5, h, .84, 0, .9, L)
    else: m.box(0, h, -.4, 2.6, 1.7, 2.6, "paint", INK, .1, 3, gloss=.7); m.box(0, h + 1.7, -.4, 2.9, .16, 2.9, "paint", BRASS, .05, 3, gloss=.95); y = h + 1.86; m.thing("cine", 0, y, -.4, 4.2, 34, "#ffe2a4"); door(m, .6, h, .94, 0, .95, L); m.stick((-1.6, h, -1.8), (-1.6, h + 7.4, -1.8), .06, col=STEEL, n=6, gloss=1); m.thing("jet", -1.2, h + 7.2, -1.5, 3.4, 40, rx=-12)
    L > 1 and L != 5 and ladder(m, -1.5, 1.35, max(2.0, y - h + .3), h, 0, 10); return m, (3, 3)
def academy(L):
    m = Model(15); h = base(m, 9.2, 8.8, L, 2); fairy(m, 8.7, 8.3, h, L)
    if L < 3: m.thing("chair", -1.4, h, -1.0, 5.4 + L * .4, 24); m.thing("note", 1.8, h, 1.2, 3.6, -14); L == 2 and m.thing("chair", 2.2, h, -2.2, 4.4, -10, "#ffd0b0")
    elif L == 3: m.thing("desk", 0, h, -1.0, 6.4, 0); m.thing("chair", 1.2, h, 2.0, 3.6, 170); door(m, -1.2, h, .9, 0, 1.0, L)
    else:
        m.thing("desk", 0, h, -1.0, 6.2 + .15 * L, 0); t = h + (6.2 + .15 * L) * .985; y = h
        with m.at(0, h, -1.0): m.box(0, 0, 0, 4.2, 2.6, 2.6, "plank" if L < 6 else "paint", CREAM if L < 6 else (KIT2 if L < 8 else INK), .05, 3, gloss=.3 if L > 6 else 0, vary=0); door(m, -.9, 0, 1.33, 0, 1.15, L); [glim(m, x, 1.5, 1.32, 0, .34) for x in (.5, 1.5)]; [glim(m, 2.12, 1.5, z, 90, .34) for z in (-.6, .6)]
        m.thing("books", 0, t, -1.6, 4.0, 0); L > 4 and m.thing("chalk", 3.0, h, 2.0, 3.0 + .2 * L, 24); L > 5 and m.thing("note", -2.9, h, 2.2, 2.6, 12); L > 6 and m.thing("tv", .6, t + 1.7, -1.5, 2.4, 14); L > 7 and [m.thing("vase", x, t, -.2, 1.6) for x in (-2, 2)]; L < 5 and m.thing("chair", 2.6, h, 2.2, 2.6, 200)
    [pencil(m, -3.9 + i * .5, 3.8, 1.6 + .3 * (i % 3), [KIT1, BRASS, KIT2, "#3f7fb5"][i % 4], .15, h) for i in range(min(8, 2 + L))]; flag(m, 4.0, -3.8, 3.6 + L * .3, h); return m, (5, 5)
def vault(L):
    m = Model(13); h = base(m, 5.5, 5.3, L, 3); fairy(m, 5.0, 4.8, h, L); cup = lambda x, z, k, y=h, t=WHITE: m.thing("goblet", x, y, z, k, 20, t)
    if L == 1: m.thing("basket", 0, h, -.2, 4.2, 16); cup(-.3, -.2, 2.0, h + .2)
    elif L == 2: m.thing("toolbox", 0, h, -.4, 4.2, 16); cup(1.8, 1.7, 1.4)
    elif L == 3: m.thing("toolbox", 0, h, -.5, 4.6, 16); m.thing("vase", -1.8, h, 1.6, 2.2); cup(1.9, 1.7, 1.5)
    elif L == 4: m.thing("tools", 0, h, -.6, 4.4, 12); cup(1.9, 1.8, 1.5); cup(-1.9, 1.8, 1.9)
    elif L == 5: m.thing("chest", 0, h, -.5, 5.0, 14); m.thing("vase", 2.0, h, 1.7, 2.4); cup(-1.9, 1.8, 1.8); cup(0, -.6, 2.2, h + 3.2)
    elif L == 6: m.thing("chest", 0, h, -.7, 5.2, 14); cup(0, -.9, 3.0, h + 3.35); [m.thing("vase", s * 2.0, h, 1.8, 2.4) for s in (-1, 1)]
    elif L == 7: m.thing("chest", 0, h, -.7, 5.0, 10); cup(0, -.9, 4.0, h + 3.2); [m.thing("lion", s * 1.8, h, 1.6, 2.2, 14) for s in (-1, 1)]
    else: m.box(0, h, -.3, 3.0, 1.6, 3.0, "stone", "#f3efe6", .1, 3); m.box(0, h + 1.6, -.3, 3.3, .2, 3.3, "paint", BRASS, .05, 3, gloss=.95); cup(0, -.3, 6.4, h + 1.8, "#ffe6a8"); [m.thing("lion", s * 1.9, h, 1.8, 2.4, 14, "#ffdf90") for s in (-1, 1)]
    L < 8 and door(m, .95, h, [1.5, .98, .95, .7, 1.05, .9, .85][L - 1], [16, 16, 16, 12, 14, 14, 10][L - 1], .72, L); L == 8 and door(m, 0, h, 1.3, 0, .9, L); return m, (3, 3)
def changing(L):
    m = Model(8); h = base(m, 7.3, 7.0, L, 1); fairy(m, 6.8, 6.5, h, L)
    if L < 3: m.thing("wellies", -1.0, h, -.8, 4.8 + .4 * L, 24, WHITE); door(m, -.75, h, .85, 24, .85, L); L == 2 and m.thing("basket", 1.9, h, 1.4, 3.2, 20)
    else:
        n = 1 if L < 5 else 2; k = 5.6 + L * .35; [m.thing("shelf", (i - (n - 1) / 2) * k * .66 - (.9 if n == 1 else 0), h, -1.7, k, 0, [WHITE, "#e7c79c", "#d9b487", WHITE, "#c8d6e2", "#ffd890"][L - 3]) for i in range(n)]
        for i in range(n * 3): x = (i - (n * 3 - 1) / 2) * k * .2 - (.9 if n == 1 else 0); [m.box(x, h + k * q, -.95, .62, .8, .1, "cloth", [KIT1, KIT2][(i + j) % 2], .03, 3, vary=0) for j, q in enumerate((.2, .48))]
        m.thing("wellies", 2.4 if n == 1 else 0, h, 1.6, 2.6, 24); m.thing("basket", -2.0, h, 1.6, 2.8, 12); L > 5 and m.thing("mirror", 2.9, h, 1.2, 3.6, 34); L > 6 and m.thing("bike", -2.9, h, 1.2, 3.0, 60); door(m, 2.4 if n == 1 else 1.6, h, -.4 if n == 1 else .1, 0, .95, L) if n == 1 else None
        m.shut(0, h, -.9, k * .5, 2.0)
    m.stick((-3.3, h + 2.4, 2.9), (3.3, h + 2.4, 2.9), .03, "cloth", "#f3e9d2", 4); [m.stick((x, h, 2.9), (x, h + 2.5, 2.9), .07, "plank", "#e2bb84", 5) for x in (-3.3, 3.3)]
    for i in range(4): x = -2.4 + i * 1.6; c = [KIT1, KIT2][i % 2]; m.box(x, h + 1.5, 2.9, .6, .8, .06, "cloth", c, .02, 3, vary=0); [m.box(x + s * .4, h + 1.95, 2.9, .3, .34, .06, "cloth", c, .02, 3, vary=0, rz=s * -20) for s in (-1, 1)]
    return m, (4, 4)
def training(L):
    m = Model(12); h = base(m, 9.4, 9.2, L, 0) if L > 1 else 0; m.box(0, h, 0, 8.8, .12, 8.6, "cloth", "#5d9440", .04, 1.5); y = h + .13; ln = lambda x, z, w, d: m.flat(x, y, z, w, d, "paint", "#fbfbf2", 4, vary=0)
    [m.flat(-3.85 + i * 2.2, y - .005, 0, 1.1, 8.4, "cloth", "#6da44b", 3, vary=0) for i in range(4)]; [ln(0, s * 4.0, 8.2, .11) or ln(s * 4.1, 0, .11, 8.0) for s in (-1, 1)]; ln(0, 0, 8.2, .1)
    with m.at(0, y, -3.3): goal(m, 0, 0, 0, 3.0, 1.7, 1.0, r=.08, col=WHITE if L < 8 else BRASS)
    m.thing("worn" if L < 4 else "ball", -2.7, y, 2.6, 1.5 + .17 * L, 40, WHITE if L < 7 else "#ffffff"); [pencil(m, -.6 + i * .95, .9 + (i % 2) * .5, 1.9, [KIT1, BRASS, "#3f7fb5", KIT2][i % 4], .15, y) for i in range(min(5, 2 + L // 2))]
    L > 1 and m.thing("tyre", 2.9, y, 2.7, 1.9 + .1 * L, 0, rx=-90, z=2.7 + .0) if False else None
    L > 1 and m.thing("tyre", 3.0, y + .02, -2.4, 2.4, 34); L > 2 and m.thing("spray", 3.4, y, 3.4, 2.4); L > 3 and m.thing("chalk", -3.4, y, -2.6, 2.8, 30); L > 4 and m.thing("horn", 3.2, y, .4, 2.0, -40); L > 5 and [m.thing("lamp", s * 3.9, y, -3.9, 5.6, s * -30 + 10) for s in (-1, 1)]; L > 6 and m.thing("stereo", -3.0, y, -.4, 2.4, 60); L > 7 and m.thing("vase", 0, y, 3.4, 1.8)
    m.shut(0, y, -2.8, 2.6, 1.5); return m, (5, 5)
def cannon(L):
    m = Model(14); h = base(m, 3.6, 3.6, L, 2)
    if L > 4: r = [.5, .9, 1.4, 1.6][L - 5]; m.tube(0, h, 0, 1.6, r, 1.45, 16, "paint", [KIT2, KIT1, WHITE, INK][L - 5], gloss=.5, vary=0); m.tube(0, h + r, 0, 1.62, .14, 1.62, 16, col=BRASS, gloss=.95); h += r + .14; door(m, .7, h - r - .14, 1.42, 26, min(.9, r * .6), L) if L > 6 else None
    m.thing("cannon", -.05, h - .02, 0, 3.4 + .16 * L, 35, [WHITE, WHITE, "#d8c8b0", WHITE, WHITE, WHITE, WHITE, "#ffd98c"][L - 1], shine=None if L < 8 else 1.); [m.thing("worn", x, h, z, .62) for x, z in ((1.05, 1.0), (.55, 1.3), (1.25, .45))[:1 + L // 3]]; m.shut(1.1, 0, 1.55, 1.2, .8, 35); return m, (2, 2)
def sprinkler(L):
    m = Model(50); h = base(m, 3.4, 3.4, L, 1); water = lambda r, y: m.tube(0, y, 0, r, .04, r, 14, col="#6fc4de", gloss=1)
    if L < 3: m.thing("can2", 0, h, 0, 2.9 + .2 * L, 40)
    elif L < 5: m.thing("bucket", 0, h, 0, 2.6 + .2 * (L - 3), 20); water(.78, h + 1.6); m.thing("spinner", 0, h + 1.65, 0, 1.6, 30)
    elif L < 7: m.thing("hose", -.2, h, -.5, 3.2, 40); m.thing("spinner", .3, h, .8, 2.2 + .3 * (L - 5), 40)
    else: m.tube(0, h, 0, 1.4, .5, 1.5, 16, "paint", WHITE if L == 7 else BRASS, gloss=.8); water(1.35, h + .5); m.thing("vase", 0, h + .4, 0, 2.6 + (L - 7) * .8); m.thing("spinner", 0, h + 2.9 + (L - 7) * .8, 0, 1.8, 30)
    return m, (2, 2)
def floodlight(L):
    m = Model(17); h = base(m, 2.9, 2.9, L, 3); H = [2.6, 3.4, 4.6, 5.2, 5.8, 6.4, 7.0, 7.8][L - 1]
    if L == 1: reel(m, 0, h, 0, .8, 1.2, KIT1); m.tube(0, h + 1.1, 0, .3, .6, .34, 12, col=BRASS, gloss=.95); m.ball(0, h + 2.25, 0, .72, col="#ffe9b0", n=12, glow=1)
    elif L == 2: m.thing("oil", 0, h, 0, 3.8); m.ball(0, h + 2.3, 0, .26, col="#fff0c0", n=8, glow=1)
    else:
        n = 1 if L < 5 else 2 if L < 7 else 3; [m.thing("lamp", .75 * math.sin(a), h, .75 * math.cos(a) if n > 1 else 0, H * (1 if i == 0 else .86), 45 + [0, 150, -110][i], "#ffd36a" if L == 8 else WHITE) for i, a in enumerate((.8, 3.6, -1.3)[:n])]
    m.lamps.append([0, h + H * .85, 0, 5 + L * .5]); return m, (2, 2)
def keeper(L):
    m = Model(52); h = base(m, 5.6, 3.7, L, 0) if L > 1 else 0; m.box(0, h, 0, 5.4, .1, 3.5, "cloth", "#5d9440", .03, 2); h += .1; m.flat(0, h + .01, .9, 5.0, .12, "paint", WHITE, 3)
    with m.at(0, h, -.3): goal(m, 0, 0, 0, 3.8 + .12 * L, 1.9 + .16 * L, 1.2, r=.09, col=WHITE if L < 8 else BRASS) if L > 1 else [pencil(m, q * 1.7, 0, 2.2, KIT1, .15) for q in (-1, 1)]
    who, k, t = [("duck", 1.9, WHITE), ("duck", 2.3, WHITE), ("cat", 2.6, WHITE), ("gnome", 3.0, WHITE), ("gnome", 3.4, WHITE), ("bull", 2.7, WHITE), ("lion", 3.1, WHITE), ("lion", 3.6, "#ffd98c")][L - 1]; m.thing(who, 0, h, .5, k, 12, t); L > 2 and m.thing("gloves", 2.0, h, 1.0, 1.6, 20)
    return m, (3, 2)
def statue(L):
    m = Model(19); t = min(3, L); h = base(m, 3.6, 3.6, [2, 5, 8][t - 1], 1)
    if t == 1: m.tube(0, h, 0, 1.0, .5, .9, 14, "stone", "#d8cfbd"); m.thing("duck", 0, h + .5, 0, 2.6, 40)
    elif t == 2: m.box(0, h, 0, 1.8, 1.2, 1.8, "stone", "#efe9dc", .08, 3); m.thing("bust", 0, h + 1.2, 0, 3.8, 40)
    else: m.box(0, h, 0, 2.2, 1.7, 2.2, "stone", "#f6f1e6", .08, 3); m.thing("horse", 0, h + 1.7, 0, 5.0, 40, "#ffcf6a", shine=1.)
    m.box(0, h + .3, 1.0 if t < 3 else 1.12, .8, .4, .06, "paint", BRASS, .02, 9, gloss=.9); return m, (2, 2)
def wall(L, arm=None):
    """One square. arm=None: the post; arm 'x' or 'z': what joins it to the next square: matches, lolly sticks, pencils, dominoes, books, a painted tin strip, a steel rule, brass."""
    m = Model(20); h = .8 + L * .16
    if arm is None:
        if L < 4: pencil(m, 0, 0, h + .5, [CREAM, "#e2bb84", KIT1][L - 1], .2)
        elif L < 6: reel(m, 0, 0, 0, .4, h + .25, KIT1 if L == 4 else BRASS)
        else: m.tube(0, 0, 0, .34, h + .2, .34, 10, col=[KIT1, STEEL, INK][L - 6], gloss=.8, vary=0); m.ball(0, h + .42, 0, .3, col=BRASS, n=8, gloss=.95)
        return m, (1, 1)
    def bar(o, y, w, hh, t, mat, col, **k): m.box(*((o, y, 0, w, hh, t) if arm == "x" else (0, y, o, t, hh, w)), mat, col, .03, 3, **k)
    if L == 1: [bar(1, y, 1.8, .14, .14, "plank", "#e2c08a") for y in (.35, .75)]; [m.ball(*((1.9, y + .07, 0) if arm == "x" else (0, y + .07, 1.9)), .13, col="#c8362b", n=6) for y in (.35, .75)]
    elif L == 2: [bar(.35 + i * .33, 0, .3, h + .1 * (i % 2), .1, "plank", ["#e6c48e", "#d8b27a"][i % 2]) for i in range(5)]
    elif L == 3: [pencil(m, *((x, 0) if arm == "x" else (0, x)), h + .12 * (i % 2), [KIT1, "#e8b93c", "#3f7fb5", KIT2][i % 4], .16) for i, x in enumerate((.4, .72, 1.04, 1.36, 1.66))]
    elif L == 4:
        for i in range(2): o = .62 + i * .78; bar(o, 0, .72, h, .22, "paint", "#1c1e24", gloss=.6); bar(o, h * .48, .66, .05, .25, "paint", "#f4efe2"); [bar(o + a * .16, y, .1, .1, .26, "paint", "#f4efe2") for a, y in ((-1, .2), (1, .45), (0, h * .62), (-1, h * .8), (1, h * .8))]
    elif L == 5: [bar(.42 + i * .3, 0, .27, h * [1, .86, .94, 1.05, .9][i], .5, "cloth", (COVER + [CREAM])[i]) for i in range(5)]
    elif L == 6: bar(1, 0, 1.7, h, .26, "paint", KIT1, gloss=.55, vary=0); bar(1, h - .32, 1.72, .22, .3, "paint", KIT2, gloss=.55, vary=0)
    elif L == 7: bar(1, 0, 1.75, h, .12, "paint", "#c9d1d6", gloss=1); [bar(.25 + i * .15, h - (.4 if i % 5 == 0 else .22), .03, .4 if i % 5 == 0 else .22, .15, "paint", "#20262c") for i in range(11)]
    else: bar(1, 0, 1.7, .3, .4, "paint", INK, gloss=.7); [m.tube(*((x, .3, 0) if arm == "x" else (0, .3, x)), .1, h - .5, .1, 8, col=BRASS, gloss=.95) for x in (.45, .82, 1.19, 1.56)]; bar(1, h - .2, 1.75, .22, .4, "paint", BRASS, gloss=.95)
    return m, (1, 1)
def hut(s): m = Model(31); h = base(m, 3.6, 3.6, 3, 2); m.thing("toolbox", 0, h, -.3, 3.3, 22); door(m, .4, h, .78, 22, .7); m.thing("hammer", -1.2, h, 1.0, 2.6, 20, rz=12); m.thing("tape", 1.3, h, 1.2, 1.2, 40); return m, (2, 2)
def skip(s): m = Model(32); m.thing("box", 0, 0, 0, 3.3, 20); m.thing("spray", .3, 1.7, 0, 1.4, 0, rz=30); m.thing("can", -.5, 1.6, .2, 1.2, 0, rz=-24); return m, (2, 2)
def scrap(s): m = Model(33); m.thing("tyre", -.2, 0, -.5, 2.5, 30, rx=-8); m.thing("oiltin", 1.0, 0, .6, 1.8, 30); m.thing("trap", -.8, .02, 1.0, 1.6, 60); m.thing("hammer", .1, .1, 1.2, 1.4, 0, rz=80); return m, (2, 2)
def flagp(s): m = Model(34); reel(m, 0, 0, 0, .42, .7, KIT2); m.flagpole(0, 0, 4.4, KIT1, .5, 1.4); return m, (1, 1)
def clutter(name, k, ry=0, rx=0, rz=0, y=0):
    def f(s=1): m = Model(40); m.thing(name, 0, y, 0, k, ry, WHITE, rx, rz); q = k / 4; return m, (q, q)
    return f
LAND = dict(hut=hut, skip=skip, scrap=scrap, flag=flagp, pens=clutter("pens", 9), watch=clutter("watch", 7, 0, -90, 0, .7), darts=clutter("darts", 13, 0, -90, 0, .5), radio=clutter("radio", 13), tape=clutter("tape", 8), stereo=clutter("stereo", 12), car=clutter("car", 7), fast=clutter("fast", 7), chess=clutter("chess", 13), tea=clutter("kettle", 9), bigball=clutter("ball", 7), firstaid=clutter("firstaid", 9), bike=clutter("bike", 9), duckling=clutter("duck", 6), garden=clutter("garden", 14))
KINDS = dict(pies=pies, turnstiles=turnstiles, shop=shop, tickets=tickets, scout=scout, vault=vault, changing=changing, training=training, academy=academy, cannon=cannon, sprinkler=sprinkler, statue=statue, floodlight=floodlight, keeper=keeper, wall=wall)
