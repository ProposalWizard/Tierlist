"""Pip and Dilly, players three and four (27 Dec 2026). They have Mo's and Barry's builds, so everything those two can wear fits them.
python heroes2.py ../../../public/mb/art/heroes2"""
import sys; from body import *; import heroes as H; from heroes import *; FINE[0] = 0.5
ang = lambda p: np.arctan2(p[:, 2], p[:, 0])
def pip():
    """An acorn: a round nut with a scaly cup for a cap, a crooked stalk and two oak leaves."""
    R = (0.455, 0.415, 0.435); body = join(egg((0, 0.02, 0), R), egg((0.0, -0.13, 0), (0.45, 0.3, 0.44)), mirror(egg((0.3, -0.12, 0.2), (0.13, 0.1, 0.13))), k=0.12)
    body = bump(join(body, egg((0.472, 0.0, 0), (0.05, 0.042, 0.054)), k=0.05), lambda p: 0.004 * np.cos(ang(p) * 22) * smooth(0.5, 1.0, np.abs(ang(p))))
    def col(p, n):
        c = mix("#b8560c", "#ffb84e", smooth(-0.44, 0.24, p[:, 1])); c = mix(c, "#8a3a08", 0.34 * smooth(0.3, 0.95, np.cos(ang(p) * 22 + 0.5 * np.sin(p[:, 1] * 7))) * smooth(0.7, 1.1, np.abs(ang(p)))); c = mix(c, "#ffe6a8", 0.8 * smooth(0.05, 0.36, p[:, 0]) * smooth(0.42, 0.2, np.abs(p[:, 2])) * smooth(-0.42, -0.1, p[:, 1]))
        for s in (-1, 1): c = mix(c, "#ff6a4a", 0.7 * smooth(0.115, 0.03, np.hypot(p[:, 1] + 0.065, (ang(p) - s * 0.79) * 0.42)))
        return mix(c, "#ff8a4a", 0.6 * smooth(0.065, 0.03, np.linalg.norm(p - A(0.48, 0.0, 0), axis=1)))
    # The cup: rows of scales lying over each other like tiles, from the rim up to the stalk.
    c0 = (-0.02, 0.09, 0); dome = cut(egg(c0, (0.475, 0.4, 0.465)), box((0.0, -0.62, 0), (1, 0.8, 1), 0.02, turn(0, 0, 0.2)), 0.04); L = [dome]
    for j, (e, w, k) in enumerate(((0.36, 0.108, 1.0), (0.6, 0.104, 1.012), (0.84, 0.098, 1.02), (1.07, 0.088, 1.026), (1.3, 0.07, 1.03))):
        m = max(5, int(round(19 * math.cos(e) ** 0.9)))
        for i in range(m):
            a = (i + 0.5 * (j % 2)) * 2 * PI / m; x, y, z = 0.475 * k * math.cos(e) * math.cos(a), 0.4 * k * math.sin(e), 0.465 * k * math.cos(e) * math.sin(a); tilt = 0.2 * -x; L.append(egg((c0[0] + x, c0[1] + y + (0.0 if j else 0.02) + tilt * (0.55 if j < 2 else 0.2), c0[2] + z), (w * 0.62, w * 0.78, w * 0.9), turn(0, -a, 0) @ turn(0, 0, e - 0.35)))
    cap = join(*L, k=0.018); rim = lambda p: smooth(0.0, 0.55, p[:, 1])
    sculpt("pi.body", body, (-0.56, -0.5, -0.56), (0.6, 0.52, 0.56), col, 6000, 96, 0.9, 0.1, cap)
    sculpt("pi.hair", cap, (-0.66, -0.12, -0.66), (0.66, 0.64, 0.66), lambda p, n: mix(mix("#5a2c10", "#b8713a", np.clip(0.4 + 0.5 * n[:, 1] + 0.3 * rim(p) - 0.1, 0, 1)), "#f0b878", 0.55 * smooth(0.45, 1.0, n[:, 1] * 0.75 + 0.35 * smooth(0.44, 0.52, np.linalg.norm(p - A(*c0), axis=1)))), 7000, 150, 1.15, 0.07, body, "#2c1208")
    st = path([(0, -0.05, 0), (0.0, 0.08, 0), (-0.05, 0.19, 0), (-0.13, 0.25, 0)], (0.062, 0.045, 0.04, 0.052)); sculpt("pi.tuft1", st, (-0.25, -0.1, -0.12), (0.12, 0.34, 0.12), lambda p, n: mix("#6a3614", "#d89a58", np.clip(0.4 + 0.5 * n[:, 1] + 0.2 * np.sin(p[:, 1] * 60), 0, 1)), 600, 90, 0.5)
    for i, s in ((0, -1), (2, 1)):
        # an oak leaf: a wavy edge, folded along the rib
        u, v = np.meshgrid(np.linspace(-1, 1, 15), np.linspace(0, 1, 27)); w = 0.115 * np.sin(PI * np.clip(v, 0.02, 0.985)) ** 0.6 * (0.78 + 0.3 * np.sin(v * PI * 6.5 - 0.7)); x = u * w; y = v * 0.4; z = 0.05 * np.abs(u) ** 1.4 - 0.13 * v * v; c = mix("#3f9a2c", "#c8f05a", np.clip(0.25 + 0.6 * v + 0.2 * np.abs(u), 0, 1)); c = np.where((np.abs(u) < 0.09)[..., None], rgb("#f0ffb8"), c); grid(f"pi.tuft{i}", np.stack([-z, y, x], -1), c)
    scarf("pi", -0.27, 0.43, 0.05, "#b80f2a", "#ff5a56", (-0.17, -0.26, 0.45)); tails("pi", "#b80f2a", "#ff5a56")
    face("pi", ("#7a3a0a", "#ffb03a"), "#f2a040", "#ffcc7a", "#5a2c10", (0.062, 0.182, 0.137)); boot("pi", 0.2, "#e08a2c", "#24603a", "#5fb060", "#143a24", "#fff0d0"); arms("pi", "#c8701c", "#ffb84e", "#ffe0a8", "#fffaf0")
