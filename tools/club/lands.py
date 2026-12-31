"""What stands on and beyond the other kinds of land. One small pack each, fetched only when that land is shown."""
import math
import numpy as np
from kit import Model, KIT1, KIT2, move
from things import house, chimney, BRICK
W, D, S = "#f4f1ea", "#2b2f33", "#8f9aa0"
def pine():
    m = Model(61); m.tube(0, 0, 0, .24, 1.0, .18, 6, "plank", "#7a583c", top=False)
    for i, (y, r, h) in enumerate(((.7, 1.55, 1.9), (1.75, 1.22, 1.7), (2.8, .88, 1.5), (3.75, .52, 1.25))): m.tube(0, y, 0, r, h, .04, 9, "wild", ["#3d6636", "#44703b", "#4b7a40", "#528446"][i], bot=False)
    return m, (1, 1)
def palm():
    m = Model(62); P = [(math.sin(i * .25) * .5, i * .75, 0) for i in range(6)]
    for a, b in zip(P, P[1:]): m.stick(a, b, .17, "plank", "#a5794c", 6)
    x, y, _ = P[-1]
    for i in range(9):
        a = i * .698; c, s = math.cos(a), math.sin(a); q = [(x + c * r, y + .2 + up, s * r) for r, up in ((0, 0), (.8, .42), (1.6, .2), (2.2, -.55))]
        for u, v, w0, w1 in zip(q, q[1:], (.12, .36, .3), (.36, .3, .03)):
            A = [np.array((u[0] - s * w0, u[1], u[2] + c * w0)), np.array((u[0] + s * w0, u[1], u[2] - c * w0)), np.array((v[0] + s * w1, v[1], v[2] - c * w1)), np.array((v[0] - s * w1, v[1], v[2] + c * w1))]; n = np.cross(A[1] - A[0], A[3] - A[0]); n = n / np.linalg.norm(n); n = n if n[1] > 0 else -n
            for k in (1, -1):
                f = [(0, 1, 2), (0, 2, 3)]; g = np.cross(A[1] - A[0], A[2] - A[0]); f = f if g @ n * k > 0 else [t[::-1] for t in f]; m.feat = 1; m.add(A, [n * k] * 4, [(0, 0), (1, 0), (1, 1), (0, 1)], f, "wild", "#6f9440" if k > 0 else "#4d6b2e")
    for i in range(3): m.ball(x + math.cos(i * 2.1) * .25, y - .05, math.sin(i * 2.1) * .25, .16, col="#7a4e2c", n=5)
    return m, (1, 1)
def cactus():
    m = Model(63); G = "#5f8f4b"; m.tube(0, 0, 0, .34, 2.6, .3, 8, "wild", G); m.ball(0, 2.6, 0, .3, "wild", G, 7, half=True)
    for s, y, h in ((1, 1.0, 1.2), (-1, 1.4, .8)): m.stick((0, y, 0), (s * .8, y + .1, 0), .2, "wild", G, 6); m.tube(s * .8, y, 0, .2, h, .18, 7, "wild", G); m.ball(s * .8, y + h, 0, .18, col="#e5688a", n=5)
    return m, (1, 1)
def mesa():
    m = Model(64); 
    for x, z, r, h in ((0, 0, 6, 7), (6, 2, 3.6, 4.6), (-6.5, 1.5, 3.2, 9.5)):
        y = 0
        for i, c in enumerate(("#b8623a", "#d08850", "#b05a36", "#dc9c62")): k = 1 - i * .09; m.tube(x, y, z, r * k, h / 4, r * (k - .06), 9, "soil", c); y += h / 4
    return m, (16, 10)
def adobe():
    m = Model(65)
    for i, (w, h, c) in enumerate(((5, 3.4, "#e0b382"), (4.2, 5, "#f0dcb8"), (5, 3, "#d99a68"))):
        with m.at(-5.4 + i * 5.4, 0, 0): m.box(0, 0, 0, w, h, 4.6, "paint", c, .15, 1.3); m.box(0, h, 0, w - .5, .02, 4.1, "paint", "#c79a6c"); m.door(-.8, z=2.3, col="#2f7f8f"); m.window(1.1, 1.0, .8, .9, 2.3); [m.stick((-w / 2 + .5 + k * .8, h - .5, 2.2), (-w / 2 + .5 + k * .8, h - .5, 2.8), .09, "plank", "#7a5638", 4) for k in range(int(w / .8))]; i == 1 and m.awning(.2, 2.6, 2.3, 3, 1.2, a="#2f7f8f")
    return m, (9, 4)
