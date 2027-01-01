# World 7, sweet things: real pastry, not plastic. Baked browns, cream, and one strong colour at a time.
BAKED = ("#a06a38", "#e8bc78"); CHOC = ("#3a2018", "#8a5438"); CREAMY = ("#e0c8b0", "#fff8ec"); PINK = ("#c87888", "#f8d0d0"); MINT = ("#7ab09a", "#dcf4e4")
def sprinkle(x0, x1, z, n, seed, y=-1.2):
    r = RS(seed)
    for i in range(n): x = r.uniform(x0, x1); a = r.rand() * PI; tube([(x, y, z), (x + np.cos(a) * 0.4, y, z + abs(np.sin(a)) * 0.3)], [0.09], ("#c84858", "#e0a83c", "#5a9ab0", "#f0e8d8")[i % 4], None, 8, "gloss")
def cane(x, y, z, h, r=0.4, c="#b83c44", bend=1): T = np.linspace(0, PI, 12); P = [(x, y, z), (x, y, z + h * 0.5), (x, y, z + h)] + [(x + bend * (1 - np.cos(t)) * h * 0.14, y, z + h + np.sin(t) * h * 0.14) for t in T[1:]]; q = tube(P, [r], "#f4ece0", None, 20, "gloss"); L = 0; [tube([q[i], q[min(i + 1, len(q) - 1)]], [r * 1.03], c, None, 20, "gloss", 0, 0, 2) for i in range(0, len(q) - 1, 3)]
@place("sugar", sun=(-0.6, -0.8, 0.9), power=3.0, warm="#fff0dc", sky="#d0d8f0", air=("#e0d4e0", 0.40, 0.18, 0.02), low=("#fff0f0", 3, 0.5))
def sugar(l):
    """Sprinkle Hills: iced hills and buns under a pale morning."""
    if l == "far": hills(6, 5, 13, 11, ("#d09a94", "#f8dcd0"), 8, -2, "snow", 0.02); [cakes(x, 5, -1, r.uniform(4, 5.5), ((1, 3.4), (0.72, 3), (0.45, 2.4)), BAKED, (PINK, CREAMY, MINT)[i % 3], i) for i, (x, r) in enumerate(many(4, 3, 0.25))]
    elif l == "mid": hills(7, 8, 6.4, 4, ("#c88a88", "#f4cfc4"), 1, -1.4, "snow", 0.02); [lolly(x, 0, -0.5, r.uniform(5, 8), r.uniform(1.3, 2), ("#c04c58", "#4a94a0", "#d09a3c")[i % 3], "#f8ecdc") for i, (x, r) in enumerate(many(6, 4, 0.4))]; [swirl(x, -0.6, -0.5, r.uniform(1.6, 2.6), CREAMY) for i, (x, r) in enumerate(many(4, 15, 0.4))]
    else: hills(8, 5, 4.4, 1.5, ("#d8a49a", "#fbe4d8"), 0, -0.6, "snow", 0.02); sprinkle(0, 42, 0.95, 60, 3); [bulb(x, -0.6, 0.9, r.uniform(0.6, 1), ("#c04c58", "#5aa07a", "#d09a3c")[i % 3], "gloss") for i, (x, r) in enumerate(many(7, 9, 0.45))]
