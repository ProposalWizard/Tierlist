# World 6, the works: iron, brick and steam. Every hall has its own colour of dirt.
IRON = ("#2f3438", "#7a8484"); RUST = ("#4a2c22", "#a8643e", "#7a5a48"); BRICK = ("#5a342c", "#a06a50", "#6a5048"); BRASS = ("#6a4a22", "#d0a050"); SOOT = ("#1e1c20", "#4e4a4c", "#5a3a30"); TEAL = ("#2c4a4a", "#7aa098")
def stack(x, y, z, r, h, c=BRICK, seed=0, smoke=0): lathe([(r * 1.3, 0), (r * 1.1, h * 0.1), (r * 0.8, h * 0.93), (r * 1.02, h * 0.95), (r * 1.02, h)], c[1], "rock", 60, None, (x, y, z), 1, 0.02, seed=seed, sub=30, col=lambda P: mix(*c[:2], np.clip(0.4 + 0.3 * np.sign(np.sin(P[..., 2] * 7)) * 0.4 + 0.8 * fbm(P.reshape(-1, 3), 1.2, 4, seed).reshape(P.shape[:2]), 0, 1)) * np.where(P[..., 2] > h * 0.86, 0.5, 1)[..., None]); [blob((x + (j * 0.75) ** 1.25 * 0.6, y + 0.1 * (j % 2), z + h + 0.7 + j * 0.85), r * (0.8 + j * 0.2), "#a8a49c", "#f0ece4", seed + j, 0.1, 0.05, 1.4, "snow", 50) for j in range(smoke)]
def girder(x0, x1, y, z, h, c): boxy((x0 + x1) / 2, y, z, x1 - x0, 0.5, h * 0.16, c, 1, "iron"); boxy((x0 + x1) / 2, y, z + h * 0.84, x1 - x0, 0.5, h * 0.16, c, 1, "iron"); n = int((x1 - x0) / h); [tube([(x0 + i * h, y, z + h * (0.1 if i % 2 else 0.9)), (x0 + (i + 1) * h, y, z + h * (0.9 if i % 2 else 0.1))], [h * 0.05], *c[:2], 8, "iron", 0, 0, 1) for i in range(n)]
def gauge(x, y, z, r, a=0.6): lathe([(0, 0.1), (0.85, 0.1), (0.9, 0.3), (1.05, 0.3), (1.1, 0)], "#e8e0c8", "gloss", 40, rot(PI / 2), (x, y, z), r, col=lambda P: np.where((np.hypot(P[..., 0], P[..., 1]) > 0.87)[..., None], rgb(BRASS[1]), rgb("#e8e0c8"))); tube([(x, y - r * 0.2, z), (x + np.sin(a) * r * 0.7, y - r * 0.2, z + np.cos(a) * r * 0.7)], [r * 0.05], "#a03028")
def box_(x, y, z, c, seed): boxy(x, y, z, 6, 2.4, 2.4, c, seed, "iron", 0.02); [boxy(x - 2.6 + j * 0.4, y - 1.24, z + 0.25, 0.17, 0.16, 1.9, c, j, "iron", 0.01, None, 0.03) for j in range(14)]; [boxy(x + s * 2.95, y - 1.24, z, 0.22, 0.24, 2.44, (c[0], c[0]), 1, "iron", 0.01) for s in (-1, 1)]; [boxy(x, y - 1.24, z + q, 6, 0.24, 0.2, (c[0], c[0]), 1, "iron", 0.01) for q in (0, 2.2)]
@place("yard", sun=(-0.6, -0.8, 1.0), power=3.0, warm="#fff0d8", sky="#b8ccd4", air=("#c0c8c4", 0.42, 0.18, 0.02))
def yard(l):
    """The Kettle Yard: rusty tanks and chimneys under a big plain sky."""
    if l == "far": [(tank(x, 7, -1, r.uniform(3.4, 5), r.uniform(7, 12), (RUST[:2], TEAL, IRON)[i % 3], i) if i % 2 else stack(x, 10, -1, 1.6, r.uniform(17, 24), BRICK, i, 7)) for i, (x, r) in enumerate(many(9, 5, 0.25))]; pipe([(-2, 3, 5), (30, 3, 5), (31, 3, 9), (60, 3, 9), (61, 3, 5), (96, 3, 5)], 0.6, RUST[:2], 1); hills(7, 4, 10, 3, ("#5a6248", "#a8a078"), 1, -1.4)
    elif l == "mid":
        for i, (x, r) in enumerate(many(5, 8, 0.3)): h = r.uniform(4, 6); [tube([(x + a, 1, -1), (x + a * 0.8, 1, h)], [0.17], *IRON, 8, "iron") for a in (-2, 2)]; tube([(x - 2, 1, 0), (x + 1.7, 1, h)], [0.09], *IRON, 6, "iron"); tank(x, 1, h, 2.3, 3.4, (RUST[:2], ("#6a5a3a", "#c0a060"), TEAL)[i % 3], i)
        pipe([(-1, 0, 2.2), (15, 0, 2.2), (15.6, 0, 4), (33, 0, 4), (33.6, 0, 2.2), (65, 0, 2.2)], 0.42, RUST[:2], 2); hills(8, 6, 5, 1.4, ("#5a5a40", "#a89c6c"), 0, -0.8)
    else:
        for i, (x, r) in enumerate(many(5, 6, 0.4)): cog(x, 0.4, 0.8, r.uniform(1.3, 2.2), RUST[:2], 11, r.rand()); 
        [reeds(x, -0.8, -0.2, r.uniform(1.6, 3), ("#5a6240", "#c0b878"), i, 18, 1.3) for i, (x, r) in enumerate(many(9, 9, 0.45))]; [bush(x, 0.7, -0.4, 1.5, ("#4a5a3c", "#9aa06a"), i) for i, (x, r) in enumerate(many(4, 13, 0.4))]
