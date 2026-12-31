"""All the places in the clean look (30 Dec 2026). python places_c.py ../../../public/mb/art [names…]   (then: python places_c.py ../../../public/mb/art looks)
Each place is a few lines: its sky, a colour for what is behind, a ground and an edge, and which plain shapes stand far, in the middle and near.
What is behind is always the place's own colour stepping towards the sky, so nothing behind is ever as strong as the ground you walk on."""
from shapes import *
W3 = ("#d4e2f8", "#f4f9ff", "#ffffff"); GOLD = ("#d8901c", "#ffc83c", "#fff0a0"); LIT = ("#ffb040", "#ffdc78", "#fff6c8"); LAVA = ("#ff6a2c", "#ffa83c", "#fff0a0"); RED = ("#c42c48", "#f0566a", "#ff9c9c")
# ── grounds ──
def soil(name, kind, base, seed=3):
    c = R(base); s = Sheet(8, 8, 640, 640); lo, hi = mixc(c[1], c[0], .55), mixc(c[1], c[2], .5)
    if kind == "lumps": return soil_lumps(name, hexs(c[1]), [mixc(c[1], c[2], .25), mixc(c[1], c[2], .6)], seed, 30)
    if kind == "stones": return soil_stones(name, hexs(mixc(c[1], c[0], .85)), [mixc(c[1], c[0], .3), mixc(c[1], c[2], .1), mixc(c[1], c[2], .62)], seed)
    s.lay(s.X * 0 - 9, c[1])
    if kind == "brick": h, w = 1.0, 2.0; r = np.floor(s.Y / h); u = (s.X + (r % 2)) % w; i = np.floor((s.X + (r % 2)) / w) % 4; z = np.sin(r * 12.99 + i * 78.2) * .5 + .5; q = np.hypot(np.maximum(np.abs(u - 1) - .82, 0), np.maximum(np.abs(s.Y % h - .5) - .34, 0)) - .11; s.lay(s.X * 0 - 9, mixc(c[1], c[0], .72)); s.lay(q, ramp((lo, c[1], hi), .38 + .22 * z + .5 * (s.Y % h - .5)), .03)
    if kind == "plank": w = 2.0; i = np.floor(s.X / w); u = s.X % w; off = np.array([1.2, 5.6, 3.3, 7.1])[i.astype(int) % 4]; z = np.array([.2, .75, .4, .6])[i.astype(int) % 4]; v = (s.Y - off) % 8; q = np.hypot(np.maximum(np.abs(u - 1) - .82, 0), np.maximum(np.abs(v - 4) - 3.86, 0)) - .1; s.lay(s.X * 0 - 9, mixc(c[1], c[0], .8)); s.lay(q, ramp((lo, c[1], hi), .3 + .3 * z - .22 * (u - 1)), .03)
    if kind == "strata":
        for i in range(4): y = 2 * i + .5 + .2 * np.sin(s.X * math.pi / 4 + i * 2) + .1 * np.sin(s.X * math.pi / 2 + i); d = np.abs((s.Y - y + 4) % 8 - 4) - (.55 if i % 2 else .3); s.lay(d, mixc(c[1], c[2], .42) if i % 2 else mixc(c[1], c[0], .34), .05)
    if kind == "cake":
        for i, col in enumerate((mixc(c[1], c[2], .8), mixc("#ff8ab0", c[1], .15))): y = 2 + 4 * i + .12 * np.sin(s.X * math.pi / 2 + i); s.lay(np.abs(s.Y - y) - .34, ramp((mixc(col, c[0], .3), col, rgb("#ffffff")), .5 + .9 * (s.Y - y)), .03)
        Q = np.random.RandomState(seed); [s.lay(np.hypot(s.dx(x), (s.Y - y) * 1.4) - r, mixc(c[1], c[0], .28), .03) for x, y, r in zip(Q.uniform(0, 8, 16), np.tile([.2, 1.0, 3.2, 4.4, 5.0, 7.2, 7.7, .7], 2), Q.uniform(.08, .16, 16))]
    if kind == "waffle": a, b = (s.X + s.Y) % 2, (s.X - s.Y) % 2; d = np.maximum(np.abs(a - 1), np.abs(b - 1)); s.lay(d - .76, ramp((mixc(c[1], c[0], .6), mixc(c[1], c[0], .3)), .5 + .5 * (a - 1 + 1 - b)), .06); s.lay(np.abs(d - .8) - .05, hi, .05, .6)
    if kind == "panel":
        for i in (0, 1):
            for j in (0, 1): x, y = 2 + 4 * i, 2 + 4 * j; dx, dy = s.dx(x), (s.Y - y + 4) % 8 - 4; s.lay(np.hypot(np.maximum(np.abs(dx) - 1.7, 0), np.maximum(np.abs(dy) - 1.7, 0)) - .2, ramp((mixc(c[1], c[0], .25), mixc(c[1], c[2], .25)), .5 + .2 * dy + (.18 if (i + j) % 2 else -.18)), .03); [lump(s, x + a, y + b, .13, .13, (lo, hi, c[2])) for a in (-1.45, 1.45) for b in (-1.45, 1.45)]
        s.c = np.where((np.minimum(np.minimum(s.X % 4, 4 - s.X % 4), np.minimum(s.Y % 4, 4 - s.Y % 4)) < .08)[..., None], mixc(c[1], c[0], .8), s.c)
    s.save(name)
