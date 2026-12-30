# World 4, the cold: from a snowy wood in the morning to a palace of blue ice.
SNOWY = ("#9ab4d0", "#f4f8fc"); FIR = ("#26484c", "#5a8a84"); ICE = ("#2f6a94", "#a4dcf0"); COLD = ("#4a5668", "#98a8b8"); LOG = ("#4a342a", "#8a6248")
@place("firwood", sun=(-0.6, -0.8, 0.9), power=2.8, warm="#fff4e0", sky="#b4ccec", air=("#bcd0e8", 0.46, 0.22, 0.04), low=("#e8f0f8", 3, 0.5))
def firwood(l):
    """First Snow: a wood of heavy firs."""
    if l == "far": hills(6, 3, 15, 10, SNOWY, 12, -2, "snow", 0.03); [pine(x, 4 + r.rand() * 5, r.uniform(-1, 3), r.uniform(12, 21), r.uniform(4, 5.6), FIR, "#eef4fa", i, 7) for i, (x, r) in enumerate(many(15, 6, 0.45))]; hills(8, 5, 9, 3.4, SNOWY, 2, -1.5, "snow", 0.03)
    elif l == "mid": [pine(x, 1, -0.4, r.uniform(8, 13), r.uniform(2.8, 3.8), FIR, "#f4f8fc", i + 30, 6) for i, (x, r) in enumerate(many(9, 8, 0.45))]; hills(8, 7, 6, 2, SNOWY, -1, -0.9, "snow", 0.03)
    else: hills(8, 5, 4.4, 1.6, SNOWY, 0, -0.6, "snow", 0.03); [pine(x, 0.8, 0, r.uniform(3, 5.4), 1.5, FIR, "#f4f8fc", i, 5) for i, (x, r) in enumerate(many(5, 6, 0.45))]
@place("frozen", sun=(-0.7, -0.7, 0.6), power=3.0, warm="#ffe8cc", sky="#a8c4e8", air=("#c0d4ea", 0.44, 0.2, 0.03), low=("#e4eef8", 2.4, 0.5))
def frozen(l):
    """The Frozen Lake: mountains, a village and a lake like glass."""
    if l == "far":
        [mountain(x, 16, -1, r.uniform(14, 20), r.uniform(15, 25), ("#4a5a74", "#94a8c0"), i, "#f4f8fc", 0.45) for i, (x, r) in enumerate(many(5, 5, 0.3))]
        X, Y = np.meshgrid(np.linspace(0, 94, 260), np.linspace(-2, 9, 40)); f = tile(X, Y * 2, 94, 22, 4, 3); put("gloss", np.stack([X, Y, Y * 0.12], -1), mix("#7aa8c8", "#d0e8f4", np.clip(0.5 + f, 0, 1)))
        [house(x, 9, 1, r.uniform(2.6, 3.6), 2, ("#6a4a3c", "#a47a5c"), LOG, i, "#ffd070", "#f4f8fc") for i, (x, r) in enumerate(many(9, 3, 0.3)) if i % 4 < 3]; tower(50, 10, 1, 1.0, 5, ("#8a8a90", "#c4c4c8"), ("#4a6a74", "#8aacb0"), 2)
    elif l == "mid":
        X, Y = np.meshgrid(np.linspace(0, 64, 260), np.linspace(-4, 8, 40)); f = tile(X, Y * 2, 64, 18, 4, 3); put("gloss", np.stack([X, Y, 0.2 + Y * 0.1], -1), mix("#6aa0c4", "#c8e4f2", np.clip(0.5 + f, 0, 1))); [cliff(x, 0, -0.5, r.uniform(1.2, 2.8), r.uniform(1.4, 4.4), ICE, i, 4, ("#c4d8ea", "#ffffff", "s"), 0.1, 0.16, stuff="gloss") for i, (x, r) in enumerate(many(7, 5, 0.45))]
    else: hills(7, 5, 4.6, 1.3, SNOWY, 0.4, -0.6, "snow", 0.03); [reeds(x, -0.6, 0, r.uniform(2, 4), ("#8a7450", "#d8c498"), i, 12, 0.9) for i, (x, r) in enumerate(many(9, 6, 0.45))]
