# World 1, the garden. Seen from two apples high: everything that grows is a giant.
LEAF = ("#2c5a34", "#7fa650"); DEEP = ("#1f463a", "#4f8a58"); BARK = ("#4a3428", "#8a6444"); PALE = ("#5a8a6a", "#a4c890"); GOLD = ("#8a6a34", "#d8b468"); WOOD = ("#5a3a28", "#94683f")
CAB = ("#3a6a50", "#8cba7c", "#dce8c0")
@place("pods", sun=(-0.6, -0.8, 1.0), power=3.0, sky="#b8d8f4", air=("#b4d8e8", 0.42, 0.2, 0.05), sat=1.05)
def pods(l):
    """Pea Pod Row: cabbages like hills, pea plants like trees."""
    if l == "far":
        hills(7, 2, 13, 11, PALE, 6, -2); cabbages(5, 5, 6.5, CAB, -1.5, 3)
        for i, (x, r) in enumerate(many(4, 9)): pumpkin(x, 2, -1, r.uniform(4.5, 6), seed=i)
    elif l == "mid":
        for i, (x, r) in enumerate(many(7, 3)):
            tube([(x, 1, -1), (x + 0.3, 1, 15)], [0.2, 0.14], *BARK, 12, "bark", 0.1); vine(x, 1, -1, r.uniform(11, 15), 0.32, seed=i, leaves=13, size=2.6)
            for j in range(4): pod(x + (1.2 if j % 2 else -1.2), 0, 3.4 + j * 2.5, 3.0, a=(0.35 if j % 2 else -0.35), seed=i + j)
        hills(9, 6, 5, 2.6, LEAF, 0, -1)
    else:
        for i, (x, r) in enumerate(many(11, 4)): bush(x, 0.5, -0.5, r.uniform(1.5, 2.4), LEAF if i % 3 else DEEP, i)
        cabbages(4, 11, 1.4, CAB, -0.3, -1.2)
@place("lawn", sun=(-0.4, -0.7, 1.1), power=3.2, sky="#c0e0f8", air=("#c0e0ec", 0.4, 0.2, 0.05))
def lawn_(l):
    """The Sprinkler: the big glass house, fruit trees and a wet lawn."""
    if l == "far":
        hills(6, 8, 15, 7, PALE, 9, -2)
        for x, w in ((24, 1.0), (72, 0.8)):
            for i in range(6):
                X = x + (i - 2.5) * 4.6 * w; boxy(X, 5, -1, 4.4 * w, 3, 2.4, ("#8a7468", "#b8a090"), i); archway(X, 4, 1.4, 3.6 * w, 9 * w, 0.4 * w, ("#a8b4b0", "#e8eeea"), i, "satin"); u, v = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(0, 1, 9)); put("gloss", np.stack([X + u * 1.9 * w, 4.4 + 0 * u, 1.4 + v * 10.4 * w], -1), mix("#5a9a94", "#c4e8e4", v * 0.8 + 0.1 * np.sin(u * 4 + i))); [tube([(X - 1.8 * w, 3.9, 1.4 + k * 2.6 * w), (X + 1.8 * w, 3.9, 1.4 + k * 2.6 * w)], [0.13], "#e8eeea", None, 6, "satin") for k in (1, 2, 3)]; bush(X, 4.1, 1.5, 1.4 * w, LEAF, i, 4)
            boxy(x, 5, 13.2 * w, 28 * w, 3, 0.7, ("#a8b4b0", "#e8eeea"), 1, "satin")
    elif l == "mid":
        for i, (x, r) in enumerate(many(5, 5)):
            tree(x, 2, -1, r.uniform(9, 12), r.uniform(3.2, 4), BARK, ("#3a6a34", "#94b858"), i + 3); [bulb(x + r.uniform(-2.6, 2.6), -1.4, 8 + r.uniform(-1.6, 1.6), 0.36, "#c85a48", "satin") for _ in range(7)]
        hills(8, 6, 6, 2.6, ("#3a7a40", "#94c464"), 0, -1)
    else:
        for i, (x, r) in enumerate(many(12, 4)): reeds(x, 0, -0.3, r.uniform(1.6, 3.2), ("#3a6a38", "#9cc468"), i, 26, 1.8)
        for i, (x, r) in enumerate(many(5, 14)): bush(x, 0.8, -0.4, r.uniform(1.6, 2.3), LEAF, i)