def edge(name, W, kind, cs, shade, x0=None):
    if kind in ("grass", "slab"): return lip(name, W, kind, [hexs(c) for c in cs], shade, x0)
    s = Sheet(W, 1.8, 2048 if W > 2 else 232, 230 if W > 2 else 232, W > 2); L = {"snow": 1.0, "cream": .8, "sand": 2.0, "carpet": .5}[kind]; f = (s.X / L) % 1; k = np.floor(s.X / L) % round(16 / L); z = np.sin(k * 12.99) * .5 + .5; hump = np.sqrt(np.clip(1 - (2 * f - 1) ** 2, 0, 1)); top = 1.31 + 0 * s.X
    low = {"snow": 1.0 - (.08 + .24 * z) * hump, "cream": .98 - (.06 + .36 * z * z) * hump ** .7, "sand": 1.0 + .05 * np.sin(s.X * math.pi / 2), "carpet": .84 + 0 * s.X}[kind]
    if x0 is not None: q = np.clip((s.X - x0) / .28, 0, 1); r = 1 - np.sqrt(np.clip(1 - (1 - q) ** 2, 0, 1)); top = top - (top - 1.12) * r; low = low + (1.12 - low) * r
    end = -9 if x0 is None else x0 - s.X; fr = 1 if x0 is None else np.clip((1.75 - s.X) / .3, 0, 1); s.lay(np.maximum(np.maximum(s.Y - top, low - .15 - s.Y), end + (0 if x0 is None else .12)), shade, .16, .42 * fr)
    s.lay(np.maximum(np.maximum(s.Y - top, low - s.Y), end), ramp(cs, (s.Y - low) / np.maximum(top - low, .05)), 0, fr)
    if kind == "carpet": s.lay(np.maximum(np.abs(s.Y - .92) - .035, end + .05), GOLD[1], 0, fr); u = (s.X % .25) - .125; s.lay(np.maximum(np.maximum(np.hypot(u, np.maximum(np.abs(s.Y - .8) - .05, 0)) - .07, s.Y - .86), end + .05), GOLD[1], 0, fr)
    s.save(name)
# ── what grows and stands on the ground: 2.5 by 2.5, its foot at .1 ──
G3, FERN, BROWN = LF, ("#1f8a5a", "#3cb86c", "#8ce48c"), ("#8a4c3c", "#c07c4c", "#ecb478")
def flowers(P, C, petals=6): 
    def f(s):
        for x0, x1, y, r in P: stem(s, x0, x1, y, .035, G3); [leaf(s, x0 + (x1 - x0) * .2, .3 + .1 * k, a, .4, .09, G3) for k, a in ((0, 2.5), (1, .6))]; [lump(s, x1 + math.cos(a) * r * .62, y + math.sin(a) * r * .62, r * .42, r * .42, C) for a in (i * 2 * math.pi / petals + .3 for i in range(petals))]; lump(s, x1, y, r * .36, r * .36, ("#e89a1c", "#ffc83a", "#ffe880"))
    return f
