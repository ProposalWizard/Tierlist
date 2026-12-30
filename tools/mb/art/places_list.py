# Read by places_c.py. id, name, room?, sky (top, middle, horizon), sun, cloud, the colour behind, ground, edge, plants, then what stands far, middle and near.
def H(s, c, y=9, k=0, h=8): hills(s, y, [(.022 * s.W, 2 + k % 2, k), (.012 * s.W, 5, k + 1)], c, h)
def low(s, c, y=1.9):
    if y > 5 and getattr(s, 'flat', False): T(s, 0, -1, y + .4, s.W, s.W, c, .05, .2, 0); T(s, 0, y, y + .5, s.W, s.W, c, .05, 0, 0, 0, 1, .3); return
    hills(s, y, [(.010 * s.W, 4, 0), (.005 * s.W, 9, 1)], c, 2.5)
def foot(s, c): hills(s, 1.4, [(.25, 3, 0), (.12, 8, 1)], c, 1.6)
def row(f, xs): [f(*q) if isinstance(q, tuple) else f(q) for q in xs]
def bushes_(s, c, fl=None): [bush(s, x, 1.1, r, c, i) for i, (x, r) in enumerate(((3, 2.0), (11, 1.5), (17, 2.4), (27, 1.8), (36, 2.2)))]; foot(s, c)
def rocks_(s, c): [dome(s, x, .4, r, h, c, 2.6) for x, r, h in ((4, 2.2, 3.4), (7, 1.3, 2.4), (18, 2.6, 2.9), (29, 1.7, 3.8), (31.6, 1.3, 2.5), (38.5, 2.0, 2.7))]; foot(s, c)
def pines_(s, c, cap): [pine(s, x, .8, h, c, cap) for x, h in ((3, 4.6), (6.2, 3.6), (15, 5.0), (24, 4.0), (27, 5.2), (36, 4.4))]; foot(s, cap or c)
SNOW = ("#c4d8f8", "#e4eefe", "#ffffff"); pale = lambda c, t=.5: tuple(mixc(q, "#ffffff", t) for q in c)
S5 = ((8, 0), (22, 1), (36, 2), (50, 0), (60, 1))
# World 1, the garden
def f(s, c): H(s, c, 10, 0); H(s, pale(c, .12), 7, 2)
def m(s, c):
    B, O, C = s.pal("#58b87c"), s.pal("#ec8a58"), s.pal("#6cc08c")
    for x, r, h, q, n in ((6, 5.2, 9.5, O, 7), (15, 3.0, 13.0, B, 0), (24, 6.0, 7.6, C, 5), (34, 3.2, 14.4, B, 0), (41, 4.6, 8.2, O, 7), (51, 6.4, 8.6, C, 5), (59.5, 2.7, 11.6, B, 0)):
        dome(s, x, 0, r, h, q, 2.5, n); (lens(s, x, h - .3, 1.2, 2.4, .5, B), 0) if n == 7 else 0; [lump(s, x - .1 * r, h * v, r * .42, r * .42, pale(q, .28)) for v in (.30, .52, .74)] if not n else 0
    low(s, c)
place(16, "pods", 0, ("#3cacff", "#84d0ff", "#d4f4ff"), "#fff6dc", "#ffffff", "#58c070", ("lumps", "#d89a5c"), ("grass", "#58c03c"), "daisies 3,tulips 2,bush 2", f, m, bushes_)
def m(s, c): [glass(s, x, 1, w, h, W3, s.pal("#7cd4f0")) for x, w, h in ((12, 7, 9), (44, 9, 11))]; [tree(s, x, 1, h, c, s.pal("#ff8cb8"), i) for i, (x, h) in enumerate(((2, 9), (22.5, 10), (31, 8), (57.5, 9.5)))]; low(s, c)
place(17, "lawn", 0, ("#4cb8f8", "#98dcfc", "#e4f8f0"), "#fff8e0", "#ffffff", "#4cb884", ("lumps", "#cc8864"), ("grass", "#48bc48"), "daisies 2,rosebush 2,bluebells 2", f, m, lambda s, c: bushes_(s, c))
def w(s, c): wall_(s, "rock", c, 3); hole(s, 14, 15, 7, 6, s.pal("#ffb070")); hole(s, 46, 17, 9, 7, s.pal("#ffb070")); hole(s, 28, 27, 8, 4.4, s.pal("#ffb070")); hole(s, 60, 27.5, 6, 3.6, s.pal("#ffb070")); drops(s, c, 3, 5, .16)
def m(s, c): drops(s, c, 2, 8, .42); [shroom(s, x, 6.4, h, s.pal(q), s.pal("#f4dcc4"), s.pal("#fff0d8")) for x, h, q in ((7, 9, "#e86c78"), (12, 6, "#e89860"), (31, 10, "#8c8cf0"), (36.5, 6.5, "#e86c78"))]; low(s, c, 7)
place(18, "under", 1, ("#4c2840", "#7c4450", "#b87058"), "#fff0d8", "", "#8c5058", ("lumps", "#b87c5c"), ("grass", "#7cc244"), "browncaps 2,glowcaps 2,fern 2", w, m, rocks_)
def m(s, c): [bean(s, x, h, w_, s.pal("#3cac5c"), s.pal("#6cd058")) for x, h, w_ in ((9, 15.6, .9), (28, 16.6, 1.1), (49, 14.6, .85))]; [bush(s, x, 1, r, c) for x, r in ((18, 3), (39, 3.6), (59, 3))]; low(s, c)
place(19, "beanpole", 0, ("#2c9cf8", "#78c8ff", "#d0f0ff"), "#fff6dc", "#ffffff", "#50bc7c", ("stones", "#7cb464"), ("grass", "#5cc83c"), "fern 2,poppies 2,grass 1", f, m, bushes_)
def m(s, c): house(s, 20, 1.4, 4, 6.5, s.pal("#d86c50"), s.pal("#a04868"), LIT); [tree(s, x, 1, h, s.pal(q)) for x, h, q in ((4, 8.5, "#f0a040"), (33, 10, "#e08848"), (47, 8, "#f0a040"), (57, 9.5, "#e08848"))]; low(s, c)
place(20, "wheat", 0, ("#5c74c8", "#9ca8dc", "#ffdc9c"), "#ffe4b0", "#c4c8ec", "#eca848", ("strata", "#d8944c"), ("grass", "#f0b830"), "wheat 4,sunflower 2,drybush 1", f, m, bushes_)
def m(s, c): [tree(s, x, 1.5, h, c) for x, h in ((5, 11), (19, 8.5), (30, 12), (46, 9), (58, 11))]; low(s, c, 2.4)
def n(s, c):
    for i in range(16): x = i * 42 / 16 + .6 * math.sin(i * 7); seg(s, x, .4, x + .4 * math.sin(i * 3), 2.6 + 1.3 * math.sin(i * 5) ** 2, .06, c); T(s, x + .4 * math.sin(i * 3), 2.4 + 1.3 * math.sin(i * 5) ** 2, 3.5 + 1.3 * math.sin(i * 5) ** 2, .17, .17, s.pal("#b0705c"), .16)
    foot(s, c)
place(21, "pond", 0, ("#34b4d4", "#84dce0", "#dcf8e4"), "#fff8e0", "#ffffff", "#40b498", ("stones", "#50a88c"), ("grass", "#60c84c"), "cattails 3,fern 2,bluebells 2", f, m, n)
def w(s, c): wall_(s, "rock", c, 5); [(T(s, x, -1, 33, w_, w_ * .8, s.pal("#5c8c70"), .1), 0) for x, w_ in ((6, 1.6), (21, 1.2), (37, 1.9), (52, 1.3))]; [lump(s, x, 27, 6, 5, pale(c, .12)) for x in (2, 13, 25, 35, 46, 58)]
def m(s, c): [(T(s, x, -1, 27, w_ * 1.25, w_, s.pal("#7c7c48"), .1), 0) for x, w_ in ((8, 2.2), (30, 2.7))]; [lump(s, x, 24, 5.5, 4.4, c) for x in (1, 9, 17, 25, 33, 41)]; [bush(s, x, 6, r, c) for x, r in ((18, 3), (41, 3.6))]; low(s, c, 6.6)
place(22, "heap", 1, ("#14705c", "#30a078", "#8cdc98"), "#fffadc", "", "#3ca080", ("lumps", "#a87c5c"), ("grass", "#58c048"), "mushrooms 3,fern 3,rocks 1", w, m, bushes_)
def w(s, c): wall_(s, "plank", c); [window(s, x, 13, 3.4, 5, s.pal("#8c4c3c"), s.pal("#ffdc8c")) for x in (11, 32, 53)]
def shelf_(s, x, y, w_, c, k):
    T(s, x, y, y + .6, w_, w_, c, .1)
    for i in range(k): q = x - w_ + (i + .5) * 2 * w_ / k; cc = R(("#e87450", "#58a8d0", "#f0b040", "#d86c90")[i % 4]); T(s, q, y + .6, y + 2.4, .5, .78, cc, .1); lump(s, q, y + 3.0, .95, .85, s.pal("#5cb85c"))
