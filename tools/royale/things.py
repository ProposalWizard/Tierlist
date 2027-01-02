"""Every building, drawn from plain shapes. `python things.py <out folder> [name ...]` writes one picture each, and the list with its anchor."""
import sys, json, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit; kit.SS = 3
A, B = "tomato", "cream"   # the club's two colours
def slab(s, ink="stone", h=0.14): box(0, 0, 0, s - 0.35, s - 0.35, h, ink, taper=0.97)
def boards(w, d, h, z, inks, t=0.12, gate=None):
    pass
def stripes(x, y, z, w, d, h, inks, n, axis="X", drop=0.0, scallop=True):
    """An awning: n strips sloping down towards +axis."""
    for i in range(n):
        c = inks[i % len(inks)]
        if axis == "X": yy = y - d / 2 + d * (i + 0.5) / n; k = d / n / 2; mesh([(x - w / 2, yy - k, z + h), (x - w / 2, yy + k, z + h), (x + w / 2, yy + k, z), (x + w / 2, yy - k, z), (x + w / 2, yy + k, z - 0.22), (x + w / 2, yy - k, z - 0.22)], [(0, 3, 2, 1), (3, 5, 4, 2)], c)
        else: xx = x - w / 2 + w * (i + 0.5) / n; k = w / n / 2; mesh([(xx - k, y - d / 2, z + h), (xx + k, y - d / 2, z + h), (xx + k, y + d / 2, z), (xx - k, y + d / 2, z), (xx + k, y + d / 2, z - 0.22), (xx - k, y + d / 2, z - 0.22)], [(0, 3, 2, 1)[::-1], (3, 5, 4, 2)[::-1]], c)
def window(x, y, z, w, h, face, ink="glass"):
    if face == "L": box(x, y, z, 0.06, w, h, ink)
    else: box(x, y, z, w, 0.06, h, ink)
def flagpole(x, y, z, h, ink, r=0.04):
    rod((x, y, z), (x, y, z + h), r, "navy"); a = z + h
    mesh([(x, y, a), (x - 0.25, y + 0.35, a - 0.06), (x - 0.5, y + 0.72, a), (x - 0.5, y + 0.72, a - 0.46), (x - 0.25, y + 0.35, a - 0.52), (x, y, a - 0.46)], [(0, 1, 4, 5), (1, 2, 3, 4), (5, 4, 1, 0), (4, 3, 2, 1)], ink)
def coin(x, y, z, r=0.3, tilt=(0, 0)):
    with at(x, y, z, rx=tilt[0], ry=tilt[1]): cyl(0, 0, 0, r, 0.1, "gold", n=16); cyl(0, 0, 0.1, r * 0.66, 0.02, "mustard", n=16)
def pile(x, y, z, n, r, seed=1, rad=0.27):
    R = random.Random(seed)
    for i in range(n): a = R.random() * 6.28; q = r * math.sqrt(R.random()); coin(x + math.cos(a) * q, y + math.sin(a) * q, z + (1 - q / r) * 0.55 * (i / n), rad, (R.uniform(-0.5, 0.5), R.uniform(-0.5, 0.5)))
def star(x, y, z, r, ink="sky", face=True):
    """A fat star standing up, facing the camera."""
    pts = [(math.sin(i / 10 * math.tau) * (r if i % 2 == 0 else r * 0.52), math.cos(i / 10 * math.tau) * (r if i % 2 == 0 else r * 0.52)) for i in range(10)]; d = Vector((1, 0.3, 0)).normalized(); s = Vector((-0.3, 1, 0)).normalized(); c = Vector((x, y, z))
    f = [c + s * a + Vector((0, 0, b)) + d * 0.14 for a, b in pts]; g = [p - d * 0.28 for p in f]; mesh(f + g, [tuple(range(10)), tuple(range(19, 9, -1))] + [(i, 10 + i, 10 + (i + 1) % 10, (i + 1) % 10) for i in range(10)], ink)
def lamp(x, y, z, h, a=0.785, k=1.0, rows=2, cols=3):
    with at(x, y, z, k=k):
        box(0, 0, 0, 0.5, 0.5, 0.16, "stone"); rod((-0.13, -0.13, 0.1), (-0.05, -0.05, h), 0.05, "iron"); rod((0.13, 0.13, 0.1), (0.05, 0.05, h), 0.05, "iron"); rod((0.13, -0.13, 0.1), (0.05, -0.05, h), 0.05, "iron"); rod((-0.13, 0.13, 0.1), (-0.05, 0.05, h), 0.05, "iron")
        for i in range(1, int(h / 0.55)): w = 0.13 - 0.08 * i * 0.55 / h; z0 = i * 0.55; rod((-w, -w, z0), (w, w, z0 + 0.3), 0.025, "iron"); rod((w, -w, z0), (-w, w, z0 + 0.3), 0.025, "iron")
        with at(0, 0, h, rz=a, ry=0.3):
            box(0, 0, -0.1, 0.16, 0.34 * cols + 0.12, 0.36 * rows + 0.14, "iron")
            for i in range(rows):
                for j in range(cols): cyl(0.08, (j - (cols - 1) / 2) * 0.34, 0.12 + i * 0.36, 0.14, 0.07, "gold", axis="X", n=12)