P3 = ((1.0, .62, 1.0, .27), (1.45, 1.86, 1.2, .29), (1.22, 1.2, 1.75, .34)); P5 = ((.9, .45, .7, .2), (1.5, 2.0, .75, .2), (1.1, .9, 1.15, .22), (1.4, 1.6, 1.25, .22))
cut = lambda s: setattr(s, "a", s.a * (s.Y > .1))
def bushes(c, dots=None):
    def f(s): [lump(s, x, y, r, r, R(c)) for x, y, r in ((.5, .45, .36), (2.0, .45, .36), (.85, .72, .42), (1.65, .72, .42), (1.25, .85, .5))]; [lump(s, x, y, .08, .08, dots) for x, y in ((.6, .6), (1.0, .95), (1.35, .6), (1.7, .9), (1.95, .5), (1.3, 1.15))] if dots else 0; cut(s)
    return f
def stones_(c, cap=None):
    def f(s): [(dome(s, x, .1, r, h, R(c), 2.6), dome(s, x, .1 + h * .6, r * .93, h * .42, cap, 2.4, floor=True) if cap else 0) for x, r, h in ((1.75, .5, .75), (.95, .62, 1.1), (1.35, .36, .5))]; cut(s)
    return f
def gems_(c):
    def f(s): [gem(s, x, .1, w, h, R(c), l) for x, w, h, l in ((.65, .2, .9, -.3), (1.9, .22, 1.0, .3), (1.55, .24, 1.35, .12), (1.05, .3, 1.8, -.08))]; cut(s)
    return f
def blades(cs, n=9, h=1.0, w=.09): 
    def f(s): [lens(s, 1.25 + (i - (n - 1) / 2) * .1, .1, math.pi / 2 - (i - (n - 1) / 2) * .19, h * (1.1 - .05 * abs(i - (n - 1) / 2)), w, cs) for i in sorted(range(n), key=lambda i: -abs(i - (n - 1) / 2))]; cut(s)
    return f
def shrooms(c, st, dot):
    def f(s): [shroom(s, x, .1, h, R(c), st, dot) for x, h in ((.6, .8), (1.85, 1.0), (1.2, 1.6))]; cut(s)
    return f
def spikes(c):
    def f(s): [horn(s, x, .1, w, h, R(c), l) for x, w, h, l in ((.7, .16, .9, -.2), (1.8, .17, 1.1, .2), (1.2, .22, 1.7, .08))]; cut(s)
    return f