@place("icicles_", room=True, sun=(-0.4, -0.8, 0.8), power=2.4, warm="#e4f0ff", sky="#7aa0c8", fill=0.7, air=("#345878", 0.3, 0.12, 0.0), low=("#6ab0d0", 3.5, 0.45))
def icicles_(l):
    """Icicle Hall: a blue hall inside a glacier."""
    if l == "far":
        face(0, 32, ("#24466a", "#7ab4d4", "#4a80a8"), 7, 3, 9, "facet", 1.8, hole=lambda x, z: (np.hypot((x - 33) / 9, (z - 12) / 11) - 1 + 0.1 * np.sin(np.arctan2(z - 12, x - 33) * 7)) * 6); back(0, 32, "#d0ecf4", "#a0d0e8", "#5a90b8", y=20); [pine(x, 12, 0, h, h * 0.3, ("#4a7a90", "#8ab8c8"), "#f4fafc", x) for x, h in ((27, 9), (33, 12), (39, 8))]; glow(33, 12, 11, "#e0f8ff", 0.35)
        hangs(22, 3, 3, 11, 32.5, ICE, 1.5, stuff="gloss", w=0.17)
    elif l == "mid": hangs(15, 6, 4, 12, 26, ICE, 0, stuff="gloss", w=0.16); hangs(8, 9, 2, 6, -0.5, ICE, 0.5, True, "gloss", 0.26); [tube([(x, 1, -1), (x + 0.4, 1, 9), (x, 1, 18), (x + 0.2, 1, 28)], [2.3, 1.0, 1.1, 2.6], *ICE, 34, "gloss", 0.18, i) for i, x in enumerate((7, 31))]
    else: hangs(14, 5, 1.2, 3.6, -0.3, ICE, 0, True, "gloss", 0.3); [blob((x, 0.6, 0), (r.uniform(1.4, 2.6), 1, r.uniform(0.6, 1.2)), *SNOWY, i, 0.12, 0.04, 1.3, "snow", 60) for i, (x, r) in enumerate(many(7, 8, 0.45))]
@place("alps", sun=(-0.8, -0.6, 0.35), power=3.6, warm="#ffb8a0", sky="#8a9ac8", fill=0.75, air=("#c0a8c4", 0.32, 0.12, 0.0), low=("#f4d4d8", 4, 0.75))
def alps(l):
    """Cable Cars: sharp peaks turning pink, high over the clouds."""
    if l == "far": [mountain(x, 12 + i % 2 * 4, -2, r.uniform(9, 13), r.uniform(20, 31), ("#4a4c68", "#8a86a4"), i + 3, "#f8eef0", 0.35, sharp=1.35) for i, (x, r) in enumerate(many(7, 5, 0.3))]; [cloud(x, 3, r.uniform(-1, 2), r.uniform(8, 13), ("#a8a0c4", "#ffe8e4"), i * 5) for i, (x, r) in enumerate(many(6, 8, 0.4))]
    elif l == "mid":
        for i, x in enumerate((8, 29, 50)): cliff(x, 1, -1, 2.8, 5 + i, COLD, i, 5, ("#c4c8e0", "#fff6f6", "s"), 0.3); [tube([(x + s * 1.1, 0, 4 + i), (x + s * 0.3, 0, 14)], [0.17], "#4a4a54", "#7a7a84", 8, "iron") for s in (-1, 1)]; [boxy(x, 0, 5.6 + i + k * 2.4, 1.5 - k * 0.3, 0.2, 0.16, ("#4a4a54", "#7a7a84"), k, "iron") for k in range(3)]; boxy(x, 0, 14, 4.4, 0.6, 0.5, ("#6a4a44", "#a4746a"), 1, "iron")
        rope((8, -0.3, 14.4), (29, -0.3, 14.4), 1.2, 0.08, "#3a3a44"); rope((29, -0.3, 14.4), (50, -0.3, 14.4), 1.2, 0.08, "#3a3a44"); rope((50, -0.3, 14.4), (72, -0.3, 14.4), 1.2, 0.08, "#3a3a44")
    else: [cloud(x, 0, -0.6, r.uniform(3.4, 6), ("#b4acd0", "#fff0ee"), i * 7) for i, (x, r) in enumerate(many(7, 4, 0.4))]