@place("wafers", sun=(-0.8, -0.6, 0.35), power=3.4, warm="#ffc890", sky="#b8a8d0", fill=0.75, air=("#ecc0a0", 0.38, 0.16, 0.0), low=("#ffe4c0", 4, 0.6))
def wafers(l):
    """Wafer Climb: towers of biscuit at sunset."""
    def pile(x, y, z, w, n, s):
        for i in range(n): boxy(x + np.sin(i * 1.7 + s) * 0.3, y, z + i * 1.5, w, w * 0.7, 0.95, BAKED, s + i, "bark", 0.03); boxy(x + np.sin(i * 1.7 + s) * 0.3, y, z + i * 1.5 + 0.95, w * 0.94, w * 0.66, 0.55, (CREAMY, PINK, CHOC)[(i + s) % 3], s + i, "snow", 0.05); [boxy(x + np.sin(i * 1.7 + s) * 0.3 + a * w * 0.2, y - w * 0.36, z + i * 1.5 + 0.1, 0.12, 0.1, 0.75, ("#7a4a24", "#a06a38"), 1, "bark", 0.0) for a in (-2, -1, 0, 1, 2)]
    if l == "far": [pile(x, 7 + i % 2 * 3, -1, r.uniform(5, 7.5), r.randint(8, 17), i) for i, (x, r) in enumerate(many(7, 5, 0.3))]; [cloud(x, 2, -1, 11, ("#d8a8a8", "#fff0dc"), i) for i, (x, r) in enumerate(many(5, 9, 0.4))]
    elif l == "mid":
        for i, (x, r) in enumerate(many(6, 7, 0.35)): h = r.uniform(7, 13); lathe([(1, 0), (1, h)], BAKED[1], "bark", 60, None, (x, 1, -1), r.uniform(1.0, 1.5), sub=60, col=lambda P: mix(*BAKED, np.clip(0.55 + 0.5 * np.sin(np.arctan2(P[..., 1], P[..., 0]) + P[..., 2] * 3), 0, 1))) if i % 2 else pile(x, 1, -1, 3.6, r.randint(3, 7), i)
        [cloud(x, 0, -1, 7, ("#e0b0ac", "#fff4e4"), i) for i, (x, r) in enumerate(many(5, 3, 0.4))]
    else: [cloud(x, 0, -0.7, r.uniform(3.6, 5.6), ("#e4b8b4", "#fff8ec"), i * 7) for i, (x, r) in enumerate(many(7, 4, 0.4))]
@place("trufflecave", room=True, sun=(-0.4, -0.8, 0.9), power=2.2, warm="#ffe4c8", sky="#8a6a70", fill=0.6, air=("#3a2024", 0.24, 0.08, 0.0), low=("#6a3c30", 3, 0.4))
def trufflecave(l):
    """Truffle Tunnel: a dark chocolate cave with cream dripping from the roof."""
    if l == "far":
        face(0, 32, CHOC, 6, 3, 8, "cave", 1.8, hole=lambda x, z: np.minimum(np.hypot((x - 14) / 7, (z - 13) / 8) - 1 + 0.1 * np.sin(np.arctan2(z - 13, x - 14) * 6), np.hypot((x - 45) / 9, (z - 15) / 9) - 1 + 0.1 * np.sin(np.arctan2(z - 15, x - 45) * 7)) * 5); back(0, 32, "#5a2c38", "#b06a68", "#f0b898", y=22); [caps(x, 12, 2, h, ("#7a3038", "#c86a60"), CREAMY, i, "#f8e8d8") for i, (x, h) in enumerate(((11, 9), (17, 6), (40, 7), (45, 12), (51, 8)))]; glow(14, 13, 9, "#ffc8a0", 0.3); glow(45, 15, 11, "#ffc8a0", 0.3)
        hangs(20, 3, 3, 8, 32.5, CREAMY, 1.4, stuff="gloss", w=0.3)
    elif l == "mid": hangs(11, 6, 3, 8, 26, CREAMY, 0, stuff="gloss", w=0.3); [cane(x, 0, -1, r.uniform(6, 10), 0.42, bend=1 if i % 2 else -1) for i, (x, r) in enumerate(many(4, 5, 0.4))]; [blob((x, 1, 0.6), (r.uniform(2, 3.2), 2, r.uniform(1.6, 2.6)), *CHOC, i, 0.05, 0.12, 2.4, "rock", 90) for i, (x, r) in enumerate(many(5, 12, 0.4))]
    else: [blob((x, 0.3, 0.3), (r.uniform(1, 1.7), 1.2, r.uniform(0.9, 1.4)), *CHOC, i, 0.04, 0.1, 2.6, "rock", 80) for i, (x, r) in enumerate(many(8, 6, 0.4))]; sprinkle(0, 34, 1.5, 30, 4); [swirl(x, -1, -0.2, 1.2, CREAMY) for i, (x, r) in enumerate(many(4, 9, 0.4))]
