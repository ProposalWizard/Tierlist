# World 2, Ember Mountain. Black rock, warm light from below; no two levels the same hour or the same stone.
ASH = ("#241f22", "#5a4e4c", "#7a4a3a"); RED = ("#5a2c24", "#a8644a", "#c88a5c"); LAVA = ("#ffc860", "#ff6a24")
@place("shore", sun=(-0.6, -0.7, 0.7), power=2.8, warm="#ffd8b0", sky="#a89a98", fill=0.65, air=("#7a6462", 0.34, 0.16, 0.0), low=("#d8703a", 2.2, 0.55))
def shore(l):
    """Cinder Shore: a black beach under a smoking mountain."""
    if l == "far":
        mountain(48, 8, -1, 20, 27, ("#2c2628", "#6a5a54"), 3, crater=0.2, lava=LAVA); glow(48, 27, 8, "#ff8a40", 0.5); [cloud(48 + i * 2.4, 9, 27 + i * 2.2, 5 + i * 1.6, ("#4a4042", "#8a7470"), i * 5) for i in range(3)]
        mountain(12, 14, -1, 14, 14, ("#3a3234", "#7a6a64"), 5); mountain(82, 14, -1, 16, 17, ("#3a3234", "#7a6a64"), 8); mountain(30, 16, -1, 11, 10, ("#3a3234", "#7a6a64"), 9)
    elif l == "mid":
        for i, (x, r) in enumerate(many(8, 3, 0.45)): cliff(x, 2, -1.5, r.uniform(1.6, 3.4), r.uniform(4, 11), ASH, i, 5, taper=0.35)
        hills(8, 5, 5, 2.4, ("#2a2426", "#5a4c48"), 0, -1, "rock", 0.1)
    else:
        for i, (x, r) in enumerate(many(16, 6, 0.45)): blob((x, r.uniform(-1, 1), 0), (r.uniform(1, 2.2), 1, r.uniform(0.7, 2)), "#1e1a1e", "#5a4e4c", i, 0.24, 0.16, 1.4, "rock", 80)
@place("terrace", sun=(-0.5, -0.8, 1.0), power=3.0, warm="#fff0d8", sky="#c0d4d8", air=("#c8d4d0", 0.42, 0.2, 0.04), low=("#e8f0e8", 3, 0.6))
def terrace(l):
    """Geyser Field: pale steps of stone full of blue water, and steam."""
    PALE_ = ("#9a8a74", "#e4d8bc", "#c89a68")
    def steps(x, y, w, n, k):
        for i in range(n): q = w * (1 - i / n * 0.8); cliff(x + (i % 2 - 0.5) * w * 0.12, y + i * 0.8, -1, q, 1 + (i + 1) * k, PALE_, i, 2 + i, taper=-0.06, chop=0.1, depth=q * 0.5, lobes=0.0); lathe([(0, 0.02), (0.95, 0.02), (1.0, 0.1)], "#4a9a9c", "water", 50, None, (x + (i % 2 - 0.5) * w * 0.12, y + i * 0.8, (i + 1) * k + 0.1), q * 0.9)
    if l == "far":
        mountain(20, 14, -1, 20, 16, ("#7a6a64", "#b8a494"), 3, "#f0ece0", 0.7); mountain(70, 14, -1, 24, 19, ("#7a6a64", "#b8a494"), 6, "#f0ece0", 0.7); [steps(x, 3, 9, 5, 1.8) for x in (10, 44, 80)]
        for i, x in enumerate((29, 62)): [blob((x + np.sin(j * 1.9 + i) * (0.6 + j * 0.13), 6 - 0.1 * (j % 3), 2 + j * 1.5), 1.2 + j * 0.17, "#b8c8cc", "#ffffff", i * 9 + j, 0.08, 0.04, 1.3, "snow", 70) for j in range(15)]
    elif l == "mid":
        [steps(x, 1, r.uniform(3, 5), r.randint(3, 6), 1.2) for i, (x, r) in enumerate(many(6, 4, 0.35))]
    else:
        for i, (x, r) in enumerate(many(9, 6, 0.4)): q = r.uniform(1.4, 2.8); cliff(x, 0, -0.5, q, r.uniform(0.9, 1.8), PALE_, i, 3, taper=-0.05, chop=0.13, lobes=0.2); reeds(x + q, -0.6, -0.2, 1.8, ("#a8783a", "#e0b868"), i, 10, 0.8)