def pier():
    """Runs away from the shore along -z."""
    m = Model(66); m.M = move(0, 0, 20); P = "#b98d5e"; m.box(0, 1.3, -17, 5.4, .3, 34, "plank", P, .03, 2)
    for i in range(9): [m.stick((x, -.2, -1 - i * 4), (x, 1.4, -1 - i * 4), .2, "plank", "#6b4d34", 5) for x in (-2.2, 2.2)]
    m.box(0, 1.3, -36, 13, .3, 12, "plank", P, .03, 2); [m.stick((x, -.2, z), (x, 1.4, z), .22, "plank", "#6b4d34", 5) for x in (-6, 0, 6) for z in (-31, -36, -41)]
    for s in (-1, 1): m.rail([(s * 2.6, 1.6, 0), (s * 2.6, 1.6, -30)], .9, W, 2.4, 2, .07) if False else [m.stick((s * 2.6, 1.6 + y, 0), (s * 2.6, 1.6 + y, -30), .07, col=W, n=4) for y in (.5, .95)]; [m.stick((s * 2.6, 1.6, -k * 3), (s * 2.6, 2.6, -k * 3), .08, col=W, n=4) for k in range(11)]; [m.tube(s * 2.6, 1.6, -4 - k * 8, .08, 2.8, .08, 5, col=W) or m.ball(s * 2.6, 4.5, -4 - k * 8, .3, col="#fff3cf", n=6, glow=1) for k in range(4)]
    m.box(0, 1.6, -36, 9, 3.4, 8, "paint", "#fff6e6", .06, 1.5); [m.window(x, 2.4, 1.3, 1.6, -32) for x in (-3, 3)]; m.door(0, 1.6, 1.6, 2.4, -32, col=KIT1); m.box(0, 5, -36, 9.8, .35, 8.8, "paint", KIT1, .05, 3); m.dome(0, 5.3, -36, 3, "#5fb3b0", 1.0, .5); m.flagpole(0, -36, 3, KIT1, 8.1, 1.6)
    for x in (-4.2, 4.2):
        for z in (-32.4, -39.6): m.tube(x, 5.3, z, .7, 1.6, .7, 8, col="#fff6e6"); m.dome(x, 6.9, z, .85, "#e9b93f", 1.0, .6, 8)
    # the wheel at the side of the deck
    for i in range(14): a, b = i * .4488, (i + 1) * .4488; m.stick((5.6 + math.cos(a) * 3.4, 6.6 + math.sin(a) * 3.4, -30.6), (5.6 + math.cos(b) * 3.4, 6.6 + math.sin(b) * 3.4, -30.6), .12, col=KIT1, n=4); i % 2 == 0 and (m.stick((5.6, 6.6, -30.6), (5.6 + math.cos(a) * 3.4, 6.6 + math.sin(a) * 3.4, -30.6), .075, col=W, n=4), m.box(5.6 + math.cos(a) * 3.4, 6.0 + math.sin(a) * 3.4, -30.6, .75, .6, .75, "paint", ["#e9b93f", "#4f97b5", "#e0705a"][i % 3], .06, 9))
    [m.stick((5.6 + s * 1.7, 1.6, -30.6), (5.6, 6.6, -30.6), .15, col=W, n=5) for s in (-1, 1)]; return m, (7, 22)
def huts():
    m = Model(67)
    for i, c in enumerate(("#e0705a", "#4f9fc0", "#e9b93f", "#5fb38c", "#d985a8", "#f3f0e6", "#5f7fc0", "#e58a4a")):
        with m.at(-9.1 + i * 2.6, 0, 0): m.box(0, 0, 0, 2.0, 2.2, 2.2, "plank", c, .03, 1.2); m.roof(0, 2.2, 0, 2.0, 2.2, .9, "plank", W, .2, ends=("plank", c)); m.box(0, .1, 1.12, .9, 1.7, .08, "plank", W, .02, 9)
    return m, (12, 3)
