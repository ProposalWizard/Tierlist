"""The Rooftop: night, rain just stopped, a painted cage court on a flat roof, neon from the signs, the city a long way down."""
import math
import numpy as np
import common as c
FILM = (1.25, 1.16, (.98, .97, 1.06)); BOUNCE = "#4a4458"; Q = 78
NE = {"pink": "#ff3fa0", "blue": "#35b8ff", "warm": "#ffb060"}
LAMPS = [(-22, 4, "warm"), (10, 22, "warm"), (-30, -8, "warm"), (22, -6, "warm"), (0, -18, "warm"), (40, -18, "warm"), (38, 2, "warm"), (-8, 12, "warm")]
def light(k, P):
    k.sun((-.3, .2, .9), 1.5, "#a8b6ff", 4); k.sky("#4a58c8", "#9a5cc0", 1.7)
    for x, y, col in LAMPS: k.lamp(x, y - .6, 7.6, 6200, "#ffd0a0", .5)
    k.panel(40, -30.5, 4, 6, 3, 3600, NE["pink"], (30, -12, 0)); k.panel(-46, 8, 5, 8, 3, 3600, NE["blue"], (-30, 4, 0)); k.panel(4, 33, 6, 14, 3, 4200, NE["pink"], (2, 14, 0)); k.panel(-43, -24, 4, 6, 3, 2400, NE["blue"], (-30, -14, 0))