@place("under", room=True, sun=(-0.4, -0.9, 0.8), power=2.2, warm="#ffdcae", sky="#8a8ab0", fill=0.55, air=("#3a3444", 0.24, 0.1, 0.0), low=("#5a4a5a", 3, 0.35), size=dict(far=(64, 32, 2048)))
def under_(l):
    """Under the Rows: dark earth, fat roots, and the carrots seen from below."""
    if l == "far":
        face(0, 32, ("#2c2228", "#6a4c40", "#4a4438"), 3, 3, 8, "cave", 1.5)
        for i, (x, r) in enumerate(many(26, 4, 0.5)): stone((x, 1.4, r.uniform(1, 30)), r.uniform(0.4, 1.3), "#6a6064", i, stuff="rock")
        for i, (x, r) in enumerate(many(7, 8, 0.4)):
            L = r.uniform(8, 15); lathe([(1, 0), (0.95, 0.12), (0.66, 0.5), (0.3, 0.85), (0.02, 1.15)], "#c87a48", "satin", 60, rot(PI, 0, r.rand()), (x, 0.6, 33), L, 0.02, seed=i, sub=12, col=lambda P: mix("#7a4228", "#cc8250", np.clip(0.6 + 0.5 * np.sin(P[..., 2] * 42) ** 9 + fbm(P.reshape(-1, 3), 5, 3, i).reshape(P.shape[:2]), 0, 1))) if False else tube([(x, 0.6, 33), (x, 0.6, 33 - L * 0.4), (x + 0.2, 0.6, 33 - L * 0.8), (x + 0.1, 0.6, 33 - L * 1.2)], [L * 0.16, L * 0.14, L * 0.08, 0.03], "#b8683a", "#d89058", 26, "satin", 0.07, i)
    elif l == "mid":
        for i, (x, r) in enumerate(many(5, 6)): k = r.uniform(0.7, 1.2); tube([(x + 1.6 * np.sin(j * 0.9 + i), 1, -1 + j * 3.2) for j in range(10)], [k, k * 0.8, k * 0.95, k], "#4a3428", "#7a5a44", 26, "bark", 0.25, i); tube([(x, 0.6, 8), (x + 3, 0.4, 6), (x + 5, 0.3, 2), (x + 6, 0, -1)], [k * 0.5, k * 0.4, k * 0.15], "#4a3428", "#7a5a44", 16, "bark", 0.25, i)
        for i, (x, r) in enumerate(many(7, 9, 0.45)): h = r.uniform(2, 4.4); caps(x, -1.6, -0.3, h, ("#4a8a90", "#a0dcd4"), ("#7a8a90", "#c0d4d0"), i, glow=True); glow(x, h * 0.9, h * 0.8, "#7ad8d0", 0.35)
    else:
        for i, (x, r) in enumerate(many(9, 5, 0.45)): blob((x, 0, 0), (r.uniform(1.2, 2.6), 1, r.uniform(0.8, 1.9)), "#2c2228", "#6a5044", i, 0.2, 0.12, 1.4, "rock", 70)
        for i, (x, r) in enumerate(many(6, 11, 0.45)): caps(x, -1.2, 0, r.uniform(1.4, 2.8), ("#8a4434", "#c87a5c"), seed=i, spots="#e8dcc8")
@place("beanpole", sun=(-0.6, -0.8, 0.9), power=3.0, sky="#c8e0fa", air=("#a8d0ec", 0.34, 0.12, 0.0))
def beanpole(l):
    """Beanpole Climb: up among the clouds, the garden a patchwork far below."""
    if l == "far":
        hills(10, 5, 8, 2.6, PALE, 8, -1.4); [boxy(x, 5, -0.6, 5, 4, r.uniform(0.7, 1.4), (("#7a9a58", "#a8c078"), ("#a89458", "#d0bc80"), ("#6a8a6a", "#94b48a"))[i % 3], i, "leafy") for i, (x, r) in enumerate(many(9, 7))]
        for i, (x, r) in enumerate(many(5, 2, 0.4)): cloud(x, 0, r.uniform(8, 25), r.uniform(8, 13), seed=i * 9)
    elif l == "mid":
        for i, (x, r) in enumerate(many(3, 5, 0.3)):
            vine(x, 1, -1, 21, 0.85, ("#3a6234", "#86a856"), i * 5, 12, 4.6); [pod(x + (2.2 if j % 2 else -2.2), -0.6, 3 + j * 4, 4.4, a=(0.4 if j % 2 else -0.4), seed=j) for j in range(4)]
    else:
        for i, (x, r) in enumerate(many(6, 3, 0.4)): cloud(x, 0, -0.3, r.uniform(4, 7), ("#c4d0e4", "#ffffff"), i * 7)