@place("chocriver", sun=(-0.5, -0.8, 1.0), power=2.8, warm="#fff4dc", sky="#b8dccc", air=("#b4d0bc", 0.42, 0.18, 0.02), low=("#e8f4e4", 3, 0.5))
def chocriver(l):
    """Chocolate River: brown falls in a mint-green wood."""
    if l == "far":
        for i, (x, r) in enumerate(many(5, 6, 0.25)): h = r.uniform(12, 19); cliff(x, 11, -1, r.uniform(7, 9), h, ("#7a4c34", "#c89468", "#5a3424"), i, 7, ("#6aa48c", "#c8ecd4"), 0.05); fall(x + 1, 4.6, 0, h - 1.6, r.uniform(1.4, 2.4), ("#4a2818", "#9a6244"), i)
        [crown(x, 3.4, r.uniform(1, 3), 4.5, 3, "#4a8a74", "#b8e4c8", i, 8) for i, (x, r) in enumerate(many(8, 2, 0.4))]
    elif l == "mid": sea(0, ("#4a2a1c", "#8a5a40"), "#c89a78", y0=-3, y1=8); [tree(x, 1, -0.6, r.uniform(8, 12), r.uniform(3, 4), ("#d8c8b8", "#fff4e8"), ("#4a8a74", "#b8e4c8"), i) for i, (x, r) in enumerate(many(5, 8, 0.4))]; [caps(x, -1, -0.4, r.uniform(2.4, 4.4), ("#a83c48", "#e08478"), CREAMY, i, "#fff4e8") for i, (x, r) in enumerate(many(5, 14, 0.45))]
    else: sea(0, ("#4a2a1c", "#8a5a40"), "#c89a78", y0=-3, y1=3); [bush(x, 0.8, -0.3, r.uniform(1.4, 2.2), ("#4a8a74", "#b8e4c8"), i) for i, (x, r) in enumerate(many(7, 5, 0.45))]; [blob((x, 0, 0.2), (r.uniform(0.8, 1.5), 1, 0.8), *BAKED, i, 0.1, 0.06, 1.4, "satin", 60) for i, (x, r) in enumerate(many(6, 11, 0.45))]
@place("bakery", room=True, sun=(-0.6, -0.8, 0.9), power=2.6, warm="#ffecd0", sky="#c0b8b0", fill=0.7, air=("#c0a890", 0.2, 0.08, 0.0), low=("#a07a60", 3, 0.3))
def bakery(l):
    """The Rolling Pin: a giant's kitchen, tiles, shelves and copper pans."""
    if l == "far":
        face(0, 32, ("#8aa89c", "#dcE8dc".lower(), "#b8ccc0"), 3, 3, 8, "tile_", 0.4)
        for i, x in enumerate((11, 43)): boxy(x, 2.4, 9, 9.6, 0.6, 11, ("#7a5238", "#b88a60"), i, "bark"); u, v = np.meshgrid(np.linspace(-1, 1, 5), np.linspace(0, 1, 5)); put("glow", np.stack([x + u * 4, 2.0 + 0 * u, 9.8 + v * 9.4], -1), mix("#f4ecd0", "#b8d8e4", v)); boxy(x, 1.9, 9.8, 0.3, 0.3, 9.4, ("#7a5238", "#b88a60"), 1, "bark"); boxy(x, 1.9, 14.4, 8, 0.3, 0.3, ("#7a5238", "#b88a60"), 1, "bark"); drape(x - 5, x - 2.6, 1.2, 9, 20.6, ("#a84a48", "#e89c88"), 3); drape(x + 2.6, x + 5, 1.2, 9, 20.6, ("#a84a48", "#e89c88"), 3); glow(x, 15, 7, "#fff4d8", 0.35)
        [shelf(x, 1.4, z, 10.5, i, ("#7a5238", "#b88a60")) for i, (x, z) in enumerate(((27, 9), (27, 14.5), (27, 20), (59, 9), (59, 14.5), (59, 20)))]; boxy(32, 2, 26, 66, 1.4, 1.4, ("#7a5238", "#b88a60"), 2, "bark"); boxy(32, 2, 3, 66, 1.6, 1, ("#7a5238", "#b88a60"), 2, "bark")
    elif l == "mid":
        tube([(-1, 0, 21), (49, 0, 21)], [0.2], *BRASS, 10, "metal")
        for i in range(8): x = 3 + i * 6; tube([(x, 0, 21), (x, 0, 18)], [0.08], *BRASS, 8, "metal"); (lathe([(0, 0.35), (0.8, 0.3), (1, 0), (1.05, -0.05)], "#c87a50", "metal", 40, rot(PI / 2), (x, 0, 16.4), 1.6) if i % 3 == 0 else tube([(x, 0, 18), (x, 0, 14.6), (x, 0, 13.4), (x, 0, 13)], [0.16, 0.16, 0.6, 0.3], *BAKED, 16, "bark") if i % 3 == 1 else lathe([(0.3, 0), (0.9, -0.7), (1, -1.6), (0.9, -1.7)], "#d8d0c4", "gloss", 36, None, (x, 0, 18), 1.4))
        [boxy(x, 1, -1, 1.2, 1.2, 28, ("#7a5238", "#b88a60"), i, "bark") for i, x in enumerate((0, 24, 48))]
    else:
        for i, (x, r) in enumerate(many(7, 6, 0.3)): (lathe([(0.8, 0), (1, 0.2), (1.1, 1.2), (0.7, 1.7), (0.75, 1.9), (0.6, 2.1), (0, 2.2)], CREAMY[1], "gloss", 40, None, (x, 0, -0.1), 1.1, col=lambda P: np.where((np.abs(P[..., 2] - 0.9) < 0.12)[..., None], rgb("#4a7a98"), rgb("#ece4d4"))) if i % 2 else (blob((x, 0, 0.6), (1.7, 1, 0.85), *BAKED, i, 0.03, 0.03, 1.4, "satin", 70), [tube([(x + a - 0.2, -0.8, 1.2), (x + a + 0.2, -0.7, 1.42)], [0.1], "#f4d8a0", None, 8, "satin") for a in (-0.8, 0, 0.8)]))
