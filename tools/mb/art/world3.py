# World 3, the islands: bright sea, green lagoon, under the water, and one bad night.
SAND = ("#a88a5c", "#e8d4a4"); ISLE = ("#7a6a58", "#c4b090", "#94805e"); GREENS = ("#2f6644", "#84b464"); TIMBER = ("#4a3a30", "#8a7056")
@place("beach", sun=(-0.6, -0.8, 1.0), power=3.4, warm="#fff2d4", sky="#a8d4f4", air=("#b8e0ee", 0.38, 0.16, 0.02))
def beach(l):
    """Golden Beach: sea stacks, sails and palms."""
    if l == "far":
        sea(0, ("#2a7a98", "#6ac0c8"), y0=-2, y1=40)
        for i, (x, r) in enumerate(many(5, 4, 0.35)): cliff(x, 12, 0, r.uniform(3, 6.5), r.uniform(7, 16), ISLE, i, 7, GREENS, 0.02)
        [boat(x, 4, 1.2, 3.4) for x in (24, 58, 79)]
    elif l == "mid":
        sea(-0.4, ("#2f88a0", "#84d0cc"), y0=0, y1=14); hills(5, 8, 7, 2.4, SAND, 0, -1.2, "rock", 0.03)
        [palm(x + a, 0, 0.4, r.uniform(8, 12), i * 3 + int(a)) for i, (x, r) in enumerate(many(5, 3, 0.35)) for a in (0, 2.2)]
    else:
        hills(7, 4, 5, 1.7, SAND, 0, -0.6, "rock", 0.03); [reeds(x, -1, 0.4, r.uniform(1.2, 2.4), ("#6a8a48", "#c8d088"), i, 16, 1) for i, (x, r) in enumerate(many(8, 6, 0.45))]; [stone((x, -1.2, 0.5), r.uniform(0.4, 0.9), "#8a7a68", i, stuff="rock") for i, (x, r) in enumerate(many(7, 9, 0.45))]
@place("lagoon", sun=(-0.5, -0.8, 1.0), power=3.0, sky="#b0dcd8", air=("#a0d4c4", 0.42, 0.2, 0.04), low=("#d8f0e0", 2.5, 0.5))
def lagoon(l):
    """Palm Hop: a green lagoon with huts on legs."""
    if l == "far":
        for i, (x, r) in enumerate(many(5, 6, 0.3)): cliff(x, 11, -1, r.uniform(7, 10), r.uniform(9, 17), ("#5a6a58", "#a4ac88", "#7a8464"), i, 8, GREENS, 0.05); fall(x + 1.5, 4.4, 0, r.uniform(7, 10), 1.4, ("#90c4cc", "#f0faf8"), i)
        for i, (x, r) in enumerate(many(9, 2, 0.4)): crown(x, 4, r.uniform(1, 3), 4.5, 3, *GREENS, i, 8)
        sea(-0.2, ("#2f7a74", "#84c4a8"), y0=-2, y1=6)
    elif l == "mid":
        sea(0, ("#2f807c", "#8accb0"), y0=-3, y1=8)
        for x in (13, 44):
            [tube([(x + a, 0, -1), (x + a * 0.9, 0, 4.4)], [0.2], *TIMBER, 10, "bark", 0.1) for a in (-2.6, -0.9, 0.9, 2.6)]; boxy(x, 0, 4.3, 7.4, 4, 0.35, TIMBER, 1, "bark"); boxy(x, 0.3, 4.6, 4.8, 3, 2.7, ("#8a7050", "#c8ac7c"), 2, "bark"); window(x, -1.3, 4.7, 0.55, 1.4, "#ffdc98"); lathe([(4.0, 0), (3.6, 0.2), (1.8, 1.9), (0.1, 3.3)], "#b09858", "cloth", 90, None, (x, 0.3, 7.1), 1, 0.08, 40, 0.05, 3, 8, col=lambda P: mix("#7a6438", "#d8c080", np.clip(0.5 + 0.5 * np.sin(np.arctan2(P[..., 1], P[..., 0]) * 40 + P[..., 2] * 3), 0, 1)))
        [palm(x, 1, -0.4, r.uniform(9, 14), i + 4) for i, (x, r) in enumerate(many(7, 8, 0.45))]
    else:
        sea(0, ("#2a6a68", "#7ab8a0"), y0=-3, y1=3, wave=0.05); [reeds(x, 0, 0, r.uniform(2, 4.4), GREENS, i, 16, 1.4) for i, (x, r) in enumerate(many(10, 6, 0.45))]; [bush(x, 0.8, -0.4, 1.8, GREENS, i) for i, (x, r) in enumerate(many(5, 3, 0.4))]