def lighthouse():
    m = Model(68); m.ball(0, -.6, 0, 3.6, "stone", "#8d867a", 9, .5, .3)
    for i in range(5): m.tube(0, .8 + i * 2, 0, 1.5 - i * .15, 2, 1.35 - i * .15, 14, col=[KIT1, W][i % 2])
    m.tube(0, 10.8, 0, 1.25, .25, 1.25, 14, col=D); m.tube(0, 11, 0, .65, 1.2, .65, 10, col="#fff0bd", glow=1, gloss=1); m.dome(0, 12.2, 0, .9, "#c5281f", 1.0, .5, 12); return m, (3, 3)
def boat():
    m = Model(69); m.poly([(-1, -2.2), (1, -2.2), (1.1, .8), (0, 2.8), (-1.1, .8)], 0, .8, "plank", W); m.box(0, .75, -.8, 1.3, .8, 1.3, "paint", "#4f97b5", .06, 9); m.stick((0, .6, .4), (0, 5.2, .4), .08, col="#a8744a", n=5)
    for s in (0, 1):
        for A in ([(0, 1.3, .3 - .0), (0, 5, .3), (0, 1.3, -2.1)], [(0, 1.3, .6), (0, 4.6, .6), (0, 1.3, 2.3)]): m.feat = 1; A = A[::-1] if s else A; A = np.array(A, float); n = np.cross(A[1] - A[0], A[2] - A[0]); m.add(A, [n / np.linalg.norm(n)] * 3, [(0, 0), (1, 0), (1, 1)], [(0, 1, 2)], "cloth", KIT1 if A[:, 2].min() < 0 else W)
    return m, (1, 2)
def crane():
    m = Model(71); Y = "#e8a72c"
    for x in (-3, 3):
        for z in (-2.4, 2.4): m.stick((x, 0, z), (x, 10, z), .32, col=Y, n=4); m.box(x, 0, z, 1, .6, 1.4, "paint", D, .05, 9)
        m.stick((x, 5.4, -2.4), (x, 5.4, 2.4), .22, col=Y, n=4); m.stick((x, .6, -2.4), (x, 5.4, 2.4), .16, col=Y, n=4)
    m.box(0, 9.8, 0, 7.4, .7, 5.6, "paint", Y, .05, 3)
    for x in (-.8, .8): m.stick((x, 10.8, 7), (x, 10.8, -14), .26, col=Y, n=4); m.stick((x, 15, 0), (x, 10.8, -13), .1, col=D, n=4); m.stick((x, 15, 0), (x, 10.8, 6.6), .1, col=D, n=4); m.stick((x, 10.5, 0), (0, 15.2, 0), .26, col=Y, n=4)
    [m.stick((-.8, 10.8, 7 - i * 2.1), (.8, 10.8, 5.9 - i * 2.1), .1, col=Y, n=3) for i in range(10)]; m.box(0, 9.2, -5, 1.8, 1.4, 1.8, "paint", W, .06, 9); [m.stick((x, 9.4, -9), (x, 5.2, -9), .05, col=D, n=3) for x in (-.7, .7)]; box(m, 0, 3, -9, 0, "#c5463a"); return m, (6, 14)
def box(m, x, y, z, ry, c): m.box(x, y, z, 5.2, 2.2, 2.1, "tin", c, .03, 1, ry=ry); [m.box(x + s * 2.6 * math.cos(math.radians(ry)), y, z - s * 2.6 * math.sin(math.radians(ry)), .12, 2.24, 2.16, "paint", W, .02, 9, ry=ry) for s in (-1, 1)]
def boxes():
    m = Model(72); C = ["#c5463a", "#2f7fa6", "#e0a02c", "#3f8f6a", "#e07a3a", "#6f7f8a"]; k = 0
    for i, n in enumerate((3, 2, 3, 1)):
        for j in range(n): box(m, -8.4 + i * 5.6, j * 2.2, 0, 0, C[k % 6]); k += 1
    for i, n in enumerate((1, 3, 2)):
        for j in range(n): box(m, -5.6 + i * 5.6, j * 2.2, -2.8, 0, C[(k * 5 + 1) % 6]); k += 1
    return m, (12, 4)