@place("canyon", sun=(-0.7, -0.7, 0.9), power=3.4, warm="#ffe4bc", sky="#a8c8e0", air=("#d8b8a0", 0.40, 0.18, 0.02))
def canyon(l):
    """Boulder Run: red cliffs, stone arches and an old mine railway."""
    if l == "far":
        for i, (x, r) in enumerate(many(7, 5, 0.35)): cliff(x, 6 + i % 2 * 4, -2, r.uniform(4, 7.5), r.uniform(12, 24), RED, i, 9, taper=0.1)
    elif l == "mid":
        for i, (x, r) in enumerate(many(5, 9, 0.35)): h = r.uniform(5, 12); cliff(x, 1.5, -1, r.uniform(1.8, 3.2), h, RED, i + 9, 7, taper=0.12)
        for x in (19, 46):
            for k in range(6): X = x + k * 2.6 - 6; [tube([(X + s * 0.9, 0, -1), (X + s * 0.35, 0, 5.4)], [0.16], "#5a4030", "#8a6a4c", 8, "bark") for s in (-1, 1)]; boxy(X, 0, 2.2, 1.4, 0.3, 0.2, ("#5a4030", "#8a6a4c"), k, "bark"); tube([(X, 0.1, 0), (X + 2.6, 0.1, 5)], [0.11], "#5a4030", None, 6, "bark")
            boxy(x + 0.5, 0, 5.4, 17, 1, 0.3, ("#5a4030", "#8a6a4c"), 3, "bark"); boxy(x + 0.5, -0.4, 5.7, 17, 0.14, 0.16, ("#6a6664", "#a09a94"), 1, "metal")
    else:
        for i, (x, r) in enumerate(many(12, 6, 0.45)): blob((x, r.uniform(-0.6, 1), 0), (r.uniform(0.9, 2.3), 1, r.uniform(0.7, 2)), "#5a3028", "#c0785a", i, 0.24, 0.14, 1.4, "rock", 80)
        for i, (x, r) in enumerate(many(6, 8, 0.45)): h = r.uniform(1.6, 3.2); tube([(x, -1, -0.3), (x, -1, h)], [0.34, 0.36, 0.3, 0.05], "#4a6a48", "#8aa474", 16, "leafy", 0.05); tube([(x, -1, h * 0.4), (x + 0.8, -1, h * 0.45), (x + 0.85, -1, h * 0.8)], [0.22, 0.24, 0.05], "#4a6a48", "#8aa474", 14, "leafy", 0.05)
@place("gorge", sun=(-0.4, -0.7, 0.6), power=2.6, warm="#ffb878", sky="#a07a5a", fill=0.7, air=("#b8805a", 0.32, 0.14, 0.0), low=("#ff9a4a", 3, 0.5), sat=0.95)
def gorge(l):
    """Firewind Gorge: a burnt wood in a narrow valley, the sky full of sparks."""
    if l == "far":
        for i, (x, r) in enumerate(many(5, 5, 0.3)): cliff(x, 9, -2, r.uniform(6, 9), r.uniform(14, 28), ("#3a2a28", "#7a5a4c", "#5a3a30"), i, 11, taper=0.16)
        [dead(x, 3, -1, r.uniform(11, 17), ("#2a2020", "#5a4640"), i) for i, (x, r) in enumerate(many(8, 9, 0.45))]
    elif l == "mid":
        [dead(x, 1, -1, r.uniform(9, 16), ("#1e1818", "#4a3a34"), i + 20) for i, (x, r) in enumerate(many(7, 4, 0.45))]; hills(8, 5, 5, 2.4, ("#2a2022", "#5a4640"), 0, -1, "rock", 0.12)
    else:
        for i, (x, r) in enumerate(many(9, 4, 0.45)): blob((x, 0.4, 0), (r.uniform(1, 2.2), 1, r.uniform(0.6, 1.3)), "#1e181a", "#4a3a36", i, 0.24, 0.14, 1.4, "rock", 70); tube([(x + 2, 0, -0.3), (x + 2.1, 0, r.uniform(1, 2.6))], [0.45, 0.4, 0.3], "#1e1818", "#4a3a34", 14, "bark", 0.3, i)
        for i, (x, r) in enumerate(many(7, 14, 0.45)): glow(x, 0.2, 1.4, "#ff7a30", 0.6)