def pine_(cap): return lambda s: (pine(s, 1.25, .1, 2.25, R("#3a9c78"), cap), cut(s))
def barrel_(s): x = 1.25; h = 1.3; f = (s.Y - .75) / .65; dx = s.dx(x); hw = .5 + .1 * (1 - f * f); s.lay(np.maximum(np.abs(dx) - hw, np.abs(s.Y - .75) - .65), ramp(R("#c87c48"), .5 - .3 * dx / hw + .08 * np.sign(np.sin(dx * 14)))); [T(s, x, y, y + .13, .585, .585, R("#7c88b8"), .04) for y in (.3, 1.05)]
def crate_(s, x=1.25, b=.1, w=.55): c = R("#dc9a50"); T(s, x, b, b + 2 * w, w, w, c, .08, .15, .1); T(s, x, b + .13, b + 2 * w - .13, w - .13, w - .13, (c[0], c[0], c[1]), .04, .2, .1); seg(s, x - w * .62, b + w * .38, x + w * .62, b + w * 1.62, .07, (c[1], c[1], c[2]))
def pots_(s): [(T(s, x, .1, .1 + h, w * .7, w, R("#e0764c"), .06), T(s, x, .1 + h * .8, .1 + h * 1.05, w * 1.12, w * 1.12, R("#e8845a"), .05)) for x, w, h in ((.7, .3, .6), (1.75, .36, .75))]; [lens(s, 1.75, .8, a, .8, .1, G3) for a in (.7, 1.1, 1.57, 2.0, 2.45)]
def candles_c(s): [(T(s, x, .1, .1 + h, .15, .15, ("#e4cce0", "#fff0e8", "#ffffff"), .06), glow(s, x, h + .38, .55, "#ffd070", .55), lump(s, x, h + .32, .08, .16, LIT)) for x, h in ((.8, .7), (1.7, .55), (1.25, 1.15))]
def urn_(s): x = 1.25; T(s, x, .1, .3, .34, .34, R("#c89ad0"), .05); lump(s, x, .85, .52, .6, R("#c89ad0")); T(s, x, 1.3, 1.65, .24, .3, R("#c89ad0"), .05); T(s, x, 1.6, 1.76, .4, .4, R("#d8b0e0"), .06); T(s, x, .8, .95, .52, .52, GOLD, .06)
def shells_(s): [[lens(s, x, .1, math.pi / 2 + (i - 3) * .3, r, r * .17, R(c)) for i in (0, 6, 1, 5, 2, 4, 3)] for x, r, c in ((.8, .8, "#ff9c9c"), (1.75, .6, "#ffd08c"))]; cut(s)
def snowman_(s): [lump(s, 1.25, y, r, r, ("#b8ccf4", "#f0f6ff", "#ffffff")) for y, r in ((.55, .5), (1.2, .38), (1.7, .28))]; [lump(s, x, 1.78, .04, .05, ("#30305c",) * 2) for x in (1.2, 1.38)]; seg(s, 1.3, 1.67, 1.62, 1.62, .06, ("#ff8a2c", "#ffa84c"), .015); T(s, 1.25, 1.38, 1.5, .33, .33, RED, .05)
def lamp_(s): c = R("#5c60a8"); T(s, 1.25, .1, .3, .24, .16, c, .04); T(s, 1.25, .2, 1.8, .055, .055, c, .03); glow(s, 1.25, 2.0, .7, "#ffd880", .5); T(s, 1.25, 1.75, 2.15, .15, .22, LIT, .05); T(s, 1.25, 2.12, 2.3, .28, .1, c, .04)
def balloon_(s): [(seg(s, 1.25, .1, x, y - .3, .015, ("#8c84c0", "#b0a8e0")), lump(s, x, y, .3, .36, R(c)), lump(s, x - .1, y + .13, .07, .09, ("#ffffff",) * 2)) for x, y, c in ((.7, 1.5, "#4cb4f4"), (1.8, 1.55, "#ffc83c"), (1.25, 1.95, "#f8587c"))]
def drum_(s): T(s, 1.25, .1, .95, .62, .62, R("#e84c64"), .05); [T(s, 1.25, y, y + .13, .67, .67, GOLD, .05) for y in (.1, .86)]; [seg(s, .7 + i * .275, .22, .84 + i * .275, .86, .03, GOLD) for i in range(4)]; [(seg(s, 1.25 + o * .55, 1.05, 1.25 - o * .3, 1.6, .035, BROWN), lump(s, 1.25 - o * .32, 1.63, .08, .08, W3)) for o in (-1, 1)]
def juggle_(s): [lump(s, x, y, .3, .3, R(c)) for x, y, c in ((.7, .4, "#4cb4f4"), (1.35, .4, "#f8587c"), (1.95, .4, "#58c86c"), (1.02, .9, "#ffc83c"), (1.66, .9, "#a878f0"))]
def torch_(s): T(s, 1.25, .1, 1.45, .06, .1, BROWN, .03); T(s, 1.25, 1.3, 1.5, .19, .24, GOLD, .04); glow(s, 1.25, 1.8, .8, "#ffb050", .6); lump(s, 1.25, 1.78, .2, .34, ("#ff6a2c", "#ff9c34", "#ffd05c")); lump(s, 1.25, 1.68, .1, .19, LIT)
def cogs_(s): gear(s, .85, .7, .52, R("#f0a848"), R("#ffd884")); gear(s, 1.75, .52, .36, R("#7c98d8"), R("#b4ccf8"), 8); cut(s)
def valve_(s): c = R("#5c9cc8"); T(s, 1.25, .1, .95, .16, .16, c, .04); T(s, 1.25, .1, .28, .32, .32, c, .05); [seg(s, 1.25, 1.35, 1.25 + math.cos(a) * .4, 1.35 + math.sin(a) * .4, .05, RED) for a in (0, 1.05, 2.1, 3.14, 4.19, 5.24)]; ring(s, 1.25, 1.35, .42, .08, RED); lump(s, 1.25, 1.35, .13, .13, GOLD)
def kettle_(s): c = R("#f08c4c"); seg(s, 1.6, .55, 2.15, 1.2, .1, c, .07); ring(s, 1.2, 1.2, .42, .05, c); lump(s, 1.2, .6, .58, .5, c); T(s, 1.2, 1.0, 1.1, .3, .26, c, .04); lump(s, 1.2, 1.17, .09, .09, GOLD)
def cupcake_(s): T(s, 1.25, .1, .7, .38, .52, R("#f8789c"), .04); [lump(s, 1.25, y, r, r * .55, ("#ffc8e0", "#fff0f8", "#ffffff")) for y, r in ((.85, .6), (1.15, .46), (1.4, .3))]; lump(s, 1.25, 1.68, .15, .15, RED)
def gums(s): [dome(s, x, .1, r, r * 1.7, R(c), 2.4) for x, r, c in ((.65, .3, "#58c86c"), (1.9, .32, "#ffc83c"), (1.25, .42, "#f8587c"))]; cut(s)
def lollies_(s): lolly(s, .75, .1, .36, 1.1, R("#f8587c"), W3); lolly(s, 1.75, .1, .42, 1.55, R("#4cb4f4"), W3); cut(s)
def cherries_(s): [seg(s, x, .5, 1.4, 1.7, .035, G3) for x in (.8, 1.7)]; lens(s, 1.4, 1.68, .3, .6, .14, G3); [(lump(s, x, .48, .38, .38, RED), lump(s, x - .13, .64, .09, .07, ("#ffd8d8", "#ffffff"))) for x in (.8, 1.7)]
def bones_(s): c = ("#c8b8d8", "#f4ecf0", "#ffffff"); [rib(s, 1.25, .0, r, c, .11) for r in (1.0, .6)]; cut(s)
def knight_(s): c = R("#a0b0e0"); T(s, 1.25, .1, .35, .4, .36, R("#8c80b8"), .05); [T(s, 1.25 + o * .17, .3, .85, .12, .13, c, .04) for o in (-1, 1)]; T(s, 1.25, .8, 1.5, .28, .38, c, .1); [lump(s, 1.25 + o * .42, 1.35, .15, .17, c) for o in (-1, 1)]; lump(s, 1.25, 1.75, .25, .28, c); T(s, 1.25, 1.7, 1.78, .19, .19, ("#38346c",) * 2, .03); lens(s, 1.25, 2.0, 1.9, .45, .09, RED); seg(s, 1.85, .1, 1.85, 2.2, .035, GOLD); T(s, 1.85, 2.1, 2.42, .09, .01, c, .01)
def cattail(s): blades(G3, 7, 1.0)(s); [(seg(s, x, .1, x2, y, .025, G3), T(s, x2, y - .1, y + .38, .08, .08, BROWN, .07)) for x, x2, y in ((1.0, .7, 1.4), (1.5, 1.75, 1.25), (1.25, 1.25, 1.75))]
def wheat_(s):
    c = ("#e09428", "#ffc848", "#fff09c")
    for x, x2, y in ((1.0, .5, 1.2), (1.1, .85, 1.5), (1.25, 1.25, 1.65), (1.4, 1.65, 1.5), (1.5, 2.0, 1.2)): stem(s, x, x2, y, .025, c); [lens(s, x2, y - .3 + .13 * i, math.pi / 2 + o * .5, .28, .06, c) for i in range(4) for o in (-1, 1)]
