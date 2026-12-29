# The places themselves (read by clean_worlds.py). Outdoors: far 94 tiles wide, mid 64, near 42. Indoors: far is a whole wall, 64 by 32.
def FAR(H=34): return Sheet(2048, int(2048 * H / 94 / 2) * 2, 94.0)
def WALL(): return Sheet(2048, 1024, 64.0)
def MID(H=16): return Sheet(2048, int(2048 * H / 64 / 2) * 2, 64.0)
def INMID(): return Sheet(1536, 832, 48.0)
def NEAR(H=6.56): return Sheet(2048, 320, 42.0)
def INNEAR(): return Sheet(1536, 542, 34.0)

# ── World 1, under the ground: a big blue cave with fat roots and glowing caps ──
def cap_shroom(s, x, y, k, c, stem=("#e8c9a0", "#fff2d8"), spots="#ffffff", glow=None):
    s.put(x, 1.4 * k, smin(0.1 * k, seg(0, y, 0, y + 0.8 * k, 0.2 * k, 0.15 * k), circle(0, y + 0.05 * k, 0.2 * k)), tall(y, y + 0.8 * k, *stem), 0.16 * k)
    f = lambda X, Y: np.maximum(np.hypot(X / 1.3, Y - y - 0.72 * k) - 0.52 * k, y + 0.66 * k + 0.05 * k * np.cos(X / k * 5) - Y); s.put(x, 1.4 * k, f, tall(y + 0.6 * k, y + 1.25 * k, *c), 0.3 * k, gloss=0.3)
    for dx, dy, r in ((-0.28, 0.93, 0.09), (0.12, 1.05, 0.11), (0.42, 0.85, 0.07)): s.put(x, 1.4 * k, ell(dx * k, y + dy * k, r * k * 1.2, r * k), spots, 0.03 * k)
    if glow: s.glow(x, y + 0.9 * k, 1.3 * k, glow, 0.3)
def roots_far():
    s = WALL(); s.fill(lambda x, y: ramp(y / 32, "#2a6fb8", "#2f63bd", "#27469a", "#1f2f78"))
    for i, (x, w, h, c) in enumerate(((6, 9, 17, ("#2f74c0", "#4a96dc")), (22, 11, 21, ("#2b69b6", "#418ad4")), (40, 10, 16, ("#2f74c0", "#4a96dc")), (55, 9, 19, ("#2b69b6", "#418ad4")))): hill(s, x, w, h, *c)
    for x, w, b in ((13, 1.7, 0.35), (33, 2.1, 0.3), (50, 1.6, 0.4)): pillar(s, x, w, -1, 33, "#3f5fc0", "#5a7bd8", "#4560b8", bow=b)
    stalact(s, 14, 3, 3, 8, "#4a72d0", "#2f4a9e"); 
    for x, y, k, c in ((8, 6, 2.4, ("#3fd0e8", "#a4fff0")), (27, 8, 3.0, ("#8a7cf5", "#d8c8ff")), (44, 5, 2.6, ("#3fd0e8", "#a4fff0")), (59, 9, 2.2, ("#8a7cf5", "#d8c8ff"))): cap_shroom(s, x, y, k, c, ("#5a8ae0", "#a8d0ff"), "#e8ffff", c[1])
    s.save("far", True)
def roots_mid():
    s = INMID()
    for x, w in ((4, 1.0), (21, 1.35), (36, 1.1)):
        P = [(1.3 * math_s(i * 0.75 + x), -1 + i * 2.6) for i in range(12)]; s.put(x, 5, curve(P, w, w * 0.75), tall(0, 26, "#8a5a3a", "#b87a48", "#9a6440"), w * 0.8)
        Q = [(1.3 * math_s(1.5 + x), 4.2), (2.4, 2.4), (3.4, 0.2), (4.2, -1)]; s.put(x, 6, curve(Q, w * 0.55, w * 0.3), "#a86c40", w * 0.4)
    for x, h in ((12, 5.5), (29, 6.4), (45, 5.0)): hill(s, x, 5.2, h, "#1f8a7c", "#35b88c", "#5fdc9a")
    for x, k, c in ((10, 2.6, ("#ff8a2a", "#ffd24a")), (30, 3.0, ("#2fc0e0", "#9afaf0")), (44, 2.4, ("#ff8a2a", "#ffd24a"))): cap_shroom(s, x, 3.4, k, c, glow=c[1])
    s.save("mid")
def roots_near():
    s = INNEAR(); range_(s, 4, 5, 5.2, 4.2, "#156a68", "#25957c", "#46c088")
    for x, k in ((7, 1.7), (18.5, 2.1), (28, 1.5)): cap_shroom(s, x, 1.9, k, ("#e8405a", "#ff8a7a"))
    s.save("near")
# ── World 1's castle: a warm wooden shed ──
def shelf_(s, x, y, w, seed):
    s.put(x, w + 1, rbox(0, y, w, 0.16, 0.08), "#e09a4a", 0.12); r = np.random.RandomState(seed)
    for i in range(int(w * 1.3)):
        X = -w + 0.8 + i * 1.5; k = i % 3; c = [("#d8642c", "#f59a58"), ("#2f9ac0", "#7ad8e8"), ("#e8b030", "#ffe07a")][(i + seed) % 3]
        if k == 0: s.put(x + X, 1, lambda A, B: np.maximum(np.abs(A) - (0.34 + 0.14 * (B - y) / 0.9), np.maximum(y + 0.16 - B, B - y - 1.0)), tall(y, y + 1, *c), 0.2); s.put(x + X, 1, rbox(0, y + 1.0, 0.54, 0.13, 0.05), c[1], 0.1); s.put(x + X, 1.2, smin(0.1, circle(-0.25, y + 1.45, 0.28), circle(0.25, y + 1.45, 0.28), circle(0, y + 1.65, 0.32)), "#5fb84a", 0.25)
        elif k == 1: s.put(x + X, 1, smin(0.1, rbox(0, y + 0.55, 0.38, 0.4, 0.16), rbox(0, y + 1.0, 0.26, 0.12, 0.05)), tall(y, y + 1.1, *c), 0.25, gloss=0.4)
        else: s.put(x + X, 1, rbox(0, y + 0.52, 0.3, 0.36, 0.08), tall(y, y + 1, *c), 0.2)
def shed_far():
    s = WALL(); s.fill(lambda x, y: lit(-0.1 * step(0.08, 0.0, np.abs((x % 4) - 2 + 0) * 0 + np.minimum(x % 4, 4 - x % 4)), s.p, ramp(y / 32, "#c8743a", "#b8622f", "#96482c") * (1 + 0.05 * np.sin(np.floor(x / 4) * 2.4))[..., None], 0, "x", 0.04))
    for x in (9, 30, 51): arch(s, x, 9, 3.6, 5.5, "#f0b45a", ("#ffe9a0", "#ffd05a", "#8ad8ff")); s.glow(x, 13, 8, "#ffe09a", 0.35)
    for y in (3.4, 24.5): s.put(32, 32.5, rbox(0, y, 33, 0.75, 0.1), "#8a4426", 0.4)
    for i, (x, y, w) in enumerate(((19.5, 9, 4.4), (41, 11, 4.4), (62, 9, 4.0), (19.5, 15, 3.4), (41, 17, 3.2))): shelf_(s, x, y, w, i)
    s.save("far", True)