def sunrays(n, c, k):
    for i, (x, r) in enumerate(many(n, 77, 0.4)):
        for j in range(14): glow(x + j * 0.9, 31 - j * 2, 1.8 + j * 0.13, c, k * (1 - j / 14))
@place("coralcave", room=True, sun=(-0.3, -0.7, 1.0), power=2.4, warm="#d8f4ff", sky="#4a90b0", fill=0.7, air=("#1f6a90", 0.34, 0.14, 0.0), low=("#2a8aa0", 3, 0.3), sat=1.05)
def coralcave(l):
    """Coral Cave: a hollow reef, open to the light."""
    if l == "far":
        face(0, 32, ("#1a3a58", "#4a7a90", "#3a5a78"), 6, 3, 8, "cave", 2.2, hole=lambda x, z: np.minimum(np.hypot((x - 16) / 9, (z - 15) / 10) - 1 + 0.1 * np.sin(np.arctan2(z - 15, x - 16) * 6), np.hypot((x - 46) / 11, (z - 17) / 9) - 1 + 0.1 * np.sin(np.arctan2(z - 17, x - 46) * 7)) * 6); back(0, 32, "#2a7a98", "#4aaac0", "#8ae0e0", y=20)
        [coral(x, 5, 5, r.uniform(5, 9), ("#4a5a88", "#8a9ac0"), i) for i, (x, r) in enumerate(many(5, 3, 0.35))]; sunrays(3, "#c8fff4", 0.16)
    elif l == "mid":
        for i, (x, r) in enumerate(many(7, 5, 0.4)): c = (("#a8485a", "#f0989c"), ("#b87a3a", "#f0c888"), ("#6a4a90", "#b89ad8"))[i % 3]; coral(x, 0, -0.4, r.uniform(4, 7.5), c, i)
        [lathe([(0.5, 0), (0.6, 2), (0.9, 3.2), (0.8, 3.3), (0.5, 2.6)], "#c8a058", "satin", 40, rot(0, a * 0.25), (x + a, 0.6, -0.2), r.uniform(0.7, 1.3), 0.06, col=lambda P: mix("#6a4a5a", "#c8a8a0", np.clip(P[..., 2] / 3.2, 0, 1))) for i, (x, r) in enumerate(many(4, 8, 0.4)) for a in (-1.2, 0, 1.1)]; hangs(9, 5, 2, 6, 26, ("#1a3a58", "#4a7a90"))
    else:
        [blob((x, 0.5, 0), (r.uniform(1.2, 2.5), 1, r.uniform(0.7, 1.7)), "#24405a", "#5a8494", i, 0.2, 0.14, 1.5, "rock", 70) for i, (x, r) in enumerate(many(8, 6, 0.45))]; [reeds(x, -0.8, 0, r.uniform(2, 4.4), ("#1f6a5a", "#6ac49a"), i, 9, 0.8) for i, (x, r) in enumerate(many(7, 9, 0.45))]; [coral(x, -1, 0, 2.2, ("#a8485a", "#f0989c"), i, 2) for i, (x, r) in enumerate(many(4, 2, 0.4))]