@place("assembly", room=True, sun=(-0.7, -0.8, 0.8), power=2.6, warm="#ffeccc", sky="#a0b0b4", fill=0.7, air=("#a89a88", 0.24, 0.1, 0.0), low=("#6a5a50", 3, 0.35))
def assembly(l):
    """The Belt Line: a tall brick hall, daylight through dirty glass."""
    if l == "far":
        H = lambda x, z: np.minimum.reduce([np.maximum(np.abs(x - a) - 5.2, np.maximum(8 - z, np.where(z > 19, np.hypot(x - a, (z - 19) * 1.3) - 5.2, -9))) for a in (10.67, 32, 53.33)]); face(0, 32, BRICK, 4, 3, 8, "brick", 0.8, hole=H); back(0, 32, "#b8c4b8", "#e4ead8", "#c8d8d8", y=16)
        for a in (10.67, 32, 53.33): [boxy(a + s, 3, 8, 0.24, 0.3, 15.4, IRON, 1, "iron", 0.01) for s in (-3.4, -1.7, 0, 1.7, 3.4)]; [boxy(a, 3, z, 10.4, 0.3, 0.24, IRON, 1, "iron", 0.01) for z in (10.7, 13.4, 16.1, 18.8, 21)]; stack(a + 1, 14, 0, 1.4, 17, BRICK, int(a), 5); archway(a, 2.5, 8, 10.4, 11, 0.9, ("#7a5a48", "#c09a78"), int(a)); glow(a, 15, 9, "#fff4d8", 0.25)
        boxy(32, 2.4, 6.4, 66, 1.4, 0.9, ("#7a5a48", "#c09a78"), 2)
    elif l == "mid":
        girder(0, 48, 1, 20.5, 2.0, ("#5a3a2c", "#a87048")); [boxy(x, 1, -1, 1, 1, 22, ("#5a3a2c", "#a87048"), i, "iron") for i, x in enumerate((0.0, 24, 48))]
        for i in range(4): x = 6 + i * 12; chain(x, 0, 14.6, 20.6, 0.13); (cog(x, 0.4, 13, 1.7, BRASS, 11, i) if i % 2 else (boxy(x, 0, 12, 3, 1.4, 2.4, ("#6a5038", "#b08a5a"), i, "bark")))
    else:
        for i, (x, r) in enumerate(many(7, 6, 0.4)): q = r.uniform(1.3, 2.2); boxy(x, 0, -0.2, q, 1.4, q, ("#6a5038", "#b08a5a"), i, "bark"); [boxy(x, -0.75, z, q * 1.02, 0.12, 0.2, ("#4a3626", "#8a6844"), i, "bark", 0.01) for z in (0, q - 0.45)]