@place("wheat", sun=(-0.8, -0.6, 0.5), power=3.0, warm="#ffd498", sky="#8a98a8", fill=0.6, air=("#a89a88", 0.38, 0.18, 0.02), low=("#d0b888", 2, 0.35))
def wheat(l):
    """Scarecrow Hill: ripe wheat before the storm, a barn and a windmill."""
    if l == "far":
        hills(6, 3, 14, 8, GOLD, 6, -2); mill(62, 4, 4.5, 15); barn(28, 3, 4.6, 8.5); [tree(x, 4, 3.4, 8, 3, BARK, ("#5a5a30", "#9a8a4a"), i) for i, x in enumerate((10, 41, 47, 80, 87))]
    elif l == "mid":
        dead(12, 1, 0.5, 13, ("#3a302c", "#6a5a50"), 3); hills(9, 6, 6, 3, GOLD, 1, -0.8)
        for x in (33, 54): tube([(x, 0, 0), (x, 0, 9)], [0.24], *BARK, 12, "bark", 0.2); tube([(x - 2.8, 0, 6.6), (x + 2.8, 0, 6.9)], [0.2], *BARK, 12, "bark", 0.2); lathe([(0.7, 0), (1.3, -2.6), (1.5, -3.4)], "#6a5a7a", "cloth", 40, None, (x, 0, 7), 1, 0.15, col=lambda P: mix("#4a4a5a", "#7a7284", np.clip(-P[..., 2] / 3, 0, 1))); [tube([(x + s * 0.6, 0, 6.7), (x + s * 2.6, 0, 6.5)], [0.6, 0.42], "#5a5266", "#7a7284", 16, "cloth", 0.15) for s in (-1, 1)]; blob((x, 0, 8), (0.95, 0.9, 1.0), "#a88a58", "#e0c890", 4, 0.06, 0.05, stuff="cloth", n=60); lathe([(2.0, 0), (1.9, 0.1), (0.95, 0.25), (0.8, 0.9), (0.1, 1.9)], "#5a4434", "cloth", 40, rot(0, 0.12), (x, 0, 8.5), 1, 0.1)
        for i, (x, r) in enumerate(many(20, 9, 0.45)): reeds(x, -1.6, -0.5, r.uniform(2.4, 4), ("#8a6a34", "#e0c078"), i, 26, 2)
    else:
        for i, (x, r) in enumerate(many(26, 4, 0.45)): reeds(x, 0, -0.4, r.uniform(2.2, 4.2), ("#7a5a2c", "#e8c880"), i, 28, 1.4)
@place("pond", sun=(-0.5, -0.8, 0.9), power=2.8, sky="#b8dce0", air=("#a8d0cc", 0.44, 0.2, 0.04), low=("#d0ece4", 2.4, 0.5))
def pond(l):
    """The Water Butt: old barrels, willows and bulrushes by the pond."""
    if l == "far":
        hills(8, 4, 11, 8, PALE, 10, -2); sea(0, ("#3a6a6c", "#8cb8b0"))
        for i, (x, r) in enumerate(many(5, 6)):
            trunk(x, 5, -1, 14, 1.3, 0.8, *BARK, i, 0.05, 2); crown(x + 0.7, 5, 15, 5.4, 3.4, "#4a7a48", "#a4c078", i)
            for j in range(16): a = x + 0.7 + (j / 15 - 0.5) * 11; b = r.uniform(4, 10); tube([(a, 2.4, 15), (a + 0.2, 2.2, 15 - b * 0.6), (a, 2.2, 15 - b)], [0.55, 0.42, 0.08], "#4a7a48", "#94b468", 10, "leafy", 0.3, j)
    elif l == "mid":
        for x, s in ((13, 1.0), (45, 0.8)):
            for a in (-2.4, 2.4): tube([(x + a * s, 1, -1), (x + a * 0.85 * s, 1, 5 * s)], [0.32 * s], *WOOD, 12, "bark", 0.15)
            lathe([(2.6, 0), (3.1, 2.2), (3.2, 3.6), (3.1, 5), (2.7, 7.2)], "#8a6040", "bark", 100, None, (x, 1, 5 * s), s, 0.02, 24, 0.02, 1, 10, col=lambda P: mix(*WOOD, np.clip(0.5 + 0.5 * np.sin(np.arctan2(P[..., 1], P[..., 0]) * 24) + fbm(P.reshape(-1, 3), 1.5, 3, 2).reshape(P.shape[:2]), 0, 1))); [lathe([(1, -0.18), (1.03, -0.16), (1.03, 0.16), (1, 0.18)], "#6a6a6c", "metal", 90, None, (x, 1, (5 + z) * s), r * s) for z, r in ((1.2, 2.98), (5.9, 3.02))]
        for i, (x, r) in enumerate(many(13, 5, 0.45)): h = r.uniform(4, 8); reeds(x, 0, -0.5, h, ("#3f6a44", "#94b470"), i, 14, 1.6); [(lambda a, b: (tube([(a, -0.4, 0), (a + 0.1, -0.4, b)], [0.07], "#6a8a4a"), tube([(a + 0.1, -0.4, b), (a + 0.12, -0.4, b + 1.2)], [0.2, 0.26, 0.2], "#5a3a28", "#7a5238", 12, "cloth")))(x + r.uniform(-1.4, 1.4), h * r.uniform(0.6, 0.95)) for _ in range(3)]
    else:
        sea(0.1, ("#2f5a5e", "#7aa8a0"), y0=-3, y1=3, wave=0.05)
        for i, (x, r) in enumerate(many(8, 5, 0.45)): lathe([(0, 0.05), (0.7, 0.03), (1, 0.1), (0.98, 0.02)], "#6a9a5a", "satin", 40, None, (x, -1, 0.3), r.uniform(1.2, 2.2)); reeds(x + 2, 0.6, 0, r.uniform(2, 5), ("#3f6a44", "#94b470"), i, 12, 1.2)
        for i, (x, r) in enumerate(many(4, 8, 0.4)): [put("satin", *(lambda q: (q[0], q[1]))(leaf(0.9, 0.24, 0.5, 0.5, 0, 0, j, "#d88aa0", "#f8e0e4", "#fff4f0")), rot(-0.4, 0, 0) @ rot(0, (j - 3) * 0.42, 0), (x, -1.3, 0.45)) for j in range(7)]
