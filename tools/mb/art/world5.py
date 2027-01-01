# World 5, the fair: dusk, lamps and big rooms full of noise.
WOOD5 = ("#3a2a38", "#7a5a58"); GOLD = ("#7a5428", "#e0b060"); RED5 = ("#5a1c2c", "#b04450"); CREAM = "#e8d8b8"; NIGHT = dict(sun=(-0.4, -0.8, 0.8), power=1.7, warm="#b8c4f0", sky="#5a6090", fill=0.7)
def stall(x, y, z, w, a, b, seed=0):
    boxy(x, y, z, w, 2, w * 0.42, WOOD5, seed, "bark"); [tube([(x + s * w * 0.46, y - 1.1, z), (x + s * w * 0.46, y - 1.1, z + w * 0.95)], [0.12], "#8a6a58", None, 8, "bark") for s in (-1, 1)]; boxy(x, y - 0.2, z + w * 0.44, w * 0.9, 1.4, w * 0.4, ("#e0a050", "#ffd890"), seed, "glow")
    u, v = np.meshgrid(np.linspace(0, 1, 80), np.linspace(0, 1, 12)); k = np.floor(u * 8) % 2; put("cloth", np.stack([x + (u - 0.5) * w * 1.16, y - 1.6 + v * 1.8, z + w * 0.8 + v * w * 0.24 - (v < 0.05) * 0.18 * np.abs(np.sin(u * 8 * PI))], -1), np.where(k[..., None] > 0, rgb(a), rgb(b))); glow(x, z + w * 0.6, w * 0.7, "#ffc870", 0.45)
    for i in range(4): bulb(x - w * 0.36 + i * w * 0.24, y - 1.0, z + w * 0.5, 0.22 * w / 4, ("#c04858", "#e0b050", "#5a90b0")[(i + seed) % 3], "gloss")
def strings(y, z, n, sag, seed=0, c="#ffd890"):
    W = Q.SPAN[0]; s = W / n
    for i in range(n):
        P = rope((i * s, y, z), ((i + 1) * s, y, z), sag, 0.05, "#2a2230"); m = 9
        for j in range(m): t = (j + 0.5) / m; X, Z = i * s + t * s, z - sag * 4 * t * (1 - t) - 0.2; bulb(X, y, Z, 0.17, c); glow(X, Z, 0.7, c, 0.4)
def post(x, y, z, h, s=1): tube([(x, y, z), (x, y, z + h)], [0.16 * s, 0.1 * s], "#2a2a38", "#5a5668", 12, "iron"); lathe([(0.3, 0), (0.55, 0.9), (0.3, 1.0), (0.0, 1.3)], "#ffdc90", "glow", 20, None, (x, y, z + h), s); glow(x, z + h + 0.5 * s, 3.2 * s, "#ffcc78", 0.55)
@place("lane", air=("#3a3f6a", 0.42, 0.18, 0.0), low=("#a06a80", 4, 0.45), **NIGHT)
def lane(l):
    """Lantern Lane: crooked houses, stalls and paper lanterns."""
    if l == "far":
        for i, (x, r) in enumerate(many(11, 5, 0.35)): house(x, 9 - i % 3 * 2, -1, r.uniform(6, 9), r.uniform(6, 12), ("#4a4260", "#8a7a94"), ("#3a3050", "#6a5a7a"), i, "#ffcc78")
        tower(47, 12, -1, 2.4, 20, ("#4a4464", "#8a809c"), ("#5a3a50", "#96687a"), 3)
    elif l == "mid":
        for i, (x, r) in enumerate(many(6, 7, 0.25)): stall(x, 0, -0.6, r.uniform(4.6, 6), ("#a03c48", "#3f6a80", "#a87a3a")[i % 3], CREAM, i)
        strings(-1, 12.5, 5, 0.5)
        for i in range(10): x = 3.2 + i * 6.4; c = ("#d86a50", "#e0a850", "#6aa0a0")[i % 3]; lathe([(0.3, 0), (0.95, 0.4), (1.0, 0.9), (0.95, 1.4), (0.3, 1.8)], c, "glow", 30, None, (x, -1.2, 8.6 + 0.5 * (i % 2)), 0.75, col=lambda P: mix(c, "#ffe0a0", np.clip(0.5 + 0.5 * np.cos(np.arctan2(P[..., 1], P[..., 0]) * 9), 0, 1) * 0.35)); tube([(x, -1.2, 10), (x, -1.2, 11.8)], [0.04], "#2a2230"); glow(x, 9.4, 2, c, 0.35)
    else:
        for i in range(21): boxy(i * 2 + 1, 0, -0.3, 0.24, 0.24, 2.0, ("#2a2a3a", "#6a6680"), i, "iron"); bulb(i * 2 + 1, 0, 1.9, 0.24, "#8a86a0", "iron")
        [boxy(21, 0, z, 43, 0.14, 0.14, ("#2a2a3a", "#6a6680"), 2, "iron") for z in (0.5, 1.4)]; [post(x, 0.4, -0.3, 4.6) for x in (7, 21, 35)]