def sunflower_(s):
    for x, x2, y, r in ((1.0, .7, 1.1, .3), (1.4, 1.65, 1.65, .42)): stem(s, x, x2, y, .045, G3); leaf(s, x, .4, .6 if x > 1.2 else 2.5, .5, .13, G3); [lens(s, x2, y, i * math.pi / 6, r * 1.2, r * .2, GOLD) for i in range(12)]; lump(s, x2, y, r * .55, r * .55, ("#7c3c3c", "#a85c3c", "#d08c4c"))
def poppy(C): return lambda s: [(stem(s, x0, x1, y, .035, G3), leaf(s, x0, .2, a, .5, .1, G3), [lump(s, x1 + o * .16, y + q, .2, .2, C) for o, q in ((-1, 0), (1, 0), (0, .12))], lump(s, x1, y + .02, .1, .1, ("#5c2c5c", "#8c4c7c", "#b870a0"))) for x0, x1, y, a in ((1.0, .6, 1.0, 2.4), (1.5, 1.85, 1.15, .7), (1.22, 1.25, 1.65, 2.2))]
SETS = {"daisies": flowers(P3, W3), "poppies": poppy(RED), "bluebells": flowers(P5, ("#4c64d8", "#7c9cff", "#c0d4ff"), 5), "tulips": tulips, "bush": bushes("#58c44c"), "rosebush": bushes("#4cbc54", ("#f06c9c", "#ff9cc0", "#ffe0ec")), "drybush": bushes("#e8a850"), "emberbush": bushes("#f0785c", LIT), "grass": blades(G3), "fern": blades(FERN, 9, 1.3, .13), "browncaps": shrooms("#d88850", ("#e8c8a8", "#fff0d8", "#ffffff"), ("#ffe8c0", "#fff8e0")), "mushrooms": shrooms("#f05064", ("#e8d0c8", "#fff4e8", "#ffffff"), W3), "glowcaps": shrooms("#7c6cf0", ("#a8b8f0", "#e0ecff", "#ffffff"), ("#a0f0ff", "#e0ffff")),
  "rocks": stones_("#b08c98"), "greyrocks": stones_("#7c8cc4"), "redrocks": stones_("#e08058"), "ashrocks": stones_("#8c5c98"), "snowrocks": stones_("#7c98d4", W3), "tealgems": gems_("#38c8c4"), "pinkgems": gems_("#f068b8"), "icegems": gems_("#6cc8f8"), "thorns": spikes("#a05c98"), "wheat": wheat_, "sunflower": sunflower_, "cattails": cattail, "pots": pots_, "crates": crate_, "candles": candles_c, "embers": embers, "urn": urn_, "palm": lambda s: (palm(s, 1.1, .1, 1.9, G3), cut(s)), "shells": shells_, "hibiscus": poppy(("#e04c8c", "#ff7cb0", "#ffc4dc")), "coral": lambda s: (coral(s, 1.25, .1, 1.5, R("#ff7c84")), cut(s)), "kelp": lambda s: ([weed(s, x, .1, h, .11, FERN) for x, h in ((.7, 1.4), (1.8, 1.6), (1.25, 2.1))], cut(s)), "barrel": barrel_, "pine": pine_(None), "snowpine": pine_(W3), "snowdrops": flowers(P5, ("#a8c8ff", "#eaf4ff", "#ffffff"), 5), "snowman": snowman_, "lamppost": lamp_, "balloons": balloon_, "tent_drum": drum_, "juggle": juggle_, "torch": torch_, "cogs": cogs_, "valve": valve_, "kettle": kettle_, "cupcake": cupcake_, "gumdrops": gums, "lollies": lollies_, "cherries": cherries_, "bones": bones_, "knight": knight_}
