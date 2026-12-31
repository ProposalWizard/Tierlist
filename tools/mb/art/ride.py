"""Each world's own things to stand on (29 Dec 2026): the rafts (raft2, raft3), the boards that give way (crumb), the blocks of the
gate that shuts behind you (gate), and the wheel's middle and arm (hub, spoke: one long, from its foot at 0 up to 1).
Same sizes as the garden's (things.py), so the rules never change.
python ride.py ../../../public/mb/art/ride   writes ride3 … ride8"""
import sys; import foes; from foes import *; FINE[0] = 0.7
_path = path
def path(P, r, *a, **k): return _path(P, (r, r) if isinstance(r, float) else r, *a, **k)
def lit(a, b, k=0.4, w=0.3, q=0.0, f=2.0): return lambda p, n: mix(a, b, np.clip(0.4 + k * n[:, 1] + w * n[:, 2] + (q * fuzz(p, f, 3) if q else 0), 0, 1))
def crack(p, f=2.6, s=5, w=0.05): return smooth(w, 0.0, np.abs(rough(p, f, 3, s)))
G = (-0.6, -0.6, -0.95), (0.6, 0.6, 0.95); CR = (-0.65, 0.05, -0.95), (0.65, 1.1, 0.95); H = (-0.75, -0.75, -0.45), (0.75, 0.75, 0.55)
def hub(col, dots, star=False):
    f = turned([(0, -0.28), (0.5, -0.28), (0.56, -0.2), (0.56, 0.2), (0.5, 0.28), (0, 0.28)], (0, 0, 0), turn(-PI / 2, 0, 0)); sculpt("hub", f, *H, col, 1500, 90, 0.7)
    sculpt("hub", join(egg((0, 0, 0.3), (0.26, 0.26, 0.13)), *[egg((math.cos(t) * 0.4, math.sin(t) * 0.4, 0.29), 0.065) for t in np.arange(8) * PI / 4], k=0.01), *H, dots, 900, 90, 0.4)
def spoke(col, r=0.12, r2=None): sculpt("spoke", rod((0, 0, 0), (0, 1, 0), r, r2 or r), (-0.3, -0.2, -0.3), (0.3, 1.2, 0.3), col, 260, 60, 0)
def each(f):
    for n in (2, 3): f(n, f"raft{n}", (-0.2, -0.75, -1.15), (n + 0.2, 0.4, 1.15))
def isles():
    bam = lambda p, n: mix(lit("#a86a1c", "#ffe08a")(p, n), "#7a4a14", 0.75 * smooth(0.05, 0.02, np.abs((p[:, 0] + 0.37 * np.floor(p[:, 2] / 0.29)) % 0.9 - 0.45)))
    def raft(n, k, lo, hi):
        sculpt(k, join(*[rod((0.02 + 0.03 * (i % 2), -0.14, z), (n - 0.02 - 0.03 * (i % 2), -0.14, z), 0.155) for i, z in enumerate(np.arange(-3, 4) * 0.29)], k=0.015), lo, hi, bam, 2600, 140, 0.8)
        sculpt(k, join(*[path([(x, 0.03, -1.02), (x, 0.05, 0), (x, 0.03, 1.02), (x, -0.3, 1.06)], 0.055) for x in (0.3, n - 0.3)], *[egg((x, -0.02, 1.05), (0.13, 0.15, 0.1)) for x in (0.3, n - 0.3)], k=0.02), lo, hi, lit("#d8402a", "#ff9a7a"), 900, 130, 0.4)
    each(raft)
    f = join(*[box((x, 0.82, 0.03 * i), (0.155, 0.13, 0.82), 0.05, turn(0, 0, r)) for i, (x, r) in enumerate(((-0.33, 0.03), (0, -0.03), (0.33, 0.02)))], box((0, 0.64, 0.45), (0.46, 0.06, 0.09), 0.03), box((0, 0.64, -0.45), (0.46, 0.06, 0.09), 0.03), k=0.01); sculpt("crumb", bump(f, lambda p: 0.014 * fuzz(p * A(5, 1, 0.8), 2.4, 3)), *CR, lambda p, n: mix(mix("#8a7a6a", "#fff0d0", np.clip(0.45 + 0.4 * n[:, 1] + 0.5 * fuzz(p * A(6, 1, 0.7), 2.2, 3), 0, 1)), "#5a4638", 0.8 * smooth(0.05, 0.03, np.linalg.norm(p[:, [0, 2]] - A(-0.3, 0.6), axis=1))), 1500, 100, 0.8)
    f = join(box((0, 0, 0), (0.485, 0.49, 0.8), 0.09), k=0.01); sculpt("gate", bump(f, lambda p: 0.02 * fuzz(p, 4, 3)), *G, lambda p, n: lit("#d88a3a", "#fff0b8", 0.35, 0.3, 0.4, 3)(p, n), 1200, 84, 0.6); sculpt("gate", join(*[path([(0, 0.02, 0.82), (math.cos(a) * 0.17, math.sin(a) * 0.17, 0.84), (math.cos(a) * 0.36, math.sin(a) * 0.36, 0.8)], (0.13, 0.1, 0.035)) for a in np.arange(5) * 2 * PI / 5 + PI / 2], k=0.05), (-0.5, -0.45, 0.6), (0.5, 0.5, 1.05), sh("#e84a3a", "#ff9a6a", -0.3, 0.3), 900, 90, 0.4)
    hub(lit("#0f7a9a", "#5ae0e8"), lit("#c89a30", "#fff0b0")); spoke(bam)
