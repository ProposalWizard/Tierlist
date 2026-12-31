# World 8, the dragon: dark, but every level has its own light.
BONE = ("#8a8068", "#e0d6bc"); DARKROCK = ("#1e1c28", "#54505e", "#3a2c38"); PURP = ("#2a2238", "#6a5a78")
def spikes(n, seed, h0, h1, c, y=0, w=0.3): [tube([(x, y, -0.6), (x + r.uniform(-0.6, 0.6), y, h * 0.5), (x + r.uniform(-1.6, 1.6), y, h)], [h * w * 0.55, h * w * 0.32, 0.03], *c[:2], 14, "rock", 0.22, i) for i, (x, r) in enumerate(many(n, seed, 0.45)) for h in [r.uniform(h0, h1)]]
@place("spine", sun=(-0.8, -0.6, 0.3), power=2.6, warm="#ff9a78", sky="#6a5a88", fill=0.7, air=("#94607a", 0.38, 0.16, 0.0), low=("#e08a78", 3, 0.5))
def spine(l):
    """The Dragon's Tail: the ridge is not a ridge. It is a back."""
    if l == "far":
        W = Q.SPAN[0]; H = lambda x: 9 + 6 * np.sin(x / W * 2 * PI) + 2 * np.sin(x / W * 4 * PI + 1); X = np.linspace(-6, W + 6, 60); tube([(x, 8, H(x) - 7) for x in X], [7.5], "#3a3048", "#8a6a7c", 50, "rock", 0.1, 3, 3)
        for i in range(24): x = i * W / 24; h = 5 + 2.4 * np.sin(i * 0.9); u, v = np.meshgrid(np.linspace(-1, 1, 14), np.linspace(0, 1, 14)); put("satin", np.stack([x + u * 2.1 * (1 - v ** 1.5) + v * 1.7, 6 + 0 * u, H(x) - 1 + v * h], -1), mix("#5a3448", "#c87a6a", np.clip(0.3 + 0.6 * v + 0.2 * np.sin(u * 8), 0, 1)), wrap=False)
    elif l == "mid": spikes(12, 5, 4, 10, PURP); [cliff(x, 1.4, -1, r.uniform(1.8, 3.2), r.uniform(2.5, 6), DARKROCK, i, 5, None, 0.35) for i, (x, r) in enumerate(many(7, 8, 0.4))]
    else: [blob((x, 0.4, 0), (r.uniform(1.2, 2.4), 1, r.uniform(0.6, 1.4)), "#1c1826", "#54465a", i, 0.24, 0.14, 1.4, "rock", 70) for i, (x, r) in enumerate(many(9, 6, 0.45))]; [reeds(x, -0.8, 0, r.uniform(1.4, 2.8), ("#5a3040", "#d8866a"), i, 14, 1.2) for i, (x, r) in enumerate(many(6, 4, 0.45))]
