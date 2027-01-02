"""Frozen Rec: late sun, blue shadows, snow trodden off the middle of the pitch, orange lines sprayed on, a pond you skate on."""
import math
import numpy as np
import common as c
FILM = (.66, 1.12, (1.01, 1.0, 1.02)); BOUNCE = "#dfe8f6"; Q = 80
def light(k, P): k.sun(P["sun"], 4.6, "#ffd2a4", 2); k.sky("#6f9be0", "#d8e0f4", 1.5)
def build(k, P):
    sn = k.mat("snowm", "snow_02", 2.4, "#ffffff", bump=.5, dirt=.08); ball_ = k.mat("snowb", "snow_02", 1.6, "#ffffff", bump=.7, dirt=.06); coal = k.mat("coal", None, tint="#15161a", dirt=0); stick = k.mat("twig", "bark_willow", .8, "#b08a68")
    for i, b in enumerate(P["blocks"]):
        w, x, y, r, d, a, h = b
        if w == "fir": c.fir(k, x, y, h, "#4a7a5a", snow="#f2f6ff"); k.lumpy(sn, x, y, 1.9, 1.7, .5, a)
        elif w == "snowman":
            f = (-.25, -.97); [k.ball(ball_, x, y, z, q, n=14, lump=.02) for z, q in ((1, 1.25), (2.35, .88), (3.35, .6))]; [k.ball(coal, x + e * .2 - .1, y - .52, 3.5, .08, n=6) for e in (-1, 1)]; [k.ball(coal, x - .05, y - .87 + q * .04, 2.7 - q * .35, .09, n=6) for q in range(3)]; k.tube(k.mat("carrot", None, tint="#f07a1c", dirt=.2), x - .08, y - .5, 3.3, .11, .01, .7, 7, 0, 0, (1.5, 0)); col = ["#c9372c", "#2f6fc0", "#e0a02c"][i % 3]; sc = k.mat("knit" + col, "cotton_jersey", .5, col, mix=.7); k.tube(sc, x, y, 2.8, .66, .6, .3, 14, 0, .08); k.box(sc, x + .5, y - .66, 2.05, .34, .12, .95, .2, .04); k.tube(sc, x, y, 3.68, .56, .42, .5, 12, 0, .1); k.ball(ball_, x, y, 4.25, .2, n=8); [k.rail(stick, [(x + e * .75, y, 2.5), (x + e * 1.55, y - .2, 2.95), (x + e * 1.9, y - .2, 3.3)], .05, 5) for e in (-1, 1)]
        elif w == "drift": k.lumpy(sn, x, y, r + .4, d + .5, h, a); k.lumpy(sn, x + math.cos(a) * r * .5, y + math.sin(a) * r * .5, r * .6, d * .8, h * .75, a + .4)
        elif w == "shed": wd = k.mat("shedw", "weathered_brown_planks", 2, "#a8665a", mix=.3, bump=1); k.box(wd, x, y, 0, r * 2, d * 2, 2.8, 0, .03); k.gable(k.mat("shedr", "roof_slates_02", 2, "#8a90a0"), x, y, 2.8, r * 2, d * 2, 1.3, 0, .4); k.gable(sn, x, y, 2.98, r * 2 - .2, d * 2 - .2, 1.32, 0, .42); k.box(k.mat("paintw", "painted_plaster_wall", 2, "#e9e6dc", mix=.7), x + 1, y + d + .05, 0, 1.7, .12, 2.3); k.lumpy(sn, x - 3, y + d + .5, 2, .8, .6)
        elif w == "roller": k.tube(k.mat("roll", "concrete_moss", 1.6, "#b8b4ac"), x - math.cos(a) * 1.3, y - math.sin(a) * 1.3, 1, 1, 1, 2.6, 20, a, .05, (0, math.pi / 2)); [k.rail(k.mat("rrail", None, tint="#a8402f", dirt=.5), [(x + e * math.cos(a) * 1.4, y + e * math.sin(a) * 1.4, 1), (x + e * .6 - math.sin(a) * -2, y + math.cos(a) * -2, 1.7)], .07) for e in (-1, 1)]; k.lumpy(sn, x, y, 1.1, .5, .35, a); k.THINGS[-1].location.z = 1.9
        elif w == "sled": wd = k.mat("sledw", "brown_planks_05", 1.2, "#d89a5a"); rd = k.mat("sledr", None, tint="#c9372c", dirt=.3); cs, sn_ = math.cos(a), math.sin(a); [k.box(wd, x + u * cs, y + u * sn_, .55, .32, 3, .1, a, .02) for u in (-.6, -.2, .2, .6)]; [k.rail(rd, [(x + u * cs + 1.6 * sn_, y + u * sn_ - 1.6 * cs, .1), (x + u * cs - 1.4 * sn_, y + u * sn_ + 1.4 * cs, .1), (x + u * cs - 1.9 * sn_, y + u * sn_ + 1.9 * cs, .8)], .07) for u in (-.7, .7)]; [k.box(rd, x + v * -sn_, y + v * cs, .1, 1.4, .1, .45, a, .02) for v in (-1, .9)]
        elif w == "bench": c.bench(k, x, y, a + (math.pi if x > 0 else 0), "#8a6040"); k.box(sn, x, y, .78, .7, 3.7, .16, 0, .07)
    # beyond the edge: a bank of ploughed snow, a dark wood, white roofs with lit windows
    E = P["edge"]
    for (ax, ay), (bx, by) in zip(E, E[1:] + E[:1]):
        L = math.hypot(bx - ax, by - ay); a = math.atan2(by - ay, bx - ax); nx, ny = math.sin(a), -math.cos(a)
        for i in range(int(L / 5)): t = (i + .5) / int(L / 5); k.lumpy(sn, ax + (bx - ax) * t + nx * 3.2, ay + (by - ay) * t + ny * 3.2, 3.6, 1.7, k.rnd(.7, 1.3), a, 14, .3)
    c.rails(k, [(-56, -22), (-56, 20), (-38, 42), (-12, 39), (12, 43), (42, 36), (55, 12), (57, -16), (42, -38)], 1.6, "#5a4438", 3, 2)
    for i, (x, y) in enumerate([(-60, 28), (-64, 12), (-63, -6), (-61, -24), (-48, 40), (-54, 50), (-36, 48), (-44, -42), (-28, -47), (60, 24), (63, 6), (62, -12), (56, -34), (46, 44), (60, 42), (34, 46), (-66, 40), (68, 32), (24, -45), (2, -47), (68, -28), (-70, -36)]): c.fir(k, x, y, 8 + (i * 7 % 4), "#3f6a52", snow="#eaf0fc")
    for i in range(6): x = -32 + i * 13; c.house(k, x, 62, 11, 8, 7, "grey_roof_tiles", "red_brick", 0, "#e8d0c4", ["#2c5a4a", "#8a2f2a", "#23406a"][i % 3], lit=True); k.gable(sn, x, 62, 7.14, 10.8, 7.9, 3.3, 0, .34)
    for x, y in ((-44, -24), (-45, 16), (43, 18), (44, -20), (0, 33)): c.lamp_post(k, x, y, 7, "#2c3238", "#ffd08a", on=True, power=500); k.ball(sn, x, y, 8.25, .42, .2, 10)