def peaks():
    ice = lambda p, n: mix(mix("#1a74dc", "#a8ecff", np.clip(0.5 + 1.1 * (p[:, 1] + 0.3) + 0.3 * n[:, 2], 0, 1)), "#f0fdff", 0.75 * smooth(0.07, 0.02, np.abs((p[:, 0] * 0.8 + p[:, 1] * 1.3) % 1.1 - 0.5)) * (n[:, 2] > 0.5)); snow = sh("#a8d4ff", "#ffffff", -0.12, 0.02, 0.25)
    def raft(n, k, lo, hi):
        f = join(box((n / 2, -0.24, 0), (n / 2 - 0.02, 0.22, 0.9), 0.1), *[path([(x, -0.35, z), (x, -0.72 + 0.12 * (i % 2), z)], (0.17, 0.02)) for i, (x, z) in enumerate([(0.35 + 0.55 * j, 0.45 - 0.5 * (j % 2)) for j in range(int(n / 0.55))])], k=0.06); sculpt(k, f, lo, hi, ice, 1800, 130, 0.6)
        sculpt(k, join(bump(box((n / 2, -0.06, 0), (n / 2 + 0.03, 0.085, 0.95), 0.08), lambda p: 0.02 * fuzz(p, 2, 2)), *[egg((x, -0.16 - 0.05 * (i % 2), 0.9), (0.2, 0.17, 0.1)) for i, x in enumerate(np.linspace(0.18, n - 0.18, n * 3))], k=0.06), lo, hi, snow, 2200, 130, 0.5)
    each(raft)
    f = box((0, 0.8, 0), (0.49, 0.17, 0.82), 0.07); sculpt("crumb", bump(f, lambda p: -0.045 * crack(p, 2.2)), *CR, lambda p, n: mix(mix("#6ac4f8", "#f0fcff", np.clip(0.4 + 0.6 * n[:, 1] + 0.2 * n[:, 2], 0, 1)), "#1a64c8", 0.75 * crack(p, 2.2)), 2000, 110, 0.7)
    f = box((0, 0, 0), (0.485, 0.49, 0.8), 0.08); sculpt("gate", bump(f, lambda p: 0.012 * fuzz(p, 3, 3)), *G, lambda p, n: mix(mix("#1468d8", "#a0e8ff", np.clip(0.4 + 0.7 * p[:, 1] + 0.3 * n[:, 2], 0, 1)), "#f4feff", 0.8 * smooth(0.07, 0.03, np.abs(p[:, 0] + p[:, 1] - 0.25 - 0.12 * np.sign(p[:, 0]))) * (n[:, 2] > 0.5)), 1100, 84, 0.5); sculpt("gate", bump(box((0, 0.42, 0), (0.49, 0.075, 0.82), 0.06), lambda p: 0.02 * fuzz(p, 4, 2)), *G, snow, 700, 84, 0.3)
    hub(lit("#2a6ad0", "#a8e4ff"), lit("#a8ccf0", "#ffffff")); spoke(lit("#5aa8e8", "#e8fbff"), 0.13)