def pitch(w, d, z=0.02, n=8, lines=True, axis="X", goals=1.0):
    for i in range(n):
        c = "lawn" if i % 2 else "pitch"
        if axis == "X": box(-w / 2 + w * (i + 0.5) / n, 0, z, w / n, d, 0.05, c)
        else: box(0, -d / 2 + d * (i + 0.5) / n, z, w, d / n, 0.05, c)
    if not lines: return
    t = 0.07; h = 0.03; q = z + 0.045; a, b = w / 2 - 0.16, d / 2 - 0.16; c = "white"
    box(a, 0, q, t, b * 2, h, c); box(-a, 0, q, t, b * 2, h, c); box(0, b, q, a * 2, t, h, c); box(0, -b, q, a * 2, t, h, c)
    long = axis == "X"; box(0, 0, q, *((t, b * 2) if long else (a * 2, t)), h, c); k = min(a, b) * 0.34; m = 20
    mesh([(math.cos(i / m * math.tau) * r, math.sin(i / m * math.tau) * r, q + h) for r in (k, k - t) for i in range(m)], [(i, (i + 1) % m, m + (i + 1) % m, m + i)[::-1] for i in range(m)], c)
    for s in (1, -1):
        if long: box(s * (a - 0.35), 0, q, 0.7, b * 1.05, h * 0.9, c); box(s * (a - 0.33), 0, q + 0.004, 0.6, b * 1.05 - 0.14, h * 0.9 + 0.004, "pitch")
        else: box(0, s * (b - 0.35), q, a * 1.05, 0.7, h * 0.9, c); box(0, s * (b - 0.33), q + 0.004, a * 1.05 - 0.14, 0.6, h * 0.9 + 0.004, "pitch")
        if goals: 
            with at(*((s * a, 0, q) if long else (0, s * b, q)), rz=(0 if long else math.pi / 2) + (0 if s > 0 else math.pi)): goal(0.95 * goals, 0.55 * goals)
def goal(w, h, r=0.045, deep=0.42):
    """Mouth faces -X."""
    for y in (-w / 2, w / 2): rod((0, y, 0), (0, y, h), r, "white"); rod((0, y, h), (deep, y, 0), r * 0.5, "white")
    rod((0, -w / 2, h), (0, w / 2, h), r, "white"); rod((deep, -w / 2, 0.02), (deep, w / 2, 0.02), r * 0.5, "white")
    for i in range(1, 6): y = -w / 2 + w * i / 6; rod((0, y, h), (deep, y, 0), r * 0.28, "cream", 5)
    for i in range(1, 4): k = i / 4; rod((deep * k, -w / 2, h * (1 - k)), (deep * k, w / 2, h * (1 - k)), r * 0.28, "cream", 5)

def stand(w, rows, seat, seat2, roof=None, wall="cream", back=0.5, roofink="cream", z=0, ends=True, low=0.35, step=0.34, crowd=True, deep=0.36, tin=False):
    """A stand, its seats falling towards -Y... runs along X, back at +Y. Centre of the front edge at the origin."""
    R = random.Random(int(w * 10) + rows)
    for i in range(rows):
        h = low + step * i; box(0, deep * (i + 0.5), z, w, deep, h, seat if i % 2 == 0 else seat2)
        if crowd:
            m = int(w / 0.27)
            for j in range(m):
                if R.random() < 0.8: x = -w / 2 + w * (j + 0.5) / m; c = R.choice([A, A, B, "mustard", "navy", "sky"]); ball(x, deep * (i + 0.45), z + h + 0.12, 0.105, c, n=7); ball(x, deep * (i + 0.45), z + h + 0.27, 0.07, R.choice(["skin", "skin", "skin2"]), n=6)
    top = low + step * rows; d = rows * deep; box(0, d + 0.14, z, w + 0.1, 0.28, top + back, wall)
    if ends:
        for s in (1, -1): mesh([(s * (w / 2 + 0.07) + e, y, q) for e in (-0.07, 0.07) for y, q in ((0, z), (d + 0.28, z), (d + 0.28, z + top + back), (0, z + low + 0.25))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], wall)
    if roof:
        q = z + top + back + 0.25; n = max(4, int(w / 0.62)); f = roof * d
        for i in range(n):
            x0 = -w / 2 - 0.12 + (w + 0.24) * i / n; x1 = -w / 2 - 0.12 + (w + 0.24) * (i + 1) / n; c = roofink if i % 2 == 0 else ("stone" if roofink == "cream" else "cream") if not tin else roofink
            mesh([(x0, d + 0.45, q), (x1, d + 0.45, q), (x1, d - f, q + 0.42), (x0, d - f, q + 0.42), (x0, d + 0.45, q - 0.14), (x1, d + 0.45, q - 0.14), (x1, d - f, q + 0.16), (x0, d - f, q + 0.16)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (2, 6, 7, 3), (1, 5, 6, 2), (3, 7, 4, 0)], c)
        for s in (-1, -0.33, 0.33, 1): rod((s * w * 0.47, d - 0.1, z + top), (s * w * 0.47, d - 0.1, q), 0.05, "navy", 6)
def brickwall(x0, x1, y, h, ink, every=0.9):
    box((x0 + x1) / 2, y, 0, x1 - x0, 0.25, h, ink)