def shed_mid():
    s = INMID()
    for x in (6, 30): s.put(x, 9, seg(0, 13, 6, 19.5, 0.62), "#a4582c", 0.4); s.put(x, 9, seg(0, 13, -6, 19.5, 0.62), "#a4582c", 0.4); pillar(s, x, 0.95, -1, 28, "#a4582c", "#c8743a", bow=0.0, ring=("#e8a04a", (6.6, 15.5)))
    s.put(24, 24.5, rbox(0, 20.3, 25, 0.8, 0.1), "#b8662f", 0.4)
    for x, k in ((17, 1.0), (41, 1.0)):
        s.put(x, 3, rbox(0, 21, 0.05, 7, 0.02), "#6a3a2a"); s.put(x, 3, lambda X, Y: np.maximum(np.abs(X) - np.clip((14.6 - Y) * 0.9, 0.2, 1.5), np.maximum(12.9 - Y, Y - 14.6)), "#f0a83a", 0.3); s.put(x, 3, circle(0, 12.75, 0.55), "#fff6c0", 0); s.glow(x, 12.6, 5.5, "#ffd87a", 0.5)
    s.save("mid")
def shed_near():
    s = INNEAR()
    for x, k, c in ((5, 2.6, ("#d8602a", "#f89a5a")), (9.4, 1.8, ("#e8a02a", "#ffd870")), (22, 2.8, ("#2f8ab0", "#6accdc")), (26.6, 1.9, ("#d8602a", "#f89a5a"))):
        s.put(x, 3, lambda X, Y: np.maximum((np.abs(X) - k * (0.5 + 0.2 * Y / (k * 1.7))) * 0.95, Y - k * 1.75), tall(0, k * 1.7, *c), 0.5); s.put(x, 3, rbox(0, k * 1.75, k * 0.8, k * 0.2, 0.12), c[1], 0.3)
        s.put(x, 3, smin(0.4, *[circle(k * a, k * b, k * 0.42) for a, b in ((-0.45, 2.2), (0.45, 2.2), (0, 2.55))]), tall(k * 1.8, k * 3, "#35983f", "#7ad85a"), 0.6)
    s.save("near")
# ── World 2: Ember Mountain, after Mikey's picture 2 (lava, dark islands, purple crystals) with 12's plants ──
def volcano(s, x, w, h, lo, hi, lava=True, base=0.0):
    f = flank(w, h, base, 0.8, w * 0.2); s.put(x, w, f, lambda X, Y, d: ramp(np.clip(0.55 - X / w * 0.75 + 0.1 * np.sin(X * 1.6 + Y * 0.3), 0, 1), lo, hi), 0.9, gloss=0.02)
    if lava:
        s.glow(x, h + 0.5, w * 0.5, "#ff9a3a", 0.5); s.put(x, w, ell(0, h - 0.1, w * 0.21, w * 0.055), "#ffdc5a", 0.2)
        for a, l, r in ((-0.09, 0.42, 0.05), (0.05, 0.6, 0.062), (0.15, 0.33, 0.04)): P = [(w * a * (1 + 2.4 * t) + 0.25 * math_s(t * 9 + a * 20), h - 0.1 - (h - base) * l * t) for t in np.linspace(0, 1, 9)]; s.put(x, w, curve(P, w * r * 0.7, w * r), tall(h * (1 - l), h, "#ff5a1e", "#ff9a2a", "#ffe05a"), 0.3)
def hearth_far():
    s = FAR(); 
    for x, w, h in ((8, 11, 11), (32, 13, 13), (60, 12, 11.5), (84, 12, 13)): peak(s, x, w, h, ("#a45a9a", "#8a4a9a"), ("#d07aa8", "#b868b0"))
    volcano(s, 46, 15, 25, "#7a3f86", "#c4689a"); volcano(s, 90, 10, 17, "#83458a", "#cc70a0"); volcano(s, 16, 8, 13.5, "#83458a", "#cc70a0")
    range_(s, 3, 6, 11, 6.5, "#ff9a5a", "#c25a92", "#a04c92"); s.save("far")
def spire(s, x, w, h, c): s.put(x, w * 1.5, lambda X, Y: (np.abs(X - 0.12 * w * np.sin(Y * 0.9)) - w * (1 - 0.55 * np.clip(Y / h, 0, 1) ** 1.6) + 0.10 * w * np.sin(Y * 2.1 + x)) * 0.9 + np.where(Y > h - w * 0.4, np.hypot(X, Y - h + w * 0.4) - w * 0.45 - (np.abs(X) - w * 0.45), 0) * (Y > h - w * 0.4), tall(0, h, *c), w * 0.55)
def hearth_mid():
    s = MID(24)
    for x, w, h in ((5, 3.0, 11), (24, 3.6, 14), (29, 2.4, 9), (45, 3.2, 12), (58, 2.6, 9.5)): rock(s, x, w, h, ("#5a3a86", "#7d56ac", "#a478c8"))
    range_(s, 6, 5, 9, 5.2, "#4a2f74", "#694a9c", "#8a68bc")
    for x, c in ((13, ("#5a2ad8", "#b07aff", "#efdcff")), (37, ("#d83a8a", "#ff8ac0", "#ffe0f0")), (52, ("#5a2ad8", "#b07aff", "#efdcff"))): crystal(s, x, 4.2, 3.0, c, 5, int(x))
    s.save("mid")
def rock(s, x, w, h, c):
    """A fat round-topped rock tower in soft steps."""
    f = lambda X, Y: np.where(Y > h - w, np.hypot(X, Y - h + w) - w, np.abs(X) - w * (1 + 0.25 * np.clip(1 - Y / h, 0, 1))) + 0.09 * w * np.sin(Y * 2 * pi / (w * 1.1)) * (Y < h - w * 0.6); s.put(x, w * 1.5, f, lambda X, Y, d: ramp(np.clip(0.55 * Y / h + 0.25 - 0.3 * X / w, 0, 1), *c), w * 0.45, gloss=0.05)
def hearth_near():
    s = NEAR(13.5); s = Sheet(2048, 658, 42.0); range_(s, 9, 5, 6.5, 5.0, "#38245e", "#543a86", "#7452a4")
    for x, k, c in ((6, 2.1, ("#ff6a1e", "#ffc84a")), (19, 2.6, ("#e83a4a", "#ff8a7a")), (31, 2.0, ("#ff6a1e", "#ffc84a"))): cap_shroom(s, x, 4.0, k, c, ("#d8b0d8", "#fff0ff"))
    for x in (12.5, 37): crystal(s, x, 4.0, 2.2, ("#5a2ad8", "#b07aff", "#efdcff"), 5, int(x))
    s.save("near")
def flue_far():
    s = WALL(); s.fill(lambda x, y: ramp(y / 32, "#7a3cc8", "#5a34b8", "#40289a", "#2c1c78"))
    for x, w, h, c in ((7, 10, 18, ("#8a48d4", "#a468ea")), (28, 12, 23, ("#7c40c8", "#9258dc")), (50, 11, 17, ("#8a48d4", "#a468ea"))): hill(s, x, w, h, *c)
    stalact(s, 15, 5, 3, 9, "#8a58dc", "#4a2ca4")
    for i, (x, y, k) in enumerate(((6, 7, 4.4), (17, 13, 3.0), (30, 6, 5.0), (41, 14, 3.2), (54, 7, 4.6))): c = [("#c01e8a", "#ff5ac0", "#ffd0f0"), ("#1a7ad0", "#4ac8ff", "#d8fbff")][i % 2]; crystal(s, x, y, k, c, 5, i + 2); s.glow(x, y + k * 0.7, k * 1.3, c[1], 0.3)
    s.save("far", True)
def flue_mid():
    s = INMID()
    for x, w, h in ((3, 2.6, 11), (18, 3.0, 13), (34, 2.6, 10)): rock(s, x, w, h, ("#3c2a94", "#5a44bc", "#7e68dc"))
    range_(s, 5, 4, 8, 5.4, "#33228a", "#4c38ac", "#6c56cc")
    for i, x in enumerate((10, 26, 42)): c = [("#1a7ad0", "#4ac8ff", "#d8fbff"), ("#c01e8a", "#ff5ac0", "#ffd0f0")][i % 2]; crystal(s, x, 4.4, 3.4, c, 5, i + 9); s.glow(x, 6.6, 4, c[1], 0.25)
    s.save("mid")