@place("graves", sun=(-0.4, -0.8, 1.0), power=2.0, warm="#e0f0d0", sky="#7a9a8c", fill=0.8, air=("#7a9a88", 0.44, 0.2, 0.02), low=("#c8e0c0", 5, 0.65), sat=0.9)
def graves(l):
    """The Boneyard: old giants, half sunk, in a green fog."""
    if l == "far":
        for i in range(7): rib(18 + i * 4.4, 8, -2, 4.6, 20 - abs(i - 3) * 2.2, BONE, i, 0.8)
        for i in range(5): rib(62 + i * 4, 10, -2, 3.8, 14 - abs(i - 2) * 1.8, BONE, i, 0.65)
        blob((6, 6, 5), (5.4, 4, 5), *BONE, 4, 0.05, 0.05, 1.2, "satin", 130); [blob((6 + s * 2.1, 2.5, 5.6), (1.35, 1, 1.5), "#1c2a26", "#2a3a34", 3, 0.05, 0.02, 1, "rock", 40) for s in (-1, 1)]; [tube([(6 + s * 4, 6, 8), (6 + s * 8, 6, 11), (6 + s * 8.5, 6, 15)], [1.1, 0.7, 0.05], *BONE, 20, "satin", 0.08) for s in (-1, 1)]; [boxy(6 + (j - 2) * 1.1, 2.4, -0.4, 0.8, 0.8, 2, BONE, j, "satin") for j in range(5)]
    elif l == "mid": [dead(x, 1, -0.6, r.uniform(7, 12), ("#3a4038", "#7a8070"), i) for i, (x, r) in enumerate(many(5, 5, 0.4))]; [rib(x, 0.5, -1.4, 2, r.uniform(4, 7), BONE, i, 0.36) for i, (x, r) in enumerate(many(6, 9, 0.4))]; hills(8, 5, 5, 1.8, ("#3a4a3c", "#849478"), 0, -1)
    else: [bone((x, 0, 0.3), (x + 2.2, 0, 1.2), 0.26, BONE) for i, (x, r) in enumerate(many(5, 6, 0.4))]; [reeds(x, -0.5, -0.1, r.uniform(1.6, 3.2), ("#4a5a40", "#a8b080"), i, 18, 1.3) for i, (x, r) in enumerate(many(9, 3, 0.45))]
@place("lavahall", room=True, sun=(-0.4, -0.8, 0.8), power=1.6, warm="#ffc090", sky="#5a4a5a", fill=0.6, air=("#2a1a22", 0.24, 0.06, 0.0), low=("#ff6a2c", 3.4, 0.55))
def lavahall(l):
    """The Fire Forge: falls of lava through a hall of black stone."""
    if l == "far":
        face(0, 32, ("#201c24", "#544a50", "#4a2c2a"), 5, 3, 8, "block", 1.4)
        for i, x in enumerate((9, 30, 51)): archway(x, 2.2, 17, 5, 5, 1.0, ("#3a3238", "#7a6a68"), i); u, v = np.meshgrid(np.linspace(-1, 1, 30), np.linspace(0, 1, 60)); f = fbm(np.stack([u * 2, v * 3, 0 * u + i], -1).reshape(-1, 3), 1.6, 3, i).reshape(u.shape); put("glow", np.stack([x + u * 2.0 * (1 + 0.1 * np.sin(v * 9)), 1.5 - 0.6 * (1 - u ** 2), v * 21], -1), mix("#e0481c", "#ffd070", np.clip(0.5 + f * 1.8, 0, 1))); glow(x, 10, 6, "#ff7a30", 0.55); glow(x, 2, 7, "#ffa040", 0.6)
        boxy(32, 1.8, 26, 66, 1.4, 1.6, ("#3a3238", "#7a6a68"), 2)
    elif l == "mid": [column(x, 1, -1, 25, 1.3, ("#2a242c", "#6a5c60"), i, 8) for i, x in enumerate((3, 19, 35))]; [(chain(x, 0, 13, 26, 0.24), lathe([(0.2, -1.4), (1.2, -0.9), (1.5, 0), (1.6, 0.1)], "#4a4448", "iron", 40, None, (x, 0, 12.8), 1.2), bulb(x, 0, 12.9, 1.3, "#ffa040", "glow", 0.4), glow(x, 13.4, 4, "#ff9040", 0.6)) for x in (11, 27, 43)]
    else: [blob((x, 0.4, 0), (r.uniform(1.2, 2.2), 1, r.uniform(0.6, 1.3)), "#16141a", "#4a3e42", i, 0.26, 0.18, 1.5, "rock", 70) for i, (x, r) in enumerate(many(7, 6, 0.45))]; [glow(x, 0, 1.8, "#ff7a30", 0.6) for i, (x, r) in enumerate(many(6, 3, 0.45))]