def carnival():
    st = lambda a, b, L: lambda p, n: mix(lit(*a)(p, n), lit(*b)(p, n), smooth(-0.12, 0.12, np.sin(L(p)))); RED, CRM, GOLD = ("#c01848", "#ff7a98"), ("#e0c8b0", "#fffaf0"), ("#c87a10", "#ffe87a")
    def raft(n, k, lo, hi):
        sculpt(k, box((n / 2, -0.2, 0), (n / 2 - 0.02, 0.2, 0.86), 0.12), lo, hi, st(RED, CRM, lambda p: p[:, 0] * PI * 2 + PI / 2), 1500, 120, 0.6); sculpt(k, join(*[path([(0.0, y, 0.88), (n, y, 0.88)], 0.05) for y in (-0.03, -0.37)], *[egg((0.25 + 0.5 * i, -0.4, 0.9), (0.1, 0.13, 0.08)) for i in range(n * 2)], k=0.03), lo, hi, lit(*GOLD), 1200, 130, 0.4)
    each(raft)
    f = join(*[box((x, 0.8, 0), (0.115, 0.15, 0.82), 0.04, turn(0, 0, 0.05 * (-1) ** i)) for i, x in enumerate((-0.37, -0.125, 0.125, 0.37))], k=0.01); sculpt("crumb", bump(f, lambda p: -0.03 * crack(p, 2.4)), *CR, lambda p, n: mix(st(("#1a6ab0", "#7ad8ff"), CRM, lambda p: (p[:, 0] + 0.247) * PI / 0.247 + 0.01)(p, n), "#4a2a5a", 0.6 * crack(p, 2.4)), 1700, 100, 0.8)
    sculpt("gate", box((0, 0, 0), (0.485, 0.49, 0.8), 0.08), *G, lit("#4a1a9a", "#a87aff"), 700, 80, 0.6); star = join(*[path([(0, 0, 0.82), (math.cos(a) * 0.33, math.sin(a) * 0.33, 0.8)], (0.15, 0.02), flat=(2, 0.5)) for a in np.arange(5) * 2 * PI / 5 + PI / 2], k=0.03); sculpt("gate", join(star, *[box((x, 0, 0.8), (0.045, 0.485, 0.04), 0.02) for x in (-0.43, 0.43)], *[box((0, y, 0.8), (0.47, 0.045, 0.04), 0.02) for y in (-0.44, 0.44)], k=0.01), (-0.55, -0.55, 0.6), (0.55, 0.55, 1.0), lit(*GOLD), 1400, 96, 0.4)
    hub(st(RED, CRM, lambda p: np.arctan2(p[:, 1], p[:, 0]) * 8), lit(*GOLD)); spoke(st(RED, CRM, lambda p: p[:, 1] * 22 + np.arctan2(p[:, 2], p[:, 0])), 0.13)