@place("chalk", sun=(-0.4, -0.8, 1.0), power=2.6, warm="#fff8ec", sky="#c8d4e0", air=("#c4d4e0", 0.44, 0.2, 0.03))
def chalk(l):
    """Windy Cliffs: white cliffs, blown grass and a red-topped light."""
    CH = ("#9a9a94", "#f0ece0", "#c4c0b0"); G = ("#4a7450", "#a4b878")
    if l == "far":
        sea(-0.5, ("#4a7a90", "#94b8c0"), y0=0, y1=40); [cliff(x, 9 + i % 2 * 3, -1, r.uniform(7, 11), r.uniform(10, 19), CH, i, 8, G, 0.02) for i, (x, r) in enumerate(many(5, 8, 0.3))]
    elif l == "mid":
        for i, (x, r) in enumerate(many(5, 5, 0.35)): h = r.uniform(4, 9); cliff(x, 1.5, -1, r.uniform(2.6, 4.6), h, CH, i + 9, 5, G, 0.02); (mill(x, 1, h - 0.9, 8, turn=0.2) if i == 1 else tower(x, 1, h - 0.9, 0.95, 5.4, ("#b8b0a4", "#f4eee0"), ("#7a3a34", "#b85a4c"), i, "cone") if i == 3 else None)
    else: hills(8, 5, 4.6, 1.5, G, 0.4, -0.5); [reeds(x, -0.8, 0.1, r.uniform(1.4, 3), ("#5a7a50", "#ccd498"), i, 22, 1.4) for i, (x, r) in enumerate(many(11, 6, 0.45))]
@place("wreck", room=True, sun=(-0.3, -0.6, 1.0), power=2.0, warm="#c8f0d8", sky="#3a7a78", fill=0.6, air=("#1c4a50", 0.38, 0.16, 0.0), low=("#1a3a40", 4, 0.4))
def wreck(l):
    """The Sunken Ship: broken ribs of a great old ship in green water."""
    if l == "far":
        back(0, 32, "#173c44", "#245a5c", "#4a9084", y=18); [rib(4 + i * 6.4, 8 + (i % 2), -2, 5.2, 24 - abs(i - 5) * 1.6, ("#2a302c", "#6a6a54"), i, 0.75) for i in range(10)]; boxy(32, 9, 0.4, 66, 3, 1.8, ("#2a302c", "#6a6a54"), 1, "bark")
        for x in (20, 48): tube([(x, 6, 0), (x + 2, 6, 34)], [0.9, 0.7], "#3a3a30", "#7a7a60", 26, "bark", 0.15); boxy(x + 1.4, 5.6, 21, 13, 0.6, 0.6, ("#3a3a30", "#7a7a60"), 2, "bark"); u, v = np.meshgrid(np.linspace(-1, 1, 40), np.linspace(0, 1, 30)); t = np.sin(u * 9 + x) * 1.6 * (1 - v); put("cloth", np.stack([x + 1.2 + u * 5.6, 5.2 + 0.4 * np.sin(u * 6 + v * 3), 12 + t + v * (9 - t)], -1), mix("#4a5a50", "#94a088", v))
        sunrays(3, "#a8f0d0", 0.15)
    elif l == "mid":
        [rib(x, 1, -2, 3.6, r.uniform(9, 14), ("#2a2a26", "#7a7258"), i, 0.55) for i, (x, r) in enumerate(many(5, 5, 0.3))]
        for x in (12, 37): boxy(x, -0.6, -0.4, 3.4, 2, 1.7, ("#4a3a2c", "#8a6c4a"), 1, "bark"); lathe([(1.0, -1.7), (1.0, 1.7)], "#6a5238", "bark", 40, rot(0, PI / 2), (x, -0.6, 1.3), 1, col=lambda P: mix("#4a3a2c", "#8a6c4a", 0.6 + 0 * P[..., 0])); [bulb(x + a, -1.6, 1.5 + b, 0.24, "#d8b458", "gloss") for a, b in ((-0.8, 0), (-0.2, 0.2), (0.4, 0.05), (0.9, 0.2))]
        [reeds(x, 0, -0.4, r.uniform(5, 11), ("#1c4a3c", "#5a9a74"), i, 8, 0.9) for i, (x, r) in enumerate(many(6, 9, 0.45))]
    else:
        [blob((x, 0.5, 0), (r.uniform(1.4, 3), 1, r.uniform(0.5, 1.2)), "#2a3a38", "#6a7a64", i, 0.2, 0.12, 1.5, "rock", 60) for i, (x, r) in enumerate(many(7, 6, 0.45))]; [reeds(x, -0.8, 0, r.uniform(2, 5), ("#1c4a3c", "#5a9a74"), i, 8, 0.8) for i, (x, r) in enumerate(many(6, 4, 0.45))]
        for x in (9, 26): lathe([(0.8, 0), (1.0, 0.8), (1.0, 1.4), (0.8, 2.2)], "#6a5238", "bark", 50, rot(0, 1.2), (x, -0.6, 0.7), 0.9, col=lambda P: mix("#3a3026", "#7a6246", np.clip(0.5 + 0.5 * np.sin(np.arctan2(P[..., 1], P[..., 0]) * 14), 0, 1)))
