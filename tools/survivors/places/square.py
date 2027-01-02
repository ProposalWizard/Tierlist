"""Market Square: the last sun down the street, cobbles, a fountain, striped stalls, strings of bulbs; ticker tape everywhere from the derby."""
import math
import numpy as np
import common as c
FILM = (1.08, 1.06, (1.03, .99, .95)); BOUNCE = "#a08468"; Q = 80
def light(k, P):
    k.sun(P["sun"], 4.4, "#ffc692", 2.4); k.sky("#8f9fe0", "#ffd6b8", 2.1)
    for b in P["blocks"]:
        if b[0] == "lamp": k.lamp(b[1], b[2] - .2, 7.3, 700, "#ffc27a", .4)
def build(k, P):
    stone = k.mat("stone", "granite_tile", 2.4, "#e8dcc8", bump=.8); st2 = k.mat("stone2", "concrete_moss", 2.4, "#e6dccb", bump=.9); cols = ["#c9402f", "#2f7f8f", "#e0a02c", "#3f8a4f", "#8a3f7a"]; goods = [["#e8891c", "#e8b21c", "#c9372c"], ["#c9372c", "#7fae3c"], ["#7a3f8a", "#e8b21c"], ["#f2e6c8", "#c9853a"], ["#e85a7a", "#f2e6c8"]]; j = 0
    for i, b in enumerate(P["blocks"]):
        w, x, y, r, d, a, h = b
        if w == "fountain":
            k.tube(stone, x, y, 0, r, r - .1, .9, 32, 0, .08, smooth=False); k.tube(st2, x, y, .9, r + .12, r + .12, .22, 32, 0, .06, smooth=False); k.tube(k.mat("water", None, tint="#4fa9b8", dirt=.1, glow=("#3a7f96", .25)), x, y, 1.0, r - .8, r - .8, .14, 32, 0, 0, smooth=False); k.tube(stone, x, y, .9, 1.5, .8, 1.5, 14, 0, .08); k.tube(st2, x, y, 2.3, .7, 2.3, .5, 20, 0, .08); k.tube(k.mat("water2", None, tint="#8fd4de", dirt=.05, glow=("#4f9fb0", .3)), x, y, 2.78, 2, 2, .06, 20, 0, 0); k.tube(stone, x, y, 2.7, .5, .3, 1.3, 12, 0, .05); k.tube(st2, x, y, 3.9, .3, 1.1, .35, 16, 0, .05); k.ball(stone, x, y, 4.7, .5)
        elif w == "stall": c.stall(k, x, y, 3.2, 1.9, math.pi / 2 if r < d else 0, cols[j % 5], goods[j % 5]); j += 1
        elif w == "statue": k.box(stone, x, y, 0, 4, 4, .5, 0, .1); k.box(st2, x, y, .5, 3.2, 3.2, 2.2, 0, .1); k.box(stone, x, y, 2.7, 3.5, 3.5, .3, 0, .08); k.model("horse_statue_01", x, y, 3, .5, fit=4.2, tris=2600, tint="#9fc4b4"); k.tube(k.mat("scarf1", "cotton_jersey", .5, "#c9402f", mix=.7), x + .1, y - .2, 5.6, .62, .5, .4, 12, 0, .05)
        elif w == "lamp": c.lamp_post(k, x, y, 7, "#22302e", "#ffcf8a", on=False)
        elif w == "bench": c.bench(k, x, y, a + (math.pi if y > 0 else 0), "#9a6a3c")
        elif w == "cafe": k.tube(k.mat("ctop", "granite_tile", 1, "#f4ead8"), x, y, 1.15, .95, .95, .08, 16, 0, .02); k.tube(k.mat("iron#26302e", None, tint="#26302e", dirt=.4), x, y, 0, .4, .07, 1.15, 10); [k.box(k.mat("chair", "brown_planks_05", 1, "#c9402f", mix=.6), x + math.cos(t) * 1.35, y + math.sin(t) * 1.35, .7, .7, .7, .08, t) or k.box(k.mat("chair", None), x + math.cos(t) * 1.68, y + math.sin(t) * 1.68, .7, .08, .7, .8, t) or k.tube(k.mat("iron#26302e", None), x + math.cos(t) * 1.35, y + math.sin(t) * 1.35, 0, .25, .06, .7, 8) for t in (a + .5, a + 2.6, a + 4.6)]; k.tube(k.mat("cup", None, tint="#ffffff"), x + .3, y, 1.23, .1, .13, .18, 8)
        elif w == "crates": [k.model("wooden_crate_02", x + u, y + v, z, a + t, fit=.78, tris=260) for u, v, z, t in ((-.8, -.3, 0, 0), (.1, -.25, 0, .1), (.95, -.2, 0, -.1), (-.5, .5, 0, .2), (.5, .5, 0, 0), (-.35, .1, .78, .3), (.6, .2, .78, -.2))]
        elif w == "planter": k.box(st2, x, y, 0, r * 2, d * 2, .8, a, .08); c.bush(k, x - .8, y, .9, 1.5, "#7f9f3a", "flower", 16); c.bush(k, x + .7, y, .9, 1.4, "#e07a8a", "blossom", 16)
    T = lambda *a, **q: c.town(k, *a, **q); W = ["#f2d8b0", "#e9b58a", "#f0e0c8", "#dca88c", "#cfd6c4", "#e8c8a0"]
    # the north side: fronts to us, alleys between
    for i, (x, w) in enumerate(((-57, 15), (-43, 13), (-35.8, 7), (-17.4, 8.8), (-8.5, 9), (1.2, 9.4), (21.2, 9.8), (31.2, 10), (41.6, 10.6), (54, 14))): T(x, 35.5 + (i % 3) * .2, w - .3, 9.5, 10.5 + (i * 7 % 4), 0, tint=W[i % 6], shop=cols[i % 5] if 1 < i < 9 else None, shutter=["#3f6f66", "#7a3f3a", "#3a5278"][i % 3], lit=((0, 3), (1, 2, 4), (2,))[i % 3])
    for x, w in ((-27, 11), (11, 11)): T(x, 52, w, 8, 9, 0, tint=W[3], lit=(1, 3))
    # left and right sides
    for i, (y, w) in enumerate(((21.5, 17), (-10, 13), (-24, 14))): T(-46, y, w, 10, 10 + i % 2, -math.pi / 2, tint=W[(i + 1) % 6], shop=cols[(i + 2) % 5], lit=(0, 2)); T(48, [19, -18, -32][i], [22, 18, 9][i], 10, 10.5, math.pi / 2, tint=W[(i + 4) % 6], shop=cols[(i + 4) % 5], lit=(1, 3))
    T(-60, 5, 14, 10, 10, -math.pi / 2, tint=W[2], lit=(1,)); T(62, -1, 14, 10, 10, math.pi / 2, tint=W[5], lit=(2,))
    # the south side: roofs, kept low so they hide nobody
    for i, (x, w) in enumerate(((-55, 16), (-40, 14), (-23.5, 18), (22, 19), (38.5, 13), (54, 16))): T(x, -36.5, w - .4, 9, 4.2, math.pi, tint=W[i % 6], lit=())
    for x in (-30, -10, 12, 32): T(x, -49, 19, 9, 4, math.pi, tint=W[(int(x) // 7) % 6], lit=())
    L = [(-13, 16, 6.9), (13, 16, 6.9), (13, -10, 6.9), (-13, -10, 6.9)]
    for p, q in zip(L, L[1:] + L[:1]): c.string_lights(k, p, q, 13, 1.6)
    for p, q in (((-13, 16, 6.9), (-17, 31, 8)), ((13, 16, 6.9), (21, 31, 8)), ((-37, -8, 6.9), (-13, -10, 6.9)), ((38, 11, 6.9), (13, 16, 6.9))): c.string_lights(k, p, q, 11, 1.5)
    for p, q in (((-41, 20, 8), (-22, 31, 8)), ((42, 20, 8.5), (30, 31, 8)), ((-41, -18, 8), (-26, -32, 4.4)), ((43, -18, 8), (30, -32, 4.4))): c.string_lights(k, p, q, 16, 1.4, ["#c9402f", "#f6ead0", "#2f5f9f", "#f2b632"])
    for x, y in ((-38.6, 9), (-38.6, 16), (40.6, 27), (-4.5, 28.6)): c.bin_(k, x, y, "#26403a")
def paint(k, g, P):
    n1, n2, n3 = g.noise(13, 5, 1), g.noise(2.6, 4, 2), g.noise(30, 3, 3); g.lay(g.photo("cobblestone_floor_04", 4.4, "#e4d6c8", twice=False, relief=1.3)); r = np.hypot(g.X, g.Y - 3)
    slab = g.photo("square_cobblestone", 3.6, "#ece2d4", .785, False, 1.2); g.lay(slab, np.clip((15.5 - r) * 5, 0, 1)); dark = g.photo("granite_tile", 2.2, "#8a7a78", 0, False); pale = g.photo("granite_tile", 2.2, "#f0e0c8", .3, False)
    for a, w, p in ((15.5, .5, dark), (11.6, .3, dark), (8, .5, pale)): g.lay(p, g.soft(np.abs(r - a) - w, .06))
    an = np.arctan2(g.Y - 3, g.X); star = np.abs(((an / (math.pi / 4) + .5) % 1) - .5) * r * .785; g.lay(pale, g.soft(star - .22, .05) * (r > 8.4) * (r < 11.3)); g.lay(dark, g.soft(star - .22, .05) * (r > 16) * (r < 44))
    edge = -g.poly(P["edge"]); g.lay(g.photo("rock_tile_floor_02", 3.2, "#fff0dc", .1, False), g.soft(edge - 2.6, .08)); g.lay(dark, g.soft(np.abs(edge - 2.6) - .16, .05)); g.mul(.66 + .62 * n1); g.mul(np.where(n2 > .6, .9, 1).astype(np.float32)); g.mul(.72 + .28 * np.clip(edge / 1.4, 0, 1) ** .6)
    wet = np.clip((n3 * .6 + n2 * .4 - .62) * 9, 0, 1) * (edge > 1); g.mul(1 - .4 * wet); g.shine = wet * .55 + np.clip((7.2 - r) * 4, 0, 1) * 0; g.grain = np.full_like(g.X, .6)
    # the day's match, chalked on the stones
    g.marking(g.soft(np.abs(g.rect(-24, 3, 9, 13)) - .09, .04) + g.soft(np.abs(g.circle(-24, 3, 3)) - .09, .04) + g.soft(np.abs(g.rect(-24, 14, 4, 2.5)) - .09, .04), "#fff6e4", .5)
    for i, col in enumerate(("#c9402f", "#f6ead0", "#2f5f9f", "#f2b632", "#f6ead0")): g.lay(col, g.scatter(2600, .10, edge > 0, 20 + i) * .95)
    for i, col in enumerate(("#f6ead0", "#c9402f", "#e8e0d0")): g.lay(col, g.scatter(160, .26, edge > 0, 40 + i) * .9)