def stadium(l, broken=False):
    """Level 1: a park pitch with a rope and one wooden stand. Each level is a different place."""
    if l == 1:
        box(0, 0, 0, 7.5, 7.5, 0.1, "stone", taper=0.99); 
        with at(0, -0.35, 0.08): pitch(6.6, 4.9, n=8, goals=1.25)
        with at(0, -3.05, 0.1, rz=math.pi): stand(4.4, 2, "wood", "plank", roof=0.95, wall="plank", roofink=A, low=0.3)
        for x in (-3.55, -2.4, -1.25): rod((x, 2.45, 0.1), (x, 2.45, 0.75), 0.06, "white")
        for x in (1.25, 2.4, 3.55): rod((x, 2.45, 0.1), (x, 2.45, 0.75), 0.06, "white")
        rod((-3.55, 2.45, 0.62), (-1.25, 2.45, 0.62), 0.045, A); rod((1.25, 2.45, 0.62), (3.55, 2.45, 0.62), 0.045, A)
        with at(0, 2.95, 0.1): gate(1.9, 1.5, broken)
        with at(2.55, 3.0, 0.1): box(0, 0, 0, 1.5, 0.95, 0.95, "cream"); prism(0, 0, 0.95, 1.75, 1.2, 0.6, A, "X", end="cream"); window(0.77, 0, 0.3, 0.4, 0.36, "L", "navy"); window(0, 0.49, 0.25, 0.8, 0.45, "R", "navy")
        with at(-2.6, 3.0, 0.1): bench()
        flagpole(3.5, -3.3, 0.1, 2.6, A); flagpole(-3.5, -3.3, 0.1, 2.6, "mustard")
    elif l == 2:
        box(0, 0, 0, 7.7, 7.7, 0.12, "stone", taper=0.99)
        with at(0, 0, 0.1): pitch(5.1, 3.9, n=8, goals=1.15)
        with at(0, -2.1, 0.1, rz=math.pi): stand(5.6, 3, A, "brick", roof=0.9, wall="cream", roofink=A)
        with at(-2.72, 0, 0.1, rz=math.pi / 2): stand(3.9, 2, A, "brick", roof=0.95, wall="cream", roofink="cream")
        with at(2.72, 0, 0.1, rz=-math.pi / 2): stand(3.9, 1, A, "brick", wall="cream", back=0.3, low=0.3)
        for s in (-1, 1):
            with at(s * 1.95, 2.1, 0.1): stand(1.9, 2, A, "brick", wall="cream", back=0.15, low=0.28)
        with at(0, 2.85, 0.1): gate(1.7, 2.0, broken, A)
        for x, y in ((3.35, -3.35), (-3.35, -3.35), (-3.35, 3.35)): lamp(x, y, 0.1, 3.3, math.atan2(-y, -x), 0.95)
    elif l == 3:
        box(0, 0, 0, 7.9, 7.9, 0.14, "stone", taper=0.99)
        with at(0, 0, 0.1): pitch(4.4, 3.3, n=8, goals=1.05)
        with at(0, -1.8, 0.1, rz=math.pi): stand(5.4, 5, A, "brick", roof=0.75, wall="cream", roofink=A)
        with at(-2.36, 0, 0.1, rz=math.pi / 2): stand(3.5, 4, A, "brick", roof=0.75, wall="cream", roofink=A)
        with at(2.36, 0, 0.1, rz=-math.pi / 2): stand(3.5, 2, A, "brick", roof=0.6, wall="cream", roofink="cream", back=0.3)
        for s in (-1, 1):
            with at(s * 1.9, 1.8, 0.1): stand(1.75, 3, A, "brick", roof=0.6, wall="cream", back=0.25, roofink="cream")
        for x, y in ((-3.05, -2.75),): box(x, y, 0.1, 1.5, 1.6, 2.7, "cream", taper=0.96); box(x, y, 2.8, 1.6, 1.7, 0.25, A)
        with at(0, 3.1, 0.1): gate(1.8, 2.7, broken, A, grand=True)
        for x, y in ((3.5, -3.5), (-3.55, -3.55), (-3.5, 3.5)): lamp(x, y, 0.1, 4.6, math.atan2(-y, -x), 1.0, 3, 3)
        for s in (-1, 1): flagpole(s * 1.6, 3.5, 2.2, 1.6, "mustard")
def bench():
    box(0, 0, 0.3, 1.5, 0.4, 0.09, "wood"); box(0, -0.2, 0.5, 1.5, 0.08, 0.35, "wood")
    for s in (-1, 1): box(s * 0.6, 0, 0, 0.1, 0.36, 0.3, "navy")
def gate(w, h, broken=False, ink=A, grand=False):
    """The way in. Shut: studded doors. Broken: a hole with the doors hanging."""
    p = 0.42
    for s in (-1, 1): box(s * (w / 2 + p / 2), 0, 0, p, 0.7, h, "cream", taper=0.95); box(s * (w / 2 + p / 2), 0, h, p + 0.16, 0.86, 0.2, ink); ball(s * (w / 2 + p / 2), 0, h + 0.38, 0.22, "mustard")
    box(0, 0, h * 0.72, w, 0.5, h * 0.28, ink); box(0, 0.27, h * 0.78, w * 0.8, 0.06, h * 0.16, "cream")
    if grand: prism(0, 0, h, w, 0.6, 0.6, ink, "X", end=None); football(0, 0.25, h + 0.25, 0.3)
    if broken:
        box(0, -0.15, 0, w, 0.2, h * 0.72, "navy")
        with at(-w * 0.42, 0.45, 0, rz=-0.9, rx=-0.12): box(0, 0, 0, w * 0.46, 0.1, h * 0.66, "wood")
        with at(w * 0.3, 1.0, 0.02, rz=0.5, rx=-1.45): box(0, 0, 0, w * 0.46, 0.1, h * 0.66, "wood")
        for i in range(6): a = random.Random(i).uniform(-1, 1); box(a * w * 0.6, 0.7 + (i % 3) * 0.25, 0, 0.25, 0.16, 0.14, "plank" if i % 2 else "cream")
    else:
        for s in (-1, 1):
            box(s * w * 0.25, 0.1, 0, w * 0.49, 0.16, h * 0.72, "wood"); 
            for z in (0.18, 0.5): box(s * w * 0.25, 0.2, h * z, w * 0.45, 0.06, 0.13, "navy")
            ball(s * 0.12, 0.25, h * 0.36, 0.08, "gold", n=8)