def ship():
    """Lies along x."""
    m = Model(73); m.poly([(-15, -3), (12, -3), (18, 0), (12, 3), (-15, 3), (-16.5, 0)], -.3, 1.5, "paint", "#a8372c"); m.poly([(-15, -3.1), (12, -3.1), (18.6, 0), (12, 3.1), (-15, 3.1), (-16.6, 0)], 1.2, 2.2, "paint", "#24405a")
    C = ["#c5463a", "#2f7fa6", "#e0a02c", "#3f8f6a", "#e07a3a"]
    for i in range(4):
        for j in range([2, 3, 2, 1][i]): [box(m, -5.5 + i * 5.4, 3.4 + j * 2.2, z, 0, C[(i * 3 + j * 2 + (z > 0)) % 5]) for z in (-1.3, 1.3)]
    m.box(-12, 3.4, 0, 4, 6, 5.4, "paint", W, .08, 1.6); [m.box(-9.95, 4.5 + i * 1.5, 0, .1, .7, 4.4, "paint", "#34566e", .02, 9, glow=.4, gloss=1) for i in range(3)]; [m.box(-12, 4.5 + i * 1.5, 2.72, 3, .7, .1, "paint", "#34566e", .02, 9, glow=.4, gloss=1) for i in range(3)]; m.box(-12, 9.4, 0, 4.4, .3, 7, "paint", W, .05, 9); m.tube(-13.6, 9.6, 0, .8, 2.4, .7, 10, col="#c5281f"); return m, (18, 4)
def shed():
    m = Model(74); m.box(0, 0, 0, 16, 5, 8, "tin", "#6f8f9a", .04, 1); [m.barrel(-5.3 + i * 5.3, 5, 0, 5.3, 8, 1.6, "tin", ["#aebcc2", "#9fb0b8"][i % 2]) for i in range(3)]; [m.box(-5.3 + i * 5.3, 0, 4, 3.4, 3.6, .2, "tin", "#d9772f", .03, 1) for i in range(3)]; return m, (9, 5)
def mill():
    m = Model(75); m.box(0, 0, 0, 15, 11, 8, "brick", "#a8573e", .04, 1.4); m.flatroof(0, 11, 0, 15, 8)
    for y in range(4): [m.window(-6 + i * 2, 1.4 + y * 2.4, 1.0, 1.5, 4, sill=False) for i in range(7)]
    for x, h in ((9.6, 21), (-9.6, 16)): m.tube(x, 0, -1, 1.35, h, .85, 12, "brick", "#a04f38", rows=4); m.tube(x, h - .8, -1, 1.1, .5, 1.1, 12, col=W); m.tube(x, h, -1, .95, .3, .95, 12, col=D)
    return m, (12, 5)
