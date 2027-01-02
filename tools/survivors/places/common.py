"""Things more than one place has: trees, lamps, houses, cars, hedges, fences."""
import math
def tree(k, x, y, h, r=3.6, tint="#86a83a", bark="bark_willow", n=150, size=1.9, thick=.55, kind="broad"):
    m = k.mat("bark_" + bark, bark, 1.3, "#d8cfc0", bump=1.0); a = k.rnd(0, 6.28); k.tube(m, x, y, -.1, thick * 1.5, thick, h * .22, 12, a, 0); k.tube(m, x, y, h * .2, thick, thick * .62, h * .36, 10, a, 0, tilt=(k.rnd(-.05, .05), k.rnd(-.05, .05)))
    for i in range(5): b = a + i * 1.257 + .4; k.tube(m, x, y, h * .5, thick * .42, .07, h * .36, 6, b, 0, tilt=(0, .55 + .12 * (i % 3)))
    k.crown(x, y, h * .74, r, h * .56, tint, n, kind, size)
def fir(k, x, y, h, tint="#4f7d52", bark="bark_willow", snow=None):
    m = k.mat("bark_" + bark, bark, 1.3, "#b9a890", bump=1.0); k.tube(m, x, y, 0, .34, .06, h * .95, 8)
    for lay, (t, grow) in enumerate([(tint, 1)] + ([(snow, .93)] if snow else [])):
        C = []; L = 8
        for j in range(L):
            u = j / L; z = h * (.14 + .8 * u) + lay * .22; r = h * .34 * (1 - u) ** .85 + .35; n = max(5, int(13 * (1 - u) + 5))
            for i in range(n): a = i / n * 6.283 + j * .7 + lay * .2; C.append(((x + math.cos(a) * r * .12, y + math.sin(a) * r * .12, z), (math.cos(a), math.sin(a), .1), r * 1.3 * grow, k.rnd(.8, 1.15)))
        k.leaves("fir", C, t)
def hedge(k, pts, h=1.9, w=1.3, tint="#5f8a34", flower=None):
    inner = k.mat("hedge", "leafy_grass", 1.2, "#6f8a4a")
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        L = math.hypot(bx - ax, by - ay); a = math.atan2(by - ay, bx - ax); k.box(inner, (ax + bx) / 2, (ay + by) / 2, 0, L, w * .7, h * .86, a, .12); C = []; n = int(L * 8)
        for _ in range(n):
            t = k.rnd(); s = k.rnd(-1, 1); u = k.rnd(); top = u > .45; o = (-math.sin(a) * s * w * .5, math.cos(a) * s * w * .5) if top else (math.sin(a) * w * .42, -math.cos(a) * w * .42); z = h * k.rnd(.9, 1.02) if top else h * k.rnd(.2, .95); C.append(((ax + (bx - ax) * t + o[0], ay + (by - ay) * t + o[1], z), (o[0] * .6, o[1] * .6, 1 if top else .4), k.rnd(.7, 1.15), k.rnd(.75, 1.2)))
        k.leaves("broad", C, tint)
def bush(k, x, y, r, h, tint="#6f9a3a", kind="broad", n=26): k.leaves(kind, [((x + math.cos(a) * r * q * .7, y + math.sin(a) * r * q * .7, h * (.25 + .6 * (1 - q * q)) * k.rnd(.8, 1.1)), (math.cos(a) * q, math.sin(a) * q, .8), r * k.rnd(.7, 1.1), k.rnd(.75, 1.2)) for a, q in ((k.rnd(0, 6.28), math.sqrt(k.rnd())) for _ in range(n))], tint)
def house(k, x, y, w, d, h, roof="grey_roof_tiles", wall="red_brick", a=0.0, tint="#ffffff", door="#2c5a4a", chimney=True, lit=False):
    """a terraced house seen from the back garden: brick, slates, sills, a drainpipe"""
    c, s = math.cos(a), math.sin(a); at = lambda u, v: (x + u * c - v * s, y + u * s + v * c); b = k.mat(f"{wall}{tint}", wall, 2.6, tint, bump=.8); sl = k.mat("sill", "concrete_pavement", 2, "#d8d2c4"); gl = k.mat("glasslit", glow=("#ffc46b", 3.2), dirt=0) if lit else k.mat("glass", None, tint="#33424e", dirt=.2, rough=.3); wh = k.mat("paintw", "painted_plaster_wall", 2, "#e9e6dc", mix=.7); k.box(b, x, y, 0, w, d, h, a, .04); k.gable(k.mat(roof, roof, 2.4, "#cfd3d8", bump=1.1), x, y, h, w, d, d * .42, a, .3)
    for u in (-w * .26, w * .24):
        for z, hh in ((h * .58, h * .24), (h * .14, h * .28)):
            if z < h * .3 and u > 0: px, py = at(u, -d / 2 - .03); k.box(k.mat("door" + door, "wood_planks_grey", 2, door, mix=.85), px, py, 0, 1.3, .12, h * .42, a, .02); k.box(sl, *at(u, -d / 2 - .3), 0, 1.7, .6, .16, a); continue
            px, py = at(u, -d / 2 - .02); k.box(wh, px, py, z - .08, w * .25 + .24, .14, hh + .2, a, .02); k.box(gl, *at(u, -d / 2 - .07), z, w * .25, .1, hh, a, .01); k.box(wh, *at(u, -d / 2 - .1), z, .09, .1, hh, a, .01); k.box(sl, *at(u, -d / 2 - .16), z - .2, w * .25 + .5, .34, .14, a)
    k.tube(k.mat("pipe", None, tint="#2a2c30"), *at(w * .47, -d / 2 - .1), 0, .07, .07, h, 6)
    if chimney:
        px, py = at(w * .4, 0); k.box(b, px, py, h + d * .2, 1.1, .8, d * .42, a, .03)
        for e in (-.25, .25): k.tube(k.mat("pot", "clay_roof_tiles_03", 1, "#d98a5e"), px + e, py, h + d * .62, .17, .13, .5, 8)