def steam():
    BR, CU, IR = ("#a86a10", "#ffe47a"), ("#8a3414", "#ff9a5a"), ("#3a2a3c", "#9a86a0")
    def raft(n, k, lo, hi):
        sculpt(k, box((n / 2, -0.17, 0), (n / 2 - 0.02, 0.16, 0.86), 0.05), lo, hi, lambda p, m: mix(lit(*BR)(p, m), "#7a4a10", 0.6 * (m[:, 1] > 0.6) * smooth(0.05, 0.02, np.abs((p[:, 0] + p[:, 2]) % 0.4 - 0.2))), 1000, 120, 0.6); sculpt(k, join(*[egg((0.2 + 0.4 * i, -0.17, 0.87), 0.065) for i in range(int(n / 0.4))], k=0.01), lo, hi, lit(*CU), 700, 130, 0.3)
        c = rod((n / 2, -0.42, -0.5), (n / 2, -0.42, 0.7), 0.17); g = lambda p: np.maximum(np.hypot(p[:, 0] - n / 2, p[:, 1] + 0.42) - 0.24 - 0.035 * np.clip(np.cos(np.arctan2(p[:, 1] + 0.42, p[:, 0] - n / 2) * 9) * 3, -1, 1), np.abs(p[:, 2] - 0.62) - 0.08) * 0.8 - 0.01; sculpt(k, join(c, g, k=0.02), lo, hi, lit(*CU), 1000, 130, 0.6)
    each(raft)
    f = box((0, 0.82, 0), (0.49, 0.13, 0.82), 0.04); sculpt("crumb", bump(f, lambda p: -0.035 * crack(p, 2.0)), *CR, lambda p, n: mix(mix(lit(*IR)(p, n), "#d8622a", smooth(-0.1, 0.35, fuzz(p, 1.8, 3))), "#241420", 0.7 * crack(p, 2.0)), 1500, 100, 0.8); sculpt("crumb", join(*[egg((x, 0.95, z), (0.06, 0.04, 0.06)) for x in (-0.38, 0.38) for z in (-0.65, 0.65)], *[egg((x, 0.82, 0.83), 0.055) for x in (-0.36, 0, 0.36)], k=0.01), *CR, lit(*BR), 500, 90, 0.3)
    sculpt("gate", box((0, 0, 0), (0.485, 0.49, 0.8), 0.06), *G, lit(*CU), 600, 80, 0.6); sculpt("gate", join(*[box((x, 0, 0.8), (0.07, 0.485, 0.04), 0.02) for x in (-0.4, 0.4)], *[box((0, y, 0.8), (0.47, 0.07, 0.04), 0.02) for y in (-0.41, 0.41)], rod((-0.4, -0.4, 0.8), (0.4, 0.4, 0.8), 0.07), k=0.01), (-0.55, -0.55, 0.6), (0.55, 0.55, 1.0), lit(*BR), 1000, 96, 0.4); sculpt("gate", join(*[egg((x, y, 0.87), 0.05) for x in (-0.4, 0.4) for y in (-0.41, 0.41)], k=0.01), (-0.55, -0.55, 0.7), (0.55, 0.55, 1.0), lit(*IR), 300, 90, 0)
    hub(lit(*BR), lit(*CU)); spoke(lit(*CU), 0.11)
def cakes():
    BIS, PINK, CHO = ("#b8641c", "#ffd890"), ("#ff5a9e", "#ffd0e6"), ("#4a1c14", "#b0644a")
    def raft(n, k, lo, hi):
        sculpt(k, bump(box((n / 2, -0.24, 0), (n / 2 - 0.02, 0.17, 0.88), 0.1), lambda p: 0.02 * np.cos(p[:, 0] * 2 * PI / 0.25) * (np.abs(p[:, 2]) > 0.7)), lo, hi, lit(*BIS), 1900, 130, 0.7)
        sculpt(k, join(box((n / 2, -0.07, 0), (n / 2 - 0.03, 0.09, 0.9), 0.085), *[path([(x, -0.08, 0.86), (x, -0.22 - 0.1 * (i * 7 % 3), 0.9)], (0.13, 0.1)) for i, x in enumerate(np.linspace(0.2, n - 0.2, n * 3))], k=0.05), lo, hi, lit(*PINK), 2000, 130, 0.5); R = np.random.RandomState(n)
        for i in range(9 * n): c = A(0.2 + R.rand() * (n - 0.4), 0.02, (R.rand() - 0.5) * 1.6); t = R.rand() * PI; d = A(math.cos(t), 0, math.sin(t)) * 0.06; sculpt(k, rod(tuple(c - d), tuple(c + d), 0.03), tuple(c - 0.13), tuple(c + 0.13), ["#3ad0ff", "#ffe03a", "#7af06a", "#ffffff"][i % 4], 36, 20, 0)
    each(raft)
    f = cut(box((0, 0.8, 0), (0.49, 0.16, 0.84), 0.09), join(*[egg((x, 1.0, z), (0.05, 0.1, 0.05)) for x in (-0.25, 0.25) for z in (-0.5, 0, 0.5)], k=0.01), 0.02); sculpt("crumb", bump(f, lambda p: -0.05 * crack(p, 2.0)), *CR, lambda p, n: mix(lit("#c87428", "#ffe4a0", 0.4, 0.25, 0.3, 4)(p, n), "#7a3a10", 0.75 * crack(p, 2.0)), 2000, 110, 0.8)
    f = join(box((0, 0, 0), (0.485, 0.49, 0.78), 0.07), *[box((x, y, 0.78), (0.17, 0.17, 0.09), 0.05) for x in (-0.23, 0.23) for y in (-0.23, 0.23)], k=0.02); sculpt("gate", f, *G, lit(*CHO, 0.5, 0.25), 1500, 96, 0.8); sculpt("gate", join(box((0, 0.44, 0), (0.488, 0.06, 0.83), 0.05), *[path([(x, 0.42, 0.84), (x, 0.3 - 0.1 * (i % 2), 0.87)], (0.09, 0.07)) for i, x in enumerate((-0.36, -0.12, 0.12, 0.36))], k=0.04), *G, lit("#f0c8dc", "#ffffff"), 900, 96, 0.3)
    hub(lit(*PINK), lit("#f0d8c0", "#ffffff")); spoke(lambda p, n: mix(lit("#d8143c", "#ff7a8a")(p, n), lit("#e8d0dc", "#ffffff")(p, n), smooth(-0.12, 0.12, np.sin(p[:, 1] * 22 + np.arctan2(p[:, 2], p[:, 0])))), 0.13)
