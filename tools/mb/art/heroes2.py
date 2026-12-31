"""Pip and Dilly, players three and four (27 Dec 2026). They have Mo's and Barry's builds, so everything those two can wear fits them.
python heroes2.py ../../../public/mb/art/heroes2"""
import sys; from body import *; import heroes as H; from heroes import *; FINE[0] = 0.5
ang = lambda p: np.arctan2(p[:, 2], p[:, 0])
def pip():
    """An acorn: a round nut with a scaly cup for a cap, a crooked stalk and two oak leaves."""
    R = (0.455, 0.415, 0.435); body = join(egg((0, 0.02, 0), R), egg((0.0, -0.13, 0), (0.45, 0.3, 0.44)), mirror(egg((0.3, -0.12, 0.2), (0.13, 0.1, 0.13))), k=0.12)
    body = bump(join(body, egg((0.472, 0.0, 0), (0.05, 0.042, 0.054)), k=0.05), lambda p: 0)
    def col(p, n):
        c = mix("#f5a866", "#ffe2b8", smooth(-0.3, 0.2, p[:, 1] + 0.12 * p[:, 0])); c = mix(c, mix("#0a565c", "#24a89c", smooth(-0.46, -0.24, p[:, 1])), smooth(-0.2, -0.212, p[:, 1]))
        for s in (-1, 1): c = mix(c, "#ff6a4a", 0.7 * smooth(0.115, 0.03, np.hypot(p[:, 1] + 0.065, (ang(p) - s * 0.79) * 0.42)))
        return mix(c, "#ff8a4a", 0.6 * smooth(0.065, 0.03, np.linalg.norm(p - A(0.48, 0.0, 0), axis=1)))
    # The cup: rows of scales lying over each other like tiles, from the rim up to the stalk.
    c0 = (-0.02, 0.09, 0); dome = cut(egg(c0, (0.475, 0.4, 0.465)), box((0.0, -0.62, 0), (1, 0.8, 1), 0.02, turn(0, 0, 0.2)), 0.04); L = [dome]
    for j, (e, w, k) in enumerate(((0.34, 0.16, 1.0), (0.68, 0.155, 1.02), (1.02, 0.135, 1.03), (1.32, 0.1, 1.04))):
        m = max(5, int(round(12 * math.cos(e) ** 0.9)))
        for i in range(m):
            a = (i + 0.5 * (j % 2)) * 2 * PI / m; x, y, z = 0.475 * k * math.cos(e) * math.cos(a), 0.4 * k * math.sin(e), 0.465 * k * math.cos(e) * math.sin(a); tilt = 0.34 * x; L.append(egg((c0[0] + x, c0[1] + y + (0.0 if j else 0.02) + tilt * (0.55 if j < 2 else 0.2), c0[2] + z), (w * 0.62, w * 0.78, w * 0.9), turn(0, -a, 0) @ turn(0, 0, e - 0.35)))
    cap = join(*L, k=0.03); rim = lambda p: smooth(0.0, 0.55, p[:, 1])
    sculpt("pi.body", body, (-0.56, -0.5, -0.56), (0.6, 0.52, 0.56), col, 6000, 96, 0.9, 0.1, cap)
    sculpt("pi.hair", cap, (-0.66, -0.12, -0.66), (0.66, 0.64, 0.66), lambda p, n: mix(mix("#8a4614", "#d98a3c", np.clip(0.4 + 0.5 * n[:, 1] + 0.3 * rim(p) - 0.1, 0, 1)), "#ffcf8a", 0.55 * smooth(0.45, 1.0, n[:, 1] * 0.75 + 0.35 * smooth(0.44, 0.52, np.linalg.norm(p - A(*c0), axis=1)))), 7000, 150, 1.15, 0.07, body, "#5a2a10")
    st = path([(0, -0.05, 0), (0.0, 0.08, 0), (-0.05, 0.19, 0), (-0.13, 0.25, 0)], (0.062, 0.045, 0.04, 0.052)); sculpt("pi.tuft1", st, (-0.25, -0.1, -0.12), (0.12, 0.34, 0.12), lambda p, n: mix("#6a3614", "#d89a58", np.clip(0.4 + 0.5 * n[:, 1] + 0.2 * np.sin(p[:, 1] * 60), 0, 1)), 600, 90, 0.5)
    for i, s in ((0, -1), (2, 1)):
        sculpt(f"pi.tuft{i}", blade((0, -0.03, 0), (0, 1, 0), 0.36, 0.13, 0.035, (1, 0, 0.3 * s), 0.3, 0.3), (-0.25, -0.06, -0.2), (0.2, 0.42, 0.2), lambda p, n: mix("#3fa234", "#b8f25a", smooth(0, 0.36, p[:, 1])), 700, 90, 0.5)
    scarf("pi", -0.27, 0.43, 0.05, "#b80f2a", "#ff5a56", (-0.17, -0.26, 0.45)); tails("pi", "#b80f2a", "#ff5a56")
    face("pi", ("#7a3a0a", "#ffb03a"), "#ffc890", "#ffe0b8", "#6a3414", (0.062, 0.182, 0.137)); boot("pi", 0.44, ("#0a565c", "#24a89c"), "#c87a10", "#ffcf3a", "#fff6e0", "#fff0d0"); arms("pi", "#f0a868", "#ffd8a8", "#ffc890", "#ffecd0")