@place("sewer", room=True, sun=(-0.4, -0.8, 0.9), power=2.2, warm="#d8f0d0", sky="#5a8474", fill=0.6, air=("#1c3430", 0.26, 0.08, 0.0), low=("#2a5a44", 4, 0.5))
def sewer(l):
    """The Pipe Maze: green iron pipes as wide as houses, dripping."""
    G = ("#24403a", "#6a9484")
    if l == "far":
        face(0, 32, ("#1c2c2a", "#44605a", "#2c4a3a"), 6, 4, 8, "tile_", 0.8); [pipe([(-2, 2, z), (66, 2, z)], r_, c, i) for i, (z, r_, c) in enumerate(((5, 1.9, G), (13, 2.6, ("#3a3428", "#8a7a54")), (21.5, 1.7, G), (28, 2.3, ("#3a3428", "#8a7a54"))))]
        [pipe([(x, 0.4, -1), (x, 0.4, 34)], 1.3, G, i) for i, x in enumerate((12, 36, 56))]; [gauge(x, -1.2, z, 1.1, i) for i, (x, z) in enumerate(((12, 9), (36, 17), (56, 10)))]
    elif l == "mid":
        for i, (x, a, b) in enumerate(((4, 9, 15), (20, 6, 12), (36, 11, 18))): pipe([(x, 1, -1), (x, 1, a), (x + 1, 1, a + 1.3), (x + 9, 1, a + 1.3), (x + 10, 1, a + 2.6), (x + 10, 1, 27)], 1.15, G if i % 2 else ("#5a3626", "#b07048"), i); lathe([(0.8, -0.1), (1, 0), (0.8, 0.1)], "#b04838", "gloss", 30, rot(PI / 2), (x + 5, -0.6, a + 1.3), 1.0); [tube([(x + 5, -0.6, a + 1.3), (x + 5 + np.cos(t) * 0.9, -0.6, a + 1.3 + np.sin(t) * 0.9)], [0.1], "#b04838", None, 8, "gloss") for t in (0, 1.57, 3.14, 4.71)]
        [tube([(x, 0, 26), (x + 0.3, 0, 19), (x, 0, 16)], [0.3, 0.24, 0.04], "#2c5a40", "#6a9a68", 10, "leafy", 0.3, i) for i, (x, r) in enumerate(many(8, 4, 0.45))]
    else: [lathe([(0.8, 0), (1, 0.05), (1, 0.5), (0.86, 0.5), (0.8, 1.5)], G[1], "iron", 40, None, (x, 0, -0.3), r.uniform(1.2, 1.9), col=lambda P: mix(*G, np.clip(0.3 + P[..., 2] * 0.5, 0, 1))) for i, (x, r) in enumerate(many(6, 6, 0.4))]; [caps(x, -0.8, -0.2, r.uniform(1, 2), ("#3a6a4a", "#a8d08a"), seed=i, glow=True) for i, (x, r) in enumerate(many(6, 9, 0.45))]; [glow(x, 1, 1.8, "#a8f0a0", 0.3) for i, (x, r) in enumerate(many(6, 9, 0.45))]