@place("burning", sun=(-0.7, -0.7, 0.5), power=2.4, warm="#ffa870", sky="#8a5a50", fill=0.65, air=("#a8604c", 0.32, 0.12, 0.0), low=("#ffb060", 4, 0.6))
def burning(l):
    """The Dragon's Breath: needles of rock and a sky on fire."""
    if l == "far": [cliff(x, 8 + i % 2 * 3, -2, r.uniform(2.6, 5), r.uniform(12, 28), ("#3a2424", "#8a5444", "#5a3430"), i, 10, None, 0.62) for i, (x, r) in enumerate(many(9, 5, 0.4))]; [glow(x, r.uniform(2, 6), 6, "#ff8a3c", 0.4) for i, (x, r) in enumerate(many(5, 12, 0.4))]
    elif l == "mid": spikes(14, 4, 4, 13, ("#2a1a1e", "#6a4038"), 0, 0.26); [dead(x, 1, -0.6, r.uniform(5, 8), ("#1e1418", "#4a3030"), i) for i, (x, r) in enumerate(many(4, 9, 0.4))]
    else: spikes(12, 7, 1.4, 4, ("#1e1418", "#54342e"), 0, 0.34); [(glow(x, 0.4, 1.5, "#ff8a3c", 0.65)) for i, (x, r) in enumerate(many(7, 3, 0.45))]
@place("armoury_", room=True, sun=(-0.6, -0.8, 0.8), power=1.9, warm="#ffd8a8", sky="#6a6a80", fill=0.55, air=("#2a2834", 0.22, 0.06, 0.0), low=("#1c1a26", 3, 0.4))
def armoury_(l):
    """The Armoury: shields, spears and torches on grey stone."""
    if l == "far":
        face(0, 32, ("#34323e", "#767080", "#5a5050"), 5, 3, 8, "block", 1.1)
        for i, x in enumerate((8, 24, 40, 56)): shield(x, 2.2, 15, 2.6, ("#7a2c34", "#2f5070", "#6a5a2c", "#3f5a44")[i], "#d0b070"); [(tube([(x - s * 3.4, 2.4, 9), (x + s * 3.4, 2.4, 21)], [0.16], "#7a5a40", None, 8, "bark"), lathe([(0.4, 0), (0.12, 0.5), (0, 1.6)], "#b0b4bc", "metal", 4, rot(0, s * 0.51), (x + s * 3.4, 2.4, 21), 1)) for s in (-1, 1)]; torch(x + 8, 1.6, 12, 1.9); glow(x + 8, 16, 5.4, "#ffa850", 0.6)
        [boxy(32, 2, z, 66, 1.4, 1, ("#4a4650", "#8a8490"), 2) for z in (6.4, 25)]
    elif l == "mid": [column(x, 1, -1, 25, 1.2, ("#3a3844", "#847e8c"), i, 8) for i, x in enumerate((2, 18, 34))]; [banner(x, 0, 23, 3.2, 10, ("#7a2430", "#2f4a6a")[i % 2], "#c8a860") for i, x in enumerate((10, 26, 42))]
    else:
        for i in range(4): x = 4 + i * 8.5; boxy(x, 0, -0.2, 4, 1, 0.3, ("#4a3428", "#8a6448"), i, "bark"); [(tube([(x + a, 0, 0), (x + a, 0, 3.4)], [0.09], "#7a5a40", None, 8, "bark"), lathe([(0.3, 0), (0.1, 0.4), (0, 1.2)], "#b0b4bc", "metal", 4, None, (x + a, 0, 3.4), 0.7)) for a in (-1.4, -0.5, 0.5, 1.4)]; boxy(x, 0, 1.6, 3.8, 0.4, 0.24, ("#4a3428", "#8a6448"), i, "bark")
