"""Sunday Park: low autumn sun, two worn pitches on top of each other, mud in both goalmouths, terraced houses behind the hedge."""
import math
import numpy as np
import common as c
PPM = 20; FILM = (1.02, 1.05, (1.03, 1.0, .95)); BOUNCE = "#5f7a34"
AUTUMN = ["#8aa83a", "#c99a2e", "#9bb03c", "#d0762a", "#86a03c", "#b9a83a", "#7f9c3a"]
def light(k, P): k.sun(P["sun"], 5.2, "#ffdfae", 2.2); k.sky("#a9c6ea", "#efe6d4", 1.5)
def build(k, P):
    import random
    wood = k.mat("slat#a87848", "brown_planks_05", 1.4, "#a87848", bump=.8); stone = k.mat("kerb", "concrete_moss", 2, "#cfc8b6")
    for i, b in enumerate(P["blocks"]):
        w, x, y, r, d, a, h = b
        if w == "tree": c.tree(k, x, y, h, 3.5, AUTUMN[i % 7], n=170)
        elif w == "bench": c.bench(k, x, y, a if x > 0 or a == 0 else a + math.pi * 0, "#a87848")
        elif w == "table": k.model("wooden_picnic_table", x, y, 0, a, 1.45, 1600)
        elif w == "bin": c.bin_(k, x, y)
        elif w == "log": k.tube(k.mat("barklog", "bark_willow", 1.3, "#d8cfc0", bump=1), x - math.cos(a) * 2.1, y - math.sin(a) * 2.1, .5, .55, .48, 4.2, 14, a, tilt=(0, math.pi / 2)); k.tube(k.mat("cutwood", "raw_plank_wall", 1, "#e0b887"), x - math.cos(a) * 2.13, y - math.sin(a) * 2.13, .5, .46, .46, .05, 14, a, tilt=(0, math.pi / 2)); c.bush(k, x + .8, y - .6, .5, .7, "#8fa84a", n=8)
        elif w == "pond":
            for j in range(int(r * 4.2)): t = j / int(r * 4.2) * 6.283; px, py = x + math.cos(t) * (r + .1), y + math.sin(t) * (r + .1); inn = any(q[0] == "pond" and q is not b and math.hypot(px - q[1], py - q[2]) < q[3] - .1 for q in P["blocks"]); None if inn else k.model("boulder_01", px, py, -.25, k.rnd(0, 6), k.rnd(.35, .62), 130)
            for j in range(7): t = k.rnd(.4, 2.6); c.bush(k, x + math.cos(t) * (r + .5), y + math.sin(t) * (r + .5), .8, 1.3, "#8f9c3c", "fir", 9)
        elif w == "bandstand":
            k.tube(k.mat("brickdrum", "weathered_brown_planks", 2, "#c9b79a"), x, y, 0, r, r, .8, 16, bevel=.04, smooth=False); k.tube(k.mat("decking", "wood_planks_grey", 2.4, "#c8b08c"), x, y, .8, r - .1, r - .1, .06, 16, smooth=False); g = k.mat("green", None, tint="#2f6a52", dirt=.35, rough=.5); wh = k.mat("cream", None, tint="#e8e0c8", dirt=.35, rough=.6)
            for j in range(8): t = j * math.pi / 4 + .39; px, py = x + math.cos(t) * (r - .5), y + math.sin(t) * (r - .5); k.tube(wh, px, py, .8, .13, .1, 4, 8); k.tube(g, px, py, .8, .2, .16, .5, 8); t2 = t + math.pi / 4; q = (x + math.cos(t2) * (r - .5), y + math.sin(t2) * (r - .5)); [k.rail(g, [(px, py, z), (*q, z)], .05) for z in (1.3, 1.75)] if j not in (0, 5) else None; k.rail(wh, [(px, py, 4.7), (*q, 4.7)], .14)
            k.tube(k.mat("bandroof", "grey_roof_tiles", 2, "#bfeedd", bump=1), x, y, 4.75, r + .7, .5, 1.9, 8, math.pi / 8, bevel=.05, smooth=False); k.tube(g, x, y, 6.6, .5, .3, .5, 8); k.ball(k.mat("gold", None, tint="#d8a53a", dirt=.2), x, y, 7.3, .25)
        elif w == "hut":
            br = k.mat("red_brick", "red_brick", 2.6, "#f0d8c8", bump=.8); k.box(br, x, y, 0, r * 2, d * 2, h * .72, 0, .04); k.gable(k.mat("hutroof", "clay_roof_tiles_03", 2.2, "#c8a08a", bump=1), x, y, h * .72, r * 2, d * 2, 1.5, 0, .5); wh = k.mat("paintw", "painted_plaster_wall", 2, "#e9e6dc", mix=.7)
            for u, col in ((-3.6, "#2b5f8a"), (-1.2, "#2b5f8a"), (3.3, "#8a2f2a")): k.box(wh, x + u, y - d - .02, 0, 1.75, .12, 2.75, 0, .02); k.box(k.mat("door" + col, "wood_planks_grey", 2, col, mix=.85), x + u, y - d - .07, .05, 1.45, .12, 2.55, 0, .02)
            k.box(k.mat("shutter", "corrugated_iron_02", 1.6, "#d8d0b8"), x + 1, y - d - .05, 1.1, 1.9, .12, 1.3, 0, .02); k.box(wood, x + 1, y - d - .3, 1, 2.2, .5, .1, 0, .02); k.model("metal_trash_can", x + 5, y - d - .8, 0, 0, 1.45, 500)
    # what is behind the edge: hedge, rails, trees, a road with cars, houses
    c.hedge(k, [(-57, -34), (-60, 4), (-54, 36), (-40, 44), (-24, 46), (-10, 46)], 2.1, 1.5); c.hedge(k, [(14, 46.5), (36, 43), (50, 34), (56, 14)], 2.1, 1.5); c.hedge(k, [(60, -2), (56, -32), (44, -44)], 2.0, 1.5, "#6a8f38")
    c.rails(k, [(-54, -37), (-34, -44), (-5, -47), (28, -45), (43, -42)], 1.5, "#2f4a3c", 2.6)
    for i, (x, y, h) in enumerate([(-64, -20, 10), (-66, 12, 11), (-61, 30, 10), (-50, 46, 10), (-66, -40, 10), (64, 8, 11), (62, 26, 10), (52, 42, 10), (66, -18, 10), (62, -42, 10), (-70, 48, 11), (70, 46, 11), (-20, 50, 8.5), (24, 51, 8.5)]): c.tree(k, x, y, h, 4.2, AUTUMN[(i * 3 + 1) % 7], n=95, size=2.3)
    for i in range(11): x = -62 + i * 12.4; c.house(k, x, 62, 12.3, 8, 7.4, ["grey_roof_tiles", "roof_slates_02"][i % 2], "red_brick", 0, ["#ffe9dc", "#f2dccb", "#ffffff"][i % 3], ["#2c5a4a", "#8a2f2a", "#23406a", "#c9a23a"][i % 4])
    c.planks(k, [(-68, 54.5), (68, 54.5)], 2.3)
    for x, y, a in ((-30, -52, 1.57), (-18, -52.3, 1.57), (12, -52, 1.57), (36, -52.2, 1.55), (52, -52, 1.6)): c.car(k, x, y, a)
    for x, y in ((-48, -24), (-49, 22), (47, -21), (40, 27), (-20, -38.2), (17, -38.5)): c.lamp_post(k, x, y)
    for x, y, r in ((-52, -6, 1.2), (-50, 16, 1.3), (52, 4, 1.2), (49, -20, 1.3), (-27, 41, 1.3), (22, 41, 1.2), (-35, -40, 1.2), (34, -38, 1.3)): c.bush(k, x, y, r, 1.3, "#7f9f3a", "flower" if x > 0 else "blossom", 24)
    # a Sunday morning left lying about
    bag = k.mat("kitbag", "cotton_jersey", .8, "#c8452e", mix=.6); ora = k.mat("cone", None, tint="#f07a22", dirt=.25)
    for x, y, a in ((-3, 31.8, .3), (-1.6, 32.1, 1.2), (8, 31.9, .1)): k.box(bag, x, y, 0, 1.5, .7, .62, a, .2)
    for x, y in ((-24, 8), (-24, -6), (24, 19), (25.5, -2)): k.tube(ora, x, y, 0, .28, .05, .72, 10); k.box(ora, x, y, 0, .62, .62, .06, .3)