def lamp_post(k, x, y, h=7.2, col="#26302e", glow="#ffd9a0", a=0.0, on=False, power=900):
    m = k.mat("iron" + col, None, tint=col, dirt=.4, rough=.5); k.tube(m, x, y, 0, .24, .15, .9, 8); k.tube(m, x, y, .8, .1, .07, h - .8, 8); k.ball(m, x, y, 1, .17); k.tube(m, x, y, h, .1, .36, .3, 8); k.tube(k.mat("lamp" + glow + str(on), None, tint=glow, glow=(glow, 9 if on else .6), dirt=0), x, y, h + .3, .33, .26, .62, 8, bevel=0); k.tube(m, x, y, h + .92, .42, .06, .34, 8)
    if on: k.lamp(x, y - .2, h + .2, power, glow, .35)
def rails(k, pts, h=1.5, col="#2f4a3c", gap=2.4, bars=2):
    m = k.mat("rail" + col, None, tint=col, dirt=.45, rough=.6)
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        L = math.hypot(bx - ax, by - ay); n = max(1, round(L / gap))
        for i in range(n + 1): k.tube(m, ax + (bx - ax) * i / n, ay + (by - ay) * i / n, 0, .07, .07, h, 6)
        for j in range(bars): z = h * (j + 1) / bars - .05; k.rail(m, [(ax, ay, z), (bx, by, z)], .05)
def planks(k, pts, h=2.5, col="#9a7a56"):
    m = [k.mat(f"plank{i}", "weathered_brown_planks", 2.2, c, bump=.8) for i, c in enumerate((col, "#8a6b4a", "#a88a66"))]
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        L = math.hypot(bx - ax, by - ay); a = math.atan2(by - ay, bx - ax); n = max(1, round(L / 2.6))
        for i in range(n): t = (i + .5) / n; k.box(m[i % 3], ax + (bx - ax) * t, ay + (by - ay) * t, 0, L / n - .06, .1, h * k.rnd(.95, 1.03), a, .02, (k.rnd(-.03, .03), 0)); k.box(m[1], ax + (bx - ax) * i / n, ay + (by - ay) * i / n, 0, .17, .17, h + .15, a, .03)
def bench(k, x, y, a, col="#a87848"):
    w = k.mat("slat" + col, "brown_planks_05", 1.4, col, bump=.8); i = k.mat("iron#26302e", None, tint="#26302e", dirt=.4, rough=.5); c, s = math.cos(a), math.sin(a); at = lambda u, v: (x + u * c - v * s, y + u * s + v * c)
    for j in range(3): k.box(w, *at(0, -.3 + j * .25), .68, 3.9, .2, .09, a, .02)
    for j in range(2): k.box(w, *at(0, .46), .98 + j * .3, 3.9, .08, .22, a, .02)
    for u in (-1.6, 0, 1.6): k.box(i, *at(u, 0), 0, .1, .9, .68, a, .02); k.box(i, *at(u, .5), 0, .1, .09, 1.45, a, .02)
