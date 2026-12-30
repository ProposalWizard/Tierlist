"""A try-out of Mo with a real body (30 Dec 2026). python heroes_c.py ../../../public/mb/art/heroes_c
Mikey asked whether our characters can have the detail of the best platform heroes. What makes a hero read from across a room: a head, a neck,
a chest, arms and legs that are each their own plain colour, a face with a nose you can see from the side, and big pale hands."""
from heroes import *; FINE[0] = 1.0
SK, SK2 = "#f2b184", "#ffdcb8"; Y0 = 0.2
def mo():
    C0 = (0.0, Y0, 0); R = (0.305, 0.285, 0.285)
    head = join(egg(C0, R), egg((0.05, Y0 - 0.12, 0), (0.25, 0.17, 0.235)), mirror(egg((0.17, Y0 - 0.075, 0.13), (0.1, 0.085, 0.1))), k=0.1); nose = egg((0.345, Y0 - 0.035, 0), (0.088, 0.076, 0.08)); ears = mirror(cut(egg((-0.035, Y0 - 0.02, 0.292), (0.062, 0.084, 0.045)), egg((-0.02, Y0 - 0.02, 0.34), (0.034, 0.05, 0.028)), 0.02)); head = join(join(head, nose, k=0.035), ears, k=0.03)
    def hc(p, n):
        c = mix(SK, SK2, smooth(-0.12, 0.2, p[:, 1] - 0.05 + 0.15 * p[:, 0])); c = mix(c, "#f58d6c", 0.62 * smooth(0.10, 0.06, np.linalg.norm(p - A(0.36, Y0 - 0.035, 0), axis=1)))
        for s in (-1, 1): c = mix(c, "#ff9078", 0.55 * smooth(0.1, 0.02, np.linalg.norm(p - A(0.235, Y0 - 0.075, s * 0.19), axis=1))); c = mix(c, "#e88e6c", 0.6 * smooth(0.05, 0.02, np.linalg.norm(p - A(-0.02, Y0 - 0.02, s * 0.315), axis=1)))
        return c
    r = np.random.RandomState(5); H = (0.30, 0.285, 0.285); cc = (-0.015, Y0 + 0.03, 0); L = [cut(egg((-0.03, Y0 + 0.07, 0), (0.315, 0.262, 0.305)), join(box((0.45, Y0 - 0.12, 0), (0.42, 0.30, 0.6), 0.08), box((0.02, Y0 - 0.42, 0), (1, 0.34, 1), 0.04), k=0.06), 0.04)]
    for i in range(9): # a fringe swept to one side, and hair down to the neck behind
        a = -PI + (i + 0.5) * 2 * PI / 9; f = smooth(1.5, 0.5, abs(a)); e = 0.60 * f + (0.10 - 0.42 * smooth(1.6, 2.7, abs(a))) * (1 - f); L.append(lock((a * 0.9, 1.2), (a + 0.25, e), H, 0.1, 1.02, w=(0.06, 0.105, 0.095, 0.022), c=cc))
    for i in range(7): a = -PI + i * 2 * PI / 7; L.append(lock((a, 1.35), (a + 0.32, 0.66 + 0.2 * smooth(1.6, 0.3, abs(a)) + 0.05 * r.rand()), H, 0.12, 1.1, w=(0.055, 0.105, 0.088, 0.02), c=cc))
    hair = join(*L, k=0.035)
    # The jacket: a round chest, a hem, a zip and two pockets.
    prof = [(0, -0.38), (0.20, -0.375), (0.262, -0.33), (0.275, -0.24), (0.255, -0.13), (0.205, -0.03), (0.13, 0.03), (0, 0.04)]; sq = lambda f: (lambda p: f(p * A(1, 1, 0.94))); jac = join(sq(turned(prof)), egg((0.05, -0.23, 0), (0.25, 0.14, 0.24)), k=0.08); hem = sq(ring((0, -0.335, 0), 0.245, 0.038)); pock = mirror(box((0.215, -0.235, 0.14), (0.04, 0.05, 0.062), 0.02, turn(0, -0.55, 0))); trs = join(egg((0, -0.40, 0), (0.225, 0.13, 0.25)), k=0.01); allb = lambda p: np.minimum(np.minimum(jac(p), hem(p)), np.minimum(np.minimum(pock(p), trs(p)), head(p)))
    lo, hi = (-0.36, -0.56, -0.36), (0.36, 0.12, 0.36); jc = lambda p, n: np.where(((np.abs(p[:, 2]) < 0.013) & (p[:, 0] > 0.1))[:, None], rgb("#c9791a"), mix("#f0a01e", "#ffdc5a", np.clip(0.35 + 0.45 * n[:, 1] + 0.7 * (p[:, 1] + 0.2) + 0.15 * n[:, 0], 0, 1)))
    sculpt("mo.body", head, (-0.4, -0.2, -0.4), (0.46, 0.56, 0.4), hc, 5200, 120, 0.8, 0.07, lambda p: np.minimum(hair(p), jac(p)), "#7a3040"); sculpt("mo.body", jac, lo, hi, jc, 3200, 100, 0.8, 0.08, allb, "#8a4a10"); sculpt("mo.body", hem, lo, hi, shade("#d98518", "#f6b534", -0.37, -0.3), 900, 100, 0.7, around=allb); sculpt("mo.body", pock, lo, hi, shade("#e8951c", "#ffd04a", -0.29, -0.18), 700, 110, 0.9, 0.05, allb, "#8a4a10"); sculpt("mo.body", trs, lo, hi, shade("#1c3c98", "#3d72e4", -0.52, -0.33), 900, 80, 1, around=allb)
    for y in (-0.10, -0.19, -0.28): x = 0.268 + (0.024 if y == -0.19 else 0.028 if y == -0.28 else -0.022); sculpt("mo.body", egg((x, y, 0), (0.022, 0.03, 0.03)), (x - 0.05, y - 0.05, -0.05), (x + 0.05, y + 0.05, 0.05), "#fff2d0", 160, 30, 0)
    sculpt("mo.hair", hair, (-0.46, -0.2, -0.44), (0.42, 0.74, 0.44), lambda p, n: mix(mix("#23902f", "#74d43a", np.clip(0.42 + 0.5 * n[:, 1] + 0.5 * (p[:, 1] - Y0 - 0.1), 0, 1)), "#d2fa6a", 0.5 * smooth(0.55, 1.0, n[:, 1] * 0.9 + 0.12)), 6500, 150, 1.0, 0.06, head, "#14522a")
    for i, l in enumerate((0.22, 0.32, 0.25)): sculpt(f"mo.tuft{i}", blade((0, -0.03, 0), (0, 1, 0), l, 0.095, 0.045, (1, 0, 0.35 * (i - 1)), 0.22, 0.35), (-0.16, -0.06, -0.14), (0.16, l + 0.05, 0.14), lambda p, n: mix("#3fae34", "#b8f050", smooth(0, l, p[:, 1])), 700, 90, 0.5)
    scarf("mo", -0.015, 0.185, 0.062, "#d42a24", "#ff6a4a", (-0.12, -0.02, 0.19)); tails("mo", "#d42a24", "#ff6a4a")
    face("mo", ("#0a5b78", "#4fc8f0"), "#ffd2a8", "#ffe6c8", "#1a6a30", (0.045, 0.118, 0.082), 0.95); boot("mo", 0.44, ("#1c3c98", "#3d72e4"), "#7a3416", "#c8662c", "#fff0d8", "#e08a48", 1.12)
    # arms: a yellow sleeve, a red cuff and a big cream glove
    sl = shade("#f0a01e", "#ffd650", -0.2, 0.06); sculpt("mo.arm", join(egg((0, 0.0, 0), 0.088), rod((0, 0, 0), (0, -0.14, 0), 0.08, 0.068), k=0.05), (-0.13, -0.26, -0.13), (0.13, 0.13, 0.13), sl, 700, 60, 0.6, tint="#8a4a10")
    for w, s in (("L", 1), ("R", -1)):
        y = -0.185; palm = join(egg((0.0, y, 0), (0.1, 0.092, 0.08)), *[path([(0.045 - 0.044 * i, y - 0.05, 0), (0.056 - 0.052 * i, y - 0.105, 0.002), (0.05 - 0.044 * i, y - 0.135 + 0.01 * abs(i - 1), 0.0)], (0.043, 0.044, 0.036)) for i in range(3)], path([(0.06, y + 0.035, -s * 0.035), (0.115, y + 0.01, -s * 0.055), (0.132, y - 0.035, -s * 0.055)], (0.042, 0.041, 0.033)), k=0.026); cu = ring((0, -0.098, 0), 0.066, 0.034); arm = rod((0, 0, 0), (0, -0.1, 0), 0.069, 0.064); allf = lambda p: np.minimum(np.minimum(palm(p), cu(p)), arm(p)); lo, hi = (-0.17, -0.4, -0.15), (0.2, 0.1, 0.15)
        sculpt(f"mo.fore{w}", arm, lo, hi, sl, 400, 64, 0.6, around=allf, tint="#8a4a10"); sculpt(f"mo.fore{w}", palm, lo, hi, shade("#f4dcc0", "#fffaf0", y - 0.13, y + 0.02), 1900, 110, 1.0, reach=0.045, around=allf, tint="#a08070"); sculpt(f"mo.fore{w}", cu, lo, hi, shade("#d42a24", "#ff6a4a", -0.13, -0.07), 700, 80, 0.8, around=allf)
if __name__ == "__main__": together(sys.argv[1], [mo])