def neon(k, pts, col, r=.09): k.rail(k.mat("neon" + col, None, tint=NE[col], glow=(NE[col], 12), dirt=0), pts, r, 6)
def ring(k, x, y, z, r, col, n=18): neon(k, [(x + math.cos(t / n * 6.283) * r, y, z + math.sin(t / n * 6.283) * r) for t in range(n + 1)], col)
def build(k, P):
    con = k.mat("con", "concrete_floor_worn_001", 3, "#b8b0c0", bump=.6); met = k.mat("met", "corrugated_iron_02", 1.6, "#c0c4cc"); dk = k.mat("dk", None, tint="#2a2c34", dirt=.4, rough=.5); br = k.mat("rb", "brick_wall_02", 2.6, "#d8b0a0", bump=.9); E = P["edge"]
    for (ax, ay), (bx, by) in zip(E, E[1:] + E[:1]):
        L = math.hypot(bx - ax, by - ay); a = math.atan2(by - ay, bx - ax); nx, ny = math.sin(a), -math.cos(a); k.box(br, (ax + bx) / 2 + nx * .5, (ay + by) / 2 + ny * .5, 0, L + 1.4, .8, 1.3, a, .05); k.box(con, (ax + bx) / 2 + nx * .5, (ay + by) / 2 + ny * .5, 1.3, L + 1.6, 1.1, .18, a, .04)
        n = max(1, round(L / 4.5))
        if ay > -20 or True: [k.tube(dk, ax + (bx - ax) * i / n + nx * .5, ay + (by - ay) * i / n + ny * .5, 1.4, .07, .07, 3.2 if by + ay > -40 else 1.1, 6) for i in range(n + 1)]; [k.rail(dk, [(ax + nx * .5, ay + ny * .5, z), (bx + nx * .5, by + ny * .5, z)], .045, 5) for z in ((2.2, 3.1, 4.5) if by + ay > -40 else (1.9, 2.4))]
    for i, b in enumerate(P["blocks"]):
        w, x, y, r, d, a, h = b
        if w == "stairs": k.box(br, x, y, 0, r * 2, d * 2, h, 0, .05); k.box(con, x, y, h, r * 2 + .5, d * 2 + .5, .25, 0, .05); k.box(k.mat("doorr", "wood_planks_grey", 2, "#b8323a", mix=.85), x + .6, y - d - .05, 0, 1.6, .14, 2.9, 0, .02); k.box(k.mat("lampw", None, tint="#ffd9a0", glow=("#ffc27a", 9), dirt=0), x + .6, y - d - .2, 3.2, .7, .3, .2, 0, .02); k.lamp(x + .6, y - d - .8, 3, 260, "#ffc27a", .2)
        elif w == "tank":
            wd = k.mat("tankw", "weathered_brown_planks", 2, "#c8a080", bump=1); [k.box(dk, x + u * 1.9, y + v * 1.9, 0, .26, .26, 2.4, 0, .02) for u in (-1, 1) for v in (-1, 1)]; k.box(dk, x, y, 2.3, 5.4, 5.4, .2, .0, .03); k.tube(wd, x, y, 2.5, 2.8, 2.6, 3.6, 20, 0, .04, smooth=False); [k.tube(dk, x, y, z, 2.84, 2.82, .12, 20, 0, 0) for z in (3, 4, 5, 5.8)]; k.tube(met, x, y, 6.1, 3, .2, 1.3, 20, 0, .02, smooth=False)
        elif w == "aircon": cs = (r, d) if a == 0 else (d, r); k.box(k.mat("acb", "corrugated_iron_02", 2, "#d8dce4", mix=.5), x, y, .2, cs[0] * 2, cs[1] * 2, h - .2, 0, .08); k.box(dk, x, y, 0, cs[0] * 2 - .3, cs[1] * 2 - .3, .2); [k.tube(dk, x + u, y, h, .85, .85, .14, 16, 0, .02) or [k.box(met, x + u, y, h + .1, 1.5, .2, .05, t) for t in (.2, 1.25, 2.3)] for u in ((-1, 1) if cs[0] > 2 else (0,))]; k.tube(met, x + cs[0], y + .4, .5, .22, .22, 2.5, 8, 0, .02, (0, 1.57))
        elif w == "skylight": k.box(con, x, y, 0, r * 2, d * 2, .7, 0, .06); gl = k.mat("sky", None, tint="#ffdca0", glow=("#ffb860", 3.4), dirt=.1); k.box(gl, x, y, .7, r * 2 - .5, d * 2 - .5, .35, 0, .12); [k.box(dk, x - r + .5 + (r * 2 - 1) * q / 4, y, .72, .12, d * 2 - .3, .42, 0, .02) for q in range(5)]; k.box(dk, x, y, .72, r * 2 - .3, .12, .42, 0, .02); k.lamp(x, y, 2, 420, "#ffb860", .8)
        elif w == "vent": k.tube(met, x, y, 0, .7, .7, 1.5, 14, 0, .03); k.tube(met, x, y, 1.6, .95, .2, .6, 14, 0, .03); k.tube(dk, x, y, 1.45, .55, .55, .2, 12)
        elif w == "chimney": k.box(br, x, y, 0, 3, 3, 3.2, 0, .06); k.box(con, x, y, 3.2, 3.4, 3.4, .25, 0, .05); [k.tube(k.mat("pot", "clay_roof_tiles_03", 1, "#d98a5e"), x + u, y + v, 3.45, .32, .26, .8, 10) for u in (-.7, .7) for v in (-.7, .7)]
        elif w == "pallets": wd = k.mat("pal", "raw_plank_wall", 1.6, "#d8b080", bump=.8); [[k.box(wd, x + (q - 2) * .7, y, .1 + z * .36, .55, 2.2, .09, a + z * .06, .01) for q in range(5)] + [k.box(wd, x, y + v, z * .36, 3, .2, .12, a + z * .06, .01) for v in (-.9, 0, .9)] for z in range(3)]
        elif w == "sofa": k.model("sofa_03", x, y, 0, a + math.pi, 1.75, 1500)
        elif w == "planter": q = (r, d) if a == 0 else (d, r); k.box(k.mat("plw", "weathered_brown_planks", 1.6, "#a87858"), x, y, 0, q[0] * 2, q[1] * 2, .9, 0, .05); [c.bush(k, x + (t if a == 0 else 0), y + (0 if a == 0 else t), .9, 1.7, "#5f8a4a", "broad", 14) for t in (-.8, .7)]
        elif w == "sign": [k.box(dk, x + u, y, 0, .25, .25, 2.4, 0, .02) for u in (-2.4, 2.4)]; k.box(dk, x, y, 2.2, 6.2, .4, 3.4, 0, .05); ring(k, x, y + .3, 3.9, 1.25, "pink"); neon(k, [(x - 2.6, y + .3, 2.6), (x + 2.6, y + .3, 2.6)], "blue"); neon(k, [(x - 2.6, y + .3, 5.2), (x + 2.6, y + .3, 5.2)], "blue")
    for x, y, col in LAMPS: k.tube(dk, x, y + 1.2, 0, .16, .09, 7.4, 8) if (x, y) not in () else None; k.box(dk, x, y + .6, 7.3, .2, 1.4, .14); k.box(k.mat("lampw", None, tint="#ffe2b8", glow=("#ffd6a0", 16), dirt=0), x, y - .1, 7.18, .9, .8, .12, 0, .02)
    # the big sign across the back: a ball and a boot of light
    for x in (-6, 0, 6, 12): k.box(dk, x - 2, 32.6, 0, .3, .3, 5, 0, .02)
    k.box(dk, 2, 32.8, 4, 22, .4, 5.6, 0, .05); ring(k, -4, 32.4, 6.8, 2.1, "pink", 22); [neon(k, [(-4 + math.cos(t) * .9, 32.4, 6.8 + math.sin(t) * .9), (-4 + math.cos(t) * 2, 32.4, 6.8 + math.sin(t) * 2)], "pink", .07) for t in (.3, 1.56, 2.8, 4.07, 5.3)]; neon(k, [(0, 32.4, 5.2), (11, 32.4, 5.2)], "blue"); neon(k, [(0, 32.4, 8.4), (11, 32.4, 8.4)], "blue"); [neon(k, [(1 + q * 1.7, 32.4, 5.8), (2.2 + q * 1.7, 32.4, 6.8), (1 + q * 1.7, 32.4, 7.8)], "pink") for q in range(6)]
    # next door's roofs, lower down in the dark: only their tops
    R = k.rnd
    for x, y, w, d in ((-58, 30, 18, 16), (-34, 44, 18, 14), (-8, 46, 20, 12), (20, 46, 20, 14), (46, 40, 22, 18), (62, 14, 14, 20), (60, -14, 16, 22), (-62, 4, 14, 22), (-62, -24, 16, 20), (-30, -42, 22, 14), (-2, -44, 20, 14)):
        k.box(k.mat("far%d" % (abs(int(x)) % 3), ["brick_wall_02", "concrete_floor_worn_001", "brick_wall_02"][abs(int(x)) % 3], 3, ["#8a7a90", "#8a90a4", "#9a7a80"][abs(int(x)) % 3]), x, y, 0, w, d, 2.4 + R(0, 1), 0, .1); [k.box(k.mat("warmw", None, tint="#ffcf80", glow=("#ffb55a", 3), dirt=0), x + R(-.4, .4) * w, y + R(-.3, .3) * d, 2.6 + R(0, 1), 1.6, 1.1, .3, 0, .05) for _ in range(2)]; k.tube(met, x + R(-.3, .3) * w, y + R(-.3, .3) * d, 3, .6, .6, 1.4, 10)
    for p, q in (((-22, 5.2, 7), (-8, 13.2, 7)), ((-8, 13.2, 7), (10, 23.2, 7)), ((22, -4.8, 7), (38, 3.2, 7)), ((0, -16.8, 7), (22, -4.8, 7)), ((-30, -6.8, 7), (0, -16.8, 7))): c.string_lights(k, p, q, 15, 1.5)