def flue_near():
    s = INNEAR(); range_(s, 7, 4, 6, 4.0, "#2a1c7c", "#40309c", "#5c4abc")
    for i, x in enumerate((6, 15, 24.5, 31)): crystal(s, x, 2.6, 2.3, [("#c01e8a", "#ff5ac0", "#ffd0f0"), ("#1a7ad0", "#4ac8ff", "#d8fbff")][i % 2], 5, i + 20)
    s.save("near")
# ── World 3: Sunny Isles, after picture 5 ──
def sea(s, h, *c): s.put(s.span / 2, s.span / 2 + 0.1, lambda X, Y: Y - h - 0.16 * np.sin((X + s.span / 2) * 2 * pi * round(s.span / 5) / s.span), lambda X, Y, d: ramp(Y / h, *c) + (step(-0.5, -0.12, d) * 0.28)[..., None] * (1 - ramp(Y / h, *c)))
def isle(s, x, w, h, trees=2, base=0.0, k=1.0):
    s.put(x, w * 1.2, lambda X, Y: (Y - base - 1.2 * k * np.sqrt(np.clip(1 - (X / w) ** 2, 0, 1))), "#ffe6a0", 0.3); hill(s, x, w * 0.82, h, "#28a878", "#4ccc6a", "#a0ec62", base=base + 0.4)
    for i in range(trees): u = (i + 0.5) / trees * 2 - 1; palm(s, x + u * w * 0.5, base + h * (0.95 - 0.35 * abs(u)), 1.5 * k, lean=0.35 * (1 if u > 0 else -1))
def sands_far():
    s = FAR(28); s.air = ("#a8e4ff", 0.24); volcano(s, 28, 13, 17, "#5a8a9a", "#9ac0b0", True); s.put(28, 14, smin(1.0, circle(-1, 20.4, 1.6), circle(1.2, 21.6, 1.9), circle(-0.6, 23.4, 1.5)), "#ffffff", 1.2, gloss=0); hill(s, 28, 17, 7, "#2aa88a", "#5ad07a", "#a4ec70")
    isle(s, 60, 9, 8, 3, 0, 1.6); isle(s, 80, 7, 5, 2, 0, 1.4); isle(s, 6, 6, 4, 2, 0, 1.3); s.air = None; sea(s, 4.6, "#18a8d8", "#28c0e4", "#48d8ee"); s.save("far")
def sands_mid():
    s = MID(16); isle(s, 11, 9.5, 5.4, 3, 0, 1.5); isle(s, 34, 8, 4.4, 2, 0, 1.6); isle(s, 54, 9.5, 6.0, 3, 0, 1.5); sea(s, 2.6, "#0f98cc", "#22b4dc", "#4adcee"); s.save("mid")
def sands_near():
    s = NEAR(); range_(s, 3, 5, 7, 2.6, "#f0b85a", "#ffd888", "#fff0b8")
    for x, k in ((5, 1.0), (16, 1.2), (30, 1.05)): s.put(x, 3, smin(0.3, *[circle(a * k, 2.2 + b * k, 0.75 * k) for a, b in ((-0.8, 0), (0.8, 0), (0, 0.55))]), tall(1.6, 3.6, "#22964e", "#6ed84e"), 0.6)
    s.save("near")
def reef_far():
    s = WALL(); s.fill(lambda x, y: ramp(y / 32, "#0f5ab0", "#1484cc", "#28b0e0", "#6ae0f0"))
    for x in (8, 26, 44, 58): s.put(x, 9, lambda X, Y: np.abs(X - (Y - 16) * 0.35) - (0.8 + (Y) * 0.075), "#b8f8ff", 0, soft=90, alpha=0.16)
    for x, w, h in ((4, 9, 12), (24, 11, 16), (46, 10, 13)): hill(s, x, w, h, "#1468b8", "#1c86cc", "#34a4dc")
    for x, y, r in ((13, 14, 2.6), (35, 10, 3.0), (56, 13, 2.4)): fan(s, x, y - 5, r * 1.6, ("#2a7ad0", "#4aa8e4"))
    s.save("far", True)
def fan(s, x, y, k, c):
    P = [((math_c(a) * k * l, y + math_s(a) * k * l), k * 0.13) for a in np.linspace(0.45, pi - 0.45, 6) for l in (1,)]
    for (p, r) in P: s.put(x, k * 1.4, seg(0, y, p[0], p[1], k * 0.12, r), tall(y, y + k, *c), k * 0.13); s.put(x, k * 1.4, circle(p[0], p[1], k * 0.19), c[1], k * 0.2)
def reef_mid():
    s = INMID()
    for x, w, h in ((6, 3.2, 10), (27, 3.8, 12), (43, 2.6, 8)): rock(s, x, w, h, ("#1a4fa4", "#2a74c4", "#4aa0dc"))
    range_(s, 8, 5, 7, 4.6, "#1a58a8", "#2a80c4", "#48b0d8")
    for i, (x, k) in enumerate(((13, 3.0), (20, 2.4), (35, 3.2))): fan(s, x, 3.6, k, [("#ff5a7a", "#ffa0a8"), ("#ffa02a", "#ffdc7a"), ("#c45af0", "#eab0ff")][i])
    s.save("mid")
def reef_near():
    s = INNEAR(); range_(s, 5, 5, 6, 3.6, "#e8b868", "#ffdc98", "#fff2c4")
    for i, x in enumerate((4, 13, 22, 30)): fan(s, x, 2.7, 1.9, [("#c45af0", "#eab0ff"), ("#ff5a7a", "#ffa0a8")][i % 2])
    s.save("near")
# ── World 4: Snow Peaks, after the icy half of picture 11 ──
def snow_far():
    s = FAR(30); s.air = ("#cfe8ff", 0.2)
    for x, w, h in ((10, 13, 18), (36, 15, 24), (62, 13, 17), (82, 14, 21), (24, 10, 13), (72, 10, 13)): peak(s, x, w, h, ("#7aa4e0", "#6a90d4"), ("#b4d8fa", "#90bcf0"), ("#ffffff", "#d4e6fc"), 0.05, snow=0.42)
    range_(s, 5, 6, 11, 6.5, "#a8d4f8", "#cfe8fd", "#ffffff"); s.save("far")
def snow_mid():
    s = MID(16); range_(s, 5, 5, 10, 7.4, "#8cc4f2", "#c0e2fc", "#ffffff"); r = np.random.RandomState(2)
    for x, y, k in ((4, 4.6, 2.2), (8, 4.0, 1.7), (19, 5.0, 2.4), (30, 3.6, 1.8), (34, 4.4, 2.3), (47, 4.4, 2.2), (51.5, 4.0, 1.7), (60, 4.0, 2.0)): pine(s, x, y, k)
    s.put(s.span / 2, s.span / 2 + .1, lambda X, Y: Y - 3.2 - 0.9 * np.sin((X + 32) * 2 * pi * 4 / 64 + 1), tall(0, 4, "#9ccef5", "#e4f4ff"), 0.4, gloss=0); s.save("mid")
def snow_near():
    s = NEAR(); range_(s, 8, 5, 7, 3.0, "#a4d2f6", "#dcf0ff", "#ffffff")
    for x, k in ((3, 1.3), (13.5, 1.5), (27, 1.4), (37, 1.2)): pine(s, x, 2.0, k, ("#1a7a78", "#38b494"))
    s.save("near")
def ice_far():
    s = WALL(); s.fill(lambda x, y: ramp(y / 32, "#6ad0f0", "#3aa4e4", "#2a78cc", "#2458ac"))
    for x, w, h in ((8, 10, 18), (30, 12, 22), (52, 10, 17)): hill(s, x, w, h, "#4ab4ea", "#6accf4", "#a0e8fc")
    for x, w in ((19, 1.8), (41, 2.1), (62, 1.7)): pillar(s, x, w, -1, 33, "#8ae0fa", "#4aa8e4", "#7ad0f4", bow=0.4)
    stalact(s, 18, 4, 3, 9, "#d8f8ff", "#5ab8ec")
    for i, (x, y, k) in enumerate(((10, 6, 4.2), (31, 7, 4.8), (52, 6, 4.2))): crystal(s, x, y, k, ("#2a8ae0", "#7ad8fc", "#f0ffff"), 5, i + 3)
    s.save("far", True)