def turnstile(l):
    slab(3); h = [1.35, 1.6, 1.95][l - 1]; box(-0.35, -0.35, 0.12, 1.7, 1.9, h, "mustard", taper=0.94); box(-0.35, -0.35, 0.12 + h, 2.1, 2.3, 0.22, "cream"); 
    if l == 1: box(-0.35, -0.35, 0.34 + h, 1.5, 1.7, 0.3, "mustard", taper=0.8)
    else: prism(-0.35, -0.35, 0.34 + h, 1.9, 2.1, 0.7, "mustard", "Y", end="cream"); 
    if l == 3: cyl(-0.35, -0.35, 0.85 + h, 0.34, 0.5, "cream", n=10); ball(-0.35, -0.35, 1.5 + h, 0.4, "gold", (1, 1, 0.8))
    window(0.47, -0.35, 0.75, 1.0, 0.6, "L", "navy"); box(0.62, -0.35, 0.62, 0.4, 1.2, 0.1, "cream"); window(-0.35, 0.57, 0.6, 0.9, 0.7, "R", "navy")
    # the drum you push through, far too big
    for y in ([0.95] if l < 3 else [0.95, -1.05]):
        with at(0.95, y, 0.12): cyl(0, 0, 0, 0.16, 1.15, "iron", n=10); ball(0, 0, 1.22, 0.2, "gold", n=10); [rod((0, 0, z), (math.cos(a) * 0.62, math.sin(a) * 0.62, z), 0.06, "slate", 6) for z in (0.45, 0.85) for a in (0.3, 2.4, 4.5)]
    pile(0.9, -0.95 if l < 3 else 0.0, 0.12, 5 + l * 4, 0.45, 3)
def office(l):
    slab(3); h = 1.2 + 0.22 * l; box(-0.3, -0.1, 0.12, 1.7, 2.3, h, "cream", taper=0.97); box(-0.3, -0.1, 0.12, 1.74, 2.34, 0.3, "brick")
    with at(0, 0, 0): stripes(0.0, -0.1, 0.12 + h, 2.5, 2.7, 0.75, ["mustard", "cream"], 8, "X")
    mesh([(-1.25, -1.45, 0.87 + h), (-1.25, 1.25, 0.87 + h), (-1.25, 1.25, h - 0.1), (-1.25, -1.45, h - 0.1)], [(0, 1, 2, 3)], "mustard"); mesh([(-1.25, 1.25, 0.87 + h), (1.25, 1.25, h + 0.12), (1.25, 1.25, h - 0.1), (-1.25, 1.25, h - 0.1)], [(0, 1, 2, 3)][::1], "mustard")
    window(0.55, -0.1, 0.62, 1.7, 0.62, "L", "navy"); box(0.72, -0.1, 0.5, 0.5, 2.0, 0.12, "mustard"); window(-0.3, 1.07, 0.5, 0.8, 0.8, "R", "navy")
    pile(0.95, 0.55, 0.12, 8 + 7 * l, 0.5 + 0.06 * l, 5, 0.25); pile(0.9, -0.75, 0.12, 4 + 6 * l, 0.42, 7, 0.25)
    with at(-0.5, -0.1, h + 1.2 + 0.1 * l, rz=0.25): # one great coin on the roof
        k = 0.5 + 0.1 * l; cyl(-0.1, 0, 0, k, 0.2, "gold", axis="X", n=22); cyl(0.1, 0, 0, k * 0.78, 0.03, "mustard", axis="X", n=22); ball(0.1, 0, 0, k * 0.4, "gold", (0.3, 1, 1), 12)
def scout(l):
    slab(3); h = 0.9 + 0.35 * l
    for x in (-0.75, 0.55):
        for y in (-0.75, 0.55): rod((x * 1.12 - 0.02, y * 1.12, 0.1), (x, y, h), 0.1, "plank", 6)
    for i in range(4): box(1.1, -0.05, 0.1 + i * h / 4, 0.1, 0.6, 0.08, "wood")
    rod((1.25, -0.32, 0.1), (0.75, -0.32, h), 0.05, "wood", 6); rod((1.25, 0.22, 0.1), (0.75, 0.22, h), 0.05, "wood", 6)
    box(-0.1, -0.1, h, 2.0, 2.0, 0.14, "wood"); box(-0.1, -0.1, h + 0.14, 1.6, 1.6, 0.95, "sky", taper=0.97); window(0.7, -0.1, h + 0.5, 1.1, 0.42, "L", "navy"); window(-0.1, 0.7, h + 0.5, 1.1, 0.42, "R", "navy")
    prism(-0.1, -0.1, h + 1.09, 2.2, 2.2, 0.8, "blue", "X", end="sky") if l < 3 else (cyl(-0.1, -0.1, h + 1.09, 1.35, 0.95, "blue", r2=0.1, n=8, smooth=False), flagpole(-0.1, -0.1, h + 1.9, 1.0, "mustard"))
    with at(0.55, 0.35, h + 1.35, rz=0.7, ry=0.12): [cyl(0, s * 0.2, 0, 0.19, 0.75, "navy", r2=0.26, axis="X", n=12, top="glass") for s in (-1, 1)]; rod((0, 0, -0.5), (0.1, 0, 0), 0.07, "navy")
    for i in range(l): star(0.95 - i * 0.55, 1.05, 0.5, 0.36, "sky")
def academy(l):
    slab(3); h = 1.15 + 0.2 * l; box(-0.15, -0.15, 0.12, 2.1, 2.1, h, "cream", taper=0.98); 
    for s in (-1, -0.33, 0.33, 1): cyl(1.02, -0.15 + s * 0.85, 0.12, 0.13, h, "white", n=10)
    box(0.95, -0.15, 0.12, 0.6, 2.3, 0.12, "cream"); window(-0.15, 0.92, 0.5, 1.3, 0.6, "R", "navy"); window(0.92, -0.15, 0.3, 0.6, 0.9, "L", "navy")
    box(0, -0.15, 0.12 + h, 2.5, 2.4, 0.2, "sky"); cyl(-0.1, -0.15, 0.32 + h, 0.95, 0.15, "cream", n=20)
    ball(-0.1, -0.15, 0.42 + h, 0.85, "blue", (1, 1, 0.9), 20); cyl(-0.1, -0.15, h + 1.1, 0.16, 0.25, "cream", n=8); star(-0.1, -0.15, h + 1.62, 0.42, "gold" if l > 2 else "sky")
    for i in range(l): star(1.0, 0.95 - i * 0.6, 0.45, 0.3, "sky")