def dilly():
    """A flower: a tall golden bulb with a crown of coral petals."""
    pr = [(0, -0.375), (0.13, -0.37), (0.25, -0.31), (0.335, -0.16), (0.352, 0.02), (0.325, 0.2), (0.25, 0.38), (0.15, 0.5), (0.06, 0.555), (0, 0.56)]; fold = lambda p: np.abs(np.sin(ang(p) * 3)) ** 10 * smooth(0.5, 1.0, np.abs(ang(p))) * smooth(0.02, 0.15, np.hypot(p[:, 0], p[:, 2]))
    body = join(bump(turned(pr), lambda p: -0.018 * fold(p)), mirror(egg((0.24, 0.06, 0.15), (0.09, 0.08, 0.09))), egg((0.356, 0.15, 0), (0.042, 0.036, 0.046)), k=0.07)
    def col(p, n):
        c = mix("#e08a00", "#fff27a", smooth(-0.42, 0.42, p[:, 1])); c = mix(c, "#c86a00", 0.55 * fold(p)); c = mix(c, "#7ec83a", 0.75 * smooth(-0.2, -0.36, p[:, 1] + 0.03 * np.sin(ang(p) * 9))); c = mix(c, "#fffbd0", 0.65 * smooth(0.06, 0.26, p[:, 0]) * smooth(0.27, 0.12, np.abs(p[:, 2])) * smooth(-0.12, 0.1, p[:, 1]) * smooth(0.48, 0.34, p[:, 1]))
        for s in (-1, 1): c = mix(c, "#ff8a5a", 0.75 * smooth(0.09, 0.025, np.hypot(p[:, 1] - 0.09, (ang(p) - s * 0.98) * 0.3)))
        return mix(c, "#ffa83a", 0.6 * smooth(0.055, 0.025, np.linalg.norm(p - A(0.366, 0.15, 0), axis=1)))
    sculpt("di.body", body, (-0.42, -0.45, -0.42), (0.46, 0.62, 0.42), col, 6000, 110, 0.9)
    def petal(a, L, W, out, lo, hi, k):
        u, v = np.meshgrid(np.linspace(-1, 1, 11), np.linspace(0, 1, 17)); w = W * np.sin(PI * np.clip(0.12 + v * 0.86, 0, 0.985)) ** 0.75; r = 0.04 + out * v ** 1.5 + 0.05 * np.sin(PI * v); y = -0.04 + v * L - 0.07 * v ** 4; x = r - 0.09 * u * u * w / W; z = u * w + 0.008 * np.sin(v * 14 + k); ca, sa = math.cos(a), math.sin(a); c = mix(lo, hi, np.clip(0.1 + 0.85 * v + 0.12 * np.sin(u * 9) * v, 0, 1)); grid("di.berry", np.stack([x * ca - z * sa, y, x * sa + z * ca], -1), c)
    for i in range(6): petal(i * PI / 3 + 0.26, 0.36, 0.145, 0.22, "#ff9a3a", "#ff4f6e", i)
    for i in range(5): petal(i * 2 * PI / 5, 0.29, 0.105, 0.08, "#ffc24a", "#ff7f8a", i + 6)
    sculpt("di.berry", join(*[egg((math.cos(i * 2.4) * 0.05 * (i % 3) / 2, 0.1 + 0.02 * (i % 2), math.sin(i * 2.4) * 0.05 * (i % 3) / 2), 0.042) for i in range(7)], k=0.012), (-0.15, 0.0, -0.15), (0.15, 0.22, 0.15), "#fff2a0", 300, 60, 0.4)
    sculpt("di.leaf", blade((0, -0.02, 0), (0, 1, 0), 0.36, 0.085, 0.022, (1, 0, 0), 0.6, 0.3), (-0.25, -0.06, -0.2), (0.12, 0.4, 0.2), lambda p, n: mix("#2f9a3a", "#b8f25a", smooth(0, 0.36, p[:, 1])), 900, 90, 0.5)
    scarf("di", -0.125, 0.34, 0.052, "#1450c8", "#5ab4ff", (-0.12, -0.115, 0.355)); tails("di", "#1450c8", "#5ab4ff")
    face("di", ("#0a5a8a", "#5ad0ff"), "#ffd23a", "#fff08a", "#c0501a", (0.055, 0.17, 0.122), 0.9); boot("di", 0.29, "#ffc83a", "#a8245a", "#ff6f9a", "#5a1030", "#fff0d0"); arms("di", "#e89a00", "#ffe04e", "#ffb0b8", "#fffaf0")
if __name__ == "__main__": together(sys.argv[1], [pip, dilly])