def paint(k, g, P):
    n1, n2, n3 = g.noise(12, 5, 1), g.noise(2.2, 4, 2), g.noise(28, 3, 3); edge = -g.poly(P["edge"])
    # the street far below: blurred lights
    g.lay(tuple(np.array([.010, .012, .030], np.float32)) and (np.broadcast_to(np.array([.010, .012, .030], np.float32), (*g.X.shape, 3)), 0)); R = np.random.default_rng(5); glow = np.zeros((*g.X.shape, 3), np.float32); h, w = g.X.shape
    for i in range(420):
        x, y = R.integers(40, w - 40), R.integers(40, h - 40); r = int(R.integers(6, 30)); yy, xx = np.mgrid[-r:r + 1, -r:r + 1]; b = np.clip(r - np.hypot(xx, yy), 0, 2) / 2 * R.uniform(.05, .5); col = np.array([(1, .55, .2), (1, .25, .5), (.25, .6, 1), (1, .85, .6)][R.integers(4)], np.float32); sl = np.s_[max(0, y - r):y + r + 1, max(0, x - r):x + r + 1]; q = glow[sl]; q += (b[:q.shape[0], :q.shape[1], None] * col)
    roof = g.photo("bitumen", 3.4, "#b4b0c4", twice=True); m = g.soft(-edge - .9, .05); out_ = 1 - m; g.lay(roof, m); g.glow = glow * out_[..., None]; seam = np.minimum(np.abs(((g.X + 200) % 7) - 3.5), 9); g.mul(1 - .3 * g.soft(seam - .06, .03) * m); g.mul(np.where(edge > 0, .75 + .5 * n1, 1).astype(np.float32))
    # the painted court
    ct = lambda x, y, w_, d_: g.rect(x, y, w_, d_); worn = np.clip((g.noise(1.4, 4, 8) - .36) * 5, 0, 1) * .9 + .06; cx, cy = 0, -8; court = g.soft(ct(cx, cy, 14, 17), .05); base = g.photo("concrete_floor_worn_001", 3, "#5ad8d0", flat=.3); g.lay(base, court * worn)
    for s, col in ((1, "#ff5a9a"), (-1, "#ff9a3a")): g.lay(g.photo("concrete_floor_worn_001", 3, col, flat=.3), g.soft(g.circle(cx, cy + s * 17, 8), .05) * court * worn)
    g.lay(g.photo("concrete_floor_worn_001", 3, "#ffd84a", flat=.3), g.soft(g.circle(cx, cy, 3.6), .05) * worn); L = np.zeros_like(g.X)
    for d in (ct(cx, cy, 14, 17), g.circle(cx, cy, 3.6), *[np.maximum(g.circle(cx, cy + s * 17, 8), ct(cx, cy, 14, 17)) for s in (1, -1)]): L = np.maximum(L, g.soft(np.abs(d) - .12, .04))
    L = np.maximum(L, g.soft(np.abs(g.Y - cy) - .12, .04) * (np.abs(g.X) < 14)); g.marking(L, "#f6f4ff", .36)
    for x, y, r, col in ((-33, 2, 4.5, "#8a5bff"), (34, -14, 4, "#35d0b6"), (-2, 17, 5, "#ff5a9a")):
        for q in range(3): g.lay(g.photo("concrete_floor_worn_001", 3, [col, "#f6f4ff", col][q], flat=.3), g.soft(np.abs(g.circle(x, y, r - q * 1.3)) - .5, .05) * worn * (edge > 0))
    wet = np.clip((n3 * .55 + n2 * .45 - .54) * 8, 0, 1) * (edge > .2); g.mul(1 - .45 * wet); g.shine = wet; g.grain = m * .8
    for i, col in enumerate(("#d8d4e4", "#8a8498", "#c9a06a")): g.lay(col, g.scatter(700, .09, edge > 0, 20 + i) * .8)