def training(l):
    box(0, 0, 0, 3.8, 3.8, 0.1, "stone"); 
    with at(0, 0, 0.08): pitch(3.5, 3.5, n=7, lines=False); t = 0.07; [box(x, y, 0.06, a, b, 0.03, "white") for x, y, a, b in ((1.6, 0, t, 3.2), (-1.6, 0, t, 3.2), (0, 1.6, 3.2, t), (0, -1.6, 3.2, t))]
    with at(-1.35, 0.2, 0.12, rz=math.pi): goal(1.7, 1.05, 0.07, 0.55)
    for i in range(4): x, y = (1.15, -1.1 + i * 0.72) if i < 3 else (0.35, 1.2); cyl(x, y, 0.12, 0.2, 0.5, "mustard", r2=0.04, n=10); cyl(x, y, 0.28, 0.15, 0.12, "cream", r2=0.11, n=10)
    R = random.Random(2)
    for i in range(3): football([0.0, 0.34, 0.14][i] + 0.1, [1.0, 1.05, 0.7][i] - 1.7, 0.34, 0.19, i)
    if l > 1: [dummy(-0.25, -0.55 + i * 0.62, 0.12) for i in range(3)]
    if l > 2: [lamp(x, y, 0.1, 2.3, math.atan2(-y, -x), 0.7) for x, y in ((-1.6, -1.6), (1.6, 1.6))]
def dummy(x, y, z, k=1.0, ink="blue"):
    with at(x, y, z, k=k): cyl(0, 0, 0, 0.2, 0.08, "navy", n=10); box(0, 0, 0.08, 0.14, 0.3, 0.55, ink, ty=1.5); ball(0, 0, 0.8, 0.14, ink, n=10)
def changing(l):
    box(0, 0, 0, 3.7, 3.7, 0.12, "stone"); h = 1.0 + 0.1 * l; box(-0.95, 0, 0.1, 1.5, 3.1, h, "brick"); 
    n = 8
    for i in range(n): y = -1.7 + 3.4 * (i + 0.5) / n; mesh([(-1.85, y - 0.21, h + 0.0), (-1.85, y + 0.21, h + 0.0), (0.05, y + 0.21, h + 0.55), (0.05, y - 0.21, h + 0.55), (0.05, y + 0.21, h + 0.35), (0.05, y - 0.21, h + 0.35), (-1.85, y + 0.21, h - 0.1)], [(0, 3, 2, 1), (3, 5, 4, 2), (2, 4, 6, 1)], "tomato" if i % 2 else "cream")
    for y in (-1.0, 0, 1.0): window(-0.18, y, 0.25, 0.55, 0.85, "L", "navy")
    window(-0.95, 1.55, 0.5, 0.8, 0.5, "R", "navy")
    # the bath, steaming, and shirts on a line
    with at(0.95, 0.75, 0.12): cyl(0, 0, 0, 0.72, 0.55, "white", n=18); cyl(0, 0, 0.5, 0.58, 0.07, "sky", n=18); [ball(math.cos(a) * 0.3, math.sin(a) * 0.3, 0.62, 0.16, "white", n=8) for a in (0.4, 2.2, 3.9)]
    rod((1.7, -1.65, 0.1), (1.7, -1.65, 1.45), 0.06, "navy"); rod((0.2, -0.2, 0.1), (0.2, -0.2, 1.45), 0.06, "navy"); rod((1.7, -1.65, 1.38), (0.2, -0.2, 1.38), 0.025, "navy", 5)
    for i in range(3):
        k = 0.2 + i * 0.3
        with at(1.7 - 1.5 * k, -1.65 + 1.45 * k, 0.66, rz=math.atan2(1.45, -1.5)): shirt(["tomato", "mustard", "tomato"][i], 0.44)
    if l > 1: 
        with at(1.3, 1.55, 0.12, rz=1.2, k=0.8): bench()
def shirt(ink, s=0.5): mesh([(x * s, e, z * s) for e in (-0.04, 0.04) for x, z in ((-0.5, 0), (0.5, 0), (0.5, 0.85), (0.95, 0.65), (1.1, 1.05), (0.5, 1.5), (-0.5, 1.5), (-1.1, 1.05), (-0.95, 0.65), (-0.5, 0.85))], [tuple(range(10)), tuple(range(19, 9, -1))] + [(i, 10 + i, 10 + (i + 1) % 10, (i + 1) % 10) for i in range(10)], ink)
def rangeb(l):
    """Shooting range: a great target wall with holes, and a spring board of balls."""
    slab(3, "stone"); box(0.35, 0, 0.13, 1.7, 2.3, 0.05, "lawn"); w = 2.5; h = 1.7 + 0.25 * l
    box(-0.95, 0, 0.1, 0.22, w, h, A); box(-0.95, 0, 0.1 + h, 0.32, w + 0.2, 0.16, "cream")
    for y, z, r in ((-0.75, 0.55, 0.3), (0.75, 0.55, 0.3), (0, 1.25, 0.42)) + (((-0.8, 1.5, 0.25), (0.8, 1.5, 0.25)) if l > 1 else ()): cyl(-0.84, y, z, r, 0.04, "cream", axis="X", n=18); cyl(-0.82, y, z, r * 0.68, 0.05, A, axis="X", n=18); cyl(-0.8, y, z, r * 0.36, 0.06, "gold", axis="X", n=14)
    for i in range(3): football(0.95, -0.55 + i * 0.5, 0.35, 0.22, i)
    for s in (-1, 1): rod((-1.05, s * 0.9, 0.1), (-1.3, s * 1.1, 0.1), 0.06, "plank")
    if l > 2: star(-0.95, 0, h + 0.7, 0.45, "gold")