@place("bigwheel", sun=(-0.8, -0.6, 0.35), power=2.8, warm="#ffb088", sky="#8a80b0", fill=0.75, air=("#b88a9a", 0.36, 0.14, 0.0), low=("#ffc09a", 4, 0.5))
def bigwheel(l):
    """The Big Wheel: the whole fair from above, at sunset."""
    if l == "far":
        hills(6, 3, 14, 7, ("#5a4a70", "#9a7a90"), 14, -2, "rock", 0.02); wheel(24, 6, 16, 11, ("#7a5060", "#e0b0a0"), ("#c05860", "#e0b060", "#5a90a0"), 14); [marquee(x, 3 + i % 2, -1, r_, h, *cc, i) for i, (x, r_, h, cc) in enumerate(((46, 6, 13, ("#a84450", CREAM)), (62, 5, 10, ("#4a7a88", CREAM)), (76, 6.5, 14, ("#b0803a", CREAM)), (90, 4.6, 9, ("#7a4a70", CREAM)), (8, 5, 10, ("#a84450", CREAM))))]
    elif l == "mid":
        [marquee(x, 1, -1, r.uniform(2.6, 3.6), r.uniform(5, 7.5), ("#a84450", "#3f7080", "#b0803a", "#6a4470")[i % 4], CREAM, i) for i, (x, r) in enumerate(many(7, 8, 0.3))]; strings(-2.6, 7.4, 6, 0.5); [crown(x, 1.6, 1.6, 3, 2.6, "#3a4a58", "#8a8478", i, 7) for i, (x, r) in enumerate(many(5, 12, 0.4))]
    else: [bush(x, 0.6, -0.4, r.uniform(1.4, 2.3), ("#3a4450", "#8a8470"), i) for i, (x, r) in enumerate(many(9, 6, 0.45))]; [post(x, 0.2, -0.3, 4.2) for x in (10, 31)]