@place("nightwing", room=True, sun=(-0.3, -0.8, 1.0), power=1.7, warm="#c0d0ff", sky="#4a5a88", fill=0.55, air=("#1c2440", 0.24, 0.06, 0.0), low=("#3a4a78", 3, 0.4))
def nightwing(l):
    """The Dark Wing: moonlight through tall broken windows."""
    if l == "far":
        H = lambda x, z: np.minimum.reduce([np.maximum(np.abs(x - a) - 2.7 + np.clip(z - 18, 0, 9) * 0.42, np.maximum(6 - z, z - 24.4)) for a in (8, 24, 40, 56)]); face(0, 32, ("#24263a", "#565a78", "#34304a"), 4, 3, 9, "block", 1.2, hole=H); back(0, 32, "#5a74a8", "#94b0dc", "#c8dcf4", y=22)
        for i, a in enumerate((8, 24, 40, 56)): [boxy(a + s, 3, 6, 0.2, 0.3, 17 - abs(s) * 2, ("#1c1e2c", "#3a3c50"), 1, "iron", 0.01) for s in (-1.5, 0, 1.5)]; [boxy(a, 3, z, 5.4 - max(0, z - 18), 0.3, 0.2, ("#1c1e2c", "#3a3c50"), 1, "iron", 0.01) for z in (9.6, 13.2, 16.8)]; [glow(a - j * 0.55, 15 - j * 1.1, 2.4 + j * 0.1, "#a8c8ff", 0.2) for j in range(14)]
        lathe([(0, 0.2), (0.9, 0.15), (1, 0)], "#f4f8ff", "glow", 50, rot(PI / 2), (42, 18, 16), 2.4); glow(41.5, 15.5, 5, "#e0ecff", 0.5)
    elif l == "mid": [column(x, 1, -1, 26, 1.2, ("#2a2c42", "#6a6e8c"), i, 9) for i, x in enumerate((0.0, 16, 32, 48))]; [drape(x - 2.2, x + 2.2, 0.6, r.uniform(8, 12), 26, ("#2a1c3c", "#6a4a78"), 3) for i, (x, r) in enumerate(many(3, 5, 0.1))]
    else: [column(x, 0, -0.4, r.uniform(1.4, 2.8), 0.6, ("#2a2c42", "#6a6e8c"), i, 9, True) if i % 2 else boxy(x, 0, -0.3, r.uniform(1.4, 2.6), 1.2, r.uniform(0.8, 1.4), ("#2a2c42", "#6a6e8c"), i) for i, (x, r) in enumerate(many(7, 6, 0.4))]
@place("nightclimb", sun=(-0.5, -0.7, 0.9), power=1.8, warm="#b8ccff", sky="#46568a", fill=0.7, air=("#34406c", 0.38, 0.16, 0.0), low=("#7a88b8", 5, 0.6))
def nightclimb(l):
    """The Long Climb: castle towers above the clouds, by moonlight."""
    ST = ("#34364e", "#7a7e98")
    if l == "far":
        lathe([(0, 0.2), (0.96, 0.15), (1, 0)], "#f4f4e8", "glow", 70, rot(PI / 2), (70, 20, 24), 4.2, col=lambda P: mix("#d8d8d0", "#fffff4", np.clip(0.6 + 1.2 * fbm(P.reshape(-1, 3), 1.6, 3, 2).reshape(P.shape[:2]), 0, 1))); glow(70, 24, 9, "#c8d8ff", 0.5)
        [tower(x, 7 + i % 2 * 3, -1, r.uniform(2.4, 3.8), r.uniform(13, 23), ST, ("#2f2a4a", "#6a5a84"), i, ("cone", "flat")[i % 3 == 2], "#ffc870", 4) for i, (x, r) in enumerate(many(7, 5, 0.3))]; [cloud(x, 2, r.uniform(-1, 1), r.uniform(8, 13), ("#5a6490", "#c8d0ec"), i) for i, (x, r) in enumerate(many(6, 9, 0.4))]
    elif l == "mid": [tower(x, 1, -2, 1.7, h, ("#2a2c42", "#64688a"), ("#4a2c48", "#8a5a78"), i, "cone", "#ffc870") for i, (x, h) in enumerate(((8, 8), (28, 11), (47, 7)))]; [boxy(x, 1, h - 2, 9, 1.4, 1, ("#2a2c42", "#64688a"), i) for i, (x, h) in enumerate(((13, 6), (33, 8)))]; [cloud(x, 0, -1, 7, ("#646e98", "#d4dcf4"), i) for i, (x, r) in enumerate(many(5, 3, 0.4))]
    else: [cloud(x, 0, -0.6, r.uniform(3.6, 6), ("#6a749c", "#dce4f8"), i * 7) for i, (x, r) in enumerate(many(7, 4, 0.4))]