def ice_mid():
    s = INMID()
    for x, w, h in ((5, 2.6, 9), (24, 3.2, 12), (39, 2.4, 9)): rock(s, x, w, h, ("#2f80d0", "#5ab4ec", "#a8e8fc"))
    range_(s, 5, 4, 8, 5.0, "#4aa8e4", "#8cd8f8", "#e8fcff")
    for i, x in enumerate((13, 32, 45)): crystal(s, x, 4.2, 3.2, ("#6a5ae8", "#b0a8ff", "#f4f0ff") if i % 2 else ("#1a8ad8", "#6adcff", "#f0ffff"), 5, i + 9)
    s.save("mid")
def ice_near():
    s = INNEAR(); range_(s, 5, 4, 7, 3.8, "#5ab4e8", "#a8e0fa", "#ffffff")
    for i, x in enumerate((7, 17, 28)): crystal(s, x, 2.6, 2.2, ("#1a8ad8", "#6adcff", "#f0ffff"), 5, i + 30)
    s.save("near")
# ── World 5: the Night Fair, after picture 3 ──
def tent(s, x, y, w, h, c1, c2, flag="#ffd24a"):
    s.put(x, w * 1.3, rbox(0, y + h * 0.25, w * 0.86, h * 0.27, 0.1), lambda X, Y, d: ramp(step(-0.2, 0.2, np.sin(X / w * 13)), c1, c2), 0.4); roof = lambda X, Y: np.maximum((np.abs(X) - w * (1 - np.clip((Y - y - h * 0.45) / (h * 0.55), 0, 1)) ** 1.5 - 0.05) * 0.8, np.maximum(y + h * 0.45 - Y, Y - y - h)); s.put(x, w * 1.3, roof, lambda X, Y, d: ramp(step(-0.2, 0.2, np.sin(X / np.maximum(0.05, w * (1 - np.clip((Y - y - h * 0.45) / (h * 0.55), 0, 0.97)) ** 1.5) * 9.4)), c1, c2), 0.5)
    for i in range(7): s.put(x + (i - 3) * w / 3.4, w, circle(0, y + h * 0.45, w * 0.15), [c1, c2][i % 2], 0.15)
    s.put(x, w, seg(0, y + h * 0.98, 0, y + h * 1.18, 0.06), "#ffe9b0"); s.put(x, w, lambda X, Y: np.maximum(np.maximum(-X, X - 1.4 * w / 5), np.abs(Y - y - h * 1.13) - h * 0.06 * (1 - X / (1.4 * w / 5))), flag); s.put(x, w, smin(0.05, rbox(0, y + h * 0.13, w * 0.17, h * 0.15, 0.05), circle(0, y + h * 0.27, w * 0.17)), "#ffd86a", 0); s.glow(x, y + h * 0.2, w * 0.7, "#ffd86a", 0.5)
def ferris(s, x, y, r, c="#8a5af0"):
    s.put(x, r * 1.3, seg(0, y, -r * 0.6, 0, 0.22, 0.32), "#5a48c0", 0.2); s.put(x, r * 1.3, seg(0, y, r * 0.6, 0, 0.22, 0.32), "#5a48c0", 0.2)
    for q in (r, r * 0.62): s.put(x, r * 1.3, lambda X, Y: np.abs(np.hypot(X, Y - y) - q) - 0.16, c, 0.12)
    for i in range(10): a = i * pi / 5; s.put(x, r * 1.3, seg(0, y, math_c(a) * r, y + math_s(a) * r, 0.08), c); s.glow(x + math_c(a) * r, y + math_s(a) * r, 0.9, "#ffe06a", 0.5); s.put(x, r * 1.3, smin(0.1, rbox(math_c(a) * r, y + math_s(a) * r - 0.5, 0.52, 0.34, 0.2), circle(math_c(a) * r, y + math_s(a) * r - 0.3, 0.4)), ["#ff5a7a", "#ffc83a", "#3ad0e0"][i % 3], 0.3)
    s.put(x, r, circle(0, y, r * 0.14), "#ffd24a", 0.4)
def fair_far():
    s = FAR(34); 
    for x, w, h in ((14, 13, 13), (40, 14, 15), (70, 15, 14), (88, 12, 12)): peak(s, x, w, h, ("#2c3a9a", "#26308a"), ("#4a58c0", "#3c48ac"))
    ferris(s, 22, 14, 9.4); C1, C2 = ("#3a3fa8", "#5a5ed0"), ("#e8a83a", "#ffe07a"); 
    for x, w, h in ((56, 1.5, 11), (68, 1.5, 11), (59, 1.7, 14), (65, 1.7, 14), (62, 2.2, 17)): turret(s, x, 3, w, h, C1, C2, kind="onion" if w > 1.6 else "cone")
    s.put(62, 9, rbox(0, 6, 7, 5, 0.2), tall(1, 11, *C1), 0.8)
    for i in range(5): s.put(57.5 + i * 2.25, 1, smin(0.02, rbox(0, 7.4, 0.42, 0.6, 0.05), circle(0, 8, 0.42)), "#ffe07a"); s.glow(57.5 + i * 2.25, 7.6, 1.6, "#ffd86a", 0.4)
    tent(s, 42, 2, 6, 9, "#f04a6a", "#fff0e0"); tent(s, 84, 2, 5, 8, "#2ab8d0", "#fff0e0"); range_(s, 4, 6, 11, 5.0, "#232a7c", "#3440a4", "#4a5cc4"); s.save("far")
def fair_mid():
    s = MID(16); range_(s, 6, 5, 10, 5.4, "#1c2468", "#2c3a94", "#4256bc"); tent(s, 12, 3.4, 4.6, 7.6, "#ffb82a", "#fff4e0", "#ff5a7a"); tent(s, 36, 3.8, 4.2, 7, "#a04af0", "#ffe9ff"); tent(s, 55, 3.4, 4.6, 7.6, "#f04a6a", "#fff0e0"); drape(s, 13.2, 4, 2.2, "#ffd84a", "#ff7ab0", 0.24); range_(s, 12, 6, 8, 3.4, "#1a2060", "#283488", "#3a4cae"); s.save("mid")
def fair_near():
    s = NEAR(); range_(s, 8, 5, 7, 2.8, "#161c58", "#222c7c", "#3040a0")
    for x in (6, 20, 34): s.put(x, 2, seg(0, 1.4, 0, 4.9, 0.11), "#d8a83a", 0.1); s.glow(x, 5.3, 2.4, "#ffe08a", 0.7); s.put(x, 2, circle(0, 5.3, 0.55), "#fff4c0", 0.4)
    s.save("near")
def curtain(s, x0, x1, y0, y1, c, n=6): s.put((x0 + x1) / 2, (x1 - x0) / 2 + 1, rbox(0, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 0.3), lambda X, Y, d: lit(0.35 * np.abs(np.sin((X / (x1 - x0) + 0.5) * pi * n)) ** 0.7, s.p, ramp((Y - y0) / (y1 - y0), *c), 0.05))
def tent_far():
    s = WALL(); s.fill(lambda x, y: ramp(step(-0.08, 0.08, np.sin(x * 2 * pi / 8)), "#8a2ac0", "#a83ed8") * ramp(y / 32, "#ffffff", "#e8e8f0", "#a8a8c8")); 
    for i, x in enumerate((8, 24, 40, 56)): curtain(s, x - 3.6, x + 3.6, 4, 21, ("#d8264a", "#ff5a6a") if i % 2 == 0 else ("#e89a1a", "#ffd04a"), 5); s.put(x, 5, rbox(0, 21.4, 4.4, 0.6, 0.3), "#ffd86a", 0.4)
    for i, x in enumerate((0, 16, 32, 48)): star(s, x, 13, 2.2, "#ffd84a"); s.glow(x, 13, 4, "#ffe07a", 0.35)
    drape(s, 26.5, 4, 2.6, "#ffe06a", "#ff8ac0", 0.36); s.save("far", True)