def bin_(k, x, y, col="#2f5a46"): m = k.mat("bin" + col, None, tint=col, dirt=.5, rough=.5); k.tube(m, x, y, 0, .44, .5, 1.25, 14); k.tube(m, x, y, 1.25, .56, .5, .16, 14); k.tube(k.mat("dark", None, tint="#0c0e10", dirt=0), x, y, 1.4, .36, .34, .03, 12)
def car(k, x, y, a): k.model("covered_car", x, y, 0, a, 1.35, 2600)
def dugout(k, x, y, a): pass
def town(k, x, y, w, d, h, a=0.0, wall="plastered_wall", tint="#f0d9b8", roof="clay_roof_tiles_03", shop=None, lit=(0, 2, 3), shutter="#3f6f66"):
    """a town house: shop below, two rows of shuttered windows, tiled roof. Its front looks along -y turned by `a`. Lit windows glow"""
    c, s = math.cos(a), math.sin(a); at = lambda u, v: (x + u * c - v * s, y + u * s + v * c); b = k.mat(wall + tint, wall, 3, tint, bump=.7, mix=.35); st = k.mat("trim", "concrete_pavement", 2, "#e6dac4"); gl = k.mat("glass2", None, tint="#2a3340", dirt=.2, rough=.3); wm = k.mat("warm", None, tint="#ffcf80", glow=("#ffb55a", 2.6), dirt=0); sh = k.mat("shut" + shutter, "wood_planks_grey", 1.6, shutter, mix=.8); k.box(b, x, y, 0, w, d, h, a, .05); k.gable(k.mat("rt" + roof, roof, 2.6, "#e2c4b0", bump=1.1), x, y, h, w, d, d * .3, a, .35); k.box(st, *at(0, -d / 2 - .08), h * .38, w, .3, .25, a, .03); k.box(st, *at(0, -d / 2 - .1), h - .3, w + .2, .4, .3, a, .03); n = max(2, int(w / 2.9)); i = 0
    for row, z in ((0, h * .44), (1, h * .71)):
        for j in range(n):
            u = (j + .5) / n * w - w / 2; i += 1; k.box(wm if (i % 5) in lit else gl, *at(u, -d / 2 - .04), z, 1.05, .1, h * .17, a, .01); k.box(st, *at(u, -d / 2 - .16), z - .16, 1.5, .3, .14, a, .02)
            for e in (-.82, .82): k.box(sh, *at(u + e, -d / 2 - .1), z, .5, .1, h * .175, a, .02)
    if shop:
        k.box(k.mat("shop" + shop, "wood_planks_grey", 2, shop, mix=.8), *at(0, -d / 2 - .1), 0, w * .9, .24, h * .33, a, .03); k.box(wm, *at(-w * .16, -d / 2 - .22), .7, w * .44, .1, h * .2, a, .01); k.box(gl, *at(w * .28, -d / 2 - .22), .1, 1.3, .1, h * .25, a, .01); awning(k, *at(0, -d / 2 - 1.1), w * .9, 2, h * .3, a, shop)
def awning(k, x, y, w, d, z, a, col, drop=.7):
    c, s = math.cos(a), math.sin(a); n = max(3, round(w / .8)); A, B = k.mat("aw" + col, "cotton_jersey", 1, col, mix=.75), k.mat("awcream", "cotton_jersey", 1, "#f6ead0", mix=.7)
    for i in range(n): u = (i + .5) / n * w - w / 2; k.box(A if i % 2 else B, x + u * c, y + u * s, z, w / n, d, .07, a, .01, (drop / d, 0)); k.box(A if i % 2 else B, x + u * c + d / 2 * s, y + u * s - d / 2 * c, z - drop / 2 - .32, w / n, .05, .36, a, .01)
def stall(k, x, y, w, d, a, col, goods):
    c, s = math.cos(a), math.sin(a); at = lambda u, v: (x + u * c - v * s, y + u * s + v * c); wd = k.mat("slat#a87848", "brown_planks_05", 1.4, "#b98a58", bump=.8); A, B = k.mat("aw" + col, "cotton_jersey", 1, col, mix=.75), k.mat("awcream", "cotton_jersey", 1, "#f6ead0", mix=.7); k.box(wd, x, y, 0, w * 2 - .5, d * 2 - .9, 1.05, a, .03); k.box(wd, *at(0, -.1), 1.05, w * 2, d * 2 - .5, .1, a, .03)
    for u in (-1, 1):
        for v in (-1, 1): k.box(wd, *at(u * (w - .15), v * (d - .15)), 0, .14, .14, 3.2, a, .02)
    n = 8
    for i in range(n):
        u = (i + .5) / n * w * 2 - w
        for e in (-1, 1): k.box(A if i % 2 else B, *at(u, e * d * .52), 3.28, w * 2 / n, d * 1.14, .07, a, .01, (-e * .42 if e > 0 else .42, 0)); k.box(A if i % 2 else B, *at(u, e * d * 1.03), 2.62, w * 2 / n, .05, .4, a, .01)
    for i in range(5):
        for j in range(2): u, v = -w + .75 + i * (w * 2 - 1.5) / 4, -d + .75 + j * .85; k.box(wd, *at(u, v), 1.14, 1, .7, .22, a, .02); [k.ball(k.mat("good" + goods[(i + j) % len(goods)], None, tint=goods[(i + j) % len(goods)], dirt=.2), *at(u - .3 + (q % 3) * .3, v - .16 + (q // 3) * .32), 1.38, .17, n=7) for q in range(6)]
def string_lights(k, a, b, n=9, sag=1.2, flags=None):
    P = [(a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n, a[2] + (b[2] - a[2]) * t / n - sag * 4 * (t / n) * (1 - t / n)) for t in range(n + 1)]; k.rail(k.mat("wire", None, tint="#22242a", dirt=0), P, .025, 4)
    for i, p in enumerate(P[1:-1]):
        if flags: an = math.atan2(b[1] - a[1], b[0] - a[0]); k.box(k.mat("fl" + flags[i % len(flags)], None, tint=flags[i % len(flags)], dirt=.1), p[0], p[1], p[2] - .5, .5, .03, .5, an, 0)
        else: k.ball(k.mat("bulb", None, tint="#ffe2a8", glow=("#ffc870", 9), dirt=0), p[0], p[1], p[2] - .12, .13, n=6)