def paint(k, g, P):
    n1, n2, n3 = g.noise(13, 5, 1), g.noise(2.4, 4, 2), g.noise(34, 3, 3); g.lay(g.photo("snow_02", 4.6, "#f4f8ff", relief=1.2)); g.lay(g.photo("snow_field_aerial", 9, "#f2f6ff", relief=1), (n1 - .5) * 5); g.mul(np.array([1.5, 1.52, 1.47], np.float32) * (.9 + .18 * n1)[..., None])
    c0 = np.maximum(1 - np.hypot(g.X / 21, (g.Y + 2) / 25), 0) * 1.5; worn = np.clip((c0 + (n1 - .5) * 1.1 + (n2 - .5) * .9 - .86) * 3, 0, 1); grass = g.photo("withered_grass", 4, "#b8c098"); g.lay(grass, worn * .6); mud = np.clip((c0 * .8 + (n1 - .5) * 1 + (n2 - .5) * .8 - 1.02) * 4, 0, 1); g.lay(g.photo("brown_mud_03", 3, "#a89888"), mud * .6)
    feet = g.scatter(7000, .17, np.abs(g.X) < 50, 11, .5); g.mul(1 - .22 * feet * (1 - worn)); bright = np.roll(feet, (3, -3), (0, 1)); g.mul(1 + .10 * bright * (1 - worn)); g.pitch(0, -2, 46, 54, "#ff6a1c", .36, .17)
    for z in P["zones"]: pass
    q = np.minimum.reduce([g.circle(z[1], z[2], z[3]) for z in P["zones"]]) + (n2 - .5) * .9; w = g.soft(q, .3); deep = np.clip(-q / 4, 0, 1)[..., None]; ice = np.array([.50, .68, .80], np.float32) * (1 - deep) + np.array([.16, .34, .46], np.float32) * deep; cr = np.clip(1 - np.abs(g.noise(3.4, 3, 20) - .5) * 42, 0, 1) + np.clip(1 - np.abs(g.noise(2.1, 2, 21) - .5) * 60, 0, 1) * .6; g.mul(1 - .25 * np.clip(1 - np.abs(q) * 1.5, 0, 1)); g.lay((ice * (1 + .5 * cr[..., None]), 0), w * .96); g.shine = w * .8; g.grain = 1 - w
    path = g.line(k.smooth([(-60, -2), (-46, 4), (-38, 26), (-10, 34), (16, 33), (40, 24), (50, 0), (62, -6)]), False) + (n2 - .5) * .9; g.lay(g.photo("asphalt_02", 3.4, "#a8a8b0"), g.soft(path - 1, .6) * .55)
    under = np.zeros_like(g.X, bool)
    for b in P["blocks"]:
        if b[0] == "fir": under |= np.hypot(g.X - b[1], g.Y - b[2]) < 3.4
    g.lay("#4a5a3a", g.scatter(2600, .09, under, 30) * .8)