@place("bigtop", room=True, sun=(-0.4, -0.9, 0.9), power=2.0, warm="#ffe0b8", sky="#a07a80", fill=0.6, air=("#5a2a38", 0.24, 0.08, 0.0), low=("#3a1c2c", 4, 0.4))
def bigtop(l):
    """The Big Top: inside the great tent, spotlights and empty benches."""
    if l == "far":
        u, v = np.meshgrid(np.linspace(0, 1, 900), np.linspace(0, 1, 60)); f = np.cos(u * 32 * PI); put("cloth", np.stack([u * 64, 6 + 0.7 * np.abs(np.sin(u * 16 * PI)) - v * 1.5, v * 33], -1), mix("#7a2834", "#c8a888", smooth(-0.08, 0.08, f)) * (0.55 + 0.45 * np.abs(np.sin(u * 32 * PI)))[..., None])
        for i in range(5): boxy(32, 4.4 - i * 0.9, -1, 66, 0.9, 6.4 - i * 1.1, ("#4a3030", "#8a6050"), i, "bark")
        for x, c in ((14, "#ffe8b0"), (46, "#ffd0a0")): [glow(x + (j - 7) * 0.35, 31 - j * 1.7, 1.6 + j * 0.24, c, 0.17) for j in range(17)]
    elif l == "mid":
        for x in (8, 32): tube([(x, 1, -1), (x, 1, 27)], [0.75], "#c8a878", None, 30, "satin", col=None) if False else lathe([(0.8, 0), (0.75, 28)], CREAM, "satin", 40, None, (x, 1, -1), 1, sub=60, col=lambda P: np.where((np.sin(np.arctan2(P[..., 1], P[..., 0]) + P[..., 2] * 1.6) > 0)[..., None], rgb("#a04048"), rgb("#dcc8a4")))
        for i in range(4): x = 6 + i * 12; tube([(x - 1.6, 0, 26), (x - 1.4, 0, 15)], [0.05], "#c8b898"); tube([(x + 1.6, 0, 26), (x + 1.4, 0, 15)], [0.05], "#c8b898"); tube([(x - 1.6, 0, 15), (x + 1.6, 0, 15)], [0.13], *GOLD, 10, "metal")
        strings(-0.6, 20, 4, 0.9)
    else:
        for i in range(8): x = i * 4.25 + 2; boxy(x, 0, -0.3, 4.0, 1.1, 1.5, RED5, i, "satin"); boxy(x, 0, 1.2, 4.25, 1.4, 0.24, GOLD, i, "satin"); lathe([(0, 0.3), (0.6, 0.2), (0.7, 0)], "#e0b060", "gloss", 24, rot(PI / 2), (x, -0.6, 0.5), 0.6)
@place("dodgems", room=True, sun=(-0.5, -0.8, 1.0), power=2.0, warm="#e8e8ff", sky="#7a90a8", fill=0.65, air=("#34465a", 0.24, 0.08, 0.0), low=("#26344a", 3, 0.4))
def dodgems(l):
    """Dodgems: a tin hall, painted panels and hundreds of bulbs."""
    if l == "far":
        face(0, 32, ("#2f4454", "#6a8490", "#4a5a60"), 3, 3, 8, "plate", 1.0)
        for i, x in enumerate((8, 24, 40, 56)):
            c = ("#a84c40", "#c08a3c", "#4a8a88", "#8a4a68")[i]; boxy(x, 2.4, 9, 11, 0.6, 11, (c, c), i, "satin", 0.02); lathe([(0, 0.3), (0.9, 0.28), (1, 0.1), (1, 0)], CREAM, "satin", 60, rot(PI / 2), (x, 2.0, 14.5), 3.9, col=lambda P: np.where((np.sin(np.arctan2(P[..., 1], P[..., 0]) * 8) > 0)[..., None], rgb("#e0ccA0".lower()), rgb(c)))
            for j in range(24): a = j / 24 * 2 * PI; X, Z = x + np.cos(a) * 4.3, 14.5 + np.sin(a) * 4.3; bulb(X, 1.6, Z, 0.2, "#ffe0a0"); glow(X, Z, 0.8, "#ffd080", 0.35)
        boxy(32, 2, 23, 66, 1.4, 1, ("#6a4a38", "#b08a60"), 2, "satin"); boxy(32, 2, 5.5, 66, 1.4, 1, ("#6a4a38", "#b08a60"), 2, "satin")
    elif l == "mid":
        for i in range(6): x = 4 + i * 8; pipe([(x, 1, -1), (x, 1, 22)], 0.36, ("#4a5a64", "#a8b4b8"), i)
        for z in (21, 22.4): boxy(24, 1, z, 50, 0.4, 0.3, ("#4a5a64", "#a8b4b8"), 1, "iron")
        for i in range(13): x = i * 4; tube([(x, 1, 21.2), (x + 2, 1, 22.4), (x + 4, 1, 21.2)], [0.12], "#6a7a84", None, 6, "iron", 0, 0, 1)
        strings(-0.2, 20.6, 6, 0.5)
    else:
        for i, (x, r) in enumerate(many(5, 6, 0.3)): c = ("#b04838", "#c89038", "#3f8a90")[i % 3]; blob((x, 0, 0.7), (1.9, 1.2, 0.85), c, c, i, 0.02, 0.0, 1, "gloss", 70); lathe([(1.0, 0), (1.06, 0.1), (1.06, 0.4), (1.0, 0.5)], "#2a2a30", "satin", 50, np.diag([2.0, 1.3, 1.0]), (x, 0, 0.0), 1); tube([(x + 1.2, 0, 1.2), (x + 1.5, 0, 5.4)], [0.07], "#a8b0b4", None, 8, "metal"); bulb(x - 1.5, -0.8, 0.9, 0.28, "#fff0c0"); glow(x - 1.5, 0.9, 1, "#fff0c0", 0.5)