@place("clocks", sun=(-0.8, -0.6, 0.5), power=3.0, warm="#ffe0b0", sky="#b0c4d8", air=("#d4ccc0", 0.40, 0.16, 0.0), low=("#f8ecd8", 4, 0.7))
def clocks(l):
    """The Clock Tower: high among the clock faces, clouds below."""
    ST = ("#6a5a50", "#c0a890")
    if l == "far":
        for i, (x, r) in enumerate(many(5, 5, 0.2)): h = r.uniform(17, 25); w = 7; boxy(x, 7, -1, w, 5, h, ST, i); boxy(x, 6.6, h - 1, w * 1.14, 5.6, 1, ST, i); clockface(x, 4.3, h - 5, 2.7, t=(i * 1.3, i * 2.1 + 1)); lathe([(1, 0), (0.62, 0.55), (0.12, 1.5), (0, 1.9)], "#4a7a78", "satin", 4, rot(0, 0, PI / 4), (x, 7, h), w * 0.8, col=lambda P: mix("#33565a", "#8ab4a8", np.clip(0.3 + P[..., 2] * 0.5, 0, 1))); [window(x + a, 4.3, h - 12, 0.9, 2.2) for a in (-1.6, 1.6)]
        [cloud(x, 2, r.uniform(-1, 2), r.uniform(8, 12), ("#c0b8c0", "#fff4e4"), i) for i, (x, r) in enumerate(many(6, 12, 0.4))]
    elif l == "mid": [cog(x, 1 + i % 2, r.uniform(2, 7), r.uniform(2.4, 4.2), (BRASS, IRON, ("#6a3e2a", "#b87a50"))[i % 3], 14, r.rand(), None, "metal") for i, (x, r) in enumerate(many(7, 7, 0.35))]; [cloud(x, 0, -0.8, r.uniform(5, 8), ("#ccc4c8", "#fff6e8"), i) for i, (x, r) in enumerate(many(5, 2, 0.4))]
    else: [cloud(x, 0, -0.6, r.uniform(3.6, 6), ("#d4ccd0", "#fffaf0"), i * 7) for i, (x, r) in enumerate(many(7, 4, 0.4))]
@place("smithy", room=True, sun=(-0.4, -0.8, 0.9), power=1.7, warm="#ffd0a0", sky="#5a6474", fill=0.6, air=("#20242c", 0.26, 0.08, 0.0), low=("#a0502c", 3, 0.4))
def smithy(l):
    """Hammer Hall: a black forge, orange light from the furnace doors."""
    if l == "far":
        face(0, 32, ("#22262c", "#565c62", "#3a3434"), 5, 3, 8, "block", 1.1)
        for i, x in enumerate((11, 32, 53)): archway(x, 2.4, 1.5, 7, 6, 1.1, ("#3a3a40", "#7a7a7c"), i); u, v = np.meshgrid(np.linspace(-1, 1, 24), np.linspace(0, 1, 24)); put("glow", np.stack([x + u * 3.5 * np.sqrt(np.clip(1 - np.clip(v * 1.6 - 0.9, 0, 1) ** 2, 0, 1)), 2.6 + 0 * u, 1.5 + v * 9.4], -1), mix("#ffd070", "#c83c18", np.clip(v * 1.1 + 0.12 * np.sin(u * 9 + v * 7), 0, 1))); [boxy(x + a, 2.0, 1.5, 0.24, 0.24, 9, IRON, i, "iron", 0.01) for a in (-2.2, -0.7, 0.7, 2.2)]; glow(x, 6, 8, "#ff8a40", 0.6); stack(x, 2.6, 13, 2.2, 21, ("#3a3a40", "#6a6a70"), i)
        boxy(32, 2, 24, 66, 1.4, 1.6, IRON, 2, "iron")
    elif l == "mid":
        for i, x in enumerate((6, 22, 38)): [boxy(x + a, 1, -1, 0.9, 1, 20, IRON, i, "iron") for a in (-2.6, 2.6)]; boxy(x, 1, 18, 7, 1.4, 1.8, IRON, i, "iron"); tube([(x, 1, 18), (x, 1, 12)], [0.6], *IRON, 16, "metal"); boxy(x, 0.6, 9, 3.4, 2, 3.2, ("#3a3638", "#8a8078"), i, "iron")
        [chain(x, 0, r.uniform(12, 18), 27, 0.2) for i, (x, r) in enumerate(many(6, 4, 0.4))]
    else: [(boxy(x, 0, -0.2, 1.4, 1, 1.0, IRON, i, "iron"), boxy(x, 0, 0.8, 2.6, 1.2, 0.7, IRON, i, "iron"), tube([(x + 1.2, 0, 1.2), (x + 2.2, 0, 1.35)], [0.34, 0.05], *IRON, 12, "iron")) for i, (x, r) in enumerate(many(4, 6, 0.3))]; [blob((x, 0.4, -0.1), (1.6, 1, 0.7), "#1a1a1e", "#4a4648", i, 0.24, 0.16, 1.4, "rock", 60) for i, (x, r) in enumerate(many(5, 9, 0.45))]