def star(s, x, y, r, c, n=5): s.put(x, r * 1.3, lambda X, Y: (np.hypot(X, Y - y) - r * (0.72 + 0.26 * np.cos(np.arctan2(X, Y - y) * n))) * 0.7, c, r * 0.35, gloss=0.3)
def tent_mid():
    s = INMID()
    for x in (4, 28): pillar(s, x, 0.9, -1, 28, "#f4c84a", "#ffe89a", bow=0.0, ring=("#e8406a", (5, 11, 17)))
    for x, c in ((16, ("#2a9ad8", "#fff4e0")), (40, ("#e8406a", "#fff4e0"))):
        for j, (w, y) in enumerate(((5.6, 0.9), (4.2, 2.7), (2.8, 4.5))): s.put(x, 7, rbox(0, y, w, 0.95, 0.2), lambda X, Y, d, w=w: ramp(step(-0.2, 0.2, np.sin(X * 2.6)), *c), 0.4); s.put(x, 7, rbox(0, y + 0.95, w + 0.2, 0.2, 0.15), "#ffd24a", 0.15)
        s.put(x, 3, circle(0, 7.2, 1.7), lambda X, Y, d: ramp(step(-0.2, 0.2, np.sin(np.arctan2(X, Y - 7.2 + 1) * 6)), "#ffc83a", "#8a3ae0"), 1.2, gloss=0.4)
    s.save("mid")
def tent_near():
    s = INNEAR()
    for i, x in enumerate((3, 9, 15, 21, 27, 33)): s.put(x, 3.4, rbox(0, 1.4, 2.7, 1.4, 0.3), ["#e8406a", "#ffb82a"][i % 2], 0.6); star(s, x, 1.5, 0.9, "#fff4e0")
    s.save("near")
# ── World 6: Steam Works, after picture 6 ──
COP, BRA = ("#a4522a", "#d87a40", "#f0a868"), ("#b87a1a", "#e8b03a", "#ffdc7a")
def tank(s, x, y, w, h, c=COP):
    s.put(x, w * 1.4, smin(0.3, rbox(0, y + h / 2, w, h / 2, 0.3), ell(0, y + h, w, w * 0.55)), lambda X, Y, d: ramp(np.clip(0.75 - (X / w + 0.35) ** 2 * 0.7, 0, 1), *c), w * 0.4)
    for q in (0.2, 0.62, 0.98): s.put(x, w * 1.4, rbox(0, y + h * q, w * 1.05, 0.22, 0.08), "#6a4a4a", 0.16)
    for i in range(5): s.put(x, w * 1.4, circle((i - 2) * w * 0.42, y + h * 0.62, 0.1), "#f0d8b0", 0.08)
def chimney_(s, x, y, w, h, c=COP, smoke=True):
    s.put(x, w * 2, rbox(0, y + h / 2, w, h / 2, 0.1), lambda X, Y, d: ramp(np.clip(0.7 - (X / w + 0.3) ** 2 * 0.6, 0, 1), *c), w * 0.6); s.put(x, w * 2, rbox(0, y + h, w * 1.3, w * 0.35, 0.1), "#6a4a4a", 0.2)
    if smoke: s.put(x, w * 4 + 2, smin(0.8, circle(0.2, y + h + w * 1.6, w * 1.2), circle(w, y + h + w * 3.2, w * 1.6), circle(w * 0.2, y + h + w * 4.8, w * 1.3)), "#fff6ee", w, gloss=0)
def brass_far():
    s = FAR(32); s.air = ("#ffd8a8", 0.18)
    for x, w, h in ((8, 13, 13), (34, 14, 16), (62, 13, 14), (84, 13, 16)): peak(s, x, w, h, ("#b0785a", "#a0705e"), ("#e0a878", "#c89070"))
    for x, w, h in ((20, 1.4, 17), (24, 1.1, 14), (52, 1.5, 18), (76, 1.2, 15)): chimney_(s, x, 2, w, h)
    tank(s, 46, 1, 6.4, 9); s.put(46, 4, circle(0, 8.4, 1.7), "#6a4a4a", 0.3); s.put(46, 4, circle(0, 8.4, 1.35), "#ffe07a", 0.2); tank(s, 14, 1, 4.6, 7, BRA); tank(s, 70, 1, 4.8, 8, BRA); gear(s, 31, 7, 4.2, "#e0a83a", 12); gear(s, 58.5, 6.5, 3.4, "#c87a3a", 10); gear(s, 88, 7, 4, "#e0a83a", 12); s.air = None
    range_(s, 3, 6, 11, 4.6, "#a4583a", "#c87a4c", "#e8a468"); s.save("far")
def pipe(s, P, r, c=COP):
    X0 = sum(q[0] for q in P) / len(P); R = max(abs(q[0] - X0) for q in P) + r * 2; Q = [(a - X0, b) for a, b in P]; s.put(X0, R, curve(Q, r), lambda X, Y, d: ramp(np.clip(-d / r * 0.9, 0, 1), *c), r * 0.7, gloss=0.25)
    for a, b in Q[1:-1]: s.put(X0, R, circle(a, b, r * 1.18), c[1], r * 0.5)
    for i in range(len(Q) - 1): a, b = (Q[i][0] + Q[i + 1][0]) / 2, (Q[i][1] + Q[i + 1][1]) / 2; v = abs(Q[i][0] - Q[i + 1][0]) < 0.1; s.put(X0, R, rbox(a, b, r * (1.25 if v else 0.25), r * (0.25 if v else 1.25), 0.06), "#6a4a4a", r * 0.2)
def brass_mid():
    s = MID(18); pipe(s, [(3, -1), (3, 8), (11, 8), (11, -1)], 0.9); pipe(s, [(38, -1), (38, 10), (47, 10), (47, -1)], 1.0, BRA); gear(s, 20, 6.4, 4.0, "#e8b03a", 12); gear(s, 26.6, 3.8, 2.6, "#c8703a", 9, turn=0.2); gear(s, 56, 5.8, 3.8, "#d8883a", 11); tank(s, 32.5, 1, 2.6, 6, BRA); range_(s, 8, 6, 8, 3.6, "#8a4632", "#b46844", "#dc9058"); s.save("mid")
def brass_near():
    s = NEAR(); range_(s, 5, 6, 6, 2.4, "#6a3630", "#94543e", "#c07a50"); pipe(s, [(7, -1), (7, 4), (12, 4), (12, -1)], 0.6, BRA); pipe(s, [(27, -1), (27, 4.6), (33, 4.6), (33, -1)], 0.6); gear(s, 20, 2.8, 2.0, "#e8b03a", 9); s.save("near")
def pipes_far():
    s = WALL(); s.fill(lambda x, y: ramp(y / 32, "#b05a3a", "#94483a", "#6a343c", "#4a2638")); 
    for j in range(5):
        for i in range(8): x = i * 8 + (j % 2) * 4 + 4; s.put(x, 4.4, rbox(0, j * 7 + 3, 3.85, 3.35, 0.35), lambda X, Y, d, j=j: np.broadcast_to(rgb(hexmix("#b8623e", "#54293a", j / 5.5)), X.shape + (3,)), 0.3, gloss=0.03)
    gear(s, 12, 14, 6.5, "#d8983a", 14); gear(s, 22.4, 8, 4.4, "#b8643a", 10, turn=0.3); gear(s, 46, 13, 7, "#d8983a", 14); 
    for x in (33, 60): s.put(x, 5, circle(0, 13, 3.4), "#5a3238", 0.5); s.put(x, 5, circle(0, 13, 2.8), tall(10, 16, "#ff9a3a", "#ffe88a"), 0); s.put(x, 5, both(circle(0, 13, 2.9), lambda X, Y: np.minimum(np.abs(X), np.abs(Y - 13)) - 0.18), "#5a3238", 0.1); s.glow(x, 13, 7, "#ffc86a", 0.4)
    s.save("far", True)