@place("gelato", sun=(-0.5, -0.8, 1.0), power=3.0, warm="#fffaf0", sky="#b8d8f0", air=("#c0dce8", 0.42, 0.18, 0.02), low=("#f0fafa", 3, 0.5))
def gelato(l):
    """Cream Canyon: ice-cream peaks, wafer rocks and cold clear air."""
    def scoop(x, y, z, r, c, i): blob((x, y, z + r * 0.6), (r, r, r * 0.95), *c, i, 0.04, 0.1, 1.7, "snow", 130); [blob((x + np.cos(a) * r * 0.86, y + np.sin(a) * r * 0.86, z + r * 0.12), r * 0.3, *c, i + int(a * 5), 0.1, 0.1, 1.6, "snow", 40) for a in np.linspace(PI, 2 * PI, 9)]
    if l == "far":
        for i, (x, r) in enumerate(many(6, 5, 0.3)): R = r.uniform(5, 7); z = -2; [scoop(x + (k % 2 - 0.5) * 1.2, 9 - k, z + k * R * 1.1, R * (1 - k * 0.2), (MINT, CREAMY, PINK, ("#a07a5a", "#e8ccA8".lower()))[(i + k) % 4], i * 5 + k) for k in range(r.randint(2, 4))]
    elif l == "mid": [(lathe([(0.1, 0), (1, 4.4)], BAKED[1], "bark", 60, rot(0, r.uniform(-0.2, 0.2)), (x, 1, -0.6), 1.4, sub=40, col=lambda P: mix(*BAKED, np.clip(0.3 + 0.7 * smooth(0.0, 0.5, np.abs(np.sin(np.arctan2(P[..., 1], P[..., 0]) * 5 + P[..., 2] * 2.4) * np.sin(np.arctan2(P[..., 1], P[..., 0]) * 5 - P[..., 2] * 2.4))), 0, 1))), scoop(x, 1, 5, 1.7, (PINK, MINT, CREAMY)[i % 3], i)) for i, (x, r) in enumerate(many(5, 7, 0.35))]; hills(8, 6, 5.4, 2.6, ("#a8ccc0", "#ecfaf0"), 0, -1, "snow", 0.03)
    else: hills(8, 5, 4.4, 1.5, ("#b0d4c8", "#f4fcf4"), 0, -0.6, "snow", 0.03); [bulb(x, -0.6, 1.0, r.uniform(0.5, 0.8), "#b83c4c", "gloss") for i, (x, r) in enumerate(many(5, 9, 0.45))]; [tube([(x, 0, -0.2), (x + 0.8, 0, r.uniform(2, 3.4))], [0.3], *BAKED, 14, "bark") for i, (x, r) in enumerate(many(5, 13, 0.45))]