@place("river", sun=(-0.6, -0.7, 1.0), power=3.0, warm="#fff0c8", sky="#b8dcc8", air=("#b0d4b4", 0.42, 0.18, 0.03), low=("#e4f4e4", 3, 0.6))
def river(l):
    """The Water Mill: one enormous waterfall and the mill that drinks from it."""
    if l == "far":
        cliff(47, 9, -2, 44, 21, ("#4a5648", "#9aa080", "#6a7458"), 5, 8, GREENS, 0.02, 0.2, 7)
        for x, w in ((18, 5), (47, 7), (75, 4)): fall(x, 0.6, 0, 20.6, w, ("#8ab8bc", "#f4fcfa"), int(x))
        for i, (x, r) in enumerate(many(9, 3, 0.4)): crown(x, 7, 22 + r.rand() * 2, 5, 3.4, *GREENS, i, 8)
    elif l == "mid":
        for x in (16, 47):
            boxy(x, 2, -1, 7, 4, 4.4, ("#6a6a60", "#a8a490"), 1); house(x, 2, 3.3, 7, 4.6, ("#8a7454", "#c8b088"), ("#5a4034", "#94705a"), 2); q = (x - 5.2, 0.4, 3.6); [tube(np.stack([q[0] + np.cos(np.linspace(0, 2 * PI, 40)) * R, 0 * np.linspace(0, 1, 40) + q[1] + d, q[2] + np.sin(np.linspace(0, 2 * PI, 40)) * R], -1), [0.17], *TIMBER, 8, "bark", 0, 0, 1) for R in (3.3, 2.4) for d in (-0.6, 0.6)]
            for i in range(12): a = i / 12 * 2 * PI; boxy(q[0] + np.cos(a) * 3.0, q[1], q[2] + np.sin(a) * 3.0 - 0.1, 0.9 * abs(np.cos(a)) + 0.2, 1.3, 0.9 * abs(np.sin(a)) + 0.2, TIMBER, i, "bark", 0.01); tube([(q[0], q[1] - 0.7, q[2]), (q[0] + np.cos(a) * 3.2, q[1] - 0.7, q[2] + np.sin(a) * 3.2)], [0.11], *TIMBER, 6, "bark")
        [tree(x, 1.5, -1, r.uniform(9, 13), r.uniform(3.2, 4.4), ("#4a3a2c", "#8a7050"), GREENS, i) for i, (x, r) in enumerate(many(4, 11, 0.3))]; hills(8, 7, 5, 2, GREENS, -1, -1)
    else:
        sea(0, ("#3a7a78", "#a0d0c0"), y0=-3, y1=3, wave=0.07); [blob((x, 0, 0.1), (r.uniform(0.8, 1.8), 1, r.uniform(0.5, 1.2)), "#4a5248", "#98a088", i, 0.2, 0.1, 1.4, "rock", 60) for i, (x, r) in enumerate(many(9, 6, 0.45))]; [bush(x, 0.8, -0.2, r.uniform(1.2, 2), GREENS, i) for i, (x, r) in enumerate(many(6, 2, 0.45))]