def dilly():
    """A flower: a tall golden bulb with a crown of coral petals."""
    pr = [(0, -0.375), (0.13, -0.37), (0.25, -0.31), (0.335, -0.16), (0.352, 0.02), (0.325, 0.2), (0.25, 0.38), (0.15, 0.5), (0.06, 0.555), (0, 0.56)]; fold = lambda p: np.abs(np.sin(ang(p) * 3)) ** 10 * smooth(0.5, 1.0, np.abs(ang(p))) * smooth(0.02, 0.15, np.hypot(p[:, 0], p[:, 2]))
    body = join(bump(turned(pr), lambda p: -0.008 * fold(p)), mirror(egg((0.24, 0.06, 0.15), (0.09, 0.08, 0.09))), egg((0.356, 0.15, 0), (0.042, 0.036, 0.046)), k=0.07)
    def col(p, n):
        c = mix("#ffc04a", "#fff3b8", smooth(-0.3, 0.35, p[:, 1])); c = mix(c, "#f5a83a", 0.35 * fold(p)); c = mix(c, "#fffbe0", 0.6 * smooth(0.06, 0.26, p[:, 0]) * smooth(0.27, 0.12, np.abs(p[:, 2])) * smooth(-0.12, 0.1, p[:, 1]) * smooth(0.48, 0.34, p[:, 1])); c = mix(c, mix("#146030", "#3cba4c", smooth(-0.38, -0.1, p[:, 1])), smooth(-0.108, -0.12, p[:, 1]))
        for s in (-1, 1): c = mix(c, "#ff8a5a", 0.75 * smooth(0.09, 0.025, np.hypot(p[:, 1] - 0.09, (ang(p) - s * 0.98) * 0.3)))
        return mix(c, "#ffa83a", 0.6 * smooth(0.055, 0.025, np.linalg.norm(p - A(0.366, 0.15, 0), axis=1)))
    sculpt("di.body", body, (-0.42, -0.45, -0.42), (0.46, 0.62, 0.42), col, 6000, 110, 0.9)
    def petal(a, L, W, out, lo, hi, k):
        u, v = np.meshgrid(np.linspace(1, -1, 11), np.linspace(0, 1, 17)); w = W * np.sin(PI * np.clip(0.12 + v * 0.86, 0, 0.985)) ** 0.75; r = 0.04 + out * v ** 1.5 + 0.05 * np.sin(PI * v); y = -0.04 + v * L - 0.07 * v ** 4; x = r - 0.09 * u * u * w / W; z = u * w + 0.008 * np.sin(v * 14 + k); ca, sa = math.cos(a), math.sin(a); c = mix(lo, hi, np.clip(0.1 + 0.85 * v + 0.12 * np.sin(u * 9) * v, 0, 1)); grid("di.berry", np.stack([x * ca - z * sa, y, x * sa + z * ca], -1), c)
    for i in range(6): a = i * PI / 3 + 0.26; sculpt("di.berry", blade((math.cos(a) * 0.05, -0.05, math.sin(a) * 0.05), (math.cos(a) * 0.62, 1, math.sin(a) * 0.62), 0.46, 0.14, 0.045, (-math.cos(a), 0.62, -math.sin(a)), 0.3, 0.3, 1.0), (-0.62, -0.14, -0.62), (0.62, 0.5, 0.62), shade("#ff5a2c", "#ff9a5a", -0.05, 0.4), 620, 90, 0.6)
    sculpt("di.berry", egg((0, 0.1, 0), (0.12, 0.2, 0.12)), (-0.2, -0.15, -0.2), (0.2, 0.36, 0.2), shade("#ff7a2c", "#ffc05a", 0, 0.3), 300, 60, 0.4)
    sculpt("di.leaf", blade((0, -0.02, 0), (0, 1, 0), 0.36, 0.085, 0.022, (1, 0, 0), 0.6, 0.3), (-0.25, -0.06, -0.2), (0.12, 0.4, 0.2), lambda p, n: mix("#2f9a3a", "#b8f25a", smooth(0, 0.36, p[:, 1])), 900, 90, 0.5)
    scarf("di", -0.125, 0.34, 0.052, "#1450c8", "#5ab4ff", (-0.12, -0.115, 0.355)); tails("di", "#1450c8", "#5ab4ff")
    face("di", ("#0a5a8a", "#5ad0ff"), "#ffe08a", "#fff3c0", "#c0501a", (0.055, 0.17, 0.122), 0.9); boot("di", 0.52, ("#146030", "#3cba4c"), "#b81848", "#ff5a80", "#fff6e8", "#fff0d0", 1.12); arms("di", "#f0b850", "#ffe9a0", "#ffd880", "#fff6d8")
if __name__ == "__main__": together(sys.argv[1], [pip, dilly])