def m(s, c): shelf_(s, 9, 12, 6, c, 4); shelf_(s, 33, 15, 7, c, 5); [T(s, x, -1, 27, .7, .7, c, .1) for x in (0, 21)]; low(s, c, 6.4)
place(23, "potshed", 1, ("#7c4440", "#b07050", "#e0a870"), "#fff2d8", "", "#c08458", ("plank", "#b87448"), ("slab", "#eeb060"), "pots 3,crates 2,candles 1", w, m, lambda s, c: foot(s, c))
# World 2, the mountain
def f(s, c): H(s, c, 9.5, 0, 9); V = s.pal("#8c3c8c"); peak(s, 47, 5, 25, 24, V, None, .13); [seg(s, 47 + a, y0, 47 + b_, y1, .45, LAVA, .6) for a, y0, b_, y1 in ((-5.2, 18.5, -2.3, 28.2), (.2, 15, .1, 28.2), (4.2, 20.5, 2.1, 28.2))]; T(s, 47, 28, 29.2, 3.2, 3.1, LAVA, .5); peak(s, 80, 6, 11, 12, s.pal("#b05080")); H(s, pale(c, .1), 6.5, 2, 7)
def m(s, c): [dome(s, x, 0, r, h, c, 2.5) for x, r, h in ((7, 4.4, 7.4), (12.5, 2.6, 5.2), (28, 3.4, 9.0), (43, 5.2, 6.6), (49, 2.6, 8.6), (59, 2.8, 5.2))]; low(s, c)
place(24, "shore", 0, ("#4a3ca4", "#b8509c", "#ffa870"), "#ffd8b0", "#f090b8", "#a0407c", ("stones", "#955c96"), ("slab", "#f4a45c"), "embers 2,ashrocks 2", f, m, rocks_)
def m(s, c):
    for x, w_, h in ((9, 7, 8), (30, 9, 10), (52, 7.5, 7)): [(T(s, x + (i % 2) * .8, h * i / 4 - .3, h * (i + 1) / 4, w_ * (1 - .2 * i), w_ * (.94 - .2 * i), s.pal("#f0d4a4"), .3), T(s, x + (i % 2) * .8, h * (i + 1) / 4 - .25, h * (i + 1) / 4 + .1, w_ * (.92 - .2 * i), w_ * (.92 - .2 * i), s.pal("#48d0d8"), .15)) for i in range(4)]
    low(s, c)