def tower(k):
    m = Model(80 + k); 
    if k == 1: m.box(0, 0, 0, 7, 3, 7, "stone", "#d8d2c4", .05, 2); m.box(0, 3, 0, 6, 21, 6, "paint", "#3f86a8", .05, 2, glow=.15, gloss=1); [m.box(0, 4 + i * 2, 0, 6.2, .3, 6.2, "paint", W, .02, 9) for i in range(10)]; [m.box(x, 3, z, .35, 21, .35, "paint", W, .02, 9) for x in (-3, 0, 3) for z in (-3, 0, 3) if x or z]; m.box(0, 24, 0, 4, 2, 4, "paint", "#3f86a8", .05, 2, glow=.3, gloss=1); m.stick((0, 26, 0), (0, 31, 0), .15, col=W, n=5)
    if k == 2:
        for i, (w, h) in enumerate(((8, 10), (6.4, 7), (4.6, 5))): y = (0, 10, 17)[i]; m.box(0, y, 0, w, h, w, "stone", "#d9b98e", .05, 2); [m.box(x * w / 5, y + .8, z, .8, h - 1.4, .12, "paint", "#34566e", .02, 9, glow=.55, gloss=1) for x in (-1.7, -.6, .6, 1.7) for z in (w / 2,)]; [m.box(w / 2, y + .8, x * w / 5, .12, h - 1.4, .8, "paint", "#34566e", .02, 9, glow=.55, gloss=1) for x in (-1.7, -.6, .6, 1.7)]; m.box(0, y + h - .3, 0, w + .4, .5, w + .4, "stone", "#efe0c4", .04, 3)
        m.tube(0, 22, 0, 1.6, 4, .1, 4, col="#5f9f96")
    if k == 3: m.tube(0, 0, 0, 4, 17, 4, 18, "paint", "#5aa0a0", glow=.15, gloss=1, rows=6); [m.tube(0, 1.6 + i * 1.7, 0, 4.12, .5, 4.12, 18, col="#f0f3f2") for i in range(10)]; m.dome(0, 17, 0, 3.8, "#dfe8ea", .5, .8, 14)
    if k == 4:
        m.box(0, 0, 0, 11, 9, 6, "brick", "#b0644a", .05, 1.6); m.flatroof(0, 9, 0, 11, 6); [m.window(-4.2 + i * 2.1, 1.2 + y * 2.0, 1.1, 1.3, 3, sill=False) for i in range(5) for y in range(4)]; m.box(2, 9.3, 0, 7, 4, .3, "paint", D, .04, 9); m.box(2, 9.6, .2, 6.5, 3.4, .1, "paint", KIT1, .03, 9, glow=.8); m.sign("UP THE CLUB", 2, 10.4, 6, 1.6, .3, back=None)
    return m, ((4, 4) if k != 4 else (7, 4))
def snowman():
    m = Model(90); m.ball(0, .5, 0, .62, col="#fbfcff", n=9); m.ball(0, 1.35, 0, .45, col="#fbfcff", n=8); m.ball(0, 1.98, 0, .32, col="#fbfcff", n=8); m.stick((0, 1.98, .28), (0, 1.94, .65), .07, col="#e8782c", n=5); m.tube(0, 1.66, 0, .4, .14, .38, 9, col=KIT1); m.tube(0, 2.22, 0, .42, .06, .42, 9, col=D); m.tube(0, 2.26, 0, .27, .4, .27, 9, col=D); [m.stick((s * .4, 1.4, 0), (s * 1.0, 1.75, .1), .05, "plank", "#6b4d34", 4) for s in (-1, 1)]; return m, (1, 1)
def cabin():
    m = Model(91); [m.stick((-2.6, .25 + i * .42, z), (2.6, .25 + i * .42, z), .23, "plank", ["#9a6b42", "#8a5d38"][i % 2], 6) for i in range(6) for z in (-1.9, 1.9)]; [m.stick((x, .25 + i * .42, -2.2), (x, .25 + i * .42, 2.2), .23, "plank", ["#8a5d38", "#9a6b42"][i % 2], 6) for i in range(6) for x in (-2.4, 2.4)]; m.roof(0, 2.6, 0, 5, 4, 1.9, "plank", "#5f7a4a", .4, ends=("plank", "#9a6b42")); m.door(0, z=2.1, col="#c5463a"); m.window(1.5, .9, .8, .8, 2.1); chimney(m, 1.5, 3.4, -.8, 1.5, "#8d867a")
    [m.stick((-5.6 + i * .5 - j * .25 * 0, .25 + j * .42, -1.6), (-5.6 + i * .5, .25 + j * .42, 1.6), .22, "plank", "#b98a5c", 6) for j in range(3) for i in range(j, 4)]; return m, (6, 3)
PACKS = dict(conifers=dict(pine=pine), forest=dict(cabin=cabin), winter=dict(snowman=snowman), desert=dict(palm=palm, cactus=cactus, mesa=mesa, adobe=adobe), coast=dict(pier=pier, huts=huts, lighthouse=lighthouse, boat=boat), docks=dict(crane=crane, boxes=boxes, ship=ship, shed=shed), town=dict(mill=mill), city={f"tower{k}": (lambda k=k: tower(k)) for k in (1, 2, 3, 4)})