@place("boilers", room=True, sun=(-0.5, -0.8, 0.9), power=2.0, warm="#ffdcb0", sky="#8a6a5a", fill=0.6, air=("#4a2c26", 0.24, 0.08, 0.0), low=("#d8602c", 3, 0.45))
def boilers(l):
    """The Boiler Run: copper boilers as big as ships, red from the heat."""
    CU = ("#5a2c20", "#c07a50")
    if l == "far":
        face(0, 32, ("#3a2422", "#70463c"), 5, 3, 8, "brick", 0.8)
        for i, x in enumerate((8, 24, 40, 56)): tank(x, 3, 4, 5.6, 15, CU if i % 2 else ("#4a3a34", "#9a7a64"), i); lathe([(0, 0.15), (0.75, 0.15), (0.8, 0.3), (1, 0.3), (1.05, 0)], "#ffb050", "iron", 40, rot(PI / 2), (x, -2.6, 8), 1.7, col=lambda P: np.where((np.hypot(P[..., 0], P[..., 1]) < 0.74)[..., None], rgb("#ffb050"), rgb("#4a3a34"))); glow(x, 8, 4.6, "#ff9040", 0.65); gauge(x - 2, -2.5, 13.4, 1.0, i); gauge(x + 1.4, -2.7, 15, 0.8, i + 1)
        pipe([(-2, 1, 24.6), (66, 1, 24.6)], 1.2, BRASS, 1); pipe([(-2, 1, 28.4), (66, 1, 28.4)], 0.8, RUST[:2], 1)
    elif l == "mid": [pipe([(x, 1, -1), (x, 1, h), (x + 1, 1, h + 1), (x + 7, 1, h + 1), (x + 8, 1, h + 2), (x + 8, 1, 27)], 0.6, BRASS if i % 2 else RUST[:2], i) for i, (x, h) in enumerate(((2, 12), (14, 8), (26, 14), (38, 10)))]; girder(0, 48, 0.4, 4.2, 1.2, IRON); [blob((x + np.sin(j) * 0.4, 0, 15 + j * 0.9), 0.5 + j * 0.14, "#a89488", "#f4e8dc", i * 7 + j, 0.1, 0.05, 1.4, "snow", 40) for i, x in enumerate((12, 35)) for j in range(9)]
    else: [blob((x, 0.4, -0.1), (r.uniform(1.4, 2.4), 1, r.uniform(0.6, 1.2)), "#1e1818", "#4a3c38", i, 0.26, 0.2, 1.6, "rock", 60) for i, (x, r) in enumerate(many(7, 9, 0.45))]; [(pipe([(x, 0, -0.5), (x, 0, 1.4), (x + 0.5, 0, 1.9), (x + 1.8, 0, 1.9)], 0.4, BRASS, i), gauge(x, -0.6, 1.4, 0.55, i)) for i, x in enumerate((6, 17, 28))]