@place("throne", room=True, sun=(-0.5, -0.8, 0.8), power=2.0, warm="#ffd8a0", sky="#7a5a60", fill=0.5, air=("#2c1a24", 0.2, 0.05, 0.0), low=("#c04a28", 3, 0.4))
def throne(l):
    """The Dragon Castle: red drapes, gold columns and the light of its hoard."""
    if l == "far":
        face(0, 32, ("#2c2430", "#6a5662", "#4a2c34"), 5, 3, 8, "block", 1.0)
        for i, x in enumerate((16, 48)): archway(x, 2.4, 4, 9, 13, 1.3, ("#6a4a28", "#d0a058"), i, "satin"); u, v = np.meshgrid(np.linspace(-1, 1, 30), np.linspace(0, 1, 30)); put("glow", np.stack([x + u * 4.5 * np.where(v > 0.74, np.sqrt(np.clip(1 - ((v - 0.74) / 0.26) ** 2, 0, 1)), 1), 2.6 + 0 * u, 4 + v * 17.4], -1), mix("#ffb050", "#6a1c24", np.clip(v * 1.3, 0, 1))); hills_ = [bulb(x + a, 2.0, 4.3 + b, 0.7, "#e8b850", "metal") for a, b in ((-3.4, 0), (-2, 0.3), (-0.6, 0.5), (0.9, 0.6), (2.3, 0.2), (3.5, 0), (-1.4, 1.4), (0.2, 1.7), (1.6, 1.3), (0.1, 2.7))]; glow(x, 8, 8, "#ffa040", 0.6)
        for x in (0, 32): drape(x + 0.4, x + 5.4, 1.6, 3, 27, ("#4a0c18", "#b02c38"), 3, "cloth", "#d8a850"); drape(x + 26.6, x + 31.6, 1.6, 3, 27, ("#4a0c18", "#b02c38"), 3, "cloth", "#d8a850")
        boxy(32, 1.4, 27, 66, 1.8, 1.8, ("#6a4a28", "#d0a058"), 2, "satin")
    elif l == "mid": [column(x, 1, -1, 25, 1.3, ("#6a4a28", "#dcb068"), i, 10, stuff="satin") for i, x in enumerate((8, 32))]; [(chain(x, 0, 18, 26, 0.2), lathe([(1.0, -0.12), (1.08, 0), (1.0, 0.12)], "#d0a058", "metal", 60, None, (x, 0, 17.4), 2.6), [candle(x + np.cos(a) * 2.6, np.sin(a) * 2.6, 17.4, 1, 0.18, ("#e0d0b0", "#f8ecd0"), seed=int(a * 9)) for a in np.linspace(0, 2 * PI, 9)[:-1]], glow(x, 18.6, 5, "#ffc070", 0.55)) for x in (20, 44)]
    else: [(torch(x, 0, -0.1, 1.5), glow(x, 3, 3.4, "#ffa850", 0.6)) for x in (5, 17, 29)]; [bulb(x + a, 0, 0.3 + b, 0.42, "#e0b048", "metal") for x in (11, 23) for a, b in ((-1.2, 0), (-0.4, 0), (0.4, 0), (1.2, 0), (-0.8, 0.6), (0, 0.65), (0.8, 0.6), (0.1, 1.2))]