@place("heap", room=True, sun=(-0.35, -0.7, 1.0), power=2.6, warm="#fff2cc", sky="#a8d0b8", fill=0.75, air=("#4f8876", 0.40, 0.18, 0.02), low=("#a8d4b0", 4, 0.45), sat=0.95)
def heap(l):
    """The Compost Heap: an old wood, mossy and dim, with toadstools as tall as houses."""
    if l == "far":
        back(-1, 33, "#8cc0a0", "#6aa48c", "#2f5a4c", y=16)
        for i, (x, r) in enumerate(many(9, 13)): trunk(x, 12, -2, 30, r.uniform(0.7, 1.2), 0.6, "#4a7468", "#6a9484", i, r.uniform(-0.05, 0.05))
        for i, (x, r) in enumerate(many(5, 3, 0.25)): w = r.uniform(5.5, 7); trunk(x, 5, -2, 24, w * 0.24, w * 0.15, *BARK, i, r.uniform(-0.04, 0.04), 2); crown(x, 5, r.uniform(20, 24), w * 1.25, w * 0.9, "#1f4a3a", "#6a9c68", i, 11)
        for i, (x, r) in enumerate(many(9, 23, 0.4)): crown(x, 4, r.uniform(28, 33), 5, 3.4, "#1a4034", "#4f8458", i + 50, 6)
        hills(8, 4, 8, 4.5, ("#2a5a42", "#6a9a5c"), 4, -1)
    elif l == "mid":
        for i, (x, r) in enumerate(many(3, 8)): trunk(x, 2, -1, 27, 1.7, 1.2, *BARK, i + 4, r.uniform(-0.05, 0.05), 2); crown(x, 2, 23, 6.5, 4.4, *LEAF, i + 20, 10); [rope((x + a, 1, 20), (x + a + 5, 1, 21), r.uniform(1, 3), 0.12, "#4a6a40") for a in (-5, 1)]
        for i, (x, r) in enumerate(many(6, 12, 0.45)): caps(x, -2, -0.5, r.uniform(3, 7), (("#7a3428", "#c06a48"), ("#8a6a34", "#d0aa62"))[i % 2], seed=i, spots="#f0e4c8", lean=r.uniform(-0.3, 0.3))
        hills(8, 5, 5, 2.4, DEEP, -1, -0.8)
    else:
        for i, (x, r) in enumerate(many(8, 6)): bush(x, 0.6, -0.4, r.uniform(1.5, 2.5), DEEP if i % 2 else LEAF, i)
        for i, (x, r) in enumerate(many(7, 7)): reeds(x, -1.4, -0.3, r.uniform(1.6, 3.4), LEAF, i)
        for i, (x, r) in enumerate(many(5, 17, 0.45)): caps(x, -1.6, -0.2, r.uniform(1.2, 2.6), ("#7a3428", "#c06a48"), seed=i, spots="#f0e4c8")