def pipes_mid():
    s = INMID(); pipe(s, [(4, -1), (4, 28)], 1.2); pipe(s, [(9, 28), (9, 9), (17, 9), (17, -1)], 0.95, BRA); pipe(s, [(29, -1), (29, 28)], 1.3, BRA); pipe(s, [(36, 28), (36, 12), (43, 12), (43, -1)], 1.0); tank(s, 23, 0, 2.7, 5.6); 
    for x, y in ((9, 13), (36, 16)): s.put(x, 2.4, lambda X, Y: np.abs(np.hypot(X, Y - y) - 1.25) - 0.24, "#e83a3a", 0.2); s.put(x, 2.4, both(circle(0, y, 1.3), lambda X, Y: np.minimum(np.abs(X), np.abs(Y - y)) - 0.15), "#e83a3a", 0.12)
    s.save("mid")
def pipes_near():
    s = INNEAR(); 
    for x, w, h, c in ((4, 2.2, 3.4, COP), (15, 2.6, 4.2, BRA), (26, 2.2, 3.4, COP)): tank(s, x, 0, w, h, c)
    gear(s, 9.6, 2.4, 2.2, "#e8b03a", 10); gear(s, 21, 2.6, 2.3, "#c8703a", 10); s.save("near")
# ── World 7: Cake Mountain, after the ringed tower of picture 7 ──
def tier(s, x, y, w, h, body, ice):
    s.put(x, w * 1.2, rbox(0, y + h / 2, w, h / 2, 0.5), lambda X, Y, d: ramp(np.clip(0.8 - (X / w + 0.3) ** 2 * 0.6, 0, 1), *body), min(1.2, w * 0.3)); n = max(3, int(w * 1.6)); f = lambda X, Y: np.where(np.abs(X) < w + 0.25, Y - y - h - 0.2, 9) * 0 + np.maximum(np.maximum(np.abs(X) - w - 0.22, Y - y - h - 0.35), y + h - h * (0.3 + 0.2 * np.abs(np.sin(X / w * n + x))) - Y); s.put(x, w * 1.2, f, lambda X, Y, d: ramp(np.clip(0.8 - (X / w + 0.3) ** 2 * 0.5, 0, 1), *ice), min(0.5, h * 0.25), gloss=0.35)
def cherry(s, x, y, r): s.put(x, r * 3, curve([(0, y + r * 0.8), (r * 0.3, y + r * 1.7), (r * 1.0, y + r * 2.3)], r * 0.1), "#5aa83a"); s.put(x, r * 1.5, circle(0, y, r), tall(y - r, y + r, "#d8142c", "#ff4a58"), r, gloss=0.6)
def swirl(s, x, y, k, c=("#ffd8ea", "#ffffff")):
    for j in range(4): s.put(x, k * 2, ell(0, y + j * 0.5 * k, k * (1 - j * 0.24), k * 0.42), tall(y - k, y + 2 * k, *c), k * 0.35, gloss=0.2)
def lolly(s, x, y, h, r, c1, c2):
    s.put(x, r * 1.4, seg(0, y, 0, y + h, 0.16), "#ffffff", 0.14); s.put(x, r * 1.4, circle(0, y + h, r), lambda X, Y, d: ramp(step(-0.25, 0.25, np.sin(np.hypot(X, Y - y - h) / r * 9 - np.arctan2(Y - y - h, X) * 2)), c1, c2), r * 0.6, gloss=0.4)
SP, CH, PI_ = ("#e8a85a", "#ffd898"), ("#8a4a30", "#b87048"), ("#ff9ac4", "#ffd0e4")
WH, RO, MI, BL = ("#ffe4f0", "#ffffff"), ("#f0508a", "#ff92b8"), ("#5ad0b0", "#b0f4dc"), ("#5ab4f0", "#b8e4ff")
def cake_far():
    s = FAR(33); s.air = ("#ffe0f4", 0.16)
    for x, l in ((47, ((12, 6, SP, RO), (9, 5.4, PI_, WH), (6.2, 5, SP, BL), (3.6, 4.4, PI_, WH))), (14, ((9, 5, PI_, WH), (6.2, 4.6, SP, MI), (3.6, 4, PI_, RO))), (80, ((9.5, 5.4, SP, BL), (6.6, 4.8, PI_, WH), (3.8, 4.2, SP, RO)))):
        y = 0
        for w, h, b, i in l: tier(s, x, y, w, h, b, i); y += h
        cherry(s, x, y + 1.6, 1.6)
    s.air = None; range_(s, 5, 6, 11, 5.2, "#ff9ac8", "#ffc4e0", "#fff0f8"); s.save("far")
def cake_mid():
    s = MID(16); range_(s, 5, 5, 10, 6.0, "#7adcc4", "#b0f0dc", "#eafff6"); 
    for x, h, r, a, b in ((5, 7, 2.0, "#ff5a90", "#fff4fa"), (21, 8, 2.4, "#ffb02a", "#fff6da"), (37, 7.4, 2.1, "#5ab4f0", "#f0faff"), (53, 8, 2.3, "#ff5a90", "#fff4fa")): lolly(s, x, 3, h, r, a, b)
    for x, k in ((12.5, 1.9), (29.5, 2.1), (45, 1.9), (60, 1.8)): s.put(x, 4, lambda X, Y: np.maximum((np.abs(X) - k * (0.85 + 0.12 * (Y - 3))) , np.maximum(2.5 - Y, Y - 3 - k)), rows("#e8a04a", "#ffcf7a", 0.01), 0.3); swirl(s, x, 3.2 + k, k * 1.15); cherry(s, x, 3.2 + k * 3.1, k * 0.4)
    range_(s, 13, 6, 8, 3.6, "#ffb0d4", "#ffd4e8", "#ffffff"); s.save("mid")
def cake_near():
    s = NEAR(); range_(s, 5, 6, 6.4, 2.6, "#ff82b8", "#ffb0d2", "#ffe4f0")
    for i, x in enumerate((4, 11, 18, 25, 32, 39)): c = [("#ff5a7a", "#ffa0b0"), ("#ffb82a", "#ffe28a"), ("#5ad08a", "#b4f4c8"), ("#8a7af0", "#c8c0ff")][i % 4]; s.put(x, 1.6, lambda X, Y: np.maximum(np.hypot(X, (Y - 2.2) * 0.8) - 1.15, 2.0 - Y), tall(2, 3.8, *c), 0.7, gloss=0.4)
    s.save("near")
def truffle_far():
    s = WALL(); s.fill(lambda x, y: ramp(y / 32, "#a85c3c", "#8a4634", "#6a3230", "#4c2230"))
    for x, w, h in ((8, 10, 17), (30, 12, 21), (52, 10, 16)): hill(s, x, w, h, "#94503a", "#b06a48", "#cc8a5e")
    for i, (x, w) in enumerate(((19, 1.7), (41, 2.0), (62, 1.6))): s.put(x, w * 2, lambda X, Y: np.abs(X) - w, lambda X, Y, d: ramp(step(-0.15, 0.15, np.sin((Y + X * 0.9) * 1.7)), "#ffffff", "#f0486a"), w * 0.7, gloss=0.3)
    s.put(32, 32.2, lambda X, Y: 27.5 - 2.2 * np.abs(np.sin((X + 32) * pi * 9 / 64)) - 1.2 * np.sin((X + 32) * 2 * pi * 3 / 64) - Y, tall(22, 32, "#ffc4dc", "#ff8ab8"), 1.2, gloss=0.4)
    for x, y, r in ((10, 11, 2.2), (31, 9, 2.6), (52, 11, 2.2)): s.put(x, r * 1.4, circle(0, y, r), tall(y - r, y + r, "#7a3a2c", "#c47a50"), r * 0.9, gloss=0.3); s.put(x, r * 1.4, both(circle(0, y, r * 1.02), lambda X, Y: y + r * 0.25 + 0.2 * np.sin(X * 4) - Y), "#fff0f6", 0.3, gloss=0.3)
    s.save("far", True)
