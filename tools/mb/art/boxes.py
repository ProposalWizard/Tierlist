"""The gold block, the wooden crate and the honey jar, the same in every place (30 Dec 2026): python boxes.py <out folder>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plants_set as S; from plants_set import *
def block():
    boxy(0.5, 0.1, 0.02, 0.96, 0.5, 0.96, ("#b87820", "#e8ae48"), 2, "satin", 0.012, None, 0.07); boxy(0.5, -0.12, 0.14, 0.72, 0.1, 0.72, ("#a86a1c", "#cc8a30"), 3, "satin", 0.008, None, 0.03)
    for x in (0.1, 0.9):
        for z in (0.1, 0.9): bulb(x, -0.17, z, 0.035, "#e8c880", "satin")
    q = 0.225
    for i in range(6):
        a = i / 6 * 2 * PI; u, v = np.meshgrid(np.linspace(-1, 1, 14), np.linspace(0, 1, 20)); w = 0.095 * np.sin(PI * np.clip(v * 0.84 + 0.14, 0, 1)) ** 0.6; R = q * (0.1 + 1.05 * v); put("satin", np.stack([0.5 + np.sin(a) * R + np.cos(a) * u * w, -0.23 - 0.05 * np.sin(v * PI) * (1 - u * u) , 0.5 + np.cos(a) * R - np.sin(a) * u * w], -1), mix("#cfc0a4", "#fffaf0", np.clip(0.2 + v - 0.3 * u * u, 0, 1)))
    blob((0.5, -0.29, 0.5), 0.07, "#b87a1c", "#ffd45a", 1, 0.03, 0.1, 6, "satin", 40)
def crate():
    W = ("#6e4a2c", "#a8794a"); L = ("#8a6038", "#cc9a62")
    boxy(0.5, 0.35, 0.05, 0.9, 0.2, 0.9, ("#3e2a1a", "#4e3622"), 1, "bark", 0.0)
    for i in range(4): boxy(0.2 + i * 0.2, 0.1, 0.04, 0.19, 0.4, 0.92, W, i, "bark", 0.015, None, 0.02)
    tube([(0.14, -0.12, 0.16), (0.86, -0.12, 0.84)], [0.075], *L, 8, "bark", 0.05)
    for z in (0.02, 0.82): boxy(0.5, -0.1, z, 0.97, 0.3, 0.16, L, int(z * 9) + 3, "bark", 0.012, None, 0.025)
    for x in (0.1, 0.9): boxy(x, -0.12, 0.02, 0.16, 0.3, 0.96, L, int(x * 9) + 5, "bark", 0.012, None, 0.025)
    [bulb(x, -0.29, z, 0.026, "#5a5450", "iron") for x in (0.1, 0.9) for z in (0.1, 0.9)]
def jar():
    lathe([(0.0, 0.03), (0.26, 0.03), (0.35, 0.09), (0.37, 0.2), (0.37, 0.52), (0.33, 0.64), (0.27, 0.7)], "#e8a030", "gloss", 72, None, (0.5, 0, 0), 1, col=lambda P: mix("#b8661a", "#f4b848", np.clip(P[..., 2] * 1.5 + 0.12 * np.sin(P[..., 0] * 9), 0, 1)))
    u = np.linspace(0, 2 * PI, 160); n, v = np.meshgrid(u, np.linspace(0, 1, 16)); R = 0.31 + 0.13 * v * (1 + 0.16 * np.sin(n * 14)); put("cloth", np.stack([0.5 + np.cos(n) * R, np.sin(n) * R, 0.76 - 0.15 * v ** 1.4], -1), np.where((np.sin(n * 7)[..., None] * np.ones(1) > 0), rgb("#c84c3c"), rgb("#f4ead8")))
    lathe([(0.32, 0.74), (0.33, 0.8), (0.3, 0.88), (0.2, 0.92), (0, 0.925)], "#c84c3c", "cloth", 72, None, (0.5, 0, 0), 1, col=lambda P: np.where((np.sin(np.arctan2(P[..., 1], P[..., 0]) * 7) > 0)[..., None], rgb("#c84c3c"), rgb("#f4ead8")))
    tube([(0.5 + np.cos(a) * 0.33, np.sin(a) * 0.33, 0.755) for a in np.linspace(0, 2 * PI, 40)], [0.022], "#c89a50", "#f0cc80", 10, "satin")
for f in (block, crate, jar):
    Q.SPAN[0] = 1; K.stage((-0.6, -0.9, 1.1), 3.2, "#dce6f0", 0.95, "#fff4e0", 0.15); s = bpy.context.scene; s.cycles.max_bounces = 4; s.render.threads_mode = "FIXED"; s.render.threads = 1; f(); K.build(0); t = f"/tmp/bx_{os.getpid()}.png"; K.shoot(t, 0, 1, 0, 1, 256, 48); im = np.asarray(Image.open(t).convert("RGBA")).astype(float) / 255; os.remove(t); a, p = im[..., 3], im[..., :3].copy(); w = (a > 0.03) * 1.0
    for s_ in (2, 8, 30): b = gaussian_filter(w, s_) + 1e-6; q = np.stack([gaussian_filter(p[..., i] * w, s_) / b for i in range(3)], -1); m = (w < 0.5) & (b > 1e-3); p[m] = q[m]; w[m] = 1
    os.makedirs(sys.argv[1], exist_ok=True); Image.fromarray((np.dstack([np.clip(p, 0, 1), a]) * 255).round().astype("uint8")).save(f"{sys.argv[1]}/{f.__name__}.webp", quality=90, exact=True)