def plants(only=None): [plant(n, f) for n, f in SETS.items() if not only or n in only]
def blocks():
    s = Sheet(1, 1, 160, 160, False); g = ("#d87c18", "#f8b030", "#ffe07c"); s.lay(s.X * 0 - 9, "#e08a1c"); T(s, .5, 0, 1, .5, .5, g, .12, .4, .1); T(s, .5, .07, .93, .43, .43, ("#f0a028", "#ffc848", "#ffe890"), .09, .4, .1); [lump(s, x, y, .035, .035, ("#c06c14", "#d88820", "#f0a838")) for x in (.15, .85) for y in (.15, .85)]; [lump(s, .5 + math.cos(a) * .17, .5 + math.sin(a) * .17, .125, .125, ("#f4dcc0", "#ffffff", "#ffffff")) for a in (i * math.pi / 3 + .52 for i in range(6))]; lump(s, .5, .5, .105, .105, ("#f08c1c", "#ffb830", "#ffe070")); s.a[:] = 1; s.save("set_c/block")
    s = Sheet(1, 1, 160, 160, False); s.lay(s.X * 0 - 9, "#a85c34"); T(s, .5, 0, 1, .5, .5, ("#c47838", "#e4a050", "#f8c880"), .07, .3, .1); T(s, .5, .14, .86, .36, .36, ("#a8602c", "#c47c3c", "#d89450"), .03, .3, .1); seg(s, .2, .2, .8, .8, .075, ("#dc9848", "#ecb060", "#f8c880")); [lump(s, x, y, .028, .028, ("#8c4c2c", "#a86038")) for x in (.07, .93) for y in (.07, .93)]; s.a[:] = 1; s.save("set_c/crate")
    s = Sheet(1, 1, 192, 192, False); c = ("#c8501c", "#f07a30", "#ffb070"); T(s, .5, .02, .68, .34, .42, c, .13, .25, .34); T(s, .5, .60, .74, .3, .3, ("#d8c8c0", "#f4ecec", "#ffffff"), .04); dx = (s.X - .5) / .46; low = .66 + .035 * np.abs(np.sin(dx * 4.5 * math.pi / 2 * 1.0)) * -1; d = np.maximum(np.hypot(np.maximum(np.abs(s.X - .5) - .36, 0), np.maximum(np.abs(s.Y - .80) - .02, 0)) - .13, low - s.Y); k = np.floor((np.clip(dx, -1, 1) + 1) * 3.5) % 2 == 0; t = .55 + 1.6 * (s.Y - .8) - .2 * dx; s.lay(d, np.where(k[..., None], ramp(("#d8c8d0", "#fff8f8", "#ffffff"), t), ramp(("#c84c20", "#f07a30", "#ff9c58"), t))); lump(s, .27, .42, .035, .12, ("#ffd8b0", "#ffe8d0")); s.save("set_c/jar")