@place("gale", sun=(-0.4, -0.7, 0.8), power=1.3, warm="#b8c8e8", sky="#4a5a78", fill=0.6, air=("#3a4a60", 0.42, 0.2, 0.02))
def gale(l):
    """Storm Lighthouse: black rocks, big waves and one yellow lamp."""
    if l == "far":
        sea(0, ("#1f3444", "#4a6a78"), y0=-2, y1=40, wave=0.35); [cliff(x, 10, -1, r.uniform(4, 7), r.uniform(5, 12), ("#22282e", "#56606a"), i, 6, None, 0.3) for i, (x, r) in enumerate(many(5, 4, 0.35))]
        cliff(40, 5, -1, 5.4, 6, ("#22282e", "#5a646c"), 9, 5, None, 0.25); lathe([(2.1, 0), (1.7, 6), (1.4, 12), (1.35, 13)], "#c8c4b8", "rock", 70, None, (40, 5, 5), 1, 0.02, sub=16, col=lambda P: np.where(((P[..., 2] // 3.25) % 2 > 0)[..., None], rgb("#8a4a44"), rgb("#b4b4b0"))); lathe([(1.9, 0), (1.9, 0.4)], "#4a4e54", "iron", 40, None, (40, 5, 18)); lathe([(1.1, 0), (1.1, 1.8)], "#ffe8a0", "glow", 40, None, (40, 5, 18.4)); lathe([(1.5, 0), (0.9, 0.8), (0, 1.5)], "#6a3a38", "satin", 40, None, (40, 5, 20.2)); glow(40, 19.4, 6, "#ffe8a0", 0.8); [glow(40 + s * j * 2.2, 19.4 + s * j * 0.2, 1.2 + j * 0.28, "#ffe8a0", 0.3 * (1 - j / 16)) for s in (-1, 1) for j in range(1, 16)]
    elif l == "mid": sea(0.2, ("#223a4a", "#587c88"), y0=-4, y1=12, wave=0.5); [cliff(x, 1, -1, r.uniform(1.3, 2.8), r.uniform(2.5, 8), ("#1c2228", "#4e5862"), i, 5, None, 0.4) for i, (x, r) in enumerate(many(8, 5, 0.45))]
    else: sea(0.4, ("#263e4e", "#6a8c96"), y0=-3, y1=4, wave=0.3); [cliff(x, 0, -1, r.uniform(0.8, 1.6), r.uniform(1.8, 3.6), ("#1a2026", "#4a545e"), i, 4, None, 0.45) for i, (x, r) in enumerate(many(9, 5, 0.45))]
@place("shellhall", room=True, sun=(-0.6, -0.8, 0.8), power=2.6, warm="#ffecc8", sky="#90b8c0", fill=0.7, air=("#7a8a88", 0.26, 0.1, 0.0), low=("#2a6a78", 3, 0.5))
def shellhall(l):
    """Shell Castle: old sandstone halls standing in the sea."""
    ST = ("#7a6a54", "#c8b490", "#8a9480")
    if l == "far":
        H = lambda x, z: np.minimum.reduce([np.maximum(np.abs(x - a) - 3.6, np.maximum(6 - z, 0 * z + np.where(z > 15, np.hypot(x - a, z - 15) - 3.6, -9))) for a in (8, 24, 40, 56)]); face(0, 32, ST, 3, 3, 8, "block", 1.2, hole=H); back(0, 32, "#5aa8b4", "#90ccd0", "#c8e8e4", y=22)
        for a in (8, 24, 40, 56): archway(a, 2.4, 6, 7.2, 9, 1.0, ST, int(a)); boxy(a, 2.2, 5.2, 10, 1.6, 0.9, ST, 1); lathe([(0, 0.3), (0.5, 0.25), (1, 0)], "#d8a890", "satin", 80, rot(PI / 2), (a + 8, 2.0, 21), 2.1, 0, 18, 0.12, col=lambda P: mix("#a8705c", "#f0ccb4", np.clip(np.hypot(P[..., 0], P[..., 1]) + 0.2 * np.sin(np.arctan2(P[..., 1], P[..., 0]) * 18), 0, 1)))
        boxy(32, 2, 25, 66, 1.8, 1.4, ST, 2)
    elif l == "mid": [column(x, 1, -1, 23, 1.1, ST[:2], i, 9) for i, x in enumerate((6, 22, 38))]; [tube([(x, 0.4, 18), (x + 0.4, 0.4, 12), (x, 0.4, 9)], [0.3, 0.35, 0.05], "#3a6a54", "#7aa884", 10, "leafy", 0.3, i) for i, (x, r) in enumerate(many(9, 3, 0.45))]
    else: [column(x, 0, -0.5, r.uniform(1.4, 3), 0.6, ST[:2], i, 9, True) if i % 3 == 0 else boxy(x, 0, -0.3, r.uniform(1.2, 2.6), 1.2, r.uniform(0.8, 1.5), ST[:2], i) for i, (x, r) in enumerate(many(7, 6, 0.4))]; [coral(x, -1, 0, 2.0, ("#a8605a", "#f0b4a0"), i, 2) for i, (x, r) in enumerate(many(4, 2, 0.4))]