@place("potshed", room=True, sun=(-0.7, -0.8, 0.6), power=2.2, warm="#ffd8a4", sky="#a8947c", fill=0.6, air=("#5a4034", 0.26, 0.1, 0.0), low=("#3a2820", 3, 0.4))
def potshed(l):
    """Potting Shed Castle: planks, dusty sun through the windows, pots on every shelf."""
    if l == "far":
        face(0, 32, ("#4a3024", "#7f5a3e", "#5a4a3c"), 3, 3, 8, "plank", 1.2)
        for x in (10, 32, 54): boxy(x, 2.6, 8.4, 9, 0.6, 9.4, ("#4a3226", "#7a5840"), 1, "bark"); u, v = np.meshgrid(np.linspace(-1, 1, 5), np.linspace(0, 1, 5)); put("glow", np.stack([x + u * 3.8, 2.2 + 0 * u, 9.2 + v * 7.8], -1), mix("#d8c890", "#a8c4c4", v)); [boxy(x + a, 2, 9.2, 0.3, 0.3, 7.8, ("#4a3226", "#7a5840"), 1, "bark") for a in (-1.3, 1.3)]; boxy(x, 2, 12.8, 7.8, 0.3, 0.3, ("#4a3226", "#7a5840"), 1, "bark"); glow(x, 13, 8, "#ffe0a0", 0.4)
        for i, (x, z) in enumerate(((21, 9), (43, 10), (21, 15), (43, 16), (64, 10), (21, 21.5), (43, 22), (64, 18))): shelf(x, 1.6, z, 9.5, i)
        boxy(32, 2, 26, 66, 1.4, 1.5, WOOD, 3, "bark"); boxy(32, 2, 1.5, 66, 1, 1, WOOD, 3, "bark")
    elif l == "mid":
        for x in (7, 31): boxy(x, 1, -1, 1.7, 1.7, 28, WOOD, 2, "bark"); [tube([(x, 0.8, 14), (x + s * 5, 0.8, 20.5)], [0.6], *WOOD, 6, "bark", 0.05) for s in (-1, 1)]
        boxy(24, 1, 20.4, 50, 1.6, 1.6, WOOD, 5, "bark")
        for x in (18, 42): lampshade(x, 0, 21, 14.5, ("#3f5a54", "#7f9f94"), 1.7); glow(x, 14, 5.5, "#ffdc90", 0.5)
        for i, x in enumerate((13, 24, 37)): tube([(x, 0, 20.4), (x, 0, 13)], [0.16], *WOOD, 8, "bark"); (lathe([(0, 0), (0.9, 0.2), (1.1, 1.6), (0.9, 2.2)], "#8a8a88", "metal", 30, rot(0, PI), (x, 0, 13.6)) if i % 2 else boxy(x, 0, 10.8, 2, 0.4, 2.4, ("#5a5a5c", "#9a9a98"), 1, "metal"))
    else:
        for i, (x, r) in enumerate(many(8, 6, 0.4)):
            q = r.uniform(1.2, 2.2); c = (("#7a4430", "#b87858"), ("#6a5a48", "#a89478"))[i % 2]; lathe([(0.62, 0), (0.82, 1.2), (0.98, 1.22), (0.98, 1.55), (0.84, 1.57)], c[1], "satin", 60, None, (x, 0, -0.1), q, 0.02, col=lambda P: mix(*c, np.clip(0.3 + P[..., 2] / 2 + fbm(P.reshape(-1, 3), 1.6, 3, i).reshape(P.shape[:2]), 0, 1))); (bush(x, 0, q * 1.5, q * 1.0, LEAF, i, 4) if i % 3 else None)
_c = dict(far=(16, 8, 512), mid=(16, 8, 512), near=(16, 8, 512))
@place("clouds", size=_c, sun=(-0.5, -0.5, 1.3), power=3.0, warm="#ffffff", sky="#dce8f8", air=("#ffffff", 0.12, 0.12, 0.12))
def clouds(l):
    """Three clouds for the open sky; every place gives them its own colour."""
    cloud(8, 0, 1.4, dict(far=8, mid=6.6, near=7.2)[l], ("#c4d0e0", "#ffffff"), dict(far=3, mid=14, near=27)[l], dict(far=9, mid=6, near=7)[l], dict(far=0.5, mid=0.8, near=0.35)[l])