def spine():
    ST, GOLD = ("#3a2a5c", "#a890d8"), ("#b85a10", "#ffd85a"); k_ = lambda p: crack(p, 1.8); LA = lambda p, n: mix("#ff4a08", "#ffe05a", k_(p))
    def raft(n, k, lo, hi):
        sculpt(k, join(bump(box((n / 2, -0.22, 0), (n / 2 - 0.02, 0.2, 0.86), 0.07), lambda p: 0.02 * fuzz(p, 3, 3)), *[path([(x, -0.35, 0.3), (x, -0.72, 0.3)], (0.2, 0.02)) for x in np.linspace(0.35, n - 0.35, n + 1)], k=0.05), lo, hi, lit(*ST, 0.4, 0.25, 0.25), 1900, 130, 0.8); sculpt(k, join(*[path([(0.0, y, 0.87), (n, y, 0.87)], 0.045) for y in (-0.05, -0.38)], *[egg((0.25 + 0.5 * i, -0.215, 0.87), (0.09, 0.11, 0.06)) for i in range(n * 2)], k=0.01), lo, hi, lit(*GOLD), 1200, 130, 0.4)
    each(raft)
    f = join(box((0, 0.8, 0), (0.49, 0.17, 0.82), 0.1), egg((0, 0.6, 0), (0.36, 0.16, 0.6)), k=0.08); sculpt("crumb", bump(f, lambda p: 0.02 * fuzz(p, 5, 2) - 0.05 * k_(p)), *CR, lambda p, n: mix(lit("#4a3468", "#c0a4e8", 0.4, 0.25, 0.2)(p, n), LA(p, n), smooth(0.25, 0.6, k_(p))), 2000, 110, 0.7)
    sculpt("gate", box((0, 0, 0), (0.485, 0.49, 0.74), 0.06), *G, lit("#241838", "#6a5490"), 500, 80, 0.6); sculpt("gate", join(*[rod((x, -0.49, 0.76), (x, 0.49, 0.76), 0.075) for x in (-0.33, 0, 0.33)], *[rod((-0.49, y, 0.78), (0.49, y, 0.78), 0.06) for y in (-0.25, 0.25)], k=0.02), (-0.5, -0.5, 0.6), (0.5, 0.5, 1.0), lit("#4a4a6c", "#c8cce8"), 1400, 96, 0.5); sculpt("gate", join(*[egg((x, y, 0.85), 0.065) for x in (-0.33, 0, 0.33) for y in (-0.25, 0.25)], k=0.005), (-0.5, -0.45, 0.7), (0.5, 0.45, 1.0), lit(*GOLD), 420, 90, 0)
    hub(lit("#3a3a5a", "#b8bce0"), lit(*GOLD)); spoke(lit("#3a3a5a", "#b8bce0"), 0.12)
if __name__ == "__main__":
    for n, f in ((3, isles), (4, peaks), (5, carnival), (6, steam), (7, cakes), (8, spine)):
        if len(sys.argv) < 3 or str(n) in sys.argv[2:]: PARTS.clear(); f(); save(sys.argv[1] + str(n))