def truffle_mid():
    s = INMID(); range_(s, 6, 4, 8, 5.4, "#7a3c30", "#9c5640", "#c07a54")
    for i, x in enumerate((8, 24, 40)): lolly(s, x, 3.4, 7, 2.2, ["#ff5a90", "#5ad0b0", "#ffb02a"][i], "#fff6fa")
    for i, x in enumerate((15, 32, 47)):
        for j in range(3): c = [("#ff8ab8", "#ffc4da"), ("#ffd86a", "#fff0b0"), ("#8ae0c4", "#d4faea")][(i + j) % 3]; s.put(x, 3, rbox(0, 4.4 + j * 1.5, 1.9, 0.44, 0.4), tall(4 + j * 1.5, 5 + j * 1.5, *c), 0.35); s.put(x, 3, rbox(0, 5.1 + j * 1.5, 1.7, 0.2, 0.15), "#fff6ea", 0.15)
    s.save("mid")
def truffle_near():
    s = INNEAR(); range_(s, 5, 5, 5.6, 3.6, "#5e2c2a", "#804034", "#a86048")
    for x in (6, 17, 28): cherry(s, x, 4.0, 1.2)
    s.save("near")
# ── World 8: Dragon's Back, after picture 10 ──
def dragon_far():
    s = FAR(34); s.air = ("#ff8a7a", 0.1)
    for x, w, h in ((8, 13, 15), (30, 12, 12), (60, 13, 13), (86, 14, 16)): peak(s, x, w, h, ("#4a2c5c", "#3c2654"), ("#7a4678", "#5e3870"))
    # the sleeping dragon: his back, his plates and his head along the skyline
    B = [(-20, 2), (-15, 8), (-8, 12.5), (0, 13.6), (8, 11.6), (14, 8), (19, 6.4)]; bod = ("#6a4aa8", "#8a6cd0", "#b498ee")
    T = [(-20, 3), (-25, 7), (-28.5, 12), (-28.4, 17), (-25.5, 19)]; s.put(46, 32, curve(T, 2.4, 0.5), tall(0, 20, *bod), 1.4)
    for i in range(13):
        u = i / 12; k = u * (len(B) - 1); j = min(int(k), len(B) - 2); f = k - j; x, y = B[j][0] * (1 - f) + B[j + 1][0] * f, B[j][1] * (1 - f) + B[j + 1][1] * f; r = (4.6 * math_s(pi * min(1, u * 0.9 + 0.12)) + 1); h = 1.6 + 2.2 * math_s(pi * u); s.put(46 + x, 3.4, lambda X, Y: np.maximum((np.abs(X + (Y - y - r) * 0.25) - 1.15 * np.clip(1 - (Y - y - r + 0.8) / (h + 0.8), -0.1, 1)) * 0.85, y + r - 1.2 - Y), tall(y + r - 1, y + r + h, "#ff6a1e", "#ffd04a"), 0.5)
    F = [seg(*B[i], *B[i + 1], 2 + 3.4 * math_s(pi * (i + 0.3) / 6.4), 2 + 3.4 * math_s(pi * (i + 1.3) / 6.4)) for i in range(6)]; s.put(46, 32, smin(1.0, *F), lambda X, Y, d: ramp(np.clip(Y / 17, 0, 1), *bod), 3.4)
    s.put(46, 33, smin(1.6, circle(22, 6.4, 3.4), ell(27, 4.8, 4.2, 2.3)), tall(2, 10, *bod), 2.0)
    for a in (20.4, 23): s.put(46, 32, curve([(a, 9), (a - 1.6, 11.4), (a - 4, 12.8)], 0.8, 0.12), tall(9, 13, "#ffe6b0", "#fffaf0"), 0.4)
    s.put(46, 32, curve([(22.6, 7.3), (23.8, 6.7), (25, 7.2)], 0.17), "#2a1444"); s.put(46, 32, circle(30, 5.4, 0.3), "#2a1444"); s.glow(46 + 32, 7, 3.6, "#ffb05a", 0.35); s.air = None
    range_(s, 3, 6, 11, 5.2, "#ff6a3a", "#7c3a6a", "#5c3068"); s.save("far")
def dragon_mid():
    s = MID(18)
    for x, w, h in ((4, 2.6, 10), (20, 3.2, 13), (39, 2.8, 11), (56, 3.0, 12)): rock(s, x, w, h, ("#3a2050", "#5a3472", "#865098"))
    for x in (12, 30, 48): turret(s, x, 2, 1.7, 7, ("#6a2c48", "#a04c62"), ("#3a2a6a", "#5a48a0"), "#ffc04a"); s.glow(x, 6, 4, "#ff8a3a", 0.2)
    range_(s, 6, 6, 8, 4.4, "#34184c", "#522a68", "#7a4484"); s.save("mid")
def dragon_near():
    s = NEAR(); range_(s, 9, 5, 7, 2.6, "#2a1240", "#442058", "#643470")
    for x in (5, 14, 24, 35): 
        for a, h in ((-1.0, 1.6), (0, 2.6), (1.0, 1.8)): s.put(x + a, 1.4, lambda X, Y: np.maximum((np.abs(X - (Y - 1.6) * 0.1 * a) - 0.62 * np.clip(1 - (Y - 1.6) / h, -0.1, 1)) * 0.9, 1.2 - Y), tall(1.6, 1.6 + h, "#d8421a", "#ffb03a"), 0.4)
    s.save("near")
def banner(s, x, y, w, h, c, mark):
    s.put(x, w * 1.5, lambda X, Y: np.maximum(np.abs(X) - w, np.maximum(Y - y, y - h + 0.5 * w * (1 - np.abs(X) / w) * 1.0 - Y)), lambda X, Y, d: ramp((Y - y + h) / h, *c), 0.25); s.put(x, w * 1.5, rbox(0, y, w * 1.25, 0.2, 0.15), "#ffd24a", 0.18); s.put(x, w * 1.5, circle(0, y - h * 0.42, w * 0.52), mark, 0.2); s.put(x, w * 1.5, seg(-w * 0.2, y - h * 0.42, w * 0.55, y - h * 0.46, w * 0.16, 0.04), c[0], 0.1)
def keep_far():
    s = WALL(); s.fill("#3a2458")
    for j in range(12):
        for i in range(17): s.put(i * 4 + (j % 2) * 2, 2.2, rbox(0, j * 2.8 + 1.2, 1.88, 1.28, 0.3), lambda X, Y, d, q=(i * 7 + j * 5) % 5, j=j: np.broadcast_to(rgb(hexmix(["#6a4a90", "#644688", "#705098", "#5e4282", "#6c4c94"][q], "#2c1c4c", j / 14)), X.shape + (3,)), 0.3, gloss=0.02)
    for x in (10, 32, 54): arch(s, x, 9, 3.3, 6.4, "#9a74c4", ("#ff5a3a", "#ff9a4a", "#ffd86a")); s.glow(x, 13, 8, "#ff9a4a", 0.35)
    for i, x in enumerate((21, 43, 64)): banner(s, x, 21, 2.0, 9.5, ("#a81434", "#e83a50"), "#ffd24a")
    s.save("far", True)