@place("village", sun=(-0.8, -0.6, 0.45), power=3.0, warm="#ffcf94", sky="#94a4d0", fill=0.75, air=("#c4b8cc", 0.38, 0.16, 0.02), low=("#f8e4d4", 2.4, 0.5))
def village(l):
    """The Great Snowball: log houses with lit windows, late afternoon."""
    if l == "far": hills(5, 4, 17, 12, SNOWY, 12, -2, "snow", 0.03); [pine(x, 9, r.uniform(4, 8), r.uniform(6, 9), 2.4, FIR, "#f4f4f8", i, 5) for i, (x, r) in enumerate(many(12, 9, 0.45))]; [house(x, 4, r.uniform(0, 1.6), r.uniform(6, 8.5), 4.6, LOG, LOG, i, "#ffcf70", "#f8f4f4") for i, (x, r) in enumerate(many(6, 6, 0.3))]; hills(8, 7, 9, 2.6, SNOWY, 0, -1.4, "snow", 0.03)
    elif l == "mid":
        for i, (x, r) in enumerate(many(4, 5, 0.3)): house(x, 1, 0, r.uniform(5.4, 7), 4, LOG, LOG, i, "#ffcf70", "#f8f4f4"); glow(x, 2, 4, "#ffc060", 0.3)
        hills(7, 3, 6, 1.6, SNOWY, -2, -0.9, "snow", 0.03); [pine(x, 0, 0, r.uniform(5, 8), 2.2, FIR, "#f4f4f8", i + 4, 5) for i, (x, r) in enumerate(many(5, 12, 0.35))]
    else:
        hills(8, 5, 4.4, 1.3, SNOWY, 0.5, -0.6, "snow", 0.03)
        for i, (x, r) in enumerate(many(26, 2, 0.05)): boxy(x, 0, -0.2, 0.34, 0.2, 2.0, LOG, i, "bark", 0.02); blob((x, 0, 1.85), (0.26, 0.2, 0.16), *SNOWY, i, 0.05, 0.03, 1.3, "snow", 24)
        boxy(21, 0.1, 1.0, 43, 0.16, 0.24, LOG, 3, "bark")
@place("aurora", sun=(-0.4, -0.8, 0.9), power=1.5, warm="#b8d0ff", sky="#3a5a8a", fill=0.7, air=("#2a4468", 0.36, 0.16, 0.0), low=("#3a9a94", 4, 0.5))
def aurora(l):
    """The Crystal Slide: night, green lights in the sky, arches of ice."""
    if l == "far":
        for k, (c, y) in enumerate((("#4ae0a8", 22), ("#5ab8e8", 26), ("#9a7ae0", 19))): u, v = np.meshgrid(np.linspace(0, 1, 400), np.linspace(0, 1, 24)); w = np.sin(u * 2 * PI * 2 + k) * 2 + np.sin(u * 2 * PI * 5 + k * 2) * 0.8; 
        [mountain(x, 14, -1, r.uniform(12, 17), r.uniform(12, 19), ("#2a3a58", "#5a7494"), i, "#a8c4e0", 0.4) for i, (x, r) in enumerate(many(5, 5, 0.3))]
        for k, (c, z0) in enumerate((("#4ae0a8", 21), ("#5ac0e8", 26), ("#8a7ae0", 17))):
            for j in range(70): x = j / 70 * 94; glow(x, z0 + np.sin(x / 94 * 4 * PI + k * 1.4) * 2.4 + np.sin(x / 94 * 10 * PI + k) * 0.9, 1.7, c, 0.14)
    elif l == "mid":
        for i, (x, r) in enumerate(many(4, 5, 0.3)): h = r.uniform(5, 9); w = r.uniform(3, 4.6); tube([(x - w, 1, -1), (x - w * 0.8, 1, h * 0.7), (x, 1, h * 1.1), (x + w * 0.8, 1, h * 0.7), (x + w, 1, -1)], [1.4, 0.8, 0.65, 0.8, 1.4], *ICE, 30, "gloss", 0.2, i); glow(x, h * 0.6, 3.5, "#5ae0d0", 0.25)
        [gem(x, 0, -0.4, r.uniform(3, 6), ICE, i, 6) for i, (x, r) in enumerate(many(6, 9, 0.45))]
    else: hills(7, 5, 4.6, 1.3, ("#4a6a90", "#b0ccdf"), 0.4, -0.6, "snow", 0.03); [gem(x, -0.6, -0.2, r.uniform(1.4, 3.2), ICE, i, 5) for i, (x, r) in enumerate(many(7, 6, 0.45))]