@place("shaft", room=True, sun=(-0.4, -0.9, 0.7), power=2.4, warm="#e8e4ff", sky="#6a7a9a", fill=0.6, air=("#3a4460", 0.28, 0.1, 0.0), low=("#5a7a9a", 4, 0.4))
def shaft(l):
    """The Crystal Shaft: split grey rock, and one green light a long way in."""
    if l == "far":
        face(0, 32, ("#22242e", "#565a68", "#3a4a54"), 4, 3, 9, "facet", 1.6, hole=lambda x, z: np.minimum(np.hypot((x - 20) / 6.5, (z - 13) / 9.5) - 1 + 0.12 * np.sin(np.arctan2(z - 13, x - 20) * 7), np.hypot((x - 50) / 5, (z - 17) / 7) - 1 + 0.14 * np.sin(np.arctan2(z - 17, x - 50) * 6 + 1)) * 4)
        back(0, 32, "#8ad0bc", "#4a948c", "#2a4a5a", y=18); glow(20, 12, 9, "#a0f0d8", 0.35); glow(50, 17, 7, "#a0f0d8", 0.3); [cliff(x, 9, -2, w, h, ("#2a3a44", "#5a7a7c"), i, 6, taper=0.4) for i, (x, w, h) in enumerate(((15, 2, 9), (24, 2.6, 13), (47, 1.6, 15), (53, 2.0, 12)))]
    elif l == "mid":
        for i, (x, r) in enumerate(many(6, 7, 0.4)): h = r.uniform(3.4, 7.5); gem(x, 0, -0.4, h, (("#3a5a8a", "#a8d0f0"), ("#6a4a84", "#d0b0e8"))[i % 2], i, 7); glow(x, h * 0.6, h * 0.7, ("#8ac8ff", "#c8a0ff")[i % 2], 0.3)
        hangs(12, 3, 3, 9, 26, ("#22242e", "#565a68")); [cliff(x, 1.5, -1, 2, r.uniform(3, 6), ("#262832", "#5a5e6c"), i, 5, taper=0.35) for i, (x, r) in enumerate(many(5, 5, 0.4))]
    else:
        for i, (x, r) in enumerate(many(9, 6, 0.45)): blob((x, 0.4, 0), (r.uniform(1.2, 2.4), 1, r.uniform(0.7, 1.8)), "#20222c", "#5a5e6c", i, 0.3, 0.14, 1.5, "rock", 80)
        [gem(x, -0.8, -0.2, r.uniform(1.4, 2.8), ("#3a5a8a", "#a8d0f0"), i, 5) for i, (x, r) in enumerate(many(5, 12, 0.45))]
@place("darkgem", room=True, sun=(-0.3, -0.9, 0.7), power=1.2, warm="#b8c4ff", sky="#4a4a7a", fill=0.4, air=("#1a1a30", 0.3, 0.12, 0.0), low=("#6a3a8a", 3, 0.35))
def darkgem(l):
    """The Dark Crystals: nearly black, lit only by what grows there."""
    if l == "far":
        face(0, 32, ("#161624", "#3a3a56", "#2a2a44"), 9, 3, 8, "cave", 2.0)
        for i, (x, r) in enumerate(many(7, 5, 0.4)): h = r.uniform(4, 9); z = r.uniform(0, 18); gem(x, 1, z, h, ("#6a2a7a", "#f09ae0") if i % 3 else ("#1f6a7a", "#8af0e8"), i, 7, "glow"); glow(x, z + h * 0.6, h, "#c060d8" if i % 3 else "#40c8d0", 0.45)
    elif l == "mid":
        for i, (x, r) in enumerate(many(5, 7, 0.4)): tube([(x, 1, -1), (x + 0.8, 1, 8), (x - 0.4, 1, 17), (x + 0.4, 1, 28)], [2.0, 0.9, 1.0, 2.4], "#1c1c2c", "#3e3e58", 30, "rock", 0.3, i)
        for i, (x, r) in enumerate(many(6, 8, 0.45)): h = r.uniform(2, 5); caps(x, -1.2, -0.3, h, ("#2a8a8c", "#a0fff0"), ("#3a5a6a", "#8ac0c4"), i, glow=True, lean=r.uniform(-0.3, 0.3)); glow(x, h * 0.9, h, "#40e0d0", 0.4)
    else:
        for i, (x, r) in enumerate(many(9, 6, 0.45)): blob((x, 0.4, 0), (r.uniform(1.2, 2.4), 1, r.uniform(0.7, 1.6)), "#141420", "#38384e", i, 0.28, 0.14, 1.5, "rock", 70)
        for i, (x, r) in enumerate(many(5, 12, 0.45)): gem(x, -0.8, -0.2, r.uniform(1.2, 2.4), ("#6a2a7a", "#f09ae0"), i, 5, "glow"); glow(x, 1, 2, "#c060d8", 0.4)