def f(s, c): [peak(s, x, 5, w_, h, s.pal("#70b0c8"), W3) for x, w_, h in ((14, 13, 17), (38, 10, 12), (66, 15, 19), (86, 9, 12))]; H(s, c, 8, 1)
place(25, "terrace", 0, ("#3cb4e8", "#8cdcec", "#fff0d8"), "#fff8e4", "#ffffff", "#64b8b0", ("strata", "#ecc488"), ("slab", "#fff0c4"), "rocks 2,drybush 2,grass 1", f, m, rocks_)
def f(s, c): [mesa(s, x, 4, w_, h, c) for x, w_, h in ((8, 7, 17), (30, 9, 13), (52, 6, 20), (72, 10, 14), (88, 5, 18))]; H(s, c, 7, 1)
def m(s, c): [mesa(s, x, 0, w_, h, c) for x, w_, h in ((10, 5, 12), (27, 3.4, 8), (45, 6, 13), (58, 3, 9))]; low(s, c)
place(26, "canyon", 0, ("#2c9cec", "#84ccf4", "#ffe4c0"), "#fff0d0", "#fff8f0", "#ec7c4c", ("strata", "#e08850"), ("slab", "#ffc474"), "redrocks 3,drybush 2,grass 1", f, m, rocks_)
def m(s, c): [bare(s, x, 1, h, s.pal("#7c3c64")) for x, h in ((6, 11), (22, 9), (38, 12), (54, 9.5))]; [mesa(s, x, 0, 4, h, c) for x, h in ((14, 7), (46, 8))]; low(s, c)
place(27, "gorge", 0, ("#8c3c80", "#ec6c64", "#ffc070"), "#ffdcb0", "#ffa890", "#cc4c60", ("stones", "#b8605c"), ("slab", "#ffb060"), "ashrocks 2,drybush 2,thorns 1", f, m, rocks_)
def w(s, c): wall_(s, "rock", c, 7); [hole(s, x, y, a, b_, s.pal("#58dcd8")) for x, y, a, b_ in ((12, 15, 6, 7), (42, 18, 9, 8))]
def m(s, c): drops(s, c, 4, 7, .4); [gem(s, x, 5, w_, h, s.pal("#48d0d4"), l) for x, w_, h, l in ((9, 1.0, 6, -.1), (11, 1.3, 9, .06), (33, 1.2, 8, -.08), (35.5, 1.0, 5.5, .15))]; low(s, c, 6.8)
place(28, "shaft", 1, ("#28307c", "#4c5cac", "#7c98e0"), "#f0f0ff", "", "#4c60ac", ("stones", "#6478bc"), ("slab", "#a0b4f4"), "greyrocks 2,tealgems 3", w, m, rocks_)
def w(s, c): wall_(s, "rock", c, 9); [glow(s, x, y, 11, q, .5) for x, y, q in ((14, 14, "#e058c0"), (38, 17, "#38c8d8"), (56, 12, "#a068f0"))]
def m(s, c): drops(s, c, 8, 8, .36); [gem(s, x, 5, w_, h, s.pal(q), l) for x, w_, h, l, q in ((6, 1.4, 10, -.12, "#f060b4"), (8.6, 1.7, 14, .04, "#f060b4"), (11, 1.1, 8, .2, "#f060b4"), (28, 1.6, 12, -.06, "#38ccd0"), (31, 1.2, 8, .16, "#38ccd0"), (42, 1.3, 10, .08, "#9470f4"))]; low(s, c, 6.6)
place(29, "darkgem", 1, ("#28186c", "#4c2c98", "#8c50c4"), "#f0e4ff", "", "#4c3098", ("stones", "#7454bc"), ("slab", "#b48cf8"), "pinkgems 3,tealgems 3", w, m, rocks_)
def f(s, c): peak(s, 62, 3, 18, 20, s.pal("#7c3478"), None, .14); T(s, 62, 22.3, 23.6, 2.5, 2.4, LAVA, .4); [island(s, x, y, w_, c, s.pal("#f0a070")) for x, y, w_ in ((14, 17, 5), (33, 23, 4), (86, 18, 5))]; H(s, c, 6, 1)
def m(s, c): [island(s, x, y, w_, c, s.pal("#ffb070")) for x, y, w_ in ((8, 9, 4), (27, 12, 5), (47, 8.5, 3.6), (58, 13, 3))]; low(s, c, 1.4)
place(30, "islets", 0, ("#34307c", "#b04c84", "#ff9c5c"), "#ffd0a8", "#e07ca0", "#a03c70", ("brick", "#b05c6c"), ("slab", "#ffa868"), "ashrocks 2,embers 2,thorns 1", f, m, rocks_)
def f(s, c): [peak(s, x, 5, w_, h, c, W3) for x, w_, h in ((12, 14, 15), (42, 19, 23), (70, 13, 14), (88, 11, 17))]; [bush(s, x, 6, r, pale(c, .5)) for x, r in ((8, 8), (30, 7), (54, 8), (78, 9))]; H(s, pale(c, .55), 6, 1)
def m(s, c): [bush(s, x, 1, r, pale(c, .45)) for x, r in ((6, 6), (20, 5), (34, 6.5), (50, 6))]; low(s, pale(c, .5), 2.4)
place(31, "summit", 0, ("#6c5cd0", "#f08cb4", "#ffd8a8"), "#ffd8b8", "#ffd8e4", "#c4608c", ("brick", "#cc7c9c"), ("slab", "#ffcca0"), "redrocks 1,emberbush 2,urn 1", f, m, lambda s, c: bushes_(s, pale(c, .3)))
# World 3, the sea
B1 = ("#2c94d8", "#48bce8", "#94e4f4")
def f(s, c): sea(s, 9.5, s.pal("#28a4dc"), W3); [(dome(s, x, 7, r, h, c, 2.8), lump(s, x, 7 + h * .96, r * .7, r * .3, s.pal("#5cc070"))) for x, r, h in ((14, 4, 13), (21, 2.6, 8), (55, 5, 15), (80, 3.4, 10))]
def m(s, c): sea(s, 4.4, s.pal("#28b4e0"), W3); [palm(s, x, 1, h, s.pal("#3cb464"), s.pal("#c88c60"), l) for x, h, l in ((5, 10, .16), (24, 11.8, -.14), (42, 9.5, .2), (56, 11, -.1))]; low(s, s.pal("#f8d890"), 1.8)
SAND = lambda s, c: (rocks_(s, c))
place(32, "beach", 0, ("#1c98f4", "#70d0ff", "#dcf8fc"), "#fff8dc", "#ffffff", "#c8a878", ("lumps", "#ecc07c"), ("sand", "#ffe49c"), "palm 3,shells 2,grass 1", f, m, lambda s, c: rocks_(s, s.pal("#e8c088")))
def f(s, c): sea(s, 8, s.pal("#34b8c8"), W3); [dome(s, x, 5, r, h, c, 2.7) for x, r, h in ((8, 7, 14), (22, 5, 10), (46, 8, 16), (60, 5, 11), (82, 7, 13))]
def m(s, c): [palm(s, x, 1, h, s.pal("#34b068"), s.pal("#b8805c"), l) for x, h, l in ((8, 11.6, .12), (20, 9.6, -.16), (37, 12, .14), (53, 10.4, -.12))]; [bush(s, x, 1, r, c) for x, r in ((14, 3), (30, 3.6), (46, 3), (61, 3))]; low(s, c)
place(33, "lagoon", 0, ("#1cb0dc", "#70dce4", "#e4fce0"), "#fffae0", "#ffffff", "#3cb888", ("lumps", "#d49c64"), ("grass", "#54c854"), "palm 2,hibiscus 3,fern 2", f, m, bushes_)
def w(s, c): wall_(s, "rock", c, 4); [hole(s, x, y, a, b_, s.pal("#7ce8f8")) for x, y, a, b_ in ((18, 20, 9, 6), (48, 16, 6, 6))]; [glow(s, x, 30, 16, "#a0f0ff", .3) for x in (18, 46)]
def m(s, c): drops(s, c, 6, 6, .3); [coral(s, x, 5.5, h, s.pal(q)) for x, h, q in ((6, 7, "#ff7c98"), (20, 5.5, "#ffb060"), (32, 8, "#c07cf0"), (43, 6, "#ff7c98"))]; [weed(s, x, 5, h, .5, s.pal("#38b890")) for x, h in ((12, 9), (14, 6.5), (27, 10), (38, 8))]; low(s, c, 6.6)
place(34, "coralcave", 1, ("#103c94", "#2474c4", "#58c4e8"), "#f0fbff", "", "#2c74c0", ("stones", "#5480d0"), ("sand", "#ffd898"), "coral 3,kelp 3,shells 1", w, m, rocks_)
def f(s, c): sea(s, 7, s.pal("#54a8e0"), W3); [mesa(s, x, 4, w_, h, s.pal("#f0ecdc"), 3) for x, w_, h in ((10, 9, 13), (28, 6, 10), (62, 11, 15), (84, 7, 11))]; H(s, s.pal("#7cc47c"), 6, 1, 6)
def m(s, c): mill(s, 18, 2, 9.6, s.pal("#fff0dc"), s.pal("#d0604c"), W3); mill(s, 50, 2, 8, s.pal("#fff0dc"), s.pal("#5c7cd0"), W3); H(s, c, 3, 1, 4)
place(35, "chalk", 0, ("#4ca8f0", "#9cd4fc", "#f4f8f0"), "#fffcec", "#ffffff", "#68bc6c", ("stones", "#d8d0c4"), ("grass", "#64c44c"), "daisies 3,bluebells 2,grass 1", f, m, bushes_)
def w(s, c): wall_(s, "rock", c, 6); [glow(s, x, 31, 18, "#b0fff0", .35) for x in (14, 44)]; [ship(s, x, 7, 19, s.pal("#5c6c74"), s.pal("#7cb0a4")) for x in (28, 56)]
def m(s, c): [rib(s, x, 4, r, s.pal("#b08050"), .08) for x, r in ((12, 9), (12, 5.5), (35, 11), (35, 7))]; [weed(s, x, 5, h, .5, s.pal("#3cb88c")) for x, h in ((3, 8), (22, 10), (24, 7), (46, 9))]; low(s, c, 6.6)
place(36, "wreck", 1, ("#084c68", "#148c94", "#5cd0b8"), "#ecfff4", "", "#1c8c94", ("plank", "#5c9c90"), ("slab", "#a4e0bc"), "kelp 3,barrel 2,crates 1", w, m, rocks_)
def f(s, c): [dome(s, x, 4, r, h, c, 2.5) for x, r, h in ((10, 9, 15), (30, 8, 11), (52, 11, 17), (78, 10, 14))]; [fall(s, x, 5, 1.6, h, s.pal("#a8ecff")) for x, h in ((12, 12), (54, 14))]; H(s, c, 7, 1)
def m(s, c): [tree(s, x, 1, h, c) for x, h in ((4, 10), (15, 8), (36, 11), (58, 9))]; wheel(s, 26, 6.5, 4.4, s.pal("#b0785c"), (s.pal("#b0785c"),)); house(s, 48, 1.5, 3.4, 5, s.pal("#f0d0a4"), s.pal("#c4604c"), LIT); low(s, c)
place(37, "river", 0, ("#30b0e4", "#88dce8", "#ecfcdc"), "#fffae0", "#ffffff", "#54b86c", ("stones", "#7cb47c"), ("grass", "#6ccc44"), "cattails 2,fern 2,daisies 2", f, m, bushes_)
def f(s, c): sea(s, 9, c, s.pal("#a0c8f8")); [dome(s, x, 7, r, h, s.pal("#3c4c98"), 2.6) for x, r, h in ((10, 6, 6), (74, 8, 9))]; tower(s, 74, 15, 1.7, 9, s.pal("#f0f0ff"), s.pal("#f05c6c"), LIT); glow(s, 74, 22, 14, "#fff0a0", .5)
def m(s, c): sea(s, 4.6, s.pal("#3c70c8"), s.pal("#b0d4ff")); [dome(s, x, 0, r, h, c, 2.6) for x, r, h in ((8, 4, 8), (13, 2.4, 5), (37, 5, 7), (56, 3, 9))]; low(s, c, 1.6)
place(38, "gale", 0, ("#1c2c74", "#3c5cac", "#80b0e4"), "#e0ecff", "#8098d8", "#3c4ca0", ("stones", "#5c74b4"), ("slab", "#98b8f0"), "greyrocks 3,grass 2", f, m, rocks_)
def w(s, c): wall_(s, "brick", c); [window(s, x, 11, 4, 8, s.pal("#fff0d0"), s.pal("#5cccd8")) for x in (10.7, 32, 53.3)]
def m(s, c): [column(s, x, 1.5, c, pale(c, .3)) for x in (4, 28)]; [(coral(s, x, 5.5, h, s.pal(q)), 0) for x, h, q in ((12, 5, "#ff8c98"), (40, 6, "#ffa86c"))]; low(s, c, 6.2)
place(39, "shellhall", 1, ("#b07868", "#dcac84", "#f8dcac"), "#fffaec", "", "#e0b088", ("brick", "#dcac7c"), ("slab", "#fff0bc"), "shells 2,coral 2,urn 1", w, m, lambda s, c: foot(s, c))
# World 4, the snow
def f(s, c): [peak(s, x, 5, w_, h, c, W3) for x, w_, h in ((12, 13, 15), (36, 16, 20), (62, 12, 14), (82, 14, 18))]; H(s, SNOW, 7, 1)
def m(s, c): [pine(s, x, 1, h, c, W3) for x, h in ((4, 12), (10, 9), (21, 14), (28, 10), (39, 12), (46, 15), (56, 10))]; low(s, SNOW, 2.2)
place(40, "firwood", 0, ("#3ca0f4", "#90ccfc", "#ecf8ff"), "#fff8e8", "#ffffff", "#4494a0", ("stones", "#7c94d0"), ("snow", "#f0f6ff"), "snowpine 4,snowrocks 2", f, m, lambda s, c: pines_(s, c, W3))
def f(s, c): [peak(s, x, 4, w_, h, s.pal("#64a4e4"), W3) for x, w_, h in ((8, 14, 19), (30, 12, 14), (56, 18, 23), (84, 13, 16))]; H(s, SNOW, 6.5, 1)
def m(s, c): [dome(s, x, 0, r, h, s.pal("#a0d8f8"), 3) for x, r, h in ((8, 6, 6), (26, 5, 8), (44, 7, 5.6), (58, 4, 7.4))]; low(s, SNOW, 2.4)
place(41, "frozen", 0, ("#40a4f8", "#98d8ff", "#fff0e8"), "#fff4e4", "#ffffff", "#70b8ec", ("stones", "#64bcf0"), ("snow", "#f0f8ff"), "snowdrops 3,snowrocks 2,snowpine 1", f, m, lambda s, c: (rocks_(s, s.pal("#b4dcf8"))))
def w(s, c): wall_(s, "rock", c, 8); [hole(s, x, y, a, b_, s.pal("#b8f0ff")) for x, y, a, b_ in ((16, 16, 7, 7), (46, 19, 9, 6))]
def m(s, c): drops(s, pale(c, .35), 3, 10, .45); [gem(s, x, 5, w_, h, s.pal("#8cdcff"), l) for x, w_, h, l in ((8, 1.3, 8, -.1), (10.5, 1.5, 12, .05), (34, 1.4, 10, -.05), (37, 1.1, 7, .16))]; low(s, pale(c, .5), 6.8)
place(42, "icicles_", 1, ("#1c509c", "#3c8cd0", "#8cd4f8"), "#f4fbff", "", "#3c88d0", ("stones", "#58a8e8"), ("snow", "#ecf8ff"), "icegems 3,snowrocks 2", w, m, lambda s, c: rocks_(s, pale(c, .3)))
def f(s, c): [peak(s, x, 4, w_, h, c, ("#ffc8c0", "#ffe8e0", "#ffffff")) for x, w_, h in ((10, 12, 18), (32, 15, 24), (58, 13, 17), (82, 15, 22))]; H(s, pale(c, .5), 6.5, 1)
def m(s, c): [pine(s, x, 1, h, s.pal("#7c6cc0"), ("#ffd8d8", "#fff0f0", "#ffffff")) for x, h in ((5, 11), (12, 8), (30, 13), (37, 9), (54, 11))]; seg(s, 0, 15.5, 32, 13.8, .07, s.pal("#5c4c90")); seg(s, 32, 13.8, 64, 15.5, .07, s.pal("#5c4c90")); [(seg(s, x, 13.2, x, 14.6, .07, s.pal("#5c4c90")), T(s, x, 11.4, 13.3, 1.5, 1.4, s.pal("#f05c70"), .4), T(s, x, 12.1, 13, 1.15, 1.15, LIT, .1)) for x in (21, 47)]; low(s, pale(c, .55), 2.4)
place(43, "alps", 0, ("#5c70e0", "#d098e8", "#ffd4c0"), "#ffdcc8", "#ffe8f0", "#b06cb8", ("stones", "#9c80cc"), ("snow", "#fff4f8"), "snowpine 2,snowrocks 2,snowdrops 1", f, m, lambda s, c: pines_(s, s.pal("#8470c0"), ("#ffe0e4", "#fff4f4", "#ffffff")))
def m(s, c): [house(s, x, 1.6, w_, h, s.pal(q), s.pal("#8c5cb0"), LIT, W3) for x, w_, h, q in ((8, 3.4, 5.5, "#f0906c"), (24, 4, 6.5, "#e87c8c"), (43, 3.6, 5.5, "#f0a86c"), (57, 3, 6, "#e87c8c"))]; [pine(s, x, 1, h, s.pal("#5c70b8"), W3) for x, h in ((15.5, 9), (33.5, 11), (50, 8.5))]; low(s, SNOW, 2.4)
place(44, "village", 0, ("#5868d0", "#b49ce8", "#ffd8b8"), "#ffe4c0", "#f8e4f8", "#9084d0", ("lumps", "#a88098"), ("snow", "#f8f4ff"), "snowman 2,snowpine 3,lamppost 1", f, m, lambda s, c: pines_(s, s.pal("#5c70b8"), W3))
def f(s, c): stars(s, 60, "#e8f4ff"); ribbon(s, 17, 2.5, 13, "#40f0b0", "#40a0f0", 0); ribbon(s, 13, 2, 10, "#a070f8", "#40d0e0", 2, .6); [peak(s, x, 3, w_, h, c, s.pal("#d8f0ff")) for x, w_, h in ((10, 13, 11), (40, 15, 14), (72, 14, 12))]; H(s, s.pal("#98c8f4"), 5.4, 1)
def m(s, c): [dome(s, x, 0, r, h, s.pal("#78c0f0"), 3) for x, r, h in ((6, 5, 7), (22, 6, 5.4), (42, 5, 8), (57, 4.4, 5))]; low(s, s.pal("#b0dcfc"), 2.2)
place(45, "aurora", 0, ("#142468", "#2850a0", "#50b0c4"), "#dcecff", "", "#3868b4", ("stones", "#4494d4"), ("snow", "#dceeff"), "tealgems 2,icegems 2,snowrocks 1", f, m, lambda s, c: rocks_(s, s.pal("#80bcec")))
def f(s, c): [peak(s, x, 5, w_, h, c, W3) for x, w_, h in ((14, 14, 14), (44, 17, 18), (76, 15, 15))]; H(s, SNOW, 7, 1)
place(46, "whiteout", 0, ("#7c94e0", "#acc0f4", "#e4ecff"), "#f4f6ff", "#f0f4ff", "#7c90cc", ("stones", "#8ca0dc"), ("snow", "#f4f8ff"), "snowpine 3,snowrocks 2", f, lambda s, c: ([pine(s, x, 1, h, c, W3) for x, h in ((6, 13), (18, 10), (33, 14), (41, 9), (55, 12))], low(s, SNOW, 2.2)), lambda s, c: pines_(s, c, W3))
def w(s, c): wall_(s, "brick", c); [window(s, x, 10, 4, 10, s.pal("#a8d0ff"), s.pal("#c8f0ff")) for x in (10.7, 32, 53.3)]
def m(s, c): [column(s, x, 1.5, pale(c, .15), pale(c, .5)) for x in (3, 27)]; [candel(s, x, 17, 3, GOLD, LIT) for x in (15, 39)]; [banner(s, x, 22, 1.5, 7, s.pal("#5c6cf0"), W3) for x in (8.5, 32.5)]; low(s, pale(c, .5), 6.2)
place(47, "palace", 1, ("#24409c", "#4478d0", "#8cc0f8"), "#f4faff", "", "#4474d0", ("brick", "#6c9ce8"), ("snow", "#ecf6ff"), "icegems 2,urn 2", w, m, lambda s, c: foot(s, pale(c, .4)))
# World 5, the fair
def f(s, c): stars(s, 50, "#fff4d8"); lump(s, 74, 27, 2.6, 2.6, ("#ffe8b0", "#fff6d8", "#ffffff")); H(s, c, 9, 0); [house(s, x, 7, w_, h, c, s.pal("#5c3c98"), LIT) for x, w_, h in ((8, 4, 7), (24, 3.4, 9), (40, 4.4, 7), (58, 3.6, 8.6), (80, 4.2, 7))]; H(s, c, 6, 1)
def m(s, c): [house(s, x, 1.4, w_, h, c, s.pal(q), LIT) for x, w_, h, q in ((7, 3.8, 6.4, "#c04c84"), (20, 3.4, 8, "#5c5cc8"), (35, 4, 6.4, "#c04c84"), (52, 3.8, 7.4, "#5c5cc8"))]; bulbs(s, 13, 1.5, 4, LIT); low(s, c)
place(48, "lane", 0, ("#201c6c", "#5848b0", "#e080a8"), "#ffe8c8", "#8478d4", "#5c44a4", ("brick", "#7468bc"), ("slab", "#b4a4f8"), "lamppost 3,barrel 1,balloons 2", f, m, bushes_)
F5 = lambda s: (s.pal("#ff6c80"), s.pal("#ffcc48"), s.pal("#58b8f0"))
def f(s, c): wheel(s, 28, 19, 10.5, s.pal("#a868b0"), F5(s)); [tent(s, x, 6, w_, h, s.pal("#f0607c"), W3, s.pal("#ffcc48")) for x, w_, h in ((52, 7, 13), (74, 6, 10), (88, 5, 9))]; H(s, c, 7.4, 1)
def m(s, c): [tent(s, x, 1, w_, h, s.pal(q), W3, GOLD) for x, w_, h, q in ((8, 5, 10, "#f0607c"), (29, 4.4, 8.5, "#50a8f0"), (52, 5.4, 11, "#a070e8"))]; [bush(s, x, 1, r, s.pal("#60b87c")) for x, r in ((18, 2.6), (40, 3))]; low(s, s.pal("#60b87c"))
place(49, "bigwheel", 0, ("#6c5ce0", "#f088b8", "#ffd4a0"), "#ffe0c0", "#ffe0ec", "#c870a8", ("lumps", "#c47c90"), ("grass", "#6cc454"), "balloons 2,rosebush 2,poppies 2", f, m, lambda s, c: bushes_(s, s.pal("#54b074")))
def w(s, c): wall_(s, "stripe", (c[0], c[1], rgb("#ffe0c0"))); swag(s, 29, 3, 5, s.pal("#ffc84c"), GOLD)
def m(s, c): [T(s, x, -1, 27, .8, .8, s.pal("#ffd070"), .1) for x in (2, 26)]; bulbs(s, 20, 1.6, 3, LIT); [(lump(s, x, 7.4, 1.6, 1.6, s.pal(q)), 0) for x, q in ((10, "#50b0f0"), (13, "#ffc84c"), (36, "#58c878"))]; low(s, c, 6)
place(50, "bigtop", 1, ("#7c1c48", "#c04058", "#f8a078"), "#fff0dc", "", "#c44860", ("plank", "#b85464"), ("carpet", "#e8405c"), "tent_drum 2,juggle 2,balloons 2", w, m, lambda s, c: foot(s, c))
def w(s, c): wall_(s, "tile", c); [(gear(s, x, 16, 5.4, s.pal(q), W3, 12), [glow(s, x + math.cos(a) * 6.6, 16 + math.sin(a) * 6.6, 1.1, "#ffe090", .7) for a in np.arange(0, 6.2, .52)], [lump(s, x + math.cos(a) * 6.6, 16 + math.sin(a) * 6.6, .3, .3, LIT) for a in np.arange(0, 6.2, .52)]) for x, q in ((10.7, "#f0607c"), (32, "#ffc04c"), (53.3, "#a070f0"))]
def m(s, c): [column(s, x, .8, s.pal("#a0d0f0"), GOLD) for x in (4, 20, 36)]; bulbs(s, 21, 1.4, 3, LIT); low(s, c, 6)
place(51, "dodgems", 1, ("#1c4488", "#2c80b0", "#70c8d8"), "#f4f8ff", "", "#2c80b0", ("panel", "#5c94c0"), ("slab", "#a8d8f8"), "lamppost 1,balloons 2,juggle 2", w, m, lambda s, c: foot(s, c))
def w(s, c): wall_(s, "panel", c); [window(s, x, 10, 3.8, 8, GOLD, s.pal("#b8d0ff"), False) for x in (8, 24, 40, 56)]
def m(s, c): Q = np.random.RandomState(3); [(seg(s, x, y, x, 27, .04, GOLD), glow(s, x, y, 2.4, q, .6), lens(s, x, y - 1, math.pi / 2, 2, .5, R(q)), lens(s, x - 1, y, 0, 2, .5, R(q))) for x, y, q in zip(np.arange(3, 48, 6), Q.uniform(13, 21, 8), ["#ffd070", "#78d0ff", "#ff90c8"] * 3)]; low(s, c, 6)
place(52, "mirrors", 1, ("#301c78", "#6038ac", "#a878e0"), "#f8f0ff", "", "#6440b0", ("brick", "#7858bc"), ("carpet", "#9c60f0"), "juggle 2,urn 2,candles 1", w, m, lambda s, c: foot(s, c))
def f(s, c): [tower(s, x, 6, w_, h, c, s.pal(q), LIT, k) for x, w_, h, q, k in ((10, 3, 14, "#e05c70", 1), (20, 4.6, 9, "#e05c70", 0), (44, 3.2, 17, "#5c70d0", 1), (56, 5, 10, "#e05c70", 0), (80, 3, 15, "#e05c70", 1))]; H(s, c, 7, 1)
def m(s, c): [tower(s, x, 1, w_, h, c, s.pal(q), LIT, k) for x, w_, h, q, k in ((7, 2.4, 9, "#e0506c", 1), (30, 2.6, 11, "#5868d0", 1), (52, 2.4, 8.5, "#e0506c", 1))]; [T(s, x, -1, 5, w_, w_, c, .1) for x, w_ in ((18, 7), (42, 7))]; low(s, s.pal("#70b078"))
place(53, "ramparts", 0, ("#5c60d8", "#e490b0", "#ffd090"), "#ffdcb0", "#ffdcd4", "#c87c8c", ("brick", "#d88c80"), ("slab", "#ffd0a0"), "poppies 2,rosebush 2,urn 1", f, m, lambda s, c: bushes_(s, s.pal("#60a874")))
def f(s, c): stars(s, 70, "#ffffff"); coaster(s, 17, [(6, 2, 0), (4, 5, 1)], s.pal("#6c70e0"), LIT); H(s, c, 6, 1)
def m(s, c): coaster(s, 8.4, [(3, 3, 2), (1.6, 7, 0)], s.pal("#e0609c"), LIT, .4); low(s, c)
place(54, "coaster", 0, ("#1c1c78", "#4c44b8", "#b070d0"), "#ffe8d0", "#6c68d0", "#4c3ca4", ("plank", "#7c6cc4"), ("slab", "#c4a8ff"), "lamppost 2,balloons 2,crates 1", f, m, bushes_)
def w(s, c): wall_(s, "stripe", c); [curtain(s, a, b_, s.pal("#e8405c"), GOLD) for a, b_ in ((0, 13), (51, 64))]; swag(s, 28.5, 3.4, 4, s.pal("#e8405c"), GOLD); glow(s, 32, 16, 16, "#ffe0a0", .4)
def m(s, c): [column(s, x, 1.2, s.pal("#f0b060"), GOLD) for x in (3, 27)]; [candel(s, x, 18, 3, GOLD, LIT) for x in (15, 39)]; low(s, c, 6)
place(55, "ringside", 1, ("#5c1450", "#9c2c60", "#e87070"), "#ffecd0", "", "#a03464", ("plank", "#b85c68"), ("carpet", "#e8405c"), "tent_drum 2,juggle 2,torch 1", w, m, lambda s, c: foot(s, c))
# World 6, the works
def f(s, c): [stack(s, x, 6, w_, h, c, s.pal("#f0f0f0"), pale(s.pal("#c8d8f0"), .5)) for x, w_, h in ((14, 2.4, 14), (22, 2.2, 11), (52, 2.6, 16), (82, 2.4, 13))]; [tank(s, x, 6, w_, h, s.pal(q), W3) for x, w_, h, q in ((34, 5, 9, "#58b8b0"), (66, 5.6, 8, "#f0a85c"))]; H(s, c, 7, 1)
def m(s, c): [tank(s, x, 1, w_, h, s.pal(q), W3) for x, w_, h, q in ((8, 4, 8, "#f08c5c"), (30, 4.4, 9, "#50b0b8"), (54, 3.8, 7, "#f0b84c"))]; pipe(s, 4.6, .55, s.pal("#e07c5c"), (14, 24, 38, 48)); [pipe(s, 0, .5, s.pal("#5cb0c8"), (3, 7), x) for x in ()]; low(s, c)
place(56, "yard", 0, ("#38a4e4", "#8cd4f0", "#fff0d4"), "#fff8e4", "#ffffff", "#c88c78", ("panel", "#d88c5c"), ("slab", "#7cd0c8"), "barrel 2,cogs 2,valve 2", f, m, bushes_)
def w(s, c): wall_(s, "brick", c); [window(s, x, 9, 5, 9, s.pal("#8c5c5c"), s.pal("#c4ecff")) for x in (10.7, 32, 53.3)]
def m(s, c): [column(s, x, 1.1, s.pal("#58a0b0"), s.pal("#98d8dc")) for x in (2, 26)]; [gear(s, x, y, r, s.pal(q), s.pal("#fff0c8")) for x, y, r, q in ((13, 19, 3, "#f0a848"), (17.4, 15.6, 2.1, "#70a8d8"), (38, 18, 3.4, "#f08c60"))]; low(s, c, 6)
place(57, "assembly", 1, ("#a8685c", "#dc9c78", "#ffdcac"), "#fff8e8", "", "#dc9c7c", ("brick", "#c87860"), ("slab", "#ffd488"), "crates 2,cogs 2,valve 1", w, m, lambda s, c: foot(s, c))
def w(s, c): wall_(s, "brick", c); [pipe(s, y, r, s.pal(q), xs) for y, r, q, xs in ((25, 1.6, "#58b870", (12, 40)), (17, 2.2, "#40a080", (24, 56)), (9.5, 1.4, "#e09858", (8, 36)))]
def m(s, c): [pipe(s, 0, r, s.pal(q), js, x) for r, q, js, x in ((1.5, "#58c078", (9, 19), 6), (1.1, "#e8a058", (14,), 24), (1.7, "#48a890", (11, 22), 38))]; low(s, c, 6.4)
place(58, "sewer", 1, ("#0c5054", "#208074", "#6ccc9c"), "#f0fff0", "", "#247c74", ("brick", "#4ca088"), ("slab", "#a4e88c"), "valve 2,fern 2,mushrooms 2", w, m, rocks_)
def f(s, c): [clock(s, x, 6, w_, h, c, s.pal(q), ("#ffe8c0", "#fffaf0", "#ffffff")) for x, w_, h, q in ((12, 3.4, 15, "#5c8cc0"), (38, 4, 19, "#d0705c"), (66, 3.4, 14, "#5c8cc0"), (85, 3, 17, "#d0705c"))]; H(s, pale(c, .3), 7, 1)
def m(s, c): [gear(s, x, y, r, s.pal(q), s.pal("#fff0d0"), 12) for x, y, r, q in ((8, 3, 5, "#f0b058"), (18, 2, 3.4, "#70a8d0"), (40, 3, 5.4, "#e88c60"), (56, 2.4, 4, "#f0b058"))]; low(s, pale(c, .2), 2.4)
place(59, "clocks", 0, ("#44a0ec", "#a4d4f8", "#fff0c8"), "#fff4d8", "#ffffff", "#d8a478", ("brick", "#cc9c70"), ("slab", "#ffe4a0"), "cogs 3,lamppost 1,bush 1", f, m, bushes_)
def w(s, c): wall_(s, "brick", c); [(arch(s, x, 6, 11, 4.4, s.pal("#7c80b8")), arch(s, x, 6, 11, 3.4, LAVA), glow(s, x, 12, 11, "#ff9040", .45)) for x in (10.7, 32, 53.3)]
def m(s, c): [column(s, x, 1.3, s.pal("#5c68a8"), s.pal("#98a8e0")) for x in (4, 28)]; [(seg(s, x, y, x, 27, .1, s.pal("#a0a8d8")), T(s, x, y - 2, y, 1.2, 1.5, s.pal("#8088c0"), .2)) for x, y in ((14, 18), (39, 20))]; low(s, c, 6)
place(60, "smithy", 1, ("#242c68", "#48509c", "#e89070"), "#ffecd8", "", "#444c94", ("brick", "#6878b4"), ("slab", "#a4b8f0"), "barrel 2,crates 1,torch 2", w, m, lambda s, c: foot(s, c))
def w(s, c): wall_(s, "brick", c); [tank(s, x, 6, 5.6, 14, s.pal("#f09058"), s.pal("#ffd078")) for x in (10.7, 32, 53.3)]; pipe(s, 25, 1.2, s.pal("#ffc058"), (10.7, 32, 53.3))
def m(s, c): [pipe(s, 0, 1, s.pal("#ffb850"), js, x) for js, x in (((9, 18), 3), ((14,), 27))]; [(lump(s, x, 17, 1.5, 1.5, GOLD), lump(s, x, 17, 1.15, 1.15, W3), seg(s, x, 17, x + .5, 17.8, .09, RED)) for x in (3, 27)]; low(s, c, 6.2)
place(61, "boilers", 1, ("#681c4c", "#a44458", "#f09468"), "#fff0dc", "", "#a44858", ("brick", "#c06460"), ("slab", "#ffc070"), "kettle 2,valve 2,barrel 1", w, m, lambda s, c: foot(s, c))
def f(s, c): sea(s, 7, s.pal("#5c84d0"), W3); [crane(s, x, 6, h, w_, s.pal(q)) for x, h, w_, q in ((16, 15, 11, "#f0785c"), (48, 18, 13, "#5c78c8"), (78, 14, 10, "#f0785c"))]
def m(s, c): [[T(s, x + (j % 2) * .8, 1 + 2.6 * j, 3.5 + 2.6 * j, 3.6, 3.6, s.pal(q), .12) for j, q in enumerate(qs)] for x, qs in ((8, ("#f07c60", "#50a8c8", "#f0bc50")), (24, ("#7c78d0", "#f07c60")), (42, ("#50a8c8", "#f0bc50", "#f07c60")), (56, ("#f0bc50", "#7c78d0")))]; low(s, c, 1.6)
place(62, "harbour", 0, ("#4458b4", "#9098dc", "#ffc8b0"), "#ffdcc8", "#d8d0f4", "#6c70b4", ("panel", "#6c8cc4"), ("slab", "#ffc878"), "crates 3,barrel 3", f, m, rocks_)
def w(s, c): wall_(s, "panel", c); [glow(s, x, 16, 11, "#ffd070", .4) for x in (16, 48)]; [gear(s, x, y, r, s.pal(q), GOLD, 12) for x, y, r, q in ((12, 18, 5.4, "#f0b04c"), (21, 13, 3.6, "#7c94d8"), (44, 19, 6, "#f08c58"), (54, 13.4, 4, "#f0b04c"))]
def m(s, c): [column(s, x, 1.3, s.pal("#5c6cb0"), s.pal("#a4b4f0")) for x in (4, 28)]; [(seg(s, x, 19, x, 27, .09, GOLD), dome(s, x, 17.6, 1.5, 1.6, GOLD, floor=True), glow(s, x, 16.6, 5, "#ffe8a0", .5), lump(s, x, 17.5, .6, .5, LIT)) for x in (16, 40)]; low(s, c, 6)
place(63, "ironhall", 1, ("#28346c", "#50609c", "#a0a8d8"), "#fff4e0", "", "#4c5c9c", ("panel", "#7488c0"), ("slab", "#ffcc70"), "valve 2,cogs 3", w, m, lambda s, c: foot(s, c))
# World 7, the sweets
CR = ("#ffc0dc", "#fff0f6", "#ffffff"); MT = ("#90e0cc", "#c8f8e8", "#f4fffa")
def f(s, c): [cake(s, x, 5, w_, h, s.pal(q), CR) for x, w_, h, q in ((14, 8, 13, "#f8c878"), (44, 10, 17, "#f8a0b0"), (76, 8, 12, "#f8c878"))]; H(s, c, 8, 1)
def m(s, c): [lolly(s, x, 1, r, h, s.pal(q), W3) for x, r, h, q in ((6, 2.2, 8, "#ff6c98"), (28, 2.6, 10, "#60b8f8"), (49, 2.2, 8.5, "#a880f8"))]; [dome(s, x, 0, r, h, s.pal(q), 2.4) for x, r, h, q in ((16, 4, 6, "#ff94b8"), (39, 4.6, 5.4, "#80d8b8"), (59, 3.6, 6, "#ffc870"))]; low(s, c)
place(64, "sugar", 0, ("#54b0fc", "#b4d8ff", "#ffecf4"), "#fff8ec", "#ffffff", "#f890b8", ("cake", "#f8cc7c"), ("cream", "#ffb0d0"), "cupcake 2,gumdrops 2,lollies 2", f, m, lambda s, c: bushes_(s, s.pal("#ff9cc4")))
def f(s, c): [[T(s, x + (i % 2) * .4, 5 + i * 2.6, 7.3 + i * 2.6, w_, w_, s.pal(("#f0b060", "#fff0d0")[i % 2]), .3) for i in range(k)] for x, w_, k in ((10, 4, 6), (24, 3.4, 4), (46, 5, 7), (62, 3.4, 5), (82, 4, 6))]; H(s, c, 7, 1)
def m(s, c): [scoop(s, x, 1, r, [s.pal(q) for q in qs], s.pal("#e8a858")) for x, r, qs in ((8, 2.6, ("#ff9cb8", "#fff0d8")), (31, 3, ("#a87068", "#ff9cb8")), (53, 2.6, ("#fff0d8", "#a0e0c0")))]; low(s, c)
place(65, "wafers", 0, ("#8c70e8", "#f8a4c4", "#ffdca8"), "#ffe4c0", "#fff0ec", "#f09c80", ("waffle", "#e8a454"), ("cream", "#fff0e0"), "gumdrops 2,cherries 2,cupcake 1", f, m, lambda s, c: bushes_(s, s.pal("#f8a89c")))
def w(s, c): wall_(s, "rock", c, 12); [hole(s, x, y, a, b_, s.pal("#ffb0c8")) for x, y, a, b_ in ((14, 15, 7, 6), (46, 18, 9, 7))]
def m(s, c): drops(s, ("#f8c8c0", "#fff0e4", "#ffffff"), 5, 9, .36); [scoop(s, x, 5, r, [s.pal(q) for q in qs]) for x, r, qs in ((9, 2.4, ("#ff8cb4", "#fff0e0")), (34, 2.8, ("#b07468", "#ff8cb4")))]; low(s, c, 6.6)
place(66, "trufflecave", 1, ("#54204c", "#944860", "#f0a0a0"), "#fff4e8", "", "#904c5c", ("stones", "#a4685c"), ("cream", "#fff0e0"), "mushrooms 2,cherries 2,candles 1", w, m, rocks_)
def f(s, c): [dome(s, x, 4, r, h, c, 2.5) for x, r, h in ((10, 9, 13), (32, 8, 10), (56, 11, 15), (82, 9, 12))]; [fall(s, x, 5, 1.7, h, s.pal("#a86450")) for x, h in ((13, 10), (58, 12.5))]; H(s, c, 7, 1)
def m(s, c): [lolly(s, x, 1, r, h, s.pal(q), W3) for x, r, h, q in ((9, 2.4, 9, "#ff7ca0"), (33, 2.2, 7.6, "#ffc04c"), (54, 2.5, 9.4, "#58c8f0"))]; [bush(s, x, 1, r, c) for x, r in ((20, 3.4), (44, 3), (62, 2.6))]; low(s, c)
place(67, "chocriver", 0, ("#34b8e8", "#90e4ec", "#f4fce4"), "#fffae4", "#ffffff", "#5cc8a4", ("brick", "#a86c54"), ("cream", "#a0ecc8"), "lollies 2,daisies 2,gumdrops 1", f, m, bushes_)
def w(s, c): wall_(s, "tile", c); [window(s, x, 12, 3.6, 5.5, W3, s.pal("#b8ecff")) for x in (12, 44)]; [curtain(s, x - 5.4, x - 2.8, s.pal("#ff7c8c"), GOLD, 10) for x in (12, 44)]; [curtain(s, x + 2.8, x + 5.4, s.pal("#ff7c8c"), GOLD, 10) for x in (12, 44)]
def m(s, c): pipe(s, 20, .25, s.pal("#c08058"), ()); [(seg(s, x, 18.6, x, 20, .1, s.pal("#c08058")), lump(s, x, 16.8, r, r, s.pal(q)), seg(s, x, 16.8 + r, x, 19, .16, s.pal(q))) for x, r, q in ((5, 1.8, "#f09058"), (10, 1.4, "#f09058"), (28, 2, "#7898d8"), (34, 1.5, "#f0b84c"))]; shelf_(s, 20, 11, 4.6, s.pal("#d89860"), 4); low(s, c, 6)
place(68, "bakery", 1, ("#58a498", "#98d8bc", "#e8fcdc"), "#fffaec", "", "#90ccb4", ("plank", "#d08c58"), ("slab", "#ffd890"), "cupcake 3,crates 1,pots 1", w, m, lambda s, c: foot(s, c))
def f(s, c): [scoop(s, x, 4, r, [s.pal(q) for q in qs]) for x, r, qs in ((12, 6.4, ("#ff9cc0", "#fff0d8")), (34, 5.6, ("#90e0c4",)), (56, 7, ("#fff0d0", "#90c8ff")), (82, 6.2, ("#c0a0f8", "#ff9cc0")))]; H(s, c, 7, 1)
def m(s, c): [scoop(s, x, 0, r, [s.pal(q) for q in qs], s.pal("#e8b060")) for x, r, qs in ((9, 2.8, ("#90e0c4", "#ff9cc0")), (31, 3.2, ("#ff9cc0", "#fff0d8")), (54, 2.8, ("#98c8ff", "#90e0c4")))]; low(s, c, 2.2)
place(69, "gelato", 0, ("#38b0fc", "#9cdcff", "#f0fffc"), "#fffcf0", "#ffffff", "#7cd4d0", ("cake", "#f8d490"), ("cream", "#b0f4e0"), "cherries 2,lollies 2,cupcake 1", f, m, lambda s, c: bushes_(s, s.pal("#90e0d0")))
def f(s, c): stars(s, 50, "#fff0ff"); [cake(s, x, 5, w_, h, c, s.pal("#e8b8ff"), 3, LIT) for x, w_, h in ((14, 8, 13), (46, 10, 16), (78, 8, 12))]; H(s, c, 7, 1)
def m(s, c): [cake(s, x, 1, w_, h, s.pal(q), CR, 2, LIT) for x, w_, h, q in ((8, 4.4, 6.4, "#c06cb0"), (31, 5, 7.6, "#8c6cd8"), (54, 4.4, 6, "#c06cb0"))]; low(s, c)
place(70, "candles_", 0, ("#2c1c78", "#6c44b8", "#e888c0"), "#ffe8d0", "#9078dc", "#7040a0", ("cake", "#a868a0"), ("cream", "#dcb4ff"), "candles 3,cupcake 2", f, m, lambda s, c: bushes_(s, s.pal("#b070d0")))
def w(s, c): wall_(s, "stripe", c); [window(s, x, 10, 4, 7, W3, s.pal("#ffe4a8")) for x in (10.7, 32, 53.3)]; T(s, 0, 28.5, 33, 64, 64, CR, .1); [lump(s, x, 28.4, 1.2, 1.5, CR) for x in np.arange(0, 64, 2.0)]
def cane(s, x, w_): dx = s.dx(x); k = np.sin((s.Y + dx * .8) * 1.9) > 0; t = .5 - .34 * dx / w_; s.lay(np.abs(dx) - w_, np.where(k[..., None], ramp(R("#f0506c"), t), ramp(W3, t)))
def m(s, c): [cane(s, x, 1.3) for x in (4, 28)]; [lump(s, x, y, 1.1, 1.1, s.pal(q)) for x, y, q in ((13, 19, "#58c8a0"), (17, 21, "#ffc84c"), (38, 20, "#70b0f8"))]; low(s, ("#f49cbc", "#ffc0d4", "#ffe4ec"), 6.2)
place(71, "icing", 1, ("#a84c7c", "#e888a0", "#ffd0c0"), "#fff4ec", "", "#ec8ca4", ("waffle", "#dc9c5c"), ("cream", "#fff0f4"), "cupcake 2,cherries 2,candles 1", w, m, lambda s, c: foot(s, ("#f08cb0", "#ffb4cc", "#ffd8e4")))
# World 8, the dragon's
def f(s, c): H(s, c, 7, 0); D = s.pal("#7c3488"); [horn(s, x, y - .5, 2, h, s.pal("#ff9c6c"), .25) for x, y, h in ((25, 13, 4), (30, 16, 5), (36, 18.4, 5.6), (43, 19.6, 6), (50, 19.4, 5.6), (57, 17.6, 5), (63, 15, 4))]; dome(s, 45, 3, 27, 17, D, 2.2); H(s, c, 6.5, 2)
def m(s, c): [horn(s, x, 0, w_, h, s.pal("#a04c94"), l) for x, w_, h, l in ((8, 1.7, 9, .2), (12, 1.3, 6, .3), (33, 1.9, 10, -.2), (54, 1.6, 8, .25))]; low(s, c)
place(72, "spine", 0, ("#4c3cb0", "#d8589c", "#ffa078"), "#ffd4c0", "#f898bc", "#a03c80", ("stones", "#8c60a8"), ("slab", "#f098b0"), "bones 2,thorns 2,emberbush 2", f, m, rocks_)
def f(s, c): [rib(s, x, 5, r, s.pal("#d8f0dc"), .08) for x, r in ((14, 9), (30, 11), (48, 12), (66, 11), (82, 9))]; H(s, c, 7, 1)
def m(s, c): [bare(s, x, 1, h, s.pal("#4c7088")) for x, h in ((7, 10), (30, 12), (52, 9))]; [rib(s, x, .5, 4.5, s.pal("#e4f4e0"), .1) for x in (18, 42)]; low(s, c)
place(73, "graves", 0, ("#1c6c88", "#58b8a4", "#d8f8b8"), "#f4ffe0", "#d0f4dc", "#3c9484", ("lumps", "#5c9c94"), ("grass", "#7cd06c"), "bones 3,greyrocks 1,glowcaps 2", f, m, bushes_)
def w(s, c): wall_(s, "brick", c); [(arch(s, x, 5, 19, 4, s.pal("#8c4870")), arch(s, x, 5, 19, 3, LAVA), glow(s, x, 14, 12, "#ff9048", .4)) for x in (10.7, 32, 53.3)]
def m(s, c): [column(s, x, 1.5, s.pal("#a45878"), s.pal("#e898a0")) for x in (3.5, 27.5)]; [(seg(s, x, 17, x, 27, .12, s.pal("#c080a0")), dome(s, x, 15.4, 2, 1.2, s.pal("#c0688c"), floor=True), glow(s, x, 17, 5, "#ffb050", .5), lump(s, x, 17, .8, 1.1, LAVA)) for x in (15.5, 39.5)]; low(s, c, 6)
place(74, "lavahall", 1, ("#481448", "#8c2c58", "#f08458"), "#ffe8cc", "", "#8c3460", ("brick", "#a85870"), ("slab", "#ffac7c"), "torch 2,ashrocks 2,embers 1", w, m, lambda s, c: foot(s, c))
def f(s, c): [horn(s, x, 4, w_, h, c, l) for x, w_, h, l in ((8, 4, 18, .05), (16, 3, 13, -.06), (40, 4.6, 21, .04), (50, 3, 14, .08), (72, 4.4, 19, -.05), (86, 3, 14, .05))]; H(s, c, 7, 1)
def m(s, c): [horn(s, x, 0, w_, h, c, l) for x, w_, h, l in ((7, 2, 9, .1), (26, 2.6, 12, -.06), (31, 1.8, 8, .1), (52, 2.4, 10, .06))]; low(s, c)
place(75, "burning", 0, ("#8c2060", "#f0584c", "#ffc454"), "#ffdca8", "#ff9c80", "#b83458", ("stones", "#bc5c60"), ("slab", "#ffb050"), "emberbush 2,embers 2,thorns 1", f, m, rocks_)
def w(s, c): wall_(s, "brick", c); [banner(s, x, 26, 3, 12, s.pal(q), GOLD) for x, q in ((10.7, "#e84868"), (32, "#4c78e8"), (53.3, "#e84868"))]
def m(s, c): [column(s, x, 1.5, pale(c, .1), pale(c, .4)) for x in (4, 28)]; [(lump(s, x, 17, 2, 2.3, GOLD), lump(s, x, 17, 1.6, 1.9, s.pal(q)), seg(s, x - 2.4, 14.4, x + 2.4, 19.8, .13, W3), seg(s, x + 2.4, 14.4, x - 2.4, 19.8, .13, W3)) for x, q in ((16, "#4c78e8"), (40, "#e84868"))]; low(s, c, 6)
place(76, "armoury_", 1, ("#30286c", "#5c5498", "#a898d8"), "#fff0dc", "", "#5c5498", ("brick", "#8480bc"), ("slab", "#c4bcf8"), "knight 3,torch 2", w, m, lambda s, c: foot(s, c))
def w(s, c): wall_(s, "brick", c); [window(s, x, 9, 3.6, 12, s.pal("#6c78d0"), s.pal("#a0d0ff"), True, .4) for x in (10.7, 32, 53.3)]
def m(s, c): [column(s, x, 1.5, pale(c, .08), pale(c, .35)) for x in (3, 27)]; [curtain(s, a, a + 3, s.pal("#7c4cc8"), GOLD, 6) for a in (8, 19, 32, 43)]; low(s, c, 6)
place(77, "nightwing", 1, ("#1c1c70", "#3c489c", "#7c98e0"), "#ecf0ff", "", "#3c489c", ("brick", "#5c70bc"), ("slab", "#a0b8ff"), "urn 2,candles 3", w, m, lambda s, c: foot(s, c))
def f(s, c): stars(s, 60, "#ffffff"); lump(s, 24, 27, 3, 3, ("#f0e4b0", "#fff8d8", "#ffffff")); [tower(s, x, 5, w_, h, c, s.pal("#6c4cc0"), LIT, k) for x, w_, h, k in ((9, 3, 16, 1), (38, 3.4, 20, 1), (50, 4.8, 11, 0), (64, 3, 17, 1), (84, 3.2, 14, 1))]; H(s, c, 7, 1)
def m(s, c): [tower(s, x, 1, w_, h, c, s.pal("#8850c8"), LIT, k) for x, w_, h, k in ((7, 2.4, 9.5, 1), (29, 3, 7, 0), (52, 2.4, 10, 1))]; low(s, c)
place(78, "nightclimb", 0, ("#1c2070", "#4450b0", "#90a0e8"), "#e8ecff", "#7484d8", "#4c4ca8", ("brick", "#6c7cc4"), ("slab", "#a8bcff"), "torch 2,greyrocks 2,urn 1", f, m, rocks_)
def w(s, c): wall_(s, "brick", c); arch(s, 32, 6, 15, 8, GOLD); arch(s, 32, 6, 15, 7.2, s.pal("#ffb070")); glow(s, 32, 14, 17, "#ffe0a0", .45); [curtain(s, a, b_, s.pal("#e03c60"), GOLD) for a, b_ in ((12, 20), (44, 52))]; [banner(s, x, 25, 2, 9, s.pal("#7c4cd8"), GOLD) for x in (4, 60)]
def m(s, c): [column(s, x, 1.4, s.pal("#f0b058"), GOLD) for x in (3, 27)]; [candel(s, x, 18.5, 3, GOLD, LIT) for x in (15, 39)]; low(s, c, 6)
place(79, "throne", 1, ("#4c1450", "#8c2c64", "#f08c70"), "#ffecd4", "", "#8c3464", ("brick", "#a8587c"), ("carpet", "#e83c5c"), "knight 2,urn 1,torch 2", w, m, lambda s, c: foot(s, c))