def keeperb(l):
    """Keeper school: a hut wearing one enormous glove."""
    slab(3); h = 1.0 + 0.12 * l; box(-0.1, -0.1, 0.12, 2.1, 2.1, h, "teal", taper=0.96); box(-0.1, -0.1, 0.12 + h, 2.35, 2.35, 0.2, "cream"); window(0.95, -0.1, 0.2, 0.7, 0.8, "L", "navy"); window(-0.1, 0.95, 0.5, 1.2, 0.5, "R", "navy")
    with at(-0.1, -0.1, 0.3 + h, rz=0.3, k=0.92 + 0.1 * l):
        cyl(0, 0, 0, 0.42, 0.28, "navy", n=14); cyl(0, 0, 0.28, 0.46, 0.16, "cream", n=14); ball(0, 0, 0.9, 0.6, "mustard", (0.62, 1, 0.95))
        for i in range(4): a = -0.36 + i * 0.24; rod((0, math.sin(a) * 1.25, 1.1), (0, math.sin(a) * 2.0, 1.75 + 0.16 * math.cos((i - 1.3) * 1.2)), 0.19, "mustard", 10); ball(0, math.sin(a) * 2.0, 1.75 + 0.16 * math.cos((i - 1.3) * 1.2), 0.19, "mustard", n=10)
        rod((0, -0.4, 0.75), (0, -0.95, 1.15), 0.2, "mustard", 10); ball(0, -0.95, 1.15, 0.2, "mustard", n=10); ball(0.3, 0, 0.9, 0.32, "cream", (0.5, 1, 1), 12)
    football(1.05, 1.05, 0.38, 0.24)
def tackleb(l):
    """Tackle yard: a wall of wooden men and a sled."""
    slab(3, "stone"); box(0.1, 0, 0.13, 2.4, 2.4, 0.04, "wood")
    for i in range(4): dummy(-0.75, -0.95 + i * 0.63, 0.15, 1.75, ["bottle", "bottle", "bottle", "bottle"][i])
    box(-1.0, 0, 0.1, 0.16, 2.6, 0.5, "plank")
    with at(0.7, 0.1, 0.16): box(0, 0, 0, 0.25, 1.8, 0.12, "iron"); [cyl(0.05, y, 0.1, 0.3, 0.75, A if k % 2 else "cream", n=14) for k, y in enumerate((-0.62, 0, 0.62))]
    if l > 1: [cyl(x, 1.1, 0.14, 0.26, 0.28, "navy", n=14) for x in (-0.3, 0.35)]
    if l > 2: flagpole(-1.1, -1.1, 0.1, 2.5, "mustard")
def hut(l):
    box(0, 0, 0, 1.8, 1.8, 0.1, "stone"); box(-0.1, -0.1, 0.1, 1.2, 1.2, 0.85, "wood", taper=0.95); prism(-0.1, -0.1, 0.95, 1.55, 1.55, 0.6, "mustard", "Y", end="wood"); window(0.5, -0.1, 0.12, 0.45, 0.65, "L", "navy")
    with at(0.35, 0.68, 0.1, rx=0.35): box(0, 0, 0, 0.12, 0.1, 0.9, "plank"); box(0, 0, 0.85, 0.5, 0.26, 0.26, "slate")
    ball(-0.1, -0.1, 1.5, 0.34, "gold", (1, 1, 0.75), 12); cyl(-0.1, -0.1, 1.44, 0.46, 0.06, "gold", n=14)
def cannon(l, part="base"):
    """Base and barrel apart: the barrel turns to face who it is after (drawn 16 ways)."""
    if part == "base": slab(3); cyl(0, 0, 0.12, 1.12, 0.3, "cream", n=8, smooth=False); cyl(0, 0, 0.42, 0.85, 0.18, "navy", n=16); [(box(x, y, 0.12, 0.34, 0.34, 0.5, A)) for x in (-1, 1) for y in (-1, 1)]; [football(1.0, 0.0 + i * 0.42 - 0.2, 0.36, 0.19, i) for i in range(2)]; return
    for s in (-1, 1): box(0, s * 0.56, 0.5, 0.75, 0.2, 0.75, A if l < 3 else "navy", tx=0.5)
    with at(0, 0, 1.12, ry=-0.42):
        c = ["iron", "navy", "tomato"][l - 1]; cyl(-0.7, 0, 0, 0.5, 1.65 + 0.12 * l, c, r2=0.44, axis="X", n=20); ball(-0.7, 0, 0, 0.5, c); m = 0.95 + 0.12 * l
        cyl(m - 0.18, 0, 0, 0.58, 0.3, "gold" if l > 1 else "slate", axis="X", n=20); cyl(-0.35, 0, 0, 0.55, 0.16, "gold" if l > 1 else "slate", axis="X", n=20); cyl(m + 0.1, 0, 0, 0.42, 0.04, "navy", axis="X", n=20); football(m + 0.02, 0, 0, 0.36)
def tower(l):
    h = 2.1 + 0.25 * l; box(0, 0, 0, 1.8, 1.8, 0.1, "stone"); c = ["plank", "plank", "iron"][l - 1]
    for x in (-1, 1):
        for y in (-1, 1): rod((x * 0.72, y * 0.72, 0.05), (x * 0.52, y * 0.52, h), 0.1, c, 6)
    for i in range(2): z0, z1 = 0.25 + i * (h - 0.3) / 2, 0.25 + (i + 0.9) * (h - 0.3) / 2; k = 0.68 - i * 0.09; [rod((k, -k * s, z0), (k, k * s, z1), 0.05, c, 5) for s in (1, -1)]; [rod((-k * s, k, z0), (k * s, k, z1), 0.05, c, 5) for s in (1, -1)]
    box(0, 0, h, 1.55, 1.55, 0.14, "wood"); 
    for a, b, w, d in ((0.72, 0, 0.1, 1.55), (-0.72, 0, 0.1, 1.55), (0, 0.72, 1.55, 0.1), (0, -0.72, 1.55, 0.1)): box(a, b, h + 0.14, w, d, 0.42, A if l < 3 else "navy"); 
    for x in (-1, 1):
        for y in (-1, 1): box(x * 0.72, y * 0.72, h + 0.1, 0.16, 0.16, 0.62, "cream")
    with at(1.0, 0.95, 0.1, k=0.9): football(0, -0.3, 0.2, 0.2); football(-0.1, 0.05, 0.2, 0.2, 1)