@place("islets", sun=(-0.5, -0.6, 0.5), power=2.4, warm="#ffc89a", sky="#5a7468", fill=0.6, air=("#4a5a50", 0.42, 0.18, 0.0), low=("#ff8a3a", 4, 0.7), sat=0.95)
def islets(l):
    """The Swinging Rocks: broken islands hung over a lake of fire, under a green sky."""
    def isle_(x, y, z, w, i): lathe([(1.0, 0.1), (1.02, 0), (0.86, -0.3), (0.5, -0.75), (0.16, -1.1), (0.0, -1.3)], "#6a5a54", "rock", 90, None, (x, y, z), w, 0.3, seed=i, sub=12, col=lambda P: mix("#241e20", "#7a6258", np.clip(0.75 + P[..., 2] * 0.5 + 1.2 * fbm(P.reshape(-1, 3), 2.2, 4, i).reshape(P.shape[:2]), 0, 1))); blob((x, y, z), (w * 1.0, w * 0.7, 0.35), "#3a3230", "#8a7466", i, 0.1, 0.1, 2, "rock", 80); [chain(x + s * w * 0.6, y, z, 36, 0.3) for s in (-1, 1)]
    if l == "far":
        mountain(24, 14, -1, 16, 18, ("#2a2c2a", "#5a5a50"), 3, crater=0.16, lava=LAVA); glow(24, 18, 6, "#ff8a40", 0.5); mountain(74, 16, -1, 22, 13, ("#2a2c2a", "#5a5a50"), 7); [isle_(x, 4, r.uniform(9, 22), r.uniform(3, 5.4), i) for i, (x, r) in enumerate(many(6, 5, 0.4))]
    elif l == "mid": [isle_(x, 0, r.uniform(4.5, 11), r.uniform(1.8, 3.2), i + 9) for i, (x, r) in enumerate(many(6, 4, 0.4))]; [cliff(x, 1, -1, r.uniform(1.2, 2.2), r.uniform(2, 5), ASH, i, 5, taper=0.5) for i, (x, r) in enumerate(many(7, 6, 0.45))]
    else: [cliff(x, 0, -1, r.uniform(0.9, 1.8), r.uniform(1.8, 3.6), ASH, i, 4, taper=0.55) for i, (x, r) in enumerate(many(11, 6, 0.45))]
@place("summit", sun=(-0.8, -0.6, 0.4), power=3.2, warm="#ffb890", sky="#8a86b0", fill=0.7, air=("#b08a98", 0.38, 0.14, 0.0), low=("#ffc8a8", 3.4, 0.7))
def summit(l):
    """Pilfer's Peak: a fallen temple above the clouds, at sunset."""
    ST = ("#6a5a5c", "#c0aca0")
    if l == "far":
        mountain(14, 12, -2, 17, 18, ("#4a4050", "#8a7478"), 3); mountain(66, 12, -2, 20, 25, ("#4a4050", "#8a7478"), 5, "#e8c8b8", 0.75); [cloud(x, 3, r.uniform(-1, 3), r.uniform(9, 14), ("#a88494", "#ffd8c4"), i * 3) for i, (x, r) in enumerate(many(7, 5, 0.4))]
    elif l == "mid":
        for x in (10, 41): [boxy(x, 1, -1 + i * 0.8, 17 - i * 1.4, 6, 0.85, ST, i) for i in range(3)]; [column(x + (k - 2) * 2.9, 0, 1.4, 8, 0.62, ST, k, broken=k in (1, 3)) for k in range(5)]; boxy(x + 2.9, 0, 10.2, 7.6, 2, 1.1, ST, 3)
        [cloud(x, -1, -0.6, r.uniform(4, 6), ("#b08c9c", "#ffe0d0"), i * 7) for i, (x, r) in enumerate(many(4, 9, 0.4))]
    else:
        for i, (x, r) in enumerate(many(7, 6, 0.4)): (column(x, 0, -0.4, r.uniform(1.6, 3), 0.55, ST, i, broken=True) if i % 2 else boxy(x, 0, -0.3, r.uniform(1.2, 2.4), 1.2, r.uniform(0.8, 1.4), ST, i)); cloud(x + 3, -0.8, -0.6, r.uniform(2.6, 4), ("#b08c9c", "#ffe0d0"), i * 5)