@place("whiteout", sun=(-0.3, -0.8, 1.0), power=1.5, warm="#e8ecf4", sky="#9aa4b4", fill=0.9, air=("#9ca8b8", 0.56, 0.32, 0.06), low=("#b8c2ce", 5, 0.6), sat=0.8)
def whiteout(l):
    """Blizzard Ridge: grey rock and bare trees, half lost in the snow."""
    if l == "far": [cliff(x, 9, -2, r.uniform(5, 8), r.uniform(12, 25), COLD, i, 8, ("#a8b4c4", "#f0f4f8", "s"), 0.25) for i, (x, r) in enumerate(many(6, 7, 0.3))]
    elif l == "mid": [dead(x, 1, -0.5, r.uniform(7, 13), ("#3a3c44", "#6a6c74"), i) for i, (x, r) in enumerate(many(6, 5, 0.4))]; [cliff(x, 1, -1, r.uniform(1.6, 3), r.uniform(2.5, 6), COLD, i + 9, 4, ("#a8b4c4", "#f0f4f8", "s"), 0.3) for i, (x, r) in enumerate(many(5, 9, 0.4))]; hills(7, 3, 6, 1.7, SNOWY, -1, -0.9, "snow", 0.03)
    else: hills(8, 5, 4.4, 1.6, SNOWY, 0, -0.6, "snow", 0.03); [cliff(x, 0, -0.4, r.uniform(0.7, 1.4), r.uniform(1.2, 2.6), COLD, i, 3, ("#a8b4c4", "#f0f4f8", "s"), 0.2) for i, (x, r) in enumerate(many(6, 4, 0.45))]
@place("palace", room=True, sun=(-0.5, -0.8, 0.8), power=2.2, warm="#e8f0ff", sky="#6a88b8", fill=0.65, air=("#2c4468", 0.26, 0.1, 0.0), low=("#5a90b8", 3, 0.4))
def palace(l):
    """The Frost Palace: tall windows, blue stone, silver."""
    ST = ("#2c4264", "#6a8cb0", "#4a6888")
    if l == "far":
        face(0, 32, ST, 5, 3, 8, "block", 1.0)
        for x in (8, 24, 40, 56): archway(x, 2.6, 7, 5.6, 11, 0.9, ("#5a7a9c", "#b4cce0"), int(x), "satin"); window(x, 2.4, 7, 2.8, 11, "#b8dcec", "#3a5478"); [tube([(x + a, 2.2, 7), (x + a, 2.2, 20)], [0.12], "#5a7a9c", None, 6, "satin") for a in (-1.4, 1.4)]; [tube([(x - 2.8, 2.2, z), (x + 2.8, 2.2, z)], [0.1], "#5a7a9c", None, 6, "satin") for z in (10.5, 14, 17.5)]; glow(x, 14, 6, "#c8ecff", 0.28); banner(x + 8, 2, 22, 3, 9, "#4a6aa0", "#c4d4e8")
        boxy(32, 2, 25.5, 66, 1.8, 1.4, ("#5a7a9c", "#b4cce0"), 2, "satin"); boxy(32, 2, 1.6, 66, 1.4, 1, ("#5a7a9c", "#b4cce0"), 2, "satin")
    elif l == "mid": [column(x, 1, -1, 24, 1.15, ("#4a6a94", "#a4c4e0"), i, 10, stuff="satin") for i, x in enumerate((4, 20, 36))]; [(chain(x, 0, 18, 26, 0.16, ("#6a80a0", "#b0c4d8")), lathe([(0, 0), (1.6, 0.5), (1.9, 0.7), (0.4, 0.5)], "#b0c4d8", "metal", 40, None, (x, 0, 16.6)), [candle(x + a, -0.3 * abs(a), 17.2, 0.9, 0.16, ("#c8d4e4", "#f0f4fa"), seed=int(a * 3)) for a in (-1.6, -0.8, 0, 0.8, 1.6)], glow(x, 18, 4, "#a8e0ff", 0.45)) for x in (12, 28, 44)]
    else: [column(x, 0, -0.4, 1.6, 0.5, ("#4a6a94", "#a4c4e0"), i, 9, True, "satin") for i, (x, r) in enumerate(many(7, 5, 0.1))]; boxy(17, 0, 1.35, 36, 0.9, 0.35, ("#4a6a94", "#a4c4e0"), 1, "satin"); hangs(9, 5, 0.8, 2.2, -0.3, ICE, -0.8, True, "gloss", 0.3)