def keep_mid():
    s = INMID()
    for x in (5, 29): pillar(s, x, 1.6, -1, 28, "#7a5aa8", "#a888d4", "#6a4a98", bow=0.0, ring=("#ffd04a", (2.4, 17.5)))
    for x in (17, 41): s.put(x, 4, seg(0, 28, 0, 14, 0.09), "#ffd04a"); s.put(x, 4, lambda X, Y: np.abs(np.hypot(X, (Y - 13.6) * 2.6) - 2.6) - 0.24, "#ffd04a", 0.2); [(s.put(x + a, 1, rbox(0, 14.5, 0.24, 0.62, 0.1), "#fff4dc", 0.15), s.put(x + a, 1, smin(0.1, circle(0, 15.45, 0.3), seg(0, 15.4, 0, 16.2, 0.22, 0.02)), "#ffc83a", 0.1), s.glow(x + a, 15.5, 2.4, "#ffc86a", 0.35)) for a in (-2.4, 0, 2.4)]
    s.save("mid")
def keep_near():
    s = INNEAR()
    for i in range(9): x = i * 34 / 9; s.put(x, 2.2, rbox(0, 1.2, 1.75, 1.5, 0.25), "#4c3270", 0.4)
    for x in (7, 19, 30): s.put(x, 2.4, smin(0.3, seg(0, 2, 0, 3.3, 0.3), ell(0, 4.1, 1.3, 0.5)), "#ffc83a", 0.4); s.put(x, 2.4, smin(0.5, circle(0, 4.9, 0.7), seg(0.1, 5.0, 0.2, 6.6, 0.6, 0.05), seg(-0.4, 4.8, -0.6, 5.9, 0.35, 0.04)), tall(4.3, 6.6, "#ffe05a", "#ff6a1e"), 0.4); s.glow(x, 5.4, 3.4, "#ff9a3a", 0.45)
    s.save("near")

BR = (0.30, 0.12, 0.04)
def place(edge, c, soil, lawn, dark, f, **k): return dict(edge=edge, c=c, soil=soil, lawn=lawn, dark=dark, far=globals()[f + "_far"], mid=globals()[f + "_mid"], near=globals()[f + "_near"], **k)
PLACES = dict(
    roots=place("turf", ("#1f9a86", "#35c48a", "#8cf0a0"), ("stones", "#5a3a5c", "#8a5c78", "#a06c80", "#7c5276"), ("#24a084", "#3cc490", "#5cd8a0"), (0.18, 0.08, 0.22), "roots", blades=("#178a78", "#4ad494")),
    shed=place("blocks", ("#f0a848", "#e89a3c", "#f8b85a"), ("bricks", "#8a3c24", "#d06a3c", "#dc7a48", "#c45e36"), ("#d88c38", "#e8a048", "#f0b05a"), (0.26, 0.09, 0.05), "shed", len=(1.9, 2.2), deep=0.42, round=0.09, rivet="#8a4a24"),
    hearth=place("blocks", ("#f4e4ee", "#e8d2e4", "#fbf0f4"), ("stones", "#3a2460", "#6a4a94", "#7a58a4", "#5e4088"), ("#e4cce0", "#f0dcea", "#f8eaf2"), (0.12, 0.05, 0.22), "hearth", len=(0.8, 1.35), deep=0.5, round=0.2, rough=0.14),
    flue=place("blocks", ("#c8c0ff", "#b4acf4", "#dcd6ff"), ("stones", "#2a1c74", "#4e3cb0", "#5c4abf", "#4634a2"), ("#a49cec", "#bcb4fa", "#d0caff"), (0.07, 0.04, 0.26), "flue", len=(0.8, 1.35), deep=0.5, round=0.2, rough=0.14),
    sands=place("turf", ("#f4c264", "#ffdf90", "#fff4c4"), ("waves", "#e0944a", "#efac60"), ("#ffd884", "#ffe6a4", "#fff0bc"), (0.42, 0.2, 0.06), "sands", w=(1.0, 1.7), deep=(0.5, 0.07)),
    reef=place("turf", ("#f4c264", "#ffe09c", "#fff6d0"), ("stones", "#1c4a94", "#3a7ac4", "#4a90d0", "#306cb4"), ("#ffd884", "#ffe6a4", "#fff0bc"), (0.04, 0.12, 0.34), "reef", w=(0.9, 1.5), deep=(0.5, 0.07)),
    snow=place("turf", ("#b0d8f8", "#ecf7ff", "#ffffff"), ("stones", "#3f62ac", "#7296d8", "#82a8e4", "#6486cc"), ("#dceefd", "#f0f8ff", "#ffffff"), (0.1, 0.2, 0.44), "snow", w=(0.8, 1.35), deep=(0.72, 0.13), wild=2.1),
    ice=place("turf", ("#8cd4f8", "#dcf6ff", "#ffffff"), ("ice", "#3a8edc", "#5ab4ee", "#86d8fa", "#f4ffff"), ("#b0e6fc", "#d4f4ff", "#ecfcff"), (0.05, 0.2, 0.46), "ice", w=(0.5, 0.85), deep=(0.72, 0.26), wild=2.4),
    fair=place("turf", ("#1f8a94", "#30b89c", "#7af0b4"), ("waves", "#5a3fa8", "#6c50bc"), ("#26a094", "#38bca0", "#54d0ac"), (0.09, 0.04, 0.26), "fair", blades=("#1a7a8c", "#44cca4")),
    tent=place("blocks", ("#f0486a", "#fff0dc"), ("bricks", "#4c1c7c", "#7c38b4", "#8a44c0", "#702ea8"), ("#d83a5c", "#f0506e", "#f86a82"), (0.13, 0.03, 0.2), "tent", len=(1, 1), deep=0.5, round=0.16),
    brass=place("blocks", ("#f0b848", "#e8a838", "#f8c85c"), ("plates", "#6a3230", "#b4623e", "#c06e46", "#a85838"), ("#d89a34", "#e8ac44", "#f0bc58"), (0.26, 0.08, 0.06), "brass", len=(2, 2), deep=0.46, round=0.1, rivet="#8a5420", gloss=0.35),
    pipes=place("blocks", ("#d8864a", "#cc7840", "#e49658"), ("plates", "#3c1e30", "#7c4248", "#884c4e", "#703a42"), ("#b86c3c", "#cc7e4a", "#d88e58"), (0.14, 0.05, 0.09), "pipes", len=(2, 2), deep=0.46, round=0.1, rivet="#ffd88a", gloss=0.35),
    cake=place("turf", ("#ff7ab0", "#ffaed0", "#ffe2ee"), ("cake", "#f0b46a", "#ffd494", "#fff8ee", "#f0507a"), ("#ffa4c8", "#ffbcd8", "#ffd2e4"), (0.5, 0.2, 0.1), "cake", w=(0.55, 0.95), deep=(0.74, 0.22), wild=1.7, dots=("#ffffff", "#5ac8f0", "#ffd84a", "#a07af0")),
    truffle=place("turf", ("#ffe0ea", "#fff2f6", "#ffffff"), ("cake", "#74382c", "#94503a", "#ffd8e6", "#54242a"), ("#ffe4ee", "#fff0f5", "#ffffff"), (0.22, 0.07, 0.07), "truffle", w=(0.55, 0.95), deep=(0.74, 0.22), wild=1.7, dots=("#ff6a9a", "#5ad0b0", "#ffc83a")),
    dragon=place("blocks", ("#ffb04a", "#ff9a3a", "#ffc468"), ("scales", "#3a1c52", "#4c2a6c", "#6a4094", "#8658b4"), ("#ee8c34", "#fca044", "#ffb45a"), (0.13, 0.03, 0.17), "dragon", len=(0.9, 1.3), deep=0.5, round=0.22, rough=0.12),
    keep=place("blocks", ("#ffd04a", "#f8c03a", "#ffdc6a"), ("bricks", "#2a1648", "#583a80", "#64448c", "#4e3274"), ("#c42440", "#d83450", "#e44a60"), (0.1, 0.03, 0.17), "keep", len=(1.6, 1.6), deep=0.34, round=0.1),
)