@place("candles_", sun=(-0.4, -0.8, 0.8), power=1.6, warm="#d0c0f0", sky="#5a5080", fill=0.7, air=("#443a68", 0.34, 0.14, 0.0), low=("#a86a90", 4, 0.45))
def candles_(l):
    """Candle Peaks: birthday cakes at night, every candle lit."""
    if l == "far":
        for i, (x, r) in enumerate(many(4, 5, 0.2)): w = r.uniform(7, 9); t = cakes(x, 8, -1, w, ((1, 5), (0.72, 4.4), (0.46, 3.6)), (CHOC, ("#7a5078", "#c89ab8"))[i % 2], (("#a890c0", "#f0e0f4"), PINK)[i % 2], i); [(candle(x + a, 7, t, 3, 0.4, ("#a84458", "#f4e8e0"), seed=i + int(a)), glow(x + a, t + 4, 3, "#ffc878", 0.6)) for a in (-2, 0, 2)]
        [candle(x, 3, -1, r.uniform(5, 10), 0.8, (("#5a78a0", "#e8e4f0"), ("#a84458", "#f4e8e0"))[i % 2], seed=i) for i, (x, r) in enumerate(many(9, 11, 0.4))]
    elif l == "mid":
        for i, (x, r) in enumerate(many(7, 7, 0.4)): h = r.uniform(4, 10); candle(x, 0, -0.6, h, r.uniform(0.6, 0.95), (("#a84458", "#f4e8e0"), ("#5a78a0", "#e8e4f0"), ("#c89040", "#f8ecd0"))[i % 3], seed=i); glow(x, h + 0.6, 3.4, "#ffc070", 0.65)
        hills(8, 6, 5.4, 2, ("#6a5078", "#c0a0c0"), 0, -1, "snow", 0.03)
    else: hills(8, 5, 4.4, 1.4, ("#5a4468", "#ac90b0"), 0, -0.6, "snow", 0.03); [(candle(x, -0.4, 0, r.uniform(1.2, 2.4), 0.3, ("#a84458", "#f4e8e0"), seed=i), glow(x, 2.2, 1.8, "#ffc070", 0.4)) for i, (x, r) in enumerate(many(6, 9, 0.4))]; sprinkle(0, 42, 0.9, 30, 3)
@place("icing", room=True, sun=(-0.6, -0.8, 0.8), power=2.4, warm="#ffe8d8", sky="#c0a0b0", fill=0.65, air=("#8a5a68", 0.2, 0.08, 0.0), low=("#6a3a48", 3, 0.35))
def icing(l):
    """Icing Castle: gingerbread walls, sugar-glass windows, piped cream."""
    G = ("#8a5230", "#c88a54", "#a06a40")
    if l == "far":
        face(0, 32, G, 3, 3, 8, "slab", 0.7)
        for i, x in enumerate((10.67, 32, 53.33)): archway(x, 2.4, 7, 6, 10, 0.9, CREAMY, i, "snow"); window(x, 2.4, 7, 3, 10.6, ("#f0a0a8", "#f8d890", "#a8dcd0")[i], "#e8d8c4"); [tube([(x + a, 2.1, 7), (x + a, 2.1, 20)], [0.16], CREAMY[1], None, 8, "snow") for a in (-1, 1)]; glow(x, 14, 6, ("#ffb8b8", "#ffe4a8", "#c0f4e8")[i], 0.3); [bulb(x + 10.67 * 0.5, 2, z, 0.8, ("#c04c58", "#5aa07a", "#d09a3c")[(i + k) % 3], "gloss") for k, z in enumerate((9, 13, 17, 21))]
        for z in (26, 4): boxy(32, 2.2, z, 66, 1.4, 1.2, CREAMY, 2, "snow"); [swirl(x + 1, 1.2, z + 1, 0.8, CREAMY) for x in range(0, 64, 2)]
        hangs(24, 3, 1, 3, 26.2, CREAMY, 1.0, stuff="snow", w=0.34)
    elif l == "mid": [lathe([(1, 0), (1, 26)], "#f4ece0", "gloss", 50, None, (x, 1, -1), 1.05, sub=90, col=lambda P: np.where((np.sin(np.arctan2(P[..., 1], P[..., 0]) + P[..., 2] * 1.5) > 0.2)[..., None], rgb("#b84450"), rgb("#f4ece0"))) for x in (4, 20, 36)]; [(chain(x, 0, 18, 26, 0.14, BRASS), cakes(x, 0, 15.6, 1.8, ((1, 1.2), (0.6, 1)), BAKED, PINK, i), glow(x, 17.6, 4, "#ffd8a0", 0.4)) for i, x in enumerate((12, 28, 44))]
    else: [swirl(x, 0, -0.2, r.uniform(1, 1.5), (CREAMY, PINK)[i % 2]) for i, (x, r) in enumerate(many(10, 6, 0.25))]; [bulb(x, 0, 2.2, 0.4, "#b83c4c", "gloss") for i, (x, r) in enumerate(many(10, 6, 0.25)) if i % 3 == 0]