@place("mirrors", room=True, sun=(-0.4, -0.8, 0.9), power=2.0, warm="#f0e0ff", sky="#7a6a9a", fill=0.6, air=("#2c2444", 0.24, 0.08, 0.0), low=("#1c1830", 3, 0.4))
def mirrors(l):
    """The Hall of Lights: a dark hall of gold mirrors and hanging stars."""
    if l == "far":
        face(0, 32, ("#2a2448", "#5a4a78", "#3a3060"), 3, 3, 8, "slab", 0.9)
        for i, x in enumerate((8, 24, 40, 56)):
            u, v = np.meshgrid(np.linspace(-1, 1, 30), np.linspace(0, 1, 30)); put("glow", np.stack([x + u * 3.4 * np.where(v > 0.7, np.sqrt(np.clip(1 - ((v - 0.7) / 0.3) ** 2, 0, 1)), 1), 2.3 + 0 * u, 6 + v * 14], -1), mix("#3a4a80", "#a8b8e0", np.clip(0.35 + 0.5 * v + 0.25 * np.sin(u * 5 + v * 9), 0, 1))); T = np.linspace(0, PI, 16); tube([(x - 3.5, 2.1, 6)] + [(x + np.cos(PI - t) * 3.5, 2.1, 15.8 + np.sin(t) * 4.2) for t in T] + [(x + 3.5, 2.1, 6)], [0.42], *GOLD, 12, "metal", 0.05); boxy(x, 2.1, 5.4, 8, 0.8, 0.8, GOLD, i, "metal"); glow(x, 13, 5, "#a8b8ff", 0.25); [bulb(x + s * 4.4, 2, z, 0.26, "#ffd890") or glow(x + s * 4.4, z, 1.1, "#ffcc78", 0.45) for s in (-1, 1) for z in (8, 11, 14, 17)]
    elif l == "mid":
        for i, (x, r) in enumerate(many(18, 7, 0.45)): z = r.uniform(12, 22); tube([(x, 0, z), (x, 0, 26)], [0.04], "#8a7aa0"); c = ("#ffd890", "#a8d0ff", "#f0a8c8")[i % 3]; gem_ = [lathe([(0, -1), (0.32, 0), (0, 1)], c, "glow", 4, rot(0, a), (x, 0, z), r.uniform(0.5, 0.9)) for a in (0, PI / 2)]; glow(x, z, 2, c, 0.5)
        [column(x, 1, -1, 25, 0.8, ("#4a3a68", "#9a86b0"), i, 10, stuff="satin") for i, x in enumerate((4, 20, 36))]
    else:
        for i in range(6): x = i * 5.67 + 2.8; lathe([(0.35, 0), (0.12, 0.3), (0.12, 2.0), (0.3, 2.3)], GOLD[1], "metal", 24, None, (x, 0, -0.2), 1); rope((x, 0, 2), (x + 5.67, 0, 2), 0.8, 0.16, "#8a2c44")