# ── the 64 places ──
P = {}
class Place:
    def __init__(s, id, name, room, sky, sun, cloud, back, ground, lip_, plants, far, mid, near, fog=None): s.__dict__.update(locals())
def place(*a, **k): p = Place(*a, **k); P[p.name] = p
def roof(s, cr):
    """What everything in a room hangs from; strips.ts-style, its colour goes on above the picture (looks.ts, the fifth colour)."""
    dk = tuple(mixc(q, cr[0], .55) for q in cr)
    if s.flat: T(s, 0, 23.6, 24.5, s.W, s.W, cr, .1, .3, 0); T(s, 0, 24.3, 30, s.W, s.W, dk, .1, 0, 0)
    else: hills(s, 0, [(0, 1, 0)], dk, 1) if 0 else s.lay(24.3 + .5 * np.sin(s.X * 2 * math.pi * 3 / s.W) + .3 * np.sin(s.X * 2 * math.pi * 7 / s.W + 1) - s.Y, ramp(dk, np.clip(.5 - (s.Y - 24) * .15, .3, .8)))
def paint(p):
    n = p.name + "_c"; g, gc = p.ground; k, lc = p.lip_; lr = R(lc); c = R(gc); cs = (mixc(lr[0], lr[1], .15), lr[1], mixc(lr[1], lr[2], .8), mixc(lr[2], "#ffffff", .3)); sh = hexs(mixc(c[0], "#3a1c5c", .45))
    soil(f"{n}/soil", g, gc, p.id); edge(f"{n}/trim", 16, k, cs, sh); edge(f"{n}/cap", 1.8, k, cs, sh, .66); flat(f"{n}/lawn", hexs(mixc(lr[1], lr[2], .12)), hexs(mixc(lr[1], lr[2], .3))); side(f"{n}/side", sh); shelf(f"{n}/shelf", [hexs(q) for q in (c[0], mixc(c[1], c[2], .2), c[2])], [hexs(cs[1]), hexs(cs[3])] if k != "slab" else None); wall(f"{n}/wall", hexs(mixc(c[1], c[0], .5)), hexs(mixc(c[1], c[0], .35)))
    b, hz = p.back, p.sky[2]
    f_, m_, n_ = (R(mixc(b, hz, .62), .55), R(mixc(b, hz, .32), .75), R(mixc(b, c[1] if not p.room else b, .08), .9)) if not p.room else (R(b, .8), R(mixc(b, p.sky[2], -.0) * 1.0, .9), R(mixc(b, "#ffffff", .06) * .86))
    dims = ((64, 32, 1280, 640), (48, 26, 1152, 624), (34, 12, 1152, 406)) if p.room else ((94, 34, 1792, 648), (64, 18, 1664, 468), (42, 7.5, 1664, 297))
    for name, fn, d, cr in zip(("far", "mid", "near"), (p.far, p.mid, p.near), dims, (f_, m_, n_)): s = Sheet(*d); s.flat = p.room and g in ('brick', 'plank', 'panel', 'waffle'); s.pal = lambda col, name=name: R(mixc(col, hz if not p.room else b, {"far": .5, "mid": .26, "near": .05}[name] * (1 if not p.room else .7)), .8); fn(s, cr); roof(s, cr) if p.room and name == "mid" else 0; s.save(f"{n}/{name}", True)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "places_list.py")).read())