def paint(k, g, P):
    n1, n2, n3 = g.noise(14, 5, 1), g.noise(3.2, 4, 2), g.noise(34, 3, 3); g.lay(g.photo("leafy_grass", 4.6, "#9cc48e", twice=True)); g.lay(g.photo("grass_ground", 3.8, "#8fb884", .5), (n1 - .46) * 6); g.lay(g.photo("withered_grass", 4.2, "#c9cf98", 1.1), (n3 - .6) * 5 * (n2 + .3))
    inside = -g.poly(P["edge"]); main = g.rect(0, -4, 23, 29.5); g.mul(np.where(main < 0, np.where(np.sin((g.Y + 4) * math.pi / 4.9) > 0, 1.13, .9), 1).astype(np.float32)); g.mul(.72 + .56 * n1[..., None] * np.array([1.05, 1, .85], np.float32))
    g.pitch(-4, 3, 40, 50, "#9fc3d8", .62, .1, 0); g.pitch(0, -4, 46, 58, "#f3f0e0", .50, .13)
    earth = g.photo("brown_mud_leaves_01", 3.6, "#b3a894", flat=.25); wet = g.photo("brown_mud_03", 3, "#8a7f74"); mud = np.zeros_like(g.X)
    for z in P["zones"]: mud = np.maximum(mud, 1.25 - np.hypot((g.X - z[1]) / 1.25, g.Y - z[2]) / z[3])
    for x, y, r, s in ((0, -30, 4.2, 1.6), (0, -4, 3, 1), (-24, 2, 3, .5), (23.5, -6, 3, .5), (3, 30.5, 5, 2)): mud = np.maximum(mud, 1.1 - np.hypot((g.X - x) / s, g.Y - y) / r)
    mud = mud + (n2 - .5) * 1.1 + (n1 - .5) * .5; g.lay(earth, mud * 3 - .35); g.lay(wet, mud * 3 - 1.55)
    pud = np.clip((mud - .92 + (g.noise(1.7, 3, 9) - .5) * .8) * 6, 0, 1); g.lay("#4a4a46", pud * .75); g.shine = pud
    # the path: round the outside, to the hut and the bandstand
    ring = k.smooth([(-50, -20), (-37, -33.5), (-22, -37.5), (-2, -36.8), (24, -34.6), (41, -26.5), (47.5, -6), (43.5, 16), (33, 31), (14, 31.4), (2, 31.6), (-20, 34), (-38, 27), (-47.5, 6)], True); d = g.line(ring, True); d = np.minimum(d, g.line([(-23, -26), (-26, -36)])) + (n2 - .5) * .5; g.lay(earth, g.soft(d - 1.75, .5) * .8); g.lay(g.photo("asphalt_02", 3.4, "#d8cbb4", .3), g.soft(d - 1.4, .12)); g.mul(1 - .25 * np.clip(1 - np.abs(d - 1.45) * 4, 0, 1))
    q = np.full_like(g.X, 99)
    for b in P["blocks"]:
        if b[0] == "pond": q = np.minimum(q, g.circle(*b[1:4]))
    q = q + (n2 - .5) * .5; g.lay(wet, g.soft(q - .7, .5)); w = g.soft(q + .1, .12); deep = np.clip(-q / 2.6, 0, 1)[..., None]; g.lay((np.array([.075, .085, .035], np.float32) * (1 - deep) + np.array([.016, .036, .034], np.float32) * deep, 0), w); g.lay("#7da43c", g.scatter(900, .42, (q < -.5) & (n1 > .5), 50, .9) * .95); g.shine = np.maximum(g.shine * (1 - w), w * (1 - .8 * (n1 > .5)))
    for b in P["blocks"]:
        if b[0] == "tree": g.lay(earth, (2.3 - np.hypot(g.X - b[1], g.Y - b[2]) + (n2 - .5) * 3) * .5)
        if b[0] in ("hut", "bandstand"): g.mul(1 - .3 * np.clip(1 - np.maximum(g.rect(b[1], b[2], b[3], b[4] or b[3]), 0) / 1.2, 0, 1))
    # the road and its pavement, and the back gardens
    g.lay(g.photo("concrete_pavement", 3, "#d0c8b8"), g.soft(np.abs(g.Y + 48.6) - 1.3, .1)); g.lay(g.photo("asphalt_02", 4, "#8f9096"), g.soft(g.Y + 50, .1)); g.marking(g.soft(np.abs(g.Y + 56) - .1, .05) * (np.sin(g.X * 1.2) > 0), worn=.4); g.lay(g.photo("concrete_pavement", 2.6, "#bdb3a2"), g.soft(54.9 - g.Y, .1) * (np.sin(g.X * .9 + n3 * 4) > .2))
    under = np.zeros_like(g.X, bool)
    for b in P["blocks"]:
        if b[0] == "tree": under |= np.hypot(g.X - b[1], g.Y - b[2]) < 6.5
    for x, y in ((-64, -20), (-61, 30), (62, 26), (64, 8), (-50, 46)): under |= np.hypot(g.X - x, g.Y - y) < 8
    for i, col in enumerate(("#c9852a", "#d8a838", "#a8551f", "#8a6a2c")): g.lay(col, g.scatter(5200, .17, under, 20 + i) * .95); g.lay(col, g.scatter(900, .15, None, 30 + i) * .9)
    g.lay("#f2efe0", g.scatter(1500, .09, (n1 > .55), 40) * .9)