@place("ramparts", sun=(-0.8, -0.6, 0.3), power=3.2, warm="#ffa870", sky="#8a88b0", fill=0.7, air=("#d09a88", 0.36, 0.14, 0.0), low=("#ffd0a0", 3, 0.55))
def ramparts(l):
    """The Cannon Show: a toy castle with flags, and a red evening sky."""
    ST = ("#7a5a58", "#d0a890")
    if l == "far":
        for i, (x, r) in enumerate(many(7, 5, 0.3)): h = r.uniform(12, 22); R = r.uniform(2.2, 3.2); tower(x, 6 + i % 2 * 2, -1, R, h, ST, (("#6a3440", "#a85a60"), ("#3f5a70", "#7a98a4"))[i % 2], i, "cone" if i % 2 else "flat", "#ffd890"); u, v = np.meshgrid(np.linspace(0, 1, 16), np.linspace(-1, 1, 5)); t = h + (R * 3.2 if i % 2 else 0); tube([(x, 6, t - 1), (x, 6, t + 3.4)], [0.12], "#c8a878"); put("cloth", np.stack([x + u * 3.6, 5.9 + 0.25 * np.sin(u * 7), t + 2.6 + v * 0.8 * (1 - u) + 0.2 * np.sin(u * 6)], -1), rgb(("#c05048", "#e0b050")[i % 2]))
        boxy(47, 7, -1, 96, 2, 9, ST, 2); [boxy(x * 2.35 + 1.2, 6.4, 8, 1.3, 1, 1.2, ST, x) for x in range(40)]
    elif l == "mid": boxy(32, 1, -1, 66, 2, 4.4, ("#6a4a4c", "#b88a78"), 4); [boxy(i * 2.0 + 1, 0.6, 3.4, 1.15, 1, 1.1, ("#6a4a4c", "#b88a78"), i) for i in range(32)]; [tower(x, 0.6, -1, 1.7, h, ("#6a4a4c", "#b88a78"), ("#6a3440", "#a85a60"), i, "cone") for i, (x, h) in enumerate(((9, 7), (30, 9), (52, 6)))]; [banner(x, -0.4, 3, 1.4, 2.8, "#a83c44", "#e0b868") for x in (18, 23, 40, 45, 60)]
    else:
        for i, (x, r) in enumerate(many(4, 6, 0.3)): [bulb(x + a, -0.3, 0.45 + b, 0.5, "#4a4448", "iron") for a, b in ((0, 0), (1, 0), (0.5, 0.8), (-1, 0), (-0.5, 0.8), (0, 1.6))]
        [bush(x, 0.8, -0.3, 1.6, ("#4a4a48", "#a89470"), i) for i, (x, r) in enumerate(many(6, 9, 0.45))]
