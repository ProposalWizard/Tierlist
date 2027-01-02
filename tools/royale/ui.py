"""The game's buttons and counters, as real things: `ui.py <folder> [names]`. Same kit, same print, same light as the buildings. x right, -y towards you, z up."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import things as T
A = "tomato"; F = 3 * math.pi / 4
def hammer(k=1.0, head="slate"):
    with at(k=k): rod((0, 0, -1.15), (0, 0, 0.75), 0.13, "wood", 12, 0.11); rod((0, 0, -1.2), (0, 0, -0.45), 0.16, A, 12); box(0, 0, 0.62, 0.95, 0.42, 0.42, head, taper=0.94); cyl(0.46, 0, 0.83, 0.25, 0.24, head, r2=0.28, axis="X", n=14); box(-0.68, 0, 0.66, 0.5, 0.36, 0.34, head, tx=0.9, ty=0.9)
def hat(ink="mustard"):
    cyl(0, -0.05, 0, 1.06, 0.12, ink, n=36, r2=1.02); ball(0, -0.62, 0.05, 0.74, ink, (1.0, 0.95, 0.09), 26); ball(0, 0, 0.1, 0.93, ink, (0.96, 1.05, 0.98), 30)
    for x, w, h in ((0, 0.15, 0.13), (-0.42, 0.09, 0.08), (0.42, 0.09, 0.08)):   # three ribs over the top, each one piece
        q = math.sqrt(0.93 ** 2 - x * x); n = 15; vs = []
        for i in range(n): a = math.radians(14 + i * 152 / (n - 1)); c, z = -math.cos(a), math.sin(a); vs += [(x - w, c * q * 1.03, 0.1 + z * q * 0.96), (x - w * 0.7, c * (q + h) * 1.05, 0.1 + z * (q + h) * 0.98), (x + w * 0.7, c * (q + h) * 1.05, 0.1 + z * (q + h) * 0.98), (x + w, c * q * 1.03, 0.1 + z * q * 0.96)]
        mesh(vs, [(i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4) for i in range(n - 1) for j in range(3)] + [(3, 2, 1, 0), (n * 4 - 4, n * 4 - 3, n * 4 - 2, n * 4 - 1)], ink, True)
def shirt3(ink=A, sleeve="cream", d=0.34, number=True):
    def slabp(p, c, e): n = len(p); mesh([(x, y, z) for y in (-e, e) for x, z in p], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], c)
    slabp([(-0.62, 0), (0.62, 0), (0.66, 1.0), (0.72, 1.5), (0.3, 1.66), (0, 1.5), (-0.3, 1.66), (-0.72, 1.5), (-0.66, 1.0)], ink, d / 2); slabp([(0.66, 1.52), (0.66, 1.02), (1.05, 0.72), (1.34, 1.06)], sleeve, d / 2 * 0.95); slabp([(-0.66, 1.02), (-0.66, 1.52), (-1.34, 1.06), (-1.05, 0.72)], sleeve, d / 2 * 0.95); slabp([(-0.3, 1.67), (0.3, 1.67), (0.2, 1.52), (0, 1.4), (-0.2, 1.52)], "cream", d / 2 * 1.1); slabp([(-0.63, 0.02), (0.63, 0.02), (0.63, 0.16), (-0.63, 0.16)], "cream", d / 2 * 1.04)
    if number: slabp([(-0.02, 0.42), (0.24, 0.42), (0.24, 1.2), (-0.02, 1.2), (-0.2, 1.02), (-0.2, 0.9), (-0.02, 0.94)], "cream", d / 2 * 1.06)
def coach():
    L = 4.0; W = 1.5; H = 1.5
    for x in (-1.25, 1.25):
        for s in (-1, 1): cyl(x, s * 0.78 - (0.14 if s < 0 else 0.0), 0.38, 0.38, 0.16, "navy", axis="Y", n=20); cyl(x, s * 0.78 - (0.17 if s < 0 else -0.1), 0.38, 0.2, 0.1, "cream", axis="Y", n=14)
    box(0, 0, 0.3, L, W, 0.62, A, taper=1.0); box(0, 0, 0.92, L + 0.02, W + 0.02, 0.14, "cream"); box(0, 0, 1.06, L, W, 0.72, A, tx=0.97, ty=0.94); box(0, 0, 1.78, L * 0.96, W * 0.92, 0.1, "cream", taper=0.95)
    for i in range(5): x = -1.55 + i * 0.66; box(x, -0.735, 1.16, 0.54, 0.08, 0.48, "sky", ty=0.5)
    box(1.97, 0, 1.12, 0.1, 1.2, 0.56, "sky", taper=0.96); box(2.02, 0, 0.62, 0.08, 0.7, 0.16, "navy"); [cyl(2.0, s * 0.5, 0.6, 0.13, 0.1, "gold", axis="X", n=14) for s in (-1, 1)]; box(2.04, 0, 0.26, 0.14, 1.5, 0.16, "cream"); box(0.9, -0.77, 0.34, 0.4, 0.05, 0.56, "cream"); box(1.66, -0.76, 0.34, 0.5, 0.06, 1.28, "navy"); box(1.66, -0.79, 0.5, 0.36, 0.04, 1.0, "sky")
    football(-0.9, 0, 2.24, 0.42); football(0.1, 0.1, 2.16, 0.34, 1.2); box(0.95, 0, 1.88, 0.8, 0.8, 0.34, "navy", taper=0.9); box(0.95, 0, 2.2, 0.7, 0.14, 0.1, A); rod((-1.5, -0.6, 2.05), (1.5, -0.6, 2.05), 0.04, "slate"); rod((-1.5, 0.6, 2.05), (1.5, 0.6, 2.05), 0.04, "slate")
def coinstack(n=3):
    k = 0
    for x, y, m in ((-0.42, 0.25, 5), (0.4, 0.3, 7), (0.0, -0.35, 3))[:n]:
        for i in range(m): k += 1; cyl(x + 0.05 * math.sin(k * 2.3), y + 0.04 * math.cos(k * 3.1), i * 0.17, 0.44, 0.155, "gold" if i % 2 else "mustard", n=22)
    with at(0.72, -0.5, 0.46, rx=0.75, rz=-0.3): cyl(0, 0, -0.09, 0.48, 0.18, "gold", n=26); cyl(0, 0, 0.09, 0.34, 0.03, "mustard", n=24)
def bigstar(ink="blue", k=1.0, rim=None):
    p = [(math.sin(i * math.pi / 5) * (1 if i % 2 == 0 else 0.5) * k, math.cos(i * math.pi / 5) * (1 if i % 2 == 0 else 0.5) * k) for i in range(10)]; n = 10
    mesh([(x, -0.16, z) for x, z in p] + [(x, 0.2, z) for x, z in p] + [(0, -0.42 * k, 0), (0, 0.4, 0)], [(i, (i + 1) % n, 20) for i in range(n)][::1] + [(n + (i + 1) % n, n + i, 21) for i in range(n)] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], ink)
def sponge():
    cyl(0, 0, 0, 0.72, 1.0, "blue", r2=0.95, n=26); cyl(0, 0, 0.94, 0.99, 0.12, "sky", r2=1.0, n=26); cyl(0, 0, 1.0, 0.86, 0.08, "white", n=24); rod((-0.95, 0, 0.95), (0.0, -0.9, 1.0), 0.0001, "slate")
    with at(0.1, 0.0, 1.1, ry=-0.35, rz=0.3): box(0, 0, 0, 1.15, 0.72, 0.52, "mustard", taper=0.95); [ball(x, -0.35, z, 0.07, "wood", n=8) for x, z in ((-0.3, 0.3), (0.05, 0.18), (0.32, 0.34))]; [ball(x, y, 0.51, 0.07, "wood", n=8) for x, y in ((-0.3, 0.1), (0.2, -0.1), (0.3, 0.2))]
    for x, y, r in ((-0.5, -0.4, 0.2), (-0.2, -0.6, 0.15), (0.6, -0.4, 0.17), (-0.66, 0.1, 0.16)): ball(x, y, 1.12, r, "white", n=12)
def horn():
    with at(-0.5, 0, 0.75, ry=-0.3): cyl(-0.3, 0, 0, 0.24, 0.5, A, r2=0.26, axis="X", n=20); cyl(0.2, 0, 0, 0.27, 1.25, "white", r2=0.88, axis="X", n=28); cyl(1.42, 0, 0, 0.92, 0.14, A, axis="X", n=28); cyl(1.5, 0, 0, 0.78, 0.07, "navy", axis="X", n=26); box(0.15, 0, -0.75, 0.24, 0.2, 0.6, A); cyl(-0.42, 0, 0, 0.3, 0.14, "navy", axis="X", n=18)
def can():
    with at(0, 0, 0, ry=0.14): cyl(0, 0, 0, 0.4, 1.35, "blue", n=22); cyl(0, 0, 0.42, 0.41, 0.42, "cream", n=22); cyl(0, 0, 1.35, 0.3, 0.16, "slate", n=18)
    for x, y, z, r in ((0.3, 0, 1.9, 0.42), (-0.25, 0.1, 2.1, 0.5), (0.45, 0, 2.5, 0.52), (-0.1, 0.1, 2.8, 0.4)): ball(x, y, z, r, "sky", n=16)
def whistle():
    with at(rz=0.3): cyl(-0.3, -0.3, 0.7, 0.62, 0.6, "mustard", axis="Y", n=26); box(0.5, 0, 0.95, 1.3, 0.56, 0.36, "mustard"); cyl(-0.3, -0.34, 0.7, 0.3, 0.06, "navy", axis="Y", n=18); box(0.25, 0, 1.28, 0.3, 0.4, 0.05, "navy"); rod((-0.9, 0, 0.75), (-1.35, 0, 1.15), 0.05, A); ball(-0.95, 0, 0.72, 0.12, "slate", n=10)
def boot():
    with at(rz=0.25): box(0, 0, 0.16, 2.1, 0.7, 0.34, "navy", tx=0.96); box(-0.5, 0, 0.46, 0.95, 0.66, 0.75, "navy", tx=0.72, ty=0.8); ball(0.62, 0, 0.42, 0.44, "navy", (1.05, 0.85, 0.72), 16); box(0, 0, 0.04, 2.15, 0.74, 0.13, "cream"); [cyl(x, y, -0.14, 0.09, 0.18, "slate", n=8) for x in (-0.8, -0.3, 0.4, 0.8) for y in (-0.24, 0.24)]; [box(0.02 + i * 0.16, 0, 0.84 - i * 0.1, 0.07, 0.5, 0.06, "cream") for i in range(3)]
def turf(w=8.0, d=1.7):
    box(0, 0, -0.5, w, d, 0.3, "mud"); box(0, 0, -0.2, w, d, 0.2, "pitch"); [box(-w / 2 + 0.5 + i, 0, 0.0, 1.0, d, 0.015, "lawn") for i in range(0, int(w), 2)]; box(0, -d / 2 + 0.16, 0.016, w, 0.11, 0.012, "white"); [ball(-w / 2 + 0.3 + i * 0.67, -d / 2 - 0.02, -0.38 + 0.08 * (i % 3), 0.06 + 0.03 * (i % 2), "slate", n=8) for i in range(int(w / 0.67))]
def dugout(w=7.8):
    box(0, 0, -0.25, w, 1.9, 0.25, "pitch"); box(0, 0.75, 0, w, 0.2, 2.3, A); box(0, 0.45, 0.42, w * 0.97, 0.55, 0.14, "wood"); [box(x, 0.45, 0, 0.14, 0.45, 0.42, "plank") for x in (-3, -1, 1, 3)]
    box(0, 0.6, 2.3, w, 0.5, 0.16, "blue"); box(0, 0.3, 2.14, w + 0.05, 0.14, 0.42, A); [box(s * w / 2 * 0.99, 0.5, 0, 0.12, 0.7, 2.35, "blue") for s in (-1, 1)]; [box(-w / 2 + 0.55 + i * 1.12, 0.21, 2.2, 0.5, 0.04, 0.28, "gold") for i in range(7)]
def tunnel():
    w = 7.8; box(0, -0.25, 0, w, 0.4, 2.6, "brick"); box(0, -0.3, 2.6, w + 0.1, 0.4, 0.2, "blue")
    for j in range(5):
        for i in range(8): box(-w / 2 + 0.5 + i * 0.9 + (0.4 if j % 2 else 0), -0.46, 0.2 + j * 0.5, 0.62, 0.03, 0.2, "#d4694b" if (i + j) % 3 else "#a94730")
    for x, ww, c in ((-2.65, 2.0, "blue"), (-0.35, 2.0, "bottle"), (2.35, 2.6, A)): box(x, -0.5, 0, ww + 0.3, 0.1, 2.2, "gold"); box(x, -0.56, 0, ww, 0.06, 2.05, c); cyl(x + ww / 2 - 0.25, -0.62, 1.0, 0.09, 0.08, "gold", axis="Y", n=12)
def board(w=3.6, h=1.3):
    [rod((x, 0.1, -0.6), (x, 0.1, 0.1), 0.1, "iron") for x in (-w * 0.35, w * 0.35)]; box(0, 0, 0, w, 0.5, h, "bottle"); box(0, -0.24, 0.12, w - 0.24, 0.06, h - 0.24, "navy"); [box(x, -0.26, h, 0.3, 0.3, 0.2, "slate") for x in (-w * 0.35, w * 0.35)]
def pin(ink, draw, rim="gold"):
    with at(rx=math.radians(40)): cyl(0, 0, -0.14, 1.42, 0.26, rim, n=40, r2=1.38); cyl(0, 0, 0.1, 1.2, 0.06, ink, n=40); draw()
def flat(p, z, h, c): plate(p[::1], z, h, c)
def pin_hammer():
    with at(0, -0.05, 0.16, rz=0.75): box(0, -0.25, 0, 0.26, 1.4, 0.2, "wood"); box(0, -0.62, 0, 0.3, 0.66, 0.22, A); box(0, 0.55, 0, 1.15, 0.46, 0.3, "cream")
def pin_shirt(): plate([(x * 0.92, (y - 0.82) * 0.92) for x, y in ((-0.62, 0), (0.62, 0), (0.62, 1.0), (1.02, 0.74), (1.3, 1.12), (0.72, 1.56), (0.3, 1.66), (0, 1.5), (-0.3, 1.66), (-0.72, 1.56), (-1.3, 1.12), (-1.02, 0.74), (-0.62, 1.0))], 0.16, 0.2, A); box(0.04, -0.05, 0.36, 0.24, 0.8, 0.05, "cream")
def pin_coach(): box(0, 0, 0.16, 1.5, 1.35, 0.22, A); box(0, 0.24, 0.38, 1.25, 0.55, 0.05, "sky"); box(0, -0.2, 0.38, 1.5, 0.14, 0.05, "cream"); [cyl(x, -0.43, 0.38, 0.13, 0.06, "gold", n=14) for x in (-0.5, 0.5)]; [box(x, -0.78, 0.16, 0.3, 0.24, 0.14, "navy") for x in (-0.5, 0.5)]; box(0, 0.78, 0.16, 1.1, 0.2, 0.2, "cream")
def plinth(c): cyl(0, 0, -0.3, 0.98, 0.18, c, n=34, r2=1.0); cyl(0, 0, -0.12, 1.0, 0.14, "gold", n=34, r2=0.86); cyl(0, 0, 0.02, 0.84, 0.03, "pitch", n=32)
def w_gate():
    with at(rz=math.pi): T.gate(1.9, 1.7, True, A, True)
def redcard():
    with at(0, 0, 0.1, rx=-0.25, ry=0.14): box(0, 0, 0, 1.25, 0.16, 1.75, A, tx=1.0); box(0, -0.09, 0.14, 0.98, 0.03, 1.46, "#f26a55")
def sign_(plus, ink):
    with at(0, 0, 0.9, rx=-0.3): box(0, 0, -0.24, 1.7, 0.46, 0.48, ink); box(0, 0, -0.85, 0.5, 0.46, 1.7, ink) if plus else None
def trophy():
    cyl(0, 0, 0, 0.5, 0.22, "navy", n=26); cyl(0, 0, 0.22, 0.36, 0.12, "gold", n=24); cyl(0, 0, 0.34, 0.12, 0.42, "gold", n=16); cyl(0, 0, 0.72, 0.26, 0.9, "gold", r2=0.74, n=30); cyl(0, 0, 1.6, 0.78, 0.1, "mustard", n=30); cyl(0, 0, 1.66, 0.64, 0.06, "navy", n=28)
    for s in (-1, 1):
        q = [(s * (0.5 + 0.42 * math.sin(a)), 0, 1.15 + 0.36 * math.cos(a)) for a in [i * math.pi / 7 for i in range(8)]]; [rod(q[i], q[i + 1], 0.085, "gold", 8) for i in range(7)]
def gloves():
    with at(0, 0, 0, rx=-0.15, ry=-0.1):
        box(0, 0, 0, 0.8, 0.4, 0.5, "navy", tx=1.1); box(0, 0, 0.5, 0.98, 0.46, 0.85, "mustard", tx=1.12); [(cyl(-0.38 + i * 0.26, 0, 1.3, 0.145, 0.5 + (0.12 if i in (1, 2) else 0), "mustard", n=12), ball(-0.38 + i * 0.26, 0, 1.8 + (0.12 if i in (1, 2) else 0), 0.145, "mustard", n=12)) for i in range(4)]; rod((0.45, 0, 0.75), (0.85, -0.05, 1.2), 0.16, "mustard", 12); ball(0.85, -0.05, 1.2, 0.16, "mustard", n=12); box(0, -0.24, 0.62, 0.62, 0.05, 0.6, "white")
def up_():
    with at(0, 0, 0.1, rx=-0.25): mesh([(x, y, z) for y in (-0.24, 0.24) for x, z in ((-0.4, 0), (0.4, 0), (0.4, 0.9), (0.95, 0.9), (0, 1.9), (-0.95, 0.9), (-0.4, 0.9))], [tuple(range(7)), tuple(range(13, 6, -1))] + [(i, 7 + i, 7 + (i + 1) % 7, (i + 1) % 7) for i in range(7)], "gold")
def w_gate2():
    with at(rz=math.pi): T.gate(2.2, 1.9, False, A, True)
S = dict(
    card=(redcard, 200, 230, 56, 92), plus=(lambda: sign_(True, "blue"), 230, 230, 66, 92), minus=(lambda: sign_(False, A), 230, 140, 66, 92), cup=(trophy, 220, 230, 62, 92), glove=(gloves, 200, 240, 72, 88), up=(up_, 230, 240, 66, 92), door=(w_gate2, 360, 340, 76, 88),
    coach=(lambda: (STACK.append(STACK[-1] @ Matrix.Rotation(-0.62, 4, "Z")), coach(), STACK.pop()), 430, 330, 74, 84), build=(lambda: ((STACK.append(STACK[-1] @ Matrix.Translation((0.15, 0.55, 1.25)) @ Matrix.Rotation(0.8, 4, "Y")), hammer(1.15), STACK.pop()), hat()), 380, 380, 64, 92),
    hat=(hat, 260, 220, 20, 84), kit=(lambda: [rod((-0.0, 0.1, 1.5), (-0.0, 0.1, 1.98), 0.07, "slate"), rod((-0.55, 0, 1.45), (0.55, 0, 1.45), 0.06, "wood"), box(0, 0.35, 1.72, 2.6, 0.2, 0.42, "wood"), ball(0, 0.02, 1.95, 0.13, "gold", n=12), ball(-1.0, 0.1, 1.95, 0.11, "gold", n=12), ball(1.0, 0.1, 1.95, 0.11, "gold", n=12), (STACK.append(STACK[-1] @ Matrix.Rotation(-0.22, 4, "X")), shirt3(), STACK.pop())], 300, 300, 74, 88),
    cash=(coinstack, 240, 230, 34, 92), talent=(lambda: [(STACK.append(STACK[-1] @ Matrix.Translation((0, 0, 0.95)) @ Matrix.Rotation(-0.35, 4, "X")), bigstar("blue", 1.1), STACK.pop())], 250, 250, 66, 84),
    sponge=(sponge, 250, 260, 54, 88), horn=(horn, 280, 250, 62, 84), can=(can, 220, 330, 100, 84), whistle=(whistle, 270, 220, 50, 84), boot=(boot, 270, 190, 30, 84), turf=(turf, 900, 260, -8, 100), dugout=(dugout, 860, 420, 76, 100), tunnel=(tunnel, 860, 380, 84, 100), board=(board, 400, 240, 46, 92),
    pinbuild=(lambda: pin("blue", pin_hammer), 300, 290, 4, 92), pinkit=(lambda: pin("bottle", pin_shirt), 300, 290, 4, 92), pincoach=(lambda: pin("mustard", pin_coach), 300, 290, 4, 92), plinth=(lambda: plinth("blue"), 230, 170, -6, 100), plinth2=(lambda: plinth("tomato"), 230, 170, -6, 100), star3=(lambda: [(STACK.append(STACK[-1] @ Matrix.Translation((0, 0, 0.95)) @ Matrix.Rotation(-0.5, 4, "X")), bigstar("gold", 1.1), STACK.pop()) and None], 250, 250, 66, 84), starx=(lambda: [(STACK.append(STACK[-1] @ Matrix.Translation((0, 0, 0.95)) @ Matrix.Rotation(-0.5, 4, "X")), bigstar("#3a466e", 1.1), STACK.pop()) and None], 250, 250, 66, 84), gate=(w_gate, 360, 330, 70, 92))
if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in (sys.argv[2:] or S):
        f, w, h, cz, ppu = S[n]; reset()
        with at(rz=F): f()
        im = ink(shoot(out, w, h, cz, ppu=ppu, ss=3, men=True, plane=False), line=2.6, dots=5.4, thin=1.0, shadow=False); b = im.getchannel("A").getbbox(); im.crop(b).save(f"{out}/{n}.png"); print(n, im.size, flush=True)