def looks():
    """Writes lib/mb/looks.ts: the skies and plants of every place, and the colours its pictures end in."""
    out = ['import type { Scene } from "./scenes";', "/** Written by tools/mb/art/places_c.py, never by hand: what each level looks like (30 Dec 2026, the clean look). Mikey: \"clean and smooth … even when their game is dark, it still feels vibrant\". */", 'const S = (name: string, room: 0 | 1, a: string, b: string, c: string, fog: string, sun: string, cloud: string, plants: string): Scene => ({ name, room: !!room, sky: [a, b, c], fog, sun, cloud, plants: plants.split(",").map((p) => { const [f, n] = p.split(" "); return [`set_c:${f}`, Number(n)]; }) });', "export const LOOKS: Record<number, Scene> = {"]; st = ["export const FEET: Record<string, string[]> = {"]
    for p in sorted(P.values(), key=lambda p: p.id):
        out.append(f'  {p.id}: S("{p.name}_c", {int(p.room)}, "{p.sky[0]}", "{p.sky[1]}", "{p.sky[2]}", "{p.fog or hexs(mixc(p.sky[2], p.sky[1], .35))}", "{p.sun}", "{p.cloud}", "{p.plants}"),'); r = []
        for f in ("far", "mid", "near"):
            a = np.asarray(Image.open(f"{OUT}/{p.name}_c/{f}.webp").convert("RGB")).astype(float) / 255; 
            if f == "far": r.append(hexs(a[:3].mean((0, 1))))
            r.append(hexs(a[-3:].mean((0, 1)))); top = hexs(a[:3].mean((0, 1))) if f == "mid" else top if f != "far" else ""
        if p.room: r.append(top)
        st.append(f"  {p.name}_c: {str(r).replace(chr(39), chr(34))},")
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../lib/mb/looks.ts"), "w").write("\n".join(out + ["};"] + st + ["};"]) + "\n")
if __name__ == "__main__":
    from multiprocessing import Pool
    a = sys.argv[2:]
    def do(n):
        try: go(n)
        except Exception as e: import traceback; print("BAD", n, repr(e)[:200], traceback.format_exc().splitlines()[-6:-1])
    def go(n): (paint(P[n]) if n in P else plants([n]) if n in SETS else globals()[n]())
    todo = a or [*P, "plants", "blocks", "clouds"]
    with Pool(4) as pool: pool.map(do, [t for t in todo if t != "looks"], 1)
    if not a or "looks" in a: looks()