@place("coaster", air=("#34406a", 0.36, 0.14, 0.0), low=("#5a5a90", 4, 0.4), **NIGHT)
def coaster(l):
    """The Coaster: a giant of wood against the night."""
    if l == "far":
        W = Q.SPAN[0]; H = lambda x: 13 + 7 * np.sin(x / W * 2 * PI * 2) + 5 * np.sin(x / W * 2 * PI * 5 + 1)
        for y in (6, 8): tube([(x, y, H(x)) for x in np.linspace(0, W, 90)], [0.26], "#8a4450", "#d07a70", 8, "satin", 0, 0, 2)
        for i in range(47):
            x = i * 2; h = H(x); boxy(x, 7, -1, 0.3, 0.3, h + 1, ("#6a5a70", "#b8a4a8"), i, "bark", 0.02)
            for k in range(int(h // 3)): boxy(x + 1, 7, 1 + k * 3, 2, 0.18, 0.18, ("#6a5a70", "#b8a4a8"), k, "bark", 0.02); (tube([(x, 7, 1 + k * 3), (x + 2, 7, 4 + k * 3)], [0.09], "#7a687c", None, 6, "bark", 0, 0, 1) if (i + k) % 2 and H(x + 2) > 4 + k * 3 else None)
            bulb(x, 5.6, H(x) + 0.5, 0.24, "#ffd890"); glow(x, H(x) + 0.5, 1.1, "#ffcc78", 0.4)
    elif l == "mid": [crown(x, 1, r.uniform(0, 2), r.uniform(3, 4.4), 3, "#24304a", "#5a6a80", i, 8) for i, (x, r) in enumerate(many(9, 5, 0.4))]; [stall(x, -1.6, -0.6, 4.6, "#a03c48", CREAM, i) for i, x in enumerate((14, 47))]; strings(-2, 8.5, 5, 0.6)
    else: [bush(x, 0.6, -0.4, r.uniform(1.4, 2.2), ("#1c2840", "#4a5c74"), i) for i, (x, r) in enumerate(many(9, 6, 0.45))]; [post(x, 0, -0.3, 4.4) for x in (14, 35)]
@place("ringside", room=True, sun=(-0.5, -0.8, 0.9), power=2.2, warm="#ffd8a0", sky="#8a6060", fill=0.55, air=("#3a1824", 0.2, 0.06, 0.0), low=("#2a121c", 3, 0.4))
def ringside(l):
    """The Ringmaster's stage: red velvet, gold and theatre boxes."""
    if l == "far":
        face(0, 32, ("#3a1c28", "#6a3a40"), 3, 3, 8, "slab", 0.6)
        for x in (0, 32): drape(x + 1, x + 31, 2.4, 0, 22, ("#4a0e1c", "#b03844"), 15, "cloth", "#c89848"); drape(x, x + 32, 1.4, 20, 27, ("#5a1220", "#b84450"), 8, "cloth", "#d8a850")
        for i, x in enumerate((0, 32, 64)):
            column(x, 1, 0, 32, 1.3, ("#7a5428", "#dcb070"), i, 10, stuff="satin")
        boxy(32, 1.2, 27, 66, 1.6, 2, ("#7a5428", "#dcb070"), 2, "satin"); [lathe([(0, 0.4), (0.7, 0.3), (1, 0)], "#e0b868", "metal", 30, rot(PI / 2), (x, 0.3, 28), 0.7) for x in range(4, 64, 4)]
    elif l == "mid":
        for i, x in enumerate((8, 32)):
            lathe([(0.1, -1.4), (1.6, -0.6), (3.0, 0), (3.2, 0.3), (3.2, 2.2), (3.4, 2.4), (3.4, 2.7)], "#d0a058", "satin", 80, None, (x, 2, 11), 1, col=lambda P: mix("#6a2434", "#e0b468", smooth(0.4, 0.7, np.abs(np.sin(np.arctan2(P[..., 1], P[..., 0]) * 9)) * (P[..., 2] > 0.4) * (P[..., 2] < 2.2) * -1 + 1))); drape(x - 3.2, x + 3.2, 2.4, 13.4, 19, ("#3a0c18", "#94303c"), 4); boxy(x, 1.6, 19, 7.4, 2, 0.8, GOLD, i, "satin"); [bulb(x + a, -1.5, 12.2, 0.24, "#ffe0a0") or glow(x + a, 12.2, 1.2, "#ffcc78", 0.5) for a in (-2, 0, 2)]
        lathe([(0, 0), (1.8, 0.4), (2.4, 1.0), (2.2, 1.3)], "#e0b468", "metal", 50, None, (20, 0, 17), 1); chain(20, 0, 18, 26, 0.14, GOLD); [candle(20 + a, -0.6, 18.2, 1, 0.16, ("#e0d0b0", "#f8ecd0"), seed=int(a * 2)) for a in (-2, -1, 0, 1, 2)]; glow(20, 19, 5, "#ffcc78", 0.5)
    else:
        for i in range(9): x = i * 3.78 + 1.9; lathe([(0, 0.35), (0.7, 0.28), (1, 0), (1, -0.3)], GOLD[1], "metal", 40, rot(PI / 2 - 0.3), (x, 0, 0.7), 1.1); bulb(x, -0.5, 0.8, 0.3, "#ffe8b0"); glow(x, 0.9, 1.8, "#ffd890", 0.5)
        boxy(17, 0.4, -0.3, 35, 1, 0.9, ("#4a1824", "#94404a"), 1, "satin")