def sprinkler(l):
    box(0, 0, 0, 1.75, 1.75, 0.1, "stone"); cyl(0, 0, 0.1, 0.78, 0.16, "sky", n=18); cyl(0, 0, 0.1, 0.62, 0.2, "blue", n=18); cyl(0, 0, 0.25, 0.3, 0.6, "gold", r2=0.2, n=12); ball(0, 0, 1.0, 0.34, "gold"); cyl(0, 0, 1.28, 0.16, 0.16, "iron", n=10)
    for i in range(2 + l): a = i / (2 + l) * math.tau + 0.5; rod((0, 0, 1.0), (math.cos(a) * 0.75, math.sin(a) * 0.75, 1.18), 0.1, "gold", 8, 0.13); rod((math.cos(a) * 0.72, math.sin(a) * 0.72, 1.17), (math.cos(a) * 0.85, math.sin(a) * 0.85, 1.21), 0.16, A, 8)
    with at(0.55, 0.55, 0.1): cyl(0, 0, 0, 0.3, 0.1, "bottle", n=12); cyl(0, 0, 0.1, 0.22, 0.1, "bottle", n=12)
def lobber(l):
    slab(3); box(0, 0, 0.12, 2.3, 2.3, 0.35, "cream", taper=0.92); cyl(0, 0, 0.47, 0.95, 0.5, "bottle", n=10, r2=0.85, smooth=False); cyl(0, 0, 0.9, 0.8, 0.75, "iron" if l < 3 else A, r2=0.88, n=20); cyl(0, 0, 1.6, 0.98, 0.2, "gold" if l > 1 else "slate", n=20); cyl(0, 0, 1.77, 0.72, 0.05, "navy", n=20); ball(0, 0, 1.75, 0.6, "brick", n=18)
    for a in (0, 1.05, 2.1): mesh([(math.cos(a) * math.cos(t) * 0.615, math.sin(a) * math.cos(t) * 0.615, 1.75 + math.sin(t) * 0.615) for t in [i * math.pi / 12 for i in range(13)]] + [(math.cos(a) * math.cos(t) * 0.615 + -math.sin(a) * 0.05, math.sin(a) * math.cos(t) * 0.615 + math.cos(a) * 0.05, 1.75 + math.sin(t) * 0.615) for t in [i * math.pi / 12 for i in range(13)]], [(i, i + 1, 14 + i, 13 + i) for i in range(12)] + [(13 + i, 14 + i, i + 1, i) for i in range(12)], "navy")
    for x in (-1, 1):
        for y in (-1, 1): box(x * 0.98, y * 0.98, 0.12, 0.36, 0.36, 0.75, A)
def flagb(l):
    cyl(0, 0, 0, 0.3, 0.1, "stone", n=12); rod((0, 0, 0), (0, 0, 1.5), 0.05, "white"); 
    for i in range(2):
        for j in range(2): mesh([(-0.02 - (i + k[0]) * 0.28, (i + k[0]) * 0.28, 1.5 - (j + k[1]) * 0.27) for k in ((0, 0), (1, 0), (1, 1), (0, 1))], [(0, 1, 2, 3), (3, 2, 1, 0)], "tomato" if (i + j) % 2 else "gold")
WALL = [("plank", "wood", "wood"), ("cream", "tomato", "mustard"), ("navy", "tomato", "sky")]
def wall_post(l): c = WALL[l - 1][0]; h = [0.85, 1.0, 1.15][l - 1]; box(0, 0, 0, 0.44, 0.44, h, c, taper=0.9); box(0, 0, h, 0.56, 0.56, 0.15, ["wood", "mustard", "gold"][l - 1], taper=0.8)
def wall_link(l, axis, k=0):
    """The board between two posts, half a square each side of the middle."""
    h = [0.72, 0.9, 1.02][l - 1]; c = WALL[l - 1][1 + k]; n = 4; 
    with at(rz=0 if axis == "X" else math.pi / 2):
        if l == 1: [box(-0.375 + i * 0.25, 0, 0, 0.23, 0.13, h + (0.06 if (i + k) % 2 else -0.03), "wood" if i % 2 else "plank") for i in range(4)]; box(0, 0.09, h * 0.55, 1.0, 0.07, 0.13, "plank"); box(0, -0.09, h * 0.55, 1.0, 0.07, 0.13, "plank"); return
        box(0, 0, 0.06, 1.0, 0.2, h, c); box(0, 0, 0, 1.0, 0.26, 0.12, "navy")
        s = "cream" if l == 2 else "gold"
        for f in (1, -1): mesh([(-0.18, f * 0.105, 0.16), (0.1, f * 0.105, 0.16), (0.3, f * 0.105, h - 0.06), (0.02, f * 0.105, h - 0.06)], [(0, 1, 2, 3), (3, 2, 1, 0)], s)
        box(0, 0, h + 0.03, 1.0, 0.26, 0.09, "cream" if l == 2 else "gold")
def tree(k):
    if k == 0:
        cyl(0, 0, 0, 0.2, 0.7, "plank", n=8)
        for i, (r, z) in enumerate(((1.0, 0.55), (0.8, 1.2), (0.55, 1.85))): cyl(0, 0, z, r, 1.05, ["leaf2", "leaf", "leaf3"][i], r2=0.05, n=9, smooth=False)
    elif k == 1: cyl(0, 0, 0, 0.18, 0.9, "plank", n=8); ball(0, 0, 1.5, 0.85, "leaf", (1, 1, 0.9), 14); ball(0.45, 0.2, 1.15, 0.5, "leaf3", n=12); ball(-0.3, 0.45, 1.25, 0.5, "leaf3", n=12); ball(0.1, -0.1, 2.0, 0.5, "leaf3", n=12)
    elif k == 2: ball(0, 0, 0.3, 0.5, "leaf3", (1, 1, 0.8), 12); ball(0.35, 0.25, 0.22, 0.34, "leaf", n=10); ball(-0.25, 0.4, 0.2, 0.3, "leaf", n=10)
    else: [ball(x, y, z, r, "stone", (1, 1, 0.75), 8) for x, y, z, r in ((0, 0, 0.2, 0.45), (0.4, 0.3, 0.12, 0.28))]
