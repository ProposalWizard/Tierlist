"""For playing together (29 Dec 2026): the pads that come in pairs (pad, pad.top) and the crown of whoever has the most drops.
python friends.py ../../../public/mb/art/friends"""
import sys; import foes; from foes import *; FINE[0] = 0.8
def lit(a, b, k=0.4, w=0.3): return lambda p, n: mix(a, b, np.clip(0.4 + k * n[:, 1] + w * n[:, 2], 0, 1))
an = lambda p: np.arctan2(p[:, 2], p[:, 0]); R = lambda p: np.hypot(p[:, 0], p[:, 2])
# a flower you stand on: a ring of fat petals and a star button in the middle
P = join(*[egg((math.cos(t) * 0.78, 0.02, math.sin(t) * 0.78), (0.3, 0.13, 0.3)) for t in np.arange(10) * PI / 5], k=0.05); sculpt("pad", P, (-1.2, -0.2, -1.2), (1.2, 0.3, 1.2), lambda p, n: mix(lit("#b80a58", "#ff5aa6")(p, n), "#ffb0d6", 0.6 * smooth(0.85, 1.05, R(p))), 2600, 120, 0.6)
sculpt("pad", turned([(0, -0.08), (0.66, -0.08), (0.7, 0.02), (0.64, 0.1), (0, 0.1)]), (-0.85, -0.2, -0.85), (0.85, 0.2, 0.85), lit("#b86a08", "#ffe27a"), 800, 90, 0.5)
st = lambda p: smooth(-0.04, 0.04, 0.27 + 0.1 * np.cos(an(p) * 5 - PI / 2) - R(p)); sculpt("pad.top", cut(egg((0, 0.08, 0), (0.6, 0.36, 0.6)), box((0, -0.4, 0), (1, 0.4, 1), 0.001), 0.02), (-0.7, -0.1, -0.7), (0.7, 0.5, 0.7), lambda p, n: mix(lit("#e88a00", "#ffd030")(p, n), "#fffbe0", st(p)), 2200, 100, 0.3)
# the crown: a band, five points with a berry on each
band = lambda p: np.maximum(np.abs(R(p) - 0.36 - 0.05 * (p[:, 1] / 0.4)) - 0.045, np.maximum(-p[:, 1], p[:, 1] - 0.15 - 0.27 * np.clip(0.5 + 0.5 * np.cos(an(p) * 5 - PI / 2), 0, 1) ** 1.6)) * 0.7 - 0.012
G = lit("#d87a00", "#fff08a", 0.35, 0.35); sculpt("crown", band, (-0.6, -0.08, -0.6), (0.6, 0.55, 0.6), G, 2600, 130, 0.4); sculpt("crown", ring((0, 0.03, 0), 0.375, 0.05), (-0.6, -0.1, -0.6), (0.6, 0.2, 0.6), G, 700, 100, 0.2)
T5 = [PI / 10 + i * 2 * PI / 5 for i in range(5)]; sculpt("crown", join(*[egg((math.cos(t) * 0.42, 0.47, math.sin(t) * 0.42), 0.07) for t in T5], k=0.004), (-0.6, 0.35, -0.6), (0.6, 0.6, 0.6), "#fff6d0", 500, 90, 0); sculpt("crown", join(*[egg((math.cos(t + PI / 5) * 0.4, 0.1, math.sin(t + PI / 5) * 0.4), 0.065) for t in T5], k=0.004), (-0.6, -0.05, -0.6), (0.6, 0.25, 0.6), lit("#d81048", "#ff8ab0"), 500, 90, 0)
save(sys.argv[1])