@place("harbour", sun=(-0.8, -0.6, 0.3), power=2.4, warm="#ffb890", sky="#7a8aa0", fill=0.75, air=("#8a8490", 0.40, 0.18, 0.01), low=("#c8a090", 3, 0.5))
def harbour(l):
    """The Crane Yard: cranes and crates by grey water, rain coming in."""
    CR = ("#7a4a28", "#d09048")
    if l == "far": sea(-0.4, ("#4a5a68", "#a0a4a4"), y0=0, y1=30); [crane(x, 7, -1, r.uniform(21, 29), (CR, ("#4a3438", "#9a6a64"))[i % 2], 1 if i % 2 else -1) for i, (x, r) in enumerate(many(4, 5, 0.2))]; [boxy(x, 5, -1, r.uniform(8, 12), 4, r.uniform(4, 8), (BRICK, IRON)[i % 2], i) for i, (x, r) in enumerate(many(6, 8, 0.35))]
    elif l == "mid":
        for i, (x, r) in enumerate(many(6, 6, 0.3)): [box_(x + r.uniform(-1, 1), 0.6 * k, -0.6 + k * 2.5, (("#6a2e28", "#a8584a"), ("#2f4a58", "#6a909c"), ("#6a5a30", "#b89c58"), ("#3a5040", "#7a9878"))[(i + k * 2) % 4], i + k) for k in range(r.randint(1, 4))]
        rope((0, 0, 14), (64, 0, 14), 2, 0.07, "#3a3438")
    else: sea(0, ("#44525e", "#94989a"), y0=-3, y1=3); [lathe([(0.7, 0), (0.62, 1.4), (0.95, 1.6), (0.95, 2.0), (0.5, 2.3), (0, 2.35)], "#5a5a60", "iron", 36, None, (x, 0, -0.2), 0.9, col=lambda P: mix(*IRON, np.clip(P[..., 2] / 2.2, 0, 1))) for x in (6, 20, 34)]; [rope((x, 0, 1.2), (x + 14, 0, 1.2), 0.6, 0.14, "#8a7450") for x in (6, 20, 34)]; [tube([(x, 0.6, -0.5), (x, 0.6, 2.4)], [0.42], "#4a3a30", "#8a7058", 14, "bark", 0.2, i) for i, x in enumerate((12, 13.2, 27, 28.2, 41))]
@place("ironhall", room=True, sun=(-0.5, -0.8, 0.8), power=2.2, warm="#ffe0b8", sky="#6a7480", fill=0.55, air=("#262a32", 0.22, 0.06, 0.0), low=("#6a3a28", 3, 0.4))
def ironhall(l):
    """The Great Boiler: a cathedral of black iron, wheels turning behind the bars."""
    if l == "far":
        face(0, 32, ("#24282e", "#5a6066", "#4a3a34"), 5, 3, 8, "plate", 1.0); [cog(x, 2.4, z, r_, c, t, x, None, "metal") for x, z, r_, c, t in ((10, 15, 6.4, BRASS, 18), (20.5, 8, 4, IRON, 12), (20, 22, 3.6, ("#5a3426", "#a86a48"), 12), (42, 15, 6.4, ("#5a3426", "#a86a48"), 18), (52.5, 8, 4, BRASS, 12), (52, 22, 3.6, IRON, 12))]
        [column(x, 1, 0, 30, 1.2, ("#3a4048", "#8a9094"), i, 8, stuff="iron") for i, x in enumerate((0, 32, 64))]; boxy(32, 1, 28, 66, 1.4, 1.6, IRON, 2, "iron")
    elif l == "mid":
        girder(0, 48, 1, 19, 2.4, IRON); [chain(x, 0, 9 + i % 2 * 3, 20, 0.24) for i, x in enumerate((6, 18, 30, 42))]; [(lathe([(0.2, 1.2), (0.7, 1.0), (1, 0), (0.9, 0)], "#4a4e54", "iron", 40, None, (x, 0, 8 + i % 2 * 3), 1.3), bulb(x, 0, 8 + i % 2 * 3, 0.5, "#ffe0a0"), glow(x, 7.8 + i % 2 * 3, 4.5, "#ffc878", 0.5)) for i, x in enumerate((6, 18, 30, 42))]
    else:
        for i in range(12): boxy(i * 2.84 + 1.4, 0, -0.3, 0.3, 0.3, 2.3, IRON, i, "iron", 0.02)
        [boxy(17, 0, z, 35, 0.3, 0.3, IRON, 1, "iron", 0.02) for z in (0.7, 1.9)]; [gauge(x, -0.4, 1.4, 0.9, i) for i, x in enumerate((7, 18, 29))]