def rubble(s):
    R = random.Random(s); box(0, 0, 0, s - 0.5, s - 0.5, 0.08, "stone")
    for i in range(s * 6): a, q = R.random() * 6.28, (s * 0.36) * R.random() ** 0.7; h = 0.5 * (1 - q / (s * 0.5)) + 0.12; c = R.choice(["cream", "plank", "wood", "brick", "slate", "stone", "navy"]); 
    R = random.Random(s + 9)
    for i in range(s * 7):
        a, q = R.random() * 6.28, (s * 0.38) * R.random() ** 0.6
        with at(math.cos(a) * q, math.sin(a) * q, 0.05 + 0.3 * (1 - q / (s * 0.5)) * R.random(), rz=R.random() * 3, rx=R.uniform(-0.6, 0.6), ry=R.uniform(-0.5, 0.5)): box(0, 0, 0, R.uniform(0.25, 0.8), R.uniform(0.15, 0.4), R.uniform(0.1, 0.25), R.choice(["cream", "plank", "wood", "brick", "slate", "stone"]))
def scaffold(s):
    """What stands there while it is being built."""
    k = s / 2 - 0.35; h = 0.9 + s * 0.28; box(0, 0, 0, s - 0.4, s - 0.4, 0.1, "stone"); box(0, 0, 0.1, s * 0.55, s * 0.55, h * 0.5, "cream", "navy")
    for x in (-1, 0, 1):
        for y in (-1, 0, 1):
            if x or y: rod((x * k, y * k, 0), (x * k, y * k, h), 0.055, "wood", 6)
    for z in (h * 0.5, h): [rod((-k, y * k, z), (k, y * k, z), 0.045, "wood", 6) for y in (-1, 1)]; [rod((x * k, -k, z), (x * k, k, z), 0.045, "wood", 6) for x in (-1, 1)]
    box(k, 0, h * 0.5, 0.5, s - 0.7, 0.08, "plank"); box(0, k, h * 0.5, s - 0.7, 0.5, 0.08, "plank"); rod((k, -k, 0), (k, k, h * 0.5), 0.04, "wood", 5); rod((-k, k, 0), (k, k, h * 0.5), 0.04, "wood", 5)
def sign():
    for s in (-1, 1): rod((-s * 0.5, s * 0.5, 0), (-s * 0.5, s * 0.5, 1.0), 0.07, "plank")

LIST = {}
for l in (1, 2, 3):
    LIST[f"stadium{l}"] = (lambda l=l: stadium(l), 8, [3.2, 3.9, 5.4][l - 1]); LIST[f"stadium{l}x"] = (lambda l=l: stadium(l, True), 8, [3.2, 3.9, 5.4][l - 1])
    for n, f, s, t in (("turnstile", turnstile, 3, 3.6), ("office", office, 3, 3.4), ("scout", scout, 3, 4.2), ("academy", academy, 3, 3.9), ("training", training, 4, 2.6), ("changing", changing, 4, 2.2), ("range", rangeb, 3, 3.3), ("keeper", keeperb, 3, 4.3), ("tackle", tackleb, 3, 2.8), ("tower", tower, 2, 3.4), ("sprinkler", sprinkler, 2, 1.7), ("lobber", lobber, 3, 2.5)): LIST[f"{n}{l}"] = (lambda f=f, l=l: f(l), s, t)
    LIST[f"cannon{l}"] = (lambda l=l: cannon(l), 3, 1.2)
    for i in range(16): LIST[f"barrel{l}-{i}"] = (lambda l=l, i=i: in_turn(l, i), 2, 2.4)
    LIST[f"post{l}"] = (lambda l=l: wall_post(l), 1, 1.4)
    for a in "XY":
        for k in (0, 1): LIST[f"link{l}{a}{k}"] = (lambda l=l, a=a, k=k: wall_link(l, a, k), 1, 1.3)
def in_turn(l, i):
    with at(rz=i / 16 * math.tau): cannon(l, "barrel")
LIST["hut1"] = (lambda: hut(1), 2, 2.2); LIST["flag1"] = (lambda: flagb(1), 1, 1.7)
for k, t in ((0, 3.0), (1, 2.6), (2, 0.9), (3, 0.6)): LIST[f"tree{k}"] = (lambda k=k: tree(k), 2, t)
for s in (1, 2, 3, 4): LIST[f"rubble{s}"] = (lambda s=s: rubble(s), s, 0.9); LIST[f"scaffold{s}"] = (lambda s=s: scaffold(s), s, 1.2 + s * 0.28)
LIST["scaffold8"] = (lambda: scaffold(8), 8, 3.4)
def draw(name, out):
    f, s, t = LIST[name]; reset(); random.seed(name); f(); w, h, up, side = size_for(s, t); p = shoot(out, w, h, up, cx=side, ss=3)
    im = ink(p, ss=3, line=1.5 if s > 1 else 1.3, shadow=not name.startswith("barrel") ); im.save(f"{out}/{name}.png"); return [w, h, w / 2 - side, h / 2 + up]
if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); names = [n for n in LIST if not sys.argv[2:] or any(n == a or (a.endswith("*") and n.startswith(a[:-1])) for a in sys.argv[2:])]; f = f"{out}/list.json"; L = json.load(open(f)) if os.path.exists(f) else {}
    so = os.dup(1); nul = os.open(os.devnull, os.O_WRONLY)
    for n in names: os.dup2(nul, 1); L[n] = draw(n, out); os.dup2(so, 1); print(n, L[n][:2], flush=True); json.dump(L, open(f, "w"))
